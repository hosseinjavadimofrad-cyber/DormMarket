import time

from django.db import connection
from rest_framework import permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Student
from campaigns.models import Campaign


APP_START_MONOTONIC = time.monotonic()
APP_VERSION = '2.0.0'


class HealthDatabaseSerializer(serializers.Serializer):
    status = serializers.CharField()
    engine = serializers.CharField()
    journal_mode = serializers.CharField()


class HealthStatsSerializer(serializers.Serializer):
    total_users = serializers.IntegerField()
    active_campaigns = serializers.IntegerField()


class HealthCheckResponseSerializer(serializers.Serializer):
    status = serializers.CharField()
    version = serializers.CharField()
    uptime_seconds = serializers.FloatField()
    db_latency_ms = serializers.FloatField()
    database = HealthDatabaseSerializer()
    stats = HealthStatsSerializer()


class HealthCheckView(APIView):
    """
    اندپوینت استاندارد سلامت سرویس (/api/health/):
    بررسی اتصال و تاخیر پایگاه‌داده، حالت SQLite WAL، زمان کارکرد و آمار زنده سامانه.
    """

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = []
    serializer_class = HealthCheckResponseSerializer

    def get(self, request):
        db_start = time.perf_counter()
        journal_mode = 'n/a'
        db_status = 'connected'
        http_status = status.HTTP_200_OK

        try:
            with connection.cursor() as cursor:
                if connection.vendor == 'sqlite':
                    cursor.execute('PRAGMA journal_mode;')
                    row = cursor.fetchone()
                    journal_mode = str(row[0]).lower() if row and row[0] else 'unknown'
                else:
                    cursor.execute('SELECT 1;')
                    journal_mode = connection.vendor
            total_users = Student.objects.count()
            active_campaigns = Campaign.objects.filter(status='open').count()
        except Exception:
            db_status = 'disconnected'
            total_users = 0
            active_campaigns = 0
            http_status = status.HTTP_503_SERVICE_UNAVAILABLE

        db_latency_ms = round((time.perf_counter() - db_start) * 1000.0, 2)
        uptime_seconds = round(time.monotonic() - APP_START_MONOTONIC, 2)

        payload = {
            'status': 'ok' if db_status == 'connected' else 'degraded',
            'version': APP_VERSION,
            'uptime_seconds': uptime_seconds,
            'db_latency_ms': db_latency_ms,
            'database': {
                'status': db_status,
                'engine': connection.vendor,
                'journal_mode': journal_mode,
            },
            'stats': {
                'total_users': total_users,
                'active_campaigns': active_campaigns,
            },
        }
        return Response(payload, status=http_status)
