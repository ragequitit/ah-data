# AH-sidan / Azeroth Atlas – instruktioner för Claude

Det här repot driver Whippits WoW Forever-sajt "Azeroth Atlas" (auktionshuset, kartor, guider, Armory) på
www.chriswhippit.com/ah och ragequitit.github.io/ah. Den här filen är "hjärnan" för sessioner som körs i molnet
(claude.ai/code från telefonen) och inte har tillgång till hemdatorn.

## Så pratar du med Whippit

- **Skriv alltid på svenska**, kort och enkelt. Han är inte programmerare: säg vad som ändrats och var det syns.
- Avsluta varje rapport om något du byggt med **3 korta idéer** på vad som kan bli bättre (inte tidsplanering).
- Han vill ha det visuellt, i WoW-stil, med lite text och inga tomma ytor. Allt ska alltid vara aktuellt.
- Inga gissningar om priser: visa faktiska siffror. Ett lågt pris från en enda scan är ofta en ensam listning,
  inget köpråd.

## Hur repot fungerar

- **Grenen `main`**: AH-data per hus (mapparna med siffror, `last/`, `meta/`), hämtningsskripten i `cloud/` och
  workflowen `.github/workflows/hamta.yml`. Workflowen hämtar Blizzards AH ungefär var 20:e minut, bygger sidan och
  publicerar den till repot `ragequitit/ah` (GitHub Pages). Varje körning startar själv nästa (jobbet `nasta`).
  Den skriver om main med `--amend` och `--force`, så dra alltid färskt (`git fetch` + rebase) precis innan du pushar.
- **Grenen `egna`**: det som kommer från hemdatorn: egna scans (`scans.jsonl` m.fl.), speldata (`spel.json`) och
  **sidans källa i `site/`**: `site/index.html` (själva sidan), `site/build.js` (bygget) och alla json-/hämtskript.
  Hämta grenen med `git fetch origin egna` och `git worktree add ../egna origin/egna` (eller checkout).
- Ändra sidan: redigera i `site/` på grenen `egna`, committa och pusha till `egna` (vanlig push, ingen force).
  Nästa körning av workflowen bygger och publicerar ändringen (inom ~20 minuter). Har du `gh` kan du starta den
  direkt: `gh workflow run hamta.yml -R ragequitit/ah-data`.
- Testa bygget innan push: `cd site && AH_HOUSE=113 node build.js` (miljövariablerna står i hamta.yml).
- Committa med `ragequitit@users.noreply.github.com` (namn `ragequitit`), aldrig en riktig mejladress.

## VIKTIGT: logga varje ändring du gör på `egna`

Hemdatorn har originalet av `site/` och skriver annars över grenen när den synkar. Den stoppar sedan 2026-12-19 om
grenen har ändrats av någon annan, men ändringarna måste ändå hämtas hem för hand. Därför:

- Skriv en rad per ändring i **`MOLN-ANDRINGAR.md` på grenen `main`**: datum, vilka filer i `site/` och vad som
  ändrades. Skapa filen om den saknas. Det är listan som hemdatorn går igenom när Whippit kommer hem.
- Ändra aldrig scans, `spel.json` eller AH-datan för hand.

## Regler för sidan

- **Bara engelska** på sidan (`lang = "en"`, nya texter i `S.en`). Ingen analytics.
- **Föremål är alltid hopkopplade**: allt som visar ett föremål får tooltip med `tipA(id)` och klick öppnar
  föremålets egen sida (`#item=ID`) via `itemGo(id)`, även för föremål som inte ligger på AH. Föremålets sida
  (`srcHtml`) samlar källor, quests, bossar, samlingar, recept och guider. "Item 12345" utan namn får aldrig synas.
- **Navigering**: nya val skriver adressen med `setHash()` (pushState), aldrig `history.replaceState`, så att
  bakåt/framåt fungerar inom sidan. Klick i en Armory-spelare öppnas i högerrutan.
- **Telefon (≤ 760 px)**: flikraden överst, sökfältet fast i underkanten, inga antal i kategorichipsen. Ändra inte
  datorläget (> 1100 px) när du ändrar mobilen.
- **Startsidan** är en atlas: kartor med level-reglage, tre roterande kort, nyheter, en marknadsruta. Kort = ikon +
  titel + en kort rad. Inte för mycket ekonomi och text.
- **Guider** (how-to, klass, yrken, dungeons): egna ord, aldrig kopierat. Fakta ur minst två–tre Forever-källor.
  Hellre ingen guide än en som lurar folk. Ingen källruta och ingen Q&A i guiderna på sidan. Ändra aldrig en
  yrkesroute utan källa.
- **Blizzards API-villkor**: inget WoW/Blizzard-varumärke i fliktitel eller URL (titeln är "Auction House"),
  ange Blizzard som källa, ingen betalvägg på API-data, API-data sparas högst 30 dagar.
- **Inget fusk**: föreslå aldrig bots eller program utanför spelet. Mekaniker i spelet är okej, säg att de kan
  hotfixas.
- Repot är **publikt**: lägg aldrig upp nycklar, lösenord eller personliga uppgifter. Nycklarna ligger som
  GitHub Secrets.

## Det som inte går att göra från molnet

- `chriswhippit.com/ah` (filen `ah/index.html` i `ragequitit/chriswhippit`) är en kopia av sidan som bara behöver
  bytas när sidans kod ändrats. Den byggs till `site/hemsida/index.html`. Kan du inte pusha till det repot från den
  här sessionen: säg det, så görs det i en session på chriswhippit-repot eller hemma.
- Addonen (WhippitPanel, Whippit AH) och spelets sparfiler finns bara på hemdatorn.
