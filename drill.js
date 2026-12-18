// Kombinace: a drill that pairs a preposition with a random noun, so the case is practised on many words, not one phrase.
// Each preposition is one card side in the scheduler ("kombinace|nad + …#r"); the noun changes every time it comes up.
// Pure data and functions with no DOM access, so tests/ can load this file in Node.
(function(root){
// [preposition, case it takes for kde? / about / after, English]
const PREPS=[
 ["v","lokál","in"],["na","lokál","on, at"],["o","lokál","about"],["po","lokál","after"],
 ["nad","instrumentál","above"],["pod","instrumentál","under"],["před","instrumentál","in front of, before"],["za","instrumentál","behind"],["mezi","instrumentál","between"]];
// [1st case, lokál, instrumentál, English, prepositions that make sense with it, optional English phrases]. "ve" means v, written ve.
const PLACE="o nad pod před za mezi";
const NOUNS=[
 ["ta řeka","řece","řekou","the river","na "+PLACE,{na:"on the river"}],
 ["ta ruka","ruce","rukou","the hand","v o"],
 ["ta škola","škole","školou","the school","ve po "+PLACE,{v:"at school",po:"after school"}],
 ["ta banka","bance","bankou","the bank","v "+PLACE],
 ["ta pošta","poště","poštou","the post office","na "+PLACE],
 ["ta kavárna","kavárně","kavárnou","the café","v "+PLACE],
 ["ta restaurace","restauraci","restaurací","the restaurant","v "+PLACE],
 ["Praha","Praze","Prahou","Prague","v o nad"],
 ["Amerika","Americe","Amerikou","America","v o"],
 ["ta lekce","lekci","lekcí","the lesson","na o po před",{před:"before the lesson"}],
 ["ten dům","domě","domem","the house","v "+PLACE],
 ["ten most","mostě","mostem","the bridge","na "+PLACE,{na:"on the bridge"}],
 ["ten stůl","stole","stolem","the table","na o nad pod před za",{na:"on the table"}],
 ["ten obchod","obchodě","obchodem","the shop","v "+PLACE],
 ["ten kostel","kostele","kostelem","the church","v "+PLACE],
 ["ten park","parku","parkem","the park","v "+PLACE],
 ["ten oběd","obědě","obědem","lunch","na o po před",{před:"before lunch"}],
 ["ten koncert","koncertě","koncertem","the concert","na o po před",{před:"before the concert"}],
 ["to město","městě","městem","the town","ve po nad pod před za",{po:"around the town"}],
 ["to kino","kině","kinem","the cinema","v po "+PLACE],
 ["to divadlo","divadle","divadlem","the theatre","v po "+PLACE],
 ["to náměstí","náměstí","náměstím","the square","na o před za",{na:"in the square"}],
 ["to nádraží","nádraží","nádražím","the station","na "+PLACE]
];
const CASE={lokál:1,instrumentál:2};
const preps=n=>n[4].split(" ").map(p=>p==="ve"?"v":p);
const nounsFor=p=>NOUNS.filter(n=>preps(n).includes(p));
function form(p,n){const f=n[CASE[PREPS.find(x=>x[0]===p)[1]]];return (p==="v"&&n[4].split(" ").includes("ve")?"ve":p)+" "+f}
// One question for preposition p, using rnd() in [0,1) to pick the noun(s).
function make(p,rnd){
  const P=PREPS.find(x=>x[0]===p),list=nounsFor(p),pick=()=>list.splice(Math.floor(rnd()*list.length),1)[0];
  if(p==="mezi"){const a=pick(),b=pick();
    return {front:`mezi + ${a[0]}, ${b[0]}`,back:`mezi ${a[2]} a ${b[2]}`,en:`between ${a[3]} and ${b[3]}`,kase:P[1]}}
  const n=pick();
  return {front:`${p} + ${n[0]}`,back:form(p,n),en:(n[5]&&n[5][p])||`${p==="na"?"at":P[2].split(",")[0]} ${n[3]}`,kase:P[1]};
}
// Deterministic random numbers from a string, so a question stays the same across re-renders and reloads.
function rng(seed){let h=2166136261;for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);
  return ()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296}}
const deck={id:"kombinace",name:"Kombinace",sub:"předložka + podstatné jméno · lokál, instrumentál",drill:true,
  cards:PREPS.map(([p,c,en])=>[p+" + …",`${en} (+ ${c})`])};
const DRILL={PREPS,NOUNS,nounsFor,make,rng,deck,prep:cz=>cz.replace(/ \+ …$/,"")};
if(typeof module!=="undefined"&&module.exports)module.exports=DRILL;else root.DRILL=DRILL;
})(this);
