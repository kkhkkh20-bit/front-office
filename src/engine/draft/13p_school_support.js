/* Local baseball partnerships. Amounts are millions in the club ledger.
   A school can host each activity once per calendar year. No signing priority.
   The annual regional budget estimates external support for travel and equipment,
   separate from the director's actual operating account and monthly expenses. */
const AM_SUPPORT={
  grant:{n:'운영비 지원',cost:20,limit:2,from:3},
  mentor:{n:'선배와 훈련',cost:5,limit:2,from:9}
};
const amLocalOn=()=>!WORLD_BUILD&&!HSD_REPLAY&&amOn()&&!!G.amU;
const amLocalSchool=n=>G.schools?.[n]||colProg(n);
// November expansion clubs join the school network in their first playing
// year. Population markets include cities outside the historical scout map.
// Only a known city has a home area. Never use the default of amCityArea for
// an unrecognized city from an edited or imported save.
function amLocalArea(tid,y=G.year){
  const t=team(tid);
  if(!t||t.born>y)return null;
  const k=teamArea(tid);
  return k?areaDef(k):POP_CITY.some(([city])=>city===clubHomeCity(t))?areaDef(amCityArea(clubHomeCity(t))):null;
}
const amLocalPrograms=()=>[...Object.values(G.schools||{}),...Object.values(colSt()?.P||{})];
const amSupportOf=(s,y=G.year)=>s?.local?.y===y?s.local:s?.localPast?.find(x=>x.y===y)||null;
function amSupportBook(s){
  if(s.local?.y===G.year)return s.local;
  if(s.local?.grant||s.local?.mentor||s.local?.debuts?.length||s.local?.gear||s.local?.contract||s.local?.alumni?.amt){
    // Three previous seasons cover the whole playing career of a current senior.
    s.localPast=[s.local,...(s.localPast||[])].filter(x=>x.y>=G.year-3).slice(0,3);
  }
  return s.local={y:G.year};
}
const amSchoolLv=s=>s.lv??G.amCol?.[s.n]?.lv??50;
/* Each school has one home partner. The three broad scout assignments are
   never funding districts. A city split refines the local area only and
   cannot confer the historical draft rights of a team in another area.
   Selection is stable across budgets, relationships, seasons and load. */
function amAnnualPartner(s){
  const x=amSupportOf(s);
  return x?.grant?.tid??x?.mentor?.tid??x?.asks?.grant?.[0]??x?.asks?.mentor?.[0]??null;
}
function amHomeClub(s){
  if(!s?.n||!areaDef(s.area))return null;
  // A partner leaving the area cannot authorize a second club this year.
  // Retain past payments, including a refusal on the other support activity.
  const prior=amAnnualPartner(s);
  if(prior!=null)return amLocalArea(prior)?.k===s.area?team(prior):null;
  const local=(G.teams||[]).filter(t=>amLocalArea(t.id)?.k===s.area);
  const city=local.filter(t=>s.n.startsWith(clubHomeCity(t)));
  const eligible=city.length?city:local.filter(t=>!TERR_SPLIT[s.area]||!terrBaseCity(t)||terrHasAt(t.id,s.area,s.n));
  if(eligible.length<2)return eligible[0]||null;
  // In Gyeonggi the northern and western schools partner with Goyang.
  if(s.area==='인천·경기'){
    const site=terrCityOf(s.area,s.n)==='인천'?'인천':/^(고양|파주|율곡고|의정부|김포|남양주|부천|단국대)/.test(s.n)?'고양':'수원';
    const host=eligible.find(t=>clubHomeCity(t)===site);
    if(host)return host;
  }
  return eligible.sort((a,b)=>hsqU('schoolPartner',s.n,a.id)-hsqU('schoolPartner',s.n,b.id)||a.id-b.id)[0];
}
const amLocalReach=(s,tid)=>tid!=null&&amHomeClub(s)?.id===tid;
function amLocalCount(tid,key,y=G.year){
  return amLocalPrograms().filter(s=>amSupportOf(s,y)?.[key]?.tid===tid).length;
}
/* No fictional alumni: use an active domestic player with this school in his
   recorded path, or send a veteran of the local club. */
function amMentors(s,tid,players=Object.values(G.players||{})){
  const used=new Set(amLocalPrograms().map(p=>amSupportOf(p)?.mentor?.id));
  const list=[];
  for(const p of players){
    if(p.team!==tid||p.prospect||p.retired||p.foreign||p.joinY>G.year||milServing(p)||!healthyAt(p)||p.ntAway>G.day&&p.ntFrom<=G.day||used.has(p.id))continue;
    const alum=(p.home0?p.home0.s:p.school)===s.n||p.hs4School===s.n;
    if(!alum&&p.age<27)continue;
    const score=(alum?100:0)+Math.min(36,p.age||0);
    list.push({id:p.id,nm:p.name,alum:+alum,score,isP:!!p.isP,star:schTieStarAw(p,3)>0});
  }
  return list.sort((a,b)=>b.score-a.score||a.id-b.id);
}
function amMentor(s,tid,players,pid){
  const list=amMentors(s,tid,players);
  return pid==null?list[0]||null:list.find(x=>String(x.id)===String(pid))||null;
}
function amSupportWhy(n,key,tid=ME(),pid){
  const s=amLocalSchool(n), k=AM_SUPPORT[key], t=team(tid);
  if(!amLocalOn()||!s||!Object.hasOwn(AM_SUPPORT,key))return '지원할 수 있는 야구부가 아닙니다.';
  if(!t||tid<0)return '프로 구단을 맡고 있을 때 지원할 수 있습니다.';
  if(!amLocalReach(s,tid))return '이 학교의 연고 협력 구단만 지원할 수 있습니다.';
  if(dobj(G.day).m<k.from)return k.from+'월부터 12월까지 신청합니다.';
  if(amSupportOf(s)?.[key])return '이 학교는 올해 이미 '+k.n+'에 참여했습니다.';
  if(amSupportOf(s)?.asks?.[key]?.length)return '올해는 구단이 신청을 거절했습니다. 내년에 다시 신청할 수 있습니다.';
  if(amLocalCount(tid,key)>=k.limit)return k.n+'은 한 해 '+k.limit+'곳까지입니다.';
  if(Math.min(t.cash||0,sdCash(tid))<k.cost)return '약정액을 뺀 보유 현금이 부족합니다.';
  if(key==='mentor'&&!amMentor(s,tid,undefined,pid))return pid==null?'방문할 동문이나 27세 이상 국내 선수가 없습니다.':'선택한 선수가 지금은 방문할 수 없습니다.';
  return '';
}
/* The budget service can initialize the fiscal year. Only touch it on a
   submitted action, never while rendering a school, and check before rolling. */
function amPartnerFunds(tid,key){
  const room=b3OpsFungible(tid);
  return room!=null&&room<AM_SUPPORT[key].cost?'구단 운영비 여유가 부족합니다.':'';
}
function amSupport(n,key,tid=ME(),pid,student){
  const why=amSupportWhy(n,key,tid,pid);
  if(why)return why;
  const s=amLocalSchool(n), k=AM_SUPPORT[key], y=G.year, hs=!!G.schools?.[n], J=hsDir();
  const mentor=key==='mentor'?amMentor(s,tid,undefined,pid):null;
  if(student!=null&&(!hs||!mentor||!hsoTrainees(s,mentor).some(u=>String(u.id)===String(student))))return '레슨에 참가할 수 없는 학생입니다.';
  const funds=amPartnerFunds(tid,key);
  if(funds)return funds;
  if(team(tid).indie)b3IndieCover(tid,k.cost);
  ledgerPay(tid,'opsP',k.cost);
  const x=amSupportBook(s);
  x[key]={tid,d:G.day};
  if(mentor)Object.assign(x[key],{id:mentor.id,nm:mentor.nm,alum:mentor.alum,isP:mentor.isP,star:mentor.star});
  else if(hs&&J?.n===n)hsdBook('in','spo',k.cost);
  else if(hs){
    // A director takes over the operating balance. Keep donations to capital
    // projects separate until that point, just as for an unmanaged program.
    if(s.acct==null){
      s.acct=hsdSeed({...s,fund:0});
      s.aidAcct=1;
    }
    s.acct+=k.cost;
  }
  // College grants finance travel directly. No second credit in the school or club account.
  if(hs)schAdd(s,mentor?(mentor.alum?6:3):8,tid);
  if(hs&&mentor)hsoLesson(s,x.mentor,student);
  const line=mentor?tshort(tid)+' '+mentor.nm+', '+(mentor.alum?'모교 ':'')+n+'에서 후배 지도':tshort(tid)+', '+n+' 야구부 운영비 '+money(k.cost)+' 지원';
  if(tid===ME()||J?.n===n||amLocalRisk(n))wire('아마',line,{tid,...(mentor?{ref:mentor.id}:{})});
  if(J?.n===n){
    J.log.push({y,t:line});
    mail(n,k.n+' · '+tshort(tid),line+'. '+(mentor?'이번 겨울 선수 성장에 도움이 됩니다.'+(mentor&&x.mentor.lesson?' '+x.mentor.lesson.n+' 선수가 원포인트 레슨을 받았습니다.':''):'야구부 계좌에 후원금으로 입금됐습니다.'),{kind:'경력'});
  }
  _dcc=null;
  return '';
}
/* One result per winter. The teaching benefit only applies to playing students,
   not to the prior years of a replay, a pro, or a non-playing university student. */
function amRecruitBoost(n){
  if(!amLocalOn())return 0;
  const x=amSupportOf(amLocalSchool(n),G.year-1);
  return (x?.grant ? .045 : 0)+(x?.mentor ? .035 : 0)+Math.min(3,x?.debuts?.length||0)*.02;
}
function amLocalGrow(n,y){
  if(!amLocalOn())return 0;
  return amGrowValue(amSupportOf(amLocalSchool(n),y-1));
}
function amGrowValue(x){
  return (x?.mentor?(x.mentor.alum ? .18 : .12):0)+(x?.grant ? .06 : 0);
}
/* Depth players are reconstructed from their entry seed. Apply the same
   winter boost exactly once for each season played, including transfers. */
function amDepthAid(sch,y,players){
  if(!amLocalOn()||!players.length)return;
  const school=amLocalSchool(sch);
  if(!school?.drills&&!school?.local&&!players.some(f=>f.i>=AM_MOVE_SLOT))return;
  const bonuses=new Map();
  for(const f of players){
    if(f.ey>=y)continue;
    const move=f.i>=AM_MOVE_SLOT&&amMoves()?.byId.get(f.id);
    const key=move?f.id:f.ey;
    if(!bonuses.has(key)){
      let bonus=0;
      for(let season=f.ey;season<y;season++){
        const n=move&&season<move.y?move.from:sch;
        const s=amSleeping(n)||amLocalSchool(n);
        bonus+=amGrowValue(amSupportOf(s,season));
      }
      bonuses.set(key,bonus);
    }
    if(school?.drills||move)for(let season=f.ey;season<y;season++){
      const a=move&&season<move.y?amSleeping(move.from)||G.schools?.[move.from]:school;
      hsoDepth(a,season,f);
    }
    const delta=bonuses.get(key);
    if(delta)for(const k of Object.keys(f.r))f.r[k]=Math.min(80,f.r[k]+delta);
  }
}
/* Regional capacity is derived from the same city populations used for franchise
   markets. Compare with each region's own starting population, so a sparsely
   populated region retains its historic base. Expansion schools add their own
   capacity once. No other program contributes to amScale or expansion promises. */
function amRegions(){
  const pop=popGet().c, out={};
  for(const [i,a] of AREA.entries()){
    const base=AM_B0[i].hs.length+(AM_FILL[a.k]?.length||0);
    const expansion=(G.amNew||[]).filter(x=>!x.c&&!x.f&&x.a===a.k).length;
    out[a.k]={a:a.k,base,expansion,active:a.hs.length,un:a.un.length,cities:[],pop:0,pop0:0,fans:0,fans0:0};
  }
  for(const [city,,p0,f0] of POP_CITY){
    const r=out[amCityArea(city)], c=pop[city];
    if(!r)continue;
    const p=c?.pop??p0, f=c?.fan??f0;
    r.cities.push({city,p,p0,f,f0});
    r.pop+=p; r.pop0+=p0; r.fans+=p*f; r.fans0+=p0*f0;
  }
  // A growing national audience makes it easier to open programs where the
  // local player base is growing too. A shortage in another region alone
  // never creates a school. Use actual counts, not the settings menu or age.
  const all=Object.values(out), total=k=>all.reduce((v,r)=>v+r[k],0);
  const trend=(p,f)=>.75*(p-1)+.25*(f-1);
  const national=trend(total('pop')/total('pop0'),total('fans')/total('fans0'));
  const growth=.75+1.25*clamp(national/.10,0,1);
  for(const r of all){
    r.ratio=r.pop0?r.pop/r.pop0:1;
    const fan=r.fans0?r.fans/r.fans0:1;
    const change=trend(r.ratio,fan);
    // Preserve regional access and enough teams for the junior pipeline.
    // Expansion commitments are additive, including in a declining city.
    r.floor=r.expansion+Math.round(r.base*.90);
    r.target=r.expansion+r.base*(1+Math.min(1.25,change*(change>0?growth:.30)));
    r.places=Math.max(r.floor,Math.round(r.target));
    r.gap=r.target-r.active;
    r.dp=(r.ratio-1)*100;
  }
  return out;
}
function amAlumCounts(){
  const m={};
  for(const p of Object.values(G.players||{})){
    if(p.team==null||p.prospect||p.retired||p.foreign)continue;
    for(const n of new Set([p.school,p.hs4School]))if(n)m[n]=(m[n]||0)+1;
  }
  return m;
}
/* Forecast only the external portion of next season's travel and gear.
   Existing gifts count toward equipment, a draft bonus can supply the balance.
   Re-evaluated on Jan 1 so post-season fundraising, picks and visits matter. */
function amLocalBudget(s,r,alumni,y=G.year){
  const hs=!!G.schools?.[s.n], local=amSupportOf(s,y);
  const need=(hs?43:50)+Math.round(u01('schRoad',s.n)*6);
  const town=Math.round((hs?30:37)*clamp(.25+.75*r.ratio,.68,1.27));
  const alums=alumni[s.n]||0, alumniFund=Math.min(14,alums*2+Math.round(amSchoolLv(s)/12))+(local?.alumni?.amt||0);
  const gifts=hs&&s.gy&&Object.values(s.gy).some(v=>v===y)?10:0;
  const farm=hs&&Object.values(s.farm||{}).some(v=>v===y)?10:0;
  const giftsFromAlumni=(local?.debuts?.length||0)*AM_DEBUT_GIFT;
  // The high-school balance also covers old saves without a contract report.
  const contract=hs?(s.ls?.y===y?s.ls.amt||0:0):local?.contract?.amt||0;
  const equipment=Math.min(HSD_EQ,Math.round((hs?gifts+farm+giftsFromAlumni+(local?.gear||0):0)+contract));
  const grant=local?.grant?AM_SUPPORT.grant.cost:0;
  const gap=Math.max(0,need-town-alumniFund-equipment-grant);
  return {need,town,alums,alumniFund,equipment,grant,gap};
}
/* CPU clubs use the same payment, slots, regions and players. They may choose to
   conserve money. The user has September and October before the first AI round. */
function amLocalAi(o){
  if(!amLocalOn()||o.d!==1||![11,12].includes(o.m)||G.amLocalDay===G.day)return;
  G.amLocalDay=G.day;
  const regs=amRegions(), al=amAlumCounts(), players=Object.values(G.players||{});
  for(const t of G.teams||[]){
    if(t.id===ME()||t.indie&&t.cash<100||(t.cash||0)<60)continue;
    const pool=amLocalPrograms().filter(s=>amLocalReach(s,t.id));
    for(const key of ['grant','mentor']){
      if(amLocalCount(t.id,key)>=AM_SUPPORT[key].limit)continue;
      if(hsqU('amAid',G.year,o.m,key,t.id)>(key==='grant'?.53:.62))continue;
      let best=null;
      for(const s of pool){
        const x=amSupportOf(s);
        if(x?.[key]||x?.asks?.[key]?.length)continue;
        const m=key==='mentor'?amMentor(s,t.id,players):null;
        if(key==='mentor'&&!m)continue;
        const budget=amLocalBudget(s,regs[s.area],al);
        if(key==='grant'&&!budget.gap&&hsDir()?.n!==s.n)continue;
        const score=(m?.alum?14:0)+(key==='grant'?budget.gap+(amLocalRisk(s.n)?4:0):0)
          +u01('amPartner:'+G.year+':'+key+':'+s.n,t.id)*12;
        if(!best||score>best.score)best={s,score};
      }
      if(best)amSupport(best.s.n,key,t.id);
    }
  }
}

/* School applications and proactive club offers share eligibility. A refusal
   closes this activity for the year, even if a club later moves or expands. */
function amAskWhy(n,key,tid,pid){
  if(!G.schools?.[n]||hsDir()?.n!==n||userRole()!=='hs'||!G.unemp)return '맡고 있는 고교 야구부에서만 신청합니다.';
  return amSupportWhy(n,key,tid,pid);
}
function amAskPct(s,key,tid,pid,baseOnly=false){
  if(!amLocalReach(s,tid))return 0;
  const rel=schRelPeek(s,tid);
  const priority=key==='grant'?Math.min(18,Math.max(0,60-(hsDir()?.bud??60))*.6):amMentor(s,tid,undefined,pid)?.alum?18:0;
  return Math.round(clamp(40+rel*.48+priority+(baseOnly?0:hsdNetwork(s,tid)),20,92));
}
function amLocalAsk(n,key,tid,pid,student){
  const w=amAskWhy(n,key,tid,pid);
  if(w)return w;
  const s=G.schools[n], pct=amAskPct(s,key,tid,pid);
  if(student!=null&&(key!=='mentor'||!hsoTrainees(s,amMentor(s,tid,undefined,pid)).some(u=>String(u.id)===String(student))))return '레슨에 참가할 수 없는 학생입니다.';
  const funds=amPartnerFunds(tid,key);
  if(funds)return funds;
  const ok=hsqU('amAsk',G.year,key,n,tid)*100<pct;
  if(ok){
    const failure=amSupport(n,key,tid,pid,student);
    if(failure)return failure;
  }else{
    const txt=tshort(tid)+'에서 '+AM_SUPPORT[key].n+' 요청을 거절했습니다. 내년에 다시 신청할 수 있습니다.';
    hsDir().log.push({y:G.year,t:txt});
    mail(n,'지역 구단 회신 · '+tshort(tid),txt,{kind:'경력'});
  }
  const x=amSupportBook(s);
  const a=x.asks||(x.asks={});
  (a[key]||(a[key]=[])).push(tid);
  return '';
}
