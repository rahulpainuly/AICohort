// Recheck guarded responses against primitive record fields, independent of expected phrases.
const fs=require('fs'),db=require('../index.json'),assert=require('assert/strict');
const index=new Map(db.rows.map(r=>[r.id,r]));
const rows=[];
for(const file of ['results','stress-results']){
 for(const [i,c] of require('./'+file+'.json').cases.entries()){
  const r=c.guard;
  if(!r.cites.length)continue;
  const rec=r.cites.map(id=>index.get(id)),claims=[];
  const check=(name,ok)=>claims.push([name,!!ok]);
  if(rec.length===1)check('source sentence',r.answer.includes(rec[0].text));
  else if(rec.every(a=>a.kind==='event')){
   check('count matches distinct event IDs',r.answer.includes('found '+new Set(r.cites).size+' matching'));
  }else{
   const [e,t,a,f]=rec;
   check('observation',r.answer.includes(e.text));
   check('linked response',t.event===e.id&&a.ticket===t.id&&a.text.includes(a.outcome)&&r.answer.includes(a.outcome));
   if(r.answer.includes('confirmed it helped'))check('parent confirmation',f?.action===a.id&&f.text.includes('helped'));
  }
  assert.deepEqual([...r.answer.matchAll(/\[([A-Z]\d+)\]/g)].map(m=>m[1]),r.cites);
  rows.push({file,question:i+1,claims});
 }
}
const all=rows.flatMap(r=>r.claims);
console.log('Guarded claim support checks',all.filter(x=>x[1]).length,'/',all.length,'across',rows.length,'answered questions');
fs.writeFileSync(__dirname+'/support.json',JSON.stringify(rows,null,2)+'\n');
assert(all.every(x=>x[1]));
