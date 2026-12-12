'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const args = process.argv.slice(2);
const root = path.resolve(__dirname, '..');

if (args[0] === '--compare') {
  if (args.length !== 3) throw Error('Usage: --compare before.json after.json');
  const [before, after] = args.slice(1).map(readExperiment);
  if (JSON.stringify(before.seeds) !== JSON.stringify(after.seeds) || before.seasons !== after.seasons) {
    throw Error('Experiments use different seeds or season counts');
  }
  console.log(comparison(before, after));
} else {
  const run = spawnSync(process.execPath, [
    path.join(__dirname, 'measure-longrun-1212.cjs'),
    '--seeds', '11,22,33', '--seasons', '10',
    '--extension', 'tools/lib/delegate-check-1212-measure.js',
    '--out', 'work/delegate-check-1212.json',
    ...args,
  ], {cwd: root, stdio: 'inherit'});
  if (run.error) throw run.error;
  process.exitCode = run.status ?? 1;
}

function readExperiment(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!data.complete || data.runs.length !== data.seeds.length
      || data.runs.some(run => !run.complete || run.rows.length !== data.seasons)) {
    throw Error('Experiment incomplete: ' + file);
  }
  const rows = data.runs.flatMap(run => run.rows.map(row => {
    const {user, ai, clubs} = row.extension;
    const own = clubs.find(club => club.tid === user);
    const control = clubs.find(club => club.tid === ai);
    if (!control || (user != null && (!own || own === control))) {
      throw Error('Invalid comparison pair: ' + run.seed + '/' + row.year);
    }
    const interrupted = !!(row.timing.unemployedDays || row.actions['job-accept']);
    return {seed: run.seed, year: row.year, own, control, interrupted};
  }));
  return {seeds: data.seeds, seasons: data.seasons, rows};
}

function comparison(before, after) {
  const datasets = [before, after].map(run => run.rows.filter(row => row.own && !row.interrupted));
  const groups = datasets.flatMap(rows => ['own', 'control'].map(k => rows.map(row => row[k])));
  const rate = (n, d) => d ? 100 * n/d : null;
  const sum = xs => xs.reduce((acc, n) => acc+n, 0);
  const mean = values => {
    const xs = values.filter(Number.isFinite);
    return xs.length ? sum(xs)/xs.length : null;
  };
  const metrics = [
    ['시즌 수', L=>L.length, 0],
    ['시즌당 승 (팀)', L=>mean(L.map(t=>t.w)), 1],
    ['정규시즌 승률 (%)', L=>rate(sum(L.map(t=>t.w)),sum(L.map(t=>t.w+t.l))), 1],
    ['평균 순위', L=>mean(L.map(t=>t.rank)), 2],
    ['포스트시즌 진출률 (%)', L=>rate(L.filter(t=>t.postseason).length,L.length), 1],
    ['현금 (억 원)', L=>mean(L.map(t=>t.cash/100)), 2],
    ['부채 (억 원)', L=>mean(L.map(t=>t.debt/100)), 2],
    ['정산 수지 (억 원)', L=>mean(L.map(t=>t.profit==null?null:t.profit/100)), 2],
    ['캡 산정 연봉 (억 원)', L=>mean(L.map(t=>t.payroll/100)), 2],
    ['로스터 인원', L=>mean(L.map(t=>t.roster)), 1],
    ['로스터 나이', L=>mean(L.map(t=>t.age)), 2],
    ['로스터 오버롤', L=>mean(L.map(t=>t.ovr)), 2],
    ['유망주 수', L=>mean(L.map(t=>t.prospects)), 1],
    ['외국인 선수 수', L=>mean(L.map(t=>t.foreign)), 2],
    ['외국인 오버롤', L=>mean(L.map(t=>t.foreignOvr)), 2],
    ['평균 사기', L=>mean(L.map(t=>t.morale)), 2],
    ['사기 45 미만 선수 수', L=>mean(L.map(t=>t.lowMorale)), 2],
    ['불만 선수 수', L=>mean(L.map(t=>t.grievances)), 2],
  ];
  const lines = [
    '| 지표 | 전 위임 | 전 AI | 후 위임 | 후 AI |',
    '| --- | ---: | ---: | ---: | ---: |',
    ...metrics.map(([name,fn,digits])=>'| '+[name,...groups.map(L=>fn(L)?.toFixed(digits)??'·')].join(' | ')+' |'),
    '',
    '| 시드 | 전 위임/AI 진출 | 후 위임/AI 진출 | 전/후 무직·이직으로 제외한 시즌 |',
    '| --- | ---: | ---: | ---: |',
  ];
  for (const seed of before.seeds) {
    const counts=datasets.map(rows=>{
      const season=rows.filter(row=>row.seed===seed);
      const wins=k=>season.filter(row=>row[k].postseason).length;
      return wins('own')+'/'+wins('control')+' ('+season.length+'시즌)';
    });
    const absent=[before, after].map(data=>data.rows.filter(row=>row.seed===seed&&(!row.own||row.interrupted)).length).join('/');
    lines.push('| '+[seed,...counts,absent].join(' | ')+' |');
  }
  const sameKey = row => [row.seed,row.year,row.own.tid,row.control.tid].join(':');
  const finalByKey = new Map(datasets[1].map(row=>[sameKey(row),row]));
  const initialMatched = datasets[0].filter(row=>finalByKey.has(sameKey(row)));
  const finalMatched = initialMatched.map(row=>finalByKey.get(sameKey(row)));
  const matched = [initialMatched, finalMatched].flatMap(rows=>['own','control'].map(k=>rows.map(row=>row[k])));
  lines.push('', '### 같은 시드·연도·구단이 유지된 시즌 ('+initialMatched.length+'쌍)', '',
    '| 지표 | 전 위임 | 전 AI | 후 위임 | 후 AI |', '| --- | ---: | ---: | ---: | ---: |');
  for(const [name,fn,digits] of metrics.filter(([name])=>/승률|진출률|외국인 선수 수|평균 사기/.test(name))) {
    lines.push('| '+[name,...matched.map(L=>fn(L)?.toFixed(digits)??'·')].join(' | ')+' |');
  }
  return lines.join('\n');
}
