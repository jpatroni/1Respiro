"""Export the standalone breathing guide for GitHub Pages (Python standard library)."""
from pathlib import Path
import re
import shutil

root = Path(__file__).resolve().parents[1]
project = root / 'unRespiro'
output = root / 'docs'
output.mkdir(exist_ok=True)
assets = ['pause.js', 'pause-background.js', 'pause-worker.js', 'pause.webmanifest',
          'pause-192.png', 'pause-512.png', 'app.css',
          'lib/bootstrap/dist/css/bootstrap.min.css',
          'media/breathing-guide.jpg', 'media/breathing-guide-audio.mp4']
for asset in assets:
    destination = output / asset
    destination.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(project / 'wwwroot' / asset, destination)

source = (project / 'Components/Pages/Home.razor').read_text(encoding='utf-8')
body = source[source.index('<main'):source.index('@code')].strip()
labels = ['Inhalá', 'Sostené', 'Exhalá', 'Sostené']
orbit = '\n'.join(
    f'<span class="orbit-label" hidden style="--turn:{index * 90}deg">'
    f'<span class="{"bottom-caption" if index == 2 else ""}">{label}</span></span>'
    for index, label in enumerate(labels))
body, count = re.subn(r'@for\s*\([^\n]+\)\s*\{.*?\n\s*\}', orbit, body, count=1, flags=re.S)
if count != 1 or '@' in body:
    raise RuntimeError('Home.razor changed: review the static export before publishing.')
html = '''<!doctype html>
<html lang="es-AR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>1Respiro</title>
<meta name="description" content="Una pausa con respiración guiada, video y audio. Demo para la hackathon.">
<meta name="theme-color" content="#080f1c">
<link rel="manifest" href="pause.webmanifest"><link rel="icon" href="pause-192.png">
<link rel="apple-touch-icon" href="pause-192.png">
<link rel="stylesheet" href="lib/bootstrap/dist/css/bootstrap.min.css">
<link rel="stylesheet" href="app.css"><link rel="stylesheet" href="unRespiro.styles.css">
</head><body>
''' + body + '''
<script type="module" src="pause.js"></script>
<script type="module" src="pause-background.js"></script>
</body></html>
'''
(output / 'index.html').write_text(html, encoding='utf-8')
(output / 'unRespiro.styles.css').write_text(
    (project / 'Components/Pages/Home.razor.css').read_text(encoding='utf-8'), encoding='utf-8')
(output / '.nojekyll').touch()
print(f'Demo exported to {output}')
