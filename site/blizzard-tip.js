// blizzard-tip.js – tooltip ur Blizzards API för varor som addonet aldrig läst i spelet (Joakim 2026-12-06: "söker upp
// Heartseeker … kan inte se vad den har för abilities och stats"). Addonets ahTips (spelets egen tooltip) går alltid
// före; det här är reserven, så att varje vara Blizzard känner till får en statsruta på sidan.
//
// tipFrom(preview_item) ger samma format som ahTips: en rad per tooltiprad, "vänster\thöger", färg som |cffRRGGBB först
// på raden. build.js (gameTip) gör om det till HTML precis som spelets egna.
//
// Avstämt mot spelets tooltips 2026-12-06 (300 föremål som finns i båda): API:et ger "ratings" där spelet visar procent.
//   Critical Strike 14 = 1,0 % · Hit 10 = 1,0 % · Dodge 12 = 1,0 % · Parry 15 = 1,0 % · Block 5 = 1,0 %
// Det som inte är avstämt visas som API:et skriver det ("Equip: +14 …"). Utelämnat med flit: Durability (Forevers tooltip
// visar den inte), sköldens Block och antal laddningar (API:ets värden stämmer inte med spelet), Sell Price (build.js
// lägger till den). Mat, dryck och bandage visar ca 25 % högre tal än spelet: API:ets statiska data är från förlanseringen.
const QCOL = { POOR: "9d9d9d", UNCOMMON: "1eff00", RARE: "0070dd", EPIC: "a335ee", LEGENDARY: "ff8000", ARTIFACT: "e6cc80" };
const GREEN = "|cff00ff00", YELLOW = "|cffffd200", GREY = "|cff9d9d9d", BLUE = "|cff66bbff";
const PRIMARY = ["STRENGTH", "AGILITY", "STAMINA", "INTELLECT", "SPIRIT"];   // spelets ordning
const RESIST = ["ARCANE_RESISTANCE", "FIRE_RESISTANCE", "NATURE_RESISTANCE", "FROST_RESISTANCE", "SHADOW_RESISTANCE", "HOLY_RESISTANCE"];
const rank = (list, k) => { const i = list.indexOf(k); return i < 0 ? 99 : i; };
const pct = (v, per) => (v / per).toFixed(1) + "%";
const one = s => String(s || "").replace(/[\t\r\n|]+/g, " ").trim();   // en rad, inga egna färgkoder eller tabbar
const SCHOOL = { SHADOW: "Shadow", FIRE: "Fire", FROST: "Frost", NATURE: "Nature", ARCANE: "Arcane", HOLY: "Holy" };

// "Equip:"-raderna som spelet skriver dem. st = preview_item.stats med is_equip_bonus.
function equipLines(st) {
  const out = [], v = {};
  for (const s of st) v[s.type.type] = s.value;
  const used = new Set();
  if (v.SPELL_HEALING_DONE && v.SPELL_DAMAGE_DONE) {
    out.push("Increases healing done by up to " + v.SPELL_HEALING_DONE + " and damage done by up to " + v.SPELL_DAMAGE_DONE + " for all magical spells and effects.");
    used.add("SPELL_HEALING_DONE"); used.add("SPELL_DAMAGE_DONE");
  }
  for (const s of st) {
    const k = s.type.type, n = s.value;
    if (used.has(k)) continue;
    let m;
    if (k === "CRIT_RATING") out.push("Improves your chance to get a critical strike by " + pct(n, 14) + ".");
    else if (k === "HIT_RATING") out.push("Improves your chance to hit by " + pct(n, 10) + ".");
    else if (k === "DODGE_RATING") out.push("Increases your chance to Dodge an attack by " + pct(n, 12) + ".");
    else if (k === "PARRY_RATING") out.push("Increases your chance to Parry an attack by " + pct(n, 15) + ".");
    else if (k === "BLOCK_RATING") out.push("Increases your chance to Block attacks with a shield by " + pct(n, 5) + ".");
    else if (k === "DEFENSE_SKILL_RATING") out.push("Increased Defense +" + n + ".");
    else if (k === "SPELL_POWER") out.push("Increases damage and healing done by magical spells and effects by up to " + n + ".");
    else if (k === "SPELL_HEALING_DONE") out.push("Increases healing done by spells and effects by up to " + n + ".");
    else if (k === "SPELL_DAMAGE_DONE") out.push("Increases damage done by magical spells and effects by up to " + n + ".");
    else if ((m = /^BONUS_STAT_([A-Z]+)_DAMAGE_DONE/.exec(k)) && SCHOOL[m[1]]) out.push("Increases damage done by " + SCHOOL[m[1]] + " spells and effects by up to " + n + ".");
    else if ((m = /^BONUS_STAT_([A-Z_]+?)_SKILL/.exec(k))) out.push("Increased " + m[1].toLowerCase().replace(/(^|_)([a-z])/g, (x, a, b) => (a ? " " : "") + b.toUpperCase()) + " +" + n + ".");
    else if (k === "ATTACK_POWER") out.push("+" + n + " Attack Power.");
    else if (k === "RANGED_ATTACK_POWER") out.push("+" + n + " Ranged Attack Power.");
    else if (k === "BLOCK_VALUE") out.push("Increases the Block Value of your shield by " + n + ".");
    else if (k === "MANA_REGENERATION") out.push("Restores " + n + " Mana per 5 sec.");
    else if (k === "HEALTH_REGENERATION") out.push("Restores " + n + " health per 5 sec.");
    else if (k === "EXTRA_ARMOR") continue;   // ingår redan i rustningsraden
    else out.push(one(s.display && s.display.display_string) + ".");   // inte avstämt: som API:et skriver det
  }
  return out;
}

// Raderna efter namnet för ett föremål (också det tillverkade föremålet inne i ett recept), utan yrkes- och rykteskrav.
function body(p) {
  const ln = [], inv = (p.inventory_type && p.inventory_type.type) || "NON_EQUIP";
  if (p.name_description && p.name_description.display_string) ln.push(one(p.name_description.display_string));
  if (p.binding && p.binding.name) ln.push(one(p.binding.name));
  if (p.unique_equipped) ln.push(one(p.unique_equipped));
  if (p.item_starts_quest && p.item_starts_quest.display_string) ln.push(one(p.item_starts_quest.display_string));
  if (p.container_slots && p.container_slots.display_string) ln.push(one(p.container_slots.display_string));
  else if (inv === "AMMO") ln.push(one(p.item_class && p.item_class.name) + "\t" + one(p.item_subclass && p.item_subclass.name));
  else if (inv !== "NON_EQUIP" && inv !== "BAG") ln.push(one(p.inventory_type.name) + (p.is_subclass_hidden || !p.item_subclass ? "" : "\t" + one(p.item_subclass.name)));
  const w = p.weapon;
  if (w && w.damage && w.damage.display_string) ln.push(one(w.damage.display_string) + (w.attack_speed ? "\t" + one(w.attack_speed.display_string) : ""));
  if (w && w.dps && w.dps.display_string) ln.push(one(w.dps.display_string));
  if (p.armor && p.armor.display) ln.push(one(p.armor.display.display_string));
  const st = (p.stats || []).filter(s => s && s.type && s.display), prim = s => PRIMARY.includes(s.type.type);
  const white = s => prim(s) || /_RESISTANCE$/.test(s.type.type) || !s.is_equip_bonus;
  for (const s of st.filter(prim).sort((a, b) => rank(PRIMARY, a.type.type) - rank(PRIMARY, b.type.type))) ln.push(one(s.display.display_string));
  for (const s of st.filter(x => white(x) && !prim(x)).sort((a, b) => rank(RESIST, a.type.type) - rank(RESIST, b.type.type))) ln.push(one(s.display.display_string));
  if (p.crafting_reagent) ln.push(BLUE + one(p.crafting_reagent));
  for (const e of equipLines(st.filter(s => !white(s)))) ln.push(GREEN + "Equip: " + e);
  for (const s of p.spells || []) {
    const d = one(s.description).replace(/\s*\([0-3] Sec Cooldown\)$/, "");   // den gemensamma väntetiden visar spelet inte
    if (d) ln.push(GREEN + d);
  }
  if (p.set && p.set.display_string) {
    ln.push(YELLOW + " ", YELLOW + one(p.set.display_string));
    for (const x of p.set.items || []) if (x.item && x.item.name) ln.push(GREY + "  " + one(x.item.name));
    ln.push(GREY + " ");
    for (const e of p.set.effects || []) if (e.display_string) ln.push(GREY + one(e.display_string));
    ln.push(GREY + " ");
  }
  const rq = p.requirements || {};
  for (const k of ["playable_classes", "playable_races", "level"]) if (rq[k] && rq[k].display_string) ln.push(one(rq[k].display_string));
  return ln;
}
// Kraven som står sist (yrke, rykte): i ett recept efter det tillverkade föremålet.
function lastReq(p) {
  const rq = p.requirements || {}, ln = [];
  for (const k of ["skill", "ability", "reputation", "faction"]) if (rq[k] && rq[k].display_string) ln.push(one(rq[k].display_string));
  return ln;
}
const nameLine = p => (QCOL[p.quality && p.quality.type] ? "|cff" + QCOL[p.quality.type] : "") + one(p.name);

function tipFrom(p) {
  if (!p || !p.name) return "";
  const rec = p.recipe && p.recipe.item, isRec = p.item_class && p.item_class.name === "Recipe";
  const teach = isRec && p.description && /^Teaches /.test(p.description) ? "Use: " + one(p.description) : "";
  const desc = p.description && !teach ? YELLOW + '"' + one(p.description) + '"' : "";
  if (!(rec && rec.name)) return [nameLine(p)].concat(body(p), lastReq(p), teach ? [GREEN + teach] : [], desc ? [desc] : []).join("\n");
  // Recept, i spelets ordning: namnet, det tillverkade föremålet med sina rader, "Use: Teaches …", materialen, yrkeskravet.
  const own = body(p), isLearn = l => l.indexOf(GREEN + "Use: Teaches ") === 0;
  const ln = [nameLine(p)].concat(own.filter(l => !isLearn(l)), [" " + one(rec.name)], body(rec), lastReq(rec));
  for (const l of own.filter(isLearn)) ln.push(l.slice(GREEN.length));
  if (teach) ln.push(teach);
  if (p.recipe.reagents_display_string) ln.push(one(p.recipe.reagents_display_string));
  return ln.concat(lastReq(p)).join("\n");
}
module.exports = { tipFrom };
