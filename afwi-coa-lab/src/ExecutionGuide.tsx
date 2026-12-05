import { useState, type ReactNode } from 'react';

type GuideSection = {
  id: string;
  pages: string;
  title: string;
  content: () => ReactNode;
  searchText: string;
};

const SECTIONS: GuideSection[] = [
  {
    id: 'timeline-expectations',
    pages: 'pp. 3–4',
    title: 'SOS Execution Timeline & Flight Expectations',
    searchText:
      'conflict instructor settle dispute SOS Execution Timeline Introduction Wargame Rep Part 1 Flight v Flight Practice 2 hours 15 minutes Part 2 Squadron v Squadron Competition 2 hours DOs Flight Expectations 6 teams 3x US 3x PRC Mission Commander MC Scribe Wargame Rep Flt/CC debrief',
    content: () => (
      <>
        <p className="guide-callout">
          <strong>Conflict Rule (p. 3):</strong> When there is a conflict, the instructor present will settle the dispute.
        </p>
        <h4>SOS Execution Timeline</h4>
        <ul>
          <li>
            <strong>AFWI Introduction – Wargame Rep:</strong> Wargame Rep introduces AFWI using the provided material to ensure an understanding of the purpose behind execution.
          </li>
          <li>
            <strong>AFWI Part 1 – Flight v Flight Practice (2 hours 15 minutes):</strong> Student-led / Instructor-facilitated debrief.
          </li>
          <li>
            <strong>AFWI Part 2 – Squadron v Squadron Competition (2 hours):</strong> Student-led / Instructor-facilitated debrief. Deliverable: Turn in Flight’s Scoresheets to DOs to consolidate win-count.
          </li>
        </ul>

        <h4>Flight Expectations</h4>
        <ul>
          <li>Flights should practice the wargame on their own, familiarize themselves with rules and game mechanics, develop strategies, and leverage AI with learning, planning, and implementing plans.</li>
          <li>Develop COAs to use during game play.</li>
          <li>
            Each flight will have <strong>six (6) Teams (3× US &amp; 3× PRC)</strong>:
            <ul>
              <li>Each Team completes <strong>Section I of the COA Worksheet</strong> prior to execution.</li>
              <li>Teams consist of at least two (2) members — recommended positions: <strong>Mission Commander (MC)</strong> and <strong>Scribe</strong>.</li>
              <li>US (Blue) members travel to the other class’s flight room; PRC (Red) stays in the home room.</li>
              <li>During Part 1 and Part 2, recommend Wargame Rep stays in their home room.</li>
            </ul>
          </li>
        </ul>

        <h4>Wargame Representative Expectations</h4>
        <ul>
          <li>Recommend <strong>2× Wargame Representatives</strong> for each flight.</li>
          <li>Review all AFWI info in the flight room’s game box and Canvas, and present a comprehensive brief to the flight.</li>
          <li>Organize practice times before Part 1 and between Part 1/Part 2 (do not remove the game from the SOS Building/campus).</li>
          <li>Ensure flight members know how to utilize AI during mission planning, are ready to execute under time restraints, and operate under the same rules/assumptions.</li>
          <li>As a participant in Part 2, the <strong>Flt/CC</strong> will have the final decision on disputes. Lead the student-led debrief on Part 1 and Part 2.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'overview-mechanics',
    pages: 'pp. 5–6',
    title: 'AFWI Game Overview, D4 Mechanics & Purpose',
    searchText:
      'Air Force Wargame Indo-Pacific AFWI South China Sea multi-domain cyber space maritime D4 four-sided die advantage disadvantage cancel stacking Wargaming Lesson Objective Game Contents 54 US Cards 54 PRC Cards tokens cylinders cubes',
    content: () => (
      <>
        <ul>
          <li>
            <strong>Background:</strong> Air Force Wargame Indo-Pacific (AFWI) is a near-future, tactical-to-low-operational game set in the Indo-Pacific theater, contextualizing a conflict between the United States and the People’s Republic of China (PRC) in the South China Sea and showcasing how multi-domain actions (cyber, space, maritime) impact the air battle.
          </li>
          <li>
            <strong>D4 Mechanics (Advantage / Disadvantage):</strong> A 4-sided die (D4) determines outcomes (combat, acquisitions, etc.). Roll 1D4 normally, or roll <strong>2D4</strong> at Advantage (use higher) or Disadvantage (use lower). If matched by enabler cards, advantage and disadvantage cancel each other out and a single D4 is rolled normally. <strong>There is no stacking of advantage or disadvantage.</strong>
          </li>
          <li>
            <strong>Lesson Objective:</strong> Expose students to how the USAF executes wargaming, employing and generating airpower using multidomain and joint operations to demonstrate airpower superiority, power projection, and stewardship of resources.
          </li>
        </ul>

        <h4>Game Contents (p. 6)</h4>
        <div className="guide-grid-2">
          <ul>
            <li>1 Execution Guide &amp; 1 Gameboard</li>
            <li>54 US Cards &amp; 54 PRC Cards</li>
            <li>30 Blue/US Air Unit Tokens, 2 Ground, 2 Maritime</li>
            <li>28 Red/PRC Air Unit Tokens, 2 Ground, 3 Maritime</li>
          </ul>
          <ul>
            <li>2 Blue Cylinders &amp; 2 Red Cylinders</li>
            <li>20 Blue Cubes &amp; 20 Red Cubes</li>
            <li>4 D4 (four-sided dice)</li>
          </ul>
        </div>
      </>
    ),
  },
  {
    id: 'board-cards-tokens',
    pages: 'pp. 6–10',
    title: 'Board Overview, Contingency, Enablers, Missile Defense & Cyber',
    searchText:
      'Contingency Location Agile Combat Employment ACE splash damage D4 tokens Standoff Band 0 Band 6 Cyber Track Single Use Multiple Use Response lightning bolt Enduring red push pin Destroy Discard Remove Graveyard Missile Defense WEZ salvo block Naval Tokens Surface Combatant Cyber Rate 4 win',
    content: () => (
      <>
        <h4>Contingency Location (ACE) &amp; Standoff</h4>
        <ul>
          <li>
            <strong>Contingency Location (US):</strong> Simulates Agile Combat Employment (ACE).
            <ul>
              <li><strong>Advantage:</strong> Protection from adversarial effects that “splash” damage among multiple squadrons and assets on the Airbase.</li>
              <li><strong>Disadvantage:</strong> When activating a Squadron Card from a Contingency Location, roll a D4 to generate tokens — the die value determines how many associated tokens can be used during the entire ATO.</li>
            </ul>
          </li>
          <li>
            <strong>Standoff:</strong> Airborne assets marked with Standoff can be employed here. Standoff locations are on the same band as the Airbase (<strong>Band 0</strong> for US / <strong>Band 6</strong> for PRC).
          </li>
        </ul>

        <h4>Enabler Cards (p. 7)</h4>
        <ul>
          <li><strong>Single Use Enabler Card:</strong> Played only once per Campaign.</li>
          <li><strong>Multiple Use Enabler Card:</strong> Played once per ATO Cycle (players do not have to use the same card in both ATO cycles).</li>
          <li><strong>Response Enabler Card:</strong> Marked by a <strong>yellow lightning bolt</strong>; played in response to another player’s action.</li>
          <li><strong>Enduring Effect Enabler Card:</strong> Marked with a <strong>red push pin</strong>; effects endure through the entire ATO Cycle.</li>
        </ul>

        <h4>Tokens, Airbase &amp; Damage (pp. 7–8)</h4>
        <ul>
          <li>Tokens are activated <strong>face down</strong> and must be <strong>acquired</strong> before being targeted.</li>
          <li>Each token (air, naval, ground) has <strong>1 damage</strong>; each Squadron Card has <strong>2 damage</strong>.</li>
          <li>If a Squadron is destroyed, tokens still on top of that Squadron Card are removed and given to the opponent for Victory Points. If aircraft were already activated before the Squadron Card is destroyed, those tokens remain in play and are destroyed when they go Winchester or at the end of the ATO.</li>
          <li>Damage to the Airbase does not affect Squadrons or tokens.</li>
          <li><strong>‘Destroy’, ‘Discard’, and ‘Remove’</strong> all mean <strong>“Destroy”</strong> — impacted tokens go to the graveyard and count toward Victory Points.</li>
        </ul>

        <h4>Missile Defense &amp; Naval Tokens (pp. 8–9)</h4>
        <ul>
          <li>
            <strong>Missile Defense (WEZ):</strong> Any attack crossing the Weapon Engagement Zone (WEZ) threshold of a generated ADA or Naval token with the missile defense indicator (shield with bomb) may be subject to Missile Defense.
          </li>
          <li>
            Enabler cards with the word <strong>“Unblockable”</strong> (e.g., Sea Dragons Strike, PLANMC Raid) are <strong>not</strong> subject to Missile Defense (though they may still be mitigated by non-MD effects).
          </li>
          <li>
            <strong>Timing:</strong> Missile Defense must be declared <strong>immediately after declaration of an attack and prior to the hit roll</strong>. The attacking player rolls at <strong>Disadvantage for the hit roll only</strong>.
          </li>
          <li>
            <strong>Naval Salvos:</strong> When a naval token uses Missile Defense, cover one of its gray air salvo blocks with a cube marker. A naval unit may only provide Missile Defense if it has an uncovered gray salvo block. If a naval asset goes Winchester or the ATO ends undestroyed, it returns to the player (no VP awarded).
          </li>
          <li>
            <strong>“Surface Combatant”</strong> means Ship/Naval Vessel; attacks to “surface” do not affect airbases, SQs, Aircraft, or ADA. Associated cards — US: Submarine Strike, Marine Littoral Regiment; PRC: Diesel Submarine Strike, Maritime Strike Cruise Missile.
          </li>
        </ul>

        <h4>Cyber Track (p. 10)</h4>
        <ul>
          <li>Both sides start at Cyber Rate <strong>1</strong>. Cyber Rates <strong>do not reset between ATOs</strong>.</li>
          <li>To raise Cyber Rate, match or exceed the die threshold listed between the current rate and next rate (<strong>2+, 3+, 4</strong>).</li>
          <li>Reaching a Cyber Rate of <strong>4</strong> immediately ends the Campaign with a win for that side. (Teams may optionally play a second Campaign if both agree, adding total points while keeping the Cyber win.)</li>
        </ul>
      </>
    ),
  },
  {
    id: 'setup-gameplay',
    pages: 'pp. 10–14',
    title: 'Board Setup, Initiative, Intel & Turn Flow',
    searchText:
      'Board Setup Attrition Standard 3-4 Squadrons 6 Enablers Cyber 1 Intel Normal Campaign ATO Cycle Bid for Initiative sacrifice +1 modifier tie roll again Cyber Rate Intel Advantage Play Intel keep at least one hidden Player Turn Overview Activate Squadron Move-Acquire-Shoot MAS M-A-S pass in succession End Cleanup',
    content: () => (
      <>
        <h4>Board Setup (pp. 10–12)</h4>
        <ul>
          <li>Tournament play uses the <strong>“Attrition”</strong> Mission Card and <strong>“Standard”</strong> Posture Card (<strong>3–4 Squadrons</strong>, up to <strong>6 Enabler Cards</strong> hidden from opponent).</li>
          <li>Set Cyber Rate cube to <strong>1</strong> and Intel Track cube to <strong>Normal</strong>.</li>
          <li>Each Campaign consists of <strong>two (2) ATO Cycles</strong>. Destroyed squadrons/tokens and Single-Use Enabler Cards used in ATO 1 are unavailable in ATO 2.</li>
        </ul>

        <h4>Start of ATO 1: Bid for Initiative &amp; Play Intel (p. 12)</h4>
        <ul>
          <li>
            <strong>Bid for Initiative:</strong> Each player may sacrifice Enabler Cards for <strong>+1 per card</strong> to their D4 Initiative roll. All sacrificed cards return to the player’s deck for future use (ATO 2). Ties re-roll retaining modifiers.
          </li>
          <li>
            <strong>Initiative Winner Rewards:</strong> (1) Chooses who goes first, (2) gets a roll to attempt to raise Cyber Rate, and (3) claims <strong>Intel Advantage</strong>.
          </li>
          <li>
            <strong>Play Intel:</strong> Each player rolls 1D4 (with Advantage if holding Intel Advantage) to reveal that many opposing Enabler Cards. <strong>Regardless of roll, each player keeps at least one Enabler Card hidden.</strong>
          </li>
        </ul>

        <h4>Player Turn Overview (p. 13)</h4>
        <ul>
          <li>Players alternate turns until <strong>both pass in succession</strong>.</li>
          <li>
            Per turn, do one or both in any order (or pass):
            <ol>
              <li><strong>Activate a Squadron Card</strong> <em>OR</em> <strong>Move-Acquire-Shoot (M-A-S)</strong> in any order — <strong>never both</strong> on the same turn.</li>
              <li><strong>Play an Enabler Card</strong> (optional, 1 non-Response Enabler per turn).</li>
            </ol>
          </li>
          <li>In M-A-S, individual actions may be completed by different tokens, in any order (M-A-S, M-S-A, S-A-M, etc.), at most <strong>1 Move, 1 Acquire, and 1 Shoot per turn</strong>.</li>
          <li>Squadrons must be activated before moving their tokens. Tokens must be acquired before being targeted.</li>
        </ul>

        <h4>Activating &amp; Moving (pp. 14–15)</h4>
        <ul>
          <li>UAS tokens deploy in any range band; AEW &amp; Standoff Bombers deploy in Band 1/5 or Standoff; ADA deploys on Airbase; Fighters deploy on Band 1 (US) or Band 5 (PRC).</li>
          <li>Generating tokens via an Enabler Card or returning Winchester tokens to base does <strong>not</strong> count as your turn’s movement.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'combat-winchester-other',
    pages: 'pp. 15–18',
    title: 'Acquire, Shoot, Exploding Damage, Winchester & ATO 2 Rules',
    searchText:
      'Acquiring a Target Wi-Fi symbol AEW x2 Bonus +2 Shooting missile bomb exploding die sunburst Winchester 4 Attack UAS infinity 1 or 2 ADA unlimited naval salvo relaunch broken 1 Other Rules Contingency one Squadron Card Airbase 3 damage blocks ATO 2 no initiative no cyber roll no Intel Advantage second player goes first',
    content: () => (
      <>
        <h4>Acquiring &amp; Shooting (pp. 15–16)</h4>
        <ul>
          <li>
            <strong>Acquire:</strong> Roll ≥ enemy token’s back AV (range forward or aft). Once acquired, the token flips face-up for the rest of the ATO. <strong>AEW</strong> gets <strong>2× acquire attempts</strong> per acquire step with a <strong>+2 bonus</strong> each roll.
          </li>
          <li>
            <strong>Shoot:</strong> Missile icon shoots Air; Bomb icon shoots Surface (Squadrons, Airbase, Naval, Ground).
          </li>
          <li>
            <strong>Exploding Die (Sunburst):</strong> On a hit, roll 1 normal D4 (no Adv/Dis) for damage. Attacker distributes uncancelled damage within the enemy Airbase, but <strong>damage never splashes between Airbase and Contingency Location</strong>.
          </li>
        </ul>

        <h4>Winchester Rules (pp. 16–17)</h4>
        <ul>
          <li>Most tokens go <strong>Winchester if they roll less than 4</strong> (rolling a 4 preserves ammo).</li>
          <li><strong>ADA</strong> tokens never go Winchester.</li>
          <li><strong>Naval tokens</strong> have explicit gray salvo blocks and only go Winchester when all blocks are covered (rolling 4 preserves salvo).</li>
          <li><strong>Attack UAS (∞):</strong> Only go Winchester on a roll of <strong>1 or 2</strong> (if it hits, it does not go Winchester).</li>
          <li><strong>Dual-Role Aircraft (F-35A, F-15E, F-16C, J-10, J-15, J-16, JH-7):</strong> Going Winchester in Air-to-Air does not remove Air-to-Ground (and vice versa); both must be empty to be fully Winchester.</li>
          <li>At the start of your turn, move Winchester air tokens back to their undestroyed Squadron Card (or Winchester naval tokens off the board) for free.</li>
          <li>
            <strong>Fighter Relaunch:</strong> A player may spend their turn’s <em>Activate Squadron</em> action to roll 1D4 and relaunch returned Winchester fighters. On a <strong>1</strong>, all tokens on that squadron are <strong>“broken”</strong> and sent to the opponent’s graveyard for VP.
          </li>
        </ul>

        <h4>Other Rules &amp; ATO 2 Start (pp. 17–18)</h4>
        <ul>
          <li>Only <strong>one</strong> Squadron Card (and its assets) may be targeted per exploding-die attack on the Contingency Location.</li>
          <li>Airbase has <strong>3 damage blocks</strong> (1 VP each); hitting Airbase blocks does not damage Squadrons or tokens on the Airbase.</li>
          <li>Destroying an unactivated Squadron Card (or one whose tokens returned to base) automatically destroys all tokens attached to it.</li>
          <li>
            <strong>ATO 2 Transition (pp. 17–18):</strong> Players <strong>do not bid for initiative or roll for cyber</strong> at the start of ATO 2. Play Intel (no Intel Advantage in ATO 2). <strong>The player that went second in ATO 1 goes first in ATO 2.</strong>
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'part1-part2-debrief',
    pages: 'pp. 19–23',
    title: 'Part 1 Practice, Debrief Guidance & Part 2 Competition',
    searchText:
      'Part 1 Practical Exercise Sister Flight 45 minutes 3-minute turn clock Debrief Frame Plan Actually Happened Multi-domain Synchronization Airpower Tenets From Gaming to Reality AI reflection Part 2 Wargame Competition 36 minutes 2 minutes maximum per turn timer expires tie-break Annex D Ships ADA Squadron Cards Aircraft Airbase best of three',
    content: () => (
      <>
        <h4>Part 1 – Flight v Flight Practice (pp. 19–20)</h4>
        <ul>
          <li><strong>Timing:</strong> 2 hours 15 minutes total (1.5 hrs wargame — two 45-min ATOs with suggested 3-min turn clock, 15-min transition, 30-min student-led debrief).</li>
          <li>Students may use AI during Part 1. Keep ATO 1 and ATO 2 graveyard piles separated so ATO 1 losses are not double-counted.</li>
        </ul>

        <h4>Suggested AFWI Debrief Guidance (pp. 21–23)</h4>
        <ol>
          <li><strong>Frame the Debrief:</strong> Shift from “game mode” to “learning mode” (presenting/organizing forces &amp; JADO).</li>
          <li><strong>What Did You Plan?</strong> Overall airpower approach, assumed decisive domain, expected advantage.</li>
          <li><strong>What Actually Happened?</strong> Outsized effects, surprises, cyber/space/maritime impacts.</li>
          <li><strong>Multi-domain Synchronization:</strong> Dependencies, synchronization vs. mere simultaneity, sequencing.</li>
          <li><strong>Airpower Tenets in Practice:</strong> Flexibility/versatility, concentration of effects vs. mass, multi-role platforms, tempo/reach.</li>
          <li><strong>From Gaming to Reality &amp; AI:</strong> Real Indo-Pacific frictions (coalition, logistics, info, politics) and how AI prompts/outputs shaped planning.</li>
        </ol>

        <h4>Part 2 – Squadron v Squadron Competition (p. 23)</h4>
        <ul>
          <li><strong>ATO Cycles:</strong> Two <strong>36-minute</strong> ATOs (minimum 9 turns/team; timer does not stop).</li>
          <li><strong>Turn Clock:</strong> <strong>2 minutes maximum</strong> per turn (teams forfeit incomplete actions at 2 min).</li>
          <li>
            <strong>If the 36-minute ATO timer expires mid-turn:</strong>
            <ul>
              <li>If Team 1 is active: finish remaining time, then Team 2 gets <strong>one complete turn</strong>.</li>
              <li>If Team 2 is active: complete their turn, then score and reset.</li>
            </ul>
          </li>
          <li>
            <strong>Tie-Breaker Order of Precedent:</strong> (1) Ships/ADA Tokens, (2) Squadron Cards, (3) Aircraft/other Tokens, (4) Damage to Airbase, (5) Best-of-three dice roll — tie-break winner receives <strong>+1 additional VP</strong>.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'annex-a-faq',
    pages: 'pp. 24–25',
    title: 'ANNEX A — Common Questions & Official Rulings',
    searchText:
      'Annex A Common Questions Red Horse Hypersonic unblockable relaunch Winchester broken multi-role F-35 J-15 J-16 Rapid Resupply recovered squadron D4 1 double count advantage disadvantage damage roll Enabler tokens return unharmed Range ADA ammo unlimited',
    content: () => (
      <>
        <ul>
          <li>
            <strong>Q: Are Squadron cards part of the ‘Airbase’ for targeting?</strong>
            <br />A: Yes — exploding dice damage can be applied to any available target on that site, except damage does not transfer between Airbase and Contingency Location.
          </li>
          <li>
            <strong>Q: PRC plays “Hypersonic Missile” (unblockable) and US plays “Red Horse SQ” — what happens?</strong>
            <br />A: The attack hits and rolls damage, then Red Horse cancels all damage applied from that attack (hit, 0 damage applied).
          </li>
          <li>
            <strong>Q: Can an aircraft relaunch after Winchester?</strong>
            <br />A: Only <strong>fighters</strong> returning to a live Squadron can roll 1D4 to relaunch (1 = all tokens on that Squadron are “broken” to enemy graveyard). Bombers/other aircraft cannot relaunch.
          </li>
          <li>
            <strong>Q: Can a Multi-Role Aircraft (F-35/J-15/J-16) use one capability if Winchester in the other?</strong>
            <br />A: Yes — mark the empty munition with a cube; the other capability remains usable.
          </li>
          <li>
            <strong>Q: Rapid Resupply / Recovered Squadron Cards:</strong>
            <br />A: Recovered Enablers or Squadrons can be used in the same ATO. Recovered Squadrons are not double-counted unless destroyed a 2nd time, and reactivate under the same D4 rule (rolling 1 breaks all tokens to the graveyard).
          </li>
          <li>
            <strong>Q: Does Advantage/Disadvantage apply to damage rolls?</strong>
            <br />A: No — Advantage/Disadvantage applies only to the to-hit roll; damage always rolls 1 normal D4.
          </li>
          <li>
            <strong>Q: Do Enabler-spawned tokens (ships, J-15, ADA) count as destroyed at ATO end/Winchester?</strong>
            <br />A: No — if not destroyed during the ATO, they return to the player unharmed.
          </li>
          <li>
            <strong>Q: Does the band a token is on count toward Range?</strong>
            <br />A: No — Range 1 from Band 2 reaches Bands 1, 2, and 3.
          </li>
          <li>
            <strong>Q: Does ADA have limited ammo?</strong>
            <br />A: No — ADA has unlimited ammo.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'annex-b-f',
    pages: 'pp. 26–30',
    title: 'ANNEX B–F — Token Colors, Score Card, COA Worksheet & Links',
    searchText:
      'Annex B Token Details Orange UAS Pink Bomber Blue AEW EW Green 5th Gen Gray 4th Gen Annex C Sample Initial Laydown Annex D Score Card 3VP Ships bomber ADA AEW 2VP SQ card 1VP Airbase Annex E COA Worksheet Annex F Additional Resources Maxwell LeMay YouTube',
    content: () => (
      <>
        <h4>ANNEX B — Token Silhouette Colors (p. 26)</h4>
        <div className="guide-grid-2">
          <ul>
            <li><strong>Orange:</strong> UAS</li>
            <li><strong>Pink:</strong> Bomber</li>
            <li><strong>Blue:</strong> AEW or EW</li>
          </ul>
          <ul>
            <li><strong>Green:</strong> 5th Gen. Fighter</li>
            <li><strong>Gray:</strong> 4th Gen. Fighter</li>
          </ul>
        </div>

        <h4>ANNEX D — Score Card VP Values (p. 28)</h4>
        <ul>
          <li><strong>3 VP:</strong> Each Ship, Bomber, ADA, and AEW token destroyed.</li>
          <li><strong>2 VP:</strong> Each Squadron Card destroyed.</li>
          <li><strong>1 VP:</strong> All other tokens destroyed &amp; each Damage hit on enemy Airbase.</li>
        </ul>

        <h4>ANNEX F — Official AFWI Resources (p. 30)</h4>
        <ul>
          <li>
            AFWI Creation &amp; Background:{' '}
            <a href="https://www.maxwell.af.mil/News/Display/Article/3855812/air-force-wargame-indo-pacific/" target="_blank" rel="noreferrer">
              maxwell.af.mil AFWI Article
            </a>
          </li>
          <li>
            AF Wargame Institute Homepage:{' '}
            <a href="https://www.airuniversity.af.edu/LeMay/Display/Article/3752067/air-force-wargame-indo-pacific-air-force-wargame-europe-expansion/" target="_blank" rel="noreferrer">
              airuniversity.af.edu LeMay Center
            </a>
          </li>
          <li>
            YouTube ATO Walkthrough (29 min):{' '}
            <a href="https://www.youtube.com/watch?v=KA1tEcDNEAY" target="_blank" rel="noreferrer">
              youtube.com/watch?v=KA1tEcDNEAY
            </a>
          </li>
          <li>
            YouTube AFWI Gameplay (11 min):{' '}
            <a href="https://www.youtube.com/watch?v=iOxqF62xZ7U" target="_blank" rel="noreferrer">
              youtube.com/watch?v=iOxqF62xZ7U
            </a>
          </li>
        </ul>
      </>
    ),
  },
];

export function ExecutionGuideView() {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const visible = q
    ? SECTIONS.filter(
        s =>
          s.title.toLowerCase().includes(q) ||
          s.pages.toLowerCase().includes(q) ||
          s.searchText.toLowerCase().includes(q),
      )
    : SECTIONS;

  return (
    <div className="execution-guide-page">
      <section className="panel">
        <div className="section-title">
          <div>
            <p className="eyebrow">CAO: SEP 26 · OFFICIAL 30-PAGE STUDENT EXECUTION GUIDE</p>
            <h3>AFWI Student Execution Guide</h3>
          </div>
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search rules (e.g. Winchester, Missile Defense, ATO 2)..."
            aria-label="Search Execution Guide"
            style={{ minWidth: '260px' }}
          />
        </div>
        <div className="guide-toc-strip" aria-label="Execution Guide Sections">
          {SECTIONS.map(sec => (
            <button
              key={sec.id}
              type="button"
              onClick={() => document.getElementById(`guide-${sec.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              {sec.pages} · {sec.title.split(',')[0].split('—')[0].trim()}
            </button>
          ))}
        </div>
      </section>

      {visible.length === 0 ? (
        <section className="panel">
          <p className="muted">No Execution Guide sections matched “{query}”.</p>
        </section>
      ) : (
        visible.map(sec => (
          <section key={sec.id} id={`guide-${sec.id}`} className="panel guide-section-card">
            <div className="section-title">
              <h3>{sec.title}</h3>
              <span className="guide-page-pill">{sec.pages}</span>
            </div>
            <div className="guide-section-body">{sec.content()}</div>
          </section>
        ))
      )}
    </div>
  );
}
