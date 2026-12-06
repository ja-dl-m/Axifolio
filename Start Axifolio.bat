@echo off
rem Double-click to start Axifolio on Windows. Keep the window open while you edit; close it to stop.
title Axifolio
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Axifolio needs Node.js, which isn't installed on this computer yet.
  echo   Opening the download page: install the "LTS" version, then double-click this file again.
  echo.
  start "" "https://nodejs.org/en/download"
  pause
  exit /b 1
)
node server.js --open
echo.
pause
