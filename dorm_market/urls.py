from django.conf import settings
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.static import serve
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from dorm_market.admin_exports import (
    AdminExportCampaignsCSVView,
    AdminExportTransactionsCSVView,
    AdminLedgerAuditView,
)
from dorm_market.health import HealthCheckView
from dorm_market.spa import serve_spa_or_dist_asset
from campaigns.views import (
    OpenEscrowDisputeView,
    EscrowDisputeListView,
    AdminResolveDisputeView,
    ParticipationReviewCreateView,
    LeaderReviewsListView,
    WalletSavingsAnalyticsView,
    ProductRequestListCreateView,
    ProductRequestVoteView,
)


class ThrottledTokenObtainPairView(TokenObtainPairView):
    throttle_scope = 'auth'


urlpatterns = [
    path('django-admin/', admin.site.urls),
    path('api/health/', HealthCheckView.as_view(), name='api-health'),
    path('api/accounts/', include('accounts.urls')),
    path('api/campaigns/', include('campaigns.urls')),
    path('api/participations/<int:pk>/dispute/', OpenEscrowDisputeView.as_view(), name='participation-dispute'),
    path('api/participations/<int:pk>/review/', ParticipationReviewCreateView.as_view(), name='participation-review'),
    path('api/leaders/<int:pk>/reviews/', LeaderReviewsListView.as_view(), name='leader-reviews'),
    path('api/disputes/', EscrowDisputeListView.as_view(), name='escrow-disputes'),
    path('api/admin/disputes/<int:pk>/resolve/', AdminResolveDisputeView.as_view(), name='admin-resolve-dispute'),
    path('api/wallet/savings-analytics/', WalletSavingsAnalyticsView.as_view(), name='wallet-savings-analytics'),
    path('api/wishlist/', ProductRequestListCreateView.as_view(), name='wishlist-list-create'),
    path('api/wishlist/<int:pk>/vote/', ProductRequestVoteView.as_view(), name='wishlist-vote'),
    path('api/admin/export/transactions/', AdminExportTransactionsCSVView.as_view(), name='admin-export-transactions-csv'),
    path('api/admin/export/campaigns/', AdminExportCampaignsCSVView.as_view(), name='admin-export-campaigns-csv'),
    path('api/admin/ledger-audit/', AdminLedgerAuditView.as_view(), name='admin-ledger-audit'),
    path('api-auth/', include('rest_framework.urls')),
    path('api/token/', ThrottledTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
]

if getattr(settings, 'HAS_DRF_SPECTACULAR', False):
    from drf_spectacular.views import (
        SpectacularAPIView,
        SpectacularRedocView,
        SpectacularSwaggerView,
    )
    from rest_framework.permissions import BasePermission

    class DocsAccessPermission(BasePermission):
        """در محیط Production (DEBUG=False) دسترسی به مستندات API فقط برای ادمین مجاز است."""

        def has_permission(self, request, view):
            if settings.DEBUG:
                return True
            return bool(request.user and request.user.is_authenticated and request.user.is_staff)

    urlpatterns += [
        path(
            'api/schema/',
            SpectacularAPIView.as_view(permission_classes=[DocsAccessPermission]),
            name='schema',
        ),
        path(
            'api/docs/',
            SpectacularSwaggerView.as_view(url_name='schema', permission_classes=[DocsAccessPermission]),
            name='swagger-ui',
        ),
        path(
            'api/redoc/',
            SpectacularRedocView.as_view(url_name='schema', permission_classes=[DocsAccessPermission]),
            name='redoc',
        ),
    ]

# سرو فایل‌های مدیای آپلودشده (پشتیبانی از حالت توسعه و استقرار تک‌سروره)
urlpatterns += [
    re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT}),
]

# مسیر Fallback فرانت‌اند React SPA (بدون تداخل با api/، media/، static/ و django-admin/)
urlpatterns += [
    re_path(
        r'^(?!api/|media/|static/|django-admin/|api-auth/)(?P<path>.*)$',
        serve_spa_or_dist_asset,
        name='spa-frontend',
    ),
]
