// Decides whether a PR's change to decks.js is safe to merge without review.
//   node deck-check.mjs <decks.js on main> <decks.js in the PR>
// Prints the reasons it is not, and exits 1 if there are any.
// Three checks:
//   1. The file is still pure data: only const DECKS / const RELATED, object keys, double-quoted
//      strings, punctuation and comments. Anything else (a function call, a template string) means code.
//   2. The data has the right shape: [Czech, English, optional note], unique deck ids and card ids.
//   3. No card loses its identity (deckId|Czech): that would reset its progress, so Erik decides.
import fs from "node:fs";
import vm from "node:vm";

const [basePath, headPath] = process.argv.slice(2);
const problems = [];

const WORDS = new Set(["const", "DECKS", "RELATED", "id", "name", "sub", "cards"]);
function tokenCheck(src) {
  const re = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\["\\\/bfnrtu])*"|[A-Za-z_$][\w$]*|[\[\]{},:;=]/y;
  let i = 0;
  while (i < src.length) {
    re.lastIndex = i;
    const m = re.exec(src);
    if (!m) { const line = src.slice(0, i).split("\n").length; return `decks.js line ${line}: unexpected ${JSON.stringify(src.slice(i, i + 20))}`; }
    if (/^[A-Za-z_$]/.test(m[0]) && !WORDS.has(m[0])) { const line = src.slice(0, i).split("\n").length; return `decks.js line ${line}: unexpected word "${m[0]}"`; }
    i = re.lastIndex;
  }
  return null;
}

function load(path) {
  const src = fs.readFileSync(path, "utf8");
  return vm.runInNewContext(src + "\n;({DECKS, RELATED})", Object.create(null), { timeout: 1000 });
}

const isStr = (s) => typeof s === "string" && s.trim() !== "";
function shapeCheck({ DECKS, RELATED }) {
  if (!Array.isArray(DECKS) || !DECKS.length) return ["DECKS is not a non-empty array"];
  const out = [], deckIds = new Set(), cardIds = new Set();
  for (const d of DECKS) {
    if (!d || !isStr(d.id) || !isStr(d.name) || (d.sub !== undefined && typeof d.sub !== "string") || !Array.isArray(d.cards)) { out.push(`bad deck: ${JSON.stringify(d?.id)}`); continue; }
    if (Object.keys(d).some((k) => !["id", "name", "sub", "cards"].includes(k))) out.push(`deck ${d.id}: unknown key`);
    if (deckIds.has(d.id)) out.push(`duplicate deck id ${d.id}`);
    deckIds.add(d.id);
    for (const c of d.cards) {
      if (!Array.isArray(c) || c.length < 2 || c.length > 3 || !isStr(c[0]) || !isStr(c[1]) || (c.length === 3 && typeof c[2] !== "string")) { out.push(`deck ${d.id}: bad card ${JSON.stringify(c)}`); continue; }
      const id = d.id + "|" + c[0];
      if (cardIds.has(id)) out.push(`duplicate card ${id}`);
      cardIds.add(id);
    }
  }
  if (!Array.isArray(RELATED) || RELATED.some((g) => !Array.isArray(g) || g.length < 2 || !g.every(isStr))) out.push("RELATED must be a list of groups of 2+ strings");
  return out;
}
const ids = ({ DECKS }) => new Set(DECKS.flatMap((d) => d.cards.map((c) => d.id + "|" + c[0])));

const tokenProblem = tokenCheck(fs.readFileSync(headPath, "utf8"));
if (tokenProblem) problems.push(`not pure data: ${tokenProblem}`);
else {
  try {
    const head = load(headPath), base = load(basePath);
    problems.push(...shapeCheck(head));
    if (!problems.length) {
      const now = ids(head);
      const lost = [...ids(base)].filter((id) => !now.has(id));
      if (lost.length) problems.push(`changes or removes the Czech side of ${lost.length} card(s), which resets their progress: ${lost.join(", ")}`);
    }
  } catch (e) {
    problems.push(`decks.js does not load: ${e.message}`);
  }
}

if (problems.length) { console.log(problems.map((p) => "- " + p).join("\n")); process.exit(1); }
console.log("decks.js is data only, well formed, and keeps every existing card.");
