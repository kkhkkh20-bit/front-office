'use strict';
// node tools/pack-npb-fixtures-1216.cjs 2026_npb_schedule.csv games_2026.json
// The two independent 2026 game logs used for verification are pinned here.
// https://github.com/armstjc/Nippon-Baseball-Data-Repository/blob/5bb4a595457e8aaa9e3c5506287a26a6e49a79e6/schedules/2026_npb_schedule.csv
// https://github.com/ToolDock/ToolDock.github.io/blob/e11d28ecca6c46b9bbf24c9106e5c4be79bbe7da/npb/data/games_2026.json
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const data=fs.readFileSync(process.argv[2],'utf8').replace(/\r\n/g,'\n');
const sha=crypto.createHash('sha256').update(data).digest('hex');
assert.equal(sha,'1934f71cd0716468c6a6a52dd45d76aa4861907e23c4ab3c27ad03fd2a1b04d9');
const names='巨人 阪神 中日 広島 DeNA ヤクルト ソフトバンク 日本ハム 楽天 ロッテ 西武 オリックス'.split(' ');
const parks='東京ドーム 甲子園 バンテリンドーム マツダスタジアム 横浜 神宮 みずほPayPay エスコンF 楽天モバイル ZOZOマリン ベルーナドーム 京セラD大阪 県営大宮 北九州 熊本 弘前 前橋 山形市 ほっと神戸 郡山 那覇 秋田 盛岡 松山 豊橋 長野 岐阜 福井 いわき 倉敷 ハードオフ新潟'.split(' ');
const times='1300 1330 1400 1430 1500 1600 1700 1745 1800 1815 1830'.split(' ');
const symbols='ABCDEFGHIJKLMNOPQRSTUVWXYZabcde',days=Array.from({length:196},()=>[]);
const home=names.map(()=>0),matrix=names.map(()=>home.slice()),games=[];
for(const row of data.trim().split('\n').slice(1)){
  const x=row.split(',');
  if(!['1','2','26'].includes(x[4])||x[13]!=='2')continue;
  const d=x[6],h=names.indexOf(x[17]),v=names.indexOf(x[24]),site=parks.indexOf(x[29]),time=times.indexOf(x[7]);
  const day=(Date.UTC(2026,+d.slice(4,6)-1,+d.slice(6))-Date.UTC(2026,2,27))/86400000;
  assert(h>=0&&v>=0&&v!==h&&site>=0&&time>=0&&days[day]);
  assert(!days[day].some(([a,b])=>[a,b].some(t=>t===v||t===h)));
  days[day].push([h,v,site,time]);
  games.push([d,x[17],x[24]].join('/'));
  home[h]++;matrix[h][v]++;matrix[v][h]++;
}
assert.deepEqual(games.sort(),JSON.parse(fs.readFileSync(process.argv[3])).games.map(([date,h,v])=>[date.replaceAll('-',''),h,v].join('/')).sort());
assert(games.length===858&&home.every(n=>n===71||n===72)&&days.filter(d=>d.length).length===171);
for(const [a,r] of matrix.entries())for(const [b,n] of r.entries())assert.equal(n,a===b?0:(a<6)===(b<6)?25:3);
const lines=[];
for(let i=0;i<days.length;i+=5)lines.push('  '+days.slice(i,i+5).map(d=>JSON.stringify(d.flatMap(t=>t.map(k=>symbols[k])).join(''))).join(','));
console.log(`/* 2026 Japan regular season. Generated from two 858-game logs by
   tools/pack-npb-fixtures-1216.cjs. Date index starts on March 27.
   Four symbols per game encode home, visitor, venue and local start.
   No results, player data or team marks are embedded. */
const OVJP_SYMBOLS='${symbols}';
const OVJP_TIMES=${JSON.stringify(times.map(t=>t.slice(0,2)+':'+t.slice(-2)))};
const OVJP_DAYS=[
${lines.join(',\n')}
];`);
