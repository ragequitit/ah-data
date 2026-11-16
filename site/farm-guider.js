// farm-guider.js – farmguider per level till hemsidans Gold per hour (Joakim 2026-11-24: "level 1, 5, 10, 15 ... hela vägen
// upp till 60, vart man ska vara och farma ... kanske 4 rutter för varje levelförslag", "klickar man på raden ... vart man
// ska vara, vem man ska döda, en liten karta, en liten route").
// Datorn väljer ställena ur den öppna Classic-databasen (cmangos, data/classicdb); hemsidan räknar guld per timme med AH:ts
// priser just nu (varje vara × antal per kill × marknadens pris efter 5 %, annars handlarpris), så guiden följer marknaden.
// Per spelarlevel L (10, 15 … 60): normala mobs (inte elit, inga handlare/kritters/vakter) på level L−4 … L−1 ("2 levlar
// under"), ett ställe = en mob i en zon.
// Kills per timme (omgjort 2026-12-17, Joakim: "står det 45 guld där ska man få ungefär 45 guld"):
//   3600 / (strid + loota 3 s + gången till nästa mob), aldrig mer än vad mobsen i närheten hinner spawna om.
//   strid = Joakims uppmätta tid per kill på Forever för just den mobben (WhippitPanel-sparfilen, bara läsning, minst 5 kills),
//           annars per moblevel (~13,5 s level 1–9, 19 s 10–19, 21 s 20–24, 23 s 25–29; högre uppskattat);
//   gången = medelavståndet mellan mobsen i det tätaste klustret (zonkartans gränser ger yards) / 5 yd/s, minst 4 s;
//   taket = mobs inom 500 yd från klustret × 3600 / respawn × 0,6.
//   Joakims egna grindpass (2 056 min, 3 711 kills) ger 108 kills/h i snitt, 33 s per kill med allt – modellen är kalibrerad mot det.
// Granskningen (farm-granskning.json, agenter 2026-12-17 mot Wowhead och publicerade guider): per ställe verdict keep/adjust/drop,
//   kh_factor, note, problems, guides; "add" = ställen guiderna rekommenderar som databasen inte valde. drop tas bort, kh_factor
//   skalar kills/h, note/guides visas på sidan. Rangordnat på dagens priser, SPOTS per level och fraktion (zoner bara den andra
//   fraktionen har: bort), högst en per zon. Sidan sorterar om på det valda husets priser.
// Ut: farm.json { t, chk, source, bands: [{ lvl, lo, hi, h: [ställe…], a: [ställe…] }] }, ställe = { mob, disp (visnings-id: bild/3D),
// name, lvl, zone, n (spawns i zonen), nr (inom 500 yd från klustret), nn (yards mellan mobsen), cl [x, y] (klustret, "börja här"),
// kh (kills/h), ft (stridstid s), fn (uppmätta kills), kf (granskningens faktor), ok (1 = granskad utan anmärkning), note, prob [],
// src [[namn, url]], coin (koppar/kill), items: [[id, st/kill, handlarpris, ah 0/1]], skin: [[…]], also: [namn…],
// pts: [x, y, …] (zonprocent, samma som nodes.json) }, names: { id: [namn, kvalitet] }. build.js kopierar till publik/.
// Kör: node dashboard/ah-sida/farm-guider.js
const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const db = new DatabaseSync(path.join(__dirname, "..", "..", "data", "classicdb", "classicmangos.sqlite"), { readOnly: true });
const q = (s, ...a) => db.prepare(s).all(...a);
// Zonen: sidans gemensamma zoneOf (zonkartor/zon.js, spelets egna zonsvar nära NPC:er, inga städer), som malmen och fisket.
// Den förra egna (mest centrala kartan) lade mobs nära zongränser i fel zon (Ravenous Darkhound i Western Plaguelands).
const ZON = require("./zonkartor/zon.js");
const GB = {};   // zonnamn → gränser i världskoordinater (yards)
for (const k of Object.keys(ZON.B)) GB[ZON.B[k].name] = ZON.B[k];
const LEVELS = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];   // Joakim 2026-11-24: från 10, var femte level
const SPOTS = 8, MAXPTS = 90, MIN_SPAWNS = 8, MIN_ADD = 4, MIN_DAG = 30, RESPAWN_USE = 0.6, R1 = 250, R2 = 500, LOOT = 3, RUN = 5, KH_MAX = 150, UNCHK = 0.8;
// Den andra fraktionens hemland: dit går man inte och farmar.
const NO_H = new Set(["Elwynn Forest", "Dun Morogh", "Teldrassil", "Westfall", "Loch Modan", "Darkshore", "Redridge Mountains", "Stormwind City", "Ironforge", "Darnassus"]);
const NO_A = new Set(["Durotar", "Mulgore", "Tirisfal Glades", "The Barrens", "Silverpine Forest", "Orgrimmar", "Thunder Bluff", "Undercity"]);
const CITY = new Set(["Orgrimmar", "Undercity", "Thunder Bluff", "Stormwind City", "Ironforge", "Darnassus"]);
const NOT_MOB = /Guard|Grunt|Sentinel|Defender|Watcher|Peasant|Citizen|Trainer|Merchant|Vendor|Innkeeper|Protector|Peon|Laborer\b|Kodo Calf|Squirrel|Rabbit|Deer|Sheep|Cow|Chicken|Rat\b|Toad|Frog|Cat\b|Fawn|Prairie Dog|Hare|Snake\b/;
const fightLvl = (l) => (l < 10 ? 13.5 : l < 20 ? 19 : l < 25 ? 21 : l < 30 ? 23 : l < 40 ? 25 : l < 50 ? 27 : 30);

// Joakims uppmätta stridstider per mob (stats.fight[npcId] = { n, secs, name }); filen bara läses.
const SV = "M:/Battlenet/World of Warcraft/_forever_/WTF/Account/CRUIZIER/SavedVariables/WhippitPanel.lua";
const FIGHT = {};
try {
  const s = fs.readFileSync(SV, "utf8"), fi = s.indexOf('["fight"] = {');
  if (fi >= 0) {
    let depth = 0, i = s.indexOf("{", fi); const start = i;
    for (; i < s.length; i++) { if (s[i] === "{") depth++; else if (s[i] === "}") { depth--; if (depth === 0) break; } }
    const re = /\[(\d+)\] = \{([^{}]*)\}/g; let m;
    while ((m = re.exec(s.slice(start, i + 1)))) {
      const g = (k) => { const r = new RegExp('\\["' + k + '"\\] = ([^,]+),').exec(m[2]); return r ? +r[1] : 0; };
      const n = g("n"), secs = g("secs");
      if (n > 0 && secs > 0) FIGHT[+m[1]] = { n, per: secs / n };
    }
  }
  console.log("farm-guider: stridstider för " + Object.keys(FIGHT).length + " mobs ur sparfilen");
} catch (e) { console.log("farm-guider: ingen sparfil att läsa stridstider ur (" + e.message + ")"); }

// Fraktionen (granskningen 2026-12-17: Nethergarde-mobsen är Stormwind-folk som Alliansen inte kan slå): FactionTemplate ur
// Forevers klientdata (wago). FriendGroup bit 2 = vän med Alliansen, bit 4 = vän med Horde, bit 1 = vän med alla spelare.
const FT = {};
try {
  const L = fs.readFileSync(path.join(__dirname, "..", "..", "data", "wago", "1.60.1.70959", "FactionTemplate.csv"), "utf8").split("\n");
  for (const l of L.slice(1)) { const c = l.split(","); if (c.length > 5) FT[+c[0]] = { friend: +c[4], enemy: +c[5] }; }
} catch (e) { console.log("farm-guider: ingen FactionTemplate.csv, fraktionen kollas inte (" + e.message + ")"); }
const friendly = (fac, side) => { const f = FT[fac]; return !!f && ((f.friend & 1) !== 0 || (f.friend & (side === "alliance" ? 2 : 4)) !== 0); };
// Granskningen: { t, spots: { "mob|zon": { verdict, kh_factor, note, problems, guides: [[namn, url]], zone_fix } }, add: [{ band, mob, zone, faction, why, url, title }] }
// zone_fix: zonkartans rektanglar överlappar, så en mob nära en gräns kan hamna i fel zon; granskningen anger rätt zon.
let REV = { t: "", spots: {}, add: [] };
try { REV = JSON.parse(fs.readFileSync(path.join(__dirname, "farm-granskning.json"), "utf8")); REV.spots = REV.spots || {}; REV.add = REV.add || []; }
catch (e) { console.log("farm-guider: ingen farm-granskning.json, ställena ogranskade"); }

// Dagens priser (bara för att välja ställen; sidan räknar själv): Horde = data.json, Alliansen = data-110.json.
function prices(fil) {
  const m = {};
  try {
    for (const r of JSON.parse(fs.readFileSync(path.join(__dirname, "publik", fil), "utf8")).items) {
      const w = (r[9] || []).filter((x) => x > 0).sort((a, b) => a - b);
      const p25 = w.length >= 4 ? w[Math.floor(w.length * 0.25)] : null, now = r[3] > 0 ? r[3] : null;
      const p = now && p25 ? Math.min(now, p25) : (p25 || now);
      m[r[0]] = { net: p ? p * 0.95 : 0, day: r[8] || 0, gear: r[21] === 1 };
    }
  } catch (e) { console.error("farm-guider: " + fil + ": " + e.message); }
  return m;
}
const PH = prices("data.json"), PA = prices("data-110.json");
const items = {};
for (const it of q("SELECT entry, name, class, Quality, SellPrice, bonding FROM item_template")) items[it.entry] = it;
// Granskarnas anteckningar är skrivna till oss: meningar som jämför med våra gamla siffror visas inte för besökare.
const pub = (n) => String(n).split(/(?<=[.!?])\s+(?=[A-Z0-9])/).filter((x) => !/\b(our|ours|cmangos|this list|the list|this row|listing all|we (had|list|count|price|thought)|alliance-only tag)\b/i.test(x))
  .join(" ").replace(/,? (?:rather than|not) (?:the )?\d+(?=[,.;: ])/g, "").replace(/ {2,}/g, " ").trim();
// Forever ÷ Classic-tabellen, ur granskningens mätningar 2026-12-17: Linen 0,18 0,19 0,21 (0,39) på level 18+, under 16 bara
// en andrahandskälla (39 mot 76 %); Wool 0,63–0,69; Silk 0,66 (en mätning och en andrahandskälla); Spider's Silk 0,51–0,54;
// Runecloth 0,50–0,57 där tabellen säger 65–69 %. Mageweave är omätt och lämnas orörd.
const fvCut = (id, per, lv) => id === 2589 ? (lv < 16 ? 0.5 : 0.2) : id === 2592 ? 0.65 : id === 4306 ? 0.66 : id === 3182 ? 0.54 : id === 14047 && per >= 0.5 ? 0.53 : 1;
const isGear = (id) => { const it = items[id]; return it && (it.class === 2 || it.class === 4); };
function val(id, P) {
  const it = items[id] || {}, a = P[id];
  if (a && !a.gear && !isGear(id) && a.day >= MIN_DAG && a.net > (it.SellPrice || 0)) return a.net;
  return it.SellPrice || 0;
}

// Lootchanser: chans 0 i en grupp = lika delar av resten i gruppen; negativ = questföremål; referenser (världsdropp) bort.
function loot(table, entry) {
  const rows = q("SELECT item, ChanceOrQuestChance c, groupid g, mincountOrRef m, maxcount x FROM " + table + " WHERE entry = ?", entry);
  const grp = {};
  for (const r of rows) if (r.m >= 0 && r.g > 0) { const o = grp[r.g] || (grp[r.g] = { s: 0, z: 0 }); if (r.c > 0) o.s += r.c; else if (r.c === 0) o.z++; }
  const out = [];
  for (const r of rows) {
    if (r.m < 0 || r.c < 0) continue;
    let c = r.c;
    if (c === 0 && r.g > 0) { const o = grp[r.g]; c = o && o.z ? Math.max(0, 100 - o.s) / o.z : 0; }
    if (c <= 0) continue;
    const per = (c / 100) * (Math.max(1, r.m) + Math.max(1, r.x)) / 2;
    const it = items[r.item] || {};
    // Questföremål (class 12) och bundna (bonding 1 = BoP, 4 = quest) går inte att sälja på AH (granskningen 2026-12-17:
    // Corrupted Soul Shard och Winterfall-pärlor räknades som AH-loot); utan handlarpris är de värda 0 och tas bort.
    const ah = !isGear(r.item) && it.class !== 12 && it.bonding !== 1 && it.bonding !== 4 ? 1 : 0;
    if (!ah && !(it.SellPrice >= 10)) continue;
    out.push([r.item, Math.round(per * 1000) / 1000, it.SellPrice || 0, ah]);
  }
  return out.filter((x) => x[1] >= 0.005).sort((a, b) => b[1] * (b[2] || 1) - a[1] * (a[2] || 1)).slice(0, 14);
}

function zoneOf(map, wx, wy) {
  const z = ZON.zoneOf(map, wx, wy, null, true);
  return z ? { name: z.z.name, u: z.u, v: z.v } : null;
}
const r1 = (v) => Math.round(v * 1000) / 10;

// Tätheten (Joakim 2026-12-17: "kolla så att de inte är för långt utspridda"): punkterna i yards via zonens gränser, det
// tätaste klustret (flest inom R1), hur många som står inom R2 därifrån och medelavståndet till närmaste granne bland dem.
function density(zone, pts) {
  const z = GB[zone];
  if (!z || pts.length < 2) return { cl: pts[0] || [50, 50], n1: pts.length, n2: pts.length, nn: 300 };
  const W = Math.abs(z.left - z.right), H = Math.abs(z.top - z.bottom);
  const P = pts.map((p) => [p[0] / 100 * W, p[1] / 100 * H]), n = P.length;
  const d = (i, j) => Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]);
  const n1 = new Array(n).fill(0), n2 = new Array(n).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const dd = d(i, j); if (dd <= R1) n1[i]++; if (dd <= R2) n2[i]++; }
  let c = 0, best = -1;
  for (let i = 0; i < n; i++) { const sc = n1[i] * 1000 + n2[i]; if (sc > best) { best = sc; c = i; } }
  const near = [];
  for (let j = 0; j < n; j++) if (d(c, j) <= R2) near.push(j);
  let sum = 0, cnt = 0;
  for (const i of near) { let b = Infinity; for (const j of near) if (i !== j) { const dd = d(i, j); if (dd < b) b = dd; } if (b < Infinity) { sum += b; cnt++; } }
  return { cl: pts[c], n1: n1[c], n2: n2[c], nn: cnt ? sum / cnt : 300 };
}

// Ett ställe: mobben m (creature_template-raden) i zonen med spawnpunkterna pts (zonprocent) och spawnraderna sp.
function spot(m, zone, pts, sp, add) {
  const it = m.LootId ? loot("creature_loot_template", m.LootId) : [];
  const sk = m.SkinningLootId && (m.CreatureType === 1 || m.CreatureType === 2) ? loot("skinning_loot_template", m.SkinningLootId) : [];   // bara djur och drakar kan flås (granskningen: Legion Hound fick en flåningsrad)
  const coin = Math.round(((m.MinLootGold || 0) + (m.MaxLootGold || 0)) / 2);
  const lv = (m.MinLevel + m.MaxLevel) / 2;
  const rs = sp.reduce((t, x) => t + (x.rs || 300), 0) / sp.length;
  const de = density(zone, pts);
  const f = FIGHT[m.Entry], ft = f && f.n >= 5 ? f.per : fightLvl(lv);
  const travel = Math.max(4, de.nn / RUN);
  let kh = Math.min(KH_MAX, 3600 / (ft + LOOT + travel), de.n2 * 3600 / Math.max(60, rs) * RESPAWN_USE);   // KH_MAX: Joakims bästa pass var 189/h, "ungefär" kräver marginal
  const rv = REV.spots[m.Entry + "|" + zone] || null;
  // Forever-mätta droppchanser (Wowheads Forever-databas via granskningen, minst 100 kills) ersätter Classic-tabellens.
  let fvr = 0; const mea = new Set();
  if (rv && Array.isArray(rv.drops)) for (const d of rv.drops) {
    if (!(d && d.item && d.forever >= 0 && d.n >= 100)) continue;
    const x = it.find((y) => y[0] === +d.item);
    if (!x) continue;
    const cnt = d.ours > 0 ? x[1] / (d.ours / 100) : 1;   // antal per dropp ur vår siffra (chans × antal)
    x[1] = d.forever > 0 ? Math.round(d.forever / 100 * Math.max(1, cnt) * 1000) / 1000 : 0; fvr++; mea.add(x[0]);   // 0 = finns inte i Forever-tabellen
  }
  // rates = { "Föremål": procent }: rättelser ur granskningens källor där Forever-stickprov saknas; räknas som uppskattning.
  let fix = 0;
  if (rv && rv.rates) for (const x of it) { const p = rv.rates[(items[x[0]] || {}).name]; if (p > 0 && !mea.has(x[0])) { x[1] = Math.round(p * 10) / 1000; mea.add(x[0]); fix++; } }
  // Tyg och Spider's Silk utan egen Forever-mätning skrivs ned med medianen av de mätningar som finns (se FV_CUT).
  let est = fix;
  for (const x of it) { const c = mea.has(x[0]) ? 1 : fvCut(x[0], x[1], lv); if (c !== 1) { x[1] = Math.round(x[1] * c * 1000) / 1000; est++; } }
  // Granskningens kills/h: agenten såg kh_ref och sa kh_factor; det blir ett tak på modellens siffra,
  // inte en faktor ovanpå, för modellen räknar redan in spridningen. Utan kh_ref (äldre granskning): faktorn rakt av.
  const kf = rv && rv.kh_factor > 0 ? rv.kh_factor : 1;
  if (rv && rv.kh_ref > 0) kh = Math.min(kh, rv.kh_ref * kf);
  else if (kf !== 1) kh = Math.min(KH_MAX, kh * kf);
  if (rv && rv.kh_max > 0) kh = Math.min(kh, rv.kh_max);   // takten granskaren uttryckligen skrev
  if (!rv && !add) kh *= UNCHK;   // ogranskat ställe: försiktigt (granskningens medianfaktor var 0,9, guidernas takt lägre)
  const o = { mob: m.Entry, name: m.Name, disp: m.DisplayId1 || 0, fac: m.Faction, rs: Math.round(rs), min: m.MinLevel, max: m.MaxLevel,
    lvl: m.MinLevel === m.MaxLevel ? "" + m.MinLevel : m.MinLevel + "-" + m.MaxLevel, zone, n: pts.length, nr: de.n2, nn: Math.round(de.nn), cl: de.cl,
    kh: Math.max(1, Math.round(kh)), ft: Math.round(ft * 10) / 10, fn: f ? f.n : 0, coin, items: it, skin: sk, pts, rv, add: add || null };
  if (kf !== 1) o.kf = kf;
  if (est) o.est = est;   // så många droppchanser är nedskrivna uppskattningar
  if (fvr) o.fv = fvr;   // så många droppchanser är Forever-mätta
  if (rv) { if (rv.note) o.note = pub(rv.note); if (rv.problems && rv.problems.length) o.prob = rv.problems; if (rv.guides && rv.guides.length) o.src = rv.guides.map((g) => (Array.isArray(g) ? g : [g.title, g.url])).filter((g) => g[1]); if (rv.verdict === "keep") o.ok = 1; }
  if (add) { if (add.why) o.note = pub(add.why); if (add.url) o.src = [[add.title || "Guide", add.url]]; o.ok = 1; }
  return o;
}
// Spawnpunkter: egna rader, plus delade punkter (creature.id = 0 med flera möjliga mobs i creature_spawn_entry: Bloodfeather
// Harpy, Frostsaber, Dark Adept …). En delad punkt ger den här mobben bara var k:te gång, så dess respawn räknas som k × tiden.
const spawnsOf = (entry) => q("SELECT map, position_x x, position_y y, spawntimesecsmin rs FROM creature WHERE id = ? AND map IN (0, 1)", entry)
  .concat(q("SELECT c.map, c.position_x x, c.position_y y, c.spawntimesecsmin * (SELECT COUNT(*) FROM creature_spawn_entry e2 WHERE e2.guid = c.guid) rs FROM creature c JOIN creature_spawn_entry e ON e.guid = c.guid WHERE e.entry = ? AND c.id = 0 AND c.map IN (0, 1)", entry));
const inZone = (z, s) => {   // spawnens läge på zonkartan z, eller null om den ligger utanför
  if (s.map !== z.map) return null;
  const u = (z.left - s.y) / (z.left - z.right), v = (z.top - s.x) / (z.top - z.bottom);
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? [r1(u), r1(v)] : null;
};
function zonePts(sp, entry) {
  const raw = {};
  for (const s of sp) {
    const z = zoneOf(s.map, s.x, s.y);
    if (!z || CITY.has(z.name)) continue;
    (raw[z.name] = raw[z.name] || []).push(s);
  }
  // Zonkartornas rektanglar överlappar, så en flocks utkant kan hamna i grannzonen (granskningen 2026-12-17: Windfury
  // Sorceress "i Desolace" står i Mulgore, Worg "i Tirisfal" i Silverpine, Kurzen "i Duskwood" i Stranglethorn). En zon med
  // under hälften av mobbens spawns, där punkterna ryms på huvudzonens karta, läggs ihop med huvudzonen.
  const names = Object.keys(raw);
  if (names.length > 1) {
    const major = names.sort((a, b) => raw[b].length - raw[a].length)[0], z = GB[major], tot = sp.length;
    if (z) for (const nm of names) {
      if (nm === major || raw[nm].length >= tot / 2) continue;
      if (raw[nm].every((s) => inZone(z, s))) { raw[major] = raw[major].concat(raw[nm]); delete raw[nm]; }
    }
  }
  // Granskningens zone_fix: hela gruppen flyttas till den zon granskningen anger (de punkter som ryms där).
  for (const wrong of Object.keys(raw)) {
    const rv = REV.spots[entry + "|" + wrong];
    if (!rv || !rv.zone_fix || !GB[rv.zone_fix]) continue;
    const z = GB[rv.zone_fix], moved = raw[wrong].filter((s) => inZone(z, s));
    delete raw[wrong];
    if (moved.length) raw[rv.zone_fix] = (raw[rv.zone_fix] || []).concat(moved);
  }
  const byZone = {};
  for (const nm of Object.keys(raw)) { const z = GB[nm]; if (!z) continue; byZone[nm] = raw[nm].map((s) => inZone(z, s)).filter(Boolean); }
  return byZone;
}
const query = (m, ...a) => q("SELECT Entry, Name, MinLevel, MaxLevel, CreatureType, DisplayId1, MinLootGold, MaxLootGold, LootId, SkinningLootId, Faction FROM creature_template " + m, ...a);

// Alla kandidater: en per (mob, zon) med minst MIN_SPAWNS spawns i zonen; granskningens drop tas bort.
const cand = [];
let dropped = 0;
const mobs = query("WHERE Rank = 0 AND NpcFlags = 0 AND MaxLevel <= 62 AND CreatureType <> 8");
for (const m of mobs) {
  if (NOT_MOB.test(m.Name)) continue;
  if (friendly(m.Faction, "alliance") && friendly(m.Faction, "horde")) continue;   // vän med alla spelare: går inte att slå
  const sp = spawnsOf(m.Entry);
  if (sp.length < MIN_SPAWNS) continue;
  for (const [zone, pts] of Object.entries(zonePts(sp, m.Entry))) {
    if (pts.length < MIN_SPAWNS) continue;
    const rv = REV.spots[m.Entry + "|" + zone];
    if (rv && rv.verdict === "drop") { dropped++; continue; }
    cand.push(spot(m, zone, pts, sp));
  }
}
// Tillagda ställen ur guiderna: byggs även om mobben har få spawns (minst MIN_ADD) eller är elit.
const extra = [];
for (const a of REV.add) {
  const m = query("WHERE Entry = ?", a.mob)[0];
  if (!m) { console.log("farm-guider: add " + a.mob + " (" + a.name + ") finns inte i databasen, hoppas över"); continue; }
  const sp = spawnsOf(m.Entry), bz = zonePts(sp, m.Entry);
  let zone = a.zone, pts = bz[zone];
  if (!pts || pts.length < MIN_ADD) {   // guiden och zonkartan kan kalla zonen olika: ta zonen med flest spawns
    zone = Object.keys(bz).sort((x, y) => bz[y].length - bz[x].length)[0];
    pts = zone ? bz[zone] : null;
    if (pts && pts.length >= MIN_ADD) console.log("farm-guider: add " + m.Name + ": " + a.zone + " har inga spawns på kartan, tar " + zone + " (" + pts.length + ")");
  }
  if (!pts || pts.length < MIN_ADD) { console.log("farm-guider: add " + m.Name + " har " + (pts ? pts.length : 0) + " spawns, hoppas över"); continue; }
  if ((REV.spots[m.Entry + "|" + zone] || {}).verdict === "drop") continue;   // granskningens borttagning går före guidernas tillägg
  if (cand.some((c) => c.mob === m.Entry && c.zone === zone)) { const c = cand.find((c) => c.mob === m.Entry && c.zone === zone); c.add = a; c.ok = 1; if (a.why && !c.note) c.note = a.why; if (a.url && !c.src) c.src = [[a.title || "Guide", a.url]]; continue; }
  const c = spot(m, zone, pts, sp, a);
  c.side = (a.faction || "both").toLowerCase();
  extra.push(c); cand.push(c);   // tävlar på guld/h som de andra; guiden ger bara rätten att vara med trots få spawns eller elitrang
}
const gph = (c, P) => c.kh * (c.coin + c.items.reduce((s, x) => s + x[1] * (x[3] ? val(x[0], P) : x[2]), 0));
const strip = (c, also) => {
  const pts = [], step = Math.max(1, Math.ceil(c.pts.length / MAXPTS));
  for (let i = 0; i < c.pts.length; i += step) pts.push(c.pts[i][0], c.pts[i][1]);
  const o = { mob: c.mob, disp: c.disp, rs: c.rs, name: c.name, lvl: c.lvl, zone: c.zone, n: c.n, nr: c.nr, nn: c.nn, cl: c.cl, kh: c.kh, ft: c.ft, fn: c.fn, coin: c.coin, items: c.items, skin: c.skin, also, pts };
  for (const k of ["kf", "fv", "est", "ok", "note", "prob", "src"]) if (c[k] !== undefined) o[k] = c[k];
  return o;
};

const bands = [];
for (const L of LEVELS) {
  const lo = Math.max(1, L - 4), hi = Math.max(L === 1 ? 2 : L - 1, 1);
  const inBand = cand.filter((c) => c.min <= hi && c.max >= lo);
  const pick = (P, no, side) => {
    const sorted = inBand.filter((c) => !no.has(c.zone) && !friendly(c.fac, side) && (!c.side || c.side === "both" || c.side === side)).map((c) => ({ c, g: gph(c, P) })).filter((x) => x.g > 0).sort((a, b) => b.g - a.g);
    const out = [], zones = new Set(), used = new Set();
    const take = (c) => {
      zones.add(c.zone); used.add(c.mob + "|" + c.zone);
      // Andra mobs på samma ställe och level (samma zon): namnen, som "också här".
      const also = sorted.filter((x) => x.c.zone === c.zone && x.c.mob !== c.mob).slice(0, 3).map((x) => x.c.name);
      out.push(strip(c, also));
    };
    for (const { c } of sorted) {
      if (out.length >= SPOTS) break;
      if (zones.has(c.zone) || used.has(c.mob + "|" + c.zone)) continue;
      take(c);
    }
    return out;
  };
  bands.push({ lvl: L, lo, hi, h: pick(PH, NO_H, "horde"), a: pick(PA, NO_A, "alliance") });
}
// names: { id: [namn, kvalitet] } för allt loot i filen (sidan saknar en del varor i sin data, granskningen 2026-11-24).
const names = {};
for (const b of bands) for (const side of [b.h, b.a]) for (const sp of side) for (const x of sp.items.concat(sp.skin)) {
  const it = items[x[0]];
  if (it && !names[x[0]]) names[x[0]] = [it.name, it.Quality];
}
const out = { t: Math.floor(Date.now() / 1000), chk: REV.t || "", source: "cmangos classic-db (GPL), 1.12", bands, names };
fs.writeFileSync(path.join(__dirname, "farm.json"), JSON.stringify(out));
let nOk = 0, nAll = 0;
for (const b of bands) {
  for (const s of b.h.concat(b.a)) { nAll++; if (s.ok) nOk++; }
  console.log("lvl " + String(b.lvl).padStart(2) + " (mobs " + b.lo + "-" + b.hi + "): " + b.h.slice(0, 4).map((s) => s.name + " i " + s.zone + " " + s.kh + "/h " + Math.round(gph(s, PH) / 100) / 100 + "g/h").join(" | "));
  if (!b.h[0]) console.log("   inga ställen");
}
console.log("farm.json: " + Math.round(fs.statSync(path.join(__dirname, "farm.json")).size / 1024) + " kB · " + nAll + " ställen, " + nOk + " granskade utan anmärkning, " + dropped + " borttagna av granskningen, " + extra.length + " tillagda ur guider");
