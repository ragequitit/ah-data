// gph-sida.js – landningssidan för addonet Gold per Hour (gph.html) och zippen som sidan länkar till.
//   node gph-sida.js          bygger bara gph.html ur addon/GoldPerHour/README.md + GoldPerHour.toc
//   node gph-sida.js --zip    packar dessutom GoldPerHour.zip ur addon/GoldPerHour/ och lägger den här (= publiceras
//                             vid nästa synka.js – gör det BARA när Joakim testat versionen i spelet)
// Sidan: titel, version, nedladdningsknapp, bild (publik/assets/gph/panel.webp om den finns, annars en ritad panel),
// funktioner och ändringslistan ur README:ns "## Changes". Publiceras av synka.js (SITE_FILES) och build.js kopierar
// gph.html till publik/ i molnbygget, som zippen.
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ADDON = path.join(__dirname, "..", "..", "addon", "GoldPerHour");
const readme = fs.readFileSync(path.join(ADDON, "README.md"), "utf8");
const toc = fs.readFileSync(path.join(ADDON, "GoldPerHour.toc"), "utf8");
const version = (toc.match(/^## Version:\s*(\S+)/m) || [])[1];
if (!version) throw new Error("ingen ## Version i GoldPerHour.toc");

if (process.argv.includes("--zip")) {
  const out = path.join(__dirname, "GoldPerHour.zip");
  const tmp = path.join(__dirname, "..", "..", "addon", "GoldPerHour.zip");
  if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  // bsdtar (Windows tar.exe) gör en riktig zip med mappen GoldPerHour/ överst, som addonzippar ska se ut
  execFileSync("C:/Windows/System32/tar.exe", ["-a", "-cf", "GoldPerHour.zip", "GoldPerHour"], { cwd: path.join(__dirname, "..", "..", "addon") });
  fs.copyFileSync(tmp, out);
  console.log("zip " + version + ": " + fs.statSync(out).size + " byte → " + out);
}

// --- ändringslistan: "- **0.13.1** (2026-12-18): text" (fortsättningsrader indragna)
const changes = [];
const sect = readme.split(/^## Changes\s*$/m)[1] || "";
for (const line of sect.split("\n")) {
  const m = line.match(/^- \*\*(\d+\.\d+\.\d+)\*\* \((\d{4}-\d{2}-\d{2})\):\s*(.*)$/);
  if (m) changes.push({ v: m[1], d: m[2], t: m[3] });
  else if (/^\s+\S/.test(line) && changes.length) changes[changes.length - 1].t += " " + line.trim();
  else if (/^## /.test(line) && changes.length) break;
}
if (!changes.length) throw new Error("hittar inga ändringsrader i README.md");
const FIX = /\b(no longer|fixed|instead of|was|were|is gone|not\b|corrected|wrong)\b/i;   // grov märkning: rättning eller nytt

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`(.+?)`/g, "<code>$1</code>");
const shot = fs.existsSync(path.join(__dirname, "publik", "assets", "gph", "panel.webp"));
const ICON = "https://ragequitit.github.io/ah/assets/icons/hx-gph.webp";
const ZIP = "GoldPerHour.zip";
const ATLAS = "https://ragequitit.github.io/ah/";

const features = [
  ["Gold per hour", "One small panel: gold per hour, earned so far and the time. Hover for a quick look, click for the details window."],
  ["XP per hour", "Second row: XP per hour and the time to your next level. Quest XP counts too. Hide it with one setting."],
  ["Your own prices", "Loot counts at the cheapest auction house price after the cut, read when you open the auction house. Start prices are included, nothing is downloaded."],
  ["Sessions and records", "Every session is saved with its zone, coin and the ten most valuable things you got. Rename, continue or delete it. Your record is kept."],
  ["Battleground mode", "Honor per hour, rank and the wins left to the next rank. A PvP gear list from the vendors you visit, with \"What to get\" and a stat comparison with what you wear."],
  ["Reputation mode", "Reputation per hour, your standing and the next one in N hours. The reputation vendors you open are listed with what they need."],
  ["Herbs and veins", "Every spot you gather gets a ring on the minimap and the world map, strong for five minutes and then faint, so you find your route again."],
  ["Counts the right way", "Vendor, mail, trade and bank money is never counted. Pause, AFK and resting in town stop the clock. A clam or a box is replaced by what comes out of it."],
];

const hero = shot
  ? `<img class="shot" src="assets/gph/panel.webp" alt="The Gold per Hour panel in the game" width="640" loading="eager">`
  : `<div class="mock" aria-label="The panel: two rows, gold per hour and XP per hour">
  <div class="mrow"><span class="ml">Gold/h</span><span class="mr"><b class="g">41</b><i class="c g">g</i> <b>12</b><i class="c s">s</i> <span class="dim">· 1 h 32 m</span></span></div>
  <div class="mrow"><span class="ml">XP/h</span><span class="mr"><b class="x">12 400</b> <span class="dim">· ding in 2 h 10 m</span></span></div>
  <div class="mbtn"><span>Pause</span><span>Stop</span></div>
</div>`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Gold per Hour ${esc(version)} · addon for WoW Forever</title>
<meta name="description" content="Gold per Hour (GPH): a small addon that shows gold and XP per hour while you farm, with battleground and reputation modes and a memory of your herbs and veins. Free download.">
<meta property="og:title" content="Gold per Hour ${esc(version)} · WoW Forever addon">
<meta property="og:description" content="How much gold and XP you make per hour, whatever you farm. One small panel, nothing to download.">
<meta property="og:image" content="${ICON}">
<link rel="icon" href="${ICON}">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600&family=Instrument+Sans:wght@400;500;600&display=swap">
<style>
:root { color-scheme: dark; --bg:#130F0D; --panel:#151210; --inset:#100E0D; --alt:#191613; --line:#3A2E23; --bronze:#795934;
  --fg:#EEE6D9; --grey:#B9AEA1; --gold:#F2CA74; --edge:#F6C448; --green:#7fd49a; --red:#ff5a4a; --btn-a:#631C13; --btn-b:#35110F;
  --display:"Cinzel",Georgia,serif; --body:"Instrument Sans","Segoe UI",system-ui,sans-serif; }
* { box-sizing:border-box; }
html,body { margin:0; background:var(--bg); color:var(--fg); font:15px/1.5 var(--body); }
body { background:radial-gradient(1200px 600px at 50% -200px, #2a1c10 0%, var(--bg) 70%); }
a { color:var(--gold); }
.wrap { max-width:1000px; margin:0 auto; padding:28px 20px 60px; }
.top { display:flex; align-items:center; gap:18px; flex-wrap:wrap; }
.top img { width:72px; height:72px; border-radius:10px; border:1px solid var(--bronze); background:var(--inset); }
h1 { font:600 38px/1.1 var(--display); color:var(--gold); margin:0; letter-spacing:.5px; }
.sub { color:var(--grey); margin:4px 0 0; }
.ver { display:inline-block; margin-left:10px; padding:2px 10px; border:1px solid var(--bronze); border-radius:4px; color:var(--fg); font:600 14px var(--body); vertical-align:middle; }
.back { margin-left:auto; color:var(--grey); text-decoration:none; font-size:14px; }
.back:hover { color:var(--gold); }
.hero { display:grid; grid-template-columns:1.1fr .9fr; gap:28px; align-items:center; margin:34px 0 10px; padding:26px; background:var(--panel); border:1px solid var(--bronze); box-shadow:inset 0 0 0 1px var(--line), 0 20px 60px rgba(0,0,0,.5); }
.hero h2 { font:600 24px/1.25 var(--display); color:var(--fg); margin:0 0 10px; }
.hero p { color:var(--grey); margin:0 0 20px; }
.dl { display:inline-flex; align-items:center; gap:10px; padding:14px 26px; background:linear-gradient(var(--btn-a), var(--btn-b)); border:1px solid #8a4a2a; box-shadow:inset 0 1px 0 rgba(255,255,255,.12); color:#fff; text-decoration:none; font:600 17px var(--body); }
.dl:hover { filter:brightness(1.15); }
.dl small { font-weight:400; color:#e8c9a8; }
.note { color:var(--grey); font-size:13px; margin-top:12px; }
.shot { width:100%; height:auto; border:1px solid var(--line); display:block; }
/* ritad panel tills en skärmbild finns: samma proportioner och färger som spelets tooltip-ram */
.mock { background:rgba(10,10,10,.92); border:2px solid #a08a4a; border-radius:3px; padding:10px 12px; width:100%; max-width:360px; margin:0 auto; font-size:15px; box-shadow:0 10px 40px rgba(0,0,0,.6); }
.mrow { display:flex; justify-content:space-between; gap:10px; padding:3px 0; }
.ml { color:#fff; } .mr b { font-weight:600; } .mr .g { color:#fff; } .mr .x { color:#c58cff; } .dim { color:#999; }
.c { font-style:normal; font-size:12px; padding:0 2px; } .c.g { color:#f2ca74; } .c.s { color:#c9ccd3; }
.mbtn { display:flex; gap:6px; margin-top:8px; } .mbtn span { flex:1; text-align:center; padding:3px 0; border:1px solid #6b5a30; background:#1c1a14; color:#f2ca74; font-size:13px; border-radius:3px; }
h3 { font:600 22px/1.2 var(--display); color:var(--gold); margin:44px 0 16px; }
.feat { display:grid; grid-template-columns:repeat(auto-fill, minmax(290px, 1fr)); gap:12px; }
.feat div { background:var(--panel); border:1px solid var(--line); padding:14px 16px; }
.feat b { display:block; color:var(--fg); font-size:16px; margin-bottom:4px; }
.feat span { color:var(--grey); font-size:14px; }
.steps { counter-reset:s; display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:12px; padding:0; margin:0; list-style:none; }
.steps li { background:var(--panel); border:1px solid var(--line); padding:14px 16px 14px 54px; position:relative; color:var(--grey); font-size:14px; }
.steps li::before { counter-increment:s; content:counter(s); position:absolute; left:14px; top:12px; width:28px; height:28px; border:1px solid var(--bronze); border-radius:50%; display:grid; place-items:center; color:var(--gold); font:600 15px var(--display); }
.steps b { color:var(--fg); display:block; margin-bottom:2px; font-size:15px; }
code { background:var(--inset); border:1px solid var(--line); padding:0 5px; border-radius:3px; color:var(--fg); font-size:13px; }
.log { border:1px solid var(--line); background:var(--panel); }
.log div { display:grid; grid-template-columns:84px 104px 1fr; gap:14px; padding:12px 16px; border-top:1px solid var(--line); font-size:14px; color:var(--grey); }
.log div:first-child { border-top:0; }
.log div:nth-child(even) { background:var(--alt); }
.log .v { color:var(--fg); font-weight:600; } .log .d { color:var(--grey); }
.log .tag { display:inline-block; font-size:11px; padding:1px 6px; border-radius:3px; margin-right:6px; vertical-align:1px; border:1px solid; }
.tag.fix { color:var(--green); border-color:rgba(127,212,154,.4); } .tag.new { color:var(--edge); border-color:rgba(246,196,72,.4); }
.log b { color:var(--fg); font-weight:600; }
.more { margin-top:10px; background:none; border:1px solid var(--bronze); color:var(--gold); padding:8px 16px; font:500 14px var(--body); cursor:pointer; }
.foot { margin-top:50px; color:var(--grey); font-size:13px; border-top:1px solid var(--line); padding-top:16px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; }
@media (max-width:760px) { .hero { grid-template-columns:1fr; } h1 { font-size:30px; } .log div { grid-template-columns:auto 1fr; gap:4px 14px; } .log div > span:last-child { grid-column:1 / -1; } .back { margin-left:0; } }
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <img src="${ICON}" alt="" width="72" height="72">
    <div>
      <h1>Gold per Hour <span class="ver">${esc(version)}</span></h1>
      <p class="sub">An addon for WoW Forever by Whippit. Free, no account, nothing downloaded in the game.</p>
    </div>
    <a class="back" href="${ATLAS}">← Azeroth Atlas</a>
  </header>

  <section class="hero">
    <div>
      <h2>How much gold and XP you make per hour, whatever you farm.</h2>
      <p>One small panel with two rows. Prices come from your own auction house scan, so the number is what the loot is worth on your realm, not a guess.</p>
      <a class="dl" href="${ZIP}" download>Download ${esc(version)} <small>· zip</small></a>
      <div class="note">Updated ${esc(changes[0].d)}. Unzip into <code>Interface\\AddOns</code>, restart the game. Everything you have saved is kept when you update.</div>
    </div>
    ${hero}
  </section>

  <h3>What it does</h3>
  <div class="feat">
${features.map(([t, s]) => `    <div><b>${esc(t)}</b><span>${esc(s)}</span></div>`).join("\n")}
  </div>

  <h3>Install</h3>
  <ol class="steps">
    <li><b>Download the zip</b>With the button above. You get a folder named GoldPerHour.</li>
    <li><b>Put the folder in AddOns</b>In <code>World of Warcraft\\_forever_\\Interface\\AddOns\\</code>, next to your other addons. Updating: replace the old folder.</li>
    <li><b>Restart the game</b>Press Start on the panel and farm. <code>/gph</code> shows or hides it, right-click for the settings.</li>
  </ol>

  <h3>Changes</h3>
  <div class="log" id="log">
${changes.map((c, i) => `    <div${i >= 8 ? ' hidden' : ''}><span class="v">${esc(c.v)}</span><span class="d">${esc(c.d)}</span><span><span class="tag ${FIX.test(c.t) ? "fix\">Fix" : "new\">New"}</span>${md(c.t)}</span></div>`).join("\n")}
  </div>
  ${changes.length > 8 ? `<button class="more" id="more">Show all ${changes.length} versions</button>` : ""}

  <footer class="foot">
    <span>Gold per Hour is free. Prices are read from the auction house in the game; nothing leaves your computer.</span>
    <a href="${ATLAS}">Azeroth Atlas</a>
  </footer>
</div>
<script>
var m = document.getElementById("more");
if (m) m.onclick = function () { document.querySelectorAll("#log [hidden]").forEach(function (d) { d.hidden = false; }); m.remove(); };
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(__dirname, "gph.html"), html);
console.log("gph.html " + version + ", " + changes.length + " versioner i listan" + (shot ? ", skärmbild" : ", ritad panel (ingen assets/gph/panel.webp)"));
