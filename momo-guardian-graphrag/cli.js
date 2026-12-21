const model = require('./engine.js')(require('./index.json'));
const question = process.argv.slice(2).join(' ');
if (!question) {console.error('Usage: node cli.js "What worked the last time MoMo brought a ball?"');process.exit(1)}
for(const mode of ['vector','graph','guard']){
  const r=model.ask(question,mode);
  console.log('\n'+mode.toUpperCase()+'  '+r.ms.toFixed(2)+' ms\n'+r.answer+' '+r.note);
  for(const id of r.evidence) console.log(id,model.ids.get(id).text);
}
