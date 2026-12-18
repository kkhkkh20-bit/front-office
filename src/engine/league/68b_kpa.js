/* ===== Players' association (선수협, owner 12-02): president, secretary-general, club player reps =====
 Fictional body modelled on the real Korean pro players' association: a president elected by active players
 (이사회, one veteran per club), a non-player secretary-general who runs the office, a welfare fund, agent
 certification, statements on discipline and on clubs that treat players harshly, and yearly talks with the league.
 Rules (same for the user club and AI clubs):
 - Reps: one domestic veteran per club, re-chosen every Feb 1 and when the rep leaves (hash among the top 3 by stature).
 - President: elected by active domestic players every 2 years (Dec 1, candidates Nov 20). Vote = stature + club ties + hash noise;
   no majority with 3 candidates -> run-off. Term to Dec of year+2. Rare activity-fee scandal (KPA_SCAN per year) or
   retirement -> resignation, an acting rep, by-election 14 days later for the rest of the term.
 - Talks with the league (Dec 20): up to 3 agenda items. Bounded outcomes through existing rule fields only:
   minimum salary +KPA_MIN_STEP (max +KPA_MIN_MAX in total, 3 seasons apart, from season y+2, read by minSalOf);
   FA service -1 year once ever (needs 2 failed rounds first, from the winter of season y+2, read by faSvc);
   cap campaign: a +KPA_CAP_BIAS nudge on every club's ideal raise at the Dec 10 council (cmtIdeal) in that winter.
   Rest days / ABS / pitch clock: agreements are recorded and reported only (no new mechanics).
   12-16 (cafe, owner approved): posting service -1 year once ever (needs 2 failed rounds, clubs oppose: low odds, from the
   winter of season y+2, read by postSvc); Asia quota: the KPA asks to shrink or freeze it, the clubs push to expand it. One
   ladder (KPA_AQ_LV: 0 places / 1 place cap -10만 달러 / now / 1 place cap +10만 달러 / 2 places), one step per round,
   from season y+2, read by asiaMax and asiaCap. Clubs can raise it themselves when the KPA leaves it off the agenda.
 - Statements: discipline cases (league suspensions of 10+ days), imposed one-year salary for posting returnees,
   release waves (30-day releases >= max(8, 2x league median) with 3+ veterans). Harsh statements lower that club's
   relation and its domestic players' morale by 1 (2 when relation < 35), capped at -3 per club per season;
   the Nov 30 model-club mention gives +1 (cap +2). Relation drifts a quarter back to 50 every Feb 1.
 Main RNG: never used. Existing league decisions use uniform hashes; member ballots and name generation use isolated streams.
 New game: nothing runs during buildWorld; G.kpa is created on the first played day. */
const KPA={name:'프로야구선수협회',s:'선수협',head:'회장'};
const KPA_MIN_STEP=3, KPA_MIN_MAX=6, KPA_CAP_BIAS=.006, KPA_SCAN=.04, KPA_NEG_CAP=-3, KPA_POS_CAP=2;
const KPA_ST={hard:{l:'강경파',d:'협상에서 물러서지 않고, 구단의 부당한 대우에 바로 성명을 냅니다.',neg:.06},
  talk:{l:'대화파',d:'리그·구단과 대화로 풀려고 합니다. 성명은 적고 합의를 중시합니다.',neg:.02},
  welfare:{l:'복지파',d:'최저 연봉과 은퇴·부상 선수 지원을 앞세웁니다.',neg:.03}};
const KPA_SG_CAR=['변호사 출신','노무사 출신','전 구단 운영팀장','스포츠 마케팅 전문가','전 체육 단체 사무국장','스포츠 에이전시 대표 출신','전 야구 기자'];
const KPA_AG={minSal:{l:'최저 연봉 인상',p:.24},fa:{l:'FA 취득 연한 1년 단축',p:.05},post:{l:'포스팅 자격 1년 단축',p:.04},aq:{l:'아시아 쿼터 축소·동결',p:.12},cap:{l:'경쟁균형세 상한 인상',p:0},rest:{l:'휴식일·이동일 보장',p:.35},abs:{l:'ABS 존 운영에 선수 의견 반영',p:.4},clock:{l:'피치 클락 제재 완화',p:.3}};
const kpaU=(...a)=>rngHash('kpa1203',...a)/4294967296; /* uniform hash in [0,1) */
/* 12-16 Asia-quota ladder: index = level+2. n places per club, c cap steps of KPA_AQ_STEP (10k USD). Level 0 = the league rule today */
const KPA_AQ_LV=[{n:0,c:0},{n:1,c:-1},{n:1,c:0},{n:1,c:1},{n:2,c:1}], KPA_AQ_STEP=10, KPA_AQ_CLUB=.16, KPA_AQ_RAISE=.3;
const kpaOn=()=>typeof G!=='undefined'&&G&&G.kpa&&typeof G.kpa==='object';
/* --- rule hooks read by existing code (no state -> no change) --- */
function kpaMinAdd(s){ if(!kpaOn()||!G.kpa.minAdd)return 0; let a=0; for(const k in G.kpa.minAdd)if(+k<=s)a+=G.kpa.minAdd[k]||0; return Math.min(a,KPA_MIN_MAX); }
function kpaFaCut(){ return kpaOn()&&G.kpa.faCut&&G.year>=G.kpa.faCut.from?1:0; }
function kpaCapBias(){ return kpaOn()&&G.kpa.capPush===G.year+1?KPA_CAP_BIAS:0; }
function kpaPostCut(){ return kpaOn()&&G.kpa.postCut&&G.year>=G.kpa.postCut.from?1:0; } /* postSvc (01_rules) */
/* Asia-quota level in season y (latest change with key <= y); 0 without a deal. y=9999: the newest agreed level */
function kpaAqLvAt(S,y){ const L=S&&S.aqLv; if(!L||typeof L!=='object')return 0; let k=null; for(const x in L)if(+x<=y&&(k==null||+x>k))k=+x; return k==null?0:clamp(L[k]|0,-2,2); }
function kpaAqSeason(y){ if(y!=null)return y; try{ return sponSeason(); }catch(e){ return G.year; } }
function kpaAqNAdd(y){ if(!kpaOn()||!G.kpa.aqLv)return 0; return KPA_AQ_LV[kpaAqLvAt(G.kpa,kpaAqSeason(y))+2].n-1; } /* asiaMax (01_rules) */
function kpaAqCapAdd(y){ if(!kpaOn()||!G.kpa.aqLv)return 0; return KPA_AQ_LV[kpaAqLvAt(G.kpa,kpaAqSeason(y))+2].c*KPA_AQ_STEP*USD; } /* asiaCap (01_rules), before the economy index */
function kpaAqTxt(lv,y){ const L=KPA_AQ_LV[lv+2]; return L.n?`구단당 ${L.n}명 · 신규 연봉 상한 ${Math.round(rule('asiaCapUsd')+L.c*KPA_AQ_STEP)}만 달러${y!=null&&fEcoK(y)>1?`(물가 반영 ${usdT0(Math.round((ASIA_CAP+L.c*KPA_AQ_STEP*USD)*fEcoK(y)))})`:''}`:'아시아 쿼터 없음(일반 외국인 슬롯으로만 영입)'; }
/* Old saves and new fields: normalize only. Idempotent, no RNG, never creates the state. */
function kpaMigrate(){ const S=typeof G!=='undefined'&&G&&G.kpa; if(!S||typeof S!=='object')return;
  for(const k of ['reps','rel','mood','minAdd','fails','sp','cd','seen'])if(!S[k]||typeof S[k]!=='object'||Array.isArray(S[k]))S[k]={};
  for(const k of ['log','deals','els'])if(!Array.isArray(S[k]))S[k]=[];
  if(S.log.length>40)S.log.length=40; if(S.deals.length>30)S.deals.length=30; if(S.els.length>10)S.els.length=10;
  if(!S.fund||typeof S.fund!=='object')S.fund={bal:3000,hist:[]}; if(!Array.isArray(S.fund.hist))S.fund.hist=[];
  if(!Array.isArray(S.agenda))S.agenda=[];
  for(const k of ['meet','concern'])if(S[k]!=null&&(typeof S[k]!=='object'||Array.isArray(S[k])))S[k]={};
  if(S.presHist!=null&&!Array.isArray(S.presHist))S.presHist=[];
  if(S.award!=null&&!Array.isArray(S.award.winners))delete S.award;
  if(S.postCut!=null&&!(S.postCut&&typeof S.postCut==='object'&&Number.isFinite(S.postCut.from)))S.postCut=null; /* 12-16: absent in old saves -> rule unchanged */
  if(S.aqLv!=null){ if(typeof S.aqLv!=='object'||Array.isArray(S.aqLv))delete S.aqLv; else for(const k in S.aqLv){ const v=S.aqLv[k]; if(!Number.isFinite(+k)||!Number.isFinite(v))delete S.aqLv[k]; else if(v!==clamp(Math.round(v),-2,2))S.aqLv[k]=clamp(Math.round(v),-2,2); } }
  if(S.aqHold!=null&&!Number.isFinite(S.aqHold))delete S.aqHold;
  S.v=1; }
/* --- people --- */
function kpaCareer(p){ let g=0, war=0; const tids=new Set(); for(const h of p.hist||[]){ if(h.src==='import'||h.y2||h.lvl!=='1군')continue; g+=h.g||0; if(h.t!=null)tids.add(h.t); try{ war+=warOf(h,p)||0; }catch(e){} } return {g,war,tids}; }
function kpaStature(p){ if(!p)return 0; const c=kpaCareer(p); return Math.round((ovr(p)*.6+Math.min(p.svc||0,16)*1.5+clamp(c.war,0,60)*.35+Math.min(c.g,1800)/120)*10)/10; }
const kpaElig=p=>!!p&&p.retY==null&&!p.foreign;
const kpaActive=p=>!!p&&p.retY==null&&p.team!=null&&!p.foreign&&!p.ys&&!(typeof milServing==='function'&&milServing(p));
function kpaPickRep(tid){ const L=domestic(tid).filter(p=>kpaActive(p)&&p.age>=29).map(p=>({p,s:kpaStature(p)})).sort((a,b)=>b.s-a.s||a.p.id-b.p.id).slice(0,3);
  if(!L.length){ const o=domestic(tid).filter(kpaActive).sort((a,b)=>b.age-a.age||a.id-b.id)[0]; return o?o.id:null; }
  return L[Math.floor(kpaU('rep',tid,G.year)*L.length)%L.length].p.id; }
function kpaRepsCheck(S,force){ for(const t of G.teams){ const id=S.reps[t.id], p=id!=null?G.players[id]:null; if(force||!p||!kpaActive(p)||p.team!==t.id){ const n=kpaPickRep(t.id); if(n!=null)S.reps[t.id]=n; else delete S.reps[t.id]; } } }
function kpaMkSG(S,why){ const nm=withRng(rngHash('kpaSG',G.year,G.day,why||''),()=>genName()); S.sg={name:nm,age:44+Math.floor(kpaU('sgAge',G.day,nm)*16),car:KPA_SG_CAR[Math.floor(kpaU('sgCar',G.day,nm)*KPA_SG_CAR.length)%KPA_SG_CAR.length],since:G.year}; return S.sg; }
const kpaStOf=pid=>{ const u=kpaU('st',pid); return u<.34?'hard':u<.67?'talk':'welfare'; };
function kpaPresP(){ const S=G.kpa, P=S&&S.pres; return P&&P.pid!=null?G.players[P.pid]:null; }
/* QC 12-18: the sitting president's club today (P.tid stays the club at election time, kept for the records); null = unsigned */
function kpaPresTid(P){ const p=P&&P.pid!=null?G.players[P.pid]:null; return p?p.team??null:P?P.tid??null:null; }
/* --- state --- */
function kpaInit(){ if(kpaOn()){ kpaMigrate(); return G.kpa; }
  const S=G.kpa={v:1,reps:{},rel:{},mood:{},minAdd:{},fails:{},sp:{},cd:{},seen:{},log:[],deals:[],els:[],agenda:[],fund:{bal:3000,hist:[]},el:null,pres:null,sg:null,faCut:null,capPush:null,y0:G.year,d0:G.day};
  kpaRepsCheck(S,true); kpaMkSG(S,'init');
  const C=kpaCands(null,false); const w=C.slice().sort((a,b)=>b.s-a.s)[0];
  if(w){ const ey=G.day>KD(11,20)?G.year+1:G.year+(G.year%2); S.pres={pid:w.pid,name:w.name,tid:w.tid,st:kpaStOf(w.pid),since:G.year,until:Math.max(ey,G.year),terms:1}; }
  for(const p of Object.values(G.players))if(p&&p.team!=null&&p.susp>G.day)S.sp[p.id]=p.susp; /* baseline: no statements on old cases */
  kpaAgendaSet(S); return S; }
function kpaRel(tid){ const S=G.kpa; const v=S&&S.rel&&S.rel[tid]; return Number.isFinite(v)?v:50; }
function kpaRelAdd(tid,d){ const S=kpaInit(); S.rel[tid]=clamp(Math.round(kpaRel(tid)+d),0,100); }
const kpaRelWord=v=>v>=65?'우호적':v>=45?'무난함':v>=30?'긴장':'대립';
function kpaLog(k,t,tid){
  const S=kpaInit(), entry={d:G.day,y:G.year,k,t,tid:tid??null};
  S.log.unshift(entry); if(S.log.length>40)S.log.length=40;
  if(tid!=null&&['salary','workload','wave','imp'].includes(k))(S.concern??={})[tid]=entry;
}
/* morale: bounded per club per season */
function kpaMood(tid,d,reason='선수협 성명'){ if(!d||!team(tid))return 0; const S=kpaInit(); const M=S.mood[tid]&&S.mood[tid].y===G.year?S.mood[tid]:(S.mood[tid]={y:G.year,p:0,n:0});
  const x=d>0?Math.min(d,KPA_POS_CAP-M.p):-Math.min(-d,M.n-KPA_NEG_CAP); if(!x)return 0; if(x>0)M.p+=x; else M.n+=x;
  for(const p of domestic(tid)){ const m0=p.mor??60; p.mor=clamp(m0+x,0,100); try{ morLog(p,'ev',p.mor-m0,reason); }catch(e){} } return x; }
/* --- elections --- */
function kpaElectionScore(p){
  const leadership=(p.pers?.pro??10)*.65+(p.pers?.loy??10)*.25+(p.lead?.cha??10)*.3;
  return kpaStature(p)+Math.min(30,p.pop??starPower(p))*.20+leadership+(team(p.team)?.cap===p.id?3:0);
}
function kpaCands(excl,member=true){ const L=[]; for(const t of G.teams)for(const p of domestic(t.id)){ if(!kpaActive(p)||p.age<30||(p.svc||0)<8||p.id===excl)continue; L.push({pid:p.id,name:p.name,tid:t.id,age:p.age,s:member?kpaElectionScore(p):kpaStature(p)}); }
  return L.sort((a,b)=>b.s-a.s||a.pid-b.pid).slice(0,8); }
function kpaElCall(by){ const S=kpaInit(); if(S.el)return S.el; const P=S.pres, inc=by==='reg'&&P&&(P.terms||1)<2&&kpaActive(kpaPresP())?P.pid:null;
  const pool=kpaCands(by==='scandal'&&P&&P.prev?P.prev.pid:null); /* the resigned president cannot run */ const n=kpaU('elN',G.year,G.day)<.45?3:2;
  const pick=pool.filter(c=>c.pid!==inc).map(c=>({c,k:c.s+kpaU('elPick',G.year,G.day,c.pid)*6})).sort((a,b)=>b.k-a.k).map(x=>x.c);
  const C=[]; if(inc!=null&&kpaU('inc',G.year,inc)<.55){ const p=G.players[inc]; C.push({pid:inc,name:p.name,tid:p.team,age:p.age,s:kpaElectionScore(p),inc:true}); }
  for(const c of pick){ if(C.length>=n)break; C.push(c); } if(C.length<2&&pool.length>=2)for(const c of pool){ if(C.length>=2)break; if(!C.some(x=>x.pid===c.pid))C.push(c); }
  if(!C.length)return null; for(const c of C)c.st=kpaStOf(c.pid);
  S.el={y:G.year,by,day:by==='reg'?KD(12,1):G.day+14,c:C,member:true};
  const why=by==='reg'?`${P&&P.pid!=null?`${P.name} ${KPA.head}의 임기가 올해로 끝납니다. `:P?`${KPA.head} 자리가 비어 있습니다. `:''}12월 1일 정기총회에서 국내 현역 선수가 투표합니다.`:`${by==='scandal'?'회장 사퇴로':'회장 은퇴로'} 보궐선거를 엽니다. ${dmd(S.el.day)} 국내 현역 선수 투표로 남은 임기(${P?P.until:G.year+2}년 12월까지)를 맡을 회장을 뽑습니다.`;
  news('리그',`${KPA.s} ${by==='reg'?'차기 회장':'보궐선거'} 후보 ${C.length}명 확정`,`${why}\n${C.map(c=>`${c.name}(${tshort(c.tid)}, ${c.age}세, ${KPA_ST[c.st].l}${c.inc?', 현직':''})`).join(', ')}.`,0,{});
  return S.el; }
function kpaVotePref(rep,c,clubs,member){
  const r=G.players[rep]; if(!r)return -99;
  const rc=clubs.get(rep), cc=clubs.get(c.pid);
  let x=c.s/10+(c.tid===r.team?1.2:0)+(cc.has(r.team)?.5:0)+([...rc].some(t=>cc.has(t))?.3:0)+(c.inc?.3:0);
  const noise=member?withRng(rngHash('kpa-member-ballot',G.year,rep,c.pid),()=>R()):kpaU('vote',G.year,rep,c.pid);
  return x+(noise-.5)*1.2; }
function kpaElect(){ const S=kpaInit(), E=S.el; if(!E)return null; kpaRepsCheck(S,false);
  /* QC 12-18: candidates must still be active members on voting day, like the voters (an unsigned, retired, development-list or serving player withdraws) */
  const C=E.c.filter(c=>kpaActive(G.players[c.pid])), out=E.c.filter(c=>!C.includes(c));
  const outTxt=out.length?`${out.map(c=>`${c.name}(${kpaOutWhy(G.players[c.pid])})`).join(', ')} 후보는 투표일에 현역 자격을 잃어 사퇴했습니다.`:'';
  if(out.length){ news('리그',`${KPA.s} ${E.by==='reg'?'회장 선거':'보궐선거'} 후보 ${out.map(c=>c.name).join('·')} 사퇴`,outTxt,0,{}); kpaLog('el',`${out.map(c=>c.name).join('·')} ${KPA.head} 후보 사퇴(현역 자격 상실)`,null); }
  const reps=G.teams.map(t=>S.reps[t.id]).filter(id=>id!=null);
  const voters=E.member?Object.values(G.players).filter(kpaActive).map(p=>p.id):reps;
  if(!C.length||!voters.length){ if(out.length){ const rec={y:G.year,d:G.day,by:E.by,c:E.c.map(c=>({pid:c.pid,name:c.name,tid:c.tid,st:c.st,inc:!!c.inc,...(out.includes(c)?{out:true}:{})})),rounds:[],win:null,n:voters.length,...(E.member?{member:true}:{})}; S.els.unshift(rec); if(S.els.length>10)S.els.length=10; }
    S.el=null; if(S.pres&&!S.pres.acting&&S.pres.until<=G.year)S.pres.until=G.year+1; return null; }
  const voterLabel=E.member?'국내 현역 선수':'선수 대표', half=Math.floor(voters.length/2)+1;
  const clubs=new Map([...new Set([...voters,...C.map(c=>c.pid)])].map(id=>[id,new Set(
    (G.players[id]?.hist||[]).filter(h=>h.t!=null&&h.src!=='import'&&!h.y2&&h.lvl==='1군').map(h=>h.t))]));
  const run=set=>{ const v={}, cn=Object.fromEntries(set.map(c=>[c.pid,0]));
    for(const r of voters){
      const ballot=set.map(c=>({c,score:kpaVotePref(r,c,clubs,E.member)}));
      ballot.sort((a,b)=>b.score-a.score||b.c.s-a.c.s||a.c.pid-b.c.pid);
      const vote=ballot[0].c.pid;
      v[r]=vote; cn[vote]++;
    }
    return {v,cn}; };
  const rounds=[]; let set=C, R1=run(set); rounds.push({l:'1차',cn:R1.cn}); let lead=set.slice().sort((a,b)=>R1.cn[b.pid]-R1.cn[a.pid]||b.s-a.s)[0], fin=R1;
  if(R1.cn[lead.pid]<half&&set.length>2){ set=set.slice().sort((a,b)=>R1.cn[b.pid]-R1.cn[a.pid]||b.s-a.s).slice(0,2); fin=run(set); rounds.push({l:'결선',cn:fin.cn}); lead=set.slice().sort((a,b)=>fin.cn[b.pid]-fin.cn[a.pid]||b.s-a.s)[0]; }
  const P=S.pres, regular=E.by==='reg', same=P&&P.pid===lead.pid&&!P.acting;
  const until=regular?G.year+2:(P?P.until:G.year+2);
  const former=P?.acting?P.prev:P;
  if(former&&former.pid!=null&&(!same||P.acting)){
    const H=S.presHist??=[];
    H.unshift({pid:former.pid,name:former.name,tid:former.tid,since:former.since??P.since,until:G.year});
    if(H.length>20)H.length=20;
  }
  S.pres={pid:lead.pid,name:lead.name,tid:G.players[lead.pid].team??lead.tid,st:lead.st,since:G.year,until:Math.max(until,G.year),terms:same?(P.terms||1)+1:1};
  if(!same&&(E.by!=='reg'||kpaU('sgKeep',G.year,lead.pid)>=.4))kpaMkSG(S,'el'+lead.pid);
  const rec={y:G.year,d:G.day,by:E.by,c:E.c.map(c=>({pid:c.pid,name:c.name,tid:c.tid,st:c.st,inc:!!c.inc,...(out.includes(c)?{out:true}:{})})),rounds,win:lead.pid,votes:Object.fromEntries(reps.filter(id=>fin.v[id]!=null).map(id=>[id,fin.v[id]])),n:voters.length,...(E.member?{member:true}:{})}; S.els.unshift(rec); if(S.els.length>10)S.els.length=10; S.el=null;
  const r1=C.map(c=>`${c.name} ${rounds[0].cn[c.pid]??0}표`).join(', ');
  news('리그',`${KPA.s} ${regular?'새 회장':'보궐선거'}: ${lead.name}(${tshort(S.pres.tid)}) ${same?'연임':'당선'}`,`${voterLabel} ${voters.length}명이 투표했습니다. 1차 ${r1}.${rounds.length>1?` 과반이 없어 결선을 치렀고 ${lead.name} ${fin.cn[lead.pid]}표.`:''} 임기는 ${S.pres.until}년 12월까지이고, ${KPA_ST[lead.st].l}로 분류됩니다.${outTxt?` ${outTxt}`:''} 사무총장은 ${S.sg.name}(${S.sg.car}).`,0,{tid:S.pres.tid,ref:lead.pid});
  if(!G.unemp){ const myRep=S.reps[G.user], mv=myRep!=null?fin.v[myRep]:null, mc=mv!=null?E.c.find(c=>c.pid===mv):null;
    mail(KPA.name,`${KPA.s} ${KPA.head} ${regular?'선거':'보궐선거'} 결과`,`${lead.name}(${tshort(S.pres.tid)})이(가) ${KPA.head}에 ${same?'연임':'당선'}됐습니다(${KPA_ST[lead.st].l}). ${KPA_ST[lead.st].d}\n1차 투표: ${r1}.${outTxt?` ${outTxt}`:''}\n${mc?`우리 구단 선수 대표 ${G.players[myRep].name}은(는) ${mc.name}에게 표를 던졌습니다.`:''}${S.pres.tid===G.user?'\n우리 구단 선수가 회장이 되어 협회와 대화 창구가 넓어집니다.':''}`,{kind:'리그'}); }
  if(S.pres.tid!=null&&team(S.pres.tid))kpaRelAdd(S.pres.tid,2);
  kpaAgendaSet(S); kpaLog('el',`${lead.name} ${KPA.head} ${same?'연임':'당선'}`,S.pres.tid); return rec; }
/* QC 12-18: regular call. A vacant post (no president, or an acting chair with nobody) re-reads the pool; no eligible player -> stays vacant, announced */
function kpaRegCall(S){ const vac=!S.pres||S.pres.pid==null; const E=kpaElCall('reg'); if(E||!vac)return E;
  news('리그',`${KPA.s} ${KPA.head} 공석 유지`,`${KPA.head} 후보 자격(국내 현역 30세 이상, 서비스 8년 이상)을 갖춘 선수가 없어 올해 정기 선거를 열지 못했습니다. 자리는 비워 두고 내년 11월 20일 다시 후보를 찾습니다.`,0,{});
  kpaLog('el',`${KPA.head} 후보 자격자 없음 · 공석 유지`,null); return null; }
function kpaOutWhy(p){ return !p||p.retY!=null?'은퇴':p.team==null?'무소속':p.ys?'육성선수':(typeof milServing==='function'&&milServing(p))?'군 복무':'자격 상실'; }
/* vacancy: retirement, leaving the league, or a scandal -> acting rep and by-election */
function kpaVacate(why){ const S=kpaInit(), P=S.pres; if(!P||P.acting||S.el)return; const old=P.name, otid=P.tid;
  const reps=G.teams.map(t=>S.reps[t.id]).filter(id=>id!=null&&id!==P.pid).map(id=>G.players[id]).filter(Boolean).sort((a,b)=>kpaStature(b)-kpaStature(a)||a.id-b.id); const a=reps[0];
  S.pres=Object.assign({},P,{acting:true,pid:a?a.id:null,name:a?a.name:'-',tid:a?a.team:null,prev:{pid:P.pid,name:old,tid:otid,why}});
  if(why==='scandal'){ const sg=S.sg&&S.sg.name; const pp=G.players[P.pid]; if(pp){ const m0=pp.mor??60; pp.mor=clamp(m0-5,0,100); try{ morLog(pp,'ev',pp.mor-m0,'선수협 회장 사퇴'); }catch(e){} }
    news('리그',`${KPA.s} ${old} ${KPA.head}, 활동비 논란 끝에 사퇴`,`이사회 승인 없이 ${KPA.head} 활동비를 올리고 일부를 현금으로 받았다는 사실이 알려지며 선수들 사이에서 비판이 커졌습니다. ${old}(${tshort(otid)})은(는) "선수들에게 실망을 드려 죄송하다"며 물러났습니다.${sg?` ${sg} 사무총장도 책임을 지고 사의를 밝혔습니다.`:''} 직무는 ${a?a.name:'선수 대표'}가 대행합니다.`,0,{tid:otid,ref:P.pid});
    S.sg=null; S.fund.bal=Math.max(0,S.fund.bal-20); kpaLog('scandal',`${old} ${KPA.head} 활동비 논란 사퇴`,otid);
    if(!G.unemp)mail(KPA.name,`${KPA.s} ${KPA.head} 사퇴`,`${old} ${KPA.head}이(가) 활동비 집행 논란으로 물러났습니다. ${dmd(G.day+14)} 보궐선거까지 ${a?a.name:'선수 대표'}가 직무를 대행합니다.${otid===G.user?' 우리 구단 선수 일이라 선수단 분위기를 살펴볼 필요가 있습니다.':''}`,{kind:'리그'}); }
  else { news('리그',`${KPA.s} ${old} ${KPA.head} 은퇴로 자리 비어`,`${old}이(가) 현역에서 물러나 ${KPA.head} 자리가 비었습니다. ${a?a.name:'선수 대표'}가 직무를 대행하고 보궐선거를 치릅니다.`,0,{tid:otid}); kpaLog('vac',`${old} ${KPA.head} 은퇴로 사임`,otid); }
  kpaElCall(why==='scandal'?'scandal':'retire'); if(!S.sg)kpaMkSG(S,'vac'); }
function kpaVacCheck(){ const S=G.kpa, P=S&&S.pres; if(!P||P.acting||S.el)return; const p=G.players[P.pid]; if(!p||p.retY!=null||(p.team==null&&period()==='season'&&G.day>G.cal.open+30))kpaVacate('retire'); /* an unsigned FA in winter keeps the post */ }
function kpaScandalCheck(){ const S=G.kpa, P=S&&S.pres; if(!P||P.acting||S.el)return; const d=KD(4,1)+Math.floor(kpaU('scDay',G.year)*170); if(G.day!==d)return; if(kpaU('scan',G.year,P.pid)<KPA_SCAN)kpaVacate('scandal'); }
/* --- agenda and talks with the league --- */
function kpaAgendaSet(S){ const P=S.pres, st=P?P.st:'talk', minTot=kpaMinAdd(9999), lastMin=Math.max(-1,...Object.keys(S.minAdd).map(Number));
  const L=[]; const push=(k,v)=>L.push({k,v:v+kpaU('ag',G.year,k,P?P.pid:0)*.3});
  if(minTot<KPA_MIN_MAX&&lastMin<=G.year-1)push('minSal',st==='welfare'?1.3:1);
  if(!S.faCut)push('fa',st==='hard'?1.2:.8);
  if(!S.postCut)push('post',st==='hard'?1:.7);
  { const lv=kpaAqLvAt(S,9999); if(lv>-2)push('aq',(st==='hard'?.8:.6)+(lv>0?KPA_AQ_RAISE:0)); }
  push('rest',st==='talk'?.9:.6); push('clock',.45);
  try{ if(lgRuleOf(G.year).zone!==0||(G.lgr&&G.lgr.hist||[]).some(h=>h.y>=G.year-1))push('abs',.7); }catch(e){}
  try{ if(G.year+1>2028)push('cap',st==='hard'?.85:.55); }catch(e){}
  S.agenda=L.sort((a,b)=>b.v-a.v).slice(0,3).map(x=>({k:x.k,y:G.year})); }
function kpaNegP(S,k){ const P=S.pres, pp=kpaPresP(), A=KPA_AG[k]; if(!A||!P)return 0; let p=A.p+(KPA_ST[P.st]?KPA_ST[P.st].neg:0)+(P.acting?-.06:0)+clamp((kpaStature(pp)-40)/400,0,.06)+.05*(S.fails[k]||0);
  try{ const H=G.assoc&&G.assoc.head; if(H&&(k==='minSal'||k==='fa'||k==='post'))p+=H.stance==='tight'?-.06:H.stance==='grow'?.04:0; }catch(e){}
  if(k==='fa'||k==='post'){ if((S.fails[k]||0)<2)return 0; p=Math.min(p,k==='post'?.2:.22); } /* clubs (council, board) oppose a shorter posting line harder than the FA cut */
  if(k==='aq'){ if(kpaAqLvAt(S,9999)<=-2)return 0; p=Math.min(p,.4); } return clamp(p,0,.55); }
/* 12-16 the clubs' side of the Asia quota: they want it bigger. Grows with each freeze in a row; the league president's stance tilts it */
function kpaAqClubP(S){ if(kpaAqLvAt(S,9999)>=2)return 0; let p=KPA_AQ_CLUB+.04*Math.min(4,S.aqHold||0);
  try{ const H=G.assoc&&G.assoc.head; if(H)p+=H.stance==='grow'?.04:H.stance==='tight'?-.03:0; }catch(e){} return clamp(p,0,.35); }
/* one Asia-quota round: u < KPA odds -> one step down; u >= 1 - club odds -> one step up; else freeze. kpaAsk=false: raised by the clubs */
function kpaAqTalk(S,kpaAsk){ const lv=kpaAqLvAt(S,9999), pK=kpaAsk?kpaNegP(S,'aq'):0, pC=kpaAqClubP(S), u=kpaU('neg',G.year,'aq'), sy=G.year+2;
  let ok, nl=lv, t;
  if(u<pK){ nl=lv-1; ok=true; S.fails.aq=0; S.aqHold=0; }
  else if(u>=1-pC){ nl=lv+1; ok=false; S.fails.aq=(S.fails.aq||0)+(kpaAsk?1:0); S.aqHold=0; }
  else { ok=null; S.aqHold=(S.aqHold||0)+1; }
  if(nl!==lv){ (S.aqLv??={})[sy]=nl; t=`아시아 쿼터 ${nl<lv?'축소':'확대'}${nl<lv?' 합의':`(${kpaAsk?'선수협 반대에도 ':''}구단 측 요구 반영)`}: ${sy}시즌부터 ${kpaAqTxt(nl,sy)}(지금 ${kpaAqTxt(kpaAqLvAt(S,kpaAqSeason()))}).`; }
  else t=`아시아 쿼터: ${kpaAsk?'선수협의 축소 요구와 구단 측의 확대 요구가 맞서':'구단 측이 확대를 요구했지만 선수협이 반대해'} 현행(${kpaAqTxt(lv)})대로 동결했습니다.`; /* lv: the newest agreed level, incl. one not yet in force */
  return {k:'aq',ok,t,p:Math.round(pK*100),pc:Math.round(pC*100),lv:nl,club:!kpaAsk,...(nl!==lv?{chg:`아시아 쿼터 ${nl<lv?'축소':'확대'}(${sy}시즌부터 ${kpaAqTxt(nl)})`}:{})}; } /* chg (QC 12-18): the league rule changed, agreed or not */

function kpaTalks(){ const S=kpaInit(); if(S.cd.talks===G.year)return; S.cd.talks=G.year; if(!S.agenda.length)kpaAgendaSet(S);
  const out=[]; for(const a of S.agenda){ const k=a.k; if(k==='cap'){ out.push({k,ok:null,t:'경쟁균형세 상한: 실행위원회 결과를 지켜보기로 했습니다.'}); continue; }
    if(k==='aq'){ out.push(kpaAqTalk(S,true)); continue; }
    const p=kpaNegP(S,k), ok=kpaU('neg',G.year,k)<p; let t='';
    if(ok){ S.fails[k]=0;
      if(k==='minSal'){ const add=Math.min(KPA_MIN_STEP,KPA_MIN_MAX-kpaMinAdd(9999)); S.minAdd[G.year+2]=add; t=`최저 연봉 인상 합의: ${G.year+2}시즌부터 ${money(minSalOf(G.year+2))}(${money(add)} 인상).`; }
      else if(k==='fa'){ S.faCut={from:G.year+2,y:G.year}; t=`FA 취득 연한 1년 단축 합의: ${G.year+2}시즌을 마친 뒤부터 고졸 ${FA_SVC-1}시즌·대졸 6시즌.`; }
      else if(k==='post'){ S.postCut={from:G.year+2,y:G.year}; t=`포스팅 자격 1년 단축 합의: ${G.year+2}시즌을 마친 뒤 겨울부터 서비스 ${POST_SVC-1}년이면 포스팅을 신청할 수 있습니다.`; }
      else if(k==='rest')t='휴식일·이동일 보장 합의: 연전 뒤 이동일 경기 편성을 줄이도록 일정 원칙에 넣기로 했습니다.';
      else if(k==='abs')t='ABS 존 운영 협의체에 선수 대표가 참여하기로 했습니다.';
      else if(k==='clock')t='피치 클락 위반 제재 기준을 선수협과 함께 다시 보기로 했습니다.'; }
    else { S.fails[k]=(S.fails[k]||0)+1; t=`${KPA_AG[k].l}: 협회와 이견이 커 다음 협상으로 넘겼습니다.`; }
    out.push({k,ok,t,p:Math.round(p*100)}); }
  if(!S.agenda.some(a=>a.k==='aq')&&kpaAqClubP(S)>0&&kpaU('aqRaise',G.year)<KPA_AQ_CLUB)out.push(kpaAqTalk(S,false)); /* 12-16: the clubs raise the Asia quota themselves */
  S.deals.unshift({y:G.year,r:out,pres:S.pres&&S.pres.name}); if(S.deals.length>30)S.deals.length=30;
  const won=out.filter(x=>x.ok), lost=out.filter(x=>x.ok===false);
  /* QC 12-18: the headline separates "no KPA agreement" from a league rule that changed anyway (the clubs' Asia-quota push) */
  const forced=out.filter(x=>x.chg&&!x.ok), title=`${KPA.s}·리그 협회 간담회: ${won.length?`${won.map(x=>KPA_AG[x.k].l).join(', ')} 합의`:`${KPA.s} 합의 없음`}${forced.length?` · 리그 규정 변경: ${forced.map(x=>x.chg).join(', ')}`:won.length?'':', 규정 변경 없음'}`;
  news('리그',title,out.map(x=>x.t).join('\n'),0,{});
  if(!G.unemp)mail(KPA.name,`${KPA.s}·협회 간담회 결과`,`${S.pres?`${S.pres.name} ${KPA.head}${S.pres.acting?'(직무대행)':''}이(가) 협회와 만났습니다.`:''}\n${out.map(x=>'· '+x.t).join('\n')}${lost.length?'\n합의하지 못한 안건은 다음 겨울 다시 오릅니다(거듭될수록 협회 부담이 커집니다).':''}`,{kind:'리그'});
  kpaLog('talks',title,null); kpaAgendaSet(S); return out; }
/* cap campaign (Dec 4) and reaction (Dec 11): only when the council actually meets */
/* owner 12-17 (cafe 냐옹지마): when the clubs fall 1-2 short of the council quorum, the KPA presses for an extra council.
   Hash odds (no main RNG): shortfall, president's line, acting president, past cap failures, league president's stance. Same for every club. */
const KPA_CALL={g1:.45,g2:.2,hard:.1,welfare:-.03,acting:-.1,fail:.05,grow:.1,tight:-.12,lo:.05,hi:.7};
function kpaCapCallP(S,A,gap){ const P=S.pres, st=P?P.st:'talk', H=A&&A.head; let p=gap===1?KPA_CALL.g1:KPA_CALL.g2;
  p+=st==='hard'?KPA_CALL.hard:st==='welfare'?KPA_CALL.welfare:0; if(P&&P.acting)p+=KPA_CALL.acting; p+=KPA_CALL.fail*Math.min(2,S.fails.cap||0);
  if(H)p+=H.stance==='grow'?KPA_CALL.grow:H.stance==='tight'?KPA_CALL.tight:0; return clamp(p,KPA_CALL.lo,KPA_CALL.hi); }
function kpaCapCall(S,A,y){ const C=A&&A.cur; if(!C||C.y!==y||C.on||C.kpaAsk)return; if(!S.agenda.some(a=>a.k==='cap'))return;
  const n=(C.near||[]).length, gap=CMT_N-n; if(gap<1||gap>2)return;
  const p=kpaCapCallP(S,A,gap), ok=kpaU('capCall',y)<p; C.kpaAsk=ok?2:1;
  if(ok){ C.on=true; C.kpa=1;
    news('리그',`${ASSOC.s}, 선수협 요구로 실행위원회 임시 소집`,`상한 90% 이상 구단은 ${n}곳으로 소집 요건(${CMT_N}곳)에 못 미쳤지만, ${KPA.s}의 거듭된 요구에 ${ASSOC.s}가 12월 10일 실행위원회를 열어 ${y}년 경쟁균형세 상한을 다루기로 했습니다.`,0,{});
    kpaLog('cap',`${y}년 상한 논의 임시 소집 요구 → 받아들여짐`,null); }
  else { news('리그',`${KPA.s} "상한 논의 열어 달라"… ${ASSOC.s}는 거절`,`${KPA.s}가 ${y}년 경쟁균형세 상한을 다룰 실행위원회 임시 소집을 요구했지만, ${ASSOC.s}는 "상한 90% 이상 구단이 ${n}곳으로 요건(${CMT_N}곳)에 못 미친다"며 받아들이지 않았습니다.`,0,{});
    kpaLog('cap',`${y}년 상한 논의 임시 소집 요구 → 거절`,null); } }
function kpaCapPush(){ const S=kpaInit(), A=G.assoc, y=G.year+1; try{ kpaCapCall(S,A,y); }catch(e){} if(!A||!A.cur||A.cur.y!==y||!A.cur.on||S.capPush===y)return; if(!S.agenda.some(a=>a.k==='cap'))return;
  S.capPush=y; news('리그',`${KPA.s} "${y}년 경쟁균형세 상한 올려야"`,`${KPA.s}가 12월 10일 실행위원회를 앞두고 성명을 냈습니다. "상한에 묶여 FA와 연봉 협상이 막히고 있다. 선수 몫을 키울 수 있게 상한을 인상해 달라." 단장들의 판단에 조금 영향을 줄 수 있습니다.`,0,{}); kpaLog('cap',`${y}년 상한 인상 요구 성명`,null); }
function kpaCapReact(){ const S=G.kpa, y=G.year+1; if(!S||S.capPush!==y||S.cd.capR===y)return; S.cd.capR=y; const c=G.capY&&G.capY[y]; if(!c)return; const up=c>capOf(G.year);
  news('리그',`${KPA.s}, ${y}년 상한 ${up?'인상 환영':'동결에 유감'}`,up?'선수협은 "선수들의 목소리가 반영됐다"고 밝혔습니다.':'선수협은 "구단 재정만 본 결정"이라며 다음 협상에서 다시 다루겠다고 밝혔습니다.',0,{}); if(!up)S.fails.cap=(S.fails.cap||0)+1; kpaLog('cap',`${y}년 상한 ${up?'인상 환영':'동결 유감'}`,null); }
function kpaAbsReact(){ const S=G.kpa, y=G.year+1; if(!S||S.cd.abs===y)return; let n=null; try{ n=G.lgr&&G.lgr.y&&G.lgr.y[y]; }catch(e){} if(!n)return; const cur=lgRuleOf(G.year); if(n.zone===cur.zone)return; S.cd.abs=y;
  const wide=n.zone>cur.zone; news('리그',`${KPA.s}, ABS 존 ${wide?'확대':'축소'}에 "선수 의견 들어야"`,wide?'타자들 사이에서 "높은 공 판정이 넓어지면 준비할 시간이 필요하다"는 목소리가 나옵니다. 선수협은 시범경기 기간 적응 기회를 요청했습니다.':'투수들 사이에서 "바깥쪽 공을 잃는다"는 걱정이 나옵니다. 선수협은 존 변경 전 선수 의견 수렴을 요청했습니다.',0,{}); kpaLog('abs',`ABS 존 ${wide?'확대':'축소'}에 의견`,null); }
/* --- statements --- */
function kpaHarsh(tid,k,o){ if(WORLD_BUILD>0||!kpaOn()||!team(tid))return; const S=G.kpa; o=o||{}; const key=k+':'+tid+':'+(o.pid??G.day); if(S.seen[key])return; S.seen[key]=G.day;
  const rel=kpaRel(tid), hit=rel<35?-2:-1; kpaRelAdd(tid,k==='imp'?-5:-6); const fx=kpaMood(tid,hit); const T=tshort(tid), p=o.pid!=null?G.players[o.pid]:null;
  const t=k==='imp'?`${T}, ${p?p.name:'복귀 선수'}에게 1년 연봉 일방 결정`:`${T}, 한 달 새 ${o.n}명 방출(베테랑 ${o.v}명)`;
  const b=k==='imp'?`${KPA.s}는 "해외에서 돌아온 선수의 보류권을 쥔 채 연봉을 구단이 정하는 것은 선수의 협상권을 빼앗는 일"이라며 ${T}에 재협상을 요구했습니다.`:`${KPA.s}는 "시즌 중이든 겨울이든 베테랑을 한꺼번에 내보내는 것은 선수 생계를 흔드는 일"이라며 ${T}에 방출 선수 지원 대책을 요구했습니다.`;
  kpaLog(k,t,tid);
  if(tid===ME()){ news('리그',`${KPA.s} 성명: ${t}`,b+(fx?' 선수단 분위기도 가라앉았습니다.':''),-1,{tid,ref:p?p.id:null}); mail(KPA.name,`${KPA.s}가 우리 구단을 비판했습니다`,`${b}\n선수협과의 관계: ${kpaRelWord(kpaRel(tid))}(${kpaRel(tid)}).${fx?` 국내 선수 기분 ${fx}.`:''}`,{kind:'리그'}); }
  else wire('선수협',`${KPA.s} 성명: ${t}`,{tid,ref:p?p.id:null}); }
function kpaRelWave(){ const S=G.kpa; const by={}; for(const p of Object.values(G.players)){ if(!p||p.relD==null||p.relT==null||p.relD<G.day-30||p.relD>G.day||p.foreign)continue; const b=by[p.relT]||(by[p.relT]={n:0,v:0}); b.n++; if(p.age>=31&&(p.svc||0)>=7)b.v++; }
  const ns=G.teams.map(t=>(by[t.id]||{n:0}).n).sort((a,b)=>a-b), med=ns[Math.floor(ns.length/2)]||0;
  for(const t of G.teams){ const b=by[t.id]; if(!b||b.n<Math.max(8,med*2)||b.v<3)continue; if(G.day-(S.cd['wave'+t.id]??-999)<120)continue; S.cd['wave'+t.id]=G.day; kpaHarsh(t.id,'wave',{n:b.n,v:b.v,pid:'w'+G.day}); } }
function kpaDiscScan(){ const S=G.kpa; let said=G.day-(S.cd.disc??-99)<7;
  for(const p of Object.values(G.players)){ if(!p||p.team==null){ continue; } const s=p.susp; if(!(s>G.day)){ if(S.sp[p.id]!=null)delete S.sp[p.id]; continue; } if(S.sp[p.id]===s)continue; S.sp[p.id]=s;
    const len=s-G.day; if(len<10||said||p.foreign)continue; said=true; S.cd.disc=G.day; const T=tshort(p.team), proc=len>=40&&kpaU('disc',p.id,s)<.35;
    const t=proc?`${p.name}(${T}) 징계에 "소명 기회 보장해야"`:`${p.name}(${T}) 징계 결과 존중, 재발 방지 교육 강화`;
    const b=proc?`${KPA.s}는 ${p.name}의 출장 정지(${len}일)가 확정되기 전에 선수가 충분히 소명하지 못했다며 상벌 절차의 공정성을 요구했습니다.`:`${KPA.s}는 ${p.name}의 출장 정지(${len}일)에 대해 "결과를 존중한다. 선수단 품위 교육과 상담 프로그램을 늘리겠다"고 밝혔습니다.`;
    kpaLog('disc',t,p.team); if(p.team===ME())news('리그',`${KPA.s}, ${t}`,b,0,{tid:p.team,ref:p.id}); else wire('선수협',`${KPA.s}, ${t}`,{tid:p.team,ref:p.id}); } }
/* Nov 15 agent exam; Nov 30 welfare fund and model club; Feb 1 reps and relation drift */
function kpaAgentExam(){ const S=G.kpa; if(S.cd.ag===G.year)return; S.cd.ag=G.year; const n=60+Math.floor(kpaU('agN',G.year)*80), ok=8+Math.floor(kpaU('agOk',G.year)*24);
  let act=0; try{ act=(G.agents||[]).length; }catch(e){}
  news('리그',`${KPA.s} 공인 선수대리인 시험, ${n}명 응시 ${ok}명 합격`,`${KPA.s}가 올해 선수대리인 자격시험 결과를 발표했습니다. 합격자는 윤리 교육을 마친 뒤 공인 대리인으로 등록됩니다.${act?` 지금 활동 중인 주요 대리인 ${act}명.`:''} 수수료는 계약금·연봉의 5% 이내 규정을 다시 안내했습니다.`,0,{}); kpaLog('agent',`선수대리인 시험 ${ok}명 합격`,null); }
function kpaFundYear(){ const S=G.kpa, F=S.fund; if(F.y===G.year)return; F.y=G.year; const st=S.pres?S.pres.st:'talk';
  const dom=G.teams.reduce((s,t)=>s+domestic(t.id).length,0), inc=1500+Math.round(dom*.3);
  const ret=(G.ob||[]).filter(o=>o&&o.retY===G.year).length, rel=Object.values(G.players).filter(p=>p&&p.team==null&&p.relD!=null&&dobj(p.relD).y===G.year&&p.age>=30&&!p.foreign).length, inj=Object.values(G.players).filter(p=>p&&p.team!=null&&(p.injOut||0)>=60).length;
  const k=st==='welfare'?1.3:1, out=Math.round((ret*10+rel*5+inj*5)*k);
  F.bal=Math.max(0,F.bal+inc-out); F.hist.unshift({y:G.year,inc,out,ret,rel,inj,bal:F.bal}); if(F.hist.length>12)F.hist.length=12;
  news('리그',`${KPA.s} 복지기금 ${money(out)} 집행`,`은퇴 선수 진로 지원 ${ret}명, 방출 베테랑 재취업 지원 ${rel}명, 장기 부상 선수 재활 지원 ${inj}명. 올해 적립 ${money(inc)}, 기금 잔액 ${money(F.bal)}.`,0,{});
  /* model club: highest relation among clubs without a harsh statement this year */
  const harsh=new Set(S.log.filter(r=>r.y===G.year&&['imp','wave','salary','workload'].includes(r.k)).map(r=>r.tid));
  const best=G.teams.filter(t=>!harsh.has(t.id)).sort((a,b)=>kpaRel(b.id)-kpaRel(a.id)||kpaU('model',G.year,a.id)-kpaU('model',G.year,b.id))[0];
  if(best&&kpaRel(best.id)>=55){ kpaRelAdd(best.id,2); const fx=kpaMood(best.id,1); kpaLog('model',`${tshort(best.id)} 선수 존중 모범 구단`,best.id);
    if(best.id===ME()){ news('리그',`${KPA.s}, ${tshort(best.id)}을(를) 선수 존중 모범 구단으로 꼽아`,`선수협은 "올해 선수와의 계약·방출 과정이 가장 투명했다"고 밝혔습니다.${fx?' 선수단 분위기가 조금 좋아졌습니다.':''}`,1,{tid:best.id}); }
    else wire('선수협',`${KPA.s}, ${tshort(best.id)} 선수 존중 모범 구단 선정`,{tid:best.id}); } }
function kpaSpring(){ const S=G.kpa; if(S.cd.spr===G.year)return; S.cd.spr=G.year; for(const t of G.teams){ const r=kpaRel(t.id); if(r!==50)S.rel[t.id]=Math.round(r+(50-r)/4); } kpaRepsCheck(S,true); if(!S.agenda.length)kpaAgendaSet(S); }
/* --- positions on other league votes (12-11, players-assoc stage 1): territory pick (10b_terr_pick) and expansion (89).
 Stance is pure (president style; expansion always yes: more roster jobs), so the ask text, the AI vote and the council agree.
 Every automatic club vote gets the same small nudge (terr: +-KPA_TERR_NUDGE on the lean; exp: +KPA_EXP_NUDGE on the yes chance).
 After the vote each club that sided with the KPA gets +1 relation, each club against it -1 (the user's own ballot counts the same).
 No RNG; no new save fields except cd keys. */
const KPA_TERR_NUDGE=.06, KPA_EXP_NUDGE=.03;
function kpaPos(k,kind){ if(WORLD_BUILD>0||!kpaOn())return 0; const P=G.kpa.pres; if(!P)return 0;
  if(k==='exp')return 1;
  if(k==='terr'){ const on=P.st==='welfare'?1:P.st==='hard'?-1:0; return kind==='off'?-on:on; } return 0; }
function kpaPosWhy(k,kind){ const s=kpaPos(k,kind);
  if(k==='exp')return '구단이 늘면 1군·퓨처스 자리가 늘어 선수 일자리가 커진다';
  if(!s)return '구단들이 합의할 문제라며 찬반을 밝히지 않았다';
  const rev=kind!=='off', pro=s>0; /* pro = for the proposal */
  return (rev===pro)?'고향 구단에서 뛰는 유망주가 늘고 1차 지명 계약금도 보장된다':'아마추어 선수가 갈 구단을 고를 기회가 줄고 연고 권역이 작은 구단 출신만 불리해진다'; }
const kpaPosWord=s=>s>0?'찬성':s<0?'반대':'중립';
function kpaTerrNudge(P){ return P?kpaPos('terr',P.kind)*KPA_TERR_NUDGE:0; }
function kpaExpNudge(){ return kpaPos('exp')*KPA_EXP_NUDGE; }
/* one line for the user's ballot (terrAsk / expAsk) */
function kpaAskLine(k,kind){ const s=kpaPos(k,kind); if(!kpaOn()||!G.kpa.pres)return ''; return `\n${KPA.s} 입장: ${kpaPosWord(s)}(${kpaPosWhy(k,kind)}).${s?' 선수협과 같은 쪽에 표를 던지면 관계가 조금 좋아지고, 반대쪽이면 조금 나빠집니다.':''}`; }
function kpaPosSay(day){ const S=G.kpa;
  const T=G.terrD, P=T&&T.prop; if(P&&P.y===G.year&&!P.done&&S.cd.terrSay!==G.year&&day>=KD(12,3)&&day<KD(12,10)){ S.cd.terrSay=G.year; const s=kpaPos('terr',P.kind), nm=`1차 지명 ${P.kind==='on'?'부활':'폐지'}`;
    news('리그',`${KPA.s}, ${nm} 안건에 ${s?`"${kpaPosWord(s)}"`:'"구단 합의 존중"'}`,`${S.pres.name} ${KPA.head}${S.pres.acting?'(직무대행)':''}: "${kpaPosWhy('terr',P.kind)}." 12월 10일 실행위원회 표결을 앞두고 낸 입장입니다.${s?' 단장들의 판단에 조금 영향을 줄 수 있습니다.':''}`,0,{});
    kpaLog('pos',`${nm} 안건 ${kpaPosWord(s)} 입장`,null); }
  const E=G.exp; let vd=null; try{ vd=E&&E.stage==='talk'&&typeof expVd==='function'?expVd(E):null; }catch(e){}
  if(vd!=null&&vd>day&&vd-day<=15&&S.cd.expSay!==E.city+vd){ S.cd.expSay=E.city+vd;
    news('리그',`${KPA.s}, ${E.city} 신생 구단 창단 "찬성"`,`${S.pres.name} ${KPA.head}: "${kpaPosWhy('exp')}." ${dmd(vd)} 구단 표결을 앞두고 창단을 지지했습니다. 구단들의 표심에 조금 영향을 줄 수 있습니다.`,0,{});
    kpaLog('pos',`${E.city} 창단안 찬성 입장`,null); } }
/* rows: [[tid, 1 yes | 0 no], ...] of clubs that voted (abstentions left out) */
function kpaAfterVote(k,rows,kind,nm){ if(WORLD_BUILD>0||!kpaOn())return; const s=kpaPos(k,kind); if(!s||!rows||!rows.length)return;
  const w=[],a=[]; for(const [tid,v] of rows){ if(!team(tid))continue; const with_=(v?1:-1)*s>0; kpaRelAdd(tid,with_?1:-1); (with_?w:a).push(tid); }
  kpaLog('vote',`${nm}: 선수협 입장(${kpaPosWord(s)})과 같은 구단 ${w.length} · 다른 구단 ${a.length}`,null);
  if(!G.unemp&&G.user!=null&&(w.includes(G.user)||a.includes(G.user))){ const mine=w.includes(G.user);
    mail(KPA.name,`${nm} 표결과 선수협`,`${KPA.s}는 ${kpaPosWord(s)} 입장이었습니다. 우리 구단은 ${mine?'같은 쪽':'다른 쪽'}에 표를 던져 선수협과의 관계가 ${mine?'조금 좋아졌습니다':'조금 나빠졌습니다'}: ${kpaRelWord(kpaRel(G.user))}(${kpaRel(G.user)}).`,{kind:'리그'}); } }
/* daily hook (07_daily) */
function kpaDaily(day){ if(WORLD_BUILD>0||typeof G==='undefined'||!G||!G.teams||!G.cal)return; day=day??G.day;
  withRng(rngHash('kpaDay',G.year,day),()=>{ const fresh=!kpaOn(); const S=kpaInit(); if(fresh)return; /* first day: state and baseline only */
    try{ kpaVacCheck(); }catch(e){} try{ kpaScandalCheck(); }catch(e){}
    if(S.el&&day>=S.el.day)try{ kpaElect(); }catch(e){ S.el=null; }
    try{ kpaDiscScan(); }catch(e){}
    if(day%7===0){ try{ kpaRepsCheck(S,false); }catch(e){} try{ kpaRelWave(); }catch(e){} }
    if(day===KD(2,1))try{ kpaSpring(); }catch(e){}
    if(day===KD(7,1)||day===KD(11,25))try{ kpaClubMeetings(day,day===KD(7,1)?'summer':'winter'); }catch(e){}
    if(day===KD(11,15))try{ kpaAgentExam(); }catch(e){}
    if(day===KD(11,20)&&!S.el&&(!S.pres||S.pres.pid==null||S.pres.until<=G.year))try{ kpaRegCall(S); }catch(e){} /* QC 12-18: a vacant post looks for candidates again every Nov 20 */
    if(day===KD(11,30))try{ kpaFundYear(); }catch(e){}
    if(day===KD(12,4))try{ kpaCapPush(); }catch(e){}
    if(day===KD(12,11))try{ kpaCapReact(); }catch(e){}
    if(day===KD(12,19))try{ kpaAbsReact(); }catch(e){}
    if(day===KD(12,20))try{ kpaTalks(); }catch(e){}
    try{ kpaPosSay(day); }catch(e){}
    for(const k in S.seen)if(G.day-S.seen[k]>400)delete S.seen[k]; }); }
