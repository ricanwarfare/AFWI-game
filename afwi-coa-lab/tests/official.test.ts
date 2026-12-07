import {test} from 'node:test';import assert from 'node:assert/strict';
import{officialCards,units,automatedCards}from'../src/official-data';
import{officialInitial,assignCpuStrategyDecks,prepareOfficial,initiativeRoll,playIntel,activate,act,actionError,endOfficialTurn,nextOfficialATO,officialCPU,stepWatchAgent,hasBlockingWindow,squadronAvailableTokens,formatStateForAI,parseOfficial,playEnabler,allocateDamage,scoreATO,tickOfficial,spec,resolvePendingAttack,resolvePendingCardCancel,resolvePendingRemove,resolvePendingDiscard,resolvePendingReaction,effectiveAirRange,recordActionNote,liveScoreBreakdown,adjustScore,resolveAnnexDTieBreak,type OfficialState}from'../src/official-engine';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
function play():OfficialState{let s=prepareOfficial(officialInitial());s.phase='play';s.clock.atoDeadline=Date.now()+100000;s.clock.turnDeadline=Date.now()+100000;return s;}
const four=()=>.99;
test('source catalog has all numbered cards and real token values',()=>{assert.equal(officialCards.length,108);assert.equal(new Set(officialCards.map(c=>c.id)).size,108);assert.equal(officialCards.filter(c=>c.kind==='Squadron').length,20);assert.equal(officialCards.filter(c=>c.kind==='Enabler').length,68);assert.equal(units.find(u=>u.id==='US:F-22')!.av,4);assert.equal(units.find(u=>u.id==='US:F-16C')!.air!.hit,3);assert.equal(units.find(u=>u.id==='PRC:Long-Range ADA')!.air!.range,3)});
test('bundled artwork contains every numbered card and token type',()=>{const root=fileURLToPath(new URL('../src/assets/',import.meta.url));const cards=readdirSync(`${root}cards`).filter(name=>name.endsWith('.jpg'));const tokens=readdirSync(`${root}tokens`).filter(name=>name.endsWith('.jpg'));assert.equal(cards.length,108);assert.deepEqual(cards.map(name=>Number(name.replace('.jpg',''))).sort((a,b)=>a-b),Array.from({length:108},(_,index)=>index+1));assert.equal(tokens.length,units.length)});
test('squadron activation generates actual quantities and excludes MAS',()=>{let s=play();s=activate(s,5,1);assert.equal(s.tokens.length,4);assert.ok(s.tokens.every(t=>!t.acquired));assert.match(actionError(s,{kind:'move',token:s.tokens[0].id,band:2}),/activation/);assert.throws(()=>activate(s,6,1));s=endOfficialTurn(s);s=activate(s,62,5);assert.equal(s.tokens.length,8);assert.deepEqual(parseOfficial(JSON.stringify(s)),s)});
test('MAS uses per-token ranges, stealth acquisition, single move/shoot and Winchester',()=>{let s=play();s=activate(s,5,1);s=endOfficialTurn(s);s=activate(s,62,5);s=endOfficialTurn(s);const own=s.tokens[0].id,enemy=s.tokens[4].id;s=act(s,{kind:'move',token:own,band:3});assert.throws(()=>act(s,{kind:'move',token:own,band:4}));s=act(s,{kind:'acquire',token:own,target:enemy},()=>.25);assert.equal(s.tokens[4].acquired,false);assert.throws(()=>act(s,{kind:'shoot',token:own,target:enemy}));s=endOfficialTurn(s);s=endOfficialTurn(s);s=act(s,{kind:'acquire',token:own,target:enemy},()=>.5);assert.equal(s.tokens[4].acquired,true);s.tokens[4].band=3;s=act(s,{kind:'shoot',token:own,target:enemy,weapon:'air'},()=>.25);assert.equal(s.tokens[4].destroyed,true);assert.equal(s.tokens[0].airAmmo,0);assert.equal(s.scores.US,0);assert.throws(()=>act(s,{kind:'shoot',token:own,target:enemy}));});
test('per-ATO score tallies destroyed tokens once and two passes finish ATO',()=>{let s=play();s=activate(s,5,1);s.tokens[0].destroyed=true;s.tokens[0].place='graveyard';s=endOfficialTurn(s);s=endOfficialTurn(s,true);s=endOfficialTurn(s,true);assert.equal(s.phase,'score');assert.equal(s.scores.PRC,1);assert.equal(scoreATO(s).scores.PRC,1);const a2=nextOfficialATO(s);assert.equal(a2.ato,2);assert.equal(a2.active,'PRC');assert.equal(a2.cyber.US,1);assert.equal(a2.phase,'setup')});
test('initiative bids return selected cards to future pool; intel keeps at least one hidden',()=>{let s=prepareOfficial(officialInitial());let i=0;s=initiativeRoll(s,{US:[19],PRC:[]},()=>[.99,0,.99][i++%3]);assert.equal(s.initiative,'US');assert.ok(!s.decks.US.includes(19));assert.ok(!s.spent.includes(19));s=playIntel(s,four);assert.ok(s.intelSeen.US.length<=s.decks.PRC.filter(id=>officialCards.find(c=>c.id===id)!.kind==='Enabler').length-1);assert.equal(s.phase,'play');});
test('cyber wins at four; all 68 enablers are automated and non-enabler cards are blocked',()=>{assert.equal(automatedCards.size,68);let s=play();s.cyber.US=3;s=playEnabler(s,22,[],four);assert.equal(s.phase,'finished');assert.equal(s.winner,'US');s=play();assert.throws(()=>playEnabler(s,45,[]),/Enabler unavailable/)});
test('base attack rolls normal damage and pauses for allocation',()=>{let s=play();s.decks.US=[2,5,6];s.squadrons.push({card:2,side:'US',location:'base',damage:0,activated:false});s=activate(s,2,1);s=endOfficialTurn(s);s=endOfficialTurn(s);s.tokens[0].band=1;let i=0;s=act(s,{kind:'shoot',token:s.tokens[0].id,target:'base:PRC',weapon:'surface',advantage:true},()=>[.99,.99,.25][i++]);assert.equal(s.pending!.amount,2);assert.equal(s.tokens[0].surfaceAmmo,1);s=allocateDamage(s,'base');assert.equal(s.baseDamage.PRC,1);s=allocateDamage(s,'squad:60');assert.equal(s.pending,null);assert.equal(s.squadrons.find(q=>q.card===60)!.damage,1)});
test('ATO clock expiry gives second side a final turn and ends on its completion',()=>{let s=play();s.clock.atoDeadline=10;s.clock.turnDeadline=99999;s=tickOfficial(s,11);assert.equal(s.clock.finalSide,'PRC');s=endOfficialTurn(s);assert.equal(s.phase,'play');assert.equal(s.active,'PRC');s=endOfficialTurn(s);assert.equal(s.phase,'score')});
test('CPU uses the same activation and MAS validators, with no fixed turn cap',()=>{let s=play();s.active='PRC';s=officialCPU(s,four);assert.equal(s.active,'US');assert.equal(s.tokens.filter(t=>t.side==='PRC').length,4);assert.ok(s.history.some(x=>x.includes('activated #60')));s.active='PRC';s.turn=40;s=officialCPU(s,four);assert.equal(s.phase,'play');assert.equal(s.turn,41);s.paused=true;s.active='PRC';assert.deepEqual(officialCPU(s),s)});
test('official save parser rejects malformed tokens and preserves source state',()=>{const s=play();assert.deepEqual(parseOfficial(JSON.stringify(s)),s);assert.throws(()=>parseOfficial(JSON.stringify({...s,tokens:[{id:'bad',unit:'unknown'}]})));assert.throws(()=>parseOfficial(JSON.stringify({...s,cyber:{US:99,PRC:1}})))});

test('destroying an inactive squadron removes its full available token complement',()=>{let s=play();s.pending={side:'PRC',location:'base',amount:2};s=allocateDamage(s,'squad:60');s=allocateDamage(s,'squad:60');assert.equal(s.tokens.filter(t=>t.squadron===60&&t.destroyed).length,4);assert.equal(s.losses['PRC:J-10'],4);s.phase='score';s=scoreATO(s);assert.equal(s.scores.US,6)});
test('AEW gets two attempts from one token; no third acquire',()=>{let s=play();s.squadrons.push({card:4,side:'US',location:'base',damage:0,activated:false});s=activate(s,4,1);s=endOfficialTurn(s);s=activate(s,62,5);s=endOfficialTurn(s);s.tokens[0].band=3;const a={kind:'acquire' as const,token:s.tokens[0].id,target:s.tokens[1].id};s=act(s,a,()=>0);assert.equal(s.tokens[1].acquired,false);assert.equal(s.use.acquireRemaining,1);s=act(s,a,()=>.25);assert.equal(s.tokens[1].acquired,true);assert.equal(s.use.acquireRemaining,0);assert.throws(()=>act(s,{...a,target:s.tokens[2].id},four))});

import{resolveEnablerAcquisition,officialWorksheet,instructorGenerate}from'../src/official-engine';
test('acquisition enablers resolve their full rolled capacity after the roll',()=>{let s=play();s=activate(s,5,1);s=endOfficialTurn(s);s=activate(s,62,5);s=endOfficialTurn(s);s=playEnabler(s,21,[],four);assert.equal(s.pendingAcquire!.remaining,1);assert.throws(()=>act(s,{kind:'move',token:s.tokens[0].id,band:2}));s=resolveEnablerAcquisition(s,s.tokens[4].id);assert.equal(s.pendingAcquire,null);assert.equal(s.tokens[4].acquired,true);s=endOfficialTurn(s);s=playEnabler(s,70,[],four);assert.equal(s.tokens.filter(t=>t.side==='US'&&t.acquired).length,4);assert.equal(s.pendingAcquire,null)});
test('source exports keep prepared deck choices; generated tokens respect stock',()=>{let s=prepareOfficial(officialInitial());assert.deepEqual(s.decksByATO['US-1'],s.decks.US);const text=officialWorksheet(s);assert.ok(text.includes('ATO 1'));assert.ok(text.includes('ATO 2'));assert.ok(text.includes('#5 90th Fighter Squadron'));s=instructorGenerate(s,'US:ADA',0,'#36, instructor confirmed');assert.equal(s.tokens.length,1);s=instructorGenerate(s,'US:ADA',0,'Second allowed stock token');assert.equal(s.tokens.length,2);assert.throws(()=>instructorGenerate(s,'US:ADA',0,'Stock exhausted'));assert.deepEqual(parseOfficial(JSON.stringify(s)),s)});

import { deckErrors } from '../src/official-engine';
test('initiative winner defaults to first side and cyber victory clears clocks', () => {
  let s = prepareOfficial(officialInitial('PRC', false));
  let idx = 0;
  s = initiativeRoll(s, { US: [], PRC: [] }, () => [0, 0.99, 0][idx++]);
  assert.equal(s.initiative, 'PRC');
  assert.equal(s.first, 'PRC');
  assert.equal(s.active, 'PRC');
  s = playIntel(s, four);
  s.cyber.PRC = 3;
  s.decks.PRC.push(80);
  s = playEnabler(s, 80, [], four);
  assert.equal(s.phase, 'finished');
  assert.equal(s.clock.atoDeadline, null);
  assert.equal(s.clock.turnDeadline, null);
});

test('CPU engages ground units, relaunches returned fighters, and replenishes ATO 2 deck after squadron losses', () => {
  let s = play();
  s.squadrons = [{ card: 60, side: 'PRC', location: 'base', damage: 0, activated: true }];
  s.tokens = [
    { id: 'us-ada', unit: 'US:ADA', side: 'US', squadron: null, band: 0, place: 'base', acquired: false, airAmmo: 999, surfaceAmmo: 0, destroyed: false },
    { id: 'prc-j10', unit: 'PRC:J-10', side: 'PRC', squadron: 60, band: 2, place: 'board', acquired: false, airAmmo: 1, surfaceAmmo: 1, destroyed: false },
  ];
  s.active = 'PRC';
  s = officialCPU(s, four);
  assert.ok(s.pendingAttack);
  s = resolvePendingAttack(s, { defendWith: 'us-ada' }, four);
  assert.equal(s.tokens.find(t => t.id === 'us-ada')!.destroyed, true);

  let r = play();
  r.squadrons = [{ card: 60, side: 'PRC', location: 'base', damage: 0, activated: true }];
  r.tokens = [{ id: 'prc-ret', unit: 'PRC:J-10', side: 'PRC', squadron: 60, band: 6, place: 'base', acquired: false, airAmmo: 0, surfaceAmmo: 0, destroyed: false }];
  r.active = 'PRC';
  r = officialCPU(r, four);
  assert.equal(r.tokens[0].place, 'board');
  assert.equal(r.tokens[0].band, 5);
  assert.equal(r.tokens[0].airAmmo, 1);

  let a = play();
  a.phase = 'score';
  a.destroyedSquadrons = [60, 62, 63];
  a.spent = [70, 71, 73, 90];
  a = nextOfficialATO(a);
  assert.deepEqual(deckErrors(a, 'PRC'), []);
});

test('enablers reject zero-effect plays and standoff activation ignores non-1..5 band', () => {
  let s = play();
  assert.throws(() => playEnabler(s, 21, []), /No unacquired enemy tokens/);
  s.cyber.PRC = 0;
  s.decks.US.push(33);
  assert.throws(() => playEnabler(s, 33, []), /already 0/);
  s.squadrons.push({ card: 2, side: 'US', location: 'base', damage: 0, activated: false });
  s = activate(s, 2, 0, true);
  assert.equal(s.tokens.at(-1)!.place, 'standoff');
  assert.equal(s.tokens.at(-1)!.band, 0);
});

test('contingency location attack does not splash exploding damage to other contingency squadrons', () => {
  let s = play();
  s.squadrons.find(q => q.card === 5)!.location = 'contingency';
  s.squadrons.find(q => q.card === 6)!.location = 'contingency';
  s.pending = { side: 'US', location: 'contingency', amount: 4, card: 5 };
  assert.throws(() => allocateDamage(s, 'squad:6'), /no splash/);
  s = allocateDamage(s, 'squad:5');
  assert.equal(s.pending!.amount, 3);
  s = allocateDamage(s, 'squad:5');
  assert.equal(s.squadrons.find(q => q.card === 5)!.damage, 2);
  assert.equal(s.squadrons.find(q => q.card === 6)!.damage, 0);
  assert.equal(s.pending, null);
});

test('rolls log records D4 dice, modifiers, thresholds, and card requirement checks', () => {
  let s = play();
  s = activate(s, 5, 1); // US F-22 (+1 acquire bonus, air hit 2+)
  s = endOfficialTurn(s);
  s = activate(s, 62, 5); // PRC J-20B (AV 4)
  s = endOfficialTurn(s);
  const f22 = s.tokens[0].id;
  const j20 = s.tokens[4].id;
  s = act(s, { kind: 'move', token: f22, band: 3 });
  s = act(s, { kind: 'acquire', token: f22, target: j20 }, () => 0.5); // D4 = 3; 3 + 1 = 4 >= AV 4
  const acqRoll = s.rolls.at(-1)!;
  assert.equal(acqRoll.kind, 'Acquire');
  assert.deepEqual(acqRoll.dice, [3]);
  assert.equal(acqRoll.bonus, 1);
  assert.equal(acqRoll.total, 4);
  assert.equal(acqRoll.threshold, 4);
  assert.equal(acqRoll.success, true);
  assert.ok(acqRoll.checks.some(c => c.includes('Acquire Range 2')));

  s.tokens[4].band = 4;
  let idx = 0;
  s = act(s, { kind: 'shoot', token: f22, target: j20, weapon: 'air', advantage: true }, () => [0, 0.99][idx++]);
  const shootRoll = s.rolls.at(-1)!;
  assert.equal(shootRoll.kind, 'Shoot');
  assert.deepEqual(shootRoll.dice, [1, 4]);
  assert.equal(shootRoll.mode, 'Advantage');
  assert.equal(shootRoll.picked, 4);
  assert.equal(shootRoll.threshold, 2);
  assert.equal(shootRoll.success, true);
  assert.ok(shootRoll.checks.some(c => c.includes('ammo preserved')));
});

test('declared-attack Missile Defense pauses before hit roll and lets defender Defend or Decline', () => {
  // Local 2-player (or CPU attacking human) pauses at pendingAttack when defender has MD in WEZ
  let s = play();
  s.cpu = false;
  s.tokens = [
    { id: 'us-f22', unit: 'US:F-22', side: 'US', squadron: 5, band: 4, place: 'board', acquired: true, airAmmo: 1, surfaceAmmo: 0, destroyed: false },
    { id: 'prc-j10', unit: 'PRC:J-10', side: 'PRC', squadron: 60, band: 5, place: 'board', acquired: true, airAmmo: 1, surfaceAmmo: 1, destroyed: false },
    { id: 'prc-ddg', unit: 'PRC:Dalian #105', side: 'PRC', squadron: null, band: 5, place: 'board', acquired: false, airAmmo: 2, surfaceAmmo: 2, destroyed: false },
  ];
  const rollCountBefore = s.rolls.length;
  s = act(s, { kind: 'shoot', token: 'us-f22', target: 'prc-j10', weapon: 'air' });
  // No hit roll has occurred yet; pendingAttack holds the declared attack!
  assert.ok(s.pendingAttack);
  assert.equal(s.pendingAttack!.attackerSide, 'US');
  assert.equal(s.pendingAttack!.defenderSide, 'PRC');
  assert.equal(s.pendingAttack!.target, 'prc-j10');
  assert.equal(s.rolls.length, rollCountBefore);

  // Branch A: Defender chooses Defend with Dalian #105 -> spends 1 air salvo and rolls at Disadvantage ([4, 1] -> 1 = miss)
  let seq = 0;
  const defended = resolvePendingAttack(s, { defendWith: 'prc-ddg' }, () => [0.99, 0][seq++]);
  assert.equal(defended.pendingAttack, null);
  assert.equal(defended.tokens.find(t => t.id === 'prc-ddg')!.airAmmo, 1);
  assert.equal(defended.tokens.find(t => t.id === 'prc-j10')!.destroyed, false);
  assert.equal(defended.rolls.at(-1)!.mode, 'Disadvantage');

  // Branch B: Defender chooses Decline -> no salvo spent and rolls Normal (4 = hit!)
  const declined = resolvePendingAttack(s, { defendWith: null }, () => 0.99);
  assert.equal(declined.pendingAttack, null);
  assert.equal(declined.tokens.find(t => t.id === 'prc-ddg')!.airAmmo, 2);
  assert.equal(declined.tokens.find(t => t.id === 'prc-j10')!.destroyed, true);
  assert.equal(declined.rolls.at(-1)!.mode, 'Normal');
});

test('newly automated enabler categories: token generation, offensive cyber, submarine strike, refueling, crew chief, munitions upgrade, and SOF shielding', () => {
  // 1. Token spawn (#37 DDG 81) & PRC submarine strike (#89) + card-cancel response (#43)
  let s = play();
  s.cpu = false;
  s.decks.US.push(37, 43);
  s.decks.PRC.push(89);
  s = playEnabler(s, 37, { band: 3 });
  assert.equal(s.tokens.filter(t => t.unit === 'US:DDG 81' && t.band === 3).length, 1);
  s = endOfficialTurn(s);

  // PRC plays #89 Diesel-Submarine Strike -> US holds #43 Submarine Strike so pendingCardCancel opens!
  s = playEnabler(s, 89, {});
  assert.ok(s.pendingCardCancel);
  assert.deepEqual(s.pendingCardCancel!.cancelCards, [43]);
  // Allow #89 to resolve -> destroys DDG 81!
  s = resolvePendingCardCancel(s, null);
  assert.equal(s.tokens.find(t => t.unit === 'US:DDG 81')!.destroyed, true);

  // 2. Offensive Cyber (#24 remove & discard)
  let c = play();
  c.cpu = false;
  c.cyber.US = 2;
  c.decks.US.push(24);
  c = playEnabler(c, 24, { choice: 'discard' });
  assert.equal(c.pendingDiscard!.remaining, 2);
  c = resolvePendingDiscard(c, 70);
  c = resolvePendingDiscard(c, 71);
  assert.equal(c.pendingDiscard, null);
  assert.ok(c.discarded.includes(70) && c.discarded.includes(71));

  // 3. Aerial Refueling (#16), Flying Crew Chief (#20), Munitions Upgrade (#74), Infantry SOF Shielding (#40 + #95 + #38)
  let m = play();
  m.cpu = false;
  m.decks.US.push(16, 20, 38, 40);
  m.decks.PRC.push(74, 95);
  m = playEnabler(m, 16, { squadron: 1 });
  assert.ok(m.squadrons.some(q => q.card === 1));
  m = endOfficialTurn(m);
  m = playEnabler(m, 74, { squadron: 60 });
  const j10Tok = { id: 'j10', unit: 'PRC:J-10', side: 'PRC' as const, squadron: 60, band: 5, place: 'board' as const, acquired: false, airAmmo: 1, surfaceAmmo: 1, destroyed: false };
  m.tokens.push(j10Tok);
  assert.equal(effectiveAirRange(m, j10Tok), 4);
  m = endOfficialTurn(m);

  // US deploys #40 Infantry Battalion at base; next turn US uses #20 Crew Chief for max CL launch
  m = playEnabler(m, 40, { location: 'base' });
  m = endOfficialTurn(m);
  // PRC plays #95 Sea Dragons Strike (unblockable D4 SOF strike at base)
  m = playEnabler(m, 95, { location: 'base' }, () => 0.5); // 3 damage
  assert.equal(m.pending!.sof, true);
  // Squadrons at base are shielded by Infantry Battalion from SOF!
  assert.throws(() => allocateDamage(m, 'squad:5'), /Infantry Battalion shields/);
  // US plays #38 Red Horse Squadron in response to cancel all 3 damage!
  m = playEnabler(m, 38);
  assert.equal(m.pending, null);
  assert.equal(m.baseDamage.US, 0);

  // Post-hit recovery (#12 Personnel Recovery)
  let rec = play();
  rec.cpu = false;
  rec.decks.US.push(12);
  rec.tokens = [
    { id: 'us-f16', unit: 'US:F-16C', side: 'US', squadron: 8, band: 3, place: 'board', acquired: true, airAmmo: 1, surfaceAmmo: 1, destroyed: false },
    { id: 'prc-j20', unit: 'PRC:J-20B', side: 'PRC', squadron: 62, band: 4, place: 'board', acquired: true, airAmmo: 1, surfaceAmmo: 0, destroyed: false },
  ];
  rec.active = 'PRC';
  rec = act(rec, { kind: 'shoot', token: 'prc-j20', target: 'us-f16', weapon: 'air' }, () => 0.99);
  assert.ok(rec.pendingReaction);
  assert.ok(rec.pendingReaction!.options.includes(12));
  rec = resolvePendingReaction(rec, 12);
  assert.equal(rec.tokens.find(t => t.id === 'us-f16')!.destroyed, false);
  assert.equal(rec.tokens.find(t => t.id === 'us-f16')!.band, 1);
});

import { STRATEGY_DECKS, buildLegalDeckFromPreset } from '../src/strategy-decks';

test('all 12 pre-made strategy decks and ATO 2 reserve plans pass SOS deck validation; Aerial Refueling 5th squadron trims cleanly for ATO 2', () => {
  assert.equal(STRATEGY_DECKS.length, 12);
  assert.equal(STRATEGY_DECKS.filter(d => d.side === 'US').length, 6);
  assert.equal(STRATEGY_DECKS.filter(d => d.side === 'PRC').length, 6);

  for (const preset of STRATEGY_DECKS) {
    assert.equal(preset.squadrons.length, 4, `${preset.id} has 4 squadrons`);
    assert.equal(preset.enablers.length, 6, `${preset.id} has 6 enablers`);
    const s = officialInitial(preset.side, true);
    s.decks[preset.side] = buildLegalDeckFromPreset(preset);
    assert.deepEqual(deckErrors(s, preset.side), [], `${preset.id} ATO 1 valid`);

    // Simulate ATO 2 after spending 1U cards and losing 1 squadron
    const spent1U = preset.enablers.filter(id => officialCards.find(c => c.id === id)!.use.includes('1U'));
    const destroyed = [preset.squadrons[0]];
    const s2 = officialInitial(preset.side, true);
    s2.ato = 2;
    s2.spent = spent1U;
    s2.destroyedSquadrons = destroyed;
    s2.decks[preset.side] = buildLegalDeckFromPreset(preset, spent1U, destroyed);
    assert.deepEqual(deckErrors(s2, preset.side), [], `${preset.id} ATO 2 reserve backfill valid`);
  }

  // Verify 5th squadron added via #16 Aerial Refueling trims back to <= 4 on nextOfficialATO
  let ar = play();
  ar.decks.US = [5, 6, 8, 9, 16, 19, 21, 22, 26, 27];
  ar = playEnabler(ar, 16, { squadron: 1 });
  assert.equal(ar.decks.US.filter(id => officialCards.find(c => c.id === id)!.kind === 'Squadron').length, 5);
  ar.phase = 'score';
  ar = nextOfficialATO(ar);
  assert.deepEqual(deckErrors(ar, 'US'), []);
});

test('action log records custom notes alongside engine actions', () => {
  let s = play();
  s = recordActionNote(s, 'Confirmed ROE for Band 3');
  assert.ok(s.history.at(-1)!.includes('NOTE (US): Confirmed ROE for Band 3'));
  assert.throws(() => recordActionNote(s, '   '), /Enter an action or note/);
});

test('live Score Keeper computes real-time VP breakdown and manual adjustments persist through scoreATO', () => {
  let s = play();
  s = activate(s, 5, 1); // 4 US F-22s
  s.tokens[0].destroyed = true; // 1 VP to PRC
  s.squadrons.find(q => q.card === 60)!.damage = 2; // 2 VP to US
  s.baseDamage.PRC = 2; // 2 VP to US

  const usLive = liveScoreBreakdown(s, 'US');
  const prcLive = liveScoreBreakdown(s, 'PRC');
  assert.equal(usLive.squadronVp, 2);
  assert.equal(usLive.baseDmgVp, 2);
  assert.equal(usLive.projectedTotal, 4);
  assert.equal(prcLive.lightVp, 1);
  assert.equal(prcLive.projectedTotal, 1);

  s = adjustScore(s, 'US', 2, 'Objective bonus');
  assert.equal(liveScoreBreakdown(s, 'US').projectedTotal, 6);
  s.phase = 'score';
  s = scoreATO(s);
  assert.equal(s.scores.US, 6);
  assert.equal(s.scores.PRC, 1);
});

test('Annex D tie-breaker and recovered squadron D4 reactivation rule match Sep 2026 guide', () => {
  // Annex D tie-break: equal total VP (3 vs 3), US destroyed 1 PRC ship (3 VP) while PRC inflicted 3 US base dmg (3 VP) -> US wins Ships/ADA tiebreak + 1 VP
  let t = play();
  t.ato = 2;
  t.phase = 'score';
  t.scores = { US: 3, PRC: 3 };
  t.baseDamage.US = 3;
  t.tokens.push({ id: 'prc-ddg', unit: 'PRC:Dalian #105', side: 'PRC', squadron: null, band: 4, place: 'graveyard', acquired: true, airAmmo: 0, surfaceAmmo: 0, destroyed: true });
  t = resolveAnnexDTieBreak(t);
  assert.equal(t.phase, 'finished');
  assert.equal(t.winner, 'US');
  assert.equal(t.scores.US, 4);
  assert.match(t.reason, /Ships\/ADA/);

  // Recovered squadron (#18 Rapid Resupply) rolls D4 on reactivation; rolling 1 breaks generated tokens
  let r = play();
  r.decks.US.push(18);
  const f15Sq = r.squadrons.find(q => q.card === 6)!;
  f15Sq.damage = 2;
  r = playEnabler(r, 18, { cardId: 6 });
  assert.equal(r.squadrons.find(q => q.card === 6)!.recovered, true);
  r = activate(r, 6, 1, false, false, () => 0); // rolls 1 -> broken!
  assert.equal(r.tokens.filter(x => x.squadron === 6 && x.destroyed).length, 4);
});

test('stepWatchAgent advances CPU vs CPU turns and resolves blocking windows cleanly', () => {
  let s = prepareOfficial(officialInitial('US', true, 'Practice', true));
  s.phase = 'play';
  s.clock.atoDeadline = Date.now() + 100000;
  s.clock.turnDeadline = Date.now() + 100000;
  assert.equal(s.watch, true);
  assert.equal(s.active, 'US');

  // Step US turn
  const afterUS = stepWatchAgent(s, four);
  assert.equal(s.active, 'US'); // original state not mutated
  assert.equal(afterUS.active, 'PRC');
  assert.ok(afterUS.tokens.some(t => t.side === 'US'));

  // Step PRC turn
  const afterPRC = stepWatchAgent(afterUS, four);
  assert.equal(afterPRC.active, 'US');
  assert.ok(afterPRC.tokens.some(t => t.side === 'PRC'));

  // Resolve a blocking base-damage allocation window
  const blocked: OfficialState = {
    ...afterPRC,
    pending: { side: 'PRC', location: 'base', amount: 1 },
  };
  const resolved = stepWatchAgent(blocked, four);
  assert.equal(resolved.pending, null);
  assert.equal(resolved.baseDamage.PRC + resolved.squadrons.filter(q => q.side === 'PRC').reduce((a, q) => a + q.damage, 0), 1);
});

test('formatStateForAI exports tactical summary and respects fog of war', () => {
  let s = play();
  s = activate(s, 5, 1);
  s.cyber.US = 2;
  s.intel.US = true;
  const text = formatStateForAI(s);
  assert.match(text, /AFWI COA LAB/);
  assert.match(text, /Cyber Track: US 2\/4/);
  assert.match(text, /US HAND \(Enablers available\):/);
  // Hidden enemy enablers are not leaked unless intelSeen includes them
  const prcEnabler = s.decks.PRC.find(id => officialCards.find(c => c.id === id)!.kind === 'Enabler')!;
  const prcEnablerName = officialCards.find(c => c.id === prcEnabler)!.name;
  assert.ok(!text.includes(prcEnablerName));
});

test('CPU loads Strategy Decks for ATO 1/ATO 2 and deploys Standoff bombers + prioritizes 3-VP targets', () => {
  let s = assignCpuStrategyDecks(officialInitial('US', true), () => 0);
  assert.ok(s.cpuDeckId?.PRC);
  assert.equal(s.decks.PRC.length, 10);
  s = prepareOfficial(s);
  s.phase = 'play';
  s.active = 'PRC';
  s.clock.atoDeadline = Date.now() + 100000;
  s.clock.turnDeadline = Date.now() + 100000;

  // Turn 1: PRC CPU plays top-priority enabler (#78/#95/#96/#90) and activates top-priority squadron
  let t1 = officialCPU(s, four);
  while (hasBlockingWindow(t1)) t1 = stepWatchAgent(t1, four);
  if (t1.active === 'PRC') t1 = officialCPU(t1, four);
  assert.equal(t1.active, 'US');
  assert.ok(t1.tokens.some(t => t.side === 'PRC'));

  // Next ATO refills PRC CPU with its Strategy Deck's ATO 2 reserves
  t1.phase = 'score';
  t1.spent.push(...t1.decks.PRC.filter(id => officialCards.find(c => c.id === id)!.kind === 'Enabler'));
  const a2 = nextOfficialATO(t1);
  assert.equal(a2.ato, 2);
  assert.equal(a2.decks.PRC.filter(id => officialCards.find(c => c.id === id)!.kind === 'Enabler').length, 6);
});

test('CPU automatically selects base or squadron targets when attacking human without cancel cards', () => {
  let s = prepareOfficial(officialInitial('US', true));
  s.phase = 'play';
  s.active = 'PRC';
  s.clock.atoDeadline = Date.now() + 100000;
  s.clock.turnDeadline = Date.now() + 100000;
  // Remove any US cancel cards so CPU allocates immediately
  s.decks.US = s.decks.US.filter(id => ![29, 38, 39].includes(id));
  s.decks.PRC.push(78); // Hypersonic Missile (unblockable D4)
  s = playEnabler(s, 78, {}, () => 0.5); // rolls 3 damage
  assert.equal(s.pending, null);
  const totalUsDmg = s.baseDamage.US + s.squadrons.filter(q => q.side === 'US').reduce((a, q) => a + q.damage, 0);
  assert.equal(totalUsDmg, 3);
  assert.ok(s.squadrons.some(q => q.side === 'US' && q.damage === 2));
});

test('CPU difficulty supports easy, medium, and hard and round-trips through parseOfficial', () => {
  for (const diff of ['easy', 'medium', 'hard'] as const) {
    let s = assignCpuStrategyDecks(officialInitial('US', true, 'Practice', false, diff), () => 0);
    assert.equal(s.cpuDifficulty, diff);
    assert.deepEqual(parseOfficial(JSON.stringify(s)), s);
    s = prepareOfficial(s);
    s.phase = 'play';
    s.active = 'PRC';
    s.clock.atoDeadline = Date.now() + 100000;
    s.clock.turnDeadline = Date.now() + 100000;
    const next = officialCPU(s, four);
    assert.ok(next.tokens.some(t => t.side === 'PRC') || hasBlockingWindow(next));
  }
});

test('ATO 2 permanently excludes jets destroyed in ATO 1 and blocks depleted squadrons', () => {
  let s = officialInitial('US', false);
  s.decks.US = [2, 5, 6, 8, 19, 21, 22, 26, 27, 28]; // #2 B-52 (1), #5 F-22 (4), #6 F-15C (4), #8 F-35A (4)
  s = prepareOfficial(s);
  s.phase = 'play';
  s.clock.atoDeadline = Date.now() + 100000;
  s.clock.turnDeadline = Date.now() + 100000;

  // Activate #5 (4 F-22s) and #2 (1 B-52); destroy 2 F-22s and the 1 B-52
  s = activate(s, 5, 1);
  s = endOfficialTurn(s);
  s = endOfficialTurn(s);
  s = activate(s, 2, 0, true);
  s.tokens.filter(t => t.squadron === 5).slice(0, 2).forEach(t => {
    t.destroyed = true;
    t.place = 'graveyard';
    s.losses[t.unit] = (s.losses[t.unit] || 0) + 1;
    s.squadronLosses![5] = (s.squadronLosses![5] || 0) + 1;
  });
  const b52Tok = s.tokens.find(t => t.squadron === 2)!;
  b52Tok.destroyed = true;
  b52Tok.place = 'graveyard';
  s.losses[b52Tok.unit] = (s.losses[b52Tok.unit] || 0) + 1;
  s.squadronLosses![2] = 1;

  s.phase = 'score';
  s = scoreATO(s);
  const a2 = nextOfficialATO(s);

  // #2 lost its 1 B-52 -> 0 left, stripped from ATO 2 deck and blocked by deckErrors (cannot borrow #7's B-52!)
  assert.equal(squadronAvailableTokens(a2, 2), 0);
  assert.equal(squadronAvailableTokens(a2, 7), 1);
  assert.ok(!a2.decks.US.includes(2));
  assert.ok(deckErrors({ ...a2, decks: { ...a2.decks, US: [2, 5, 6, 8] } }, 'US').length > 0);

  // #5 lost 2 of 4 F-22s -> only 2 F-22s generate in ATO 2
  assert.equal(squadronAvailableTokens(a2, 5), 2);
  a2.decks.US = [5, 6, 8, 7];
  let p2 = prepareOfficial(a2);
  p2.phase = 'play';
  p2.active = 'US';
  p2 = activate(p2, 5, 1);
  assert.equal(p2.tokens.filter(t => t.squadron === 5).length, 2);
});
