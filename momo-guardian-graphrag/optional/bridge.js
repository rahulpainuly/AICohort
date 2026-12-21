// Return only the retrieved context, never the test labels or gold answers.
const index=require('../index.json'), model=require('../engine')(index);
const q=require('fs').readFileSync(0,'utf8');
const run=model.ask(q);
const docs=run.evidence.map(id=>{
  const {text,source,file,kind}=model.ids.get(id);return {id,text,source,file,kind};
});
console.log(JSON.stringify({docs,answer:run.answer,note:run.note,edges:run.trace}));
