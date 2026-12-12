@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || goto failed
node -e "process.exit([24,26].includes(Number(process.versions.node.split('.')[0])) ? 0 : 1)"
if errorlevel 1 goto failed
node updater.ts "%~1"
if errorlevel 1 goto failed
pause
exit /b 0
:failed
echo Update fehlgeschlagen. Bitte Node 24 oder 26 und das Paket pruefen.
pause
exit /b 1
