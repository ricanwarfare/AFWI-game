import { officialCards as cards, units, automatedCards, type Side, type UnitSpec } from './official-data';
import { STRATEGY_DECKS, buildLegalDeckFromPreset } from './strategy-decks';

export type Squadron = { card: number; side: Side; location: 'base' | 'contingency'; damage: number; activated: boolean; recovered?: boolean };
export type Token = {
  id: string;
  unit: string;
  side: Side;
  squadron: number | null;
  band: number;
  place: 'board' | 'base' | 'standoff' | 'graveyard';
  acquired: boolean;
  airAmmo: number;
  surfaceAmmo: number;
  destroyed: boolean;
};
export type TurnUse = {
  category: 'activate' | 'mas' | null;
  move: boolean;
  acquire: boolean;
  shoot: boolean;
  enabler: boolean;
  acquireRemaining: number;
  acquirer: string | null;
};
export type RollRecord = {
  id: string;
  ato: 1 | 2;
  turn: number;
  side: Side;
  kind: 'Initiative' | 'Cyber' | 'Intel' | 'Contingency' | 'Relaunch' | 'Enabler' | 'Acquire' | 'Shoot' | 'Damage';
  actor: string;
  target?: string;
  dice: number[];
  mode: 'Normal' | 'Advantage' | 'Disadvantage';
  picked: number;
  bonus: number;
  total: number;
  threshold: number | null;
  comparison: string;
  checks: string[];
  success: boolean | null;
  outcome: string;
};

export type PendingAttack = {
  kind: 'token-shoot' | 'enabler-strike';
  attackerSide: Side;
  defenderSide: Side;
  token?: string;
  enablerCard?: number;
  fromBand: number;
  target: string;
  weapon: 'air' | 'surface';
  advantage?: boolean;
  disadvantage?: boolean;
  autoHit?: boolean;
  declaredDefense?: string | null;
  defenseCancelled?: boolean;
};

export type PendingRemove = {
  side: Side;
  cardId: number;
  remaining: number;
  uasOnly?: boolean;
  shipOnly?: boolean;
};

export type PendingDiscard = {
  victimSide: Side;
  cardId: number;
  remaining: number;
};

export type PendingReaction = {
  kind: 'cancel_hit_or_recover' | 'reserves';
  side: Side;
  options: number[];
  lostTokenId?: string;
  squadronCard?: number;
  attackerTokenId?: string;
  pendingSiteDamage?: { side: Side; location: 'base' | 'contingency'; amount: number; card?: number; airbaseOnly?: boolean; sof?: boolean };
};

export type EnablerOptions = {
  targets?: string[];
  band?: number;
  squadron?: number;
  cardId?: number;
  location?: 'base' | 'contingency';
  choice?: 'acquire' | 'advantage' | 'remove' | 'discard' | 'attack' | 'cancel' | 'cancel_hit' | 'cancel_md' | 'degrade';
  skipCancelWindow?: boolean;
  skipDefensePrompt?: boolean;
  defense?: string;
};

export type PendingCardCancel = {
  cardId: number;
  side: Side;
  opts: EnablerOptions;
  cancellerSide: Side;
  cancelCards: number[];
  isTurnEnabler: boolean;
};

export type InfantryMarker = { location: 'base' | 'contingency'; damage: number };

export type CpuDifficulty = 'easy' | 'medium' | 'hard';

export type OfficialState = {
  version: 2;
  human: Side;
  cpu: boolean;
  watch?: boolean;
  cpuDifficulty?: CpuDifficulty;
  cpuDeckId?: Partial<Record<Side, string>>;
  paused: boolean;
  mode: 'Practice' | 'Competition';
  phase: 'setup' | 'initiative' | 'intel' | 'play' | 'score' | 'finished';
  ato: 1 | 2;
  turn: number;
  active: Side;
  first: Side;
  initiative: Side | null;
  intel: Record<Side, boolean>;
  intelSeen: Record<Side, number[]>;
  cyber: Record<Side, number>;
  scores: Record<Side, number>;
  atoScores: Record<Side, number[]>;
  scoreAdjustments: Record<Side, number>;
  decksByATO: Record<string, number[]>;
  decks: Record<Side, number[]>;
  squadrons: Squadron[];
  tokens: Token[];
  effects: number[];
  spent: number[];
  used: number[];
  discarded: number[];
  destroyedSquadrons: number[];
  losses: Record<string, number>;
  squadronLosses?: Record<number, number>;
  baseDamage: Record<Side, number>;
  infantry: InfantryMarker[];
  crewChiefSquadron: number | null;
  munitionsUpgradeSquadron: number | null;
  pendingAcquire: { side: Side; remaining: number } | null;
  pending: {
    side: Side;
    location: 'base' | 'contingency';
    amount: number;
    card?: number;
    airbaseOnly?: boolean;
    sof?: boolean;
  } | null;
  pendingAttack: PendingAttack | null;
  pendingRemove: PendingRemove | null;
  pendingDiscard: PendingDiscard | null;
  pendingReaction: PendingReaction | null;
  pendingCardCancel: PendingCardCancel | null;
  use: TurnUse;
  passes: number;
  history: string[];
  rolls: RollRecord[];
  winner: Side | 'Draw' | null;
  reason: string;
  clock: { atoDeadline: number | null; turnDeadline: number | null; expired: boolean; finalSide: Side | null };
  notes: string;
  title: string;
};

export const other = (s: Side): Side => (s === 'US' ? 'PRC' : 'US');
export const spec = (t: Token): UnitSpec => units.find(u => u.id === t.unit)!;
export const card = (id: number) => cards.find(c => c.id === id)!;

const blankTurn = (): TurnUse => ({
  category: null,
  move: false,
  acquire: false,
  shoot: false,
  enabler: false,
  acquireRemaining: 0,
  acquirer: null,
});

const d4 = (random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296) => Math.floor(random() * 4) + 1;

function dice(adv: boolean, dis: boolean, random?: () => number) {
  const a = d4(random);
  if (adv === dis) return { value: a, dice: [a], mode: 'Normal' as const, text: String(a) };
  const b = d4(random);
  return {
    value: adv ? Math.max(a, b) : Math.min(a, b),
    dice: [a, b],
    mode: (adv ? 'Advantage' : 'Disadvantage') as 'Advantage' | 'Disadvantage',
    text: `[${a}, ${b}] ${adv ? 'advantage' : 'disadvantage'}`,
  };
}

function log(s: OfficialState, text: string) {
  s.history.push(`ATO ${s.ato} / Turn ${s.turn} · ${text}`);
}

function recordRoll(s: OfficialState, entry: Omit<RollRecord, 'id' | 'ato' | 'turn'>) {
  s.rolls = [
    ...(s.rolls || []).slice(-19),
    {
      ...entry,
      id: `r-${s.ato}-${s.turn}-${s.history.length}-${(s.rolls || []).length}`,
      ato: s.ato,
      turn: s.turn,
    },
  ];
}

export function hasBlockingWindow(s: OfficialState): boolean {
  return !!(
    s.pending ||
    s.pendingAcquire ||
    s.pendingAttack ||
    s.pendingRemove ||
    s.pendingDiscard ||
    s.pendingReaction ||
    s.pendingCardCancel
  );
}

// Card metadata helpers for exact cancel / generation / PLASSF rules
export const ENABLER_SPAWN_UNIT: Record<number, { unitId: string; anyBand: boolean }> = {
  30: { unitId: 'US:EC-130', anyBand: true },
  36: { unitId: 'US:ADA', anyBand: false },
  37: { unitId: 'US:DDG 81', anyBand: true },
  42: { unitId: 'US:DDG 115', anyBand: true },
  85: { unitId: 'PRC:J-15', anyBand: true },
  86: { unitId: 'PRC:Dalian #105', anyBand: true },
  87: { unitId: 'PRC:Nanning #162', anyBand: true },
  88: { unitId: 'PRC:Missile Boat Flotilla', anyBand: true },
};

export const PURE_RESPONSE_CARDS = new Set([11, 12, 17, 29, 32, 38, 39, 65, 67, 68, 79, 92, 93]);
export const PLASSF_CARDS = new Set([80, 81, 82, 83, 84, 90, 91, 92, 93, 94, 97]);
const PRC_SOF_CARDS = new Set([73, 95, 96, 97, 98]);
const US_CYBER_CARDS = new Set([21, 22, 23, 24, 25, 33, 34]);
const PRC_CYBER_CARDS = new Set([80, 81, 82, 83, 84]);
const US_SPACE_CARDS = new Set([31, 32, 35]);
const PRC_SPACE_CARDS = new Set([90, 91, 92, 93, 94]);
const US_MOBILITY_MAINT_CARDS = new Set([12, 16, 17, 18, 20, 38, 39]);

export function cardAvailableInHand(s: OfficialState, side: Side, id: number): boolean {
  return s.decks[side].includes(id) && !s.used.includes(id) && !s.spent.includes(id) && !s.discarded.includes(id);
}

function markCardUsed(s: OfficialState, id: number) {
  if (!s.used.includes(id)) s.used.push(id);
  if (card(id).use.includes('1U') && !s.spent.includes(id)) s.spent.push(id);
}

export function matchingCancelCards(s: OfficialState, playedId: number, playedSide: Side): number[] {
  const opp = other(playedSide);
  const candidates: number[] = [];
  if (playedSide === 'PRC' && PRC_SOF_CARDS.has(playedId)) candidates.push(11);
  if (playedSide === 'PRC' && PRC_CYBER_CARDS.has(playedId)) candidates.push(23);
  if (playedSide === 'US' && US_CYBER_CARDS.has(playedId)) candidates.push(82);
  if (playedSide === 'PRC' && PRC_SPACE_CARDS.has(playedId)) candidates.push(32);
  if (playedSide === 'US' && US_SPACE_CARDS.has(playedId)) candidates.push(92, 93);
  if (playedSide === 'US' && US_MOBILITY_MAINT_CARDS.has(playedId)) candidates.push(65);
  if (playedId === 43) candidates.push(89);
  if (playedId === 89) candidates.push(43);
  return candidates.filter(cid => cardAvailableInHand(s, opp, cid));
}

export function assignCpuStrategyDecks(
  s: OfficialState,
  random: () => number = Math.random,
): OfficialState {
  const n = structuredClone(s);
  const cpuSides: Side[] = n.watch ? ['US', 'PRC'] : n.cpu ? [other(n.human)] : [];
  if (!cpuSides.length) return n;
  const diff: CpuDifficulty = n.cpuDifficulty || 'hard';
  n.cpuDeckId = { ...(n.cpuDeckId || {}) };
  for (const side of cpuSides) {
    const allSide = STRATEGY_DECKS.filter(d => d.side === side);
    const sTier = allSide.filter(d => d.tier === 'S-Tier');
    const aTier = allSide.filter(d => d.tier === 'A-Tier');
    const pool =
      diff === 'hard'
        ? sTier.length ? sTier : allSide
        : diff === 'easy'
          ? aTier.length ? aTier : allSide
          : allSide;
    const chosen = pool[Math.floor(random() * pool.length) % pool.length];
    if (chosen) {
      n.cpuDeckId[side] = chosen.id;
      n.decks[side] = buildLegalDeckFromPreset(chosen, n.spent, n.destroyedSquadrons);
    }
  }
  return n;
}

export function officialInitial(
  human: Side = 'US',
  cpu = true,
  mode: 'Practice' | 'Competition' = 'Practice',
  watch = false,
  cpuDifficulty: CpuDifficulty = 'hard',
): OfficialState {
  return {
    version: 2,
    human,
    cpu,
    watch,
    cpuDifficulty,
    paused: false,
    mode,
    phase: 'setup',
    ato: 1,
    turn: 1,
    active: 'US',
    first: 'US',
    initiative: null,
    intel: { US: false, PRC: false },
    intelSeen: { US: [], PRC: [] },
    cyber: { US: 1, PRC: 1 },
    scores: { US: 0, PRC: 0 },
    atoScores: { US: [], PRC: [] },
    scoreAdjustments: { US: 0, PRC: 0 },
    decksByATO: {},
    decks: {
      US: [5, 6, 8, 9, 19, 21, 22, 26, 27, 28],
      PRC: [60, 62, 63, 64, 70, 71, 73, 80, 83, 90],
    },
    squadrons: [],
    tokens: [],
    effects: [],
    spent: [],
    used: [],
    discarded: [],
    destroyedSquadrons: [],
    losses: {},
    squadronLosses: {},
    baseDamage: { US: 0, PRC: 0 },
    infantry: [],
    crewChiefSquadron: null,
    munitionsUpgradeSquadron: null,
    pendingAcquire: null,
    pending: null,
    pendingAttack: null,
    pendingRemove: null,
    pendingDiscard: null,
    pendingReaction: null,
    pendingCardCancel: null,
    use: blankTurn(),
    passes: 0,
    history: [
      'Source-backed SOS rules mode. All 68 enabler cards and declared-attack missile defense are automated.',
    ],
    rolls: [],
    winner: null,
    reason: '',
    clock: { atoDeadline: null, turnDeadline: null, expired: false, finalSide: null },
    notes: '',
    title: 'SOS tabletop campaign',
  };
}

export function deckErrors(s: OfficialState, side: Side) {
  const d = s.decks[side],
    e: string[] = [];
  if (new Set(d).size !== d.length) e.push('Duplicate cards');
  if (d.some(id => !cards.some(c => c.id === id && c.faction === side && ['Squadron', 'Enabler'].includes(c.kind))))
    e.push('Wrong faction or card type');
  const sq = d.filter(id => card(id)?.kind === 'Squadron').length,
    en = d.filter(id => card(id)?.kind === 'Enabler').length;
  if (sq < 3 || sq > 4) e.push('Select 3–4 squadrons');
  if (en > 6) e.push('Select at most 6 enablers');
  if (d.some(id => s.spent.includes(id) || s.destroyedSquadrons.includes(id) || (card(id)?.kind === 'Squadron' && squadronAvailableTokens(s, id) <= 0)))
    e.push('Destroyed squadron, depleted squadron (0 aircraft left), or spent single-use card selected');
  return e;
}

export function prepareOfficial(s: OfficialState): OfficialState {
  const n = structuredClone(s);
  if (n.phase !== 'setup') return n;
  const e = [...deckErrors(n, 'US'), ...deckErrors(n, 'PRC')];
  if (e.length) throw Error(e.join('; '));
  for (const side of ['US', 'PRC'] as const) {
    n.decksByATO[`${side}-${n.ato}`] = [...n.decks[side]];
    log(n, `${side} selected deck: ${n.decks[side].join(', ')}`);
  }
  n.squadrons = (['US', 'PRC'] as const).flatMap(side =>
    n.decks[side]
      .filter(id => card(id).kind === 'Squadron')
      .map(id => ({ card: id, side, location: 'base' as const, damage: 0, activated: false })),
  );
  n.tokens = [];
  n.effects = [];
  n.used = [];
  n.discarded = [];
  n.infantry = [];
  n.crewChiefSquadron = null;
  n.munitionsUpgradeSquadron = null;
  n.pendingAcquire = null;
  n.pending = null;
  n.pendingAttack = null;
  n.pendingRemove = null;
  n.pendingDiscard = null;
  n.pendingReaction = null;
  n.pendingCardCancel = null;
  n.baseDamage = { US: 0, PRC: 0 };
  n.use = blankTurn();
  n.passes = 0;
  n.phase = n.ato === 1 ? 'initiative' : 'intel';
  log(n, 'Decks prepared: Attrition / Standard. Squadron locations can be set before activation.');
  return n;
}

function checkCyberVictory(s: OfficialState, side: Side, sourceNote = 'Cyber rate 4') {
  if (s.cyber[side] >= 4) {
    s.cyber[side] = 4;
    s.winner = side;
    s.reason = sourceNote;
    s.phase = 'finished';
    s.clock.atoDeadline = null;
    s.clock.turnDeadline = null;
    s.pendingAcquire = null;
    s.pendingAttack = null;
    s.pendingRemove = null;
    s.pendingDiscard = null;
    s.pendingReaction = null;
    s.pendingCardCancel = null;
  }
}

function cyberRoll(s: OfficialState, side: Side, random?: () => number, source = 'Cyber roll') {
  const prev = s.cyber[side],
    threshold = [2, 3, 4, 4][prev];
  const r = d4(random);
  const ok = r >= threshold;
  if (ok) s.cyber[side] = Math.min(4, s.cyber[side] + 1);
  log(s, `${side} cyber roll ${r} vs ${threshold}+; cyber ${s.cyber[side]}`);
  recordRoll(s, {
    side,
    kind: 'Cyber',
    actor: `${side} ${source}`,
    dice: [r],
    mode: 'Normal',
    picked: r,
    bonus: 0,
    total: r,
    threshold,
    comparison: `D4 (${r}) vs Cyber Track ${threshold}+`,
    checks: [
      `Cyber Rate ${prev} → ${prev + 1} requires ${threshold}+`,
      ok ? `Cyber Rate advanced to ${s.cyber[side]}` : `Cyber Rate stays at ${prev}`,
    ],
    success: ok,
    outcome:
      s.cyber[side] === 4
        ? `${side} reached Cyber 4 — Campaign Victory!`
        : ok
          ? `Cyber advanced to ${s.cyber[side]}`
          : `Failed (${r} < ${threshold}+)`,
  });
  checkCyberVictory(s, side, 'Cyber rate 4');
}

export function initiativeRoll(s: OfficialState, bids: Record<Side, number[]>, random?: () => number): OfficialState {
  const n = structuredClone(s);
  if (n.phase !== 'initiative') return n;
  for (const side of ['US', 'PRC'] as const) {
    if (
      new Set(bids[side]).size !== bids[side].length ||
      bids[side].some(id => !n.decks[side].includes(id) || card(id).kind !== 'Enabler')
    )
      throw Error('Bid must use selected enabler cards');
    n.decks[side] = n.decks[side].filter(id => !bids[side].includes(id));
  }
  let u = 0,
    p = 0,
    uDie = 1,
    pDie = 1;
  for (let tries = 0; tries < 100; tries++) {
    uDie = d4(random);
    pDie = d4(random);
    u = uDie + bids.US.length;
    p = pDie + bids.PRC.length;
    log(n, `Initiative US ${u} / PRC ${p} (bid modifiers ${bids.US.length}/${bids.PRC.length})`);
    if (u !== p) break;
  }
  if (u === p) throw Error('Initiative tied repeatedly; roll again');
  n.initiative = u > p ? 'US' : 'PRC';
  n.first = n.initiative;
  n.active = n.initiative;
  n.intel[n.initiative] = true;
  n.phase = 'intel';
  recordRoll(n, {
    side: n.initiative,
    kind: 'Initiative',
    actor: 'Initiative Bid Roll',
    dice: [uDie, pDie],
    mode: 'Normal',
    picked: n.initiative === 'US' ? uDie : pDie,
    bonus: bids[n.initiative].length,
    total: Math.max(u, p),
    threshold: null,
    comparison: `US ${uDie}+${bids.US.length}=${u} vs PRC ${pDie}+${bids.PRC.length}=${p}`,
    checks: [
      `US sacrificed ${bids.US.length} enabler(s)`,
      `PRC sacrificed ${bids.PRC.length} enabler(s)`,
      `${n.initiative} claims Intel Advantage & Cyber roll`,
    ],
    success: true,
    outcome: `${n.initiative} won initiative (${Math.max(u, p)} vs ${Math.min(u, p)})`,
  });
  cyberRoll(n, n.initiative, random, 'Initiative Winner Cyber');
  return n;
}

export function chooseFirst(s: OfficialState, side: Side): OfficialState {
  const n = structuredClone(s);
  if (n.phase !== 'intel' || n.ato !== 1) return n;
  n.first = side;
  n.active = side;
  log(n, `${n.initiative} chose ${side} to play first`);
  return n;
}

export function playIntel(s: OfficialState, random?: () => number): OfficialState {
  const n = structuredClone(s);
  if (n.phase !== 'intel') return n;
  for (const side of ['US', 'PRC'] as const) {
    const hasAdv = n.ato === 1 && n.intel[side];
    const r = dice(hasAdv, false, random),
      hand = n.decks[other(side)].filter(id => card(id).kind === 'Enabler' && !n.discarded.includes(id));
    n.intelSeen[side] = hand.slice(0, Math.min(r.value, Math.max(0, hand.length - 1)));
    log(
      n,
      `${side} intel roll ${r.text}: ${n.intelSeen[side].length} opposing enablers revealed, at least one remains hidden`,
    );
    recordRoll(n, {
      side,
      kind: 'Intel',
      actor: `${side} Intel Roll`,
      target: `${other(side)} Enabler Hand (${hand.length} cards)`,
      dice: r.dice,
      mode: r.mode,
      picked: r.value,
      bonus: 0,
      total: r.value,
      threshold: null,
      comparison: `Rolled ${r.value} → Reveal ${n.intelSeen[side].length} card(s)`,
      checks: [
        hasAdv ? 'Intel Advantage (2D4 pick highest)' : 'Normal Intel (1D4)',
        'Guide p.12: Opponent keeps ≥1 enabler hidden',
      ],
      success: null,
      outcome: `Revealed ${n.intelSeen[side].length} ${other(side)} enabler(s)`,
    });
  }
  n.phase = 'play';
  n.clock.atoDeadline = Date.now() + (n.mode === 'Practice' ? 2700 : 2160) * 1000;
  n.clock.turnDeadline = Date.now() + (n.mode === 'Practice' ? 180 : 120) * 1000;
  return n;
}

function ammo(u: UnitSpec, kind: 'air' | 'surface') {
  return u[kind] ? (kind === 'air' ? u.airSalvos : u.surfaceSalvos) ?? (u.winchester ? 1 : 999) : 0;
}

function unitStock(u: UnitSpec) {
  return u.name === 'B-52' ? 2 : u.name === 'ADA' && u.faction === 'US' ? 2 : u.generate;
}

function availableUnitCount(s: OfficialState, u: UnitSpec) {
  const stock = unitStock(u);
  const onBoard = s.phase === 'setup' ? 0 : s.tokens.filter(t => t.unit === u.id && !t.destroyed).length;
  return Math.min(
    u.generate,
    Math.max(0, stock - (s.losses[u.id] || 0) - onBoard),
  );
}

export function squadronAvailableTokens(s: OfficialState, sqCardId: number): number {
  const c = card(sqCardId);
  if (!c || c.kind !== 'Squadron') return 0;
  if (s.destroyedSquadrons.includes(sqCardId)) return 0;
  const u = units.find(item => item.id === c.unit);
  if (!u) return 0;
  const perSqRemaining = Math.max(0, u.generate - (s.squadronLosses?.[sqCardId] || 0));
  return Math.min(perSqRemaining, availableUnitCount(s, u));
}

function makeTokens(s: OfficialState, q: Squadron, band: number, standoff: boolean, random?: () => number) {
  const u = units.find(u => u.id === card(q.card).unit)!;
  let count = squadronAvailableTokens(s, q.card);
  if (q.location === 'contingency') {
    if (s.crewChiefSquadron === q.card) {
      log(s, `#20 Flying Crew Chief: #${q.card} ${card(q.card).name} generates max ${count} aircraft at Contingency`);
    } else {
      const r = d4(random);
      count = Math.min(count, r);
      log(s, `${q.side} contingency generation D4 ${r}; generated ${count}`);
      recordRoll(s, {
        side: q.side,
        kind: 'Contingency',
        actor: `#${q.card} ${card(q.card).name}`,
        dice: [r],
        mode: 'Normal',
        picked: r,
        bonus: 0,
        total: r,
        threshold: null,
        comparison: `Contingency D4 (${r}) → ${count}/${u.generate} ${u.name}`,
        checks: [
          'Contingency Location (Guide p.6 & p.14): D4 caps generated aircraft',
          `Available stock: ${count} generated`,
        ],
        success: null,
        outcome: `Generated ${count} × ${u.name}`,
      });
    }
  }
  for (let i = 0; i < count; i++)
    s.tokens.push({
      id: `${s.ato}-${q.card}-${s.tokens.length}-${i}`,
      unit: u.id,
      side: q.side,
      squadron: q.card,
      band: u.kind === 'ground' ? (q.side === 'US' ? 0 : 6) : standoff ? (q.side === 'US' ? 0 : 6) : band,
      place: u.kind === 'ground' ? 'base' : standoff ? 'standoff' : 'board',
      acquired: false,
      airAmmo: ammo(u, 'air'),
      surfaceAmmo: ammo(u, 'surface'),
      destroyed: false,
    });
  return count;
}

export function activationError(s: OfficialState, id: number, band: number, standoff = false, relaunch = false) {
  const q = s.squadrons.find(q => q.card === id);
  if (s.phase !== 'play' || hasBlockingWindow(s) || s.use.category || !q || q.side !== s.active || q.damage >= 2)
    return 'Cannot activate this squadron now';
  const u = units.find(u => u.id === card(id).unit)!;
  if (relaunch) {
    if (
      !['F-22', 'F-35A', 'F-15C', 'F-15E', 'F-16C', 'J-20B', 'J-16', 'J-10', 'JH-7', 'J-15'].includes(u.name) ||
      !s.tokens.some(t => t.squadron === id && !t.destroyed && t.place === 'base')
    )
      return 'Only returned fighter tokens may relaunch';
    return '';
  }
  if (q.activated) return 'Already activated';
  if (squadronAvailableTokens(s, id) <= 0) return 'All aircraft in this squadron were destroyed in an earlier ATO';
  if (!standoff && u.kind !== 'ground' && (!Number.isInteger(band) || band < 1 || band > 5)) return 'Choose band 1–5';
  if (standoff && !['B-52', 'H-6K', 'AEW'].includes(u.name)) return 'No standoff capability';
  if (!standoff && u.kind === 'air' && !u.name.includes('UAS') && band !== (q.side === 'US' ? 1 : 5))
    return 'This card generates on the first band';
  return '';
}

export function activate(
  s: OfficialState,
  id: number,
  band: number,
  standoff = false,
  relaunch = false,
  random?: () => number,
): OfficialState {
  const error = activationError(s, id, band, standoff, relaunch);
  if (error) throw Error(error);
  const n = structuredClone(s),
    q = n.squadrons.find(q => q.card === id)!;
  n.use.category = 'activate';
  if (relaunch) {
    const r = d4(random);
    const tokens = n.tokens.filter(t => t.squadron === id && !t.destroyed && t.place === 'base');
    for (const t of tokens) {
      if (r === 1) destroy(n, t);
      else {
        t.place = 'board';
        t.band = t.side === 'US' ? 1 : 5;
        t.acquired = false;
        t.airAmmo = ammo(spec(t), 'air');
        t.surfaceAmmo = ammo(spec(t), 'surface');
      }
    }
    log(
      n,
      `${n.active} fighter relaunch D4 ${r}: ${r === 1 ? 'all returned tokens broken' : 'returned tokens relaunched face down'}`,
    );
    recordRoll(n, {
      side: n.active,
      kind: 'Relaunch',
      actor: `#${id} ${card(id).name}`,
      dice: [r],
      mode: 'Normal',
      picked: r,
      bonus: 0,
      total: r,
      threshold: 2,
      comparison: `D4 (${r}) vs Relaunch 2+`,
      checks: [
        `${tokens.length} returned fighter(s) at base`,
        'Guide p.17 & p.24: Roll 2+ relaunches face-down; 1 breaks all returned fighters',
      ],
      success: r >= 2,
      outcome:
        r === 1
          ? `Broken! ${tokens.length} fighter(s) destroyed`
          : `Relaunched ${tokens.length} fighter(s) to Band ${n.active === 'US' ? 1 : 5}`,
    });
  } else {
    q.activated = true;
    const beforeLen = n.tokens.length;
    const count = makeTokens(n, q, band, standoff, random);
    if (q.recovered) {
      q.recovered = false;
      const r = d4(random);
      const created = n.tokens.slice(beforeLen);
      if (r === 1) {
        for (const t of created) destroy(n, t);
      }
      log(
        n,
        `${n.active} recovered squadron #${id} ${card(id).name} reactivation D4 ${r}: ${r === 1 ? 'broken! All tokens sent to graveyard' : `${count} token(s) deployed`}`,
      );
      recordRoll(n, {
        side: n.active,
        kind: 'Relaunch',
        actor: `#${id} ${card(id).name} (Recovered)`,
        dice: [r],
        mode: 'Normal',
        picked: r,
        bonus: 0,
        total: r,
        threshold: 2,
        comparison: `D4 (${r}) vs Reactivation 2+`,
        checks: [
          'Guide Annex A p.25: Recovered squadron reactivation rolls D4',
          'Roll 2+ deploys face-down; 1 breaks all generated tokens for opponent VP',
        ],
        success: r >= 2,
        outcome: r === 1 ? `Broken! ${created.length} token(s) destroyed` : `Deployed ${count} token(s)`,
      });
    } else {
      log(n, `${n.active} activated #${id} ${card(id).name}: ${count} tokens`);
    }
  }
  n.passes = 0;
  return n;
}

export type OAction = {
  kind: 'move' | 'acquire' | 'shoot';
  token: string;
  target?: string;
  band?: number;
  standoff?: boolean;
  weapon?: 'air' | 'surface';
  defense?: string;
  advantage?: boolean;
  disadvantage?: boolean;
  skipDefensePrompt?: boolean;
};

function distance(a: Token, b: Token) {
  return Math.abs(a.band - b.band);
}

function available(s: OfficialState, t: Token | undefined) {
  return t && !t.destroyed && t.side === s.active && (t.place === 'board' || t.place === 'standoff' || (spec(t).kind === 'ground' && t.place === 'base'));
}

export function effectiveAirRange(s: OfficialState, t: Token): number {
  const u = spec(t);
  if (!u.air) return -1;
  if (t.squadron !== null && s.munitionsUpgradeSquadron === t.squadron) return Math.max(u.air.range, 4);
  return u.air.range;
}

export function actionError(s: OfficialState, a: OAction): string {
  const t = s.tokens.find(t => t.id === a.token),
    target = s.tokens.find(t => t.id === a.target);
  if (s.phase !== 'play' || hasBlockingWindow(s) || !available(s, t) || s.use.category === 'activate')
    return 'Choose an active friendly token; activation and MAS cannot share a turn';
  const u = spec(t!);
  if (a.kind === 'move') {
    if (a.standoff) a = { ...a, band: s.active === 'US' ? 0 : 6 };
    if (s.use.move) return 'One move per turn';
    if (u.move === 0) return 'This token cannot move';
    if (
      !Number.isInteger(a.band) ||
      a.band! < (a.standoff ? 0 : 1) ||
      a.band! > (a.standoff ? 6 : 5) ||
      Math.abs(t!.band - a.band!) > u.move ||
      t!.band === a.band
    )
      return 'Destination is outside movement range';
    if (a.standoff && !['B-52', 'H-6K', 'AEW'].includes(u.name)) return 'No standoff capability';
    return '';
  }
  if (a.kind === 'shoot' && (a.target?.startsWith('base:') || a.target?.startsWith('squad:'))) {
    if (s.use.shoot) return 'One shoot per turn';
    const q = a.target.startsWith('squad:') ? s.squadrons.find(q => q.card === Number(a.target!.slice(6))) : null;
    const side = q?.side || a.target.slice(5);
    if (side === s.active || !['US', 'PRC'].includes(side)) return 'Choose enemy site';
    if (q && q.damage >= 2) return 'Squadron destroyed';
    if (a.target.startsWith('squad:') && !q) return 'Unknown squadron';
    if (a.weapon !== 'surface' || !u.surface || t!.surfaceAmmo <= 0) return 'Surface weapon required';
    const band = side === 'US' ? 0 : 6;
    if (Math.abs(t!.band - band) > u.surface.range) return 'Site outside surface range';
    if (a.defense) {
      const proxy = { ...t!, side: side as Side, band };
      if (!missileDefenders(s, t!, proxy).some(d => d.id === a.defense)) return 'Invalid defense';
    }
    return '';
  }
  if (!target || target.side === s.active || target.destroyed || (target.place === 'base' && spec(target).kind !== 'ground'))
    return 'Choose an enemy token on the board';
  if (a.kind === 'acquire') {
    if (s.use.acquire && (s.use.acquirer !== t!.id || s.use.acquireRemaining <= 0))
      return 'One acquiring token per turn';
    if (!u.acquire || distance(t!, target) > u.acquire) return 'Target outside acquisition range';
    if (target.acquired) return 'Already acquired';
    return '';
  }
  if (s.use.shoot) return 'One shoot per turn';
  if (!target.acquired) return 'Acquire the token before shooting';
  const weapon = a.weapon || 'air';
  if ((weapon === 'air' && spec(target).kind !== 'air') || (weapon === 'surface' && spec(target).kind === 'air'))
    return 'Weapon cannot hit this target type';
  if (!u[weapon] || t![weapon === 'air' ? 'airAmmo' : 'surfaceAmmo'] <= 0) return 'Weapon unavailable or Winchester';
  const wepRange = weapon === 'air' ? effectiveAirRange(s, t!) : u.surface!.range;
  if (distance(t!, target) > wepRange) return 'Target outside weapon range';
  if (a.defense && !missileDefenders(s, t!, target).some(d => d.id === a.defense)) return 'Invalid missile defense token';
  return '';
}

export function missileDefenders(s: OfficialState, from: { band: number }, target: { side: Side; band: number }) {
  return s.tokens.filter(
    d =>
      !d.destroyed &&
      d.side === target.side &&
      (d.place !== 'base' || spec(d).kind === 'ground') &&
      spec(d).md &&
      d.airAmmo > 0 &&
      spec(d).air &&
      Math.max(Math.min(from.band, target.band), d.band - spec(d).air!.range) <=
        Math.min(Math.max(from.band, target.band), d.band + spec(d).air!.range),
  );
}

function pickBestDefender(defenders: Token[]): Token | undefined {
  return [...defenders].sort((a, b) => {
    const aAda = spec(a).kind === 'ground' ? 1 : 0;
    const bAda = spec(b).kind === 'ground' ? 1 : 0;
    if (aAda !== bAda) return bAda - aAda;
    return b.airAmmo - a.airAmmo;
  })[0];
}

function destroy(s: OfficialState, t: Token) {
  if (t.destroyed) return;
  t.destroyed = true;
  t.place = 'graveyard';
  s.losses[t.unit] = (s.losses[t.unit] || 0) + 1;
  if (t.squadron !== null) {
    s.squadronLosses = s.squadronLosses || {};
    s.squadronLosses[t.squadron] = (s.squadronLosses[t.squadron] || 0) + 1;
  }
}

function recoverDestroyedAircraft(s: OfficialState, t: Token) {
  if (!t.destroyed) return;
  t.destroyed = false;
  s.losses[t.unit] = Math.max(0, (s.losses[t.unit] || 0) - 1);
  if (t.squadron !== null && s.squadronLosses) {
    s.squadronLosses[t.squadron] = Math.max(0, (s.squadronLosses[t.squadron] || 0) - 1);
  }
  t.place = 'board';
  t.band = t.side === 'US' ? 1 : 5;
  t.acquired = false;
  t.airAmmo = ammo(spec(t), 'air');
  t.surfaceAmmo = ammo(spec(t), 'surface');
}

function checkPostDestroyReactions(
  s: OfficialState,
  destroyedTokens: Token[],
  fromHitByOpposition: boolean,
) {
  for (const dt of destroyedTokens) {
    // US #12 Personnel Recovery / #17 Quick-Turn Mobility / #29 Air Launched Decoy (cancel hit)
    if (dt.side === 'US' && spec(dt).kind === 'air') {
      const opts = [
        ...(fromHitByOpposition && cardAvailableInHand(s, 'US', 29) ? [29] : []),
        ...(cardAvailableInHand(s, 'US', 12) ? [12] : []),
        ...(cardAvailableInHand(s, 'US', 17) ? [17] : []),
      ];
      if (opts.length) {
        if (s.cpu && s.human !== 'US') {
          const pick = opts[0];
          markCardUsed(s, pick);
          recoverDestroyedAircraft(s, dt);
          log(s, `US CPU played response #${pick} ${card(pick).name}: recovered/saved ${spec(dt).name}`);
        } else {
          s.pendingReaction = { kind: 'cancel_hit_or_recover', side: 'US', options: opts, lostTokenId: dt.id };
          return;
        }
      }
    } else if (dt.side === 'US' && fromHitByOpposition && cardAvailableInHand(s, 'US', 29)) {
      if (s.cpu && s.human !== 'US') {
        markCardUsed(s, 29);
        dt.destroyed = false;
        s.losses[dt.unit] = Math.max(0, (s.losses[dt.unit] || 0) - 1);
        if (dt.squadron !== null && s.squadronLosses) {
          s.squadronLosses[dt.squadron] = Math.max(0, (s.squadronLosses[dt.squadron] || 0) - 1);
        }
        dt.place = 'board';
        log(s, `US CPU played #29 Air Launched Decoy: cancelled hit on ${spec(dt).name}`);
      } else {
        s.pendingReaction = { kind: 'cancel_hit_or_recover', side: 'US', options: [29], lostTokenId: dt.id };
        return;
      }
    }
    // PRC #67 Reserves: squadron lost ALL its aircraft tokens while squadron card is active & undestroyed
    if (dt.side === 'PRC' && dt.squadron !== null && cardAvailableInHand(s, 'PRC', 67)) {
      const sq = s.squadrons.find(q => q.card === dt.squadron && q.activated && q.damage < 2);
      const remaining = s.tokens.some(x => x.squadron === dt.squadron && !x.destroyed);
      if (sq && !remaining) {
        if (s.cpu && s.human !== 'PRC') {
          applyReservesRegen(s, sq.card);
        } else {
          s.pendingReaction = { kind: 'reserves', side: 'PRC', options: [67], squadronCard: sq.card };
          return;
        }
      }
    }
  }
}

function applyReservesRegen(s: OfficialState, sqCardId: number) {
  const sq = s.squadrons.find(q => q.card === sqCardId);
  if (!sq) return;
  markCardUsed(s, 67);
  const u = units.find(item => item.id === card(sqCardId).unit)!;
  const dead = s.tokens.filter(t => t.squadron === sqCardId && t.destroyed);
  for (const t of dead) {
    s.losses[u.id] = Math.max(0, (s.losses[u.id] || 0) - 1);
  }
  if (s.squadronLosses) s.squadronLosses[sqCardId] = 0;
  s.tokens = s.tokens.filter(t => t.squadron !== sqCardId);
  sq.activated = false;
  log(s, `PRC played #67 Reserves: regenerated #${sqCardId} ${card(sqCardId).name} ready to launch`);
}

function attackMods(s: OfficialState, t: Token, weapon: 'air' | 'surface') {
  const side = t.side,
    enemy = other(side);
  return {
    adv: s.effects.some(
      id =>
        (id === 28 && side === 'US') ||
        (id === 19 && side === 'US' && weapon === 'air') ||
        (id === 71 && spec(t).name === 'H-6K') ||
        ((id === 69 || id === 72) && side === 'PRC' && weapon === 'air'),
    ),
    dis:
      s.effects.some(id => (id === 27 && side === 'PRC') || (id === 90 && side === 'US')) ||
      s.tokens.some(e => e.side === enemy && !e.destroyed && e.place === 'board' && spec(e).name === 'EC-130' && e.band === t.band),
  };
}

function resolveTokenShotRoll(
  n: OfficialState,
  pa: PendingAttack,
  random?: () => number,
) {
  const t = n.tokens.find(x => x.id === pa.token)!;
  const u = spec(t);
  const weapon = pa.weapon;
  const site = pa.target.startsWith('base:') || pa.target.startsWith('squad:');
  const sq = site && pa.target.startsWith('squad:') ? n.squadrons.find(q => q.card === Number(pa.target.slice(6))) : null;
  const siteSide = sq?.side || (site ? (pa.target.slice(5) as Side) : null);
  const target = site ? { ...t, side: siteSide!, band: siteSide === 'US' ? 0 : 6 } : n.tokens.find(x => x.id === pa.target)!;

  n.use.category = 'mas';
  n.use.shoot = true;
  n.passes = 0;

  const mods = attackMods(n, t, weapon);
  if (site && t.side === 'PRC' && n.effects.includes(35)) mods.dis = true;

  let defName = '';
  const activeDef = pa.defenseCancelled ? undefined : pa.declaredDefense || undefined;
  if (pa.declaredDefense) {
    const defender = n.tokens.find(d => d.id === pa.declaredDefense);
    if (defender) defName = spec(defender).name;
  }

  const wepRange = weapon === 'air' ? effectiveAirRange(n, t) : u.surface!.range;
  const dist = Math.abs(t.band - target.band);
  const targetLabel = site
    ? sq
      ? `${target.side} Squadron (${sq.activated ? `#${sq.card} ${card(sq.card).name}` : sq.location})`
      : `${target.side} Airbase`
    : `${target.side} ${spec(target).name} (Band ${target.band})`;

  const modChecks: string[] = [
    `Range check: ${dist} band(s) ≤ ${weapon === 'air' ? 'Air-to-Air' : 'Air-to-Surface'} Range ${wepRange} ✓`,
    site ? `Site target (${sq ? sq.location : 'airbase'}) ✓` : 'Target Acquired face-up ✓',
  ];

  // #13 Forward Observers auto-hit on US air-to-surface strike
  const hasForwardObs = pa.autoHit || (t.side === 'US' && weapon === 'surface' && u.kind === 'air' && n.effects.includes(13));
  if (hasForwardObs) {
    n.effects = n.effects.filter(id => id !== 13);
    let explodingDmg = 1;
    if (u[weapon]!.exploding) {
      explodingDmg = d4(random);
      log(n, `Exploding damage D4 ${explodingDmg} (normal, no advantage/disadvantage)`);
    }
    modChecks.push('#13 Forward Observers: Automatic clean hit (no hit roll, no Winchester)');
    if (u.kind === 'ship') {
      t[weapon === 'air' ? 'airAmmo' : 'surfaceAmmo']--;
      modChecks.push('Naval salvo: 1 surface salvo spent');
    }
    recordRoll(n, {
      side: t.side,
      kind: 'Shoot',
      actor: `${t.side} ${u.name} (Band ${t.band})`,
      target: targetLabel,
      dice: [4],
      mode: 'Normal',
      picked: 4,
      bonus: 0,
      total: 4,
      threshold: u[weapon]!.hit,
      comparison: `#13 Forward Observers → Auto-Hit`,
      checks: modChecks,
      success: true,
      outcome: site ? `Auto-Hit! ${explodingDmg} site damage` : `Auto-Hit! ${spec(target).name} destroyed (${spec(target).vp} VP)`,
    });
    if (u[weapon]!.exploding) {
      recordRoll(n, {
        side: t.side,
        kind: 'Damage',
        actor: `${t.side} ${u.name} Exploding Damage`,
        target: targetLabel,
        dice: [explodingDmg],
        mode: 'Normal',
        picked: explodingDmg,
        bonus: 0,
        total: explodingDmg,
        threshold: null,
        comparison: `Exploding D4 = ${explodingDmg} damage`,
        checks: ['Guide p.16: Exploding sunburst rolls 1 normal D4 (no Adv/Dis)'],
        success: true,
        outcome: `${explodingDmg} damage inflicted`,
      });
    }
    if (site) {
      openSiteDamage(n, { side: target.side, location: sq?.location || 'base', amount: explodingDmg, ...(sq?.location === 'contingency' ? { card: sq.card } : {}) });
    } else {
      destroy(n, target);
      checkPostDestroyReactions(n, [target], true);
    }
    log(n, `${t.side} ${u.name} surface auto-hit (#13 Forward Observers): ${site ? 'site hit' : `${spec(target).name} destroyed`}`);
    return;
  }

  if (defName && pa.defenseCancelled) {
    modChecks.push(`Missile Defense (${defName}) cancelled by decoy!`);
  } else if (defName) {
    modChecks.push(`Missile Defense declared by ${defName} (Disadvantage)`);
  }

  const totalAdv = mods.adv || !!pa.advantage;
  const totalDis = mods.dis || !!pa.disadvantage || !!activeDef;
  if (totalAdv && totalDis) modChecks.push('Modifiers: Advantage & Disadvantage cancelled → Normal 1D4');
  else if (totalAdv) modChecks.push('Modifiers: Rolled with Advantage (2D4 pick high)');
  else if (totalDis) modChecks.push('Modifiers: Rolled with Disadvantage (2D4 pick low)');

  const r = dice(totalAdv, totalDis, random);
  const hit = r.value >= u[weapon]!.hit;
  let explodingDmg = 0;

  if (hit) {
    const damage = u[weapon]!.exploding ? d4(random) : 1;
    explodingDmg = damage;
    if (u[weapon]!.exploding) log(n, `Exploding damage D4 ${damage} (normal, no advantage/disadvantage)`);
  }

  if (u.winchester !== null && r.value < u.winchester) {
    t[weapon === 'air' ? 'airAmmo' : 'surfaceAmmo'] = 0;
    modChecks.push(`Winchester check: rolled ${r.value} < ${u.winchester}+ → ${weapon} ammo expended`);
  } else if (u.winchester !== null) {
    modChecks.push(`Winchester check: rolled ${r.value} ≥ ${u.winchester}+ → ${weapon} ammo preserved!`);
  } else if (u.kind === 'ship' && r.value !== 4) {
    t[weapon === 'air' ? 'airAmmo' : 'surfaceAmmo']--;
    modChecks.push(`Naval salvo: rolled ${r.value} < 4 → 1 ${weapon} salvo spent`);
  } else if (u.kind === 'ship') {
    modChecks.push('Naval salvo: rolled 4 → salvo preserved!');
  }

  if (t.side === 'PRC' && weapon === 'air') {
    if (n.effects.includes(69)) n.effects = n.effects.filter(id => id !== 69);
    else if (n.effects.includes(72)) n.effects = n.effects.filter(id => id !== 72);
  }

  recordRoll(n, {
    side: t.side,
    kind: 'Shoot',
    actor: `${t.side} ${u.name} (Band ${t.band})`,
    target: targetLabel,
    dice: r.dice,
    mode: r.mode,
    picked: r.value,
    bonus: 0,
    total: r.value,
    threshold: u[weapon]!.hit,
    comparison: `D4 (${r.value}) vs ${weapon === 'air' ? 'Air' : 'Surface'} Hit ${u[weapon]!.hit}+`,
    checks: modChecks,
    success: hit,
    outcome: hit
      ? site
        ? `Site Hit! ${explodingDmg} damage to allocate`
        : `Hit! ${spec(target).name} destroyed (${spec(target).vp} VP)`
      : `Missed (rolled ${r.value}, needed ${u[weapon]!.hit}+)`,
  });

  if (hit && u[weapon]!.exploding) {
    recordRoll(n, {
      side: t.side,
      kind: 'Damage',
      actor: `${t.side} ${u.name} Exploding Damage`,
      target: targetLabel,
      dice: [explodingDmg],
      mode: 'Normal',
      picked: explodingDmg,
      bonus: 0,
      total: explodingDmg,
      threshold: null,
      comparison: `Exploding D4 = ${explodingDmg} damage`,
      checks: ['Guide p.16: Exploding sunburst rolls 1 normal D4 (no Adv/Dis)'],
      success: true,
      outcome: `${explodingDmg} damage inflicted`,
    });
  }

  log(
    n,
    `${t.side} ${u.name} ${weapon} shot ${r.text} vs ${u[weapon]!.hit}+: ${hit ? (site ? 'site hit' : `${spec(target).name} destroyed`) : 'miss'}; ammunition ${t.airAmmo}/${t.surfaceAmmo}`,
  );

  if (hit) {
    if (site) {
      openSiteDamage(n, {
        side: target.side,
        location: sq?.location || 'base',
        amount: explodingDmg,
        ...(sq?.location === 'contingency' ? { card: sq.card } : {}),
      });
    } else {
      destroy(n, target);
      checkPostDestroyReactions(n, [target], true);
    }
  }
}

function openSiteDamage(
  n: OfficialState,
  dmg: { side: Side; location: 'base' | 'contingency'; amount: number; card?: number; airbaseOnly?: boolean; sof?: boolean },
) {
  // Check if any damage boxes exist at that location first
  const hasBoxes = hasAvailableSiteBoxes(n, dmg);
  if (!hasBoxes) {
    log(n, `Site hit (${dmg.amount} dmg): no remaining undamaged boxes at ${dmg.side} ${dmg.location}`);
    return;
  }
  // If US is CPU and holds #38 Red Horse or #39 Resilient Bases, auto-cancel significant site hits
  if (dmg.side === 'US' && n.cpu && n.human !== 'US') {
    const resp = [38, 39].find(cid => cardAvailableInHand(n, 'US', cid));
    if (resp && dmg.amount >= 2) {
      markCardUsed(n, resp);
      log(n, `US CPU played #${resp} ${card(resp).name}: cancelled all ${dmg.amount} base damage!`);
      return;
    }
  }
  // If defender is CPU (and no human response is pending), CPU distributes damage if CPU was attacker?
  // Wait: if CPU is defender and Human attacked CPU's base, Human distributes damage per Guide p.16!
  // If Human is defender and CPU attacked Human's base, if Human has #38/#39/#29 they can cancel in pending window, else CPU or Human allocates.
  n.pending = dmg;
  // When CPU attacks Human's base/squadrons, CPU automatically selects where to apply damage
  // unless Human holds a base-defense cancel card (#38/#39/#29 for US) to respond first.
  if (n.cpu && !n.watch && dmg.side === n.human) {
    const humanCanCancel =
      dmg.side === 'US' && [38, 39, 29].some(cid => cardAvailableInHand(n, 'US', cid));
    if (!humanCanCancel) {
      allocateCpuSiteDamage(n);
      return;
    }
  }
  log(n, `Site hit: ${dmg.amount} damage; distribute at ${dmg.side} ${dmg.location} after checking response cards`);
}

function allocateCpuSiteDamage(n: OfficialState) {
  const diff: CpuDifficulty = n.cpuDifficulty || 'hard';
  while (n.pending && n.pending.amount > 0) {
    const p = n.pending;
    const infAtLoc = n.infantry.find(inf => p.side === 'US' && inf.location === p.location && inf.damage < 2);
    const sofShielded = !!(p.sof && infAtLoc);
    let chosen: string | null = null;

    if (p.airbaseOnly) {
      if (p.location === 'base' && n.baseDamage[p.side] < 3) chosen = 'base';
    } else if (sofShielded) {
      chosen = 'infantry';
    } else if (diff === 'easy' && p.location === 'base' && n.baseDamage[p.side] < 3) {
      chosen = 'base';
    } else {
      const sqs = n.squadrons
        .filter(
          q =>
            q.side === p.side &&
            q.location === p.location &&
            q.damage < 2 &&
            (p.location !== 'contingency' || p.card === undefined || q.card === p.card),
        )
        .sort((a, b) => {
          const scoreSq = (q: Squadron) =>
            (q.damage === 1 ? 100 : 0) +
            (!q.activated ? 60 : 0) +
            (p.card === q.card ? 30 : 0) +
            (units.find(u => u.id === card(q.card).unit)?.vp ?? 1);
          return scoreSq(b) - scoreSq(a);
        });
      if (sqs.length) {
        chosen = `squad:${sqs[0].card}`;
      } else if (p.location === 'base' && n.baseDamage[p.side] < 3) {
        chosen = 'base';
      } else if (infAtLoc) {
        chosen = 'infantry';
      }
    }

    if (!chosen) {
      n.pending = null;
      break;
    }
    const next = allocateDamage(n, chosen);
    n.pending = next.pending;
    n.baseDamage = next.baseDamage;
    n.squadrons = next.squadrons;
    n.infantry = next.infantry;
    n.destroyedSquadrons = next.destroyedSquadrons;
    n.tokens = next.tokens;
    n.losses = next.losses;
    n.history = next.history;
  }
}

export function autoAllocatePendingDamage(s: OfficialState): OfficialState {
  const n = structuredClone(s);
  allocateCpuSiteDamage(n);
  return n;
}

function hasAvailableSiteBoxes(
  n: OfficialState,
  dmg: { side: Side; location: 'base' | 'contingency'; card?: number; airbaseOnly?: boolean; sof?: boolean },
): boolean {
  if (dmg.location === 'base' && n.baseDamage[dmg.side] < 3) return true;
  if (dmg.airbaseOnly) return false;
  const infAtLoc = n.infantry.find(inf => dmg.side === 'US' && inf.location === dmg.location && inf.damage < 2);
  if (infAtLoc) return true;
  if (dmg.sof && infAtLoc) return false;
  return n.squadrons.some(
    q =>
      q.side === dmg.side &&
      q.location === dmg.location &&
      q.damage < 2 &&
      (dmg.location !== 'contingency' || dmg.card === undefined || q.card === dmg.card),
  );
}

function resolveEnablerMissileStrikeRoll(n: OfficialState, pa: PendingAttack, random?: () => number) {
  const cid = pa.enablerCard!;
  const side = pa.attackerSide;
  const enemy = pa.defenderSide;
  const activeDef = pa.defenseCancelled ? undefined : pa.declaredDefense || undefined;
  let defName = '';
  if (pa.declaredDefense) {
    const d = n.tokens.find(x => x.id === pa.declaredDefense);
    if (d) defName = spec(d).name;
  }

  const adv = n.effects.some(id => id === 28 && side === 'US');
  const dis =
    !!activeDef ||
    n.effects.some(id => (id === 27 && side === 'PRC') || (id === 90 && side === 'US') || (id === 35 && side === 'PRC'));

  const checks: string[] = [`#${cid} ${card(cid).name}: Roll 2+ to hit, then 1D4 damage`];
  if (defName && pa.defenseCancelled) checks.push(`Missile Defense (${defName}) cancelled by decoy!`);
  else if (defName) checks.push(`Missile Defense declared by ${defName} (Disadvantage)`);

  const r = dice(adv, dis, random);
  const hit = r.value >= 2;
  let dmg = 0;
  if (hit) dmg = d4(random);

  recordRoll(n, {
    side,
    kind: 'Shoot',
    actor: `${side} #${cid} ${card(cid).name}`,
    target: `${enemy} Base / Squadrons`,
    dice: r.dice,
    mode: r.mode,
    picked: r.value,
    bonus: 0,
    total: r.value,
    threshold: 2,
    comparison: `D4 (${r.value}) vs Strike 2+`,
    checks,
    success: hit,
    outcome: hit ? `Strike Hit! ${dmg} damage` : `Strike Missed (rolled ${r.value}, needed 2+)`,
  });

  if (hit) {
    recordRoll(n, {
      side,
      kind: 'Damage',
      actor: `#${cid} ${card(cid).name} Damage`,
      target: `${enemy} Base / Squadrons`,
      dice: [dmg],
      mode: 'Normal',
      picked: dmg,
      bonus: 0,
      total: dmg,
      threshold: null,
      comparison: `Damage D4 = ${dmg}`,
      checks: ['Distribute damage at enemy base / squadrons'],
      success: true,
      outcome: `${dmg} damage inflicted`,
    });
    openSiteDamage(n, { side: enemy, location: 'base', amount: dmg });
  } else {
    log(n, `${side} #${cid} ${card(cid).name} missed (${r.text} vs 2+)`);
  }
}

function initiateAttackFlow(n: OfficialState, pa: PendingAttack, explicitDefense: string | undefined, skipPrompt: boolean, random?: () => number) {
  const targetBand =
    pa.target.startsWith('base:')
      ? pa.defenderSide === 'US'
        ? 0
        : 6
      : pa.target.startsWith('squad:')
        ? pa.defenderSide === 'US'
          ? 0
          : 6
        : n.tokens.find(x => x.id === pa.target)!.band;
  const defenders = missileDefenders(n, { band: pa.fromBand }, { side: pa.defenderSide, band: targetBand });

  // Explicit defense passed (e.g. unit test or resolved choice)
  if (explicitDefense) {
    const defender = n.tokens.find(d => d.id === explicitDefense)!;
    if (spec(defender).kind === 'ship') defender.airAmmo--;
    log(n, `${defender.side} declared missile defense using ${spec(defender).name} before hit roll`);
    pa.declaredDefense = explicitDefense;
    if (pa.kind === 'token-shoot') resolveTokenShotRoll(n, pa, random);
    else resolveEnablerMissileStrikeRoll(n, pa, random);
    return;
  }

  if (!defenders.length || skipPrompt) {
    if (pa.kind === 'token-shoot') resolveTokenShotRoll(n, pa, random);
    else resolveEnablerMissileStrikeRoll(n, pa, random);
    return;
  }

  // Defenders ARE eligible in WEZ!
  // If Defender is Human (!n.cpu || pa.defenderSide === n.human): pause and prompt Defender to Defend or Decline!
  if (!n.cpu || pa.defenderSide === n.human) {
    n.pendingAttack = pa;
    if (pa.kind === 'token-shoot') {
      n.use.category = 'mas';
      n.passes = 0;
    }
    const attackerName =
      pa.kind === 'token-shoot'
        ? `${pa.attackerSide} ${spec(n.tokens.find(x => x.id === pa.token)!).name}`
        : `${pa.attackerSide} #${pa.enablerCard} ${card(pa.enablerCard!).name}`;
    log(n, `Attack declared: ${attackerName} → ${pa.defenderSide} target. Awaiting ${pa.defenderSide} Missile Defense decision.`);
    return;
  }

  // Defender is CPU: CPU chooses its best Missile Defense token!
  const cpuDef = pickBestDefender(defenders)!;
  if (spec(cpuDef).kind === 'ship') cpuDef.airAmmo--;
  pa.declaredDefense = cpuDef.id;
  log(n, `${cpuDef.side} CPU declared missile defense using ${spec(cpuDef).name} before hit roll`);

  // Does Human Attacker hold unused #29 (US) or #79 (PRC) to cancel CPU's Missile Defense?
  const cancelMdCard = pa.attackerSide === 'US' ? 29 : 79;
  if (cardAvailableInHand(n, pa.attackerSide, cancelMdCard)) {
    n.pendingAttack = pa;
    if (pa.kind === 'token-shoot') {
      n.use.category = 'mas';
      n.passes = 0;
    }
    log(n, `${pa.attackerSide} may play #${cancelMdCard} ${card(cancelMdCard).name} to cancel ${spec(cpuDef).name} missile defense.`);
    return;
  }

  if (pa.kind === 'token-shoot') resolveTokenShotRoll(n, pa, random);
  else resolveEnablerMissileStrikeRoll(n, pa, random);
}

export function resolvePendingAttack(
  s: OfficialState,
  decision: { defendWith?: string | null; cancelMdCard?: number; forwardObservers?: boolean },
  random?: () => number,
): OfficialState {
  const n = structuredClone(s);
  const pa = n.pendingAttack;
  if (!pa) return n;

  const atkTokForObs = pa.token ? n.tokens.find(x => x.id === pa.token) : undefined;
  if (
    decision.forwardObservers &&
    pa.attackerSide === 'US' &&
    pa.weapon === 'surface' &&
    atkTokForObs &&
    spec(atkTokForObs).kind === 'air' &&
    cardAvailableInHand(n, 'US', 13)
  ) {
    markCardUsed(n, 13);
    pa.autoHit = true;
    log(n, 'US played #13 Forward Observers: declared air-to-surface strike automatically hits!');
    n.pendingAttack = null;
    if (pa.kind === 'token-shoot') resolveTokenShotRoll(n, pa, random);
    else resolveEnablerMissileStrikeRoll(n, pa, random);
    return n;
  }

  // Step 1: Defender choosing Defend vs Decline
  if (pa.declaredDefense === undefined) {
    if (decision.defendWith) {
      const targetBand =
        pa.target.startsWith('base:') || pa.target.startsWith('squad:')
          ? pa.defenderSide === 'US'
            ? 0
            : 6
          : n.tokens.find(x => x.id === pa.target)!.band;
      const defs = missileDefenders(n, { band: pa.fromBand }, { side: pa.defenderSide, band: targetBand });
      const chosen = defs.find(d => d.id === decision.defendWith);
      if (!chosen) throw Error('Invalid missile defense token');
      if (spec(chosen).kind === 'ship') chosen.airAmmo--;
      pa.declaredDefense = chosen.id;
      log(n, `${pa.defenderSide} declared missile defense using ${spec(chosen).name} before hit roll`);

      // Check if Attacker can cancel Missile Defense (#29 US / #79 PRC)
      const cancelMdCard = pa.attackerSide === 'US' ? 29 : 79;
      if (cardAvailableInHand(n, pa.attackerSide, cancelMdCard)) {
        if (n.cpu && pa.attackerSide !== n.human) {
          markCardUsed(n, cancelMdCard);
          pa.defenseCancelled = true;
          log(n, `${pa.attackerSide} CPU played #${cancelMdCard} ${card(cancelMdCard).name}: cancelled missile defense!`);
        } else {
          // Pause for Human Attacker to decide whether to cancel MD!
          return n;
        }
      }
    } else {
      pa.declaredDefense = null;
      log(n, `${pa.defenderSide} declined missile defense`);
    }

    n.pendingAttack = null;
    if (pa.kind === 'token-shoot') resolveTokenShotRoll(n, pa, random);
    else resolveEnablerMissileStrikeRoll(n, pa, random);
    return n;
  }

  // Step 2: Attacker deciding whether to play #29 / #79 against declared defense
  if (decision.cancelMdCard) {
    if (!cardAvailableInHand(n, pa.attackerSide, decision.cancelMdCard) || ![29, 79].includes(decision.cancelMdCard))
      throw Error('Decoy card unavailable');
    markCardUsed(n, decision.cancelMdCard);
    pa.defenseCancelled = true;
    log(n, `${pa.attackerSide} played #${decision.cancelMdCard} ${card(decision.cancelMdCard).name}: cancelled declared missile defense!`);
  }

  n.pendingAttack = null;
  if (pa.kind === 'token-shoot') resolveTokenShotRoll(n, pa, random);
  else resolveEnablerMissileStrikeRoll(n, pa, random);
  return n;
}

export function act(s: OfficialState, a: OAction, random?: () => number): OfficialState {
  if (a.kind === 'move' && a.standoff) a = { ...a, band: s.active === 'US' ? 0 : 6 };
  const error = actionError(s, a);
  if (error) throw Error(error);
  const n = structuredClone(s),
    t = n.tokens.find(t => t.id === a.token)!,
    u = spec(t);
  n.use.category = 'mas';
  n.passes = 0;

  if (a.kind === 'move') {
    n.use.move = true;
    t.band = a.band!;
    t.place = a.standoff ? 'standoff' : 'board';
    log(n, `${n.active} moved ${u.name} to ${t.place === 'standoff' ? 'standoff' : `band ${t.band}`}`);
    return n;
  }

  if (a.kind === 'acquire') {
    const target = n.tokens.find(t => t.id === a.target)!;
    if (!n.use.acquire) {
      n.use.acquireRemaining = u.acquireRolls;
      n.use.acquirer = t.id;
    }
    n.use.acquire = true;
    n.use.acquireRemaining--;
    const acqAdv = !!a.advantage || (n.effects.includes(71) && u.name === 'H-6K'),
      acqDis = !!a.disadvantage || (n.effects.includes(26) && t.side === 'PRC');
    const r = dice(acqAdv, acqDis, random);
    const hit = r.value + u.bonus >= spec(target).av;
    if (hit) target.acquired = true;
    const dist = distance(t, target);
    const modNote =
      acqAdv && acqDis
        ? 'Adv & Dis cancelled → Normal 1D4'
        : acqAdv
          ? 'Advantage (2D4 high)'
          : acqDis
            ? 'Disadvantage (2D4 low)'
            : 'Normal (1D4)';
    recordRoll(n, {
      side: n.active,
      kind: 'Acquire',
      actor: `${n.active} ${u.name} (Band ${t.band})`,
      target: `${target.side} ${hit ? spec(target).name : 'concealed token'} (Band ${target.band}, AV ${spec(target).av}+)`,
      dice: r.dice,
      mode: r.mode,
      picked: r.value,
      bonus: u.bonus,
      total: r.value + u.bonus,
      threshold: spec(target).av,
      comparison: `D4 (${r.value}) + Bonus (${u.bonus}) = ${r.value + u.bonus} vs AV ${spec(target).av}+`,
      checks: [
        `Range check: ${dist} band(s) ≤ ${u.name} Acquire Range ${u.acquire} ✓`,
        `Sensor bonus: +${u.bonus} · Roll mode: ${modNote}`,
        `Target Acquisition Value (AV): ${spec(target).av}+`,
      ],
      success: hit,
      outcome: hit ? `Acquired! Revealed ${spec(target).name}` : `Failed (${r.value + u.bonus} < AV ${spec(target).av}+)`,
    });
    log(n, `${n.active} ${u.name} acquisition ${r.text} + ${u.bonus} vs AV ${spec(target).av}: ${hit ? 'acquired' : 'failed'}`);
    return n;
  }

  // Shoot flow: check declared-attack Missile Defense sequence!
  const weapon = a.weapon || 'air';
  const site = a.target?.startsWith('base:') || a.target?.startsWith('squad:');
  const sq = site && a.target?.startsWith('squad:') ? n.squadrons.find(q => q.card === Number(a.target!.slice(6))) : null;
  const defenderSide: Side = sq?.side || (site ? (a.target!.slice(5) as Side) : n.tokens.find(x => x.id === a.target)!.side);

  const pa: PendingAttack = {
    kind: 'token-shoot',
    attackerSide: n.active,
    defenderSide,
    token: t.id,
    fromBand: t.band,
    target: a.target!,
    weapon,
    advantage: a.advantage,
    disadvantage: a.disadvantage,
  };

  initiateAttackFlow(n, pa, a.defense, !!a.skipDefensePrompt, random);
  return n;
}

// Execute an Enabler's actual effect after any cancel window has cleared
function executeEnablerEffect(n: OfficialState, id: number, side: Side, opts: EnablerOptions, random?: () => number) {
  const c = card(id);
  const enemy = other(side);
  const eligibleEnemyBoard = () =>
    n.tokens.filter(t => !t.destroyed && t.side === enemy && (t.place !== 'base' || spec(t).kind === 'ground'));

  // 1. Acquisition Enablers (#14, #21, #31, #70, #73, #83, #94, #98, and #72 'acquire' branch)
  if ([14, 21, 31, 70, 73, 83, 94, 98].includes(id) || (id === 72 && opts.choice !== 'advantage')) {
    const isCyber = [21, 83].includes(id);
    if (isCyber && n.cyber[side] <= 0) throw Error('Cyber rate is 0');
    const unacquired = eligibleEnemyBoard().filter(t => !t.acquired);
    if (!unacquired.length) throw Error('No unacquired enemy tokens available');
    const rolled = isCyber ? n.cyber[side] : d4(random);
    const capacity = Math.min(rolled, unacquired.length);
    const sofCyberBonus = [14, 98].includes(id) && rolled === 4;
    if (!isCyber) {
      const checks = [
        `Card #${id}: Roll D4 to acquire enemy tokens`,
        `Eligible unacquired targets: ${unacquired.length}`,
      ];
      if ([14, 98].includes(id)) {
        checks.push(sofCyberBonus ? 'Rolled natural 4 → +1 Cyber Rate!' : 'Natural 4 required for +1 Cyber bonus');
      }
      recordRoll(n, {
        side,
        kind: 'Enabler',
        actor: `#${id} ${c.name}`,
        target: `${enemy} unacquired tokens (${unacquired.length} eligible)`,
        dice: [rolled],
        mode: 'Normal',
        picked: rolled,
        bonus: 0,
        total: rolled,
        threshold: null,
        comparison: `D4 (${rolled}) → Acquire ${capacity} token(s)`,
        checks,
        success: true,
        outcome: `Acquire ${capacity} ${enemy} token(s)${sofCyberBonus ? ' & +1 Cyber!' : ''}`,
      });
    }
    if (sofCyberBonus) {
      n.cyber[side] = Math.min(4, n.cyber[side] + 1);
      log(n, `${side} #${id} ${c.name} rolled 4: Cyber Rate increased to ${n.cyber[side]}`);
      checkCyberVictory(n, side, `Cyber rate 4 (#${id} ${c.name})`);
      if (n.phase === 'finished') return;
    }
    if ((n.cpu && side !== n.human) || (opts.targets && opts.targets.length >= capacity)) {
      const chosen =
        opts.targets && opts.targets.length
          ? unacquired.filter(t => opts.targets!.includes(t.id)).slice(0, capacity)
          : unacquired.slice(0, capacity);
      const fill =
        chosen.length < capacity
          ? [...chosen, ...unacquired.filter(t => !chosen.includes(t)).slice(0, capacity - chosen.length)]
          : chosen;
      for (const t of fill) t.acquired = true;
      log(n, `${side} #${id} ${c.name}: acquired ${fill.length} (capacity ${rolled})`);
    } else {
      n.pendingAcquire = capacity ? { side, remaining: capacity } : null;
      log(n, `${side} #${id} ${c.name}: capacity ${rolled}; choose ${capacity} enemy tokens`);
    }
    return;
  }

  // 2. #72 Special Mission Aircraft ('advantage' branch) & #69 Elite Pilots & #13 Forward Observers & Enduring buffs
  if (id === 72 && opts.choice === 'advantage') {
    n.effects.push(72);
    log(n, `${side} #72 Special Mission Aircraft: next PRC air-to-air attack rolls at advantage`);
    return;
  }
  if (id === 13) {
    n.effects.push(13);
    log(n, `US played #13 Forward Observers: next US air-to-surface strike automatically hits`);
    return;
  }
  if ([19, 26, 27, 28, 35, 69, 71, 90].includes(id)) {
    n.effects.push(id);
    log(n, `${side} played enduring/next-attack effect #${id} ${c.name}`);
    return;
  }

  // 3. Cyber Raise (#15, #22, #80, #97)
  if ([15, 22, 80, 97].includes(id)) {
    cyberRoll(n, side, random, `#${id} ${c.name}`);
    return;
  }

  // 4. Cyber Degrade (#23, #33, #82)
  if ([23, 33, 82].includes(id)) {
    if (n.cyber[enemy] <= 0) throw Error('Enemy cyber rate is already 0');
    const amt = id === 33 ? 2 : 1;
    n.cyber[enemy] = Math.max(0, n.cyber[enemy] - amt);
    log(n, `${side} #${id} ${c.name}: ${enemy} cyber degraded to ${n.cyber[enemy]}`);
    return;
  }

  // 5. Token Generators (#30, #36, #37, #85, #86, #87, #88)
  if (id in ENABLER_SPAWN_UNIT && id !== 42) {
    const info = ENABLER_SPAWN_UNIT[id];
    const u = units.find(item => item.id === info.unitId)!;
    const count = availableUnitCount(n, u);
    if (!count) throw Error(`No ${u.name} tokens remaining in stock`);
    const spawnBand = info.anyBand ? (opts.band ?? (side === 'US' ? 2 : 4)) : side === 'US' ? 0 : 6;
    if (info.anyBand && (!Number.isInteger(spawnBand) || spawnBand < 1 || spawnBand > 5))
      throw Error('Choose deployment band 1–5');
    for (let i = 0; i < count; i++) {
      n.tokens.push({
        id: `${n.ato}-en${id}-${n.tokens.length}-${i}`,
        unit: u.id,
        side,
        squadron: null,
        band: u.kind === 'ground' ? (side === 'US' ? 0 : 6) : spawnBand,
        place: u.kind === 'ground' ? 'base' : 'board',
        acquired: false,
        airAmmo: ammo(u, 'air'),
        surfaceAmmo: ammo(u, 'surface'),
        destroyed: false,
      });
    }
    log(n, `${side} #${id} ${c.name}: generated ${count} × ${u.name} at ${u.kind === 'ground' ? 'base' : `band ${spawnBand}`}`);
    return;
  }

  // 6. #42 Tomahawk Strike (spawn DDG 115 + 2+ MD-eligible PRC Airbase strike)
  if (id === 42) {
    const u = units.find(item => item.id === 'US:DDG 115')!;
    const spawnBand = opts.band ?? 2;
    if (!Number.isInteger(spawnBand) || spawnBand < 1 || spawnBand > 5) throw Error('Choose deployment band 1–5 for DDG 115');
    const count = availableUnitCount(n, u);
    if (count > 0) {
      n.tokens.push({
        id: `${n.ato}-en42-${n.tokens.length}`,
        unit: u.id,
        side: 'US',
        squadron: null,
        band: spawnBand,
        place: 'board',
        acquired: false,
        airAmmo: ammo(u, 'air'),
        surfaceAmmo: ammo(u, 'surface'),
        destroyed: false,
      });
      log(n, `US #42 Tomahawk Strike: deployed DDG 115 at band ${spawnBand}`);
    }
    const pa: PendingAttack = {
      kind: 'enabler-strike',
      attackerSide: 'US',
      defenderSide: 'PRC',
      enablerCard: 42,
      fromBand: spawnBand,
      target: 'base:PRC',
      weapon: 'surface',
    };
    initiateAttackFlow(n, pa, opts.defense, !!opts.skipDefensePrompt, random);
    return;
  }

  // 7. Gated Missile Strikes (#41 HIMARS, #75 Ballistic Missile, #76 LACM)
  if ([41, 75, 76].includes(id)) {
    const pa: PendingAttack = {
      kind: 'enabler-strike',
      attackerSide: side,
      defenderSide: enemy,
      enablerCard: id,
      fromBand: side === 'US' ? 0 : 6,
      target: `base:${enemy}`,
      weapon: 'surface',
    };
    initiateAttackFlow(n, pa, opts.defense, !!opts.skipDefensePrompt, random);
    return;
  }

  // 8. Unblockable Base / SOF Strikes (#78 Hypersonic, #95 Sea Dragons, #96 PLANMC Raid)
  if ([78, 95, 96].includes(id)) {
    const dmg = d4(random);
    const sof = id === 95 || id === 96;
    const loc = sof && opts.location ? opts.location : 'base';
    recordRoll(n, {
      side,
      kind: 'Damage',
      actor: `${side} #${id} ${c.name}`,
      target: `${enemy} ${loc === 'contingency' ? 'Contingency' : 'Base / Squadrons'}`,
      dice: [dmg],
      mode: 'Normal',
      picked: dmg,
      bonus: 0,
      total: dmg,
      threshold: null,
      comparison: `Unblockable D4 = ${dmg} damage`,
      checks: [
        'Unblockable (Guide p.9): Bypasses Missile Defense',
        sof
          ? 'SOF Strike (Infantry Battalion shields squadrons at location; Red Horse / Resilient Bases may cancel)'
          : 'Distribute damage at US Base / Squadrons',
      ],
      success: true,
      outcome: `${dmg} damage inflicted`,
    });
    openSiteDamage(n, { side: enemy, location: loc, amount: dmg, sof });
    return;
  }

  // 9. Ship Killers (#43, #44, #77, #89)
  if ([43, 44, 77, 89].includes(id)) {
    const ships = n.tokens.filter(t => t.side === enemy && !t.destroyed && t.place === 'board' && spec(t).kind === 'ship');
    if (!ships.length) throw Error('No enemy surface combatant (ship) on the board');
    if (ships.length === 1 || (n.cpu && side !== n.human) || (opts.targets && opts.targets.length)) {
      const victim =
        (opts.targets && ships.find(s => opts.targets!.includes(s.id))) ||
        [...ships].sort((a, b) => b.airAmmo + b.surfaceAmmo - (a.airAmmo + a.surfaceAmmo))[0];
      destroy(n, victim);
      log(n, `${side} #${id} ${c.name}: destroyed ${enemy} ${spec(victim).name}`);
      checkPostDestroyReactions(n, [victim], true);
    } else {
      n.pendingRemove = { side, cardId: id, remaining: 1, shipOnly: true };
      log(n, `${side} #${id} ${c.name}: choose 1 ${enemy} surface combatant to destroy`);
    }
    return;
  }

  // 10. Cyber Counter-UAS (#25 US, #84 PRC)
  if ([25, 84].includes(id)) {
    if (n.cyber[side] <= 0) throw Error('Cyber rate is 0');
    const uas = eligibleEnemyBoard().filter(t => spec(t).name.includes('UAS'));
    if (!uas.length) throw Error('No enemy UAS tokens on the board');
    const cap = Math.min(n.cyber[side], uas.length);
    if (uas.length <= n.cyber[side] || (n.cpu && side !== n.human) || (opts.targets && opts.targets.length >= cap)) {
      const chosen =
        opts.targets && opts.targets.length
          ? uas.filter(t => opts.targets!.includes(t.id)).slice(0, cap)
          : [...uas].sort((a, b) => (spec(b).surface ? 1 : 0) - (spec(a).surface ? 1 : 0)).slice(0, cap);
      for (const t of chosen) destroy(n, t);
      log(n, `${side} #${id} ${c.name}: destroyed ${chosen.length} ${enemy} UAS token(s)`);
      checkPostDestroyReactions(n, chosen, false);
    } else {
      n.pendingRemove = { side, cardId: id, remaining: cap, uasOnly: true };
      log(n, `${side} #${id} ${c.name}: choose ${cap} ${enemy} UAS token(s) to destroy`);
    }
    return;
  }

  // 11. Offensive Cyber (#24 US, #81 PRC) & Joint Offensive Cyber (#34 US)
  if ([24, 34, 81].includes(id)) {
    if (n.cyber[side] <= 0) throw Error('Cyber rate is 0');
    const mult = id === 34 ? 2 : 1;
    const count = n.cyber[side] * mult;
    if ((id === 24 || id === 81) && opts.choice === 'discard') {
      const enemyHand = n.decks[enemy].filter(
        cid => card(cid).kind === 'Enabler' && !n.used.includes(cid) && !n.spent.includes(cid) && !n.discarded.includes(cid),
      );
      if (!enemyHand.length) throw Error('Opponent has no unused enabler cards in hand to discard');
      const cap = Math.min(count, enemyHand.length);
      if (!n.cpu || enemy === n.human) {
        if (enemyHand.length <= cap) {
          for (const cid of enemyHand) {
            n.discarded.push(cid);
            n.used.push(cid);
          }
          log(n, `${side} #${id} ${c.name}: forced ${enemy} to discard ${enemyHand.length} enabler(s)`);
        } else {
          n.pendingDiscard = { victimSide: enemy, cardId: id, remaining: cap };
          log(n, `${side} #${id} ${c.name}: ${enemy} must discard ${cap} enabler card(s)`);
        }
      } else {
        const toDrop = enemyHand.slice(0, cap);
        for (const cid of toDrop) {
          n.discarded.push(cid);
          n.used.push(cid);
        }
        log(n, `${side} #${id} ${c.name}: CPU discarded ${toDrop.length} enabler card(s)`);
      }
      return;
    }

    const targets = eligibleEnemyBoard();
    if (!targets.length) throw Error('No eligible enemy tokens on the board to remove');
    const cap = Math.min(count, targets.length);
    if (targets.length <= count || (n.cpu && side !== n.human) || (opts.targets && opts.targets.length >= cap)) {
      const chosen =
        opts.targets && opts.targets.length
          ? targets.filter(t => opts.targets!.includes(t.id)).slice(0, cap)
          : [...targets].sort((a, b) => spec(b).vp - spec(a).vp).slice(0, cap);
      for (const t of chosen) destroy(n, t);
      log(n, `${side} #${id} ${c.name}: removed ${chosen.length} ${enemy} token(s)`);
      checkPostDestroyReactions(n, chosen, false);
    } else {
      n.pendingRemove = { side, cardId: id, remaining: cap };
      log(n, `${side} #${id} ${c.name}: choose ${cap} ${enemy} token(s) to remove`);
    }
    return;
  }

  // 12. Aerial Refueling (#16 US, #66 PRC) — place 1 extra Squadron beyond posture limit
  if ([16, 66].includes(id)) {
    const candidates = cards.filter(
      item =>
        item.faction === side &&
        item.kind === 'Squadron' &&
        !n.destroyedSquadrons.includes(item.id) &&
        !n.squadrons.some(q => q.card === item.id),
    );
    if (!candidates.length) throw Error('No reserve squadrons available to add');
    const chosenId =
      opts.squadron && candidates.some(x => x.id === opts.squadron) ? opts.squadron : candidates[0].id;
    n.squadrons.push({ card: chosenId, side, location: 'base', damage: 0, activated: false });
    if (!n.decks[side].includes(chosenId)) n.decks[side].push(chosenId);
    log(n, `${side} #${id} ${c.name}: placed extra squadron #${chosenId} ${card(chosenId).name} at Airbase`);
    return;
  }

  // 13. #20 Flying Crew Chief (US) — 1 CL squadron generates max aircraft without D4
  if (id === 20) {
    const candidates = n.squadrons.filter(q => q.side === 'US' && !q.activated && q.damage < 2);
    if (!candidates.length) throw Error('No unactivated US squadron available');
    const clPreferred = candidates.find(q => q.location === 'contingency') || candidates[0];
    const targetSq =
      opts.squadron && candidates.some(q => q.card === opts.squadron)
        ? candidates.find(q => q.card === opts.squadron)!
        : clPreferred;
    targetSq.location = 'contingency';
    n.crewChiefSquadron = targetSq.card;
    log(n, `US #20 Flying Crew Chief: #${targetSq.card} ${card(targetSq.card).name} set to Contingency with max aircraft generation`);
    return;
  }

  // 14. #74 Munitions Upgrade (PRC) — 1 PRC fighter squadron shoots air-to-air at range 4 this ATO
  if (id === 74) {
    const fighterSqs = n.squadrons.filter(q => {
      if (q.side !== 'PRC' || q.damage >= 2) return false;
      const u = units.find(item => item.id === card(q.card).unit)!;
      return ['J-20B', 'J-16', 'J-10', 'JH-7', 'J-15'].includes(u.name);
    });
    if (!fighterSqs.length) throw Error('No undestroyed PRC fighter squadron available');
    const chosen =
      opts.squadron && fighterSqs.some(q => q.card === opts.squadron) ? opts.squadron : fighterSqs[0].card;
    n.munitionsUpgradeSquadron = chosen;
    log(n, `PRC #74 Munitions Upgrade: #${chosen} ${card(chosen).name} air-to-air range increased to 4 this ATO`);
    return;
  }

  // 15. #40 Infantry Battalion (US)
  if (id === 40) {
    const loc = opts.location || 'base';
    n.infantry.push({ location: loc, damage: 0 });
    log(n, `US #40 Infantry Battalion deployed at ${loc}: shields squadrons there from SOF`);
    return;
  }

  // 16. #91 Constellation Reconstitution (PRC) — return spent PLASSF card for next ATO
  if (id === 91) {
    const spentPlassf = n.spent.filter(cid => PLASSF_CARDS.has(cid) && cid !== 91);
    if (!spentPlassf.length) throw Error('No spent PLASSF card to reconstitute');
    const restoreId =
      opts.cardId && spentPlassf.includes(opts.cardId) ? opts.cardId : spentPlassf[0];
    n.spent = n.spent.filter(cid => cid !== restoreId);
    log(n, `PRC #91 Constellation Reconstitution: returned #${restoreId} ${card(restoreId).name} to available pool for next ATO`);
    return;
  }

  // 17. #18 Rapid Resupply (US) — recover discarded/used US Enabler or destroyed US Squadron
  if (id === 18) {
    const usedEnablers = n.used.filter(cid => cid !== 18 && card(cid).faction === 'US');
    const deadSquads = n.squadrons.filter(q => q.side === 'US' && q.damage >= 2);
    if (!usedEnablers.length && !deadSquads.length)
      throw Error('No used US enabler or destroyed US squadron to recover');
    const pickId = opts.cardId ?? (deadSquads[0]?.card ?? usedEnablers[0]);
    const deadSq = deadSquads.find(q => q.card === pickId);
    if (deadSq) {
      deadSq.damage = 0;
      deadSq.activated = false;
      deadSq.recovered = true;
      n.destroyedSquadrons = n.destroyedSquadrons.filter(cid => cid !== deadSq.card);
      const u = units.find(item => item.id === card(deadSq.card).unit)!;
      const deadToks = n.tokens.filter(t => t.squadron === deadSq.card && t.destroyed);
      for (const dt of deadToks) {
        n.losses[u.id] = Math.max(0, (n.losses[u.id] || 0) - 1);
      }
      if (n.squadronLosses) n.squadronLosses[deadSq.card] = 0;
      n.tokens = n.tokens.filter(t => t.squadron !== deadSq.card);
      log(n, `US #18 Rapid Resupply: recovered destroyed squadron #${deadSq.card} ${card(deadSq.card).name}`);
    } else if (usedEnablers.includes(pickId)) {
      n.used = n.used.filter(cid => cid !== pickId);
      n.spent = n.spent.filter(cid => cid !== pickId);
      n.discarded = n.discarded.filter(cid => cid !== pickId);
      if (!n.decks.US.includes(pickId)) n.decks.US.push(pickId);
      log(n, `US #18 Rapid Resupply: recovered #${pickId} ${card(pickId).name} for immediate reuse`);
    } else {
      throw Error('Selected card cannot be recovered');
    }
    return;
  }

  // 18. #68 UAS Proliferation (PRC Resp — extra UAS acquisition attempt)
  if (id === 68) {
    const uasTokens = n.tokens.filter(
      t => t.side === 'PRC' && !t.destroyed && t.place === 'board' && spec(t).name.includes('UAS'),
    );
    const unacquired = eligibleEnemyBoard().filter(t => !t.acquired);
    if (!uasTokens.length || !unacquired.length)
      throw Error('Requires an active PRC UAS on the board and an unacquired US token');
    const uas =
      (n.use.acquirer && uasTokens.find(t => t.id === n.use.acquirer)) ||
      uasTokens.find(uTok => unacquired.some(e => distance(uTok, e) <= spec(uTok).acquire)) ||
      uasTokens[0];
    const inRange = unacquired.filter(e => distance(uas, e) <= spec(uas).acquire);
    if (!inRange.length) throw Error('No unacquired US token within PRC UAS acquisition range');
    const target =
      (opts.targets && inRange.find(e => opts.targets!.includes(e.id))) || inRange[0];
    const acqDis = n.effects.includes(26);
    const r = dice(false, acqDis, random);
    const hit = r.value + spec(uas).bonus >= spec(target).av;
    if (hit) target.acquired = true;
    recordRoll(n, {
      side: 'PRC',
      kind: 'Acquire',
      actor: `PRC #68 UAS Proliferation (${spec(uas).name})`,
      target: `US ${hit ? spec(target).name : 'concealed token'} (AV ${spec(target).av}+)`,
      dice: r.dice,
      mode: r.mode,
      picked: r.value,
      bonus: spec(uas).bonus,
      total: r.value + spec(uas).bonus,
      threshold: spec(target).av,
      comparison: `D4 (${r.value}) + ${spec(uas).bonus} = ${r.value + spec(uas).bonus} vs AV ${spec(target).av}+`,
      checks: ['#68 UAS Proliferation: Extra UAS acquisition roll'],
      success: hit,
      outcome: hit ? `Acquired ${spec(target).name}!` : 'Extra UAS acquisition roll failed',
    });
    log(n, `PRC #68 UAS Proliferation: rolled ${r.text} + ${spec(uas).bonus} vs AV ${spec(target).av} (${hit ? 'acquired' : 'failed'})`);
    return;
  }

  // 19. #12 Personnel Recovery / #17 Quick-Turn Mobility (playable directly if US lost aircraft this ATO)
  if (id === 12 || id === 17) {
    const deadAir = [...n.tokens].reverse().find(t => t.side === 'US' && t.destroyed && spec(t).kind === 'air');
    if (!deadAir) throw Error('No lost US aircraft available to recover');
    recoverDestroyedAircraft(n, deadAir);
    log(n, `US #${id} ${c.name}: recovered ${spec(deadAir).name} to Band 1 face-down`);
    return;
  }

  // 20. #67 Reserves (playable directly if PRC has an activated undestroyed squadron with 0 surviving tokens)
  if (id === 67) {
    const emptySq = n.squadrons.find(
      q => q.side === 'PRC' && q.activated && q.damage < 2 && !n.tokens.some(t => t.squadron === q.card && !t.destroyed),
    );
    if (!emptySq) throw Error('Requires an active undestroyed PRC squadron that lost all its tokens');
    applyReservesRegen(n, emptySq.card);
    return;
  }

  throw Error(`Card #${id} (${c.name}) requires its response trigger window (e.g. opponent playing a matching card or declaring defense/attack)`);
}

export function playEnabler(
  s: OfficialState,
  id: number,
  targetsOrOpts: string[] | EnablerOptions = [],
  random?: () => number,
): OfficialState {
  const opts: EnablerOptions = Array.isArray(targetsOrOpts) ? { targets: targetsOrOpts } : targetsOrOpts;
  const n = structuredClone(s);
  const c = card(id);
  if (!c || c.kind !== 'Enabler') throw Error('Enabler unavailable');

  // Special case: #29 Air Launched Decoy / #38 Red Horse / #39 Resilient Bases played while US site damage window is open!
  if ((id === 29 || id === 38 || id === 39) && n.pending && n.pending.side === 'US') {
    if (!cardAvailableInHand(n, 'US', id)) throw Error('Enabler unavailable');
    markCardUsed(n, id);
    if ((id === 38 || id === 39) && !opts.skipCancelWindow && cardAvailableInHand(n, 'PRC', 65)) {
      if (n.cpu && n.human !== 'PRC') {
        markCardUsed(n, 65);
        log(n, `US played #${id} ${c.name}, but PRC CPU countered with #65 Anti-Access/Area Denial! Damage stands.`);
        return n;
      }
      n.pendingCardCancel = {
        cardId: id,
        side: 'US',
        opts,
        cancellerSide: 'PRC',
        cancelCards: [65],
        isTurnEnabler: false,
      };
      log(n, `US played #${id} ${c.name} to cancel base damage — PRC may counter with #65 Anti-Access/Area Denial.`);
      return n;
    }
    const amt = n.pending.amount;
    n.pending = null;
    log(n, `US played #${id} ${c.name}: cancelled all ${amt} base/squadron damage!`);
    return n;
  }

  const isResponseCard = PURE_RESPONSE_CARDS.has(id) || id === 13;
  const side = c.faction;
  if (n.phase !== 'play' || hasBlockingWindow(n)) throw Error('Enabler unavailable right now');
  if (!isResponseCard && side !== n.active) throw Error('Enabler unavailable out of turn');
  if (!isResponseCard && n.use.enabler) throw Error('Enabler action already used this turn');
  if (!cardAvailableInHand(n, side, id)) throw Error('Enabler unavailable');
  if (!automatedCards.has(id)) throw Error('This effect requires instructor adjudication');

  // Pre-validate before spending card / opening cancel window!
  const dryRun = structuredClone(n);
  executeEnablerEffect(dryRun, id, side, { ...opts, skipDefensePrompt: true }, random);

  const isTurnEnabler = !isResponseCard && side === n.active;
  markCardUsed(n, id);
  if (isTurnEnabler) n.use.enabler = true;
  n.passes = 0;

  // Check if Opponent holds a matching Cancel Response card!
  if (!opts.skipCancelWindow) {
    const cancels = matchingCancelCards(n, id, side);
    if (cancels.length) {
      const opp = other(side);
      if (n.cpu && opp !== n.human) {
        // CPU cancels opponent enabler!
        const cancelId = cancels[0];
        markCardUsed(n, cancelId);
        log(n, `${opp} CPU played #${cancelId} ${card(cancelId).name}: cancelled ${side} #${id} ${c.name}!`);
        return n;
      } else {
        n.pendingCardCancel = {
          cardId: id,
          side,
          opts,
          cancellerSide: opp,
          cancelCards: cancels,
          isTurnEnabler,
        };
        log(n, `${side} declared #${id} ${c.name} — ${opp} may play a response card to cancel.`);
        return n;
      }
    }
  }

  executeEnablerEffect(n, id, side, opts, random);
  return n;
}

export function resolvePendingCardCancel(
  s: OfficialState,
  cancelWithCardId: number | null,
  random?: () => number,
): OfficialState {
  const n = structuredClone(s);
  const pc = n.pendingCardCancel;
  if (!pc) return n;
  n.pendingCardCancel = null;

  if (cancelWithCardId) {
    if (!pc.cancelCards.includes(cancelWithCardId) || !cardAvailableInHand(n, pc.cancellerSide, cancelWithCardId))
      throw Error('Invalid cancel card');
    markCardUsed(n, cancelWithCardId);
    log(n, `${pc.cancellerSide} played #${cancelWithCardId} ${card(cancelWithCardId).name}: cancelled #${pc.cardId} ${card(pc.cardId).name}!`);
    return n;
  }

  // Allowed! If it was #38 / #39 base damage cancel:
  if ((pc.cardId === 38 || pc.cardId === 39) && n.pending && n.pending.side === 'US') {
    const amt = n.pending.amount;
    n.pending = null;
    log(n, `#${pc.cardId} ${card(pc.cardId).name} resolved: cancelled all ${amt} base damage!`);
    return n;
  }

  executeEnablerEffect(n, pc.cardId, pc.side, { ...pc.opts, skipCancelWindow: true }, random);
  return n;
}

export function resolvePendingRemove(s: OfficialState, tokenId: string): OfficialState {
  const n = structuredClone(s);
  const pr = n.pendingRemove;
  if (!pr) return n;
  const enemy = other(pr.side);
  const eligible = n.tokens.filter(
    t =>
      t.side === enemy &&
      !t.destroyed &&
      (t.place !== 'base' || spec(t).kind === 'ground') &&
      (!pr.uasOnly || spec(t).name.includes('UAS')) &&
      (!pr.shipOnly || (spec(t).kind === 'ship' && t.place === 'board')),
  );
  const target = eligible.find(t => t.id === tokenId);
  if (!target) throw Error('Choose an eligible enemy token');
  destroy(n, target);
  pr.remaining--;
  log(n, `${pr.side} #${pr.cardId} removed ${enemy} ${spec(target).name}; ${pr.remaining} remaining`);
  const more = eligible.some(t => t.id !== tokenId && !t.destroyed);
  if (!pr.remaining || !more) n.pendingRemove = null;
  checkPostDestroyReactions(n, [target], pr.shipOnly === true);
  return n;
}

export function resolvePendingDiscard(s: OfficialState, discardCardId: number): OfficialState {
  const n = structuredClone(s);
  const pd = n.pendingDiscard;
  if (!pd) return n;
  const eligible = n.decks[pd.victimSide].filter(
    cid => card(cid).kind === 'Enabler' && !n.used.includes(cid) && !n.spent.includes(cid) && !n.discarded.includes(cid),
  );
  if (!eligible.includes(discardCardId)) throw Error('Choose an unused enabler card from hand to discard');
  n.discarded.push(discardCardId);
  n.used.push(discardCardId);
  pd.remaining--;
  log(n, `${pd.victimSide} discarded #${discardCardId} ${card(discardCardId).name}; ${pd.remaining} remaining`);
  if (!pd.remaining || eligible.length <= 1) n.pendingDiscard = null;
  return n;
}

export function resolvePendingReaction(s: OfficialState, chosenCardId: number | null): OfficialState {
  const n = structuredClone(s);
  const pr = n.pendingReaction;
  if (!pr) return n;
  n.pendingReaction = null;
  if (!chosenCardId) {
    log(n, `${pr.side} declined reaction window`);
    return n;
  }
  if (!pr.options.includes(chosenCardId) || !cardAvailableInHand(n, pr.side, chosenCardId))
    throw Error('Reaction card unavailable');

  if (pr.kind === 'reserves' && chosenCardId === 67 && pr.squadronCard) {
    applyReservesRegen(n, pr.squadronCard);
    return n;
  }

  if (pr.kind === 'cancel_hit_or_recover' && pr.lostTokenId) {
    const tok = n.tokens.find(t => t.id === pr.lostTokenId);
    if (tok) {
      markCardUsed(n, chosenCardId);
      if (chosenCardId === 29) {
        tok.destroyed = false;
        n.losses[tok.unit] = Math.max(0, (n.losses[tok.unit] || 0) - 1);
        if (tok.squadron !== null && n.squadronLosses) {
          n.squadronLosses[tok.squadron] = Math.max(0, (n.squadronLosses[tok.squadron] || 0) - 1);
        }
        tok.place = spec(tok).kind === 'ground' ? 'base' : 'board';
        log(n, `US played #29 Air Launched Decoy: cancelled hit on ${spec(tok).name}!`);
      } else {
        recoverDestroyedAircraft(n, tok);
        log(n, `US played #${chosenCardId} ${card(chosenCardId).name}: recovered ${spec(tok).name} to Band 1 face-down!`);
      }
    }
  }
  return n;
}

function cleanupTurn(s: OfficialState, side: Side) {
  for (const t of s.tokens.filter(t => t.side === side && !t.destroyed && t.place !== 'base' && t.place !== 'graveyard')) {
    const u = spec(t);
    if ((u.air || u.surface) && t.airAmmo === 0 && t.surfaceAmmo === 0) {
      const q = s.squadrons.find(q => q.card === t.squadron);
      if (u.kind === 'air') {
        if (t.squadron === null) {
          // Carrier J-15 / Enabler-spawned aircraft return unharmed per Guide Annex A p.25!
          t.place = 'base';
          t.band = side === 'US' ? 0 : 6;
        } else if (q && q.damage < 2) {
          t.place = 'base';
          t.band = side === 'US' ? 0 : 6;
        } else destroy(s, t);
      } else if (u.kind === 'ship') t.place = 'base';
    }
  }
}

export function endOfficialTurn(s: OfficialState, pass = false): OfficialState {
  const n = structuredClone(s);
  if (n.phase !== 'play' || hasBlockingWindow(n)) return n;
  const acted = !!n.use.category || n.use.enabler;
  n.passes = pass && !acted ? n.passes + 1 : 0;
  log(n, `${n.active} ${pass && !acted ? 'passed' : 'ended turn'}`);
  if (n.passes >= 2 || (n.clock.expired && n.clock.finalSide === n.active)) {
    n.phase = 'score';
    n.clock.atoDeadline = null;
    n.clock.turnDeadline = null;
    return scoreATO(n);
  }
  n.active = other(n.active);
  n.turn++;
  n.use = blankTurn();
  cleanupTurn(n, n.active);
  n.clock.turnDeadline = Date.now() + (n.mode === 'Practice' ? 180 : 120) * 1000;
  return n;
}

export type LiveScoreBreakdown = {
  heavyCount: number;
  heavyVp: number;
  lightCount: number;
  lightVp: number;
  squadronCount: number;
  squadronVp: number;
  baseDmgCount: number;
  baseDmgVp: number;
  currentAtoVp: number;
  priorAtoVp: number;
  adjustment: number;
  projectedTotal: number;
};

export function liveScoreBreakdown(s: OfficialState, side: Side): LiveScoreBreakdown {
  const enemy = other(side);
  const deadEnemyTokens = s.tokens.filter(t => t.side === enemy && t.destroyed);
  const heavyTokens = deadEnemyTokens.filter(t => spec(t).vp >= 3);
  const lightTokens = deadEnemyTokens.filter(t => spec(t).vp < 3);
  const heavyVp = heavyTokens.reduce((v, t) => v + spec(t).vp, 0);
  const lightVp = lightTokens.reduce((v, t) => v + spec(t).vp, 0);
  const squadronCount = s.squadrons.filter(q => q.side === enemy && q.damage >= 2).length;
  const squadronVp = squadronCount * 2;
  const baseDmgCount = s.baseDamage[enemy];
  const baseDmgVp = baseDmgCount;
  const currentAtoVp =
    s.atoScores[side][s.ato - 1] !== undefined
      ? s.atoScores[side][s.ato - 1]
      : heavyVp + lightVp + squadronVp + baseDmgVp;
  const priorAtoVp = s.ato === 2 ? (s.atoScores[side][0] ?? 0) : 0;
  const adjustment = s.scoreAdjustments?.[side] ?? 0;
  const projectedTotal = Math.max(0, priorAtoVp + currentAtoVp + adjustment);
  return {
    heavyCount: heavyTokens.length,
    heavyVp,
    lightCount: lightTokens.length,
    lightVp,
    squadronCount,
    squadronVp,
    baseDmgCount,
    baseDmgVp,
    currentAtoVp,
    priorAtoVp,
    adjustment,
    projectedTotal,
  };
}

export function adjustScore(s: OfficialState, side: Side, delta: number, reason?: string): OfficialState {
  const n = structuredClone(s);
  if (!n.scoreAdjustments) n.scoreAdjustments = { US: 0, PRC: 0 };
  n.scoreAdjustments[side] = (n.scoreAdjustments[side] || 0) + delta;
  if (n.phase === 'score' || n.phase === 'finished') {
    n.scores[side] = Math.max(
      0,
      n.atoScores[side].reduce((a, b) => a + b, 0) + n.scoreAdjustments[side],
    );
  }
  log(
    n,
    `Score Keeper: ${side} ${delta >= 0 ? `+${delta}` : delta} VP${reason?.trim() ? ` (${reason.trim()})` : ''}`,
  );
  return n;
}

export function scoreATO(s: OfficialState): OfficialState {
  const n = structuredClone(s);
  if (n.phase !== 'score') return n;
  for (const t of n.tokens.filter(t => !t.destroyed && spec(t).kind === 'air' && t.squadron !== null)) {
    const q = n.squadrons.find(q => q.card === t.squadron);
    if (q?.damage === 2) destroy(n, t);
  }
  for (const side of ['US', 'PRC'] as const) {
    const enemy = other(side),
      score =
        n.tokens.filter(t => t.side === enemy && t.destroyed).reduce((v, t) => v + spec(t).vp, 0) +
        n.squadrons.filter(q => q.side === enemy && q.damage >= 2).length * 2 +
        n.baseDamage[enemy];
    n.atoScores[side][n.ato - 1] = score;
    n.scores[side] = Math.max(
      0,
      n.atoScores[side].reduce((a, b) => a + b, 0) + (n.scoreAdjustments?.[side] || 0),
    );
    log(n, `${side} ATO ${n.ato}: ${score} VP (campaign ${n.scores[side]})`);
  }
  n.destroyedSquadrons = [...new Set([...n.destroyedSquadrons, ...n.squadrons.filter(q => q.damage >= 2).map(q => q.card)])];
  return n;
}

export function nextOfficialATO(s: OfficialState): OfficialState {
  const n = structuredClone(s);
  if (n.phase !== 'score' || n.ato !== 1) return n;
  n.destroyedSquadrons = [
    ...new Set([...n.destroyedSquadrons, ...n.squadrons.filter(q => q.damage >= 2).map(q => q.card)]),
  ];
  n.ato = 2;
  n.turn = 1;
  n.active = other(n.first);
  n.initiative = null;
  n.phase = 'setup';
  n.clock = { atoDeadline: null, turnDeadline: null, expired: false, finalSide: null };
  for (const side of ['US', 'PRC'] as const) {
    let sqKept = 0,
      enKept = 0;
    n.decks[side] = n.decks[side].filter(id => {
      if (n.spent.includes(id) || n.destroyedSquadrons.includes(id)) return false;
      if (card(id).kind === 'Squadron') return squadronAvailableTokens(n, id) > 0 && sqKept++ < 4;
      if (card(id).kind === 'Enabler') return enKept++ < 6;
      return true;
    });
  }
  if (n.cpu || n.watch) {
    const cpuSides: Side[] = n.watch ? ['US', 'PRC'] : [other(n.human)];
    for (const cpuSide of cpuSides) {
      const preset =
        STRATEGY_DECKS.find(d => d.id === n.cpuDeckId?.[cpuSide]) ||
        STRATEGY_DECKS.find(d => d.side === cpuSide && d.tier === 'S-Tier') ||
        STRATEGY_DECKS.find(d => d.side === cpuSide);
      if (preset) {
        const depleted = cards
          .filter(c => c.faction === cpuSide && c.kind === 'Squadron' && squadronAvailableTokens(n, c.id) <= 0)
          .map(c => c.id);
        n.decks[cpuSide] = buildLegalDeckFromPreset(preset, n.spent, [...new Set([...n.destroyedSquadrons, ...depleted])]);
      } else {
        const deck = n.decks[cpuSide];
        const sqCount = () => deck.filter(id => card(id).kind === 'Squadron').length;
        for (const c of cards.filter(
          c =>
            c.faction === cpuSide &&
            c.kind === 'Squadron' &&
            !n.destroyedSquadrons.includes(c.id) &&
            squadronAvailableTokens(n, c.id) > 0 &&
            !deck.includes(c.id),
        )) {
          if (sqCount() >= 4) break;
          deck.push(c.id);
        }
        const enCount = () => deck.filter(id => card(id).kind === 'Enabler').length;
        for (const c of cards.filter(
          c => c.faction === cpuSide && c.kind === 'Enabler' && !n.spent.includes(c.id) && !deck.includes(c.id),
        )) {
          if (enCount() >= 6) break;
          deck.push(c.id);
        }
      }
    }
  }
  log(n, 'ATO 2: no initiative bid or cyber roll; opposite initial side starts. Select available decks.');
  return n;
}

export function resolveAnnexDTieBreak(s: OfficialState, random?: () => number): OfficialState {
  const n = structuredClone(s);
  if (n.phase !== 'score' || n.ato !== 2 || n.scores.US !== n.scores.PRC) return n;

  const tally = (side: Side) => {
    const enemy = other(side);
    const dead = n.tokens.filter(t => t.side === enemy && t.destroyed);
    return {
      shipsAda: dead.filter(t => spec(t).kind === 'ship' || spec(t).kind === 'ground').length,
      squadrons: n.squadrons.filter(q => q.side === enemy && q.damage >= 2).length,
      otherTokens: dead.filter(t => spec(t).kind === 'air').length,
      baseDamage: n.baseDamage[enemy],
    };
  };

  const us = tally('US');
  const prc = tally('PRC');
  let winner: Side | null = null;
  let criterion = '';

  const checks: Array<[string, number, number]> = [
    ['Ships/ADA destroyed', us.shipsAda, prc.shipsAda],
    ['Squadron Cards destroyed', us.squadrons, prc.squadrons],
    ['Aircraft/other tokens destroyed', us.otherTokens, prc.otherTokens],
    ['Damage to Airbase', us.baseDamage, prc.baseDamage],
  ];

  for (const [label, uVal, pVal] of checks) {
    if (uVal !== pVal) {
      winner = uVal > pVal ? 'US' : 'PRC';
      criterion = `${label} (${uVal} vs ${pVal})`;
      break;
    }
  }

  if (!winner) {
    let usWins = 0;
    let prcWins = 0;
    const rounds: string[] = [];
    for (let i = 0; i < 15 && usWins < 2 && prcWins < 2; i++) {
      const u = d4(random);
      const p = d4(random);
      if (u > p) usWins++;
      else if (p > u) prcWins++;
      rounds.push(`${u}-${p}`);
    }
    winner = usWins >= prcWins ? 'US' : 'PRC';
    criterion = `Best-of-3 dice (${rounds.join(', ')})`;
    recordRoll(n, {
      side: winner,
      kind: 'Initiative',
      actor: 'Annex D Best-of-3 Tie-Break',
      target: `${winner} wins ${Math.max(usWins, prcWins)}–${Math.min(usWins, prcWins)}`,
      dice: [usWins, prcWins],
      mode: 'Normal',
      picked: Math.max(usWins, prcWins),
      bonus: 0,
      total: Math.max(usWins, prcWins),
      threshold: 2,
      comparison: `Bo3 Rounds: ${rounds.join(', ')}`,
      checks: ['Guide p.23 & Annex D p.28: Best of 3 dice rolls determines tied winner (+1 VP)'],
      success: true,
      outcome: `${winner} awarded +1 tie-break VP`,
    });
  }

  n.scores[winner]++;
  n.winner = winner;
  n.reason = `Annex D tie-break: ${criterion} (+1 VP)`;
  n.phase = 'finished';
  log(n, `Campaign finished: ${n.winner} wins ${n.scores.US}–${n.scores.PRC} (${n.reason})`);
  return n;
}

export function finishOfficial(s: OfficialState): OfficialState {
  const n = structuredClone(s);
  if (n.phase !== 'score' || n.ato !== 2) return n;
  if (n.scores.US === n.scores.PRC)
    throw Error('Tie requires Annex D tie-break adjudication; record ruling before choosing winner');
  n.winner = n.scores.US > n.scores.PRC ? 'US' : 'PRC';
  n.reason = 'Attrition victory points';
  n.phase = 'finished';
  log(n, `Campaign finished: ${n.winner} wins (${n.scores.US}–${n.scores.PRC}, ${n.reason})`);
  return n;
}

export function recordActionNote(s: OfficialState, note: string): OfficialState {
  const trimmed = note.trim();
  if (!trimmed) throw Error('Enter an action or note to record');
  const n = structuredClone(s);
  log(n, `NOTE (${n.active}): ${trimmed}`);
  return n;
}

export function tickOfficial(s: OfficialState, now = Date.now()): OfficialState {
  if (s.phase !== 'play' || hasBlockingWindow(s)) return s;
  let n = s;
  if (s.clock.atoDeadline && now >= s.clock.atoDeadline && !s.clock.expired) {
    n = structuredClone(s);
    n.clock.expired = true;
    n.clock.finalSide = other(n.ato === 1 ? n.first : other(n.first));
    log(n, 'ATO timer expired: finish active turn, then give the second side its final turn if required.');
  }
  if (n.clock.turnDeadline && now >= n.clock.turnDeadline) {
    n = endOfficialTurn(n, false);
    log(n, 'Turn clock expired: remaining actions forfeited');
  }
  return n;
}

function chooseCpuEnabler(n: OfficialState, side: Side): { id: number; opts: EnablerOptions } | null {
  const enemy = other(side);
  const hand = n.decks[side].filter(id => card(id).kind === 'Enabler' && cardAvailableInHand(n, side, id));
  if (!hand.length) return null;

  const enemies = n.tokens
    .filter(t => t.side === enemy && !t.destroyed && (t.place !== 'base' || spec(t).kind === 'ground'))
    .sort((a, b) => spec(b).vp - spec(a).vp);
  const unacquired = enemies.filter(t => !t.acquired);
  const enemyShips = enemies.filter(t => spec(t).kind === 'ship' && t.place === 'board');
  const enemyUas = enemies.filter(t => spec(t).name.includes('UAS'));
  const ownActive = n.tokens.filter(t => available(n, t));
  const midBand = side === 'US' ? 2 : 4;

  const scored: { id: number; opts: EnablerOptions; score: number }[] = [];

  for (const id of hand) {
    if (PURE_RESPONSE_CARDS.has(id) || id === 13) continue;

    // Cyber-4 finishers & climbers
    if ([22, 15, 80, 97].includes(id)) {
      if (n.cyber[side] < 4) {
        scored.push({ id, opts: {}, score: n.cyber[side] === 3 ? 120 : 88 });
      }
      continue;
    }

    // High-impact ATO-long EW / Combat buffs (play early!)
    if ([90, 27, 28].includes(id)) {
      scored.push({ id, opts: {}, score: 112 });
      continue;
    }
    if ([19, 26, 35, 71].includes(id)) {
      scored.push({ id, opts: {}, score: 94 });
      continue;
    }

    // Ship auto-kills (3 VP per cruiser/destroyer!)
    if ([43, 44, 77, 89].includes(id)) {
      if (enemyShips.length) {
        scored.push({ id, opts: { choice: 'attack', targets: [enemyShips[0].id] }, score: 105 });
      }
      continue;
    }

    // Unit spawners (Shandong J-15, DDG 81, Tomahawk+DDG 115, Dalian, Nanning, ADA, Infantry)
    if (id in ENABLER_SPAWN_UNIT) {
      const info = ENABLER_SPAWN_UNIT[id];
      const u = units.find(item => item.id === info.unitId)!;
      if (availableUnitCount(n, u) > 0) {
        const spawnScore = id === 42 ? 102 : [85, 37, 86, 87].includes(id) ? 98 : 84;
        scored.push({ id, opts: { band: midBand }, score: spawnScore });
      }
      continue;
    }

    // Cyber board wipes (#34, #24, #81) — wait for 2+ targets or a 3-VP unit unless late
    if (id === 34) {
      if (n.cyber[side] > 0 && enemies.length) {
        const cap = Math.min(enemies.length, n.cyber[side] * 2);
        const topVp = enemies.slice(0, cap).reduce((a, t) => a + spec(t).vp, 0);
        if (cap >= 2 || topVp >= 3 || n.turn >= 4) {
          scored.push({ id, opts: {}, score: 85 + topVp * 6 });
        }
      }
      continue;
    }
    if ([24, 81].includes(id)) {
      if (n.cyber[side] <= 0) continue;
      if (enemies.length) {
        const cap = Math.min(enemies.length, n.cyber[side]);
        const topVp = enemies.slice(0, cap).reduce((a, t) => a + spec(t).vp, 0);
        if (cap >= 2 || topVp >= 3 || n.turn >= 4) {
          scored.push({ id, opts: { choice: 'remove' }, score: 82 + topVp * 6 });
        }
      } else {
        const oppHand = n.decks[enemy].filter(cid => card(cid).kind === 'Enabler' && cardAvailableInHand(n, enemy, cid));
        if (oppHand.length >= 2) scored.push({ id, opts: { choice: 'discard' }, score: 62 });
      }
      continue;
    }
    if ([25, 84].includes(id)) {
      if (n.cyber[side] > 0 && enemyUas.length) {
        scored.push({ id, opts: {}, score: 78 + Math.min(enemyUas.length, n.cyber[side]) * 5 });
      }
      continue;
    }

    // Unblockable & standard base/squadron strikes
    if ([78, 95, 96, 75, 76, 41].includes(id)) {
      const airbaseOnly = [41, 95, 96].includes(id);
      if (hasAvailableSiteBoxes(n, { side: enemy, location: 'base', airbaseOnly })) {
        const hasInactiveSq = !airbaseOnly && n.squadrons.some(q => q.side === enemy && !q.activated && q.damage < 2);
        const unblockable = [78, 95, 96].includes(id);
        scored.push({ id, opts: {}, score: (unblockable ? 96 : 86) + (hasInactiveSq ? 12 : 0) });
      }
      continue;
    }

    if (id === 74) {
      const fSq = n.squadrons.find(
        q => q.side === 'PRC' && q.damage < 2 && ['J-20B', 'J-16', 'J-10', 'JH-7', 'J-15'].includes(units.find(u => u.id === card(q.card).unit)!.name),
      );
      if (fSq) scored.push({ id, opts: { squadron: fSq.card }, score: 86 });
      continue;
    }
    if (id === 40) {
      scored.push({ id, opts: { location: 'base' }, score: 80 });
      continue;
    }
    if (id === 20) {
      const cands = n.squadrons.filter(q => q.side === 'US' && !q.activated && q.damage < 2 && q.location === 'contingency');
      if (cands.length) scored.push({ id, opts: { squadron: cands[0].card }, score: 76 });
      continue;
    }
    if ([16, 66].includes(id)) {
      const cands = cards.filter(
        c => c.faction === side && c.kind === 'Squadron' && !n.destroyedSquadrons.includes(c.id) && !n.squadrons.some(q => q.card === c.id),
      );
      if (cands.length) scored.push({ id, opts: { squadron: cands[0].id }, score: 74 });
      continue;
    }
    if (id === 91) {
      const sp = n.spent.filter(cid => PLASSF_CARDS.has(cid) && cid !== 91).sort((a, b) => (a === 81 ? -1 : b === 81 ? 1 : 0));
      if (sp.length) scored.push({ id, opts: { cardId: sp[0] }, score: 92 });
      continue;
    }
    if (id === 18) {
      const deadSq = n.squadrons.find(q => q.side === 'US' && q.damage >= 2);
      const usedEn = n.used.find(cid => cid !== 18 && card(cid).faction === 'US');
      if (deadSq || usedEn) scored.push({ id, opts: { cardId: deadSq?.card ?? usedEn }, score: 90 });
      continue;
    }
    if ([21, 83].includes(id)) {
      if (n.cyber[side] > 0 && unacquired.length >= 2) {
        scored.push({ id, opts: {}, score: 78 });
      }
      continue;
    }
    if ([14, 31, 70, 73, 94, 98].includes(id)) {
      if (unacquired.length >= 2 || unacquired.some(t => spec(t).vp >= 3)) {
        scored.push({ id, opts: {}, score: 80 });
      }
      continue;
    }
    if (id === 72) {
      if (unacquired.length >= 2) scored.push({ id, opts: { choice: 'acquire' }, score: 76 });
      else if (ownActive.some(t => spec(t).air && t.airAmmo > 0) && enemies.some(t => spec(t).kind === 'air')) {
        scored.push({ id, opts: { choice: 'advantage' }, score: 72 });
      }
      continue;
    }
    if ([23, 33, 82].includes(id)) {
      if (n.cyber[enemy] >= 2) scored.push({ id, opts: { choice: 'degrade' }, score: 70 });
      continue;
    }
    if (id === 69) {
      if (ownActive.some(t => spec(t).air && t.airAmmo > 0) && enemies.some(t => spec(t).kind === 'air')) {
        scored.push({ id, opts: {}, score: 75 });
      }
      continue;
    }
  }

  if (!scored.length) return null;
  scored.sort((a, b) => b.score - a.score);
  const diff: CpuDifficulty = n.cpuDifficulty || 'hard';
  if (diff === 'easy' && scored.length > 1) {
    // Easy CPU picks a lower-priority enabler rather than optimal sequencing
    const pick = scored[scored.length - 1];
    return { id: pick.id, opts: pick.opts };
  }
  return { id: scored[0].id, opts: scored[0].opts };
}

export function officialCPU(s: OfficialState, random?: () => number): OfficialState {
  if (!s.cpu || s.paused || s.phase !== 'play' || s.active === s.human || hasBlockingWindow(s)) return s;
  let n = structuredClone(s);
  const side = n.active,
    enemy = other(side);
  const diff: CpuDifficulty = n.cpuDifficulty || 'hard';
  const own = () => n.tokens.filter(t => available(n, t)),
    enemies = () => n.tokens.filter(t => t.side !== side && !t.destroyed && (t.place !== 'base' || spec(t).kind === 'ground'));

  if (!n.use.enabler) {
    const shouldPlayEnabler = diff !== 'easy' || (random ? random() : Math.random()) < 0.55;
    const pick = shouldPlayEnabler ? chooseCpuEnabler(n, side) : null;
    if (pick) {
      try {
        n = playEnabler(n, pick.id, pick.opts, random);
      } catch {}
    }
  }
  if (n.phase === 'finished' || hasBlockingWindow(n)) return n;

  const homeBand = side === 'US' ? 1 : 5;
  const standoffBand = side === 'US' ? 0 : 6;
  const isStandoffBomber = (cardId: number) => {
    const u = units.find(item => item.id === card(cardId).unit);
    return !!u && u.kind === 'air' && !u.air && !!u.surface && u.surface.range >= 5;
  };
  const scoreSqActivation = (sqCard: number) => {
    if (diff === 'easy') return 0;
    const u = units.find(item => item.id === card(sqCard).unit);
    if (!u) return 0;
    if (u.kind === 'ground') return 95; // ADA first for Missile Defense umbrella
    if (isStandoffBomber(sqCard)) return 90; // B-52 / H-6K Standoff
    if (u.av >= 4 && u.surface) return 85; // F-35A
    if (u.av >= 4 || u.surface) return 80; // Stealth or dual-role fighters (preserves deck order)
    return 65;
  };

  // Hard CPU checks for immediate high-value shots before activating another squadron
  const hasImmediateShot =
    diff === 'hard' &&
    own().some(t => {
      const armed = (spec(t).air && t.airAmmo > 0) || (spec(t).surface && t.surfaceAmmo > 0);
      if (!armed) return false;
      return enemies().some(e => e.acquired && !actionError(n, { kind: 'shoot', token: t.id, target: e.id, weapon: spec(e).kind === 'air' ? 'air' : 'surface' }));
    });

  if (!hasImmediateShot) {
    const readySquads = n.squadrons
      .filter(q => q.side === side && !q.activated && q.damage < 2)
      .sort((a, b) => scoreSqActivation(b.card) - scoreSqActivation(a.card));
    for (const q of readySquads) {
      const useStandoff = diff !== 'easy' && isStandoffBomber(q.card) && !activationError(n, q.card, standoffBand, true);
      const deployBand = useStandoff ? standoffBand : homeBand;
      if (!activationError(n, q.card, deployBand, useStandoff)) {
        n = activate(n, q.card, deployBand, useStandoff, false, random);
        return endOfficialTurn(n);
      }
    }
  }

  // Relaunch Winchester fighters at base if our active armed units are depleted
  if (!own().some(t => (spec(t).air && t.airAmmo > 0) || (spec(t).surface && t.surfaceAmmo > 0))) {
    const rq = n.squadrons.find(q => q.side === side && !activationError(n, q.card, homeBand, false, true));
    if (rq) {
      n = activate(n, rq.card, homeBand, false, true, random);
      return endOfficialTurn(n);
    }
  }

  // Move, acquire, and shoot may use different tokens, once each, in any order.
  if (!n.use.move) {
    const armedMovers = own().filter(t => {
      const u = spec(t);
      return u.move > 0 && ((u.air && t.airAmmo > 0) || (u.surface && t.surfaceAmmo > 0));
    });
    let best: { token: Token; targetBand: number; score: number } | undefined;
    for (const t of armedMovers) {
      const u = spec(t);
      for (const target of enemies()) {
        const d = distance(t, target);
        if (d <= 0) continue;
        const tgtSpec = spec(target);
        const canEngage = (tgtSpec.kind === 'air' && u.air && t.airAmmo > 0) || (tgtSpec.kind !== 'air' && u.surface && t.surfaceAmmo > 0);
        if (!canEngage) continue;
        const sc = tgtSpec.vp * 12 + (target.acquired ? 10 : 0) - d * 3;
        if (!best || sc > best.score) best = { token: t, targetBand: target.band, score: sc };
      }
    }
    if (!best && !enemies().length) {
      const siteBand = enemy === 'US' ? 0 : 6;
      for (const t of armedMovers) {
        const u = spec(t);
        if (u.surface && t.surfaceAmmo > 0 && Math.abs(t.band - siteBand) > u.surface.range) {
          const d = Math.abs(t.band - siteBand);
          const sc = 40 - d;
          if (!best || sc > best.score) best = { token: t, targetBand: enemy === 'US' ? 1 : 5, score: sc };
        }
      }
    }
    if (best) {
      const dest = Math.min(
        5,
        Math.max(1, best.token.band + Math.sign(best.targetBand - best.token.band) * Math.min(spec(best.token).move, Math.abs(best.targetBand - best.token.band))),
      );
      const a: OAction = { kind: 'move', token: best.token.id, band: dest };
      if (!actionError(n, a)) n = act(n, a, random);
    }
  }

  if (!n.use.acquire) {
    const acqTokens = [...own()].sort((a, b) => spec(b).bonus - spec(a).bonus || spec(b).acquireRolls - spec(a).acquireRolls);
    const acqTargets = enemies()
      .filter(t => !t.acquired)
      .sort((a, b) => spec(b).vp - spec(a).vp || spec(a).av - spec(b).av);
    for (const t of acqTokens) {
      let acquired = false;
      for (const target of acqTargets) {
        const a: OAction = { kind: 'acquire', token: t.id, target: target.id };
        if (!actionError(n, a)) {
          n = act(n, a, random);
          acquired = true;
          while (n.use.acquireRemaining > 0) {
            const extra = enemies()
              .filter(x => !x.acquired && !actionError(n, { ...a, target: x.id }))
              .sort((x, y) => spec(y).vp - spec(x).vp)[0];
            if (!extra) break;
            n = act(n, { ...a, target: extra.id }, random);
          }
          // PRC #68 UAS Proliferation response after UAS acquire roll if unacquired targets remain in range!
          if (side === 'PRC' && spec(t).name.includes('UAS') && cardAvailableInHand(n, 'PRC', 68)) {
            const stillUnacq = enemies().some(x => !x.acquired && distance(t, x) <= spec(t).acquire);
            if (stillUnacq) {
              try {
                n = playEnabler(n, 68, {}, random);
              } catch {}
            }
          }
          break;
        }
      }
      if (acquired) break;
    }
  }
  if (hasBlockingWindow(n)) return n;

  if (!n.use.shoot) {
    // Rank ALL legal unit and site shots by expected VP / strategic value
    const shootCandidates: { action: OAction; score: number }[] = [];
    for (const t of own()) {
      const u = spec(t);
      for (const target of enemies().filter(x => x.acquired)) {
        const weapon = spec(target).kind === 'air' ? 'air' : 'surface';
        const a: OAction = { kind: 'shoot', token: t.id, target: target.id, weapon };
        if (!actionError(n, a)) {
          const hitNum = u[weapon]?.hit ?? 4;
          const sc = spec(target).vp * 15 + (5 - hitNum) * 3 + (spec(target).kind === 'air' ? 2 : 0);
          shootCandidates.push({ action: a, score: sc });
        }
      }
      for (const q of n.squadrons.filter(q => q.side === enemy && q.damage < 2)) {
        const a: OAction = { kind: 'shoot', token: t.id, target: `squad:${q.card}`, weapon: 'surface' };
        if (!actionError(n, a)) {
          // Killing an unactivated squadron is worth 6 VP; finishing a 1-dmg squadron is worth 2+ VP immediately
          const sc = !q.activated ? 62 : q.damage === 1 ? 52 : 24;
          shootCandidates.push({ action: a, score: sc });
        }
      }
      if (n.baseDamage[enemy] < 3) {
        const a: OAction = { kind: 'shoot', token: t.id, target: `base:${enemy}`, weapon: 'surface' };
        if (!actionError(n, a)) {
          shootCandidates.push({ action: a, score: 18 });
        }
      }
    }
    shootCandidates.sort((a, b) => b.score - a.score);
    if (shootCandidates.length) {
      n = act(n, shootCandidates[0].action, random);
    }
  }
  if (hasBlockingWindow(n)) return n;

  const acted = !!n.use.category || n.use.enabler;
  return endOfficialTurn(n, !acted);
}

export function allocateDamage(s: OfficialState, target: string): OfficialState {
  const n = structuredClone(s),
    p = n.pending;
  if (!p || p.amount < 1) return n;
  if (target === 'base') {
    if (p.location !== 'base' || n.baseDamage[p.side] >= 3)
      throw Error('No available base damage box at this location');
    n.baseDamage[p.side]++;
  } else if (target === 'infantry') {
    const inf = n.infantry.find(item => p.side === 'US' && item.location === p.location && item.damage < 2);
    if (!inf) throw Error('No Infantry Battalion damage box available at this location');
    inf.damage++;
  } else if (target.startsWith('squad:')) {
    if (p.airbaseOnly) throw Error('This strike only damages Airbase boxes, not squadrons');
    if (p.sof && p.side === 'US' && n.infantry.some(item => item.location === p.location && item.damage < 2)) {
      throw Error('Infantry Battalion shields squadrons at this location from SOF');
    }
    const targetCard = Number(target.slice(6));
    if (p.location === 'contingency' && p.card !== undefined && targetCard !== p.card)
      throw Error('Contingency Location attacks only hit the targeted squadron (no splash)');
    const q = n.squadrons.find(
      q => q.card === targetCard && q.side === p.side && q.location === p.location && q.damage < 2,
    );
    if (!q) throw Error('Choose an undestroyed squadron at the attacked location');
    q.damage++;
    if (q.damage === 2) {
      n.destroyedSquadrons = [...new Set([...n.destroyedSquadrons, q.card])];
      for (const t of n.tokens.filter(t => t.squadron === q.card && !t.destroyed && t.place === 'base')) destroy(n, t);
      if (!q.activated) {
        const u = units.find(u => u.id === card(q.card).unit)!;
        const count = availableUnitCount(n, u);
        for (let i = 0; i < count; i++) {
          const token: Token = {
            id: `destroyed-${q.card}-${i}`,
            unit: u.id,
            side: q.side,
            squadron: q.card,
            band: q.side === 'US' ? 0 : 6,
            place: 'base',
            acquired: false,
            airAmmo: 0,
            surfaceAmmo: 0,
            destroyed: false,
          };
          n.tokens.push(token);
          destroy(n, token);
        }
      }
    }
  } else throw Error('Unknown damage destination');

  p.amount--;
  log(n, `Allocated 1 damage to ${target}; ${p.amount} remaining`);
  if (!p.amount || !hasAvailableSiteBoxes(n, p)) n.pending = null;
  return n;
}

export function dismissDamage(s: OfficialState, reason: string): OfficialState {
  if (!reason.trim()) throw Error('Record the response card or reason for unused/cancelled damage');
  const n = structuredClone(s);
  n.pending = null;
  log(n, `Instructor damage ruling: ${reason}`);
  return n;
}

export function manualCard(s: OfficialState, id: number, ruling: string): OfficialState {
  const n = structuredClone(s),
    c = card(id);
  if (n.phase !== 'play') throw Error('Cards can only be played during a turn');
  if (!ruling.trim() || !c || c.kind !== 'Enabler' || !cardAvailableInHand(n, c.faction, id))
    throw Error('Choose available card and record the ruling');
  if (c.faction !== n.active && !c.use.includes('Resp')) throw Error('Only response cards may be played out of turn');
  if (!c.use.includes('Resp') && n.use.enabler) throw Error('Enabler action already used');
  markCardUsed(n, id);
  if (c.faction === n.active && !c.use.includes('Resp')) n.use.enabler = true;
  log(n, `MANUAL #${id} ${c.name}: ${ruling}. Apply any required state corrections with instructor controls.`);
  return n;
}

export function parseOfficial(raw: string): OfficialState {
  const s = JSON.parse(raw);
  if (s?.version === 2) {
    if (s.decksByATO === undefined) s.decksByATO = {};
    if (s.scoreAdjustments === undefined) s.scoreAdjustments = { US: 0, PRC: 0 };
    if (s.watch === undefined) s.watch = false;
    if (s.cpuDifficulty === undefined) s.cpuDifficulty = 'hard';
    if (s.squadronLosses === undefined) s.squadronLosses = {};
    if (s.pendingAcquire === undefined) s.pendingAcquire = null;
    if (s.rolls === undefined) s.rolls = [];
    if (s.discarded === undefined) s.discarded = [];
    if (s.infantry === undefined) s.infantry = [];
    if (s.crewChiefSquadron === undefined) s.crewChiefSquadron = null;
    if (s.munitionsUpgradeSquadron === undefined) s.munitionsUpgradeSquadron = null;
    if (s.pendingAttack === undefined) s.pendingAttack = null;
    if (s.pendingRemove === undefined) s.pendingRemove = null;
    if (s.pendingDiscard === undefined) s.pendingDiscard = null;
    if (s.pendingReaction === undefined) s.pendingReaction = null;
    if (s.pendingCardCancel === undefined) s.pendingCardCancel = null;
  }
  if (s?.version !== 2) throw Error('Not a source-backed SOS session');
  const isSide = (x: unknown) => x === 'US' || x === 'PRC';
  const integer = (x: unknown) => Number.isInteger(x) && Number(x) >= 0;
  for (const k of Object.keys(officialInitial())) if (!(k in s)) throw Error(`Missing ${k}`);
  if (
    !isSide(s.human) ||
    !isSide(s.active) ||
    !isSide(s.first) ||
    !['setup', 'initiative', 'intel', 'play', 'score', 'finished'].includes(s.phase) ||
    ![1, 2].includes(s.ato) ||
    !integer(s.turn) ||
    typeof s.cpu !== 'boolean' ||
    typeof s.paused !== 'boolean' ||
    !['Practice', 'Competition'].includes(s.mode)
  )
    throw Error('Invalid campaign');
  for (const f of ['US', 'PRC'] as const) {
    if (
      !Array.isArray(s.decks[f]) ||
      s.decks[f].some((id: number) => !cards.some(c => c.id === id && c.faction === f && ['Enabler', 'Squadron'].includes(c.kind))) ||
      !integer(s.cyber[f]) ||
      s.cyber[f] > 4 ||
      !integer(s.scores[f]) ||
      !integer(s.baseDamage[f]) ||
      s.baseDamage[f] > 3 ||
      !Array.isArray(s.atoScores[f]) ||
      s.atoScores[f].some((x: unknown) => !integer(x)) ||
      typeof s.intel[f] !== 'boolean' ||
      !Array.isArray(s.intelSeen[f])
    )
      throw Error('Invalid faction state');
  }
  if (
    !Array.isArray(s.tokens) ||
    new Set(s.tokens.map((t: Token) => t.id)).size !== s.tokens.length ||
    s.tokens.some(
      (t: Token) =>
        typeof t.id !== 'string' ||
        !units.some(u => u.id === t.unit && u.faction === t.side) ||
        !Number.isInteger(t.band) ||
        t.band < 0 ||
        t.band > 6 ||
        !['board', 'base', 'standoff', 'graveyard'].includes(t.place) ||
        typeof t.destroyed !== 'boolean' ||
        typeof t.acquired !== 'boolean' ||
        !integer(t.airAmmo) ||
        !integer(t.surfaceAmmo),
    )
  )
    throw Error('Invalid tokens');
  if (
    !Array.isArray(s.squadrons) ||
    s.squadrons.some(
      (q: Squadron) =>
        !cards.some(c => c.id === q.card && c.kind === 'Squadron' && c.faction === q.side) ||
        !integer(q.damage) ||
        q.damage > 2 ||
        !['base', 'contingency'].includes(q.location) ||
        typeof q.activated !== 'boolean',
    )
  )
    throw Error('Invalid squadrons');
  for (const k of ['spent', 'used', 'effects', 'destroyedSquadrons', 'discarded'])
    if (!Array.isArray(s[k]) || s[k].some((id: number) => !cards.some(c => c.id === id)))
      throw Error('Invalid card tracking');
  if (
    !Array.isArray(s.history) ||
    s.history.some((x: unknown) => typeof x !== 'string') ||
    typeof s.notes !== 'string' ||
    typeof s.title !== 'string' ||
    !s.use ||
    !['activate', 'mas', null].includes(s.use.category) ||
    ['move', 'acquire', 'shoot', 'enabler'].some(k => typeof s.use[k] !== 'boolean') ||
    !integer(s.use.acquireRemaining) ||
    s.use.acquireRemaining > 3 ||
    !integer(s.passes) ||
    ![null, 'US', 'PRC', 'Draw'].includes(s.winner)
  )
    throw Error('Invalid turn data');
  if (
    !s.clock ||
    ['atoDeadline', 'turnDeadline'].some(k => s.clock[k] !== null && !Number.isFinite(s.clock[k])) ||
    typeof s.clock.expired !== 'boolean' ||
    ![null, 'US', 'PRC'].includes(s.clock.finalSide)
  )
    throw Error('Invalid clocks');
  if (s.pendingAcquire !== null && (!isSide(s.pendingAcquire.side) || !integer(s.pendingAcquire.remaining) || s.pendingAcquire.remaining > 4))
    throw Error('Invalid acquisition window');
  if (
    s.pending !== null &&
    (!isSide(s.pending.side) ||
      !['base', 'contingency'].includes(s.pending.location) ||
      !integer(s.pending.amount) ||
      s.pending.amount > 4 ||
      (s.pending.card !== undefined && !cards.some(c => c.id === s.pending.card && c.kind === 'Squadron')))
  )
    throw Error('Invalid pending damage');
  if (!s.decksByATO || Object.values(s.decksByATO).some(d => !Array.isArray(d) || d.some(id => !cards.some(c => c.id === id))))
    throw Error('Invalid deck history');
  if (!Array.isArray(s.rolls)) throw Error('Invalid roll log');
  if (!s.losses || Object.values(s.losses).some(x => !integer(x))) throw Error('Invalid losses');
  return s;
}

export function officialWorksheet(s: OfficialState) {
  return `AFWI COA Lab — SOS source-backed tabletop record\n${s.title}\nAttrition / Standard\n\n${(['US', 'PRC'] as const)
    .map(
      side =>
        `${side}\n${[1, 2]
          .map(
            a =>
              `ATO ${a}\n${(s.decksByATO[`${side}-${a}`] || (s.ato === a ? s.decks[side] : [])).map(id => `#${id} ${card(id).name}`).join('\n') || 'Not yet selected / not captured in older save'}`,
          )
          .join('\n\n')}\nATO VP: ${s.atoScores[side].join(' / ')}; campaign ${s.scores[side]}`,
    )
    .join(
      '\n\n',
    )}\n\nDescription and execution notes\n${s.notes}\n\nResult: ${s.winner || 'In progress'} ${s.reason}\n\nHistory\n${s.history.join('\n')}\n\nImplementation status: source-backed SOS rules with all 68 enabler cards and declared-attack missile defense automated.`;
}

export function instructorGenerate(s: OfficialState, unitId: string, band: number, ruling: string): OfficialState {
  if (!ruling.trim()) throw Error('Record the enabler and ruling');
  const u = units.find(u => u.id === unitId);
  if (!u || !Number.isInteger(band) || band < 0 || band > 6) throw Error('Choose a sourced unit and band');
  const n = structuredClone(s);
  const count = availableUnitCount(n, u);
  if (!count) throw Error('No tokens of this type available');
  for (let i = 0; i < count; i++)
    n.tokens.push({
      id: `manual-${Date.now()}-${n.tokens.length}-${i}`,
      unit: u.id,
      side: u.faction,
      squadron: null,
      band: u.kind === 'ground' ? (u.faction === 'US' ? 0 : 6) : band,
      place: u.kind === 'ground' ? 'base' : 'board',
      acquired: false,
      airAmmo: ammo(u, 'air'),
      surfaceAmmo: ammo(u, 'surface'),
      destroyed: false,
    });
  log(n, `INSTRUCTOR generated ${count} ${u.name}: ${ruling}`);
  return n;
}

export function resolveEnablerAcquisition(s: OfficialState, id: string): OfficialState {
  const n = structuredClone(s),
    p = n.pendingAcquire;
  if (!p) return n;
  const t = n.tokens.find(
    t => t.id === id && t.side !== p.side && !t.destroyed && !t.acquired && (t.place !== 'base' || spec(t).kind === 'ground'),
  );
  if (!t) throw Error('Choose an eligible unacquired enemy token');
  t.acquired = true;
  p.remaining--;
  log(n, `${p.side} enabler acquired ${spec(t).name}; ${p.remaining} remaining`);
  const more = n.tokens.some(
    x => x.side !== p.side && !x.destroyed && !x.acquired && (x.place !== 'base' || spec(x).kind === 'ground'),
  );
  if (!p.remaining || !more) n.pendingAcquire = null;
  return n;
}

export function stepWatchAgent(s: OfficialState, random?: () => number): OfficialState {
  if (s.phase !== 'play') return s;
  let n = structuredClone(s);
  if (n.pendingCardCancel) {
    return resolvePendingCardCancel(n, n.pendingCardCancel.cancelCards[0] ?? null, random);
  }
  if (n.pendingAttack) {
    const pa = n.pendingAttack;
    if (pa.declaredDefense === undefined) {
      const tgtTok =
        !pa.target.startsWith('base:') && !pa.target.startsWith('squad:')
          ? n.tokens.find(x => x.id === pa.target)
          : undefined;
      const tgtBand =
        pa.target.startsWith('base:') || pa.target.startsWith('squad:')
          ? pa.defenderSide === 'US'
            ? 0
            : 6
          : tgtTok?.band ?? 0;
      const defs = missileDefenders(n, { band: pa.fromBand }, { side: pa.defenderSide, band: tgtBand });
      const best = pickBestDefender(defs);
      return resolvePendingAttack(n, { defendWith: best ? best.id : null }, random);
    }
    const cancelId = pa.attackerSide === 'US' ? 29 : 79;
    if (cardAvailableInHand(n, pa.attackerSide, cancelId)) {
      return resolvePendingAttack(n, { cancelMdCard: cancelId }, random);
    }
    const cpuAtkTok = pa.token ? n.tokens.find(x => x.id === pa.token) : undefined;
    if (
      pa.attackerSide === 'US' &&
      pa.weapon === 'surface' &&
      cpuAtkTok &&
      spec(cpuAtkTok).kind === 'air' &&
      cardAvailableInHand(n, 'US', 13)
    ) {
      return resolvePendingAttack(n, { forwardObservers: true }, random);
    }
    return resolvePendingAttack(n, {}, random);
  }
  if (n.pendingReaction) {
    return resolvePendingReaction(n, n.pendingReaction.options[0] ?? null);
  }
  if (n.pendingRemove) {
    const pr = n.pendingRemove;
    const opp = other(pr.side);
    const eligible = n.tokens
      .filter(
        t =>
          t.side === opp &&
          !t.destroyed &&
          (t.place !== 'base' || spec(t).kind === 'ground') &&
          (!pr.uasOnly || spec(t).name.includes('UAS')) &&
          (!pr.shipOnly || (spec(t).kind === 'ship' && t.place === 'board')),
      )
      .sort((a, b) => spec(b).vp - spec(a).vp);
    if (!eligible.length) {
      n.pendingRemove = null;
      return n;
    }
    return resolvePendingRemove(n, eligible[0].id);
  }
  if (n.pendingDiscard) {
    const pd = n.pendingDiscard;
    const hand = n.decks[pd.victimSide].filter(
      cid => card(cid).kind === 'Enabler' && cardAvailableInHand(n, pd.victimSide, cid),
    );
    if (!hand.length) {
      n.pendingDiscard = null;
      return n;
    }
    return resolvePendingDiscard(n, hand[hand.length - 1]);
  }
  if (n.pendingAcquire) {
    const opp = other(n.pendingAcquire.side);
    const unacq = n.tokens
      .filter(t => t.side === opp && !t.destroyed && !t.acquired && (t.place !== 'base' || spec(t).kind === 'ground'))
      .sort((a, b) => spec(b).vp - spec(a).vp || spec(b).av - spec(a).av);
    if (!unacq.length) {
      n.pendingAcquire = null;
      return n;
    }
    return resolveEnablerAcquisition(n, unacq[0].id);
  }
  if (n.pending) {
    const p = n.pending;
    if (p.side === 'US') {
      const cancelCard = [38, 39, 29].find(cid => cardAvailableInHand(n, 'US', cid));
      if (cancelCard && p.amount >= 2) {
        return playEnabler(n, cancelCard, {}, random);
      }
    }
    const infAtLoc = n.infantry.find(inf => p.side === 'US' && inf.location === p.location && inf.damage < 2);
    const sofShielded = !!(p.sof && infAtLoc);
    if (!p.airbaseOnly && !sofShielded) {
      const sqs = n.squadrons
        .filter(
          q =>
            q.side === p.side &&
            q.location === p.location &&
            q.damage < 2 &&
            (p.location !== 'contingency' || p.card === undefined || q.card === p.card),
        )
        .sort((a, b) => b.damage - a.damage || (a.activated ? 0 : 1) - (b.activated ? 0 : 1));
      if (sqs.length) return allocateDamage(n, `squad:${sqs[0].card}`);
    }
    if (p.location === 'base' && n.baseDamage[p.side] < 3) return allocateDamage(n, 'base');
    if (infAtLoc) return allocateDamage(n, 'infantry');
    n.pending = null;
    return n;
  }

  // Temporarily set human to other(active) so officialCPU plays for active side!
  const prevHuman = n.human;
  const prevCpu = n.cpu;
  const prevPaused = n.paused;
  n.human = other(n.active);
  n.cpu = true;
  n.paused = false;
  n = officialCPU(n, random);
  n.human = prevHuman;
  n.cpu = prevCpu;
  n.paused = prevPaused;
  return n;
}

export function formatStateForAI(s: OfficialState): string {
  const viewer: Side = s.cpu && !s.watch ? s.human : s.active;
  const usLive = liveScoreBreakdown(s, 'US');
  const prcLive = liveScoreBreakdown(s, 'PRC');
  const lines: string[] = [
    `AFWI COA LAB — STATE FOR AI COACHING`,
    `Mode: ${s.mode} | ATO: ${s.ato}/2 | Turn: ${s.turn} | Phase: ${s.phase} | Active: ${s.active} | Viewing as: ${viewer}`,
    `Live VP: US ${usLive.projectedTotal} (this ATO +${usLive.currentAtoVp}) vs PRC ${prcLive.projectedTotal} (this ATO +${prcLive.currentAtoVp})`,
    `Cyber Track: US ${s.cyber.US}/4 | PRC ${s.cyber.PRC}/4 | Base Damage: US ${s.baseDamage.US}/3 | PRC ${s.baseDamage.PRC}/3`,
    `Active Effects: ${s.effects.map(id => `#${id} ${card(id).name}`).join(', ') || 'None'}`,
    '',
    `TOKENS ON BOARD:`,
    ...s.tokens
      .filter(t => !t.destroyed && !(t.place === 'base' && spec(t).kind === 'ship'))
      .map(t => {
        const vis = t.side === viewer || t.acquired;
        const u = spec(t);
        return `- [${t.id}] ${t.side} ${vis ? u.name : 'Unacquired token'} | band ${t.band} (${t.place}) | ${
          vis ? `AV ${u.av} | ammo ${t.airAmmo}/${t.surfaceAmmo}` : `AV ${u.av}`
        }`;
      }),
    '',
    `${viewer} HAND (Enablers available):`,
    ...s.decks[viewer]
      .filter(id => card(id).kind === 'Enabler' && cardAvailableInHand(s, viewer, id))
      .map(id => `- #${id} ${card(id).name} (${card(id).use}): ${card(id).description}`),
    '',
    `INTEL REVEALED TO ${viewer}:`,
    ...(s.intelSeen[viewer].length
      ? s.intelSeen[viewer].map(id => `- #${id} ${card(id).name}: ${card(id).description}`)
      : ['- None']),
  ];

  if (s.pendingAttack) {
    lines.push(
      '',
      `OPEN WINDOW: Attack Declared (${s.pendingAttack.attackerSide} -> ${s.pendingAttack.target}). ${
        s.pendingAttack.declaredDefense === undefined
          ? `${s.pendingAttack.defenderSide} must Defend or Decline.`
          : `${s.pendingAttack.attackerSide} may cancel Missile Defense or Roll Hit.`
      }`,
    );
  } else if (s.phase === 'play' && !hasBlockingWindow(s)) {
    lines.push(
      '',
      `TURN USAGE: category=${s.use.category || 'none'} (move=${s.use.move}, acquire=${s.use.acquire}, shoot=${s.use.shoot}, enabler=${s.use.enabler})`,
    );
  }
  lines.push('', 'Ask: What is my best move / enabler / target priority this turn?');
  return lines.join('\n');
}
