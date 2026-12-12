import {existsSync, mkdirSync, copyFileSync, mkdtempSync, renameSync, writeFileSync} from "node:fs"
import {join,dirname} from "node:path"
import {fileURLToPath} from "node:url"
import {createHash} from "node:crypto"
import {readFileSync} from "node:fs"
import {execFileSync} from "node:child_process"
const source=dirname(fileURLToPath(import.meta.url))
const base=join(process.env.LOCALAPPDATA,"NEXUS-Desktop")
mkdirSync(base,{recursive:true})
const manifest=readFileSync(join(source,"desktop-files.json"))
const target=join(base,createHash("sha256").update(manifest).digest("hex").slice(0,16))
const dir=existsSync(target)?target:mkdtempSync(join(base,"setup-"))
for (const [name,hash] of Object.entries(JSON.parse(manifest))){
 if(!/^(dist\/assets\/|dist\/)?[a-zA-Z0-9._-]+$/.test(name)||name.endsWith(".."))throw Error("Pfad ungueltig")
 const dst=join(dir,name)
 if(dir!==target){mkdirSync(dirname(dst),{recursive:true});copyFileSync(join(source,name),dst)}
 if(createHash("sha256").update(readFileSync(dst)).digest("hex")!==hash)throw Error("Datei fehlerhaft: "+name)
}
if(dir!==target)renameSync(dir,target)
writeFileSync(join(base,"Start.cmd"),'@echo off\r\ncd /d "%~dp0'+target.slice(base.length+1)+'" || exit /b 1\r\n".\\START-NEXUS.cmd"\r\n')
if(process.platform==="win32")try{
execFileSync("powershell.exe",["-NoProfile","-NonInteractive","-Command",`$ErrorActionPreference='Stop'; $p=Join-Path ([Environment]::GetFolderPath('Desktop')) 'NEXUS starten.lnk'; if(!(Test-Path -LiteralPath $p)){ $s=(New-Object -ComObject WScript.Shell).CreateShortcut($p); $s.TargetPath=Join-Path $env:LOCALAPPDATA 'NEXUS-Desktop\\Start.cmd'; $s.Save() }`])
}catch{console.log("Kein Desktop-Link. Start ueber "+join(base,"Start.cmd"))}
