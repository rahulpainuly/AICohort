from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from optional.graph import retrieve, compose

s=retrieve({'question':'What helped at the door in the evening?'})
assert 'evening walk' in compose(s)['output']
assert compose(dict(s,plan=['bad']))==compose(s)
assert compose(dict(s,plan=['F30','E30','A30','T30']))['output'].splitlines()[0].endswith('[F30]')
assert not retrieve({'question':'Is he sick?'})['docs']
print('Bridge and citation validation passed.')
