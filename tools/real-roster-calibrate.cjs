'use strict';
/* Real-roster estimator calibration (12-08). Diagnostic tool, never shipped.
   Builds the engine, starts a spectator world, and on opening day perturbs every domestic
   club player's ratings with an independent Gaussian (tool-side PRNG, not the game RNG) so
   the rating dimensions decorrelate. Simulates one regular season and dumps one row per
   player-season: ratings at opening / at season end, position, role and the 1군 + 퓨처스 lines.
   Usage: node tools/real-roster-calibrate.cjs --seed 1 [--out artifacts/real-roster/cal-1.json] [--sd 8]
   Fit the samples with tools/real-roster-fit.cjs. */
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { build } = require('./build.cjs');

const { values } = parseArgs({ options: {
  seed: { type: 'string', default: '1' }, out: { type: 'string', default: '' }, sd: { type: 'string', default: '8' }, ratings: { type: 'string', default: '' }, burn: { type: 'string', default: '0' },
} });
const seed = Number(values.seed), sd = Number(values.sd);
const fixed = values.ratings ? JSON.parse(fs.readFileSync(values.ratings, 'utf8')) : null; // {id: ratings} set on opening day instead of perturbing
const root = path.resolve(__dirname, '..');
const out = path.resolve(root, values.out || 'artifacts/real-roster/cal-' + seed + '.json');
fs.mkdirSync(path.dirname(out), { recursive: true });

const { engine, core } = build({ root, write: false, embedded3d: false });
const seeded = new Function(core + '\nreturn FrontOfficeCore.createSeededRandom;')();
const math = Object.create(Math);
math.random = seeded(seed);
const tool = seeded(seed * 7919 + 13); // tool-side perturbation stream
const gauss = () => { let u = 0, v = 0; while (!u) u = tool(); v = tool(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

const t0 = Date.now();
const rows = new Function('Math', 'TOOL_GAUSS', 'SD', 'FIXED', 'BURN', 'log', engine + `
  const sim = simGame;
  simGame = (day, home, away, playoffs, config) => sim(day, home, away, playoffs, {...config, pitchRecords: false});
  DEMO.on = false; newGame(0, {real: true});
  const refused = resignGM(); if (refused && !G.unemp) throw Error('spectator failed');
  const year = G.year, open = G.cal.open, keys = {b: ['con','pow','eye','spd','def'], p: ['stf','ctl','sta']};
  const start = new Map();
  let n = 0;
  while (G.day < open - 1 && n++ < 400) advance('day');
  for (const p of Object.values(G.players)) {
    if (p.team == null || p.foreign || p.joinY > G.year) continue;
    if (FIXED) { if (FIXED[p.id]) Object.assign(p.r, FIXED[p.id]); start.set(p.id, {...p.r}); continue; }
    for (const k of keys[p.isP ? 'p' : 'b']) p.r[k] = Math.round(clamp(p.r[k] + TOOL_GAUSS() * (k === 'sta' ? SD * .75 : SD), 20, 80) * 10) / 10;
    start.set(p.id, {...p.r});
  }
  for (let i = 0; i < BURN; i++) R(); // shift the game stream after opening (noise-floor runs only)
  log('perturbed ' + start.size + ' players on ' + dstr(G.day));
  let rows = null;
  const end = seasonEnd;
  seasonEnd = () => {
    if (!rows && G.year === year) {
      rows = [];
      for (const [id, r0] of start) {
        const p = G.players[id]; if (!p) continue;
        const a = seasonTotal(p, year, '1군'), f = seasonTotal(p, year, '퓨처스');
        if (!a && !f) continue;
        const pick = h => h && (({pa,ab,h:hh,d,tr,hr,bb,hbp,so,sb,cs,outs,er,r,bf,g,gs,w,l,sv,hld,e}) => ({pa,ab,h:hh,d,tr,hr,bb,hbp,so,sb,cs,outs,er,r,bf,g,gs,w,l,sv,hld,e}))(h);
        rows.push({id, isP: !!p.isP, pos: p.pos, role: p.role || null, age: p.age, bt: p.bt, th: p.th, r0, r1: {...p.r}, a: pick(a), f: pick(f)});
      }
      const lg = {};
      for (const lvl of ['1군', '퓨처스']) {
        const t = {pa:0,ab:0,h:0,d:0,tr:0,hr:0,bb:0,hbp:0,so:0,sb:0,cs:0,outs:0,er:0,r:0,bf:0};
        for (const p of Object.values(G.players)) { const h = seasonTotal(p, year, lvl); if (!h || p.isP) continue; for (const k of ['pa','ab','h','d','tr','hr','bb','hbp','so','sb','cs']) t[k] += h[k] || 0; }
        for (const p of Object.values(G.players)) { const h = seasonTotal(p, year, lvl); if (!h || !p.isP) continue; t.outs += h.outs || 0; t.er += h.er || 0; t.r += h.r || 0; t.bf += h.bf || 0; }
        lg[lvl] = t;
      }
      rows = {rows, lg};
    }
    return end();
  };
  n = 0;
  while (!rows && n++ < 400) { advance('day'); if (n % 30 === 0) log(dstr(G.day)); }
  if (!rows) throw Error('season did not end');
  return rows;
`)(math, gauss, sd, fixed, Number(values.burn), msg => console.log('[seed ' + seed + '] ' + msg + ' ' + ((Date.now() - t0) / 1000 | 0) + 's'));
fs.writeFileSync(out, JSON.stringify({seed, sd, ...rows}));
console.log('wrote ' + out + ' rows=' + rows.rows.length);
