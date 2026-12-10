import { useEffect, useRef, useState, type ReactNode } from 'react';
import { automatedCards, officialCards, units, type OfficialCard, type Side } from './official-data';
import { assignCpuStrategyDecks, card, deckErrors, other, squadronAvailableTokens, type CpuDifficulty, type OfficialState } from './official-engine';
import { CardArt } from './CardArt';
import { STRATEGY_DECKS } from './strategy-decks';
import { buildLegalDeckFromPreset } from './StrategyDecks';

const stepNames = ['Match', 'Squadrons', 'Enablers', 'Review', 'Initiative', 'Intel'];

export function SetupProgress({ step, ato }: { step: number; ato: 1 | 2 }) {
  return (
    <ol className="setup-progress" aria-label="Setup progress">
      {stepNames.map((name, index) => (
        ato === 2 && [0, 4].includes(index) ? null :
        <li key={name} data-status={step > index ? 'done' : step === index ? 'current' : 'upcoming'}
          aria-current={step === index ? 'step' : undefined}>{name}</li>
      ))}
    </ol>
  );
}

type WizardProps = {
  state: OfficialState;
  edit: (change: (draft: OfficialState) => void) => void;
  prepare: () => void;
  onOpenStrategyDecks?: () => void;
  strategyUnlocked?: boolean;
};

export function SetupWizard({ state, edit, prepare, onOpenStrategyDecks, strategyUnlocked }: WizardProps) {
  const [step, setStep] = useState(state.ato === 1 ? 0 : 1);
  const [side, setSide] = useState<Side>(state.human);
  const [filter, setFilter] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const hasNavigated = useRef(false);
  useEffect(() => {
    if (hasNavigated.current) heading.current?.focus();
  }, [step]);

  function go(next: number) {
    hasNavigated.current = true;
    setSide(state.human);
    setFilter('');
    setStep(next);
  }

  const firstStep = state.ato === 1 ? 0 : 1;
  const kind = step === 1 ? 'Squadron' : 'Enabler';
  const sides = [state.human, other(state.human)];
  const unavailable = (id: number) =>
    state.spent.includes(id) ||
    state.destroyedSquadrons.includes(id) ||
    (card(id)?.kind === 'Squadron' && squadronAvailableTokens(state, id) <= 0);

  // Automatically deselect any cards that are no longer usable (e.g. destroyed/depleted squadrons or spent 1U enablers in ATO 2)
  useEffect(() => {
    if (state.phase !== 'setup') return;
    const hasInvalid = sides.some(faction => state.decks[faction].some(unavailable));
    if (!hasInvalid) return;
    edit(draft => {
      for (const faction of [draft.human, other(draft.human)]) {
        draft.decks[faction] = draft.decks[faction].filter(
          id =>
            !draft.spent.includes(id) &&
            !draft.destroyedSquadrons.includes(id) &&
            !(card(id)?.kind === 'Squadron' && squadronAvailableTokens(draft, id) <= 0),
        );
      }
    });
  }, [state.phase, state.ato, state.decks.US.length, state.decks.PRC.length, state.spent.length, state.destroyedSquadrons.length]);
  const selected = (faction: Side, type: string) => state.decks[faction].filter(id => card(id)?.kind === type);
  const errors = sides.flatMap(faction => deckErrors(state, faction).map(error => `${faction} · ${error}`));
  const validSquadrons = sides.every(faction => {
    const ids = selected(faction, 'Squadron');
    return ids.length >= 3 && ids.length <= 4 && ids.every(id => !unavailable(id));
  });
  const validEnablers = sides.every(faction => {
    const ids = selected(faction, 'Enabler');
    return ids.length <= 6 && ids.every(id => !unavailable(id));
  });

  function toggle(entry: OfficialCard) {
    edit(draft => {
      const deck = draft.decks[entry.faction];
      draft.decks[entry.faction] = deck.includes(entry.id) ? deck.filter(id => id !== entry.id) : [...deck, entry.id];
    });
  }

  let content: ReactNode;
  if (step === 0) {
    content = (
      <div className="setup-settings">
        <label>Opponent<select value={state.watch ? 'Watch Agents (CPU vs CPU)' : state.cpu ? 'CPU' : 'Local player'} onChange={e => edit(draft => {
          const val = e.target.value;
          draft.watch = val === 'Watch Agents (CPU vs CPU)';
          draft.cpu = val !== 'Local player';
          if (draft.watch) draft.paused = false;
          if (draft.cpu) {
            const updated = assignCpuStrategyDecks(draft);
            draft.decks = updated.decks;
            draft.cpuDeckId = updated.cpuDeckId;
          }
        })}>
          <option>CPU</option><option>Local player</option><option>Watch Agents (CPU vs CPU)</option>
        </select></label>
        <label>{state.watch ? 'First player' : state.cpu ? 'Your side' : 'First deck to configure'}<select value={state.human} onChange={e => edit(draft => {
          draft.human = e.target.value as Side;
          if (draft.cpu) {
            const updated = assignCpuStrategyDecks(draft);
            draft.decks = updated.decks;
            draft.cpuDeckId = updated.cpuDeckId;
          }
        })}>
          <option>US</option><option>PRC</option>
        </select></label>
        <label>Session timing<select value={state.mode} onChange={e => edit(draft => { draft.mode = e.target.value as OfficialState['mode']; })}>
          <option>Practice</option><option>Competition</option>
        </select></label>
        {state.cpu && (
          <label>CPU difficulty<select value={state.cpuDifficulty || 'hard'} onChange={e => edit(draft => {
            draft.cpuDifficulty = e.target.value as CpuDifficulty;
            const updated = assignCpuStrategyDecks(draft);
            draft.decks = updated.decks;
            draft.cpuDeckId = updated.cpuDeckId;
          })}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select></label>
        )}
      </div>
    );
  } else if (step < 3) {
    const picked = selected(side, kind);
    const maximum = step === 1 ? 4 : 6;
    const entries = officialCards.filter(entry => entry.faction === side && entry.kind === kind && (
      `#${entry.id} ${entry.name}`.toLowerCase().includes(filter.trim().toLowerCase())
    ));
    content = (
      <>
        <p>{step === 1 ? 'Choose 3–4 squadrons per side.' : 'Choose up to 6 enablers per side.'} Starter choices are already selected where available.</p>
        <div className="setup-picker-toolbar">
          <div className="row" aria-label="Deck to edit">
            {sides.map(faction => <button key={faction} aria-pressed={side === faction} onClick={() => { setSide(faction); setFilter(''); }}>
              {faction}{state.cpu && faction !== state.human ? ' (CPU)' : ''} · {selected(faction, kind).length}/{maximum}
            </button>)}
          </div>
          <label>Find a card<input type="search" value={filter} onChange={e => setFilter(e.target.value)} placeholder="Card name or number" /></label>
        </div>
        {strategyUnlocked && (
          <div className="setup-preset-bar">
            <div className="row" style={{ alignItems: 'center' }}>
              <strong style={{ fontSize: '.82rem' }}>Quick-load {side} Strategy Deck:</strong>
              {STRATEGY_DECKS.filter(d => d.side === side).map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  className="preset-pill-btn"
                  onClick={() =>
                    edit(draft => {
                      const depleted = officialCards
                        .filter(c => c.faction === side && c.kind === 'Squadron' && squadronAvailableTokens(draft, c.id) <= 0)
                        .map(c => c.id);
                      draft.decks[side] = buildLegalDeckFromPreset(
                        preset,
                        draft.spent,
                        [...new Set([...draft.destroyedSquadrons, ...depleted])],
                      );
                      if (side === draft.human) draft.title = `${preset.side} — ${preset.name}`;
                    })
                  }
                >
                  {preset.name} ({preset.winRate.toFixed(0)}% WR)
                </button>
              ))}
              {onOpenStrategyDecks && (
                <button type="button" className="preset-inspect-link" onClick={onOpenStrategyDecks}>
                  Inspect all Strategy Decks →
                </button>
              )}
            </div>
          </div>
        )}
        {state.cpu && side !== state.human && step === 2 && <p className="muted">The CPU plays enablers with automated effects.</p>}
        {state.ato === 2 && (() => {
          const sideSqCards = officialCards.filter(c => c.faction === side && c.kind === 'Squadron');
          const deadOrDepletedSqs = sideSqCards.filter(c => state.destroyedSquadrons.includes(c.id) || squadronAvailableTokens(state, c.id) <= 0);
          const partialSqs = sideSqCards.filter(c => {
            if (state.destroyedSquadrons.includes(c.id)) return false;
            const u = units.find(x => x.id === c.unit);
            const avail = squadronAvailableTokens(state, c.id);
            return u && avail > 0 && avail < u.generate;
          });
          const spentEns = officialCards.filter(c => c.faction === side && c.kind === 'Enabler' && state.spent.includes(c.id));
          if (!deadOrDepletedSqs.length && !partialSqs.length && !spentEns.length) return null;
          return (
            <div className="ato2-losses-banner" role="region" aria-label={`${side} ATO 1 losses carried to ATO 2`}>
              <strong>{side} Permanent Losses from ATO 1 (Unavailable in ATO 2):</strong>
              <div className="ato2-loss-pills">
                {deadOrDepletedSqs.map(c => (
                  <span key={c.id} className="loss-pill dead">
                    ✗ #{c.id} {c.name} ({state.destroyedSquadrons.includes(c.id) ? 'Squadron Destroyed' : '0 Jets Left'})
                  </span>
                ))}
                {partialSqs.map(c => {
                  const u = units.find(x => x.id === c.unit)!;
                  const avail = squadronAvailableTokens(state, c.id);
                  return (
                    <span key={c.id} className="loss-pill partial">
                      ⚠ #{c.id} {c.name} ({avail}/{u.generate} {u.name} left)
                    </span>
                  );
                })}
                {spentEns.map(c => (
                  <span key={c.id} className="loss-pill spent">
                    ✗ #{c.id} {c.name} (1U Spent)
                  </span>
                ))}
              </div>
            </div>
          );
        })()}
        {state.ato === 2 && picked.length < maximum && (() => {
          const priorityOrder =
            step === 1
              ? side === 'US'
                ? [8, 5, 9, 10, 6, 7, 2, 4, 3, 1]
                : [59, 60, 63, 62, 64, 61, 58, 56, 55, 57]
              : side === 'US'
                ? [34, 28, 27, 42, 19, 39, 38, 36, 24, 29, 37, 41, 43, 44, 35, 22, 14, 15, 18, 31, 21, 23]
                : [85, 90, 78, 95, 96, 76, 75, 67, 81, 89, 77, 86, 87, 71, 74, 79, 65, 80, 97, 82, 94, 83];

          const candidates = priorityOrder
            .filter(id => !unavailable(id) && !picked.includes(id))
            .filter(id => !state.cpu || side === state.human || automatedCards.has(id));

          if (!candidates.length) return null;
          const slotsLeft = maximum - picked.length;
          const topPicks = candidates.slice(0, Math.max(slotsLeft, 4));

          const reasonFor = (id: number) => {
            const c = card(id);
            if (c.kind === 'Squadron') {
              const u = units.find(x => x.id === c.unit);
              const avail = squadronAvailableTokens(state, id);
              return u ? `${avail}/${u.generate} ${u.name}` : 'Squadron';
            }
            if (c.use === 'MU') return 'MU · Reusable';
            if (c.use.includes('Resp')) return 'Response';
            if (c.use.includes('End')) return 'All ATO';
            return '1U High Impact';
          };

          return (
            <div className="ato2-recommend-box" role="region" aria-label={`Recommended ATO 2 ${kind}s for ${side}`}>
              <div className="ato2-recommend-head">
                <strong>
                  ✨ Recommended ATO 2 {kind}s ({slotsLeft} slot{slotsLeft === 1 ? '' : 's'} open)
                </strong>
                <button
                  type="button"
                  className="primary"
                  onClick={() =>
                    edit(draft => {
                      const add = candidates.slice(0, slotsLeft);
                      draft.decks[side] = [...draft.decks[side], ...add];
                    })
                  }
                >
                  Auto-Fill {Math.min(slotsLeft, candidates.length)} Recommended
                </button>
              </div>
              <div className="ato2-recommend-pills">
                {topPicks.map(id => (
                  <button
                    key={id}
                    type="button"
                    className="recommend-pill-btn"
                    title={card(id).description}
                    onClick={() =>
                      edit(draft => {
                        if (!draft.decks[side].includes(id)) {
                          draft.decks[side] = [...draft.decks[side], id];
                        }
                      })
                    }
                  >
                    + #{id} {card(id).name} <small>({reasonFor(id)})</small>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
        <div className="setup-card-grid">
          {entries.map(entry => {
            const checked = picked.includes(entry.id);
            const locked = unavailable(entry.id);
            const disabled = !checked && (locked || picked.length >= maximum);
            const unit = units.find(unit => unit.id === entry.unit);
            const avail = entry.kind === 'Squadron' ? squadronAvailableTokens(state, entry.id) : 0;
            const lost = unit ? unit.generate - avail : 0;
            const partialLoss = !locked && entry.kind === 'Squadron' && !!unit && avail > 0 && lost > 0;
            const inputId = `setup-card-${entry.id}`;
            return (
              <div
                className={`setup-card-choice ${locked ? 'setup-card-locked' : ''} ${partialLoss ? 'setup-card-partial' : ''}`}
                key={entry.id}
                data-selected={checked}
                data-locked={locked}
                onClick={e => {
                  if (disabled) return;
                  const el = e.target as HTMLElement;
                  if (el.closest('button, input, label')) return;
                  toggle(entry);
                }}
              >
                <CardArt card={entry} lazy />
                {locked && (
                  <span className="setup-status-badge dead">
                    {entry.kind === 'Squadron'
                      ? state.destroyedSquadrons.includes(entry.id)
                        ? '✗ DESTROYED · UNUSABLE IN ATO 2'
                        : '✗ 0 JETS LEFT · UNUSABLE IN ATO 2'
                      : '✗ 1U SPENT · UNUSABLE IN ATO 2'}
                  </span>
                )}
                {partialLoss && unit && (
                  <span className="setup-status-badge partial">
                    ⚠ {avail}/{unit.generate} JETS LEFT ({lost} DESTROYED)
                  </span>
                )}
                <label className="choice-title" htmlFor={inputId}>
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => toggle(entry)}
                  />
                  {entry.name}
                </label>
                <small>
                  {locked
                    ? unit && squadronAvailableTokens(state, entry.id) <= 0 && !state.destroyedSquadrons.includes(entry.id)
                      ? `0/${unit.generate} × ${unit.name} (All destroyed in ATO 1)`
                      : 'Unavailable this ATO'
                    : unit
                      ? (() => {
                          const avail = squadronAvailableTokens(state, entry.id);
                          const lost = unit.generate - avail;
                          return `${avail}/${unit.generate} × ${unit.name}${lost > 0 ? ` (${lost} destroyed)` : ''}`;
                        })()
                      : automatedCards.has(entry.id)
                        ? 'Automated effect'
                        : 'Instructor ruling'}{' '}
                  · #{entry.id}
                </small>
              </div>
            );
          })}
        </div>
        {!entries.length && <p>No cards match your search.</p>}
        {step === 1 && !validSquadrons && <p className="validation" role="status">Select 3–4 available squadrons for both US and PRC before continuing.</p>}
        {step === 2 && !validEnablers && <p className="validation" role="status">Select at most 6 available enablers per side before continuing.</p>}
      </>
    );
  } else {
    content = (
      <>
        <p>{state.cpu ? `You play ${state.human} against the CPU.` : 'Two players share this device.'} {state.mode} timing · Attrition mission · Standard posture.</p>
        <div className="official-decks">
          {sides.map(faction => <section key={faction}>
            <h4>{faction}{state.cpu && faction !== state.human ? ' (CPU)' : ''} deck</h4>
            {['Squadron', 'Enabler'].map(type => <div key={type}>
              <strong>{type === 'Squadron' ? 'Squadrons' : 'Enablers'}</strong>
              <p>{selected(faction, type).map(id => `#${id} ${card(id).name}`).join(', ') || 'None'}</p>
            </div>)}
          </section>)}
        </div>
        {!!errors.length && <p className="validation" role="status">{errors.join(' · ')}</p>}
      </>
    );
  }

  return (
    <section className="panel setup-wizard" aria-labelledby="setup-step-title">
      <SetupProgress step={step} ato={state.ato} />
      <h3 id="setup-step-title" tabIndex={-1} ref={heading}>{['Choose your match', 'Select squadrons', 'Select enablers', 'Review your setup'][step]}</h3>
      {content}
      <div className="setup-wizard-actions">
        {step > firstStep && <button onClick={() => go(step - 1)}>Back</button>}
        {step < 3 ? <button className="primary" disabled={step === 1 && !validSquadrons || step === 2 && !validEnablers}
          onClick={() => go(step + 1)}>{['Choose squadrons', 'Choose enablers', 'Review setup'][step]}</button> :
          <button className="primary" disabled={!!errors.length} onClick={prepare}>{state.ato === 1 ? 'Continue to initiative' : 'Continue to intel'}</button>}
      </div>
    </section>
  );
}
