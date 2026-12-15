from django.urls import path
from . import views

urlpatterns = [
    path('register/', views.RegisterView.as_view(), name='student-register'),
    path('me/', views.ProfileView.as_view(), name='student-profile'),
    
    # اندپوینت‌های جدید زرین‌پال
    path('wallet/request/', views.WalletTopUpRequestView.as_view(), name='wallet-request'),
    path('wallet/verify/', views.WalletTopUpVerifyView.as_view(), name='wallet-verify'),
]