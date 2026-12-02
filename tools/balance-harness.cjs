'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { build } = require('./build.cjs');

const STAR_COUNT = 40;
const CASH_THRESHOLD = 10000;
const CAP_THRESHOLD = 0.7;

function options() {
  const { values } = parseArgs({ options: {
    seeds: { type: 'string', default: '1,2,3' },
    seasons: { type: 'string', default: '20' },
    label: { type: 'string', default: '' },
    help: { type: 'boolean' },
  } });
  if (values.help) {
    console.log('node tools/balance-harness.cjs [--seeds 1,2,3] [--seasons 20] [--label smoke]');
    return null;
  }
  const seeds = values.seeds.split(',').map(seed => seed.trim());
  const seasons = Number(values.seasons);
  if (seeds.some(seed => !/^\d+$/.test(seed) || Number(seed) > 0xffffffff)
      || new Set(seeds.map(Number)).size !== seeds.length) {
    throw Error('--seeds requires distinct unsigned 32-bit integers separated by commas');
  }
  if (!Number.isSafeInteger(seasons) || seasons < 1) throw Error('--seasons requires a positive integer');
  if (values.label && !/^[a-z0-9-]+$/i.test(values.label)) throw Error('--label accepts letters, digits and hyphens');
  return { seeds: seeds.map(Number), seasons, label: values.label };
}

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
    const record = retireRecord;
    retireRecord = player => {
      const row = record(player);
      if (!retired.has(G.year)) retired.set(G.year, new Map());
      retired.get(G.year).set(player.id, {
        id: player.id, name: player.name, age: player.age,
        careerWar: row.warExact, played: !!player.hist?.some(entry => entry.lvl === '1군' && careerPlayed(entry)),
      });
      return row;
    };

    const takeMarket = () => {
      const fa = G.fa;
      if (!fa) return;
      if (!markets.has(fa.y0)) markets.set(fa.y0, { entrants: new Set(), signed: new Set(), closed: false });
      const market = markets.get(fa.y0);
      for (const id of fa.pool) market.entrants.add(id);
      for (const row of fa.results) {
        market.entrants.add(row.id);
        market.signed.add(row.id);
      }
      market.closed ||= fa.closed;
    };

    const salaries = players => players.map(player => player.sal).sort((a, b) => b - a);
    const offseasonRun = offseason;
    offseason = () => {
      const year = G.year;
      const cap = capOf(year);
      const teams = G.teams.map(team => {
        const players = playersOf(team.id).filter(player => player.joinY == null || player.joinY <= year);
        const pay = capPay(team.id);
        const values = salaries(players);
        if (!(cap > 0) || ![pay, team.cash, ...values].every(Number.isFinite)) throw Error('Invalid payroll or cash for ' + team.id + ' in ' + year);
        return { id: team.id, name: tname(team.id), cap, capPayroll: pay, capRatio: pay / cap,
          cash: team.cash, top40Salary: sum(values.slice(0, starCount)) };
      });
      const league = Object.values(G.players).filter(player => player.team != null
        && (player.joinY == null || player.joinY <= year));
      finance.set(year, { day: dstr(G.day), teams, top40Salary: sum(salaries(league).slice(0, starCount)) });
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
      const starRetirements = departures.filter(player => stars.has(player.id));
      return {
        year, ...snapshot,
        retirements: departures.length, retirementAgeHistogram: histogram(departures),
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
      if (G.year !== year && year < initialYear + seasons) pending.set(year, finish(year));
      for (const [season, snapshot] of pending) {
        const market = markets.get(season);
        if (market?.closed) {
          onSeason({...snapshot, fa: { players: market.entrants.size, contracts: market.signed.size }});
          pending.delete(season);
          published++;
        } else if (G.year > season + 1 || (G.year === season + 1 && G.day > KD(3, 1))) {
          throw Error('FA market did not close for ' + season);
        }
      }
    }
  `;
}

function stats(values) {
  if (!values.length) return null;
  return { mean: values.reduce((sum, value) => sum + value, 0) / values.length,
    min: Math.min(...values), max: Math.max(...values) };
}

function ages(histogram) {
  return Object.entries(histogram).flatMap(([age, count]) => Array(count).fill(Number(age)));
}

function summaries(runs) {
  const byYear = new Map();
  for (const run of runs) for (const row of run.seasons) {
    if (!byYear.has(row.year)) byYear.set(row.year, []);
    byYear.get(row.year).push(row);
  }
  return [...byYear].sort(([a], [b]) => a - b).map(([year, rows]) => {
    const teams = rows.flatMap(row => row.teams);
    return { year, worlds: rows.length,
      retirements: stats(rows.map(row => row.retirements)),
      retirementAge: stats(rows.flatMap(row => ages(row.retirementAgeHistogram))),
      starRetirementAge: stats(rows.flatMap(row => ages(row.starRetirementAgeHistogram))),
      faPlayers: stats(rows.map(row => row.fa.players)),
      faContracts: stats(rows.map(row => row.fa.contracts)),
      capRatio: stats(teams.map(team => team.capRatio)),
      cash: stats(teams.map(team => team.cash)),
      top40Salary: stats(rows.map(row => row.top40Salary)),
      teamTop40Salary: stats(teams.map(team => team.top40Salary)),
      lowPayrollClubs: teams.filter(team => team.capRatio < CAP_THRESHOLD).length,
      highCashClubs: teams.filter(team => team.cash >= CASH_THRESHOLD).length,
      clubSamples: teams.length,
    };
  });
}

function markdown(report) {
  const column = (value, scale = 1) => value
    ? [value.mean, value.min, value.max].map(number => (number * scale).toFixed(1)).join(' / ')
    : '—';
  const rows = report.summary.map(row => [
    row.year, row.worlds, column(row.retirements), column(row.retirementAge), column(row.starRetirementAge),
    column(row.faPlayers), column(row.faContracts), column(row.capRatio, 100), column(row.cash, 0.01),
    column(row.top40Salary, 0.01), column(row.teamTop40Salary, 0.01),
    row.lowPayrollClubs + '/' + row.clubSamples, row.highCashClubs + '/' + row.clubSamples,
  ].join(' | '));
  return [
    '# 장기 밸런스 측정',
    '',
    '- 시드 ' + report.seeds.join(', ') + ' · 시드당 ' + report.seasons + '시즌 · ' + (report.complete ? '완료' : '진행 중'),
    '- 기존 구단 세계에서 첫 경기 전 사임하고 모든 구단을 AI에 맡겼습니다.',
    '- 연봉과 현금은 시즌 결산 직후, 스토브리그 시작 직전 값입니다. 상한 비율은 국내 선수 상한 산입액을 리그 기본 상한으로 나눈 값입니다. 연봉 상위 40명 합계는 소속 선수의 계약상 연봉으로 외국인을 포함합니다.',
    '- FA는 해당 겨울 시장이 다음 해 닫힐 때까지의 고유 등록 선수와 계약 선수 수입니다. 은퇴는 해당 게임 연도에 기록된 은퇴입니다.',
    '- 스타는 해당 연도 은퇴자와 연도 마감 시 소속 선수를 합한 통산 1군 WAR 상위 40명입니다. 추정 경력 WAR는 제외했습니다.',
    '- 각 칸은 평균 / 최소 / 최대입니다. 구단 지표는 구단·시드 관측치 전체를 묶었습니다. 두 이상 징후는 해당 시즌의 구단·시드 관측 건수입니다.',
    '',
    '| 시즌 | 시드 수 | 은퇴자 수 | 은퇴 나이 | 스타 은퇴 나이 | FA 등록 | FA 계약 | 연봉/상한 (%) | 보유 현금 (억) | 리그 연봉 상위 40명 (억) | 구단별 연봉 상위 40명 (억) | 상한 70% 미만 | 현금 100억 이상 |',
    '|---|---:|---|---|---|---|---|---|---|---|---|---:|---:|',
    ...rows.map(row => '| ' + row + ' |'),
    '',
  ].join('\n');
}

function main() {
  const config = options();
  if (!config) return;
  const { seeds, seasons, label } = config;
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', dateStyle: 'short' }).format(new Date());
  const outDir = path.resolve(__dirname, '../artifacts/balance');
  const base = path.join(outDir, day + (label ? '-' + label : ''));
  fs.mkdirSync(outDir, { recursive: true });
  const report = { date: day, seeds, seasons, complete: false, moneyUnit: 'million KRW',
    starCount: STAR_COUNT, thresholds: { capRatioBelow: CAP_THRESHOLD, cashAtLeast: CASH_THRESHOLD },
    runs: [], summary: [] };
  function save() {
    report.summary = summaries(report.runs);
    for (const [ext, body] of [['json', JSON.stringify(report, null, 2) + '\n'], ['md', markdown(report)]]) {
      const file = base + '.' + ext;
      const temp = file + '.' + process.pid + '.tmp';
      fs.writeFileSync(temp, body);
      fs.renameSync(temp, file);
    }
  }

  const { engine, core } = build({ write: false, embedded3d: false });
  const run = new Function('Math', 'seasons', 'starCount', 'onSeason', 'log', engine + simulationSource());
  const seededRandom = new Function(core + '\nreturn FrontOfficeCore.createSeededRandom;')();
  for (const seed of seeds) {
    const output = { seed, seasons: [] };
    report.runs.push(output);
    const math = Object.create(Math);
    // Use the same deterministic generator as the game and leave process-wide Math alone.
    math.random = seededRandom(seed);
    run(math, seasons, STAR_COUNT, row => {
      output.seasons.push(row);
      save();
      console.log('Seed %d: season %d (%d/%d)', seed, row.year, output.seasons.length, seasons);
    }, message => console.log('Seed %d: %s', seed, message));
  }
  report.complete = true;
  save();
  console.log(base + '.json');
  console.log(base + '.md');
}

try { main(); } catch (error) {
  console.error(error.stack);
  process.exitCode = 1;
}
