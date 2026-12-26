from datetime import datetime, time, timedelta
from html import unescape
import re
from urllib.parse import urljoin, urlparse
import requests
from django.db import transaction
from django.db.models import Avg, Count, Q, Sum
from django.db.models.functions import Coalesce, TruncDate
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.views import APIView
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema, inline_serializer
from accounts.models import Student, PaymentTransaction, WalletTransaction
from accounts.serializers import normalize_digits
from accounts.views import IsPlatformAdmin, paginate_queryset
from dorm_market.audit import log_audit_event
from .models import Campaign, Participation, EscrowDispute, Comment, Notification, Bookmark, LeaderRating, ProductRequest
from .serializers import (
    CampaignSerializer,
    ParticipationSerializer,
    EscrowDisputeSerializer,
    CommentSerializer,
    NotificationSerializer,
    LeaderRatingSerializer,
    ProductRequestSerializer,
)
from .services import (
    OpenDisputeError,
    settle_campaign_to_leader,
    expire_campaign_by_id,
    expire_overdue_campaigns,
)


def is_admin_user(user):
    return bool(user and user.is_authenticated and user.is_staff)


def is_campaign_member(campaign, user):
    if is_admin_user(user) or campaign.leader_id == user.id:
        return True
    return Participation.objects.filter(campaign=campaign, user=user, is_refunded=False).exists()


def get_annotated_campaigns_queryset():
    return (
        Campaign.objects.select_related('leader')
        .prefetch_related(
            'participation_set__user',
            'participation_set__disputes',
            'ratings__rater',
            'ratings__campaign',
            'ratings__leader',
        )
        .annotate(
            reserved_shares_sum=Coalesce(
                Sum('participation__reserved_shares', filter=Q(participation__is_refunded=False)),
                0,
            ),
            active_participants_num=Count(
                'participation',
                filter=Q(participation__is_refunded=False),
                distinct=True,
            ),
            received_num=Count(
                'participation',
                filter=Q(participation__is_refunded=False, participation__is_received=True),
                distinct=True,
            ),
            open_disputes_num=Count(
                'disputes',
                filter=Q(disputes__status='OPEN'),
                distinct=True,
            ),
        )
    )


def build_campaign_serializer_context(request, campaigns):
    leader_ids = {c.leader_id for c in campaigns}
    if leader_ids:
        ratings_qs = (
            LeaderRating.objects.filter(leader_id__in=leader_ids)
            .values('leader_id')
            .annotate(avg=Avg('score'), count=Count('id'))
        )
        leader_ratings_map = {
            row['leader_id']: (round(row['avg'], 1) if row['avg'] is not None else None, row['count'] or 0)
            for row in ratings_qs
        }
    else:
        leader_ratings_map = {}

    user = getattr(request, 'user', None)
    if user and user.is_authenticated:
        bookmarked_ids = set(
            Bookmark.objects.filter(user=user).values_list('campaign_id', flat=True)
        )
        rated_campaign_ids = set(
            LeaderRating.objects.filter(rater=user).values_list('campaign_id', flat=True)
        )
    else:
        bookmarked_ids = set()
        rated_campaign_ids = set()
    return {
        'request': request,
        'leader_ratings_map': leader_ratings_map,
        'bookmarked_ids': bookmarked_ids,
        'rated_campaign_ids': rated_campaign_ids,
    }


class CampaignListCreateView(generics.ListCreateAPIView):
    serializer_class = CampaignSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        expire_overdue_campaigns()

        queryset = get_annotated_campaigns_queryset().order_by('-created_at')
        status_param = self.request.query_params.get('status')
        search_param = self.request.query_params.get('search')
        category_param = self.request.query_params.get('category')
        bookmarked_param = self.request.query_params.get('bookmarked')

        if status_param == 'active':
            status_param = 'open'
        if status_param:
            queryset = queryset.filter(status=status_param)
        if category_param:
            queryset = queryset.filter(category=category_param)
        if search_param:
            queryset = queryset.filter(product_name__icontains=search_param)
        if bookmarked_param in ('true', '1', 'yes'):
            if self.request.user and self.request.user.is_authenticated:
                queryset = queryset.filter(
                    id__in=Bookmark.objects.filter(user=self.request.user).values('campaign_id')
                )
            else:
                queryset = queryset.none()
        return queryset

    def list(self, request, *args, **kwargs):
        queryset = list(self.get_queryset())
        ordering = request.query_params.get('ordering', 'newest')
        if ordering == 'cheapest':
            queryset.sort(key=lambda c: c.unit_price)
        elif ordering == 'almost_full':
            queryset.sort(
                key=lambda c: (
                    c.status != 'open',
                    (
                        max(0, c.total_capacity - (c.reserved_shares_sum or 0))
                        if hasattr(c, 'reserved_shares_sum')
                        else c.remaining_capacity
                    ) / c.total_capacity if c.total_capacity else 1,
                )
            )
        ctx = build_campaign_serializer_context(request, queryset)
        serializer = self.get_serializer(queryset, many=True, context=ctx)
        return Response(serializer.data)

    def perform_create(self, serializer):
        serializer.save(leader=self.request.user)


class CampaignDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = CampaignSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        return get_annotated_campaigns_queryset()

    def retrieve(self, request, *args, **kwargs):
        expire_campaign_by_id(self.kwargs.get('pk'))
        instance = self.get_object()
        ctx = build_campaign_serializer_context(request, [instance])
        serializer = self.get_serializer(instance, context=ctx)
        return Response(serializer.data)

    @transaction.atomic
    def destroy(self, request, *args, **kwargs):
        expire_campaign_by_id(self.kwargs.get('pk'))
        campaign = get_object_or_404(Campaign.objects.select_for_update(), pk=self.kwargs.get('pk'))

        if campaign.leader != request.user and not is_admin_user(request.user):
            return Response({'detail': 'فقط سرگروه یا مدیر اجازه حذف دارند.'}, status=status.HTTP_403_FORBIDDEN)

        if campaign.status == 'delivered' or campaign.is_settled:
            return Response(
                {'detail': 'کمپین تحویل‌شده و تسویه‌شده قابل حذف نیست.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if campaign.status != 'open' and not is_admin_user(request.user):
            return Response(
                {'detail': 'پس از تکمیل ظرفیت، امکان حذف کمپین وجود ندارد.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        participations = list(
            Participation.objects.select_for_update()
            .filter(campaign=campaign, is_refunded=False)
            .select_related('user')
        )
        is_admin_cancel = request.user.id != campaign.leader_id
        refund_desc = (
            f'بازگشت وجه بابت لغو اضطراری کمپین «{campaign.product_name}» توسط مدیریت'
            if is_admin_cancel
            else f'بازگشت وجه بابت لغو کمپین «{campaign.product_name}»'
        )
        leader_notified = False

        for p in participations:
            refund_amount = int(p.total_cost)
            user = Student.objects.select_for_update().get(pk=p.user_id)
            if refund_amount > 0:
                user.wallet_balance += refund_amount
                user.save(update_fields=['wallet_balance'])

                WalletTransaction.objects.create(
                    user=user,
                    transaction_type='refund',
                    direction='credit',
                    amount=refund_amount,
                    balance_after=user.wallet_balance,
                    description=refund_desc,
                    reference_code=f'DEL-{campaign.id}',
                    campaign_id=campaign.id,
                )

            if p.user_id != request.user.id:
                if p.user_id == campaign.leader_id:
                    leader_notified = True
                notif_msg = (
                    f"کمپین «{campaign.product_name}» توسط مدیریت لغو شد و مبلغ {refund_amount:,} تومان به کیف پولتان برگشت."
                    if is_admin_cancel
                    else f"کمپین «{campaign.product_name}» لغو شد و مبلغ {refund_amount:,} تومان به کیف پولتان برگشت."
                )
                Notification.objects.create(
                    user=user,
                    title="لغو اضطراری کمپین ⚠️" if is_admin_cancel else "لغو کمپین ❌",
                    message=notif_msg,
                )

        if is_admin_cancel and not leader_notified:
            Notification.objects.create(
                user=campaign.leader,
                title="لغو اضطراری کمپین ⚠️",
                message=f"باکس «{campaign.product_name}» توسط مدیریت لغو شد و مبالغ تمام اعضا به کیف پولشان بازگردانده شد.",
            )

        deleted_campaign_id = campaign.id
        deleted_product_name = campaign.product_name
        campaign.delete()
        log_audit_event(
            'ADMIN_CANCEL_CAMPAIGN' if is_admin_cancel else 'LEADER_DELETE_CAMPAIGN',
            user_id=request.user.id,
            phone=request.user.phone_number,
            campaign_id=deleted_campaign_id,
            detail=f'product="{deleted_product_name}" refunded_members={len(participations)}',
        )
        return Response({'detail': 'کمپین حذف و مبالغ اعضا به کیف پولشان بازگردانده شد.'})


class ParticipateInCampaignView(generics.CreateAPIView):
    serializer_class = ParticipationSerializer
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        expire_campaign_by_id(self.kwargs.get('pk'))
        campaign = get_object_or_404(Campaign.objects.select_for_update(), id=self.kwargs.get('pk'))

        if campaign.status == 'expired':
            return Response({'detail': 'مهلت زمانی این باکس به پایان رسیده است.'}, status=status.HTTP_400_BAD_REQUEST)
        if campaign.status != 'open':
            return Response({'detail': 'ظرفیت این باکس تکمیل شده است.'}, status=status.HTTP_400_BAD_REQUEST)

        raw_shares = request.data.get('reserved_shares')
        if isinstance(raw_shares, bool) or raw_shares is None or str(raw_shares).strip() == '':
            return Response({'detail': 'وارد کردن تعداد سهم الزامی است.'}, status=status.HTTP_400_BAD_REQUEST)

        if isinstance(raw_shares, int):
            requested_shares = raw_shares
        else:
            cleaned_shares = normalize_digits(raw_shares)
            if not cleaned_shares.isdigit():
                return Response({'detail': 'تعداد سهم فقط باید شامل عدد صحیح باشد.'}, status=status.HTTP_400_BAD_REQUEST)
            requested_shares = int(cleaned_shares)

        if requested_shares <= 0:
            return Response({'detail': 'تعداد سهم باید حداقل ۱ عدد باشد.'}, status=status.HTTP_400_BAD_REQUEST)

        reserved_so_far = (
            Participation.objects.filter(campaign=campaign, is_refunded=False)
            .aggregate(total=Coalesce(Sum('reserved_shares'), 0))['total']
        )
        remaining_cap = max(0, campaign.total_capacity - reserved_so_far)

        if requested_shares > remaining_cap:
            return Response({'detail': 'ظرفیت باقی‌مانده باکس برای این تعداد سهم کافی نیست.'}, status=status.HTTP_400_BAD_REQUEST)

        added_cost = requested_shares * campaign.unit_price
        user = Student.objects.select_for_update().get(pk=request.user.pk)
        if user.wallet_balance < added_cost:
            return Response(
                {'detail': 'موجودی کیف پول شما کافی نیست.', 'shortage': added_cost - user.wallet_balance},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.wallet_balance -= added_cost
        user.save(update_fields=['wallet_balance'])

        existing_participation = (
            Participation.objects.select_for_update()
            .filter(user=user, campaign=campaign, is_refunded=False)
            .first()
        )
        is_top_up = existing_participation is not None

        if is_top_up:
            existing_participation.reserved_shares += requested_shares
            existing_participation.save(update_fields=['reserved_shares'])
            participation = existing_participation
        else:
            serializer = self.get_serializer(data={'reserved_shares': requested_shares})
            serializer.is_valid(raise_exception=True)
            participation = serializer.save(user=user, campaign=campaign)

        tx_description = (
            f'افزایش سهم در باکس «{campaign.product_name}» (+{requested_shares} سهم)'
            if is_top_up
            else f'رزرو {requested_shares} سهم در باکس «{campaign.product_name}»'
        )
        WalletTransaction.objects.create(
            user=user,
            transaction_type='reserve',
            direction='debit',
            amount=added_cost,
            balance_after=user.wallet_balance,
            description=tx_description,
            reference_code=f'CAMP-{campaign.id}',
            campaign_id=campaign.id,
        )

        log_audit_event(
            'ESCROW_TOPUP_SHARES' if is_top_up else 'ESCROW_RESERVE_SHARES',
            user_id=user.id,
            phone=user.phone_number,
            campaign_id=campaign.id,
            amount=added_cost,
            reference=f'CAMP-{campaign.id}',
            detail=f'added_shares={requested_shares} total_shares={participation.reserved_shares} balance_after={user.wallet_balance}',
        )

        if campaign.leader_id != user.id:
            Notification.objects.create(
                user=campaign.leader,
                title="افزایش سهم در باکس 📦" if is_top_up else "مشارکت جدید 📦",
                message=(
                    f"یکی از اعضا {requested_shares} سهم دیگر در باکس «{campaign.product_name}» اضافه کرد (مجموع: {participation.reserved_shares} سهم)."
                    if is_top_up
                    else f"یک نفر {requested_shares} سهم در باکس «{campaign.product_name}» شما خرید."
                ),
            )

        if reserved_so_far + requested_shares >= campaign.total_capacity:
            campaign.status = 'completed'
            campaign.save(update_fields=['status'])
            for p in Participation.objects.filter(campaign=campaign, is_refunded=False):
                Notification.objects.create(
                    user=p.user,
                    title="تکمیل ظرفیت! 🎉",
                    message=f"باکس «{campaign.product_name}» پر شد! پس از خرید توسط سرگروه، تحویل در خوابگاه هماهنگ می‌شود.",
                )
            Notification.objects.create(
                user=campaign.leader,
                title="تکمیل ظرفیت! 🎉",
                message=f"باکس «{campaign.product_name}» کامل شد! پس از خرید کالا، وضعیت آن را به «آماده تحویل» تغییر دهید.",
            )

        response_data = ParticipationSerializer(
            participation, context=self.get_serializer_context()
        ).data
        response_data['is_top_up'] = is_top_up
        response_data['added_shares'] = requested_shares
        response_data['added_cost'] = added_cost
        return Response(
            response_data,
            status=status.HTTP_200_OK if is_top_up else status.HTTP_201_CREATED,
        )


@extend_schema(
    tags=['Campaigns'],
    summary='داشبورد شخصی دانشجو (باکس‌های ساخته‌شده و سهام رزروشده)',
    responses={
        200: inline_serializer(
            name='MyDashboardResponse',
            fields={
                'created_campaigns': CampaignSerializer(many=True),
                'my_participations': ParticipationSerializer(many=True),
            },
        )
    },
)
class MyDashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        expire_overdue_campaigns()

        created = list(
            get_annotated_campaigns_queryset()
            .filter(leader=request.user)
            .order_by('-created_at')
        )
        participations = list(
            Participation.objects.filter(user=request.user)
            .select_related('campaign', 'campaign__leader', 'user')
            .prefetch_related('disputes')
            .order_by('-joined_at')
        )
        serializer_ctx = build_campaign_serializer_context(request, created)
        return Response({
            'created_campaigns': CampaignSerializer(created, many=True, context=serializer_ctx).data,
            'my_participations': ParticipationSerializer(participations, many=True, context=serializer_ctx).data,
        })


@extend_schema(
    tags=['Escrow'],
    summary='لغو مشارکت قبل از تکمیل ظرفیت و بازگشت اتمیک وجه به کیف پول',
    responses={
        200: inline_serializer(
            name='CancelParticipationResponse',
            fields={
                'detail': serializers.CharField(),
                'refunded_shares': serializers.IntegerField(),
                'refunded_amount': serializers.IntegerField(),
            },
        )
    },
)
class CancelParticipationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def delete(self, request, pk):
        participation = get_object_or_404(
            Participation.objects.select_for_update().select_related('campaign'),
            pk=pk,
            user=request.user,
        )
        campaign = Campaign.objects.select_for_update().get(pk=participation.campaign_id)

        if participation.is_refunded:
            return Response({'detail': 'مبلغ این رزرو قبلاً به کیف پول شما بازگردانده شده است.'}, status=status.HTTP_400_BAD_REQUEST)

        if campaign.status != 'open':
            return Response(
                {'detail': 'پس از تکمیل ظرفیت باکس، امکان لغو رزرو وجود ندارد.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        shares = participation.reserved_shares
        refund_amount = int(shares * campaign.unit_price)
        user = Student.objects.select_for_update().get(pk=request.user.pk)
        user.wallet_balance += refund_amount
        user.save(update_fields=['wallet_balance'])

        WalletTransaction.objects.create(
            user=user,
            transaction_type='refund',
            direction='credit',
            amount=refund_amount,
            balance_after=user.wallet_balance,
            description=f'بازگشت وجه بابت لغو رزرو ({shares} سهم) در باکس «{campaign.product_name}»',
            reference_code=f'CANCEL-{campaign.id}',
            campaign_id=campaign.id,
        )

        participation.delete()

        log_audit_event(
            'ESCROW_CANCEL_PARTICIPATION',
            user_id=user.id,
            phone=user.phone_number,
            campaign_id=campaign.id,
            amount=refund_amount,
            reference=f'CANCEL-{campaign.id}',
            detail=f'refunded_shares={shares} balance_after={user.wallet_balance}',
        )

        if campaign.leader_id != user.id:
            Notification.objects.create(
                user=campaign.leader,
                title='لغو رزرو سهم ↩️',
                message=f'رزرو {shares} سهم در باکس «{campaign.product_name}» لغو شد و ظرفیت آن مجدداً آزاد گردید.',
            )

        return Response({
            'detail': f'رزرو ({shares} سهم) لغو شد و مبلغ {refund_amount:,} تومان به کیف پول شما برگشت.',
            'refunded_shares': shares,
            'refunded_amount': refund_amount,
        })


@extend_schema(
    tags=['Escrow'],
    summary='اعلام خرید کالا و انتقال وضعیت باکس تکمیل‌شده به آماده تحویل',
    request=None,
    responses={
        200: inline_serializer(
            name='MarkCampaignReadyResponse',
            fields={
                'detail': serializers.CharField(),
                'settled': serializers.BooleanField(),
                'campaign': CampaignSerializer(),
            },
        )
    },
)
class MarkCampaignReadyView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        campaign = get_object_or_404(Campaign.objects.select_for_update(), pk=pk)

        if campaign.leader_id != request.user.id and not is_admin_user(request.user):
            return Response({'detail': 'فقط سرگروه یا مدیر می‌توانند وضعیت را به آماده تحویل تغییر دهند.'}, status=status.HTTP_403_FORBIDDEN)

        if campaign.status != 'completed':
            return Response({'detail': 'فقط باکس‌های تکمیل‌شده قابل انتقال به وضعیت «آماده تحویل» هستند.'}, status=status.HTTP_400_BAD_REQUEST)

        now = timezone.now()
        campaign.status = 'ready_for_pickup'
        campaign.save(update_fields=['status'])

        # اگر خود سرگروه نیز سهمی برداشته باشد، دریافت آن به‌صورت خودکار تایید می‌شود
        Participation.objects.filter(
            campaign=campaign, user_id=campaign.leader_id, is_refunded=False
        ).update(is_received=True, received_at=now)

        active_participations = list(
            Participation.objects.filter(campaign=campaign, is_refunded=False).select_related('user')
        )
        for p in active_participations:
            if p.user_id != campaign.leader_id:
                Notification.objects.create(
                    user=p.user,
                    title='باکس آماده تحویل شد! 🛍️',
                    message=f'کالای باکس «{campaign.product_name}» خریداری شده و آماده تحویل است. پس از دریافت سهم خود، دکمه تایید تحویل را بزنید.',
                )

        # اگر به‌طور استثنایی همه خریداران قبلاً تایید شده باشند (مثلاً تنها عضو خود سرگروه باشد)
        settled = False
        if active_participations and all(p.is_received for p in active_participations):
            try:
                campaign, settled = settle_campaign_to_leader(campaign.id)
            except OpenDisputeError:
                settled = False
        log_audit_event(
            'LEADER_MARK_READY',
            user_id=request.user.id,
            phone=request.user.phone_number,
            campaign_id=campaign.id,
            detail=f'auto_settled={settled}',
        )

        campaign = get_annotated_campaigns_queryset().get(pk=campaign.id)
        ctx = build_campaign_serializer_context(request, [campaign])
        return Response({
            'detail': 'وضعیت باکس به «خریداری‌شده و آماده تحویل» تغییر یافت.' if not settled else 'باکس تحویل و تسویه نهایی شد.',
            'settled': settled,
            'campaign': CampaignSerializer(campaign, context=ctx).data,
        })


@extend_schema(
    tags=['Escrow'],
    summary='تایید دریافت کالا توسط خریدار (یا تایید اضطراری ادمین) و تسویه امانی با سرگروه',
    request=inline_serializer(
        name='ConfirmDeliveryInput',
        fields={'admin_finalize': serializers.BooleanField(required=False)},
    ),
    responses={
        200: inline_serializer(
            name='ConfirmDeliveryResponse',
            fields={
                'detail': serializers.CharField(),
                'settled': serializers.BooleanField(),
                'campaign': CampaignSerializer(),
            },
        )
    },
)
class ConfirmDeliveryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        campaign = get_object_or_404(Campaign.objects.select_for_update(), pk=pk)

        if campaign.status == 'delivered' or campaign.is_settled:
            return Response({'detail': 'این باکس قبلاً تحویل و تسویه نهایی شده است.'}, status=status.HTTP_400_BAD_REQUEST)

        if campaign.status != 'ready_for_pickup':
            return Response(
                {'detail': 'تایید تحویل تنها زمانی امکان‌پذیر است که سرگروه وضعیت باکس را به «آماده تحویل» تغییر داده باشد.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        now = timezone.now()
        user_participation = (
            Participation.objects.select_for_update()
            .filter(campaign=campaign, user=request.user, is_refunded=False)
            .first()
        )
        admin_override = is_admin_user(request.user) and (bool(request.data.get('admin_finalize')) or not user_participation)

        if admin_override:
            if EscrowDispute.objects.filter(campaign=campaign, status='OPEN').exists():
                return Response(
                    {'detail': 'به دلیل وجود اختلاف مالی باز در این باکس، تسویه اضطراری مسدود است. ابتدا از تب «حل اختلاف امانی» حکم صادر کنید.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            Participation.objects.filter(campaign=campaign, is_refunded=False, is_received=False).update(
                is_received=True, received_at=now
            )
            try:
                campaign, settled = settle_campaign_to_leader(campaign.id)
            except OpenDisputeError as exc:
                return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
            log_audit_event(
                'ADMIN_FINALIZE_DELIVERY',
                user_id=request.user.id,
                phone=request.user.phone_number,
                campaign_id=campaign.id,
                amount=campaign.settled_amount,
                detail=f'settled={settled}',
            )
            campaign = get_annotated_campaigns_queryset().get(pk=campaign.id)
            ctx = build_campaign_serializer_context(request, [campaign])
            return Response({
                'detail': 'تحویل نهایی توسط مدیر تایید و تسویه امانی با سرگروه انجام شد.',
                'settled': settled,
                'campaign': CampaignSerializer(campaign, context=ctx).data,
            })

        if not user_participation:
            return Response({'detail': 'شما مشارکت فعالی در این باکس ندارید.'}, status=status.HTTP_403_FORBIDDEN)

        if user_participation.is_received:
            return Response({'detail': 'شما قبلاً دریافت سهم خود را تایید کرده‌اید.'}, status=status.HTTP_400_BAD_REQUEST)

        user_participation.is_received = True
        user_participation.received_at = now
        user_participation.save(update_fields=['is_received', 'received_at'])

        log_audit_event(
            'BUYER_CONFIRM_DELIVERY',
            user_id=request.user.id,
            phone=request.user.phone_number,
            campaign_id=campaign.id,
            detail=f'participation_id={user_participation.id}',
        )

        remaining_unconfirmed = Participation.objects.filter(
            campaign=campaign, is_refunded=False, is_received=False
        ).exists()

        settled = False
        if not remaining_unconfirmed:
            try:
                campaign, settled = settle_campaign_to_leader(campaign.id)
                detail_msg = 'دریافت سهم شما تایید شد. با تایید همه اعضا، باکس به حالت تحویل‌شده درآمد و مبلغ با سرگروه تسویه گردید.'
            except OpenDisputeError as exc:
                detail_msg = f'دریافت سهم شما ثبت شد، اما {exc}'
        else:
            if campaign.leader_id != request.user.id:
                Notification.objects.create(
                    user=campaign.leader,
                    title='تایید دریافت کالا ✅',
                    message=f'یکی از اعضای باکس «{campaign.product_name}» دریافت سهم خود را تایید کرد.',
                )
            detail_msg = 'دریافت سهم شما با موفقیت ثبت شد. پس از تایید سایر اعضا، تسویه با سرگروه انجام می‌شود.'

        campaign = get_annotated_campaigns_queryset().get(pk=campaign.id)
        ctx = build_campaign_serializer_context(request, [campaign])
        return Response({
            'detail': detail_msg,
            'settled': settled,
            'campaign': CampaignSerializer(campaign, context=ctx).data,
        })


@extend_schema(
    tags=['Escrow'],
    summary='تایید تحویل حضوری سهم عضو توسط سرگروه یا مدیر با کد ۶ رقمی اختصاصی',
    request=inline_serializer(
        name='VerifyPickupInput',
        fields={'pickup_code': serializers.CharField()},
    ),
    responses={
        200: inline_serializer(
            name='VerifyPickupResponse',
            fields={
                'detail': serializers.CharField(),
                'settled': serializers.BooleanField(),
                'verified_member_name': serializers.CharField(),
                'campaign': CampaignSerializer(),
            },
        )
    },
)
class VerifyPickupCodeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        campaign = get_object_or_404(Campaign.objects.select_for_update(), pk=pk)
        if campaign.leader_id != request.user.id and not is_admin_user(request.user):
            return Response(
                {'detail': 'فقط سرگروه باکس یا مدیر سامانه مجاز به ثبت کد تحویل هستند.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if campaign.status not in ('completed', 'ready_for_pickup'):
            return Response(
                {'detail': 'ثبت کد تحویل فقط برای باکس‌های تکمیل‌شده یا آماده تحویل مجاز است.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        raw_code = normalize_digits(str(request.data.get('pickup_code') or '')).strip()
        if not raw_code.isdigit() or len(raw_code) != 6:
            return Response(
                {'detail': 'کد تحویل باید دقیقاً شامل ۶ رقم عددی باشد.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        participation = (
            Participation.objects.select_for_update()
            .select_related('user')
            .filter(campaign=campaign, pickup_code=raw_code, is_refunded=False)
            .first()
        )
        if not participation:
            return Response(
                {'detail': 'کد تحویل واردشده نامعتبر است یا متعلق به این باکس نیست.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if participation.is_received:
            return Response(
                {'detail': 'تحویل سهم این خریدار قبلاً تایید شده است.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        now = timezone.now()
        participation.is_received = True
        participation.received_at = now
        participation.pickup_verified_at = now
        participation.save(update_fields=['is_received', 'received_at', 'pickup_verified_at'])

        if campaign.status == 'completed':
            campaign.status = 'ready_for_pickup'
            campaign.save(update_fields=['status'])

        member_name = f"{participation.user.first_name} {participation.user.last_name}".strip() or 'خریدار'

        Notification.objects.create(
            user=participation.user,
            title='تحویل سهم با کد تایید شد',
            message=f'سرگروه باکس «{campaign.product_name}» تحویل سهم شما را با کد ۶ رقمی تایید کرد.',
        )

        log_audit_event(
            'LEADER_VERIFY_PICKUP_CODE',
            user_id=request.user.id,
            phone=request.user.phone_number,
            campaign_id=campaign.id,
            detail=f'participation_id={participation.id} buyer_id={participation.user_id}',
        )

        remaining_unconfirmed = Participation.objects.filter(
            campaign=campaign, is_refunded=False, is_received=False
        ).exists()
        settled = False
        if not remaining_unconfirmed:
            try:
                campaign, settled = settle_campaign_to_leader(campaign.id)
                detail_msg = f'تحویل سهم {member_name} تایید شد. با تکمیل تایید همه اعضا، باکس تسویه نهایی گردید.'
            except OpenDisputeError as exc:
                detail_msg = f'تحویل سهم {member_name} ثبت شد، اما {exc}'
        else:
            detail_msg = f'تحویل سهم {member_name} با کد تحویل تایید شد.'

        campaign = get_annotated_campaigns_queryset().get(pk=campaign.id)
        ctx = build_campaign_serializer_context(request, [campaign])
        return Response({
            'detail': detail_msg,
            'settled': settled,
            'verified_member_name': member_name,
            'campaign': CampaignSerializer(campaign, context=ctx).data,
        })


@extend_schema(
    tags=['Escrow'],
    summary='ثبت گزارش اختلاف مالی امانی توسط خریدار سهم',
    request=inline_serializer(
        name='OpenDisputeInput',
        fields={'reason': serializers.CharField()},
    ),
    responses={201: EscrowDisputeSerializer},
)
class OpenEscrowDisputeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        participation = get_object_or_404(
            Participation.objects.select_for_update().select_related('campaign', 'campaign__leader', 'user'),
            pk=pk,
        )
        campaign = Campaign.objects.select_for_update().get(pk=participation.campaign_id)

        if participation.user_id != request.user.id:
            return Response(
                {'detail': 'فقط خریدار همین سهم می‌تواند گزارش اختلاف مالی ثبت کند.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if participation.is_refunded:
            return Response(
                {'detail': 'وجه این سهم قبلاً بازگردانده شده است.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if campaign.status not in ('completed', 'ready_for_pickup') or campaign.is_settled:
            return Response(
                {'detail': 'ثبت اختلاف مالی فقط پس از تکمیل ظرفیت و پیش از تسویه نهایی باکس مجاز است.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if participation.is_received:
            return Response(
                {'detail': 'پس از تایید دریافت کالا امکان ثبت اختلاف مالی وجود ندارد.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if EscrowDispute.objects.filter(participation=participation, status='OPEN').exists():
            return Response(
                {'detail': 'یک گزارش اختلاف مالی باز برای این سهم ثبت شده و در حال بررسی مدیریت است.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reason = str(request.data.get('reason') or '').strip()
        if len(reason) < 10:
            return Response(
                {'detail': 'لطفاً شرح اختلاف را با حداقل ۱۰ کاراکتر بنویسید.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        dispute = EscrowDispute.objects.create(
            campaign=campaign,
            participation=participation,
            opened_by=request.user,
            reason=reason,
            status='OPEN',
        )

        Notification.objects.create(
            user=campaign.leader,
            title='ثبت گزارش اختلاف مالی امانی',
            message=f'یکی از خریداران باکس «{campaign.product_name}» گزارش اختلاف مالی ثبت کرد. تسویه باکس تا بررسی مدیریت متوقف شد.',
        )

        for admin_user in Student.objects.filter(Q(is_staff=True) | Q(is_superuser=True)):
            Notification.objects.create(
                user=admin_user,
                title='اختلاف مالی جدید نیازمند بررسی',
                message=f'اختلاف #{dispute.id} برای باکس «{campaign.product_name}» ثبت شد و نیازمند صدور حکم است.',
            )

        log_audit_event(
            'ESCROW_DISPUTE_OPENED',
            user_id=request.user.id,
            phone=request.user.phone_number,
            campaign_id=campaign.id,
            amount=int(participation.total_cost),
            reference=f'DISP-{dispute.id}',
            detail=f'participation_id={participation.id}',
        )

        return Response(
            EscrowDisputeSerializer(dispute, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


@extend_schema(
    tags=['Escrow'],
    summary='لیست اختلاف‌های مالی امانی (کاربر: اختلاف‌های خودش | ادمین: کل اختلاف‌ها)',
    responses={200: EscrowDisputeSerializer(many=True)},
)
class EscrowDisputeListView(generics.ListAPIView):
    serializer_class = EscrowDisputeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = EscrowDispute.objects.select_related(
            'campaign', 'campaign__leader', 'participation', 'opened_by', 'resolved_by'
        ).order_by('-created_at', '-id')
        if not is_admin_user(self.request.user):
            qs = qs.filter(Q(opened_by=self.request.user) | Q(campaign__leader=self.request.user))
        status_param = (self.request.query_params.get('status') or '').strip().upper()
        if status_param in ('OPEN', 'REFUNDED_BUYER', 'RELEASED_LEADER'):
            qs = qs.filter(status=status_param)
        return qs


@extend_schema(
    tags=['Admin'],
    summary='صدور حکم نهایی اختلاف مالی امانی توسط مدیر (بازگشت وجه یا آزادسازی برای سرگروه)',
    request=inline_serializer(
        name='ResolveDisputeInput',
        fields={
            'decision': serializers.ChoiceField(choices=['refund_buyer', 'release_leader']),
            'admin_note': serializers.CharField(required=False, allow_blank=True),
        },
    ),
    responses={
        200: inline_serializer(
            name='ResolveDisputeResponse',
            fields={
                'detail': serializers.CharField(),
                'dispute': EscrowDisputeSerializer(),
                'campaign_settled': serializers.BooleanField(),
            },
        )
    },
)
class AdminResolveDisputeView(APIView):
    permission_classes = [IsPlatformAdmin]

    @transaction.atomic
    def post(self, request, pk):
        dispute = get_object_or_404(
            EscrowDispute.objects.select_for_update().select_related(
                'campaign', 'campaign__leader', 'participation', 'opened_by'
            ),
            pk=pk,
        )
        if dispute.status != 'OPEN':
            return Response(
                {'detail': 'این اختلاف مالی قبلاً بررسی و بسته شده است.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        decision = str(request.data.get('decision') or '').strip().lower()
        if decision not in ('refund_buyer', 'release_leader'):
            return Response(
                {'detail': 'تصمیم مدیر باید یکی از مقادیر refund_buyer یا release_leader باشد.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        admin_note = str(request.data.get('admin_note') or '').strip()
        now = timezone.now()

        campaign = Campaign.objects.select_for_update().get(pk=dispute.campaign_id)
        participation = Participation.objects.select_for_update().get(pk=dispute.participation_id)
        buyer = Student.objects.select_for_update().get(pk=participation.user_id)
        amount = int(participation.total_cost)
        campaign_settled = False

        if decision == 'refund_buyer':
            if not participation.is_refunded and amount > 0:
                buyer.wallet_balance += amount
                buyer.save(update_fields=['wallet_balance'])

                WalletTransaction.objects.create(
                    user=buyer,
                    transaction_type='refund',
                    direction='credit',
                    amount=amount,
                    balance_after=buyer.wallet_balance,
                    description=f'بازگشت وجه طبق حکم مدیریت در اختلاف #{dispute.id} (باکس «{campaign.product_name}»)',
                    reference_code=f'DISP-{dispute.id}',
                    campaign_id=campaign.id,
                )

            participation.is_refunded = True
            participation.save(update_fields=['is_refunded'])

            dispute.status = 'REFUNDED_BUYER'
            dispute.admin_note = admin_note
            dispute.resolved_by = request.user
            dispute.resolved_at = now
            dispute.save(update_fields=['status', 'admin_note', 'resolved_by', 'resolved_at'])

            Notification.objects.create(
                user=buyer,
                title='حکم اختلاف مالی: بازگشت وجه',
                message=f'اختلاف #{dispute.id} برای باکس «{campaign.product_name}» به نفع شما حل شد و مبلغ {amount:,} تومان به کیف پولتان برگشت.',
            )
            Notification.objects.create(
                user=campaign.leader,
                title='حکم اختلاف مالی: بازگشت وجه خریدار',
                message=f'اختلاف #{dispute.id} در باکس «{campaign.product_name}» با حکم مدیریت به بازگشت وجه خریدار ختم شد.',
            )

            log_audit_event(
                'ADMIN_DISPUTE_REFUND_BUYER',
                user_id=request.user.id,
                phone=request.user.phone_number,
                campaign_id=campaign.id,
                amount=amount,
                reference=f'DISP-{dispute.id}',
                detail=f'buyer_id={buyer.id}',
            )
            detail_msg = f'حکم بازگشت وجه ثبت شد و مبلغ {amount:,} تومان به کیف پول خریدار واریز گردید.'
        else:
            participation.is_received = True
            participation.received_at = now
            if not participation.pickup_verified_at:
                participation.pickup_verified_at = now
            participation.save(update_fields=['is_received', 'received_at', 'pickup_verified_at'])

            dispute.status = 'RELEASED_LEADER'
            dispute.admin_note = admin_note
            dispute.resolved_by = request.user
            dispute.resolved_at = now
            dispute.save(update_fields=['status', 'admin_note', 'resolved_by', 'resolved_at'])

            Notification.objects.create(
                user=buyer,
                title='حکم اختلاف مالی: آزادسازی برای سرگروه',
                message=f'پس از بررسی اختلاف #{dispute.id} در باکس «{campaign.product_name}»، تحویل این سهم تایید و به نفع سرگروه آزادسازی شد.',
            )
            Notification.objects.create(
                user=campaign.leader,
                title='حکم اختلاف مالی: تایید به نفع سرگروه',
                message=f'اختلاف #{dispute.id} در باکس «{campaign.product_name}» به نفع شما بسته شد و قفل امانی آن آزاد گردید.',
            )

            log_audit_event(
                'ADMIN_DISPUTE_RELEASE_LEADER',
                user_id=request.user.id,
                phone=request.user.phone_number,
                campaign_id=campaign.id,
                amount=amount,
                reference=f'DISP-{dispute.id}',
                detail=f'leader_id={campaign.leader_id}',
            )
            detail_msg = 'حکم آزادسازی به نفع سرگروه ثبت شد و قفل امانی این سهم برداشته شد.'

        # اگر هیچ اختلاف باز دیگری نمانده و تمام سهم‌های فعال تایید شده‌اند، تسویه نهایی انجام شود
        active_remaining = Participation.objects.filter(campaign=campaign, is_refunded=False)
        if (
            not EscrowDispute.objects.filter(campaign=campaign, status='OPEN').exists()
            and active_remaining.exists()
            and not active_remaining.filter(is_received=False).exists()
            and not campaign.is_settled
        ):
            try:
                campaign, campaign_settled = settle_campaign_to_leader(campaign.id)
                if campaign_settled:
                    detail_msg += ' با بسته شدن آخرین اختلاف، تسویه نهایی با سرگروه نیز به‌صورت خودکار انجام شد.'
            except OpenDisputeError:
                campaign_settled = False

        dispute.refresh_from_db()
        return Response({
            'detail': detail_msg,
            'dispute': EscrowDisputeSerializer(dispute, context={'request': request}).data,
            'campaign_settled': campaign_settled,
        })


@extend_schema(
    tags=['Escrow'],
    summary='بستن باکس منقضی‌شده و بازگشت خودکار مبالغ اعضا',
    request=None,
    responses={
        200: inline_serializer(
            name='ExpireCampaignResponse',
            fields={
                'detail': serializers.CharField(),
                'campaign': CampaignSerializer(),
            },
        )
    },
)
class ExpireCampaignView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        campaign = get_object_or_404(Campaign, pk=pk)
        if campaign.leader_id != request.user.id and not is_admin_user(request.user):
            return Response({'detail': 'فقط سرگروه یا مدیر می‌توانند انقضای باکس را ثبت کنند.'}, status=status.HTTP_403_FORBIDDEN)

        if campaign.status != 'open':
            return Response({'detail': 'این باکس در وضعیت فعال نیست.'}, status=status.HTTP_400_BAD_REQUEST)

        if not campaign.deadline or campaign.deadline > timezone.now():
            return Response({'detail': 'مهلت زمانی این باکس هنوز به پایان نرسیده است.'}, status=status.HTTP_400_BAD_REQUEST)

        campaign, did_expire = expire_campaign_by_id(campaign.id)
        if not did_expire:
            return Response({'detail': 'انقضای این باکس قابل انجام نبود.'}, status=status.HTTP_400_BAD_REQUEST)

        campaign = get_annotated_campaigns_queryset().get(pk=campaign.id)
        ctx = build_campaign_serializer_context(request, [campaign])
        return Response({
            'detail': 'باکس منقضی شد و مبلغ تمام مشارکت‌کنندگان به کیف پولشان بازگشت.',
            'campaign': CampaignSerializer(campaign, context=ctx).data,
        })


@extend_schema(
    tags=['Campaigns'],
    summary='افزودن یا حذف باکس از فهرست نشان‌شده‌ها (Bookmark)',
    request=None,
    responses={
        200: inline_serializer(
            name='ToggleBookmarkResponse',
            fields={
                'bookmarked': serializers.BooleanField(),
                'detail': serializers.CharField(),
            },
        )
    },
)
class ToggleBookmarkView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        campaign = get_object_or_404(Campaign, pk=pk)
        bookmark, created = Bookmark.objects.get_or_create(user=request.user, campaign=campaign)
        if not created:
            bookmark.delete()
            return Response({'bookmarked': False, 'detail': 'از لیست نشان‌شده‌ها حذف شد.'})
        return Response({'bookmarked': True, 'detail': 'به لیست نشان‌شده‌ها اضافه شد.'}, status=status.HTTP_201_CREATED)


@extend_schema(
    tags=['Reviews'],
    summary='ثبت امتیاز و نظر خریدار تاییدشده برای سرگروه پس از تحویل کالا',
    request=LeaderRatingSerializer,
    responses={
        201: inline_serializer(
            name='RateLeaderResponse',
            fields={
                'detail': serializers.CharField(),
                'rating': LeaderRatingSerializer(),
                'leader_rating_avg': serializers.FloatField(allow_null=True),
                'leader_rating_count': serializers.IntegerField(),
            },
        )
    },
)
class RateLeaderView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        campaign = get_object_or_404(Campaign, pk=pk)

        if campaign.leader_id == request.user.id:
            return Response({'detail': 'سرگروه نمی‌تواند به خودش امتیاز دهد.'}, status=status.HTTP_400_BAD_REQUEST)

        participation = Participation.objects.filter(
            campaign=campaign, user=request.user, is_refunded=False
        ).first()
        if not participation:
            return Response(
                {'detail': 'فقط خریداران این باکس می‌توانند امتیاز و نظر ثبت کنند.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if campaign.status not in ('ready_for_pickup', 'delivered'):
            return Response(
                {'detail': 'ثبت امتیاز و نظر فقط پس از تحویل کالا امکان‌پذیر است.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not participation.is_received and campaign.status != 'delivered':
            return Response(
                {'detail': 'ابتدا دریافت سهم خود را تایید کنید، سپس امتیاز و نظر خریدار تاییدشده را ثبت نمایید.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if LeaderRating.objects.filter(campaign=campaign, rater=request.user).exists():
            return Response({'detail': 'شما قبلاً برای این باکس امتیاز و نظر ثبت کرده‌اید.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = LeaderRatingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        rating = serializer.save(campaign=campaign, rater=request.user, leader=campaign.leader)

        agg = LeaderRating.objects.filter(leader=campaign.leader).aggregate(avg=Avg('score'), count=Count('id'))
        Notification.objects.create(
            user=campaign.leader,
            title='نظر و امتیاز خریدار تاییدشده ⭐',
            message=f'یکی از خریداران باکس «{campaign.product_name}» پس از تحویل کالا امتیاز {rating.score} از ۵ ثبت کرد.',
        )

        return Response({
            'detail': 'امتیاز و نظر شما به‌عنوان خریدار تاییدشده با موفقیت ثبت شد.',
            'rating': LeaderRatingSerializer(rating).data,
            'leader_rating_avg': round(agg['avg'], 1) if agg['avg'] is not None else None,
            'leader_rating_count': agg['count'] or 0,
        }, status=status.HTTP_201_CREATED)


class VerifiedReviewsListView(generics.ListAPIView):
    serializer_class = LeaderRatingSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        with_comments = list(
            LeaderRating.objects.select_related('rater', 'campaign', 'leader')
            .exclude(comment='')
            .order_by('-created_at')[:12]
        )
        if len(with_comments) >= 6:
            return with_comments
        existing_ids = {r.id for r in with_comments}
        extras = list(
            LeaderRating.objects.select_related('rater', 'campaign', 'leader')
            .exclude(id__in=existing_ids)
            .order_by('-created_at')[: max(0, 6 - len(with_comments))]
        )
        return with_comments + extras


class CommentListCreateView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [permissions.AllowAny]

    def _resolve_channel(self):
        raw = (
            self.request.query_params.get('channel')
            if self.request.method == 'GET'
            else (self.request.data.get('channel') or self.request.query_params.get('channel'))
        )
        channel = str(raw or 'DELIVERY_COORD').strip().upper()
        if channel not in ('PUBLIC_QA', 'DELIVERY_COORD'):
            return 'DELIVERY_COORD'
        return channel

    def _get_campaign_with_access_check(self, channel, is_write=False):
        campaign = get_object_or_404(Campaign, pk=self.kwargs['pk'])
        user = self.request.user
        if channel == 'PUBLIC_QA':
            if is_write and (not user or not user.is_authenticated):
                raise PermissionDenied("برای ارسال پرسش در باکس ابتدا وارد حساب کاربری شوید.")
            return campaign
        # کانال هماهنگی تحویل اعضا: فقط سرگروه، خریداران فعال باکس و مدیر
        if not user or not user.is_authenticated:
            raise PermissionDenied("فقط خریداران این باکس، سرگروه و مدیر به گفتگوی هماهنگی تحویل دسترسی دارند.")
        if not is_campaign_member(campaign, user):
            raise PermissionDenied("فقط خریداران این باکس، سرگروه و مدیر به گفتگوی هماهنگی تحویل دسترسی دارند.")
        return campaign

    def list(self, request, *args, **kwargs):
        channel = self._resolve_channel()
        if channel == 'DELIVERY_COORD' and (not request.user or not request.user.is_authenticated):
            return Response(
                {'detail': 'برای مشاهده گفتگوی هماهنگی تحویل ابتدا وارد حساب کاربری شوید.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        return super().list(request, *args, **kwargs)

    def create(self, request, *args, **kwargs):
        if not request.user or not request.user.is_authenticated:
            return Response(
                {'detail': 'برای ارسال پیام ابتدا وارد حساب کاربری شوید.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        return super().create(request, *args, **kwargs)

    def get_queryset(self):
        channel = self._resolve_channel()
        campaign = self._get_campaign_with_access_check(channel, is_write=False)
        return (
            Comment.objects.filter(campaign=campaign, channel=channel)
            .select_related('user', 'campaign')
            .order_by('created_at')
        )

    def perform_create(self, serializer):
        channel = self._resolve_channel()
        campaign = self._get_campaign_with_access_check(channel, is_write=True)
        serializer.save(user=self.request.user, campaign=campaign, channel=channel)

        if self.request.user != campaign.leader:
            Notification.objects.create(
                user=campaign.leader,
                title="پرسش عمومی جدید در باکس" if channel == 'PUBLIC_QA' else "پیام جدید در هماهنگی تحویل",
                message=(
                    f"پرسش جدیدی در بخش پرسش‌وپاسخ عمومی باکس «{campaign.product_name}» ثبت شد."
                    if channel == 'PUBLIC_QA'
                    else f"پیام جدیدی در کانال هماهنگی تحویل باکس «{campaign.product_name}» ارسال شد."
                ),
            )


@extend_schema(
    tags=['Reviews'],
    summary='ثبت امتیاز و نظر خریدار برای سرگروه بر اساس شناسه مشارکت',
    request=LeaderRatingSerializer,
    responses={
        201: inline_serializer(
            name='ParticipationReviewResponse',
            fields={
                'detail': serializers.CharField(),
                'rating': LeaderRatingSerializer(),
                'leader_rating_avg': serializers.FloatField(allow_null=True),
                'leader_rating_count': serializers.IntegerField(),
            },
        )
    },
)
class ParticipationReviewCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        participation = get_object_or_404(
            Participation.objects.select_related('campaign', 'campaign__leader'),
            pk=pk,
        )
        campaign = participation.campaign

        if participation.user_id != request.user.id:
            return Response(
                {'detail': 'فقط خریدار همین سهم می‌تواند برای این مشارکت امتیاز ثبت کند.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        if participation.is_refunded:
            return Response(
                {'detail': 'برای مشارکت‌های لغوشده یا بازگشت‌وجه امکان ثبت امتیاز وجود ندارد.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if campaign.leader_id == request.user.id:
            return Response(
                {'detail': 'سرگروه نمی‌تواند به خودش امتیاز دهد.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not participation.is_received and campaign.status != 'delivered':
            return Response(
                {'detail': 'ثبت امتیاز تنها پس از تایید تحویل کالا امکان‌پذیر است.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if LeaderRating.objects.filter(campaign=campaign, rater=request.user).exists():
            return Response(
                {'detail': 'شما قبلاً برای این باکس امتیاز و نظر ثبت کرده‌اید.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payload = {
            'score': request.data.get('score', request.data.get('rating')),
            'comment': request.data.get('comment', ''),
        }
        serializer = LeaderRatingSerializer(data=payload)
        serializer.is_valid(raise_exception=True)
        rating = serializer.save(campaign=campaign, rater=request.user, leader=campaign.leader)

        agg = LeaderRating.objects.filter(leader=campaign.leader).aggregate(avg=Avg('score'), count=Count('id'))
        Notification.objects.create(
            user=campaign.leader,
            title='نظر و امتیاز خریدار تاییدشده',
            message=f'یکی از خریداران باکس «{campaign.product_name}» پس از تحویل کالا امتیاز {rating.score} از ۵ ثبت کرد.',
        )

        return Response({
            'detail': 'امتیاز و نظر شما با موفقیت ثبت شد.',
            'rating': LeaderRatingSerializer(rating).data,
            'leader_rating_avg': round(agg['avg'], 1) if agg['avg'] is not None else None,
            'leader_rating_count': agg['count'] or 0,
        }, status=status.HTTP_201_CREATED)


@extend_schema(
    tags=['Reviews'],
    summary='مشاهده عمومی میانگین امتیاز و نظرات تاییدشده یک سرگروه',
    responses={
        200: inline_serializer(
            name='LeaderReviewsResponse',
            fields={
                'leader_id': serializers.IntegerField(),
                'leader_name': serializers.CharField(),
                'rating_avg': serializers.FloatField(allow_null=True),
                'rating_count': serializers.IntegerField(),
                'reviews': LeaderRatingSerializer(many=True),
            },
        )
    },
)
class LeaderReviewsListView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, pk):
        leader = get_object_or_404(Student, pk=pk)
        reviews_qs = (
            LeaderRating.objects.filter(leader=leader)
            .select_related('rater', 'campaign', 'leader')
            .order_by('-created_at')
        )
        agg = reviews_qs.aggregate(avg=Avg('score'), count=Count('id'))
        leader_name = f"{leader.first_name} {leader.last_name}".strip() or 'سرگروه'
        return Response({
            'leader_id': leader.id,
            'leader_name': leader_name,
            'rating_avg': round(agg['avg'], 1) if agg['avg'] is not None else None,
            'rating_count': agg['count'] or 0,
            'reviews': LeaderRatingSerializer(reviews_qs[:50], many=True).data,
        })


@extend_schema(
    tags=['Wallet'],
    summary='گزارش تحلیلی صرفه‌جویی ماهانه و ترمی کاربر بر اساس مشارکت‌های واقعی',
    responses={
        200: inline_serializer(
            name='WalletSavingsAnalyticsResponse',
            fields={
                'this_month_savings': serializers.IntegerField(),
                'total_term_savings': serializers.IntegerField(),
                'total_spent': serializers.IntegerField(),
                'total_participations': serializers.IntegerField(),
                'avg_discount_percent': serializers.FloatField(),
                'monthly_series': serializers.ListField(child=serializers.DictField()),
            },
        )
    },
)
class WalletSavingsAnalyticsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def _estimate_retail_unit_price(self, campaign):
        # استخراج قیمت مرجع در صورت ثبت در لینک (#retail=...) یا برآورد محافظه‌کارانه ۲۵٪ تخفیف عمده
        link = campaign.product_link or ''
        match = re.search(r'[#&?]retail=(\d+)', link)
        if match:
            val = int(match.group(1))
            if val > campaign.unit_price:
                return val
        return int(round(campaign.unit_price / 0.78)) if campaign.unit_price > 0 else 0

    def get(self, request):
        now = timezone.localtime(timezone.now())
        participations = list(
            Participation.objects.filter(user=request.user, is_refunded=False)
            .select_related('campaign')
            .order_by('joined_at')
        )

        # ساخت ۶ ماه اخیر
        month_buckets = {}
        ordered_keys = []
        y, m = now.year, now.month
        for _ in range(6):
            key = (y, m)
            ordered_keys.append(key)
            month_buckets[key] = {'savings': 0, 'total_spent': 0, 'count': 0}
            m -= 1
            if m == 0:
                m = 12
                y -= 1
        ordered_keys.reverse()

        month_names_en_fa = {
            1: 'ژانویه', 2: 'فوریه', 3: 'مارس', 4: 'آوریل', 5: 'مه', 6: 'ژوئن',
            7: 'ژوئیه', 8: 'اوت', 9: 'سپتامبر', 10: 'اکتبر', 11: 'نوامبر', 12: 'دسامبر',
        }

        total_term_savings = 0
        total_spent = 0
        this_month_savings = 0
        total_retail = 0

        for p in participations:
            cost = int(p.total_cost)
            retail_unit = self._estimate_retail_unit_price(p.campaign)
            retail_total = int(retail_unit * p.reserved_shares)
            saving = max(0, retail_total - cost)

            total_spent += cost
            total_retail += retail_total
            total_term_savings += saving

            joined_local = timezone.localtime(p.joined_at)
            key = (joined_local.year, joined_local.month)
            if key == (now.year, now.month):
                this_month_savings += saving
            if key in month_buckets:
                month_buckets[key]['savings'] += saving
                month_buckets[key]['total_spent'] += cost
                month_buckets[key]['count'] += 1

        avg_discount_percent = (
            round(((total_retail - total_spent) / total_retail) * 100, 1)
            if total_retail > total_spent and total_retail > 0
            else 0.0
        )

        monthly_series = [
            {
                'month_key': f'{ky:04d}-{km:02d}',
                'label': month_names_en_fa.get(km, str(km)),
                'savings': month_buckets[(ky, km)]['savings'],
                'total_spent': month_buckets[(ky, km)]['total_spent'],
                'count': month_buckets[(ky, km)]['count'],
            }
            for (ky, km) in ordered_keys
        ]

        return Response({
            'this_month_savings': this_month_savings,
            'total_term_savings': total_term_savings,
            'total_spent': total_spent,
            'total_participations': len(participations),
            'avg_discount_percent': avg_discount_percent,
            'monthly_series': monthly_series,
        })


class ProductRequestListCreateView(generics.ListCreateAPIView):
    serializer_class = ProductRequestSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        return (
            ProductRequest.objects.select_related('created_by')
            .annotate(votes_num=Count('voters', distinct=True))
            .order_by('-votes_num', '-created_at')
        )

    def list(self, request, *args, **kwargs):
        items = list(self.get_queryset())
        voted_ids = set()
        if request.user and request.user.is_authenticated:
            voted_ids = set(
                request.user.voted_product_requests.values_list('id', flat=True)
            )
        serializer = self.get_serializer(
            items,
            many=True,
            context={'request': request, 'voted_request_ids': voted_ids},
        )
        return Response(serializer.data)

    def perform_create(self, serializer):
        obj = serializer.save(created_by=self.request.user)
        # پیشنهاددهنده به صورت خودکار اولین رای را به نیاز خودش می‌دهد
        obj.voters.add(self.request.user)


@extend_schema(
    tags=['Wishlist'],
    summary='ثبت یا لغو رای برای پیشنهاد کالای خوابگاهی (Toggle)',
    request=None,
    responses={
        200: inline_serializer(
            name='ProductRequestVoteResponse',
            fields={
                'id': serializers.IntegerField(),
                'votes_count': serializers.IntegerField(),
                'has_voted': serializers.BooleanField(),
                'detail': serializers.CharField(),
            },
        )
    },
)
class ProductRequestVoteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        item = get_object_or_404(ProductRequest, pk=pk)
        if item.voters.filter(pk=request.user.id).exists():
            item.voters.remove(request.user)
            has_voted = False
            msg = 'رای شما برداشته شد.'
        else:
            item.voters.add(request.user)
            has_voted = True
            msg = 'رای شما ثبت شد.'
        return Response({
            'id': item.id,
            'votes_count': item.voters.count(),
            'has_voted': has_voted,
            'detail': msg,
        })


class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user).order_by('-created_at')[:20]


@extend_schema(
    tags=['Notifications'],
    summary='علامت‌گذاری همه اعلان‌های کاربر به‌عنوان خوانده‌شده',
    request=None,
    responses={
        200: inline_serializer(
            name='MarkNotificationsReadResponse',
            fields={'detail': serializers.CharField()},
        )
    },
)
class MarkNotificationsReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({"detail": "خوانده شد."})


@extend_schema(
    tags=['Admin'],
    summary='آمار کلان، تفکیک دسته‌ها/وضعیت‌ها و روند ۷ روزه گردش مالی (فقط ادمین)',
    responses={
        200: inline_serializer(
            name='AdminStatsResponse',
            fields={
                'total_users': serializers.IntegerField(),
                'active_users': serializers.IntegerField(),
                'total_wallet': serializers.IntegerField(),
                'total_transactions': serializers.IntegerField(),
                'total_settled_volume': serializers.IntegerField(),
                'total_campaigns': serializers.IntegerField(),
                'active_campaigns': serializers.IntegerField(),
                'waiting_pickup_campaigns': serializers.IntegerField(),
                'ready_for_pickup_campaigns': serializers.IntegerField(),
                'completed_campaigns': serializers.IntegerField(),
                'delivered_campaigns': serializers.IntegerField(),
                'expired_campaigns': serializers.IntegerField(),
                'open_disputes_count': serializers.IntegerField(),
                'daily_financials': serializers.ListField(child=serializers.DictField()),
                'category_breakdown': serializers.ListField(child=serializers.DictField()),
                'status_breakdown': serializers.ListField(child=serializers.DictField()),
            },
        )
    },
)
class AdminStatsView(APIView):
    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        expire_overdue_campaigns()

        user_agg = Student.objects.aggregate(
            total_users=Count('id'),
            active_users=Count('id', filter=Q(is_active=True)),
            total_wallet=Coalesce(Sum('wallet_balance'), 0),
        )
        total_transactions = (
            PaymentTransaction.objects.filter(is_paid=True)
            .aggregate(total=Coalesce(Sum('amount'), 0))['total']
        )
        total_settled_volume = (
            Campaign.objects.filter(is_settled=True)
            .aggregate(total=Coalesce(Sum('settled_amount'), 0))['total']
        )

        status_rows = Campaign.objects.values('status').annotate(count=Count('id'))
        status_counts = {row['status']: row['count'] for row in status_rows}
        total_campaigns = sum(status_counts.values())

        status_breakdown = [
            {
                'status': key,
                'label': label,
                'count': status_counts.get(key, 0),
            }
            for key, label in Campaign.STATUS_CHOICES
        ]

        category_rows = Campaign.objects.values('category').annotate(
            count=Count('id'),
            total_value=Coalesce(Sum('gross_price'), 0),
        )
        category_map = {row['category']: row for row in category_rows}
        category_breakdown = [
            {
                'category': key,
                'label': label,
                'count': category_map.get(key, {}).get('count', 0),
                'total_value': int(category_map.get(key, {}).get('total_value', 0) or 0),
            }
            for key, label in Campaign.CATEGORY_CHOICES
        ]

        today = timezone.localdate()
        start_date = today - timedelta(days=6)
        start_dt = timezone.make_aware(datetime.combine(start_date, time.min))

        daily_rows = (
            WalletTransaction.objects.filter(created_at__gte=start_dt)
            .annotate(day=TruncDate('created_at'))
            .values('day')
            .annotate(
                topup=Coalesce(Sum('amount', filter=Q(transaction_type='topup')), 0),
                reserve=Coalesce(Sum('amount', filter=Q(transaction_type='reserve')), 0),
                payout=Coalesce(Sum('amount', filter=Q(transaction_type='payout')), 0),
                refund=Coalesce(Sum('amount', filter=Q(transaction_type='refund')), 0),
            )
        )
        daily_map = {row['day']: row for row in daily_rows}
        daily_financials = []
        for offset in range(7):
            current_day = start_date + timedelta(days=offset)
            row = daily_map.get(current_day, {})
            topup_val = int(row.get('topup', 0) or 0)
            reserve_val = int(row.get('reserve', 0) or 0)
            payout_val = int(row.get('payout', 0) or 0)
            refund_val = int(row.get('refund', 0) or 0)
            daily_financials.append({
                'date': current_day.isoformat(),
                'topup': topup_val,
                'reserve': reserve_val,
                'payout': payout_val,
                'refund': refund_val,
                'total_volume': topup_val + reserve_val + payout_val + refund_val,
            })

        return Response({
            'total_users': user_agg['total_users'] or 0,
            'active_users': user_agg['active_users'] or 0,
            'total_wallet': int(user_agg['total_wallet'] or 0),
            'total_transactions': int(total_transactions or 0),
            'total_settled_volume': int(total_settled_volume or 0),
            'total_campaigns': total_campaigns,
            'active_campaigns': status_counts.get('open', 0),
            'waiting_pickup_campaigns': status_counts.get('completed', 0),
            'ready_for_pickup_campaigns': status_counts.get('ready_for_pickup', 0),
            'completed_campaigns': (
                status_counts.get('completed', 0)
                + status_counts.get('ready_for_pickup', 0)
                + status_counts.get('delivered', 0)
            ),
            'delivered_campaigns': status_counts.get('delivered', 0),
            'expired_campaigns': status_counts.get('expired', 0),
            'open_disputes_count': EscrowDispute.objects.filter(status='OPEN').count(),
            'daily_financials': daily_financials,
            'category_breakdown': category_breakdown,
            'status_breakdown': status_breakdown,
        })


@extend_schema(
    tags=['Admin'],
    summary='فهرست صفحه‌بندی‌شده باکس‌ها برای پنل مدیریت (فقط ادمین)',
    responses={
        200: inline_serializer(
            name='AdminCampaignListResponse',
            fields={
                'count': serializers.IntegerField(),
                'page': serializers.IntegerField(),
                'page_size': serializers.IntegerField(),
                'total_pages': serializers.IntegerField(),
                'results': CampaignSerializer(many=True),
            },
        )
    },
)
class AdminCampaignListView(APIView):
    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        expire_overdue_campaigns()
        queryset = get_annotated_campaigns_queryset().order_by('-created_at', '-id')

        search = (request.query_params.get('search') or '').strip()
        status_param = request.query_params.get('status')
        category_param = request.query_params.get('category')

        if status_param == 'active':
            status_param = 'open'
        if status_param in {'open', 'completed', 'ready_for_pickup', 'delivered', 'expired'}:
            queryset = queryset.filter(status=status_param)
        if category_param in {'food', 'cleaning', 'stationery', 'other'}:
            queryset = queryset.filter(category=category_param)
        if search:
            queryset = queryset.filter(
                Q(product_name__icontains=search)
                | Q(leader__first_name__icontains=search)
                | Q(leader__last_name__icontains=search)
                | Q(leader__phone_number__icontains=search)
                | Q(leader__dormitory_name__icontains=search)
            )

        items, meta = paginate_queryset(queryset, request, default_page_size=10)
        ctx = build_campaign_serializer_context(request, items)
        return Response({
            **meta,
            'results': CampaignSerializer(items, many=True, context=ctx).data,
        })


ALLOWED_PREVIEW_STORES = (
    ('digikala', 'دیجی‌کالا', ('digikala.com',)),
    ('basalam', 'باسلام', ('basalam.com',)),
    ('torob', 'ترب', ('torob.com',)),
    ('snappmarket', 'اسنپ‌مارکت', ('snapp.market', 'snappmarket.com')),
)

MAX_PREVIEW_HTML_BYTES = 262_144  # 256KB

META_TAG_RE = re.compile(r'<meta\s+[^>]*>', re.IGNORECASE)
ATTR_RE = re.compile(r'([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|\'([^\']*)\')')
TITLE_TAG_RE = re.compile(r'<title[^>]*>(.*?)</title>', re.IGNORECASE | re.DOTALL)
JSONLD_PRICE_RE = re.compile(r'"price"\s*:\s*"?(\d{4,10})"?')


def _match_allowed_store(hostname):
    host = (hostname or '').lower().strip('.')
    for store_id, store_label, domains in ALLOWED_PREVIEW_STORES:
        for domain in domains:
            if host == domain or host.endswith(f'.{domain}'):
                return store_id, store_label
    return None, None


def _extract_og_metadata(html_text, base_url):
    og_title = ''
    og_image = ''
    retail_price = None

    for tag in META_TAG_RE.findall(html_text):
        attrs = {}
        for match in ATTR_RE.finditer(tag):
            key = match.group(1).lower()
            val = match.group(2) if match.group(2) is not None else match.group(3)
            attrs[key] = unescape(val or '').strip()

        prop = (attrs.get('property') or attrs.get('name') or '').lower()
        content = attrs.get('content') or ''
        if not prop or not content:
            continue

        if prop in ('og:title', 'twitter:title') and not og_title:
            og_title = content
        elif prop in ('og:image', 'twitter:image') and not og_image:
            og_image = content
        elif prop in ('product:price:amount', 'og:price:amount') and retail_price is None:
            digits = re.sub(r'\D', '', content)
            if digits:
                val_int = int(digits)
                if 1000 <= val_int <= 500_000_000:
                    retail_price = val_int

    if not og_title:
        title_match = TITLE_TAG_RE.search(html_text)
        if title_match:
            og_title = unescape(re.sub(r'\s+', ' ', title_match.group(1))).strip()

    if og_title:
        og_title = re.sub(
            r'\s*[\|\-–—]\s*(دیجی‌کالا|دیجی کالا|باسلام|ترب|اسنپ‌مارکت|اسنپ مارکت|Digikala|Basalam|Torob).*$',
            '',
            og_title,
            flags=re.IGNORECASE,
        ).strip()

    if og_image:
        og_image = urljoin(base_url, og_image)
        img_parsed = urlparse(og_image)
        if img_parsed.scheme not in ('http', 'https'):
            og_image = ''

    if retail_price is None:
        price_match = JSONLD_PRICE_RE.search(html_text)
        if price_match:
            raw_price = int(price_match.group(1))
            if 10_000 <= raw_price <= 500_000_000:
                # دیجی‌کالا و برخی فروشگاه‌ها در JSON-LD قیمت را به ریال درج می‌کنند
                if 'digikala.com' in base_url.lower() and raw_price >= 100_000 and raw_price % 10 == 0:
                    raw_price = raw_price // 10
                retail_price = raw_price

    return og_title[:255], og_image, retail_price


@extend_schema(
    tags=['Campaigns'],
    summary='استخراج خودکار عنوان، تصویر و قیمت OpenGraph از لینک فروشگاه‌های معتبر ایرانی',
    request=inline_serializer(
        name='PreviewProductLinkInput',
        fields={'url': serializers.URLField()},
    ),
    responses={
        200: inline_serializer(
            name='PreviewProductLinkResponse',
            fields={
                'store': serializers.CharField(),
                'store_label': serializers.CharField(),
                'title': serializers.CharField(),
                'image_url': serializers.CharField(allow_blank=True),
                'retail_price': serializers.IntegerField(allow_null=True),
                'clean_url': serializers.URLField(),
            },
        )
    },
)
class PreviewProductLinkView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        raw_url = (request.data.get('url') or '').strip()
        if not raw_url:
            return Response({'detail': 'لطفاً لینک کالا را وارد کنید.'}, status=status.HTTP_400_BAD_REQUEST)

        parsed = urlparse(raw_url)
        if parsed.scheme not in ('http', 'https') or not parsed.netloc or parsed.username or parsed.password:
            return Response(
                {'detail': 'لینک واردشده معتبر نیست؛ باید با http:// یا https:// شروع شود.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if parsed.port not in (None, 80, 443):
            return Response({'detail': 'پورت لینک واردشده مجاز نیست.'}, status=status.HTTP_400_BAD_REQUEST)

        store_id, store_label = _match_allowed_store(parsed.hostname)
        if not store_id:
            return Response(
                {'detail': 'استخراج خودکار فقط برای لینک‌های دیجی‌کالا، باسلام، ترب و اسنپ‌مارکت پشتیبانی می‌شود.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        clean_url = parsed._replace(fragment='').geturl()
        headers = {
            'User-Agent': (
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
                '(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
            ),
            'Accept': 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'fa-IR,fa;q=0.9,en;q=0.7',
        }

        try:
            with requests.get(clean_url, headers=headers, timeout=5, allow_redirects=True, stream=True) as resp:
                final_parsed = urlparse(resp.url)
                final_store_id, final_store_label = _match_allowed_store(final_parsed.hostname)
                if final_parsed.scheme not in ('http', 'https') or not final_store_id:
                    return Response(
                        {'detail': 'مسیر تغییریافته این لینک خارج از فروشگاه‌های معتبر است.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if resp.status_code >= 400:
                    return Response(
                        {'detail': f'فروشگاه {store_label} اجازه خواندن خودکار صفحه را نداد؛ می‌توانید عنوان و تصویر را دستی وارد کنید.'},
                        status=status.HTTP_502_BAD_GATEWAY,
                    )

                chunks = []
                total_read = 0
                for chunk in resp.iter_content(chunk_size=16384):
                    if not chunk:
                        continue
                    chunks.append(chunk)
                    total_read += len(chunk)
                    if total_read >= MAX_PREVIEW_HTML_BYTES:
                        break
                html_text = b''.join(chunks).decode(resp.encoding or 'utf-8', errors='ignore')
        except requests.RequestException:
            return Response(
                {'detail': f'ارتباط با {store_label} برقرار نشد یا زمان پاسخ به پایان رسید؛ می‌توانید اطلاعات کالا را دستی وارد کنید.'},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        title, image_url, retail_price = _extract_og_metadata(html_text, clean_url)
        if not title and not image_url:
            return Response(
                {'detail': f'اطلاعات OpenGraph در این صفحه از {store_label} پیدا نشد؛ لطفاً عنوان کالا را دستی وارد کنید.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response({
            'store': final_store_id or store_id,
            'store_label': final_store_label or store_label,
            'title': title,
            'image_url': image_url,
            'retail_price': retail_price,
            'clean_url': clean_url,
        })