// Sentence building (sentences.js + vety.js). Run: node --test tests/*.test.js
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const V=require("../vety.js");
const D=vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..","sentences.js"),"utf8")+";({NOUNS,PLURALS,RULES})");

test("every sentence's nouns exist in the right table, with every form filled in",()=>{
  for(const [name,,sentences] of D.RULES)for(const [cz,en,list] of sentences){
    const slots=[...cz.matchAll(/\{([a-z-]+)\}/g)].map(m=>m[1]);
    assert.ok(slots.length,`${name}: ${cz} has no gap`);
    assert.equal((en.match(/\{\}/g)||[]).length,slots.length,`${name}: ${en}`);
    for(const w of list.split(" ")){
      for(const s of slots){const row=s.endsWith("-pl")?D.PLURALS[w]:D.NOUNS[w];
        assert.ok(["gen","acc","loc","ins","gen-pl","ins-pl"].includes(s),`${cz}: {${s}}`);
        assert.ok(row,`${name}: "${w}" is not in ${s.endsWith("-pl")?"PLURALS":"NOUNS"}`);
        assert.ok(row.slice(0,s.endsWith("-pl")?4:6).every(x=>typeof x==="string"&&x),w)}}
    assert.ok(list.split(" ").length>=slots.length,cz);
  }
});

test("questions put the right form among the choices, use different nouns for two gaps, and say se where needed",()=>{
  for(const [name] of D.RULES){const r=V.rng(name);for(let i=0;i<30;i++){const q=V.make(D,name,r),gaps=q.parts.filter(p=>typeof p!=="string");
    for(const g of gaps){assert.ok(g.choices.includes(g.answer));assert.equal(new Set(g.choices).size,g.choices.length);assert.ok(g.choices.length>=2,name)}
    if(gaps.length===2)assert.notEqual(gaps[0].answer,gaps[1].answer);
    assert.ok(!q.en.includes("{}"))}}
  const all=q=>q.parts.map(p=>typeof p==="string"?p:p.answer).join("");
  const seen=new Set();for(let i=0;i<300;i++)seen.add(all(V.make(D,"s + …",V.rng("se"+i))));
  assert.ok(seen.has("Jdu do kina se sestrou."));assert.ok(seen.has("Dám si kávu se skořicí."));assert.ok(seen.has("Jdu do kina s bratrem."));
  const loc=new Set();for(let i=0;i<300;i++)loc.add(all(V.make(D,"v + …",V.rng("v"+i))));
  assert.ok(loc.has("Jsem ve škole."));assert.ok(loc.has("Jsem v Praze."));assert.ok(loc.has("Bydlím ve městě."));
});

test("the same seed gives the same question; the deck has one card per rule",()=>{
  assert.deepEqual(V.make(D,"mezi + …",V.rng("x")),V.make(D,"mezi + …",V.rng("x")));
  const d=V.deck(D);assert.equal(d.cards.length,D.RULES.length);assert.equal(new Set(d.cards.map(c=>c[0])).size,d.cards.length);
});
