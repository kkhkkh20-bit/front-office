/* ===== 12-13 front-office departments (owner 12-13) =====
   Under the GM, five departments modelled on how Korean pro clubs organise the front office (fictional people only):
     ops  운영팀      선수단 운영·연봉/계약 실무 -> domestic salary talks: asking price down, acceptance band up (41 salAskBase / salAccepts)
     dev  육성팀      퓨처스·재활 관리          -> winter growth env of futures-heavy players <=27 (04 develop), injury length of futures players (45b injLenF)
     pr   홍보팀      언론 대응                 -> negative news tone softened (18 personalNewsTone, also AI personal-life news)
     mkt  마케팅팀    관중·굿즈·후원 영업        -> attendance (37 attOf), merchandise (19b merchMul); frtMktMul(tid,'spon') is exposed for the sponsor code (49, not wired here)
     intl 국제업무팀  외국인 비자·통역·적응      -> monthly foreign adaptation gain (73 fAdaptMonthly)
   전력분석팀 (analysts) and 스카우트팀 (scouts) already exist; the UI links to them, nothing is duplicated.
   Each department: a head (팀장) and one optional staff member (팀원). Ability per department from front aptitude, front years and background
   (frtAb). Level = head ability + a quarter of the staff member's ability over 45; an empty head = no effect at all (every hook returns the old value).
   Effect share = clamp((level-40)/40,0,1) times a small cap (FRT_CAP). People: career front staff (hash market, refreshed monthly) and retired players
   (OBs) already working in the club's front (ob.alt front) or, for a manual hire, free OBs on the front path.
   RNG: hashes only (rngHash('front',...)); no main R(), no withRng stream. Nothing during buildWorld; the store (G.frt) starts in the first winter
   (Nov 1 of the first season); older saves get empty departments on load (frtMigrate, idempotent, RNG-free) and are staffed the next winter.
   Parity: AI clubs and the delegated user ('fvac', default on) staff empty heads with the same rule (frtAutoTeam) and pay the same salaries
   (AI: aiOpsCost line, user: G.spend.front). AI assistants use the manual hire rules. The user's fvac delegation stays head-only. */
const FRT_D={ops:{l:'운영팀',h:'운영팀장',d:'선수단 운영 · 연봉·계약 실무'},dev:{l:'육성팀',h:'육성팀장',d:'퓨처스 · 재활 선수 관리'},pr:{l:'홍보팀',h:'홍보팀장',d:'언론 대응 · 선수단 이미지'},mkt:{l:'마케팅팀',h:'마케팅팀장',d:'관중 · 상품 · 후원 영업'},intl:{l:'국제업무팀',h:'국제업무팀장',d:'외국인 선수 비자 · 통역 · 생활 적응'}};
const FRT_K=['ops','dev','pr','mkt','intl'];
const FRT_CAP={ops:{ask:.02,tol:.01},dev:{grow:.03,rehab:.05},pr:{soft:.15},mkt:{att:.015,merch:.03,spon:.02},intl:{adapt:.5}};
const FRT_MKT_N=12, FRT_RET=67, FRT_MEMBER_MIN=49;
const FRT_BG={ops:['구단 운영팀 공채 출신','선수단 매니저 출신','에이전시 계약 실무 출신'],dev:['퓨처스 운영 매니저 출신','체육학 석사 · 육성 기획 출신','재활센터 운영 출신'],pr:['스포츠지 기자 출신','방송사 야구 PD 출신','기업 홍보실 출신'],mkt:['광고대행사 출신','유통 기업 마케팅 출신','구단 티켓 영업 출신'],intl:['통역 출신','해외 구단 연수 · 국제 스카우트 출신','외국계 기업 인사팀 출신']};
const frtU=(...a)=>rngHash('front',...a)/4294967296;
const frtZ=(...a)=>{ const u=frtU(...a,'z1'), v=frtU(...a,'z2'); return Math.sqrt(-2*Math.log(Math.max(1e-9,u)))*Math.cos(2*Math.PI*v); };
function frtOn(){ return !(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)&&!!(typeof G!=='undefined'&&G&&G.frt&&G.frt.t); }
function frtSeats(tid){ return frtOn()&&G.frt.t[tid]||null; }
function frtSeat(tid,d,r){ const X=frtSeats(tid), s=X&&X[d]; return s&&s[r||'h']||null; }
/* ---- people ---- */
function frtObOf(c){ if(!c||c.ob==null)return null; return (G.ob||[]).find(o=>o.id===c.ob)||null; }
function frtExp(c){ if(!c)return 0; if(c.ob!=null){ const ob=frtObOf(c); if(ob)return ob.fy||0; } return c.exp||0; }
/* front aptitude of a retired player: the frozen 01c value (ob.fa) or the same formula from his personality (hash, no RNG) */
function frtObApt(ob){ if(ob.fa!=null)return ob.fa; const P=ob.pers||{amb:10,pro:10,loy:10}; return Math.round(clamp(40+(P.amb??10)*1.1+(P.pro??10)*.9+((P.loy??10)-10)*.4+hn('stffr',String(ob.id))*3-20,25,85)); }
function frtAb(c,d){ if(!c)return 0; return clamp(Math.round((c.apt||45)+Math.min(12,frtExp(c)*1.2)+(c.bg===d?5:0)+hn('fofit'+d,String(c.id))*3-6),25,92); }
function frtSalOf(ab,r){ return r==='s'?round5(clamp(18+(ab-50)*1.2,12,60)):round5(clamp(30+(ab-50)*2.5,20,130)); }
function mkFrt(key,o){ o=o||{}; const u=t=>frtU(key,t), z=t=>frtZ(key,t), b=o.boost||0, bg=FRT_K[Math.floor(u('bg')*FRT_K.length)];
  const age=o.young?27+Math.floor(u('a')*6):33+Math.floor(u('a')*26);
  return {id:'fo'+(rngHash('frontid',key)%1e9),name:nameH('fo:'+key),age,apt:clamp(Math.round(50+z('apt')*6+b),25,88),exp:o.young?Math.floor(u('e')*3):Math.max(0,Math.min(25,age-30-Math.floor(u('e')*6))),bg,car:FRT_BG[bg][Math.floor(u('car')*3)],yrs:0,hist:[]}; }
function mkFrtCand(key){ const x=frtU(key,'tier'); return x<.1?mkFrt(key,{boost:8+Math.floor(frtU(key,'b')*6)}):x<.75?mkFrt(key):mkFrt(key,{boost:-3-Math.floor(frtU(key,'b')*4),young:1}); }
function frtObPerson(ob){ const P=ob.pers||{}; let tm=''; try{ tm=tshort(ob.team)+' '; }catch(e){}
  return {id:'fob'+ob.id,ob:ob.id,name:ob.name,age:ob.age,apt:frtObApt(ob),exp:0,bg:(P.pro??10)>=(P.amb??10)?'dev':'ops',car:`${tm}${ob.pos||'선수'} 출신 · 은퇴 후 프런트`,yrs:0,hist:[]}; }
function frtAll(){ const S=G.frt; if(!S)return []; const L=[]; for(const tid in S.t){ const X=S.t[tid]; for(const d of FRT_K){ const s=X&&X[d]; if(s){ if(s.h)L.push(s.h); if(s.s)L.push(s.s); } } } return L; }
function frtWhere(id){ const S=G.frt; if(!S)return null; for(const tid in S.t){ const X=S.t[tid]; for(const d of FRT_K)for(const r of ['h','s'])if(X&&X[d]&&X[d][r]&&X[d][r].id===id)return {tid:+tid,d,r}; } return null; }
function frtHist(c,tid,a,x){ (c.hist=c.hist||[]).push({y:G.year,d:G.day,t:tid,a,...(x?{x}:{})}); if(c.hist.length>20)c.hist.shift(); }
/* A short reason for the OB list. The candidate pool and a direct invitation must agree before any club or fan state changes. */
function frtObWhy(o,seated){
  if(seated?seated.has(o.id):frtAll().some(c=>c.ob===o.id))return '부서 재직 중';
  if(o.age>=FRT_RET-1||o.age<28)return '나이 제한';
  if(G.year<(o.readyY??0))return '활동 대기 중';
  return '';
}
/* OBs this club can staff: its own front OBs (AI and auto rule), plus free front-path OBs for a manual hire */
function frtObCands(tid,manual){ let L=[]; try{ const seated=new Set(frtAll().map(c=>c.ob).filter(x=>x!=null));
    L=(G.ob||[]).filter(o=>{ if(frtObWhy(o,seated))return false; const w=obWhere(o);
      if(w.k==='front')return w.tid===tid; return !!manual&&w.k==='free'&&(o.path==='front'||frtObApt(o)>=60); }); }catch(e){ return []; }
  return L.map(frtObPerson); }
/* ---- store ---- */
function frtInit(){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return null; if(!G||!G.teams)return null; const o=dobj(G.day);
  const S=G.frt=G.frt||{v:1,t:{},mkt:[],mon:null,ctY:o.m>=11?o.y:o.y-1,ageY:o.y,rev:0};
  for(const t of G.teams)if(!S.t[t.id]){ S.t[t.id]={}; for(const d of FRT_K)S.t[t.id][d]={h:null,s:null}; }
  frtMktFill(); return S; }
/* old saves (load): empty departments once the save is past its first season; idempotent, no RNG */
function frtMigrate(){ if(!G||!G.teams||G.frt)return; const pastFirst=G.startY!=null?G.year>G.startY:(G.history||[]).length>0; if(pastFirst)frtInit(); }
function frtMktFill(tag,members=false){
  const S=G.frt; if(!S)return;
  // After hiring heads, a full market can contain only low-impact
  // candidates. Accept more applications during a hiring round, including
  // after the last club, without removing anyone or rerolling a candidate.
  const fit=c=>c.age<FRT_RET-1&&FRT_K.some(d=>frtAb(c,d)>=FRT_MEMBER_MIN);
  let ready=members?S.mkt.filter(fit).length:0;
  const more=()=>S.mkt.length<FRT_MKT_N||members&&ready<4&&S.mkt.length<2*FRT_MKT_N;
  if(!more())return;
  const ids=new Set([...frtAll(),...S.mkt].map(c=>c.id)), mon=tag||S.mon||'0';
  const limit=aiWinOn()?Math.max(60,ids.size+2*FRT_MKT_N):60;
  for(let i=0;more()&&i<limit;i++){
    const c=mkFrtCand(`mkt:${mon}:${i}`);
    if(ids.has(c.id))continue;
    ids.add(c.id); S.mkt.push(c);
    if(members&&fit(c))ready++;
  }
}
function frtSal(tid){ const X=frtSeats(tid); if(!X)return 0; let s=0; for(const d of FRT_K){ const z=X[d]; if(z&&z.h)s+=z.h.sal||0; if(z&&z.s)s+=z.s.sal||0; } return s; }
function frtSev(c){ return c?Math.round((c.sal||0)*Math.max(0,(c.yrs||0)-1)*.5+(c.sal||0)*.25):0; }
/* ---- levels and effects (cached per day and change) ---- */
let _frtC={k:null,g:null,v:{}};
function frtLv(tid,d){ if(!frtOn()||tid==null||staffOff())return 0; /* 12-16 staff off: no department effect (= the old value of every hook) */ const k=G.day+':'+(G.frt.rev||0); if(_frtC.k!==k||_frtC.g!==G)_frtC={k,g:G,v:{}}; const ck=tid+':'+d; if(_frtC.v[ck]!=null)return _frtC.v[ck];
  const z=G.frt.t[tid]&&G.frt.t[tid][d]; let lv=0; if(z&&z.h){ lv=frtAb(z.h,d); if(z.s)lv+=Math.max(0,frtAb(z.s,d)-45)*.25; lv=Math.min(95,Math.round(lv*10)/10); }
  return _frtC.v[ck]=lv; }
const frtShareOfLv=lv=>lv>0?clamp((lv-40)/40,0,1):0;
function frtShare(tid,d){ return frtShareOfLv(frtLv(tid,d)); }
function frtOpsAskM(tid){ return 1-FRT_CAP.ops.ask*frtShare(tid,'ops'); }
function frtOpsTol(tid){ return FRT_CAP.ops.tol*frtShare(tid,'ops'); }
/* futures-heavy player this season (more futures than 1군 PA/outs, or no 1군 line at 27 or younger) */
function frtFut(p){ if(!p||p.team==null)return false; let a=null,f=null; try{ a=seasonTotal(p,G.year,'1군'); f=seasonTotal(p,G.year,'퓨처스'); }catch(e){ return false; }
  const k=p.isP?'outs':'pa', av=a?a[k]||0:0, fv=f?f[k]||0:0; return fv>av||(!av&&p.age<=27); }
function frtDevGrowM(p){ if(!frtOn()||!p||p.team==null||p.age>27||p.foreign||!frtFut(p))return 1; return 1+FRT_CAP.dev.grow*frtShare(p.team,'dev'); }
function frtRehabM(p,tid){ if(!frtOn()||tid==null||!frtFut(p))return 1; return 1-FRT_CAP.dev.rehab*frtShare(tid,'dev'); }
function frtPrSoft(tid){ return 1-FRT_CAP.pr.soft*frtShare(tid,'pr'); }
function frtMktAttM(tid){ return 1+FRT_CAP.mkt.att*frtShare(tid,'mkt'); }
/* exposed for the sponsor code (49_sponsors, sponsor-1213): k 'att' | 'merch' | 'spon'. Returns 1 when the department is empty */
function frtMktMul(tid,k){ const c=FRT_CAP.mkt[k||'spon']; return c==null?1:1+c*frtShare(tid,'mkt'); }
function frtIntlAd(tid){ return FRT_CAP.intl.adapt*frtShare(tid,'intl'); }
/* plain Korean effect line for a level (UI and help) */
/* owner 12-14: effects show as stage words only, never exact numbers (was -1.2% etc.). Stage = engine share: <.25 약간, <.5 조금, <.8 꽤, else 크게 */
function frtFxWord(lv){ const s=frtShareOfLv(lv); return s<=0?'':s<.25?'약간':s<.5?'조금':s<.8?'꽤':'크게'; }
function frtFxTxt(d,lv){ const w=frtFxWord(lv);
  if(!lv)return '빈자리: 효과 없음';
  if(!w)return '부서 능력이 낮아 아직 효과 없음';
  if(d==='ops')return `연봉 협상 요구액이 ${w} 낮아지고 합의 폭이 ${w} 넓어짐`;
  if(d==='dev')return `퓨처스 선수 겨울 성장이 ${w} 좋아지고 재활이 ${w} 빨라짐`;
  if(d==='pr')return `나쁜 기사로 여론·논조가 떨어지는 폭이 ${w} 줄어듦`;
  if(d==='mkt')return `관중과 상품 판매가 ${w} 늘어남`;
  if(d==='intl')return `외국인 선수 적응이 ${w} 빨라짐`;
  return ''; }
/* ---- hiring ---- */
function frtPut(tid,d,r,c,years,why){ const S=G.frt; if(!S.t[tid]){ S.t[tid]={}; for(const k of FRT_K)S.t[tid][k]={h:null,s:null}; } const z=S.t[tid][d]=S.t[tid][d]||{h:null,s:null}, old=z[r]; /* GA4 12-19: a club or department added after the office was set up had no seat table (S.t[tid][d] threw); RNG-free */ S.mkt=S.mkt.filter(x=>x.id!==c.id);
  if(old){ const pay=frtSev(old); if(pay)ledger(tid,'front',pay,{ho:'프런트 부서 정산'}); frtHist(old,tid,'계약 종료',why||'교체'); old.yrs=0; if(old.ob==null&&old.age<FRT_RET-1)S.mkt.push(old); }
  c.sal=frtSalOf(frtAb(c,d),r); c.yrs=years; c.sgY=G.year; z[r]=c; frtHist(c,tid,'영입',`${FRT_D[d].l} ${r==='h'?'팀장':'팀원'} · ${years}년 · 연 ${money(c.sal)}`);
  if(c.ob!=null){ const ob=frtObOf(c); if(ob){ let tn=''; try{ tn=tfull(team(tid)); }catch(e){} ob.alt={k:'front',tid,t:`${tn} ${FRT_D[d].l}${r==='h'?'장':''}`}; } }
  S.rev=(S.rev||0)+1; return old; }
function frtCands(tid,d,r,manual){ const S=G.frt; if(!S)return []; const seated=new Set(frtAll().map(c=>c.id));
  return [...S.mkt.filter(c=>!seated.has(c.id)),...frtObCands(tid,manual)].filter(c=>c.age<FRT_RET-1).map(c=>({c,ab:frtAb(c,d),sal:frtSalOf(frtAb(c,d),r)})); }
function frtHireWhy(tid,d,r,c,years){ if(!FRT_D[d]||!['h','s'].includes(r))return '없는 자리입니다.'; if(!c)return '후보가 없습니다.'; if(!(years>=1&&years<=3))return '계약 기간은 1~3년입니다.';
  if(r==='s'&&!frtSeat(tid,d,'h'))return '팀장을 먼저 정해 주세요.'; if(frtWhere(c.id))return `${c.name}은(는) 이미 다른 자리를 맡고 있습니다.`;
  if(c.ob!=null){ const ob=frtObOf(c); if(!ob)return '이미 명단에 없는 사람입니다.'; const w=obWhere(ob); if(!(w.k==='free'||(w.k==='front'&&w.tid===tid)))return `${c.name}은(는) 이미 다른 자리를 맡았습니다.`; } return ''; }
function frtHire(d,r,id,years){ if(staffOff())return STAFF_OFF_MSG; if(G.unemp)return '구단을 맡고 있지 않습니다.'; if(!frtOn())return '프런트 부서는 첫 시즌 겨울(11월)부터 꾸립니다.'; years=Math.round(+years||2);
  const c=frtCands(G.user,d,r,true).map(x=>x.c).find(x=>x.id===id), why=frtHireWhy(G.user,d,r,c,years); if(why)return why;
  const old=frtPut(G.user,d,r,c,years,'단장 결정에 따른 교체');
  addLog(`${FRT_D[d].l} ${r==='h'?'팀장':'팀원'}으로 ${c.name}을(를) ${years}년 연 ${money(c.sal)}에 영입했습니다.${old?` 기존 ${old.name}와(과) 결별했습니다.`:''}`); return ''; }
function frtFire(d,r){ if(staffOff())return STAFF_OFF_MSG; if(G.unemp||!frtOn())return '구단을 맡고 있지 않습니다.'; const z=G.frt.t[G.user]&&G.frt.t[G.user][d], c=z&&z[r]; if(!c)return '그 자리에 사람이 없습니다.';
  const pay=frtSev(c); if(pay)ledgerMe('front',pay); z[r]=null; if(r==='h'&&z.s){ /* the staff member moves up to head */ z.h=z.s; z.s=null; z.h.sal=frtSalOf(frtAb(z.h,d),'h'); frtHist(z.h,G.user,'승진',`${FRT_D[d].l} 팀장`); }
  frtHist(c,G.user,'계약 종료','단장 해임'); c.yrs=0; if(c.ob==null&&c.age<FRT_RET-1)G.frt.mkt.push(c); G.frt.rev=(G.frt.rev||0)+1;
  addLog(`${FRT_D[d].l} ${r==='h'?'팀장':'팀원'} ${c.name}을(를) 내보냈습니다(잔여 연봉 정산 ${money(pay)}).`); return ''; }
/* cafe 12-16 (다다고): extend a front-office contract by hand, like coaches and medical staff. Max 3 years left, once a year,
   +3%/year on the larger of the current pay and the ability price. AI clubs (and the delegated user) re-sign at expiry (frtDaily, 2 years). */
function frtExtTerms(d,r,add){ const c=frtSeat(G.user,d,r); if(!c)return null; const sal=round5(Math.max(c.sal||0,frtSalOf(frtAb(c,d),r))*(1+.03*add)); let why='';
  if((c.age||0)>=FRT_RET-2)why=`${c.name}은(는) 은퇴를 앞두고 있어 연장하지 않습니다.`; else if(c.extY===G.year)why=`${c.name}와(과)는 올해 이미 계약을 손봤습니다.`; else if((c.yrs||0)+add>3)why='프런트 계약은 최대 3년까지입니다.';
  return {c,add,sal,why}; }
function frtExtend(d,r,add){ if(staffOff())return STAFF_OFF_MSG; if(G.unemp||!frtOn())return '구단을 맡고 있지 않습니다.'; add=add===2?2:1; const T=frtExtTerms(d,r,add); if(!T)return '그 자리에 사람이 없습니다.'; if(T.why)return T.why;
  const c=T.c; c.yrs=(c.yrs||0)+add; c.sal=T.sal; c.extY=G.year; frtHist(c,G.user,'연장 계약',`${add}년 · 연 ${money(c.sal)}`); G.frt.rev=(G.frt.rev||0)+1;
  addLog(`${FRT_D[d].l} ${r==='h'?'팀장':'팀원'} ${c.name}와(과) ${add}년 연장했습니다(연 ${money(c.sal)}).`); return ''; }
/* ---- auto rule (AI clubs and the delegated user): fill empty heads within a salary room from the club plan and cash ---- */
function frtRoom(tid,d){ const t=team(tid); let pl='next'; try{ pl=planOf(t)||'next'; }catch(e){} let cap=55;
  cap*=pl==='win'||pl==='star'?1.3:pl==='tight'?.7:1; if(pl==='build'&&d==='dev')cap*=1.25; if((t.cash??0)<0)cap*=.75; return cap; }
/* 12-17 cafe (마스터쉐프): a member far older than the head is rare in a Korean office. Automatic fills (every club, same rule)
   prefer a pair whose member is at most FRT_AGE_GAP years older than the head: a soft tie-break among near-equal candidates
   (head pick: within FRT_AGE_NEAR ability; AI member pick: score x FRT_AGE_SOFT). Ability still wins; manual hires are never blocked. */
const FRT_AGE_GAP=8, FRT_AGE_NEAR=2, FRT_AGE_SOFT=.85, FRT_AGE_HINT=10;
function frtAgeOver(head,member){ return head&&member?(member.age||0)-(head.age||0):0; }
function frtAgeOdd(tid,d,r,c){ const S=G.frt, z=S&&S.t[tid]&&S.t[tid][d]; if(!z||!c)return false; return (r==='s'?frtAgeOver(z.h,c):frtAgeOver(c,z.s))>FRT_AGE_GAP; }
function frtAgeTie(tid,d,r,L,near){ const top=L[0]; if(!top||!frtAgeOdd(tid,d,r,top.c))return top; return L.find(x=>near(x,top)&&!frtAgeOdd(tid,d,r,x.c))||top; }
function frtPick(tid,d){ const L=frtCands(tid,d,'h',false); if(!L.length)return null; const cap=frtRoom(tid,d);
  const fit=L.filter(x=>x.sal<=cap).sort((a,b)=>b.ab-a.ab||a.sal-b.sal||(a.c.id<b.c.id?-1:1)); if(fit.length)return frtAgeTie(tid,d,'h',fit,(x,t)=>x.ab>=t.ab-FRT_AGE_NEAR).c;
  return frtAgeTie(tid,d,'h',L.sort((a,b)=>a.sal-b.sal||b.ab-a.ab||(a.c.id<b.c.id?-1:1)),(x,t)=>x.sal<=t.sal&&x.ab>=t.ab-FRT_AGE_NEAR).c; }
function frtAutoOn(tid){ return tid!==G.user||G.unemp?true:autoOn('fvac'); }
function frtAutoTeam(tid){ const X=G.frt.t[tid]; if(!X)return []; const got=[]; if(FRT_K.some(d=>!(X[d]&&X[d].h)))frtMktFill(); /* every club picks from a full market (no order bias) */
  for(const d of FRT_K){ if(X[d]&&X[d].h)continue; let c=frtPick(tid,d); if(!c){ frtMktFill(); c=frtPick(tid,d); } if(!c)continue; frtPut(tid,d,'h',c,2,'공백 보강'); got.push([d,c]); }
  return got; }
// All offices fill their heads from the common market first. The user
// delegation covers heads only. A rival can also shop for two assistants
// per monthly review. Price the actual extra effect, with the same cap,
// background fit, contract and daily wage charge as a manual hire.
function frtAiMembers(t){
  const tid=t.id, X=frtSeats(tid);
  if(!X||!aiRecruitOn(tid)||tid===G.user&&!G.unemp||planOf(t)==='tight')return 0;
  const jobs=FRT_K.filter(d=>X[d]?.h&&!X[d].s&&frtShare(tid,d)<1);
  if(!jobs.length)return 0;
  const paid=sum(FRT_K.map(d=>X[d]?.s?.sal||0));
  const cash=spendable(tid)-aiDevEscort(tid)-stadXpHold(tid);
  let room=Math.min(200,Math.floor(Math.max(0,cash-300)*.09))-paid;
  const minSal=frtSalOf(FRT_MEMBER_MIN,'s');
  if(room<minSal)return 0;
  const dev=planOf(t)==='build'||planOf(t)==='next';
  const weight={dev:dev?1.5:1.15,ops:1.25,intl:1.15,mkt:1,pr:.85};
  let hires=0;
  while(hires<2&&jobs.length&&room>=minSal){
    frtMktFill(null,true);
    let best=null;
    for(const d of jobs){
      const base=frtAb(X[d].h,d);
      for(const x of frtCands(tid,d,'s',false)){
        if(x.ab<FRT_MEMBER_MIN||x.sal>room)continue;
        const level=Math.round((base+(x.ab-45)*.25)*10)/10;
        const gain=frtShareOfLv(level)-frtShareOfLv(base);
        const score=gain*weight[d]/Math.sqrt(x.sal)*(frtAgeOdd(tid,d,'s',x.c)?FRT_AGE_SOFT:1);
        if(score>0&&(!best||score>best.score)&&!frtHireWhy(tid,d,'s',x.c,2))
          best={d,c:x.c,score};
      }
    }
    if(!best)break;
    frtPut(tid,best.d,'s',best.c,2,'부서 보강');
    room-=best.c.sal;
    jobs.splice(jobs.indexOf(best.d),1);
    hires++;
  }
  // Leave a full list of real, unseated candidates for the GM.
  if(hires)frtMktFill(null,true);
  return hires;
}
/* ---- daily: start in the first winter, ages (Jan 1), contracts (Nov 1), market (monthly), seat checks, auto fill ---- */
function frtDaily(){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return; const o=dobj(G.day);
  if(!G.frt){ if(o.m<11)return; frtInit(); } const S=G.frt; if(!S)return; for(const t of G.teams)if(!S.t[t.id])frtInit();
  const me=G.unemp?null:G.user;
  if(S.ageY!==o.y){ S.ageY=o.y; for(const c of [...frtAll(),...S.mkt])if(c.ob==null)c.age++; for(const c of frtAll())if(c.ob==null)c.exp=(c.exp||0)+1; /* a year in the job (OBs: ob.fy in obYear) */ S.mkt=S.mkt.filter(c=>c.age<FRT_RET); }
  for(const c of frtAll())if(c.ob!=null){ const ob=frtObOf(c); if(ob){ c.age=ob.age; c.name=ob.name; } }
  /* an OB seat is lost when he leaves the club's front (another club's GM, manager, ...) or the OB list */
  for(const t of G.teams){ const X=S.t[t.id]; for(const d of FRT_K)for(const r of ['h','s']){ const c=X[d]&&X[d][r]; if(!c||c.ob==null)continue; const ob=frtObOf(c); let w=null; try{ w=ob&&obWhere(ob); }catch(e){}
    if(ob&&w&&w.k==='front'&&w.tid===t.id)continue; X[d][r]=null; frtHist(c,t.id,'퇴사',w?w.t:'');
    if(r==='h'&&X[d].s){ X[d].h=X[d].s; X[d].s=null; }
    S.rev=(S.rev||0)+1; if(t.id===me)try{ mail('운영팀',`${FRT_D[d].l} ${r==='h'?'팀장':'팀원'} ${c.name} 퇴사`,`${c.name}이(가) ${w&&w.t?w.t+'(으)로 ':''}구단을 떠났습니다. ${r==='h'&&X[d].h?`팀원 ${X[d].h.name}이(가) 팀장을 맡습니다.`:'스태프 > 프런트에서 새 사람을 정할 수 있습니다.'}`,{kind:'운영',acts:[{l:'프런트',a:'go',v:'staff:front'}]}); }catch(e){} } }
  if(o.m>=11&&S.ctY!==o.y){ S.ctY=o.y; for(const t of G.teams){ const X=S.t[t.id], auto=frtAutoOn(t.id); for(const d of FRT_K)for(const r of ['h','s']){ const c=X[d]&&X[d][r]; if(!c)continue; c.yrs=Math.max(0,(c.yrs||0)-1); if(c.yrs>0)continue;
        if(auto&&c.age<FRT_RET-2&&frtAb(c,d)>=48){ c.yrs=2; c.sal=Math.max(c.sal||0,frtSalOf(frtAb(c,d),r)); frtHist(c,t.id,'재계약','2년'); continue; }
        X[d][r]=null; frtHist(c,t.id,'계약 만료'); if(c.ob==null&&c.age<FRT_RET-1)S.mkt.push(c); S.rev=(S.rev||0)+1;
        if(t.id===me)try{ mail('운영팀',`${FRT_D[d].l} ${r==='h'?'팀장':'팀원'} 계약 만료`,`${c.name}의 계약이 끝나 자리가 비었습니다. 빈 부서는 효과가 없습니다. 스태프 > 프런트에서 새 사람을 정하거나, 업무 권한에서 '프런트 빈자리 보강'을 맡겨 주세요.`,{kind:'운영',acts:[{l:'프런트',a:'go',v:'staff:front'}]}); }catch(e){} } } }
  const mk=o.y*100+o.m; if(S.mon!==mk){ S.mon=mk; S.mkt=S.mkt.filter(c=>!(frtU('leave',mk,c.id)<.15)); frtMktFill(String(mk)); }
  /* auto fill: from the first winter on, once a month (and on the day the store starts) */
  if(S.fillM!==mk&&(S.fillY!=null||o.m>=11)){ S.fillM=mk; S.fillY=S.fillY??o.y;
    const n=G.teams.length, T=G.teams.map((_,i)=>G.teams[(i+mk)%n]); /* fill order rotates each month */
    for(const t of T){ if(!frtAutoOn(t.id))continue; const got=frtAutoTeam(t.id);
      if(t.id===me&&got.length)try{ mail('운영팀',`프런트 부서장 ${got.length}명 임명`,`업무를 맡기신 대로 빈 부서장 자리를 채웠습니다(AI 구단과 같은 기준, 2년 계약).\n${got.map(([d,c])=>`${FRT_D[d].l}: ${c.name} · 능력 ${frtAb(c,d)} · 연 ${money(c.sal)}`).join('\n')}\n\n스태프 > 프런트에서 바꾸거나 팀원을 더할 수 있습니다.`,{kind:'운영',acts:[{l:'프런트',a:'go',v:'staff:front'}]}); }catch(e){} }
    for(const t of T)if(aiRecruitOn(t.id))frtAiMembers(t);
  }
}
