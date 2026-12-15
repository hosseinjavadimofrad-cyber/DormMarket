from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from accounts.models import Student, PaymentTransaction
from .models import Campaign, Participation, Comment, Notification
from .serializers import CampaignSerializer, ParticipationSerializer, CommentSerializer, NotificationSerializer

class CampaignListCreateView(generics.ListCreateAPIView):
    serializer_class = CampaignSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = Campaign.objects.select_related('leader').all().order_by('-created_at')
        status_param = self.request.query_params.get('status')
        search_param = self.request.query_params.get('search')
        category_param = self.request.query_params.get('category')

        if status_param: queryset = queryset.filter(status=status_param)
        if category_param: queryset = queryset.filter(category=category_param)
        if search_param: queryset = queryset.filter(product_name__icontains=search_param)
        return queryset

    def list(self, request, *args, **kwargs):
        queryset = list(self.get_queryset())
        ordering = request.query_params.get('ordering', 'newest')
        if ordering == 'cheapest': queryset.sort(key=lambda c: c.unit_price)
        elif ordering == 'almost_full': queryset.sort(key=lambda c: (c.status != 'active', c.remaining_capacity / c.total_capacity if c.total_capacity else 1))
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def perform_create(self, serializer):
        serializer.save(leader=self.request.user)

class CampaignDetailView(generics.RetrieveDestroyAPIView):
    queryset = Campaign.objects.all()
    serializer_class = CampaignSerializer
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def destroy(self, request, *args, **kwargs):
        campaign = self.get_object()
        if campaign.leader != request.user and not request.user.is_superuser:
            return Response({'detail': 'فقط سرگروه اجازه حذف دارد.'}, status=status.HTTP_403_FORBIDDEN)

        participations = Participation.objects.filter(campaign=campaign).select_related('user')
        for p in participations:
            user = Student.objects.select_for_update().get(pk=p.user_id)
            user.wallet_balance += int(round(p.total_cost))
            user.save(update_fields=['wallet_balance'])
            if p.user != campaign.leader:
                Notification.objects.create(user=p.user, title="لغو کمپین ❌", message=f"کمپین {campaign.product_name} توسط سرگروه لغو شد و مبلغ سهم شما به کیف پولتان برگشت.")

        campaign.delete()
        return Response({'detail': 'کمپین حذف و مبالغ بازگردانده شد.'})

class ParticipateInCampaignView(generics.CreateAPIView):
    serializer_class = ParticipationSerializer
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        campaign = get_object_or_404(Campaign.objects.select_for_update(), id=self.kwargs.get('pk'))
        if campaign.status != 'active': return Response({'detail': 'تکمیل شده است.'}, status=400)
        
        requested_shares = int(request.data.get('reserved_shares', 0))
        if requested_shares <= 0 or requested_shares > campaign.remaining_capacity:
            return Response({'detail': 'موجودی کافی نیست.'}, status=400)
            
        if Participation.objects.filter(user=request.user, campaign=campaign).exists():
            return Response({'detail': 'قبلاً سهم رزرو کرده‌اید.'}, status=400)

        total_cost = int(round(requested_shares * campaign.unit_price))
        user = Student.objects.select_for_update().get(pk=request.user.pk)
        if user.wallet_balance < total_cost:
            return Response({'detail': 'موجودی ناکافی.', 'shortage': total_cost - user.wallet_balance}, status=400)

        user.wallet_balance -= total_cost
        user.save()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=user, campaign=campaign)

        Notification.objects.create(user=campaign.leader, title="مشارکت جدید 📦", message=f"یک نفر {requested_shares} سهم در باکس {campaign.product_name} شما خرید.")

        if campaign.remaining_capacity == 0:
            campaign.status = 'completed'
            campaign.save()
            for p in Participation.objects.filter(campaign=campaign):
                Notification.objects.create(user=p.user, title="تکمیل ظرفیت! 🎉", message=f"باکس {campaign.product_name} پر شد! در بخش گفتگو برای تحویل هماهنگ کنید.")
            Notification.objects.create(user=campaign.leader, title="تکمیل ظرفیت! 🎉", message=f"باکس {campaign.product_name} شما کامل شد!")

        return Response(serializer.data, status=201)

class MyDashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def get(self, request):
        created = Campaign.objects.filter(leader=request.user).order_by('-created_at')
        participations = Participation.objects.filter(user=request.user).select_related('campaign').order_by('-joined_at')
        return Response({
            'created_campaigns': CampaignSerializer(created, many=True).data,
            'my_participations': ParticipationSerializer(participations, many=True).data,
        })

class CancelParticipationView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    @transaction.atomic
    def delete(self, request, pk):
        participation = get_object_or_404(Participation.objects.select_related('campaign'), pk=pk, user=request.user)
        campaign = Campaign.objects.select_for_update().get(pk=participation.campaign_id)
        
        user = Student.objects.select_for_update().get(pk=request.user.pk)
        user.wallet_balance += int(round(participation.total_cost))
        user.save()
        participation.delete()

        if campaign.status == 'completed' and campaign.remaining_capacity > 0:
            campaign.status = 'active'
            campaign.save()
        return Response({'detail': 'لغو شد و پول برگشت.'})

class CommentListCreateView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Comment.objects.filter(campaign_id=self.kwargs['pk']).order_by('-created_at')

    def perform_create(self, serializer):
        campaign = get_object_or_404(Campaign, pk=self.kwargs['pk'])
        is_participant = Participation.objects.filter(campaign=campaign, user=self.request.user).exists()
        if not is_participant and campaign.leader != self.request.user and not self.request.user.is_superuser:
            raise permissions.exceptions.PermissionDenied("فقط خریداران این باکس و سرگروه می‌توانند چت کنند.")
        serializer.save(user=self.request.user, campaign=campaign)
        
        # نوتیفیکیشن برای اعضا
        if self.request.user != campaign.leader:
            Notification.objects.create(user=campaign.leader, title="پیام جدید در چت 💬", message=f"پیام جدیدی در باکس {campaign.product_name} ارسال شد.")

class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    def get_queryset(self): return Notification.objects.filter(user=self.request.user).order_by('-created_at')[:20]

class MarkNotificationsReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def post(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({"detail": "خوانده شد."})

class AdminStatsView(APIView):
    permission_classes = [permissions.IsAdminUser]
    def get(self, request):
        return Response({
            'total_users': Student.objects.count(),
            'total_wallet': sum(u.wallet_balance for u in Student.objects.all()),
            'active_campaigns': Campaign.objects.filter(status='active').count(),
            'completed_campaigns': Campaign.objects.filter(status='completed').count(),
            'total_transactions': sum(t.amount for t in PaymentTransaction.objects.filter(is_paid=True))
        })