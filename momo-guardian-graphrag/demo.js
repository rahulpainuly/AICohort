// A repeatable walkthrough that executes the same queries as the browser.
const g = require('./engine')(require('./index.json'));
const results=require('./evaluation/results.json');
const frames=[];
function step(label,heading,caption,body){
  const frame={label,heading,caption,body};
  frames.push(frame);
  if(process.argv.includes('--record'))console.log(JSON.stringify(frame));
  else console.log('\n'+label+'   '+heading+'\n'+body.join('\n')+'\n'+caption);
}
function answer(prompt,label,caption){
 const r=g.ask(prompt);
 step('ASK MOMO',label,caption,['> '+prompt,r.answer,r.note].filter(Boolean));
 return r;
}
step('WEEK 02     /     RAHUL PAINULY','MoMo Guardian 2.0','A local GraphRAG assistant for pet parents. The home log is synthetic.','Why is MoMo at the door?|The same observation can have different explanations.|Let’s look up what actually helped.'.split('|'));
step('INGESTION','Build a searchable memory','I used Python and NumPy to learn 48-dimensional embeddings from the corpus. Each record keeps its ID.',
  ['> load corpus','Indexed '+g.ids.size+' records with '+[...g.outgoing.values()].flat().length+' connections.','CSV observations   /   Markdown routines   /   JSON tickets','One record or routine section per chunk.']);
answer('What helped at the door in the morning?','Morning at the door','The graph follows a specific morning event to the response that a parent confirmed.');
const evening=answer('What helped after the latest evening wait by the door?','The same door at 6 PM','A different time retrieves a different outcome. A past response is evidence, not proof of intent.');
step('EVIDENCE','Follow every citation','Select a citation in the browser to read its source, or explore the connected records in Memory graph.',
 evening.evidence.map(id=>'['+id+']  '+g.ids.get(id).text));
answer('What did the parent confirm after the last doorbell event?','When the doorbell rings','A visitor greeting helped on this occasion. Treating every door event as a walk request would miss this case.');
const query='What worked the last time MoMo brought a ball?';
step('RAG LAB','Try the same question twice','The vector baseline can only use five neighbors. Graph retrieval also filters by event and follows explicit links.',
 ['> '+query,'VECTOR    '+g.ask(query,'vector').answer,'GRAPH    '+g.ask(query,'graph').answer]);
answer('Could you hear barking in the doorway video?','Check the source','The clip is silent. This review distinguishes an owner report from what the camera captured.');
g.setNote('E30','I checked the log. A family member had just arrived.');
answer('What helped after the latest evening wait by the door?','Add a correction','I attached a note to E30 and ran the question again. The new citation lasts for this session only.');
answer('What time is dinner on vacation in July?','Decline an unsupported request','The usual dinner schedule cannot answer a question about a trip outside the log.');
step('EVALUATION','Compare the three pipelines','These are development scores. The graph has more retrieval access, so the comparison measures complete pipelines.',
 Object.entries(results.methods).map(([k,v])=>k.toUpperCase()+'    '+v.all.join('/')+' correct     '+v.multi.join('/')+' multi-hop     '+v.unknown.join('/')+' abstentions correct'));
step('ENGINEERING','What broke and what changed','I used Codex to build the index, write the browser app, test citation paths and investigate the failures.',
 ['First stress run    '+require('./evaluation/before-fixes.json').methods.guard.all.join('/'),'Two schedule paraphrases failed. A speed question returned a sighting.','I added schedule aliases and a check for missing measurements.','Same questions after fixes    '+require('./evaluation/stress-results.json').methods.guard.all.join('/')]);
step('NEXT STEPS','Try it yourself','The app uses local retrieval and templates. A blind evaluation with real owner logs is the next test.',
 ['Open MoMo-Guardian-2.html in a browser.','Ask MoMo     →     Memory graph     →     RAG lab','No installation, cloud calls or API keys.']);
