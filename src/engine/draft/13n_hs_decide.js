/* ===== 내 학교 결정 (audit 12-13, owner "고교리그 개선"): the director's open decisions in one list, with deadline and the default that
   applies when nobody answers; a result line for each closed decision (by hand or by default); mail buttons retired once a decision closes.
   Reads existing state only (J.ev events 13f, J.rn coach renewal 13c, J.offs sponsor offers 13c, J.tro/J.tri transfer requests 13h).
   Saved: J.dOpen (yesterday's open list, to spot defaults) and J.dlog (last 12 results). RNG-free; nothing runs without a director. */
const HSN_A=['hsfAns','hsdRenew','hsdOff','hsqTro','hsqTri'], HSN_DAYS=60;
const HSN_OFF={corp:'기업 훈련 지원금 제안',city:'지자체 육성 지원 제안',bus:'기업 선수단 버스 기증 제안'};
function hsnOpen(){ const J=hsDir(); if(!J)return []; const Y=G.year, out=[];
  for(const E of hsfEvPending()){ const T=HSF_EVT[E.k], dv=E.k==='inc'?0:1;
    out.push({key:'ev:'+E.id,opened:E.d,t:T.t,due:E.k==='pa'?dnum(Y,2,28):E.k==='ac'?dnum(Y,7,1):E.k==='inc'?E.d+7:null,dueT:E.k==='ace'?'대회가 끝날 때':'',def:T.o[dv][0],acts:T.o.map((x,i)=>({l:x[0],a:'hsfAns',v:E.id+':'+i}))}); }
  const rn=J.rn, S=hsDirSchool(); if(rn&&rn.y===Y&&rn.st===0&&S&&S.coach)out.push({key:'rn:'+Y,opened:dnum(Y,12,1),t:`${S.coach.name} 감독 재계약`,due:dnum(Y+1,1,1),def:`요구대로 재계약(${money(rn.dem)})`,acts:[{l:'재계약',a:'hsdRenew',v:'1'},{l:'결별',a:'hsdRenew',v:'0'}]});
  for(const o of J.offs||[])if(G.day-o.d<=30)out.push({key:'off:'+o.id,opened:o.d,t:HSN_OFF[o.t]||'후원 제안',due:o.d+30,def:'받지 않음',acts:[{l:'수락',a:'hsdOff',v:o.id+':1'},{l:'거절',a:'hsdOff',v:o.id+':0'}]});
  for(const r of J.tro||[])if(r.st===-1)out.push({key:'tro:'+r.id+':'+r.d,opened:r.d,t:`전출 요청: ${r.n}`,due:r.d+HSQ_REQ_DAYS,def:'전학 보냄',acts:[{l:'면담·설득',a:'hsqTro',v:r.id+':1'},{l:'보내 주기',a:'hsqTro',v:r.id+':0'}]});
  for(const r of J.tri||[])if(r.st===-1)out.push({key:'tri:'+r.id+':'+r.d,opened:r.d,t:`전입 문의: ${r.n}`,due:r.d+HSQ_REQ_DAYS,def:'받지 않음',acts:[{l:'받기',a:'hsqTri',v:r.id+':1'},{l:'거절',a:'hsqTri',v:r.id+':0'}]});
  return out.sort((a,b)=>(a.due??1e9)-(b.due??1e9)||(a.key<b.key?-1:1)); }
function hsnLog(J,t,auto){ J.dlog=(J.dlog||[]).concat({d:G.day,t,a:auto?1:0}).slice(-12); }
/* recent results (newest first) */
function hsnDone(){ const J=hsDir(); return J?(J.dlog||[]).filter(x=>G.day-x.d<=HSN_DAYS).slice().reverse():[]; }
/* mail buttons of closed decisions (or of a school the user no longer runs) are removed; the mail text stays */
function hsnMail(open){
  // Renewals reuse 0/1 each winter. The same player can also make another transfer request.
  const school=hsDir()?.n, live=new Map((open||hsnOpen()).flatMap(x=>x.acts.map(c=>[c.a+'|'+c.v,x.opened])));
  for(const m of G.mail||[]){
    if(!m?.acts?.some(c=>HSN_A.includes(c.a)))continue;
    const keep=m.acts.filter(c=>{
      if(!HSN_A.includes(c.a))return true;
      const key=c.a+'|'+c.v;
      return school!=null&&m.from===school&&live.has(key)&&live.get(key)===(m.day0??m.day);
    });
    if(keep.length!==m.acts.length)m.acts=keep;
  }
}
/* daily (end of hsDirDaily): decisions that closed since yesterday without an answer get a "기본 처리" line */
function hsnSync(){ const J=hsDir(); if(!J||WORLD_BUILD>0)return; hsnYear(J); const open=hsnOpen(), keys=new Set(open.map(x=>x.key));
  for(const p of J.dOpen||[])if(!keys.has(p.key))hsnLog(J,`${p.t}: 기본 처리 · ${p.def}`,1);
  J.dOpen=open.map(x=>({key:x.key,t:x.t,def:x.def})); hsnMail(open); }
/* the one entry for answering (mail buttons and the director screen): a closed decision is logged with the chosen option */
function hsnAnswer(a,v){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; const s=String(v), i=s.lastIndexOf(':'), id=s.slice(0,i), k=s.slice(i+1);
  const it=hsnOpen().find(x=>x.acts.some(c=>c.a===a&&String(c.v)===s)); let r;
  if(a==='hsfAns')r=hsfAns(id,k); else if(a==='hsdRenew')r=hsdRenew(s); else if(a==='hsdOff')r=hsdOffer(id,k); else if(a==='hsqTro')r=hsqTroAns(id,k); else if(a==='hsqTri')r=hsqTriAns(id,k); else return '없는 결정입니다.';
  const J2=hsDir(); if(it&&J2&&!hsnOpen().some(x=>x.key===it.key)){ hsnLog(J2,`${it.t}: ${it.acts.find(c=>c.a===a&&String(c.v)===s).l}`,0); J2.dOpen=(J2.dOpen||[]).filter(x=>x.key!==it.key); }
  if(J2)hsnMail(); return r; }
/* old saves / leaving the school: buttons of decisions that can no longer be answered go away (idempotent, RNG-free) */
function hsnMigrate(){ if(!G||!G.mail)return; if(hsDir())hsnMail(); else hsnMail([]); }
/* ---------- choice -> result (season summary mail, Sep 2) ----------
   J.ds0 = {y, v}: discontent when the year started under this director (first daily sync of the year) */
function hsnYear(J){ if(!J.ds0||J.ds0.y!==G.year)J.ds0={y:G.year,v:J.dis??30}; }
function hsnLine(u,y,n){ if(u.kind==='e'){ const r=(u.src.y||[]).find(x=>x[0]===y); if(!r)return null; const K=u.src.P?AM_PK:AM_BK, o={}; K.forEach((k,j)=>o[k]=r[j+2]||0); return o; }
  if(u.kind==='f'){ const f=u.src; return amFillRow(G.amL&&G.amL.y===y?G.amL:null,n,f.ey,f.isP,f.i); } return null; }
const hsnIp=o=>`${Math.floor(o/3)}${o%3?'.'+o%3:''}`;
function hsnSeason(J,Y){ const n=J.n, R0=(amRosters(Y)||{})[n], out=[]; const d0=J.ds0&&J.ds0.y===Y?J.ds0.v:null;
  const fr=R0?R0.B.concat(R0.P).filter(u=>(u.gr??(u.kind==='e'?amGrade(u.src,Y):0))===1).length:0;
  out.push(`회비 월 ${J.fee}만 원 → 학부모 불만 ${d0!=null?`${d0} → ${J.dis}`:J.dis}${J.fee>=55?' (회비가 높을수록 불만이 오르고 신입생 영입에 불리)':''} · 올해 1학년 ${fr}명`);
  if(R0){ const P=amPol(n), sP=R0.P.map(u=>({u,o:hsnLine(u,Y,n)})).filter(x=>x.o&&x.o.outs>0).sort((a,b)=>b.o.outs-a.o.outs), ace=sP[0];
    const pa=R0.B.filter(u=>(u.gr??(u.kind==='e'?amGrade(u.src,Y):0))===1).reduce((s,u)=>{ const o=hsnLine(u,Y,n); return s+(o?o.pa||0:0); },0);
    if(P)out.push(`운영 방침(${HSP_N.ace} ${HSP_V.ace[P.ace]} · ${HSP_N.fr} ${HSP_V.fr[P.fr]} · ${HSP_V.bal[P.bal]}) → ${ace?`에이스 ${ace.u.src.n||ace.u.src.name} ${hsnIp(ace.o.outs)}이닝 · 투구 ${ace.o.np||0}개`:'에이스 기록 없음'} · 1학년 타석 ${pa}`); }
  return out; }
/* ---------- 일반 부원 승격 (owner "일반 부원도 조작 대상") ----------
   Giving a default (amFill) member of the director's school a personal training plan or a talk turns him into a named pipeline entry
   (same id, same name/ratings/season line via amDepE), so growth, talks, transfers and the graduation path then apply to him as to any
   named member. The default slot is closed through the same per-class list the pro applicants use (amFS().cv), and squad counts skip
   promoted entries (e.pm) so the headcount does not change. His winter growth runs on a hashed stream (amGrowAll), so main R() is untouched. */
function hsnPromote(fid){ if(userRole()!=='hs')return '맡은 학교가 없습니다.'; const J=hsDir(), q=amFId(fid); if(!q||q.sch!==J.n)return '우리 학교 일반 부원이 아닙니다.';
  const U=amPipe(); if(U.L[fid])return ''; const f=amFill(J.n,G.year,'hs',amLvOf(J.n)).find(x=>x.id===fid); if(!f)return '지금 명단에 없는 부원입니다.';
  const e0=amDepE(fid,G.year); if(!e0)return '지금 명단에 없는 부원입니다.'; const C=AMC.hs, gp=[]; for(let g=f.gr;g<3;g++)gp.push(Math.round((amFGrow(f.P0,g+1,C.fg)-amFGrow(f.P0,g,C.fg))*10)/10);
  const e=Object.assign({},e0,{y:e0.y.map(r=>r.slice()),r:Object.assign({},e0.r),amObs:Object.assign({},e0.amObs||{}),gp,pm:G.year}); delete e.dep; delete e.gr;
  hsoPromotion(hsDirSchool(),e); if(G.hsq?.p?.[fid]?.hOut)e.hOut=G.hsq.p[fid].hOut; U.L[fid]=e; const F=amFS(), k=q.sch+'#'+q.ey; (F.cv[k]=F.cv[k]||[]).push((q.isP?'p':'b')+q.i);
  _hsqMem=null; try{ _amRos=null; _amFE=null; _amFYR=null; }catch(x){} J.log.push({y:G.year,t:`일반 부원 ${e.n} 집중 관리 시작`}); return ''; }
const hsnIsFill=id=>!!amFId(id)&&!amPipe().L[id];
