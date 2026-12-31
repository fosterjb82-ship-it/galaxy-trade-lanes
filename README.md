# Smugglers Run

A pixel-art space freight deck-builder for 2–6 captains (any mix of humans and computer players). Buy cards, load your hold, and race rival captains to the same public contracts. **Favor** (with the trade authorities) is the score.

Previously titled **Galaxy Trade Lanes: Cargo & Credits**. The repository, file names and browser storage keys (`gtl-…`) keep the old name, so existing saves and links keep working. The earlier plan for a series named Galaxy Trade Lanes (with a combat-focused **Fleet Battles**) predates the rename.

## Play it

Open `index.html` in any desktop browser. Everything (code, pixel art, music) is generated inside that one file, so it works offline with no install. Fonts load from Google Fonts when online and fall back to system fonts otherwise.

## Desktop app (Windows, macOS, Linux)

`electron/` wraps the desktop build in an Electron window, the starting point for a Steam release. It copies the built `index.html` with the fonts bundled for offline play, and leaves the browser build as it is. To build the Windows app, run `npm install` and then `npm run build:win` in `electron/`. See `electron/README.md`.

## Phone version (Pocket)

A separate phone build lives in `mobile/` and is published as a Claude artifact, so it plays inside the Claude app:
https://claude.ai/artifact/QeNrSTmdALXVTgVnza3yir

It uses the same rules, art and music as the browser version, with its own layout: a compact header, an always-visible strip with this turn's pool, and tabs along the bottom for Hand, Contracts, Market and Captains. Its saves and records use separate `gtl-mobile-` storage keys, so they never mix with the browser version.

## Play online (desktop browsers, 2–6 human captains)

You run a small game server on your own computer, and Cloudflare gives it a temporary public link for your friends. The link stops working when you close the server. No Cloudflare account is needed.

**One-time setup**
1. Install **Node.js** (the LTS version) from nodejs.org.
2. Install **cloudflared**, Cloudflare's tunnel program:
   - Mac (with Homebrew): `brew install cloudflared`
   - Windows: `winget install --id Cloudflare.cloudflared`
   - Or download it from Cloudflare's "Downloads" page for cloudflared.

**Each game night**
1. Double-click `start-online.command` (Mac) or `start-online.bat` (Windows), or run `node server/server.js`.
2. The window prints two links:
   - **Your link** (`http://localhost:8787/?host=…`): open it yourself; you become the host.
   - **Link for your friends** (`https://….trycloudflare.com`): send it to them. A new link takes up to a minute to start working, so the window first says "Starting the link for your friends" and prints the link once it answers.
3. Everyone types a name and lands in the lobby. The host picks the rules and clicks **Launch run**.
4. Keep the window open while you play. Ctrl+C (or closing the window) ends the table.

**Good to know**
- The server runs the rules; each browser sees only its own hand. Moves out of turn are refused.
- Closed a tab? Open the same link again in the same browser to get your seat back. The table is also saved to `server/saved-game.json`, so restarting the server resumes it (with a new friends' link).
- Records: at an online table the Records button shows the table's own list, kept by the server in `server/records.json` (best 50, with each captain's rank, table size and date), so the host and every guest see the same records. They survive server restarts and new friends' links. Records saved earlier in the host's browser are added to the shared list automatically the first time the host opens the table after updating (once; checked and deduplicated by the server). Guests' old browser records are not added.
- The host can **Skip turn** for a captain who has left, **Remove** captains or **Make host** someone else in the lobby, and **End run** to return everyone to the lobby.
- Anyone with the friends' link can join until the run starts, so share it only with your group.
- Rebuild the online page after changing the game: `bash build-online.sh` (the server serves `online/index.html`).
- Friends' link says "can't reach this page" (`DNS_PROBE_FINISHED_NXDOMAIN`)? The link was opened before it was ready, and the computer remembered the failure. Wait a minute, run `ipconfig /flushdns` (Windows) or restart the browser, and try again. You don't need to open the friends' link yourself: the host uses the localhost link. If it still fails, try it on a phone using mobile data. Router web filters (parental controls, "security" or ad-blocking DNS) and work or school networks sometimes block `trycloudflare.com`: allow that domain in the filter, or turn the filter off while you play.
- Options: `PORT=9000 node server/server.js` picks another port; `NO_TUNNEL=1` skips starting cloudflared.

## Watching other captains

Every move is recorded by the engine as an event (who, what, how much). The desktop screen uses them to show:
- **Captain's log** in the left rail: a running log of every move by every captain (cards played, deliveries, purchases, patrols, cash-ins, scraps, boss hits), newest first, with a divider per turn. Six entries show at once; scroll for the last 80 moves.
- **Bigger pool** once your hand is played out (or nothing left in it can be played): the hand band collapses to large resource counters, with any unplayable cards as chips you can still scrap.
- **Their table** in the hand band while someone else plays: the cards they have played face up, the rest of their hand face down, their live pool.
- **Board effects**: deliveries fly to the captain who made them, favor changes pop beside each captain, bought market cards flash, boss hits shake the boss and show the damage, the active captain's standings row says *playing*.
- **Computer turns play back one move at a time** (setup option *Computer turns*: normal, slow, fast or instant; Speed and *Skip to my turn* buttons while they play). Online, several moves sent at once (like Play resources) are shown one after another.

## Card details

- Every card that produces resources shows them as icons on its art (hand, market, tables, popups).
- **Back (take back a card play)**: the Back button (or Ctrl+Z on desktop) takes back your last card play, one step at a time; "Play resources" counts as one step. Only card plays can be taken back. Buying, delivering, patrols, cashing in, scrapping, hitting a boss and ending the turn clear the history, and so does a card that drew cards, because the drawn cards are now known. Against computer captains it happens at once. With other human captains (pass-and-play or online), each of them must agree; one decline keeps the play, and the asker can withdraw the request. Computer captains never take back. Online, the server keeps the snapshots and sends browsers only the card names. Tested in `tests/undo.test.cjs`. Hidden in the tutorial.
- **Logo and card backs**: the Smugglers Run logo (a smuggler's ship making its run past a planet, in an amber ring) is pixel art drawn in `sprites.js` (`logo()`). It appears in the header, as the browser tab icon, as the desktop app icon, and as a 512 px image in `media/smugglers-run-logo-512.png`. Card backs carry the logo and title over a tiled pattern, colour-coded by deck: **amber** for the crew deck (your hand before you begin, the handoff screen's fanned hand, rivals' hands while you watch), **violet** for contracts (the contract deck pile), and **teal** for the market (a market card that has sold out turns face down, labelled with its name). When a captain begins, their hand flips face up one card after another (skipped with reduced motion).
- **Your next hand**: you draw your next 5 cards when your turn ends, so between your turns a small "Your next hand" tab sits at the bottom of the screen with mini pictures of them. Hover over it (tap on the phone) to expand it into full cards; right-click or hold a card for the magnified view. It only appears when the screen belongs to one captain: solo against computer captains, or online. It is hidden in pass-and-play, where the device is shared, during your own turn, and in the tutorial.
- **Captains' contracts**: click (or tap, or press Enter on) any captain in the standings to see the contracts they have delivered, as contract tiles with the scene art, favor, round, destination and what was paid. Contracts taken with a Buyout Contract are marked, and the captain's contracts lost to buyouts appear faded below. Tabs switch between captains, and right-click or hold opens a contract's full view.
- **Deck bar** (desktop and online): a bar along the bottom of the screen shows your deck counts on the left (draw, discard, total), your next hand in the middle between your turns (hover or click to see the cards; during your turn it shows how many cards are in hand), and the Deck, Deliveries and Log buttons on the right. In pass-and-play it shows the active captain's deck. The phone layout keeps its own deck panel.
- **Deck view**: the Deck button shows your deck as tiles, one per card type: the card art with its resource badge, a large ×count, the name, type and text, and where those copies are now (draw, hand, played, discard; draw order stays hidden). Tiles are grouped into Bought, Starter cards and Scrapped (faded), with pile totals on top, and open the magnified view on right-click or hold. The end-of-run Captains' decks view uses the same tiles.
- **Magnified view**: right-click any card or contract (stays open until you click elsewhere or press Esc), rest the mouse on it for 1 second (closes when you move away), or press and hold on a phone. Cards show large art, cost, market stock, whether they use an order, how many you own, and what their resources are for; contracts show each requirement against your pool (✓/✗), the cargo space needed, and whether they are ready, missing something or blockaded. The hover delay is `DWELL_MS` in `ui.js`.

## Captain ships

Each captain flies one of eight ships (Longhaul Freighter, Starling Courier, Red Talon Corvette, Wayfarer Explorer, Rockjaw Miner, Solar Clipper, Ironclad Tug, Aurora Cruiser), unique per run. Human captains pick on the setup screen (or in the online lobby, where the server keeps picks unique); computer captains get the free ones. The ship's pixel-art badge shows next to the active captain, in the standings, the captain's log, the "you are up" and "now playing" panels, and on the victory screen. Ships are listed in `engine.js` (`SHIPS`), ready for faction strengths and weaknesses in a later update; art is in `sprites.js` (`SHIP_ART`).

## Victory screen

When a run ends, a victory screen shows the winner's name and favor, tabs for every captain in finishing order, and for the selected captain: a **score breakdown** (one stacked bar by favor source: contracts, pirate patrols, boss rewards, cash-ins, Trade Charters, buyouts; losses to raids and buyouts in a separate red row; a legend with every amount) and **every contract they delivered** as large cards with the round. The engine tracks each captain's favor sources (`player.score`), which always add up to their final favor (stored internally as `profit`). Captains' decks and Review board stay available. Colours come from a palette checked for colour-blind separation on the dark panel.

## Tutorial

**Tutorial** on the start screen launches a short guided game (18 steps, about 3 minutes) against one computer captain, in the desktop and phone builds. A coach box explains each step and a spotlight shows where to look; action steps continue once the player has done them. Hands are set up so every lesson works: playing resources, the pool, cargo space, delivering, buying, ending a turn, orders, pirate patrol, cashing in, and a small boss fight with Weapons Officer double damage. At the end the player keeps playing that run (pirate threats switch on) or starts a real run. Code: `tutorial.js`.

## Desktop layout

The desktop screen (browser, online and desktop-artifact builds) is laid out for a 2560×1300 browser window (a 2K monitor) and scaled to fit any window: about 73% on 1080p, 100% on 2K or 4K at 150% scaling, 150% on 4K at 100%. A captain rail sits on the left; on the right are three bands: the contract board on top (largest cards), the card market in the middle (compact mini cards with a hover popup while you hold a hand; full cards in two rows once your hand is played out or it is someone else's turn), and your hand at the bottom (large cards, with your pool and turn buttons).

## Files

| File | What it does |
|---|---|
| `engine.js` | Game rules: decks, cards, contracts, buying, scoring, computer players. No graphics. |
| `sprites.js` | Draws all pixel art in code (cards, destinations, hero ship, icons). |
| `music.js` | The soundtrack (calm theme and pirate battle theme) and sound effects, synthesized live with the Web Audio API. |
| `ui.js` | Screens, buttons, dialogs, setup, saving, records. |
| `style.css` | Layout and look. |
| `head.html` | Page title and font links. |
| `tutorial.js` | The guided tutorial (coach box, spotlight, scripted hands). |
| `build.sh` | Combines everything above into `index.html`. |
| `index.html` | The built, playable game. Do not edit by hand; edit the sources and rebuild. |
| `mobile/mobile.css`, `mobile/mobile.js`, `mobile/head.html` | Phone layout, laid over the shared files above. |
| `server/server.js` | Online game server: runs the rules for one table, serves `online/index.html`, starts the Cloudflare tunnel. |
| `online/online.js`, `online/online.css` | Online lobby and network play, laid over the desktop layout. |
| `build-online.sh` | Builds `online/index.html` (the online page). |
| `start-online.command`, `start-online.bat` | Double-click launchers for the online server (Mac, Windows). |
| `build-mobile.sh` | Combines the shared files plus `mobile/` into `mobile/index.html` (the phone build). |
| `tests/` | Automated checks of the rules engine (needs Node.js). |
| `preview.cjs` | Renders the pixel art to PNG sheets in `out/` for reviewing art (needs Node.js). |

## Rebuild and test

```bash
bash build.sh                       # rebuild index.html
bash build-mobile.sh                # rebuild mobile/index.html (phone build)
bash build-online.sh                # rebuild online/index.html (online multiplayer page)
bash build-desktop-artifact.sh      # rebuild desktop/index.html (desktop version as a Claude artifact)
node tests/sim.test.cjs             # 120 simulated 3-player games
node tests/six-players.test.cjs     # 2–6 player games and played-card tracking
node tests/boss.test.cjs            # pirate boss rules
node preview.cjs                    # art preview sheets into out/
```

## Rules summary

- Turn counters are called **Deals** (purchases left) and **Orders** (order cards you can still play; 2 per turn by default).
- Factions (setup option, off by default; also in the online lobby): once turn order is set and the run begins, each captain picks one of six factions on their first turn, in turn order, from a selection screen. The screen shows every faction's description, signature card and leader, and greys out factions already taken. Each faction can be chosen once, and computer captains pick at random on their own first turn. No other moves are possible until the captain has picked. The signature card goes straight to the captain's discard pile, so it joins their deck at their first reshuffle (11 cards). Signature cards are never in the market. **Iron Covenant**: Covenant Broadside, an order card, +3 combat and +1 fuel. **Lumen Syndicate**: Lumen Datacore, +2 tech. **Gilded Exchange**: Gilded Ledger, +5 credits and +1 deal. **Drift Haulers' Union**: Union Ore Hauler, +1 ore, +2 cargo and +1 credit. **Ember Cartel**: Ember Tanker, +3 fuel, +2 cargo and +2 credits. **Ghost Runners**: Ghost Contacts, draw 2 cards and +1 cargo. All except Broadside are free to play. Faction icons (pixel art in `sprites.js`) appear beside captains' names (standings, active captain, turn screen, log, victory screen, online lobby). Signature cards carry a Faction tag, the deck view shows them in their own group, and the Encyclopedia has a Factions tab. The cards were tuned in head-to-head simulations of computer captains (every captain with a faction) until each faction won 22–29% of games against a fair share of about 25%. Tested in `tests/factions.test.cjs`.
- Faction leaders (with Factions on): at the start of round 4 each captain's leader joins their discard pile, announced to the whole table with a "Leaders join the fleet" banner. Leaders are named crew with their own portraits (**Warlord Kessa Vane**, Iron Covenant; **Archivist Oren Lux**, Lumen Syndicate; **Chancellor Mirabel Aurum**, Gilded Exchange; **Foreman Dax Holloway**, Drift Haulers' Union; **Matriarch Sola Brand**, Ember Cartel; **"Whisper" Nyx Calloway**, Ghost Runners), but they all do the same thing: an order card that draws 2 cards and gives 2 orders back (+1 overall; no effect on orders with Unlimited). Leaders cannot be scrapped, from hand or by Salvage Crew. In simulations they raise the average final favor from about 61 to 70 and keep faction win rates at 22–31%.
- Turn order (setup option, also in the online lobby): **As listed** (default: human captains first, then computer captains; online, in order of joining) or **Random**, which shuffles every seat, computer captains included. The order is announced when the run starts and logged. Local games shuffle with the run's own seed; the online server shuffles its seats so each browser keeps its own captain. Tested in `tests/order.test.cjs`.
- Card market (setup option **Card market**, also in the online lobby): **Standard** (default) offers the 6 core cards (Dockside Deal, Plasma Pack, Barge, Data Vault, Ore Borer, Gunship) every game plus 6 random specialists from the other 14 (Quartermaster and Clearing House became specialists after a playtest), always including at least one costing 5+ and one extra combat card. **Full** offers all 20. Specialists carry a violet *Specialist* tag; the Encyclopedia lists every card marked Core / Specialist / In this game. Saves from before this option load with the full market. In testing, computer captains beat about 59% of bosses with a Standard market versus 69% with Full.
- The card market shows core cards first, then specialists, each sorted by cost, then resource cards before order cards.
- Everyone starts with 10 cards (4 Scrip, 3 Fuel Drums, 2 Ore Samples, 1 Hold Rig) and draws 5 each turn.
- Resource cards are unlimited per turn. Order cards use an order (2 per turn by default, or unlimited).
- Contracts on the shared board need fuel, ore, tech, credits and/or combat, plus cargo space equal to ore + tech. Base cargo space is 1 per turn.
- One deal (purchase) per turn (Brokerage adds one). Bought cards go to the discard pile.
- Pirate patrol: spend 3 combat + 1 fuel for +5 favor, once per turn. While the next pirate boss is still to come, a patrol also **reveals which boss it is to the patrolling captain only**: a private reveal pops up, and their countdown tile (on the phone, the Contracts tab) shows that boss's art, name and ability tagged "Your intel" until it arrives. Other captains see only a log line saying the patroller intercepted pirate chatter. Online, the server never sends one player's intel to anyone else. Tested in `tests/intel.test.cjs`.
- Cash in: trade 4 credits for 1 favor, any time on your turn, as often as you can afford.
- Salvage Crew (costs 5): an action card that scraps 1 other card from your hand for free (not limited by the once-per-turn scrap), then draws 2.
- High-value contracts (2 copies each; like every contract over 20 favor, dealt from round 9): **Contraband Run** to Shadow Port (3 fuel, 3 tech, 4 credits, 2 combat; 33 favor), **Dreadnought Refit** to Port Calder (3 fuel, 5 ore, 2 combat; 34), **Colony Ark Charter** to Harrow (5 fuel, 3 ore, 3 tech, 3 credits; 38), **Gatebreaker Heist** to Shadow Port (4 fuel, 4 tech, 4 combat, 2 credits; 40). Each is deliverable from one well-built 5-card hand, usually with advanced cards (`tests/contracts.test.cjs` checks one hand for each). Shadow Port, a pirate haven, is a new destination with its own scene. The contract deck now has 56 cards. Computer captains rarely deliver any contract worth 24 or more, because their buying does not target specific contracts.
- Advanced cards (specialists): bought with credits **plus** 2 of the resource they upgrade, paid from that turn's pool; all are free-to-play resource cards. **Fusion Reactor** (4 credits + 2 fuel): +4 fuel, +1 cargo, +1 credit. **Hidden Compartments** (4 credits + 2 cargo space): +3 cargo, +2 credits. **Quantum Core** (5 credits + 2 tech): +4 tech. **Deep-Core Drill** (4 credits + 2 ore): +3 ore, +1 cargo. In simulations one copy in a deck lifts its owner's win rate from 38% to 53–61%, in line with Quartermaster and Trade Charter. The market shows both costs (for example 4 + 2 fuel), and computer captains buy them when they can pay. Tested in `tests/cards.test.cjs`.
- Quartermaster (costs 3, order card): draw 2 cards and gain back the order it used, so it costs no orders (you still need a free order to play it; no effect with unlimited orders). Tested in `tests/cards.test.cjs`.
- Buyout Contract (costs 7, order card): take a contract another captain already delivered. You pay its resources and cargo space (ore + tech, as for a delivery), its favor moves from them to you (they never drop below 0), it shows as bought out in the deliveries and victory views, and the card is scrapped. It no longer draws a card, so Back can take it back. Tested in `tests/buyout.test.cjs`. A buyout is announced to the whole table: a full-screen "Contract bought out" banner with the contract card sliding from the old owner to the new one, a BOUGHT OUT stamp, both captains with their favor change, what was paid, and its own sound; both standings rows flash. It plays for everyone (pass-and-play, computer turns, online watchers), closes after about 5 s or on a click, and queues if there are several. A human victim also sees it on their next "you are up" screen.
- Trade Charter (costs 8): a resource card worth 2 credits and 2 favor each time it is played.
- Boss countdown (desktop): until the next pirate boss arrives, a tile the same size as the contracts sits at the end of the contract row with a large rounds-left count, the arrival round, countdown pips and whether a patrol can still delay it. It pulses red with a NEXT ROUND! ribbon when the boss is one round away. Which boss is coming stays secret. When a boss arrives, the full boss panel replaces it. The phone shows the countdown on its Contracts tab.
- Pirate threats (setup option, on by default): a boss arrives every 5 rounds (counted from the last boss's arrival, starting in round 5). Each pirate patrol pushes the next boss back 1 round, at most 2 rounds per boss (so a 16-round run always gets at least 2 bosses). Each boss is drawn at random (no repeats) from six with their own ability: Blackwake Dreadnought (no tricks), Red Maw Marauder (raid takes 8), Iron Corsair Armada (mercenaries cost 3), Void Wraith (only 2 rounds, thin hull), Scrap Hive Swarm (repairs 1 hull per captain each round), Siren of Lumen Gate (+2 favor per damage, tougher hull). While a boss is active no contracts can be delivered; the boss panel shows rounds and captain turns left. Spend combat (1 damage each) or hire mercenaries (usually 2 credits per damage). Beaten: +1 favor per damage dealt (Siren: +2) and +5 for the final blow. Not beaten in time: it raids every captain, and the captain(s) who dealt the least damage lose double. Later bosses have more hull; computer captains beat roughly 66–79% of bosses in testing. Each human captain confirms a results screen afterwards.
- Weapons Officer (costs 5): an action card that gives 2 combat and draws 1; combat spent on a boss that turn deals double damage.
- Sound: the **Sound** button opens a panel with three separate switches and volumes: **All sound** (master), **Music** (soundtrack and victory fanfare) and **Effects** (cards, deliveries, patrols, bosses, menus), plus Test effects. Settings are remembered in the browser. All audio is synthesized in `music.js`. Sound effects play for every captain's moves: your own on click, and those of computer captains and (online) other players as their moves appear on your screen. Very fast bursts, such as Instant computer turns, stay quiet. Audio pauses while the window is hidden and resumes on return whenever any sound is on.
- Turn time: every human captain's turns are timed (computer captains are not). The active captain's plate shows a live clock for the current turn, and the standings show each captain's running total (⏱), with their average per turn in the tooltip; the victory screen shows both. In pass-and-play the clock starts at "Begin turn", and a saved game does not count the time it sat closed. After 30 s with no input on your turn, a soft chime plays (it follows the Effects switch), a toast shows how long the turn has run, and End turn pulses; it repeats every 30 s until you act. Online, it plays only on the active captain's screen.
- Contract board (setup option; also in the online lobby): **Classic** (the original rules: one easy contract is always on the board, and contracts over 13 favor appear from round 5, over 20 from round 9) or **Tiers**. Tiers splits the contracts into three decks with their own badges: tier I (8 to 13 favor, 24 cards), tier II (15 to 25, 21 cards) and tier III (30 to 40, 11 cards). Each board spot always holds the same tier and is refilled from that tier's deck: 3 contracts are I / II / III, 4 are I / II / II / III, 5 are I / II / II / II / III. There are no round limits, the board avoids duplicates where it can, and each deck reshuffles its own delivered contracts when it runs out. The contract pile shows how many are left in each deck. Classic is the default, and saved games load as Classic. Tested in `tests/tiers.test.cjs`.
- Pirate patrol reward (setup option; also in the online lobby): how much favor a pirate patrol pays, from +1 to +5. The standard is +5, and saved games from before this option load as +5. The patrol tile, phone button, rules, encyclopedia, hints, feed and score breakdown all show the chosen value. Patrols still cost 3 combat and 1 fuel, once per turn, and still delay the next boss and reveal it to you. Tested in `tests/patrol.test.cjs`.
- Slow-play penalty (setup option, off by default; also in the online lobby): at game end, at most one captain, the human with the slowest average turn, loses 5 favor (never below 0), and only if their average is over 60 s **and** at least 1.5× the median average of the other humans. Only captains with at least 3 timed turns count, and it needs at least 2 human captains. It appears in the log, the feed and the score breakdown. Tested in `tests/time.test.cjs`.
- Battle music: while a pirate boss blockades the lanes, the soundtrack switches at once to a battle theme. It uses the same key, instruments and arpeggio shape as the main theme, at 108 BPM in 16th notes, with darker chords, a driving bass, snare, toms, timpani, brass stabs and a brass melody, in a 16-bar (about 36 s) loop. When the boss is beaten or leaves, the battle bar finishes and the calm theme returns from its gentle opening. The battle mix sits about 3 dB above the calm theme. Preview: `media/battle-theme-preview.mp3` (calm, boss arrives, battle, calm). `tools/teaser/audio.cjs` accepts `battle` and `calm` cues for trailers.
- Runs saved before a new card was added get that card fully stocked in the market when loaded (`Engine.migrate`).
- Scrap one card from hand for 1 credit, once per turn.
- Unspent resources vanish at end of turn. Highest favor after the set rounds wins. In a race to a favor target, the target is checked at the end of each round, after any pirate raid: if anyone holds it then, the run ends and the highest favor wins (everyone gets equal turns). Reaching it mid-round only flags "target reached"; if a Buyout Contract or a raid takes the favor away before the round ends, the race goes on. Tested in `tests/target.test.cjs`.

## Notes for continuing in Claude Code

- Keep `engine.js` free of any browser code so the rules can be tested and later reused in a desktop or Steam build (for example Electron, Tauri, or a port to an engine such as Godot).
- After any rules change, run both test files and rebuild both versions (`build.sh` and `build-mobile.sh`).
- `mobile/index.html` is written for the Claude artifact viewer (no `<html>`/`<head>` tags of its own). Republish it to the same artifact link after rebuilding.
- Saves and records use browser storage keys starting with `lanehaul-` (the game's earlier working name). Changing them would reset existing saves.
