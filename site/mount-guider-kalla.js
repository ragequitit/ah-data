// mount-guider-kalla.js – skriver mount-guider.json: hur varje mount fås på Forever, med egna ord (Joakim 2026-11-29:
// "Dreadsteed … dead end … så här får du den … hela questlinen … materialen med AH-priser och klumpsumman").
// Fakta kollade 2026-11-29 mot Warcraft Wiki, Wowhead Classic, classicdb (1.12) och Forever-guider (warcrafttavern,
// conquestcapped, wow-boost, expcarry, wowforever.be). Texterna är egna. Nyckel: mountens namn, eller id när två heter
// lika (Summon Warhorse 41 = Alliance, 2923 = Forsaken). mats: [item-id, antal, namn, not]; gold i koppar.
// Kör: node dashboard/ah-sida/mount-guider-kalla.js
const fs = require("fs");
const path = require("path");
const g = 10000;
const m = {};

// ---- Klass-mounts ----
m["Summon Felsteed"] = { bind: "BoP", lvl: 40,
  how: "Warlocks get the Felsteed from a short class quest at level 40 – no gold, no materials. On Forever the quest also teaches Apprentice Riding.",
  steps: [
    { q: "Summon Felsteed", npc: "Your warlock trainer", zone: "Orgrimmar, Undercity, Stormwind or Ironforge", do: "The trainer sends you to Ratchet." },
    { q: "Summon Felsteed", id: 4490, npc: "Strahad Farsan", zone: "Ratchet, The Barrens", do: "Talk to him and he teaches you the spell." }],
  notes: ["Finished it before the 9 November hotfix and still lack riding skill? Summon the Felsteed once and the skill appears."] };

m["Summon Dreadsteed"] = { bind: "BoP", lvl: 60, group: "Scholomance + Dire Maul West",
  how: "The warlock epic mount is a long level 60 chain: you collect ritual items for a goblin in Burning Steppes, run an errand in Felwood and Scholomance, and finish with a summoning ritual in Dire Maul West. Bring a group for the last two steps.",
  steps: [
    { q: "Mor'zul Bloodbringer", id: 7562, npc: "Warlock trainers in the capitals", do: "Find Mor'zul by the Altar of Storms in Burning Steppes." },
    { q: "Rage of Blood", id: 7563, npc: "Mor'zul Bloodbringer", zone: "Burning Steppes", do: "Collect 30 Raging Beast's Blood from the owlbeasts in Winterspring." },
    { q: "Wildeyes", id: 7564, npc: "Mor'zul Bloodbringer", zone: "Burning Steppes", do: "Take the Case of Blood to the goblin Gorzeeki Wildeyes close by." },
    { q: "Bell of Dethmoora", id: 7626, npc: "Gorzeeki Wildeyes", zone: "Burning Steppes", do: "Hand in 10 Elixir of Shadow Power." },
    { q: "Wheel of the Black March", id: 7627, npc: "Gorzeeki Wildeyes", zone: "Burning Steppes", do: "Hand in 6 Large Brilliant Shard and 25 Dark Iron Ore." },
    { q: "Doomsday Candle", id: 7628, npc: "Gorzeeki Wildeyes", zone: "Burning Steppes", do: "Hand in 35 Black Dragonscale." },
    { q: "Arcanite", id: 7630, npc: "Gorzeeki Wildeyes", zone: "Burning Steppes", do: "Hand in 3 Arcanite Bar once the bell, wheel and candle are done." },
    { q: "Lord Banehollow", id: 7623, npc: "Gorzeeki Wildeyes", zone: "Burning Steppes", do: "Buy Shadowy Potions from Gorzeeki, then sneak through Jaedenar to Lord Banehollow in Shadow Hold, Felwood." },
    { q: "Ulathek the Traitor", id: 7624, npc: "Lord Banehollow", zone: "Shadow Hold, Felwood", do: "Kill Ulathek and his four guards and bring back his heart." },
    { q: "Xorothian Stardust", id: 7625, npc: "Lord Banehollow", zone: "Shadow Hold, Felwood", do: "Buy the stardust from Ur'dan for 150g and take it to Gorzeeki." },
    { q: "Imp Delivery", id: 7629, npc: "Gorzeeki Wildeyes", zone: "Scholomance", do: "Open the Imp in a Jar at the alchemy lab in Scholomance, wait for the parchment and bring it back." },
    { q: "Dreadsteed of Xoroth", id: 7631, npc: "Mor'zul Bloodbringer", zone: "Dire Maul West", do: "Free and kill Immol'thar, set up the ritual on his platform, survive the waves, kill the Dreadsteed and talk to its spirit." }],
  mats: [[18590, 30, "Raging Beast's Blood", "Winterspring owlbeasts", 1], [9264, 10, "Elixir of Shadow Power"], [14344, 6, "Large Brilliant Shard"], [11370, 25, "Dark Iron Ore"],
    [15416, 35, "Black Dragonscale"], [12360, 3, "Arcanite Bar"], [6265, 12, "Soul Shard", "for repairing the ritual during the fight", 1]],
  gold: 418 * g, goldNote: "stardust 150g, J'eevee's Jar 150g, lodestone 50g, glyphs 50g, potions ~18g",
  notes: ["Ritual items (bell, wheel, candle) are bound to you – a friend who already has them can bring them instead, which saves ~260g.",
    "The ritual needs a tank and damage; a second warlock keeps the circle repaired with the lodestone.",
    "Bring a Crescent Key or a rogue to get into Dire Maul West.",
    "On Forever the last quest also teaches Journeyman Riding.",
    "Warcraft Wiki lists smaller amounts for the bell, candle and arcanite (2, 3 and 1) – the list above uses the 1.12 numbers from Wowhead. Check the quest text in game."] };

const warhorse = { bind: "BoP", lvl: 40,
  how: "Paladins get the Warhorse from a short class quest at level 40 – free, no materials.",
  steps: [
    { q: "The Tome of Nobility", npc: "Your paladin trainer", zone: "Stormwind or Ironforge", do: "The trainer sends you to Duthorian Rall in Stormwind." },
    { q: "The Tome of Nobility", id: 1661, npc: "Duthorian Rall", zone: "Cathedral Square, Stormwind", do: "Talk to him and he teaches you the spell." }] };
m["41"] = warhorse;
m["2923"] = { bind: "BoP", lvl: 40,
  how: "Forsaken paladins get their level 40 Warhorse from their own class quest, started at the paladin trainer in Undercity. Free, no materials." };
m["Summon Charger"] = { bind: "BoP", lvl: 60, group: "Stratholme, Dire Maul East, Scholomance",
  how: "The paladin epic mount is a level 60 chain that starts with Lord Grayson Shadowbreaker in Stormwind. You exorcise Terrordale, have barding made, get it blessed in Dire Maul and end by redeeming a fallen charger in Scholomance.",
  steps: [
    { q: "Lord Grayson Shadowbreaker", id: 7638, npc: "Duthorian Rall", zone: "Stormwind", do: "Go see Shadowbreaker in Stormwind." },
    { q: "Emphasis on Sacrifice", id: 7637, npc: "Lord Grayson Shadowbreaker", zone: "Stormwind", do: "Pay High Priest Rohan in Ironforge 150g for the Exorcism Censer." },
    { q: "To Show Due Judgment", id: 7639, npc: "High Priest Rohan", zone: "Ironforge", do: "Bring the censer back to Shadowbreaker." },
    { q: "Exorcising Terrordale", id: 7640, npc: "Lord Grayson Shadowbreaker", zone: "Eastern Plaguelands", do: "Use the censer and destroy 25 Terrordale Spirits." },
    { q: "The Work of Grimand Elmore", id: 7641, npc: "Lord Grayson Shadowbreaker", zone: "Stormwind", do: "Visit Grimand Elmore in the Dwarven District." },
    { q: "Collection of Goods", id: 7642, npc: "Grimand Elmore", zone: "Stormwind", do: "Bring the materials and 150g – he makes the Arcanite Barding." },
    { q: "Ancient Equine Spirit", id: 7643, npc: "Lord Grayson Shadowbreaker", zone: "Dire Maul East", do: "Kill Tendris Warpwood to free the spirit, feed it and let it bless the barding." },
    { q: "Manna-Enriched Horse Feed", id: 7645, npc: "Merideth Carlson", zone: "Southshore", do: "Bring 20 Enriched Manna Biscuit and 50g for the feed." },
    { q: "Blessed Arcanite Barding", id: 7644, npc: "Ancient Equine Spirit", zone: "Dire Maul East", do: "Take the blessed barding to Shadowbreaker." },
    { q: "The Divination Scryer", id: 7646, npc: "Lord Grayson Shadowbreaker", zone: "Stormwind", do: "Bring an Azerothian Diamond and a Pristine Black Diamond." },
    { q: "Judgment and Redemption", id: 7647, npc: "Lord Grayson Shadowbreaker", zone: "Scholomance", do: "With a group: kill Rattlegore, use the scryer, defeat Death Knight Darkreaver and give his soul to the fallen charger." }],
  mats: [[12360, 6, "Arcanite Bar"], [13180, 5, "Stratholme Holy Water", "supply crates in Stratholme", 1], [14047, 40, "Runecloth"], [8836, 10, "Arthas' Tears"],
    [13724, 20, "Enriched Manna Biscuit", "Argent Dawn, Friendly"], [12800, 1, "Azerothian Diamond"], [18335, 1, "Pristine Black Diamond"]],
  gold: 350 * g, goldNote: "censer 150g, barding 150g, feed 50g" };
m["Summon Forsaken Charger"] = { bind: "BoP", lvl: 60,
  how: "Forsaken paladins have their own level 60 epic mount chain. It starts at the paladin trainer in Undercity and leads on to Bandarion Keep. Since the 25 November hotfix the chain also teaches Journeyman Riding." };

// ---- Rykte, PvP och raid ----
m["Frostwolf Howler"] = { bind: "BoP", lvl: 60, how: "Reach Exalted with the Frostwolf Clan by playing Alterac Valley, then buy the Horn of the Frostwolf Howler from Grunnda Wolfheart in Alterac Valley or Jekyll Flandring in Alterac Mountains. Needs Journeyman Riding." };
m["Stormpike Battle Charger"] = { bind: "BoP", lvl: 60, how: "Alliance only: reach Exalted with the Stormpike Guard in Alterac Valley and buy the reins from Gaelden Hammersmith or Thanthaldis Snowgleam. Needs Journeyman Riding." };
m["Winterspring Frostsaber"] = { bind: "BoP", lvl: 60, how: "Alliance only: grind the Wintersaber Trainers to Exalted with their repeatable quests in Winterspring, then buy the reins from Rivern Frostwind at Frostsaber Rock. Races other than night elves also need Exalted with Darnassus." };
m["Rivendare's Deathcharger"] = { bind: "BoP", lvl: 60, group: "5-man", how: "A rare drop (about 1 % in Classic) from Baron Rivendare at the end of the undead side of Stratholme. Farm him with a group." };
m["Swift Razzashi Raptor"] = { bind: "BoP", lvl: 60, group: "20-man raid", how: "A rare drop from Bloodlord Mandokir in Zul'Gurub. The raids open on Forever on 9 December." };
m["Swift Zulian Tiger"] = { bind: "BoP", lvl: 60, group: "20-man raid", how: "A rare drop from High Priest Thekal in Zul'Gurub. The raids open on Forever on 9 December." };
const aq = "A rare drop from the trash in the Temple of Ahn'Qiraj (40-man raid). The tank only works inside the temple.";
for (const c of ["Blue", "Red", "Yellow", "Green"]) m["Summon " + c + " Qiraji Battle Tank"] = { bind: "BoP", lvl: 60, group: "40-man raid", how: aq };
m["116"] = m["121"] = { bind: "BoP", lvl: 60, how: "In Classic the black tank went to the players who rang the Scarab Gong first when Ahn'Qiraj opened. Forever hasn't said how it will be handed out." };

// ---- Forever ----
m["Spectral Bear"] = { bind: "Account", lvl: 60, how: "The last reward on the Legacy Track: collect 55 Legacy Points from the account-wide Legacy Challenges." };
m["Pack Kodo"] = { bind: "BoP", lvl: 60, how: "Fill supply orders (Waylaid crates) until you are Exalted with Durotar Supply and Logistics – or the Azeroth Commerce Authority for Alliance – then pay 6,000 Merchant's Favor to Okamache at the Crossroads (Alliance: Huey Sunnydale)." };
m["Cerulean Prideclaw"] = { bind: "Account", lvl: 60, how: "Comes with every WoW Forever edition you buy, starting with the Skyborne Heroic Pack. It also works in retail." };
m["Veteran Adventurer's Loyal Companion"] = { bind: "Account", lvl: 40, how: "Comes with the Skyborne Epic Pack and the bigger editions (not the Heroic Pack). 60 % speed at 40, 100 % at 60." };
for (const c of ["Empyrean", "Stormy", "Umber"]) {
  m[c + " Galestrider"] = { bind: "BoP", lvl: 40, gold: 20 * g, how: "Skyborne mount: learn Galestrider Riding and buy it from Genn Fairweather on Zephras Isle (53.8, 81.3). Other races need Exalted with the Skyborne." };
  m["Swift " + c + " Galestrider"] = { bind: "BoP", lvl: 60, gold: 200 * g, how: "Skyborne epic mount: buy it from Genn Fairweather on Zephras Isle once you have Journeyman Riding and Galestrider Riding." };
}
m["Black Skeletal Horse"] = { bind: "BoP", lvl: 40, gold: 20 * g, how: "Undead racial mount: pick it as your free first horse in the quest 'A Steed in Death as They Were in Life', or buy it from Zachariah Post in Brill." };
m["Skeletal Horse"] = { bind: "BoP", lvl: 40, how: "The Undead starter horse: pick it in the free quest 'A Steed in Death as They Were in Life' when you train Apprentice Riding in Brill." };
m["White Kodo"] = { bind: "BoP", lvl: 40, gold: 20 * g, how: "Tauren racial mount: pick it in the free quest 'Your First Riding Kodo', or buy it from Harb Clawhoof in Bloodhoof Village." };
m["Lavender Kodo"] = { bind: "BoP", lvl: 40, gold: 20 * g, how: "Do Tylana Clawhoof's 'Your First Riding Kodo' quest at Sun Rock Retreat in Stonetalon Mountains, or buy it from her." };
m["Striped Dawnsaber"] = { bind: "BoP", lvl: 40, gold: 20 * g, how: "Night elf racial mount: pick it in the free quest 'Your First Feline Friend', or buy it from Lelanai in Darnassus." };
m["Ochre Skeletal Warhorse"] = { bind: "BoP", lvl: 60, gold: 200 * g, how: "Undead epic mount: buy it from Zachariah Post in Brill once you have Journeyman Riding." };
m["Venomhide Ravasaur"] = { how: "Horde mount brought back from Wrath of the Lich King, where it came from a daily quest chain in Un'Goro Crater. Forever hasn't said how to get it yet." };
m["Swift Hyjal Stag"] = { how: "New on Forever and probably tied to Mount Hyjal. The source hasn't been revealed yet." };
m["Riding Turtle"] = { bind: "BoP", lvl: 20, how: "Was a loot card from the trading card game. No Forever source yet." };

// Gamla mounts som togs bort i patch 1.4 eller aldrig såldes
const gone = "One of the old mounts that was removed in patch 1.4 or never sold. It's in the game files, but no Forever source is known.";
for (const n of ["Arctic Wolf", "Red Wolf", "Winter Wolf", "Black Ram", "Frost Ram", "Frostsaber", "Nightsaber", "Tiger", "Golden Sabercat", "Ivory Raptor", "Mottled Red Raptor",
  "Icy Blue Mechanostrider", "White Mechanostrider", "Palomino Stallion", "White Stallion", "Green Kodo", "Teal Kodo", "Riding Kodo"]) m[n] = { how: gone };

// Ridträning på Forever: Apprentice 75 vid 40 för 100g (första rasmounten ingår), Journeyman 150 vid 60 för 1000g; Honored med
// sin sida ger 10 % rabatt; andra rasers mounts kräver Exalted med den rasen. Extra mounts 20g / 200g.
const riding = { 75: [40, 100 * g], 150: [60, 1000 * g] };
const notes = { vendor: "Mounts from another race need Exalted with that race. Honored with your own faction gives 10 % off." };
fs.writeFileSync(path.join(__dirname, "mount-guider.json"), JSON.stringify({ t: Date.now(), riding, notes, m }));
console.log("mount-guider.json: " + Object.keys(m).length + " guider");
