import React, { useEffect, useState } from 'react';
import { officialCards, units, automatedCards, type Side } from './official-data';
import {
  officialInitial, prepareOfficial, initiativeRoll, chooseFirst, playIntel,
  activate, activationError, actionError, act, playEnabler, endOfficialTurn,
  nextOfficialATO, finishOfficial, tickOfficial, officialCPU, parseOfficial,
  officialWorksheet, other, spec, card, missileDefenders, allocateDamage,
  dismissDamage, manualCard, resolveEnablerAcquisition, instructorGenerate,
  type OfficialState, type OAction, type Token, type RollRecord,
} from './official-engine';
import { SetupWizard, SetupProgress } from './SetupWizard';
import { CardArt, CardMagnifierProvider, CardPreviewChip, SquadBack, TokenArt } from './CardArt';
import { ArtworkProvider, ArtworkManager } from './ArtworkLibrary';

const KEY = 'afwi-sos-sourced-v2';

type DragItem =
  | { type: 'token'; tokenId: string }
  | { type: 'squadron'; cardId: number; relaunch?: boolean }
  | { type: 'enabler'; cardId: number };

const clock = (deadline: number | null, now: number) => {
  const seconds = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0;
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
};

function DiceValidationTray({
  rolls,
  inspectedId,
  onInspect,
}: {
  rolls: RollRecord[];
  inspectedId: string;
  onInspect: (id: string) => void;
}) {
  if (!rolls.length) {
    return (
      <section className="panel dice-tray empty-dice-tray" aria-label="Dice and rule validation">
        <div className="dice-empty-row">
          <span className="d4-prism placeholder">D4</span>
          <div>
            <strong>Dice & Card Validation Ready</strong>
            <p className="muted" style={{ margin: 0 }}>
              Every D4 roll (Acquire, Shoot, Damage, Cyber, Intel, Relaunch, Contingency) displays its rolled dice and validated card requirements here.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const recent = rolls.slice(-6).reverse();
  const activeRoll = recent.find(r => r.id === inspectedId) || recent[0];
  const keptIndex =
    activeRoll.dice.length > 1
      ? activeRoll.dice.findIndex(v => v === activeRoll.picked)
      : 0;

  return (
    <section className="panel dice-tray" aria-label="Dice and rule validation">
      <div className="dice-main" key={activeRoll.id}>
        <div className="d4-cluster" aria-label={`Rolled ${activeRoll.dice.join(' and ')} (${activeRoll.mode})`}>
          {activeRoll.dice.map((val, idx) => {
            const kept = activeRoll.kind === 'Initiative' || idx === keptIndex;
            return (
              <div key={idx} className={`d4-die ${kept ? 'kept' : 'dropped'} ${activeRoll.side}`}>
                <span className="d4-shape" aria-hidden="true">▲</span>
                <strong className="d4-num">{val}</strong>
                <small>
                  {activeRoll.kind === 'Initiative'
                    ? idx === 0
                      ? 'US D4'
                      : 'PRC D4'
                    : activeRoll.dice.length > 1
                      ? kept
                        ? 'Kept'
                        : 'Dropped'
                      : '1D4'}
                </small>
              </div>
            );
          })}
          {activeRoll.bonus !== 0 && (
            <div className="d4-bonus">
              <strong>+{activeRoll.bonus}</strong>
              <small>Bonus</small>
            </div>
          )}
        </div>

        <div className="dice-details">
          <div className="dice-header-row">
            <span className={`roll-verdict ${activeRoll.success === true ? 'pass' : activeRoll.success === false ? 'fail' : 'info'}`}>
              {activeRoll.success === true
                ? `✓ ${activeRoll.kind === 'Acquire' ? 'ACQUIRED' : activeRoll.kind === 'Shoot' ? 'HIT' : 'SUCCESS'}`
                : activeRoll.success === false
                  ? `✗ ${activeRoll.kind === 'Shoot' ? 'MISSED' : 'FAILED'}`
                  : `◈ ${activeRoll.kind.toUpperCase()}`}
            </span>
            <strong className="dice-actor">{activeRoll.actor}</strong>
            {activeRoll.target && <span className="dice-target">→ {activeRoll.target}</span>}
            <span className="dice-mode-tag">{activeRoll.mode}</span>
          </div>

          <div className="dice-formula-row">
            <code className="dice-formula">{activeRoll.comparison}</code>
            <span className="dice-outcome-text">{activeRoll.outcome}</span>
          </div>

          <ul className="dice-checks" aria-label="Validated card requirements">
            {activeRoll.checks.map((chk, idx) => (
              <li key={idx}>{chk}</li>
            ))}
          </ul>
        </div>
      </div>

      {recent.length > 1 && (
        <div className="dice-history-strip" aria-label="Recent dice rolls">
          <span className="muted">Recent rolls:</span>
          {recent.map(r => (
            <button
              key={r.id}
              type="button"
              className={`dice-pill ${r.id === activeRoll.id ? 'active' : ''} ${r.success === true ? 'pass' : r.success === false ? 'fail' : 'info'}`}
              onClick={() => onInspect(r.id === recent[0].id ? '' : r.id)}
            >
              {r.side} {r.kind} [{r.dice.join(',')}] {r.success === true ? '✓' : r.success === false ? '✗' : '◈'}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export default function OfficialGame({
  human,
  cpu,
  mode,
  onClose,
}: {
  human: Side;
  cpu: boolean;
  mode: 'Practice' | 'Competition';
  onClose: () => void;
}) {
  const [s, set] = useState<OfficialState>(() => {
    try {
      return parseOfficial(localStorage.getItem(KEY) || '');
    } catch {
      return officialInitial(human, cpu, mode);
    }
  });
  const [selected, S] = useState('');
  const [target, T] = useState('');
  const [squad, Q] = useState(0);
  const [band, B] = useState(1);
  const [weapon, W] = useState<'air' | 'surface'>('air');
  const [defense, Defense] = useState('');
  const [ruling, Ruling] = useState('');
  const [message, M] = useState('');
  const [view, V] = useState('Play');
  const [now, Now] = useState(Date.now());
  const [bid, Bid] = useState<number[]>([]);
  const [otherBid, OtherBid] = useState<number[]>([]);
  const [adv, Adv] = useState(false);
  const [dis, Dis] = useState(false);
  const [enabler, Enabler] = useState(0);
  const [unitId, UnitId] = useState(units[0].id);
  const [stateEdit, StateEdit] = useState('');
  const [undo, U] = useState<OfficialState[]>([]);
  const [setupRevision, restartSetup] = useState(0);
  const [dragItem, setDragItem] = useState<DragItem | null>(null);
  const [dragOverZone, setDragOverZone] = useState<number | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string>('');
  const [dragBoardEnabler, setDragBoardEnabler] = useState(false);
  const [inspectedRollId, setInspectedRollId] = useState('');

  const viewer = s.cpu ? s.human : s.active;
  const turnKey = [s.ato, s.turn, s.active].join('-');
  const [revealedTurn, revealTurn] = useState('');

  useEffect(() => {
    S('');
    T('');
    Q(0);
    B(s.active === 'US' ? 1 : 5);
    Defense('');
    Adv(false);
    Dis(false);
    setDragItem(null);
    setDragOverZone(null);
    setDragOverTarget('');
    setDragBoardEnabler(false);
  }, [turnKey, setupRevision]);

  const update = (f: (s: OfficialState) => OfficialState) => {
    try {
      const n = f(s);
      U(p => [...p.slice(-29), s]);
      set(n);
      setInspectedRollId('');
      M('');
    } catch (e) {
      M(String(e));
    }
  };

  const edit = (f: (n: OfficialState) => void) =>
    update(s => {
      const n = structuredClone(s);
      f(n);
      return n;
    });

  const download = (name: string, value: string) => {
    const url = URL.createObjectURL(
      new Blob([value], { type: name.endsWith('.json') ? 'application/json' : 'text/plain' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      M('Local save unavailable; export a session file.');
    }
  }, [s]);

  useEffect(() => {
    const id = setInterval(() => {
      const time = Date.now();
      Now(time);
      set(p => tickOfficial(p, time));
    }, 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!s.cpu || s.paused || s.phase !== 'play' || s.active === s.human || s.pending || s.pendingAcquire) return;
    const id = setTimeout(() => {
      set(p => {
        try {
          return officialCPU(p);
        } catch (e) {
          M(`CPU paused: ${e}`);
          return { ...p, paused: true };
        }
      });
    }, 1000);
    return () => clearTimeout(id);
  }, [s.cpu, s.paused, s.phase, s.active, s.turn, s.pending, s.pendingAcquire, s.human]);

  const busy = s.cpu && s.active !== s.human;
  const canAct = s.phase === 'play' && !busy && !s.pending && !s.pendingAcquire;
  const enemy = other(s.active);

  // Active token (either being dragged or clicked/selected)
  const activeTokenId = dragItem?.type === 'token' ? dragItem.tokenId : selected;
  const token = s.tokens.find(t => t.id === activeTokenId);
  const selectedToken = s.tokens.find(t => t.id === selected);
  const tokenVisible = !!selectedToken && (selectedToken.side === viewer || selectedToken.acquired);

  // Active squadron (either being dragged or selected for deployment)
  const activeSquadId = dragItem?.type === 'squadron' ? dragItem.cardId : squad;
  const activeSquadRelaunch = dragItem?.type === 'squadron' ? !!dragItem.relaunch : false;

  const targetToken = s.tokens.find(t => t.id === target);
  const targetSquad = target.startsWith('squad:') ? s.squadrons.find(q => q.card === Number(target.slice(6))) : null;
  const proxy =
    targetToken || (selectedToken && target && (target.startsWith('base:') || targetSquad))
      ? targetToken || { ...selectedToken!, side: enemy, band: enemy === 'US' ? 0 : 6 }
      : undefined;
  const defenders = selectedToken && proxy ? missileDefenders(s, selectedToken, proxy) : [];
  const activeDefense = defenders.some(d => d.id === defense) ? defense : '';

  const selectTarget = (nextTarget: string) => {
    T(nextTarget);
    Defense('');
    if (nextTarget.startsWith('base:') || nextTarget.startsWith('squad:')) {
      W('surface');
    } else {
      const tt = s.tokens.find(t => t.id === nextTarget);
      if (tt) W(spec(tt).kind === 'air' ? 'air' : 'surface');
    }
  };

  const selectFriendlyToken = (id: string) => {
    S(prev => (prev === id ? '' : id));
    Q(0);
    Defense('');
  };

  const selectSquadron = (cardId: number) => {
    Q(prev => (prev === cardId ? 0 : cardId));
    S('');
    Defense('');
  };

  const action = (kind: OAction['kind'], overrides?: Partial<OAction>): OAction => ({
    kind,
    token: selected,
    target,
    band,
    standoff: false,
    weapon,
    defense: activeDefense || undefined,
    advantage: adv,
    disadvantage: dis,
    ...overrides,
  });

  const run = (kind: OAction['kind'], overrides?: Partial<OAction>) => {
    if (canAct) update(p => act(p, action(kind, overrides)));
  };

  const valid = (kind: OAction['kind'], overrides?: Partial<OAction>) =>
    canAct && !actionError(s, action(kind, overrides));

  // Compute live board highlights for the selected or dragged token / squadron
  const canTokenMoveToBand = (tokId: string, b: number) => {
    if (!canAct) return false;
    const toStandoff = (b === 0 && s.active === 'US') || (b === 6 && s.active === 'PRC');
    if (!toStandoff && (b < 1 || b > 5)) return false;
    return !actionError(s, { kind: 'move', token: tokId, band: b, standoff: toStandoff });
  };

  const canSquadDeployToBand = (cardId: number, b: number, relaunch = false) => {
    if (!canAct || !cardId) return false;
    const q = s.squadrons.find(item => item.card === cardId);
    if (!q || q.side !== s.active) return false;
    const u = units.find(item => item.id === card(cardId).unit);
    if (!u) return false;
    const homeBase = s.active === 'US' ? 0 : 6;
    const firstBand = s.active === 'US' ? 1 : 5;
    if (relaunch) {
      return b === firstBand && !activationError(s, cardId, firstBand, false, true);
    }
    if (u.kind === 'ground') {
      return b === homeBase && !activationError(s, cardId, firstBand, false, false);
    }
    if (b === homeBase) {
      return !activationError(s, cardId, firstBand, true, false);
    }
    if (b >= 1 && b <= 5) {
      return !activationError(s, cardId, b, false, false);
    }
    return false;
  };

  const deploySquadToBand = (cardId: number, b: number, relaunch = false) => {
    const u = units.find(item => item.id === card(cardId).unit);
    if (!u) return;
    const homeBase = s.active === 'US' ? 0 : 6;
    const firstBand = s.active === 'US' ? 1 : 5;
    if (relaunch) {
      update(n => activate(n, cardId, firstBand, false, true));
      Q(0);
      return;
    }
    if (u.kind === 'ground') {
      update(n => activate(n, cardId, firstBand, false, false));
      Q(0);
      return;
    }
    if (b === homeBase) {
      update(n => activate(n, cardId, firstBand, true, false));
      Q(0);
      return;
    }
    if (b >= 1 && b <= 5) {
      B(b);
      update(n => activate(n, cardId, b, false, false));
      Q(0);
    }
  };

  const canTokenAcquireTarget = (tokId: string, targetId: string) =>
    canAct && !actionError(s, { kind: 'acquire', token: tokId, target: targetId, advantage: adv, disadvantage: dis });

  const canTokenShootTarget = (tokId: string, targetId: string) => {
    if (!canAct) return false;
    const shooter = s.tokens.find(t => t.id === tokId);
    if (!shooter) return false;
    const isSite = targetId.startsWith('base:') || targetId.startsWith('squad:');
    const tt = isSite ? undefined : s.tokens.find(t => t.id === targetId);
    const autoWeapon: 'air' | 'surface' = isSite ? 'surface' : tt && spec(tt).kind === 'air' ? 'air' : 'surface';
    const targetProxy = tt || { ...shooter, side: enemy, band: enemy === 'US' ? 0 : 6 };
    const defs = missileDefenders(s, shooter, targetProxy);
    const defId = defs.some(d => d.id === defense) ? defense : undefined;
    return !actionError(s, {
      kind: 'shoot',
      token: tokId,
      target: targetId,
      weapon: autoWeapon,
      defense: defId,
      advantage: adv,
      disadvantage: dis,
    });
  };

  // Resolve which friendly token executes an on-card Acquire / Shoot button click
  const resolveAcquirerForTarget = (targetId: string): Token | undefined => {
    if (!canAct) return undefined;
    if (token && canTokenAcquireTarget(token.id, targetId)) return token;
    return s.tokens
      .filter(ft => ft.side === s.active && !ft.destroyed && canTokenAcquireTarget(ft.id, targetId))
      .sort((a, b) => spec(b).bonus - spec(a).bonus || spec(b).acquireRolls - spec(a).acquireRolls)[0];
  };

  const resolveShooterForTarget = (targetId: string): Token | undefined => {
    if (!canAct) return undefined;
    const isSite = targetId.startsWith('base:') || targetId.startsWith('squad:');
    const tt = isSite ? undefined : s.tokens.find(t => t.id === targetId);
    const autoW: 'air' | 'surface' = isSite ? 'surface' : tt && spec(tt).kind === 'air' ? 'air' : 'surface';
    if (token && canTokenShootTarget(token.id, targetId)) return token;
    return s.tokens
      .filter(ft => ft.side === s.active && !ft.destroyed && canTokenShootTarget(ft.id, targetId))
      .sort((a, b) => (spec(a)[autoW]?.hit ?? 9) - (spec(b)[autoW]?.hit ?? 9))[0];
  };

  const executeDirectAcquire = (acquirer: Token, targetTok: Token) => {
    S(acquirer.id);
    Q(0);
    selectTarget(targetTok.id);
    update(n =>
      act(n, {
        kind: 'acquire',
        token: acquirer.id,
        target: targetTok.id,
        advantage: adv,
        disadvantage: dis,
      }),
    );
  };

  const executeDirectShoot = (shooter: Token, targetId: string) => {
    const isSite = targetId.startsWith('base:') || targetId.startsWith('squad:');
    const tt = isSite ? undefined : s.tokens.find(t => t.id === targetId);
    const autoW: 'air' | 'surface' = isSite ? 'surface' : tt && spec(tt).kind === 'air' ? 'air' : 'surface';
    const targetProxy = tt || { ...shooter, side: enemy, band: enemy === 'US' ? 0 : 6 };
    const defs = missileDefenders(s, shooter, targetProxy);
    const defId = defs.some(d => d.id === defense) ? defense : undefined;
    S(shooter.id);
    Q(0);
    selectTarget(targetId);
    update(n =>
      act(n, {
        kind: 'shoot',
        token: shooter.id,
        target: targetId,
        weapon: autoW,
        defense: defId,
        advantage: adv,
        disadvantage: dis,
      }),
    );
  };

  const enablerBlocked = (id: number) =>
    !canAct ||
    s.used.includes(id) ||
    s.spent.includes(id) ||
    !automatedCards.has(id) ||
    ([21, 83].includes(id) && s.cyber[s.active] <= 0) ||
    ([21, 31, 70, 73, 83, 94].includes(id) &&
      !s.tokens.some(t => !t.destroyed && t.side !== s.active && !t.acquired && (t.place !== 'base' || spec(t).kind === 'ground'))) ||
    ([33, 82].includes(id) && s.cyber[enemy] <= 0);

  const clearDrag = () => {
    setDragItem(null);
    setDragOverZone(null);
    setDragOverTarget('');
    setDragBoardEnabler(false);
  };

  const parseDragPayload = (e: React.DragEvent): DragItem | null => {
    if (dragItem) return dragItem;
    try {
      return JSON.parse(e.dataTransfer.getData('text/plain')) as DragItem;
    } catch {
      return null;
    }
  };

  const reset = () => {
    if (confirm('Start a new source-backed campaign? Export this campaign to keep a backup.')) {
      U(p => [...p, s]);
      set(officialInitial(s.human, s.cpu, s.mode));
      restartSetup(value => value + 1);
      S('');
      T('');
      Q(0);
      Defense('');
      Bid([]);
      OtherBid([]);
      V('Play');
    }
  };

  const targetName = (t: Token) =>
    `${t.side} ${t.acquired ? spec(t).name : 'unacquired token'} · ${t.place === 'standoff' ? 'standoff' : `band ${t.band}`} · AV ${spec(t).av}`;

  const hiddenPassPlay = !s.cpu && s.phase === 'play' && revealedTurn !== turnKey;

  const friendlySquadrons = s.squadrons.filter(q => q.side === (s.cpu ? s.human : s.active));
  const enemySquadrons = s.squadrons.filter(q => q.side !== (s.cpu ? s.human : s.active));
  const validMoveBands = selectedToken ? [0, 1, 2, 3, 4, 5, 6].filter(b => canTokenMoveToBand(selectedToken.id, b)) : [];

  const bandLabel = (b: number) =>
    b === 0 ? 'US Base / Standoff' : b === 6 ? 'PRC Base / Standoff' : `Band ${b} (PRC ${6 - b})`;

  // Helpful guidance prompt for the current moment in the turn
  const turnGuidance = (() => {
    if (busy) return 'CPU is resolving its turn automatically…';
    if (s.pendingAcquire) return `Select ${s.pendingAcquire.remaining} unacquired enemy token(s) highlighted above.`;
    if (s.pending) return `Allocate ${s.pending.amount} remaining site damage above (or record a response ruling).`;
    if (s.passes === 1) return 'Opponent passed last turn — passing now ends this ATO, or take an action to continue.';
    if (s.use.category === 'activate') {
      return s.use.enabler
        ? 'Squadron & enabler played. Review the board and click End turn.'
        : 'Squadron deployed (MAS locked this turn). Optionally play an Enabler below, or End turn.';
    }
    if (activeSquadId) {
      return 'Drag the selected squadron onto a highlighted deployment band, or click a highlighted band.';
    }
    if (selectedToken) {
      return 'Drag your selected token to a green band to move, or drag/click an enemy target to acquire or shoot.';
    }
    if (s.tokens.some(t => t.side === s.active && !t.destroyed && (t.place !== 'base' || spec(t).kind === 'ground'))) {
      return 'Step 1: Deploy an unactivated squadron — OR — Step 2: Drag/select a friendly token on the board for Move · Acquire · Shoot.';
    }
    return 'Start by dragging one of your Squadron cards onto its highlighted deployment band (or click Deploy on the card).';
  })();

  return (
    <ArtworkProvider>
      <CardMagnifierProvider>
      <header>
        <div className="brand">
          <span className="mark">◈</span>
          <h1>
            AFWI <b>COA LAB</b>
            <small>SOS SOURCE-BACKED RULES · ASSISTED EDITION</small>
          </h1>
        </div>
        <div className="row">
          <button onClick={reset}>New SOS game</button>
          <button onClick={() => download('afwi-sos-session.json', JSON.stringify(s, null, 2))}>Export session</button>
          <label className="button">
            Load SOS session
            <input
              type="file"
              accept=".json"
              onChange={async e => {
                const input = e.currentTarget;
                try {
                  const file = input.files?.[0];
                  if (file) {
                    set(parseOfficial(await file.text()));
                    restartSetup(value => value + 1);
                    V('Play');
                    U([]);
                    S('');
                    T('');
                    Q(0);
                    Defense('');
                    Bid([]);
                    OtherBid([]);
                    M('Session loaded');
                  }
                } catch (e) {
                  M(String(e));
                }
                input.value = '';
              }}
            />
          </label>
          <button onClick={onClose}>Legacy tabletop</button>
        </div>
      </header>
      <div className="notice">
        Supplied AFWI cards and September 2026 SOS guide · Core rules automated · Complex responses / unsupported enablers require instructor adjudication · Recreational tabletop only
      </div>
      <nav aria-label="Primary">
        {['Play', 'Card reference', 'Card artwork', 'COA & history', 'Rules status'].map(x => (
          <button key={x} onClick={() => V(x)} className={view === x ? 'active' : ''}>
            {x}
          </button>
        ))}
      </nav>
      {message && (
        <div role="status" className="message" onClick={() => M('')}>
          {message} · Dismiss
        </div>
      )}
      <main>
        {hiddenPassPlay && view === 'Play' ? (
          <section className="panel setup-wizard">
            <h2>Pass the device to {s.active}</h2>
            <p>
              ATO {s.ato} · Turn {s.turn}. Your hand and board are covered. Clocks: ATO{' '}
              <b>{clock(s.clock.atoDeadline, now)}</b> · Turn <b>{clock(s.clock.turnDeadline, now)}</b>.
            </p>
            <button className="primary" onClick={() => revealTurn(turnKey)}>
              Reveal my tabletop
            </button>
          </section>
        ) : (
          <>
            <div className="heading">
              <div>
                <p className="eyebrow">
                  ATTRITION / STANDARD · {s.cpu ? `YOU: ${s.human} / CPU: ${other(s.human)}` : 'LOCAL PASS & PLAY'}
                </p>
                <h2>
                  {s.phase === 'finished'
                    ? `${s.winner} ${s.winner === 'Draw' ? '' : 'wins'}`
                    : s.phase === 'setup'
                      ? `Prepare ATO ${s.ato}`
                      : s.phase === 'score'
                        ? `ATO ${s.ato} scorecard`
                        : busy
                          ? 'CPU turn'
                          : `${s.active} to play`}
                </h2>
              </div>
              <div className="phase">
                ATO {s.ato}/2 · Turn {s.turn}
                <span>{s.phase}</span>
                {s.cpu && (
                  <button onClick={() => edit(n => { n.paused = !n.paused; })}>
                    {s.paused ? 'Resume CPU' : 'Pause CPU'}
                  </button>
                )}
              </div>
            </div>

            {view === 'Play' && (
              <>
                {s.phase === 'setup' && (
                  <SetupWizard
                    key={`${s.ato}-${setupRevision}`}
                    state={s}
                    edit={edit}
                    prepare={() => {
                      Bid([]);
                      OtherBid([]);
                      update(prepareOfficial);
                    }}
                  />
                )}

                {s.phase === 'initiative' && (
                  <section className="panel setup-wizard">
                    <SetupProgress step={4} ato={s.ato} />
                    <h3>Bid for initiative</h3>
                    <p>
                      Select any enablers to sacrifice from your current hand. Each adds +1 to your D4. Sacrificed cards return to the available pool for ATO 2. CPU bids zero. Ties reroll with the same modifiers. In local two-player mode, both sides can select their bid cards below.
                    </p>
                    {s.decks[s.human]
                      .filter(id => card(id).kind === 'Enabler')
                      .map(id => (
                        <div className="deck-option bid-card-row" key={id}>
                          <label className="inline-check">
                            <input
                              type="checkbox"
                              checked={bid.includes(id)}
                              onChange={e => Bid(e.target.checked ? [...bid, id] : bid.filter(x => x !== id))}
                            />
                            #{id} {card(id).name} — <span className="muted">{card(id).description}</span>
                          </label>
                          <CardPreviewChip card={card(id)} />
                        </div>
                      ))}
                    {!s.cpu && (
                      <>
                        <h4>{other(s.human)} bid cards</h4>
                        {s.decks[other(s.human)]
                          .filter(id => card(id).kind === 'Enabler')
                          .map(id => (
                            <div className="deck-option bid-card-row" key={id}>
                              <label className="inline-check">
                                <input
                                  type="checkbox"
                                  checked={otherBid.includes(id)}
                                  onChange={e =>
                                    OtherBid(e.target.checked ? [...otherBid, id] : otherBid.filter(x => x !== id))
                                  }
                                />
                                #{id} {card(id).name} — <span className="muted">{card(id).description}</span>
                              </label>
                              <CardPreviewChip card={card(id)} />
                            </div>
                          ))}
                      </>
                    )}
                    <button
                      className="primary"
                      onClick={() =>
                        update(n => {
                          const clean = (side: Side, ids: number[]) => ids.filter(id => n.decks[side].includes(id));
                          let x = initiativeRoll(n, {
                            US: clean('US', s.human === 'US' ? bid : s.cpu ? [] : otherBid),
                            PRC: clean('PRC', s.human === 'PRC' ? bid : s.cpu ? [] : otherBid),
                          });
                          if (x.initiative !== x.human && x.cpu) x = chooseFirst(x, x.initiative!);
                          return x;
                        })
                      }
                    >
                      Roll initiative & cyber
                    </button>
                  </section>
                )}

                {s.phase === 'intel' && (
                  <section className="panel setup-wizard">
                    <SetupProgress step={5} ato={s.ato} />
                    <h3>{s.ato === 1 ? `${s.initiative} won initiative` : 'ATO 2 intel · no advantage'}</h3>
                    {s.ato === 1 && (
                      <label>
                        Initiative winner chooses first side
                        <select
                          value={s.first}
                          disabled={s.cpu && s.initiative !== s.human}
                          onChange={e => update(n => chooseFirst(n, e.target.value as Side))}
                        >
                          <option>US</option>
                          <option>PRC</option>
                        </select>
                      </label>
                    )}
                    <p>
                      The initiative winner gets the cyber roll and intel advantage in ATO 1. In ATO 2 the original second side goes first. Each side must keep at least one enabler hidden.
                    </p>
                    {s.rolls.length > 0 && (
                      <DiceValidationTray
                        rolls={s.rolls}
                        inspectedId={inspectedRollId}
                        onInspect={setInspectedRollId}
                      />
                    )}
                    <button className="primary" onClick={() => update(playIntel)}>
                      Roll intel & begin ATO
                    </button>
                  </section>
                )}

                {['play', 'score', 'finished'].includes(s.phase) && (
                  <>
                    {/* 1. Compact Campaign Score & Clocks Bar */}
                    <div className="bottom-grid">
                      {(['US', 'PRC'] as const).map(side => (
                        <section className="panel compact-score-panel" key={side}>
                          <div className="section-title">
                            <h3 className={side}>{side}</h3>
                            <span className="muted">ATO VP: {s.atoScores[side].join(' / ') || 'Pending tally'}</span>
                          </div>
                          <div className="official-score">
                            <span>
                              {s.scores[side]}
                              <small>Campaign VP</small>
                            </span>
                            <span>
                              {s.cyber[side]}
                              <small>Cyber / 4</small>
                            </span>
                            <span>
                              {s.baseDamage[side]}/3
                              <small>Base dmg</small>
                            </span>
                          </div>
                        </section>
                      ))}
                      <section className="panel compact-score-panel">
                        <div className="section-title">
                          <h3>Clocks</h3>
                          <button
                            disabled={!undo.length || busy}
                            onClick={() => {
                              set(undo.at(-1)!);
                              U(p => p.slice(0, -1));
                              S('');
                              Q(0);
                            }}
                          >
                            Undo
                          </button>
                        </div>
                        <p className="clock-inline">
                          ATO <b>{clock(s.clock.atoDeadline, now)}</b> · Turn <b>{clock(s.clock.turnDeadline, now)}</b>
                        </p>
                        <p className="muted" style={{ marginBottom: 0 }}>
                          {s.clock.expired
                            ? 'ATO expired. Apply the final-turn exception.'
                            : `${s.mode === 'Practice' ? '45m ATO / 3m turns' : '36m ATO / 2m turns'} · Continuous clock`}
                        </p>
                      </section>
                    </div>

                    {s.phase === 'finished' && (
                      <section className="panel">
                        <h3>
                          {s.winner} · {s.reason}
                        </h3>
                        <p>Campaign complete. Export the session or worksheet for debrief.</p>
                      </section>
                    )}

                    {s.phase === 'score' && (
                      <section className="panel">
                        <h3>Score and campaign cleanup</h3>
                        <p>
                          Destroyed ships / bombers / ADA / AEW: 3 VP. Squadrons: 2 VP. Other tokens and base damage: 1 VP. Losses are tallied once per ATO. Cyber and intel persist; ATO 2 intel has no advantage.
                        </p>
                        {s.ato === 1 ? (
                          <button className="primary" onClick={() => update(nextOfficialATO)}>
                            Prepare ATO 2 from available cards
                          </button>
                        ) : (
                          <button className="primary" onClick={() => update(finishOfficial)}>
                            Complete campaign
                          </button>
                        )}
                        {s.ato === 2 && s.scores.US === s.scores.PRC && (
                          <p className="validation">
                            Tie: adjudicate ships/ADA, squadrons, aircraft/other tokens, base damage, then best-of-three dice. Record the winner below; a tied winner receives +1 VP.
                          </p>
                        )}
                      </section>
                    )}

                    {/* 2. High-Priority Interrupt Windows (Top of Tabletop when active) */}
                    {s.pendingAcquire && (
                      <section className="panel pending">
                        <h3>Enabler acquisition · {s.pendingAcquire.remaining} targets remaining</h3>
                        <p>
                          Choose enemy tokens after the enabler’s roll. Each selected token is acquired without a separate acquisition check.
                        </p>
                        <div className="row">
                          {s.tokens
                            .filter(
                              t =>
                                t.side !== s.pendingAcquire!.side &&
                                !t.destroyed &&
                                !t.acquired &&
                                (t.place !== 'base' || spec(t).kind === 'ground'),
                            )
                            .map(t => (
                              <button key={t.id} className="primary" onClick={() => update(n => resolveEnablerAcquisition(n, t.id))}>
                                Acquire {targetName(t)}
                              </button>
                            ))}
                          {!s.tokens.some(
                            t =>
                              t.side !== s.pendingAcquire!.side &&
                              !t.destroyed &&
                              !t.acquired &&
                              (t.place !== 'base' || spec(t).kind === 'ground'),
                          ) && (
                            <button onClick={() => edit(n => { n.pendingAcquire = null; })}>
                              No eligible targets remain · Continue
                            </button>
                          )}
                        </div>
                      </section>
                    )}

                    {s.pending && (
                      <section className="panel pending">
                        <h3>Damage / response window · {s.pending.amount} remaining</h3>
                        <p>
                          Attack hit the {s.pending.side} {s.pending.location}. Check response cards before distributing damage. Apply only at this location; no splash between airbase and contingency.
                        </p>
                        <div className="row">
                          <button
                            className="primary"
                            disabled={s.pending.location !== 'base' || s.baseDamage[s.pending.side] >= 3}
                            onClick={() => update(n => allocateDamage(n, 'base'))}
                          >
                            Apply 1 base damage ({s.baseDamage[s.pending.side]}/3)
                          </button>
                          {s.squadrons
                            .filter(
                              q =>
                                q.side === s.pending!.side &&
                                q.location === s.pending!.location &&
                                q.damage < 2 &&
                                (s.pending!.location !== 'contingency' || s.pending!.card === undefined || q.card === s.pending!.card),
                            )
                            .map((q, idx) => (
                              <button key={q.card} onClick={() => update(n => allocateDamage(n, `squad:${q.card}`))}>
                                {q.side === viewer || q.activated
                                  ? `#${q.card} · ${card(q.card).name}`
                                  : `${q.side} face-down squadron ${idx + 1}`}{' '}
                                ({q.damage}/2)
                              </button>
                            ))}
                        </div>
                        <label>
                          Response or unused-damage ruling
                          <input
                            value={ruling}
                            onChange={e => Ruling(e.target.value)}
                            placeholder="Card cancellation or no eligible damage boxes remaining"
                          />
                        </label>
                        <button disabled={!ruling.trim()} onClick={() => update(n => dismissDamage(n, ruling))}>
                          Record ruling & close damage window
                        </button>
                      </section>
                    )}

                    {/* 3. Turn Sequence Tracker & Quick Finish Bar */}
                    {s.phase === 'play' && (
                      <section className="panel turn-sequence-bar" aria-label="Turn sequence">
                        <div className="turn-steps">
                          <div
                            className="turn-chip"
                            data-state={
                              s.use.category === 'activate' ? 'done' : s.use.category === 'mas' ? 'locked' : 'ready'
                            }
                          >
                            <strong>1A · Deploy Squadron</strong>
                            <small>
                              {s.use.category === 'activate'
                                ? '✓ Deployed'
                                : s.use.category === 'mas'
                                  ? 'Locked (MAS active)'
                                  : 'Drag card to board'}
                            </small>
                          </div>
                          <span className="turn-or">OR</span>
                          <div
                            className="turn-chip"
                            data-state={
                              s.use.category === 'activate'
                                ? 'locked'
                                : s.use.move && s.use.acquire && s.use.shoot
                                  ? 'done'
                                  : 'ready'
                            }
                          >
                            <strong>1B · Tactical MAS (any order)</strong>
                            <small>
                              Move {s.use.move ? '✓' : '○'} · Acquire{' '}
                              {s.use.acquire ? (s.use.acquireRemaining > 0 ? `+${s.use.acquireRemaining}` : '✓') : '○'} · Shoot{' '}
                              {s.use.shoot ? '✓' : '○'}
                            </small>
                          </div>
                          <span className="turn-or">+</span>
                          <div className="turn-chip" data-state={s.use.enabler ? 'done' : 'ready'}>
                            <strong>2 · Enabler Card</strong>
                            <small>{s.use.enabler ? '✓ Played this turn' : 'Optional (1/turn)'}</small>
                          </div>
                          <div className="turn-finish-actions">
                            <button
                              className="primary"
                              disabled={!canAct}
                              onClick={() => {
                                update(n => endOfficialTurn(n));
                                S('');
                                Q(0);
                              }}
                            >
                              End turn
                            </button>
                            <button
                              disabled={!canAct || !!s.use.category || s.use.enabler}
                              onClick={() => {
                                update(n => endOfficialTurn(n, true));
                                S('');
                                Q(0);
                              }}
                            >
                              {s.passes === 1 ? 'Pass & finish ATO' : 'Pass turn'}
                            </button>
                          </div>
                        </div>
                        <p role="status" className="turn-guidance">
                          {turnGuidance}
                        </p>
                      </section>
                    )}

                    {/* 3B. Live D4 Dice & Card Requirement Validation Tray */}
                    <DiceValidationTray
                      rolls={s.rolls}
                      inspectedId={inspectedRollId}
                      onInspect={setInspectedRollId}
                    />

                    {/* 4. Interactive Range-Band Tabletop Board (Drag & Drop + Live Highlights) */}
                    <section className="panel board-panel">
                      <div className="section-title">
                        <h3>Tactical playing field · Range bands (US axis)</h3>
                        <div className="board-legend">
                          <span className="legend-pill move">Move / Deploy zone</span>
                          <span className="legend-pill acquire">Acquire in range</span>
                          <span className="legend-pill shoot">Shoot in range</span>
                        </div>
                      </div>
                      <div
                        className={`board official-board ${dragBoardEnabler ? 'enabler-drop-active' : ''}`}
                        onDragOver={e => {
                          if (dragItem?.type === 'enabler' && !enablerBlocked(dragItem.cardId)) {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'copy';
                            if (!dragBoardEnabler) setDragBoardEnabler(true);
                          }
                        }}
                        onDragLeave={e => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                            setDragBoardEnabler(false);
                          }
                        }}
                        onDrop={e => {
                          const item = parseDragPayload(e);
                          if (item?.type === 'enabler' && !enablerBlocked(item.cardId)) {
                            e.preventDefault();
                            clearDrag();
                            update(n => playEnabler(n, item.cardId, targetToken ? [targetToken.id] : []));
                          }
                        }}
                      >
                        {[0, 1, 2, 3, 4, 5, 6].map(b => {
                          const moveValid = !!token && canTokenMoveToBand(token.id, b);
                          const deployValid =
                            !token && !!activeSquadId && canSquadDeployToBand(activeSquadId, b, activeSquadRelaunch);
                          const isOrigin = !!token && token.band === b;
                          const inAcquireRange =
                            !!token &&
                            canAct &&
                            s.use.category !== 'activate' &&
                            (!s.use.acquire || (s.use.acquirer === token.id && s.use.acquireRemaining > 0)) &&
                            spec(token).acquire > 0 &&
                            Math.abs(token.band - b) <= spec(token).acquire;
                          const maxWeaponRange = token
                            ? Math.max(
                                token.airAmmo > 0 && spec(token).air ? spec(token).air!.range : -1,
                                token.surfaceAmmo > 0 && spec(token).surface ? spec(token).surface!.range : -1,
                              )
                            : -1;
                          const inWeaponRange =
                            !!token &&
                            canAct &&
                            s.use.category !== 'activate' &&
                            !s.use.shoot &&
                            maxWeaponRange >= 0 &&
                            Math.abs(token.band - b) <= maxWeaponRange;

                          const zoneHighlight = moveValid
                            ? 'move'
                            : deployValid
                              ? 'deploy'
                              : isOrigin
                                ? 'origin'
                                : '';

                          const actionHint = moveValid
                            ? b === 0 || b === 6
                              ? '→ Move to Standoff'
                              : `→ Move here (Band ${b})`
                            : deployValid
                              ? activeSquadRelaunch
                                ? '↻ Relaunch here'
                                : b === 0 || b === 6
                                  ? units.find(u => u.id === card(activeSquadId).unit)?.kind === 'ground'
                                    ? '+ Deploy at Base'
                                    : '+ Deploy Standoff'
                                  : `+ Deploy #${activeSquadId}`
                              : '';

                          const baseSide: Side | null = b === 0 ? 'US' : b === 6 ? 'PRC' : null;
                          const baseTargetId = baseSide ? `base:${baseSide}` : '';
                          const baseShooter =
                            baseSide && baseSide === enemy ? resolveShooterForTarget(baseTargetId) : undefined;
                          const baseShootable = !!baseShooter;

                          return (
                            <div
                              className={`zone zone-${b} ${dragOverZone === b ? 'drop-hover' : ''}`}
                              data-hl={zoneHighlight || undefined}
                              data-range={inWeaponRange ? 'weapon' : inAcquireRange ? 'acquire' : undefined}
                              key={b}
                              onDragOver={e => {
                                const canDropHere =
                                  (dragItem?.type === 'token' && canTokenMoveToBand(dragItem.tokenId, b)) ||
                                  (dragItem?.type === 'squadron' &&
                                    canSquadDeployToBand(dragItem.cardId, b, !!dragItem.relaunch));
                                if (canDropHere) {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  e.dataTransfer.dropEffect = 'move';
                                  if (dragOverZone !== b) setDragOverZone(b);
                                }
                              }}
                              onDragLeave={e => {
                                if (!e.currentTarget.contains(e.relatedTarget as Node) && dragOverZone === b) {
                                  setDragOverZone(null);
                                }
                              }}
                              onDrop={e => {
                                const item = parseDragPayload(e);
                                if (!item) return;
                                if (item.type === 'token' && canTokenMoveToBand(item.tokenId, b)) {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  const toStandoff = (b === 0 && s.active === 'US') || (b === 6 && s.active === 'PRC');
                                  if (b >= 1 && b <= 5) B(b);
                                  clearDrag();
                                  update(n => act(n, { kind: 'move', token: item.tokenId, band: b, standoff: toStandoff }));
                                } else if (
                                  item.type === 'squadron' &&
                                  canSquadDeployToBand(item.cardId, b, !!item.relaunch)
                                ) {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  clearDrag();
                                  deploySquadToBand(item.cardId, b, !!item.relaunch);
                                }
                              }}
                            >
                              <button
                                className="zone-title"
                                onClick={() => {
                                  if (b >= 1 && b <= 5) B(b);
                                  if (selectedToken && canTokenMoveToBand(selectedToken.id, b)) {
                                    const toStandoff =
                                      (b === 0 && s.active === 'US') || (b === 6 && s.active === 'PRC');
                                    update(n =>
                                      act(n, { kind: 'move', token: selectedToken.id, band: b, standoff: toStandoff }),
                                    );
                                  } else if (activeSquadId && canSquadDeployToBand(activeSquadId, b, activeSquadRelaunch)) {
                                    deploySquadToBand(activeSquadId, b, activeSquadRelaunch);
                                  }
                                }}
                              >
                                <span>
                                  {b === 0
                                    ? 'US base / standoff'
                                    : b === 6
                                      ? 'PRC base / standoff'
                                      : `Band ${b} / PRC ${6 - b}`}
                                </span>
                                {actionHint && <strong className="zone-cta">{actionHint}</strong>}
                              </button>

                              {/* Airbase Status / Strike Target Chip in Band 0 and Band 6 */}
                              {baseSide && (
                                <div
                                  className={`base-chip ${baseSide} ${target === baseTargetId ? 'targeted' : ''} ${dragOverTarget === baseTargetId ? 'drop-hover' : ''}`}
                                  data-target-state={baseShootable ? 'shootable' : undefined}
                                  onDragOver={e => {
                                    if (
                                      baseSide === enemy &&
                                      dragItem?.type === 'token' &&
                                      canTokenShootTarget(dragItem.tokenId, baseTargetId)
                                    ) {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      e.dataTransfer.dropEffect = 'move';
                                      if (dragOverTarget !== baseTargetId) setDragOverTarget(baseTargetId);
                                    }
                                  }}
                                  onDragLeave={() => {
                                    if (dragOverTarget === baseTargetId) setDragOverTarget('');
                                  }}
                                  onDrop={e => {
                                    const item = parseDragPayload(e);
                                    const draggedShooter =
                                      item?.type === 'token' ? s.tokens.find(x => x.id === item.tokenId) : undefined;
                                    if (
                                      baseSide === enemy &&
                                      draggedShooter &&
                                      canTokenShootTarget(draggedShooter.id, baseTargetId)
                                    ) {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      clearDrag();
                                      executeDirectShoot(draggedShooter, baseTargetId);
                                    }
                                  }}
                                >
                                  <button
                                    type="button"
                                    className="piece-select-btn"
                                    disabled={baseSide !== enemy}
                                    onClick={() => {
                                      if (baseSide === enemy) selectTarget(baseTargetId);
                                    }}
                                  >
                                    <span>{baseSide} Airbase</span>
                                    <small>Dmg {s.baseDamage[baseSide]}/3</small>
                                  </button>
                                  {baseShooter && (
                                    <button
                                      type="button"
                                      className="piece-action-btn shoot"
                                      onClick={() => executeDirectShoot(baseShooter, baseTargetId)}
                                    >
                                      ⚡ Shoot Base ({spec(baseShooter).surface!.hit}+
                                      {selectedToken?.id !== baseShooter.id ? ` · ${spec(baseShooter).name}` : ''})
                                    </button>
                                  )}
                                </div>
                              )}

                              <div className="pieces">
                                {s.tokens
                                  .filter(
                                    t => t.band === b && !t.destroyed && !(t.place === 'base' && spec(t).kind === 'ship'),
                                  )
                                  .map(t => {
                                    const isFriendly = t.side === viewer;
                                    const visible = isFriendly || t.acquired;
                                    const canDragToken =
                                      canAct &&
                                      t.side === s.active &&
                                      (t.place === 'board' ||
                                        t.place === 'standoff' ||
                                        (spec(t).kind === 'ground' && t.place === 'base'));
                                    const acquirer = !isFriendly ? resolveAcquirerForTarget(t.id) : undefined;
                                    const shooter = !isFriendly ? resolveShooterForTarget(t.id) : undefined;
                                    const acquirable = !!acquirer;
                                    const shootable = !!shooter;
                                    const autoWeaponKey: 'air' | 'surface' =
                                      spec(t).kind === 'air' ? 'air' : 'surface';
                                    const neededAcquireRoll = acquirer
                                      ? Math.max(1, spec(t).av - spec(acquirer).bonus)
                                      : 0;
                                    const neededShootRoll = shooter ? spec(shooter)[autoWeaponKey]?.hit ?? 0 : 0;

                                    return (
                                      <div
                                        key={t.id}
                                        draggable={canDragToken}
                                        onDragStart={e => {
                                          const payload: DragItem = { type: 'token', tokenId: t.id };
                                          e.dataTransfer.setData('text/plain', JSON.stringify(payload));
                                          e.dataTransfer.effectAllowed = 'move';
                                          S(t.id);
                                          Q(0);
                                          Defense('');
                                          setDragItem(payload);
                                        }}
                                        onDragEnd={clearDrag}
                                        onDragOver={e => {
                                          if (
                                            !isFriendly &&
                                            dragItem?.type === 'token' &&
                                            (canTokenShootTarget(dragItem.tokenId, t.id) ||
                                              canTokenAcquireTarget(dragItem.tokenId, t.id))
                                          ) {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            e.dataTransfer.dropEffect = 'move';
                                            if (dragOverTarget !== t.id) setDragOverTarget(t.id);
                                          }
                                        }}
                                        onDragLeave={() => {
                                          if (dragOverTarget === t.id) setDragOverTarget('');
                                        }}
                                        onDrop={e => {
                                          const item = parseDragPayload(e);
                                          const draggedTok =
                                            item?.type === 'token'
                                              ? s.tokens.find(x => x.id === item.tokenId)
                                              : undefined;
                                          if (!isFriendly && draggedTok) {
                                            if (canTokenShootTarget(draggedTok.id, t.id)) {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              clearDrag();
                                              executeDirectShoot(draggedTok, t.id);
                                            } else if (canTokenAcquireTarget(draggedTok.id, t.id)) {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              clearDrag();
                                              executeDirectAcquire(draggedTok, t);
                                            }
                                          }
                                        }}
                                        className={`piece ${t.side} ${selected === t.id ? 'selected' : ''} ${target === t.id ? 'targeted' : ''} ${dragOverTarget === t.id ? 'drop-hover' : ''}`}
                                        data-target-state={
                                          shootable ? 'shootable' : acquirable ? 'acquirable' : undefined
                                        }
                                      >
                                        <button
                                          type="button"
                                          className="piece-select-btn"
                                          onClick={() => {
                                            if (isFriendly) selectFriendlyToken(t.id);
                                            else selectTarget(t.id);
                                          }}
                                        >
                                          <TokenArt unit={t.unit} concealed={!visible} />
                                          <span>{visible ? spec(t).name : 'Unacquired'}</span>
                                          <small>
                                            {t.side} · {t.place} · {t.acquired ? 'visible' : 'face down'}
                                            <br />
                                            {isFriendly
                                              ? `Move ${spec(t).move} · Ammo ${t.airAmmo > 10 ? '∞' : t.airAmmo}/${t.surfaceAmmo > 10 ? '∞' : t.surfaceAmmo}`
                                              : `AV ${spec(t).av}`}
                                          </small>
                                        </button>
                                        {shootable && shooter && (
                                          <button
                                            type="button"
                                            className="piece-action-btn shoot"
                                            onClick={() => executeDirectShoot(shooter, t.id)}
                                          >
                                            ⚡ Shoot ({neededShootRoll}+
                                            {selectedToken?.id !== shooter.id ? ` · ${spec(shooter).name}` : ''})
                                          </button>
                                        )}
                                        {!shootable && acquirable && acquirer && (
                                          <button
                                            type="button"
                                            className="piece-action-btn acquire"
                                            onClick={() => executeDirectAcquire(acquirer, t)}
                                          >
                                            ◎ Acquire ({neededAcquireRoll}+
                                            {selectedToken?.id !== acquirer.id ? ` · ${spec(acquirer).name}` : ''})
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <p className="muted">
                        Tip: Drag a Squadron card onto a highlighted band to deploy, drag a friendly token to a green band to move, or drag it directly onto a highlighted enemy token/base to acquire or shoot. Every action also works with click/keyboard buttons below.
                      </p>
                    </section>

                    {/* 5. Sequenced Step-by-Step Controls (Step 1: Squadrons · Step 2: MAS Combat · Step 3: Enablers) */}
                    {s.phase === 'play' && (
                      <div className="turn-panels-grid">
                        {/* STEP 1: SQUADRON OPERATIONS */}
                        <section
                          className={`panel step-panel ${s.use.category === 'mas' ? 'panel-locked' : ''}`}
                          aria-labelledby="step-squadrons-heading"
                        >
                          <div className="section-title">
                            <h3 id="step-squadrons-heading">Step 1 · Deploy or Relaunch Squadron</h3>
                            <span className="step-tag">
                              {s.use.category === 'activate'
                                ? '✓ Used this turn'
                                : s.use.category === 'mas'
                                  ? 'Locked (MAS used)'
                                  : 'Excludes MAS'}
                            </span>
                          </div>
                          <p className="muted" style={{ marginBottom: '.8rem' }}>
                            Drag an available squadron card onto a highlighted band on the board, or use its quick deploy button.
                          </p>
                          <div className="squad-cards-compact">
                            {friendlySquadrons.map(q => {
                              const c = card(q.card);
                              const u = units.find(item => item.id === c.unit)!;
                              const firstBand = q.side === 'US' ? 1 : 5;
                              const canDeployFirst =
                                canAct && !activationError(s, q.card, firstBand, false, false);
                              const canDeployStandoff =
                                canAct && !activationError(s, q.card, firstBand, true, false);
                              const canRelaunch =
                                canAct && !activationError(s, q.card, firstBand, false, true);
                              const isUas = !q.activated && u.name.includes('UAS');
                              const isDraggable = canDeployFirst || canDeployStandoff || canRelaunch;

                              return (
                                <article
                                  key={q.card}
                                  draggable={isDraggable}
                                  onDragStart={e => {
                                    const payload: DragItem = {
                                      type: 'squadron',
                                      cardId: q.card,
                                      relaunch: !canDeployFirst && !canDeployStandoff && canRelaunch,
                                    };
                                    e.dataTransfer.setData('text/plain', JSON.stringify(payload));
                                    e.dataTransfer.effectAllowed = 'move';
                                    Q(q.card);
                                    S('');
                                    setDragItem(payload);
                                  }}
                                  onDragEnd={clearDrag}
                                  className={`squad-mini-card ${q.side} ${squad === q.card ? 'selected' : ''} ${q.damage >= 2 ? 'destroyed-card' : ''}`}
                                >
                                  <div className="squad-mini-top" onClick={() => isDraggable && selectSquadron(q.card)}>
                                    <CardArt card={c} lazy />
                                    <div>
                                      <small>
                                        #{q.card} · {u.generate} × {u.name} · Dmg {q.damage}/2
                                      </small>
                                      <h4>{c.name}</h4>
                                      <span className="muted">
                                        {q.damage >= 2
                                          ? 'Destroyed'
                                          : q.activated
                                            ? canRelaunch
                                              ? 'Returned fighters ready at base'
                                              : 'Activated'
                                            : `Ready at ${q.location}`}
                                      </span>
                                    </div>
                                  </div>

                                  {q.side === 'US' && !q.activated && q.damage < 2 && (
                                    <label className="basing-inline">
                                      Basing
                                      <select
                                        value={q.location}
                                        disabled={!canAct}
                                        onChange={e =>
                                          edit(n => {
                                            n.squadrons.find(item => item.card === q.card)!.location = e.target
                                              .value as 'base' | 'contingency';
                                          })
                                        }
                                      >
                                        <option value="base">Airbase (full)</option>
                                        <option value="contingency">Contingency (D4)</option>
                                      </select>
                                    </label>
                                  )}

                                  <div className="row squad-mini-actions">
                                    {!q.activated && q.damage < 2 && !isUas && (
                                      <button
                                        disabled={!canDeployFirst}
                                        onClick={() => deploySquadToBand(q.card, u.kind === 'ground' ? (q.side === 'US' ? 0 : 6) : firstBand)}
                                      >
                                        {u.kind === 'ground' ? 'Deploy at Base' : `Deploy Band ${firstBand}`}
                                      </button>
                                    )}
                                    {!q.activated && q.damage < 2 && isUas && (
                                      <div className="uas-band-btns">
                                        {[1, 2, 3, 4, 5].map(b => (
                                          <button
                                            key={b}
                                            disabled={!canAct || !!activationError(s, q.card, b, false, false)}
                                            onClick={() => deploySquadToBand(q.card, b)}
                                          >
                                            B{b}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                    {!q.activated && q.damage < 2 && ['B-52', 'H-6K', 'AEW'].includes(u.name) && (
                                      <button
                                        disabled={!canDeployStandoff}
                                        onClick={() => deploySquadToBand(q.card, q.side === 'US' ? 0 : 6)}
                                      >
                                        Deploy Standoff
                                      </button>
                                    )}
                                    {q.activated && canRelaunch && (
                                      <button onClick={() => deploySquadToBand(q.card, firstBand, true)}>
                                        Relaunch Fighters (D4)
                                      </button>
                                    )}
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        </section>

                        {/* STEP 2: TACTICAL COMBAT (MOVE · ACQUIRE · SHOOT) */}
                        <section
                          className={`panel step-panel ${s.use.category === 'activate' ? 'panel-locked' : ''}`}
                          aria-labelledby="step-mas-heading"
                        >
                          <div className="section-title">
                            <h3 id="step-mas-heading">Step 2 · Move · Acquire · Shoot (MAS)</h3>
                            <span className="step-tag">
                              {s.use.category === 'activate' ? 'Locked (Squadron deployed)' : 'Any order · 1 each'}
                            </span>
                          </div>

                          {/* Selected friendly token summary & quick move buttons */}
                          <div className="mas-subbox">
                            <strong>
                              {selectedToken
                                ? `${selectedToken.side} ${tokenVisible ? spec(selectedToken).name : 'token'} (${selectedToken.place === 'standoff' ? 'Standoff' : `Band ${selectedToken.band}`})`
                                : '1. Select or drag a friendly token on the board'}
                            </strong>
                            {selectedToken && tokenVisible && (
                              <p className="muted" style={{ margin: '.3rem 0 .6rem' }}>
                                Move {spec(selectedToken).move} · Acquire rng {spec(selectedToken).acquire} (+
                                {spec(selectedToken).bonus}, {spec(selectedToken).acquireRolls}×) · Air{' '}
                                {spec(selectedToken).air
                                  ? `rng ${spec(selectedToken).air!.range} / ${spec(selectedToken).air!.hit}+`
                                  : '—'}{' '}
                                · Surface{' '}
                                {spec(selectedToken).surface
                                  ? `rng ${spec(selectedToken).surface!.range} / ${spec(selectedToken).surface!.hit}+`
                                  : '—'}
                              </p>
                            )}
                            {selectedToken && (
                              <div className="row">
                                {validMoveBands.length > 0 ? (
                                  validMoveBands.map(b => {
                                    const toStandoff =
                                      (b === 0 && s.active === 'US') || (b === 6 && s.active === 'PRC');
                                    return (
                                      <button
                                        key={b}
                                        onClick={() => run('move', { band: b, standoff: toStandoff })}
                                      >
                                        Move → {toStandoff ? 'Standoff' : `Band ${b}`}
                                      </button>
                                    );
                                  })
                                ) : (
                                  <span className="muted">
                                    {s.use.move
                                      ? '✓ Move already used this turn.'
                                      : actionError(s, action('move')) || 'Click a highlighted band to move.'}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Target selection + Acquire & Shoot */}
                          <div className="mas-subbox">
                            <div className="row">
                              <label>
                                2. Enemy target (or click/drop on board)
                                <select value={target} onChange={e => selectTarget(e.target.value)}>
                                  <option value="">Select target</option>
                                  {s.tokens
                                    .filter(
                                      t =>
                                        t.side !== s.active &&
                                        !t.destroyed &&
                                        (t.place !== 'base' || spec(t).kind === 'ground'),
                                    )
                                    .map(t => (
                                      <option key={t.id} value={t.id}>
                                        {targetName(t)}
                                      </option>
                                    ))}
                                  <option value={`base:${enemy}`}>{enemy} Airbase</option>
                                  {s.squadrons
                                    .filter(q => q.side === enemy && q.damage < 2)
                                    .map((q, i) => (
                                      <option key={q.card} value={`squad:${q.card}`}>
                                        {enemy}{' '}
                                        {q.side === viewer || q.activated
                                          ? `#${q.card} ${card(q.card).name}`
                                          : `squadron ${i + 1}`}{' '}
                                        · {q.location} · dmg {q.damage}/2
                                      </option>
                                    ))}
                                </select>
                              </label>
                              <label>
                                Weapon
                                <select
                                  value={weapon}
                                  onChange={e => W(e.target.value as 'air' | 'surface')}
                                >
                                  <option value="air">Air-to-air</option>
                                  <option value="surface">Air-to-surface</option>
                                </select>
                              </label>
                            </div>

                            {defenders.length > 0 && (
                              <label style={{ marginTop: '.6rem' }}>
                                Defender declares missile defense
                                <select value={activeDefense} onChange={e => Defense(e.target.value)}>
                                  <option value="">None declared</option>
                                  {defenders.map(t => (
                                    <option key={t.id} value={t.id}>
                                      {spec(t).name} · ammo {t.airAmmo > 10 ? '∞' : t.airAmmo}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            )}

                            <div className="row" style={{ marginTop: '.75rem' }}>
                              <button
                                className={valid('acquire') ? 'primary' : ''}
                                disabled={!valid('acquire')}
                                onClick={() => run('acquire')}
                              >
                                ◎ Acquire target
                              </button>
                              <button
                                className={valid('shoot') ? 'primary' : ''}
                                disabled={!valid('shoot')}
                                onClick={() => run('shoot')}
                              >
                                ⚡ Shoot target
                              </button>
                              <label className="inline-check">
                                <input type="checkbox" checked={adv} onChange={e => Adv(e.target.checked)} />
                                +Adv
                              </label>
                              <label className="inline-check">
                                <input type="checkbox" checked={dis} onChange={e => Dis(e.target.checked)} />
                                +Dis
                              </label>
                            </div>

                            {canAct && selectedToken && target && (
                              <ul className="action-hints">
                                {(['acquire', 'shoot'] as const).map(kind => {
                                  const reason = actionError(s, action(kind));
                                  return reason ? (
                                    <li key={kind}>
                                      {kind}: {reason}
                                    </li>
                                  ) : null;
                                })}
                              </ul>
                            )}
                          </div>
                        </section>
                      </div>
                    )}

                    {/* 6. Step 3 · Enabler Hand & Intel */}
                    <section className="panel" aria-labelledby="step-enablers-heading">
                      <div className="section-title">
                        <h3 id="step-enablers-heading">
                          Step 3 · {s.cpu ? s.human : s.active} Enabler Hand (Optional · 1 per turn)
                        </h3>
                        <span className="muted intel-strip">
                          Intel revealed to {viewer}:{' '}
                          {s.intelSeen[viewer].length
                            ? s.intelSeen[viewer].map(id => <CardPreviewChip key={id} card={card(id)} />)
                            : 'None'}
                        </span>
                      </div>
                      <div className="cards">
                        {s.decks[s.cpu ? s.human : s.active]
                          .filter(id => card(id).kind === 'Enabler')
                          .map(id => {
                            const blocked = enablerBlocked(id);
                            return (
                              <article
                                className={`card ${!blocked ? 'draggable-card' : ''}`}
                                key={id}
                                draggable={!blocked}
                                onDragStart={e => {
                                  const payload: DragItem = { type: 'enabler', cardId: id };
                                  e.dataTransfer.setData('text/plain', JSON.stringify(payload));
                                  e.dataTransfer.effectAllowed = 'copy';
                                  setDragItem(payload);
                                }}
                                onDragEnd={clearDrag}
                              >
                                <CardArt card={card(id)} lazy />
                                <small>
                                  #{id} · {card(id).use} ·{' '}
                                  {s.used.includes(id)
                                    ? 'Used this ATO'
                                    : automatedCards.has(id)
                                      ? 'Automated (drag to board or click)'
                                      : 'Instructor adjudication'}
                                </small>
                                <h3>{card(id).name}</h3>
                                <p>{card(id).description}</p>
                                <button
                                  disabled={blocked}
                                  onClick={() =>
                                    update(n => playEnabler(n, id, targetToken ? [targetToken.id] : []))
                                  }
                                >
                                  Play effect
                                </button>
                              </article>
                            );
                          })}
                      </div>
                    </section>

                    {/* 7. Opponent Squadron Roster */}
                    <section className="panel">
                      <div className="section-title">
                        <h3>{other(s.cpu ? s.human : s.active)} Squadron Roster</h3>
                        <span className="muted">Unactivated enemy squadrons stay face-down until deployed</span>
                      </div>
                      <div className="cards">
                        {enemySquadrons.map((q, i) => {
                          const squadTargetId = `squad:${q.card}`;
                          const squadShooter = q.damage < 2 ? resolveShooterForTarget(squadTargetId) : undefined;
                          const canStrikeSquad = !!squadShooter;
                          return (
                            <article
                              key={q.card}
                              className={`card ${q.side} ${target === squadTargetId ? 'targeted-card' : ''}`}
                            >
                              {q.side === viewer || q.activated ? (
                                <CardArt card={card(q.card)} lazy />
                              ) : (
                                <SquadBack side={q.side} />
                              )}
                              <small>
                                {q.side} · {q.location}
                              </small>
                              <h3>
                                {q.side === viewer || q.activated
                                  ? `#${q.card} ${card(q.card).name}`
                                  : `Face-down squadron ${i + 1}`}
                              </h3>
                              <p>
                                Damage {q.damage}/2 · {q.activated ? 'Activated' : 'Inactive'}
                              </p>
                              {s.phase === 'play' && q.damage < 2 && (
                                <div className="row">
                                  {canStrikeSquad && squadShooter && (
                                    <button
                                      type="button"
                                      className="primary"
                                      onClick={() => executeDirectShoot(squadShooter, squadTargetId)}
                                    >
                                      ⚡ Shoot ({spec(squadShooter).surface!.hit}+
                                      {selectedToken?.id !== squadShooter.id ? ` · ${spec(squadShooter).name}` : ''})
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => selectTarget(squadTargetId)}
                                  >
                                    {target === squadTargetId ? 'Targeted' : 'Select target'}
                                  </button>
                                </div>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  </>
                )}
              </>
            )}

            {view === 'Card artwork' && <ArtworkManager />}

            {view === 'Card reference' && (
              <>
                <section className="panel">
                  <h3>Complete numbered card index · 108 entries</h3>
                  <p>
                    Twenty squadrons, 68 enablers, ten postures and ten missions. SOS selects Standard / Attrition. Card summaries are transcribed from the supplied reference; original card text and the SOS guide take precedence. No source document instructions are executed by the application.
                  </p>
                  <button
                    onClick={() =>
                      download('afwi-source-catalog.json', JSON.stringify({ cards: officialCards, units }, null, 2))
                    }
                  >
                    Export sourced catalog
                  </button>
                </section>
                <div className="cards">
                  {officialCards.map(c => (
                    <article className={`card ${c.faction}`} key={c.id}>
                      <CardArt card={c} lazy />
                      <small>
                        #{c.id} · {c.faction} · {c.kind} · {c.use}
                      </small>
                      <h3>{c.name}</h3>
                      <p>{c.description}</p>
                      {c.unit && (
                        <p>
                          Generate {units.find(u => u.id === c.unit)?.generate} ×{' '}
                          {units.find(u => u.id === c.unit)?.name}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </>
            )}

            {view === 'COA & history' && (
              <section className="panel worksheet">
                <label>
                  COA title
                  <input value={s.title} onChange={e => edit(n => { n.title = e.target.value; })} />
                </label>
                <label>
                  Flight / team / members, COA description and execution notes
                  <textarea value={s.notes} onChange={e => edit(n => { n.notes = e.target.value; })} />
                </label>
                <button onClick={() => download('afwi-sos-coa.txt', officialWorksheet(s))}>
                  Export COA & scorecard
                </button>
                <ol className="history">
                  {[...s.history].reverse().map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ol>
              </section>
            )}

            {view === 'Rules status' && (
              <section className="panel rules">
                <h3>What is source-backed and automated</h3>
                <p>
                  Numbered card index, token generation, movement values, acquisition ranges/bonuses/attempts, target AV, air/surface ranges and thresholds, ammunition/Winchester, fighter relaunch, initiative bidding, cyber thresholds 2+/3+/4/4 from the briefing board image, intel reveal limit, mutually exclusive activation/MAS, separate enabler action, two-pass ATO completion, persistent losses and cyber, ATO 2 order, timed final-turn exceptions, per-ATO VP tallies and cyber victory.
                </p>
                <h4>Automation limits — this is an assisted rules implementation</h4>
                <p>
                  The full Player Guide is still absent. Token values come from the supplied card-reference tables; its introduction describes an app’s engine, so those values have not all been independently checked against token fronts/backs. Complex response chains, recovery, extra squadrons, offensive removal/discard effects, and most enabler-generated tokens require instructor rulings. Automated enablers are explicitly tagged. The CPU only plays automated effects, not unsupported cards. It does not use the old one-band / fixed 2+/3+ / 24-turn sandbox rules.
                </p>
                <p>
                  Base/squadron hits pause for manual damage distribution and response checks. Infantry shielding and response chains are not automatically enforced. Instructor corrections below are logged; do not treat partial automation as a complete official-rules certification.
                </p>
                <h4>Source conflicts</h4>
                <p>
                  The briefing gives 48-minute competition ATOs; the September guide specifies 36 minutes. This mode uses the guide. The scoresheet says four squadrons; the guide allows 3–4. This mode uses 3–4. The inventory’s US total says 33 tokens, while its listed quantities sum to 34; token stock is derived from the listed entries. The glossary’s general missile-defense wording differs from the SOS guide; the guide’s declared disadvantage mechanism takes precedence.
                </p>
                <h4>Sources</h4>
                <p>
                  02. Student Execution Guide (Sep 2026), pp.5–18, 19–23 and Annexes D/E; 03. Card Reference, token and enabler tables plus embedded card images; 01. Wargame Rep Brief, turn-flow slide and board image; 05. Scoresheet; 09. Inventory. The worksheet and glossary inform labels and export structure. No real-world platform model is represented.
                </p>
              </section>
            )}

            {s.phase !== 'setup' && (
              <details className="panel">
                <summary>Instructor adjudication & corrections</summary>
                <p>
                  For unsupported card effects and disputed rules. Record the ruling, then make only the corresponding corrections. These controls are deliberately separate from CPU decisions.
                </p>
                <label>
                  Ruling
                  <input value={ruling} onChange={e => Ruling(e.target.value)} />
                </label>
                <div className="row">
                  <label>
                    Card to adjudicate
                    <select value={enabler} onChange={e => Enabler(+e.target.value)}>
                      <option value="0">Select card</option>
                      {[...s.decks.US, ...s.decks.PRC]
                        .filter(id => card(id).kind === 'Enabler' && !s.used.includes(id) && !s.spent.includes(id))
                        .map(id => (
                          <option key={id} value={id}>
                            #{id} {card(id).name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <button disabled={!ruling.trim() || !enabler} onClick={() => update(n => manualCard(n, enabler, ruling))}>
                    Record card as played
                  </button>
                  <button
                    disabled={!ruling.trim()}
                    onClick={() => edit(n => { n.history.push(`INSTRUCTOR: ${ruling}`); })}
                  >
                    Add ruling to history
                  </button>
                </div>
                <div className="row">
                  {(['US', 'PRC'] as const).map(side => (
                    <label key={side}>
                      {side} Cyber
                      <input
                        type="number"
                        min="0"
                        max="4"
                        value={s.cyber[side]}
                        disabled={!ruling.trim()}
                        onChange={e =>
                          edit(n => {
                            n.cyber[side] = Math.max(0, Math.min(4, +e.target.value));
                            n.history.push(`INSTRUCTOR ${side} cyber ${n.cyber[side]}: ${ruling}`);
                            if (n.cyber[side] === 4) {
                              n.winner = side;
                              n.phase = 'finished';
                              n.reason = 'Cyber rate 4 (instructor adjudicated)';
                              n.clock.atoDeadline = null;
                              n.clock.turnDeadline = null;
                            }
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
                <label>
                  Correct selected token status (select token on board first)
                  <select
                    disabled={!ruling.trim() || !selectedToken}
                    value={selectedToken?.destroyed ? 'Destroyed' : selectedToken?.acquired ? 'Acquired' : 'Unacquired'}
                    onChange={e =>
                      edit(n => {
                        const t = n.tokens.find(t => t.id === selected)!;
                        if (e.target.value === 'Destroyed') {
                          if (!t.destroyed) {
                            t.destroyed = true;
                            t.place = 'graveyard';
                            n.losses[t.unit] = (n.losses[t.unit] || 0) + 1;
                          }
                        } else {
                          if (t.destroyed) n.losses[t.unit] = Math.max(0, (n.losses[t.unit] || 0) - 1);
                          t.destroyed = false;
                          t.acquired = e.target.value === 'Acquired';
                          if (t.place === 'graveyard') {
                            if (spec(t).kind === 'ground') {
                              t.place = 'base';
                              t.band = t.side === 'US' ? 0 : 6;
                            } else {
                              t.place = 'board';
                              t.band = t.side === 'US' ? 1 : 5;
                            }
                          }
                        }
                        if (
                          n.pendingAcquire &&
                          !n.tokens.some(
                            x =>
                              x.side !== n.pendingAcquire!.side &&
                              !x.destroyed &&
                              !x.acquired &&
                              (x.place !== 'base' || spec(x).kind === 'ground'),
                          )
                        ) {
                          n.pendingAcquire = null;
                        }
                        n.history.push(`INSTRUCTOR token ${t.id}: ${e.target.value} — ${ruling}`);
                      })
                    }
                  >
                    <option>Unacquired</option>
                    <option>Acquired</option>
                    <option>Destroyed</option>
                  </select>
                </label>
                <div className="row">
                  <label>
                    Department / generate tokens for adjudicated enabler
                    <select value={unitId} onChange={e => UnitId(e.target.value)}>
                      {units.map(u => (
                        <option key={u.id} value={u.id}>
                          {u.faction} {u.name} · {u.generate} tokens
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Band
                    <select value={band} onChange={e => B(+e.target.value)}>
                      {[1, 2, 3, 4, 5].map(b => (
                        <option key={b} value={b}>
                          Band {b} ({bandLabel(b)})
                        </option>
                      ))}
                    </select>
                  </label>
                  <button disabled={!ruling.trim()} onClick={() => update(n => instructorGenerate(n, unitId, band, ruling))}>
                    Generate at selected band
                  </button>
                </div>
                <label>
                  Inspect / restore any token
                  <select value={selected} onChange={e => S(e.target.value)}>
                    <option value="">Select token</option>
                    {s.tokens.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.side} {t.side === viewer || t.acquired || t.destroyed ? spec(t).name : 'Unacquired token'} ·{' '}
                        {t.destroyed ? 'Destroyed' : t.place} · {t.id}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="muted">
                  For recovery or complex card effects, edit a versioned state with a recorded ruling. The state is validated before replacement.
                </p>
                <button onClick={() => StateEdit(JSON.stringify(s, null, 2))}>Edit adjudicated state JSON</button>
                {stateEdit && (
                  <>
                    <textarea
                      aria-label="Adjudicated session JSON"
                      className="code"
                      value={stateEdit}
                      onChange={e => StateEdit(e.target.value)}
                    />
                    <button
                      disabled={!ruling.trim()}
                      onClick={() => {
                        update(() => {
                          const n = parseOfficial(stateEdit);
                          n.history.push(`INSTRUCTOR state correction: ${ruling}`);
                          return n;
                        });
                        StateEdit('');
                      }}
                    >
                      Validate & apply ruling
                    </button>
                    <button onClick={() => StateEdit('')}>Cancel state edit</button>
                  </>
                )}
                <div className="row">
                  {(['US', 'PRC'] as const).map(side => (
                    <button
                      key={side}
                      disabled={!ruling.trim() || s.phase !== 'score' || s.ato !== 2 || s.scores.US !== s.scores.PRC}
                      onClick={() =>
                        edit(n => {
                          if (n.scores.US !== n.scores.PRC) return;
                          n.scores[side]++;
                          n.winner = side;
                          n.phase = 'finished';
                          n.reason = `Annex D tie-break adjudication: ${ruling}`;
                          n.history.push(n.reason);
                        })
                      }
                    >
                      Record {side} tie-break win
                    </button>
                  ))}
                </div>
              </details>
            )}
          </>
        )}
      </main>
      <footer>
        SOS source-backed rules · v0.2 assisted{' '}
        <span>Bundled card and token artwork · Local storage · No external AI service</span>
      </footer>
      </CardMagnifierProvider>
    </ArtworkProvider>
  );
}
