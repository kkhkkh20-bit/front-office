/* ===== High-school program director (owner 12-01 "like a GM, not a coach"; rebuilt 12-02 "like a real Korean HS program") =====
   While unemployed (G.unemp) the user can run one HS baseball program. Games and lineups stay with the school's coach (same rules as AI).
   Money is a school account (G.hsDir.bud, unit 100만 = money()), booked monthly on the 1st (G.hsDir.lg ledger; last year in lgP):
   - Income: parent fee per player per month (J.fee 30~70만, set by the director; high fee = more money, more parent discontent, weaker freshman appeal),
     교육청 support (part of one coach, 3천만/yr), alumni association regular giving (1만/month per member, members grow with strength/pro alumni/titles),
     league/pro equipment credit (S.eqc: 7% of drafted alums' bonuses + pro farm support, 91b_school_rules) used against equipment cost,
     sponsorship offers (corporate lump, municipal monthly, company bus) by mail when results/fame rise, alumni donations.
   - Expenses: head coach + 0~3 assistants on 1-year contracts (renewal in December, the demand rises with titles/drafted players),
     meals/tournaments/lodging per squad member, equipment, facility upkeep, winter camp (none/국내/대만/필리핀, from the account or a parent levy).
   - Deficit/discontent never ends the game: school board warnings, fee cut ordered by the board, assistants and finally the coach walk out.
   Facilities are capital projects (13c below): 교육청·지자체 matching application (review 3~5 months, odds by standing), alumni campaign (12 months), donation offers.
   Freshman recruiting Sep~Dec and transfers live in 13e_hs_recruit. Nothing here runs during world build; every random draw is hashed (u01/withRng). */
const HSD_N=4, HSD_FEES=[30,35,40,45,50,55,60,65,70], HSD_EDU=30, HSD_AST0=45, HSD_AST_MAX=55, HSD_AST_G=.05, HSD_OPS=.12, HSD_EQ=18, HSD_VIS=4,
  HSD_CAMPS={dom:{n:'국내',c:5,g:.12,dis:8,t:'국내 50일'},tw:{n:'대만',c:4.2,g:.18,dis:7,t:'대만 1개월'},ph:{n:'필리핀',c:6,g:.22,dis:10,t:'필리핀 1개월'}};
const HSD_LG_IN={fee:'학부모 회비',edu:'교육청 지원',alu:'동문회',spo:'후원',don:'기부',ls:'장비비 지원',family:'학부모 식비 지원',lev:'전지훈련 분담금',ref:'분담금 환급'},
  HSD_LG_OUT={hc:'감독',ac:'코치',ops:'식비·대회·숙소',eq:'장비',up:'시설 유지',camp:'전지훈련',cap:'시설 분담금',pg:'친선경기',mgr:'매니저 활동비',study:'국내 연수',pl:'연습리그'};
function hsDir(){ return (typeof G!=='undefined'&&G&&G.hsDir)||null; }

/* Queries share the simulator's fixtures and standings without advancing the season. */
function hsdCompetition(n, y, S, day){
  const group=amGroups().find(([,schools])=>schools.includes(n));
  const lgD=S?.lgD||amLeagueDays(y,false);
  const rounds=group?amRounds(group[1]):[];
  const start=amHalfStart({y,lgD,h2k:S?.h2k});
  const league=[];
  for(const [i,d] of lgD.entries()){
    const pair=rounds[amHsRound(rounds,i,start)]?.find(p=>p.includes(n));
    if(pair)league.push({d,op:pair[0]===n?pair[1]:pair[0],half:i>=Math.max(start,rounds.length/2)?2:1});
  }
  const tours=AM_TOURS().map(t=>{
    const [a,b]=amTourSpan(y,t), T=S?.tour?.[t.k];
    const rounds=(T?.rd||[]).map((games,i)=>({d:T.days[i],size:2**(T.days.length-i),games}));
    if(T&&!T.ch&&T.cur.length>1){
      const games=[];
      for(let i=0;i<T.cur.length;i+=2)games.push(T.cur.slice(i,i+2));
      rounds.push({d:T.days[T.rd.length],size:T.cur.length,games,pending:true});
    }
    return {n:t.n,a,b,rounds,ch:T?.ch,active:!!T&&!T.ch&&day<=b};
  });
  const upcoming=league.filter(m=>m.d>=day&&m.d>=(S?.from??day)&&m.d>(S?.last??-Infinity))
    .map(m=>({...m,n:m.half===1?'주말리그 전반기':'주말리그 후반기'}));
  for(const t of tours){
    const r=t.rounds.find(r=>r.pending&&r.d>=day&&r.d>(S?.last??-Infinity));
    const p=r?.games.find(p=>p.includes(n));
    if(p?.[0]&&p[1])upcoming.push({d:r.d,op:p[0]===n?p[1]:p[0],n:t.n});
  }
  const standings=group?[1,2].map(h=>amStand(S||{rec:{[group[0]]:Object.fromEntries(group[1].map(s=>[s,[0,0,0,0,0]]))}},group[0],h)):[[],[]];
  return {group:group?.[0],league,tours,standings,next:upcoming.sort((a,b)=>a.d-b.d)[0]};
}

function hsdRecordGame(S,g,d,n,summary=true){
  const own=g.h===n?'h':'a', other=own==='h'?'a':'h';
  const schools=S.hsdPitch||(S.hsdPitch={});
  const latest=schools[n]||(schools[n]={});
  let hitter, starter;
  for(const b of g.M.values()){
    const u=b.u;
    if(u.sch!==n||u.kind==='x')continue;
    const name=u.kind==='p'?u.src.name:u.src.n;
    if(u.isP){
      if(b.bf)latest[u.id]=[d,b.np];
      if(b.gs&&b.bf)starter=[name,b.outs,b.r,b.so,b.np];
    }else if(b.rbi&&(!hitter||b.rbi>hitter[1]))hitter=[name,b.rbi,b.hr];
  }
  if(!summary)return;
  const row=S.res[n][S.res[n].length-1];
  let burst=null;
  for(const side of [own,other])g.line[side].forEach((runs,i)=>{
    if(runs>0&&(!burst||runs>burst[2]))burst=[side===own?n:g[other],i+1,runs,side===own?own:other];
  });
  row[6]={winner:g.w,starter,hitter,burst};
}

function hsdPitchBoard(n,y,S,day){
  const staff=amRosters(y)[n]?.P||[];
  return staff.map(u=>{
    const x=u.src;
    const stats=u.kind==='f'?amFillRow(S,n,x.ey,true,x.i):u.kind==='e'?x.y.find(r=>r[0]===y):x.amY?.find(r=>r.y===y&&!r.syn);
    const outs=u.kind==='e'?stats?.[2+AM_PK.indexOf('outs')]:stats?.outs;
    const rest=S?.rest?.[u.id];
    const load=S?.hsLoad?.[u.id], injured=hs3Injury(S,u);
    const pitch=S?.hsdPitch?.[n]?.[u.id];
    const last=load&&(!pitch||load[0]>=pitch[0])?[load[0],load[4]]:pitch;
    let ready=Math.max(day,u.out,rest?.[0]||0,injured);
    if(rest&&!amCanPitch(S,u,ready))ready++;
    return {name:hs3Name(u),gr:u.gr,outs:outs||0,ready,last,
      fatigue:hs3Fat(load,day),injured,work:u.kind==='f'?!!hs3FOf(u.id)?.work:!!x.hsWork};
  }).sort((a,b)=>a.ready-b.ready||b.outs-a.outs);
}
function hsDirSchool(){ const J=hsDir(); return J?(schList()[J.n]||null):null; }
/* schools looking for a director: fixed for the month, stronger schools call as fame rises */
function hsDirOpenings(){ if(WORLD_BUILD>0||!G.unemp||G.hsDir||ovgmJob())return []; const o=dobj(G.day), key=G.year*12+o.m, C=G.hsdOpen; if(C&&C.k===key)return C.L.filter(n=>schList()[n]);
  const rep=G.rep??40, cap=40+rep*.5, pool=Object.values(schList()).filter(S=>S.lv<=cap).map(S=>S.n).sort();
  const L=withRng(rngHash('hsdOpen',G.year,o.m),()=>{ const P=[...pool], out=[]; while(out.length<HSD_N&&P.length)out.push(P.splice(Math.floor(R()*P.length),1)[0]); return out; });
  G.hsdOpen={k:key,L}; return L; }
/* Founding appointments are separate from the monthly invitation draw.
   Initial roster fillers have no local opening event. */
function hsdFounding(s){
  if(!s||!G.schools?.[s.n])return '';
  const x=(G.amNew||[]).find(a=>a.n===s.n&&!a.c);
  const back=x?.gaps?.some(g=>g[1]&&g[1]<=G.year);
  if(!back&&s.fill&&!x?.local)return '';
  const y=x?amLastOpening(x,G.year):s.born;
  return Number.isInteger(y)&&y<=G.year&&G.year-y<3?(back?'재창단 ':'창단 ')+(G.year-y+1)+'년차':'';
}
function hsdVacancies(){
  if(hsDirBase())return [];
  return Object.values(schList()).filter(hsdFounding).sort((a,b)=>a.n.localeCompare(b.n,'ko'));
}
function hsdInvited(n){return hsDirOpenings().includes(n)||!!(G.unemp&&!G.hsDir&&hsdFounding(G.schools?.[n]));}
/* Personal contacts belong to the current GM, never to the school or successor. */
function hsdNetwork(s,tid){
  const last=G.unemp, t=team(tid);
  if(!s||!t||!hsoUs(s)||!['fired','fire','resign','leave','expire'].includes(last?.k))return 0;
  let bonus=0;
  if(last.from===tid&&G.day>=last.since&&G.day-last.since<=365){
    const seasons=new Set((G.myC?.seas||[]).filter(r=>r.tid===tid&&!r.part&&r.y<=G.year).map(r=>r.y));
    bonus=3+Math.min(5,seasons.size);
  }
  if(t.gm?.id!=null&&!t.gm.interim){
    const c=gmContactView(tid), d=Math.max(c.call??-Infinity,c.meal??-Infinity);
    const age=G.day-d;
    if(age>=0&&age<=1095&&d<=last.since&&t.rel>=50){
      const pts=2+Math.min(6,Math.floor((t.rel-50)/5))+(c.meal===d?2:0);
      bonus+=Math.max(1,pts-Math.floor(age/365)*2);
    }
  }
  return Math.min(10,bonus);
}
function hsDirWhy(n){ if(ovgmJob())return '해외 구단 단장직을 먼저 내려놓아 주세요.'; if(!G.unemp)return '프로 구단을 맡고 있을 때는 고교 운영 이사를 할 수 없습니다. 구단을 떠나 야인이 되면 맡을 수 있습니다.'; if(G.hsDir)return '이미 고교 야구부를 맡고 있습니다.'; { const H=G.hsdHist, h=H&&H[H.length-1]; if(h&&h.y1===G.year)return '올해 운영 이사에서 물러났습니다. 내년부터 다시 맡을 수 있습니다.'; } /* same-year retake would reset limits/credit marks (farming) */ if(hsDirCool(n))return `${n}에서 거절당했습니다. ${hsDirCool(n)}일 뒤 다시 지원할 수 있습니다.`; /* review 12-06h: the monthly opening must not bypass the refusal cooldown */ if(!hsdInvited(n))return '이번 달 운영 이사를 구하는 학교가 아닙니다.'; return ''; }
/* cafe 12-06h (phase 1): apply to any high school directly. Odds from GM reputation vs school level/prestige; a refusal locks that school for HSD_COOL days.
   No AI program directors exist (schools run without one), so nobody is displaced; the odds/apply rules take only (rep, school) and would apply to any agent alike.
   RNG-free (u01 hash), user action only (never during buildWorld). */
const HSD_COOL=90;
function hsDirBase(){ if(ovgmJob())return '해외 구단 단장직을 먼저 내려놓아 주세요.'; if(WORLD_BUILD>0)return '지금은 할 수 없습니다.'; if(!G.unemp)return '프로 구단을 맡고 있을 때는 고교 운영 이사를 할 수 없습니다. 구단을 떠나 야인이 되면 맡을 수 있습니다.'; if(G.hsDir)return '이미 고교 야구부를 맡고 있습니다.'; { const H=G.hsdHist, h=H&&H[H.length-1]; if(h&&h.y1===G.year)return '올해 운영 이사에서 물러났습니다. 내년부터 다시 맡을 수 있습니다.'; } return ''; }
function hsDirCool(n){ const C=G.hsdRej, d=C&&C[n]; return d&&d>G.day?d-G.day:0; }
function hsDirOdds(n){ const S=schList()[n]; if(!S)return 0; if(hsdInvited(n))return 1; /* the school asked this month */
  const rep=G.rep??40, reach=40+rep*.5, need=(S.lv||55)*.6+hsPrestige(n)*.4; return Math.round(clamp(.5+(reach-need)*.035,.03,.9)*100)/100; }
/* uniform roll on a seeded side stream (review 12-06h: u01 is a squashed normal, so shown odds were not the real ones); main R() untouched */
function hsdAppRoll(n){ return withRng(rngHash('hsdApp',n,G.year,G.day),()=>R()); }
function hsDirAppWhy(n){ const w=hsDirBase(); if(w)return w; if(!schList()[n])return '없는 학교입니다.'; const c=hsDirCool(n); if(c)return `${n}에서 거절당했습니다. ${c}일 뒤 다시 지원할 수 있습니다.`; return ''; }
function hsDirApply(n){ const w=hsDirAppWhy(n); if(w)return {ok:false,msg:w}; if(hsdInvited(n)){ const e=hsDirTake(n); return {ok:!e,msg:e}; }
  const p=hsDirOdds(n), roll=hsdAppRoll(n); if(roll<p){ const e=hsDirTake(n,true); return {ok:!e,msg:e}; }
  const C=G.hsdRej=G.hsdRej||{}; for(const k in C)if(C[k]<=G.day)delete C[k]; C[n]=G.day+HSD_COOL;
  try{ mail(n,`${n} 운영 이사 지원 결과`,`${n} 학교운영위원회가 이번에는 다른 길을 택했습니다(합격 가능성 ${Math.round(p*100)}%). ${HSD_COOL}일 뒤 다시 지원할 수 있습니다. 명성이 오르거나 학교 전력이 내려가면 가능성이 커집니다.`,{kind:'경력'}); }catch(e){}
  return {ok:false,msg:`${n} 지원이 거절됐습니다. ${HSD_COOL}일 뒤 다시 지원할 수 있습니다.`,rej:1}; }
/* director setting: refuse pro GM offers while unemployed (off by default; AI clubs then hire their own GM as when the user is not wanted) */
function hsNoPro(){ return !!(typeof G!=='undefined'&&G&&G.unemp&&G.hsNoPro); }
function hsNoProSet(on){ if(on)G.hsNoPro=1; else delete G.hsNoPro; return ''; }
/* school account when nobody ran it yet (deterministic), default parent fee */
const hsdSeed=S=>S.acct!=null?hsoRound(S.acct):Math.round(15+(S.lv||55)*.5+u01('hsdSeed',S.n)*30+(S.fund||0));
const schFeeOf=S=>S.hso?.fee??(40+5*Math.floor(u01('sfee',S.n)*3)+((S.lv||55)>=65?5:0));
const hsdCoachSal=rep=>Math.round(50+rep*.6); /* 6.8천만~1.05억 */
function hsDirTake(n,app,start){ const w=app?hsDirAppWhy(n):hsDirWhy(n); if(w)return w; const S=schList()[n]; schFac(S);
  const bud=hsdSeed(S)+(S.acct!=null&&S.aidAcct?S.fund||0:0); S.fund=0; delete S.acct; delete S.aidAcct;
  G.hsDir={n,y0:G.year,d0:G.day,bud,cr:{},log:[{y:G.year,t:'운영 이사 부임'}],yIn:G.year,fee:schFeeOf(S),ast:2,astSal:HSD_AST0,dis:30,lg:{y:G.year,m:{}},prj:{bld:[],apY:{},apOk:[]},offs:[],wv:[],spm:[]};
  hsoTake(S);
  if(S.coach){ if(!S.coach.sal)S.coach.sal=hsdCoachSal(S.coach.rep||50); S.coach.cy=G.year; } G.hsdOpen=null; G.hsdCand=null; if(G.hsdRej)delete G.hsdRej[n];
  try{ const J=G.hsDir, L=G.amL; if(L&&L.y===G.year&&L.tour)for(const k in L.tour){ const T=L.tour[k]; if(T&&T.ch&&!amCollegeCup(k))J.cr[G.year+':'+k]=-1; } const D=G.draft; if((D&&D.done&&D.y===G.year)||dobj(G.day).m>=9)J.cr['d'+G.year]=-1; }catch(e){} /* results decided before taking the job are not credited (-1 = seen) */
  if(start){ hsStartMail(n,bud); return ''; } /* 12-16 new game as a HS director: its own news and welcome letter */
  try{ wire('아마',`프로 단장 출신 ${meName()||'단장'}, ${n} 야구부 운영 이사로`); }catch(e){}
  try{ mail(n,`${n} 야구부 운영 이사 부임`,`${n} 야구부 운영을 맡았습니다. 학교 계좌 ${money(bud)} · 학부모 회비 월 ${G.hsDir.fee}만 원. 리그 › 고교·대학 › 내 학교에서 회비·지도자·시설·전지훈련·신입생 영입을 정합니다. 운영실에서 코치와 학생 매니저, 연습리그, 학부모 지원을 관리할 수 있습니다. 경기와 기용은 감독이 합니다.`,{kind:'경력'}); }catch(e){}
  return ''; }
/* 12-16 new game as a HS director (owner top priority). The world is the normal take-mode world; claimTeam(...,'hs') leaves the GM
   unemployed (G.unemp.k 'hs', no club), then this appoints him at the chosen school with the same state an unemployed GM gets by taking
   the job (hsDirTake). Any school, no invitation at the start. Side RNG only (main R() untouched). */
function hsStartBegin(n){ if(!G.unemp||G.unemp.k!=='hs'||G.hsDir||!G.gmP||!(G.schools||{})[n])return '학교 선택을 다시 확인해 주세요.';
  const e=withRng(rngHash('hsStart',n,G.year),()=>hsDirTake(n,true,true)); if(e)return e; G.gmP.bgDone=true; amPipe(); return ''; } /* amPipe: the first winter has no amateur pipeline yet (amDaily skips without G.amU); create the empty one the director screens would create anyway, so hsDirDaily (ledger, Dec coach renewal, Sep~Dec recruits) runs from day one. January's amSeniors still boots it (U.yr null) */
function hsStartMail(n,bud){ const S=schList()[n], J=G.hsDir, c=S&&S.coach, me=meName()||'신임';
  try{ wire('아마',`${n} 야구부, 새 운영 이사로 ${me} 이사 선임`); }catch(e){}
  try{ mail(n+' 교장실',`${n} 야구부 운영 이사로 모십니다`,`${me} 이사님, ${n} 야구부를 맡아 주셔서 감사합니다. 학교 계좌 ${money(bud)}, 학부모 회비 월 ${J.fee}만 원으로 시작합니다.${c?` 경기와 기용은 ${c.name} 감독이 맡습니다.`:''}\n\n이사님은 회비, 감독·코치 계약, 시설, 동계 전지훈련, 중학생 영입을 정해 주시면 됩니다. 리그 › 고교·대학 › 운영 이사에서 볼 수 있습니다.\n\n대회 성적과 제자들의 프로 지명이 쌓이면 프로 구단에서 단장 제의가 올 수도 있습니다. 학교는 이사님을 믿고 맡기겠습니다.`,{kind:'경력',imp:true}); }catch(e){} }
/* pick screen rows for the HS start (read only: no RNG, no writes to the world it reads) */
function hsPickRows(){ const SL=G.schools||{}, out=[]; for(const n in SL){ const S=SL[n]; if(!S||S.n!==n)continue; const pr=hsPrestige(n);
    out.push({n,area:S.area,lv:S.lv||55,pr,pl:hsPrestigeLbl(pr),bud:hsdSeed(S),fee:schFeeOf(S),coach:S.coach?S.coach.name:'',sty:S.coach?S.coach.sty||'':''}); }
  return out.sort((a,b)=>b.lv-a.lv||a.n.localeCompare(b.n,'ko')); }
/* ---------- ledger ---------- */
function hsdLgSum(lg){ const o={i:{},o:{}}; for(const m in (lg&&lg.m)||{})for(const d of ['i','o'])for(const k in lg.m[m][d])o[d][k]=Math.round(((o[d][k]||0)+lg.m[m][d][k])*100)/100; return o; }
function hsdLgRoll(y){ const J=hsDir(); if(!J)return; if(!J.lg)J.lg={y,m:{}}; if(J.lg.y!==y){ if(J.lg.y<y)J.lgP=Object.assign({y:J.lg.y},hsdLgSum(J.lg)); J.lg={y,m:{}}; } }
function hsdBook(dir,k,amt){ const J=hsDir(); if(!J||!amt)return; amt=Math.round(amt*100)/100; hsdLgRoll(G.year); const m=dobj(G.day).m, R0=J.lg.m[m]||(J.lg.m[m]={i:{},o:{}}), T=dir==='in'?R0.i:R0.o;
  T[k]=Math.round(((T[k]||0)+amt)*100)/100; J.bud=Math.round((J.bud+(dir==='in'?amt:-amt))*100)/100; }
function hsdEqCredit(amt,why){ const J=hsDir(); if(!J)return; try{ mail(J.n,`장비 지원 ${hsqWon(amt)}`,`${why}. 장비비에서 먼저 씁니다(남은 지원 ${hsqWon(hsDirSchool().eqc||0)}).`,{kind:'경력'}); }catch(e){} }
/* ---------- squad / alumni / record ---------- */
function hsdSquad(n){ const S=(G.schools||{})[n]; if(!S)return 0; const Y=G.year; let k=0; for(const e of Object.values(amPipe().L))if(!e.c&&e.s===n&&!e.pm){ const g=amGrade(e,Y); if(g>=1&&g<=3)k++; } /* e.pm: a promoted default member still fills his default slot (13n) */
  for(const id of G.draftClass||[]){ const p=G.players[id]; if(p&&p.prospect&&!p.college&&p.school===n&&p.team==null)k++; }
  return clamp(hsiSquadN(n,k),26,48); } /* named members + default members (21 + bench 8 before the intake quota; 12 a grade under it, 13i_hs_intake) */
function hsdTitles(n,yrs){ let c=0; for(const h of G.amH||[])if(h.y>=G.year-yrs)for(const x of Object.values(h.ch||{}))if(x&&x[0]===n)c++; const L=G.amL; if(L&&L.y===G.year&&L.tour&&!(G.amH||[]).some(h=>h.y===G.year))for(const k in L.tour){ const T=L.tour[k]; if(T&&!amCollegeCup(k)&&T.ch===n)c++; } return c; }
function hsdPros(n){ let c=0; for(const p of Object.values(G.players))if((p.school===n||p.hs4School===n)&&p.team!=null&&!p.prospect&&!p.retired)c++; return c; }
function hsdDrafted(n,yrs){ let c=0; for(const p of Object.values(G.players))if((p.hs4School||(!p.college&&p.school))===n&&p.draft&&p.draft.tid!=null&&p.draft.y>G.year-yrs)c++; return c; }
const hsdAlumN=(S,prestige=hsPrestige(S.n),alum=hsdPros(S.n))=>Math.round(40+(S.lv||55)*.8+prestige*1.2+Math.min(25,alum)*4+hsdTitles(S.n,3)*10); /* prestige (91b hsPrestige) */
const hsdAlumY=S=>Math.round(hsdAlumN(S)*12)/100;
function hsdWaived(J=hsDir()){ if(!J?.wv?.length)return 0; const U=amPipe().L; return J.wv.filter(x=>{ if(x.y1<G.year)return false; const e=U[x.id], p=G.players[x.id]; return e?e.s===J.n:!!p&&p.prospect&&p.school===J.n; }).length; }
/* ---------- coaches ---------- */
function hsDirCands(){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return []; const o=dobj(G.day), key=G.year*12+o.m, C=G.hsdCand; if(C&&C.k===key&&C.n===J.n)return C.L;
  const used=new Set(Object.values(schList()).map(x=>x.coach&&x.coach.ob).filter(Boolean));
  const L=withRng(rngHash('hsdCand',J.n,G.year,o.m),()=>{ let obs=[]; try{ obs=(G.ob||[]).filter(x=>x.age>=33&&x.age<=64&&x.path!=='media'&&obWhere(x).k==='free'&&!used.has(x.id)); }catch(e){}
    obs.sort((a,b)=>((b.school===S.n)*2+(b.area===S.area))-((a.school===S.n)*2+(a.area===S.area))||(a.id<b.id?-1:1)); let out=[];
    for(const ob of obs.slice(0,6)){ if(out.length>=2)break; if(R()<.75)out.push({id:'h'+ob.id,name:ob.name,age:ob.age,sty:HS_STY[Math.floor(R()*4)],rep:Math.round(clamp(40+ob.fame/3+N(0,6),30,92)),ob:ob.id,from:ob.team,car:`전 ${tshort(ob.team)} ${ob.pos} · 통산 ${ob.seasons}시즌 WAR ${ob.war}`,alma:ob.school===S.n,y0:G.year}); }
    while(out.length<3){ let from=null; try{ from=pick(G.teams).id; }catch(e){} out.push({id:'h'+Math.floor(R()*1e9),name:genName(),age:ri(38,62),sty:pick(HS_STY),rep:Math.round(clamp(N(50,12),25,85)),ob:null,from,car:`${exCareer('bc')} · 고교 지도자`,alma:false,y0:G.year}); }
    try{ out=cpDirSwap(S,out); }catch(e){} /* shared coach pool: the same per-candidate rule as AI schools (91d cpAltFor) */
    for(const c of out)c.sal=hsdCoachSal(c.rep); return out; });
  G.hsdCand={k:key,n:J.n,L}; return L; }
function hsDirHire(id){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return '맡은 학교가 없습니다.'; const c=hsDirCands().find(x=>x.id===id); if(!c)return '이번 달 후보가 아닙니다.';
  if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; if(J.hired===G.year)return '감독은 1년에 한 번 바꿀 수 있습니다.'; if(c.ob){ let free=false; try{ const ob=(G.ob||[]).find(x=>x.id===c.ob); free=!!ob&&obWhere(ob).k==='free'&&!Object.values(schList()).some(x=>x.coach&&x.coach.ob===c.ob); }catch(e){} if(!free){ G.hsdCand.L=G.hsdCand.L.filter(x=>x.id!==id); return '그 사이 다른 자리를 맡아 선임할 수 없습니다.'; } } if(c.cp&&!cpList().some(x=>x.id===c.cp)){ G.hsdCand.L=G.hsdCand.L.filter(x=>x.id!==id); return '그 사이 다른 자리를 맡아 선임할 수 없습니다.'; }
  const need=Math.round(c.sal/4); if(J.bud<need)return `계좌 잔액이 모자랍니다(석 달 치 연봉 ${money(need)} 필요, 잔액 ${money(J.bud)}).`; /* salary is paid monthly; the account must cover a quarter */
  const old=S.coach; J.hired=G.year; J.hireAt={y:G.year,d:G.day,m:dobj(G.day).m}; const nc=Object.assign({},c); nc.cy=G.year;
  if(nc.ob&&G.ob){ const ob=G.ob.find(x=>x.id===nc.ob); if(ob){ ob.alt={k:'hs',t:`${S.n} 감독`}; (ob.log=ob.log||[]).push({y:G.year,t:`${S.n} 감독 부임`}); } }
  if(nc.cp)cpTake(nc.cp); schSetCoach(S,nc,'dir'); if(old&&old.id!==nc.id)try{ cpFromHs(S,old); }catch(e){} G.hsdCand.L=G.hsdCand.L.filter(x=>x.id!==id); J.log.push({y:G.year,t:`${nc.name} 감독 선임`}); if(J.rn&&J.rn.y===G.year)J.rn.st=2; /* new coach: no December renewal for the old one */
  try{ wire('아마',`${S.n}, ${nc.name} 감독 선임${old?` · 전임 ${old.name}`:''}`); }catch(e){} return ''; }
function hsdSetAst(n,key){
  if(!hsDir())return '맡은 학교가 없습니다.';
  if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.';
  return hsoSetCount(hsDirSchool(),+n,key);
}
function hsdSetFee(v){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; v=+v; if(!HSD_FEES.includes(v))return ''; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; J.fee=v; return ''; }
/* December renewal: demand rises with titles and drafted players (1-year contracts) */
function hsdDemand(){ const J=hsDir(), S=hsDirSchool(); if(!J||!S||!S.coach)return 0; const sal=S.coach.sal||hsdCoachSal(S.coach.rep||50); let w=0,r=0; for(const k in J.cr)if(k.startsWith(G.year+':')){ if(J.cr[k]===2)w++; else if(J.cr[k]===1)r++; }
  const d=Math.max(0,J.cr['d'+G.year]||0); return Math.round(Math.min(130,Math.max(sal+2,sal*(1.03+.06*w+.03*r+.03*Math.min(3,d))))); }
function hsdRenew(v){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return '맡은 학교가 없습니다.'; const R0=J.rn; if(!R0||R0.y!==G.year||R0.st!==0)return '정할 재계약이 없습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.';
  if(String(v)==='1'){ R0.st=1; return ''; } R0.st=-1; const old=S.coach; hsdInterim(S,'결별'); J.log.push({y:G.year,t:`${old?old.name:'감독'}과 결별`}); return ''; }
function hsdInterim(S,why){ const J=hsoUs(S)?hsDir():null; const c=withRng(rngHash('hsdInt',S.n,G.year,G.day),()=>schNewCoach(S,false)); c.sal=Math.round(40+(c.rep||50)*.5); c.cy=G.year; c.tmp=1; const old=S.coach; schSetCoach(S,c,'dir'); if(old&&old.id!==c.id)try{ cpFromHs(S,old); }catch(e){} if(J&&J.rn&&J.rn.y===G.year&&(J.rn.st===0||J.rn.st===1))J.rn.st=-1; /* review 12-05h: the outgoing coach's December renewal no longer applies */
  try{ wire('아마',`${S.n} ${old?old.name+' 감독 ':''}${why} · ${c.name} 감독 대행`); }catch(e){} if(J)J.log.push({y:G.year,t:`${c.name} 감독 대행`}); return c; }
/* ---------- winter camp ---------- */
function hsdCampCost(k){ const C=HSD_CAMPS[k], S=hsDirSchool(); return C&&S?Math.round(C.c*hsdSquad(S.n)):0; }
function hsdCamp(k,pay){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return '맡은 학교가 없습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; return hsoCamp(S,k,pay); }
/* Jan 1 growth uses paid coach-months, with the former headcount rule for old seasons. */
var HSD_REPLAY=0; /* >0 while 13_amateur_league rebuilds a past cohort for old saves: no facility/camp growth for history */
function hsdGrow(n,FM){ if(HSD_REPLAY>0)return 0; let v=FM===undefined?schFacGrow(n):(FM&&FM.g[n])||0; const J=hsDir(), s=G.schools?.[n], own=J?.n===n;
  if(!WORLD_BUILD&&s){
    const wc=own?J.wc:s.hso?.wc;
    if(wc?.y===G.year-1)v+=HSD_CAMPS[wc.k]?.g||0;
    v+=s.drills?.[G.year-1]?.team??(own?J.ast||0:s.hso?.a.length||0)*HSD_AST_G;
  }
  return Math.round(v*1000)/1000; }
/* ---------- facility projects (director's school) ---------- */
const hsdBuilding=k=>{ const J=hsDir(); return !!J&&!!J.prj&&(J.prj.bld||[]).some(b=>b.k===k); };
function hsdOdds(k){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return 0; const F=SCH_FAC[k]; if(!F||!F.pub)return 0; const recent=(J.prj.apOk||[]).filter(y=>y>=G.year-2).length;
  return Math.round(clamp((k==='turf'?.3:.35)+(S.lv-55)*.006+((G.rep??40)-40)*.003+hsdTitles(S.n,2)*.06+(schFacHas(S,k)&&schFacOld(S,k)?.2:0)-recent*.12,.1,.85)*100)/100; }
function hsdFacWhy(k,route){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return '맡은 학교가 없습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; const F=SCH_FAC[k]; if(!F)return '없는 시설입니다.';
  if(hsdBuilding(k))return '공사 중입니다.'; if((J.prj.app&&J.prj.app.k===k)||(J.prj.fund&&J.prj.fund.k===k))return J.prj.app&&J.prj.app.k===k?'이 시설은 교육청·지자체 지원 심사 중입니다.':'이 시설은 동문 모금 중입니다.'; /* review 12-05h: grant + campaign built one facility twice */ if(schFacHas(S,k)&&!schFacOld(S,k))return '이미 있습니다(노후되면 교체할 수 있습니다).';
  if(route==='app'){ if(!F.pub)return '공공 지원 대상이 아닙니다(동문 모금·기증으로 마련합니다).'; if(J.prj.app)return `심사 중인 신청이 있습니다(${SCH_FAC[J.prj.app.k].n}).`; if(J.prj.apY[k]===G.year)return '올해 탈락해 내년에 다시 신청할 수 있습니다.'; const sh=Math.round(F.c*F.sh); if(J.bud<sh)return `학교 분담금 ${money(sh)}이 모자랍니다.`; }
  if(route==='fund'&&J.prj.fund)return `진행 중인 모금이 있습니다(${SCH_FAC[J.prj.fund.k].n}).`; return ''; }
function hsdApply(k){ const w=hsdFacWhy(k,'app'); if(w)return w; const J=hsDir(), F=SCH_FAC[k], sh=Math.round(F.c*F.sh); if(sh)hsdBook('out','cap',sh);
  J.prj.app={k,d0:G.day,dd:G.day+90+Math.floor(u01('hsdAppD',J.n+':'+k+':'+G.day)*61),sh}; J.log.push({y:G.year,t:`${F.n} 교육청·지자체 지원 신청`}); return ''; }
function hsdFund(k){ const w=hsdFacWhy(k,'fund'); if(w)return w; const J=hsDir(), F=SCH_FAC[k]; J.prj.fund={k,tgt:F.c,got:0,m0:G.year*12+dobj(G.day).m,n:0}; J.log.push({y:G.year,t:`${F.n} 동문 모금 시작`}); return ''; }
function hsdFundMo(S,key){ const t=hsdTitles(S.n,3), pros=Math.min(25,hsdPros(S.n)); let v=hsdAlumN(S)/100*6*(1+t*.3)*(.6+.8*u01('hsdFm',S.n+':'+key)); if(u01('hsdFg',S.n+':'+key)<.1+pros*.01)v+=30+u01('hsdFa',S.n+':'+key)*50; return Math.round(v*10)/10; }
function hsdBuildStart(k,why){ const J=hsDir(); const F=SCH_FAC[k]; if(hsdBuilding(k))return false; J.prj.bld.push({k,dd:G.day+F.bm*30}); J.log.push({y:G.year,t:`${F.n} 공사 시작(${why})`}); return true; } /* one build per facility */
function hsdPrjDaily(){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return; const P=J.prj;
  if(P.app&&G.day>=P.app.dd){ const a=P.app, F=SCH_FAC[a.k], odds=hsdOdds(a.k); P.app=null; if(hsdBuilding(a.k)||(schFacHas(S,a.k)&&!schFacOld(S,a.k))){ if(a.sh)hsdBook('in','ref',a.sh); } else if(u01('hsdApp',J.n+':'+a.k+':'+a.d0)<odds){ P.apOk.push(G.year); hsdBuildStart(a.k,'공공 지원');
      try{ mail(S.n,`${F.n} 지원 확정`,`교육청·지자체 심사를 통과했습니다(확률 ${Math.round(odds*100)}%). 공사 ${F.bm}개월.`,{kind:'경력'}); }catch(e){} }
    else { if(a.sh)hsdBook('in','ref',a.sh); P.apY[a.k]=G.year; try{ mail(S.n,`${F.n} 지원 탈락`,`심사에서 떨어졌습니다(확률 ${Math.round(odds*100)}%). 분담금 ${money(a.sh)}은 돌려받았고 내년에 다시 신청할 수 있습니다.`,{kind:'경력'}); }catch(e){} } }
  for(const b of [...P.bld])if(G.day>=b.dd){ P.bld=P.bld.filter(x=>x!==b); schFac(S)[b.k]={b:G.year}; J.log.push({y:G.year,t:`${SCH_FAC[b.k].n} 완공`}); try{ mail(S.n,`${SCH_FAC[b.k].n} 완공`,`${SCH_FAC[b.k].n}이 문을 열었습니다. 한 해 유지비 ${money(SCH_FAC[b.k].up)}.`,{kind:'경력'}); }catch(e){} } }
/* ---------- sponsorship / donation offers (mail with accept/decline) ---------- */
function hsdOfferRoll(tag){ const J=hsDir(), S=hsDirSchool(); if(!J||!S||!G.unemp)return null; if((J.offs||[]).length>=2)return null; const seed=J.n+':'+tag+':'+G.day;
  const kinds=['corp','city']; if(!schFacHas(S,'bus')||schFacOld(S,'bus'))kinds.push('bus'); const t=kinds[Math.floor(u01('hsdOk',seed)*kinds.length)];
  const o={id:'of'+G.day+tag.length+(J.offs||[]).length,t,d:G.day};
  if(t==='corp')o.amt=50+Math.round(u01('hsdOa',seed)*10)*5; else if(t==='city')o.mo=2+Math.round(u01('hsdOa',seed)*4)*.5; (J.offs=J.offs||[]).push(o);
  const T={corp:[`기업 훈련 지원금 ${money(o.amt)} 제안`,`지역 기업이 훈련 지원금 ${money(o.amt)}을 내겠다고 합니다. 조건: 후원사 행사에 선수단 참가(학부모 불만 조금 오름).`],
    city:[`지자체 육성 지원 월 ${money(o.mo)} 제안`,`시청 체육과가 1년 동안 매달 ${money(o.mo)}을 지원하겠다고 합니다. 조건: 지역 유소년 야구 교실 운영.`],
    bus:['기업 선수단 버스 기증 제안','지역 기업이 선수단 버스를 기증하겠다고 합니다. 원정 교통비가 줄고 유지비 연 '+money(SCH_FAC.bus.up)+'이 듭니다.']}[t];
  try{ mail(S.n,T[0],T[1]+' 30일 안에 답합니다.',{kind:'경력',acts:[{l:'수락',a:'hsdOff',v:o.id+':1'},{l:'거절',a:'hsdOff',v:o.id+':0'}]}); }catch(e){} return o; }
function hsdOffer(id,yes){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; const o=(J.offs||[]).find(x=>x.id===id); if(!o)return '이미 끝난 제안입니다.'; J.offs=J.offs.filter(x=>x!==o); if(G.day-o.d>30)return '답할 기한(30일)이 지난 제안입니다.'; /* review 12-05h: expired offers were only pruned on the 1st, so a 30-day offer could be taken on day ~60 */ if(!yes||String(yes)==='0')return '';
  if(o.t==='corp'){ hsdBook('in','spo',o.amt); J.dis=Math.min(100,(J.dis||30)+3); } else if(o.t==='city'){ const k=G.year*12+dobj(G.day).m; (J.spm=J.spm||[]).push({mo:o.mo,k0:k,k1:k+12}); /* paid on the 1st of months k+1..k+12 (12 payments) */ } else if(o.t==='bus'){ if(hsdBuildStart('bus','기업 기증')){ const F=J.prj.fund; if(F&&F.k==='bus'){ J.prj.fund=null; if(F.got)hsdBook('in','alu',F.got); } } } /* a donated bus ends a bus campaign (money to the account) */
  J.log.push({y:G.year,t:{corp:'기업 훈련 지원금',city:'지자체 육성 지원',bus:'버스 기증'}[o.t]+' 수락'}); return ''; }
/* ---------- monthly book (1st of each month) ---------- */
function hsdMonth(o){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return; const key=o.y*12+o.m; if(J.mk===key)return; J.mk=key; hsdLgRoll(o.y);
  const sq=hsdSquad(S.n), fee=J.fee||45, wv=hsdWaived(); const R0=J.lg.m[o.m]||(J.lg.m[o.m]={i:{},o:{}}); R0.f=fee; R0.q=sq;
  hsoLedger(S,J,o,sq,fee,wv,hsdAlumY(S)/12);
  if(hsoOn())hsoWork(S,o.y,o.m);
  /* alumni campaign */ const F=J.prj.fund; if(F){ F.n++; F.got=Math.round((F.got+hsdFundMo(S,key))*10)/10; if(F.got>=F.tgt){ J.prj.fund=null; if(hsdBuilding(F.k)||(schFacHas(S,F.k)&&!schFacOld(S,F.k))){ hsdBook('in','alu',F.got); } else { if(F.got>F.tgt)hsdBook('in','alu',F.got-F.tgt); hsdBuildStart(F.k,'동문 모금'); } try{ mail(S.n,`${SCH_FAC[F.k].n} 모금 달성`,`동문 모금 ${money(F.got)}으로 공사를 시작합니다.`,{kind:'경력'}); }catch(e){} }
    else if(F.n>=12){ J.prj.fund=null; hsdBook('in','alu',F.got); try{ mail(S.n,`${SCH_FAC[F.k].n} 모금 마감`,`12개월 동안 ${money(F.got)}(목표 ${money(F.tgt)})을 모았습니다. 모은 돈은 야구부 계좌로 들어왔습니다.`,{kind:'경력'}); }catch(e){} } }
  /* parent discontent: fee, levy, deficit, results */ const wins=Object.keys(J.cr).filter(k=>k.startsWith(o.y+':')&&J.cr[k]>0).length;
  hsoParents(J,fee,J.bud,wins,J.cr['d'+(o.y-(o.m<10?1:0))]||0);
  if(J.dis>=88){ J.dhi=(J.dhi||0)+1; if(J.dhi>=2&&J.fee>HSD_FEES[0]){ J.fee-=5; J.dhi=0; J.log.push({y:o.y,t:`학교운영위원회 회비 인하(월 ${J.fee}만)`}); try{ mail(S.n,'학교운영위원회: 회비 인하 결정',`학부모 불만이 커 학교운영위원회가 회비를 월 ${J.fee}만 원으로 내렸습니다.`,{kind:'경력',imp:true}); }catch(e){} } } else J.dhi=0;
  if(J.dis>=75&&(J.brd||0)<=key-3){ J.brd=key; try{ mail(S.n,'학교운영위원회 경고: 학부모 불만',`학부모 불만 ${J.dis}. 회비(월 ${J.fee}만 원)와 분담금을 줄이거나 성적으로 보여 줘야 합니다.`,{kind:'경력',imp:true}); }catch(e){} }
  /* deficit: warnings, unpaid assistants leave, finally the coach */
  if(J.bud<0){ J.neg=(J.neg||0)+1; if(J.neg===2)try{ mail(S.n,'학교운영위원회 경고: 야구부 적자',`야구부 계좌가 두 달째 적자(${money(J.bud)})입니다. 회비·코치 수·지출을 조정하세요.`,{kind:'경력',imp:true}); }catch(e){}
    if(J.neg>=4&&J.ast>0&&J.neg%2===0){ hsoResize(S,J.ast-1); J.log.push({y:o.y,t:'급여 체불로 코치 1명 사임'}); try{ mail(S.n,'코치 사임','급여가 밀려 코치 한 명이 그만뒀습니다.',{kind:'경력',imp:true}); }catch(e){} }
    if(J.neg>=6){ J.neg=3; const old=S.coach; hsdInterim(S,'급여 체불로 사임'); try{ mail(S.n,'감독 사임',`급여가 밀려 ${old?old.name:'감독'} 감독이 떠났습니다. 코치가 감독 대행을 맡습니다.`,{kind:'경력',imp:true}); }catch(e){} } }
  else J.neg=0;
  /* sponsorship chance (fame, titles) */ if(u01('hsdOf',J.n+':'+key)<.01+Math.max(0,(G.rep??40)-40)*.001+Math.max(0,hsPrestige(S.n)-40)*.001+wins*.05)hsdOfferRoll('m'); /* director fame + school prestige */
  J.offs=(J.offs||[]).filter(x=>G.day-x.d<=30); }
/* ---------- Jan 1 ---------- */
function hsdNewYear(Y){ const J=hsDir(), S=hsDirSchool(); if(!J||!S||J.yIn===Y)return; if(!G.unemp)return; /* took a pro job: leaving next day (hsDirDaily) */ J.yIn=Y; hsdLgRoll(Y); if(hsoOn())hsoRoll(S);
  const R0=J.rn; if(R0&&R0.y===Y-1&&(R0.st===0||R0.st===1)&&S.coach&&!S.coach.tmp){ S.coach.sal=R0.dem; S.coach.cy=Y; R0.st=2; J.log.push({y:Y,t:`${S.coach.name} 감독 재계약(${money(R0.dem)})`}); }
  if(S.coach)S.coach.cy=Y; if((J.cr['d'+(Y-1)]||0)>0||hsdTitles(S.n,1)>0)J.astSal=Math.min(HSD_AST_MAX,(J.astSal||HSD_AST0)+2);
  J.wv=(J.wv||[]).filter(x=>x.y1>=Y);
  for(const k of Object.keys(J.cr||{})){ const m=/^[a-z]?([0-9]+)/.exec(k); if(m&&+m[1]<Y-1)delete J.cr[k]; } if(J.log&&J.log.length>30)J.log=J.log.slice(-30);
  const P=J.lgP; if(P&&P.y===Y-1){ const ti=Object.values(P.i).reduce((a,b)=>a+b,0), to=Object.values(P.o).reduce((a,b)=>a+b,0);
    try{ mail(S.n,`${Y-1} 야구부 결산`,`수입 ${money(ti)} · 지출 ${money(to)} · 잔액 ${money(J.bud)}. 학부모 불만 ${J.dis}.${J.bud<0?' 학교운영위원회가 적자 해소 계획을 요구합니다.':''}`,{kind:'경력'}); }catch(e){} } }
function hsDirRec(S,n){ S=S||G.amL; if(!S||!S.rec)return null; for(const g in S.rec)if(S.rec[g]&&S.rec[g][n])return S.rec[g][n]; return null; }
function hsDirTours(S,n){ S=S||G.amL; const out=[]; if(!S||!S.tour)return out; for(const k in S.tour){ const T=S.tour[k]; if(!T||amCollegeCup(k))continue; const alive=(T.cur||[]).includes(n); if(!alive&&!T.rd.some(r=>r.some(x=>x[0]===n||x[1]===n)))continue; out.push({k,n:T.n,res:T.ch===n?'우승':T.ru===n?'준우승':T.ch?'탈락':alive?'진행 중':'탈락'}); } return out; }
/* review 12-05h: facility builds already funded when a director leaves stay with the school (G.hsdPb [{n,k,dd}]) and finish on schedule; a new director of that school takes them over */
function hsdPbDaily(){ const B=G.hsdPb; if(!B||!B.length)return; const J=hsDir();
  for(const b of [...B]){ const S=(G.schools||{})[b.n]; if(!S){ G.hsdPb=G.hsdPb.filter(x=>x!==b); continue; }
    if(J&&J.n===b.n&&J.prj){ G.hsdPb=G.hsdPb.filter(x=>x!==b); if(!(J.prj.bld||[]).some(x=>x.k===b.k))J.prj.bld.push({k:b.k,dd:b.dd}); continue; }
    if(G.day>=b.dd){ G.hsdPb=G.hsdPb.filter(x=>x!==b); schFac(S)[b.k]={b:G.year}; } }
  if(!G.hsdPb.length)delete G.hsdPb; }
/* daily (end of amDaily) */
function hsDirDaily(o){ if(WORLD_BUILD<=0&&G.hsdPb)hsdPbDaily(); const J=hsDir(); if(!J||WORLD_BUILD>0)return; const S=hsDirSchool(); if(!S){ G.hsDir=null; return; }
  if(!G.unemp){ hsDirLeave('pro'); return; }
  J.offs=(J.offs||[]).filter(x=>G.day-x.d<=30); /* expire offers daily (30-day answer window) */
  if(o&&o.d===1)hsdMonth(o); hsdPrjDaily(); if(o&&o.m>=9&&o.d===1)try{ hsdMs(); }catch(e){ console.error(e); } /* autumn middle-school list (13e_hs_recruit) */
  const L=G.amL; if(L&&L.y===G.year&&L.tour)for(const k in L.tour){ const T=L.tour[k]; if(!T||!T.ch||amCollegeCup(k))continue; const key=G.year+':'+k; if(J.cr[key])continue; const w=T.ch===J.n?2:T.ru===J.n?1:0; if(!w)continue; J.cr[key]=w;
    const add=w===2?5:2; gmFameAdd(add*10,400); J.log.push({y:G.year,t:`${T.n} ${w===2?'우승':'준우승'}`});
    try{ wire('아마',`${J.n}, ${T.n} ${w===2?'우승':'준우승'}`); }catch(e){}
    try{ mail(J.n,`${T.n} ${w===2?'우승':'준우승'}`,`${T.n}에서 ${w===2?'우승':'준우승'}했습니다. 명성 +${add*10}(지금 ${gmFame()}점). 동문회 후원과 후원 제안이 늘고 학부모 불만이 줄며, 감독 재계약 요구액이 오릅니다.`,{kind:'경력'}); }catch(e){}
    if(u01('hsdTo',J.n+':'+key)<(w===2?.7:.35))hsdOfferRoll('t'+k); }
  const D=G.draft; if(D&&D.done&&D.y===G.year&&!J.cr['d'+G.year]){ const P=Object.values(G.players).filter(p=>(p.hs4School||p.school)===J.n&&p.draft&&p.draft.y===G.year&&p.draft.tid!=null); J.cr['d'+G.year]=P.length||-1;
    if(P.length){ const add=Math.min(6,Math.round(P.length*1.5)); gmFameAdd(add*10,400); J.log.push({y:G.year,t:`제자 ${P.length}명 프로 지명`});
      try{ mail(J.n,`제자 ${P.length}명 프로 지명`,`${P.map(p=>`${p.name}(${tshort(p.draft.tid)} ${dpkTxt(p.draft)})`).join(', ')}. 명성 +${add*10}. ${amDraftAidText(S,P)}`,{kind:'경력'}); }catch(e){} } }
  if(o&&o.m===9&&o.d===2&&L&&L.y===G.year&&!J.cr['s'+G.year]){ J.cr['s'+G.year]=1; const r=hsDirRec(L,J.n), tr=hsDirTours(L,J.n).filter(x=>x.res!=='탈락');
    try{ mail(J.n,`${G.year} 시즌 정리`,`주말리그 ${r?`${r[0]}승 ${r[1]}패${r[2]?` ${r[2]}무`:''}`:'기록 없음'}${tr.length?` · ${tr.map(x=>x.n+' '+x.res).join(', ')}`:''}. 9~12월에 중학교 3학년 영입(12월 말 결정)과 동계 전지훈련을, 12월에 감독 재계약을 정합니다.${(()=>{ try{ const x=hsnSeason(J,G.year); return x.length?'\n\n선택과 결과\n'+x.map(t=>'· '+t).join('\n'):''; }catch(e){ return ''; } })()}`,{kind:'경력'}); }catch(e){} }
  if(o&&o.m===12&&o.d===1&&S.coach&&!S.coach.tmp&&!(J.rn&&J.rn.y===G.year)){ const dem=hsdDemand(); J.rn={y:G.year,dem,st:0};
    try{ mail(J.n,`${S.coach.name} 감독 재계약`,`1년 계약이 끝납니다. 요구 연봉 ${money(dem)}(지금 ${money(S.coach.sal||0)}). 답하지 않으면 1월 1일에 요구대로 재계약합니다.`,{kind:'경력',acts:[{l:'재계약',a:'hsdRenew',v:'1'},{l:'결별',a:'hsdRenew',v:'0'}]}); }catch(e){} }
  if(o&&o.m===12&&o.d===31)try{ hsdMsDecide(); }catch(e){ console.error(e); }
  try{ hsfDaily(o); }catch(e){ console.error(e); } try{ hsnSync(); }catch(e){ console.error(e); } } /* open decisions, default results, retired mail buttons (13n) */ /* training plan, walk-ons, season events (13f_hs_season) */
function hsDirLeave(why){ const J=hsDir(); if(!J)return '맡은 학교가 없습니다.'; try{ hsiAuto(); }catch(e){ console.error(e); } /* an open intake choice is settled before leaving (13i) */ const S=hsDirSchool(); if(S){ const P=J.prj||{}; let back=0; if(P.app&&P.app.sh)back+=P.app.sh; if(P.fund&&P.fund.got)back+=P.fund.got; back+=hsqLeaveRefund(J); /* review 12-06: unplayed practice games (13h) */ S.acct=hsoRound(J.bud+back); if(S.hso)hsoHandoff(S,J); /* review 12-05h: pending grant share and campaign money go back to the school account */
    if((P.bld||[]).length){ const B=G.hsdPb=G.hsdPb||[]; for(const b of P.bld)if(!B.some(x=>x.n===S.n&&x.k===b.k))B.push({n:S.n,k:b.k,dd:b.dd}); } } /* funded builds carry over to the school (hsdPbDaily) */ (G.hsdHist=G.hsdHist||[]).push({n:J.n,y0:J.y0,y1:G.year,why,log:J.log.slice(-12)}); G.hsDir=null; G.hsdCand=null; try{ hsnMail([]); }catch(e){} /* 13n: the old school's decision buttons go away */
  try{ wire('아마',`${meName()||'운영 이사'}, ${J.n} 운영 이사 ${why==='pro'?'떠나 프로 구단 단장으로':'사임'}`); }catch(e){} return ''; }
function hsDirQuit(){ return hsDirLeave('quit'); }
/* old saves (12-01 design): indoor hall level S.fac -> facility profile, scholarship/camp fields -> new fields. Idempotent, RNG-free */
function hsdMigrate(){ for(const S of Object.values(G.schools||{})){ if(S.fac==null)continue; const f=+S.fac||0; if(f>0){ const fc=schFac(S); if(!fc.hall)fc.hall={b:G.year}; if(f>=2&&!fc.weight)fc.weight={b:G.year}; if(f>=3&&!fc.light)fc.light={b:G.year}; } delete S.fac; }
  try{ hsiMigrate(); }catch(e){ console.error(e); } /* 12-06h phase 3 records (13i) */ hs3PlanMigrate(); try{ hsnMigrate(); }catch(e){ console.error(e); } const J=G.hsDir; if(!J)return; const S=(G.schools||{})[J.n];
  if(J.sch!=null)delete J.sch; if(J.rec!=null)delete J.rec; if(J.camp!=null){ if(!J.wc&&J.camp>=G.year-1)J.wc={y:J.camp,k:'dom',pay:'bud'}; delete J.camp; }
  if(J.fee==null)J.fee=S?schFeeOf(S):45; if(J.ast==null)J.ast=2; if(J.astSal==null)J.astSal=HSD_AST0; if(J.dis==null)J.dis=30; if(!J.lg)J.lg={y:G.year,m:{}}; if(!J.prj)J.prj={bld:[],apY:{},apOk:[]}; if(!J.offs)J.offs=[]; if(!J.wv)J.wv=[]; if(!J.spm)J.spm=[];
  if(S&&S.coach&&!S.coach.sal)S.coach.sal=hsdCoachSal(S.coach.rep||50); }
