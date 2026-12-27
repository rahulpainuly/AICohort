// Execute the exact offline script with a minimal DOM to check interaction
// wiring. Real browser rendering and layout require a separate visual check.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync('MoMo-Guardian-2.html','utf8');
const nodes={},scripts=[...html.matchAll(/<script>([\s\S]+?)<\/script>/g)];
assert.equal(scripts.length,2);
class Element {
  constructor(tag){
    this.tag=tag;this.children=[];this.dataset={};this.style={};
    this.hidden=false;this.value='';this.textContent='';
  }
  scrollIntoView(){}
  setAttribute(k,v){this[k]=v}
  replaceChildren(...children){this.children=children}
  append(...children){this.children.push(...children)}
  add(...parts){this.append(...parts)}
  querySelectorAll(tag){return this.children.filter(e=>e.tag===tag)}
}
for(const [,tag,id] of html.matchAll(/<(\w+)[^>]*?\sid="([^"]+)"/g)){
  assert(!nodes[id]); nodes[id]=new Element(tag);
}
const tabs=Array.from(html.matchAll(/data-tab="(\w+)"/g),m=>({dataset:{tab:m[1]},setAttribute(){}}));
const clips=Array.from(html.matchAll(/data-clip="(C\d)"/g),m=>({dataset:{clip:m[1]}}));
const document={body:new Element("body"),getElementById:id=>{assert(nodes[id],id);return nodes[id]},createElement:tag=>new Element(tag),
  createTextNode:s=>({textContent:s}),createElementNS:(_,tag)=>new Element(tag),querySelectorAll:selector=>selector==='nav button'?tabs:selector==='[data-clip]'?clips:[]};
const ctx=vm.createContext({document,window:{scrollTo(){}},performance,Option:Element,setTimeout,clearTimeout});
for(const s of scripts)vm.runInContext(s[1],ctx);
const content=node=>node.textContent+(node.children||[]).map(content).join('');
assert(content(nodes.answer).includes('evening walk'));
for(const [i,phrase] of ['outdoor break','evening walk','visitor greeting','no audio','visitor greeting','enough evidence'].entries()){
  nodes.suggestions.children[i].onclick();assert(content(nodes.answer).includes(phrase),phrase);
}
nodes.suggestions.children[1].onclick();
nodes.path.children[2].onclick();assert(content(nodes.source).includes('T30'));
nodes.edit.value='Dad arrived';nodes.noteform.onsubmit({preventDefault(){}});
assert(content(nodes.answer).includes('Dad arrived'));nodes.remove.onclick();
assert(content(nodes.answer).includes('evening walk'));
nodes.openMap.onclick();assert(nodes.network.children.length>1);
assert.equal(nodes.records.children.length,131);
nodes.search.value='doorbell';nodes.search.oninput();assert.equal(nodes.records.children.length,2);
tabs[2].onclick();assert.equal(nodes.cases.children.length,30);
nodes.sets.children[1].onclick();assert.equal(nodes.cases.children.length,10);
nodes.cases.children[0].children[0].children[0].onclick();
assert(content(nodes.answer).includes('evening walk'));assert.equal(nodes.comparison.children.length,3);
console.log('Offline UI script passed. Examples, citations, corrections, graph, library, lab and replay verified.');

nodes.startTour.onclick();nodes.pause.onclick();
for(let i=0;i<12;i++)nodes.next.onclick();
assert(nodes.tour.hidden);assert.equal(nodes.ask.hidden,false);
assert(content(nodes.answer).includes('evening walk'));
console.log('All 12 guided tour steps passed.');

nodes.suggestions.children[0].onclick();
for(const phrase of ['What MoMo did','MoMo’s request','What the family did','Did it help?'])assert(content(nodes.path).includes(phrase));
nodes.path.children[2].onclick();assert(content(nodes.source).includes('T28'));assert(content(nodes.source).includes('request'));
nodes.path.children[4].onclick();assert(content(nodes.source).includes('outdoor break'));
nodes.path.children[6].onclick();assert(content(nodes.source).includes('confirmed'));
assert.equal(clips.length,4);
assert.equal((html.match(/data:video\/mp4;base64,/g)||[]).length,4);
tabs[3].onclick();assert.equal(nodes.videos.hidden,false);assert.equal(nodes.ask.hidden,true);
clips[1].onclick();assert.equal(nodes.map.hidden,false);assert(content(nodes.detail).includes('no audio'));
nodes.detail.children.at(-1).onclick();assert.equal(nodes.videos.hidden,false);
console.log('Plain-language evidence steps and all four video review links passed.');
assert.equal(nodes.activityChart.children.length,24);
assert(content(nodes.activitySummary).includes('30saved observations'));
assert(content(nodes.activityEvents).includes('6 PM to 7 PM · 8 saved observations'));
nodes.activityDate.value='2026-12-20';nodes.activityDate.onchange();
assert(content(nodes.activitySummary).includes('3saved observations'));
nodes.activityChart.children[7].onclick();assert(content(nodes.activityEvents).includes('07:25'));
nodes.activityEvents.children[1].onclick();assert(content(nodes.detail).includes('E28'));
nodes.activityChart.children[0].onclick();assert(content(nodes.activityEvents).includes('No observations were saved'));
console.log('Hourly observation totals, date filters, empty hours and evidence links passed.');
