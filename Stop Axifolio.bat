@echo off
rem Double-click to stop Axifolio when you're done editing (save your work first).
title Stop Axifolio
set "AXI_DIR=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s = Join-Path $env:AXI_DIR 'server.js'; $p = @(Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -and $_.CommandLine.Contains($s) }); $p | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; if ($p.Count) { '  Axifolio has stopped.' } else { '  Axifolio was not running.' }"
timeout /t 3 >nul
