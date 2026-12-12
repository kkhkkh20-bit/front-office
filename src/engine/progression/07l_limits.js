/* ===== Limits and deadlines registry (limits-ui-1212, owner: the 3-per-period inquiry limit was invisible) =====
   Display only. Every entry reads the same state and constants the rule checks read (no new rule numbers, no main R(), no saved state
   except G.limAl, the inbox alert ledger). The shared chip (src/ui/components/59_limit_chip.js) renders these as
   "남은 2/3 · 초기화 …" or "마감 7월 31일 (D-12)"; the schedule screen lists the next 30 days (limUpcoming); the inbox warns at D-7 and D-1
   once per deadline (limDaily). Off during WORLD_BUILD and while unemployed. The overseas/foreign screen has its own task (fgn-guide-1212). */

/* D-day math: whole days from today (G.day) to day. 0 = today, negative = past */
function limDday(day,now){ return day-(now??G.day); }
function limDdayTxt(n){ return n>0?`D-${n}`:n===0?'D-day':`D+${-n}`; }
/* deadline info: {day, d, past, txt}. o.l overrides the leading word (default 마감) */
function limDl(day,o){ o=o||{}; if(!Number.isFinite(day))return null; const d=limDday(day); const w=o.l||'마감';
  return {day,d,past:d<0,txt:d<0?`${w} ${dmdA(day)} 지남`:`${w} ${dmdA(day)} (${limDdayTxt(d)})`}; }
/* count info: {used, max, left, out, txt}. reset: a day number or a short text (다음 시즌) */
function limCnt(used,max,reset){ used=Math.max(0,used|0); const left=Math.max(0,max-used), r=reset==null?'':Number.isFinite(reset)?dmdA(reset):String(reset);
  return {used,max,left,out:left<=0,reset,txt:`남은 ${left}/${max}${r?` · 초기화 ${r}`:''}`}; }
/* next day on or after today with this month/day */
function limNext(m,d){ const y=dobj(G.day).y; const a=dnum(y,m,d); return a>=G.day?a:dnum(y+1,m,d); }
/* winter deadlines (January) of the current off-season: from November on they belong to next January */
function limWinter(m,d){ const o=dobj(G.day); return dnum(o.m>=8?o.y+1:o.y,m,d); }
const limWeekReset=()=>(Math.floor(G.day/7)+1)*7; /* the talk week (Math.floor(G.day/7)) turns over on this day */

/* ---- deadlines: id, label, route (A.go value), on(): the next relevant day or null. pre: offsets an older notice already covers ---- */
const LIM_DL=[
  {id:'trade',l:'트레이드 마감',go:'trade:market',pre:[7],on(){ const p=period(); if(p!=='season'&&p!=='pre')return null; const d=tradeDL(); return d>=G.day?d:null; }},
  {id:'fdl',l:'외국인 등록 마감',go:'transfer:foreign',pre:[7],on(){ const p=period(); if(p!=='season'&&p!=='pre')return null; const d=foreignDL(); return d>=G.day?d:null; }},
  {id:'arb',l:'연봉조정 신청 마감',go:'transfer:contract',on(){ const C=G.contract; if(!C||C.done)return null; const d=limWinter(1,10); return d>=G.day?d:null; }},
  {id:'sal',l:'연봉 계약 마감',go:'transfer:contract',on(){ const C=G.contract; if(!C||C.done)return null; const d=limWinter(1,31); return d>=G.day?d:null; }},
  {id:'fa',l:'FA 시장 마감',go:'transfer:fa',on(){ const F=G.fa; if(!F||F.closed||!F.open)return null; const d=limWinter(1,24); return d>=G.day?d:null; }},
  {id:'mil',l:'상무 지원 마감',go:'roster:mil',on(){ try{ const P=sangmuPeriod(); return P&&P.end>=G.day&&G.day>=P.start?P.end:null; }catch(e){ return null; } }},
  {id:'fall',l:'가을 교육리그 신청 마감',go:'staff:dev',pre:[3],on(){ const D=fallApplicationDates(dobj(G.day).y); return G.day>=D.open&&G.day<=D.close&&!(G.fall&&G.fall.y===G.year)?D.close:null; }},
  {id:'try',l:'트라이아웃·육성 계약 마감',go:'transfer:tryout',on(){ const o=dobj(G.day); const y=o.m<=1?o.y-1:o.y; const a=tryAnnD(y), c=tryCloseD(y); return G.day>=a&&G.day<=c?c:null; }},
  {id:'draft',l:'신인 드래프트',go:'transfer:draft',on(){ const c=G.cal; return c&&Number.isFinite(c.draft)&&c.draft>=G.day&&c.y===dobj(G.day).y?c.draft:null; }},
];
function limDlById(id){ const D=LIM_DL.find(x=>x.id===id); if(!D)return null; let d=null; try{ d=D.on(); }catch(e){} return d==null?null:{...limDl(d),id,l:D.l,go:D.go}; }
/* next deadlines within days, sorted by date (then registry order) */
function limUpcoming(days){ days=days??30; if(!G||G.unemp||G.user==null)return []; const L=[];
  for(const D of LIM_DL){ let d=null; try{ d=D.on(); }catch(e){} if(d==null||d<G.day||d-G.day>days)continue; L.push({id:D.id,l:D.l,go:D.go,...limDl(d)}); }
  return L.sort((a,b)=>a.day-b.day||LIM_DL.findIndex(x=>x.id===a.id)-LIM_DL.findIndex(x=>x.id===b.id)); }

/* ---- count limits (our club). Each returns limCnt(...) plus why when the action is blocked by the limit ---- */
const LIM_CNT={
  /* 개인 면담: 칭찬·분발 촉구 / 출전 기회 / 2군 기용 / 계약 이야기 각 한 주에 한 번 (29_mood talkUsed) */
  talk(p,kind){ const c=limCnt(talkUsed(p,kind)?1:0,1,limWeekReset()); return {...c,why:c.out?`이번 주에는 했습니다 · ${dmd(c.reset)}부터 다시`:''}; },
  /* 구단주 자금 요청: 한 시즌 3번, 지난 요청 뒤 45일 쉼 (36_relations ownAskGate) */
  ownAsk(){ const L=(G.grants||[]).filter(g=>g&&g.by==='gm'&&(g.tid==null||g.tid===G.user)&&g.d!=null), /* same list as ownAskMine without creating the store */ sy=sponSeason(), n=L.filter(g=>g.y===sy).length, last=Math.max(-1e9,...L.map(g=>g.d)), gap=G.day-last<OWN_ASK_GAP;
    const c=limCnt(n,OWN_ASK_N,n>=OWN_ASK_N?'다음 시즌':null); const nx=last+OWN_ASK_GAP;
    return {...c,gapDay:gap?nx:null,txt:c.txt+(gap&&!c.out?` · 다음 요청 ${dmdA(nx)}부터`:''),why:c.out?`이번 시즌 요청 ${OWN_ASK_N}번을 다 썼습니다 · 다음 시즌에 다시`:gap?`지난 요청 뒤 ${OWN_ASK_GAP}일은 쉽니다 · ${dmdA(nx)}부터 다시`:''}; },
  /* 프로모션 데이: 시즌 10번 (38_promotions PROMO_MAX). Reads without creating the store */
  promo(){ const P=G.sea&&G.sea.promo&&G.sea.promo[G.user]; const n=P?P.log.length+Object.values(P.bk||{}).filter(b=>!b.done).length:0; const c=limCnt(n,PROMO_MAX,'내년 시즌'); return {...c,why:c.out?`올해 프로모션 ${PROMO_MAX}번을 다 썼습니다`:''}; },
  /* 담장 공사: 한 해에 한 번, 10월~2월 (37_stadium fenceY, stadWindow) */
  fence(){ const S=(team(G.user)||{}).stad||{}; const c=limCnt(S.fenceY===sponSeason()?1:0,1,'다음 비시즌'); const w=stadWindow();
    return {...c,why:!w?'담장 공사는 10월~2월에만 할 수 있습니다':c.out?'담장 공사는 한 해에 한 번입니다 · 다음 비시즌에 다시':''}; },
  /* 레전드 시구·기념 행사: 시즌 2번 (22d_club_legends LEG_CER_MAX) */
  legCer(){ const iv=((G.legend||{}).inv||{})[G.user], used=iv&&iv.y===G.year?iv.l:[]; const c=limCnt(used.filter(x=>x.k==='cer').length,LEG_CER_MAX,'내년 시즌'); return {...c,why:c.out?`레전드 행사는 시즌에 ${LEG_CER_MAX}번까지입니다`:''}; },
  /* 코치 빼 오기: 비시즌 2명 (38_poach_fagrade POACH_MAX) */
  poach(){ const c=limCnt(poachN(G.user),POACH_MAX,'다음 겨울'); return {...c,why:c.out?`이번 겨울 코치 빼 오기 ${POACH_MAX}명을 다 썼습니다`:''}; },
  /* 회장님과 이야기: 일주일에 한 번 (53_meeting ownScnMem) */
  ownTalk(){ let d=-1e9; try{ const sc=bossOf(G.user).own.scn; if(sc&&Number.isFinite(sc.d))d=sc.d; }catch(e){} /* read without creating the store */ const used=G.day-d<7; const c=limCnt(used?1:0,1,used?d+7:null); return {...c,why:used?`이번 주에는 이미 나눴습니다 · ${dmd(d+7)}부터 다시`:''}; },
};

/* ---- inbox alerts: D-7 and D-1, once per deadline day (G.limAl), skipping offsets an older notice already sends ---- */
const LIM_AL_OFF=[7,1];
function limDaily(){ if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return 0; if(!G||G.unemp||G.user==null)return 0; let n=0;
  const A=G.limAl=G.limAl||[]; for(let i=A.length-1;i>=0;i--){ const d=parseInt(String(A[i]).split('@')[1],10); if(!(d>=G.day-40))A.splice(i,1); } /* keep the ledger short */
  for(const D of LIM_DL){ let day=null; try{ day=D.on(); }catch(e){} if(day==null)continue; const off=day-G.day; if(!LIM_AL_OFF.includes(off)||(D.pre||[]).includes(off))continue;
    const key=`${D.id}@${day}:${off}`; if(A.includes(key))continue; A.push(key);
    mail('운영팀',`${D.l} ${off}일 전 (${dmdA(day)})`,`${D.l}이(가) ${dmdA(day)}입니다(${limDdayTxt(off)}). ${off===1?'내일이 마지막 날입니다. 오늘 안에 정리하세요.':'남은 일을 미리 정리하세요.'}`,{kind:'일정',id:'dl:'+key,acts:[{l:'화면으로',a:'go',v:D.go}]}); n++; }
  return n; }
