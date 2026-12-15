/* Domestic instruction. Named and ordinary members can take the same lesson.
   Save the latter's individual work by member ID alongside the school's drills
   so normal roster reconstruction and a subsequent promotion agree. */
const HSO_LESSON={ctl:'제구',con:'정확한 타격'};
function hsoDrill(s,y=G.year){
  const h=s.drills||(s.drills={});
  return h[y]||(h[y]={y});
}
function hsoForPlayer(s,u){
  if(u.kind==='e')return u.src.os?.y===G.year?u.src.os:(u.src.os={y:G.year});
  const v=hsoDrill(s), members=v.players||(v.players={});
  return members[u.id]||(members[u.id]={y:G.year});
}
function hsoPromotion(s,e){
  const v=s.drills?.[G.year];
  if(!v)return;
  e.os={y:G.year,...(e.P?{p:v.p||0}:{b:v.b||0,d:v.d||0}),...v.players?.[e.id]};
}
function hsoDepth(s,season,f){
  const v=s?.drills?.[season];
  if(!v)return;
  const os={y:season,p:v.p,b:v.b,d:v.d,...v.players?.[f.id]};
  const e={P:f.isP,os};
  const q=G.hsq?.p?.[f.id]?.gt?.[season]||0;
  for(const k in f.r)f.r[k]=Math.min(80,f.r[k]+(v.team||0)+(v.camp||0)+(v.tilt?.[k]||0)+q+hsoTilt(e,k,season+1));
}
function hsoTrainees(s,m){
  if(!s||!m||!hsoOn()||!G.schools[s.n])return [];
  // A chooser must not lock in a school's current level in amF.lv.
  const units=hsqMembers(s.n).filter(x=>x.k==='e'&&hsqGr(x)<=2&&hsqIsP(x)===!!m.isP)
    .map(x=>({id:x.id,src:x.o,kind:x.k,gr:hsqGr(x),out:Math.max(hsqXOut(x),x.o.ig===G.year?dnum(G.year,6,1):0)}));
  for(const f of amFill(s.n,G.year,'hs',amLvOf(s.n),true,false,true)){
    if(f.gr>2||f.isP!==!!m.isP||G.amF?.cv?.[s.n+'#'+f.ey]?.includes((f.isP?'p':'b')+f.i))continue;
    units.push({id:f.id,src:f,kind:'f',gr:f.gr,out:hsqXOut({id:f.id,o:f,k:'f'})});
  }
  return units.filter(u=>u.gr>=1&&u.out<=G.day&&hs3Injury(G.amL,u)<=G.day)
    .sort((a,b)=>b.gr-a.gr||Number(b.kind==='e')-Number(a.kind==='e')||String(a.id).localeCompare(String(b.id)));
}
function hsoLesson(s,m,student){
  if(!m||m.lesson||!hsoOn())return;
  const targets=hsoTrainees(s,m);
  const u=student!=null?targets.find(x=>String(x.id)===String(student)):targets[0];
  if(!u)return;
  const k=m.isP?'ctl':'con', gain=m.alum?.8:.6, a=hsoForPlayer(s,u);
  a.lesson=k; a.gain=gain;
  const n=u.src.n||u.src.name;
  m.lesson={id:u.id,n,gr:u.gr,k,gain};
  const title=tshort(m.tid)+' '+m.nm+', '+(m.alum?'모교 ':'')+s.n+'에서 원포인트 레슨';
  const body=(m.star?'최근 수상 경력이 있는 ':'')+m.nm+' 선수가 '+u.gr+'학년 '+n+'에게 '+(m.isP?'릴리스 지점과 제구 훈련법':'스윙 궤적과 타이밍')+'을 지도했습니다.';
  hsoPost(s,'mentor',title,body,{tid:m.tid,pid:m.id,quiet:true});
}
/* The club and university lists are drawn from the live staff directory. */
function hsoHost(s,k,r){
  if(k==='college'){
    const list=Object.values(colSt()?.P||{}).filter(x=>x.coach);
    const host=list.sort((a,b)=>Number(b.area===s.area)-Number(a.area===s.area)||b.coach.dv-a.coach.dv||a.n.localeCompare(b.n))[0];
    const fallback=(areaDef(s.area)?.un||[])[0]||Object.keys(amCols())[0];
    if(!host&&!fallback)return null;
    return {k,cost:.8,days:4,gain:3,n:host?.n||fallback,tutor:host?host.coach.name+' 감독':'야구부 코치진',topic:'유소년 지도법과 운동 부하 관리'};
  }
  if(k!=='farm')return null;
  const key={p:'fp',b:'fb',d:'fd'}[r];
  const host=amHomeClub(s);
  if(!host||!G.coach?.[host.id]?.[key])return null;
  return {k,cost:1.5,days:7,gain:5,n:tshort(host.id)+' 2군',tutor:G.coach[host.id][key].name+' 코치',topic:{p:'투구 동작과 변화구 분석',b:'타구 추적과 스윙 분석',d:'풋워크와 주루 상황 판단'}[r]};
}
function hsoStudyWhy(s,c,h){
  if(!c||!h)return '연수할 코치와 연수처를 확인하세요.';
  if(s.hso?.training?.y===G.year)return '올해 국내 연수를 이미 배정했습니다.';
  if(hsoCash(s)<h.cost)return '국내 연수비가 모자랍니다.';
  if(c.dv>=80)return '이미 지도력이 최고 수준입니다.';
  if(G.day+h.days>=dnum(G.year+1,1,1))return '올해 안에 연수를 마칠 수 없습니다.';
  return '';
}
function hsoStudy(s,id,k){
  const c=hsoCrew(s).find(x=>String(x.id)===String(id)), h=c&&hsoHost(s,k,c.r), w=hsoStudyWhy(s,c,h);
  if(w)return w;
  hsoMoney(s,'out','study',h.cost);
  hsoState(s).training={...h,cid:c.id,r:c.r,staff:c.nm,y:G.year,d:G.day,end:G.day+h.days};
  if(hsoUs(s))hsfLog(c.nm+' 코치 '+h.n+' 국내 연수 시작');
  return '';
}
function hsoComplete(s,t){
  if(!t||t.done||G.day<t.end)return;
  const c=hsoCrew(s).find(x=>x.id===t.cid);
  t.done=1;
  if(!c){
    t.left=1;
    if(hsoUs(s))hsfLog(t.staff+' 코치 퇴임으로 국내 연수 중단');
    return;
  }
  t.gain=Math.min(80-c.dv,t.gain); c.dv+=t.gain;
  if(hsoUs(s)){
    const title=c.nm+' 코치, '+t.n+' 연수 수료';
    const line=t.tutor+'에게 '+t.topic+' 과정을 배웠습니다. 지도력 +'+t.gain+' · 다음 달 훈련부터 반영합니다.';
    hsoPost(s,'study',title,line,{private:true,mail:true});
  }
}

/* Four schools, three weekday rounds, all six pairings. League data is
   independent of the official standings, statistics and rotation. */
const HSO_SERIES={
  area:{n:'지역 교류전',fee:1.5,load:6},
  away:{n:'전국 초청전',fee:4.5,load:9}
};
const HSO_PAIRS=[[[0,1],[2,3]],[[2,0],[1,3]],[[0,3],[1,2]]];
const hsoLeagues=()=>G.hsoL?.y===G.year?G.hsoL.list:[];
const hsoLeague=n=>hsoLeagues().find(l=>l.teams.includes(n));
function hsoBusy(n,d){
  const p=G.schools?.[n]?.hso?.press;
  return p?.state==='booked'&&p.shoot===d||!!hsoLeague(n)?.days.includes(d);
}
function hsoMonthCount(n,d){
  const l=hsoLeague(n); if(!l)return 0;
  const dt=dobj(d);
  return dt.y!==G.year?0:l.days.filter(x=>dobj(x).m===dt.m).length;
}
/* Read both sides of a booking. Before the game there is only one paid
   reservation. After play each school stores its own result. */
function hsoSchedule(names){
  const occupied=new Set(), counts={};
  const reserve=(n,d)=>{
    const dt=dobj(d), k=n+'/'+dt.y+'/'+dt.m;
    occupied.add(d);
    counts[k]=(counts[k]||0)+1;
  };
  for(const [n,info] of Object.entries(G.hsq?.s||{})){
    for(const g of info.pg||[]){
      if(names.includes(n))reserve(n,g.d);
      if(!g.res&&g.k==='hs'&&names.includes(g.n))reserve(g.n,g.d);
    }
  }
  for(const n of names){
    const p=G.schools?.[n]?.hso?.press;
    if(p?.state==='booked')occupied.add(p.shoot);
    for(const r of hsrRefs(G.schools?.[n]))if(r.state==='book'&&r.y===G.year)occupied.add(r.at);
    for(const d of hsoLeague(n)?.days||[])reserve(n,d);
  }
  const full=d=>{
    const dt=dobj(d);
    return names.some(n=>(counts[n+'/'+dt.y+'/'+dt.m]||0)>=HSQ_PG_MAX);
  };
  return {occupied,full,reserve};
}
function hsoDays(names){
  const {occupied,full,reserve}=hsoSchedule(names);
  const days=[], start=Math.max(G.day+4,dnum(G.year,3,4)), end=dnum(G.year,11,28);
  const official=new Set(G.amL?.y===G.year&&G.amL.lgD||amLeagueDays(G.year,false));
  for(let d=start;d<=end&&days.length<3;d++){
    const o=dobj(d);
    if(occupied.has(d)||official.has(d)||hsqOffDay(d)||hsoExam(o)||full(d))continue;
    if(days.length&&d-days[0]>45)break;
    days.push(d);
    for(const n of names)reserve(n,d);
    d+=5;
  }
  return days;
}
function hsoOfferLeague(s,k){
  if(!Object.hasOwn(HSO_SERIES,k)||!hsoOn()||!s)return {why:'현재 연습리그를 열 수 없습니다.'};
  const rule=HSO_SERIES[k];
  if(hsoLeague(s.n))return {why:'올해 참가한 연습리그가 있습니다.'};
  if(hsoCash(s)<rule.fee)return {why:'참가비가 모자랍니다.'};
  const rank=x=>{
    const near=x.area===s.area?2:areaDef(x.area)?.reg===areaDef(s.area)?.reg?1:0;
    return (k==='area'?near*60-Math.abs(x.lv-s.lv):x.lv-near*3)+hsqU('pl',s.n,G.year,k,x.n)*15;
  };
  const pool=Object.values(G.schools).filter(x=>s.n!==x.n&&!hsoUs(x)&&!hsoLeague(x.n)&&hsoCash(x)>=rule.fee)
    .map(x=>[x.n,rank(x)]).sort((a,b)=>b[1]-a[1]);
  if(pool.length<3)return {why:'참가비와 일정을 맞출 학교가 부족합니다.'};
  const teams=[s.n,...pool.slice(0,3).map(x=>x[0])], days=hsoDays(teams);
  if(days.length<3)return {why:'11월 안에 대회·시험과 겹치지 않는 평일 3일이 필요합니다.'};
  return {why:'',k,teams,days,fee:rule.fee};
}
function hsoBookLeague(s,k,expected){
  const p=hsoOfferLeague(s,k);
  if(p.why)return p.why;
  const key=rngHash(k,...p.teams,...p.days);
  if(expected!=null&&String(key)!==String(expected))return '일정이나 참가 학교가 바뀌었습니다. 다시 확인하세요.';
  if(G.hsoL?.y!==G.year)G.hsoL={y:G.year,list:[]};
  const l={id:key,k,teams:p.teams,fee:p.fee,days:p.days,games:[]};
  for(const n of p.teams)hsoMoney(G.schools[n],'out','pl',p.fee);
  G.hsoL.list.push(l);
  if(hsoUs(s))hsfLog(HSO_SERIES[k].n+' 참가 확정 · '+p.days.map(dmd).join(' / '),1);
  return '';
}
function hsoTable(l){
  const rows=Object.fromEntries(l.teams.map(n=>[n,{n,w:0,l:0,d:0,rs:0,ra:0}]));
  for(const g of l.games){
    if(g.off)continue;
    for(const home of [true,false]){
      const r=rows[home?g.h:g.a], a=home?g.hs:g.as, b=home?g.as:g.hs;
      r[a===b?'d':a>b?'w':'l']++; r.rs+=a;r.ra+=b;
    }
  }
  return Object.values(rows).sort((a,b)=>2*(b.w-a.w)+b.d-a.d||(b.rs-b.ra)-(a.rs-a.ra)||b.rs-a.rs||a.n.localeCompare(b.n,'ko'));
}
function hsoLeagueScouts(l,d,pair=l.teams){
  const eligible=[], used=new Set();
  // Most local friendlies compete with other assignments. A club following
  // either school can send a free regional scout even on a quiet day.
  const interest=hsqU('plInterest',l.id,d,...pair);
  const event=l.k==='away' ? .64 : .42;
  for(const entry of hsoLeagues())for(const g of entry.games)if(g.d===d&&g.sid!=null)used.add(g.tid+'/'+g.sid);
  for(const t of G.teams){
    if(!hsrActiveClub(t.id))continue;
    const people=clubAmScouts(t.id).filter(s=>['sch','camp'].includes(tripOf(s))&&!combineBusy(t.id,s.id,d));
    const scout=people.find(s=>!used.has(t.id+'/'+s.id)&&pair.some(n=>obsSchoolsOf(s.region).includes(n)));
    if(!scout)continue;
    const home=pair.some(n=>amLocalReach(G.schools[n],t.id));
    const follow=pair.some(n=>G.amFw?.[t.id]?.includes('s:'+n));
    if(!follow&&interest>=event+(home ? .12 : 0))continue;
    const interestInPlayer=Math.max(...pair.map(n=>hsrWeight(G.schools[n],t.id,d)));
    eligible.push({tid:t.id,scout,v:hsqU('plsc',l.id,d,scout.id)+Number(home)+2*Number(follow)+interestInPlayer});
  }
  return eligible.sort((a,b)=>b.v-a.v);
}
function hsoPlay(l,n1,n2,d,S,visitor){
  const rosters=amRosters(G.year), r=HSO_SERIES[l.k];
  const scratch={y:G.year,practice:true,env:S.env,rest:S.rest,hsLoad:S.hsLoad,live:false};
  const game=rosters[n1]&&rosters[n2]&&amGame(scratch,{h:n1,a:n2,lvl:'hs'},d,rosters);
  if(!game){
    for(const n of [n1,n2])if(G.schools[n])hsoMoney(G.schools[n],'out','pl',-l.fee/3);
    return {d,h:n1,a:n2,off:1};
  }
  const g=game, x={d,h:g.h,a:g.a,hs:g.hs,as:g.as,w:g.w,line:g.line,stars:amRecapStars(g)};
  if(visitor){x.tid=visitor.tid;x.scout=visitor.scout.name;x.sid=visitor.scout.id;}
  for(const b of g.M.values()){
    const u=b.u; if(u.kind==='x')continue;
    const s=G.schools[u.sch];
    if(u.isP)hs3PitchRecord(S,u,d,b.np);
    if(visitor){
      amInviteObserve(u,visitor.tid);
      if(u.kind!=='f')obsByAdd(u.src,visitor.tid,visitor.scout.id,visitor.scout);
      hsrObserve(s,visitor.tid,visitor.scout,d,r.n,u.id,amBoxTxt(b,u.isP));
    }
    if(u.gr<=2){
      const a=hsoForPlayer(s,u), stat=hsoManager(s,'stat');
      const add=.03+(stat?stat.xp>=5?.02:.01:0);
      a.practice=Math.min(.15,hsoRound((a.practice||0)+add));
    }
    if(hsoSchoolMode()){
      const st=hsqSt(u.id);
      st.ac=hsqCl(st.ac-1);
    }
  }
  for(const n of [n1,n2]){
    const s=G.schools[n], home=n===n1, other=home?n2:n1;
    if(hsoSchoolMode()){
      const p=hsqProg(n);
      p.fat=clamp((p.fat||0)+hsoFat(s,r.load),0,100);
      hsoExposure(s,l.k==='area'?1:2);
    }
    hsoXp(s,'stat'); hsoXp(s,'road');
    if(hsoUs(s)){
      const star=x.stars[home?0:1], score=(home?g.hs:g.as)+'–'+(home?g.as:g.hs);
      hsfLog(r.n+' · '+other+'전 '+score+' '+(g.w?g.w===n?'승':'패':'무'),g.w===n?1:0);
      if(visitor){
        hsoVisitMark(x.tid,d);
        const title=tshort(x.tid)+' '+x.scout+' 스카우트가 '+r.n+'을 찾았습니다';
        hsoPost(s,'visit',title,other+'전 '+score+' · '+(star?star.n+' '+star.b+' · ':'')+'출전 선수의 관찰 기록을 남겼습니다.',{private:true,mail:true});
      }
    }
  }
  _amFE=null;_dcc=null;_amRos=null;
  return x;
}
function hsoRoundDay(l,d){
  const ix=l.days.indexOf(d);
  if(ix<0||l.done||d!==G.day)return;
  const S=amLive();
  S.hsLoad=S.hsLoad||{};
  for(const pair of HSO_PAIRS[ix]){
    const [h,a]=pair.map(j=>l.teams[j]);
    if(!l.games.some(x=>x.d===d&&x.h===h))l.games.push(hsoPlay(l,h,a,d,S,hsoLeagueScouts(l,d,[h,a])[0]));
  }
  if(l.games.length!==6)return;
  l.done=1;
  const [best,next]=hsoTable(l), tie=best.w*2+best.d===next.w*2+next.d&&best.rs===next.rs&&best.ra===next.ra;
  const title=HSO_SERIES[l.k].n+' 종료 · '+(tie?'공동 1위':best.n+' 1위');
  const body=l.teams.join(' · ')+' 참가. '+(tie?'승점과 득실차, 득점이 같은 팀은 공동 순위입니다.':best.n+' '+best.w+'승 '+best.d+'무 '+best.l+'패.')+' 공식 대회와 별도로 집계합니다.';
  const home=l.teams.find(n=>hsoUs(G.schools[n]));
  hsoPost(G.schools[home||best.n],'league',title,body,{mail:true});
}
function hsoCalendar(o){
  if(!hsoOn()||!o)return;
  hsoPressDaily();
  hsrDay(o);
  for(const s of Object.values(G.schools)){
    const t=s.hso?.training;
    if(t&&!t.done)hsoComplete(s,t);
  }
  if(o.m===8&&o.d===26&&G.hsoL?.auto!==G.year){
    if(G.hsoL?.y!==G.year)G.hsoL={y:G.year,list:[]};
    G.hsoL.auto=G.year;
    const hosts=Object.values(G.schools).filter(s=>!hsoUs(s)&&hsoCash(s)>=12&&!hsoLeague(s.n))
      .sort((a,b)=>hsqU('plhost',G.year,a.n)-hsqU('plhost',G.year,b.n));
    for(const s of hosts.slice(0,5))if(!hsoLeague(s.n))hsoBookLeague(s,'area');
  }
  for(const l of hsoLeagues())if(l.days.includes(G.day))hsoRoundDay(l,G.day);
}

/* User entry point. A stale confirmation cannot act on the next school/year. */
function hsoAct(n,d,k,id,v,w){
  const err=hsoWhy(n);
  if(err)return err;
  if(G.day!==d)return '날짜가 달라졌습니다. 내용을 다시 확인하세요.';
  const s=hsDirSchool();
  switch(k){
    case 'hire': return hsoHire(s,id);
    case 'release': return hsoRelease(s,id);
    case 'admit': return hsoAdmit(s,id);
    case 'study': return hsoStudy(s,id,v);
    case 'family': return hsoFamily(s,id);
    case 'gift': return hsoGift(s,id);
    case 'press': return hsoPress(s,id,v);
    case 'refer': {
      const [tid,mode,sid]=String(w||'').split('|');
      return hsrSubmit(s,id,+tid,mode,v,sid);
    }
    case 'meet': return hsrMeet(s,id,v,w);
    case 'league': return hsoBookLeague(s,id,v);
    case 'lesson': return amLocalAsk(n,'mentor',+id,v,w||null);
    default: return '운영실에서 다시 선택하세요.';
  }
}
