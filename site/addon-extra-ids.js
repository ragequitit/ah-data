// addon-extra-ids.js – skriver addon/WhippitPanel/ExtraTipIds.lua: föremål på hemsidans Dungeons- och Quests-flikar
// (dungeons.json, atlasloot-forever.json, quests.json) som addonet ska läsa spelets egen tooltip för (AuctionTips.lua),
// så sidan får kvalitetsfärg och riktig tooltip även för föremål Blizzards API döljer (nya Forever-föremål).
// Sedan 2026-12-18 också secrets-guidernas föremål (howto/<key>.json: item och items), så ikonerna på guidesidorna får spelets tooltip.
// Kör efter dungeon-db.js / atlasloot-forever.js / hamta-forever-quests.js / nya howto-guider:  node dashboard/ah-sida/addon-extra-ids.js
const fs = require("fs");
const path = require("path");
const ids = new Set();
for (const f of ["dungeons.json", "atlasloot-forever.json", "quests.json"]) {
  const p = path.join(__dirname, f);
  if (fs.existsSync(p)) for (const id of Object.keys(JSON.parse(fs.readFileSync(p, "utf8")).items || {})) if (+id > 0) ids.add(+id);
}
const HOWTO = path.join(__dirname, "howto");
if (fs.existsSync(HOWTO)) for (const f of fs.readdirSync(HOWTO)) if (f.endsWith(".json")) {
  const g = JSON.parse(fs.readFileSync(path.join(HOWTO, f), "utf8"));
  if (g.status === "skip") continue;
  if (+g.item > 0) ids.add(+g.item);
  for (const id of Object.keys(g.items || {})) if (+id > 0) ids.add(+id);
}
// Sedan 2026-12-18 (Joakim: "dubbelkolla att det verkligen syns att det finns tooltip på allting") också Professions-flikens
// föremål (recept.json: varor, det receptet gör, reagenser och receptföremålet) och allt handlarna säljer (zoner/saljs.json),
// som annars bara visade namnet när Blizzards API saknar föremålet. Bara id som tips-filerna saknar, så listan inte växer i onödan.
const have = new Set();
const TIPS = path.join(__dirname, "publik", "tips");
if (fs.existsSync(TIPS)) for (const f of fs.readdirSync(TIPS)) if (f.endsWith(".json")) for (const k of Object.keys(JSON.parse(fs.readFileSync(path.join(TIPS, f), "utf8")))) have.add(+k);
const want = id => { id = +id; if (id > 0 && !have.has(id)) ids.add(id); };
const RC = path.join(__dirname, "recept.json");
if (fs.existsSync(RC)) {
  const rc = JSON.parse(fs.readFileSync(RC, "utf8"));
  Object.keys(rc.items || {}).forEach(want);
  for (const r of Object.values(rc.recipes || {})) { want(r.item); want(r.recipeItem); for (const x of r.reagents || []) want(Array.isArray(x) ? x[0] : x); }
}
const COLL = path.join(__dirname, "collections.json");   // samlingarnas föremål (mount-horn, leksaker, husdjur)
if (fs.existsSync(COLL)) { const c = JSON.parse(fs.readFileSync(COLL, "utf8")); for (const k of ["mounts", "pets", "toys"]) for (const x of c[k] || []) if (x.item && x.item.id) want(x.item.id); }
// Best in slot-listorna (bis/bis-bygg.js → bis.json, 2026-12-18): raidföremålen är nya och saknas i Blizzards API
const BISF = path.join(__dirname, "bis.json");
if (fs.existsSync(BISF)) Object.keys(JSON.parse(fs.readFileSync(BISF, "utf8")).items || {}).forEach(want);
const SALJS = path.join(__dirname, "zoner", "saljs.json");
if (fs.existsSync(SALJS)) Object.keys(JSON.parse(fs.readFileSync(SALJS, "utf8"))).forEach(want);
const list = [...ids].sort((a, b) => a - b), rows = [];
for (let i = 0; i < list.length; i += 14) rows.push("  " + list.slice(i, i + 14).join(", ") + ",");
const lua = "-- ExtraTipIds.lua – föremål på hemsidans Dungeons- och Quests-flikar som AuctionTips.lua läser spelets tooltip för\n" +
  "-- (genererad av dashboard/ah-sida/addon-extra-ids.js, ändra inte för hand). Ger hemsidan kvalitetsfärg och tooltip även\n" +
  "-- för föremål som Blizzards API döljer (nya Forever-föremål). Sedan 2026-12-18 även secrets-guidernas föremål (howto/).\nlocal ADDON, ns = ...\nns.EXTRA_TIP_IDS = {\n" + rows.join("\n") + "\n}\n";
fs.writeFileSync(path.join(__dirname, "..", "..", "addon", "WhippitPanel", "ExtraTipIds.lua"), lua);
console.log("ExtraTipIds.lua:", list.length, "föremål");
