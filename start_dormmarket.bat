@echo off
setlocal EnableExtensions
title DormMarket - Full Stack Launcher

cd /d "%~dp0"

echo ==============================================================
echo   Starting DormMarket (Django + Vite Multi-User Server)
echo ==============================================================
echo.

:: 1. Start Django Backend on 0.0.0.0:8000 (LAN + dormmarket.local ready)
if exist "venv\Scripts\python.exe" (
    echo [1/2] Launching Django backend on http://0.0.0.0:8000 ...
    start "DormMarket Django API (8000)" cmd /k "cd /d "%~dp0" && venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000"
) else (
    echo [1/2] venv not found, launching Django with system python on http://0.0.0.0:8000 ...
    start "DormMarket Django API (8000)" cmd /k "cd /d "%~dp0" && python manage.py runserver 0.0.0.0:8000"
)

timeout /t 2 /nobreak >nul

:: 2. Try Port 80 for clean http://dormmarket.local if running as Admin and Port 80 is free;
::    otherwise automatically fall back to Port 5173 (http://dormmarket.local:5173)
set "VITE_PORT=5173"
set "PORT80_IN_USE=0"

netstat -ano | findstr /r /c:":80 .*LISTENING" >nul 2>&1
if %errorlevel% equ 0 set "PORT80_IN_USE=1"

net session >nul 2>&1
if %errorlevel% equ 0 (
    if "%PORT80_IN_USE%"=="0" (
        set "VITE_PORT=80"
    )
)

echo [2/2] Launching Vite frontend on 0.0.0.0:%VITE_PORT% ...
start "DormMarket Frontend (%VITE_PORT%)" cmd /k "cd /d "%~dp0frontend" && npx vite --host 0.0.0.0 --port %VITE_PORT%"

:: 3. Detect active local Wi-Fi / LAN IPv4 address for mobile phone access
set "LAN_IP="
for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$ip = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.InterfaceAlias -notmatch 'vEthernet|Loopback|VirtualBox|VMware|WSL' } | Sort-Object InterfaceMetric | Select-Object -First 1 -ExpandProperty IPAddress; if (-not $ip) { $ip = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1 -ExpandProperty IPAddress }; if ($ip) { Write-Output $ip }"`) do set "LAN_IP=%%I"

if "%VITE_PORT%"=="80" (
    set "MOBILE_URL=http://%LAN_IP%"
) else (
    set "MOBILE_URL=http://%LAN_IP%:%VITE_PORT%"
)

echo.
echo ==============================================================
echo   DormMarket is starting!
if "%VITE_PORT%"=="80" (
    echo   Primary URL : http://dormmarket.local
) else (
    echo   Primary URL : http://dormmarket.local:5173
    echo   Local URL   : http://localhost:5173
    echo   Tip: Run start_dormmarket.bat as Administrator when port 80
    echo        is free to use http://dormmarket.local without port.
)
echo   Backend API : http://127.0.0.1:8000/api/
echo --------------------------------------------------------------
if defined LAN_IP (
    powershell -NoProfile -Command "Write-Host '  Mobile Wi-Fi / Hotspot Link :' -ForegroundColor Yellow -NoNewline; Write-Host ' %MOBILE_URL%' -ForegroundColor Green"
    echo   (Connect your phone to the same Wi-Fi or Hotspot and open it)
) else (
    powershell -NoProfile -Command "Write-Host '  [INFO] No active Wi-Fi/LAN IPv4 detected. Connect Wi-Fi or Hotspot.' -ForegroundColor Yellow"
)
powershell -NoProfile -Command "Write-Host '  Mobile 4G/5G Public Tunnel  :' -ForegroundColor Cyan -NoNewline; Write-Host ' Run mobile_public_link.bat' -ForegroundColor White"
echo ==============================================================
echo.
pause
