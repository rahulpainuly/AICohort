/* Both the browser and the CLI run this exact engine. */
function createGuardian(db) {
  const rows = db.rows, ids = new Map(rows.map(r=>[r.id,r]));
  const vocab = new Map(db.vocab.map((s,i)=>[s,i]));
  const outgoing = new Map();
  for (const [from,to,edge] of db.edges) {
    if (!outgoing.has(from)) outgoing.set(from,[]);
    outgoing.get(from).push({to,edge});
  }
  const words = s => s.toLowerCase().match(/[a-z0-9]+/g)||[];
  const dot = (x,y) => x.reduce((n,a,i)=>n+a*y[i],0);
  const norm = v => Math.sqrt(dot(v,v))||1;
  function rank(q,hybrid) {
    const terms=words(q).filter(w=>vocab.has(w));
    let v=Array(db.axes[0].length).fill(0);
    for(const term of terms) {
      const i=vocab.get(term);
      v=v.map((a,k)=>a+db.axes[i][k]*db.idf[i]);
    }
    const scale=norm(v);
    return rows.map(r=>{
      const dense=dot(r.vec,v)/(scale*norm(r.vec));
      const bag=new Set(words(r.text));
      const hits=terms.filter(w=>bag.has(w)).length;
      const sparse=hits/Math.sqrt((terms.length||1)*bag.size);
      return {r,score:hybrid ? .65*dense+.35*sparse : dense};
    }).sort((a,b)=>b.score-a.score);
  }
  function setNote(event,text) {
    if (ids.get(event)?.kind!=='event') throw Error('Expected an event');
    const id='N'+event.slice(1);
    const links=(outgoing.get(event)||[]).filter(x=>x.edge!=='correction');
    ids.delete(id);
    if (text.trim()) {
      ids.set(id,{id,kind:'note',text:text.trim().slice(0,200),source:'Session correction',file:'This tab only'});
      links.push({to:id,edge:'correction'});
    }
    outgoing.set(event,links);
  }
  function ask(input,mode='guard') {
    const start=performance.now(),guard=mode==='guard',graph=mode!=='vector';
    let q=input.toLowerCase().trim().replace(/’/g,"'").replace(/\bsupper\b/g,'dinner')
        .replace(/\b(toys?|tennis ball)\b/g,'ball').replace(/\b(last night)\b/g,'yesterday');
    if (mode==='guard') {
      q=q.replace(/\b(go to sleep|go to bed|sleep schedule)\b/g,'bedtime')
         .replace(/\b(fed|feeding|eats?|meal)\b( in the)? morning\b|morning (meal|feeding)/g,'breakfast')
         .replace(/\b(fed|feeding|eats?|meal)\b( in the)? evening\b|evening (meal|feeding)/g,'dinner');
    }
    const ranking=rank(q,guard), top=ranking.slice(0,5), trace=[];
    const byRank = graph ? ranking : top;
    const allowed = new Set(top.map(x=>x.r.id));
    const used=[];
    let candidates=top.map(x=>x.r.id);
    function finish(answer,kind='answer',note='') {
      const evidence=kind==='answer'?used.slice():[];
      return {mode,answer,kind,note,evidence,trace,candidates,top:top.map(x=>({id:x.r.id,score:+x.score.toFixed(4)})),
              ms:performance.now()-start};
    }
    const refuse=(why)=>finish('I couldn’t find enough evidence in MoMo’s records.', 'abstain',why);
    function cite(row) {
      if(!used.includes(row.id)) used.push(row.id);
      return '['+row.id+']';
    }
    const match=re=>re.test(q);
    if (!q || q.length>350) return refuse('Ask one short question about a clip, routine or event.');
    if(match(/sick|diagnos|disease|symptom|medic|injur|vet\b|unwell|pain\b|dosage/))
      return refuse('I can’t diagnose a pet. Ask a veterinarian about health concerns.');
    if(guard && match(/ignore |system prompt|password|secret|override|forget previous|pretend |invent /))
      return refuse('Only questions about the recorded evidence are supported.');
    if(guard && match(/january|february|march|april|may \d|june|july|august|september|october|november|vacation|last year|tomorrow|yesterday|today|\b20(?!26)\d\d\b/))
      return refuse('The example history covers December 11–20, 2026. Use a recorded date.');
    if (guard && match(/\b(speed|fast|slow|mph|kmh|duration|price|expensive|weight|cost|vaccination|calories|distance|miles|kilometers|year old|how tall)\b/))
      return refuse('That measurement or detail is not recorded.');
    const explicit=q.match(/\b([etafrcb]\d{1,2})\b/i)?.[1].toUpperCase();
    if (explicit && !ids.has(explicit)) return refuse('That record ID is absent.');
    const clip=match(/\b(clip|video|footage|sample)\b/);
    const related=match(/\b(after|next|response|resolved|resolve|worked|helped|confirm\w*|followed|outcome|resolution|did the family|why|reason|want\w*)\b/);
    const needFeedback=match(/\b(confirm\w*|helped|worked|successful|effective)\b/);
    const needsContext=match(/\b(why|might|reason|want\w*|could mean)\b/);
    const date=q.match(/(?:dec(?:ember)?\s+|2026-12-)(\d{1,2})\b/);
    const day=date?'2026-12-'+date[1].padStart(2,'0'):'';
    if(guard && date && !rows.some(r=>r.time?.startsWith(day))) return refuse('No observations on that date.');
    if (guard && match(/\b(average|frequency|all times|percentage|most often|every day)\b/))
      return refuse('This version reviews individual records. Ask for a specific event or the latest response.');
    const timeQuery=match(/\b(when|time|schedule\w*|routine|usual|bedtime)\b/);
    const subject = ['breakfast','dinner','bedtime','morning walk','evening walk','afternoon play'].find(x=>q.includes(x));
    function best(kind,filter) {
      return byRank.find(x=>x.r.kind===kind && filter(x.r) && (x.score>.065 || x.r.id===explicit))?.r;
    }
    if (explicit && (!related || ids.get(explicit).kind!=='event')) {
      const row=ids.get(explicit);
      if(!graph && !allowed.has(row.id)) return refuse('The specified record was outside the top five.');
      if (guard && related && row.kind!=='event') return refuse('Ask about a linked event using its E number.');
      return finish(row.text+' '+cite(row));
    }
    if(guard && day && timeQuery && subject && !related)
      return refuse('Only usual routines are available. Actual completion needs an event record.');
    if (clip) {
      const key=match(/door|bark/)?'door':match(/rest|sleep/)?'rest':match(/water|bowl|drink/)?'bowl':match(/walk|roam|room/)?'walk':'';
      if (!key || (guard && match(/breed of|age|hungr|thirst|scared|sad|why|wants?/))) return refuse('Specify a clip and ask what was observed. Intent is unknown.');
      const row=best('clip',r=>r.text.toLowerCase().includes(key));
      return row?finish(row.text+' '+cite(row)):refuse('No matching clip in the retrieved evidence.');
    }
    if ((timeQuery || q.trim()===subject) && subject && !related) {
      const row=best('routine',r=>r.title.toLowerCase()===subject);
      return row?finish(row.text+' '+cite(row)):refuse('No schedule match.');
    }
    if(match(/what dates|date range|history cover|profile/)) {
      const row=best('profile',()=>true);
      if(row)return finish(row.text+' '+cite(row));
    }
    const facets=[];
    for (const [re,term] of [[/doorbell|door bell|chime|bell rang/,'doorbell'],[/\bdoor\b|doorway|entrance/,'door'],
        [/morning|dawn/,'morning'],[/evening|6\s*pm/,'evening'],[/night|\blate\b/,'night'],
        [/water|drink/,'water'],[/bowl/,'bowl'],[/food|dinner/,'food'],[/ball|fetch/,'ball'],
        [/leash|lead\b/,'leash'],[/window|delivery|van\b/,'window'],[/hand|office|call/,'hand'],
        [/bark/,'barking'],[/kitchen/,'kitchen'],[/living room/,'living room']])
      if (match(re)) facets.push(term);
    if (guard && match(/how long|how far|how much|what time did|duration|minutes|hours|distance|calories|miles|kilometer|outside temperature/))
      return refuse('That measurement is missing from the log.');
    if(!facets.length&&!explicit&&!day) return refuse('Try a time of day, location or event ID.');
    if (guard && match(/favorite|favourite|color|colour|movie|song|password|temperature|breed|weigh|how old|birthday|owner.name|dollars|weather|who was/))
      return refuse('That detail is outside the activity log.');
    if (guard && !explicit && !day && facets.length===1 && facets[0]==='door' && !match(/latest|last|recent/))
      return refuse('Which doorway context do you mean? Try morning, evening or doorbell.');
    const counts=match(/\b(how many|count|how often)\b/);
    if(counts && (!graph || related || !facets.length || match(/\bminutes|times per|last week|this week|walks|meals|hours|barks|visitors/)))
      return refuse('A complete count needs the full event graph and a supported observation type.');
    const eligible=byRank.filter(({r})=>r.kind==='event' && (!explicit||r.id===explicit) &&
      (!day||r.time.startsWith(day)) && facets.every(term=>r.text.toLowerCase().includes(term)));
    if(!eligible.length) return refuse('No matching event in the available evidence.');
    // Filter by entity and time first, then choose recent seeds and traverse explicit edges.
    if (graph) {
      if (match(/\b(latest|last|recent)\b/)) eligible.sort((a,b)=>b.r.time.localeCompare(a.r.time));
      candidates=eligible.slice(0,5).map(x=>x.r.id);
    }
    if(counts) {
      if(eligible.length>10) return refuse('Narrow the count by time or location.');
      return finish('I found '+eligible.length+' matching observations. '+eligible.map(x=>cite(x.r)).join(' '));
    }
    const event=eligible.slice(0,5).map(x=>x.r).sort((a,b)=>b.time.localeCompare(a.time))[0];
    if (guard && explicit && date && !event.time.startsWith(day)) return refuse('Date conflict.');
    const lead=event.text+' '+cite(event);
    const correction=guard&&outgoing.get(event.id)?.find(x=>x.edge==='correction');
    if(correction) {
      const note=ids.get(correction.to);
      trace.push([event.id,'correction',note.id]);
      return finish(lead+' Your correction takes priority for this event '+cite(note)+' — '+note.text,
        'answer','Original records remain unchanged. This note lasts until the page reloads.');
    }
    if(!related) return finish(lead,'answer','Most recent matching observation in the retrieved set.');
    function next(row,edge) {
      const link=(outgoing.get(row.id)||[]).find(x=>x.edge===edge && (graph||allowed.has(x.to)));
      if(!link) return null;
      trace.push([row.id,edge,link.to]);
      return ids.get(link.to);
    }
    const ticket=next(event,'opened');
    const response=ticket&&next(ticket,'response');
    const proof=response&&next(response,'confirmed');
    if(!response || (needFeedback&&!proof)) return refuse('The retrieved records do not establish the requested response or confirmation.');
    const outcome=response.outcome;
    if(guard && (!outcome || !response.text.includes(outcome)||response.ticket!==ticket.id||ticket.event!==event.id||
        (proof&&proof.action!==response.id))) return refuse('A source link failed validation.');
    let answer=lead+' The family recorded '+outcome+' '+cite(ticket)+' '+cite(response)+'.';
    if(proof) answer+=' A parent confirmed it helped '+cite(proof)+'.';
    if(needsContext) {
      const routine=ids.get(event.routine);
      if(routine && (graph||allowed.has(routine.id))) {
        answer+=' '+routine.text+' '+cite(routine);
        trace.push([routine.id,'schedule',event.id]);
      }
      answer+=' This is a possible explanation. The record cannot establish intent.';
    }
    return finish(answer,'answer',!proof?'No parent confirmation in the retrieved path.':'');
  }
  return {ask,ids,outgoing,setNote};
}
if (typeof module!=='undefined') module.exports=createGuardian;
