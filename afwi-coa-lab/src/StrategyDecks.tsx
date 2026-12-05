import { useState } from 'react';
import { units, type Side } from './official-data';
import { card, type OfficialState } from './official-engine';
import { CardArt, CardPreviewChip } from './CardArt';
import { STRATEGY_DECKS, CARD_SIMULATION_HIGHLIGHTS, buildLegalDeckFromPreset, type StrategyDeck } from './strategy-decks';

export { buildLegalDeckFromPreset };

export function StrategyDecksView({
  state,
  onApplyDeck,
  onStartCampaignWithDeck,
}: {
  state: OfficialState;
  onApplyDeck: (preset: StrategyDeck, asOpponent?: boolean) => void;
  onStartCampaignWithDeck: (preset: StrategyDeck, opponentPreset?: StrategyDeck) => void;
}) {
  const [sideFilter, setSideFilter] = useState<'ALL' | Side>('ALL');
  const [selectedDeckId, setSelectedDeckId] = useState<string>(STRATEGY_DECKS[0].id);

  const visibleDecks = STRATEGY_DECKS.filter(d => sideFilter === 'ALL' || d.side === sideFilter);
  const activeDeck = visibleDecks.find(d => d.id === selectedDeckId) || visibleDecks[0];

  const rivalBest = STRATEGY_DECKS.find(d => d.side !== activeDeck.side && d.tier === 'S-Tier')!;

  return (
    <div className="strategy-decks-page">
      <section className="panel">
        <div className="section-title">
          <div>
            <p className="eyebrow">20,000+ SIMULATED CAMPAIGNS · EVOLUTIONARY & ROUND-ROBIN TOURNAMENT</p>
            <h3>Pre-Made COA Strategy Decks & Card Meta Guide</h3>
          </div>
          <div className="row" role="group" aria-label="Filter strategy decks by faction">
            {(['ALL', 'US', 'PRC'] as const).map(f => (
              <button
                key={f}
                type="button"
                aria-pressed={sideFilter === f}
                className={sideFilter === f ? 'primary' : ''}
                onClick={() => {
                  setSideFilter(f);
                  const nextList = STRATEGY_DECKS.filter(d => f === 'ALL' || d.side === f);
                  if (!nextList.some(d => d.id === selectedDeckId)) {
                    setSelectedDeckId(nextList[0].id);
                  }
                }}
              >
                {f === 'ALL' ? 'All Decks (12)' : `${f} Decks (6)`}
              </button>
            ))}
          </div>
        </div>
        <p style={{ marginBottom: 0 }}>
          Every Squadron and Enabler combination was re-evaluated under the updated Sep 2026 rules (including Annex D tie-breaks, recovered-squadron D4 rolls, and non-relaunchable Winchester bombers) across 3,000 random two-ATO baseline campaigns (baseline win rate: <b>US 56.6% / PRC 43.4%</b>) plus 120-deck field benchmarks for all <b>6 US</b> and <b>6 PRC</b> decks. Select any deck below to inspect all <b>4 Squadrons</b>, <b>6 Enablers</b>, and <b>ATO 2 replacements</b>, or load it into your match in one click.
        </p>
      </section>

      {/* Deck Selector Grid */}
      <div className="strategy-roster-grid" aria-label="Pre-made strategy deck roster">
        {visibleDecks.map(d => {
          const isSelected = d.id === activeDeck.id;
          return (
            <article
              key={d.id}
              className={`panel strategy-summary-card ${d.side} ${isSelected ? 'selected-strategy-card' : ''}`}
            >
              <header className="strategy-card-header">
                <span className={`strategy-tier-badge ${d.tier === 'S-Tier' ? 's-tier' : 'a-tier'}`}>
                  {d.side} · {d.tier}
                </span>
                <span className="strategy-wr-pill">
                  <b>{d.winRate.toFixed(1)}%</b> Win Rate
                </span>
              </header>
              <h3>{d.name}</h3>
              <p className="muted" style={{ margin: '0 0 .6rem' }}>
                {d.archetype}
              </p>
              <div className="strategy-mini-metrics">
                <span>
                  <b>{d.avgVpFor.toFixed(1)}</b> – {d.avgVpAgainst.toFixed(1)}
                  <small>Avg Campaign VP</small>
                </span>
                <span>
                  <b>
                    {d.avgVpFor - d.avgVpAgainst >= 0 ? '+' : ''}
                    {(d.avgVpFor - d.avgVpAgainst).toFixed(1)}
                  </b>
                  <small>VP Margin</small>
                </span>
                <span>
                  <b>{d.cyberWinRate.toFixed(1)}%</b>
                  <small>Cyber-4 Win</small>
                </span>
              </div>
              <footer className="strategy-card-footer">
                <button
                  type="button"
                  className={isSelected ? 'primary' : ''}
                  onClick={() => setSelectedDeckId(d.id)}
                >
                  {isSelected ? '✓ Viewing Deck' : 'View Cards & Plan'}
                </button>
                {state.phase === 'setup' ? (
                  <button
                    type="button"
                    onClick={() => onApplyDeck(d, false)}
                  >
                    Load into {d.side} Setup
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onStartCampaignWithDeck(d)}
                  >
                    Start Match as {d.side}
                  </button>
                )}
              </footer>
            </article>
          );
        })}
      </div>

      {/* Selected Deck Full Visual Breakdown */}
      <section className={`panel strategy-detail-panel ${activeDeck.side}`} aria-labelledby="active-deck-heading">
        <div className="strategy-detail-top">
          <div>
            <p className="eyebrow">
              {activeDeck.side} PRE-MADE COA DECK · {activeDeck.tier} · {activeDeck.archetype.toUpperCase()}
            </p>
            <h2 id="active-deck-heading">{activeDeck.name}</h2>
            <p style={{ maxWidth: '78ch', marginTop: '.55rem' }}>{activeDeck.summary}</p>
          </div>
          <div className="strategy-cta-stack">
            {state.phase === 'setup' ? (
              <>
                <button
                  type="button"
                  className="primary"
                  onClick={() => onApplyDeck(activeDeck, false)}
                >
                  ✓ Load into {activeDeck.side} Deck (ATO {state.ato})
                </button>
                {state.cpu && activeDeck.side !== state.human && (
                  <button type="button" onClick={() => onApplyDeck(activeDeck, true)}>
                    Set as CPU Opponent Deck
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="primary"
                  onClick={() => onStartCampaignWithDeck(activeDeck)}
                >
                  ▶ Start New Campaign with {activeDeck.name}
                </button>
                <button
                  type="button"
                  onClick={() => onStartCampaignWithDeck(activeDeck, rivalBest)}
                >
                  ⚔ Championship Duel vs {rivalBest.side} {rivalBest.name}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Playbook & Matchup Callouts */}
        <div className="strategy-playbook-grid">
          <div className="mas-subbox">
            <h4>Turn-by-Turn Execution Playbook</h4>
            <ol className="strategy-steps-list">
              {activeDeck.playbook.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
          <div className="mas-subbox">
            <h4>Initiative & Matchup Notes</h4>
            <p>
              <b>Initiative Bidding:</b> {activeDeck.initiativeTip}
            </p>
            <p>
              <b className="valid">Strongest Matchups:</b> {activeDeck.bestAgainst}
            </p>
            <p style={{ marginBottom: 0 }}>
              <b className="validation">Counter-Play Watch:</b> {activeDeck.watchOutFor}
            </p>
          </div>
        </div>

        {/* Visual Grid 1: 4 Squadrons */}
        <h3 style={{ marginTop: '1.35rem' }}>
          ATO 1 Primary Squadrons ({activeDeck.squadrons.length} Cards) — Hover or tap 🔍 to magnify
        </h3>
        <div className="cards">
          {activeDeck.squadrons.map(id => {
            const c = card(id);
            const u = units.find(item => item.id === c.unit)!;
            return (
              <article className={`card ${c.faction}`} key={id}>
                <CardArt card={c} lazy />
                <small>
                  #{c.id} · Squadron · {u.generate} × {u.name} · {u.vp} VP/token
                </small>
                <h3>{c.name}</h3>
                <p>
                  Move {u.move} · Acquire rng {u.acquire} (+{u.bonus}, {u.acquireRolls}×) · AV {u.av}+
                  <br />
                  Air: {u.air ? `Rng ${u.air.range} / Hit ${u.air.hit}+` : '—'} · Surface:{' '}
                  {u.surface ? `Rng ${u.surface.range} / Hit ${u.surface.hit}+${u.surface.exploding ? ' (D4)' : ''}` : '—'}
                  {u.md ? ' · 🛡 Missile Defense' : ''}
                </p>
              </article>
            );
          })}
        </div>

        {/* Visual Grid 2: 6 Enablers */}
        <h3 style={{ marginTop: '1.1rem' }}>
          ATO 1 Primary Enablers ({activeDeck.enablers.length} Cards) — Hover or tap 🔍 to magnify
        </h3>
        <div className="cards">
          {activeDeck.enablers.map(id => {
            const c = card(id);
            return (
              <article className={`card ${c.faction}`} key={id}>
                <CardArt card={c} lazy />
                <small>
                  #{c.id} · {c.category || 'Enabler'} · {c.use}
                </small>
                <h3>{c.name}</h3>
                <p>{c.description}</p>
              </article>
            );
          })}
        </div>

        {/* ATO 2 Reserve & Replacement Strip + Strategy */}
        <div className="mas-subbox" style={{ marginTop: '.6rem' }}>
          <h4 style={{ marginBottom: '.4rem' }}>ATO 2 Reserve & Replacement Strategy</h4>
          <p style={{ margin: '0 0 .55rem', fontSize: '.88rem' }}>{activeDeck.ato2Summary}</p>
          <div className="intel-strip" style={{ gap: '.5rem', marginBottom: '.65rem' }}>
            <strong style={{ fontSize: '.8rem' }}>Squadron Reserves:</strong>
            {activeDeck.ato2Squadrons.map(id => (
              <CardPreviewChip key={id} card={card(id)} />
            ))}
            <strong style={{ fontSize: '.8rem', marginLeft: '.6rem' }}>ATO 2 Enabler Swaps:</strong>
            {activeDeck.ato2Enablers.map(id => (
              <CardPreviewChip key={id} card={card(id)} />
            ))}
          </div>
          <ol className="strategy-steps-list">
            {activeDeck.ato2Playbook.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>
      </section>

      {/* Complete Strategy Guide for All Visible Decks */}
      <section className="panel" aria-labelledby="all-playbooks-heading">
        <div className="section-title">
          <div>
            <h3 id="all-playbooks-heading">Complete Strategy Guide — How to Pilot Every Deck</h3>
            <span className="muted">
              Side-by-side tactical playbooks, initiative bidding rules, key combos, and ATO 2 pivots for all {visibleDecks.length} visible decks
            </span>
          </div>
        </div>
        <div className="strategy-guides-grid">
          {visibleDecks.map(d => (
            <article key={d.id} className={`strategy-guide-card ${d.side}`}>
              <header className="strategy-card-header">
                <span className={`strategy-tier-badge ${d.tier === 'S-Tier' ? 's-tier' : 'a-tier'}`}>
                  {d.side} · {d.tier}
                </span>
                <span className="strategy-wr-pill">
                  <b>{d.winRate.toFixed(1)}%</b> WR · {d.avgVpFor.toFixed(1)}–{d.avgVpAgainst.toFixed(1)} VP
                </span>
              </header>
              <h4>{d.name}</h4>
              <p className="muted" style={{ margin: '0 0 .45rem' }}>{d.summary}</p>
              <div className="intel-strip" style={{ marginBottom: '.55rem' }}>
                <strong style={{ fontSize: '.74rem' }}>Squadrons:</strong>
                {d.squadrons.map(id => <CardPreviewChip key={id} card={card(id)} />)}
              </div>
              <div className="intel-strip" style={{ marginBottom: '.65rem' }}>
                <strong style={{ fontSize: '.74rem' }}>Enablers:</strong>
                {d.enablers.map(id => <CardPreviewChip key={id} card={card(id)} />)}
              </div>
              <ol className="strategy-steps-list">
                {d.playbook.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <div className="strategy-guide-meta">
                <p><b>ATO 2 Reserve Strategy:</b> {d.ato2Summary}</p>
                <div className="intel-strip" style={{ margin: '.2rem 0' }}>
                  <strong style={{ fontSize: '.72rem' }}>ATO 2 Reserves:</strong>
                  {[...d.ato2Squadrons, ...d.ato2Enablers].map(id => <CardPreviewChip key={id} card={card(id)} />)}
                </div>
                <ol className="strategy-steps-list" style={{ marginTop: '.2rem' }}>
                  {d.ato2Playbook.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
                <p><b>Initiative:</b> {d.initiativeTip}</p>
                <p><b className="valid">Best vs:</b> {d.bestAgainst} · <b className="validation">Watch out:</b> {d.watchOutFor}</p>
              </div>
              <footer className="strategy-card-footer">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDeckId(d.id);
                    document.getElementById('active-deck-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                >
                  Inspect Full Card Art
                </button>
                {state.phase === 'setup' ? (
                  <button type="button" className="primary" onClick={() => onApplyDeck(d, false)}>
                    Load {d.side} Deck
                  </button>
                ) : (
                  <button type="button" className="primary" onClick={() => onStartCampaignWithDeck(d)}>
                    Start Match as {d.side}
                  </button>
                )}
              </footer>
            </article>
          ))}
        </div>
      </section>

      {/* Empirical Card Rankings Table (3,000-Game Monte Carlo Study) */}
      <section className="panel">
        <h3 id="sim-card-table-heading">Individual Card Win-Rate Rankings (3,000-Campaign Random-Deck Study)</h3>
        <p className="muted">
          Marginal performance when randomly drafted across 3,000 full two-ATO campaigns under Sep 2026 rules (random baseline: US 56.6% WR / PRC 43.4% WR). Hover or focus any card chip to inspect its full card face.
        </p>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="sim-card-table-heading"
          className="strategy-table-wrapper"
        >
          <table className="strategy-rank-table">
            <thead>
              <tr>
                <th scope="col">Card</th>
                <th scope="col">Side / Type</th>
                <th scope="col">Win Rate</th>
                <th scope="col">Avg VP Margin</th>
                <th scope="col">Cyber-4 Win</th>
                <th scope="col">Key Tactical Value</th>
              </tr>
            </thead>
            <tbody>
              {CARD_SIMULATION_HIGHLIGHTS.filter(r => sideFilter === 'ALL' || r.side === sideFilter).map(row => {
                const c = card(row.id);
                return (
                  <tr key={row.id}>
                    <th scope="row">
                      <CardPreviewChip card={c} />
                    </th>
                    <td>
                      <span className={row.side}>{row.side}</span> · {row.kind} ({c.use})
                    </td>
                    <td>
                      <b>{row.winRate.toFixed(1)}%</b>
                    </td>
                    <td>
                      {row.vpMargin >= 0 ? '+' : ''}
                      {row.vpMargin.toFixed(2)} VP
                    </td>
                    <td>{row.cyberWinRate.toFixed(1)}%</td>
                    <td>{row.roleNote}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
