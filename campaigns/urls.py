from django.urls import path
from . import views

urlpatterns = [
    path('', views.CampaignListCreateView.as_view(), name='campaign-list-create'),
    path('my-dashboard/', views.MyDashboardView.as_view(), name='my-dashboard'),
    path('admin-stats/', views.AdminStatsView.as_view(), name='admin-stats'),
    path('notifications/', views.NotificationListView.as_view(), name='notifications'),
    path('notifications/read/', views.MarkNotificationsReadView.as_view(), name='notifications-read'),
    path('participations/<int:pk>/', views.CancelParticipationView.as_view(), name='cancel-participation'),
    path('<int:pk>/', views.CampaignDetailView.as_view(), name='campaign-detail'),
    path('<int:pk>/participate/', views.ParticipateInCampaignView.as_view(), name='campaign-participate'),
    path('<int:pk>/comments/', views.CommentListCreateView.as_view(), name='campaign-comments'),
]