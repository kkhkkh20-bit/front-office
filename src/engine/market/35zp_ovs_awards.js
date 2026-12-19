/* 12-19 (owner "국내 리그를 디테일하게 만들었듯 일본·미국·고교 리그도"): overseas league awards, all-star games and the record room.
   Leagues: MLB, Triple-A, NPB, CPBL. Built only from the plate engine's season rows (35p): every player of the league, not only
   Korean players abroad. No main R(): selections sort by the simulated record, ties and fan votes use rngHash, and the all-star
   games run inside withRng with blank rows (season rows are never touched by them). Nothing runs during the world build
   (ovsPlateOn is false there), so a new world is unchanged.
   Saved in G.ovaw:
     aw[y][lg]   award rows {k,s,pos,id,n,c,t,v} plus cand[k+s] = top-3 [id,n,c,v,t]
     as[y][lg]   all-star: d (pick day), r[side] = [[id,n,c,pos,P,starter,votes]], g[i] = {d,h,sc,inn,mvp,box}
     car[lg][id] one cumulative row per player [n,y0,y1,c,P,bat|0,pit|0]   (bat = OVAW_B order, pit = OVAW_P order)
     best[lg][cat] season bests [[v,id,n,y,c]] (top 10)
     ms          feats [[y,lg,id,n,text]] newest first
     hof[lg]     [[id,n,y,text,c]]
     cy[lg]      last season added to car/best (idempotent close) */
const OVAW={v:1,lgs:['MLB','AAA','NPB','CPBL'],asLgs:['MLB','NPB'],top:10,ms:80,keepY:12,keepAw:30,prune:4};
const OVAW_B=['g','pa','ab','h','d','tr','hr','rbi','bb','hbp','sb','sf']; /* career columns kept small: only what the record room shows (save size) */
const OVAW_P=['g','gs','outs','er','so','w','lo','sv','hld'];
const OVAW_POS_ADJ={C:.012,SS:.008,'2B':.004,CF:.004,'3B':.002,RF:-.003,LF:-.004,'1B':-.007,DH:-.010};
const OVAW_OF=['LF','CF','RF'];
/* award keys reuse 35a OVS_AW (MVP, CY = 최고 투수상, ROY, GG, SS = 실버슬러거 / NPB 베스트나인) */
const OVAW_SET={MLB:['MVP','CY','ROY','GG','SS'],NPB:['MVP','CY','ROY','GG','SS'],AAA:['MVP','ROY'],CPBL:['MVP','ROY']};
function ovawInit(){ const S=G.ovaw=G.ovaw||{v:1}; for(const k of ['aw','as','car','best','hof','cy'])if(!S[k]||typeof S[k]!=='object')S[k]={}; if(!Array.isArray(S.ms))S.ms=[]; return S; }
const ovawOn=(lg,y=G.year)=>!WORLD_BUILD&&typeof ovsPlateOn==='function'&&ovsPlateOn(lg,y);
/* sub-league: MLB AL(0)/NL(1), NPB Central(0)/Pacific(1); Triple-A and CPBL pick one set for the whole league */
const ovawSplit=lg=>lg==='MLB'||lg==='NPB';
const ovawSide=(lg,c)=>lg==='MLB'?(OVL_C.MLB[c]?.[2]<3?0:1):lg==='NPB'?(OVL_C.NPB[c]?.[2]||0):-1;
const ovawSideNm=(lg,s)=>s<0?'':lg==='MLB'?['아메리칸리그','내셔널리그'][s]:lg==='NPB'?['센트럴리그','퍼시픽리그'][s]:'';
const ovawAwNm=(k,lg)=>typeof ovsAwNm==='function'?ovsAwNm(k,lg):k;
const ovawNum=v=>Number.isFinite(+v)?+v:0;
/* ---------- season rows of every player in one league ---------- */
function ovawRef(x){ /* ratings and position of a Korean abroad or an import that went abroad */
  if(x.fr)return x.fr; const p=G.players?.[x.id]; if(p)return p; if(x.pj){ try{ return JSON.parse(x.pj); }catch(e){} } return null; }
function ovawPool(lg,y){
  const M=new Map();
  const put=(id,meta,row,key)=>{ if(!row||!(row.pa||row.outs||row.g))return; const k=String(id); let o=M.get(k); if(!o){ o={id:k,rows:new Map(),...meta}; M.set(k,o); }
    const old=o.rows.get(key); if(!old||(row.pa||0)+(row.outs||0)>(old.pa||0)+(old.outs||0))o.rows.set(key,row); };
  const ok=(l,lab)=>l&&l.y===y&&l.sim===1&&ovsPlateKey(lab)===lg;
  for(const e of [...(G.wps?.L||[]),...(typeof ovrAll==='function'?ovrAll():[]),...(G.ovr?.A||[])]){
    const meta={n:e.n,P:!!e.P,pos:e.ps||'',ro:e.ro||'',r:e.r||{},e,src:'e'};
    for(const l of e.L||[])if(ok(l,l.l))put(e.i,meta,l,(l.c??'')+':'+(l.stint??0));
    if(ok(e.cu,e.cu?.l))put(e.i,meta,e.cu,(e.cu.c??'')+':'+(e.osn??0)); }
  for(const e of G.ovp?.L||[]){ const meta={n:e.n,P:!!e.P,pos:e.ps||'',ro:e.ro||'',r:e.r||{},e,src:'p'};
    for(const l of e.L||[])if(ok(l,l.l))put(e.i,meta,l,(l.c??'')+':'+(l.stint??0));
    if(ok(e.plate,e.plate?.l))put(e.i,meta,e.plate,(e.plate.c??'')+':0'); }
  for(const a of G.abroad||[]){ const p=ovawRef(a)||{}, meta={n:a.name,P:!!a.isP,pos:p.pos||'',ro:p.role||((p.r?.sta||0)>=48?'SP':'RP'),r:p.r||{},e:a,src:'a'};
    for(const L of a.lines||[])if(L.y===y)for(const q of ovsParts(L))if(ok({...q,y:L.y},q.lvl))put(a.id,meta,q,(q.c??'')+':'+(L.stint??0)+':'+q.lvl);
    if(ok(a.plate,a.plate?.lvl))put(a.id,meta,a.plate,(a.plate.c??'')+':'+(a.stint??0)+':'+a.plate.lvl); }
  const out=[];
  for(const o of M.values()){ const b={},p={}; let c=null,best=-1,bat=0,pit=0;
    for(const r of o.rows.values()){ const n=(r.pa||0)+(r.outs||0); if(n>best){ best=n; c=r.c??c; }
      if(r.outs!=null){ pit=1; for(const k of OVAW_P)p[k]=(p[k]||0)+ovawNum(r[k]); }
      else { bat=1; for(const k of OVAW_B)b[k]=(b[k]||0)+ovawNum(r[k]); } }
    if(!Number.isInteger(c)||!OVL_C[lg][c])continue;
    o.c=c; o.s=ovawSide(lg,c); o.b=bat?b:null; o.p=pit?p:null; out.push(o); }
  return out;
}
/* ---------- values (runs above the league average) ---------- */
const ovawLw=b=>.47*((b.h||0)-(b.d||0)-(b.tr||0)-(b.hr||0))+.77*(b.d||0)+1.04*(b.tr||0)+1.4*(b.hr||0)+.33*((b.bb||0)+(b.hbp||0))+.2*(b.sb||0);
const ovawAvg=b=>b.ab?b.h/b.ab:0;
const ovawObp=b=>b.pa?(b.h+b.bb+(b.hbp||0))/Math.max(1,b.ab+b.bb+(b.hbp||0)+(b.sf||0)):0;
const ovawSlg=b=>b.ab?(b.h+b.d+2*b.tr+3*b.hr)/b.ab:0;
const ovawOps=b=>ovawObp(b)+ovawSlg(b);
const ovawEra=p=>p.outs?p.er*27/p.outs:99;
function ovawLeague(pool){ let lw=0,pa=0,er=0,outs=0; for(const o of pool){ if(o.b){ lw+=ovawLw(o.b); pa+=o.b.pa||0; } if(o.p){ er+=o.p.er||0; outs+=o.p.outs||0; } }
  return {rate:pa?lw/pa:0,ra:outs?er*27/outs:4.2}; }
function ovawTeamPct(lg,y){ const S=ovlSeason(lg,y), gm=S&&(S.gm||S), W=gm?.W, Lo=gm?.Lo; if(!W||!Lo)return []; return W.map((w,i)=>w+Lo[i]?w/(w+Lo[i]):.5); }
function ovawGames(lg,y){ const S=ovlSeason(lg,y), gm=S&&(S.gm||S); if(gm?.W&&gm?.Lo){ const n=gm.W.length; let s=0; for(let i=0;i<n;i++)s+=gm.W[i]+gm.Lo[i]+(gm.T?.[i]||0); return Math.max(1,s/n); } return OVL_G[lg]; }
function ovawVals(lg,y,pool){ const L=ovawLeague(pool), pct=ovawTeamPct(lg,y);
  for(const o of pool){ o.bv=o.b?ovawLw(o.b)-L.rate*(o.b.pa||0):0; o.ba=o.b?o.bv+(OVAW_POS_ADJ[o.pos]||0)*(o.b.pa||0):0;
    o.pv=o.p?L.ra*(o.p.outs||0)/27-(o.p.er||0):0; o.team=((pct[o.c]??.5)-.5)*20;
    o.mv=(o.P?o.pv*.8:o.ba)+o.team; }
  return L; }
const ovawTie=(y,lg,k,id)=>rngHash('ovaw-tie',y,lg,k,id)/4294967296;
const ovawSort=(y,lg,k,f)=>(a,b)=>f(b)-f(a)||ovawTie(y,lg,k,a.id)-ovawTie(y,lg,k,b.id);
/* a rookie has no earlier line in this league beyond a short stay (130 at-bats, 50 innings); imports with a pro career are not NPB rookies */
function ovawRookie(o,lg,y){ const e=o.e; let ab=0,outs=0;
  if(o.src==='a'){ for(const L of e.lines||[])if(L.y<y)for(const q of ovsParts(L))if(ovsPlateKey(q.lvl)===lg){ ab+=q.ab??q.pa??0; outs+=q.outs||0; }
    if(lg==='NPB'&&e.foreign)return false; }
  else { for(const l of e.L||[])if(l.y<y&&ovsPlateKey(l.l)===lg){ ab+=l.ab??l.pa??0; outs+=l.outs||0; }
    if(e.famePast?.r?.[lg]>0)return false; if(lg==='MLB'&&(e.m||e.mlbG||0)>45)return false; if(lg==='NPB'&&e.o&&e.o!=='jp')return false; }
  return o.P?outs<=150:ab<=130; }
function ovawLine(o){ if(o.P&&o.p){ const p=o.p; return `${p.w}승 ${p.lo}패${p.sv?` ${p.sv}세이브`:''}${p.hld&&!p.sv?` ${p.hld}홀드`:''} · 평균자책 ${ovawEra(p).toFixed(2)} · ${p.so}탈삼진`; }
  const b=o.b||{}; return `타율 ${fmt3(ovawAvg(b))} · ${b.hr||0}홈런 · ${b.rbi||0}타점 · OPS ${fmt3(ovawOps(b))}`; }
const ovawRow=(k,s,pos,o,v)=>({k,s,pos,id:o.id,n:o.n,c:o.c,t:ovawLine(o),v:Math.round(v*10)/10});
const ovawCand=(L,f)=>L.slice(0,3).map(o=>[o.id,o.n,o.c,Math.round(f(o)*10)/10,ovawLine(o)]);
/* the award table for one league and season; pure (reads rows, writes nothing) */
function ovawCompute(lg,y,pool){
  pool=pool||ovawPool(lg,y); const G0=ovawGames(lg,y); ovawVals(lg,y,pool);
  const out={y,lg,rows:[],cand:{}}, sides=ovawSplit(lg)?[0,1]:[-1], keys=OVAW_SET[lg];
  for(const s of sides){ const P=pool.filter(o=>s<0||o.s===s), add=(k,pos,o,v)=>out.rows.push(ovawRow(k,s,pos,o,v));
    const bat=P.filter(o=>!o.P&&o.b), arm=P.filter(o=>o.P&&o.p);
    /* MVP: the season value of a regular (batters 2 PA per team game, pitchers 2.4 outs) plus the club's winning share */
    const mvp=[...bat.filter(o=>o.b.pa>=2*G0),...arm.filter(o=>o.p.outs>=2.4*G0)].sort(ovawSort(y,lg,'MVP'+s,o=>o.mv));
    if(mvp[0]){ add('MVP','',mvp[0],mvp[0].mv); out.cand['MVP'+s]=ovawCand(mvp,o=>o.mv); }
    if(keys.includes('ROY')){ const roy=[...bat.filter(o=>o.b.pa>=G0),...arm.filter(o=>o.p.outs>=2*G0)].filter(o=>ovawRookie(o,lg,y)).sort(ovawSort(y,lg,'ROY'+s,o=>o.P?o.pv*.8:o.ba));
      if(roy[0]){ add('ROY','',roy[0],roy[0].P?roy[0].pv*.8:roy[0].ba); out.cand['ROY'+s]=ovawCand(roy,o=>o.P?o.pv*.8:o.ba); } }
    if(keys.includes('CY')&&(s===0||lg==='MLB')){ /* NPB: one best-pitcher award for both leagues */
      const pool2=lg==='NPB'?pool.filter(o=>o.P&&o.p):arm, cy0=v=>pool2.filter(o=>o.p.gs>=o.p.g*.6&&o.p.outs>=v*3*G0), cy=(cy0(.8).length?cy0(.8):cy0(.5)).sort(ovawSort(y,lg,'CY'+s,o=>o.pv+.6*o.p.w+.03*o.p.so));
      if(cy[0]){ const s2=lg==='NPB'?-1:s; out.rows.push(ovawRow('CY',s2,'',cy[0],cy[0].pv)); out.cand['CY'+s2]=ovawCand(cy,o=>o.pv+.6*o.p.w+.03*o.p.so); } }
    if(keys.includes('GG')){ /* fielding: the plate engine keeps no fielding rows, so the regular at the position (games) with the best defence rating */
      const reg=bat.filter(o=>o.b.g>=.55*G0), gg=(pos,n)=>reg.filter(o=>pos.includes(o.pos)).sort(ovawSort(y,lg,'GG'+s+pos.join(''),o=>(o.r.def||0)+o.b.g*.04)).slice(0,n);
      for(const pos of ['C','1B','2B','3B','SS'])for(const o of gg([pos],1))add('GG',pos,o,o.r.def||0);
      if(lg==='MLB')for(const pos of OVAW_OF)for(const o of gg([pos],1))add('GG',pos,o,o.r.def||0);
      else for(const o of gg(OVAW_OF,3))add('GG','OF',o,o.r.def||0); }
    if(keys.includes('SS')){ /* silver slugger / best nine: the best bat at the position (1.6 PA per team game) */
      const reg=bat.filter(o=>o.b.pa>=1.6*G0), used=new Set(), top=(pos,n)=>{ const L=reg.filter(o=>pos.includes(o.pos)&&!used.has(o.id)).sort(ovawSort(y,lg,'SS'+s+pos.join(''),o=>o.bv)).slice(0,n); L.forEach(o=>used.add(o.id)); return L; };
      for(const pos of ['C','1B','2B','3B','SS'])for(const o of top([pos],1))add('SS',pos,o,o.bv);
      for(const o of top(OVAW_OF,3))add('SS','OF',o,o.bv);
      const dh=lg!=='NPB'||OVL_C.NPB.some((c,i)=>c[2]===s&&ovgmUsesDH('NPB',i,y));
      if(dh)for(const o of top(['DH','1B','LF','RF'],1))add('SS','DH',o,o.bv);
      if(lg==='NPB'){ const sp=arm.filter(o=>o.p.gs>=o.p.g*.6&&o.p.outs>=1.5*G0).sort(ovawSort(y,lg,'B9P'+s,o=>o.pv)); if(sp[0])add('SS','P',sp[0],sp[0].pv); } } }
  return out;
}
/* award keys a player won (for his season row and for the Korean-abroad line in 35a ovsFinish) */
function ovawKeys(id,lg,y){ const A=G.ovaw?.aw?.[y]?.[lg]; if(!A)return null; return [...new Set(A.rows.filter(r=>r.id===String(id)).map(r=>r.k))]; }
function ovawMark(o,keys){ if(!keys.length||o.src==='a')return; const rows=[...o.rows.values()].sort((a,b)=>((b.pa||0)+(b.outs||0))-((a.pa||0)+(a.outs||0))), r=rows[0]; if(!r)return;
  const key=l=>(l.c??'')+':'+(l.stint??(l===o.e.cu?o.e.osn??0:0));
  for(const l of [r,...(o.e.L||[]).filter(l=>l!==r&&l.y===r.y&&ovsPlateKey(l.l)===ovsPlateKey(r.l)&&key(l)===key(r))])l.aw=[...new Set([...(l.aw||[]),...keys])]; }
/* ---------- season close (35a ovlSeasonEnd, before Korean lines and world rows close) ---------- */
function ovawSeasonEnd(y=G.year){ if(WORLD_BUILD)return 0; let n=0;
  for(const lg of OVAW.lgs){ if(!ovawOn(lg,y))continue; const S=ovawInit(); if(S.aw[y]?.[lg])continue;
    const pool=ovawPool(lg,y); if(!pool.length)continue;
    const A=ovawCompute(lg,y,pool); (S.aw[y]=S.aw[y]||{})[lg]={rows:A.rows,cand:A.cand};
    const by=new Map(); for(const r of A.rows){ if(!by.has(r.id))by.set(r.id,[]); by.get(r.id).push(r.k); }
    for(const o of pool)if(by.has(o.id))ovawMark(o,by.get(o.id));
    ovawRecords(lg,y,pool); n++;
    try{ withRng(rngHash('ovaw-news',lg,y),()=>ovawAwardNews(lg,y,A)); }catch(e){} }
  if(n)ovawTrim(y); return n; }
function ovawTrim(y){ const S=G.ovaw; for(const [k,n] of [['aw',OVAW.keepAw],['as',OVAW.keepY]])for(const yy of Object.keys(S[k]))if(+yy<y-n+1)delete S[k][yy]; if(S.ms.length>OVAW.ms)S.ms.length=OVAW.ms; }
function ovawAwardNews(lg,y,A){ if(G.unemp)return; const big=lg==='MLB'||lg==='NPB', head=k=>A.rows.filter(r=>r.k===k);
  const txt=r=>`${r.s>=0&&ovawSplit(lg)?ovawSideNm(lg,r.s)+' ':''}${ovawAwNm(r.k,lg)} ${r.n}(${ovlNick(lg,r.c)})`;
  const main=[...head('MVP'),...head('CY'),...head('ROY')];
  if(!main.length)return;
  wire('해외',`${y} ${OVL_LBL[lg]} 시상: ${main.map(txt).join(' · ')}`,{});
  if(!big)return;
  const L=main.map(r=>`${txt(r)} — ${r.t}`), gg=head('GG').length, ss=head('SS').length;
  news('리그',`[해외] ${y} ${OVL_LBL[lg]} 시즌 시상`,L.join('\n')+(gg||ss?`\n${ovawAwNm('GG',lg)} ${gg}명, ${ovawAwNm('SS',lg)} ${ss}명도 발표했습니다. 해외 리그 화면 시상 탭에서 볼 수 있습니다.`:''),0,{}); }
/* ---------- record room ---------- */
const OVAW_BEST=[['avg',0,'타율',b=>ovawAvg(b),1],['hr',0,'홈런',b=>b.hr||0],['rbi',0,'타점',b=>b.rbi||0],['h',0,'안타',b=>b.h||0],['sb',0,'도루',b=>b.sb||0],['ops',0,'OPS',b=>ovawOps(b),1],
  ['w',1,'승리',p=>p.w||0],['sv',1,'세이브',p=>p.sv||0],['so',1,'탈삼진',p=>p.so||0],['era',1,'평균자책',p=>-ovawEra(p),1]];
const OVAW_MS={ /* season feats and career marks per league */
  MLB:{hr:50,h:200,sb:60,w:20,sv:50,so:300,cH:3000,cHR:500,cW:300,cSV:500,cSO:3000},
  NPB:{hr:50,h:200,sb:50,w:20,sv:45,so:250,cH:2000,cHR:400,cW:200,cSV:250,cSO:2500},
  CPBL:{hr:35,h:170,sb:45,w:16,sv:35,so:200,cH:1500,cHR:200,cW:100,cSV:150,cSO:1500}}; /* Triple-A: none (big seasons there are common, not feats) */
const ovawCarRow=(lg,id)=>G.ovaw?.car?.[lg]?.[id]||null;
const ovawArr=(o,keys)=>keys.map(k=>Math.round(o[k]||0));
const ovawObj=(a,keys)=>a?Object.fromEntries(keys.map((k,i)=>[k,a[i]||0])):null;
function ovawAddCar(lg,y,id,n,c,P,b,p){ const C=G.ovaw.car[lg]=G.ovaw.car[lg]||{}; let r=C[id];
  if(!r)r=C[id]=[n,y,y,c,P?1:0,0,0]; r[0]=n; r[1]=Math.min(r[1],y); r[2]=Math.max(r[2],y); r[3]=c; r[4]=P?1:0;
  if(b&&b.pa){ const a=r[5]||OVAW_B.map(()=>0); OVAW_B.forEach((k,i)=>a[i]+=Math.round(b[k]||0)); r[5]=a; }
  if(p&&(p.outs||p.g)){ const a=r[6]||OVAW_P.map(()=>0); OVAW_P.forEach((k,i)=>a[i]+=Math.round(p[k]||0)); r[6]=a; }
  return r; }
/* first close for a league: the kept public lines of earlier seasons (up to 4 seasons) seed the career rows, no RNG */
function ovawSeed(lg,y){ const S=G.ovaw; if(S.cy[lg]!=null)return 0; let n=0; const ys=new Set();
  const add=(id,nm,c,P,l)=>{ if(!l||!(l.y<y)||!Number.isInteger(c))return; ys.add(l.y); const r=ovawAddCar(lg,l.y,String(id),nm,c,P,l.outs==null?l:null,l.outs!=null?l:null); n++; return r; };
  for(const e of [...(G.wps?.L||[]),...(typeof ovrAll==='function'?ovrAll():[]),...(G.ovr?.A||[]),...(G.ovp?.L||[])])for(const l of e.L||[])if(ovsPlateKey(l.l)===lg)add(e.i,e.n,l.c??e.c,!!e.P,l);
  for(const a of G.abroad||[])for(const L of a.lines||[])for(const q of ovsParts(L))if(ovsPlateKey(q.lvl)===lg)add(a.id,a.name,q.c,!!a.isP,{...q,y:L.y});
  return n; }
function ovawRecords(lg,y,pool){ const S=ovawInit(); ovawSeed(lg,y); if((S.cy[lg]??-1)>=y)return; S.cy[lg]=y;
  const G0=ovawGames(lg,y), B=S.best[lg]=S.best[lg]||{}, T=OVAW_MS[lg]||{}, feats=[];
  for(const o of pool){ const before=ovawCarRow(lg,o.id), b0=ovawObj(before?.[5],OVAW_B), p0=ovawObj(before?.[6],OVAW_P);
    const r=ovawAddCar(lg,y,o.id,o.n,o.c,o.P,o.P?null:o.b,o.P?o.p:null), b1=ovawObj(r[5],OVAW_B), p1=ovawObj(r[6],OVAW_P);
    for(const [k,isP,,f,q] of OVAW_BEST){ const s=isP?o.p:o.b; if(!s||!!o.P!==!!isP)continue; if(q&&(isP?(s.outs||0)<3*G0:(s.pa||0)<3.1*G0))continue; const v=f(s); if(!q&&!(v>0))continue;
      const L=B[k]=B[k]||[]; if(L.length>=OVAW.top&&v<=L[L.length-1][0])continue; L.push([Math.round(v*1e4)/1e4,o.id,o.n,y,o.c]); L.sort((a,b)=>b[0]-a[0]||a[3]-b[3]); if(L.length>OVAW.top)L.length=OVAW.top; }
    const ms=t=>feats.push([y,lg,o.id,o.n,t]);
    if(!o.P&&o.b){ const b=o.b; if(T.hr&&b.hr>=T.hr)ms(`시즌 ${b.hr}홈런`); if(T.h&&b.h>=T.h)ms(`시즌 ${b.h}안타`); if(T.sb&&b.sb>=T.sb)ms(`시즌 ${b.sb}도루`); if(b.pa>=3.1*G0&&ovawAvg(b)>=.4)ms(`시즌 타율 ${fmt3(ovawAvg(b))}`);
      for(const [k,s,lab] of [['cH','h','안타'],['cHR','hr','홈런']])if(T[k]&&b0&&(b0[s]||0)<T[k]&&(b1[s]||0)>=T[k])ms(`통산 ${T[k]}${lab}`); }
    if(o.P&&o.p){ const p=o.p; if(T.w&&p.w>=T.w)ms(`시즌 ${p.w}승`); if(T.sv&&p.sv>=T.sv)ms(`시즌 ${p.sv}세이브`); if(T.so&&p.so>=T.so)ms(`시즌 ${p.so}탈삼진`); if(p.outs>=3*G0&&ovawEra(p)<1.5)ms(`시즌 평균자책 ${ovawEra(p).toFixed(2)}`);
      for(const [k,s,lab] of [['cW','w','승'],['cSV','sv','세이브'],['cSO','so','탈삼진']])if(T[k]&&p0&&(p0[s]||0)<T[k]&&(p1[s]||0)>=T[k])ms(`통산 ${T[k]}${lab}`); } }
  /* triple crowns: league leaders (one table for the whole league) */
  const qb=pool.filter(o=>!o.P&&o.b&&o.b.pa>=3.1*G0), qp=pool.filter(o=>o.P&&o.p&&o.p.outs>=3*G0), lead=(L,f)=>{ const m=Math.max(...L.map(f)); return L.filter(o=>f(o)===m); };
  if(qb.length){ const a=lead(qb,o=>ovawAvg(o.b)), h=lead(pool.filter(o=>!o.P&&o.b),o=>o.b.hr||0), r=lead(pool.filter(o=>!o.P&&o.b),o=>o.b.rbi||0); for(const o of a)if(h.includes(o)&&r.includes(o))feats.push([y,lg,o.id,o.n,'타격 3관왕']); }
  if(qp.length){ const e=lead(qp,o=>-ovawEra(o.p)), w=lead(pool.filter(o=>o.P&&o.p),o=>o.p.w||0), k=lead(pool.filter(o=>o.P&&o.p),o=>o.p.so||0); for(const o of e)if(w.includes(o)&&k.includes(o))feats.push([y,lg,o.id,o.n,'투수 3관왕']); }
  if(feats.length){ S.ms.unshift(...feats); for(const f of feats.slice(0,6))wire('해외',`${OVL_LBL[lg]} ${f[3]}(${ovlNick(lg,(pool.find(o=>o.id===f[2])||{}).c)}), ${f[4]}`,{}); }
  ovawHof(lg,y);
  /* small careers of players gone for 4 seasons leave the table (save size) */
  const C=S.car[lg]; for(const id of Object.keys(C)){ const r=C[id]; if(r[2]<y-OVAW.prune&&((r[5]?.[1]||0)<300&&(r[6]?.[2]||0)<300))delete C[id]; } }
/* hall of fame: two full seasons after the last game, a career past the league's marks (records of this room) or a career built on awards */
const OVAW_HOF={MLB:{h:2600,hr:450,rbi:1500,w:230,sv:380,so:2700},NPB:{h:1900,hr:350,rbi:1100,w:170,sv:230,so:1900},CPBL:{h:1200,hr:180,rbi:700,w:90,sv:150,so:1000}};
function ovawAwCount(lg,id){ let n=0; for(const y in G.ovaw.aw){ const A=G.ovaw.aw[y]?.[lg]; if(A)for(const r of A.rows)if(r.id===id)n+=r.k==='MVP'||r.k==='CY'?3:r.k==='ROY'?0:1; } return n; }
function ovawHofScore(lg,id,r){ const T=OVAW_HOF[lg]; if(!T)return 0; const b=ovawObj(r[5],OVAW_B), p=ovawObj(r[6],OVAW_P);
  const v=r[4]?Math.max(p?.w/T.w||0,p?.sv/T.sv||0,p?.so/T.so||0):Math.max(b?.h/T.h||0,b?.hr/T.hr||0,b?.rbi/T.rbi||0); return v+ovawAwCount(lg,id)*.08; }
function ovawHof(lg,y){ if(!OVAW_HOF[lg])return; const S=G.ovaw, H=S.hof[lg]=S.hof[lg]||[], have=new Set(H.map(h=>h[0])), C=S.car[lg]||{};
  const L=Object.entries(C).filter(([id,r])=>!have.has(id)&&r[2]<=y-2).map(([id,r])=>({id,r,v:ovawHofScore(lg,id,r)})).filter(x=>x.v>=1).sort((a,b)=>b.v-a.v||ovawTie(y,lg,'hof',a.id)-ovawTie(y,lg,'hof',b.id)).slice(0,3);
  for(const x of L){ const t=ovawCarTxt(x.r); H.push([x.id,x.r[0],y,t,x.r[3]]); wire('해외',`${OVL_LBL[lg]} 명예의 전당 헌액: ${x.r[0]} (${t})`,{});
    if(!G.unemp&&(lg==='MLB'||lg==='NPB'))try{ withRng(rngHash('ovaw-hof',lg,y,x.id),()=>news('리그',`[해외] ${x.r[0]}, ${OVL_LBL[lg]} 명예의 전당 헌액`,`${x.r[1]}~${x.r[2]}시즌 · ${t}`,0,{})); }catch(e){} } }
function ovawCarTxt(r){ if(r[4]&&r[6]){ const p=ovawObj(r[6],OVAW_P); return `${p.w}승 ${p.lo}패 ${p.sv}세이브 · 평균자책 ${ovawEra(p).toFixed(2)} · ${p.so}탈삼진`; }
  const b=ovawObj(r[5],OVAW_B)||{}; return `${b.h||0}안타 ${b.hr||0}홈런 ${b.rbi||0}타점 · 타율 ${fmt3(ovawAvg(b))}`; }
/* career leaders for the screen (pure) */
const OVAW_CAR=[['h',0,'안타'],['hr',0,'홈런'],['rbi',0,'타점'],['sb',0,'도루'],['avg',0,'타율',2000],['w',1,'승리'],['sv',1,'세이브'],['so',1,'탈삼진'],['era',1,'평균자책',3000]];
function ovawCarTop(lg,k,n=10){ const def=OVAW_CAR.find(x=>x[0]===k); if(!def)return []; const [,isP,,min]=def, C=G.ovaw?.car?.[lg]||{}, L=[];
  for(const [id,r] of Object.entries(C)){ const s=isP?ovawObj(r[6],OVAW_P):ovawObj(r[5],OVAW_B); if(!s)continue;
    const v=k==='avg'?(s.ab>=min?ovawAvg(s):null):k==='era'?(s.outs>=min?-ovawEra(s):null):s[k]||0; if(v==null||(!min&&!(v>0)))continue; L.push({id,r,v}); }
  return L.sort((a,b)=>b.v-a.v||a.r[1]-b.r[1]).slice(0,n); }
/* ---------- all-star games (MLB, NPB) ---------- */
/* the break is the longest stretch of days without games in the middle of the fixture grid (35zc/35zg): MLB one game, NPB two */
function ovawAsDays(lg,y=G.year){ if(!ovawSplit(lg))return null;
  const us=lg==='MLB', on=us?typeof ovusDates==='function'&&ovusDates(y):typeof ovjpDates==='function'&&ovjpDates(y); if(!on)return null;
  const D=us?OVUS_DAYS:OVJP_DAYS, s0=us?ovusStart(y):ovjpStart(y); let best=null,run=0;
  for(let i=0;i<D.length;i++){ if(!D[i]){ run++; continue; } if(run>=2&&i>D.length*.3&&i<D.length*.75&&(!best||run>best.n))best={i:i-run,n:run}; run=0; }
  if(!best)return null; const g=us?[s0+best.i+Math.floor(best.n/2)]:[s0+best.i+1,s0+best.i+2];
  return {pick:g[0]-7,g}; }
function ovawRatingsOf(o){ return o.r&&(o.P?o.r.stf!=null:o.r.con!=null)?o.r:null; }
function ovawAsPick(lg,y){ const S=ovawInit(), pool=ovawPool(lg,y).filter(o=>ovawRatingsOf(o)), G0=ovawGames(lg,y); ovawVals(lg,y,pool);
  const asF=o=>o.src==='a'&&o.e.asY!=null&&Math.abs(o.e.asY)===y?o.e.asY>0:null; /* 35c announced Koreans abroad: kept as announced */
  const pop=o=>{ let f=0; try{ f=typeof fameOf==='function'?fameOf(o.e)||0:0; }catch(e){} return f/1000; };
  const r=[[],[]];
  for(const s of [0,1]){ const P=pool.filter(o=>o.s===s&&asF(o)!==false), bat=P.filter(o=>!o.P&&o.b&&o.b.pa>=1.5*G0), arm=P.filter(o=>o.P&&o.p&&o.p.outs>=(o.ro==='SP'?2:.9)*G0);
    const zb=bat.map(o=>o.bv/Math.max(1,o.b.pa)*600), m=Math.max(1,...zb.map(Math.abs));
    const vote=o=>{ const perf=(o.bv/Math.max(1,o.b.pa)*600)/m, h=rngHash('ovaw-vote',lg,y,o.id)/4294967296; return Math.round((.55*Math.max(0,perf+.6)+.45*pop(o))*(0.85+.3*h)*1e6); };
    const used=new Set(), L=[];
    const take=(o,pos,st,v)=>{ used.add(o.id); L.push([o.id,o.n,o.c,pos,o.P?1:0,st?1:0,v||0]); };
    for(const pos of ['C','1B','2B','3B','SS'])for(const o of bat.filter(o=>o.pos===pos&&!used.has(o.id)).map(o=>[o,vote(o)]).sort((a,b)=>b[1]-a[1]||ovawTie(y,lg,'asv',a[0].id)-ovawTie(y,lg,'asv',b[0].id)).slice(0,1))take(o[0],pos,1,o[1]);
    for(const o of bat.filter(o=>OVAW_OF.includes(o.pos)&&!used.has(o.id)).map(o=>[o,vote(o)]).sort((a,b)=>b[1]-a[1]||ovawTie(y,lg,'asv',a[0].id)-ovawTie(y,lg,'asv',b[0].id)).slice(0,3))take(o[0],'OF',1,o[1]);
    for(const o of bat.filter(o=>!used.has(o.id)).map(o=>[o,vote(o)]).sort((a,b)=>b[1]-a[1]||ovawTie(y,lg,'asv',a[0].id)-ovawTie(y,lg,'asv',b[0].id)).slice(0,1))take(o[0],'DH',1,o[1]);
    /* reserves by the record (one more catcher, then the best bats), pitchers 7 starters + 5 relievers */
    for(const o of bat.filter(o=>o.pos==='C'&&!used.has(o.id)).sort(ovawSort(y,lg,'asc',o=>o.ba)).slice(0,1))take(o,'C',0);
    for(const o of bat.filter(o=>!used.has(o.id)).sort(ovawSort(y,lg,'asb',o=>o.ba)).slice(0,16-L.length))take(o,o.pos||'DH',0);
    for(const o of arm.filter(o=>o.ro==='SP'||o.p.gs>=o.p.g*.6).sort(ovawSort(y,lg,'asp',o=>o.pv+.03*o.p.so)).slice(0,7))take(o,'SP',0);
    for(const o of arm.filter(o=>!used.has(o.id)).sort(ovawSort(y,lg,'asr',o=>o.pv+.4*(o.p.sv||0)+.15*(o.p.hld||0))).slice(0,5))take(o,'RP',0);
    for(const o of pool.filter(o=>o.s===s&&asF(o)===true&&!used.has(o.id)))take(o,o.P?(o.ro==='SP'?'SP':'RP'):(o.pos||'DH'),0);
    r[s]=L; }
  const A={d:G.day,r,g:[]}; (S.as[y]=S.as[y]||{})[lg]=A;
  /* the season row of each all-star carries 'AS' (career, fame) */
  const ids=new Set(r.flat().map(x=>x[0])); for(const o of pool)if(ids.has(o.id))ovawMark(o,['AS']);
  if(!G.unemp)try{ withRng(rngHash('ovaw-as-news',lg,y),()=>{ const st=s=>r[s].filter(x=>x[5]).map(x=>`${x[3]==='OF'?'외야':POSK[x[3]]||x[3]} ${x[1]}`).join(', ');
    news('리그',`[해외] ${y} ${OVL_LBL[lg]} 올스타 명단 발표`,`${ovawSideNm(lg,0)} 팬 투표 선발: ${st(0)}\n${ovawSideNm(lg,1)} 팬 투표 선발: ${st(1)}\n올스타전은 ${ovawAsDays(lg,y).g.map(dmd).join('·')}에 열립니다.`,0,{}); }); }catch(e){}
  return A; }
function ovawMan(id,lg,y){ /* ratings for the game (a person who left the pool keeps a league-average body) */
  const k=String(id); for(const e of [...(G.wps?.L||[]),...(typeof ovrAll==='function'?ovrAll():[]),...(G.ovp?.L||[])])if(String(e.i)===k)return e.r;
  const a=(G.abroad||[]).find(a=>String(a.id)===k); const p=a&&ovawRef(a); if(p?.r)return p.r;
  const z=wpsSt(lg); return {con:z,pow:z,eye:z,spd:z,def:z,stf:z,ctl:z,sta:50}; }
function ovawAsGame(lg,y,i){ const S=G.ovaw.as[y][lg], env=OVS_ENV[lg], st=wpsSt(lg), home=(y+i)%2;
  const team=s=>{ const L=S.r[s], row=(x,P)=>({id:x[0],n:x[1],c:x[2],r:ovawMan(x[0],lg,y),p:!!P,role:P?(x[3]==='SP'?'SP':'RP'):null,pos:x[3],
      row:P?{g:0,outs:0,h:0,hr:0,bb:0,hbp:0,so:0,er:0,r:0}:{g:0,pa:0,ab:0,h:0,d:0,tr:0,hr:0,bb:0,hbp:0,so:0,r:0,rbi:0,sf:0}});
    const bats=L.filter(x=>!x[4]), st9=bats.filter(x=>x[5]).map(x=>row(x)), bench=bats.filter(x=>!x[5]).map(x=>row(x));
    st9.sort((a,b)=>ovsPlateBatV(b)-ovsPlateBatV(a)||String(a.id).localeCompare(String(b.id)));
    const sp=L.filter(x=>x[4]&&x[3]==='SP').map(x=>row(x,1)), rp=L.filter(x=>x[4]&&x[3]!=='SP').map(x=>row(x,1));
    const off=i*2, pick=(A,k)=>A.length?A[(off+k)%A.length]:null;
    return {st9,bench,arms:[pick(sp,0),pick(sp,1),pick(sp,2),pick(rp,0),pick(rp,1)].filter(Boolean)}; };
  const T=[team(0),team(1)], H=T[home], A=T[1-home];
  /* three-inning blocks: a new pitcher each block, the bench comes in for the last block; one side object per block */
  const sc=[0,0]; let inn=0, nextA=0, nextH=0; const us=lg==='MLB', max=us?11:9;
  const lineup=(t,b)=>b<2?t.st9:t.st9.map((p,k)=>k>=4&&t.bench[k-4+(b-2)*5]?t.bench[k-4+(b-2)*5]:p);
  const rot=(L,n)=>L.slice(n%L.length).concat(L.slice(0,n%L.length));
  for(let b=0;inn<max;b++){ const aB=lineup(A,b), hB=lineup(H,b), armH=H.arms[Math.min(b,H.arms.length-1)], armA=A.arms[Math.min(b,A.arms.length-1)];
    const away=ovsPlateSide(rot(aB,nextA),[armH,armH,armH],env,st), hm=ovsPlateSide(rot(hB,nextH),[armA,armA,armA],env,st);
    let end=false;
    for(let k=0;k<3&&inn<max;k++){ inn++; const auto=us&&inn>9;
      const a0=away.runs; away.inning(auto,Infinity,inn); sc[0]+=away.runs-a0;
      if(inn>=9&&sc[1]>sc[0]){ end=true; break; }
      const h0=hm.runs; hm.inning(auto,inn>=9?sc[0]-sc[1]+1:Infinity,inn); sc[1]+=hm.runs-h0;
      if(inn>=9&&sc[0]!==sc[1]){ end=true; break; } }
    nextA+=away.next; nextH+=hm.next;
    if(end)break; }
  for(const t of T)for(const p of [...t.st9,...t.bench,...t.arms])if(p.row.pa||p.row.outs||p.row.g)p.row.g=1;
  const winSide=sc[1]>sc[0]?home:sc[0]>sc[1]?1-home:-1;
  const score=(p,s)=>(p.p?(p.row.outs/3)*.9-(p.row.er||0)*1.2+(p.row.so||0)*.2:(p.row.h||0)+(p.row.hr||0)*2+(p.row.rbi||0)+(p.row.r||0)*.5+(p.row.bb||0)*.3)+(s===winSide?1.5:0);
  const all=T.flatMap((t,s)=>[...t.st9,...t.bench,...t.arms].filter(p=>p.row.pa||p.row.outs).map(p=>({p,s,v:score(p,s)})));
  all.sort((a,b)=>b.v-a.v||ovawTie(y,lg,'asm'+i,a.p.id)-ovawTie(y,lg,'asm'+i,b.p.id)); const m=all[0];
  const box=all.filter(x=>x.p.p?x.p.row.outs:x.p.row.h||x.p.row.rbi||x.p.row.bb).slice(0,14).map(x=>[x.p.id,x.p.n,x.s,x.p.p?`${ipStr(x.p.row.outs)}이닝 ${x.p.row.er}실점 ${x.p.row.so}삼진`:`${x.p.row.ab}타수 ${x.p.row.h}안타${x.p.row.hr?` ${x.p.row.hr}홈런`:''}${x.p.row.rbi?` ${x.p.row.rbi}타점`:''}`]);
  return {d:G.day,h:home,sc:[sc[0],sc[1]],inn,w:winSide,mvp:m?[m.p.id,m.p.n,m.s,box.find(b=>b[0]===m.p.id)?.[3]||'']:null,box}; }
function ovawAsPlay(lg,y,i){ const S=G.ovaw.as[y][lg]; if(S.g[i])return S.g[i];
  const g=withRng(rngHash('ovaw-as-game',lg,y,i),()=>ovawAsGame(lg,y,i)); S.g[i]=g;
  const sides=[ovawSideNm(lg,0),ovawSideNm(lg,1)], res=`${sides[1-g.h]} ${g.sc[0]}:${g.sc[1]} ${sides[g.h]}${g.inn>9?` (${g.inn}회)`:''}`, nm=lg==='NPB'?`올스타전 ${i+1}차전`:'올스타전';
  wire('해외',`${OVL_LBL[lg]} ${nm}: ${res}${g.mvp?` · MVP ${g.mvp[1]}`:''}`,{});
  if(!G.unemp)try{ withRng(rngHash('ovaw-as-news2',lg,y,i),()=>news('리그',`[해외] ${y} ${OVL_LBL[lg]} ${nm} ${g.w<0?'무승부':sides[g.w]+' 승리'}`,`${res}.${g.mvp?` MVP는 ${sides[g.mvp[2]]} ${g.mvp[1]}(${g.mvp[3]}).`:''}`,0,{})); }catch(e){}
  return g; }
/* daily (35_abroad ovsDaily): announce the rosters a week before, then play on the game days. A save opened after the break skips that year. */
function ovawDaily(){ if(WORLD_BUILD||!G.ovl)return 0; let n=0; const y=G.year;
  for(const lg of OVAW.asLgs){ if(!ovawOn(lg,y))continue; const D=ovawAsDays(lg,y); if(!D||G.day<D.pick||G.day>D.g[D.g.length-1])continue;
    let A=G.ovaw?.as?.[y]?.[lg]; if(!A){ A=ovawAsPick(lg,y); n++; }
    D.g.forEach((d,i)=>{ if(G.day>=d&&!A.g[i]){ ovawAsPlay(lg,y,i); n++; } }); }
  return n; }
/* screen helpers (pure) */
function ovawYears(lg){ const S=G.ovaw; if(!S)return []; return Object.keys(S.aw).filter(y=>S.aw[y]?.[lg]).map(Number).sort((a,b)=>b-a); }
function ovawAsYears(lg){ const S=G.ovaw; if(!S)return []; return Object.keys(S.as).filter(y=>S.as[y]?.[lg]).map(Number).sort((a,b)=>b-a); }
let _ovawRace={k:''};
function ovawRace(lg){ const y=G.year, k=[G.day,y,lg].join(':'); if(_ovawRace.g===G&&_ovawRace.k===k)return _ovawRace.v; let v=null;
  try{ if(ovawOn(lg,y)&&!G.ovaw?.aw?.[y]?.[lg])v=ovawCompute(lg,y); }catch(e){ v=null; } _ovawRace={g:G,k,v}; return v; }
