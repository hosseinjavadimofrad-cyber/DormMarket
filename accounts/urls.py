from django.urls import path
from . import views

urlpatterns = [
    path('register/', views.RegisterView.as_view(), name='student-register'),
    path('me/', views.ProfileView.as_view(), name='student-profile'),
    
    # اندپوینت‌های کیف پول و زرین‌پال
    path('wallet/request/', views.WalletTopUpRequestView.as_view(), name='wallet-request'),
    path('wallet/verify/', views.WalletTopUpVerifyView.as_view(), name='wallet-verify'),
    path('wallet/simulate-local/', views.WalletTopUpSimulateLocalView.as_view(), name='wallet-simulate-local'),
    path('wallet/transactions/', views.WalletTransactionListView.as_view(), name='wallet-transactions'),

    # اندپوینت‌های مدیریت کلان (فقط ادمین)
    path('admin/users/', views.AdminUserListView.as_view(), name='admin-user-list'),
    path('admin/users/<int:pk>/toggle-active/', views.AdminToggleUserActiveView.as_view(), name='admin-user-toggle-active'),
    path('admin/transactions/', views.AdminWalletTransactionListView.as_view(), name='admin-transaction-list'),
]