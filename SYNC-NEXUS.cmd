@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || goto failed
if not defined LOCALAPPDATA goto failed
node -e "process.exit([24,26].includes(Number(process.versions.node.split('.')[0])) ? 0 : 1)"
if errorlevel 1 goto failed
node sync.ts
if errorlevel 11 goto failed
if errorlevel 10 goto launch
if errorlevel 1 goto failed
exit /b 0
:launch
cd /d "%LOCALAPPDATA%\NEXUS-GitHub\app" || goto failed
".\START-NEXUS.cmd"
exit /b 0
:failed
echo Bitte Node 24 oder 26, Git fuer Windows und Netzwerk pruefen.
pause
exit /b 1
