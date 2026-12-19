/* ===== 시상·통산 기록·명예의 전당 ===== */
const careerPlayed=h=>!!h&&['g','pa','ab','outs','bf','er','h','hr','r','rbi','sb','w','l','sv','hld','bb','so'].some(k=>(h[k]||0)>0);
function careerOf(p,includeImported=false){ const c={seasons:new Set(),teams:new Set(),pa:0,h:0,hr:0,rbi:0,sb:0,outs:0,w:0,sv:0,hld:0,so:0,war:0,byTeam:{}}, cov=includeImported?impCover(p.hist):()=>false;
  for(const h of p.hist||[]){ if((h.src==='import'&&!includeImported)||cov(h)||h.lvl!=='1군'||!careerPlayed(h))continue; if(!h.y2)c.seasons.add(h.y); if(h.t!=null||!h.y2)c.teams.add(h.t); const w=h.src==='import'?(Number.isFinite(h.impWar)?h.impWar:0):warOf(h,p); c.war+=w; c.byTeam[h.t]=c.byTeam[h.t]||{war:0,ys:new Set()}; c.byTeam[h.t].war+=w; c.byTeam[h.t].ys.add(h.y);
    if(p.isP){ c.outs+=h.outs||0; c.w+=h.w||0; c.sv+=h.sv||0; c.hld+=h.hld||0; c.so+=h.so||0; } else { c.pa+=h.pa||0; c.h+=h.h||0; c.hr+=h.hr||0; c.rbi+=h.rbi||0; c.sb+=h.sb||0; } }
  return c; }
/* review 12-06t: both sides of a two-way career (pitching + batting WAR, seasons, clubs). Same as careerOf for everyone else. HOF / retired-number checks use this. */
function careerOfAll(p){ const c=careerOf(p), q=twOther(p); if(!q)return c; const d=careerOf(q); for(const k of ['pa','h','hr','rbi','sb','outs','w','sv','hld','so','war'])c[k]+=d[k];
  d.seasons.forEach(y=>c.seasons.add(y)); d.teams.forEach(t=>c.teams.add(t)); for(const t in d.byTeam){ const B=c.byTeam[t]=c.byTeam[t]||{war:0,ys:new Set()}; B.war+=d.byTeam[t].war; d.byTeam[t].ys.forEach(y=>B.ys.add(y)); } return c; }
/* 통산 순위 대상은 한곳에서: 기록이 있는 모든 선수(현역·FA 협상·무적·해외·은퇴, 외국인 포함). 리그에 있으면 선수 기록, 떠났으면 보관 기록(G.arch)의 실제 1군 기록만.
 보관 기록이 없는 옛 은퇴 기록은 추정치를 뺀 값을 쓰고, 뺄 수 없으면 '추정 포함'으로 밝힌다(검수 11-09zp) */
/* an archived player's 1군 career lines: game rows (minus seasons a roster file replaced) plus the imported ones (review 12-11) */
function archCareerRows(a){ const pre=(a.preStats||[]).filter(h=>(h.lvl||'1군')==='1군'), cov=impCover(pre); return [...(a.rows||[]).filter(r=>!cov(r)),...pre].filter(careerPlayed); }
/* a player who left the league: playing abroad (open G.abroad record: league, club) or not (retired/unknown). Career board and draft report card (QC 12-18 내 지명 #5) */
function careerAway(id){ const a=(G.abroad||[]).find(r=>r&&String(r.id)===String(id)&&!r.back&&r.end==null); return a?{k:'abroad',id:a.id,lg:a.lg||'',club:a.club||''}:{k:'ret'}; }
function careerBoard(){ const L=[], seen=new Set(), A=G.arch||{}; let ix=null;
  for(const p of Object.values(G.players)){ if(p.fdPool)continue; const c=careerOf(p,true);if(!c.seasons.size&&!c.pa&&!c.outs)continue;seen.add(String(p.id)); /* owner 12-11: seasons imported from a roster file count in the career records */
    L.push({name:p.name,id:p.id,by:Number.isFinite(+p.age)?G.year-p.age:null,t:p.team,isP:!!p.isP,war:c.war,h:c.h,hr:c.hr,w:c.w,sv:c.sv,act:p.team!=null,lab:p.team!=null?'':p.retY!=null?`${p.retY} 은퇴`:p.faFrom!=null?'FA':'무적'}); }
  for(const id in A){ const a=A[id]; if(seen.has(id)||!a||!a.rows)continue;const rows=archCareerRows(a);if(!rows.length)continue; seen.add(id); const s=k=>rows.reduce((t,r)=>t+(r[k]||0),0),ry=a.retY!=null?a.retY:retiredYearOf(a,ix=ix||retiredYearIx());
    L.push({name:a.name,id:a.id,by:Number.isFinite(+a.age)?(a.y??G.year)-a.age:null,isP:!!a.isP,war:rows.reduce((t,r)=>t+(Number.isFinite(r.impWar)?r.impWar:r.src==='import'?0:(r.war||0)),0), /* retired QC 12-18 #1: a roster-file line keeps its WAR in impWar, as careerOf reads it */h:s('h'),hr:s('hr'),w:s('w'),sv:s('sv'),act:false,lab:ry!=null?`${ry} 은퇴`:careerAway(a.id).k==='abroad'?'해외':'소속 미확인'}); }
  for(const r of (G.legends||[]).concat(G.hof||[])){ const id=String(r.pid??r.id); if(seen.has(id))continue; /* 옛 저장의 G.hof에만 남은 헌액자도(hofList와 같은 대상, 검수 11-09zz) */ seen.add(id); const est=!!r.est&&r.warA==null;
    L.push({name:r.name,id:r.pid??r.id,isP:!!r.isP,war:r.warA??r.war,h:r.h,hr:r.hr,w:r.w,sv:r.sv,act:false,lab:`${r.y} 은퇴${est?' · 추정 포함':''}`}); }
  return nameDis(L); }
/* Same-name players in one list (cafe tomseaver 11-27): dn adds the birth year ('98년생), then I·II by id when that is equal too */
function nameDis(L){ const by={}; for(const x of L)if(x&&x.name)(by[x.name]=by[x.name]||[]).push(x);
  for(const g of Object.values(by)){ if(g.length<2)continue; const yc={}; for(const x of g)if(x.by!=null)yc[x.by]=(yc[x.by]||0)+1; const ord=[...g].sort((a,b)=>(+a.id||0)-(+b.id||0));
    for(const x of g){ const y=x.by!=null&&yc[x.by]===1?`'${String(x.by).slice(-2)}년생`:['I','II','III','IV','V','VI','VII','VIII','IX','X'][ord.indexOf(x)]||String(ord.indexOf(x)+1); x.dn=`${x.name}(${y})`; } }
  return L; }
/* 명예의 전당은 은퇴 기록(G.legends)에서 읽는다: 따로 둔 사본은 저장·불러오기 뒤 갈라져 마지막 수상이 빠졌다(검수 11-09zp). 옛 저장의 G.hof에만 남은 헌액자도 보탠다 */
const retiredKey=r=>String(r.pid??r.id??('name:'+r.name+':'+r.y));
function hofList(){ const L=[],ids=new Set();for(const r of [...(G.legends||[]).filter(r=>r.hof),...(G.hof||[]).filter(r=>r.hof!==false)]){const k=retiredKey(r);if(ids.has(k))continue;ids.add(k);L.push(r);}return L; }
function retiredYearOf(a,ix){if(a.retY!=null)return a.retY;const id=String(a.id);let r,o,x;if(ix){r=ix.leg.get(id);o=ix.ob.get(id);x=ix.ret.get(id);}else{r=(G.legends||[]).find(r=>retiredKey(r)===id);o=(G.ob||[]).find(o=>String(o.fid)===id);}if(r)return r.y;if(o?.retY!=null)return o.retY;if(ix){if(x)return x.y;}else for(const x of [...(G.chron||[]),...Object.values(G.clubHist||{}).flat()])if(x&&x.k==='retire'&&String(x.ref)===id)return x.y;if(/은퇴/.test(a.why||''))return a.y;return null;}
/* Lookup maps for retiredYearOf over the whole archive (perf 12-04: one scan of chron+clubHist per archived player made loading a 50-season save take ~17s). First match wins, same order as the scans. */
function retiredYearIx(){const leg=new Map(),ob=new Map(),ret=new Map();for(const r of G.legends||[]){const k=retiredKey(r);if(!leg.has(k))leg.set(k,r);}for(const o of G.ob||[]){const k=String(o.fid);if(!ob.has(k))ob.set(k,o);}
  const put=x=>{if(x&&x.k==='retire'){const k=String(x.ref);if(!ret.has(k))ret.set(k,x);}};for(const x of G.chron||[])put(x);for(const L of Object.values(G.clubHist||{}))for(const x of L)put(x);return {leg,ob,ret};}
const hofAwardCounts=aw=>{const L=[...new Set(aw||[])];return {mvp:L.filter(a=>/MVP/.test(a)&&!/한국시리즈|KS|올스타|포스트시즌|WBC|프리미어|올림픽|아시안|월드시리즈|챔피언십/.test(a)).length,gg:L.filter(a=>/골든/.test(a)).length};};
/* Bullpen path (cafe 12-15, 프로제니막): relievers rarely reach the WAR line, so career saves or holds also qualify. Same for every club.
   HOF_PEN: career 1군 totals. RET_PEN: totals at one club, on top of the retired-number seasons rule. Off during buildWorld (new-game world stays the same). */
const HOF_PEN={sv:300,hld:200}, RET_PEN={sv:300,hld:200};
const hofPenMet=(sv,hld)=>(sv||0)>=HOF_PEN.sv||(hld||0)>=HOF_PEN.hld;
const hofQual=(war,mvp,gg,sv,hld)=>war>=38||mvp>=2||gg>=6||(war>=30&&mvp>=1)||hofPenMet(sv,hld);
/* why a retired record is in the HOF: WAR/award reasons first, else the bullpen total ('통산 302세이브') */
function hofWhy(r){ if(!r)return ''; const war=r.warExact??r.warA??r.war, L=[]; if(war>=38)L.push(`WAR ${(+war).toFixed(1)}`); if((r.mvp||0)>=2||(war>=30&&r.mvp>=1))L.push(`MVP ${r.mvp}회`); if((r.gg||0)>=6)L.push(`골든글러브 ${r.gg}회`);
  if(!L.length||hofPenMet(r.sv,r.hld)){ if((r.sv||0)>=HOF_PEN.sv)L.push(`통산 ${r.sv}세이브`); if((r.hld||0)>=HOF_PEN.hld)L.push(`통산 ${r.hld}홀드`); } return L.join(' · '); }
const retPenMet=b=>!!b&&((b.sv||0)>=RET_PEN.sv||(b.hld||0)>=RET_PEN.hld);
const retNoMet=(b,rule)=>!!b&&b.ys>=rule.seasons&&(b.war>=rule.war||retPenMet(b));
const retPenWhy=b=>retPenMet(b)?[(b.sv||0)>=RET_PEN.sv?`${b.sv}세이브`:'',(b.hld||0)>=RET_PEN.hld?`${b.hld}홀드`:''].filter(Boolean).join(' · '):'';
function awardListFix(){let n=0;const fix=p=>{if(!p||!Array.isArray(p.aw))return;const a=[...new Set(p.aw)];if(a.length!==p.aw.length){n+=p.aw.length-a.length;p.aw=a;}};for(const p of Object.values(G.players||{}))fix(p);for(const a of Object.values(G.arch||{}))fix(a);for(const r of [...(G.legends||[]),...(G.hof||[])])fix(r);for(const a of G.abroad||[]){fix(a);if(!a.pj)continue;try{const p=JSON.parse(a.pj),old=n;fix(p);if(n!==old)a.pj=JSON.stringify(p);}catch(e){}}return n;}
function addAward(p,label,tid){const aw=p.aw=p.aw||[],added=!aw.includes(label);if(added){aw.push(label);story(p,label,'award');}const t=tid===undefined?p.team:tid;if(t!=null)chron('award',`${p.name} ${label}`,p.id,t,{source:'award:'+label+':'+p.id});return added;}
/* ===== 구단 연대기: 구단마다 해마다 일어난 일을 쌓는다 ===== */
/* 최근 소식과 영구 연대기를 분리한다. 화면 조회는 게임·난수·저장 상태를 바꾸지 않는다. */
let _chronGame=null,_chronIds=null,_chronSources=null;
const chronIdentity=x=>x.source?'s:'+x.tid+':'+x.source+(x.k==='rebrand'&&/^rebrand:\d+:\d+$/.test(x.source)?':'+JSON.stringify([x.d,x.t]):''):x.id?'i:'+x.id:'l:'+JSON.stringify([x.tid,x.y,x.d,x.k,x.t,x.ref??null]);
/* KBO 최종 순위(카페 11-21): 한국시리즈 우승 1위, 준우승 2위, 나머지는 정규시즌 순서. h.order(정규시즌 순서)는 그대로 저장하고, 신인·2차 드래프트 순서는 이 최종 순위의 역순(2018 SK 우승 → 2020 드래프트 10번째).
   옛 저장도 h.champ·h.runner만 있으면 읽을 때 계산한다(저장·난수 없음). 우승팀이 없는 해(시작용 2025시즌 등)는 정규시즌 순서 그대로 */
function kboFinalOrder(h){const o=(h&&h.order)||[],id=x=>x&&typeof x==='object'?x.tid:x;if(!h||h.champ==null)return o.slice();const top=[h.champ,h.runner].filter(t=>t!=null&&o.some(x=>id(x)===t));return top.map(t=>o.find(x=>id(x)===t)).concat(o.filter(x=>!top.includes(id(x))));}
function kboFinalRank(h,tid){const i=kboFinalOrder(h).findIndex(x=>(x&&typeof x==='object'?x.tid:x)===tid);return i<0?0:i+1;}
function clubSeasonResult(h,tid){if(h.champ===tid)return '한국시리즈 우승';if(h.runner===tid)return '한국시리즈 준우승';let known=false;const P2=h.ps&&h.ps.lg2?[...psRoundKeys(h.ps)].reverse().map(k=>[k,psRoundName(k,h.y)]):null; /* stage 6: two-league seasons by their own series (season league names) */ for(const [k,l] of P2||[['ks','한국시리즈'],['po','플레이오프'],['spo','준플레이오프'],['wc','와일드카드']]){const r=h.ps&&h.ps[k];if(!Array.isArray(r))continue;known=true;if(r.slice(0,2).includes(tid))return l+' 진출';}return known?'정규시즌 종료':'포스트시즌 기록 없음';}
/* 이름 전이는 같은 시즌에도 여러 번 생긴다. 보존된 실제 일자와 전이만 복원하고 알 수 없는 날짜는 만들지 않는다. */
function legacyClubIdentityChron(tid,existing=[]){ const H=(G.tnames||{})[tid]||[],L=[]; for(let i=1;i<H.length;i++){ const a=H[i-1],b=H[i]; if(!Number.isFinite(b.d0)||a.city===b.city&&a.nick===b.nick)continue;
  const transition=tfull(a)+' → '+tfull(b); if([...existing,...L].some(x=>x.k==='rebrand'&&x.d===b.d0&&(x.t===transition||String(x.t||'').startsWith(transition+' · '))))continue;
  L.push({tid,y:dobj(b.d0).y,d:b.d0,k:'rebrand',t:transition+(a.city!==b.city?' · 연고 이전':'')+(b.why?' · '+b.why:''),ref:null,source:'legacy-rebrand:'+JSON.stringify([tid,i,b.d0,a.city,a.nick,b.city,b.nick]),basis:'구단 이름 변경 이력',gm:0,imported:true}); } return L; }
function legacyClubRescueChron(tid,existing=[]){const L=[];for(const r of G.rescues||[]){if(r.tid!==tid||!Number.isInteger(r.y))continue;const d=Number.isFinite(r.d)?r.d:null,oldTitle=tfull(team(tid))+' '+(r.k==='re'?'재창단':'매각')+'(누적 적자 ',oldRows=existing.filter(e=>e.k==='lg'&&e.y===r.y&&(d==null||e.d===d)&&typeof e.t==='string'&&e.t.startsWith(oldTitle)&&e.t.endsWith(')'));if(oldRows.length===1&&(G.rescues||[]).filter(x=>x.tid===tid&&x.y===r.y&&(d==null||x.d===d)).length===1)continue;const source='legacy-rescue:'+JSON.stringify([tid,r.y,d,r.k,r.old??null,r.nw??null]);if([...existing,...L].some(e=>e.source===source||e.k==='owner'&&e.y===r.y&&(d==null||e.d===d)&&r.old&&r.nw&&e.t.includes(r.old)&&e.t.includes(r.nw)))continue;L.push({tid,y:r.y,d,dateUnknown:d==null,k:'owner',t:`${r.k==='re'?'운영 법인 변경':'구단 매각'} · ${r.old||'전임 이름 기록 없음'} → ${r.nw||'후임 이름 기록 없음'}${d==null?' (일자 기록 없음)':''}`,ref:null,source,basis:'구단 매각 장부',gm:0,imported:true});}return L;}
function legacyClubChron(tid,existing=[]){const L=[...legacyClubRescueChron(tid,existing),...legacyClubIdentityChron(tid,existing)],add=x=>{if(!existing.some(e=>e.y===x.y&&e.k===x.k&&e.t===x.t&&e.d===x.d))L.push({...x,tid,gm:0,imported:true});};
  for(const h of G.history||[]){const i=(h.order||[]).findIndex(x=>x.tid===tid);if(i<0||existing.some(x=>x.k==='season'&&x.y===h.y))continue;const r=h.order[i];if(!Number.isFinite(r.w)||!Number.isFinite(r.l)||!Number.isInteger(h.y))continue;const result=' · '+clubSeasonResult(h,tid);add({y:h.y,d:h.d??null,dateUnknown:h.d==null,k:'season',t:`${r.w||0}승 ${r.l||0}패${r.t?` ${r.t}무`:''} ${i+1}위${result}`,ref:null,source:'season:'+h.y,basis:'시즌 결산'});}
  const books=new Map((G.history||[]).filter(h=>h.fins&&h.fins[tid]).map(h=>[h.y,{y:h.y,d:h.d,f:h.fins[tid]}]));if(G.last?.fins?.[tid]&&!books.has(G.last.y))books.set(G.last.y,{y:G.last.y,d:G.last.d,f:G.last.fins[tid]});for(const {y,d,f} of books.values()){if(existing.some(x=>x.k==='finance'&&x.y===y)||!Array.isArray(f.inc)||!Array.isArray(f.exp)||!Number.isFinite(f.net))continue;add({y,d:d??null,dateUnknown:d==null,k:'finance',t:`${y} 결산 · 수입 ${money(sum(f.inc.map(x=>x[1])))} · 지출 ${money(sum(f.exp.map(x=>x[1])))} · 손익 ${money(f.net)}${Number.isFinite(f.cash)?` · 기말 현금 ${money(f.cash)}`:''}`,ref:null,source:'finance:'+y,basis:'보존된 결산 장부'});}
  for(const m of G.moves||[]){if(m.from!==tid&&m.to!==tid)continue;if(existing.some(x=>x.d===m.d&&x.ref===m.pid&&['move','trade','fa','draft'].includes(x.k)))continue;const from=m.from==null?(/해외 복귀/.test(m.t)?'해외 구단':m.t==='외국인'?'외국인 선수 시장':'무소속'):tnameOn(m.from,m.d),to=m.to==null?(/해외 진출|포스팅/.test(m.t)?'해외 구단':'무소속'):tnameOn(m.to,m.d); /* 거래 날의 이름(검수 11-17 #206) */add({y:m.y??dobj(m.d).y,d:m.d,k:'move',t:`${m.n} · ${m.t} · ${from} → ${to}${m.note?' · '+m.note:''}`,ref:m.pid,source:'legacy-move:'+JSON.stringify([m.d,m.pid,m.t,m.from,m.to,m.note]),basis:'이적 장부'});}
  const kinds={단장:'gm',감독:'mgr',코치:'coach',스카우트:'scout',분석원:'analyst',전력분석:'analyst',은퇴:'retire',영구결번:'retNo'};
  for(const w of G.wire||[]){const k=kinds[w.k];if(w.tid!==tid||!k||existing.some(x=>x.d===w.d&&x.k===k&&(x.ref??null)===(w.ref??null)))continue;add({y:dobj(w.d).y,d:w.d,k,t:w.t,ref:w.ref??null,source:'legacy-wire:'+JSON.stringify([w.d,w.k,w.t,w.ref]),basis:'보존된 리그 소식'});}
  for(const r of retNosOf(tid)){if(!Number.isInteger(r.y))continue;if(existing.some(x=>x.k==='retNo'&&x.y===r.y&&(x.ref===r.pid||x.t.includes(r.name))))continue;add({y:r.y,d:null,k:'retNo',t:`${r.name} ${r.no}번 영구결번 · 지정 연도 ${r.y}년 (지정일 기록 없음)`,ref:r.pid??null,source:'retNo:'+r.y+':'+r.no,basis:'영구결번 장부',dateUnknown:true});}
  return L; }
function clubChron(tid){const A=[...((G.clubHist||{})[tid]||[]),...(G.chron||[]).filter(x=>x&&x.tid===tid)].filter(x=>x&&typeof x==='object'),M=new Map(); /* cafe 12-08 (HahaaASSD, 2057 save): a hole in long-save chronicle arrays crashed the 훈련·육성 page */A.push(...(G.clubHistV?[...legacyClubRescueChron(tid,A),...legacyClubIdentityChron(tid,A)]:legacyClubChron(tid,A)));for(const x of A)M.set(chronIdentity(x),x);return [...M.values()].sort((a,b)=>(a.y-b.y)||((a.d??Infinity)-(b.d??Infinity))||String(a.id||'').localeCompare(String(b.id||''),undefined,{numeric:true}));}
/* 12-04 연대기 요약 (owner-approved): club chronicle entries older than CHRON_SUM_Y seasons of low-value kinds (moves, coach/scout/analyst
   changes, military, draft picks after round 1) become one summary record per club/season/kind with the count and a few names.
   Rules never read these kinds from the chronicle (they use G.moves, plog, dlog, stories); every other kind stays as it was.
   Entries still in G.chron and single entries stay raw. Same for every club, RNG-free, idempotent (summaries merge into themselves).
   Runs on load (migrateDraft) and at each year turn; a new world has nothing that old. */
/* longrun-fix 12-13 (owner): moves and coach changes, the bulk of a long save's chronicle (~580 rows a season league-wide), fold after 10 seasons; the club archive shows them as one line per season (chronSumLine) */
const CHRON_SUM_YK={move:10,coach:10};
function chronSumCut(k){ return G.year-(CHRON_SUM_YK[k]||CHRON_SUM_Y); }
const CHRON_SUM_Y=30, CHRON_SUM_K={move:['이적·계약 기록','건'],coach:['코치진 변동','건'],mil:['병역 기록','건'],scout:['스카우트 변동','건'],analyst:['전력분석원 변동','건'],draft:['신인 지명(2라운드 이후)','명']};
function chronSumName(x){ const m=/^([^\s(·]+)/.exec(String(x.t||'')); return m?m[1]:''; }
function chronSumOk(x,live,cut){ return !!x&&!x.sumN&&Number.isInteger(x.y)&&x.y<Math.max(cut,chronSumCut(x.k))&&!!CHRON_SUM_K[x.k]&&!(x.id&&live.has(x.id))&&!(x.k==='draft'&&/(^|[^0-9])1라운드|1차|우선|창단/.test(String(x.t||''))); }
function chronSummarize(){ if(!G||!G.clubHist||typeof G.clubHist!=='object'||!Number.isInteger(G.year))return 0; const cut=G.year-CHRON_SUM_Y; let n=0, live=null;
  for(const tid of Object.keys(G.clubHist)){ const L=G.clubHist[tid]; if(!Array.isArray(L))continue; if(!L.some(x=>x&&Number.isInteger(x.y)&&CHRON_SUM_K[x.k]&&x.y<chronSumCut(x.k)&&!x.sumN))continue;
    live=live||new Set((G.chron||[]).map(x=>x&&x.id).filter(Boolean));
    const cnt=new Map(); for(const x of L)if(chronSumOk(x,live,cut)){ const k=x.y+':'+x.k; cnt.set(k,(cnt.get(k)||0)+1); }
    const G2=new Map(), out=[]; let cut0=0;
    for(const x of L){ const raw=chronSumOk(x,live,cut), old=!!(x&&x.sumN&&CHRON_SUM_K[x.k]&&x.y<chronSumCut(x.k)); const key=x&&x.y+':'+x.k;
      if(!(raw||old)||(raw&&cnt.get(key)===1&&!L.some(o=>o&&o.sumN&&o.y===x.y&&o.k===x.k))){ out.push(x); continue; }
      let g=G2.get(key); if(!g){ g={y:x.y,k:x.k,tid:x.tid??+tid,n:0,names:[],gm:0}; G2.set(key,g); out.push(g); }
      g.n+=x.sumN||1; g.gm=Math.max(g.gm,x.gm?1:0); for(const nm of (x.sumN?(x.sumL||[]):[chronSumName(x)]))if(nm&&g.names.length<5&&!g.names.includes(nm))g.names.push(nm); if(raw)cut0++; }
    if(!cut0)continue; n+=cut0;
    G.clubHist[tid]=out.map(x=>{ if(!(x&&x.names&&x.n!=null&&!x.id))return x; const [lab,unit]=CHRON_SUM_K[x.k], N=x.names.slice(0,3);
      return {id:'chs:'+x.tid+':'+x.y+':'+x.k,y:x.y,d:null,tid:x.tid,k:x.k,t:`${lab} ${x.n}${unit} (요약)${N.length?' · '+N.join(', ')+(x.n>N.length?' 외':''):''}`,ref:null,gm:x.gm,source:'chronSum:'+x.y+':'+x.k,sumN:x.n,sumL:x.names}; }); }
  if(n){ _chronGame=null; _chronIds=null; _chronSources=null; } return n; }
/* longrun-fix 12-13 (owner): folded move/coach summaries (chronSummarize, older than 10 seasons) read as one line per season, e.g. "2031년 이적 14건 · 코치 교체 3건"; a kind filter still shows each kind's own summary */
function chronSumMerge(C){ const by=new Map(), out=[]; for(const x of C){ if(!(x&&x.sumN&&(x.k==='move'||x.k==='coach'))){ out.push(x); continue; } let g=by.get(x.y); if(!g){ g={y:x.y,d:null,k:'chsum',tid:x.tid,ref:null,n:{}}; by.set(x.y,g); out.push(g); } g.n[x.k]=(g.n[x.k]||0)+x.sumN; }
  for(const g of by.values())g.t=[g.n.move?`이적 ${g.n.move}건`:'',g.n.coach?`코치 교체 ${g.n.coach}건`:''].filter(Boolean).join(' · '); return out; }
function chronArchiveInit(){if(_chronGame===G)return;const B=G.clubHist=G.clubHist||{};_chronIds=new Set();_chronSources=new Map();let seq=G.chronN||0;
  for(const [tid,L] of Object.entries(B))for(const x of L){if(x.id){_chronIds.add(x.id);const n=+String(x.id).replace(/^ch/,'');if(Number.isFinite(n))seq=Math.max(seq,n);}if(x.source)_chronSources.set(tid+':'+x.source,x);}
  const put=x=>{if(!x.id)x.id='ch'+(++seq);if(!_chronIds.has(x.id)){(B[x.tid]=B[x.tid]||[]).push(x);_chronIds.add(x.id);}if(x.source)_chronSources.set(x.tid+':'+x.source,x);};
  for(const x of G.chron||[])put(x);
  if(!G.clubHistV){for(const t of G.teams||[]){const A=B[t.id]||[];for(const x of legacyClubChron(t.id,A))put(x);}G.clubHistV=1;}
  for(const t of G.teams||[])for(const x of [...legacyClubRescueChron(t.id,B[t.id]||[]),...legacyClubIdentityChron(t.id,B[t.id]||[])])put(x);
  G.chronN=seq;_chronGame=G; }
function chron(k,t,ref,tid,opts={}){tid=tid??G.user;if(tid==null)return null;chronArchiveInit();const source=opts.source||(k==='season'?'season:'+G.year:null),old=source&&_chronSources.get(tid+':'+source);if(old)return old;
  const x={id:'ch'+(++G.chronN),y:G.year,d:G.day,tid,k,t,ref:ref??null,gm:opts.gm??(!G.unemp&&tid===G.user?1:0),...(source?{source}:{})};(G.clubHist[tid]=G.clubHist[tid]||[]).push(x);_chronIds.add(x.id);if(source)_chronSources.set(tid+':'+source,x);(G.chron=G.chron||[]).push(x);
  if(G.chron.length>900){const KEEP=new Set(['found','champ','join','fired','season']);let n=0;G.chron=G.chron.filter(e=>{if(n>=100||KEEP.has(e.k))return true;n++;return false;});}return x; }

/* ===== 프랜차이즈 스타: 한 구단에서 5시즌 이상 1군을 뛰고 그 구단 통산 WAR 12 이상(또는 7시즌·WAR 8) ===== */
function teamTenure(p,tid){ const ys=new Set(); let war=0; const y0=G.fd&&G.startY?G.startY:-Infinity; /* 창단 드래프트 게임: 창단 이전 기록은 그 구단 기록이 아니다(fdMine과 같게, 검수 11-09zz) */ for(const h of p.hist){ if(h.src==='import'||h.lvl!=='1군'||h.t!==tid||h.y<y0)continue; if((h.pa||0)>=100||(h.outs||0)>=120)ys.add(h.y); war+=warOf(h,p); } return {n:ys.size,war}; }
function isFranchise(p){ if(!p||p.team==null||p.foreign)return false; if(p.fr&&p.fr.tid===p.team)return true; return frQual(p,p.team); }
function frQual(p,tid){ const T=teamTenure(p,tid); return (T.n>=5&&T.war>=12)||(T.n>=7&&T.war>=8); }
function franchiseCheck(){ for(const p of Object.values(G.players)){ if(p.team==null||p.foreign||(p.fr&&p.fr.tid===p.team))continue; if(isFranchise(p)){ p.fr={tid:p.team,y:G.year};chron('star',`${p.name} 프랜차이즈 스타 등극`,p.id,p.team,{source:'franchise:'+p.id}); if(p.team===G.user){ news('선수',`${p.name}, ${tshort(G.user)}의 프랜차이즈 스타로`,`${teamTenure(p,p.team).n}시즌 동안 한 팀에서 뛰며 통산 WAR ${teamTenure(p,p.team).war.toFixed(1)}을 쌓았습니다. 팬들이 가장 아끼는 선수가 됐습니다.`,2,{ref:p.id}); } } } }
/* 프랜차이즈 스타를 트레이드로 보내면 팬이 크게 반발한다(구단·재정 화면 설명). 트레이드 처리 뒤 부른다(p.fr은 원래 구단 기록) */
function frBacklash(ids){ if(G.unemp)return; const L=(ids||[]).map(id=>G.players[id]).filter(p=>p&&p.team!==G.user&&!p.foreign&&((p.fr&&p.fr.tid===G.user)||frQual(p,G.user))); /* 시즌 말 등록 전이라도 기준을 채운 선수(검수 11-09zz) */ if(!L.length)return; prInit();
  const d=Math.min(12,6+3*(L.length-1)); G.pr.fan=clamp(G.pr.fan-d,0,100); G.pr.press=clamp(G.pr.press-2,0,100); const nm=L.map(p=>p.name).join('·');
  news('팬',`프랜차이즈 스타 ${nm} 트레이드… 팬들 거센 반발`,`${tshort(G.user)}에서 오래 뛴 ${nm}을(를) 내보냈습니다. "구단의 얼굴을 보냈다"는 비판이 쏟아집니다.`,-3,{fanW:2});
  mail('홍보팀',`팬 반발: ${nm} 트레이드`,`프랜차이즈 스타를 트레이드한 데 대한 팬 반발이 큽니다. 팬 여론 악화, 언론 논조 조금 악화.`,{kind:'언론'}); }
/* 은퇴하는 프랜차이즈 스타: 은퇴식, 통산 WAR 25 이상이면 영구결번 */
function legendRetire(p){const tids=new Set([p.team,p.fr&&p.fr.tid,...(p.hist||[]).filter(h=>h.src!=='import'&&h.lvl==='1군').map(h=>h.t)].filter(t=>t!=null&&team(t)));for(const tid of tids){if((p.foreign&&(!retForeignOK(p)||tid!==p.team))||!(frQual(p,tid)||(p.fr&&p.fr.tid===tid)))continue; /* 이미 프랜차이즈 스타로 인정된 선수: 오래된 기록이 보관 한도로 지워져도 그 구단 프랜차이즈 은퇴 */G.frLeg=G.frLeg||[];if(G.frLeg.some(x=>x.tid===tid&&(x.pid===p.id||(x.pid==null&&x.name===p.name&&x.y===G.year))))continue;const T=teamTenure(p,tid);G.frLeg.push({pid:p.id,tid,name:p.name,pos:posLabel(p),y:G.year,n:T.n,war:+T.war.toFixed(1)});wire('은퇴',`${tname(tid)} 프랜차이즈 스타 ${p.name} 은퇴`,{tid,ref:p.id});chron('legend',`${p.name} 은퇴 (${T.n}시즌, WAR ${T.war.toFixed(1)})`,p.id,tid,{source:'legend:'+p.id+':'+G.year});if(tid===G.user&&p.team===tid&&!G.unemp){stop('선수',`${p.name}이(가) 은퇴합니다. ${T.n}시즌 동안 우리 팀에서 통산 WAR ${T.war.toFixed(1)}. 은퇴식은 따로 정합니다.`);news('선수',`${p.name} 은퇴… ${tshort(tid)} 팬들 눈물`,`${T.n}시즌 동안 ${tshort(tid)}을(를) 지킨 ${p.name}이(가) 유니폼을 벗습니다.`,2);}}}
/* ===== 선수단 리더십: 선수들이 투표로 주장을 뽑는다. 주장의 엄격함(기강)과 영향력이 선수단 분위기를 정한다 =====
   기강 지수 S(0~100) = 주장 엄격함 60% + 감독 규율 40% (+단장 요청 보정). 45~65가 알맞고,
   너무 느슨하면(40 미만) 집중력이 떨어지고 기행이 잦아지며, 너무 세면(70 초과) 경직된 플레이와 젊은 선수 불만이 생긴다 */
function leadOf(p){ if(triReading&&!p.lead)p={...p}; initPers(p); if(!p.lead){ const pr=p.pers.pro, tp=p.pers.temp; p.lead={str:clamp(Math.round(pr*.55+tp*.35+hn('lead:str',p.id)*2.5),1,20),cha:clamp(Math.round(p.pers.loy*.3+(p.age-22)*.45+ovr(p)/8+hn('lead:cha',p.id)*2),1,20)}; } return p.lead; } /* 처음 읽을 때 정하되 난수 대신 선수 번호 잡음: 리더 조회 순서가 세계를 바꾸지 않게(안정화 11-14) */
const LEADSTY=s=>s>=15?'엄격한 원칙주의':s>=11?'단호한 편':s>=7?'부드러운 형님형':'자유방임형';
/* 현장 리더는 예상 전력 보기(PROJ_LENS)와 무관하게 오늘 실제로 구단에 있는 선수여야 한다. */
function captainAvailable(p,tid){return !!(p&&p.team===tid&&!p.foreign&&!p.prospect&&!p.ys&&!(p.joinY>G.year)&&!(p.injOut>0)&&!(p.susp>G.day)&&!p.frehab&&!p.hold&&!(p.fLeave>G.day)&&!(p.boy>G.day)&&!milServing(p)&&!(p.ntAway>G.day&&p.ntFrom<=G.day)&&!(typeof sisFlAwayOn==='function'&&sisFlAwayOn(p)));}
function captainPool(tid,why,deputy){ const all=domestic(tid).filter(p=>captainAvailable(p,tid)&&p.age>=25); if(!all.length)return [];
  /* 주장은 적어도 주전급에서: 주전(라인업·선발·필승조) 또는 팀 국내 선수 상위 12명 안. 현장 대행 조회는 라인업을 다시 계산하지 않는다. */ let reg=new Set(); if(!deputy)try{ const d=depth(tid); reg=new Set([...d.start,...d.sp,...d.pen.slice(0,4)].map(x=>x.id)); }catch(e){} const top=new Set([...domestic(tid)].filter(p=>captainAvailable(p,tid)).sort((a,b)=>ovr(b)-ovr(a)).slice(0,12).map(p=>p.id));
  const ps0=all.filter(p=>reg.has(p.id)||top.has(p.id)); const ps=ps0.length>=3?ps0:all;
  /* 선수들은 자기 관리가 되는(프로의식) 고참을 주장으로 뽑는다: 프로의식·연차·나이(29~34세가 가장 많이 뽑힘)·영향력·실력 */
  const ageB=a=>a>=29&&a<=34?6:a>=27?3:a>=35?3:0;
  const sc=p=>teamTenure(p,tid).n*2+ovr(p)*.3+leadOf(p).cha*1.1+((p.pers&&p.pers.loy)||10)*.3+((p.pers&&p.pers.pro)||10)*1.3+(((p.pers&&p.pers.pro)||10)<=7?-(8-((p.pers&&p.pers.pro)||10))*3:0)+ageB(p.age)+ /* 자기 관리가 안 되는 선수(프로의식 7 이하)는 주장 표를 거의 못 받는다 */hn('el'+G.year+(why||''),p.id)*4;
  return ps.map(p=>({p,v:Math.max(1,sc(p))})).sort((a,b)=>b.v-a.v||a.p.id-b.p.id).slice(0,3); }
function captainVotes(L,n){const w=L.map(x=>Math.pow(x.v,4)),tot=sum(w),raw=w.map(x=>n*x/tot),v=raw.map(Math.floor);raw.map((x,i)=>({i,r:x-v[i]})).sort((a,b)=>b.r-a.r||L[a.i].p.id-L[b.i].p.id).slice(0,n-sum(v)).forEach(x=>v[x.i]++);return v;}
function electCaptain(tid,why,quiet){ const L=captainPool(tid,why);if(!L.length)return null;const c=L[0].p; const t=team(tid); const old=t.cap; let S0=null, S1=null; try{ G._cl=null; S0=climateOf(tid).S; }catch(e){} t.cap=c.id;t.capName=c.name; try{ G._cl=null; S1=climateOf(tid).S; }catch(e){}
  if(!quiet&&tid===G.user&&!G.unemp){ const n=domestic(tid).filter(p=>captainAvailable(p,tid)).length; const votes=captainVotes(L,n); const ld=leadOf(c);

    mail('선수단','주장 선출 결과',`선수단 투표로 ${c.name}(${posLabel(c)}, ${c.age}세)이(가) 주장이 됐습니다${why?`(${why})`:''}.\n\n${L.map((x,i)=>`${x.p.name} ${votes[i]}표`).join(' · ')}\n\n리더십 성향: ${LEADSTY(ld.str)} · 선수단 영향력 ${ld.cha>=14?'큼':ld.cha>=9?'보통':'작음'}.${(()=>{ const c=teamCulture(tid); const L=c.L.slice(1).map(x=>x.name); return `\n고참 리더: ${L.join(', ')||'없음'} · 선수단 문화(리더들의 자기 관리) ${c.pro>=14?'좋음 — 젊은 선수들이 따라 배웁니다':c.pro<=8?'느슨함 — 젊은 선수들이 나쁜 습관을 배울 수 있습니다':'보통'}`; })()} ${old!=null&&old!==c.id&&G.players[old]&&G.players[old].team===tid?`전임 ${G.players[old].name}은(는) 주장에서 물러났습니다.`:''}\n\n주장은 선수들이 직접 뽑습니다. 기강이 지나치게 느슨하거나 세면 주장과 면담해 방향을 바꿔 달라고 요청할 수 있습니다.`,{kind:'선수',ref:c.id,face:c.id,acts:[{l:'선수단 리더십',a:'go',v:'train:lead'}]}); }
  if(!quiet&&old!==c.id){const op=old!=null&&G.players[old];chron('cap',`선수단 투표로 ${c.name} 주장 선출${why?` (${why})`:''}${op?` · 전임 ${op.name}`:''}${S0!=null&&S1!=null?` · 기강 ${S0}→${S1}`:''}`,c.id,tid,{source:'captain:'+G.day+':'+c.id});}
  return c; }
/* ===== 리더의 프로의식이 선수단에 퍼진다 =====
   리더 = 주장 + 고참 리더 2명(프로의식·연차·영향력이 높은 27세 이상). 리더들의 프로의식(영향력만큼 가중)이 선수단 문화가 된다.
   젊은 선수일수록 문화를 따라간다: 성장 의지·사고 확률은 '문화가 반영된 프로의식'으로 보고, 해마다 실제 프로의식도 조금씩 문화 쪽으로 옮겨 간다.
   프로의식이 낮은 고참이 리더면 반대로 끌어내린다 */
const _ldC=new Map();
function teamLeaders(tid){ return rosterMemo('L'+tid,()=>teamLeaders0(tid)); } /* 평가 구간에서는 한 번만(01_roster_queries rosterMemo) */
function teamLeaders0(tid){const ps=domestic(tid).filter(p=>captainAvailable(p,tid)&&p.age>=27),cap=captainOf(tid),sig=ps.map(p=>{initPers(p);return [p.id,p.age,p.pers.pro,leadOf(p).cha,p.hist?.length,p.draft?.y,p.acq?.d];}),k=JSON.stringify([G.day,G.mvN||0,cap?.id,sig]),c=_ldC.get(tid);if(c&&c.g===G&&c.k===k&&c.L.every(p=>captainAvailable(p,tid)&&G.players[p.id]===p))return c.L;
  const vs=p=>p.pers.pro*1.2+Math.min(teamTenure(p,tid).n,8)*1.2+leadOf(p).cha*.8+(p.age>=30?3:0),V=new Map(ps.map(p=>[p,vs(p)])),L=[cap,...ps.filter(p=>p!==cap).sort((a,b)=>V.get(b)-V.get(a)||a.id-b.id).slice(0,2)].filter(Boolean);_ldC.set(tid,{g:G,k,L});return L;}
function teamCulture(tid){ const L=teamLeaders(tid); if(!L.length)return {pro:10,w:0,L}; let s=0,ws=0; L.forEach((p,i)=>{ const w=(i===0?1:.5)*clamp(leadOf(p).cha/12,.4,1.5); s+=p.pers.pro*w; ws+=w; }); return {pro:s/ws,w:clamp(ws/1.6,.25,1.2),L}; }
function effPro(p,cultures){
  initPers(p);
  if(p.team==null||p.foreign||p.prospect)return p.pers.pro;
  let c=cultures?.get(p.team);
  if(!c){ c=teamCulture(p.team); cultures?.set(p.team,c); }
  if(c.L.includes(p))return p.pers.pro;
  const sus=p.age<=24?.4:p.age<=28?.25:.12;
  return clamp(p.pers.pro+(c.pro-p.pers.pro)*sus*c.w,1,20);
}
/* 해마다(1월 1일 성장 때): 27세 이하는 실제 프로의식이 문화 쪽으로 한 칸씩 옮겨 갈 수 있다 */
function proDrift(p){ if(p.team==null||p.foreign||p.age>27)return 0; initPers(p); const c=teamCulture(p.team); if(c.L.includes(p))return 0; const d=c.pro-p.pers.pro;
  if(d>=3&&R()<.3*c.w){ p.pers.pro++; return 1; } if(d<=-3&&R()<.22*c.w){ p.pers.pro--; return -1; } return 0; }
function climateOf(tid){ if(!G._cl||G._cl.d!==G.day)G._cl={d:G.day,v:{}}; const C=G._cl.v;
  const t=team(tid); const c=captainOf(tid); const m=G.mgr[tid]; const md=m&&m.disc!=null?m.disc:45;
  const L=c?leadOf(c):{str:9,cha:6}; const adj=(leadAdjOf(tid)||{v:0}).v+fineAdjS(tid); /* 구단 내규(93b_fines): 모든 구단 같은 가산 */ /* 구단 징계로 잡힌 기강: 모든 구단 같은 식(AI는 G.leadAdjT) */
  const tc=t&&t.cap, mid=m&&m.id; { const x=C[tid]; if(x&&x.cap===c&&x.k&&x.k[0]===tc&&x.k[1]===(c&&c.team)&&x.k[2]===L.str&&x.k[3]===L.cha&&x.k[4]===mid&&x.k[5]===md&&x.k[6]===adj)return x; } /* 성능: 타석마다 불리므로 열쇠 문자열을 만들지 않고 값을 그대로 견준다(조건은 예전 열쇠와 같다) */
  const key=[tc,c&&c.id,c&&c.team,L.str,L.cha,mid,md,adj].join(':');
  const S=clamp(Math.round(L.str*5*.6+md*.4+adj),0,100); const w=clamp(L.cha/14,.35,1.3);
  const boost=(S>=45&&S<=65?.4:0)*w-(S<40?1.2*(40-S)/40:0)*w-(S>70?.8*(S-70)/30:0)*w;
  const o={S,w,boost,band:S<40?'loose':S>70?'rigid':S>=45&&S<=65?'good':'ok',key}; Object.defineProperty(o,'k',{value:[tc,c&&c.team,L.str,L.cha,mid,md,adj]}); /* 비교용 값은 저장하지 않는다 */ Object.defineProperty(o,'cap',{value:c}); /* 주장은 선수 객체 참조: 저장(G._cl)에 선수 사본이 들어가면 불러온 뒤 옛 능력치 사본이 남고(x.cap===c도 깨짐) 저장도 커진다. 저장하지 않고 다시 계산한다 */ return C[tid]=o; }
/* 주간: 느슨하면 기행, 너무 세면 젊은 선수 불만. 모든 구단 같은 규칙(사용자 11-14 "AI도 공평하게").
   우리 구단 사고는 단장 결정으로 오고, 다른 구단은 AI 단장이 같은 세 가지 징계 가운데 고른다(aiLeadPick) */
function leadAdjOf(tid){const owner=G.leadAdjTid??G.user,A=tid===owner&&G.leadAdj?G.leadAdj:(G.leadAdjT||{})[tid];return A&&A.until>G.day?A:null;}
function leadAdjSet(tid,a){(G.leadAdjT=G.leadAdjT||{})[tid]=a;if(tid===G.user&&!G.unemp){G.leadAdj=a;G.leadAdjTid=tid;}G._cl=null;}
function leadAdjMigrate(){const T=G.leadAdjT=G.leadAdjT||{},owner=G.leadAdjTid??G.user;if(G.leadAdj&&owner!=null)T[owner]=G.leadAdj;G.leadAdjTid=G.user;G.leadAdj=G.unemp?null:T[G.user]||null;G._cl=null;}
function leadAdjLeave(old){const T=G.leadAdjT=G.leadAdjT||{},owner=G.leadAdjTid??old;if(G.leadAdj&&owner===old)T[old]=G.leadAdj;G.leadAdjTid=G.user;G.leadAdj=G.unemp?null:T[G.user]||null;G._cl=null;}
function leadAdjBoost(tid,v,days){const a=leadAdjOf(tid);leadAdjSet(tid,{v:Math.min(12,Math.max(0,a?.v||0)+v),until:Math.max(a?.until||0,G.day+days)});}
function climateWeek(){ if(period()==='off'||!G.teams)return; if(G.leadAdjT)for(const k of Object.keys(G.leadAdjT))if(!(G.leadAdjT[k]&&G.leadAdjT[k].until>G.day))delete G.leadAdjT[k];
  for(const t of G.teams){ try{ climateWeekT(t.id); }catch(e){} } }
function climateWeekT(tid){ const me=tid===ME(); const cl=climateOf(tid); const ps=domestic(tid).filter(p=>!p.ys&&healthy(p)&&!isAway(p)); if(!ps.length)return;
  if(cl.band==='rigid'){ for(const p of ps)if(p.age<=25||((p.pers&&p.pers.temp)||10)>=14)p.mor=clamp((p.mor??60)-.8,0,100); }
  if(cl.band==='good'){ for(const p of ps)if((p.mor??60)<70)p.mor=clamp((p.mor??60)+.4,0,100); }
  fineWeekMood(tid,ps); /* 엄격한 내규를 싫어하는 선수(93b_fines) */
  const ch=(cl.band==='loose'?.05+.18*(40-cl.S)/40:cl.band==='ok'&&cl.S<45?.03:.01)*fineChMul(tid); if(R()>=ch)return; /* 내규가 있으면 사고 확률이 준다(난수 호출 수는 그대로) */
  const cand=legacyDrawOrder(ps.filter(p=>((p.pers&&p.pers.pro)||10)<=11)); const p=cand[0]||pick(ps); const kinds=[['늦은 귀가','원정 숙소 통금 시간을 넘겨 들어왔습니다'],['SNS 논란','개인 SNS에 올린 글이 팬들 사이에서 논란이 됐습니다'],['훈련 지각','팀 훈련에 늦게 나왔습니다'],['더그아웃 언쟁','경기 중 더그아웃에서 동료와 언성을 높였습니다']]; const [k,d]=pick(kinds); const fk=FINE_KIND[k]; /* 내규 벌금은 징계 선택(벌금·출장 정지·기부·선처)에 따라 물린다(구단주 11-24) */
  if(me)prInit(); const pr=prOf(tid); if(pr)pr.fan=clamp(pr.fan-(k==='SNS 논란'?3:1),0,100);
  if(!me){ const i=aiLeadPick(tid,p,cl); leadDisc(tid,p,i,fk,k); (G.leadLogT=G.leadLogT||[]).push([G.day,tid,p.id,i]); if(G.leadLogT.length>60)G.leadLogT.shift(); if(i===0)try{ wire('구단',`${tshort(tid)}, ${p.name} 출장 정지 5일 자체 징계`,{tid,ref:p.id}); }catch(e){} return; }
  const m=G.mgr[tid]; const mr=m&&!m.interim?(m.disc>=65?`${m.name} 감독은 엄하게 다스려야 한다는 입장입니다.`:m.disc<40?`${m.name} 감독은 선수를 감싸고 싶어 합니다.`:`${m.name} 감독은 구단 판단에 따르겠다고 합니다.`):'';
  evNew('lead',`${p.name} ${k}`,`${p.name}(${posLabel(p)})이(가) ${d}. 선수단 기강이 느슨하다는 말이 나옵니다(기강 지수 ${cl.S}). ${mr} 구단 차원의 징계를 정해 주세요.`,(()=>{ const ft=fineTier(tid,fk), fa=leadFineAmt(tid,p,fk), r=ft?' (구단 내규)':''; return [{l:`구단 징계: 출장 정지 5일${ft?` + 벌금 ${fineWon(fa)}`:''}`,fx:'선수 기분이 크게 내려가고 그 기간 못 뜁니다. 선수단이 한동안 바짝 긴장합니다.'},{l:`구단 징계: 벌금 ${fineWon(fa)}${r}`,fx:`선수 기분이 내려가고 한동안 기강이 조금 잡힙니다.${ft?' 벌금은 선수단 기금으로 갑니다.':''}`},{l:'선처하고 감독에게 맡기기',fx:'선수 기분은 지킵니다. 감독이 엄한 편이면 감독이 직접 다잡습니다. 내규가 있어도 벌금을 물리지 않습니다.'},{l:`구단 징계: 벌금 ${fineWon(fa)} 전액 기부`,fx:'벌금과 같은 징계에 벌금을 기부해 팬 여론이 조금 오릅니다.'}]; })(),{ref:p.id,data:{pid:p.id,fk,w:k},from:'운영팀',def:1}); }
/* 사고 징계 벌금: 내규가 있으면 내규 액수, 없으면 연봉 1%(우리·AI 같은 식) */
function leadFineAmt(tid,p,fk){ return fk&&fineTier(tid,fk)?fineAmt(fk,fineTier(tid,fk)):pdDiscFine(p); }
/* 징계 효과(우리·다른 구단 같은 값). 0 출장 정지 5일, 1 벌금, 2 선처(감독 규율 60 이상이면 감독이 다잡는다) */
function leadDisc(tid,p,i,fk,w){const m=G.mgr[tid]; const rule=!!(fk&&fineTier(tid,fk)); /* 내규가 있으면 벌금은 내규 액수로 선수단 기금(또는 기부), 없으면 예전처럼 연봉 1%를 구단이 걷는다 */
  if(i===0){ p.mor=clamp((p.mor??60)-12,0,100);p.susp=Math.max(p.susp||0,G.day+5);leadAdjBoost(tid,6,45);if(rule)fineHit(tid,p,fk,w);return 'susp'; }
  if(i===1||i===3){ const dn=i===3; p.mor=clamp((p.mor??60)-6,0,100);leadAdjBoost(tid,3,30); if(rule||dn)fineCase(tid,p,fk||'late',w,leadFineAmt(tid,p,fk),dn); else pdDiscipline(p,'lead:'+G.day+':'+p.id,{fine:true}); if(dn){ const pr=prOf(tid); if(pr)pr.fan=clamp(pr.fan+1,0,100); } return dn?'donate':'fine'; }
  p.mor=clamp((p.mor??60)+2,0,100);if(m&&!m.interim&&m.disc>=60){leadAdjBoost(tid,3,30);return 'mgr';}return 'free';}
/* AI 단장의 징계 선택: 사람 단장이 화면에서 보는 것(기강 지수·감독 규율 성향·주전 여부)만으로.
   감독이 엄하면 선처해도 기강이 잡히니 선처, 기강이 많이 무너졌고 주전이 아니면 출장 정지, 그 밖에는 벌금 */
function aiLeadPick(tid,p,cl){ const m=G.mgr[tid]; if(m&&!m.interim&&m.disc>=60)return 2; let reg=false; try{ reg=isRegular(p); }catch(e){}
  return cl.S<30&&!reg?0:1; }
const EVH_LEAD={ pick(e,i){ const p=G.players[e.data.pid]; if(!p)return ''; const fk=e.data.fk, fa=leadFineAmt(G.user,p,fk), r=leadDisc(G.user,p,i,fk,e.data.w);
    if(r==='donate'){ news('구단',`${tshort(G.user)}, ${p.name} 벌금 전액 기부`,`구단은 ${p.name}에게 벌금 ${fineWon(fa)}을(를) 물리고 전액을 기부하기로 했습니다.`,1,{ref:p.id}); return `${p.name}에게 벌금 ${fineWon(fa)}을(를) 물리고 전액 기부했습니다. 기강이 조금 잡히고 팬 여론이 조금 올랐습니다.`; }
    if(r==='susp'){news('구단',`${tshort(G.user)}, ${p.name} 출장 정지 자체 징계`,`구단이 ${p.name}에게 자체 징계를 내렸습니다. 출장 정지는 ${dmd(p.susp)}까지입니다.`,0,{ref:p.id});return `${p.name}에게 자체 징계를 내렸습니다. 출장 정지는 ${dmd(p.susp)}까지이며 기존의 더 긴 정지 기간은 유지합니다. 선수단이 바짝 긴장했습니다.`;}
    if(r==='fine')return fk&&fineTier(G.user,fk)?`${p.name}에게 내규 벌금 ${fineWon(fa)}을 물렸습니다(선수단 기금). 기강이 조금 잡혔습니다.`:`${p.name}에게 벌금 ${money(pdDiscFine(p))}을 물렸습니다. 기강이 조금 잡혔습니다.`;
    const m=G.mgr[G.user]; if(r==='mgr')return `구단은 선처했고, ${m.name} 감독이 선수단 미팅을 열어 직접 다잡았습니다.`; return `${p.name}을(를) 선처했습니다. 감독도 크게 문제 삼지 않았습니다.`; } };
/* 조회는 현재 현장 대표만 반환한다. 선출·이탈 처리는 이적/복무/하루 진행의 변경 경로에서 한다. */
const _capC=new Map();
function captainOf(tid){const t=team(tid);if(!t||t.cap==null)return null;const p=G.players[t.cap];if(captainAvailable(p,tid))return p;const old=_capC.get(tid),mv=G.mvN||0;if(old&&old.g===G&&old.d===G.day&&old.cap===t.cap&&old.mv===mv){if(old.p&&captainAvailable(old.p,tid))return old.p;if(!old.p&&!domestic(tid).some(p=>p.age>=25&&captainAvailable(p,tid)))return null;}const acting=captainPool(tid,'현장 주장 대행',true)[0]?.p||null;_capC.set(tid,{g:G,d:G.day,cap:t.cap,mv,p:acting});return acting;}
function captainTitle(tid,p=captainOf(tid)){const t=team(tid);return p&&t&&t.cap!=null&&t.cap!==p.id?'주장 대행':'주장';}
function captainReconcile(tid,quiet){if(tid==null)return null;const t=team(tid);if(!t||t.cap==null)return null;const old=G.players[t.cap],gone=!old||old.team!==tid||old.foreign;if(!gone&&!milServing(old))return captainOf(tid);const name=old?.name||t.capName||'전임 주장';
  if(gone&&!quiet){for(const p of playersOf(tid))p.mor=clamp((p.mor??60)-2,0,100);if(tid===G.user&&!G.unemp)news('구단',`${tshort(tid)} 주장 ${name} 떠나… 선수단 술렁`,'주장이 팀을 떠나 더그아웃 분위기가 가라앉았습니다.',-1);}
  const next=electCaptain(tid,gone?'전임 주장 이탈':'주장 군 복무',quiet);if(!next)t.cap=null;G._cl=null;_ldC.delete(tid);return next;}
function captainReconcileAll(quiet,fill,quietFill){for(const t of G.teams||[])if(fill&&t.cap==null)electCaptain(t.id,'선수단 주장 선출',quiet||quietFill);else captainReconcile(t.id,quiet);}
function captainMigrate(){captainReconcileAll(true,true);for(const t of G.teams||[]){const p=G.players[t.cap];if(p&&p.team===t.id)t.capName=p.name;delete t.capt;}}

/* ===== 시상: 정규시즌이 끝나면 후보와 투표를 정하고, 발표는 실제 일정대로 한다
   MVP·신인왕은 11월 24일 KBO 시상식(기자단 125명 투표), 골든글러브는 12월 9일(288명 투표).
   투표는 WAR에 홈런·승수 같은 눈에 띄는 기록, 팀 성적, 기자 표심의 흔들림이 섞여 WAR 1위가 지는 '수상 논란'도 나온다 */
function awVote(cands,voters,seed){ if(!cands.length)return []; const sc=cands.map(c=>c.s); const mx=Math.max(...sc); const ex=sc.map(v=>Math.exp((v-mx)*1.6)); const tot=sum(ex);
  const raw=ex.map(e=>voters*e/tot); const fl=raw.map(Math.floor); let left=voters-sum(fl); raw.map((r,i)=>[r-fl[i],i]).sort((p,q)=>q[0]-p[0]).slice(0,left).forEach(([,i])=>fl[i]++);
  cands.forEach((c,i)=>c.v=fl[i]); return cands.sort((p,q)=>q.v-p.v); }
/* 시상 소속: 그해 가장 많이 뛴 구단(이적 뒤 안 뛴 구단으로 가지 않게, 현역·보관 기록 같은 결과, 검수 11-08) */
function awTeamOf(p,h,y){ const yy=y??h.y; let R=(p.hist||[]).filter(r=>r.y===yy&&!r.y2&&r.lvl==='1군'); if(!R.length&&p.arch&&p.arch.rows)R=p.arch.rows.filter(r=>r.y===yy&&r.t!=null); if(!R.length)return h.t??p.team; const by={}; for(const r of R)by[r.t]=(by[r.t]||0)+(r.pa||0)+(r.outs||0); let b=R[R.length-1].t, n=-1; for(const k in by)if(by[k]>n){ n=by[k]; b=+k; } return b; }
/* 시상 표기 소속: KBO 관행은 수상 당시 소속. 소속이 없으면(방출·은퇴) 그해 가장 많이 뛴 구단 */
function awClub(p,h,y){ return p.team!=null&&!p.arch?p.team:awTeamOf(p,h,y); }
/* MVP·신인왕 기자단 점수의 기록 부분(WAR + 눈에 띄는 누적 기록). 시즌 중 레이스 기사·시상 전 예상도 이 식을 쓴다(93_award_race) */
function awBase(x,rk){ const big=x.p.isP?(x.h.w||0)*.06+(x.h.sv||0)*.03+(x.h.hld||0)*.015+(x.h.so||0)*.002:(x.h.hr||0)*.045+(x.h.rbi||0)*.008+(x.h.sb||0)*.005; return x.w+big+(WORLD_BUILD&&rk>=0&&rk<=2?.35:0); }
function awCand(x,extra){ const tt=awTeamOf(x.p,x.h); /* 성적을 낸 구단(검수 11-07: 지금 소속으로 팀 성적 가산) */ const rk=(()=>{ try{ return G.ps.order.findIndex(o=>o.tid===tt); }catch(e){ return 5; } })();
  const b=awBase(x,rk), noise=N(0,.25);
  return {id:x.p.id,name:x.p.name,t:awClub(x.p,x.h),pos:(()=>{ try{ return posLabel(x.p); }catch(e){ return ''; } })(), /* 후보에 오른 때의 포지션(나중에 바꿔도 과거 시상은 그대로, 검수 11-09zz) */line:statLine(x.h,x.p),w:+x.w.toFixed(1),b:+b.toFixed(3) /* 기록 점수(시상 전 예상) */,s:WORLD_BUILD?b+noise+(extra||0):b}; }
/* 신인상 자격(KBO 표창규정 제7조) — 시상과 시즌 중 신인왕 경쟁 기사가 같이 쓴다 */
function awRookieOK(x,y,mainOnly){ if(!mainOnly)return ((x.h.pa||0)+(x.h.outs||0))>0&&proRookie(x.p,y,twRowsBoth(x.p).map(r=>r[0])); /* both two-way sides (review 12-06t); one rule with every rookie check (proRookie, 02_season_totals: imported careers, cafe 12-18) */
  /* mainOnly = the old main-side rule, kept as it was only to count the main N() draws of the rookie ballot (seasonAwards) */
  const HB=(x.p.hist||[]).filter(h=>h.src!=='import'); const joinY=p=>p.draft&&p.draft.y!=null?p.draft.y+1:Math.min(...HB.map(h=>h.y).concat([p.joinY??y,y,y-Math.max(0,(p.svc||0)-1)])); /* 드래프트 다음 해가 입단 첫 시즌이다. 기록이 짧은 옛 선수는 등록 연차도 함께 본다. */
  return !x.p.foreign&&!x.p.ovsExp&&!(G.abroad||[]).some(a=>a.id===x.p.id)&&joinY(x.p)>=y-4&&((x.h.pa||0)+(x.h.outs||0))>0&&(()=>{ const H=HB.filter(h=>h.lvl==='1군'&&h.y<y&&!h.y2); return sum(H.map(h=>h.pa||0))<=60&&sum(H.map(h=>h.outs||0))<=90; })(); } /* 카페 11-11(알중식): 홀드도 누적 기록으로 치고, 기자 표심의 흔들림(표준편차)을 0.45→0.25로 줄여 WAR 1 이상 앞선 후보가 밀리는 일을 줄인다 */
/* GG 수비 출전은 실제 경기 장부 우선. 옛 저장의 확인된 선발·대표포지션 근거는 유지한다. */
/* Golden Glove innings gate (review C1205-01): defensive outs from h.fd when the season line has fielding evidence. null = no fd at all (legacy: games rule).
   Games the fd ledger did not see count as 27 outs only when this year's per-position usage ledger (p.use) shows them, i.e. games before the 11-22 fd update; a season row's total games (may include DH/PH) is no evidence (cross review 12-05). */
function ggPositionOuts(h,pos,gAt,p,y){ const D=h&&h.fd; if(!D)return null; let any=false; for(const k in D)if(k!=='P'&&k!=='DH'&&D[k]&&((D[k].g||0)>0||(D[k].o||0)>0)){any=true;break;} if(!any)return null; const ks=pos==='OF'?['LF','CF','RF']:[pos]; let o=0,g=0; for(const k of ks){ const r=D[k]; if(r){o+=r.o||0;g+=r.g||0;} } const u=p&&p.use, led=!!(u&&u.y===y&&(u.fpos||u.pos)); return o+(led?Math.max(0,(gAt||0)-g)*27:0); }
function ggPositionGames(p,h,y,pos){ const u=p&&p.use, P=u&&u.y===y&&(u.fpos||u.pos); if(P){ if(pos==='OF')return u.fpos&&u.fOf!=null?u.fOf:['LF','CF','RF'].reduce((n,k)=>n+(P[k]||0),0); return P[pos]||0; } return ((['LF','CF','RF'].includes(h.pos)?'OF':h.pos)===pos)?h.g||0:0; }
/* 실제 타이틀 순위의 1위(공동 포함)는 시즌 시상·진행 중 레이스가 같은 자격으로 읽는다. 조회는 저장과 난수를 바꾸지 않는다. */
function awTitleHolders(y){ const tit=new Set(); tit.side=new Map(); try{ for(const [,k,isP,low] of TITLES){ titleWinners(titleBoard(y,k,isP,low,true)).forEach(z=>{ tit.add(z.p.id); if(!tit.side.has(z.p.id))tit.side.set(z.p.id,new Set()); tit.side.get(z.p.id).add(!!isP); }); } }catch(e){} return tit; }
/* review 12-06t: a title qualifies only the side that won it (a two-way HR title does not make his pitching line a pitcher candidate). Sets without .side: any side. */
const awTitHas=(tit,p)=>!!tit&&(tit.side?!!(tit.side.get(p.id)&&tit.side.get(p.id).has(!!p.isP)):tit.has(p.id));
/* review 12-05h: MVP pool counts both sides of a two-way player (p.tw.hist). One entry per player: WAR of both sides added, shown on his better qualifying side.
   A two-way player with no rows on his primary side (e.g. 60 HR, no pitching) still enters. Rows without a two-way side pass through unchanged. No RNG. */
/* review 12-06t: other-side season lines of active and archived two-way players (archived ones too: a player archived before the awards keeps his batting line). */
function awTwSides(y){ const T=new Map(); for(const p of Object.values(G.players)){ if(p.arch||!p.tw||!(p.tw.hist||[]).length)continue; const t=twOtherSeason(p,y); if(t)T.set(p.id,t); }
  for(const id in (G.arch||{})){ if(G.players[id])continue; const a=G.arch[id]; if(!a||!a.tw||!(a.tw.rows||[]).some(r=>r.y===y))continue; const t=twOtherSeason(archP(a),y); if(t)T.set(a.id,t); } return T; }
function awTwLg(T,y,i){ if(i==null)return T; for(const [id,t] of [...T])if(lg2Of(awTeamOf(t.p,t.h,y))!==i)T.delete(id); return T; } /* stage 3: two-way sides of one league */
function awMvpPool(rows,y,qual,T0){ const T=T0||awTwSides(y);
  if(!T.size)return rows.filter(qual); const out=[], seen=new Set();
  for(const x of rows){ const t=T.get(x.p.id); if(!t){ if(qual(x))out.push(x); continue; } seen.add(x.p.id); const S=[x,t].filter(qual).sort((a,b)=>b.w-a.w); if(S.length)out.push({p:S[0].p,h:S[0].h,w:x.w+t.w}); }
  for(const [id,t] of T)if(!seen.has(id)&&qual(t))out.push(t); return out; }
/* Shared eligibility only. Live standings must never run a ballot or write an award. */
function ggSeasonRows(rows,TW,y){ return rows.concat([...TW.values()]).map(x=>TW.has(x.p.id)?{...x,w:playerSeasonWar(x.p,y)}:x); }
function ggPositionPools(RG,y,tit,tg,qP){
  const gpos=x=>{ const u=x.p.use, F=u&&u.y===y&&(u.fpos||u.pos); if(F){ const P={}; for(const k in F){ const kk=['LF','CF','RF'].includes(k)?'OF':k; P[kk]=ggPositionGames(x.p,x.h,y,kk); } let b=null,n=-1; for(const k in P)if(P[k]>n){n=P[k];b=k;} if(b)return b; } const pos=x.h.pos||x.p.pos;return ['LF','CF','RF'].includes(pos)?'OF':pos; };
  const ggQ=(x,pos)=>{ if(awTitHas(tit,x.p))return true; if(pos==='DH')return ((x.h.pp&&x.h.pp.DH)||0)>=Math.floor(Math.round(tg(x)*3.1)*2/3); /* 규정타석 446의 2/3 = 297 */ const gAt=ggPositionGames(x.p,x.h,y,pos), o=ggPositionOuts(x.h,pos,gAt,x.p,y); return o==null?gAt>=Math.round(tg(x)*5/9):o>=tg(x)*15; }; /* 포지션별 출장 정보가 없으면 그 시즌 주 포지션만 전체 출장 수로 본다(지명타자가 포수 후보가 되지 않게, 검수 11-06) */ /* KBO: 그 포지션 수비 720이닝(팀 경기 수×5이닝) 이상 = 9이닝 경기로 80경기 */
  const gposQ=x=>{ const g=gpos(x); if(ggQ(x,g))return g; const n=k=>ggPositionGames(x.p,x.h,y,k); return ['C','1B','2B','3B','SS','DH','OF'].filter(k=>ggQ(x,k)).sort((a,b)=>n(b)-n(a))[0]||null; }; /* 가장 많이 선 자리가 기준 미달이면 기준을 채운 다른 자리로(한 선수 한 자리) */
  const GP={}; for(const pos of ['C','1B','2B','3B','SS','DH'])GP[pos]=RG.filter(x=>!x.p.isP&&gposQ(x)===pos); GP.OF=RG.filter(x=>!x.p.isP&&gposQ(x)==='OF'); GP.P=RG.filter(qP);
  return GP;
}
function seasonAwards(y,order,ps,lgOnly){ const rows=[]; for(const p of Object.values(G.players)){ const h=seasonTotal(p,y,'1군'); if(h)rows.push({p,h,w:warOf(h,p)}); }
  for(const id in (G.arch||{})){ if(G.players[id])continue; const a=G.arch[id]; const R=(a.rows||[]).filter(r=>r.y===y); if(!R.length)continue; const q=archP(a); const h=seasonTotal(q,y,'1군'); if(!h)continue; q.team=h.t;
    rows.push({p:q,h,w:WORLD_BUILD?sum(R.map(r=>r.war||0)):warOf(h,q)}); } /* 이전 시즌 보관 기록도 이력으로 읽어 신인 자격을 현역과 같게 판정하고, 수비 포지션도 넘긴다(검수 11-06) */ /* 시즌 중 리그를 떠난 선수도 같은 성적이면 같은 후보(타이틀과 같은 기준) */
  /* 후보 자격은 KBO 규정대로(2025 KBO 표창규정·골든글러브 기준):
     투수 = 규정이닝(팀 경기 수×1이닝) 또는 10승·30세이브·30홀드 중 하나 / 야수 = 규정타석(팀 경기 수×3.1) / 각 부문 1위(타이틀 홀더)는 자동 후보.
     MVP 후보는 타이틀 홀더와 성적 상위로 투수 8명·야수 10명(실제 2025년 18명) */
  /* stage 3 two-league awards: a league-only pass keeps the players whose award club is in that league */
  if(lgOnly!=null){ const inL=x=>lg2Of(awTeamOf(x.p,x.h,y))===lgOnly; for(let i=rows.length-1;i>=0;i--)if(!inL(rows[i]))rows.splice(i,1); }
  const tg=x=>tgp(awTeamOf(x.p,x.h,y),y)||144; /* 규정 기준 팀 경기 수도 수상 소속 구단으로(검수 11-09zq) */ const tit=awTitleHolders(y), TW=awTwLg(awTwSides(y),y,lgOnly), RG=ggSeasonRows(rows,TW,y); /* Two-way candidates qualify by position and carry total WAR. */
  const qB=x=>!x.p.isP&&((x.h.pa||0)>=Math.round(tg(x)*3.1)||awTitHas(tit,x.p)), qP=x=>x.p.isP&&((x.h.outs||0)>=tg(x)*3||(x.h.w||0)>=10||(x.h.sv||0)>=30||(x.h.hld||0)>=30||awTitHas(tit,x.p));
  const start=Math.max(dnum(y,11,25),G.day+1),end=Math.max(dnum(y,12,5),start+1);
  const A={y,created:G.day,gmT:G.unemp?null:G.user,gg:{},cand:{gg:{}},pend:{mvp:true,gg:true},days:{mvp:Math.max(dnum(y,11,24),G.day+1),gg:Math.max(dnum(y,12,9),end+1)},ggVote:{voters:288,start,end,ballots:{},news:{}}}; /* 후보 발표 뒤 최소 이틀 투표하고, 마감 다음 날 이후 시상한다. 연말이면 다음 해로 이어진다. */
  { const pick=(L,n)=>{ const t=L.filter(x=>awTitHas(tit,x.p)); const rest=L.filter(x=>!awTitHas(tit,x.p)).sort((a,b)=>b.w-a.w); return t.concat(rest).slice(0,Math.max(n,t.length)); };
    const M=awMvpPool(rows,y,x=>qP(x)||qB(x),TW), L=pick(M.filter(x=>x.p.isP),8).concat(pick(M.filter(x=>!x.p.isP),10)), n0=pick(rows.filter(qP),8).length+pick(rows.filter(qB),10).length; /* two-way sides (review 12-05h) */
    A.cand.mvp=awVote(L.map((x,i)=>i<n0?awCand(x):withRng(rngHash('awTwC',y,x.p.id),()=>awCand(x))),125); } /* main N() count stays as before: an extra two-way candidate draws from his own hash */
  /* 신인상(KBO 표창규정 제7조): 그해 입단 또는 최근 5년 이내 입단, 이전 시즌까지 1군 누적 투수 30이닝·타자 60타석 이하, 해외 프로리그 소속 경험 없음(외국인 제외) */
  { const n0=Math.min(8,rows.filter(x=>awRookieOK(x,y,true)).length), RL=awMvpPool(rows,y,()=>true,TW).filter(x=>awRookieOK(x,y)).sort((a,b)=>b.w-a.w).slice(0,8);
    /* both two-way sides (review 12-06t). Main N() count stays as under the old main-side rule: extra candidates draw from their own hash, and a list that got shorter
       (a two-way player's other-side PA now counted) still spends the old draws. Without two-way players RL is the old list, so nothing changes. */
    A.cand.roy=awVote(RL.map((x,i)=>i<n0?awCand(x):withRng(rngHash('awTwR',y,x.p.id),()=>awCand(x))),125); for(let i=RL.length;i<n0;i++)N(0,.25); }
  const voteGG=(pos,L,seats)=>{if(!L.length)return;const C=L.map(x=>ggCandidate(x,pos));A.ggVote.ballots[pos]=ggReporterVote(C,288,seats,y).length; /* 투표지 원본은 읽는 곳이 없어 수만 남긴다(저장 크기) */A.cand.gg[pos]=C;};
  const GP=ggPositionPools(RG,y,tit,tg,qP);
  for(const pos in GP)voteGG(pos,GP[pos],pos==='OF'?3:1);
  /* owner 12-06 (real rule): one Golden Glove position per player per year. A two-way player in two pools stays where he drew more votes (tie: higher score, then P),
     and the other pool is voted again without him so the runner-up can win there. Same for every club; GG votes use hashed u01, no main RNG. */
  for(let again=true;again;){ again=false; const at=new Map(); for(const pos in A.cand.gg)for(const c of A.cand.gg[pos]){ if(!at.has(c.id))at.set(c.id,[]); at.get(c.id).push(pos); }
    for(const [id,ps] of at){ if(ps.length<2)continue; const c=pos=>A.cand.gg[pos].find(z=>z.id===id); const keep=ps.slice().sort((a,b)=>c(b).v-c(a).v||c(b).s-c(a).s||(a==='P'?-1:b==='P'?1:0))[0];
      for(const pos of ps){ if(pos===keep)continue; GP[pos]=GP[pos].filter(x=>x.p.id!==id); if(GP[pos].length)voteGG(pos,GP[pos],pos==='OF'?3:1); else { delete A.cand.gg[pos]; delete A.ggVote.ballots[pos]; } } again=true; break; } }
  /* 수상자(발표 전까지 비공개) */
  const pick=c=>c&&c[0]?{id:c[0].id,name:c[0].name,t:c[0].t,line:c[0].line,v:c[0].v}:null;
  A.mvp=pick(A.cand.mvp); A.roy=pick(A.cand.roy);
  for(const k of ['C','1B','2B','3B','SS','DH','P'])if(A.cand.gg[k])A.gg[k]=pick(A.cand.gg[k]);
  if(A.cand.gg.OF)A.cand.gg.OF.slice(0,3).forEach((c,i)=>{ A.gg['OF'+i]={id:c.id,name:c.name,t:c.t,line:c.line,v:c.v}; });
  if(lgOnly!=null)return A;
  /* owner 12-10 stage 3: with divisions (10+10) each league has its own MVP, 신인왕 and 골든글러브. The pass above still runs (main draws as before);
     the league results come from league-only passes on keyed streams. A.mvp/roy/gg/cand = first league, A.L1 = second league. */
  if(typeof lg2DivOn==='function'&&lg2DivOn(y)){ const S=[0,1].map(i=>withRng(rngHash('awLg2',y,i),()=>seasonAwards(y,null,null,i)));
    for(const k of ['mvp','roy','gg','cand'])A[k]=S[0][k]; A.L1={mvp:S[1].mvp,roy:S[1].roy,gg:S[1].gg,cand:S[1].cand}; A.lgN=[lg2Name(0),lg2Name(1)]; A.ggVote.ballots={...S[0].ggVote.ballots}; }
  if(order&&ps)winterAwardsPrepare(A,awMvpPool(rows,y,()=>true,TW),order,ps);
  (G.awards=G.awards||{})[y]=A;
  const mineC=awSets(A).flatMap(S=>[...(S.cand.mvp||[]),...(S.cand.roy||[])]).filter(c=>c.t===G.user); /* 후보 전원: 득표 상위만 고르면 발표 전 결과가 드러난다(검수 11-09zf) */
  mail('홍보팀',`${y} ${ASSOC.s} 시상식 후보 발표`,`${A.L1?`${A.lgN[1]} MVP 후보 ${(A.L1.cand.mvp||[]).length}명: ${[...(A.L1.cand.mvp||[])].sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(c=>`${awN(c)}(${tshort(c.t)})`).join(', ')||'-'}
${A.lgN[1]} 신인왕 후보 ${(A.L1.cand.roy||[]).length}명: ${[...(A.L1.cand.roy||[])].sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(c=>`${awN(c)}(${tshort(c.t)})`).join(', ')||'-'}

${A.lgN[0]} `:''}MVP 후보 ${(A.cand.mvp||[]).length}명: ${[...(A.cand.mvp||[])].sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(c=>`${awN(c)}(${tshort(c.t)})`).join(', ')||'-'}\n신인왕 후보 ${(A.cand.roy||[]).length}명: ${[...(A.cand.roy||[])].sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(c=>`${awN(c)}(${tshort(c.t)})`).join(', ')||'-'} (이름순)\n\nMVP·신인왕은 ${awDateText(A.days.mvp,y)} ${ASSOC.s} 시상식, 골든글러브는 ${awDateText(A.days.gg,y)}에 발표됩니다.${mineC.length?`\n우리 구단 후보: ${[...new Set(mineC.map(c=>c.name))].join(', ')}`:''}`,{kind:'기록'});
  return A; }
/* award sets: [main] or, with per-league awards, [first league, second league] (each {mvp,roy,gg,cand,lg}) */
function awSets(A){ if(!A)return []; const a={mvp:A.mvp,roy:A.roy,gg:A.gg||{},cand:A.cand||{},lg:A.L1?0:null}; return A.L1?[a,{...A.L1,gg:A.L1.gg||{},cand:A.L1.cand||{},lg:1}]:[a]; }
function awLgTag(A,S){ return A&&A.lgN&&S&&S.lg!=null?A.lgN[S.lg]+' ':''; }
/* 실제 시상일: 결산이 늦으면 다음 날(07_daily 시상은 결산보다 먼저 돈다), 연말을 넘기면 미정(검수 11-09zq) */
/* 수상 소식 속 이름: 보이지 않는 선수 번호를 붙여 동명이인이 아니라 그 선수로 링크한다(플레이 테스트 3차) */
const awN=x=>x?(x.id!=null?pidName({id:x.id,name:x.name}):x.name||''):'';
function awDateText(d,y=G.year){return (dobj(d).y!==y?dobj(d).y+'년 ':'')+dmd(d);}
function cerDay(b){return awDateText(G.day<b?b:G.day+1,dobj(b).y);}
/* 확정된 시상 날짜는 저장한다. 옛 미결 시상도 새해로 이어 가되 투표 과정을 건너뛰지 않는다. */
function awardScheduleFix(A,y=A?.y){if(!A)return null;y=y??G.year;if(A.y==null)A.y=y;if(A.days)return A.days;const base=dnum(y,11,25),V=A.ggVote,made=A.created??(V&&V.start>base?V.start:Math.min(G.day-1,dnum(y,11,23)));A.created=made;
  if(A.pend?.gg){if(!A.ggVote)A.ggVote={voters:288,start:Math.max(base,G.day+1),end:Math.max(dnum(y,12,5),G.day+2),ballots:{},news:{}};const v=A.ggVote;v.news=v.news||{};if(!(v.received>0)&&!Object.keys(v.news).length&&G.day>=v.end){v.start=G.day+1;v.end=Math.max(v.end,v.start+1);}}
  A.days={mvp:Math.max(dnum(y,11,24),made+1),gg:Math.max(dnum(y,12,9),(A.ggVote?.end??made)+1,made+1)};return A.days;}
function awardsDaily(){for(const y of Object.keys(G.awards||{}).map(Number).sort((a,b)=>a-b)){const A=G.awards[y],D=awardScheduleFix(A,y);if(!D)continue;for(const k of ['mvp','winter','gg'])if(k==='winter')winterAwardsDaily(A,y);else if(A.pend?.[k]&&G.day>=D[k]){if(k==='gg'&&A.ggVote)ggVotingDaily();if(dobj(G.day).y>y)withRng(y*1009+(k==='gg'?29:17),()=>awardCeremony(k,y));else awardCeremony(k,y);}}}
function awardChronMigrate(){let n=0;const clean=L=>{const seen=new Set();return (L||[]).filter(x=>{if(x.k!=='award'||x.ref==null)return true;const m=String(x.t||'').match(/\s(\d{4} (?:MVP|신인왕|골든글러브\([^)]*\)))$/);if(!m)return true;const s='award:'+m[1]+':'+x.ref;if(x.source!==s){x.source=s;n++;}const key=x.tid+':'+s;if(seen.has(key)){n++;return false;}seen.add(key);return true;});};G.chron=clean(G.chron);for(const tid in G.clubHist||{})G.clubHist[tid]=clean(G.clubHist[tid]);if(n){_chronGame=null;_chronIds=null;_chronSources=null;}return n;}
function awardHistoryMigrate(){let n=histChampionFix()+histManagerFix()+histMgrPsFix()+awardChronMigrate()+awardResumeMigrate();for(const y in G.awards||{}){const A=G.awards[y];if(A?.pend&&(A.pend.mvp||A.pend.gg)&&!A.days){awardScheduleFix(A,+y);n++;}}return n;}
/* 발표 시점에만 수상자를 공개한다 */
function awShown(A,k){ return A&&!(A.pend&&A.pend[k]); }
/* 시상식 전에 은퇴한 선수의 아직 발표되지 않은 수상(은퇴 기록에 넣어 두었다가 시상식 때 반영) */
function awLabels(A,k,y){ if(!A)return []; return awSets(A).flatMap(S=>k==='mvp'?[['MVP',S.mvp],['신인왕',S.roy]].filter(x=>x[1]).map(([l,x])=>[`${y} ${l}`,x]):Object.entries(S.gg||{}).filter(x=>x[1]).map(([pos,x])=>[`${y} 골든글러브(${pos.startsWith('OF')?'외야수':pos==='P'?'투수':POSS[pos]})`,x])); } /* plan stage 7: both leagues' winners (division seasons), same labels as the ceremony */
/* awLgSet(A,i): league i's awards as a whole award object (i=1 from A.L1); awLgName(A,i): '북부 리그 ' when there are two sets, else '' */
function awLgSet(A,i){ return i===1&&A&&A.L1?{...A,mvp:A.L1.mvp,roy:A.L1.roy,gg:A.L1.gg||{},cand:A.L1.cand||{},pred:A.L1.pred||null,L1:null,_l1:1}:{...A,L1:null}; }
function awLgName(A,i){ if(!(A&&A.L1))return ''; return ((A.lgN&&A.lgN[i])||lg2Name(i))+' '; }
function awPendFor(p){const L=[];for(const y of Object.keys(G.awards||{}).map(Number)){const A=G.awards[y];if(!A?.pend)continue;for(const k of ['mvp','gg'])if(A.pend[k])for(const [l,x] of awLabels(A,k,y))if(x.id===p.id)L.push(l);}return L;}
/* 해외에 나가 있는 국내 선수의 보관 정보(pj)에 수상 이력을 더한다. 돌아오면 그 정보로 선수가 되살아나 이력이 이어진다 */
function awAbroad(id,label,tid){ const a=(G.abroad||[]).find(r=>r.id===id&&!r.back&&r.pj); if(!a)return false; let q; try{ q=JSON.parse(a.pj); }catch(e){ return false; }
  if(!(q.aw=q.aw||[]).includes(label)){q.aw.push(label);try{story(q,label,'award');}catch(e){}} a.pj=JSON.stringify(q); (a.aw=a.aw||[]).includes(label)||a.aw.push(label); { const ar=G.arch&&G.arch[id]; if(ar){ (ar.aw=ar.aw||[]).includes(label)||ar.aw.push(label); } } /* 시상 화면에서 여는 보관 선수 카드에도(검수 11-08) */ const t=tid===undefined?a.from:tid;if(t!=null)chron('award',`${a.name} ${label}`,id,t,{source:'award:'+label+':'+id}); return true; }
function awNowClub(x,y){const p=G.players[x.id];if(p&&p.team!=null&&!p.arch)return p.team;let q=p;try{if(!q&&G.arch?.[x.id])q=archP(G.arch[x.id]);if(!q){const a=(G.abroad||[]).find(a=>a.id===x.id&&a.pj&&!a.back);if(a)q=JSON.parse(a.pj);}const h=q&&seasonTotal(q,y,'1군');if(h)return awTeamOf(q,h,y);}catch(e){}return x.t??null;}
/* 시상은 선수별 전달과 행사 발표를 따로 완료한다. label/지급 원장은 반복 실행의 영수증이다. */
function awReceipt(id,label){if((G.players[id]?.aw||[]).includes(label)||(G.arch?.[id]?.aw||[]).includes(label)||(G.legends||[]).some(r=>(r.pid??r.id)===id&&(r.aw||[]).includes(label)))return true;for(const a of G.abroad||[])if(a.id===id){if((a.aw||[]).includes(label))return true;try{if((JSON.parse(a.pj).aw||[]).includes(label))return true;}catch(e){}}return false;}
function awardCopySync(A,y){const L=G.last;if(!L||L.y!==y||!L.awards||L.awards===A||JSON.stringify(L.awards)===JSON.stringify(A))return 0;L.awards=JSON.parse(JSON.stringify(A));return 1;}
function awOptionPending(id,y){const p=G.players[id],o=p&&p.opt;return !!((G.optLed||[]).some(x=>x.pid===id&&x.y===y&&!x.paid)||o&&o.c==='gg'&&o.a>0&&!(o.from>y)&&!(o.until<y)&&o.paidY!==y&&p.ctT!=null);}
function awardResumeMigrate(){let n=0;for(const ys in G.awards||{}){const y=+ys,A=G.awards[ys];if(!A?.pend)continue;for(const k of ['mvp','gg']){const P=A.delivery?.[k];if(P?.done){if(A.pend[k]){A.pend[k]=false;n++;}continue;}if(A.pend[k]||P||!Number.isFinite(A.cd?.[k]))continue;const L=awLabels(A,k,y),has=L.some(([l,x])=>awReceipt(x.id,l)),missing=L.some(([l,x])=>!awReceipt(x.id,l)),unpaid=k==='gg'&&L.some(([l,x])=>awReceipt(x.id,l)&&awOptionPending(x.id,y));if(!has||!missing&&!unpaid)continue;
  const published=(G.cerNew?.y===y&&G.cerNew.k===k)||(G.mail||[]).some(m=>(m.acts||[]).some(a=>a.a==='cerOpen'&&a.v===y+':'+k)),D={d:A.cd[k],prepared:true,delivered:{},errors:{},news:published?{mvp:true,roy:true,gg:true}:{},mail:published};for(const[l,x]of L)if(awReceipt(x.id,l)&&!(k==='gg'&&awOptionPending(x.id,y)))D.delivered[l+':'+x.id]=true;(A.delivery=A.delivery||{})[k]=D;A.pend[k]=true;A.days=A.days||{mvp:A.cd.mvp??dnum(y,11,24),gg:A.cd.gg??dnum(y,12,9)};n++;}n+=awardCopySync(A,y);}return n;}
function awardCeremony(k,y=G.year){const A=G.awards&&G.awards[y];if(!A||!A.pend)return;let D=A.delivery&&A.delivery[k];if(D&&D.done){A.pend[k]=false;awardCopySync(A,y);return;}if(!A.pend[k])return;
  D=(A.delivery=A.delivery||{})[k]=D||{d:G.day,delivered:{},errors:{},news:{}};D.delivered=D.delivered||{};D.errors=D.errors||{};D.news=D.news||{};(A.cd=A.cd||{})[k]=D.d;
  const lst=awSets(A).flatMap(S=>k==='mvp'?[['MVP',S.mvp,S.cand.mvp],['신인왕',S.roy,S.cand.roy]]:Object.entries(S.gg).map(([pos,x])=>[`골든글러브(${pos.startsWith('OF')?'외야수':pos==='P'?'투수':POSS[pos]})`,x,pos.startsWith('OF')?S.cand.gg.OF:S.cand.gg[pos]])); /* stage 3: both leagues' winners (same labels) */
  if(!D.prepared){for(const[lab,x,C]of lst){if(!x)continue;for(const c of C||[]){c.t=awNowClub(c,y);if(c.mg===undefined){const m=mgrOf(c.t);c.mg=m&&!m.interim?m.name:'';}}x.t=awNowClub(x,y);}D.prepared=true;}
  const me=ME(),ours=tid=>me!=null&&tid===me,mine=lst.filter(([lab,x])=>x&&ours(x.t)).map(([lab,x])=>x.name+' '+lab);
  for(const[lab,x,C]of lst){if(!x)continue;const key=y+' '+lab+':'+x.id;if(D.delivered[key])continue;try{const p=G.players[x.id],tt=x.t;if(k==='gg')optLedPay(x.id,y,x.name);if(p){const added=addAward(p,`${y} ${lab}`,tt);if(added!==false&&(A.winter||ours(tt)))p.mor=clamp((p.mor??60)+6,0,100);if(k==='gg')optAward(p,y);}
    else if(awAbroad(x.id,`${y} ${lab}`,tt)){} /* 시상식 전에 해외로 떠난 선수: 해외 보관 정보(복귀 때 되살아나는 선수 정보)에 넣는다 */
    else { const ar=G.arch&&G.arch[x.id]; if(ar){ (ar.aw=ar.aw||[]).includes(`${y} ${lab}`)||ar.aw.push(`${y} ${lab}`); } /* 시상식 전에 방출·은퇴로 지워진 선수: 보관 기록에 */
      const r=(G.legends||[]).find(r=>(r.pid??r.id)===x.id); if(r&&!(r.aw||[]).includes(`${y} ${lab}`)){ r.awP=(r.awP||[]).filter(l=>l!==`${y} ${lab}`); (r.aw=r.aw||[]).push(`${y} ${lab}`); /* 후보 발표 전에 은퇴한 선수도(awP 없음, 검수 11-09zp) */ if(lab==='MVP')r.mvp++; if(lab.includes('골든'))r.gg++; { const o=(G.ob||[]).find(o=>o.fid===x.id||o.pid===x.id); if(o){ o.awards=(o.awards||0)+1; } }
      if(!r.hof&&hofQual(r.warExact??r.warA??r.war,r.mvp,r.gg,r.sv,r.hld)){ r.hof=true; { const o=(G.ob||[]).find(o=>o.fid===x.id||o.pid===x.id); if(o)o.hof=true; } /* OB 카드도 헌액·수상 반영(검수 11-08) */ news('기록',`${r.name}, 명예의 전당 헌액`,`은퇴한 ${r.name}이(가) 마지막 시즌 ${lab} 수상으로 명예의 전당 기준을 채웠습니다.`,0); } } }
    if(tt!=null)chron('award',`${p?p.name:x.name} ${y} ${lab}`,x.id,tt,{source:'award:'+y+' '+lab+':'+x.id});
    /* WAR 1위가 표에서 졌으면 논란 기사 */
    if(C&&C.length>1&&k==='mvp'){ const top=[...C].sort((a,b)=>b.w-a.w)[0]; if(top.id!==x.id&&top.w-C[0].w>=.8)news('기록',`${lab} 수상 논란: WAR 1위 ${awN(top)} 대신 ${awN(x)}`,`WAR ${top.w}의 ${awN(top)}이(가) ${C.find(c=>c.id===top.id).v}표에 그쳤습니다. 기자단 표심이 눈에 띄는 기록 쪽으로 기울었다는 분석입니다.`,0); }
    D.delivered[key]=true;delete D.errors[key];}catch(e){D.errors[key]=String(e&&e.message||e);}}
  if(Object.keys(D.errors).length){awardCopySync(A,y);return;}
  A.pend[k]=false;try{
  if(k==='mvp'&&A.L1){const S1=awSets(A)[1];if(S1.mvp&&!D.news.mvp1){news('선수',`${awN(S1.mvp)}, ${y} ${A.lgN[1]} MVP`,`${tname(S1.mvp.t)}의 ${awN(S1.mvp)}이(가) 1위표 ${S1.mvp.v}표를 받아 ${A.lgN[1]} MVP를 차지했습니다. ${S1.mvp.line}.${awPredLine(awLgSet(A,1),'mvp')}`,ours(S1.mvp.t)?3:0,{ref:S1.mvp.id,fanW:ours(S1.mvp.t)?2:0,act:{l:'시상 결과',a:'awOpen',v:String(y)}});D.news.mvp1=true;}if(S1.roy&&!D.news.roy1){news('선수',`${awN(S1.roy)}, ${y} ${A.lgN[1]} 신인왕`,`${tname(S1.roy.t)}의 ${awN(S1.roy)}이(가) ${S1.roy.v}표로 ${A.lgN[1]} 신인왕에 올랐습니다.`,ours(S1.roy.t)?2:0,{ref:S1.roy.id,act:{l:'시상 결과',a:'awOpen',v:String(y)}});D.news.roy1=true;}}
  if(k==='mvp'){if(A.mvp&&!D.news.mvp){news('선수',`${awN(A.mvp)}, ${y} ${A.L1?A.lgN[0]:'정규시즌'} MVP`,`${tname(A.mvp.t)}의 ${awN(A.mvp)}이(가) 1위표 ${A.mvp.v}표를 받아 MVP를 차지했습니다. ${A.mvp.line}.${awPredLine(A,'mvp')}`,ours(A.mvp.t)?3:0,{ref:A.mvp.id,fanW:ours(A.mvp.t)?2:0,act:{l:'시상 결과',a:'awOpen',v:String(y)}});D.news.mvp=true;}if(A.roy&&!D.news.roy){news('선수',`${awN(A.roy)}, ${y} ${A.L1?A.lgN[0]+' ':''}신인왕`,`${tname(A.roy.t)}의 ${awN(A.roy)}이(가) ${A.roy.v}표로 신인왕에 올랐습니다.`,ours(A.roy.t)?2:0,{ref:A.roy.id,act:{l:'시상 결과',a:'awOpen',v:String(y)}});D.news.roy=true;}}
  else if(!D.news.gg){const GA=awSets(A).flatMap(S=>Object.values(S.gg)),gg=GA.filter(x=>ours(x.t));news('선수',me==null?`${y} 골든글러브 수상자 발표`:gg.length?`${y} 골든글러브: ${tshort(me)} ${gg.length}명 수상`:`${y} 골든글러브, ${tshort(me)} 수상자 없어`,(me==null?GA.filter(Boolean).map(awN).join(', '):gg.length?`${gg.map(awN).join(', ')}이(가) 황금장갑을 꼈습니다.`:'우리 구단은 수상자를 내지 못했습니다.')+awPredLine(A,'gg'),me==null?0:gg.length>=3?2:gg.length?1:-1,{act:{l:'시상 결과',a:'awOpen',v:String(y)}});try{starAwardsNews(y);}catch(e){}D.news.gg=true;}
  if(k==='gg')optLedDone(y);
  if(!D.mail){G.cerNew={y,k,d:D.d};mail('홍보팀',`${y} ${k==='mvp'?`${ASSOC.s} 시상식(MVP·신인왕)`:'골든글러브 시상식'}`,`오늘 ${k==='mvp'?`${ASSOC.s} 시상식`:'골든글러브 시상식'}이 열렸습니다.${mine.length?` 우리 구단 수상: ${mine.join(', ')}.`:me==null?' 시상 결과를 기록했습니다.':' 우리 구단 수상자는 없습니다.'}\n\n시상식 화면에서 후보와 투표 결과를 확인할 수 있습니다.`,{imp:true,kind:'기록',...(mine.length?{cat:'must'}:{}),acts:[{l:'시상식 보기',a:'cerOpen',v:`${y}:${k}`}]});D.mail=true;}D.done=true;delete D.publishError;awardCopySync(A,y);}
  catch(e){A.pend[k]=true;D.publishError=String(e&&e.message||e);awardCopySync(A,y);throw e;}}
/* 창단 드래프트 게임: 같은 구단 번호라도 창단 이전 기록은 우리 구단 기록이 아니다 */
/* 사람의 소속과 무관한 같은 결번 기준. 추정 경력과 창단 이전 타 구단 기록은 제외한다. */
function retNoRule(){const war=retWarT();return {war,seasons:war>=60?10:8};}
function retNoStats(p,tid){const years=new Set();let war=0,sv=0,hld=0;const first=G.fd&&G.startY?G.startY:-Infinity;for(const [h,q] of twRowsBoth(p)){if(h.src==='import'||h.lvl!=='1군'||h.y2||h.t!==tid||h.y<first||!careerPlayed(h))continue;war+=warOf(h,q);years.add(h.y);if(q&&q.isP){sv+=h.sv||0;hld+=h.hld||0;}} /* both two-way sides (review 12-06t) */const kwar=war,ovs=ovsWarFrom(twReal(p),tid);war+=ovs;return {war,kwar,ovs,ys:years.size,years:[...years].sort((a,b)=>a-b),...(WORLD_BUILD||!(sv||hld)?{}:{sv,hld})};}
/* 이 구단에서 해외로 나가 1군(MLB·NPB)에서 쌓은 WAR: 영구결번 판단에 더한다(커뮤니티 건의 11-11). NPB는 리그 수준을 감안해 70%만. 마이너·2군 기록과 시즌 수는 넣지 않는다 */
function ovsWarFrom(p,tid){ let w=0; for(const a of G.abroad||[]){ if(a.id!==p.id||a.foreign||a.from!==tid)continue; for(const line of a.lines||[])for(const l of ovsParts(line)){ if(l.lvl!=='MLB'&&l.lvl!=='NPB')continue; let v=0; try{ const {x,...row}=l;v=warOf({...row,y:row.y??line.y},p); }catch(e){} if(Number.isFinite(v))w+=v*(l.lvl==='MLB'?1:.7); } } return w; }
function recordRetirement(p,c){const ids=new Set([p.team,p.faFrom,p.relT,...Object.keys(c.byTeam).map(Number)].filter(t=>t!=null&&team(t)));for(const tid of ids){const T=retNoStats(p,tid),where=p.team===tid?'현역 은퇴':'출신 선수 현역 은퇴';chron('retire',`${p.name} ${where} · 통산 1군 WAR ${c.war.toFixed(1)}${T.ys?` · ${tshort(tid)} ${T.ys}시즌 WAR ${T.war.toFixed(1)}`:''}`,p.id,tid,{source:'retire:'+p.id+':'+G.year});}}

function fdMine(p){ if(!G.fd||!G.startY)return null; let war=0; const ys=new Set(); for(const [h,q] of twRowsBoth(p)){ if(h.lvl!=='1군'||h.t!==G.user||h.y<G.startY||!careerPlayed(h))continue; war+=warOf(h,q); ys.add(h.y); } return ys.size?{war:+war.toFixed(1),ys:ys.size}:null; }
function retireRecord(p){ const c=careerOfAll(p); /* two-way: both sides (review 12-06t) */p.retY=G.year;legendRetire(p);try{ legRetireNews(p); }catch(e){} /* club legend (29f) */recordRetirement(p,c); const aw=p.aw||[]; const awP=awPendFor(p),counts=hofAwardCounts(aw);
  const rec={name:p.name,isP:p.isP,pos:p.isP?posLabel(p):POSK[p.pos],y:G.year,age:p.age,seasons:c.seasons.size,teams:[...c.teams],war:+c.war.toFixed(1),warExact:c.war,pa:c.pa,h:c.h,hr:c.hr,rbi:c.rbi,sb:c.sb,outs:c.outs,ip:c.outs/3,w:c.w,sv:c.sv,...(!WORLD_BUILD&&c.hld?{hld:c.hld}:{}),so:c.so,id:p.id,awP,aw:aw.slice(-12),mvp:counts.mvp,gg:counts.gg,awRegV:1,no:jno(p),mineTid:G.user,
    mine:fdMine(p)||(G.fd?null:c.byTeam[G.user]?{war:+c.byTeam[G.user].war.toFixed(1),ys:c.byTeam[G.user].ys.size}:null)}; { const nu=noAt(p,G.user); if(nu!=null&&rec.mine)rec.noU=nu; } /* 나중에 영구결번으로 지정할 때 쓸 우리 구단 등번호 */
  { const miss=Math.max(0,(p.svc||0)-rec.seasons); if(miss){ const add=miss*clamp((p.pot-45)/5,0,4.5); rec.warA=rec.war; /* 실제 기록(통산 순위용) */ rec.seasons+=miss; rec.war=+(rec.war+add).toFixed(1); rec.est=true;
      if(p.team===G.user&&c.teams.size<=1&&!G.fd){ rec.mine=rec.mine||{war:0,ys:0}; rec.mine.war=+(rec.mine.war+add).toFixed(1); rec.mine.ys+=miss; } } } /* 게임 시작 전 경력은 연차와 잠재력으로 추정 */
  if(rec.war>=8||rec.aw.length||awP.length||!WORLD_BUILD&&hofPenMet(rec.sv,rec.hld)){ rec.pid=rec.pid??p.id; (G.legends=G.legends||[]).push(rec); if(G.legends.length>300){ const i=G.legends.findIndex(x=>!x.hof&&!x.retNo&&!x.canRetNo&&!(x.mine&&x.mine.ys)); if(i>=0)G.legends.splice(i,1); } } /* 넘치면 명예의 전당·결번·우리 구단 기록이 아닌 오래된 것부터 지운다 */
  rec.retByTeamFull=!rec.est&&!(p.hist||[]).some(h=>h.lvl==='1군'&&h.y2);rec.retByTeam={};for(const tid of new Set([...c.teams,...(G.abroad||[]).filter(a=>a.id===p.id&&!a.foreign).map(a=>a.from)].filter(t=>t!=null&&team(t))))rec.retByTeam[tid]={...retNoStats(p,tid),no:noAt(p,tid)};
  const hof=hofMetOf(p,c).met; /* the same test as the upcoming list (owner QC 12-18 #4) */
  if(hof){ rec.hof=true; mail('홍보팀',`${rec.name}, 명예의 전당 헌액`,`${rec.name}이(가) 은퇴와 함께 명예의 전당에 올랐습니다. 통산 ${rec.seasons}시즌 · WAR ${rec.war}${rec.isP?` · ${rec.w}승 ${rec.sv}세이브${rec.hld?` ${rec.hld}홀드`:''}`:` · ${rec.h}안타 ${rec.hr}홈런`}${rec.mvp?` · MVP ${rec.mvp}회`:''}${rec.gg?` · 골든글러브 ${rec.gg}회`:''}.`,{kind:'기록'}); if(rec.mine&&rec.mine.ys>=5)news('선수',`${tshort(G.user)} 레전드 ${rec.name}, 명예의 전당으로`,`구단 역사에 남을 선수가 명예의 전당에 올랐습니다.`,2,{fanW:2}); }
  const basis=retNoStats(p,G.user),rule=retNoRule(),ownNo=noAt(p,G.user);if(retNoMet(basis,rule)&&Number.isInteger(ownNo)&&ownNo>=0&&ownNo<=99){rec.retNoBasis={war:+basis.war.toFixed(1),ys:basis.ys,...(basis.ovs?{ovs:+basis.ovs.toFixed(1)}:{}),...(retPenMet(basis)?{sv:basis.sv||0,hld:basis.hld||0}:{})};rec.retNoRule={...rule};rec.mine={...rec.retNoBasis}; rec.canRetNo=true; rec.tid=G.user; rec.pid=rec.pid??p.id; rec.no=ownNo; /* 결번은 그 구단에서 단 번호(검수 11-09zp) */ if(!G.ob){ mail('홍보팀',`${rec.name} 영구결번 검토`,`${rec.name}이(가) 우리 구단에서 ${rec.mine.ys}시즌 동안 WAR ${rec.mine.war}${retPenMet(rec.mine)?` · ${retPenWhy(rec.mine)}`:''}를 남기고 은퇴합니다. 등번호 ${rec.no}번을 영구결번으로 지정하면 팬들이 크게 반길 것입니다.`,{imp:true,kind:'기록',acts:[{l:`${rec.no}번 영구결번 지정`,a:'retNo',v:'p'+rec.pid}]}); }  }
  aiRetireNumbers(p,c,rec);
  try{ aiRetCeremony(p,rec); }catch(e){} /* AI 은퇴식(09r) */
  return rec; }
/* AI도 실제 구단별 공헌으로만 결번을 지정한다. 통산 추정 WAR·귀속 불명 번호는 심사에 쓰지 않는다. */
function aiRetireNumbers(p,c,rec){
  const wins=new Map(); const win=(tid,y)=>{ if(tid==null||!Number.isInteger(y))return; if(!wins.has(tid))wins.set(tid,new Set()); wins.get(tid).add(y); };
  for(const h of G.history||[])win(h.champ,h.y);
  for(const h of Object.values(G.champEvents||{}))win(h.tid,h.y); /* 구단·연도가 명시된 우승만 */
  if(G.ps&&G.ps.champ!=null)win(G.ps.champ,G.year);
  const rule=retNoRule();for(const key in c.byTeam){ const tid=+key, T=retNoStats(p,tid);
    if(!Number.isInteger(tid)||!team(tid)||tid===ME()||!Number.isFinite(T.war))continue;
    const disc=!retNoMet(T,rule)&&aiRetDiscPick(p,tid,T); if(!disc&&!retNoMet(T,rule))continue;
    const years=new Set(T.years);
    const cy=[...(wins.get(tid)||[])].filter(y=>years.has(y)).sort((a,b)=>a-b);
    const no=noAt(p,tid); if(!Number.isInteger(no)||no<0||no>99)continue;
    const O=G.orgT=G.orgT||{}, state=O[tid]=O[tid]||{};
    const L=tid===G.user?(G.retNos=G.retNos||[]):(state.retNos=state.retNos||[]);
    if(L.some(r=>r.no===no||r.pid===p.id))continue; /* 동일 번호의 중복 결번·동일 인물 재지정 금지 */
    if(tid===G.user)state.retNos=L; /* 야인일 때도 옛 구단 목록과 같은 장부 */
    if(disc&&p.team!==tid)ledger(tid,'etc',RET_DISC.cash); /* former club: no ceremony there, pays at designation (12-05 P2) */
    const ob=(G.ob||[]).find(o=>o.fid===p.id), row={tid,no,name:p.name,pid:p.id,ob:ob?ob.id:null,y:G.year,war:+T.war.toFixed(1),ys:years.size,champYears:cy,rule:{...rule},auto:true,...(!disc&&T.war<rule.war&&retPenMet(T)?{sv:T.sv||0,hld:T.hld||0}:{}),...(disc?{disc:true,grade:disc.grade,...(disc.fx?{fx:true,e:disc.fx.e,avg:disc.fx.avg}:{})}:{})}; L.push(row);
    (rec.retNos=rec.retNos||[]).push({tid,no,y:G.year});
    if(ob){ ob.retNo=true; (ob.retNos=ob.retNos||[]).push({tid,no,y:G.year}); }
    for(const q of Object.values(G.players))if(q.team===tid&&q.id!==p.id&&q.no===no){ q.noT=null; jno(q); }
    const title=`${tshort(tid)}, ${p.name}의 ${no}번 ${disc?'구단 지정 ':''}영구결번`;
    wire('영구결번',title,{tid,ref:p.id,...(disc?{x:{disc:true,p:p.name,n:no,w:+T.war.toFixed(1),y:years.size,r:rule.war,...(disc.fx?{e:disc.fx.e,fx:true}:{})}}:{})});
    chron('retNo',`${title} (${years.size}시즌 · WAR ${T.war.toFixed(1)}${!disc&&retPenMet(T)?` · ${retPenWhy(T)}`:''} ${cy.length?` · 한국시리즈 우승 ${cy.join('·')}년`:''})`,p.id,tid,{source:'retNo:'+G.year+':'+no});
    const event=G.chron[G.chron.length-1]; if(event&&event.ref===p.id&&event.tid===tid)event.gm=0;
  }
}
/* 등번호: 선수마다 하나(p.no). 처음 볼 때 정해 두고, 같은 구단 안에서는 겹치지 않으며 우리 구단 영구결번은 쓰지 않는다. 팀을 옮겨 겹치면 새 구단에서 다시 고른다 */
function playerReservedNos(tid){ const base=retNosOf(tid), lore=clubLoreReservedNos(tid); return lore.length?base.concat(lore):base; }
function teamNos(tid,exc){ const S=new Set(); if(tid==null)return S; for(const q of Object.values(G.players))if(q.team===tid&&q!==exc&&q.no!=null)S.add(q.no); for(const r of playerReservedNos(tid))S.add(r.no); return S; }
/* 구단의 영구결번: 맡고 있으면 G.retNos, 떠난 구단은 G.orgT에 둔 것. 누가 맡든 그 구단 번호는 쓰지 않는다(검수 11-09zp) */
function retNosOf(tid){ return tid===G.user?(G.retNos||[]):((G.orgT||{})[tid]||{}).retNos||[]; }
/* 그 구단에서 단 등번호: 지금 구단이면 p.no, 떠난 구단이면 옮길 때 남긴 p.noBy */
function noAt(p,tid){ return p.noT===tid&&p.no!=null?p.no:p.noBy&&p.noBy[tid]!=null?p.noBy[tid]:null; }
/* Two teammates can both hold a number for the club (review 4): a player who left to no club (FA unsigned, release, overseas) keeps p.no/noT, the club gives that number to someone else, then he comes back.
   Order-free rule: the user-set number (noLk) keeps it, then more seasons with the club, then the lower id; the other one picks a new number below. */
function jnoKeeps(p,q,tid){ const a=p.noLk===tid, b=q.noLk===tid; if(a!==b)return a; const sa=noPrefSeas(p,tid), sb=noPrefSeas(q,tid); if(sa!==sb)return sa>sb; return String(p.id)<String(q.id); }
function jnoClash(p){ const tid=p.team; for(const q of Object.values(G.players))if(q&&q!==p&&q.team===tid&&q.no===p.no&&q.noT===tid&&!jnoKeeps(p,q,tid))return true; return false; }
function jno(p){ if(!p)return null; if(p.twV&&typeof twReal==='function')p=twReal(p); /* cafe 12-17: an 이도류 view (twFlat copy / twView proxy) wears the real player's number; it used to clash with him and draw another */ if(p.no!=null&&(p.noT===p.team||p.team==null)&&(clubLoreKeepOk(p)||!clubLoreReservedNos(p.team).some(r=>r.no===p.no))&&(p.team==null||!jnoClash(p)))return p.no;
  const used=teamNos(p.team,p); let n=p.no!=null&&!used.has(p.no)?p.no:1+Math.floor(u01('jno',p.id)*99); let g=0; while(used.has(n)&&g++<100)n=(n+1)%100; /* 0번까지 돌아본다(KBO 0~99, 검수 11-09zz) */ if(p.team!=null){ if(p.noT!=null&&p.no!=null)(p.noBy=p.noBy||{})[p.noT]=p.no; p.no=n; p.noT=p.team; } return n; }
/* 등번호 고치기(유저 편집). 0~99, 같은 구단 선수와 겹치면 안 되고 그 구단 영구결번은 쓸 수 없다. 이름은 22c_cosmetic.js(setPlayerName). 능력·잠재력·나이 에디터는 없앴다(구단주 결정 11-17) */
function playerNoPermit(p,r){ const a=p.retNoPermit; return !!(a&&a.tid===p.team&&a.no===r.no&&a.ob===p.father&&sonRetOwn(r,fatherOf(p))); }
/* 등번호 검사만(바꾸지 않는다). 쓸 수 있으면 '' — 여러 칸을 한꺼번에 저장할 때 먼저 검사(외부 검수 11-17) */
function playerNoValueErr(p,v){ if(!p)return '선수를 찾을 수 없습니다.'; const s=String(v??'').trim(); if(!/^\d{1,2}$/.test(s))return '등번호는 0~99 숫자로 입력하세요.'; const n=+s; if(p.team==null)return '소속 구단이 있는 선수만 등번호를 정할 수 있습니다.'; if(playerReservedNos(p.team).some(r=>r.no===n&&!playerNoPermit(p,r)))return `${n}번은 ${p.team===G.user?'우리 구단':tshort(p.team)} 영구결번입니다.`; return ''; }
function playerNoErr(id,v){ const p=G.players[id], err=playerNoValueErr(p,v); if(err)return err; const n=+v;
  const o=Object.values(G.players).find(q=>q!==p&&q.team===p.team&&jno(q)===n); if(o)return `${n}번은 ${o.name} 선수가 쓰고 있습니다.`; return ''; }
function playerNoWrite(p,n,track=true){ if(track&&!WORLD_BUILD&&(p.no!==n||p.noT!==p.team||p.noLk!==p.team))patchRecord('players',patchPlayerKey(p),{no:n}); p.no=n; p.noT=p.team; p.noLk=p.team; /* 직접 정한 번호: 시즌 초 선호 번호 맞추기가 건드리지 않는다(11-25) */ }
function setPlayerNo(id,v,track=true){ const e=playerNoErr(id,v); if(e)return e; const p=G.players[id]; jno(p); /* 옛 구단 번호를 noBy에 남긴 뒤 바꾼다 */ playerNoWrite(p,+String(v??'').trim(),track); return ''; }
/* 등번호 한 번에 바꾸기(커뮤니티 피드백 11-11): 바꿀 번호를 모두 받아, 바꾼 뒤 모습 전체로 겹침·영구결번을 확인하고 한꺼번에 적용한다(서로 맞바꾸기 가능) */
function setPlayerNos(M,tid=G.user){ if(tid==null||(G.unemp&&tid===G.user))return {err:'맡은 구단이 없습니다.'}; const L=playersOf(tid); const fin=new Map(L.map(p=>[p.id,jno(p)])); const errs=[]; let n=0;
  for(const k in M){ const p=G.players[k]; if(!p||p.team!==tid)continue; const s=String(M[k]??'').trim(); if(s==='')continue; if(!/^\d{1,2}$/.test(s)){ errs.push(`${p.name}: 0~99 숫자로 입력하세요.`); continue; } const v=+s; if(v===jno(p))continue;
    if(playerReservedNos(tid).some(r=>r.no===v&&!playerNoPermit(p,r))){ errs.push(`${p.name}: ${v}번은 영구결번입니다.`); continue; } fin.set(p.id,v); n++; }
  const by=new Map(); for(const [id,v] of fin){ if(!by.has(v))by.set(v,[]); by.get(v).push(id); } for(const [v,ids] of by)if(ids.length>1)errs.push(`${v}번이 겹칩니다: ${ids.map(id=>G.players[id].name).join(', ')}`);
  if(errs.length)return {err:errs.join('\n')}; if(!n)return {err:'바뀐 번호가 없습니다.'};
  for(const p of L){ const v=fin.get(p.id); if(v!==jno(p)){ patchRecord('players',patchPlayerKey(p),{no:v}); p.no=v; p.noT=tid; p.noLk=tid; } } return {n}; }
/* 빈 등번호(카페 11-25): 0~99 중 우리 구단 선수(고치는 중인 값 D 포함)가 안 쓰고 결번도 아닌 번호. ret는 결번(영구결번·구단 전통 번호) */
function freeNos(tid,D){ D=D||{}; const used=new Set(); for(const p of Object.values(G.players))if(p&&p.team===tid){ const v=D[p.id]!=null&&String(D[p.id]).trim()!==''?+D[p.id]:jno(p); used.add(v); } const ret=[...new Set(playerReservedNos(tid).map(r=>r.no))].sort((a,b)=>a-b); const R0=new Set(ret); const free=[]; for(let n=0;n<100;n++)if(!used.has(n)&&!R0.has(n))free.push(n); return {free,ret}; }
/* 선호 등번호(구단주 11-25, FM처럼): 저장하지 않고 난수 없이 정한다. 가장 오래 뛴 구단에서 단 번호(같으면 지금 구단 번호), 뛴 기록이 없는 신인(작년·올해 지명)이나 번호가 없던 선수는 포지션에 흔한 번호 하나(선수 id 해시) */
const NO_PREF_POS={P:[1,11,13,15,17,18,19,20,21,26,28,29,30,38,40,41,43,45,46,47,48,49,54,55,59,61,63,66],C:[2,10,12,22,27,32,42,44,52,62],I:[2,3,4,5,6,7,8,9,10,13,14,16,24,25,36,53],O:[0,23,24,31,33,34,35,37,39,50,51,57]};
function noPrefSeas(p,tid){ const S=new Set(); for(const h of p.hist||[])if(h&&h.t===tid)S.add(h.y); return S.size; }
function noPref(p){ if(!p)return null; const C=[]; if(p.no!=null&&p.noT!=null)C.push([p.noT,p.no]); for(const k in p.noBy||{}){ const v=p.noBy[k]; if(v!=null&&!C.some(c=>String(c[0])===k))C.push([+k,v]); }
  let best=null,bs=0; for(const [t,n] of C){ const s=noPrefSeas(p,t); if(s>bs){ best=n; bs=s; } } if(best!=null)return best; /* 첫 줄이 지금 번호라 같은 시즌 수면 지금 번호 */
  if(C.length&&!(p.draft&&p.draft.y>=G.year-1))return C[0][1]; /* 기록이 없어도 신인이 아니면 지금(또는 마지막) 번호 */
  const L=NO_PREF_POS[p.isP?'P':p.pos==='C'?'C':['1B','2B','3B','SS'].includes(p.pos)?'I':'O']; return L[rngHash('jpref',p.id)%L.length]; }
/* 선호 번호 맞추기 계획: 오래 뛴(그 구단 시즌 수)·잘하는 선수 먼저. 비어 있는 선호 번호만 가져가고(누가 쓰는 번호는 뺏지 않음), 결번은 쓰지 않는다. 직접 정한 번호(noLk)는 o.locks일 때 그대로.
   D는 고치는 중인 값(등번호 정리 창). 결과 [{p,from,to}] — 적용은 부르는 쪽 */
function noPrefPlan(tid,o){ o=o||{}; const D=o.draft||{}; const L=Object.values(G.players).filter(p=>p&&p.team===tid); const cur=new Map(), cnt=new Map();
  for(const p of L){ const v=D[p.id]!=null&&String(D[p.id]).trim()!==''&&/^\d{1,2}$/.test(String(D[p.id]).trim())?+D[p.id]:jno(p); cur.set(p.id,v); cnt.set(v,(cnt.get(v)||0)+1); }
  const RS=playerReservedNos(tid), pref=new Map(L.map(p=>[p.id,noPref(p)])), seas=new Map(L.map(p=>[p.id,noPrefSeas(p,tid)]));
  const ord=L.filter(p=>!(o.locks&&p.noLk===tid)).sort((a,b)=>seas.get(b.id)-seas.get(a.id)||ovr(b)-ovr(a)||String(a.id).localeCompare(String(b.id)));
  const from=new Map(cur); for(let pass=0;pass<4;pass++){ let any=false; for(let i=0;i<ord.length;i++){ const p=ord[i], w=pref.get(p.id), c=cur.get(p.id); if(w==null||w===c||cnt.get(w))continue;
      const rr=RS.filter(r=>r.no===w); if(rr.length&&!rr.every(r=>playerNoPermit(p,r)))continue;
      if(ord.slice(0,i).some(q=>pref.get(q.id)===w&&cur.get(q.id)!==w))continue; /* 먼저인 선수가 같은 번호를 원하면 양보 */
      cnt.set(c,cnt.get(c)-1); cnt.set(w,1); cur.set(p.id,w); any=true; } if(!any)break; }
  return L.filter(p=>cur.get(p.id)!==from.get(p.id)).map(p=>({p,from:from.get(p.id),to:cur.get(p.id)})); }
/* 시즌 초(스프링캠프 시작) 모든 구단이 같은 규칙으로 맞춘다. 우리 구단은 끌 수 있고(G.noPrefOff), 직접 정한 번호는 그대로 둔다. 창단(buildWorld) 중에는 하지 않는다 */
function noPrefSeason(){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return []; const loreEnd=clubLoreKeepEnd(); /* lore v2 grandfathered numbers end here (22c clubLoreMigrate) */ let mine=[]; for(const t of G.teams){ const tid=t.id, own=tid===G.user&&!G.unemp; if(own&&G.noPrefOff)continue; const ch=noPrefPlan(tid,{locks:true}); for(const c of ch){ c.p.no=c.to; c.p.noT=tid; } if(own)mine=ch; } if(loreEnd.length)mine=loreEnd.filter(c=>!mine.some(m=>m.p===c.p)).concat(mine.map(c=>{ const l=loreEnd.find(x=>x.p===c.p); return l?{...c,from:l.from}:c; }));
  if(mine.length){ const s=mine.slice(0,8).map(c=>`${c.p.name} ${c.from}→${c.to}번`).join(', ')+(mine.length>8?` 외 ${mine.length-8}명`:''); mail('운영팀','새 시즌 등번호 정리',`선수들이 원하던 번호(선호 등번호)가 비어 있어 ${mine.length}명의 등번호를 바꿨습니다: ${s}. ${loreEnd.length?"구단 역사 정리로 새로 영구결번이 된 번호는 이번 시즌부터 쓰지 않습니다. ":""}직접 정한 번호는 그대로 둡니다. 선수단 → 등번호 정리에서 자동 맞추기를 끌 수 있습니다.`,{imp:false,kind:'일반',acts:[{l:'등번호 정리',a:'noEditOpen'}]}); }
  return mine; }
/* 영구결번 후보: 지금 맡은 구단 후보만(이직하면 옛 구단 후보는 그 구단 것, 검수 11-09zp) */
/* 이미 은퇴한 선수도 지금 기준으로 다시 본다(전영준 11-17 '영구결번 나중에 지정'): 은퇴 때 남긴 우리 구단 기록(mine: 시즌·WAR)이 지금 영구결번 기준을 채우면 후보가 된다.
   기준을 낮추면 예전에 못 미쳤던 선수도 후보로 올라온다. 이미 후보이거나 지정된 선수, 다른 구단 후보는 그대로 */
function retNoMineTid(r){if(r.mineTid!=null)return r.mineTid;if(r.tid!=null)return r.tid;return (r.teams||[]).length===1?r.teams[0]:null;}
function retNoBasisAt(r,tid){if(r.retByTeam)return r.retByTeam[tid]||null;const a=G.arch?.[r.pid??r.id];if(a?.rows){const p=archP(a);return {...retNoStats(p,tid),no:retNoMineTid(r)===tid?r.noU??r.no:null};}if(r.mine&&retNoMineTid(r)===tid&&!r.est)return {...r.mine,no:r.noU??r.no};return null;}
function retNoRecheck(){ const rule=retNoRule(); for(const r of G.legends||[]){if(r.retNo)continue;if(r.canRetNo){if(r.tid==null){const t=retNoMineTid(r);if(t!=null)r.tid=t;else r.canRetNo=false;}if(r.canRetNo)continue;}if(r.tid!=null&&r.tid!==G.user)continue;const basis=retNoBasisAt(r,G.user);if(!basis||!(basis.ys>0))continue;
    if(retNoMet(basis,rule)&&basis.no!=null){r.canRetNo=true;r.tid=G.user;r.retNoBasis={war:basis.war,ys:basis.ys,...(retPenMet(basis)?{sv:basis.sv||0,hld:basis.hld||0}:{})};r.retNoRule={...rule};r.mine={...r.retNoBasis};r.late=true;r.no=basis.no;} /* 은퇴 때 정한 후보(retireRecord)와 같이 '우리 구단 기록'(mine)을 심사 근거로 맞춘다: 없으면 후보 화면(obView)이 r.mine.ys에서 멈춘다 */ } }
function retNoCands(){ try{ retNoRecheck(); }catch(e){} return (G.legends||[]).map((r,i)=>({r,i})).filter(x=>x.r.canRetNo&&!x.r.retNo&&(x.r.tid==null||x.r.tid===G.user)); }
function retireNumber(i){retNoRecheck(); const L=G.legends||[]; const r=typeof i==='string'&&i[0]==='p'?L.find(x=>'p'+x.pid===i):L[+i]; /* 위치 대신 선수 id로 찾는다(목록이 잘려 위치가 밀려도 맞는 선수) */ if(!r||!r.canRetNo||r.retNo||r.tid!==G.user||G.unemp)return '대상이 아닙니다.'; { const d=playerReservedNos(G.user).find(x=>x.no===r.no); if(d)return `${r.no}번은 이미 ${d.name}의 영구결번입니다. 같은 번호는 한 번만 지정할 수 있습니다.`; } /* 검수 11-08 */ r.retNo=true; (G.retNos=G.retNos||[]).push({name:r.name,no:r.no,y:G.year,pid:r.pid,...(()=>{const o=(G.ob||[]).find(o=>o.fid===r.pid);return o?{ob:o.id}:{};})()}); { const o=(G.ob||[]).find(o=>o.fid===r.pid); if(o){ o.retNo=true; o.no=r.no; } } /* OB 카드도 같은 결번(검수 11-09zp) */ const mv=[]; for(const q of Object.values(G.players))if(q.team===G.user&&q.id!==r.pid&&q.no===r.no){ q.noT=null; jno(q); mv.push(`${q.name} ${q.no}번`); } /* 그 번호를 쓰던 현역은 새 번호로 */ chron('retNo',`${r.name} ${r.no}번 영구결번 지정`,r.pid??null,G.user,{source:'retNo:'+G.year+':'+r.no});news('선수',`${tshort(G.user)}, ${r.name}의 ${r.no}번 영구결번`,`구단 역사에 길이 남을 이름이 됐습니다.`,3,{fanW:3}); return `${r.no}번을 영구결번으로 지정했습니다.${mv.length?` 그 번호를 쓰던 선수는 바꿨습니다: ${mv.join(', ')}.`:''}`; }

/* Discretionary retirement (cafe 12-05): a club may retire the number of a long-time franchise player who misses the automatic rule (retNoRule).
   Same eligibility and cap for user and AI; AI uses only a strict subset (RET_DISC.ai). Rows carry disc:true; the wall labels them '구단 지정'. */
const RET_DISC={ys:8,ysLong:10,f8:.65,f10:.5,love:.8,ok:.65,cap:2,win:10,cash:100,ai:{ys:12,r:.8,p:.4}};
/* Foreign players (cafe 12-06, 신비): imports rarely reach 8 seasons, so a 5-season path judged per season.
   Per-season line = the domestic 8-season floor per season (rule.war*f8/8) x k, i.e. a 'strong' import must out-produce the domestic minimum by 10% every year.
   Honours at this club soften the line: MVP 5%, golden glove / title ring 2.5% each, at most 15%. Domestic total floors still apply when they pass (8+ seasons).
   Grade uses the honour-adjusted per-season ratio on the domestic scale (line = .65), so fan/owner reactions match the domestic grades. */
RET_DISC.fx={ys:5,k:1.1,mvp:.05,gg:.025,ring:.025,soft:.15,ai:{ys:6}};
function retDiscIsFgn(pid){ if(pid==null)return false; const p=G.players&&G.players[pid]; if(p)return !!p.foreign; const a=G.arch&&G.arch[pid]; return !!(a&&a.foreign); }
function retDiscHon(pid,tid,years){ const Y=new Set((years||[]).map(Number)); if(pid==null||!Y.size)return {mvp:0,gg:0,ring:0};
  let aw=[]; try{ aw=figAw(pid)||[]; }catch(e){} const at=a=>Y.has(parseInt(a,10)); const L=[...new Set(aw)].filter(at), c=hofAwardCounts(L);
  let ring=0; for(const r of Object.values(G.champEvents||{}))if(r&&r.tid===tid&&Y.has(r.y)&&Array.isArray(r.ringMembers)&&r.ringMembers.includes(pid))ring++;
  return {mvp:c.mvp,gg:c.gg,ring}; }
function retDiscB(b,pid,tid){ if(!b||!retDiscIsFgn(pid))return b; return {...b,fx:true,hon:retDiscHon(pid,tid,b.years)}; } /* adds the foreign flag and club honours to a basis */
function retDiscFgnLine(rule,h){ const F=RET_DISC.fx, base=rule.war*RET_DISC.f8/RET_DISC.ys*F.k, soft=Math.min(F.soft,h?F.mvp*h.mvp+F.gg*h.gg+F.ring*h.ring:0); return {base,soft,need:base*(1-soft)}; }
function retDiscFloor(ys,rule){ return rule.war*(ys>=RET_DISC.ysLong?RET_DISC.f10:RET_DISC.f8); }
function retDiscGrade(b,rule){ const r=b.war/rule.war; return r>=RET_DISC.love||(b.ys>=12&&r>=RET_DISC.ok)?'love':r>=RET_DISC.ok?'ok':'weak'; }
function retDiscUsed(tid,y){ y=y??G.year; return retNosOf(tid).filter(r=>r&&r.disc&&r.y>y-RET_DISC.win); }
function retDiscCheck(b,tid){ const rule=retNoRule(); if(!b||!(b.ys>0)||!Number.isFinite(b.war))return {ok:false,why:'우리 구단 1군 기록이 없습니다.'};
  if(retNoMet(b,rule))return {ok:false,auto:true,why:'영구결번 기준을 채운 선수입니다.'};
  const floor=+retDiscFloor(b.ys,rule).toFixed(1), dom=b.ys>=RET_DISC.ys&&b.war>=floor; let fx=null;
  if(!dom&&b.fx){ const F=RET_DISC.fx; if(b.ys<F.ys)return {ok:false,why:`외국인 선수 구단 지정은 우리 구단 ${F.ys}시즌 이상 뛴 선수만 할 수 있습니다.`};
    const h=b.hon||{mvp:0,gg:0,ring:0}, L=retDiscFgnLine(rule,h), avg=b.war/b.ys, need=+L.need.toFixed(2);
    if(avg<need)return {ok:false,why:`외국인 선수 구단 지정에는 우리 구단 시즌 평균 WAR ${need.toFixed(1)} 이상이 필요합니다(지금 ${avg.toFixed(1)}${L.soft?`, 수상·우승 반영 ${Math.round(L.soft*100)}% 완화`:''}).`};
    fx={avg:+avg.toFixed(2),need,soft:L.soft,e:+(RET_DISC.f8*avg/L.need).toFixed(3)}; }
  if(!dom&&!fx){ if(b.ys<RET_DISC.ys)return {ok:false,why:`구단 지정은 우리 구단 ${RET_DISC.ys}시즌 이상 뛴 선수만 할 수 있습니다.`};
    return {ok:false,why:`구단 지정에도 우리 구단 WAR ${floor} 이상이 필요합니다(${b.ys>=RET_DISC.ysLong?RET_DISC.ysLong+'시즌 이상':b.ys+'시즌'} 기준).`}; }
  if(!Number.isInteger(b.no)||b.no<0||b.no>99)return {ok:false,why:'우리 구단 등번호 기록이 없습니다.'};
  const d=playerReservedNos(tid).find(x=>x.no===b.no); if(d)return {ok:false,why:`${b.no}번은 이미 ${d.name}의 영구결번입니다.`};
  const U=retDiscUsed(tid); if(U.length>=RET_DISC.cap){ const free=Math.min(...U.map(r=>r.y))+RET_DISC.win; return {ok:false,cap:true,why:`구단 지정 영구결번은 ${RET_DISC.win}년에 ${RET_DISC.cap}명까지입니다. ${free}년부터 다시 지정할 수 있습니다.`}; }
  return {ok:true,grade:fx?retDiscGradeE(fx.e):retDiscGrade(b,rule),floor,rule,left:RET_DISC.cap-U.length,...(fx?{fx}:{})}; }
function retDiscGradeE(e){ return e>=RET_DISC.love?'love':e>=RET_DISC.ok-1e-9?'ok':'weak'; }
/* Fan effect goes through the news article (tone x fanW, like retireNumber's tone 3 x fanW 3), owner trust is direct. */
const RET_DISC_FX={love:{fanW:2,trust:0,tone:3,t:'팬들이 크게 반깁니다',f:'팬 여론 상승'},ok:{fanW:1,trust:-1,tone:1,t:'팬들은 반기지만 구단주는 기준을 걱정합니다',f:'팬 여론 소폭 상승'},weak:{fanW:2,trust:-3,tone:-1,t:'구단주가 반대하고 팬 여론도 갈립니다',f:'팬 여론 하락'}};
function retDiscFxText(g,indie){ const f=RET_DISC_FX[g]; return `${indie&&g!=='love'?(g==='weak'?'팬 여론이 갈립니다':'팬들이 반깁니다'):f.t} (${f.f}${!indie&&f.trust?` · 구단주 신뢰 ${f.trust}`:''})`; }
/* Retired players at our club who fit the discretionary rule (cap reason still shown). */
function retDiscCands(){ if(G.unemp||G.user==null)return []; try{ retNoRecheck(); }catch(e){} const own=new Set(retNosOf(G.user).map(r=>String(r.pid))); const out=[];
  (G.legends||[]).forEach((r,i)=>{ if(r.retNo||r.canRetNo||(r.tid!=null&&r.tid!==G.user)||own.has(String(r.pid)))return; const b=retDiscB(retNoBasisAt(r,G.user),r.pid,G.user); if(!b||!(b.ys>=(b.fx?RET_DISC.fx.ys:RET_DISC.ys)))return; const c=retDiscCheck(b,G.user); if(c.ok||c.cap)out.push({r,i,b,c}); });
  return out.sort((a,b)=>b.b.war-a.b.war); }
function retireNumberDisc(i,o){ o=o||{}; if(G.unemp||G.user==null)return '맡은 구단이 없습니다.'; const L=G.legends||[]; const r=typeof i==='string'&&i[0]==='p'?L.find(x=>'p'+x.pid===i):L[+i];
  if(!r||r.retNo||(r.tid!=null&&r.tid!==G.user))return '대상이 아닙니다.'; if(r.canRetNo)return '영구결번 기준을 채운 선수입니다. 영구결번 지정을 이용하세요.';
  const b=retDiscB(retNoBasisAt(r,G.user),r.pid,G.user), c=retDiscCheck(b,G.user); if(!c.ok)return c.why;
  if(!o.cer){ const cw=fanCashWhy(RET_DISC.cash); if(cw)return cw; ledgerMe('etc',RET_DISC.cash); }
  const no=b.no, war=+(+b.war).toFixed(1), g=c.grade, F=RET_DISC_FX[g], t=team(G.user), indie=!!(t&&t.indie);
  r.retNo=true; r.retDisc=g; r.tid=G.user; r.no=no; const ob=(G.ob||[]).find(x=>x.fid===r.pid);
  const X=c.fx; (G.retNos=G.retNos||[]).push({name:r.name,no,y:G.year,pid:r.pid,...(ob?{ob:ob.id}:{}),disc:true,war,ys:b.ys,grade:g,rw:c.rule.war,d:G.day,...(X?{fx:true,e:X.e,avg:X.avg}:{})});
  if(ob){ ob.retNo=true; ob.no=no; ob.bond=(ob.bond||0)+(g==='weak'?10:20); }
  const mv=[]; for(const q of Object.values(G.players))if(q.team===G.user&&q.id!==r.pid&&q.no===no){ q.noT=null; jno(q); mv.push(`${q.name} ${q.no}번`); }
  if(!indie&&t&&F.trust)t.trust=clamp((t.trust??50)+F.trust,0,100);
  chron('retNo',`${r.name} ${no}번 영구결번 지정(구단 지정 · ${X?'외국인 · ':''}${b.ys}시즌 WAR ${war})`,r.pid??null,G.user,{source:'retNo:'+G.year+':'+no});
  news('선수',g==='weak'?`${tshort(G.user)}, ${r.name} ${no}번 구단 지정 결번… 기준 논란`:`${tshort(G.user)}, ${r.name}의 ${no}번 구단 지정 영구결번`,g==='weak'?`우리 구단에서 ${b.ys}시즌 WAR ${war}. 영구결번 기준(WAR ${c.rule.war})에 크게 못 미쳐 팬들 사이에서도 의견이 갈립니다.`:`${X?`우리 구단에서 ${b.ys}시즌 동안 시즌 평균 WAR ${X.avg.toFixed(1)}(통산 ${war})를 남긴 외국인 선수입니다. 오래 함께한 외국인 선수의 번호를 구단이 재량으로 남겼습니다.`:`우리 구단에서 ${b.ys}시즌 동안 WAR ${war}를 남긴 프랜차이즈 선수입니다. 기준(WAR ${c.rule.war})에는 못 미쳤지만 구단이 재량으로 번호를 남겼습니다.`}`,F.tone,{fanW:F.fanW,ref:r.pid??null,rd:{p:r.name,n:no,w:war,y:b.ys,r:c.rule.war,...(X?{e:X.e}:{})}});
  if(!indie&&g==='weak')mail('구단주',`${r.name} 영구결번에 대한 구단주 의견`,`"영구결번은 아무에게나 주는 게 아닙니다. ${b.ys}시즌 WAR ${war}로 결번이면 앞으로 기준을 어떻게 설명합니까. 이번 결정은 단장 책임으로 기록해 두겠습니다."`,{kind:'일반'});
  return `${no}번을 구단 지정 영구결번으로 지정했습니다. ${o.cer?'':`비용 ${money(RET_DISC.cash)}. `}${retDiscFxText(g,indie)}.${mv.length?` 그 번호를 쓰던 선수는 바꿨습니다: ${mv.join(', ')}.`:''}`; }
/* AI clubs: same check, cap and 1억 funds rule as the user, but only for players who stayed 12+ seasons with 80%+ of the WAR line, and not always. Own hash stream, off during buildWorld.
   Cost parity (review 12-05 P2): a club the player retires from pays through its ceremony (aiRetCeremony charges 100 with the number, like the user's ceremony option); any other club pays 100 at designation, like the user's later designation. */
/* Foreign players (12-06): AI takes only 6+ seasons and a 'love' grade (honour-adjusted per-season ratio >= .8). Returns the check (truthy) or false. */
function aiRetDiscPick(p,tid,T){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return false; const rule=retNoRule(), fgn=!!p.foreign;
  const domOk=T.ys>=RET_DISC.ai.ys&&T.war>=rule.war*RET_DISC.ai.r; if(!domOk&&!(fgn&&T.ys>=RET_DISC.fx.ai.ys))return false;
  const c=retDiscCheck({war:T.war,ys:T.ys,no:noAt(p,tid),...(fgn?{fx:true,hon:retDiscHon(p.id,tid,T.years)}:{})},tid); if(!c.ok)return false; if(!domOk&&!(c.fx&&c.grade==='love'))return false;
  if(!(withRng(rngHash('retDisc',p.id,tid,G.year),()=>R())<RET_DISC.ai.p))return false; return aiRetDiscFunds(tid)?c:false; }
function aiRetDiscFunds(tid){ let f=0; try{ f=opsFunds(tid); }catch(e){ return false; } return Number.isFinite(f)&&f>=RET_DISC.cash; }
/* 원본이 남은 은퇴 요약만 복원한다. 반올림된 표시값으로 정밀 기록이나 구단 귀속을 추정하지 않는다. */
function retirementMigrate(){if(!G)return;const invalid=new Set(),knownKeys=new Set(),records=[...(G.legends||[]),...(G.hof||[])];for(const r of records){const id=r.pid??r.id,a=G.arch?.[id],rows=(a?.rows||[]).filter(careerPlayed);let known=false;
    if(rows.length){if(!Number.isFinite(r.warExact)&&rows.every(h=>Number.isFinite(h.war))){r.warExact=sum(rows.map(h=>h.war));known=true;}if(r.isP&&!Number.isFinite(r.outs)){r.outs=sum(rows.map(h=>h.outs||0));r.ip=r.outs/3;}if(!r.retByTeam){const p=archP(a),owner=r.mineTid??((r.teams||[]).length===1?r.teams[0]:null);r.retByTeam={};for(const tid of new Set(rows.map(h=>h.t).filter(t=>t!=null&&team(t))))r.retByTeam[tid]={...retNoStats(p,tid),no:owner===tid?r.noU??r.no:null};}if(!r.est&&Number.isFinite(r.seasons)&&r.seasons===new Set(rows.map(h=>h.y)).size&&(r.teams||[]).every(t=>rows.some(h=>h.t===t)))r.retByTeamFull=true;}
    if(r.mineTid==null){const t=(r.teams||[]).length===1?r.teams[0]:null;if(t!=null)r.mineTid=t;}
    if(!r.awRegV){const full=Array.isArray(a?.aw)?a.aw:null,C=hofAwardCounts(full||r.aw),all=[...new Set(r.aw||[])],bad=all.filter(x=>/MVP/.test(x)).length-hofAwardCounts(all).mvp;r.mvp=full?C.mvp:Math.max(C.mvp,(r.mvp||0)-bad);if(full)r.gg=C.gg;r.awRegV=1;if(bad||full)known=true;}
    if(Number.isFinite(r.warExact))known=true;if(known)knownKeys.add(retiredKey(r));
    if(r.canRetNo&&!r.retNo&&r.tid!=null&&r.retByTeam){const b=r.retByTeam[r.tid],rule=r.retNoRule||retNoRule();if(!retNoMet(b,rule)){r.canRetNo=false;delete r.tid;delete r.retNoBasis;}}
  }const groups=new Map();for(const r of records){const k=retiredKey(r);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}for(const [k,L] of groups){const exact=L.find(r=>Number.isFinite(r.warExact))?.warExact,detail=L.find(r=>Array.isArray(G.arch?.[r.pid??r.id]?.aw))||L.find(r=>(G.legends||[]).includes(r)&&Array.isArray(r.aw)&&r.aw.some(x=>/MVP/.test(x))),mvp=detail?detail.mvp||0:Math.max(0,...L.map(r=>r.mvp||0)),gg=Math.max(0,...L.map(r=>r.gg||0));for(const r of L){if(exact!=null)r.warExact=exact;r.mvp=mvp;r.gg=gg;}const ref=L.find(r=>r.warA!=null)||L.find(r=>r.war!=null)||L[0],war=exact??ref.warA??ref.war,sv=Math.max(0,...L.map(r=>r.sv||0)),hld=Math.max(0,...L.map(r=>r.hld||0));if(knownKeys.has(k)&&!hofQual(war,mvp,gg,sv,hld)){for(const r of L)if(r.hof||(G.hof||[]).includes(r))r.hof=false;invalid.add(k);const o=(G.ob||[]).find(o=>String(o.fid)===k);if(o)o.hof=false;}}
  if(Array.isArray(G.hof))G.hof=hofList().filter(r=>!invalid.has(retiredKey(r)));{let ix=null;for(const a of Object.values(G.arch||{}))if(a.retY==null){ix=ix||retiredYearIx();const y=retiredYearOf(a,ix);if(y!=null)a.retY=y;}}retNoWrongClubFix();retNoRecheck();}
/* 완전한 구단별 원본이 그 구단 출장·공헌이 없음을 증명할 때만 잘못 귀속된 결번을 걷는다. */
function retNoWrongClubFix(){const proof=new Map();for(const r of [...(G.legends||[]),...(G.hof||[])])if(r.retByTeamFull&&r.retByTeam)proof.set(retiredKey(r),r);const removed=[],pid=r=>r.pid??(G.ob||[]).find(o=>o.id===r.ob)?.fid,books=[{tid:G.user,L:G.retNos},...Object.entries(G.orgT||{}).map(([tid,o])=>({tid:+tid,L:o?.retNos}))];
  for(const {tid,L} of books){if(!Array.isArray(L))continue;for(let i=L.length-1;i>=0;i--){const row=L[i],id=pid(row),r=proof.get(String(id));if(!r)continue;const b=r.retByTeam[tid];if(b&&((b.ys||0)>0||(b.kwar??b.war??0)!==0||(b.ovs||0)!==0))continue;removed.push({tid,row,id});L.splice(i,1);}}
  if(!removed.length)return;const notes=G.retNoCorrections=G.retNoCorrections||[];for(const {tid,row,id} of removed){if(!notes.some(x=>x.tid===tid&&x.pid===id&&x.no===row.no&&x.y===row.y))notes.push({tid,pid:id,no:row.no,y:row.y,why:'구단 공헌 없는 결번 귀속 정정'});const match=e=>e.k==='retNo'&&e.tid===tid&&String(e.ref)===String(id)&&(e.source==='retNo:'+row.y+':'+row.no||e.y===row.y&&String(e.t||'').includes(row.no+'번'));for(const L of [G.chron,G.clubHist?.[tid]])if(Array.isArray(L))for(let i=L.length-1;i>=0;i--)if(match(L[i]))L.splice(i,1);}
  for(const id of new Set(removed.map(x=>String(x.id)))){const M=new Map();for(const {tid,L} of books)for(const r of L||[])if(String(pid(r))===id)M.set(tid+':'+r.no+':'+r.y,{tid,no:r.no,y:r.y});const live=[...M.values()];for(const r of [...(G.legends||[]),...(G.hof||[])])if(retiredKey(r)===id){r.retNo=live.length>0;r.retNos=live;if(removed.some(x=>String(x.id)===id&&x.tid===r.tid)){r.canRetNo=false;if(live.length)r.tid=live[0].tid;else delete r.tid;delete r.retNoBasis;}}const o=(G.ob||[]).find(o=>String(o.fid)===id);if(o){o.retNo=live.length>0;o.retNos=live;}}
  _chronGame=null;_chronIds=null;_chronSources=null;
}

/* 100년 저장 크기(사용자 11-05 "100년은 즐기기 좋게"): 3년 지난 시상은 후보 명단을 상위권만 남긴다.
 30시즌 시뮬에서 시상 기록이 한 해 약 30KB씩 늘었고 대부분이 골든글러브 후보 전원의 세부 점수였다. 수상자·상위 후보·한 줄 기록은 그대로 */
function awardsCompact(){ const A=G.awards; if(!A)return; for(const y in A){ if(+y>G.year-3)continue; const a=A[y]; if(!a||a.cmp||!a.cand)continue;
  const slim=(L,n)=>(L||[]).slice(0,n).map(c=>{ const o={id:c.id,name:c.name,t:c.t,line:c.line,w:c.w,v:c.v}; if(c.pos)o.pos=c.pos; if(c.mg!=null)o.mg=c.mg; return o; });
  a.cn={mvp:(a.cand.mvp||[]).length,roy:(a.cand.roy||[]).length,gg:{}}; for(const k in (a.cand.gg||{}))a.cn.gg[k]=a.cand.gg[k].length; /* 정리 전 후보 수: 생략한 후보를 화면에 밝힌다(검수 11-09zf) */
  a.cand.mvp=slim(a.cand.mvp,5); a.cand.roy=slim(a.cand.roy,3); for(const k in (a.cand.gg||{}))a.cand.gg[k]=slim(a.cand.gg[k],k==='OF'?5:3);
  if(a.L1&&a.L1.cand){ const b=a.L1; b.cn={mvp:(b.cand.mvp||[]).length,roy:(b.cand.roy||[]).length,gg:{}}; for(const k in (b.cand.gg||{}))b.cn.gg[k]=b.cand.gg[k].length; b.cand.mvp=slim(b.cand.mvp,5); b.cand.roy=slim(b.cand.roy,3); for(const k in (b.cand.gg||{}))b.cand.gg[k]=slim(b.cand.gg[k],k==='OF'?5:3); } /* plan stage 7: second league slimmed the same way */
  if(a.ggVote){ delete a.ggVote.ballots; delete a.ggVote.news; } a.cmp=1; } }

/* 구단 역대 기록·기록 도전 데이터(화면은 27_history) */
function teamAllTime(){ const H=(G.history||[]).filter(h=>Array.isArray(h.order)&&h.order.length&&h.order[0].w!=null); const R={};
  for(const h of H)h.order.forEach((o,i)=>{
    const past=!finCurrentSeason(o.tid,h.y);
    const key=past?finClubId(o.tid,h.y):o.tid;
    const r=R[key]=R[key]||{tid:o.tid,ys:0,w:0,l:0,t:0,ps:0,ch:[],ru:0,best:null,first:h.y,last:h.y};
    if(past)r.former=key;
    r.ys++; r.w+=o.w||0; r.l+=o.l||0; r.t+=o.t||0; if(psQualified(h,o.tid))r.ps++; /* stage 6: league seeds when split */ if(h.champ===o.tid)r.ch.push(h.y); if(h.runner===o.tid)r.ru++; r.last=h.y;
    const pct=(o.w||0)/Math.max(1,(o.w||0)+(o.l||0)); if(!r.best||pct>r.best.pct)r.best={pct,y:h.y,w:o.w,l:o.l,t:o.t||0,rk:i+1}; });
  return {n:H.length,rows:Object.values(R).filter(r=>G.teams[r.tid]).sort((a,b)=>b.ch.length-a.ch.length||b.w/Math.max(1,b.w+b.l)-a.w/Math.max(1,a.w+a.l))}; }
const MILE_W=[['h','안타',[1000,1500,2000,2500,3000],120,false],['hr','홈런',[100,200,300,400,500],25,false],['rbi','타점',[500,1000,1500],80,false],['sb','도루',[200,300,400,500],30,false],
  ['w','승',[100,150,200],15,true],['sv','세이브',[100,200,300,400],30,true],['hld','홀드',[100,150,200],25,true],['so','탈삼진',[1000,1500,2000],150,true]];
/* owner QC 12-18 #3: career totals by side, whatever the current position. {B: batting career, P: pitching career}; a two-way player's other side comes from twOther (stored or archived). Reads only */
function mileSides(p,imp){ const b=twReal(p), q=twOther(b), S={}; S[b.isP?'P':'B']=careerOf(b,imp); if(q&&!!q.isP!==!!b.isP)S[q.isP?'P':'B']=careerOf(q,imp); return S; }
function mileWatch(){ const out=[]; for(const p of Object.values(G.players)){ if(p.team==null||p.fdPool||!twRowsBoth(p).some(x=>x[0].lvl==='1군'))continue; const S=mileSides(p,true);
    for(const [k,l,goals,near,isP] of MILE_W){ const c=S[isP?'P':'B']; if(!c)continue; const v=c[k]||0, g=goals.find(x=>x>v); if(g==null||g-v>near)continue; out.push({p,k,l,v,g,left:g-v,near}); } }
  return out.sort((a,b)=>a.left/a.near-b.left/b.near); }
/* ===== 시즌 결산 때 남기는 역사(OOTP Playoff History·Managers 참고) =====
   우승팀: 그해 1군 WAR 상위 타자 9명·투수 6명과 주요 기록, 정규시즌 성적, 한국시리즈 MVP.
   감독: 시즌을 마친 감독에게 그 시즌 성적을 붙인다(시즌 중 교체되면 마친 감독 기준, 대행 표시). 구단별 재임 구간으로 묶는다 */
function histChampionRows(y,tid){const L=[],seen=new Set();const add=p=>{if(!p||seen.has(p.id))return;seen.add(p.id);const s=seasonTotalT(p,y,'1군',tid);if(s&&((s.pa||0)+(s.outs||0)+(s.bf||0)+(s.g||0))>0)L.push({p,s});};for(const p of Object.values(G.players||{}))add(p);for(const id in G.arch||{})if(!G.players[id])try{add(archP(G.arch[id]));}catch(e){}return L;}
/* 시즌이 실제 끝난 구단의 감독만 보관한다. 결산 전 교체나 같은 종료 사건 재처리로 바꾸지 않는다. */
function histManagerFinish(tids,day,y=G.year){ const F=G.mgrFinish?.y===y?G.mgrFinish:(G.mgrFinish={y,by:{}}); for(const tid of tids||[]){ if(F.by[tid])continue; const m=G.mgr?.[tid]; if(m)F.by[tid]={id:m.id,name:m.name,interim:!!m.interim,d:day}; } return F; }
function histManagerSnapshot(h,tid){ const m=h.mgrFinish?.[tid]||(G.mgrFinish?.y===h.y?G.mgrFinish.by?.[tid]:null); if(m)return m; /* 과거 또는 이미 끝난 옛 시리즈에 현재 감독을 대입하지 않는다. */ if(h.y!==G.year||G.ps?.done&&(G.ps.y??G.year)===h.y)return null; return G.mgr?.[tid]||null; }
function histChampionSnap(h,L=histChampionRows(h.y,h.champ)){const y=h.y,old=h.cr;const W=x=>{ try{ return warOf(x.s,x.p); }catch(e){ return 0; } };
    const line=x=>x.p.isP?`${x.s.w||0}승 ${x.s.l||0}패${x.s.sv?` ${x.s.sv}세`:''}${x.s.hld?` ${x.s.hld}홀`:''} · ${ipStr(x.s.outs||0)}이닝 ERA ${((x.s.er||0)*27/Math.max(1,x.s.outs||0)).toFixed(2)}`:`${(x.s.ab?(x.s.h||0)/x.s.ab:0).toFixed(3).replace(/^0/,'')} ${x.s.hr||0}홈런 ${x.s.rbi||0}타점`;
    const pick=(isP,n)=>L.filter(x=>!!x.p.isP===isP).map(x=>({x,w:W(x)})).sort((a,b)=>b.w-a.w).slice(0,n).map(({x,w})=>({id:x.p.id,name:x.p.name,pos:posLabel(x.p),w:Math.round(w*10)/10,l:line(x)}));
    const o=(h.order||[]).find(o=>o.tid===h.champ), m=histManagerSnapshot(h,h.champ); let mvp=null; try{ mvp=champSeriesMvp(y,h.champ); }catch(e){}
    return {v:2,b:pick(false,9),p:pick(true,6),w:o?o.w:null,l:o?o.l:null,t:o?o.t||0:null,rk:(h.order||[]).findIndex(o=>o.tid===h.champ)+1,mg:old?.mg??(m?m.name:''),mvp:old?.mvp??(mvp?{id:mvp.id,n:mvp.n,line:mvp.line}:null)};}
/* 최근 시즌은 구단별 원기록으로 잘못된 우승 명단을 수리한다. 원기록이 없는 오래된 요약은 보존한다. */
function histChampionFix(){let n=0;for(const h of G.history||[]){if(!h||h.champ==null||!h.cr||h.cr.v===2||h.y<G.year-2)continue;const L=histChampionRows(h.y,h.champ);if(!L.length)continue;h.cr=histChampionSnap(h,L);n++;}return n;}
/* stage 6 (plan): manager postseason counts saved before the two-league fix counted the overall top 5 in split seasons.
   Recount only stints that hold a split season and whose every season is archived: the count is rebuilt from G.history, so a second run changes nothing. No RNG. */
function histMgrPsFix(){ let n=0; const H=new Map((G.history||[]).filter(h=>h&&h.order).map(h=>[h.y,h]));
  for(const tid in G.mgrH||{})for(const st of G.mgrH[tid]||[]){ const ys=st.ys||Array.from({length:Math.max(0,(st.y1??st.y0)-st.y0+1)},(_,i)=>st.y0+i), R=ys.map(y=>H.get(y));
    if(!R.length||!R.every(Boolean)||!R.some(h=>h.ps&&h.ps.lg2&&h.ps.seedsL))continue; const v=R.filter(h=>psQualified(h,+tid)).length; if(st.ps!==v){ st.ps=v; n++; } }
  return n; }
function histManagerFix(){let n=0;for(const tid in G.mgrH||{}){const seen=new Set(),out=[];for(const st of G.mgrH[tid]){const ys=st.ys||Array.from({length:Math.max(0,(st.y1??st.y0)-st.y0+1)},(_,i)=>st.y0+i),keep=ys.filter(y=>!seen.has(y));if(!keep.length&&ys.length){n++;continue;}let row=st;
    if(keep.length<ys.length){const H=keep.map(y=>(G.history||[]).find(h=>h.y===y&&h.order?.some(o=>o.tid===+tid)));if(H.every(Boolean)){row={...st,ys:keep,y0:Math.min(...keep),y1:Math.max(...keep),w:0,l:0,t:0,ps:0,ch:0,ru:0,best:null};for(const h of H){const i=h.order.findIndex(o=>o.tid===+tid),o=h.order[i];row.w+=o.w||0;row.l+=o.l||0;row.t+=o.t||0;if(psQualified(h,+tid))row.ps++;if(h.champ===+tid)row.ch++;if(h.runner===+tid)row.ru++;if(!row.best||i+1<row.best.rk)row.best={y:h.y,rk:i+1};}n++;}}for(const y of row.ys||ys)seen.add(y);out.push(row);}G.mgrH[tid]=out;}return n;}
function histSnapSeason(h){ if(!h||h.y==null)return; const y=h.y; if(!h.mgrFinish&&G.mgrFinish?.y===y)h.mgrFinish=Object.fromEntries(Object.entries(G.mgrFinish.by).map(([tid,m])=>[tid,{...m}]));
  if(h.champ!=null&&!h.cr)h.cr=histChampionSnap(h);
  G.mgrH=G.mgrH||{}; for(const t of G.teams){ const m=histManagerSnapshot(h,t.id); if(!m)continue; const i=(h.order||[]).findIndex(o=>o.tid===t.id), o=h.order[i]; if(!o)continue; const H=G.mgrH[t.id]=G.mgrH[t.id]||[];
    if(H.some(st=>Array.isArray(st.ys)?st.ys.includes(y):st.y0<=y&&st.y1>=y))continue; /* 한 구단의 완료 시즌은 이미 그해를 마친 감독에게 귀속되어 있다. */
    let st=H[H.length-1]; if(!st||st.id!==m.id||st.y1!==y-1||finClubId(t.id,st.y1)!==finClubId(t.id,y)){ st={id:m.id,name:m.name,y0:y,y1:y,w:0,l:0,t:0,ps:0,ch:0,ru:0,best:null,act:!!m.interim}; H.push(st); }
    if(st.y1===y&&st.ys&&st.ys.includes(y))continue; st.y1=y; (st.ys=st.ys||[]).push(y); st.w+=o.w||0; st.l+=o.l||0; st.t+=o.t||0; if(psQualified(h,t.id))st.ps++; if(h.champ===t.id)st.ch++; if(h.runner===t.id)st.ru++; if(!st.best||i+1<st.best.rk)st.best={y,rk:i+1}; if(!m.interim)st.act=false; } }
/* 명예의 전당 예정(OOTP Upcoming Eligible 참고): 이 게임은 은퇴하면 기준(통산 WAR 38, MVP 2회, 골든글러브 6회, WAR 30+MVP 1회)으로 바로 헌액한다.
   현역 중 이미 기준을 채운 선수와 가까운 선수(WAR 30 이상, 또는 MVP·골든글러브 1개 차) */
/* owner QC 12-18 #4: one test for the upcoming list and induction (retireRecord): career of both two-way sides (careerOfAll), award counts from p.aw, bullpen path off while the world is built */
function hofMetOf(p,c){ c=c||careerOfAll(p); const {mvp,gg}=hofAwardCounts(p.aw), war=c.war; return {met:hofQual(war,mvp,gg,WORLD_BUILD?0:c.sv,WORLD_BUILD?0:c.hld),war,mvp,gg,sv:c.sv||0,hld:c.hld||0,c}; }
/* where a listed player is now: club, FA market, unattached, or abroad. Induction happens at retirement wherever he is, so the list keeps all of them */
function hofWatchSt(p){ if(p.team!=null)return tshort(p.team); if(G.fa&&!G.fa.closed&&(G.fa.pool||[]).includes(p.id))return 'FA'; if(p.ovsWait)return '해외 진출 추진'; return '무소속'; }
function hofWatchRow(p,st,ref){ const H=hofMetOf(p); if(!H.c.seasons.size)return null; const {war,mvp,gg,sv,hld,met}=H; const near=!met&&(war>=30||mvp===1&&war>=20||gg>=5||sv>=HOF_PEN.sv*.8||hld>=HOF_PEN.hld*.8);
  return met||near?{p,war:Math.round(war*10)/10,mvp,gg,sv,hld,met,age:p.age,seasons:H.c.seasons.size,st,tid:p.team??null,ref:!!ref}:null; }
function hofWatch(){ const out=[], seen=new Set(); for(const p of Object.values(G.players)){ if(p.fdPool||p.prospect)continue; const r=hofWatchRow(p,hofWatchSt(p),true); if(r){ out.push(r); seen.add(String(p.id)); } }
  for(const a of G.abroad||[]){ if(!a||a.back||a.end!=null||seen.has(String(a.id)))continue; const pj=a.foreign?a.hofP:a.pj; if(!pj)continue; let q=null; try{ q=JSON.parse(pj); }catch(e){} if(!q)continue; /* overseas: the stored domestic career (ovsHofRetire judges a departed import by the same copy) */
    if(a.fr&&Number.isFinite(a.fr.age))q.age=a.fr.age; q.team=null; const r=hofWatchRow(q,'해외'+(a.club?' · '+a.club:''),!!G.players[a.id]); if(r){ out.push(r); seen.add(String(a.id)); } }
  return out.sort((a,b)=>(b.met-a.met)||b.war-a.war); }
