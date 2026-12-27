"""Build the shared sparse and latent vector index and the standalone browser app."""
import base64
import csv
import html
import json
import re
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent
DATA = ROOT / 'corpus'
STOP = 'a an is are the and at in of about on to by it do does did was were what how where which why who for me my his he with from can you that this show tell dog momo recorded usual please'.split()


def clean(text):
    return ' '.join(html.unescape(text).split())


def records():
    rows = []
    for file in sorted(DATA.glob('*.json')):
        rows += [dict(row, file=file.name) for row in json.loads(file.read_text(encoding='utf8'))]
    with (DATA / 'events.csv').open(encoding='utf8') as f:
        for e in csv.DictReader(f):
            rows.append(dict(e, kind='event', file='events.csv', source='Synthetic',
                             text=f"{e['time'].replace('T',' ')} at the {e['location']}, MoMo was {e['observation']}."))
    for block in (DATA / 'routine.md').read_text().strip().split('## ')[1:]:
        header, text = block.strip().split('\n',1)
        key, title = header.split(' ',1)
        rows.append(dict(id=key, title=title, text=text, kind='routine', source='Synthetic',file='routine.md'))
    edges=[]
    ids=set()
    for row in rows:
        if row['id'] in ids:
            raise ValueError('Duplicate '+row['id'])
        ids.add(row['id'])
        row['text']=clean(row['text'])
        if not row['text'] or len(row['text'].split()) > 90:
            raise ValueError('Split or repair '+row['id'])
        for field,label in [('event','opened'),('ticket','response'),('action','confirmed'),('routine','schedule')]:
            if row.get(field):
                edges.append([row[field],row['id'],label])
        if row['kind'] in ['event','routine','example','clip']:
            edges.append(['P1',row['id'],dict(event='observed',routine='routine',example='example',clip='sample')[row['kind']]])
    assert all(a in ids and b in ids for a,b,_ in edges)
    return rows,edges


def index():
    rows,edges=records()
    tokens=[[t for t in re.findall('[a-z0-9]+',r['text'].lower()) if t not in STOP] for r in rows]
    vocab=sorted(set().union(*tokens))
    counts=np.array([[ts.count(w) for w in vocab] for ts in tokens],float)
    idf=np.log((1+len(rows))/(1+(counts>0).sum(0)))+1
    X=counts*idf
    X/=np.maximum(np.linalg.norm(X,axis=1,keepdims=True),1e-12)
    axes=np.linalg.svd(X,full_matrices=False)[2][:48].T
    for r,v in zip(rows,X@axes):
        r['vec']=v.round(7).tolist()
    return dict(rows=rows,edges=edges,vocab=vocab,idf=idf.round(7).tolist(),axes=axes.round(7).tolist())


def bundle():
    page=(ROOT/'ui.html').read_text()
    for marker,name in [('INDEX','index.json'),('ENGINE','engine.js'),('RESULTS','evaluation/results.json'),('STRESS','evaluation/stress-results.json'),('BEFORE','evaluation/before-fixes.json')]:
        page=page.replace('/*'+marker+'*/',(ROOT/name).read_text().replace('</script>',r'<\/script>'))
    photo=base64.b64encode((ROOT/'assets/momo.jpg').read_bytes()).decode()
    for key, filename in [('C1','dog_walking_indoor.mp4'),('C2','dog_waiting_at_door.mp4'),('C3','dog_resting_indoor.mp4'),('C4','dog_drinking_water.mp4')]:
        video=base64.b64encode((ROOT/'assets/videos'/filename).read_bytes()).decode()
        page=page.replace('VIDEO_'+key,'data:video/mp4;base64,'+video)
    (ROOT/'MoMo-Guardian-2.html').write_text(page.replace('MOMO_PHOTO','data:image/jpeg;base64,'+photo),encoding='utf8')


if __name__=='__main__':
    import sys
    if '--bundle' in sys.argv:
        bundle()
    else:
        obj=index()
        (ROOT/'index.json').write_text(json.dumps(obj,separators=(',',':')))
        print(len(obj['rows']),'nodes,',len(obj['edges']),'edges')
