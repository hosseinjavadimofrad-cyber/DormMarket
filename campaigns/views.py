from django.db import transaction
from django.db.models import Avg, Count, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.views import APIView
from rest_framework.response import Response
from accounts.models import Student, PaymentTransaction, WalletTransaction
from .models import Campaign, Participation, Comment, Notification, Bookmark, LeaderRating
from .serializers import (
    CampaignSerializer,
    ParticipationSerializer,
    CommentSerializer,
    NotificationSerializer,
    LeaderRatingSerializer,
)
from .services import settle_campaign_to_leader, expire_campaign_by_id, expire_overdue_campaigns


def is_admin_user(user):
    return bool(user and user.is_authenticated and (user.is_staff or user.is_superuser))


def is_campaign_member(campaign, user):
    if is_admin_user(user) or campaign.leader_id == user.id:
        return True
    return Participation.objects.filter(campaign=campaign, user=user, is_refunded=False).exists()


def build_campaign_serializer_context(request, campaigns):
    leader_ids = {c.leader_id for c in campaigns}
    ratings_qs = (
        LeaderRating.objects.filter(leader_id__in=leader_ids)
        .values('leader_id')
        .annotate(avg=Avg('score'), count=Count('id'))
    )
    leader_ratings_map = {
        row['leader_id']: (round(row['avg'], 1) if row['avg'] is not None else None, row['count'] or 0)
        for row in ratings_qs
    }
    bookmarked_ids = set(
        Bookmark.objects.filter(user=request.user).values_list('campaign_id', flat=True)
    )
    rated_campaign_ids = set(
        LeaderRating.objects.filter(rater=request.user).values_list('campaign_id', flat=True)
    )
    return {
        'request': request,
        'leader_ratings_map': leader_ratings_map,
        'bookmarked_ids': bookmarked_ids,
        'rated_campaign_ids': rated_campaign_ids,
    }


class IsPlatformAdmin(permissions.BasePermission):
    message = 'شما مجوز دسترسی به بخش مدیریت را ندارید.'

    def has_permission(self, request, view):
        return is_admin_user(request.user)


class CampaignListCreateView(generics.ListCreateAPIView):
    serializer_class = CampaignSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        expire_overdue_campaigns()

        queryset = (
            Campaign.objects.select_related('leader')
            .prefetch_related('participation_set__user')
            .all()
            .order_by('-created_at')
        )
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
            queryset = queryset.filter(bookmarks__user=self.request.user)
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
                    c.remaining_capacity / c.total_capacity if c.total_capacity else 1,
                )
            )
        ctx = build_campaign_serializer_context(request, queryset)
        serializer = self.get_serializer(queryset, many=True, context=ctx)
        return Response(serializer.data)

    def perform_create(self, serializer):
        serializer.save(leader=self.request.user)


class CampaignDetailView(generics.RetrieveDestroyAPIView):
    queryset = Campaign.objects.select_related('leader').prefetch_related('participation_set__user').all()
    serializer_class = CampaignSerializer
    permission_classes = [permissions.IsAuthenticated]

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

        participations = (
            Participation.objects.select_for_update()
            .filter(campaign=campaign, is_refunded=False)
            .select_related('user')
        )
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
                    description=f'بازگشت وجه بابت لغو کمپین «{campaign.product_name}»',
                    reference_code=f'DEL-{campaign.id}',
                    campaign_id=campaign.id,
                )

            if p.user_id != campaign.leader_id:
                Notification.objects.create(
                    user=user,
                    title="لغو کمپین ❌",
                    message=f"کمپین «{campaign.product_name}» لغو شد و مبلغ {refund_amount:,} تومان به کیف پولتان برگشت.",
                )

        campaign.delete()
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
            return Response({'detail': 'تعداد سهم وارد شده نامعتبر است.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            requested_shares = int(raw_shares)
        except (ValueError, TypeError):
            return Response({'detail': 'تعداد سهم باید یک عدد صحیح باشد.'}, status=status.HTTP_400_BAD_REQUEST)

        if requested_shares <= 0:
            return Response({'detail': 'تعداد سهم باید حداقل ۱ عدد باشد.'}, status=status.HTTP_400_BAD_REQUEST)

        if requested_shares > campaign.remaining_capacity:
            return Response({'detail': 'ظرفیت باقی‌مانده باکس برای این تعداد سهم کافی نیست.'}, status=status.HTTP_400_BAD_REQUEST)

        if Participation.objects.filter(user=request.user, campaign=campaign, is_refunded=False).exists():
            return Response({'detail': 'قبلاً در این باکس سهم رزرو کرده‌اید.'}, status=status.HTTP_400_BAD_REQUEST)

        total_cost = requested_shares * campaign.unit_price
        user = Student.objects.select_for_update().get(pk=request.user.pk)
        if user.wallet_balance < total_cost:
            return Response(
                {'detail': 'موجودی کیف پول شما کافی نیست.', 'shortage': total_cost - user.wallet_balance},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.wallet_balance -= total_cost
        user.save(update_fields=['wallet_balance'])

        serializer = self.get_serializer(data={'reserved_shares': requested_shares})
        serializer.is_valid(raise_exception=True)
        serializer.save(user=user, campaign=campaign)

        WalletTransaction.objects.create(
            user=user,
            transaction_type='reserve',
            direction='debit',
            amount=total_cost,
            balance_after=user.wallet_balance,
            description=f'رزرو {requested_shares} سهم در باکس «{campaign.product_name}»',
            reference_code=f'CAMP-{campaign.id}',
            campaign_id=campaign.id,
        )

        if campaign.leader_id != user.id:
            Notification.objects.create(
                user=campaign.leader,
                title="مشارکت جدید 📦",
                message=f"یک نفر {requested_shares} سهم در باکس «{campaign.product_name}» شما خرید.",
            )

        if campaign.remaining_capacity == 0:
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

        return Response(serializer.data, status=status.HTTP_201_CREATED)


class MyDashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        expire_overdue_campaigns()

        created = list(
            Campaign.objects.filter(leader=request.user)
            .select_related('leader')
            .prefetch_related('participation_set__user')
            .order_by('-created_at')
        )
        participations = list(
            Participation.objects.filter(user=request.user)
            .select_related('campaign', 'campaign__leader', 'user')
            .order_by('-joined_at')
        )
        serializer_ctx = build_campaign_serializer_context(request, created)
        return Response({
            'created_campaigns': CampaignSerializer(created, many=True, context=serializer_ctx).data,
            'my_participations': ParticipationSerializer(participations, many=True, context=serializer_ctx).data,
        })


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

        refund_amount = int(participation.total_cost)
        user = Student.objects.select_for_update().get(pk=request.user.pk)
        user.wallet_balance += refund_amount
        user.save(update_fields=['wallet_balance'])

        WalletTransaction.objects.create(
            user=user,
            transaction_type='refund',
            direction='credit',
            amount=refund_amount,
            balance_after=user.wallet_balance,
            description=f'بازگشت وجه بابت لغو رزرو در باکس «{campaign.product_name}»',
            reference_code=f'CANCEL-{campaign.id}',
            campaign_id=campaign.id,
        )

        shares = participation.reserved_shares
        participation.delete()

        if campaign.leader_id != user.id:
            Notification.objects.create(
                user=campaign.leader,
                title='لغو رزرو سهم ↩️',
                message=f'رزرو {shares} سهم در باکس «{campaign.product_name}» لغو شد و ظرفیت آن مجدداً آزاد گردید.',
            )

        return Response({'detail': 'رزرو لغو شد و مبلغ به کیف پول شما برگشت.'})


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
            campaign, settled = settle_campaign_to_leader(campaign.id)

        campaign = Campaign.objects.select_related('leader').prefetch_related('participation_set__user').get(pk=campaign.id)
        ctx = build_campaign_serializer_context(request, [campaign])
        return Response({
            'detail': 'وضعیت باکس به «خریداری‌شده و آماده تحویل» تغییر یافت.' if not settled else 'باکس تحویل و تسویه نهایی شد.',
            'settled': settled,
            'campaign': CampaignSerializer(campaign, context=ctx).data,
        })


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
            Participation.objects.filter(campaign=campaign, is_refunded=False, is_received=False).update(
                is_received=True, received_at=now
            )
            campaign, settled = settle_campaign_to_leader(campaign.id)
            campaign = Campaign.objects.select_related('leader').prefetch_related('participation_set__user').get(pk=campaign.id)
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

        remaining_unconfirmed = Participation.objects.filter(
            campaign=campaign, is_refunded=False, is_received=False
        ).exists()

        settled = False
        if not remaining_unconfirmed:
            campaign, settled = settle_campaign_to_leader(campaign.id)
            detail_msg = 'دریافت سهم شما تایید شد. با تایید همه اعضا، باکس به حالت تحویل‌شده درآمد و مبلغ با سرگروه تسویه گردید.'
        else:
            if campaign.leader_id != request.user.id:
                Notification.objects.create(
                    user=campaign.leader,
                    title='تایید دریافت کالا ✅',
                    message=f'یکی از اعضای باکس «{campaign.product_name}» دریافت سهم خود را تایید کرد.',
                )
            detail_msg = 'دریافت سهم شما با موفقیت ثبت شد. پس از تایید سایر اعضا، تسویه با سرگروه انجام می‌شود.'

        campaign = Campaign.objects.select_related('leader').prefetch_related('participation_set__user').get(pk=campaign.id)
        ctx = build_campaign_serializer_context(request, [campaign])
        return Response({
            'detail': detail_msg,
            'settled': settled,
            'campaign': CampaignSerializer(campaign, context=ctx).data,
        })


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

        campaign = Campaign.objects.select_related('leader').prefetch_related('participation_set__user').get(pk=campaign.id)
        ctx = build_campaign_serializer_context(request, [campaign])
        return Response({
            'detail': 'باکس منقضی شد و مبلغ تمام مشارکت‌کنندگان به کیف پولشان بازگشت.',
            'campaign': CampaignSerializer(campaign, context=ctx).data,
        })


class ToggleBookmarkView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        campaign = get_object_or_404(Campaign, pk=pk)
        bookmark, created = Bookmark.objects.get_or_create(user=request.user, campaign=campaign)
        if not created:
            bookmark.delete()
            return Response({'bookmarked': False, 'detail': 'از لیست نشان‌شده‌ها حذف شد.'})
        return Response({'bookmarked': True, 'detail': 'به لیست نشان‌شده‌ها اضافه شد.'}, status=status.HTTP_201_CREATED)


class RateLeaderView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        campaign = get_object_or_404(Campaign, pk=pk)

        if campaign.status != 'delivered':
            return Response(
                {'detail': 'ثبت امتیاز برای سرگروه تنها پس از تحویل نهایی باکس امکان‌پذیر است.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if campaign.leader_id == request.user.id:
            return Response({'detail': 'سرگروه نمی‌تواند به خودش امتیاز دهد.'}, status=status.HTTP_400_BAD_REQUEST)

        if not Participation.objects.filter(campaign=campaign, user=request.user, is_refunded=False).exists():
            return Response(
                {'detail': 'فقط خریداران این باکس می‌توانند به سرگروه امتیاز دهند.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if LeaderRating.objects.filter(campaign=campaign, rater=request.user).exists():
            return Response({'detail': 'شما قبلاً برای این باکس امتیاز ثبت کرده‌اید.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = LeaderRatingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        rating = serializer.save(campaign=campaign, rater=request.user, leader=campaign.leader)

        agg = LeaderRating.objects.filter(leader=campaign.leader).aggregate(avg=Avg('score'), count=Count('id'))
        Notification.objects.create(
            user=campaign.leader,
            title='امتیاز اعتماد جدید ⭐',
            message=f'یکی از اعضای باکس «{campaign.product_name}» امتیاز {rating.score} از ۵ برای شما ثبت کرد.',
        )

        return Response({
            'detail': 'امتیاز شما برای سرگروه با موفقیت ثبت شد.',
            'rating': LeaderRatingSerializer(rating).data,
            'leader_rating_avg': round(agg['avg'], 1) if agg['avg'] is not None else None,
            'leader_rating_count': agg['count'] or 0,
        }, status=status.HTTP_201_CREATED)


class CommentListCreateView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def _get_campaign_with_access_check(self):
        campaign = get_object_or_404(Campaign, pk=self.kwargs['pk'])
        if not is_campaign_member(campaign, self.request.user):
            raise PermissionDenied("فقط خریداران این باکس، سرگروه و مدیر به گفتگوی هماهنگی دسترسی دارند.")
        return campaign

    def get_queryset(self):
        campaign = self._get_campaign_with_access_check()
        return Comment.objects.filter(campaign=campaign).select_related('user', 'campaign').order_by('created_at')

    def perform_create(self, serializer):
        campaign = self._get_campaign_with_access_check()
        serializer.save(user=self.request.user, campaign=campaign)

        # نوتیفیکیشن برای سرگروه
        if self.request.user != campaign.leader:
            Notification.objects.create(
                user=campaign.leader,
                title="پیام جدید در چت 💬",
                message=f"پیام جدیدی در باکس {campaign.product_name} ارسال شد.",
            )


class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user).order_by('-created_at')[:20]


class MarkNotificationsReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({"detail": "خوانده شد."})


class AdminStatsView(APIView):
    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        expire_overdue_campaigns()
        total_wallet = Student.objects.aggregate(total=Sum('wallet_balance'))['total'] or 0
        total_transactions = PaymentTransaction.objects.filter(is_paid=True).aggregate(total=Sum('amount'))['total'] or 0
        return Response({
            'total_users': Student.objects.count(),
            'total_wallet': total_wallet,
            'active_campaigns': Campaign.objects.filter(status='open').count(),
            'completed_campaigns': Campaign.objects.filter(status__in=['completed', 'ready_for_pickup', 'delivered']).count(),
            'delivered_campaigns': Campaign.objects.filter(status='delivered').count(),
            'expired_campaigns': Campaign.objects.filter(status='expired').count(),
            'total_transactions': total_transactions,
        })