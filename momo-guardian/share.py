"""Export two independent HTML files and a presentation ZIP."""
import base64
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

import web

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "share"
MEDIA = ROOT / "docs/sample_videos"


def embed(file, mime):
    return f"data:{mime};base64," + base64.b64encode(file.read_bytes()).decode()


def page(title, body):
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>MoMo Guardian | {title}</title>
<style>{(ROOT / 'web/share.css').read_text()}</style></head>
<body><header><strong><img src="{embed(ROOT/'assets/momo.jpg','image/jpeg')}" alt="">MoMo Guardian</strong>
<span>{title}</span></header>
<main>{body}</main>
<footer>MoMo Guardian &nbsp; / &nbsp; Prototype &nbsp; · &nbsp; For observation only. Consult a veterinarian for health concerns.</footer>
</body></html>"""


def demo():
    web.build()
    app = (ROOT / "index.html").read_text()
    manual = app[app.index('<details><summary>Describe'):app.index('<footer>')]
    manual += app[app.index('<dialog'):app.index("const video = el('video')")]
    results = json.loads((MEDIA / 'result.json').read_text())
    clips = []
    for key, label, duration in [
        ('walking_indoor', 'Room patrol', '6.4'),
        ('waiting_at_door', 'At the door', '8.2'),
        ('drinking_water', 'At the bowl', '11.7'),
        ('resting_indoor', 'Resting', '5.9'),
    ]:
        path = MEDIA / f'dog_{key}.mp4'
        result = results[hashlib.sha256(path.read_bytes()).hexdigest()]
        clips.append(dict(name=label, duration=duration, result=result,
                          src=embed(path, 'video/mp4')))
    markup = (ROOT/'web/share-demo.html').read_text()
    return markup.replace('<!--MANUAL-->', manual + '</script>').replace(
        '/*VIDEOS*/', json.dumps(clips).replace('<', r'\u003c'))


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    overview = (ROOT/'web/overview.html').read_text().replace(
        'PHOTO_URL', embed(ROOT/'assets/momo.jpg', 'image/jpeg'))
    overview = overview.replace("POSTER_URL", embed(ROOT/"assets/guardian-poster.jpg", "image/jpeg"))
    overview = overview.replace("FILM_URL", embed(ROOT/"assets/guardian-demo.webm", "video/webm"))
    with ZipFile(OUT/'MoMo-Guardian.zip', 'w', ZIP_DEFLATED) as archive:
        for name, title, body in [('Overview', 'Project overview', overview),
                                  ('Demo', 'Interactive demo', demo())]:
            path = OUT / f'MoMo-Guardian-{name}.html'
            path.write_text(page(title, body), encoding='utf-8')
            archive.write(path, path.name)
