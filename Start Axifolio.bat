@echo off
rem Double-click to open the Axifolio window on Windows: it starts the editor,
rem opens it in your browser, and has Run / Stop buttons. Closing the window stops it.
cd /d "%~dp0"
start "" powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0scripts\launcher.ps1" -AppName "Axifolio"
