@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || goto failed
node -e "process.exit([24,26].includes(Number(process.versions.node.split('.')[0])) ? 0 : 1)"
if errorlevel 1 goto missing
node storage.ts check
if errorlevel 11 goto failed
if errorlevel 10 goto running
if errorlevel 1 goto failed
if exist "dist\index.html" goto launch
if exist "node_modules\.bin\vite.cmd" goto build
echo Fehlende Pakete gemaess package-lock.json mit npm installieren?
choice /C JN /M "Einrichtung starten"
if errorlevel 2 goto failed
call npm ci --ignore-scripts
if errorlevel 1 goto failed
:build
call npm run build
if errorlevel 1 goto failed
:launch
node server.ts --open
if errorlevel 1 goto failed
exit /b 0
:running
start "" "http://127.0.0.1:4317"
exit /b 0
:missing
echo Bitte Node.js 24 LTS oder 26 von https://nodejs.org installieren.
:failed
echo NEXUS konnte nicht starten. Bitte die Meldung oben pruefen.
pause
exit /b 1
