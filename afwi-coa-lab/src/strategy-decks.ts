import type { Side } from './official-data';

export type StrategyDeck = {
  id: string;
  name: string;
  side: Side;
  archetype: string;
  tier: 'S-Tier' | 'A-Tier';
  winRate: number;        // Empirical WR% vs 120-deck field
  avgVpFor: number;       // Average 2-ATO Campaign VP scored
  avgVpAgainst: number;   // Average 2-ATO Campaign VP conceded
  cyberWinRate: number;   // Empirical instant Cyber-4 victory %
  squadrons: number[];    // 4 primary ATO 1 squadrons
  enablers: number[];     // 6 primary ATO 1 enablers
  ato2Squadrons: number[]; // Priority reserve squadrons if any ATO 1 squadron is destroyed
  ato2Enablers: number[];  // Priority ATO 2 replacements after 1U cards are spent in ATO 1
  summary: string;
  initiativeTip: string;
  playbook: string[];
  bestAgainst: string;
  watchOutFor: string;
};

export function buildLegalDeckFromPreset(
  preset: StrategyDeck,
  spent: number[] = [],
  destroyedSquadrons: number[] = [],
): number[] {
  const sqs: number[] = [];
  for (const id of [...preset.squadrons, ...preset.ato2Squadrons]) {
    if (sqs.length >= 4) break;
    if (!destroyedSquadrons.includes(id) && !sqs.includes(id)) sqs.push(id);
  }
  const ens: number[] = [];
  for (const id of [...preset.enablers, ...preset.ato2Enablers]) {
    if (ens.length >= 6) break;
    if (!spent.includes(id) && !ens.includes(id)) ens.push(id);
  }
  return [...sqs, ...ens];
}

export type CardSimulationRank = {
  id: number;
  side: Side;
  kind: 'Squadron' | 'Enabler';
  winRate: number;
  vpMargin: number;
  cyberWinRate: number;
  roleNote: string;
};

export const STRATEGY_DECKS: StrategyDeck[] = [
  // ======================== UNITED STATES DECKS ========================
  {
    id: 'us-ew-cyber',
    name: 'Spectrum & Cyber Dominance',
    side: 'US',
    archetype: 'EW Lockout + Offensive Cyber Wipe',
    tier: 'S-Tier',
    winRate: 98.3,
    avgVpFor: 46.1,
    avgVpAgainst: 14.7,
    cyberWinRate: 0.8,
    squadrons: [5, 8, 7, 9],
    enablers: [27, 28, 34, 24, 29, 42],
    ato2Squadrons: [2, 10],
    ato2Enablers: [39, 19, 41, 38, 14, 23],
    summary:
      'Highest-scoring US deck in the 20,000-campaign study (+31.4 avg VP margin). Places all US attacks at Advantage (#28) and all PRC attacks at Disadvantage (#27) for the entire ATO, while #34 and #24 remove up to 3× Cyber Rate PRC tokens without needing acquisition rolls.',
    initiativeTip:
      'Bid 0 cards in ATO 1 — every enabler in this 6-card hand delivers massive board swing. Winning initiative naturally pushes Cyber to 2+, turning #34 + #24 into 6 instant token kills.',
    playbook: [
      'Turn 1–2: Play #27 Defensive EW and #28 Offensive EW alongside deploying #5 (F-22) and #8 (F-35A) so every dice exchange favors US for the rest of ATO 1.',
      'Turn 3+: Deploy #7 (B-52) in Standoff (Band 0, Range 6 exploding surface strikes) and drop #42 Tomahawk Strike (spawning DDG 115 in Band 2–3 + hitting PRC Airbase/Squadrons).',
      'Mid-ATO: Once PRC commits high-VP units (H-6K, AEW, Long-Range ADA, J-20B), fire #34 Joint Offensive Cyber and #24 Offensive Cyber to delete them directly through stealth.',
      'Hold #29 Air Launched Decoy to cancel PRC Long-Range ADA missile defense on a B-52 strike or save a hit US bomber/DDG. In ATO 2, reload with #39 Resilient Bases, #19 Improved Munitions, and #41 HIMARS.',
    ],
    bestAgainst: 'Integrated A2/AD (78%), PLASSF Cyber Loop (83%), Kill Chain (95%), Carrier Sea Denial (100%)',
    watchOutFor: 'PRC Rocket Force & SOF Saturation — disperse F-35A/F-15E to Contingency if PRC stockpiles 4+ base-strike enablers.',
  },
  {
    id: 'us-resilient-ace',
    name: 'Resilient ACE Counter-Punch',
    side: 'US',
    archetype: 'Anti-Missile Base Shield + Counter-Offensive',
    tier: 'S-Tier',
    winRate: 98.3,
    avgVpFor: 42.0,
    avgVpAgainst: 12.1,
    cyberWinRate: 1.7,
    squadrons: [5, 8, 7, 9],
    enablers: [38, 39, 11, 27, 28, 34],
    ato2Squadrons: [2, 10],
    ato2Enablers: [42, 24, 29, 35, 19, 36],
    summary:
      'Engineered specifically to defeat PRC’s #1 Rocket Force & SOF Saturation strategy (68.3% head-to-head win rate, 98.3% vs field, lowest VP conceded at 12.1). Nullifies three separate PRC base/SOF strikes while locking down the electromagnetic spectrum.',
    initiativeTip:
      'Bid 0 cards — keep all three defensive responses (#38 Red Horse, #39 Resilient Bases, #11 AC-130) intact to absorb PRC’s opening bombardment.',
    playbook: [
      'Keep #38 Red Horse Squadron and #39 Resilient Bases ready in hand: whenever PRC lands a high-roll #75 Ballistic, #76 LACM, or #78 Hypersonic strike (2–4 damage), cancel all damage in 1 click.',
      'Hold #11 AC-130 Gunship Attack to cancel PRC #95 Sea Dragons or #96 PLANMC Raid before the D4 even rolls.',
      'Deploy #5 (F-22) and #8 (F-35A) early under #27 Defensive EW + #28 Offensive EW, then sweep surviving PRC units with #34 Joint Offensive Cyber.',
      'ATO 2 Pivot: With PRC’s 1U missiles exhausted in ATO 1, rotate into offensive finishers (#42 Tomahawk Strike, #24 Offensive Cyber, #29 Decoy, #35 Space-Based EW).',
    ],
    bestAgainst: 'PRC Rocket Force & SOF Saturation (68%), Integrated A2/AD (78%), Carrier Sea Denial (95%)',
    watchOutFor: 'PRC #65 A2/AD can cancel #38 or #39 once — having both #38 AND #39 ensures your Airbase still survives.',
  },
  {
    id: 'us-maritime-iads',
    name: 'Joint Maritime Bastion & Sea Control',
    side: 'US',
    archetype: 'Dual-Destroyer WEZ Umbrella + Anti-Ship',
    tier: 'S-Tier',
    winRate: 92.5,
    avgVpFor: 42.7,
    avgVpAgainst: 22.6,
    cyberWinRate: 0.0,
    squadrons: [5, 8, 7, 9],
    enablers: [37, 42, 43, 44, 27, 28],
    ato2Squadrons: [2, 6],
    ato2Enablers: [34, 29, 39, 36, 19],
    summary:
      'Deploys both US Arleigh Burke destroyers (DDG 81 + DDG 115) into mid-board Bands 2–3 to project overlapping Range-3 Missile Defense, +1 sensor acquisition, 8 naval air salvos, and exploding surface strikes while #43 and #44 erase PRC naval vessels.',
    initiativeTip:
      'Bid 0 cards; #43 Submarine Strike is Multi-Use (MU), returning automatically for ATO 2 whether used to sink a PRC ship or cancel PRC #89 Diesel-Submarine Strike.',
    playbook: [
      'Spawn #37 (DDG 81) and #42 (DDG 115 + free 2+ base strike) into Bands 2–3 to cover Bands 0–5 with declared-attack Missile Defense.',
      'Keep #43 Submarine Strike (MU) ready to cancel PRC #89 Diesel-Submarine Strike if PRC tries to snipe a DDG, or use #43 + #44 MLR to auto-kill Dalian #105 / Nanning #162 (3 VP each).',
      'Activate #27 Defensive EW and #28 Offensive EW so your DDGs and 5th-gen fighters trade at overwhelming odds.',
      'In ATO 2, #43 returns automatically; add #34 Joint Offensive Cyber, #39 Resilient Bases, and #29 Decoy.',
    ],
    bestAgainst: 'PRC Carrier Task Group & Sea Denial, Kill Chain & Reserves',
    watchOutFor: 'Unblockable PRC #77 DF-21D Maritime Strike Cruise Missile (1U) — deploy second DDG after baiting #77.',
  },
  {
    id: 'us-cyber-blitz',
    name: 'Cyber Blitzkrieg (Rate 4 Rush)',
    side: 'US',
    archetype: 'Instant Cyber-4 Campaign Victory',
    tier: 'A-Tier',
    winRate: 89.2,
    avgVpFor: 27.6,
    avgVpAgainst: 13.9,
    cyberWinRate: 14.2,
    squadrons: [5, 8, 3, 9],
    enablers: [22, 15, 14, 23, 34, 18],
    ato2Squadrons: [7, 6],
    ato2Enablers: [27, 28, 24, 39],
    summary:
      'Achieves instant Cyber Rate 4 campaign victories nearly 5× more often than standard decks (14.2%), and even when Cyber caps at 3, cashes out with a 6-token #34 Joint Offensive Cyber board wipe.',
    initiativeTip:
      'Winning ATO 1 Initiative is huge here because the winner immediately gets a free Cyber roll (1 → 2 on 2+). Still keep #22, #15, and #18 in hand; if bidding, never bid more than 1 non-cyber card.',
    playbook: [
      'Fire #22 Cyber Infiltration (MU) and #15 SOF Cyber Infiltration early to climb from Cyber 1 → 2 → 3.',
      'Use #18 Rapid Resupply to immediately recover #15 (or #22) for an extra Cyber advancement roll in the same ATO, and roll #14 SOF Reconnaissance (acquires D4 PRC tokens + +1 Cyber on a natural 4).',
      'Hold #23 Defensive Cyber (MU) as an interrupt shield to cancel PRC #82 Defensive Cyber degradation.',
      'If Cyber reaches 3 without hitting 4 in ATO 1, unleash #34 Joint Offensive Cyber to destroy 6 PRC tokens (up to 18 VP), then finish Cyber 3 → 4 at the start of ATO 2 with reusable #22!',
    ],
    bestAgainst: 'Slower attrition & maritime builds lacking #82 Defensive Cyber',
    watchOutFor: 'PRC PLASSF Three Dominances holding #82 Defensive Cyber + #65 A2/AD (which can cancel #18 Rapid Resupply).',
  },
  {
    id: 'us-global-strike',
    name: 'Global Strike & Base Siege',
    side: 'US',
    archetype: 'Double B-52 Standoff + Precision Fires',
    tier: 'A-Tier',
    winRate: 88.3,
    avgVpFor: 35.6,
    avgVpAgainst: 20.6,
    cyberWinRate: 2.5,
    squadrons: [2, 7, 5, 8],
    enablers: [41, 42, 13, 28, 29, 32],
    ato2Squadrons: [9, 10],
    ato2Enablers: [27, 38, 39, 34, 19],
    summary:
      'Fields both US B-52 Bomb Squadrons (#2 & #7) from Standoff alongside #41 HIMARS, #42 Tomahawk Strike, and #13 Forward Observers to crater PRC squadrons on the runway before their 4-fighter complements ever launch.',
    initiativeTip:
      'Going first in ATO 1 lets you hit an unactivated PRC squadron (4 fighters wiped + 2 squadron VP = 6 VP per 2-damage hit) before PRC activates its brigades.',
    playbook: [
      'Deploy #2 and #7 (B-52s) in Standoff (Band 0): Range 6 reaches PRC Base (Band 6) on the very next MAS turn without moving into PRC fighter range.',
      'Combine a B-52 surface strike with #13 Forward Observers for a guaranteed auto-hit that also preserves B-52 ammo (no Winchester check!) and rolls exploding D4 site damage.',
      'Use #29 Air Launched Decoy to cancel PRC Long-Range ADA Missile Defense, and fire #41 HIMARS + #42 Tomahawk Strike under #28 Offensive EW Advantage.',
      'Hold #32 Counter Space to cancel PRC #90 Space-Based EW so your bombers stay at full Advantage.',
    ],
    bestAgainst: 'PRC Kill Chain & Three Dominances decks that rely on unactivated fighter brigades',
    watchOutFor: 'Keep F-22 (#5) and F-35A (#8) ready to intercept forward H-6K or J-20B raids.',
  },

  // ======================== PRC DECKS ========================
  {
    id: 'prc-missile-sof',
    name: 'Rocket Force & SOF Saturation',
    side: 'PRC',
    archetype: 'Unblockable Base Bombardment + A2/AD Lock',
    tier: 'S-Tier',
    winRate: 87.5,
    avgVpFor: 39.0,
    avgVpAgainst: 25.1,
    cyberWinRate: 0.0,
    squadrons: [59, 61, 62, 63],
    enablers: [75, 76, 78, 95, 96, 65],
    ato2Squadrons: [60, 64],
    ato2Enablers: [90, 81, 85, 71, 67, 89],
    summary:
      '#1 PRC tournament deck — more than doubles PRC’s 40.6% random baseline to 87.5% vs the US field and even beats US Spectrum & Cyber Dominance head-to-head (67%). Rains five missile/SOF strikes onto US squadrons on the runway while #65 A2/AD cancels US Red Horse / Resilient Bases.',
    initiativeTip:
      'Bid 0 cards — every single strike card converts directly into destroyed US squadrons (each 2-damage kill on an unactivated F-22/F-35A squadron scores 6 VP and denies 4 stealth fighters!).',
    playbook: [
      'Turn 1–3: Fire unblockable #78 Hypersonic Missile, #95 Sea Dragons Strike, and #96 PLANMC Raid immediately (all three bypass US Missile Defense!) and concentrate damage in pairs of 2 on unactivated US squadrons.',
      'Follow up with #75 Ballistic Missile Strike and #76 LACM, plus deploy #61 (H-6K Bomber) in Standoff (Band 6, Range 6 exploding surface strikes).',
      'CRITICAL: Hold #65 Anti-Access/Area Denial in reserve so the moment US plays #38 Red Horse Squadron or #39 Resilient Bases (or #18/#12), you cancel it and force the squadron destruction through!',
      'Deploy #59 Long-Range ADA at PRC Base (Range 3 Missile Defense covering Bands 3–6). In ATO 2, pivot into #90 Space-Based EW, #81 Offensive Cyber, and #85 Shandong J-15s.',
    ],
    bestAgainst: 'US Global Strike (70%), US Cyber Blitzkrieg (70%), US Spectrum & Cyber (67%)',
    watchOutFor: 'US Resilient ACE carrying double base shields (#38 + #39) plus #11 AC-130 SOF cancel.',
  },
  {
    id: 'prc-a2ad-bastion',
    name: 'Integrated A2/AD & Space Denial',
    side: 'PRC',
    archetype: 'Evolved Hill-Climb Winner · Disadvantage Web',
    tier: 'S-Tier',
    winRate: 83.3,
    avgVpFor: 34.4,
    avgVpAgainst: 23.3,
    cyberWinRate: 0.0,
    squadrons: [59, 61, 62, 60],
    enablers: [90, 81, 75, 78, 96, 92],
    ato2Squadrons: [63, 56],
    ato2Enablers: [85, 95, 76, 67, 89, 91],
    summary:
      'Discovered directly by evolutionary hill-climbing: combines #90 Space-Based EW (all US attacks at Disadvantage all ATO) + #59 Long-Range ADA + #92 Counter Space with #81 Offensive Cyber to delete US stealth aircraft without needing acquisition.',
    initiativeTip:
      'Bid 0 cards. Play #90 Space-Based EW on Turn 1 so every US fighter, bomber, and missile attack rolls 2D4-pick-lowest for the entire ATO.',
    playbook: [
      'Open with #90 Space-Based EW and protect your orbital advantage with #92 Counter Space (cancelling US #31 Space Recon or #35 Space-Based EW).',
      'Anchor Bands 3–6 with #59 Long-Range ADA, deploy #61 H-6K in Standoff, and hammer US Airbase/Squadrons with #75, #78, and #96.',
      'Use #81 Offensive Cyber Operations to bypass AV 4 stealth and destroy US B-52 / AEW / F-22 tokens directly.',
      'ATO 2: Reconstitute #90 Space-Based EW via #91 if needed, and bring in #85 Shandong J-15s + #95 Sea Dragons + #76 LACM.',
    ],
    bestAgainst: 'US Maritime IADS (72%), US Cyber Blitzkrieg (60%), US Global Strike (60%)',
    watchOutFor: 'US #32 Counter Space — bait #32 before committing your most critical space card if revealed by Intel.',
  },
  {
    id: 'prc-carrier-maritime',
    name: 'Carrier Task Group & Sea Denial',
    side: 'PRC',
    archetype: 'Shandong J-15 Surge + Naval A2/AD',
    tier: 'A-Tier',
    winRate: 77.5,
    avgVpFor: 32.8,
    avgVpAgainst: 24.5,
    cyberWinRate: 0.0,
    squadrons: [59, 61, 62, 63],
    enablers: [85, 86, 89, 77, 90, 75],
    ato2Squadrons: [60, 58],
    ato2Enablers: [78, 67, 74, 87, 69, 79],
    summary:
      'Deploys 4× extra carrier J-15 fighters (#85) and the cruiser Dalian #105 (#86) directly into forward bands while #77 DF-21D and #89 Diesel-Submarine Strike instantly sink US destroyers for 3 VP apiece.',
    initiativeTip:
      'Bid 0 cards; #85 effectively gives PRC a 5th full 4-fighter squadron in ATO 1 without spending your Squadron activation!',
    playbook: [
      'Play #90 Space-Based EW first, then drop #85 Shandong J-15 Squadron (4× dual-role 2+/2+ fighters) and #86 Dalian #105 (Range 3 Missile Defense + 4 air salvos) into Band 3–4.',
      'Because #85 is an Enabler action, you can deploy #85 AND activate #62 (J-20B) or #63 (J-16) on the very same turn — putting 8 fighters on the map in one turn!',
      'Hold #77 Maritime Strike Cruise Missile (unblockable) and #89 Diesel-Submarine Strike to auto-kill US DDG 81 and DDG 115 on sight.',
      'ATO 2: Bring in #87 Nanning #162, #78 Hypersonic Missile, #74 Munitions Upgrade (Air Range 4), and #67 Reserves.',
    ],
    bestAgainst: 'US Maritime Bastion & mid-board fighter brawls',
    watchOutFor: 'US #34 Joint Offensive Cyber — stagger deploying #86 Dalian #105 until after US spends #34.',
  },
  {
    id: 'prc-three-dominances',
    name: 'PLASSF Three Dominances (Cyber Loop)',
    side: 'PRC',
    archetype: 'Cyber Rate 4 Race + PLASSF Reconstitution',
    tier: 'A-Tier',
    winRate: 69.2,
    avgVpFor: 23.5,
    avgVpAgainst: 16.4,
    cyberWinRate: 11.7,
    squadrons: [59, 62, 63, 61],
    enablers: [80, 97, 82, 81, 98, 91],
    ato2Squadrons: [60, 58],
    ato2Enablers: [90, 83, 75, 78],
    summary:
      'PRC’s premier Cyber-victory engine (11.7% instant Cyber-4 campaign wins — 30× PRC’s random cyber rate!). Combines two reusable Multi-Use cyber climbers (#80 & #97) with #82 cyber cancel/degrade and #91 Constellation Reconstitution to replay #81 Offensive Cyber across both ATOs.',
    initiativeTip:
      'Winning ATO 1 Initiative gives PRC an immediate free Cyber roll (1 → 2 on 2+), making Cyber 4 achievable inside ATO 1!',
    playbook: [
      'Play #80 Cyber Infiltration (MU) and #97 SOF Cyber Infiltration (MU) to push PRC Cyber Rate toward 3–4, plus #98 SOF Reconnaissance (acquires D4 US tokens + +1 Cyber on a 4).',
      'Hold #82 Defensive Cyber Operations (MU) to cancel US #34 Joint Offensive Cyber or #22 Cyber Infiltration.',
      'Once PRC Cyber hits 2–3, fire #81 Offensive Cyber Operations to remove US stealth/bomber tokens, then play #91 Constellation Reconstitution to return #81 (a PLASSF card!) to your ATO 2 pool!',
      'ATO 2: #80, #97, #82, and reconstituted #81 ALL return together alongside #90 Space-Based EW and #78 Hypersonic Missile.',
    ],
    bestAgainst: 'Slow standoff & maritime builds without cyber defense',
    watchOutFor: 'US #11 AC-130 (cancels #97/#98 SOF) and US #33 Joint Defensive Cyber (-2 Cyber).',
  },
  {
    id: 'prc-kill-chain',
    name: 'Counter-Stealth Kill Chain & Reserves',
    side: 'PRC',
    archetype: 'Multi-Domain ISR + Range-4 BVR Air Superiority',
    tier: 'A-Tier',
    winRate: 57.5,
    avgVpFor: 23.8,
    avgVpAgainst: 22.0,
    cyberWinRate: 0.0,
    squadrons: [59, 58, 62, 63],
    enablers: [70, 94, 74, 69, 67, 85],
    ato2Squadrons: [60, 64],
    ato2Enablers: [72, 73, 90, 79, 81],
    summary:
      'Pure air-combat superiority doctrine built to crack US AV-4 stealth (#5 F-22 & #8 F-35A). Uses #70 Ground-Based Radar, #94 Space Recon (MU), and #58 AEW (+2 acquire bonus) to flip every US fighter face-up, then snipes them from 4 bands away with #74 Munitions Upgrade.',
    initiativeTip:
      'Let US deploy fighters first so your #70 and #94 D4 mass-acquisition rolls reveal up to 4 stealth fighters in a single card play.',
    playbook: [
      'Play #74 Munitions Upgrade on #62 (J-20B) or #63 (J-16) so its fighters shoot Air-to-Air across 4 range bands (reaching Band 1 from Band 5!).',
      'Wait for US to deploy F-22s/F-35As, then fire #70 Ground-Based Radar or #94 Space Reconnaissance (MU) to auto-acquire D4 stealth tokens without rolling against AV 4.',
      'Pair #69 Elite Pilots (Advantage) with a Range-4 J-20B shot to snipe US AEW/B-52/F-22 from safety, and surge 4× extra fighters with #85 Shandong J-15.',
      'Keep #67 Reserves in hand: when a PRC fighter brigade expends/loses its 4 tokens, #67 regenerates the entire brigade fresh at base!',
    ],
    bestAgainst: 'Fighter-heavy US decks relying on AV 4 stealth concealment',
    watchOutFor: 'US #28 Offensive EW + #34 Joint Offensive Cyber — add #90 Space-Based EW and #81 Offensive Cyber in ATO 2.',
  },
];

// Top card rankings from the 4,000-campaign random-deck Monte Carlo baseline
export const CARD_SIMULATION_HIGHLIGHTS: CardSimulationRank[] = [
  // US Squadrons
  { id: 5, side: 'US', kind: 'Squadron', winRate: 62.7, vpMargin: 3.81, cyberWinRate: 3.3, roleNote: 'AV 4 stealth + +1 sensor bonus + 2+ air hit' },
  { id: 7, side: 'US', kind: 'Squadron', winRate: 62.7, vpMargin: 4.28, cyberWinRate: 2.6, roleNote: 'Range 6 Standoff exploding D4 surface strike' },
  { id: 8, side: 'US', kind: 'Squadron', winRate: 62.4, vpMargin: 4.74, cyberWinRate: 3.1, roleNote: '#1 VP margin squadron; AV 4 + dual 2+ air/surface' },
  { id: 10, side: 'US', kind: 'Squadron', winRate: 60.2, vpMargin: 3.76, cyberWinRate: 2.4, roleNote: '4× multi-role fighters with 2+ surface strike' },
  { id: 9, side: 'US', kind: 'Squadron', winRate: 59.7, vpMargin: 3.81, cyberWinRate: 2.3, roleNote: '4× dual-role 2+ air / 2+ surface strike fighters' },
  // US Top Enablers
  { id: 27, side: 'US', kind: 'Enabler', winRate: 66.1, vpMargin: 5.24, cyberWinRate: 3.1, roleNote: '#1 US WR; all PRC attacks at Disadvantage all ATO' },
  { id: 34, side: 'US', kind: 'Enabler', winRate: 65.7, vpMargin: 5.82, cyberWinRate: 2.3, roleNote: '#1 US VP swing; removes 2× Cyber Rate PRC tokens' },
  { id: 28, side: 'US', kind: 'Enabler', winRate: 65.7, vpMargin: 5.65, cyberWinRate: 2.4, roleNote: 'All US attacks roll at Advantage all ATO' },
  { id: 42, side: 'US', kind: 'Enabler', winRate: 65.2, vpMargin: 5.45, cyberWinRate: 2.6, roleNote: 'Spawns DDG 115 + 2+ D4 strike on PRC base/squadrons' },
  { id: 29, side: 'US', kind: 'Enabler', winRate: 64.8, vpMargin: 4.51, cyberWinRate: 2.1, roleNote: 'Cancels PRC hit OR cancels PRC Missile Defense' },
  { id: 24, side: 'US', kind: 'Enabler', winRate: 64.1, vpMargin: 4.77, cyberWinRate: 1.9, roleNote: 'Removes Cyber Rate PRC tokens or forces discards' },
  { id: 39, side: 'US', kind: 'Enabler', winRate: 63.6, vpMargin: 4.41, cyberWinRate: 2.0, roleNote: 'Cancels all damage from a PRC base/squadron strike' },
  { id: 22, side: 'US', kind: 'Enabler', winRate: 57.7, vpMargin: 2.09, cyberWinRate: 7.9, roleNote: '#1 Cyber-win enabler (7.9%, MU reusable both ATOs)' },
  // PRC Squadrons
  { id: 59, side: 'PRC', kind: 'Squadron', winRate: 44.8, vpMargin: -2.13, cyberWinRate: 0.1, roleNote: '#1 PRC Squadron; Range 3 infinite Missile Defense + 2+ air' },
  { id: 61, side: 'PRC', kind: 'Squadron', winRate: 44.1, vpMargin: -2.43, cyberWinRate: 0.4, roleNote: 'H-6K Range 6 Standoff exploding D4 base strike' },
  { id: 60, side: 'PRC', kind: 'Squadron', winRate: 42.2, vpMargin: -2.77, cyberWinRate: 0.4, roleNote: '4× J-10 multi-role fighters (2+ surface strike)' },
  { id: 62, side: 'PRC', kind: 'Squadron', winRate: 42.1, vpMargin: -3.06, cyberWinRate: 0.4, roleNote: '4× J-20B AV 4 stealth + +1 acquire + 2+ air hit' },
  { id: 63, side: 'PRC', kind: 'Squadron', winRate: 40.6, vpMargin: -3.08, cyberWinRate: 0.4, roleNote: '4× J-16 dual-role 2+ air / 2+ surface fighters' },
  // PRC Top Enablers
  { id: 75, side: 'PRC', kind: 'Enabler', winRate: 46.6, vpMargin: -1.67, cyberWinRate: 0.7, roleNote: '#1 PRC WR; 2+ D4 damage to US base/squadrons' },
  { id: 96, side: 'PRC', kind: 'Enabler', winRate: 45.3, vpMargin: -1.99, cyberWinRate: 0.4, roleNote: 'Unblockable D4 SOF damage to US base/squadrons' },
  { id: 81, side: 'PRC', kind: 'Enabler', winRate: 45.0, vpMargin: -1.90, cyberWinRate: 0.3, roleNote: 'Deletes Cyber Rate US stealth/bomber tokens or cards' },
  { id: 95, side: 'PRC', kind: 'Enabler', winRate: 44.3, vpMargin: -1.79, cyberWinRate: 0.3, roleNote: 'Unblockable D4 SOF damage to US base/squadrons' },
  { id: 89, side: 'PRC', kind: 'Enabler', winRate: 44.1, vpMargin: -3.15, cyberWinRate: 0.1, roleNote: 'Auto-kills US DDG (3 VP) or cancels US #43 sub card' },
  { id: 90, side: 'PRC', kind: 'Enabler', winRate: 44.0, vpMargin: -2.04, cyberWinRate: 0.6, roleNote: 'All US attacks roll at Disadvantage all ATO' },
  { id: 85, side: 'PRC', kind: 'Enabler', winRate: 43.9, vpMargin: -2.27, cyberWinRate: 0.3, roleNote: 'Spawns 4× J-15 carrier fighters in any band' },
  { id: 78, side: 'PRC', kind: 'Enabler', winRate: 42.8, vpMargin: -1.65, cyberWinRate: 0.3, roleNote: '#1 PRC VP margin; unblockable D4 base/squadron hit' },
];
