'use strict';
/* Pure report aggregation. It never loads or modifies the game engine. */
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const mean=a=>a.length?a.reduce((n,x)=>n+x,0)/a.length:null;
const median=a=>{if(!a.length)return null;const b=a.slice().sort((a,b)=>a-b),n=b.length;return n%2?b[n>>1]:(b[n/2-1]+b[n/2])/2;};
const sum=a=>a.reduce((n,x)=>n+x,0),fmt=(n,d=1)=>Number.isFinite(n)?n.toFixed(d):'—';
const pct=n=>fmt(n*100,1)+'%',money=n=>fmt(n/100,1);
const cash=t=>t.settlement?.cash??t.cash,debt=t=>t.settlement?.debt??t.debt;
function slope(a){const n=a.length,m=(n-1)/2,y=mean(a),den=sum(a.map((_,i)=>(i-m)**2));return den?sum(a.map((v,i)=>(i-m)*(v-y)))/den:0;}
function spearman(x,y){if(x.length<3)return null;const rank=a=>a.map(v=>{const before=a.filter(w=>w<v).length,equal=a.filter(w=>w===v).length;return before+(equal+1)/2;});const a=rank(x),b=rank(y),aa=mean(a),bb=mean(b),den=Math.sqrt(sum(a.map(v=>(v-aa)**2))*sum(b.map(v=>(v-bb)**2)));return den?sum(a.map((v,i)=>(v-aa)*(b[i]-bb)))/den:null;}
function streak(a,pred){let best=0,n=0;for(const x of a){n=pred(x)?n+1:0;best=Math.max(best,n);}return best;}
function enrich(report,dir){
 if(!dir)return report;
 for(const run of report.runs){const file=path.join(dir,'seed-'+run.seed+'-latest.json.gz');if(!fs.existsSync(file))continue;const G=JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));
  for(const r of run.rows){const h=(G.history||[]).find(h=>h.y===r.year);if(!h)throw Error('Missing final history '+run.seed+'/'+r.year);r.finalStandings=h.order.map((t,i)=>({...t,rank:i+1}));r.champion=h.champ;r.runner=h.runner;r.settlementUserRank=h.user?.rank??null;r.settlementUserTeam=h.user?.rank?h.order[h.user.rank-1]?.tid??null:null;}
 }
 return report;
}
function standings(r){return r.finalStandings||r.regular.teams;}
function validate(report){const errors=[];if(report.runs.length!==report.seeds.length)errors.push('seed count');for(const run of report.runs){if(!run.complete||run.error||run.rows.length!==report.seasons)errors.push('incomplete seed '+run.seed);for(const r of run.rows){if(!r.fa?.closed)errors.push('open FA '+run.seed+'/'+r.year);if(![r.league.ops,r.league.era,r.save.jsonBytes,r.timing.engineMs].every(Number.isFinite))errors.push('nonfinite '+run.seed+'/'+r.year);if(r.league.batting.h!==r.league.pitching.h)errors.push('hits '+run.seed+'/'+r.year);const games=sum(standings(r).map(t=>t.w+t.l+(t.t||0)))/2;if(Math.abs(games-r.league.games)>1e-9)errors.push('game count '+run.seed+'/'+r.year+' '+games+'/'+r.league.games);if(r.finance.teams.length!==standings(r).length)errors.push('team count '+run.seed+'/'+r.year);if(r.timing.engineMs<=0)errors.push('timing '+run.seed+'/'+r.year);}}
 return errors;
}
function analyze(report){
 const all=report.runs.flatMap(run=>run.rows.map(r=>({...r,seed:run.seed}))),clubs=all.flatMap(r=>r.finance.teams.map(t=>({...t,seed:r.seed,year:r.year,index:r.index,rank:standings(r).find(s=>s.tid===t.id)?.rank,cashEnd:cash(t),debtEnd:debt(t)})));
 const trends=report.runs.map(run=>{const a=run.rows,n=Math.min(5,Math.floor(a.length/2)||1),first=a.slice(0,n),last=a.slice(-n);return{seed:run.seed,opsFirst:mean(first.map(r=>r.league.ops)),opsLast:mean(last.map(r=>r.league.ops)),opsSlope:slope(a.map(r=>r.league.ops)),eraFirst:mean(first.map(r=>r.league.era)),eraLast:mean(last.map(r=>r.league.era)),eraSlope:slope(a.map(r=>r.league.era)),sizeFirst:a[0]?.save.jsonBytes,sizeLast:a.at(-1)?.save.jsonBytes,timeFirst:a[0]?.timing.engineMs,timeLast:a.at(-1)?.timing.engineMs};});
 const groups=[];for(const seed of report.seeds){const I=clubs.filter(t=>t.seed===seed);for(const id of new Set(I.map(t=>t.id))){const C=I.filter(t=>t.id===id).sort((a,b)=>a.year-b.year);groups.push({seed,id,name:C[0].name,years:C.length,negativeYears:C.filter(t=>t.cashEnd<0).length,negativeStreak:streak(C,t=>t.cashEnd<0),minCash:Math.min(...C.map(t=>t.cashEnd)),minCap:Math.min(...C.map(t=>t.capRatio)),meanCap:mean(C.map(t=>t.capRatio)),meanCash:mean(C.map(t=>t.cashEnd)),meanRank:mean(C.map(t=>t.rank)),ranks:C.map(t=>[t.year,t.rank]),maxDebt:Math.max(...C.map(t=>t.debtEnd||0))});}}
 return{all,clubs,trends,groups};
}
function markdown(report){
 const {all,clubs,trends,groups}=analyze(report),errors=validate(report),L=[];
 const table=(heads,rows)=>{L.push('| '+heads.join(' | ')+' |','| '+heads.map(()=> '---').join(' | ')+' |',...rows.map(r=>'| '+r.join(' | ')+' |'),'');};
 const range=(a,d=2,scale=1)=>{a=a.filter(Number.isFinite).map(x=>x*scale);return a.length?fmt(mean(a),d)+' ['+fmt(Math.min(...a),d)+'~'+fmt(Math.max(...a),d)+']':'—';};
 L.push('# 장기 밸런스 측정 — 12-12','',`기준 main: \`${report.baseCommit}\`. 시드 ${report.seeds.join(', ')}에서 각각 ${report.seasons}시즌을 진행했습니다. 총 ${all.length}/${report.seeds.length*report.seasons}시즌이며, 상태는 **${report.complete&&!errors.length?'완료':'미완료 / 검사 필요'}**입니다.`,'',
 '## 측정 방법','',
 '- 실제 `newGame`과 창단 드래프트 뒤 사용자 구단에서 `autoAll(true)`를 켭니다. 모든 경기·육성·은퇴·시장·재정을 기본 엔진으로 진행합니다. 관전자 전환, 강제 창단, 난수 추가, 선수 능력·현금 수정, 날짜 건너뛰기, 투구 기록 생략을 하지 않습니다.',
 '- 위임할 수 없는 단장 결정은 기본안으로 답합니다. 감독 공석은 첫 후보를 선임하고, 신인·보상 지명은 자동, 트레이드는 거절, FA 최종 답변은 유지 후 진행 불가 시 철회합니다. 재직 중 이직은 거절하고 실직 중 실제 제의가 오면 높은 연봉부터 수락합니다. 튜토리얼·의료 설정 확인만 건너뜁니다. 단장 해고·이직도 실제 경로입니다.',
 '- 비서 위임은 새로운 FA·외국인 영입까지 전부 대신하는 기능이 아닙니다. 사용자 구단의 약세·현금 축적에는 이 운용 정책의 영향이 섞입니다. 구단별 표의 단장 표시도 이 점을 구분하기 위한 자료입니다.',
 '- OPS와 평균자책은 실제 1군 정규시즌 경기 박스를 합산합니다. WAR는 방출·은퇴 보관 기록과 이도류 양쪽을 포함한 실제 시즌 기록입니다. 포스트시즌·2군·아마추어·가상 해외 기록은 리그 합계에서 제외합니다.',
 '- 스타는 **연도 시작 시 소속 리그 선수의 실제 통산 1군 WAR 상위 5%(올림)**입니다. 첫해는 창단 드래프트 직후입니다. 현재 기량이 떨어진 기존 스타도 포함합니다. 국내 80+는 선수 화면의 `dv(ovr)` 척도이며, 엔진 원척도 80+도 원자료에 따로 저장합니다.',
 '- 재정은 결산 뒤 스토브리그 시작 전 측정합니다. 현금·부채·손익은 결산 원장 값을 우선합니다. 연봉 총액은 외국인 포함 계약상 연봉 합계이고, 상한 대비는 국내 샐러리캡 산입액 / 해당 시즌 리그 기본 상한입니다. 따라서 두 연봉 수치는 다릅니다. 돈 단위는 표에서 억 원입니다.',
 '- FA는 그 시즌 겨울 시장이 다음 해 닫힐 때까지의 고유 등록 선수와 실제 계약입니다. 계약 총액은 계약금 연 환산을 포함한 확정 규모이며, 보상금·사인 앤 트레이드 대가는 포함하지 않습니다.',
 '- 부상은 연중 한 번 이상 부상 상태였던 리그 소속 선수 수입니다. 별도로 실제 부상 발생, 부상 선수일수, 동시 부상 최댓값도 기록합니다. 시뮬레이션 시간은 실제 일일 엔진 호출에서 측정용 조회 시간을 뺀 값입니다. 서로 다른 시드는 순차 실행했습니다.',
 '- 저장 크기는 연도 전환 직후 `JSON.stringify(G)`의 UTF-8 바이트입니다. gzip은 비교용 인코딩이며 브라우저 저장 봉투 전체의 크기는 아닙니다. 모든 측정 조회는 본 난수 사용이 없는지 검사합니다.',
 '- 100개 시즌을 독립 표본 100개로 취급하지 않습니다. 독립 세계는 5개이며, 연속 시즌은 서로 연관됩니다. 아래 세계 평균은 각 시드에 같은 가중치를 줍니다. 구단 수 변화도 함께 표시합니다.','');
 if(errors.length)L.push('검사 미통과: '+errors.join('; '),'');
 L.push('## 시즌별 리그·선수 지표','','평균 [최소~최대]입니다. 은퇴·스타 은퇴와 부상자 수는 세계별 수의 평균입니다.','');
 const indices=[...new Set(all.map(r=>r.index))].sort((a,b)=>a-b);
 table(['회차·연도','세계','구단 수','OPS','평균자책','국내 80+','외국인 WAR 비중(%)','은퇴','스타 은퇴','부상자'],indices.map(i=>{const A=all.filter(r=>r.index===i);return[i+' · '+A[0].year,A.length,range(A.map(r=>r.finance.teams.length),1),range(A.map(r=>r.league.ops),3),range(A.map(r=>r.league.era),2),range(A.map(r=>r.domestic80.display),1),range(A.map(r=>r.league.foreignWarShare),1,100),range(A.map(r=>r.retirements.length),1),range(A.map(r=>r.retirements.filter(x=>x.star).length),1),range(A.map(r=>r.injury.uniquePlayers),1)];}));
 L.push('## 시즌별 재정·시장·성능','','상한 비율·현금은 구단 관측치 전체의 평균 [최소~최대]입니다. FA 총액은 세계별 계약 총액 합계입니다.','');
 table(['회차','연봉/상한(%)','결산 현금(억)','현금 음수 구단','FA 등록/계약','FA 계약 총액(억)','시즌 엔진(초)','JSON 저장(MB)'],indices.map(i=>{const A=all.filter(r=>r.index===i),T=A.flatMap(r=>r.finance.teams);return[i,range(T.map(t=>t.capRatio),1,100),range(T.map(cash),1,.01),T.filter(t=>cash(t)<0).length+'/'+T.length,fmt(mean(A.map(r=>r.fa?.players||0)),1)+' / '+fmt(mean(A.map(r=>r.fa?.contracts.length||0)),1),range(A.map(r=>sum((r.fa?.contracts||[]).map(c=>c.total))),1,.01),range(A.map(r=>r.timing.engineMs),1,.001),range(A.map(r=>r.save.jsonBytes),2,1e-6)];}));
 L.push('## 세계별 앞·뒤 5시즌 변화','');
 table(['시드','OPS 앞→뒤','OPS/시즌 기울기','평균자책 앞→뒤','평균자책/시즌 기울기','저장 첫→끝(MB)','시간 첫→끝(초)'],trends.map(t=>[t.seed,fmt(t.opsFirst,3)+'→'+fmt(t.opsLast,3),fmt(t.opsSlope,5),fmt(t.eraFirst,2)+'→'+fmt(t.eraLast,2),fmt(t.eraSlope,4),fmt(t.sizeFirst/1e6,2)+'→'+fmt(t.sizeLast/1e6,2),fmt(t.timeFirst/1e3,1)+'→'+fmt(t.timeLast/1e3,1)]));
 L.push('## 은퇴 나이 분포','');
 const departures=all.flatMap(r=>r.retirements.map(x=>({...x,seed:r.seed,year:r.year}))),ages=[...new Set(departures.map(x=>x.age))].sort((a,b)=>a-b);
 table(['나이','전체','국내','외국인','스타'],ages.map(age=>{const A=departures.filter(x=>x.age===age);return[age,A.length,A.filter(x=>!x.foreign).length,A.filter(x=>x.foreign).length,A.filter(x=>x.star).length];}));
 L.push(`은퇴 ${departures.length}명, 평균 ${fmt(mean(departures.map(x=>x.age)),2)}세, 중앙값 ${fmt(median(departures.map(x=>x.age)),1)}세입니다. 스타 은퇴는 ${departures.filter(x=>x.star).length}명입니다.`,'');
 L.push('## 현금 부족과 샐러리캡 사용','');
 const worst=groups.slice().sort((a,b)=>b.negativeStreak-a.negativeStreak||a.minCash-b.minCash).slice(0,15);
 table(['시드','구단','음수 시즌/관측','최장 연속 음수','최저 현금(억)','최대 부채(억)','평균 상한 사용(%)','평균 순위'],worst.map(t=>[t.seed,t.name,t.negativeYears+'/'+t.years,t.negativeStreak,money(t.minCash),money(t.maxDebt),pct(t.meanCap),fmt(t.meanRank,2)]));
 L.push('## 순위 변동·왕조·신생 구단','');
 for(const run of report.runs){const A=run.rows,initial=new Set(standings(A[0]).map(t=>t.tid));let longest=0,n=0,previous=null;for(const r of A){n=r.champion===previous?n+1:1;longest=Math.max(longest,n);previous=r.champion;}L.push(`### 시드 ${run.seed}`,'',`최장 연속 우승은 ${longest}시즌입니다. 우승 구단 수는 ${new Set(A.map(r=>r.champion).filter(x=>x!=null)).size}개입니다.`,'');
  const I=[...new Set(A.flatMap(r=>standings(r).map(t=>t.tid)))];table(['구단','연도별 정규시즌 순위','우승 시즌','신생 구단'],I.map(id=>{const T=A.map(r=>({r,t:standings(r).find(t=>t.tid===id)})).filter(x=>x.t),name=A.flatMap(r=>r.finance.teams).find(t=>t.id===id)?.name||id;return[name,T.map(x=>x.r.year+':'+x.t.rank).join(' · '),A.filter(r=>r.champion===id).map(r=>r.year).join(', ')||'—',initial.has(id)?'기존':T[0].r.year+' 합류'];}));
  const expansion=A.flatMap(r=>standings(r).filter(t=>!initial.has(t.tid)).map(t=>({r,t})));if(!expansion.length)L.push('자연 창단으로 합류한 구단이 없습니다. 강제로 창단하지 않았습니다.','');else table(['연도','신생 구단','순위','승-패-무'],expansion.map(({r,t})=>[r.year,r.finance.teams.find(x=>x.id===t.tid)?.name||t.tid,t.rank,[t.w,t.l,t.t||0].join('-')]));
 }
 L.push('## 개별 세계·시즌 기록','');
 for(const run of report.runs){L.push('### 시드 '+run.seed,'');table(['시즌','OPS','평균자책','80+','외국인 WAR(%)','FA 등록/계약','FA 평균연액/평균총액/최대총액(억)','은퇴/스타','부상자/발생/최대','시간/CPU(초)','JSON/gzip(MB)'],run.rows.map(r=>{const C=r.fa?.contracts||[];return[r.year,fmt(r.league.ops,3),fmt(r.league.era,2),r.domestic80.display,pct(r.league.foreignWarShare),(r.fa?.players??0)+'/'+C.length,[mean(C.map(c=>c.annual)),mean(C.map(c=>c.total)),C.length?Math.max(...C.map(c=>c.total)):0].map(money).join('/'),r.retirements.length+'/'+r.retirements.filter(x=>x.star).length,[r.injury.uniquePlayers,r.injury.episodes,r.injury.peak].join('/'),fmt(r.timing.engineMs/1000,1)+'/'+fmt(r.timing.cpuMs/1000,1),fmt(r.save.jsonBytes/1e6,2)+'/'+fmt(r.save.gzipBytes/1e6,2)];}));}
 L.push('## 구단별 연봉·상한·현금 원표','','연봉 총액과 상한 산입액은 서로 다른 개념입니다. 단장 구단 표시는 결산 기록의 사용자 순위에서 확인한 결산 시점의 구단입니다. 시즌 전체를 같은 구단에서 지냈다는 뜻은 아닙니다.','');
 for(const run of report.runs){L.push('### 시드 '+run.seed,'');table(['시즌','구단','순위','연봉 총액(억)','국내 상한 산입(억)','상한 대비','결산 현금(억)','손익(억)','부채(억)','단장 구단'],run.rows.flatMap(r=>r.finance.teams.map(t=>[r.year,t.name,standings(r).find(s=>s.tid===t.id)?.rank??'—',money(t.payroll),money(t.capPayroll),pct(t.capRatio),money(cash(t)),money(t.settlement?.net),money(debt(t)),r.settlementUserTeam===t.id?'사용자':'AI'])));}
 L.push('## 저장 크기의 구성 변화','');
 table(['시드','첫 시즌 큰 항목(MB)','마지막 시즌 큰 항목(MB)'],report.runs.map(run=>[run.seed,run.rows[0].save.topFields.slice(0,6).map(([k,n])=>k+' '+fmt(n/1e6,2)).join(' · '),run.rows.at(-1).save.topFields.slice(0,6).map(([k,n])=>k+' '+fmt(n/1e6,2)).join(' · ')]));
 const warnings=all.flatMap(r=>Object.entries(r.warnings||{}).map(([message,count])=>({seed:r.seed,year:r.year,message,count})));L.push('## 실행 검증','',`완료 검사 문제 ${errors.length}건, 엔진 경고 종류·연도 관측 ${warnings.length}건입니다. 모든 시드에서 실제 시즌 종료·재정 결산·다음 해 전환·해당 겨울 FA 시장 종료를 확인합니다.`,'');
 if(warnings.length)table(['시드','연도','횟수','경고'],warnings.map(x=>[x.seed,x.year,x.count,x.message.replaceAll('|','/')]));
 L.push('## 재실행','', '```bash','bash build.sh --engine-out dist/engine.js','node tools/measure-longrun-1212.cjs --seeds 11,22,33,44,55 --seasons 20 --out docs/claude/longrun-1212-data.json --checkpoints work/longrun-1212-checkpoints','```','',`Node ${report.environment?.node}, ${report.environment?.platform}/${report.environment?.arch}에서 실행했습니다. 엔진 SHA-256: \`${report.engineSha256}\`. 원자료는 [longrun-1212-data.json](longrun-1212-data.json)입니다.`,'');
 return L.join('\n');
}
module.exports={markdown,validate,enrich,analyze,slope,spearman,mean,median,streak,cash,debt};
