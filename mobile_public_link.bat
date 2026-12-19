@echo off
setlocal EnableExtensions
chcp 65001 >nul
title DormMarket - Mobile Public HTTPS Link (4G/5G Tunnel)

cd /d "%~dp0"

echo ====================================================================
echo   DormMarket - لینک اینترنتی عمومی برای باز کردن سایت روی گوشی
echo   Public Mobile HTTPS Tunnel (Works on 4G / 5G / Any Phone)
echo ====================================================================
echo.

where ssh >nul 2>&1
if %errorlevel% neq 0 (
    powershell -NoProfile -Command "Write-Host '[ERROR] ابزار OpenSSH Client روی این ویندوز یافت نشد.' -ForegroundColor Red"
    echo Please enable "OpenSSH Client" in Windows Optional Features.
    echo.
    pause
    exit /b 1
)

:: تشخیص خودکار پورت فعال فرانت‌اند (پیش‌فرض 5173، در صورت اجرا روی پورت 80 همان انتخاب می‌شود)
set "TARGET_PORT=5173"
netstat -ano | findstr /r /c:":5173 .*LISTENING" >nul 2>&1
if %errorlevel% neq 0 (
    netstat -ano | findstr /r /c:":80 .*LISTENING" >nul 2>&1
    if %errorlevel% equ 0 set "TARGET_PORT=80"
)

powershell -NoProfile -Command "Write-Host 'راهنمای سریع اتصال با گوشی (حتی روی اینترنت سیم‌کارت 4G/5G):' -ForegroundColor Cyan"
echo   1. مطمئن شوید ابتدا فایل start_dormmarket.bat را اجرا کرده‌اید.
echo   2. چند ثانیه صبر کنید تا لینک https://....lhr.life در پایین ظاهر شود.
echo   3. آن لینک را روی گوشی موبایل باز کنید (یا QR آن را اسکن کنید).
echo   4. تا زمانی که روی گوشی تست می‌کنید، این پنجره را نبندید (بستن با Ctrl+C).
echo.
powershell -NoProfile -Command "Write-Host 'در حال برقراری تونل امن به پورت لوکال %TARGET_PORT% ...' -ForegroundColor Yellow"
echo --------------------------------------------------------------------
echo.

ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=30 -R 80:localhost:%TARGET_PORT% nokey@localhost.run

echo.
echo --------------------------------------------------------------------
powershell -NoProfile -Command "Write-Host 'اتصال تونل بسته شد. برای ساخت لینک جدید دوباره فایل را اجرا کنید.' -ForegroundColor Yellow"
echo.
pause
