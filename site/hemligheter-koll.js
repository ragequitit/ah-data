// hemligheter-koll.js – bevakar Forevers olösta hemligheter (Joakim 2026-12-17: "bevaka dem", skriv how-to när de knäcks).
// Läser umbralmarket.com/forever/secrets (varje kort har data-s = solved/unsolved/upcoming/expired) och jämför med förra
// körningen i hemligheter-status.json. Skriver ut: nyss lösta (→ dags för howto/<key>.json), nya hemligheter, och lösta
// som vi ännu inte har någon how-to-guide för. Kör: node hemligheter-koll.js   (--tyst: bara ändringar)
const fs = require("fs"), path = require("path");
const URL = "https://umbralmarket.com/forever/secrets", STATE = path.join(__dirname, "hemligheter-status.json"), HOWTO = path.join(__dirname, "howto");
const tyst = process.argv.includes("--tyst");
const norm = (s) => s.toLowerCase().replace(/[’'`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
fetch(URL, { headers: { "User-Agent": "Mozilla/5.0 (secrets watch)" } }).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); }).then((html) => {
  const now = {}, re = /class="fvs-card[^"]*"\s+href="\/forever\/secrets\/([^"]+)"[^>]*data-s="([a-z]+)"[^>]*data-find="([^"]*)"/g;
  let m; while ((m = re.exec(html))) now[m[1]] = { s: m[2], name: m[1].replace(/-/g, " ") };
  // namnet står snyggare i rubriken efter kortet: "<Status> secret <Namn>"
  const re2 = /href="\/forever\/secrets\/([^"]+)"[\s\S]{0,1500}?<b class="fvs-card-n">([^<]{2,80})<\/b>/g;
  while ((m = re2.exec(html))) if (now[m[1]]) now[m[1]].name = m[2].trim().replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&");
  if (!Object.keys(now).length) throw new Error("hittade inga kort, har sidan bytt utseende?");
  const old = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, "utf8")) : { secrets: {} };
  const have = fs.readdirSync(HOWTO).filter((f) => f.endsWith(".json")).map((f) => { const j = JSON.parse(fs.readFileSync(path.join(HOWTO, f), "utf8")); return norm(f.replace(".json", "") + " " + j.title + " " + (j.find || "")); }).join(" | ");
  const covered = (k, n) => { const w = norm(n).split(" ").filter((x) => x.length > 3); return have.includes(norm(k)) || (w.length && w.every((x) => have.includes(x))); };
  const solvedNow = [], fresh = [], missing = [], unsolved = [];
  for (const k in now) {
    const o = old.secrets[k];
    if (!o) fresh.push(k);
    else if (o.s !== now[k].s && now[k].s === "solved") solvedNow.push(k);
    if (now[k].s === "solved" && !covered(k, now[k].name)) missing.push(k);
    if (now[k].s === "unsolved") unsolved.push(k);
  }
  const line = (k) => "  " + now[k].name + " (" + now[k].s + ") " + URL + "/" + k;
  if (solvedNow.length) console.log("LÖST sedan sist – skriv howto/<key>.json:\n" + solvedNow.map(line).join("\n"));
  if (fresh.length && old.t) console.log("Nya hemligheter på listan:\n" + fresh.map(line).join("\n"));
  if (!tyst || solvedNow.length || (fresh.length && old.t)) {
    console.log("Olösta just nu (" + unsolved.length + "): " + unsolved.map((k) => now[k].name).join(", "));
    console.log("Lösta utan egen how-to hos oss (" + missing.length + "): " + missing.map((k) => now[k].name).join(", "));
  }
  if (!solvedNow.length && !(fresh.length && old.t) && !tyst) console.log("Inget nytt sedan " + (old.t || "aldrig") + ".");
  fs.writeFileSync(STATE, JSON.stringify({ t: new Date().toISOString().slice(0, 16), secrets: now }, null, 1));
}).catch((e) => { console.error("hemligheter-koll: " + e.message); process.exit(1); });
