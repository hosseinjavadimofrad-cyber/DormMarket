import mimetypes
from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404, HttpResponse


def serve_spa_or_dist_asset(request, path=''):
    """
    سرو تک‌سروره فرانت‌اند React/Vite از پوشه frontend/dist:
    - اگر مسیر درخواستی یک فایل واقعی داخل frontend/dist باشد (assets، images، manifest.json، icon.svg)، همان فایل برگردانده می‌شود.
    - در غیر این صورت، برای تمامی مسیرهای SPA (مانند /، /market، /dashboard، /admin، /guide، /login) فایل index.html برگردانده می‌شود.
    """
    dist_dir = Path(getattr(settings, 'FRONTEND_DIST_DIR', settings.BASE_DIR / 'frontend' / 'dist')).resolve()
    if not dist_dir.is_dir():
        return HttpResponse(
            'Frontend build not found. Run "npm --prefix frontend run build" first.',
            status=503,
            content_type='text/plain; charset=utf-8',
        )

    cleaned_path = (path or '').lstrip('/')
    if cleaned_path:
        candidate = (dist_dir / cleaned_path).resolve()
        try:
            candidate.relative_to(dist_dir)
        except ValueError as exc:
            raise Http404('Invalid path') from exc

        if candidate.is_file():
            content_type, _ = mimetypes.guess_type(str(candidate))
            response = FileResponse(
                candidate.open('rb'),
                content_type=content_type or 'application/octet-stream',
            )
            if cleaned_path.startswith('assets/'):
                response['Cache-Control'] = 'public, max-age=31536000, immutable'
            return response

    index_file = dist_dir / 'index.html'
    if not index_file.is_file():
        return HttpResponse(
            'Frontend index.html not found. Run "npm --prefix frontend run build" first.',
            status=503,
            content_type='text/plain; charset=utf-8',
        )

    response = FileResponse(index_file.open('rb'), content_type='text/html; charset=utf-8')
    response['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    return response
