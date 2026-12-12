@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || goto fail
if not defined LOCALAPPDATA goto fail
if not exist desktop-files.json goto fail
node -e "process.exit([24,26].includes(Number(process.versions.node.split('.')[0])) ? 0 : 1)" || goto fail
echo NEXUS lokal installieren und Desktop-Verknuepfung erstellen.
node desktop.mjs || goto fail
"%LOCALAPPDATA%\NEXUS-Desktop\Start.cmd"
exit /b
:fail
echo Bitte ZIP komplett entpacken und Node.js 24 LTS oder 26 installieren.
pause
exit /b 1
