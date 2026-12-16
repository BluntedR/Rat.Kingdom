@echo off
title Rat Kingdom - Local Server
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 goto python
start "Rat Kingdom Server" py -m http.server 8070 --bind 127.0.0.1
goto browser
:python
where python >nul 2>&1
if errorlevel 1 goto missing
start "Rat Kingdom Server" python -m http.server 8070 --bind 127.0.0.1
:browser
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8070/"
exit /b
:missing
echo Python was not found. A local HTTP server is required.
pause
