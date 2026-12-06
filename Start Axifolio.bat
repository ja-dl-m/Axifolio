@echo off
rem Double-click to start Axifolio on Windows. It runs in the background (no window)
rem and opens the editor in your browser. To stop it, double-click "Stop Axifolio.bat".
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
node -e "process.exit(Number(process.versions.node.split('.')[0]) < 18 ? 1 : 0)"
if errorlevel 1 (
  echo.
  echo   Axifolio needs Node.js 18 or newer. Opening the download page: install the "LTS" version.
  echo.
  start "" "https://nodejs.org/en/download"
  pause
  exit /b 1
)
set "AXI_DIR=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s = [char]34 + (Join-Path $env:AXI_DIR 'server.js') + [char]34; Start-Process -FilePath 'node' -ArgumentList $s, '--open' -WorkingDirectory $env:AXI_DIR -WindowStyle Hidden"
