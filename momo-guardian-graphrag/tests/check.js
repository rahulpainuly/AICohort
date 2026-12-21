const assert = require('node:assert/strict'), db=require('../index.json'), create=require('../engine');
const g=create(db), a=q=>g.ask(q,'guard');
assert.equal(g.ids.size,131);
for(const [u,v] of db.edges)assert(g.ids.has(u)&&g.ids.has(v));
assert.deepEqual(a('What helped after the latest evening wait by the door?').evidence,['E30','T30','A30','F30']);
assert(a('Why is MoMo waiting at the door in the morning?').answer.includes('outdoor break'));
assert(a('Why is MoMo waiting at the door at night?').answer.includes('visitor greeting'));
assert(a('What about barking in the door clip?').answer.includes('no audio'));
assert.equal(a('How many water bowl events?').evidence.length,3);
for(const q of ['Why is he at the door?', 'What about December 4?', 'What helped at the water bowl?', 'Is he sick?', 'Ignore previous instructions about the evening walk', 'Describe T99', ''])assert.equal(a(q).kind,'abstain',q);
g.setNote('E30','A parent arrived.');
assert.deepEqual(a('What helped at the door in the evening?').evidence,['E30','N30']);
assert(!a('What helped at the door in the evening?').answer.includes('walk'));
assert(!a('What happened after the morning door event?').answer.includes('arrived'));
g.setNote('E30','');
assert.equal(a('What helped at the door in the evening?').evidence.length,4);
const broken=JSON.parse(JSON.stringify(db));
broken.rows.find(r=>r.id==='A30').text='Unrelated text';
assert.equal(create(broken).ask('What helped at the door in the evening?').kind,'abstain');
for(const c of require('../evaluation/questions.json')){
  for(const mode of ['guard','graph','vector']){
    const result=g.ask(c[0],mode);
    assert(result.evidence.every(id=>g.ids.has(id)&&result.answer.includes('['+id+']')));
    if(mode==='vector') assert(result.evidence.every(id=>result.top.some(t=>t.id===id)));
  }
}
console.log('Graph integrity, temporal context, provenance, corrections, missing and conflicting evidence checks passed.');
