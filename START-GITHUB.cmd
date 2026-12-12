@echo off
setlocal DisableDelayedExpansion
if not defined LOCALAPPDATA goto failed
set "BASE=%LOCALAPPDATA%\NEXUS-GitHub"
set "REPO=https://github.com/Faulixx11/NEXUS.git"
set "GIT_TERMINAL_PROMPT=0"
set "GCM_INTERACTIVE=Never"
set "GIT_ALLOW_PROTOCOL=https"
set "PUBLIC=-c credential.helper= -c credential.interactive=false -c http.followRedirects=false -c http.extraHeader="
if not exist "%BASE%\" mkdir "%BASE%" || goto failed
cd /d "%BASE%" || goto failed
node -e "process.exit([24,26].includes(Number(process.versions.node.split('.')[0])) ? 0 : 1)" || goto failed
git --version || goto failed
if exist "app\" goto existing
choice /C JN /M "Oeffentliches Repository Faulixx11/NEXUS (main) installieren"
if not errorlevel 1 exit /b 1
if errorlevel 2 exit /b 0
node -e "const r=process.env.REPO;process.exit(require('child_process').execFileSync('git',['ls-remote','--get-url',r],{encoding:'utf8'}).trim()===r?0:1)" || goto failed
git %PUBLIC% clone --branch main --single-branch --no-tags --no-recurse-submodules -- "%REPO%" app || goto failed
cd app || goto failed
goto launch
:existing
cd app || goto failed
call :verify || goto failed
choice /C JN /M "Updates abrufen (N fuer Offline-Start)"
if not errorlevel 1 exit /b 1
if errorlevel 2 goto launch
git %PUBLIC% fetch --no-tags --no-recurse-submodules origin refs/heads/main || goto offline
git merge-base --is-ancestor HEAD FETCH_HEAD || goto failed
git merge-base --is-ancestor FETCH_HEAD HEAD && goto launch
git diff --shortstat HEAD FETCH_HEAD || goto failed
git rev-parse HEAD FETCH_HEAD || goto failed
call :release FETCH_HEAD || goto failed
choice /C JN /M "NEXUS zuerst stoppen. Fast-Forward uebernehmen"
if not errorlevel 1 exit /b 1
if errorlevel 2 goto launch
call :verify || goto failed
git merge --ff-only --no-overwrite-ignore --no-edit FETCH_HEAD || goto failed
goto launch
:offline
echo Abruf fehlgeschlagen. Lokaler Stand bleibt erhalten.
:launch
call :verify || goto failed
call :release HEAD || goto failed
git rev-parse --short HEAD || goto failed
choice /C JN /M "Diese Version starten"
if not errorlevel 1 exit /b 1
if errorlevel 2 exit /b 0
".\START-NEXUS.cmd"
exit /b 0
:verify
if not exist ".git\" exit /b 1
node -e "const g=(...a)=>require('child_process').execFileSync('git',a,{encoding:'utf8',stdio:'pipe'}).trim(); const r=process.env.REPO; process.exit(g('remote','get-url','--all','origin')===r && g('config','--get-all','remote.origin.url')===r && g('branch','--show-current')==='main' && !g('status','--porcelain') ? 0 : 1)"
exit /b %errorlevel%
:release
node -e "const files=['START-NEXUS.cmd','server.ts','package.json','dist/index.html'];const tree=require('child_process').execFileSync('git',['ls-tree','-r','%1','--',...files],{encoding:'utf8'}).split('\n');process.exit(files.every(f=>tree.some(l=>l.startsWith('100') && l.endsWith('\t'+f)))?0:1)"
exit /b %errorlevel%
:failed
echo Bitte Node 24 oder 26, Git fuer Windows, Netzwerk und lokalen Stand pruefen.
echo Nur main ohne lokale Aenderungen aus Faulixx11/NEXUS wird unterstuetzt.
pause
exit /b 1
