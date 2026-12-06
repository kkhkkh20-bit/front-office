/* ===== Club stats & charts data (owner 12-06 "구단별 통계 등 다양한 차트"): read-only builders for the 기록·차트 tab =====
 Sources only, nothing invented: season game log G.sea.tl ([sign, rs, ra, home, opp, day, hrFor, hrAgainst]), daily rank snapshots G.sea.rh
 ([day, rank[], (w-l)[]]), 1군 season rows (y1Rows / seasonTotalT / G.arch), archived team totals G.tsArch, finished seasons G.history
 (order, fins[tid].att, fins[tid].exp payroll lines). No RNG, no G writes: lazy WAR memos (p.pw) are put back. Same data for every club. */
const CCH_BAT=[['avg','타율',1,3],['obp','출루율',1,3],['slg','장타율',1,3],['hr','홈런',1,0],['sb','도루',1,0],['rs','득점',1,0]];
const CCH_PIT=[['era','평균자책점',-1,2],['whip','WHIP',-1,2],['so','탈삼진',1,0],['bb','볼넷 허용',-1,0],['hra','피홈런',-1,0],['e','실책',-1,0]];
/* season year whose game log is on hand (current season), else 0 */
function cchSeasonY(){ const S=G.sea; return S&&S.y!=null&&(S.tl||[]).some(L=>L&&L.length)?S.y:0; }
/* team totals for every club in year y: live season from 1군 rows + game log, finished season from G.tsArch */
function cchTeamTotals(y){ const cur=G.sea&&G.sea.y===y&&(G.sea.tl||[]).some(L=>L&&L.length), A=G.tsArch&&G.tsArch[y];
  let T;
  if(!cur&&A)T=A.map((x,i)=>({tid:i,b:x.b,p:x.p,g:x.g||0,rs:x.rs!=null?x.rs:x.b.r,ra:x.ra}));
  else { T=G.teams.map(t=>({tid:t.id,b:Object.assign({},ZB),p:Object.assign({},ZP)}));
    for(const z of y1Rows(y)){ const h=z.h; if(h.t==null||!T[h.t])continue; const X=z.isP?T[h.t].p:T[h.t].b; for(const k in X)X[k]+=h[k]||0; }
    const tl=(G.sea&&G.sea.tl)||[]; for(const t of T){ const L=cur?tl[t.tid]||[]:[]; t.g=L.length; t.rs=cur?sum(L.map(x=>x[1])):t.b.r; t.ra=cur?sum(L.map(x=>x[2])):null; } }
  return T.filter(t=>G.teams[t.tid]&&((t.b.pa||0)>0||(t.p.outs||0)>0)).map(t=>{ const br=bRate(t.b), pr=pRate(t.p);
    return {tid:t.tid,g:t.g,avg:br.avg,obp:br.obp,slg:br.slg,hr:t.b.hr||0,sb:t.b.sb||0,rs:t.rs||0,era:t.p.outs?pr.era:null,whip:t.p.outs?pr.whip:null,so:t.p.so||0,bb:t.p.bb||0,hra:t.p.hr||0,e:t.b.e||0}; }); }
function cchRanks(y,tid){ const T=cchTeamTotals(y), me=T.find(t=>t.tid===tid); if(!me||T.length<2)return null;
  const one=([k,l,dir,dp])=>{ const V=T.filter(t=>Number.isFinite(t[k])); if(!V.length||!Number.isFinite(me[k]))return null; const v=me[k];
    const rank=1+V.filter(t=>dir>0?t[k]>v:t[k]<v).length, xs=V.map(t=>t[k]); return {k,l,dir,dp,v,rank,n:V.length,avg:avg(xs),lo:Math.min(...xs),hi:Math.max(...xs)}; };
  return {y,n:T.length,bat:CCH_BAT.map(one).filter(Boolean),pit:CCH_PIT.map(one).filter(Boolean)}; }
const cchWL=L=>{ const w=L.filter(x=>x[0]>0).length, l=L.filter(x=>x[0]<0).length; return {g:L.length,w,l,t:L.length-w-l,rs:sum(L.map(x=>x[1])),ra:sum(L.map(x=>x[2]))}; };
/* season flow + splits from the game log; rank by date from the daily snapshots */
function cchFlow(tid){ const y=cchSeasonY(); if(!y)return null; const L=((G.sea.tl||[])[tid]||[]).slice().sort((a,b)=>a[5]-b[5]); if(!L.length)return null;
  let gap=0, rd=0; const games=L.map((x,i)=>{ gap+=x[0]>0?1:x[0]<0?-1:0; rd+=x[1]-x[2]; return {i:i+1,d:x[5],gap,rd,rs:x[1],ra:x[2],r:x[0],op:x[4],h:x[3]}; });
  const rank=((G.sea.rh)||[]).filter(s=>s&&Array.isArray(s[1])&&s[1][tid]>0).map(s=>({d:s[0],rk:s[1][tid]}));
  const mo={}; for(const x of L){ const m=dobj(x[5]).m; (mo[m]=mo[m]||[]).push(x); }
  const months=Object.keys(mo).map(Number).sort((a,b)=>a-b).map(m=>Object.assign({m},cchWL(mo[m])));
  const opp=G.teams.filter(t=>t.id!==tid).map(t=>Object.assign({tid:t.id},cchWL(L.filter(x=>x[4]===t.id)))).filter(o=>o.g>0);
  const split={home:cchWL(L.filter(x=>x[3]===1)),away:cchWL(L.filter(x=>x[3]!==1)),one:cchWL(L.filter(x=>Math.abs(x[1]-x[2])===1)),blow:cchWL(L.filter(x=>Math.abs(x[1]-x[2])>=5)),
    hr:cchWL(L.filter(x=>Number.isFinite(x[6])&&x[6]>0)),nohr:cchWL(L.filter(x=>x[6]===0))};
  return {y,n:G.teams.length,games,rank,months,opp,split,tot:cchWL(L)}; }
/* WAR by player for this club in year y (only rows played for this club), batters and pitchers, plus WAR by position */
function cchWar(y,tid){ const keep=[]; const war=(h,p)=>{ if(!p.arch)keep.push([p,p.pw===undefined?undefined:JSON.stringify(p.pw)]); return warOf(h,p); };
  try{ const out=[], seen=new Set();
    const add=(p,h)=>{ if(!h||!(p.isP?(h.outs||0)>0:(h.pa||0)>0))return; const w=Math.round(war(h,p)*100)/100; if(!Number.isFinite(w))return;
      const pos=p.isP?((h.gs||0)*2>=(h.g||0)&&(h.gs||0)>0?'선발 투수':'구원 투수'):(POSK[h.pos]||POSK[p.pos]||'야수');
      out.push({id:p.id,name:p.name,isP:!!p.isP,pos,war:w,pa:h.pa||0,outs:h.outs||0}); };
    for(const p of Object.values(G.players)){ if(!p||!(p.hist||[]).some(h=>h.y===y&&h.t===tid))continue; seen.add(String(p.id)); add(p,seasonTotalT(p,y,'1군',tid)); }
    for(const id in (G.arch||{})){ if(G.players[id]||seen.has(String(id)))continue; const a=G.arch[id]; if(!a||!(a.rows||[]).some(r=>r.y===y&&r.t===tid))continue; const q=archP(a); add(q,seasonTotalT(q,y,'1군',tid)); }
    const byPos={}; for(const x of out)byPos[x.pos]=(byPos[x.pos]||0)+x.war;
    const sortW=(a,b)=>b.war-a.war||String(a.id).localeCompare(String(b.id));
    return {y,bat:out.filter(x=>!x.isP).sort(sortW),pit:out.filter(x=>x.isP).sort(sortW),pos:Object.keys(byPos).map(k=>({pos:k,war:Math.round(byPos[k]*10)/10})).sort((a,b)=>b.war-a.war||a.pos.localeCompare(b.pos)),tot:Math.round(sum(out.map(x=>x.war))*10)/10}; }
  finally{ for(const [p,s] of keep){ if(s===undefined){ if(p.pw!==undefined)delete p.pw; } else if(JSON.stringify(p.pw)!==s)p.pw=JSON.parse(s); } } }
/* finished seasons: regular-season rank, final rank, W-L, payroll (domestic + foreign salary lines of the settled books), season attendance */
function cchHist(tid){ return (G.history||[]).filter(h=>h&&Array.isArray(h.order)&&h.order.some(o=>o.tid===tid)).map(h0=>{ const h=histDisp(h0), i=h.order.findIndex(o=>o.tid===tid), o=h.order[i], f=h.fins&&h.fins[tid];
    const pay=f&&Array.isArray(f.exp)?f.exp.filter(e=>e[0]==='국내 선수 연봉'||e[0]==='외국인 선수 연봉').reduce((s,e)=>s+(+e[1]||0),0):null;
    let fr=0; try{ fr=kboFinalRank(h,tid); }catch(e){}
    return {y:h.y,reg:i+1,fin:fr||i+1,n:h.order.length,w:o.w||0,l:o.l||0,t:o.t||0,champ:h.champ===tid,pay:f&&pay>0?pay:null,att:f&&Number.isFinite(f.att)&&f.att>0?Math.round(f.att):null}; }).sort((a,b)=>a.y-b.y); }
function clubChart0(tid){ const sy=cchSeasonY(), arch=Object.keys(G.tsArch||{}).map(Number).filter(Number.isFinite).sort((a,b)=>b-a)[0];
  const ry=sy||arch||0;
  return {tid,sy,ry,flow:cchFlow(tid),ranks:ry?cchRanks(ry,tid):null,war:ry?cchWar(ry,tid):null,hist:cchHist(tid)}; }
function clubChartData(tid){ return viewMemo('cch:'+tid+':'+G.day+':'+G.year,()=>clubChart0(tid)); }
