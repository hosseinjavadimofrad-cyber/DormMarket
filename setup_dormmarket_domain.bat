@echo off
setlocal EnableExtensions
title DormMarket - Custom Domain Setup (dormmarket.local)

:: Check Administrator privileges; self-elevate via UAC if needed
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo ==============================================================
    echo   Requesting Administrator privileges to update Windows hosts
    echo ==============================================================
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

set "HOSTS_FILE=%SystemRoot%\System32\drivers\etc\hosts"

echo ==============================================================
echo   DormMarket Local Domain Setup (dormmarket.local)
echo ==============================================================
echo.

findstr /i /c:"dormmarket.local" "%HOSTS_FILE%" >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] dormmarket.local is already configured in your Windows hosts file!
) else (
    echo Adding dormmarket.local entries to %HOSTS_FILE% ...
    >> "%HOSTS_FILE%" echo.
    >> "%HOSTS_FILE%" echo # DormMarket local development domain
    >> "%HOSTS_FILE%" echo 127.0.0.1 dormmarket.local
    >> "%HOSTS_FILE%" echo 127.0.0.1 www.dormmarket.local
    if %errorlevel% equ 0 (
        echo [OK] Successfully added:
        echo      127.0.0.1 dormmarket.local
        echo      127.0.0.1 www.dormmarket.local
    ) else (
        echo [ERROR] Could not write to hosts file. Please check antivirus or permissions.
        pause
        exit /b 1
    )
)

echo.
echo Flushing Windows DNS resolver cache...
ipconfig /flushdns >nul 2>&1

echo.
echo ==============================================================
echo   Setup Complete!
echo   Next step: Run start_dormmarket.bat and open:
echo     - http://dormmarket.local        (if port 80 is free)
echo     - http://dormmarket.local:5173   (default dev port)
echo ==============================================================
echo.
pause
