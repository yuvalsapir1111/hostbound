@echo off
title PARAXITICAL
rem Starts the little local server the game needs, then opens it in your browser.
rem Keep the minimised "PARAXITICAL server" window open while you play; close it when done.
cd /d "%~dp0"
start "PARAXITICAL server" /min powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port 8765
timeout /t 2 /nobreak >nul
start "" "http://localhost:8765/"
