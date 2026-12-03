import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  activate, chooseFirst, endOfficialTurn, finishOfficial, initiativeRoll,
  manualCard, nextOfficialATO, officialInitial, parseOfficial, playIntel,
  prepareOfficial, instructorGenerate, actionError, missileDefenders,
} from '../src/official-engine';

test('local match progresses from setup through both ATOs and the final score', () => {
  let state = prepareOfficial(officialInitial('PRC', false));
  const rolls = [0.99, 0, 0];
  state = initiativeRoll(state, { US: [], PRC: [] }, () => rolls.shift()!);
  state = chooseFirst(state, 'PRC');
  state = playIntel(state, () => 0);
  state = activate(state, 62, 5);
  state = endOfficialTurn(state);
  state = endOfficialTurn(state, true);
  state = endOfficialTurn(state, true);
  assert.equal(state.phase, 'score');
  assert.throws(() => manualCard(state, 19, 'test'), /during a turn/);
  state = nextOfficialATO(parseOfficial(JSON.stringify(state)));
  assert.equal(state.active, 'US');
  assert.equal(state.intel.US, true);
  state = prepareOfficial(state);
  assert.equal(state.phase, 'intel');
  let dice = 0;
  state = playIntel(state, () => { dice++; return 0; });
  assert.equal(dice, 2);
  state = endOfficialTurn(endOfficialTurn(state, true), true);
  assert.deepEqual(state.atoScores.US, [0, 0]);
  assert.throws(() => finishOfficial(state), /Tie/);
});

test('a Winchester ship leaves play without awarding a casualty', () => {
  let state = prepareOfficial(officialInitial());
  state.phase = 'play';
  state = instructorGenerate(state, 'US:DDG 81', 3, 'Test setup');
  const ship = state.tokens[0];
  ship.airAmmo = 0;
  ship.surfaceAmmo = 0;
  state = endOfficialTurn(endOfficialTurn(state));
  assert.equal(state.tokens[0].place, 'base');
  assert.equal(state.tokens[0].destroyed, false);
  assert.ok(actionError(state, {kind:'move', token:ship.id, band:4}));
  assert.equal(missileDefenders(state, ship, ship).length, 0);
});
