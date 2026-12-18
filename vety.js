// Sentence building (Stavba vět): turns a rule from sentences.js into a question.
// Pure functions with no DOM access, so tests/ can load this file in Node (pass it the data).
(function(root){
const SING={gen:2,acc:3,loc:4,ins:5},PLUR={"gen-pl":2,"ins-pl":3};
function make(data,name,rnd){
  const {NOUNS,PLURALS,RULES}=data,rule=RULES.find(r=>r[0]===name),[cz,en,list]=rule[2][Math.floor(rnd()*rule[2].length)];
  const pool=list.split(" "),parts=[],ens=[];let last=0;
  for(const m of cz.matchAll(/\{([a-z-]+)\}/g)){
    const word=pool.splice(Math.floor(rnd()*pool.length),1)[0],pl=m[1] in PLUR,row=pl?PLURALS[word]:NOUNS[word];
    let text=cz.slice(last,m.index);
    if(!pl&&(row[6]||"").split(" ").includes("se"))text=text.replace(/(^|\s)([sS]) $/,"$1$2e ");
    const forms=[...new Set(row.slice(1,pl?4:6))],choices=[];
    while(forms.length)choices.push(forms.splice(Math.floor(rnd()*forms.length),1)[0]);
    parts.push(text,{answer:row[pl?PLUR[m[1]]:SING[m[1]]],choices});ens.push(row[0]);last=m.index+m[0].length;
  }
  parts.push(cz.slice(last));
  let i=0;return {en:en.replace(/\{\}/g,()=>ens[i++]),parts,rule:rule[1]};
}
// Deterministic random numbers from a string, so a question stays the same across re-renders, reloads and undo.
function rng(seed){let h=2166136261;for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);
  return ()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296}}
const deck=data=>({id:"vety",name:"Stavba vět",sub:"pády ve větách · tap the right form",sentences:true,cards:data.RULES.map(r=>[r[0],r[1]])});
const VETY={make,rng,deck};
if(typeof module!=="undefined"&&module.exports)module.exports=VETY;else root.VETY=VETY;
})(this);
