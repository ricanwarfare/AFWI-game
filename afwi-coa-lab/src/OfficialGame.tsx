import React, { useEffect, useRef, useState } from 'react';
import { officialCards, units, automatedCards, type Side } from './official-data';
import {
  officialInitial, assignCpuStrategyDecks, prepareOfficial, initiativeRoll, chooseFirst, playIntel,
  activate, activationError, actionError, act, playEnabler, endOfficialTurn,
  nextOfficialATO, finishOfficial, tickOfficial, officialCPU, stepWatchAgent, formatStateForAI, parseOfficial,
  officialWorksheet, other, spec, card, missileDefenders, allocateDamage, autoAllocatePendingDamage,
  dismissDamage, manualCard, resolveEnablerAcquisition, instructorGenerate,
  hasBlockingWindow, effectiveAirRange, resolvePendingAttack, resolvePendingCardCancel,
  resolvePendingRemove, resolvePendingDiscard, resolvePendingReaction,
  recordActionNote, liveScoreBreakdown, adjustScore, resolveAnnexDTieBreak, squadronAvailableTokens,
  ENABLER_SPAWN_UNIT, PURE_RESPONSE_CARDS, PLASSF_CARDS, cardAvailableInHand,
  type OfficialState, type OAction, type Token, type RollRecord, type EnablerOptions, type CpuDifficulty,
} from './official-engine';
import { SetupWizard, SetupProgress } from './SetupWizard';
import { CardArt, CardMagnifierProvider, CardPreviewChip, SquadBack, TokenArt } from './CardArt';
import { ArtworkProvider, ArtworkManager } from './ArtworkLibrary';
import { StrategyDecksView, buildLegalDeckFromPreset } from './StrategyDecks';
import { ExecutionGuideView } from './ExecutionGuide';

const KEY = 'afwi-sos-sourced-v2';
const STRATEGY_ACCESS_KEY = 'afwi-strategy-unlocked';
const STRATEGY_ACCESS_HASH = '72df44820850f1e1c004626ed9dd0dd40c2e626671b4a945d1d66952d512c714';

async function verifyStrategyCode(code: string): Promise<boolean> {
  const bytes = new TextEncoder().encode(`afwi-coa-lab:${code.trim()}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return hex === STRATEGY_ACCESS_HASH;
}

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
  const latest = rolls.length ? rolls[rolls.length - 1] : null;
  const prevLatestIdRef = useRef<string | null>(latest?.id ?? null);
  const [rollingId, setRollingId] = useState<string | null>(null);
  const [rollFaces, setRollFaces] = useState<number[]>([]);

  useEffect(() => {
    const nextId = latest?.id ?? null;
    if (!nextId || nextId === prevLatestIdRef.current) {
      prevLatestIdRef.current = nextId;
      return;
    }
    prevLatestIdRef.current = nextId;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !latest) return;

    const diceCount = Math.max(1, latest.dice.length);
    setRollingId(nextId);
    setRollFaces(Array.from({ length: diceCount }, (_, i) => ((i + 1) % 4) + 1));

    const tickId = setInterval(() => {
      setRollFaces(prev =>
        Array.from({ length: diceCount }, (_, i) => {
          const cur = prev[i] ?? 1;
          return ((cur + Math.floor(Math.random() * 3)) % 4) + 1;
        }),
      );
    }, 75);

    const doneId = setTimeout(() => {
      clearInterval(tickId);
      setRollingId(null);
    }, 650);

    return () => {
      clearInterval(tickId);
      clearTimeout(doneId);
    };
  }, [latest?.id]);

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
  const isRolling = rollingId === activeRoll.id;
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
            const dieSide: Side = activeRoll.kind === 'Initiative' ? (idx === 0 ? 'US' : 'PRC') : activeRoll.side;
            const shownVal = isRolling ? (rollFaces[idx] ?? ((idx % 4) + 1)) : val;
            return (
              <div
                key={idx}
                className={`d4-die ${isRolling ? 'rolling' : `${kept ? 'kept landed' : 'dropped landed'}`} ${dieSide}`}
              >
                <span className="d4-shape" aria-hidden="true">▲</span>
                <strong className="d4-num">{shownVal}</strong>
                <small>
                  {isRolling
                    ? activeRoll.kind === 'Initiative'
                      ? idx === 0
                        ? 'US D4…'
                        : 'PRC D4…'
                      : 'Rolling…'
                    : activeRoll.kind === 'Initiative'
                      ? idx === 0
                        ? 'US D4'
                        : 'PRC D4'
                      : activeRoll.kind === 'Cyber'
                        ? `${activeRoll.side} Cyber`
                        : activeRoll.dice.length > 1
                          ? kept
                            ? 'Kept'
                            : 'Dropped'
                          : `${activeRoll.side} D4`}
                </small>
              </div>
            );
          })}
          {!isRolling && activeRoll.bonus !== 0 && (
            <div className="d4-bonus">
              <strong>+{activeRoll.bonus}</strong>
              <small>Bonus</small>
            </div>
          )}
        </div>

        <div className="dice-details">
          <div className="dice-header-row">
            {isRolling ? (
              <span className="roll-verdict info">⏳ ROLLING D4…</span>
            ) : (
              <span className={`roll-verdict ${activeRoll.success === true ? 'pass' : activeRoll.success === false ? 'fail' : 'info'}`}>
                {activeRoll.kind === 'Initiative'
                  ? `◈ INITIATIVE (${activeRoll.side} WON)`
                  : activeRoll.kind === 'Cyber'
                    ? activeRoll.success
                      ? `✓ ${activeRoll.side} CYBER +1`
                      : `✗ ${activeRoll.side} CYBER FAIL`
                    : activeRoll.success === true
                      ? `✓ ${activeRoll.kind === 'Acquire' ? 'ACQUIRED' : activeRoll.kind === 'Shoot' ? 'HIT' : 'SUCCESS'}`
                      : activeRoll.success === false
                        ? `✗ ${activeRoll.kind === 'Shoot' ? 'MISSED' : 'FAILED'}`
                        : `◈ ${activeRoll.kind.toUpperCase()}`}
              </span>
            )}
            <strong className="dice-actor">{activeRoll.actor}</strong>
            {activeRoll.target && <span className="dice-target">→ {activeRoll.target}</span>}
            <span className="dice-mode-tag">{activeRoll.mode}</span>
          </div>

          <div className="dice-formula-row">
            {isRolling ? (
              <span className="dice-outcome-text muted">
                Rolling {activeRoll.dice.length}D4 ({activeRoll.mode})…
              </span>
            ) : (
              <>
                <code className="dice-formula">{activeRoll.comparison}</code>
                <span className="dice-outcome-text">{activeRoll.outcome}</span>
              </>
            )}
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
              {r.kind === 'Initiative'
                ? `Init: US[${r.dice[0]}] vs PRC[${r.dice[1]}] (${r.side})`
                : `${r.side} ${r.kind} [${r.dice.join(',')}] ${r.success === true ? '✓' : r.success === false ? '✗' : '◈'}`}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

type LogFilter = 'All' | 'US' | 'PRC' | 'Combat' | 'Enablers';

function parseHistoryEntry(raw: string) {
  const splitIdx = raw.indexOf(' · ');
  const stamp = splitIdx >= 0 && raw.startsWith('ATO ') ? raw.slice(0, splitIdx) : '';
  const body = stamp ? raw.slice(splitIdx + 3) : raw;
  const tag: 'US' | 'PRC' | 'NOTE' | 'SYS' = body.startsWith('NOTE')
    ? 'NOTE'
    : /\bUS\b/.test(body) && !/\bPRC\b/.test(body.split(' ')[0])
      ? 'US'
      : /\bPRC\b/.test(body) && !/\bUS\b/.test(body.split(' ')[0])
        ? 'PRC'
        : body.startsWith('US ')
          ? 'US'
          : body.startsWith('PRC ')
            ? 'PRC'
            : 'SYS';
  return { stamp: stamp.replace('ATO ', 'A').replace(' / Turn ', '·T'), body, tag };
}

function ActionLogSidebar({
  history,
  collapsed,
  onToggleCollapse,
  onRecordNote,
  onExportLog,
}: {
  history: string[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  onRecordNote: (note: string) => void;
  onExportLog: () => void;
}) {
  const [filter, setFilter] = useState<LogFilter>('All');
  const [noteInput, setNoteInput] = useState('');
  const [copied, setCopied] = useState(false);

  const entries = [...history]
    .map((raw, idx) => ({ raw, seq: idx + 1, ...parseHistoryEntry(raw) }))
    .reverse()
    .filter(item => {
      if (filter === 'US') return /\bUS\b/.test(item.body);
      if (filter === 'PRC') return /\bPRC\b/.test(item.body);
      if (filter === 'Combat') {
        return /(moved|acquisition|shot|hit|destroyed|missile defense|Attack declared|Site hit|Allocated|Relaunch)/i.test(
          item.body,
        );
      }
      if (filter === 'Enablers') return /#\d+|enabler|cyber|cancel|recovered/i.test(item.body);
      return true;
    });

  return (
    <aside className={`panel action-log-sidebar ${collapsed ? 'is-collapsed' : ''}`} aria-label="Action log">
      <div className="section-title action-log-header">
        <h3>
          Action Log <span className="action-log-count">{history.length}</span>
        </h3>
        <button type="button" className="action-log-toggle" onClick={onToggleCollapse}>
          {collapsed ? 'Show' : 'Hide'}
        </button>
      </div>

      {!collapsed && (
        <>
          <div className="action-log-filters" role="group" aria-label="Filter recorded actions">
            {(['All', 'US', 'PRC', 'Combat', 'Enablers'] as const).map(f => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                className={filter === f ? 'active' : ''}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>

          <form
            className="action-log-form"
            onSubmit={e => {
              e.preventDefault();
              if (!noteInput.trim()) return;
              onRecordNote(noteInput);
              setNoteInput('');
            }}
          >
            <input
              type="text"
              aria-label="Record custom action or note"
              value={noteInput}
              onChange={e => setNoteInput(e.target.value)}
              placeholder="Record action or note…"
            />
            <button type="submit" disabled={!noteInput.trim()}>
              Record
            </button>
          </form>

          <ol className="action-log-list" aria-live="polite">
            {entries.map(item => (
              <li key={item.seq} className={`action-log-item tag-${item.tag}`}>
                <div className="action-log-meta">
                  <span className="action-log-seq">#{item.seq}</span>
                  {item.stamp && <span className="action-log-stamp">{item.stamp}</span>}
                  <span className={`action-log-tag ${item.tag}`}>{item.tag}</span>
                </div>
                <p>{item.body}</p>
              </li>
            ))}
            {!entries.length && <li className="muted">No actions match this filter yet.</li>}
          </ol>

          <div className="action-log-footer">
            <button type="button" onClick={onExportLog}>
              Export .txt
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(history.join('\n'));
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                } catch {
                  onExportLog();
                }
              }}
            >
              {copied ? '✓ Copied' : 'Copy log'}
            </button>
          </div>
        </>
      )}
    </aside>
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
      return assignCpuStrategyDecks(officialInitial(human, cpu, mode));
    }
  });
  const [selected, S] = useState('');
  const [target, T] = useState('');
  const [squad, Q] = useState(0);
  const [band, B] = useState(1);
  const [weapon, W] = useState<'air' | 'surface'>('air');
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
  const [configuringEnabler, setConfiguringEnabler] = useState<number | null>(null);
  const [logCollapsed, setLogCollapsed] = useState(false);
  const [watchSpeed, setWatchSpeed] = useState<'slow' | 'normal' | 'fast'>('normal');
  const [aiCopied, setAiCopied] = useState(false);
  const [strategyUnlocked, setStrategyUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem(STRATEGY_ACCESS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [strategyCodeInput, setStrategyCodeInput] = useState('');
  const [strategyCodeError, setStrategyCodeError] = useState('');

  const responderSide: Side = s.pendingCardCancel
    ? s.pendingCardCancel.cancellerSide
    : s.pendingAttack
      ? s.pendingAttack.declaredDefense === undefined
        ? s.pendingAttack.defenderSide
        : s.pendingAttack.attackerSide
      : s.pendingDiscard
        ? s.pendingDiscard.victimSide
        : s.pendingReaction
          ? s.pendingReaction.side
          : s.active;
  const viewer: Side = s.watch ? s.active : s.cpu ? s.human : responderSide;
  const turnKey = [
    s.ato,
    s.turn,
    responderSide,
    s.pendingAttack ? `atk-${s.pendingAttack.declaredDefense ?? 'ask'}` : '',
    s.pendingCardCancel ? `cc-${s.pendingCardCancel.cardId}` : '',
    s.pendingDiscard ? 'disc' : '',
    s.pendingReaction ? 'rx' : '',
  ].join('-');
  const [revealedTurn, revealTurn] = useState('');

  useEffect(() => {
    S('');
    T('');
    Q(0);
    B(s.active === 'US' ? 1 : 5);
    Adv(false);
    Dis(false);
    setConfiguringEnabler(null);
    setDragItem(null);
    setDragOverZone(null);
    setDragOverTarget('');
    setDragBoardEnabler(false);
  }, [turnKey, setupRevision]);

  const update = (f: (s: OfficialState) => OfficialState) => {
    try {
      const n = f(s);
      U(p => [...p.slice(-59), s]);
      set(n);
      setInspectedRollId('');
      setConfiguringEnabler(null);
      M('');
    } catch (e) {
      M(String(e));
    }
  };

  const canUndo = undo.length > 0;
  const prevTurnIdx = (() => {
    for (let i = undo.length - 1; i >= 0; i--) {
      const snap = undo[i];
      if (snap.phase !== 'play') continue;
      const isDiffTurn = snap.ato !== s.ato || snap.turn !== s.turn || snap.active !== s.active;
      if (!isDiffTurn) continue;
      if (s.cpu && !s.watch && snap.active !== s.human) continue;
      let start = i;
      while (
        start > 0 &&
        undo[start - 1].phase === 'play' &&
        undo[start - 1].ato === snap.ato &&
        undo[start - 1].turn === snap.turn &&
        undo[start - 1].active === snap.active
      ) {
        start--;
      }
      return start;
    }
    return -1;
  })();

  const performUndo = () => {
    if (!undo.length) return;
    const prev = undo[undo.length - 1];
    set(prev);
    U(p => p.slice(0, -1));
    S('');
    Q(0);
    setConfiguringEnabler(null);
    M(`↶ Undid last action (ATO ${prev.ato} · Turn ${prev.turn})`);
  };

  const performPrevTurn = () => {
    if (prevTurnIdx < 0) return;
    const prev = undo[prevTurnIdx];
    set(prev);
    U(p => p.slice(0, prevTurnIdx));
    S('');
    Q(0);
    setConfiguringEnabler(null);
    M(`⏮ Returned to start of ${prev.active} Turn ${prev.turn} (ATO ${prev.ato})`);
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

  const blocking = hasBlockingWindow(s);

  const watchDelay = watchSpeed === 'fast' ? 350 : watchSpeed === 'slow' ? 1800 : 900;

  useEffect(() => {
    if (s.watch) {
      if (s.paused || s.phase !== 'play') return;
      const id = setTimeout(() => {
        set(p => {
          try {
            return stepWatchAgent(p);
          } catch (e) {
            M(`Watch Agent paused: ${e}`);
            return { ...p, paused: true };
          }
        });
      }, watchDelay);
      return () => clearTimeout(id);
    }
    if (!s.cpu || s.paused || s.phase !== 'play' || s.active === s.human || blocking) return;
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
  }, [s.watch, s.cpu, s.paused, s.phase, s.active, s.turn, blocking, s.human, watchDelay, s.pendingAttack, s.pendingCardCancel, s.pendingReaction, s.pendingRemove, s.pendingDiscard, s.pendingAcquire, s.pending]);

  const busy = s.watch || (s.cpu && s.active !== s.human && !blocking);
  const canAct = !s.watch && s.phase === 'play' && !(s.cpu && s.active !== s.human) && !blocking;
  const enemy = other(s.active);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (view !== 'Play' || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (canAct && (e.key === 'e' || e.key === 'E')) {
        e.preventDefault();
        update(n => endOfficialTurn(n));
        S('');
        Q(0);
      } else if (canUndo && !busy && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        performUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, canAct, canUndo, busy, undo, s]);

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

  const selectTarget = (nextTarget: string) => {
    T(nextTarget);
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
  };

  const selectSquadron = (cardId: number) => {
    Q(prev => (prev === cardId ? 0 : cardId));
    S('');
  };

  const action = (kind: OAction['kind'], overrides?: Partial<OAction>): OAction => ({
    kind,
    token: selected,
    target,
    band,
    standoff: false,
    weapon,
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
    return !actionError(s, {
      kind: 'shoot',
      token: tokId,
      target: targetId,
      weapon: autoWeapon,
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
    S(shooter.id);
    Q(0);
    selectTarget(targetId);
    update(n =>
      act(n, {
        kind: 'shoot',
        token: shooter.id,
        target: targetId,
        weapon: autoW,
        advantage: adv,
        disadvantage: dis,
      }),
    );
  };

  const enablerStatus = (id: number): { blocked: boolean; note: string } => {
    const c = card(id);
    const side = c.faction;
    const opp = other(side);
    if (s.discarded.includes(id)) return { blocked: true, note: 'Discarded' };
    if (s.used.includes(id)) return { blocked: true, note: 'Used this ATO' };
    if (s.spent.includes(id)) return { blocked: true, note: 'Spent (1U)' };
    if (!automatedCards.has(id)) return { blocked: true, note: 'Instructor adjudication' };
    if ([11, 29, 32, 38, 39, 65, 79, 92, 93].includes(id)) {
      return { blocked: true, note: 'Response · auto-prompts on trigger' };
    }
    if (!canAct || side !== s.active) {
      return { blocked: true, note: c.use.includes('Resp') ? 'Response · auto-prompts on trigger' : 'Automated' };
    }
    if (!PURE_RESPONSE_CARDS.has(id) && id !== 13 && s.use.enabler) {
      return { blocked: true, note: '1 enabler already played this turn' };
    }
    const oppBoard = s.tokens.filter(
      t => !t.destroyed && t.side === opp && (t.place !== 'base' || spec(t).kind === 'ground'),
    );
    const oppUnacq = oppBoard.filter(t => !t.acquired);
    if ([21, 24, 25, 34, 81, 83, 84].includes(id) && s.cyber[side] <= 0) {
      return { blocked: true, note: 'Requires Cyber Rate ≥ 1' };
    }
    if ([23, 33, 82].includes(id) && s.cyber[opp] <= 0) {
      return { blocked: true, note: 'Enemy Cyber 0 (auto-prompts to cancel)' };
    }
    if ([14, 21, 31, 70, 73, 83, 94, 98].includes(id) && !oppUnacq.length) {
      return { blocked: true, note: 'No unacquired enemy tokens' };
    }
    if (
      id === 72 &&
      !oppUnacq.length &&
      !(
        s.tokens.some(t => t.side === side && !t.destroyed && spec(t).air && t.airAmmo > 0) &&
        oppBoard.some(t => spec(t).kind === 'air')
      )
    ) {
      return { blocked: true, note: 'Needs unacquired target or air combat' };
    }
    if ([43, 44, 77, 89].includes(id) && !oppBoard.some(t => spec(t).kind === 'ship' && t.place === 'board')) {
      return { blocked: true, note: [43, 89].includes(id) ? 'No enemy ship (auto-prompts vs sub)' : 'No enemy ship on board' };
    }
    if ([25, 84].includes(id) && !oppBoard.some(t => spec(t).name.includes('UAS'))) {
      return { blocked: true, note: 'No enemy UAS on board' };
    }
    if (id === 34 && !oppBoard.length) {
      return { blocked: true, note: 'No enemy tokens on board' };
    }
    if ([24, 81].includes(id)) {
      const oppHand = s.decks[opp].filter(cid => card(cid).kind === 'Enabler' && cardAvailableInHand(s, opp, cid));
      if (!oppBoard.length && !oppHand.length) return { blocked: true, note: 'No enemy tokens or hand cards' };
    }
    if (id in ENABLER_SPAWN_UNIT && id !== 42) {
      const u = units.find(item => item.id === ENABLER_SPAWN_UNIT[id].unitId)!;
      const maxStock = u.name === 'B-52' ? 2 : u.name === 'ADA' && u.faction === 'US' ? 2 : u.generate;
      const avail = maxStock - (s.losses[u.id] || 0) - s.tokens.filter(t => t.unit === u.id && !t.destroyed).length;
      if (avail <= 0) return { blocked: true, note: 'No tokens left in stock' };
    }
    if ([16, 66].includes(id)) {
      const hasReserve = officialCards.some(
        item =>
          item.faction === side &&
          item.kind === 'Squadron' &&
          !s.destroyedSquadrons.includes(item.id) &&
          !s.squadrons.some(q => q.card === item.id),
      );
      if (!hasReserve) return { blocked: true, note: 'No reserve squadrons available' };
    }
    if (id === 20 && !s.squadrons.some(q => q.side === 'US' && !q.activated && q.damage < 2)) {
      return { blocked: true, note: 'No unactivated US squadron' };
    }
    if (
      id === 74 &&
      !s.squadrons.some(
        q =>
          q.side === 'PRC' &&
          q.damage < 2 &&
          ['J-20B', 'J-16', 'J-10', 'JH-7', 'J-15'].includes(units.find(u => u.id === card(q.card).unit)!.name),
      )
    ) {
      return { blocked: true, note: 'No PRC fighter squadron' };
    }
    if (id === 91 && !s.spent.some(cid => PLASSF_CARDS.has(cid) && cid !== 91)) {
      return { blocked: true, note: 'No spent PLASSF card yet' };
    }
    if (
      id === 18 &&
      !s.used.some(cid => cid !== 18 && card(cid).faction === 'US') &&
      !s.squadrons.some(q => q.side === 'US' && q.damage >= 2)
    ) {
      return { blocked: true, note: 'No used US card or destroyed squadron' };
    }
    if ([12, 17].includes(id) && !s.tokens.some(t => t.side === 'US' && t.destroyed && spec(t).kind === 'air')) {
      return { blocked: true, note: 'Auto-prompts when US aircraft is lost' };
    }
    if (
      id === 67 &&
      !s.squadrons.some(
        q => q.side === 'PRC' && q.activated && q.damage < 2 && !s.tokens.some(t => t.squadron === q.card && !t.destroyed),
      )
    ) {
      return { blocked: true, note: 'Auto-prompts when PRC squadron loses last token' };
    }
    if (id === 68) {
      const hasUasAcq = s.tokens.some(
        uTok =>
          uTok.side === 'PRC' &&
          !uTok.destroyed &&
          uTok.place === 'board' &&
          spec(uTok).name.includes('UAS') &&
          oppUnacq.some(e => Math.abs(uTok.band - e.band) <= spec(uTok).acquire),
      );
      if (!hasUasAcq) return { blocked: true, note: 'Requires PRC UAS with target in range' };
    }
    return {
      blocked: false,
      note:
        id in ENABLER_SPAWN_UNIT && ENABLER_SPAWN_UNIT[id].anyBand
          ? 'Automated (drag to Band 1–5 or click)'
          : 'Automated (drag to board or click)',
    };
  };

  const enablerBlocked = (id: number) => enablerStatus(id).blocked;

  const triggerEnablerFromHand = (id: number) => {
    const side = card(id).faction;
    const opp = other(side);
    if (id in ENABLER_SPAWN_UNIT && ENABLER_SPAWN_UNIT[id].anyBand) {
      setConfiguringEnabler(prev => (prev === id ? null : id));
      return;
    }
    if ([40, 95, 96].includes(id)) {
      setConfiguringEnabler(prev => (prev === id ? null : id));
      return;
    }
    if ([16, 66].includes(id)) {
      const reserves = officialCards.filter(
        item =>
          item.faction === side &&
          item.kind === 'Squadron' &&
          !s.destroyedSquadrons.includes(item.id) &&
          !s.squadrons.some(q => q.card === item.id),
      );
      if (reserves.length > 1) {
        setConfiguringEnabler(prev => (prev === id ? null : id));
        return;
      }
    }
    if (id === 20) {
      const cands = s.squadrons.filter(q => q.side === 'US' && !q.activated && q.damage < 2);
      if (cands.length > 1) {
        setConfiguringEnabler(prev => (prev === id ? null : id));
        return;
      }
    }
    if (id === 74) {
      const cands = s.squadrons.filter(
        q =>
          q.side === 'PRC' &&
          q.damage < 2 &&
          ['J-20B', 'J-16', 'J-10', 'JH-7', 'J-15'].includes(units.find(u => u.id === card(q.card).unit)!.name),
      );
      if (cands.length > 1) {
        setConfiguringEnabler(prev => (prev === id ? null : id));
        return;
      }
    }
    if ([24, 81].includes(id)) {
      const oppBoard = s.tokens.some(
        t => !t.destroyed && t.side === opp && (t.place !== 'base' || spec(t).kind === 'ground'),
      );
      const oppHand = s.decks[opp].some(cid => card(cid).kind === 'Enabler' && cardAvailableInHand(s, opp, cid));
      if (oppBoard && oppHand) {
        setConfiguringEnabler(prev => (prev === id ? null : id));
        return;
      }
      update(n => playEnabler(n, id, { choice: oppBoard ? 'remove' : 'discard' }));
      return;
    }
    if (id === 72) {
      const oppUnacq = s.tokens.some(
        t => !t.destroyed && t.side === opp && !t.acquired && (t.place !== 'base' || spec(t).kind === 'ground'),
      );
      if (oppUnacq) {
        setConfiguringEnabler(prev => (prev === id ? null : id));
        return;
      }
      update(n => playEnabler(n, id, { choice: 'advantage' }));
      return;
    }
    if (id === 18) {
      const optsCount =
        s.squadrons.filter(q => q.side === 'US' && q.damage >= 2).length +
        s.used.filter(cid => cid !== 18 && card(cid).faction === 'US').length;
      if (optsCount > 1) {
        setConfiguringEnabler(prev => (prev === id ? null : id));
        return;
      }
    }
    if (id === 91) {
      const spentP = s.spent.filter(cid => PLASSF_CARDS.has(cid) && cid !== 91);
      if (spentP.length > 1) {
        setConfiguringEnabler(prev => (prev === id ? null : id));
        return;
      }
    }
    update(n => playEnabler(n, id, targetToken ? { targets: [targetToken.id] } : {}));
  };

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
      set(assignCpuStrategyDecks(officialInitial(s.human, s.cpu, s.mode, !!s.watch)));
      restartSetup(value => value + 1);
      S('');
      T('');
      Q(0);
      Bid([]);
      OtherBid([]);
      setConfiguringEnabler(null);
      V('Play');
    }
  };

  const targetName = (t: Token) =>
    `${t.side} ${t.side === viewer || t.acquired ? spec(t).name : 'unacquired token'} · ${t.place === 'standoff' ? 'standoff' : `band ${t.band}`} · AV ${spec(t).av}`;

  const hiddenPassPlay = !s.cpu && !s.watch && s.phase === 'play' && revealedTurn !== turnKey;

  const friendlySquadrons = s.squadrons.filter(q => q.side === viewer);
  const enemySquadrons = s.squadrons.filter(q => q.side !== viewer);
  const validMoveBands = selectedToken ? [0, 1, 2, 3, 4, 5, 6].filter(b => canTokenMoveToBand(selectedToken.id, b)) : [];

  const bandLabel = (b: number) =>
    b === 0 ? 'US Base / Standoff' : b === 6 ? 'PRC Base / Standoff' : `Band ${b} (PRC ${6 - b})`;

  // Helpful guidance prompt for the current moment in the turn
  const turnGuidance = (() => {
    if (busy) return 'CPU is resolving its turn automatically…';
    if (s.pendingCardCancel) return `${s.pendingCardCancel.cancellerSide}: Decide above whether to cancel #${s.pendingCardCancel.cardId} ${card(s.pendingCardCancel.cardId).name}.`;
    if (s.pendingAttack) {
      return s.pendingAttack.declaredDefense === undefined
        ? `Attack declared! ${s.pendingAttack.defenderSide}: Choose Defend or Decline above before the hit die rolls.`
        : `${s.pendingAttack.attackerSide}: Decide above whether to cancel Missile Defense before the hit die rolls.`;
    }
    if (s.pendingReaction) return `${s.pendingReaction.side}: Choose whether to play a recovery / decoy response card above.`;
    if (s.pendingRemove) return `Select ${s.pendingRemove.remaining} enemy token(s) above to destroy.`;
    if (s.pendingDiscard) return `${s.pendingDiscard.victimSide}: Select ${s.pendingDiscard.remaining} enabler card(s) above to discard.`;
    if (s.pendingAcquire) return `Select ${s.pendingAcquire.remaining} unacquired enemy token(s) highlighted above.`;
    if (s.pending) return `Allocate ${s.pending.amount} remaining site damage above (or play a base-defense response card).`;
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
                    Bid([]);
                    OtherBid([]);
                    setConfiguringEnabler(null);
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
        Supplied AFWI cards and September 2026 SOS guide · All 68 enablers & declared-attack missile defense automated · Recreational tabletop only
      </div>
      <nav aria-label="Primary">
        {['Play', 'Strategy decks', 'Execution guide', 'Card reference', 'Card artwork', 'COA & history', 'Rules status'].map(x => (
          <button key={x} onClick={() => V(x)} className={view === x ? 'active' : ''}>
            {x === 'Strategy decks' && !strategyUnlocked ? `🔒 ${x}` : x}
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
            <h2>Pass the device to {responderSide}</h2>
            <p>
              ATO {s.ato} · Turn {s.turn}
              {responderSide !== s.active ? ' · Response / Defense Window' : ''}. Your hand and board are covered. Clocks: ATO{' '}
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
                  ATTRITION / STANDARD ·{' '}
                  {s.watch
                    ? `WATCH AGENTS (${(s.cpuDifficulty || 'hard').toUpperCase()}) · US CPU vs PRC CPU (Active: ${s.active})`
                    : s.cpu
                      ? `YOU: ${s.human} / CPU (${(s.cpuDifficulty || 'hard').toUpperCase()}): ${other(s.human)}`
                      : 'LOCAL PASS & PLAY'}
                </p>
                <h2>
                  {s.phase === 'finished'
                    ? `${s.winner} ${s.winner === 'Draw' ? '' : 'wins'}`
                    : s.phase === 'setup'
                      ? `Prepare ATO ${s.ato}`
                      : s.phase === 'score'
                        ? `ATO ${s.ato} scorecard`
                        : s.pendingAttack
                          ? `${responderSide} · Attack Declared`
                          : busy
                            ? 'CPU turn'
                            : `${s.active} to play`}
                </h2>
              </div>
              <div className="phase">
                ATO {s.ato}/2 · Turn {s.turn}
                <span>{s.phase}</span>
                {s.cpu && (
                  <select
                    aria-label="CPU difficulty"
                    title="Select CPU difficulty (Easy, Medium, Hard)"
                    value={s.cpuDifficulty || 'hard'}
                    onChange={e => {
                      const diff = e.target.value as CpuDifficulty;
                      edit(n => {
                        n.cpuDifficulty = diff;
                        if (n.phase === 'setup') {
                          const updated = assignCpuStrategyDecks(n);
                          n.decks = updated.decks;
                          n.cpuDeckId = updated.cpuDeckId;
                        }
                      });
                    }}
                  >
                    <option value="easy">CPU: Easy</option>
                    <option value="medium">CPU: Medium</option>
                    <option value="hard">CPU: Hard</option>
                  </select>
                )}
                {s.watch ? (
                  <>
                    <button
                      type="button"
                      disabled={s.phase !== 'play'}
                      onClick={() => set(p => stepWatchAgent(p))}
                    >
                      Next ▸
                    </button>
                    <button
                      type="button"
                      className={!s.paused ? 'primary' : ''}
                      onClick={() => edit(n => { n.paused = !n.paused; })}
                    >
                      {s.paused ? 'Auto ▶' : 'Pause ⏸'}
                    </button>
                    <select
                      aria-label="Watch speed"
                      value={watchSpeed}
                      onChange={e => setWatchSpeed(e.target.value as 'slow' | 'normal' | 'fast')}
                    >
                      <option value="slow">Slow</option>
                      <option value="normal">Normal</option>
                      <option value="fast">Fast</option>
                    </select>
                  </>
                ) : (
                  s.cpu && (
                    <button onClick={() => edit(n => { n.paused = !n.paused; })}>
                      {s.paused ? 'Resume CPU' : 'Pause CPU'}
                    </button>
                  )
                )}
                <button
                  type="button"
                  className="copy-ai-btn"
                  title="Copy current tactical state as structured text for an AI assistant"
                  onClick={() => {
                    const text = formatStateForAI(s);
                    navigator.clipboard?.writeText(text).then(
                      () => {
                        setAiCopied(true);
                        setTimeout(() => setAiCopied(false), 1800);
                      },
                      () => M('Clipboard copy unavailable in this browser.'),
                    );
                  }}
                >
                  {aiCopied ? '✓ Copied for AI' : '🤖 Copy state for AI'}
                </button>
              </div>
            </div>

            {view === 'Play' && (
              <>
                {s.phase === 'setup' && (
                  <SetupWizard
                    key={`${s.ato}-${setupRevision}`}
                    state={s}
                    edit={edit}
                    onOpenStrategyDecks={() => V('Strategy decks')}
                    strategyUnlocked={strategyUnlocked}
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
                  <div className={`official-play-layout ${logCollapsed ? 'log-collapsed' : ''}`}>
                    <div className="official-play-main">
                    {/* 1. Live Score Keeper & Clocks Bar */}
                    <div className="bottom-grid">
                      {(['US', 'PRC'] as const).map(side => {
                        const sb = liveScoreBreakdown(s, side);
                        const oppSb = liveScoreBreakdown(s, other(side));
                        const diff = sb.projectedTotal - oppSb.projectedTotal;
                        return (
                          <section className="panel compact-score-panel score-keeper-panel" key={side} aria-label={`${side} score keeper`}>
                            <div className="section-title">
                              <h3 className={side}>
                                {side} Score Keeper
                                {diff > 0 && <span className="score-lead-pill">+{diff} Lead</span>}
                                {diff === 0 && sb.projectedTotal > 0 && <span className="score-lead-pill tied">Tied</span>}
                              </h3>
                              <span className="muted">
                                {s.atoScores[side].length
                                  ? `Tallied ATO: ${s.atoScores[side].join(' / ')}`
                                  : `Live ATO ${s.ato}: +${sb.currentAtoVp} VP`}
                              </span>
                            </div>
                            <div className="official-score">
                              <span>
                                {sb.projectedTotal}
                                <small>{s.phase === 'play' ? 'Live Total VP' : 'Campaign VP'}</small>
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
                            <div className="score-breakdown-strip" aria-label={`${side} VP breakdown`}>
                              <span>Heavy (3): {sb.heavyVp}</span>
                              <span>Squads (2): {sb.squadronVp}</span>
                              <span>Air/UAS (1): {sb.lightVp}</span>
                              <span>Base (1): {sb.baseDmgVp}</span>
                              {sb.adjustment !== 0 && (
                                <span className="score-adj-chip">
                                  Manual: {sb.adjustment > 0 ? `+${sb.adjustment}` : sb.adjustment}
                                </span>
                              )}
                            </div>
                            <div className="score-keeper-controls">
                              <span className="muted">Manual VP:</span>
                              <button
                                type="button"
                                aria-label={`Subtract 1 VP from ${side}`}
                                onClick={() => update(n => adjustScore(n, side, -1))}
                              >
                                -1
                              </button>
                              <button
                                type="button"
                                aria-label={`Add 1 VP to ${side}`}
                                onClick={() => update(n => adjustScore(n, side, 1))}
                              >
                                +1
                              </button>
                            </div>
                          </section>
                        );
                      })}
                      <section className="panel compact-score-panel">
                        <div className="section-title">
                          <h3>Clocks</h3>
                          <div className="row" style={{ gap: '.35rem' }}>
                            <button
                              type="button"
                              disabled={!canUndo || busy}
                              title="Undo last action (Shortcut: Z)"
                              onClick={performUndo}
                            >
                              ↶ Undo
                            </button>
                            <button
                              type="button"
                              disabled={prevTurnIdx < 0 || busy}
                              title="Return to the start of your previous turn"
                              onClick={performPrevTurn}
                            >
                              ⏮ Prev Turn
                            </button>
                          </div>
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
                        {s.ato === 1 && (
                          <div className="ato2-carryover-grid" aria-label="Permanent losses carried to ATO 2">
                            {(['US', 'PRC'] as Side[]).map(lostSide => {
                              const sideSqs = officialCards.filter(c => c.faction === lostSide && c.kind === 'Squadron');
                              const deadSqs = sideSqs.filter(
                                c => s.squadrons.some(q => q.card === c.id && q.damage >= 2) || s.destroyedSquadrons.includes(c.id),
                              );
                              const partialSqs = sideSqs.filter(c => {
                                if (deadSqs.some(d => d.id === c.id)) return false;
                                const u = units.find(x => x.id === c.unit);
                                const lostCount = s.squadronLosses?.[c.id] || 0;
                                return u && lostCount > 0;
                              });
                              const spent1U = s.spent.filter(id => card(id).faction === lostSide);
                              return (
                                <div key={lostSide} className={`ato2-carryover-box ${lostSide}`}>
                                  <strong>{lostSide} Carried to ATO 2</strong>
                                  {deadSqs.length === 0 && partialSqs.length === 0 && spent1U.length === 0 ? (
                                    <p className="muted" style={{ margin: '.25rem 0 0' }}>
                                      No permanent squadron, aircraft, or 1U losses.
                                    </p>
                                  ) : (
                                    <div className="ato2-loss-pills">
                                      {deadSqs.map(c => (
                                        <span key={c.id} className="loss-pill dead">
                                          ✗ #{c.id} {c.name} (Destroyed — locked)
                                        </span>
                                      ))}
                                      {partialSqs.map(c => {
                                        const u = units.find(x => x.id === c.unit)!;
                                        const lostCount = s.squadronLosses?.[c.id] || 0;
                                        const rem = Math.max(0, u.generate - lostCount);
                                        return (
                                          <span key={c.id} className={`loss-pill ${rem === 0 ? 'dead' : 'partial'}`}>
                                            {rem === 0 ? '✗' : '⚠'} #{c.id} {c.name} ({rem}/{u.generate} {u.name} left)
                                          </span>
                                        );
                                      })}
                                      {spent1U.map(id => (
                                        <span key={id} className="loss-pill spent">
                                          ✗ #{id} {card(id).name} (1U Spent)
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {s.ato === 1 ? (
                          <button className="primary" onClick={() => update(nextOfficialATO)}>
                            Prepare ATO 2 from available cards
                          </button>
                        ) : s.scores.US === s.scores.PRC ? (
                          <button className="primary" onClick={() => update(n => resolveAnnexDTieBreak(n))}>
                            Resolve Annex D Tie-Break (+1 VP)
                          </button>
                        ) : (
                          <button className="primary" onClick={() => update(finishOfficial)}>
                            Complete campaign
                          </button>
                        )}
                        {s.ato === 2 && s.scores.US === s.scores.PRC && (
                          <p className="validation">
                            Tie ({s.scores.US}–{s.scores.PRC}): Annex D resolves by Ships/ADA → Squadron Cards → Aircraft/other Tokens → Damage to Airbase → Best-of-3 dice, awarding +1 VP to the winner.
                          </p>
                        )}
                      </section>
                    )}

                    {/* 2. High-Priority Interrupt Windows (Top of Tabletop when active) */}
                    {s.pendingCardCancel && (
                      <section className="panel pending attack-declared-banner">
                        <h3>
                          Response Window · {s.pendingCardCancel.cancellerSide} may cancel #{s.pendingCardCancel.cardId}{' '}
                          {card(s.pendingCardCancel.cardId).name}
                        </h3>
                        <p>
                          {s.pendingCardCancel.side} declared <b>#{s.pendingCardCancel.cardId} {card(s.pendingCardCancel.cardId).name}</b> (
                          {card(s.pendingCardCancel.cardId).description}). Choose whether to spend a response card to cancel it.
                        </p>
                        <div className="row">
                          {s.pendingCardCancel.cancelCards.map(cid => (
                            <button
                              key={cid}
                              className="primary"
                              onClick={() => update(n => resolvePendingCardCancel(n, cid))}
                            >
                              ⚡ Cancel with #{cid} {card(cid).name}
                            </button>
                          ))}
                          <button onClick={() => update(n => resolvePendingCardCancel(n, null))}>
                            Allow #{s.pendingCardCancel.cardId} to resolve
                          </button>
                        </div>
                      </section>
                    )}

                    {s.pendingAttack && (() => {
                      const pa = s.pendingAttack;
                      const atkTok = pa.token ? s.tokens.find(x => x.id === pa.token) : undefined;
                      const atkLabel =
                        pa.kind === 'enabler-strike'
                          ? `${pa.attackerSide} #${pa.enablerCard} ${card(pa.enablerCard!).name}`
                          : atkTok
                            ? `${pa.attackerSide} ${atkTok.side === viewer || atkTok.acquired ? spec(atkTok).name : 'Unacquired unit'} (${atkTok.place === 'standoff' ? 'Standoff' : `Band ${pa.fromBand}`})`
                            : `${pa.attackerSide} attacker (Band ${pa.fromBand})`;
                      const tgtSq = pa.target.startsWith('squad:')
                        ? s.squadrons.find(q => q.card === Number(pa.target.slice(6)))
                        : undefined;
                      const tgtTok = !pa.target.startsWith('base:') && !pa.target.startsWith('squad:')
                        ? s.tokens.find(x => x.id === pa.target)
                        : undefined;
                      const tgtBand =
                        pa.target.startsWith('base:') || pa.target.startsWith('squad:')
                          ? pa.defenderSide === 'US'
                            ? 0
                            : 6
                          : tgtTok?.band ?? 0;
                      const tgtLabel = pa.target.startsWith('base:')
                        ? `${pa.defenderSide} Airbase`
                        : tgtSq
                          ? `${pa.defenderSide} Squadron (${tgtSq.side === viewer || tgtSq.activated ? `#${tgtSq.card} ${card(tgtSq.card).name}` : tgtSq.location})`
                          : tgtTok
                            ? `${tgtTok.side} ${tgtTok.side === viewer || tgtTok.acquired ? spec(tgtTok).name : 'token'} (Band ${tgtTok.band})`
                            : pa.target;
                      const eligibleDefs = missileDefenders(
                        s,
                        { band: pa.fromBand },
                        { side: pa.defenderSide, band: tgtBand },
                      );
                      const declaredDefTok = pa.declaredDefense
                        ? s.tokens.find(x => x.id === pa.declaredDefense)
                        : undefined;
                      const cancelMdId = pa.attackerSide === 'US' ? 29 : 79;

                      return (
                        <section className="panel pending attack-declared-banner" aria-label="Attack declared">
                          <h3>
                            ⚡ Attack Declared ·{' '}
                            {pa.declaredDefense === undefined
                              ? `${pa.defenderSide} Missile Defense Window (Before Hit Roll)`
                              : `${pa.attackerSide} Counter-Defense Window`}
                          </h3>
                          <div className="attack-matchup">
                            <div className="attack-combatant">
                              <small>Attacker</small>
                              <strong className={pa.attackerSide}>{atkLabel}</strong>
                            </div>
                            <span className="attack-arrow" aria-hidden="true">→</span>
                            <div className="attack-combatant">
                              <small>Target</small>
                              <strong className={pa.defenderSide}>{tgtLabel}</strong>
                            </div>
                          </div>

                          {pa.declaredDefense === undefined ? (
                            <>
                              <p>
                                Per the SOS Student Execution Guide, {pa.defenderSide} may declare Missile Defense from an eligible unit in the Weapon Engagement Zone to impose <b>Disadvantage</b> before the hit die is rolled (naval defenders spend 1 air salvo).
                              </p>
                              <div className="row">
                                {eligibleDefs.map(d => (
                                  <button
                                    key={d.id}
                                    className="primary"
                                    onClick={() => update(n => resolvePendingAttack(n, { defendWith: d.id }))}
                                  >
                                    🛡 Defend with {spec(d).name} (Band {d.band} ·{' '}
                                    {d.airAmmo > 10 ? '∞ ammo' : `${d.airAmmo} salvo${d.airAmmo === 1 ? '' : 's'}`})
                                  </button>
                                ))}
                                <button onClick={() => update(n => resolvePendingAttack(n, { defendWith: null }))}>
                                  Decline Defense & Roll Hit
                                </button>
                              </div>
                            </>
                          ) : (
                            <>
                              <p>
                                {pa.defenderSide} declared Missile Defense using{' '}
                                <b>{declaredDefTok ? spec(declaredDefTok).name : 'Missile Defense'}</b> (imposes Disadvantage).{' '}
                                {pa.attackerSide} may cancel Missile Defense before rolling.
                              </p>
                              <div className="row">
                                {cardAvailableInHand(s, pa.attackerSide, cancelMdId) && (
                                  <button
                                    className="primary"
                                    onClick={() => update(n => resolvePendingAttack(n, { cancelMdCard: cancelMdId }))}
                                  >
                                    ⚡ Play #{cancelMdId} {card(cancelMdId).name} (Cancel Missile Defense)
                                  </button>
                                )}
                                {pa.attackerSide === 'US' &&
                                  pa.weapon === 'surface' &&
                                  atkTok &&
                                  spec(atkTok).kind === 'air' &&
                                  cardAvailableInHand(s, 'US', 13) && (
                                    <button
                                      onClick={() => update(n => resolvePendingAttack(n, { forwardObservers: true }))}
                                    >
                                      🎯 Play #13 Forward Observers (Auto-Hit)
                                    </button>
                                  )}
                                <button onClick={() => update(n => resolvePendingAttack(n, {}))}>
                                  Roll Hit (with Missile Defense)
                                </button>
                              </div>
                            </>
                          )}
                        </section>
                      );
                    })()}

                    {s.pendingReaction && (() => {
                      const pr = s.pendingReaction;
                      const lostTok = pr.lostTokenId ? s.tokens.find(t => t.id === pr.lostTokenId) : undefined;
                      return (
                        <section className="panel pending">
                          <h3>
                            {pr.side} Response Window ·{' '}
                            {pr.kind === 'reserves'
                              ? `#${pr.squadronCard} ${card(pr.squadronCard!).name} lost its last aircraft`
                              : `Lost ${lostTok ? spec(lostTok).name : 'unit'}`}
                          </h3>
                          <p>
                            {pr.kind === 'reserves'
                              ? 'Play #67 Reserves to regenerate this squadron ready to launch again, or decline.'
                              : 'Play a response card to cancel the hit or recover the lost aircraft face-down in Band 1, or decline.'}
                          </p>
                          <div className="row">
                            {pr.options.map(cid => (
                              <button
                                key={cid}
                                className="primary"
                                onClick={() => update(n => resolvePendingReaction(n, cid))}
                              >
                                ⚡ Play #{cid} {card(cid).name}
                              </button>
                            ))}
                            <button onClick={() => update(n => resolvePendingReaction(n, null))}>
                              Decline Response
                            </button>
                          </div>
                        </section>
                      );
                    })()}

                    {s.pendingRemove && (() => {
                      const pr = s.pendingRemove;
                      const opp = other(pr.side);
                      const eligible = s.tokens.filter(
                        t =>
                          t.side === opp &&
                          !t.destroyed &&
                          (t.place !== 'base' || spec(t).kind === 'ground') &&
                          (!pr.uasOnly || spec(t).name.includes('UAS')) &&
                          (!pr.shipOnly || (spec(t).kind === 'ship' && t.place === 'board')),
                      );
                      return (
                        <section className="panel pending">
                          <h3>
                            #{pr.cardId} {card(pr.cardId).name} · Remove {pr.remaining} {opp}{' '}
                            {pr.shipOnly ? 'ship' : pr.uasOnly ? 'UAS' : 'token'}(s)
                          </h3>
                          <p>Select {pr.remaining} eligible enemy unit(s) to destroy.</p>
                          <div className="row">
                            {eligible.map(t => (
                              <button
                                key={t.id}
                                className="primary"
                                onClick={() => update(n => resolvePendingRemove(n, t.id))}
                              >
                                Destroy {targetName(t)}
                              </button>
                            ))}
                          </div>
                        </section>
                      );
                    })()}

                    {s.pendingDiscard && (() => {
                      const pd = s.pendingDiscard;
                      const hand = s.decks[pd.victimSide].filter(
                        cid =>
                          card(cid).kind === 'Enabler' &&
                          !s.used.includes(cid) &&
                          !s.spent.includes(cid) &&
                          !s.discarded.includes(cid),
                      );
                      return (
                        <section className="panel pending">
                          <h3>
                            #{pd.cardId} {card(pd.cardId).name} · {pd.victimSide} must discard {pd.remaining} card(s)
                          </h3>
                          <p>Choose {pd.remaining} unused enabler card(s) from {pd.victimSide}’s hand to discard.</p>
                          <div className="row">
                            {hand.map(cid => (
                              <button
                                key={cid}
                                className="primary"
                                onClick={() => update(n => resolvePendingDiscard(n, cid))}
                              >
                                Discard #{cid} {card(cid).name}
                              </button>
                            ))}
                          </div>
                        </section>
                      );
                    })()}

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

                    {s.pending && (() => {
                      const p = s.pending;
                      const infAtLoc = s.infantry.find(
                        inf => p.side === 'US' && inf.location === p.location && inf.damage < 2,
                      );
                      const sofShielded = !!(p.sof && infAtLoc);
                      const usCancelCards =
                        p.side === 'US' && viewer === 'US'
                          ? [38, 39, 29].filter(cid => cardAvailableInHand(s, 'US', cid))
                          : [];

                      return (
                        <section className="panel pending">
                          <h3>Damage / response window · {p.amount} remaining</h3>
                          <p>
                            Attack hit the {p.side} {p.location}.{' '}
                            {sofShielded
                              ? 'Infantry Battalion shields squadrons at this location from SOF until destroyed (2/2).'
                              : 'Check response cards before distributing damage. Apply only at this location; no splash between airbase and contingency.'}
                          </p>
                          {usCancelCards.length > 0 && (
                            <div className="row" style={{ marginBottom: '.65rem' }}>
                              {usCancelCards.map(cid => (
                                <button
                                  key={cid}
                                  className="primary"
                                  onClick={() => update(n => playEnabler(n, cid))}
                                >
                                  🛡 Play #{cid} {card(cid).name} (Cancel All {p.amount} Damage)
                                </button>
                              ))}
                              {s.cpu && !s.watch && p.side === s.human && (
                                <button
                                  type="button"
                                  onClick={() => update(autoAllocatePendingDamage)}
                                >
                                  Accept Hit (Let CPU Choose Target)
                                </button>
                              )}
                            </div>
                          )}
                          <div className="row">
                            <button
                              className="primary"
                              disabled={p.location !== 'base' || s.baseDamage[p.side] >= 3}
                              onClick={() => update(n => allocateDamage(n, 'base'))}
                            >
                              Apply 1 base damage ({s.baseDamage[p.side]}/3)
                            </button>
                            {infAtLoc && (
                              <button onClick={() => update(n => allocateDamage(n, 'infantry'))}>
                                Infantry Battalion ({infAtLoc.damage}/2)
                              </button>
                            )}
                            {!p.airbaseOnly &&
                              !sofShielded &&
                              s.squadrons
                                .filter(
                                  q =>
                                    q.side === p.side &&
                                    q.location === p.location &&
                                    q.damage < 2 &&
                                    (p.location !== 'contingency' || p.card === undefined || q.card === p.card),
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
                      );
                    })()}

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
                        {(s.effects.length > 0 || s.crewChiefSquadron || s.munitionsUpgradeSquadron || s.infantry.some(i => i.damage < 2)) && (
                          <div className="active-effects-strip" aria-label="Active ATO effects">
                            <span className="muted">Active effects:</span>
                            {s.effects.map((eid, idx) => (
                              <span key={`${eid}-${idx}`} className={`effect-badge ${card(eid).faction}`}>
                                #{eid} {card(eid).name}
                              </span>
                            ))}
                            {s.crewChiefSquadron && (
                              <span className="effect-badge US">
                                #20 Crew Chief → #{s.crewChiefSquadron}
                              </span>
                            )}
                            {s.munitionsUpgradeSquadron && (
                              <span className="effect-badge PRC">
                                #74 Range 4 → #{s.munitionsUpgradeSquadron}
                              </span>
                            )}
                            {s.infantry
                              .filter(inf => inf.damage < 2)
                              .map((inf, idx) => (
                                <span key={`inf-${idx}`} className="effect-badge US">
                                  #40 Infantry ({inf.location} · {2 - inf.damage}/2 HP)
                                </span>
                              ))}
                          </div>
                        )}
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
                      {s.phase === 'play' && (() => {
                        const oppSide = other(viewer);
                        const oppSquads = s.squadrons.filter(q => q.side === oppSide);
                        const activatedOpp = oppSquads.filter(q => q.activated);
                        const unactivatedCount = oppSquads.filter(q => !q.activated && q.damage < 2).length;
                        const lastActivatedId = [...s.history]
                          .reverse()
                          .map(h => {
                            const m = h.match(new RegExp(`\\b${oppSide}\\b.*activated #(\\d+)`));
                            return m ? Number(m[1]) : 0;
                          })
                          .find(id => id > 0);
                        return (
                          <div className="enemy-activated-strip" aria-label={`${oppSide} activated squadrons`}>
                            <span className="muted" style={{ fontSize: '.76rem', fontWeight: 600 }}>
                              {oppSide} Squadrons:
                            </span>
                            {activatedOpp.length === 0 ? (
                              <span className="muted" style={{ fontSize: '.76rem' }}>
                                None activated yet ({unactivatedCount} face-down)
                              </span>
                            ) : (
                              <>
                                {activatedOpp.map(q => {
                                  const alive = s.tokens.filter(t => t.squadron === q.card && !t.destroyed).length;
                                  const isLatest = q.card === lastActivatedId && q.damage < 2;
                                  return (
                                    <button
                                      key={q.card}
                                      type="button"
                                      className={`enemy-sq-pill ${oppSide} ${q.damage >= 2 ? 'destroyed' : ''} ${isLatest ? 'latest' : ''}`}
                                      title="Click to jump to Opponent Squadron Roster"
                                      onClick={() => document.getElementById('enemy-roster-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                                    >
                                      {isLatest && <em className="sq-new-tag">LAST</em>}
                                      #{q.card} {card(q.card).name}
                                      <span>{q.damage >= 2 ? '✗' : `· ${alive} active`}</span>
                                    </button>
                                  );
                                })}
                                {unactivatedCount > 0 && (
                                  <span className="enemy-sq-facedown">{unactivatedCount} face-down</span>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })()}
                      <div
                        className={`board official-board ${dragBoardEnabler ? 'enabler-drop-active' : ''}`}
                        onDragOver={e => {
                          if (
                            dragItem?.type === 'enabler' &&
                            !enablerBlocked(dragItem.cardId) &&
                            !(dragItem.cardId in ENABLER_SPAWN_UNIT && ENABLER_SPAWN_UNIT[dragItem.cardId].anyBand)
                          ) {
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
                          if (
                            item?.type === 'enabler' &&
                            !enablerBlocked(item.cardId) &&
                            !(item.cardId in ENABLER_SPAWN_UNIT && ENABLER_SPAWN_UNIT[item.cardId].anyBand)
                          ) {
                            e.preventDefault();
                            clearDrag();
                            triggerEnablerFromHand(item.cardId);
                          }
                        }}
                      >
                        {[0, 1, 2, 3, 4, 5, 6].map(b => {
                          const moveValid = !!token && canTokenMoveToBand(token.id, b);
                          const deployValid =
                            !token && !!activeSquadId && canSquadDeployToBand(activeSquadId, b, activeSquadRelaunch);
                          const enablerBandSpawnValid =
                            ((dragItem?.type === 'enabler' &&
                              dragItem.cardId in ENABLER_SPAWN_UNIT &&
                              ENABLER_SPAWN_UNIT[dragItem.cardId].anyBand &&
                              !enablerBlocked(dragItem.cardId)) ||
                              (configuringEnabler !== null &&
                                configuringEnabler in ENABLER_SPAWN_UNIT &&
                                ENABLER_SPAWN_UNIT[configuringEnabler].anyBand)) &&
                            b >= 1 &&
                            b <= 5;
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
                                token.airAmmo > 0 && spec(token).air ? effectiveAirRange(s, token) : -1,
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
                            : deployValid || enablerBandSpawnValid
                              ? 'deploy'
                              : isOrigin
                                ? 'origin'
                                : '';

                          const spawnCardId =
                            dragItem?.type === 'enabler' ? dragItem.cardId : configuringEnabler;
                          const actionHint = moveValid
                            ? b === 0 || b === 6
                              ? '→ Move to Standoff'
                              : `→ Move here (Band ${b})`
                            : enablerBandSpawnValid && spawnCardId
                              ? `+ Spawn #${spawnCardId}`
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
                                    canSquadDeployToBand(dragItem.cardId, b, !!dragItem.relaunch)) ||
                                  (dragItem?.type === 'enabler' &&
                                    dragItem.cardId in ENABLER_SPAWN_UNIT &&
                                    ENABLER_SPAWN_UNIT[dragItem.cardId].anyBand &&
                                    b >= 1 &&
                                    b <= 5 &&
                                    !enablerBlocked(dragItem.cardId));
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
                                } else if (
                                  item.type === 'enabler' &&
                                  item.cardId in ENABLER_SPAWN_UNIT &&
                                  ENABLER_SPAWN_UNIT[item.cardId].anyBand &&
                                  b >= 1 &&
                                  b <= 5 &&
                                  !enablerBlocked(item.cardId)
                                ) {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  clearDrag();
                                  update(n => playEnabler(n, item.cardId, { band: b }));
                                }
                              }}
                            >
                              <button
                                className="zone-title"
                                onClick={() => {
                                  if (b >= 1 && b <= 5) B(b);
                                  if (
                                    configuringEnabler !== null &&
                                    configuringEnabler in ENABLER_SPAWN_UNIT &&
                                    ENABLER_SPAWN_UNIT[configuringEnabler].anyBand &&
                                    b >= 1 &&
                                    b <= 5
                                  ) {
                                    const cid = configuringEnabler;
                                    update(n => playEnabler(n, cid, { band: b }));
                                  } else if (selectedToken && canTokenMoveToBand(selectedToken.id, b)) {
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
                                    <div
                                      className="base-vp-boxes"
                                      title={`Airbase Damage ${s.baseDamage[baseSide]}/3 (${s.baseDamage[baseSide]} VP to ${other(baseSide)})`}
                                    >
                                      {[0, 1, 2].map(idx => (
                                        <span key={idx} className={`vp-box ${idx < s.baseDamage[baseSide] ? 'hit' : ''}`}>
                                          {idx < s.baseDamage[baseSide] ? '☒' : '☐'}
                                        </span>
                                      ))}
                                    </div>
                                    <div className="base-tracks">
                                      <span className="track-pill" title={`${baseSide} Cyber Rate ${s.cyber[baseSide]}/4`}>
                                        CYB{' '}
                                        {[1, 2, 3, 4].map(lvl => (
                                          <i key={lvl} className={`cyb-pip ${lvl <= s.cyber[baseSide] ? 'on' : ''}`} />
                                        ))}
                                        <em>{s.cyber[baseSide]}</em>
                                      </span>
                                      <span
                                        className={`track-pill intel ${s.intel[baseSide] ? 'adv' : ''}`}
                                        title={s.intel[baseSide] ? `${baseSide} holds Intel Advantage` : `${baseSide} Intel Normal`}
                                      >
                                        {s.intel[baseSide] ? 'ADV' : 'NRM'}
                                      </span>
                                    </div>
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
                                    const uspec = spec(t);
                                    const hasWeapons = !!(uspec.air || uspec.surface);
                                    const airOut = !!uspec.air && t.airAmmo === 0;
                                    const surfOut = !!uspec.surface && t.surfaceAmmo === 0;
                                    const fullWinchester =
                                      visible &&
                                      hasWeapons &&
                                      (!uspec.air || t.airAmmo === 0) &&
                                      (!uspec.surface || t.surfaceAmmo === 0);
                                    const partialWinchester = visible && !fullWinchester && (airOut || surfOut);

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
                                        className={`piece ${t.side} ${selected === t.id ? 'selected' : ''} ${target === t.id ? 'targeted' : ''} ${dragOverTarget === t.id ? 'drop-hover' : ''} ${t.acquired ? 'is-acquired' : ''} ${fullWinchester ? 'winchester-full' : partialWinchester ? 'winchester-partial' : ''}`}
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
                                          {t.acquired && (
                                            <span
                                              className={`acquired-badge ${isFriendly ? 'friendly-acquired' : 'enemy-acquired'}`}
                                              title={
                                                isFriendly
                                                  ? 'Enemy has acquired this unit — vulnerable to direct attack'
                                                  : 'Acquired — visible and targetable'
                                              }
                                            >
                                              ◎ {isFriendly ? 'ACQUIRED BY ENEMY' : 'ACQUIRED'}
                                            </span>
                                          )}
                                          {fullWinchester && (
                                            <span className="winchester-badge full">WINCHESTER</span>
                                          )}
                                          {partialWinchester && (
                                            <span className="winchester-badge partial">
                                              WINCHESTER {airOut ? 'AIR' : 'SURF'}
                                            </span>
                                          )}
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

                    {/* 4b. Visual Shot Down / Graveyard Trays */}
                    <section className="shot-down-grid" aria-label="Shot down units and destroyed squadrons">
                      {(['US', 'PRC'] as Side[]).map(lostSide => {
                        const deadTokens = s.tokens.filter(t => t.side === lostSide && t.destroyed);
                        const deadSquads = s.squadrons.filter(q => q.side === lostSide && q.damage >= 2);
                        const vpAwarded =
                          deadTokens.reduce((sum, t) => sum + spec(t).vp, 0) + deadSquads.length * 2;
                        const scorer = other(lostSide);
                        return (
                          <div className={`shot-down-tray ${lostSide.toLowerCase()}`} key={lostSide}>
                            <div className="shot-down-head">
                              <strong>{lostSide} SHOT DOWN</strong>
                              <span className="shot-down-vp">
                                {scorer} +{vpAwarded} VP
                              </span>
                            </div>
                            <div className="shot-down-items">
                              {deadTokens.length === 0 && deadSquads.length === 0 ? (
                                <span className="muted">No losses yet</span>
                              ) : (
                                <>
                                  {deadTokens.map(t => (
                                    <div
                                      key={t.id}
                                      className="dead-chit"
                                      title={`${spec(t).name} (+${spec(t).vp} VP to ${scorer})`}
                                    >
                                      <TokenArt unit={t.unit} />
                                      <span className="dead-x" aria-hidden="true">✗</span>
                                      <span className="dead-vp">+{spec(t).vp}</span>
                                    </div>
                                  ))}
                                  {deadSquads.map(q => (
                                    <div
                                      key={`sq-${q.card}`}
                                      className="dead-chit dead-squad"
                                      title={`#${q.card} ${card(q.card).name} Squadron Destroyed (+2 VP to ${scorer})`}
                                    >
                                      <span className="dead-sq-label">#{q.card} SQ</span>
                                      <span className="dead-x" aria-hidden="true">✗</span>
                                      <span className="dead-vp">+2</span>
                                    </div>
                                  ))}
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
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
                              const returnedAtBase = s.tokens.filter(
                                t => t.squadron === q.card && !t.destroyed && t.place === 'base',
                              ).length;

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
                                            ? returnedAtBase > 0
                                              ? canRelaunch
                                                ? 'Returned fighters ready at base'
                                                : 'Winchester at base (cannot relaunch)'
                                              : 'Activated'
                                            : `Ready at ${q.location}`}
                                      </span>
                                      {q.damage < 2 && returnedAtBase > 0 && (
                                        <span className={`winchester-badge ${canRelaunch ? 'partial' : 'full'}`}>
                                          WINCHESTER · {returnedAtBase} AT BASE
                                        </span>
                                      )}
                                      {q.damage < 2 && (() => {
                                        const sqToks = s.tokens.filter(t => t.squadron === q.card && !t.destroyed);
                                        const acqCount = sqToks.filter(t => t.acquired).length;
                                        const boardWinch = sqToks.filter(t => {
                                          if (t.place === 'base') return false;
                                          const sp = spec(t);
                                          return !!(sp.air || sp.surface) && (!sp.air || t.airAmmo === 0) && (!sp.surface || t.surfaceAmmo === 0);
                                        }).length;
                                        return (
                                          <>
                                            {acqCount > 0 && (
                                              <span className="acquired-badge friendly-acquired">
                                                ◎ {acqCount} ACQUIRED
                                              </span>
                                            )}
                                            {boardWinch > 0 && (
                                              <span className="winchester-badge partial">
                                                WINCHESTER · {boardWinch} ON BOARD
                                              </span>
                                            )}
                                          </>
                                        );
                                      })()}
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
                                  ? `rng ${effectiveAirRange(s, selectedToken)} / ${spec(selectedToken).air!.hit}+`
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
                              <p className="muted" style={{ margin: '.55rem 0 0' }}>
                                🛡 {defenders.length} {enemy} missile-defense unit(s) in WEZ ({defenders.map(d => spec(d).name).join(', ')}) — clicking Shoot declares the attack first so {enemy} can Defend or Decline before the hit roll.
                              </p>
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
                          Step 3 · {viewer} Enabler Hand (Optional · 1 per turn · All 68 automated)
                        </h3>
                        <span className="muted intel-strip">
                          Intel revealed to {viewer}:{' '}
                          {s.intelSeen[viewer].length
                            ? s.intelSeen[viewer].map(id => <CardPreviewChip key={id} card={card(id)} />)
                            : 'None'}
                        </span>
                      </div>
                      {(() => {
                        const allEnablers = s.decks[viewer].filter(id => card(id).kind === 'Enabler');
                        const spentSet = (id: number) =>
                          s.discarded.includes(id) || s.used.includes(id) || s.spent.includes(id);
                        const playableEnablers = allEnablers.filter(id => !spentSet(id));
                        const spentEnablers = allEnablers.filter(spentSet);
                        return (
                          <>
                            <div className="cards">
                              {playableEnablers.length === 0 && (
                                <p className="muted">No remaining playable Enablers in hand.</p>
                              )}
                              {playableEnablers.map(id => {
                            const status = enablerStatus(id);
                            const blocked = status.blocked;
                            const isConfiguring = configuringEnabler === id && !blocked;
                            const side = card(id).faction;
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
                                  #{id} · {card(id).use} · {status.note}
                                </small>
                                <h3>{card(id).name}</h3>
                                <p>{card(id).description}</p>
                                <button disabled={blocked} onClick={() => triggerEnablerFromHand(id)}>
                                  {isConfiguring ? 'Cancel choice' : 'Play effect'}
                                </button>

                                {isConfiguring && (
                                  <div className="enabler-config-box">
                                    {id in ENABLER_SPAWN_UNIT && ENABLER_SPAWN_UNIT[id].anyBand && (
                                      <>
                                        <small>Choose deployment band (1–5):</small>
                                        <div className="enabler-config-btns">
                                          {[1, 2, 3, 4, 5].map(b => (
                                            <button
                                              key={b}
                                              className="primary"
                                              onClick={() => update(n => playEnabler(n, id, { band: b }))}
                                            >
                                              Band {b}
                                            </button>
                                          ))}
                                        </div>
                                      </>
                                    )}
                                    {[40, 95, 96].includes(id) && (
                                      <>
                                        <small>Choose target location:</small>
                                        <div className="enabler-config-btns">
                                          <button
                                            className="primary"
                                            onClick={() => update(n => playEnabler(n, id, { location: 'base' }))}
                                          >
                                            Airbase
                                          </button>
                                          <button
                                            onClick={() => update(n => playEnabler(n, id, { location: 'contingency' }))}
                                          >
                                            Contingency (CL)
                                          </button>
                                        </div>
                                      </>
                                    )}
                                    {[16, 66].includes(id) && (
                                      <>
                                        <small>Choose extra squadron:</small>
                                        <div className="enabler-config-btns">
                                          {officialCards
                                            .filter(
                                              c =>
                                                c.faction === side &&
                                                c.kind === 'Squadron' &&
                                                !s.destroyedSquadrons.includes(c.id) &&
                                                !s.squadrons.some(q => q.card === c.id),
                                            )
                                            .map(c => (
                                              <button
                                                key={c.id}
                                                className="primary"
                                                onClick={() => update(n => playEnabler(n, id, { squadron: c.id }))}
                                              >
                                                #{c.id} {c.name}
                                              </button>
                                            ))}
                                        </div>
                                      </>
                                    )}
                                    {id === 20 && (
                                      <>
                                        <small>Choose US squadron for Contingency max launch:</small>
                                        <div className="enabler-config-btns">
                                          {s.squadrons
                                            .filter(q => q.side === 'US' && !q.activated && q.damage < 2)
                                            .map(q => (
                                              <button
                                                key={q.card}
                                                className="primary"
                                                onClick={() => update(n => playEnabler(n, id, { squadron: q.card }))}
                                              >
                                                #{q.card} {card(q.card).name}
                                              </button>
                                            ))}
                                        </div>
                                      </>
                                    )}
                                    {id === 74 && (
                                      <>
                                        <small>Choose PRC fighter squadron (Air Range → 4):</small>
                                        <div className="enabler-config-btns">
                                          {s.squadrons
                                            .filter(
                                              q =>
                                                q.side === 'PRC' &&
                                                q.damage < 2 &&
                                                ['J-20B', 'J-16', 'J-10', 'JH-7', 'J-15'].includes(
                                                  units.find(u => u.id === card(q.card).unit)!.name,
                                                ),
                                            )
                                            .map(q => (
                                              <button
                                                key={q.card}
                                                className="primary"
                                                onClick={() => update(n => playEnabler(n, id, { squadron: q.card }))}
                                              >
                                                #{q.card} {card(q.card).name}
                                              </button>
                                            ))}
                                        </div>
                                      </>
                                    )}
                                    {[24, 81].includes(id) && (
                                      <>
                                        <small>Choose Offensive Cyber mode:</small>
                                        <div className="enabler-config-btns">
                                          <button
                                            className="primary"
                                            onClick={() => update(n => playEnabler(n, id, { choice: 'remove' }))}
                                          >
                                            Destroy {s.cyber[side]} Token(s)
                                          </button>
                                          <button
                                            onClick={() => update(n => playEnabler(n, id, { choice: 'discard' }))}
                                          >
                                            Force {s.cyber[side]} Discard(s)
                                          </button>
                                        </div>
                                      </>
                                    )}
                                    {id === 72 && (
                                      <>
                                        <small>Choose Special Mission mode:</small>
                                        <div className="enabler-config-btns">
                                          <button
                                            className="primary"
                                            onClick={() => update(n => playEnabler(n, id, { choice: 'acquire' }))}
                                          >
                                            Roll D4 Acquire
                                          </button>
                                          <button
                                            onClick={() => update(n => playEnabler(n, id, { choice: 'advantage' }))}
                                          >
                                            Next Air-to-Air Advantage
                                          </button>
                                        </div>
                                      </>
                                    )}
                                    {id === 18 && (
                                      <>
                                        <small>Choose card/squadron to recover:</small>
                                        <div className="enabler-config-btns">
                                          {s.squadrons
                                            .filter(q => q.side === 'US' && q.damage >= 2)
                                            .map(q => (
                                              <button
                                                key={q.card}
                                                className="primary"
                                                onClick={() => update(n => playEnabler(n, id, { cardId: q.card }))}
                                              >
                                                #{q.card} {card(q.card).name}
                                              </button>
                                            ))}
                                          {s.used
                                            .filter(cid => cid !== 18 && card(cid).faction === 'US')
                                            .map(cid => (
                                              <button
                                                key={cid}
                                                onClick={() => update(n => playEnabler(n, id, { cardId: cid }))}
                                              >
                                                #{cid} {card(cid).name}
                                              </button>
                                            ))}
                                        </div>
                                      </>
                                    )}
                                    {id === 91 && (
                                      <>
                                        <small>Choose spent PLASSF card to reconstitute:</small>
                                        <div className="enabler-config-btns">
                                          {s.spent
                                            .filter(cid => PLASSF_CARDS.has(cid) && cid !== 91)
                                            .map(cid => (
                                              <button
                                                key={cid}
                                                className="primary"
                                                onClick={() => update(n => playEnabler(n, id, { cardId: cid }))}
                                              >
                                                #{cid} {card(cid).name}
                                              </button>
                                            ))}
                                        </div>
                                      </>
                                    )}
                                  </div>
                                )}
                              </article>
                            );
                          })}
                            </div>
                            {spentEnablers.length > 0 && (
                              <div className="spent-enablers-tray">
                                <div className="spent-tray-head">
                                  <span>Spent / Used Enablers ({spentEnablers.length})</span>
                                </div>
                                <div className="cards spent-cards">
                                  {spentEnablers.map(id => {
                                    const status = enablerStatus(id);
                                    return (
                                      <article className="card spent-card" key={id}>
                                        <CardArt card={card(id)} lazy />
                                        <small>
                                          #{id} · {card(id).use} · {status.note}
                                        </small>
                                        <h3>{card(id).name}</h3>
                                      </article>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </section>

                    {/* 7. Opponent Squadron Roster */}
                    <section className="panel">
                      <div className="section-title">
                        <h3 id="enemy-roster-heading">{other(viewer)} Squadron Roster</h3>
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
                                Damage {q.damage}/2 ·{' '}
                                {q.damage >= 2 ? (
                                  <span className="enemy-status-tag dead">✗ DESTROYED</span>
                                ) : q.activated ? (
                                  <span className="enemy-status-tag active">▶ ACTIVATED</span>
                                ) : (
                                  'Inactive'
                                )}
                              </p>
                              {q.activated && q.damage < 2 && (() => {
                                const sqToks = s.tokens.filter(t => t.squadron === q.card && !t.destroyed);
                                const acqCount = sqToks.filter(t => t.acquired).length;
                                const visWinch = sqToks.filter(t => {
                                  if (!t.acquired && t.side !== viewer) return false;
                                  const sp = spec(t);
                                  return !!(sp.air || sp.surface) && (!sp.air || t.airAmmo === 0) && (!sp.surface || t.surfaceAmmo === 0);
                                }).length;
                                if (!acqCount && !visWinch) return null;
                                return (
                                  <div className="row" style={{ gap: '.35rem', marginBottom: '.4rem' }}>
                                    {acqCount > 0 && (
                                      <span className="acquired-badge enemy-acquired">
                                        ◎ {acqCount} ACQUIRED
                                      </span>
                                    )}
                                    {visWinch > 0 && (
                                      <span className="winchester-badge full">
                                        WINCHESTER · {visWinch}
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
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
                    </div>
                    <ActionLogSidebar
                      history={s.history}
                      collapsed={logCollapsed}
                      onToggleCollapse={() => setLogCollapsed(v => !v)}
                      onRecordNote={note => update(n => recordActionNote(n, note))}
                      onExportLog={() => download('afwi-sos-action-log.txt', officialWorksheet(s))}
                    />
                  </div>
                )}

                {s.phase === 'play' && !s.watch && (
                  <div className="sticky-turn-dock" role="region" aria-label="Quick turn actions">
                    <div className="dock-left">
                      <span className={`dock-side ${s.active}`}>
                        {s.active} Turn {s.turn}
                      </span>
                      <span className="dock-usage">
                        {s.use.category === 'activate'
                          ? 'Sq ✓'
                          : s.use.category === 'mas'
                            ? `M:${s.use.move ? '✓' : '·'} A:${s.use.acquire ? '✓' : '·'} S:${s.use.shoot ? '✓' : '·'}`
                            : 'No Sq/MAS yet'}
                        {' · '}
                        Enab:{s.use.enabler ? '✓' : '○'}
                      </span>
                    </div>
                    <div className="dock-jumps">
                      <button
                        type="button"
                        onClick={() => document.querySelector('.board-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      >
                        ↑ Board
                      </button>
                      <button
                        type="button"
                        onClick={() => document.getElementById('step-squadrons-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      >
                        Squadrons
                      </button>
                      <button
                        type="button"
                        onClick={() => document.getElementById('step-mas-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      >
                        MAS
                      </button>
                      <button
                        type="button"
                        onClick={() => document.getElementById('step-enablers-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      >
                        Enablers
                      </button>
                    </div>
                    <div className="dock-actions">
                      <button
                        type="button"
                        disabled={!canUndo || busy}
                        title="Undo last action (Shortcut: Z)"
                        onClick={performUndo}
                      >
                        ↶ Undo
                      </button>
                      <button
                        type="button"
                        disabled={prevTurnIdx < 0 || busy}
                        title="Return to the start of your previous turn"
                        onClick={performPrevTurn}
                      >
                        ⏮ Prev Turn
                      </button>
                      <button
                        type="button"
                        disabled={!canAct || !!s.use.category || s.use.enabler}
                        onClick={() => {
                          update(n => endOfficialTurn(n, true));
                          S('');
                          Q(0);
                        }}
                      >
                        {s.passes === 1 ? 'Pass & finish ATO' : 'Pass turn'}
                      </button>
                      <button
                        type="button"
                        className="primary"
                        title="End turn (Shortcut: E)"
                        disabled={!canAct}
                        onClick={() => {
                          update(n => endOfficialTurn(n));
                          S('');
                          Q(0);
                        }}
                      >
                        End turn (E)
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {view === 'Strategy decks' && !strategyUnlocked && (
              <section className="panel strategy-gate" aria-labelledby="strategy-gate-heading">
                <p className="eyebrow">AUTHORIZED ACCESS ONLY</p>
                <h2 id="strategy-gate-heading">🔒 Strategy Decks Locked</h2>
                <p className="muted" style={{ maxWidth: '56ch' }}>
                  Enter the instructor/authorized access code to view pre-made COA strategy decks, playbooks, and quick-load presets.
                </p>
                <form
                  className="strategy-gate-form"
                  onSubmit={async e => {
                    e.preventDefault();
                    const ok = await verifyStrategyCode(strategyCodeInput);
                    if (ok) {
                      setStrategyUnlocked(true);
                      setStrategyCodeInput('');
                      setStrategyCodeError('');
                      try {
                        sessionStorage.setItem(STRATEGY_ACCESS_KEY, '1');
                      } catch {
                        // Ignore storage failures
                      }
                    } else {
                      setStrategyCodeError('Invalid access code.');
                    }
                  }}
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="Enter access code"
                    aria-label="Strategy decks access code"
                    value={strategyCodeInput}
                    onChange={e => {
                      setStrategyCodeInput(e.target.value);
                      if (strategyCodeError) setStrategyCodeError('');
                    }}
                  />
                  <button type="submit" className="primary">
                    Unlock Strategy Decks
                  </button>
                  <button type="button" onClick={() => V('Play')}>
                    Back to Play
                  </button>
                </form>
                {strategyCodeError && (
                  <p className="validation" role="alert" style={{ marginTop: '.6rem', marginBottom: 0 }}>
                    {strategyCodeError}
                  </p>
                )}
              </section>
            )}

            {view === 'Strategy decks' && strategyUnlocked && (
              <>
                <div className="strategy-lock-bar">
                  <span className="muted">Strategy Decks unlocked for this session.</span>
                  <button
                    type="button"
                    onClick={() => {
                      setStrategyUnlocked(false);
                      try {
                        sessionStorage.removeItem(STRATEGY_ACCESS_KEY);
                      } catch {
                        // Ignore storage failures
                      }
                    }}
                  >
                    🔒 Lock Strategy Decks
                  </button>
                </div>
                <StrategyDecksView
                state={s}
                onApplyDeck={(preset, asOpponent) => {
                  edit(n => {
                    n.decks[preset.side] = buildLegalDeckFromPreset(preset, n.spent, n.destroyedSquadrons);
                    if (!asOpponent && preset.side === n.human) {
                      n.title = `${preset.side} — ${preset.name}`;
                    }
                  });
                  V('Play');
                  M(`Loaded ${preset.side} pre-made deck: ${preset.name} (4 Squadrons, 6 Enablers)`);
                }}
                onStartCampaignWithDeck={(preset, opponentPreset) => {
                  if (s.phase !== 'setup' && !confirm('Start a new SOS campaign loaded with this pre-made strategy deck?')) {
                    return;
                  }
                  const fresh = assignCpuStrategyDecks(officialInitial(preset.side, true, s.mode));
                  fresh.decks[preset.side] = buildLegalDeckFromPreset(preset);
                  fresh.title = `${preset.side} — ${preset.name}`;
                  if (opponentPreset) {
                    fresh.decks[opponentPreset.side] = buildLegalDeckFromPreset(opponentPreset);
                  }
                  U(p => [...p.slice(-29), s]);
                  set(fresh);
                  restartSetup(v => v + 1);
                  S('');
                  T('');
                  Q(0);
                  Bid([]);
                  OtherBid([]);
                  setConfiguringEnabler(null);
                  V('Play');
                  M(
                    opponentPreset
                      ? `Championship Duel ready: ${preset.name} vs ${opponentPreset.name}`
                      : `New campaign loaded with ${preset.side} deck: ${preset.name}`,
                  );
                }}
              />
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

            {view === 'Execution guide' && <ExecutionGuideView />}

            {view === 'Rules status' && (
              <section className="panel rules">
                <h3>What is source-backed and automated</h3>
                <p>
                  All 108 numbered cards, all 68 enabler effects, declared-attack Missile Defense (attack declared → defender chooses Defend or Decline before hit roll → optional decoy cancellation), token generation, movement values, acquisition ranges/bonuses/attempts, target AV, air/surface ranges and thresholds, ammunition/Winchester, fighter relaunch, initiative bidding, cyber thresholds 2+/3+/4/4, intel reveal limit, mutually exclusive activation/MAS, separate enabler action, response/cancel windows (#11, #23, #29, #32, #38, #39, #43, #65, #79, #82, #89, #92, #93), post-loss aircraft/squadron recovery (#12, #17, #67), Infantry SOF shielding (#40), Aerial Refueling (#16, #66), Contingency Crew Chief (#20), Munitions Upgrade (#74), Rapid Resupply (#18), Constellation Reconstitution (#91), two-pass ATO completion, persistent losses and cyber, ATO 2 order, timed final-turn exceptions, per-ATO VP tallies and cyber victory.
                </p>
                <h4>Instructor adjudication & classroom controls</h4>
                <p>
                  Base/squadron hits pause for damage distribution and base-defense response checks (#38 Red Horse, #39 Resilient Bases, #29 Air Launched Decoy). Annex D tie-breaks and any classroom rule overrides remain available in the logged Instructor Adjudication panel below.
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
