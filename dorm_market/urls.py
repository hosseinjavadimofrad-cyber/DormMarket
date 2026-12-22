from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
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


class ThrottledTokenObtainPairView(TokenObtainPairView):
    throttle_scope = 'auth'


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/health/', HealthCheckView.as_view(), name='api-health'),
    path('api/accounts/', include('accounts.urls')),
    path('api/campaigns/', include('campaigns.urls')),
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

    urlpatterns += [
        path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
        path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
        path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    ]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
