/* ===== Foreign OBs and overseas club staffs (owner 12-07 "그 세계에 살게해", stage 2) =====
   - Foreign players who retire in our league (or who left it and later retire abroad) get a compact record in G.fob when they stay in baseball:
     coach/scout at a club of their home league, or an agent at their region's agency (35j). Short careers often leave baseball (nothing stored).
   - Long-career foreigners (retForeignOK) already become G.ob people; most go home (ob.alt k 'abroad' + a G.fob record linked by f.o),
     the rest stay as foreign coach/scout candidates for our clubs (ob.fr: language note, interpreter cost in obCoach/obScout). Some who went home come back later.
   - Overseas club staffs (manager, pitching/hitting coach, scout) are derived from fixed hashes of league/club/role/era: natives are never stored.
     A G.fob holding a slot replaces the native there.
   All draws are seededRand/hash (no main R()). Off while the new-game world is built. Record: {i,p,n,k,lg,P,ps,t,ys,w,ry,a,j,h,o?}; j {r,lg,c,y} | {r:'agc',a,y} | {r:'kr',y} | null. */
const FOB_ROLE={gm:'단장',mgr:'감독',pc:'투수코치',bc:'타격코치',sc:'스카우트',agc:'에이전트'};
const OVS_STF_R=['mgr','pc','bc','sc'];
const OVS_STF_NAT={MLB:['us','us','us','la','ve'],AAA:['us','us','la','ve'],NPB:['jp'],CPBL:['tw'],LMB:['la','la','ve']};
const FOB_MAX=140, FOB_RET_AGE=67, FOB_HOME_P=.6;
const fobU=(...a)=>seededRand('fob:'+a.join(':'))();
const fobOn=()=>!(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0);
function fobNat(nat,foreign){ for(const k in FN)if(FN[k].nat===nat)return k; return foreign==='아시아'?'jp':'us'; }
function fobHomeLg(k,id){ const u=fobU('lg',id); if(k==='jp')return 'NPB'; if(k==='tw')return 'CPBL'; if(k==='au')return 'AAA'; if(k==='la'||k==='ve')return u<.5?'LMB':u<.85?'AAA':'MLB'; return u<.6?'AAA':'MLB'; }
const fobReg=k=>k==='ve'?'la':k;
/* native staff member of an overseas club in year y: one person per era of 3-6 years */
function ovsNative(lg,ci,r,y){ const T=3+Math.floor(fobU('T',lg,ci,r)*4), off=Math.floor(fobU('O',lg,ci,r)*T), era=Math.floor((y+off)/T), sy=era*T-off;
  const rr=seededRand('ovn:'+[lg,ci,r,era].join(':')), nats=OVS_STF_NAT[lg]||['us'], k=nats[Math.floor(rr()*nats.length)], d=fnAll(k);
  const f=d.f[Math.floor(rr()*d.f.length)], l=d.l[Math.floor(rr()*d.l.length)];
  const a0=r==='mgr'?48+Math.floor(rr()*14):r==='sc'?34+Math.floor(rr()*20):40+Math.floor(rr()*16);
  return {n:FN[k].rev?l+' '+f:f+' '+l,a:a0+Math.max(0,y-sy),sy}; }
const fobAt=(lg,ci,r)=>(G.fob||[]).find(f=>f.j&&f.j.lg===lg&&f.j.c===ci&&f.j.r===r)||null;
/* the four staff of a club: natives unless one of our ex-players holds the job */
function ovsStaff(lg,ci,y=G.year){ lg=ovlKey(lg); const out={}; if(!OVL_C[lg]||!(ci>=0))return out;
  const gm=ovgmOffice(lg,ci,y);
  if(gm&&ovgmLive())out.gm={n:gm.n,sy:gm.sy,a:gm.user?meAge()||y-gm.by:y-gm.by,id:gm.id,policy:gm.policy};
  if(ovgmLeague(lg)&&ovgmLive()&&G.ovgm&&y<=G.year)return Object.assign(out,ovgmStaff(lg,ci,y));
  for(const r of OVS_STF_R){ const f=y===G.year?fobAt(lg,ci,r):null; out[r]=f?{n:f.n,a:f.a,sy:f.j.y,fo:f.i}:ovsNative(lg,ci,r,y); } return out; }
function fobJobTxt(j){ if(!j)return ''; if(j.r==='kr')return '국내 복귀'; if(j.r==='agc'){ const a=agcDef(j.a); return `${a?a.n:'해외 에이전시'} 에이전트`; } return `${ovlNm(j.lg,j.c)} ${FOB_ROLE[j.r]||''}`; }
function fobLog(f,t){ (f.h=f.h||[]).push([G.year,t]); if(f.h.length>5)f.h.splice(0,f.h.length-5); }
function fobHist(f){ return (f.h||[]).map(([y,t])=>`${y} ${t}`).join(' · '); }
/* place f in role r: agency by region, or a club of lg without one of ours in that seat (prefer club `pref`) */
function fobPlace(f,r,lg,pref,ex){
  if(r==='agc'){ const A=AGC.filter(a=>a.reg===fobReg(f.k)); const L=A.length?A:AGC.filter(a=>a.reg==='us'); const a=L[Math.floor(fobU('agc',f.i)*L.length)]; f.j={r:'agc',a:a.k,y:G.year}; f.lg=lg; return f.j; }
  const n=OVL_C[lg].length, s=pref>=0&&pref<n?pref:Math.floor(fobU('club',f.i,G.year,r)*n);
  for(let d=0;d<n;d++){ const c=(s+d)%n; if(c===ex||fobAt(lg,c,r)||ovgmCoachLocked(lg,c,r))continue; f.j={r,lg,c,y:G.year}; f.lg=lg; return f.j; }
  return null; }
function fobPrefClub(id,lg){ try{ const p=G.players[id]; if(!p)return -1; const H=foreignClubHistory(p).filter(r=>ovlKey(r.lvl)===lg&&r.c>=0); return H.length?H[H.length-1].c:-1; }catch(e){ return -1; } }
/* our-league line from the player object or the archive card */
function fobKbo(id){ const p=G.players[id]; let rows=null;
  if(p&&p.hist)rows=p.hist.filter(h=>h.lvl==='1군'&&h.src!=='import'&&h.t!=null&&!h.y2); else if(G.arch&&G.arch[id])rows=G.arch[id].rows||[];
  rows=rows||[]; const ys=new Set(rows.map(r=>r.y)).size, war=rows.reduce((s,r)=>s+(+r.war||0),0), last=rows.slice().sort((a,b)=>a.y-b.y).pop();
  return {ys,war:+war.toFixed(1),t:last?last.t:null}; }
function fobNews(f){ if(!f.j||G.unemp)return; const tag=f.t!=null&&team(f.t)?`${tshort(f.t)} 출신 `:'';
  wire('해외',`${tag}${f.n}, ${fobJobTxt(f.j)}${f.j.r==='agc'?'로 새 출발':' 부임'}`,{tid:f.t??null});
  if(f.t===G.user&&f.j.r!=='kr')mail('홍보팀',`우리 구단 출신 ${f.n}, ${fobJobTxt(f.j)}로`,`${f.ys}시즌 우리 유니폼을 입었던 ${f.n}이(가) 고국 야구계에서 ${fobJobTxt(f.j)} 일을 시작했습니다. 해외 리그 구단 화면과 OB 화면에서 볼 수 있습니다.`,{kind:'OB'}); }
/* a foreign player retires here (short career: no G.ob person) */
function fobRetire(p){ if(!fobOn()||!p||!p.foreign)return null; const K=fobKbo(p.id);
  return fobMake({id:p.id,name:p.name,nat:p.nat,foreign:p.foreign,isP:p.isP,pos:posLabel(p),age:p.age,ry:p.retY??G.year,t:K.t??p.team,ys:K.ys,war:K.war}); }
function fobMake(o,quiet){ G.fob=G.fob||[]; const i='f'+o.id; if(G.fob.some(f=>f.i===i)||(G.fobDone||[]).includes(o.id))return null;
  const k=fobNat(o.nat,o.foreign), lg=fobHomeLg(k,o.id), pJob=Math.min(.85,.35+(o.ys||0)*.08+Math.max(0,o.war||0)*.01);
  if(!o.ob&&(!(o.ys>=1)||fobU('job',o.id)>=pJob||o.age>=62))return null; /* leaves baseball: nothing stored */
  const f={i,p:o.id,n:o.name,k,lg,P:o.isP?1:0,ps:o.pos||'',t:o.t??null,ys:o.ys||0,w:+(+o.war||0).toFixed(1),ry:o.ry,a:o.age,j:null,h:[]}; if(o.ob)f.o=o.ob;
  const v=fobU('path',o.id); let r=o.r||(v<.5?(o.isP?'pc':'bc'):v<.78?'sc':'agc'); if(!o.r&&o.age>=55&&r!=='agc')r='sc';
  if(fobPlace(f,r,lg,fobPrefClub(o.id,lg)))fobLog(f,fobJobTxt(f.j)); G.fob.push(f); if(!quiet)fobNews(f); fobTrim(); return f; }
/* long-career foreigner who became a G.ob person (02_offseason, inside the withRng of that retirement): home or stay */
function fobFromOb(ob,p){ if(!ob||!p||!fobOn())return ob; const k=fobNat(p.nat,p.foreign); ob.fr={k};
  if(ob.pc||p.stfOf||fobU('home',p.id)>=FOB_HOME_P){ ob.log.push({y:G.year,t:'국내에 남아 지도자의 길을 준비합니다(통역 동행)'}); return ob; }
  const r=ob.path==='scout'?'sc':ob.path==='front'?'agc':ob.isP?'pc':'bc';
  const f=fobMake({id:p.id,name:p.name,nat:p.nat,foreign:p.foreign,isP:p.isP,pos:posLabel(p),age:p.age,ry:G.year,t:ob.team,ys:ob.ys,war:ob.war,ob:ob.id,r});
  if(f&&f.j){ ob.alt={k:'abroad',t:fobJobTxt(f.j)}; ob.log.push({y:G.year,t:`고국으로 돌아가 ${fobJobTxt(f.j)}`}); } return ob; }
/* a foreigner who left our league retires abroad (35a ovsForeignYear) */
function fobAbroad(a,age){ if(!fobOn()||!a||!a.foreign||a.from==null)return null; const K=fobKbo(a.id); if(!(K.ys>=1))return null; const p=G.players[a.id];
  return fobMake({id:a.id,name:a.name,nat:p?p.nat:a.fr&&a.fr.nat,foreign:a.foreign,isP:a.isP,pos:a.pos,age:Number.isFinite(age)?age:(p?p.age:35),ry:G.year,t:K.t??a.from,ys:K.ys,war:K.war}); }
const fobOb=f=>f&&f.o&&G.ob?G.ob.find(o=>o.id===f.o)||null:null;
/* winter: age, retire from jobs, move clubs, promote to manager, some long-career ones come back to our league */
function fobYear(){ if(!fobOn()||!G.fob||G.fobY===G.year)return; G.fobY=G.year;
  for(const f of G.fob){ try{ if(f.ry!==G.year)f.a++; const j=f.j, ob=fobOb(f); if(!j||j.r==='kr')continue; const u=fobU('yr',f.i,G.year), yrs=G.year-j.y;
    if(j.lg&&ovgmCoachLocked(j.lg,j.c,j.r)&&ovgmSlot(j.lg,j.c).crew[j.r].fo===f.i)continue;
    if(f.a>=FOB_RET_AGE){ fobLog(f,'은퇴'); f.j=null; if(ob&&ob.alt&&ob.alt.k==='abroad')ob.alt=null; continue; }
    if(ob&&f.ys>=5&&yrs>=2&&f.a<=58&&u<.14){ fobLog(f,'국내 리그 복귀 추진'); f.j={r:'kr',y:G.year}; ob.alt=null; ob.readyY=Math.min(ob.readyY||G.year,G.year); ob.log.push({y:G.year,t:'고국 생활을 마치고 다시 한국 무대 자리를 찾습니다'}); continue; }
    if(j.r==='agc'||j.r==='mgr')continue;
    if((j.r==='pc'||j.r==='bc')&&yrs>=3&&f.a>=45&&u<.16&&j.lg!=='MLB'){ if(!fobAt(j.lg,j.c,'mgr')&&!ovgmCoachLocked(j.lg,j.c,'mgr')){ f.j={r:'mgr',lg:j.lg,c:j.c,y:G.year}; fobLog(f,fobJobTxt(f.j)+' 승격'); fobNews(f); continue; } }
    if(yrs>=3&&u>=.16&&u<.34){ const old=j.c; if(fobPlace(f,j.r,j.lg,-1,old)){ fobLog(f,fobJobTxt(f.j)); fobNews(f); } else f.j=j; }
  }catch(e){} }
  for(const f of G.fob){ const ob=fobOb(f); if(ob&&ob.alt&&ob.alt.k==='abroad'&&f.j&&f.j.r!=='kr')ob.alt.t=fobJobTxt(f.j); }
  fobTrim(); }
/* save size: drop the oldest records that are no longer working and not tied to a G.ob person */
function fobTrim(){ const L=G.fob||[]; if(L.length<=FOB_MAX)return; const idle=L.filter(f=>!f.j&&!fobOb(f)).sort((a,b)=>a.ry-b.ry); const drop=new Set(idle.slice(0,L.length-FOB_MAX).map(f=>f.i));
  /* review8 12-12 #2: remember the players whose record was dropped, so fobMigrate on a later load does not give the same person a new job */
  if(drop.size){ const D=G.fobDone=G.fobDone||[]; for(const f of L)if(drop.has(f.i)&&!D.includes(f.p))D.push(f.p); } G.fob=L.filter(f=>!drop.has(f.i)); }
/* old saves: foreigners who retired here since the game started get their record, with the job they would have taken (fixed hashes, idempotent); old foreign G.ob people get the language mark */
function fobMigrate(){ if(!G||!G.players||!Number.isFinite(G.startY))return 0; let n=0;
  for(const p of Object.values(G.players)){ if(!p.foreign||p.team!=null||p.retY==null||p.retY<G.startY||p.retY>G.year)continue; if((G.fob||[]).some(f=>f.i==='f'+p.id)||(G.fobDone||[]).includes(p.id)||(G.ob||[]).some(o=>String(o.fid)===String(p.id)))continue;
    const K=fobKbo(p.id); const f=fobMake({id:p.id,name:p.name,nat:p.nat,foreign:p.foreign,isP:p.isP,pos:posLabel(p),age:p.age,ry:p.retY,t:K.t,ys:K.ys,war:K.war},true); if(f){ if(f.j)f.j.y=Math.min(f.j.y,p.retY+1); n++; } }
  return n; }
/* foreign origin of an OB, derived (no stored marker, so new worlds and old saves stay identical) */
function obFr(ob){ if(!ob)return null; if(ob.fr)return ob.fr; const a=G.arch&&G.arch[ob.fid], p=G.players&&G.players[ob.fid]; const fo=(a&&a.foreign)||(p&&p.foreign); return fo?{k:fobNat((p&&p.nat)||(a&&a.nat),fo)}:null; }
/* career line for any retired person: "2071년 은퇴 · 현 ○○ 타격코치" (player sheets, archive cards, staff cards) */
function lifeLine(id){ if(id==null)return ''; const sid=String(id);
  const ob=(G.ob||[]).find(o=>String(o.fid)===sid); if(ob){ let w=null; try{ w=obWhere(ob); }catch(e){} if(!w)return `${ob.retY}년 은퇴`; const busy=!['free','wait'].includes(w.k); return `${ob.retY}년 은퇴 · ${busy?'현 ':''}${w.t}`; }
  const f=(G.fob||[]).find(x=>String(x.p)===sid); if(f)return `${f.ry}년 은퇴 · ${f.j?(f.j.r==='kr'?'국내 리그 자리를 찾는 중':'현 '+fobJobTxt(f.j)):'야구계를 떠남'}`;
  const p=G.players&&G.players[id]; if(p&&p.retY!=null&&p.team==null)return `${p.retY}년 은퇴`; return ''; }
/* OB person (G.ob) -> his foreign record, if any */
const fobOfOb=ob=>ob&&(G.fob||[]).find(f=>f.o===ob.id)||null;
/* agents who played in our league, for agency talk (35j) */
const agcAgents=k=>(G.fob||[]).filter(f=>f.j&&f.j.r==='agc'&&f.j.a===k);
/* counts for checks: foreign OBs, filled overseas seats, ex-players hired back by our clubs */
function fobStats(){ const L=G.fob||[]; const seats=L.filter(f=>f.j&&f.j.lg&&f.j.r!=='agc'&&f.j.r!=='kr').length; let hired=0, fr=0;
  for(const o of G.ob||[]){ if(!obFr(o))continue; fr++; const w=obWhere(o); if(['coach','scout','mgr','gm','med'].includes(w.k))hired++; }
  return {fob:L.length,working:L.filter(f=>f.j&&f.j.r!=='kr').length,seats,agents:L.filter(f=>f.j&&f.j.r==='agc').length,frOb:fr,hired,back:L.filter(f=>f.j&&f.j.r==='kr').length}; }
