from django.urls import path
from . import views

urlpatterns = [
    path('', views.CampaignListCreateView.as_view(), name='campaign-list-create'),
    path('my-dashboard/', views.MyDashboardView.as_view(), name='my-dashboard'),
    path('admin-stats/', views.AdminStatsView.as_view(), name='admin-stats'),
    path('admin/campaigns/', views.AdminCampaignListView.as_view(), name='admin-campaign-list'),
    path('preview-link/', views.PreviewProductLinkView.as_view(), name='campaign-preview-link'),
    path('verified-reviews/', views.VerifiedReviewsListView.as_view(), name='verified-reviews'),
    path('notifications/', views.NotificationListView.as_view(), name='notifications'),
    path('notifications/read/', views.MarkNotificationsReadView.as_view(), name='notifications-read'),
    path('participations/<int:pk>/', views.CancelParticipationView.as_view(), name='cancel-participation'),
    path('<int:pk>/', views.CampaignDetailView.as_view(), name='campaign-detail'),
    path('<int:pk>/participate/', views.ParticipateInCampaignView.as_view(), name='campaign-participate'),
    path('<int:pk>/comments/', views.CommentListCreateView.as_view(), name='campaign-comments'),
    path('<int:pk>/mark-ready/', views.MarkCampaignReadyView.as_view(), name='campaign-mark-ready'),
    path('<int:pk>/confirm-delivery/', views.ConfirmDeliveryView.as_view(), name='campaign-confirm-delivery'),
    path('<int:pk>/verify-pickup/', views.VerifyPickupCodeView.as_view(), name='campaign-verify-pickup'),
    path('<int:pk>/expire/', views.ExpireCampaignView.as_view(), name='campaign-expire'),
    path('<int:pk>/bookmark/', views.ToggleBookmarkView.as_view(), name='campaign-bookmark'),
    path('<int:pk>/rate/', views.RateLeaderView.as_view(), name='campaign-rate'),
]