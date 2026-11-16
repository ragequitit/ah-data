// yrkesguide-bygg.js – Skill-up 1–300 för tillverkningsyrkena (Joakim 2026-12-17: skriptets egen uträkning var inte billigast,
// "ta andras guider och skriv om med egna ord"). yrkesguide/<yrke>.json är fakta hämtade ur flera publicerade Forever-guider
// (recept, intervall, antal, källor), se yrkesguide/BRIEF.md. Det här skriptet kollar recepten mot recept.json/skillup.json
// och skriver yrkesguide.json åt sidan: { t, profs: { <id>: { src, steps: [{ a, b, r: [[recept, från, till], …], n, why }], tips, ranks, tools } } }.
// Sidan (sgGuidePts i index.html) följer guidens steg och låter våra AH-priser välja mellan guidernas alternativ.
//   node yrkesguide-bygg.js
const fs = require("fs"), path = require("path");
const DIR = path.join(__dirname, "yrkesguide"), OUT = path.join(__dirname, "yrkesguide.json");
const R = JSON.parse(fs.readFileSync(path.join(__dirname, "recept.json"), "utf8")), S = JSON.parse(fs.readFileSync(path.join(__dirname, "skillup.json"), "utf8"));
const rec = new Map(R.recipes.map((x) => [x.spell, x])), ench = new Set((S.ench || []).map((e) => e[0]));
const profs = {}, err = [];
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith(".json")).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")), e = (m) => err.push(f + ": " + m);
  if (!(j.id > 0) || !R.profs[j.id]) { e("okänt yrke " + j.id); continue; }
  const known = (sp) => sp > 0 && ((j.id === 333 && ench.has(sp)) || (rec.has(sp) && rec.get(sp).prof === j.id));
  const steps = []; let prev = 1;
  for (const st of j.steps) {
    if (st.from !== prev && !(prev === 1 && st.from <= 2)) e("hål eller överlapp vid " + prev + "–" + st.from);
    prev = st.to;
    if (!known(st.spell)) { e("huvudreceptet " + st.recipe + " (" + st.spell + ") finns inte i våra data"); continue; }
    const r = [[st.spell, st.from, st.to, st.crafts || 0]];
    for (const a of st.alt || []) {
      if (!a.spell) continue;   // "Disenchant green items": inget recept
      if (!known(a.spell)) { console.log("  " + f + ": alternativet " + a.recipe + " (" + a.spell + ") hoppas över, inte i våra data eller fel yrke"); continue; }
      if (!(a.from <= st.from && a.to >= st.to)) continue;   // alternativ räknas bara när de täcker hela steget
      r.push([a.spell, a.from, a.to, a.crafts || 0]);
    }
    steps.push({ a: Math.max(1, st.from), b: st.to, r, n: st.crafts || 0, why: (st.alt || []).filter((a) => a.spell && r.some((x) => x[0] === a.spell)).map((a) => a.recipe + ": " + a.why), agree: (st.agree || []).length });
  }
  if (prev !== 300) e("slutar på " + prev + ", inte 300");
  profs[j.id] = { name: R.profs[j.id], src: (j.sources || []).filter((s) => s.forever !== false).map((s) => [s.site, s.url]), steps, tips: j.tips || [], tools: j.tools || [],
    ranks: (j.ranks || []).map((r) => ({ rank: r.rank, skill: r.skill, level: r.level || 0, h: r.horde || "", a: r.alliance || "", how: r.how || "" })), gaps: j.gaps || [] };
  console.log(R.profs[j.id] + ": " + steps.length + " steg, " + profs[j.id].src.length + " källor" + (j.conflicts && j.conflicts.length ? ", " + j.conflicts.length + " skillnader mot våra data (se filen)" : ""));
}
if (err.length) { console.error("STOPP:\n  " + err.join("\n  ")); process.exit(1); }
fs.writeFileSync(OUT, JSON.stringify({ t: new Date().toISOString().slice(0, 10), profs }));
fs.copyFileSync(OUT, path.join(__dirname, "publik", "yrkesguide.json"));
console.log("skrev yrkesguide.json (" + Object.keys(profs).length + " yrken)");
