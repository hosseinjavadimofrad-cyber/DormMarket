import time


class ResponseTimingAndSecurityMiddleware:
    """
    میدلور زمان‌سنجی و هدرهای امنیتی استاندارد HTTP:
    - افزودن هدر X-Response-Time-ms برای سنجش دقیق سرعت پاسخ API
    - افزودن هدرهای امنیتی پایه بدون تداخل با CORS یا رابط کاربری Swagger/ReDoc
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        start = time.perf_counter()
        response = self.get_response(request)
        elapsed_ms = (time.perf_counter() - start) * 1000.0

        response['X-Response-Time-ms'] = f'{elapsed_ms:.2f}'
        response.setdefault('X-Content-Type-Options', 'nosniff')
        response.setdefault('X-Frame-Options', 'DENY')
        response.setdefault('Referrer-Policy', 'same-origin')
        response.setdefault(
            'Permissions-Policy',
            'camera=(), microphone=(), geolocation=()',
        )
        return response
