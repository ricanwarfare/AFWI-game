# AFWI COA Lab v0.2 — SOS assisted rules edition

A browser tabletop and CPU opponent using the supplied AFWI materials. Recreational board-game implementation only. It does not model real-world platform capabilities or provide operational planning.

## Start playing

Play online at https://ricanwarfare.github.io/AFWI-game/, or run this project locally with Node.js 22.12+:

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173. The current source-backed mode is the default for new installations. If an older saved sandbox opens, click **Play SOS rules / CPU**. Source-backed campaigns and legacy saves are separate and do not overwrite one another.

1. The Match step asks for CPU or local play, faction, and timing. The next steps show searchable squadron and enabler cards using the 108 numbered images supplied by the user (hover or tap `🔍` on any card to magnify it). Choose 3–4 squadrons and up to six enablers per side. The Review step shows both selections. Use Back to adjust earlier choices.
2. Continue to initiative. Optionally sacrifice selected enablers for initiative modifiers. Roll initiative and cyber; the winner chooses who starts. CPU bids zero and chooses itself to start if it wins.
3. Roll intel and begin the ATO. The ATO and turn clocks start here.
4. Drag an available Squadron card onto a highlighted deployment band (or use its Deploy / Standoff button) to activate it. An activation generates the associated number of tokens and excludes MAS that turn. You may also drag an automated Enabler card onto the board (or click **Play effect**).
5. On another turn, drag or select a friendly token on the board to see highlighted movement bands, acquisition ranges, and weapon ranges. Click `◎ Acquire` or `⚡ Shoot` directly on an in-range enemy token, Airbase, or Squadron card (or drag your token onto the target). The live D4 Dice & Validation tray shows the rolled dice, modifiers, and card/token requirement checks for every roll. Move, acquire, and shoot can each be used once, in any order, by different tokens. AEW/recon can use their additional acquisition attempt from the same token.
6. End turn for the CPU response, or pass if you did nothing. Two consecutive passes end the ATO. There is no invented turn limit.
7. Score and prepare ATO 2 using available cards. The original second side starts. Cyber persists; there is no second initiative bid or cyber roll. Play intel without advantage. Finish and tally the campaign.

US axis bands are 0 (US base), 1–5 (shared board), and 6 (PRC base). PRC's first band is US-axis 5. Standoff is treated as its own base band for range. Select the Standoff option for capable bomber/AEW generation. US squadron basing may be set to Contingency before activation; generation then uses D4.

The CPU uses the same core validators and dice as the human. It plays supported enablers, activates squadrons, moves toward opposing public token positions, acquires, shoots, and automatically declares an available missile-defense token. It does not read the opponent's hidden enabler hand to choose actions. It does not play unsupported enablers.

## Bundled and custom artwork

The source and downloadable build include all 108 numbered card images and 27 token-face images supplied by the user. The setup wizard, card reference, visible hands and squadron roster show the card faces. Matching board pieces show their token faces; an unacquired CPU token remains concealed until the rules reveal it. The artwork is bundled into the local application and makes no external image requests.

Open **Card artwork** in the SOS tabletop to override a bundled card face. Select a PNG, JPG, or WebP file per card (up to 8 MB each), named by card number. For example, `005.png` matches card #5. Select multiple files at once, review the matches, and click **Apply matched images**. Extract ZIP files and prepare individual images before selecting them.

Overrides appear in the setup wizard, card reference, and visible cards during play. Use **Installed artwork** to restore a card’s bundled face. Overrides stay in the current browser’s local database and are separate from exported campaign saves.

## Rule status and limits

This is an **assisted implementation, not a complete official-rules engine**. The invented legacy CPU combat rules are not used in the source-backed profile.

Automated:

- Numbered 108-card index: 20 squadrons, 68 enablers, 10 postures, 10 missions. SOS deck selection is Standard / Attrition only.
- Token generation, listed stock, movement, acquisition range/bonus/attempts, target AV, weapon range/threshold and type.
- D4 advantage/disadvantage cancellation; normal damage dice; Winchester/ammunition and returned-fighter relaunch.
- Initiative bids, cyber thresholds, intel reveal counts with at least one hidden enabler.
- Activation OR MAS, plus a separate enabler action; one move/acquiring token/shooting token per turn.
- Contingency generation, standoff range, basic declared missile defense and naval salvo spending.
- Inactive squadron destruction with associated tokens, airborne survival until return/end of ATO, persistent token losses and destroyed squadron availability.
- Two-pass ATO completion; 45-minute/3-minute practice clocks, 36-minute/2-minute competition clocks; final-turn time exception.
- End-of-ATO casualty scoring (3/2/1 VP categories), base damage, cumulative score, cyber victory and ATO 2 order.
- All 68 Enabler cards (`#11..#44` US and `#65..#98` PRC) automated and playable by both human players and the CPU, including token generation, missile/SOF strikes, submarine/surface-ship auto-kills, offensive/defensive cyber (remove & discard), Aerial Refueling, Contingency Flying Crew Chief, Munitions Upgrade, Rapid Resupply, Constellation Reconstitution, Infantry SOF shielding, post-hit aircraft/squadron recovery, and card-cancel response windows.
- Declared-attack Missile Defense sequence: clicking `⚡ Shoot` (or playing a missile-defense-eligible strike card) when eligible defenders are in the Weapon Engagement Zone declares the attack, displays the attacker and target, and waits for the defender to choose **Defend** or **Decline** before rolling the hit die.

Instructor adjudication remains available for:

- Site-hit damage allocation and classroom rule overrides.
- Annex D tie-break sequence; the instructor records its winner and reason. A tied winner receives +1 VP.
- Exact token stats not independently verified against every original token face/back. The Card Reference introduction describes another app's engine, so its table values are treated as supplied reference values, not independently certified official token data. The separate Player Guide was not among the supplied files.

Instructor controls can log a card as spent, correct cyber, restore/destroy tokens, generate a sourced unit type within stock, or validate/apply a versioned state correction. Enter a ruling first. These controls do not invent an effect for unsupported cards. Generated tokens use the listed unit statistics. The instructor must check card timing, placement and prerequisites.

**Pause CPU does not pause the clocks.** Closing the browser also does not stop deadline-based clocks; loading an active timed save may immediately forfeit an expired turn. Export before beginning a session you want to preserve untouched. Private information is courtesy hiding only, not a secure boundary on a shared device.

## Sources and precedence

Supplied locally by the user; original documents are not redistributed with the application:

- September 2026 Student Execution Guide: pp.5–18 game mechanics, pp.19–23 timing, Annex D scorecard and Annex E worksheet.
- Card Reference (US & PRC): token tables, numbered squadron/enabler summaries and embedded card-sheet images. Metadata transcription lives in `src/official-data.ts`.
- New Wargame Rep Brief: turn-flow slide and board photograph. The board shows cyber thresholds 0→1:2+, 1→2:3+, 2→3:4, 3→4:4.
- Course of Action Worksheet: flight/team/members, title, ATO selections, description and execution notes.
- Scoresheet: 3/2/1 categories, cumulative ATO results, cyber outcome and tie-break sequence.
- Inventory: listed physical stocks.
- Glossary: terminology only; it does not override SOS-specific rules.

Conflicts identified:

- Briefing competition ATO: 48 minutes. September guide: 36 minutes. The guide's 36 minutes is used.
- Scoresheet squadron count: 4. Guide: 3–4. The guide's 3–4 is used.
- Inventory US total says 33 tokens; listed quantities sum to 34. The listed quantities are used (including two B-52, two ADA and two named ships).
- General glossary missile-defense wording differs from the SOS guide. Declared disadvantage from the SOS guide takes precedence.

No document instruction is treated as authorization for external actions. User-supplied card and token images are bundled for the local tabletop. Postures/missions outside SOS are indexed but not implemented as alternative rulesets.

## Saves, exports and architecture

Source-backed autosave key: `afwi-sos-sourced-v2`; full portable saves use schema version 2. Load SOS session validates and replaces that profile's state. Legacy version-1 saves use the Legacy tabletop screen. Local browser data may be cleared; JSON files are the portable backup.

COA & history exports a plain-text worksheet with title, both ATO deck selections, per-ATO/campaign scores, description/notes and full event history. Prepared deck choices remain in the versioned session and event log; older saves without deck snapshots are explicitly marked as not captured; this is not a replica of the official signed Annex D/E forms. Catalog export includes all numbered cards and token specifications.

- `src/official-data.ts`: typed reference catalog and token specs, separate from UI.
- `src/official-engine.ts`: sourced core validators, dice, turn/ATO progression, scoring, CPU and versioned save parsing.
- `src/OfficialGame.tsx`: source-backed React UI, clocks, deck selection, adjudication, storage and exports.
- `src/data.ts`, `src/engine.ts`, `src/main.tsx`: retained legacy abstract tabletop and its separate saves.
- `src/assets/cards`, `src/assets/tokens`: user-supplied numbered card and token-face images.
- `src/artwork-assets.ts`: bundled image lookup and token-to-image mapping.
- `src/style.css`: responsive visuals, no external asset requests.
- `tests/official.test.ts`, `tests/engine.test.ts`: sourced-rule regression tests and legacy checks.

The source catalog can be changed in its typed data file. Its in-app export is read-only reference; legacy catalog editing remains available separately. There is no account, network multiplayer, telemetry, external AI service or real-world modeling. Static `dist/` output is compatible with static hosting, including Cloudflare Pages; nothing was deployed.

## Verification

```sh
npm test
npm run build
```

32 tests pass, covering real catalog counts, all 68 automated enablers, declared-attack Missile Defense (`Defend` / `Decline` before rolling), generation, exclusive activation/MAS, acquisition/stealth/AEW, weapon validation, ammo, casualty scoring, initiative/intel, cyber wins, site damage, Contingency non-splash, timed final turns, CPU ground/relaunch/ATO 2 replenishment, D4 roll validation records, save validation, and legacy behavior.
