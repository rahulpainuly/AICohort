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
const document={body:new Element("body"),getElementById:id=>{assert(nodes[id],id);return nodes[id]},createElement:tag=>new Element(tag),
  createTextNode:s=>({textContent:s}),createElementNS:(_,tag)=>new Element(tag),querySelectorAll:()=>tabs};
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
