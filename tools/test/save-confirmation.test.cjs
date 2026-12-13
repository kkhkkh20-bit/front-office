const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function section(file, from, to) {
  const source = fs.readFileSync(path.join(__dirname, '../../src/ui', file), 'utf8');
  const start = source.indexOf(from), end = source.indexOf(to, start);
  assert.ok(start >= 0 && end > start, 'missing ' + from);
  return source.slice(start, end);
}
const confirmation = section('runtime/00_core.js', 'async function saveCurrentConfirmed(', 'function slotFix(');
const manual = section('actions/40g_restore_points.js', 'async rpNow(', 'rpLoad(k)');

function setup() {
  const s = {
    G: {day: 8, id: 'first'}, slot: 1, UI: {}, _svJ: 'previous', _svN: 1, _svP: null,
    saves: [], drops: [], points: [], reads: 0,
    curSlot: () => s.slot,
    saveNow: () => { s.saves.push(s.slot); return true; },
    prepG: () => JSON.stringify(s.G),
    sbSettle: async () => true,
    sbCommitted: async () => { s.reads++; return {body: s.prepG()}; },
    unpack: JSON.parse, svFp: j => j, svDrop: n => s.drops.push(n),
    rpPut: async (n, body, game) => { s.points.push({n, body, game}); return true; },
    rpMessage: text => { s.UI.rpMsg = text; return false; },
    dstr: String, render() {}
  };
  vm.runInNewContext(confirmation + '\nthis.actions = {' + manual + '};', s);
  return s;
}

test('a slow save receipt cannot clear a newer edit and its pending write', async () => {
  const s = setup(), before = s.prepG(), pending = {n: 1, j: 'new edit'};
  s.sbCommitted = async () => {
    s.G.id = 'edited';
    s._svP = pending;
    return {body: before};
  };
  assert.equal(await s.saveCurrentConfirmed(), false);
  assert.equal(s._svJ, 'previous');
  assert.equal(s._svP, pending);
  assert.deepEqual(s.saves, [1]);
});

test('changing slots during readback cannot retry against the new game', async () => {
  const s = setup();
  s.sbCommitted = async () => {
    s.G = {day: 9, id: 'second'};
    s.slot = 2;
    return {body: '{"day":7}'};
  };
  assert.equal(await s.saveCurrentConfirmed(), false);
  assert.deepEqual(s.saves, [1]);
  assert.deepEqual(s.drops, []);
});

test('a manual restore point keeps the confirmed body even when another tab saves next', async () => {
  const s = setup(), before = s.prepG();
  s.sbCommitted = async () => ({body: ++s.reads === 1 ? before : '{"day":11,"id":"other tab"}'});
  await s.actions.rpNow();
  assert.deepEqual(s.points, [{n: 1, body: before, game: JSON.parse(before)}]);
  assert.equal(s.reads, 1);
});

test('a manual restore point is cancelled if play advances during confirmation', async () => {
  const s = setup(), before = s.prepG();
  s.sbCommitted = async () => { s.G.day++; return {body: before}; };
  await s.actions.rpNow();
  assert.deepEqual(s.points, []);
  assert.match(s.UI.rpMsg, /못해|바뀌/);
});

test('an unchanged game still retries a stale disk body exactly once', async () => {
  const s = setup();
  s.sbCommitted = async () => ({body: ++s.reads === 1 ? '{"day":7}' : s.prepG()});
  assert.equal(await s.saveCurrentConfirmed(), true);
  assert.deepEqual(s.saves, [1, 1]);
  assert.deepEqual(s.drops, [1]);
  assert.equal(s._svJ, s.prepG());
});
