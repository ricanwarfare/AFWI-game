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
  ato2Summary: string;     // Overall ATO 2 transition & reserve strategy
  ato2Playbook: string[];  // Step-by-step ATO 2 execution plan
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
    id: 'us-resilient-ace',
    name: 'Resilient ACE Counter-Punch',
    side: 'US',
    archetype: 'Anti-Missile Base Shield + Counter-Offensive',
    tier: 'S-Tier',
    winRate: 99.2,
    avgVpFor: 42.3,
    avgVpAgainst: 12.2,
    cyberWinRate: 0.8,
    squadrons: [5, 8, 7, 9],
    enablers: [38, 39, 11, 27, 28, 34],
    ato2Squadrons: [2, 10],
    ato2Enablers: [42, 24, 29, 35, 19, 36],
    ato2Summary:
      'After absorbing PRC’s 1U bombardment in ATO 1, pivot into full offensive pressure with DDG 115 + Tomahawk (#42), a second Cyber wipe (#24), and air dominance (#19).',
    ato2Playbook: [
      'Squadron Backfill: If PRC destroyed a squadron in ATO 1, bring in #2 B-52 (Standoff exploding D4) or #10 F-16C (4× dual-role fighters).',
      'Enabler Transition: Swap spent #38/#39/#27/#28/#34 for #42 Tomahawk Strike (DDG 115 + base hit) and #24 Offensive Cyber (deletes surviving PRC stealth/ADA).',
      'Defense & Finish: Use #36 ADA + #35 Space-Based EW to lock down any remaining PRC base attacks, while #19 Improved Munitions and #29 Decoy win final air trades.',
    ],
    summary:
      '#1 US deck in the updated Monte Carlo study (99.2% field win rate, lowest VP conceded at 12.2) and specifically built to defeat PRC Rocket Force & SOF Saturation. Nullifies three separate PRC base/SOF strikes while locking down the electromagnetic spectrum.',
    initiativeTip:
      'Bid 0 cards — keep all three defensive responses (#38 Red Horse, #39 Resilient Bases, #11 AC-130) intact to absorb PRC’s opening bombardment.',
    playbook: [
      'Keep #38 Red Horse Squadron and #39 Resilient Bases ready in hand: whenever PRC lands a high-roll #75 Ballistic, #76 LACM, or #78 Hypersonic strike (2–4 damage), cancel all damage in 1 click.',
      'Hold #11 AC-130 Gunship Attack to cancel PRC #95 Sea Dragons or #96 PLANMC Raid before the D4 even rolls.',
      'Deploy #8 (F-35A), #9 (F-15E), and #5 (F-22) early under #27 Defensive EW + #28 Offensive EW, then sweep surviving PRC units with #34 Joint Offensive Cyber.',
      'ATO 2 Pivot: With PRC’s 1U missiles exhausted in ATO 1, rotate into offensive finishers (#42 Tomahawk Strike, #24 Offensive Cyber, #29 Decoy, #35 Space-Based EW).',
    ],
    bestAgainst: 'PRC Rocket Force & SOF Saturation, Integrated A2/AD, Carrier Sea Denial',
    watchOutFor: 'PRC #65 A2/AD can cancel #38 or #39 once — having both #38 AND #39 ensures your Airbase still survives.',
  },
  {
    id: 'us-ew-cyber',
    name: 'Spectrum & Cyber Dominance',
    side: 'US',
    archetype: 'EW Lockout + Offensive Cyber Wipe',
    tier: 'S-Tier',
    winRate: 98.3,
    avgVpFor: 45.5,
    avgVpAgainst: 16.5,
    cyberWinRate: 0.0,
    squadrons: [5, 8, 7, 9],
    enablers: [27, 28, 34, 24, 29, 42],
    ato2Squadrons: [2, 10],
    ato2Enablers: [39, 19, 41, 38, 14, 23],
    ato2Summary:
      'Having spent your EW and Cyber wipes in ATO 1, ATO 2 shifts to Airbase preservation (#39/#38) and precision cleanup (#19 Improved Munitions + #41 HIMARS + #14 SOF Recon).',
    ato2Playbook: [
      'Squadron Backfill: Deploy #10 F-16C or #2 B-52 to replace any squadron lost in ATO 1.',
      'Protect Your Lead: Slot #39 Resilient Bases and #38 Red Horse Squadron to stop PRC desperate ATO 2 base/SOF comebacks.',
      'Close Out VP: Pair #19 Improved Munitions (Advantage air-to-air) with #41 HIMARS (Airbase VP boxes) and #14 SOF Recon (mass-acquire + chance for +1 Cyber).',
    ],
    summary:
      'Highest-scoring US offense (45.5 avg VP). Places all US attacks at Advantage (#28) and all PRC attacks at Disadvantage (#27) for the entire ATO, while #34 and #24 remove up to 3× Cyber Rate PRC tokens without needing acquisition rolls.',
    initiativeTip:
      'Bid 0 cards in ATO 1 — every enabler in this 6-card hand delivers massive board swing. Winning initiative naturally pushes Cyber to 2+, turning #34 + #24 into 6 instant token kills.',
    playbook: [
      'Turn 1–2: Play #27 Defensive EW and #28 Offensive EW alongside deploying #8 (F-35A) and #5 (F-22) so every dice exchange favors US for the rest of ATO 1.',
      'Turn 3+: Use #7 (B-52) in Standoff sparingly on high-value 3-VP targets (remember bombers cannot relaunch once Winchester!) and drop #42 Tomahawk Strike (DDG 115 + base strike).',
      'Mid-ATO: Once PRC commits high-VP units (ADA, AEW, J-20B, ships), fire #34 Joint Offensive Cyber and #24 Offensive Cyber to delete them directly through stealth.',
      'Hold #29 Air Launched Decoy to cancel PRC Long-Range ADA missile defense or save a hit US aircraft. In ATO 2, reload with #39 Resilient Bases, #19 Improved Munitions, and #41 HIMARS.',
    ],
    bestAgainst: 'Integrated A2/AD, PLASSF Cyber Loop, Kill Chain, Carrier Sea Denial',
    watchOutFor: 'PRC Rocket Force & SOF Saturation — disperse F-35A/F-15E to Contingency if PRC stockpiles 4+ base-strike enablers.',
  },
  {
    id: 'us-maritime-iads',
    name: 'Joint Maritime Bastion & Sea Control',
    side: 'US',
    archetype: 'Dual-Destroyer WEZ Umbrella + Anti-Ship',
    tier: 'S-Tier',
    winRate: 92.5,
    avgVpFor: 42.9,
    avgVpAgainst: 23.9,
    cyberWinRate: 0.8,
    squadrons: [5, 8, 7, 9],
    enablers: [37, 42, 43, 44, 27, 28],
    ato2Squadrons: [2, 6],
    ato2Enablers: [34, 29, 39, 36, 19],
    ato2Summary:
      '#43 Submarine Strike (MU) returns automatically for ATO 2; combine it with #34 Joint Offensive Cyber and #36 ADA to seal the board.',
    ato2Playbook: [
      'Squadron Backfill: Replace any lost squadron with #2 B-52 (Standoff) or #6 F-15C (4× 2+ air-superiority fighters).',
      'Retained Anchor: Keep #43 Submarine Strike (MU) in hand to sink any PRC ATO 2 carrier/cruiser surge (#86/#87) or cancel #89.',
      'ATO 2 Surge: Bring in #34 Joint Offensive Cyber (mass token removal), #36 Land-Based ADA (Base WEZ), #39 Resilient Bases, and #29 Decoy.',
    ],
    summary:
      'Deploys both US Arleigh Burke destroyers (DDG 81 + DDG 115) into mid-board Bands 2–3 to project overlapping Range-3 Missile Defense, +1 sensor acquisition, 8 naval air salvos, and exploding surface strikes while #43 and #44 erase PRC naval vessels.',
    initiativeTip:
      'Bid 0 cards; #43 Submarine Strike is Multi-Use (MU), returning automatically for ATO 2 whether used to sink a PRC ship or cancel PRC #89 Diesel-Submarine Strike.',
    playbook: [
      'Spawn #37 (DDG 81) and #42 (DDG 115 + free 2+ base strike) into Bands 2–3 to cover Bands 0–5 with declared-attack Missile Defense.',
      'Keep #43 Submarine Strike (MU) ready to cancel PRC #89 Diesel-Submarine Strike if PRC tries to snipe a DDG, or use #43 + #44 MLR to auto-kill Dalian #105 / Nanning #162 (3 VP each).',
      'Activate #27 Defensive EW and #28 Offensive EW so your DDGs and fighters trade at overwhelming odds.',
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
    winRate: 87.5,
    avgVpFor: 27.4,
    avgVpAgainst: 15.6,
    cyberWinRate: 12.5,
    squadrons: [5, 8, 3, 9],
    enablers: [22, 15, 14, 23, 34, 18],
    ato2Squadrons: [7, 6],
    ato2Enablers: [27, 28, 24, 39],
    ato2Summary:
      'All three Multi-Use Cyber cards (#22, #23, plus #15 if unspent) return for ATO 2, letting you close Cyber 3 → 4 immediately or dominate air combat with #27/#28.',
    ato2Playbook: [
      'Squadron Backfill: Add #7 B-52 or #6 F-15C if any ATO 1 squadron fell.',
      'Immediate Cyber 4 Check: Fire reusable #22 Cyber Infiltration (MU) on Turn 1 of ATO 2 — at Cyber 3, rolling a 4 wins the Campaign on the spot.',
      'Attrition Fallback: If Cyber stalls, #27 Defensive EW + #28 Offensive EW + #24 Offensive Cyber + #39 Resilient Bases close out on VP.',
    ],
    summary:
      'Achieves instant Cyber Rate 4 campaign victories over 5× more often than standard decks (12.5%), and even when Cyber caps at 3, cashes out with a 6-token #34 Joint Offensive Cyber board wipe.',
    initiativeTip:
      'Winning ATO 1 Initiative is huge here because the winner immediately gets a free Cyber roll (1 → 2 on 2+). Keep #22, #15, and #18 in hand; never bid more than 1 non-cyber card.',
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
    winRate: 84.2,
    avgVpFor: 35.0,
    avgVpAgainst: 22.0,
    cyberWinRate: 1.7,
    squadrons: [2, 7, 5, 8],
    enablers: [41, 42, 13, 28, 29, 32],
    ato2Squadrons: [9, 10],
    ato2Enablers: [27, 38, 39, 34, 19],
    ato2Summary:
      'Even if one B-52 squadron was destroyed or went Winchester in ATO 1, swap in #9 F-15E / #10 F-16C and pivot to #27 Defensive EW + #34 Joint Offensive Cyber + #38/#39.',
    ato2Playbook: [
      'Squadron Backfill: Bring in #9 F-15E and #10 F-16C (both 4× relaunchable multi-role fighters with 2+ surface capability).',
      'Protect Surviving Bombers: Play #27 Defensive EW and #38/#39 to keep your Standoff bombers and Airbase intact.',
      'Finish on VP: Unleash #34 Joint Offensive Cyber and #19 Improved Munitions to sweep PRC defenders.',
    ],
    summary:
      'Fields both US B-52 Bomb Squadrons (#2 & #7) from Standoff alongside #41 HIMARS, #42 Tomahawk Strike, and #13 Forward Observers. Because bombers cannot relaunch once Winchester, #13 Forward Observers is essential to guarantee a clean no-Winchester hit!',
    initiativeTip:
      'Going first in ATO 1 lets you hit an unactivated PRC squadron (4 fighters wiped + 2 squadron VP = 6 VP per 2-damage hit) before PRC activates its brigades.',
    playbook: [
      'Deploy #2 and #7 (B-52s) in Standoff (Band 0): Range 6 reaches PRC Base (Band 6) without entering PRC fighter range.',
      'ALWAYS pair your first B-52 surface strike with #13 Forward Observers for a guaranteed auto-hit that prevents the B-52 from going Winchester!',
      'Use #29 Air Launched Decoy to cancel PRC Long-Range ADA Missile Defense on your second B-52 strike, and fire #41 HIMARS + #42 Tomahawk Strike under #28 Offensive EW Advantage.',
      'Hold #32 Counter Space to cancel PRC #90 Space-Based EW so your bombers stay at full Advantage.',
    ],
    bestAgainst: 'PRC Kill Chain & Three Dominances decks that rely on unactivated fighter brigades',
    watchOutFor: 'Bombers cannot relaunch after going Winchester — preserve B-52 ammo with #13 and #28.',
  },
  {
    id: 'us-stealth-air-supremacy',
    name: '5th-Gen Air Superiority & ISR',
    side: 'US',
    archetype: 'Multi-Role Fighter Swarm (Zero Bombers)',
    tier: 'A-Tier',
    winRate: 79.2,
    avgVpFor: 31.9,
    avgVpAgainst: 21.2,
    cyberWinRate: 0.0,
    squadrons: [5, 8, 6, 10],
    enablers: [19, 28, 27, 31, 12, 30],
    ato2Squadrons: [9, 4],
    ato2Enablers: [34, 24, 29, 39, 17],
    ato2Summary:
      '#31 Space Reconnaissance (MU) returns automatically for ATO 2; pair it with #34/#24 Offensive Cyber wipes and #17 Quick-Turn Mobility recovery.',
    ato2Playbook: [
      'Squadron Backfill: Bring in #9 F-15E (dual-role) or #4 AEW (+2 sensor bonus, 2× acquire attempts).',
      'Retained ISR: #31 Space Reconnaissance (MU) flips PRC’s fresh ATO 2 brigades immediately.',
      'Cyber & Recovery: Add #34 Joint Offensive Cyber + #24 Offensive Cyber to erase PRC ADA/fighters, #39 Resilient Bases, and #17 Quick-Turn Mobility.',
    ],
    summary:
      'Built around the updated Monte Carlo’s top-ranked fighter squadrons (#8 F-35A at 64.8% WR, #5 F-22, #10 F-16C, #6 F-15C) with zero bombers — every airframe is a fighter that can relaunch when Winchester and trades at overwhelming Advantage.',
    initiativeTip:
      'Bid 0 cards; #31 Space Recon (MU) returns in ATO 2 to keep revealing concealed PRC brigades.',
    playbook: [
      'Play #19 Improved Munitions and #28 Offensive EW so every US fighter rolls Air-to-Air at Advantage (2+ hits ~94% of the time and preserves ammo!).',
      'Use #31 Space Reconnaissance (MU) to reveal PRC’s hidden brigades, then sweep them with #8 F-35A and #5 F-22.',
      'Deploy #30 EC-130 Compass Call in the contested middle band (Band 2–3) to force Disadvantage on PRC fighters alongside #27 Defensive EW.',
      'Keep #12 Personnel Recovery in reserve to bounce any destroyed F-35A or F-22 back onto Band 1 face-down.',
    ],
    bestAgainst: 'PRC fighter-heavy & carrier air-wing decks',
    watchOutFor: 'Heavy PRC base-bombardment decks — bring #39 Resilient Bases and #34 Joint Offensive Cyber in ATO 2.',
  },

  // ======================== PRC DECKS ========================
  {
    id: 'prc-missile-sof',
    name: 'Rocket Force & SOF Saturation',
    side: 'PRC',
    archetype: 'Unblockable Base Bombardment + A2/AD Lock',
    tier: 'S-Tier',
    winRate: 88.3,
    avgVpFor: 38.9,
    avgVpAgainst: 26.4,
    cyberWinRate: 0.0,
    squadrons: [59, 61, 62, 63],
    enablers: [75, 76, 78, 95, 96, 65],
    ato2Squadrons: [60, 64],
    ato2Enablers: [90, 81, 85, 71, 67, 89],
    ato2Summary:
      'Since all 6 ATO 1 enablers are 1U, ATO 2 pivots from base bombardment into an EW + air/naval denial fortress (#90, #81, #85, #71, #67, #89) to protect your ATO 1 VP lead.',
    ato2Playbook: [
      'Squadron Backfill: If any ATO 1 brigade fell, add #60 J-10 or #64 JH-7 (relaunchable dual-role fighters).',
      'Turn 1–2 Lock Down: Play #90 Space-Based EW on Turn 1 so desperate US ATO 2 attacks roll at Disadvantage, then surge 4× extra fighters via #85 Shandong J-15 on Turn 2.',
      'Punish US Pivots: Use #81 Offensive Cyber to delete US stealth/bombers, #71 Badger Surge for H-6K Advantage, #67 Reserves to regenerate a brigade, and #89 Sub Strike to sink US DDGs.',
    ],
    summary:
      '#1 PRC tournament deck (88.3% vs the US field — more than double PRC’s 43.4% random baseline!). Rains five missile/SOF strikes onto US squadrons on the runway while #65 A2/AD cancels US Red Horse / Resilient Bases.',
    initiativeTip:
      'Bid 0 cards — every single strike card converts directly into destroyed US squadrons (each 2-damage kill on an unactivated F-35A/F-22 squadron scores 6 VP and denies 4 stealth fighters!).',
    playbook: [
      'Turn 1–3: Fire unblockable #78 Hypersonic Missile, #95 Sea Dragons Strike, and #96 PLANMC Raid immediately (all three bypass US Missile Defense!) and concentrate damage in pairs of 2 on unactivated US squadrons.',
      'Follow up with #75 Ballistic Missile Strike and #76 LACM, plus deploy #61 (H-6K Bomber) in Standoff (Band 6, Range 6 exploding surface strikes).',
      'CRITICAL: Hold #65 Anti-Access/Area Denial in reserve so the moment US plays #38 Red Horse Squadron or #39 Resilient Bases, you cancel it and force the squadron destruction through!',
      'Deploy #59 Long-Range ADA at PRC Base (Range 3 Missile Defense covering Bands 3–6). In ATO 2, pivot into #90 Space-Based EW, #81 Offensive Cyber, and #85 Shandong J-15s.',
    ],
    bestAgainst: 'US Global Strike, US Cyber Blitzkrieg, US Spectrum & Cyber',
    watchOutFor: 'US Resilient ACE carrying double base shields (#38 + #39) plus #11 AC-130 SOF cancel.',
  },
  {
    id: 'prc-a2ad-bastion',
    name: 'Integrated A2/AD & Space Denial',
    side: 'PRC',
    archetype: 'Disadvantage Web + Counter-Stealth Cyber',
    tier: 'S-Tier',
    winRate: 86.7,
    avgVpFor: 34.1,
    avgVpAgainst: 22.8,
    cyberWinRate: 0.0,
    squadrons: [59, 61, 62, 60],
    enablers: [90, 81, 75, 78, 96, 92],
    ato2Squadrons: [63, 56],
    ato2Enablers: [85, 95, 76, 67, 89, 91],
    ato2Summary:
      'Reloads with #85 Shandong J-15s, fresh base strikes (#95 Sea Dragons + #76 LACM), #67 Reserves, and #89 Sub Strike — plus #91 if you want to recycle a PLASSF card.',
    ato2Playbook: [
      'Squadron Backfill: Add #63 J-16 (dual-role) or #56 Mid-Range ADA if #59 was destroyed.',
      'ATO 2 Air Surge: Deploy #85 Shandong J-15 Squadron (4× extra fighters) alongside #67 Reserves to outlast US fighter attrition.',
      'Close Out Base Damage: Fire #95 Sea Dragons Strike (unblockable SOF) and #76 LACM at any remaining US Airbase/Squadron boxes.',
    ],
    summary:
      'Combines #90 Space-Based EW (all US attacks at Disadvantage all ATO) + #59 Long-Range ADA + #92 Counter Space with #81 Offensive Cyber to delete US stealth aircraft without needing acquisition.',
    initiativeTip:
      'Bid 0 cards. Play #90 Space-Based EW on Turn 1 so every US fighter, bomber, and missile attack rolls 2D4-pick-lowest for the entire ATO.',
    playbook: [
      'Open with #90 Space-Based EW and protect your orbital advantage with #92 Counter Space (cancelling US #31 Space Recon or #35 Space-Based EW).',
      'Anchor Bands 3–6 with #59 Long-Range ADA, deploy #61 H-6K in Standoff, and hammer US Airbase/Squadrons with #75, #78, and #96.',
      'Use #81 Offensive Cyber Operations to bypass AV 4 stealth and destroy US F-35A / B-52 / F-22 tokens directly.',
      'ATO 2: Bring in #85 Shandong J-15s + #95 Sea Dragons + #76 LACM + #67 Reserves.',
    ],
    bestAgainst: 'US Maritime IADS, US Cyber Blitzkrieg, US Global Strike',
    watchOutFor: 'US #32 Counter Space — bait #32 before committing your most critical space card if revealed by Intel.',
  },
  {
    id: 'prc-fighter-surge',
    name: 'Multi-Role Fighter Surge & Reserves',
    side: 'PRC',
    archetype: 'Zero-Bomber 16-Fighter Attrition Wave',
    tier: 'A-Tier',
    winRate: 75.8,
    avgVpFor: 31.0,
    avgVpAgainst: 20.8,
    cyberWinRate: 0.0,
    squadrons: [59, 60, 63, 62],
    enablers: [85, 67, 74, 69, 90, 81],
    ato2Squadrons: [64, 61],
    ato2Enablers: [75, 78, 76, 89, 95],
    ato2Summary:
      'After burning your fighter-surge enablers in ATO 1, ATO 2 pivots into unstoppable missile & SOF finishers (#78 Hypersonic, #95 Sea Dragons, #75 Ballistic, #76 LACM) plus #89.',
    ato2Playbook: [
      'Squadron Backfill: Bring in #64 JH-7 or #61 H-6K Standoff bomber to replace any destroyed ATO 1 brigade.',
      'ATO 2 Bombardment Pivot: Fire #78 Hypersonic Missile and #95 Sea Dragons Strike (both unblockable) plus #75/#76 to finish off weakened US squadrons.',
      'Naval Coverage: Hold #89 Diesel-Submarine Strike to auto-kill any US DDG deployed in ATO 2.',
    ],
    summary:
      'Built directly from the updated Monte Carlo’s top PRC cards (#59 Long-Range ADA, #60 J-10, #63 J-16, #62 J-20B, plus #85 Shandong J-15 — the #1 PRC enabler at 50.8% WR!). Floods the sky with 16 relaunchable fighters under #90 Space-Based EW.',
    initiativeTip:
      'Bid 0 cards; #85 deploys 4× J-15s as an Enabler action on the same turn you activate a fighter brigade — putting 8 fighters on the board in one turn!',
    playbook: [
      'Open with #90 Space-Based EW, then drop #85 Shandong J-15 Squadron into Band 4 while activating #62 (J-20B) or #60 (J-10) in Band 5.',
      'Play #74 Munitions Upgrade on #62 (J-20B) so its 2+ air-to-air missiles reach across 4 bands, paired with #69 Elite Pilots (Advantage).',
      'Use #81 Offensive Cyber Operations to delete US stealth fighters or B-52s without needing acquisition.',
      'Keep #67 Reserves ready to fully regenerate any fighter brigade that loses its last token — and remember every fighter can relaunch if Winchester (unlike bombers!).',
    ],
    bestAgainst: 'US 5th-Gen Air Superiority, US Maritime Bastion',
    watchOutFor: 'US #28 Offensive EW + #34 Joint Offensive Cyber — trade aggressively with your 16-fighter depth.',
  },
  {
    id: 'prc-three-dominances',
    name: 'PLASSF Three Dominances (Cyber Loop)',
    side: 'PRC',
    archetype: 'Cyber Rate 4 Race + PLASSF Reconstitution',
    tier: 'A-Tier',
    winRate: 70.8,
    avgVpFor: 23.7,
    avgVpAgainst: 18.6,
    cyberWinRate: 8.3,
    squadrons: [59, 62, 63, 61],
    enablers: [80, 97, 82, 81, 98, 91],
    ato2Squadrons: [60, 58],
    ato2Enablers: [90, 83, 75, 78],
    ato2Summary:
      '#80, #97, #82 (all MU) AND your #91-reconstituted #81 Offensive Cyber all return together for ATO 2, backed by #90 Space-Based EW and #78 Hypersonic.',
    ato2Playbook: [
      'Squadron Backfill: Add #60 J-10 or #58 AEW Regiment if a brigade fell in ATO 1.',
      'Cyber 4 Push: Immediately fire reusable #80 Cyber Infiltration (MU) + #97 SOF Cyber (MU) to threaten an instant Cyber-4 win in ATO 2.',
      'Reconstituted Punch: Replay #81 Offensive Cyber (returned via #91 in ATO 1!) alongside #90 Space-Based EW and #78 Hypersonic Missile.',
    ],
    summary:
      'PRC’s premier Cyber-victory engine (8.3% instant Cyber-4 campaign wins). Combines two reusable Multi-Use cyber climbers (#80 & #97) with #82 cyber cancel/degrade and #91 Constellation Reconstitution to replay #81 Offensive Cyber across both ATOs.',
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
    id: 'prc-carrier-maritime',
    name: 'Carrier Task Group & Sea Denial',
    side: 'PRC',
    archetype: 'Shandong J-15 Surge + Naval A2/AD',
    tier: 'A-Tier',
    winRate: 69.2,
    avgVpFor: 32.2,
    avgVpAgainst: 25.3,
    cyberWinRate: 0.0,
    squadrons: [59, 61, 62, 63],
    enablers: [85, 86, 89, 77, 90, 75],
    ato2Squadrons: [60, 58],
    ato2Enablers: [78, 67, 74, 87, 69, 79],
    ato2Summary:
      'Brings in the second warship #87 Nanning #162, #78 Hypersonic Missile, and Range-4 #74 Munitions Upgrade + #67 Reserves to maintain sea and air control.',
    ato2Playbook: [
      'Squadron Backfill: Swap in #60 J-10 or #58 AEW Regiment if needed.',
      'Second Naval Anchor: Deploy #87 Nanning #162 into Band 3–4 (fresh Range-3 MD + 4 air salvos) and upgrade your fighters to Range 4 with #74 Munitions Upgrade.',
      'Finish Strong: Pair #78 Hypersonic (unblockable) + #79 Decoy Warheads + #67 Reserves + #69 Elite Pilots.',
    ],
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
    id: 'prc-kill-chain',
    name: 'Counter-Stealth Kill Chain & Reserves',
    side: 'PRC',
    archetype: 'Multi-Domain ISR + Range-4 BVR Air Superiority',
    tier: 'A-Tier',
    winRate: 65.0,
    avgVpFor: 24.1,
    avgVpAgainst: 20.8,
    cyberWinRate: 0.0,
    squadrons: [59, 58, 62, 63],
    enablers: [70, 94, 74, 69, 67, 85],
    ato2Squadrons: [60, 64],
    ato2Enablers: [72, 73, 90, 79, 81],
    ato2Summary:
      '#94 Space Reconnaissance (MU) returns automatically for ATO 2; combine it with #90 Space-Based EW, #81 Offensive Cyber, and #72/#73 to finish stealth cleanup.',
    ato2Playbook: [
      'Squadron Backfill: Add #60 J-10 or #64 JH-7 to replace any lost ATO 1 unit.',
      'Retained Recon: Fire #94 Space Reconnaissance (MU) + #73 SOF Recon + #72 Special Mission Aircraft to keep every US fighter revealed.',
      'Spectrum Shift: Lock US at Disadvantage with #90 Space-Based EW, cancel US Missile Defense with #79 Decoy Warheads, and delete survivors with #81 Offensive Cyber.',
    ],
    summary:
      'Pure air-combat superiority doctrine built to crack US AV-4 stealth (#5 F-22 & #8 F-35A). Uses #70 Ground-Based Radar, #94 Space Recon (MU), and #58 AEW (+2 acquire bonus) to flip every US fighter face-up, then snipes them from 4 bands away with #74 Munitions Upgrade.',
    initiativeTip:
      'Let US deploy fighters first so your #70 and #94 D4 mass-acquisition rolls reveal up to 4 stealth fighters in a single card play.',
    playbook: [
      'Play #74 Munitions Upgrade on #62 (J-20B) or #63 (J-16) so its fighters shoot Air-to-Air across 4 range bands (reaching Band 1 from Band 5!).',
      'Wait for US to deploy F-35As/F-22s, then fire #70 Ground-Based Radar or #94 Space Reconnaissance (MU) to auto-acquire D4 stealth tokens without rolling against AV 4.',
      'Pair #69 Elite Pilots (Advantage) with a Range-4 J-20B shot to snipe US F-35A/F-22/AEW from safety, and surge 4× extra fighters with #85 Shandong J-15.',
      'Keep #67 Reserves in hand: when a PRC fighter brigade loses its 4 tokens, #67 regenerates the entire brigade fresh at base!',
    ],
    bestAgainst: 'Fighter-heavy US decks relying on AV 4 stealth concealment',
    watchOutFor: 'US #28 Offensive EW + #34 Joint Offensive Cyber — add #90 Space-Based EW and #81 Offensive Cyber in ATO 2.',
  },
];

// Top card rankings from the updated 3,000-campaign random-deck Monte Carlo (with Annex D & Bomber Winchester)
export const CARD_SIMULATION_HIGHLIGHTS: CardSimulationRank[] = [
  // US Squadrons
  { id: 8, side: 'US', kind: 'Squadron', winRate: 64.8, vpMargin: 6.16, cyberWinRate: 1.5, roleNote: '#1 US Squadron; AV 4 stealth + dual 2+ air/surface + relaunchable' },
  { id: 9, side: 'US', kind: 'Squadron', winRate: 61.2, vpMargin: 4.57, cyberWinRate: 2.3, roleNote: '4× F-15E dual-role 2+ air / 2+ surface + relaunchable' },
  { id: 5, side: 'US', kind: 'Squadron', winRate: 59.5, vpMargin: 3.74, cyberWinRate: 2.0, roleNote: 'AV 4 stealth + +1 sensor bonus + 2+ air hit + relaunchable' },
  { id: 10, side: 'US', kind: 'Squadron', winRate: 58.6, vpMargin: 3.82, cyberWinRate: 1.7, roleNote: '4× F-16C multi-role fighters (2+ surface) + relaunchable' },
  { id: 7, side: 'US', kind: 'Squadron', winRate: 57.0, vpMargin: 3.33, cyberWinRate: 2.4, roleNote: 'Range 6 Standoff exploding D4 (cannot relaunch if Winchester)' },
  // US Top Enablers
  { id: 34, side: 'US', kind: 'Enabler', winRate: 66.9, vpMargin: 7.21, cyberWinRate: 1.9, roleNote: '#1 US card overall; removes 2× Cyber Rate PRC tokens' },
  { id: 28, side: 'US', kind: 'Enabler', winRate: 64.7, vpMargin: 6.43, cyberWinRate: 1.5, roleNote: 'All US attacks roll at Advantage all ATO (preserves ammo!)' },
  { id: 27, side: 'US', kind: 'Enabler', winRate: 64.0, vpMargin: 5.91, cyberWinRate: 2.5, roleNote: 'All PRC attacks roll at Disadvantage all ATO' },
  { id: 42, side: 'US', kind: 'Enabler', winRate: 63.1, vpMargin: 5.47, cyberWinRate: 1.8, roleNote: 'Spawns DDG 115 + 2+ D4 strike on PRC base/squadrons' },
  { id: 19, side: 'US', kind: 'Enabler', winRate: 60.9, vpMargin: 4.49, cyberWinRate: 1.6, roleNote: 'US air-to-air rolls at Advantage all ATO' },
  { id: 39, side: 'US', kind: 'Enabler', winRate: 59.9, vpMargin: 3.98, cyberWinRate: 1.5, roleNote: 'Cancels all damage from a PRC base/squadron strike' },
  { id: 36, side: 'US', kind: 'Enabler', winRate: 59.7, vpMargin: 3.78, cyberWinRate: 1.3, roleNote: 'Spawns 1 US ADA (infinite Missile Defense at Base)' },
  { id: 24, side: 'US', kind: 'Enabler', winRate: 59.6, vpMargin: 4.03, cyberWinRate: 1.8, roleNote: 'Removes Cyber Rate PRC tokens or forces discards' },
  // PRC Squadrons
  { id: 59, side: 'PRC', kind: 'Squadron', winRate: 47.3, vpMargin: -2.18, cyberWinRate: 0.7, roleNote: '#1 PRC Squadron; Range 3 infinite Missile Defense + 2+ air' },
  { id: 60, side: 'PRC', kind: 'Squadron', winRate: 47.2, vpMargin: -2.05, cyberWinRate: 0.3, roleNote: '4× J-10 multi-role fighters (2+ surface) + relaunchable' },
  { id: 63, side: 'PRC', kind: 'Squadron', winRate: 47.1, vpMargin: -1.65, cyberWinRate: 0.6, roleNote: '4× J-16 dual-role 2+ air / 2+ surface + relaunchable' },
  { id: 62, side: 'PRC', kind: 'Squadron', winRate: 45.9, vpMargin: -1.96, cyberWinRate: 0.3, roleNote: '4× J-20B AV 4 stealth + +1 acquire + 2+ air + relaunchable' },
  { id: 64, side: 'PRC', kind: 'Squadron', winRate: 44.9, vpMargin: -2.11, cyberWinRate: 0.4, roleNote: '4× JH-7 fighter-bombers (2+ surface) + relaunchable' },
  // PRC Top Enablers
  { id: 85, side: 'PRC', kind: 'Enabler', winRate: 50.8, vpMargin: 0.38, cyberWinRate: 0.4, roleNote: '#1 PRC Enabler (+VP vs US!); spawns 4× J-15s in any band' },
  { id: 76, side: 'PRC', kind: 'Enabler', winRate: 50.4, vpMargin: -0.69, cyberWinRate: 0.4, roleNote: '2+ D4 strike to US base/squadrons' },
  { id: 75, side: 'PRC', kind: 'Enabler', winRate: 49.4, vpMargin: -1.07, cyberWinRate: 0.2, roleNote: '2+ D4 ballistic strike to US base/squadrons' },
  { id: 78, side: 'PRC', kind: 'Enabler', winRate: 49.0, vpMargin: -0.51, cyberWinRate: 0.2, roleNote: 'Unblockable D4 damage to US base/squadrons' },
  { id: 95, side: 'PRC', kind: 'Enabler', winRate: 47.1, vpMargin: -1.02, cyberWinRate: 0.6, roleNote: 'Unblockable D4 SOF damage to US base/squadrons' },
  { id: 67, side: 'PRC', kind: 'Enabler', winRate: 46.7, vpMargin: -1.89, cyberWinRate: 0.6, roleNote: 'Regenerates a PRC fighter brigade after losing all tokens' },
  { id: 90, side: 'PRC', kind: 'Enabler', winRate: 46.4, vpMargin: -0.99, cyberWinRate: 0.2, roleNote: 'All US attacks roll at Disadvantage all ATO' },
  { id: 80, side: 'PRC', kind: 'Enabler', winRate: 44.1, vpMargin: -3.00, cyberWinRate: 2.5, roleNote: '#1 PRC Cyber-win enabler (2.5%, MU reusable both ATOs)' },
];
