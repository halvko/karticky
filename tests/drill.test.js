// Kombinace drill (drill.js). Run: node --test tests/*.test.js
const test=require("node:test"),assert=require("node:assert/strict");
const D=require("../drill.js");

test("every preposition has enough nouns to vary, and mezi two different ones",()=>{
  for(const [p] of D.PREPS)assert.ok(D.nounsFor(p).length>=(p==="mezi"?6:4),p);
  const r=D.rng("t");for(let i=0;i<50;i++){const q=D.make("mezi",r),[a,b]=q.back.slice(5).split(" a ");assert.notEqual(a,b)}
});

test("forms follow the case and v becomes ve where needed",()=>{
  const pick=(p,cz)=>{const n=D.NOUNS.find(n=>n[0]===cz),r=()=>D.nounsFor(p).indexOf(n)/D.nounsFor(p).length;return D.make(p,r)};
  assert.equal(pick("na","ta řeka").back,"na řece");
  assert.equal(pick("nad","ta řeka").back,"nad řekou");
  assert.equal(pick("v","ta ruka").back,"v ruce");
  assert.equal(pick("v","ta škola").back,"ve škole");
  assert.equal(pick("v","to město").back,"ve městě");
  assert.equal(pick("po","ten oběd").en,"after lunch");
  assert.equal(pick("před","ten dům").en,"in front of the house");
});

test("the same seed gives the same question; the deck has one card per preposition",()=>{
  assert.deepEqual(D.make("za",D.rng("x")),D.make("za",D.rng("x")));
  assert.equal(D.deck.cards.length,D.PREPS.length);
  for(const [cz] of D.deck.cards)assert.ok(D.PREPS.some(p=>p[0]===D.prep(cz)),cz);
});

test("every noun row is well formed",()=>{
  for(const n of D.NOUNS){assert.ok(n.length>=5&&n.slice(0,5).every(x=>typeof x==="string"&&x),n[0]);
    for(const p of n[4].split(" "))assert.ok(p==="ve"||D.PREPS.some(x=>x[0]===p),`${n[0]}: ${p}`)}
});
