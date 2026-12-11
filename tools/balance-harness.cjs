'use strict';
/* Long-run spectator balance harness (owner roadmap 12-11).
   The user resigns before opening day, so AI clubs run everything; each seed plays YEARS seasons.
   Per season it records retirements, FA market, payroll/cap, cash, AI spending, prospect realisation,
   league batting/pitching rates, injuries, attendance/popularity, save size and sim time, then flags drifts.
   Usage: SEEDS=3 YEARS=20 node tools/balance-harness.cjs   (or --seeds 1,2,3 --seasons 20)
   SEEDS: a count (1..N) or a comma list. JOBS: parallel seeds (default min(seeds, cpus)).
   Output: artifacts/balance/<date>[-label].{json,md}; tables also printed at the end. Read-only: no game logic. */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { fork } = require('node:child_process');
const { parseArgs } = require('node:util');

const STAR_COUNT = 40;
const CASH_THRESHOLD = 10000;
const CAP_THRESHOLD = 0.7;

function parseSeeds(text) {
  const raw = String(text).trim();
  const list = /^\d+$/.test(raw) && Number(raw) <= 64 && !raw.includes(',')
    ? Array.from({ length: Number(raw) }, (_, i) => i + 1)
    : raw.split(',').map(seed => seed.trim());
  if (list.some(seed => !/^\d+$/.test(String(seed)) || Number(seed) > 0xffffffff)
      || new Set(list.map(Number)).size !== list.length || !list.length) {
    throw Error('SEEDS/--seeds: a count (<=64) or distinct unsigned 32-bit integers separated by commas');
  }
  return list.map(Number);
}

function options() {
  const { values } = parseArgs({ options: {
    seeds: { type: 'string', default: process.env.SEEDS || '2' },
    seasons: { type: 'string', default: process.env.YEARS || '5' },
    jobs: { type: 'string', default: process.env.JOBS || '' },
    label: { type: 'string', default: process.env.LABEL || '' },
    worker: { type: 'string' },
    help: { type: 'boolean' },
  } });
  if (values.help) {
    console.log('SEEDS=3 YEARS=20 [JOBS=3] [LABEL=x] node tools/balance-harness.cjs\n'
      + 'node tools/balance-harness.cjs [--seeds 1,2,3|3] [--seasons 20] [--jobs 3] [--label smoke]\n'
      + 'Defaults: 2 seeds x 5 seasons. ~1.5-3 min CPU per season per seed (grows with save size).');
    return null;
  }
  const seeds = parseSeeds(values.seeds);
  const seasons = Number(values.seasons);
  if (!Number.isSafeInteger(seasons) || seasons < 1) throw Error('YEARS/--seasons requires a positive integer');
  if (values.label && !/^[a-z0-9-]+$/i.test(values.label)) throw Error('--label accepts letters, digits and hyphens');
  const jobs = Math.max(1, Math.min(seeds.length, Number(values.jobs) || os.cpus().length));
  return { seeds, seasons, label: values.label, jobs, worker: values.worker };
}

/* Runs inside the engine scope (new Function). Everything here only reads game state, except the
   simGame wrapper (pitchRecords off, as before) and wrappers that call the original functions. */
function simulationSource() {
  return `
    const sim = simGame;
    simGame = (day, home, away, playoffs, config) =>
      sim(day, home, away, playoffs, {...config, pitchRecords: false});

    DEMO.on = false;
    newGame(0, {real: true});
    const refused = resignGM();
    if (refused || !G.unemp) throw Error(refused || 'Could not enter spectator mode');

    const retired = new Map();
    const markets = new Map();
    const finance = new Map();
    const firstSeen = new Map();   // player id -> {y, age, pot, ovr} when first on a club
    const safe = (fn, fallback = null) => { try { const v = fn(); return v === undefined ? fallback : v; } catch (e) { return fallback; } };
    const record = retireRecord;
    retireRecord = player => {
      const seasonsPlayed = safe(() => careerOf(player).seasons.size, 0);
      const row = record(player);
      if (!retired.has(G.year)) retired.set(G.year, new Map());
      retired.get(G.year).set(player.id, {
        id: player.id, name: player.name, age: player.age, isP: !!player.isP, foreign: !!player.foreign,
        careerWar: row.warExact, seasons: seasonsPlayed, played: seasonsPlayed > 0 || !!player.hist?.some(entry => entry.lvl === '1군' && careerPlayed(entry)),
      });
      return row;
    };

    // AI development spending (99d_ai_development) is not in spendLog; tally it by game year and kind.
    const devSpend = new Map();
    const devRecord = aiDevRecord;
    aiDevRecord = (t, k, c, extra) => {
      const key = G.year + ':' + (t && t.id);
      const row = devSpend.get(key) || {};
      row[k] = (row[k] || 0) + (Number(c) || 0);
      devSpend.set(key, row);
      return devRecord(t, k, c, extra);
    };

    const takeMarket = () => {
      const fa = G.fa;
      if (!fa) return;
      if (!markets.has(fa.y0)) markets.set(fa.y0, { entrants: new Set(), signed: new Map(), closed: false });
      const market = markets.get(fa.y0);
      for (const id of fa.pool) market.entrants.add(id);
      for (const row of fa.results || []) {
        market.entrants.add(row.id);
        market.signed.set(row.id, { annual: row.annual || 0, years: row.years || 0, kind: row.kind || '', moved: row.from !== row.to, grade: row.grade || '' });
      }
      market.closed ||= fa.closed;
    };

    const markSeen = year => {
      for (const p of Object.values(G.players)) {
        if (p.team == null || firstSeen.has(p.id) || p.foreign) continue;
        firstSeen.set(p.id, { y: year, age: p.age, pot: p.pot, ovr: ovr(p) });
      }
    };
    markSeen(G.year);

    const rate = (a, b) => b > 0 ? a / b : null;
    function leagueStats(year) {
      const B = { pa: 0, ab: 0, h: 0, hr: 0, so: 0, bb: 0, hbp: 0, sf: 0 };
      const P = { outs: 0, er: 0, bf: 0, so: 0, bb: 0, hr: 0 };
      for (const p of Object.values(G.players)) for (const h of p.hist || []) {
        if (h.y !== year || h.lvl !== '1군') continue;
        if (h.pa != null) for (const k in B) B[k] += h[k] || 0;
        if (h.outs != null) for (const k in P) P[k] += h[k] || 0;
      }
      return { pa: B.pa, k: rate(B.so, B.pa), bb: rate(B.bb, B.pa), hr: rate(B.hr, B.pa),
        avg: rate(B.h, B.ab), babip: rate(B.h - B.hr, B.ab - B.so - B.hr + B.sf),
        era: rate(P.er * 27, P.outs), pk: rate(P.so, P.bf), pbb: rate(P.bb, P.bf) };
    }

    function ratings(year) {
      const act = Object.values(G.players).filter(p => p.team != null && (p.joinY == null || p.joinY <= year));
      const top = (list, n) => list.map(ovr).sort((a, b) => b - a).slice(0, n);
      const mean = list => list.length ? sum(list) / list.length : null;
      const clubTop = G.teams.map(t => {
        const mine = act.filter(p => p.team === t.id && !p.foreign);
        return [mean(top(mine.filter(p => !p.isP), 13)), mean(top(mine.filter(p => p.isP), 13))];
      });
      const dom = act.filter(p => !p.foreign);
      const potOf = list => mean(list.map(p => p.pot).filter(Number.isFinite));
      const draftees = Object.values(G.players).filter(p => !p.foreign && p.draft && p.draft.y === year);
      // Prospect realisation: domestic players first seen at age <= 22, now aged 27-29.
      const cohort = dom.filter(p => p.age >= 27 && p.age <= 29).map(p => ({ p, s: firstSeen.get(p.id) }))
        .filter(x => x.s && x.s.age <= 22 && Number.isFinite(x.s.pot));
      return {
        top10: mean(top(dom, 10)), top50: mean(top(dom, 50)),
        clubBat13: mean(clubTop.map(x => x[0]).filter(Number.isFinite)),
        clubPit13: mean(clubTop.map(x => x[1]).filter(Number.isFinite)),
        foreignTop: mean(top(act.filter(p => p.foreign), 20)),
        draftN: draftees.length, draftPot: potOf(draftees), draftTop5Pot: mean(draftees.map(p => p.pot).sort((a, b) => b - a).slice(0, 5)),
        u23Pot: potOf(dom.filter(p => p.age <= 23)),
        prospectN: cohort.length,
        prospectPot0: mean(cohort.map(x => x.s.pot)),
        prospectOvr: mean(cohort.map(x => ovr(x.p))),
        prospectReal: mean(cohort.map(x => ovr(x.p) / x.s.pot)),
        prospectHit: cohort.length ? cohort.filter(x => ovr(x.p) >= x.s.pot - 3).length / cohort.length : null,
      };
    }

    const salaries = players => players.map(player => player.sal).sort((a, b) => b - a);
    const offseasonRun = offseason;
    let seasonT0 = Date.now();
    offseason = () => {
      const year = G.year;
      const cap = capOf(year);
      const hrow = (G.history || []).find(h => h.y === year) || {};
      const att = (G.sea && G.sea.att) || {};
      const teams = G.teams.map(team => {
        const players = playersOf(team.id).filter(player => player.joinY == null || player.joinY <= year);
        const pay = capPay(team.id);
        const values = salaries(players);
        if (!(cap > 0) || ![pay, team.cash, ...values].every(Number.isFinite)) throw Error('Invalid payroll or cash for ' + team.id + ' in ' + year);
        const fin = (hrow.fins || {})[team.id] || {};
        const A = att[team.id] || {};
        let injN = 0, injDays = 0, inj1 = 0;
        for (const p of Object.values(G.players)) for (const I of p.injHist || []) {
          if (I.y !== year || I.t !== team.id) continue;
          injN++; injDays += I.days || 0; if (!I.farm) inj1++;
        }
        const win = (hrow.order || []).find(o => o.tid === team.id);
        return { id: team.id, name: tname(team.id), cap, capPayroll: pay, capRatio: pay / cap,
          cash: team.cash, top40Salary: sum(values.slice(0, starCount)), payroll: sum(values),
          plan: safe(() => planOf(team)), owner: team.owner, trust: team.trust, pop: team.pop,
          spend: null,
          fin: { inc: safe(() => sum(fin.inc.map(x => x[1]))), exp: safe(() => sum(fin.exp.map(x => x[1]))), net: fin.net ?? null,
            support: fin.support ?? null, ownRev: fin.ownRev ?? null, back: fin.back ?? null },
          att: { games: A.n || 0, avg: A.n ? A.sum / A.n : null, occ: A.cap ? A.sum / A.cap : null },
          inj: { n: injN, days: injDays, first: inj1 },
          wpct: win ? win.w / Math.max(1, win.w + win.l) : null,
        };
      });
      const league = Object.values(G.players).filter(player => player.team != null
        && (player.joinY == null || player.joinY <= year));
      const t1 = Date.now();
      let saveBytes = null;
      try { const keep = G.amBootMs; G.amBootMs = 0; saveBytes = JSON.stringify(G).length; G.amBootMs = keep; } catch (e) {}
      finance.set(year, { day: dstr(G.day), cap, eco: safe(() => ecoIdx(year)), teams, top40Salary: sum(salaries(league).slice(0, starCount)),
        players: league.length, foreign: league.filter(p => p.foreign).length, archived: safe(() => (G.arch || []).length ?? Object.keys(G.arch).length),
        stats: leagueStats(year), ratings: ratings(year), saveBytes, stringifyMs: Date.now() - t1,
        simMs: t1 - seasonT0 });
      const result = offseasonRun();
      takeMarket();
      return result;
    };

    function finish(year) {
      const snapshot = finance.get(year);
      if (!snapshot) throw Error('Missing financial settlement for ' + year);
      const departures = [...(retired.get(year)?.values() || [])];
      const candidates = new Map(departures.filter(player => player.played).map(player => [player.id, player]));
      for (const player of Object.values(G.players)) {
        if (player.team == null || candidates.has(player.id)) continue;
        const career = careerOf(player);
        if (career.seasons.size) candidates.set(player.id, { id: player.id, careerWar: career.war });
      }
      const stars = new Set([...candidates.values()].sort((a, b) => b.careerWar - a.careerWar || a.id - b.id)
        .slice(0, starCount).map(player => player.id));
      const histogram = players => {
        const counts = {};
        for (const player of players) counts[player.age] = (counts[player.age] || 0) + 1;
        return counts;
      };
      for (const t of snapshot.teams) {
        const team = G.teams.find(x => x.id === t.id);
        const spend = ((team && team.spendLog) || []).filter(L => L.y === year);
        const sp = k => sum(spend.map(L => L[k] || 0));
        t.spend = { n: spend.length, ex: sp('ex'), fac: sp('fac'), stad: sp('stad'), st: sp('st'), fan: sp('fan'), ops: sp('ops') };
        t.cashWinter = team ? team.cash : null;
        t.dev = devSpend.get(year + ':' + t.id) || {};
        t.devSum = sum(Object.values(t.dev));
      }
      const domestic = departures.filter(player => !player.foreign);
      const starRetirements = departures.filter(player => stars.has(player.id));
      return {
        year, ...snapshot,
        retirements: departures.length, retirementAgeHistogram: histogram(departures),
        domesticRetirementAgeHistogram: histogram(domestic),
        playedRetirementAgeHistogram: histogram(domestic.filter(player => player.played)),
        starRetirementAgeHistogram: histogram(starRetirements),
        starRetirements: starRetirements.map(({played, ...player}) => player),
      };
    }

    const initialYear = G.year;
    log('Starting ' + initialYear + ' as spectator');
    let unchanged = 0, published = 0;
    const pending = new Map();
    while (published < seasons) {
      const year = G.year, day = G.day;
      advance('day');
      takeMarket();
      if (!G.unemp) throw Error('Spectator gained a team on ' + dstr(G.day));
      if (G.day < day) throw Error('Calendar moved backwards');
      const date = dobj(G.day);
      if (date.y > G.year && date.m >= 3) throw Error('Season did not settle before ' + dstr(G.day));
      unchanged = day === G.day ? unchanged + 1 : 0;
      if (unchanged >= 5) throw Error('Calendar stalled on ' + dstr(day) + ': ' + (blocker() || 'unknown'));
      if (G.year !== year) { if (year < initialYear + seasons) pending.set(year, finish(year)); markSeen(G.year); }
      if (finance.has(year) && !finance.get(year).reset) { finance.get(year).reset = true; seasonT0 = Date.now(); }
      for (const [season, snapshot] of pending) {
        const market = markets.get(season);
        if (market?.closed) {
          const deals = [...market.signed.values()];
          const annual = deals.map(d => d.annual).sort((a, b) => b - a);
          onSeason({...snapshot, reset: undefined, fa: { players: market.entrants.size, contracts: market.signed.size,
            moved: deals.filter(d => d.moved).length, annualSum: sum(annual), annualMax: annual[0] || 0,
            annualTop5: annual.length ? sum(annual.slice(0, 5)) / Math.min(5, annual.length) : 0,
            years: deals.length ? sum(deals.map(d => d.years)) / deals.length : null,
            big: deals.filter(d => d.annual >= 1000 * (snapshot.eco || 1)).length }});
          pending.delete(season);
          published++;
        } else if (G.year > season + 1 || (G.year === season + 1 && G.day > KD(3, 1))) {
          throw Error('FA market did not close for ' + season);
        }
      }
    }
  `;
}

/* ---------- aggregation ---------- */
const mean = values => { const v = values.filter(Number.isFinite); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const median = values => { const v = values.filter(Number.isFinite).sort((a, b) => a - b); return v.length ? (v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : null; };
function stats(values) {
  const v = values.filter(Number.isFinite);
  if (!v.length) return null;
  return { mean: mean(v), min: Math.min(...v), max: Math.max(...v) };
}
function ages(histogram) {
  return Object.entries(histogram || {}).flatMap(([age, count]) => Array(count).fill(Number(age)));
}

/* One number per (seed, season) for each tracked metric; summary = mean across seeds. */
const METRICS = [
  // key, Korean label, extractor(row), digits, drift rule {abs | rel}, why
  ['retireAge', '은퇴 나이(국내·1군 경력)', r => mean(ages(r.playedRetirementAgeHistogram)), 1, { abs: 1.5 }, '실제 리그 은퇴 평균은 해마다 ±0.5세 안쪽으로 움직인다. 1.5세는 구조적 변화'],
  ['retireAgeAll', '은퇴 나이(국내 전체)', r => mean(ages(r.domesticRetirementAgeHistogram)), 1, { abs: 1.5 }, '1.5세'],
  ['retire35', '35세 이상 은퇴 비율(%)', r => { const a = ages(r.playedRetirementAgeHistogram); return a.length ? 100 * a.filter(x => x >= 35).length / a.length : null; }, 0, { abs: 15 }, '노장 은퇴 비중. 15%p'],
  ['starRetireAge', '스타 은퇴 나이', r => mean(ages(r.starRetirementAgeHistogram)), 1, { abs: 2.0 }, '표본(해마다 2~6명)이 작아 2세'],
  ['retirements', '은퇴자 수', r => r.retirements, 0, { rel: 0.3 }, '명단 순환량. 30% 넘게 변하면 로스터 규모가 변한다'],
  ['faPlayers', 'FA 등록', r => r.fa.players, 1, { rel: 0.3 }, '자격 취득 흐름. 30%'],
  ['faContracts', 'FA 계약', r => r.fa.contracts, 1, { rel: 0.3 }, '30%'],
  ['faTop5', 'FA 상위5 연봉(억/물가)', r => r.fa.annualTop5 / 100 / (r.eco || 1), 1, { rel: 0.3 }, '물가 보정 상위 계약 규모. 30%'],
  ['faSum', 'FA 연봉 총액(억/물가)', r => r.fa.annualSum / 100 / (r.eco || 1), 0, { rel: 0.35 }, '시장 전체 지출. 35%'],
  ['capRatio', '연봉/상한 중앙값(%)', r => 100 * median(r.teams.map(t => t.capRatio)), 1, { abs: 10 }, '상한 대비 10%p'],
  ['lowPay', '상한 70% 미만 구단 비율(%)', r => 100 * r.teams.filter(t => t.capRatio < CAP_THRESHOLD).length / r.teams.length, 0, { abs: 20, max: 30 }, '10구단 중 2개 이상 변화 또는 30% 초과'],
  ['cash', '구단 현금 중앙값(억/물가)', r => median(r.teams.map(t => t.cash)) / 100 / (r.eco || 1), 0, { rel: 0.5, absMin: 30 }, '현금 축적은 지출 부족 신호. 50%이면서 30억 이상'],
  ['cashMax', '구단 현금 최대(억/물가)', r => Math.max(...r.teams.map(t => t.cash)) / 100 / (r.eco || 1), 0, { rel: 0.5, absMin: 50 }, '한 구단에만 쌓이는 경우'],
  ['aiSpend', 'AI 투자 지출/구단(억/물가)', r => mean(r.teams.map(t => t.spend.fac + t.spend.stad + t.spend.fan + t.spend.ops)) / 100 / (r.eco || 1), 1, { rel: 0.4, absMin: 5 }, 'aiSpend(시설·구장·팬·운영). 40%'],
  ['aiDev', 'AI 육성 투자/구단(억/물가)', r => mean(r.teams.map(t => t.devSum)) / 100 / (r.eco || 1), 1, { rel: 0.4, absMin: 5 }, 'aiDev*(아카데미·시설·육성 코치·유망주 계약). 40%'],
  ['aiSpendZero', '투자 0 구단 비율(%)', r => 100 * r.teams.filter(t => !(t.spend.fac + t.spend.stad + t.spend.fan + t.spend.ops + (t.devSum || 0))).length / r.teams.length, 0, { abs: 25 }, '25%p'],
  ['payroll', '총연봉/구단(억/물가)', r => mean(r.teams.map(t => t.payroll)) / 100 / (r.eco || 1), 0, { rel: 0.25 }, '25%'],
  ['opNet', '모기업 지원 전 손익 중앙값(억/물가)', r => median(r.teams.map(t => t.fin.net - (t.fin.support || 0))) / 100 / (r.eco || 1), 1, { abs: 30 }, '자체 수익성. 순이익은 지원으로 0 근처에 맞춰져 지원 전 값을 본다. 30억'],
  ['support', '모기업 지원/구단(억/물가)', r => mean(r.teams.map(t => t.fin.support)) / 100 / (r.eco || 1), 1, { rel: 0.4, absMin: 10 }, '40%'],
  ['k', '리그 K%', r => 100 * r.stats.k, 1, { abs: 2.0 }, '실제 KBO 연간 변동 0.5~1%p. 2%p는 구조적'],
  ['bb', '리그 BB%', r => 100 * r.stats.bb, 1, { abs: 1.0 }, '1%p'],
  ['hr', '리그 HR%', r => 100 * r.stats.hr, 2, { abs: 0.6 }, 'KBO 시대 간 2.0~2.8% 범위. 0.6%p'],
  ['babip', '리그 BABIP', r => r.stats.babip, 3, { abs: 0.015 }, '.015'],
  ['avg', '리그 타율', r => r.stats.avg, 3, { abs: 0.015 }, '.015'],
  ['era', '리그 ERA', r => r.stats.era, 2, { abs: 0.5 }, '0.5'],
  ['top10', '국내 상위10 능력', r => r.ratings.top10, 1, { abs: 3 }, '능력 인플레이션/디플레이션. 3점'],
  ['bat13', '구단 상위13 타자 능력', r => r.ratings.clubBat13, 1, { abs: 2.5 }, '2.5점'],
  ['pit13', '구단 상위13 투수 능력', r => r.ratings.clubPit13, 1, { abs: 2.5 }, '2.5점'],
  ['draftPot', '신인 평균 잠재', r => r.ratings.draftPot, 1, { abs: 2.5 }, '2.5점'],
  ['prospectReal', '유망주 실현율(27~29세 능력/첫 잠재)', r => r.ratings.prospectN >= 15 ? 100 * r.ratings.prospectReal : null, 1, { abs: 5 }, '5%p (표본 15명 이상만)'],
  ['prospectHit', '잠재-3 도달 비율(%)', r => r.ratings.prospectN >= 15 ? 100 * r.ratings.prospectHit : null, 0, { abs: 12 }, '12%p'],
  ['inj', '부상/구단(건)', r => mean(r.teams.map(t => t.inj.n)), 1, { rel: 0.25 }, '25%'],
  ['injDays', '부상 일수/구단', r => mean(r.teams.map(t => t.inj.days)), 0, { rel: 0.25 }, '25%'],
  ['att', '평균 관중', r => mean(r.teams.map(t => t.att.avg)), 0, { rel: 0.15 }, '15%'],
  ['occ', '좌석 점유율(%)', r => 100 * mean(r.teams.map(t => t.att.occ)), 1, { abs: 10 }, '10%p'],
  ['pop', '구단 인기(pop)', r => mean(r.teams.map(t => t.pop)), 3, { abs: 0.1 }, '범위 0.7~1.45 중 0.1'],
  ['popSpread', '인기 최대-최소', r => Math.max(...r.teams.map(t => t.pop)) - Math.min(...r.teams.map(t => t.pop)), 3, { abs: 0.15 }, '양극화'],
  ['players', '소속 선수 수', r => r.players, 0, { rel: 0.1 }, '10%'],
  ['clubs', '구단 수', r => r.teams.length, 0, { abs: 0.5 }, '확장'],
  ['saveMB', '세이브 크기(MB)', r => r.saveBytes / 1e6, 1, { rel: 1.0, slopeMax: 1.0 }, '시즌당 1MB 이상 증가'],
  ['simS', '시즌 시뮬 시간(초)', r => r.simMs / 1000, 0, { rel: 0.5 }, '50%'],
];

function summaries(runs) {
  const byYear = new Map();
  for (const run of runs) for (const row of run.seasons) {
    if (!byYear.has(row.year)) byYear.set(row.year, []);
    byYear.get(row.year).push(row);
  }
  return [...byYear].sort(([a], [b]) => a - b).map(([year, rows]) => {
    const out = { year, worlds: rows.length };
    for (const [key, , fn] of METRICS) out[key] = stats(rows.map(row => { try { return fn(row); } catch (e) { return null; } }));
    return out;
  });
}

function slope(points) {
  const p = points.filter(([, y]) => Number.isFinite(y));
  if (p.length < 3) return null;
  const mx = mean(p.map(x => x[0])), my = mean(p.map(x => x[1]));
  const sxx = p.reduce((a, [x]) => a + (x - mx) ** 2, 0);
  return sxx ? p.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0) / sxx : null;
}

/* Baseline = first 3 seasons that have a value, end = last 3. Flag when the change passes the rule. */
function drifts(summary) {
  const out = [];
  for (const [key, label, , digits, rule, why] of METRICS) {
    const series = summary.map(row => [row.year, row[key]?.mean]).filter(([, v]) => Number.isFinite(v));
    if (series.length < 4) continue;
    const n = Math.min(3, Math.floor(series.length / 2));
    const base = mean(series.slice(0, n).map(x => x[1])), end = mean(series.slice(-n).map(x => x[1]));
    const delta = end - base, rel = base ? delta / Math.abs(base) : null, sl = slope(series);
    let flag = false;
    if (rule.abs != null && Math.abs(delta) >= rule.abs) flag = true;
    if (rule.rel != null && rel != null && Math.abs(rel) >= rule.rel && (rule.absMin == null || Math.abs(delta) >= rule.absMin)) flag = true;
    if (rule.max != null && end >= rule.max) flag = true;
    if (rule.slopeMax != null && sl != null && sl >= rule.slopeMax) flag = true;
    out.push({ key, label, base, end, delta, rel, slope: sl, flag, digits, rule, why,
      from: series[0][0], to: series.at(-1)[0] });
  }
  return out;
}

function clubTable(runs) {
  const byClub = new Map();
  for (const run of runs) {
    const n = run.seasons.length, k = Math.min(3, Math.floor(n / 2)) || 1;
    run.seasons.forEach((row, i) => {
      const part = i < k ? 'a' : i >= n - k ? 'b' : null;
      if (!part) return;
      for (const t of row.teams) {
        if (!byClub.has(t.name)) byClub.set(t.name, { a: [], b: [] });
        byClub.get(t.name)[part].push({ ...t, eco: row.eco || 1 });
      }
    });
  }
  return [...byClub].map(([name, { a, b }]) => {
    const f = (list, fn) => mean(list.map(fn));
    const pick = list => ({
      cap: f(list, t => 100 * t.capRatio), cash: f(list, t => t.cash / 100 / t.eco),
      spend: f(list, t => (t.spend.fac + t.spend.stad + t.spend.fan + t.spend.ops + (t.devSum || 0)) / 100 / t.eco),
      inj: f(list, t => t.inj.n), att: f(list, t => t.att.avg), pop: f(list, t => t.pop), wpct: f(list, t => t.wpct),
    });
    return { name, a: pick(a), b: pick(b), n: [a.length, b.length] };
  });
}

function fmt(v, d) { return Number.isFinite(v) ? v.toFixed(d) : '—'; }

function markdown(report) {
  const head = [
    '# 장기 밸런스 측정 (관전 리그)',
    '',
    '- 시드 ' + report.seeds.join(', ') + ' · 시드당 ' + report.seasons + '시즌 · ' + (report.complete ? '완료' : '진행 중'),
    '- 첫 경기 전 사임하고 모든 구단을 AI에 맡겼습니다. 값은 시즌 결산 직후(스토브리그 직전) 기준이며 시드 평균입니다.',
    '- 금액은 억 원, "/물가"는 경제 지수(ecoIdx)로 나눈 값입니다. AI 투자 지출은 aiSpend 기록(시설·구장·팬 행사·운영 수단)의 연간 합입니다.',
    '- 리그 타격 지표는 1군 타자 기록 합계(K%·BB%·HR%는 타석 대비, BABIP=(H-HR)/(AB-K-HR+SF)), ERA는 1군 투수 기록 합계입니다.',
    '- 유망주 실현율: 처음 소속될 때 22세 이하였던 국내 선수가 27~29세일 때 능력 / 첫 잠재. 첫 해 세계의 유망주도 포함합니다.',
    '- 은퇴 나이는 1군 출장 경력이 있는 국내 선수 기준입니다. 스타는 통산 1군 WAR 상위 ' + report.starCount + '명입니다.',
    '',
  ];
  const years = report.summary;
  const groups = [
    ['선수 순환·FA', ['retirements', 'retireAge', 'retireAgeAll', 'retire35', 'starRetireAge', 'faPlayers', 'faContracts', 'faTop5', 'faSum', 'players']],
    ['연봉·재정', ['capRatio', 'lowPay', 'payroll', 'cash', 'cashMax', 'opNet', 'support', 'aiSpend', 'aiDev', 'aiSpendZero']],
    ['경기 지표', ['k', 'bb', 'hr', 'avg', 'babip', 'era']],
    ['능력·육성', ['top10', 'bat13', 'pit13', 'draftPot', 'prospectReal', 'prospectHit']],
    ['부상·관중·인기', ['inj', 'injDays', 'att', 'occ', 'pop', 'popSpread']],
    ['규모·성능', ['clubs', 'saveMB', 'simS']],
  ];
  const meta = Object.fromEntries(METRICS.map(m => [m[0], m]));
  const tables = groups.flatMap(([title, keys]) => [
    '## ' + title, '',
    '| 시즌 | ' + keys.map(k => meta[k][1]).join(' | ') + ' |',
    '|---|' + keys.map(() => '---:').join('|') + '|',
    ...years.map(row => '| ' + row.year + ' | ' + keys.map(k => fmt(row[k]?.mean, meta[k][3])).join(' | ') + ' |'),
    '',
  ]);
  const D = report.drifts || [];
  const flags = [
    '## 자동 드리프트 판정', '',
    '처음 3시즌 평균(기준)과 마지막 3시즌 평균(끝)을 비교합니다. 기울기는 시즌당 변화(선형 회귀)입니다.', '',
    '| 지표 | 기준 | 끝 | 변화 | 기울기/시즌 | 판정 | 기준선 근거 |', '|---|---:|---:|---:|---:|---|---|',
    ...D.sort((a, b) => b.flag - a.flag).map(d => '| ' + d.label + ' | ' + fmt(d.base, d.digits) + ' | ' + fmt(d.end, d.digits) + ' | '
      + (d.delta >= 0 ? '+' : '') + fmt(d.delta, d.digits) + (d.rel != null ? ' (' + (d.rel >= 0 ? '+' : '') + (100 * d.rel).toFixed(0) + '%)' : '')
      + ' | ' + fmt(d.slope, d.digits + 1) + ' | ' + (d.flag ? '**DRIFT**' : 'ok') + ' | ' + d.why + ' |'),
    '',
  ];
  const clubs = report.clubs || [];
  const ct = [
    '## 구단별 (처음 3시즌 → 마지막 3시즌, 시드 평균)', '',
    '| 구단 | 승률 | 연봉/상한 % | 현금 억/물가 | AI 투자+육성 억/물가 | 부상 건 | 평균 관중 | 인기 |', '|---|---|---|---|---|---|---|---|',
    ...clubs.map(c => '| ' + c.name + ' | ' + ['wpct', 'cap', 'cash', 'spend', 'inj', 'att', 'pop'].map(k => {
      const d = k === 'wpct' || k === 'pop' ? 3 : 0; return fmt(c.a[k], d) + ' → ' + fmt(c.b[k], d);
    }).join(' | ') + ' |'),
    '',
  ];
  return [...head, ...flags, ...tables, ...ct].join('\n');
}

/* ---------- processes ---------- */
function runWorker(seed, seasons) {
  const { build } = require('./build.cjs');
  const { engine, core } = build({ write: false, embedded3d: false });
  const run = new Function('Math', 'seasons', 'starCount', 'onSeason', 'log', engine + simulationSource());
  const seededRandom = new Function(core + '\nreturn FrontOfficeCore.createSeededRandom;')();
  const math = Object.create(Math);
  // Use the same deterministic generator as the game and leave process-wide Math alone.
  math.random = seededRandom(seed);
  const send = message => process.send ? process.send(message) : console.log(JSON.stringify(message));
  run(math, seasons, STAR_COUNT, row => send({ type: 'season', seed, row }), message => send({ type: 'log', seed, message }));
  send({ type: 'done', seed });
}

function main() {
  const config = options();
  if (!config) return;
  const { seeds, seasons, label, jobs, worker } = config;
  if (worker != null) { runWorker(Number(worker), seasons); return; }
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', dateStyle: 'short' }).format(new Date());
  const outDir = path.resolve(__dirname, '../artifacts/balance');
  const base = path.join(outDir, day + (label ? '-' + label : ''));
  fs.mkdirSync(outDir, { recursive: true });
  const report = { date: day, seeds, seasons, complete: false, moneyUnit: 'million KRW',
    starCount: STAR_COUNT, thresholds: { capRatioBelow: CAP_THRESHOLD, cashAtLeast: CASH_THRESHOLD },
    runs: seeds.map(seed => ({ seed, seasons: [], error: null })), summary: [], drifts: [], clubs: [] };
  function save() {
    report.summary = summaries(report.runs);
    report.drifts = drifts(report.summary);
    report.clubs = clubTable(report.runs);
    for (const [ext, body] of [['json', JSON.stringify(report, null, 1) + '\n'], ['md', markdown(report)]]) {
      const file = base + '.' + ext;
      const temp = file + '.' + process.pid + '.tmp';
      fs.writeFileSync(temp, body);
      fs.renameSync(temp, file);
    }
  }
  const t0 = Date.now();
  const queue = [...seeds];
  let active = 0;
  const startNext = () => {
    if (!queue.length) { if (!active) finish(); return; }
    const seed = queue.shift();
    active++;
    const child = fork(__filename, ['--worker', String(seed), '--seasons', String(seasons)], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
    const out = report.runs.find(r => r.seed === seed);
    child.on('message', msg => {
      if (msg.type === 'season') {
        out.seasons.push(msg.row); save();
        console.log('Seed %d: season %d (%d/%d) sim %ss save %sMB [%ss elapsed]', seed, msg.row.year, out.seasons.length, seasons,
          (msg.row.simMs / 1000).toFixed(0), (msg.row.saveBytes / 1e6).toFixed(1), ((Date.now() - t0) / 1000).toFixed(0));
      } else if (msg.type === 'log') console.log('Seed %d: %s', seed, msg.message);
    });
    child.on('exit', code => {
      if (code) { out.error = 'exit ' + code; process.exitCode = 1; console.error('Seed %d failed (exit %d)', seed, code); }
      active--; startNext();
    });
  };
  function finish() {
    report.complete = report.runs.every(r => !r.error && r.seasons.length === seasons);
    save();
    console.log(fs.readFileSync(base + '.md', 'utf8'));
    console.log(base + '.json');
    console.log(base + '.md');
  }
  for (let i = 0; i < jobs; i++) startNext();
}

try { main(); } catch (error) {
  console.error(error.stack);
  process.exitCode = 1;
}
