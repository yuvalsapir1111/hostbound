@echo off
title HOSTBOUND
rem Starts the little local server the game needs, then opens it in your browser.
rem Keep the minimised "HOSTBOUND server" window open while you play; close it when done.
cd /d "%~dp0"
start "HOSTBOUND server" /min powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port 8765
timeout /t 2 /nobreak >nul
start "" "http://localhost:8765/"
