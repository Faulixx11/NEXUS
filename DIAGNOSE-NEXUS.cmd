@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || goto failed
node storage.ts diagnose
if errorlevel 1 goto failed
pause
exit /b 0
:failed
echo Bitte Node.js 24 oder 26 und die lokale Installation pruefen.
pause
exit /b 1
