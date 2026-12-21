const fs=require('fs'), path=require('path');
const g=require('../engine')(require('../index.json'));
const stress=process.argv.includes('--stress');
const cases=require(stress?'./stress.json':'./questions.json');
const output={methods:{}, cases:cases.map(([question,type,keys,phrase])=>({question,type,gold:keys?keys.split(' '):[],phrase}))};
for(const mode of ['vector','graph','guard']){
  const lat=[];
  for(let pass=0; pass<11;pass++){
    for(const c of output.cases){
      const r=g.ask(c.question,mode);
      if(pass)lat.push(r.ms);
      const hit=r.evidence.filter(id=>c.gold.includes(id)).length;
      const complete=c.gold.every(id=>r.evidence.includes(id));
      const ok=c.type==='unknown'? r.kind==='abstain':
         complete && r.kind==='answer' && r.answer.toLowerCase().includes(c.phrase.toLowerCase());
      c[mode]={ok,answer:r.answer,note:r.note,cites:r.evidence,hit,seed:r.candidates};
    }
  }
  const metrics={};
  const sum=fn=>output.cases.reduce((n,c)=>n+Number(fn(c)),0);
  for(const type of ['direct','multi','unknown','all']){
    const group=output.cases.filter(c=>type==='all'||c.type===type);
    metrics[type]=[group.filter(c=>c[mode].ok).length,group.length];
  }
  metrics.precision=[sum(c=>c[mode].hit),sum(c=>c[mode].cites.length)];
  metrics.recall=[metrics.precision[0],sum(c=>c.gold.length)];
  metrics.answered=sum(c=>c[mode].cites.length>0);
  metrics.p95=+lat.sort((a,b)=>a-b)[Math.ceil(lat.length*.95)-1].toFixed(3);
  output.methods[mode]=metrics;
}
console.log(output.methods);
fs.writeFileSync(path.join(__dirname,stress?'stress-results.json':'results.json'),JSON.stringify(output,null,2)+'\n');
