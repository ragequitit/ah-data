// howto-bygg.js – "How to get …"-guiderna (Joakim 2026-12-17: klubbguiden var "simpel, enkel, lätt att förstå", fler sådana).
// Varje guide är en fil howto/<key>.json (format: se howto/mallet.json). Skriptet kollar dem mot sidans data och skriver in
// dem som DG_GUIDE i index.html, mellan /*HOWTO*/ och /*/HOWTO*/. Guider med "status": "skip" tas inte med.
// Sökrutan, föremålssidorna, bossarna och questen hittar dem via DG_GUIDE; seo-guider.js gör Google-sidor av samma data.
//   node howto-bygg.js [målfil]      (målfil: index.html eller en testkopia)
const fs = require("fs"), path = require("path");
const DIR = path.join(__dirname, "howto"), TARGET = path.resolve(process.argv[2] || path.join(__dirname, "index.html"));
const Q = JSON.parse(fs.readFileSync(path.join(__dirname, "quests.json"), "utf8"));
const ZMAP = JSON.parse(fs.readFileSync(path.join(__dirname, "publik", "assets", "maps", "kartor-index.json"), "utf8"));
const IC = JSON.parse(fs.readFileSync(path.join(__dirname, "item-icons.json"), "utf8"));
const hasMap = (z) => Array.isArray(ZMAP) ? ZMAP.includes(z) : Object.prototype.hasOwnProperty.call(ZMAP, z);
const KEYS = ["key", "file", "title", "icon", "item", "items", "find", "link", "answer", "lead", "tags", "map", "steps", "know", "quests", "boss", "quest", "dungeon", "faq", "sources", "fac", "name", "kind", "pre"];
const out = {}, err = [];
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith(".json")).sort()) {
  let g;
  try { g = JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")); } catch (e) { err.push(f + ": " + e.message); continue; }
  if (g.status === "skip") { console.log("hoppar över " + f + ": " + (g.reason || "")); continue; }
  const e = (m) => err.push(f + ": " + m);
  if (g.key !== path.basename(f, ".json")) e("key ska vara filnamnet");
  if (!/^[a-z0-9-]+$/.test(g.file || "") || /wow|warcraft/.test(g.file)) e("file: små bokstäver och bindestreck, inget varumärke");
  if (!g.title || g.title.length > 60) e("title saknas eller är över 60 tecken");
  if (!(g.answer || "").length || g.answer.length > 340) e("answer: 1–340 tecken");
  if (!g.lead) e("lead saknas");
  if (!Array.isArray(g.tags) || g.tags.length < 2 || g.tags.length > 6) e("tags: 2–6");
  if (!Array.isArray(g.link) || g.link.length !== 2) e("link: [titel, rad]");
  if (!g.items || typeof g.items !== "object") e("items saknas"); else Object.keys(g.items).forEach((id) => { const it = g.items[id]; if (!Array.isArray(it) || !it[0] || !(it[1] >= 0 && it[1] <= 5)) e("items[" + id + "]: [namn, kvalitet 0–5]"); });
  if (g.item && !(g.items || {})[g.item]) e("item " + g.item + " står inte i items");
  if (!(g.icon > 0)) { const ic = IC[g.item]; if (ic > 0) g.icon = ic; else e("icon saknas (inte heller i item-icons.json)"); }
  if (!hasMap(g.map || "")) e("map: ingen karta för " + g.map);
  if (!Array.isArray(g.steps) || g.steps.length < 2 || ["H", "A"].some((f) => g.steps.filter((s) => !s.fac || s.fac === f).length > 10)) e("steps: 2–10 per fraktion");
  else g.steps.forEach((s, i) => {
    if (!s.h || !s.p) e("steps[" + i + "]: h och p krävs");
    if (!Array.isArray(s.at) || !s.at[0]) e("steps[" + i + "].at: [zon, x, y]");
    else { if (!hasMap(s.at[0])) e("steps[" + i + "].at: ingen karta för " + s.at[0]); if (s.at.length === 3 && !(s.at[1] >= 0 && s.at[1] <= 100 && s.at[2] >= 0 && s.at[2] <= 100)) e("steps[" + i + "].at: koordinater 0–100"); }
    if (!(s.disp > 0) && !(s.icon > 0)) s.icon = g.icon;
    // Ikonen är ett av guidens föremål → item, så sidan kan visa föremålets tooltip på steget (Joakim 2026-12-18).
    if (!s.item && !(s.disp > 0)) { const m = Object.keys(g.items || {}).filter((id) => IC[id] === s.icon); if (m.length === 1) s.item = +m[0]; else if (s.icon === g.icon && g.item) s.item = g.item; }
    if (s.fac && s.fac !== "H" && s.fac !== "A") e("steps[" + i + "].fac: H eller A");
    // Varje steg har sin egen karta på sidan (Joakim 2026-12-17, HOWTO-REGLER.md): koordinat, eller any: 1 när platsen inte spelar roll.
    if (!s.any && (!s.at || s.at.length !== 3)) e("steps[" + i + "] (" + s.h + "): koordinat saknas, eller any: 1 om det går var som helst");
    if (s.any && s.at && s.at.length === 3) e("steps[" + i + "] (" + s.h + "): any och koordinat samtidigt");
    if (s.pin && s.pin.length > 70) e("steps[" + i + "].pin: över 70 tecken");
    if (!s.fac && /\b(Horde|Alliance) (goes|go|players go) here\b/i.test((s.w || "") + s.p)) e("steps[" + i + "]: olika plats per fraktion, dela steget");
    if (s.at && s.at.length === 3) (s.w + " " + s.p).replace(/(\d{1,2}(?:\.\d)?), (\d{1,2}(?:\.\d)?)(?!\d|,\d{3})/g, (m, x, y) => { if (x.includes(".") && Math.hypot(x - s.at[1], y - s.at[2]) > 1.5) console.log("  " + f + " steg " + (i + 1) + (s.fac || "") + ": texten nämner " + m + " men punkten står på " + s.at.slice(1).join(", ")); });
  });
  if (g.fac && g.fac !== "H" && g.fac !== "A") e("fac: H eller A (bara när den andra fraktionen inte alls kan få det)");
  // Joakim 2026-12-18: bara riktiga hemligheter (dolt, ingen questgivare) i secrets-listan. key = dungeon-nyckel/attunement (ligger
  // under sin dungeon), quest = vanlig questkedja, drop = rare/recept som bara droppar, other = övrigt. Bara kind "secret" syns på #secrets.
  if (!["secret", "key", "quest", "drop", "other"].includes(g.kind)) e("kind: secret, key, quest, drop eller other");
  // pre: det man måste ha gjort innan (förquests, nycklar) – visas som "Before you start" överst på en secret.
  if (g.pre !== undefined && (!Array.isArray(g.pre) || !g.pre.length || g.pre.some((x) => typeof x !== "string" || !x))) e("pre: lista med texter");
  if (!g.name) g.name = (g.title || "").replace(/^How to (get into|get|summon|find|tame|solve) (the |an? )?/i, "").replace(/\s*\([^)]*\)\s*$/, "");   // kort namn till secrets-listan
  if (g.name.length > 40) e("name: över 40 tecken (" + g.name + ")");
  if (!Array.isArray(g.know) || !g.know.length) e("know saknas");
  g.quests = (g.quests || []).filter((x) => { if (!Q.quests[x[0]]) { console.log("  " + f + ": quest " + x[0] + " finns inte i quests.json, tas bort"); return false; } return true; });
  if (!Array.isArray(g.faq) || g.faq.length < 2) e("faq: minst 2 frågor"); else g.faq.forEach((x, i) => { if (!Array.isArray(x) || !x[0] || !x[1]) e("faq[" + i + "]: [fråga, svar]"); });
  if (!Array.isArray(g.sources) || g.sources.length < 2) e("sources: minst 2"); else g.sources.forEach((x, i) => { if (!Array.isArray(x) || !x[0] || !/^https?:\/\//.test(x[1] || "")) e("sources[" + i + "]: [namn, adress]"); });
  if (!g.steps.some((s) => s.at[0] === g.map)) e("inget steg ligger i kartans zon " + g.map);
  if (g.unsure && g.unsure.length) console.log("  " + f + " osäkert: " + g.unsure.join(" | "));
  const o = {}; KEYS.forEach((k) => { if (g[k] !== undefined && g[k] !== 0 && g[k] !== "" && !(Array.isArray(g[k]) && !g[k].length)) o[k] = g[k]; });
  o.tab = g.tab || "Guide";
  out[g.key] = o;
}
if (err.length) { console.error("STOPP:\n  " + err.join("\n  ")); process.exit(1); }
const html = fs.readFileSync(TARGET, "utf8");
const A = html.indexOf("/*HOWTO*/"), B = html.indexOf("/*/HOWTO*/");
if (A < 0 || B < 0) { console.error("STOPP: markörerna /*HOWTO*/ … /*/HOWTO*/ saknas i " + TARGET); process.exit(1); }
const block = "/*HOWTO*/ var DG_GUIDE = " + JSON.stringify(out) + "; ";
fs.writeFileSync(TARGET, html.slice(0, A) + block + html.slice(B));
console.log("howto-bygg: " + Object.keys(out).length + " guider i " + path.basename(TARGET) + ": " + Object.keys(out).join(", "));
