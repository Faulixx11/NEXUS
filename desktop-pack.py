"""Run from release checkout after npm run build."""
from pathlib import Path
import json,hashlib,zipfile
files=[p for p in Path('.').glob('*.ts') if p.name!='vite.config.ts']+[p for p in Path('dist').rglob('*') if p.is_file()]+list(map(Path,['START-NEXUS.cmd','STOP-NEXUS.cmd','DIAGNOSE-NEXUS.cmd','package.json']))
assert Path('dist/index.html') in files
Path('desktop-files.json').write_text(json.dumps({f.as_posix():hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted(files)},indent=2))
with zipfile.ZipFile('docs/NEXUS-Desktop.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in files+list(map(Path,['desktop-files.json','desktop.mjs','HIER-STARTEN.cmd'])):z.write(f)
