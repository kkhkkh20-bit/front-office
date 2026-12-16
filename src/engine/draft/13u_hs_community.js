/* School community. Equipment and meal donations offset the appropriate bill
   only. A recruitment campaign and an alumni appeal each have one answer. */
const HSO_FAMILY={meal:'원정 도시락',kit:'공용 장비 나눔',study:'방과 후 학습 도우미'};
const HSO_GIFTS={supplier:'야구용품 지원 신청',alumni:'모교 후원 요청'};
const hsoTerm=()=>G.year*2+(dobj(G.day).m>6?1:0);
const hsoNewsKinds={ref:'추천·면담',visit:'스카우트',press:'취재·촬영',mentor:'원포인트 레슨',kit:'야구부 후원',league:'연습리그',study:'국내 연수',star:'화제의 선수',us:'미국 구단 제안'};
const hsoFollow=n=>hsDir()?.n===n||G.amFw?.[ME()]?.includes('s:'+n);
function hsoPost(s,k,title,body,opts={}){
  const row={d:G.day,n:s.n,k,title,body};
  if(opts.tid!=null)row.tid=opts.tid;
  if(opts.pid!=null)row.pid=opts.pid;
  if(!opts.private){
    const list=G.amDesk||(G.amDesk=[]);
    list.unshift(row); if(list.length>28)list.length=28;
    if(!opts.quiet&&(opts.wire||hsoFollow(s.n)||opts.tid!=null&&opts.tid===ME()))wire('아마',title,{tid:opts.tid,ref:opts.pid});
  }
  if(hsoUs(s)){
    const J=hsDir(), log=J.desk||(J.desk=[]);
    log.unshift(row); if(log.length>20)log.length=20;
    hsfLog(title,1);
    if(opts.mail)mail(s.n,title,body,{kind:'경력',imp:!!opts.stop,...(k==='ref'?{acts:[{l:'선수 추천',a:'hsoGo',v:'ref'}]}:{})});
  }
  return row;
}
function hsoFamilyView(s){
  const us=hsoUs(s), dis=us?hsDir().dis:s.hso?.dis??30, fee=us?hsDir().fee:schFeeOf(s);
  const full=us&&hsfEv('pa'+G.year)?.c===0, o=s.hso;
  const rate=clamp(.50+(45-fee)*.009+(30-dis)*.005+(full?.14:0)+hsqU('family',s.n,hsoTerm())*.14,.08,.90);
  const count=Math.max(1,Math.round(hsdSquad(s.n)*rate));
  return {key:hsoTerm(),count,fee,dis,full,done:o?.family?.key===hsoTerm()?o.family:null,
    meal:hsoRound(count*.08),kit:hsoRound(count*.12),study:Math.min(6,1+Math.floor(count/5))};
}
function hsoFamily(s,k){
  if(!Object.hasOwn(HSO_FAMILY,k))return '없는 지원 활동입니다.';
  const v=hsoFamilyView(s);
  if(v.done)return '이 학기 학부모 활동은 이미 정했습니다.';
  const o=hsoState(s);
  o.family={key:v.key,k,count:v.count,amt:v[k],d:G.day};
  if(k==='kit')hsoGear(s,v.kit);
  if(k==='meal')o.meals=hsoRound((o.meals||0)+v.meal);
  if(k==='study')for(const x of hsoStudents(s.n)){
    const st=hsqSt(x.id);
    st.ac=hsqCl(st.ac+v.study);
  }
  if(!hsoUs(s))o.dis=clamp((o.dis??30)-(k==='study'?5:3),0,100);
  else{
    hsfDis(k==='study'?-5:-3);
    const effect=k==='study'?'부원 학업 +'+v.study:hsqWon(v[k])+' 상당';
    const msg='학부모 '+v.count+'가정 · '+HSO_FAMILY[k]+' · '+effect;
    hsfLog(msg,1); hsDir().log.push({y:G.year,t:msg});
  }
  return '';
}
function hsoMeals(s,cost){
  const o=s.hso, x=Math.min(o?.meals||0,hsoRound(cost));
  if(x>0)o.meals=hsoRound(o.meals-x);
  return x;
}
function hsoGear(s,v){
  s.eqc=hsoRound((s.eqc||0)+v);
  const a=amSupportBook(s);
  a.gear=hsoRound((a.gear||0)+v);
}
function hsoAlumni(s,players=Object.values(G.players||{})){
  const list=players.filter(p=>(p.hs4School||(!p.college&&(p.home0?p.home0.s:p.school)))===s.n&&p.team!=null&&!p.retired&&!p.prospect&&!p.foreign&&!(p.joinY>G.year));
  return list.map(p=>({id:p.id,n:p.name,tid:p.team,star:schTieStarAw(p,3)>0,yr:p.joinY||G.year})).sort((a,b)=>+b.star-+a.star||a.yr-b.yr||a.id-b.id);
}
function hsoGiftPreview(s,k){
  if(!Object.hasOwn(HSO_GIFTS,k))return null;
  const x=amSupportOf(s), locals=hsoAlumni(s), name=locals[0], us=hsoUs(s);
  const dis=us?hsDir().dis:s.hso?.dis??30, need=Math.max(0,38-hsoCash(s));
  const base=36+Math.min(18,need*.6)+Math.min(17,hsPrestige(s.n)*.22)-Math.max(0,dis-50)*.45;
  const tier=hsLineTier(s,hsPrestige(s.n));
  const pct=Math.round(clamp(base+tier*2+(k==='alumni'?Math.min(20,locals.length*2)+(name?.star?6:0):x?.film?18:0),15,95));
  const amt=k==='supplier'?6+tier:5+tier*2+(name?.star?5:0)+Math.min(5,Math.floor(locals.length/3));
  const who=k==='supplier'?'지역 야구용품점':name?name.n+' 동문':'야구부 동문회';
  const done=x?.[k], why=done?'올해 회신을 이미 받았습니다.':dobj(G.day).m<3?'3월부터 신청합니다.':'';
  return {who,amt,pct,why,done,alum:k==='alumni'?name:null};
}
function hsoGift(s,k){
  const v=hsoGiftPreview(s,k);
  if(!v||v.why)return v?.why||'신청할 수 없습니다.';
  const ok=hsqU('gift',s.n,k,G.year)*100<v.pct, cash=k==='alumni';
  const a=amSupportBook(s);
  a[k]={who:v.who,d:G.day,pct:v.pct,amt:ok?v.amt:0};
  if(ok&&v.alum)a[k].pid=v.alum.id;
  if(!ok){
    if(hsoUs(s))hsoPost(s,'kit',v.who+' 후원 보류','올해는 후원을 받지 못했습니다. 신청 비용은 없고 내년에 다시 요청할 수 있습니다.',{private:true,mail:true});
    return '';
  }
  if(cash){
    const who=v.alum?.n||v.who;
    if(hsoUs(s))schDonate(s,v.amt,who,'후배 원정비 후원',v.alum?.id);
    else{
      hsoMoney(s,'in','don',v.amt);
      schRecordGift(s,v.amt,who,'후배 원정비 후원',v.alum?.id);
    }
  }else hsoGear(s,v.amt);
  const title=v.who+', '+s.n+'에 '+hsqWon(v.amt)+(cash?' 기부':' 상당의 용품 전달');
  const body=cash?'후배들의 원정 경비를 위해 야구부 계좌에 기부했습니다.':'공용 글러브와 훈련구, 포수 보호 장비를 받았습니다. 다음 장비비부터 차감합니다.';
  if(hsoUs(s)||hsoFollow(s.n)||v.alum?.star)hsoPost(s,'kit',title,body,{pid:v.alum?.id,tid:v.alum?.tid,private:cash&&hsoUs(s)&&!v.alum?.star,quiet:cash&&hsoUs(s),mail:!cash});
  return '';
}
/* A posting release fee belongs to the former pro club. The optional gift
   below comes from the player's own deal and is processed exactly once by
   schDonScan. A high-school signing never requires a posting payment. */
function hsoPersonalGift(s,r,total,direct){
  if(!s||r?.id==null||!Number.isFinite(total)||total<=0||WORLD_BUILD||HSD_REPLAY)return 0;
  if(amSupportOf(s,r.y)?.alumni?.pid===r.id||s.don?.some(x=>x.y===r.y&&x.pid===r.id))return 0;
  const chance=direct ? .20 : .45;
  if(hsqU('personalGift',r.id,r.y,s.n)>=chance)return 0;
  const amt=Math.round(Math.min(direct?30:r.lg==='MLB'?300:150,total*(direct ? .005 : r.lg==='MLB' ? .015 : .01)));
  if(!amt)return 0;
  const why=direct?'해외 직행 기념 개인 기부':r.how==='포스팅'?'포스팅 계약 기념 개인 기부':'해외 계약 기념 개인 기부';
  schDonate(s,amt,r.name,why,r.id);
  if(hsoOn()){
    const body=r.name+' 선수가 해외 계약을 기념해 모교에 개인 자금으로 '+hsqWon(amt)+'을 기부했습니다. '+
      (direct?'해외 직행에는 포스팅비가 발생하지 않습니다.':r.how==='포스팅'?'포스팅비는 해외 구단이 원소속 프로 구단에 별도로 지급합니다.':'');
    hsoPost(s,'kit',r.name+', 모교 '+s.n+'에 '+hsqWon(amt)+' 개인 기부',body.trim(),{pid:r.id,quiet:true});
  }
  return amt;
}
/* Match a report to an observation the scouting system actually completed.
   Never count the same visit again, or expose the club's private ranking. */
function hsoObserved(n,tid,staff,d,player,box,site){
  const s=G.schools?.[n];
  if(!s||!hsoUs(s)||!hsoOn()||d!==G.day||!staff?.name)return;
  hsoVisitMark(tid,d);
  const J=hsDir(), old=J.lastObs;
  if(old&&d-old.d<(box?5:14))return;
  J.lastObs={d,tid,id:staff.id};
  const title=tshort(tid)+' '+staff.name+' 스카우트, '+(box?site+' 관전':s.n+' 방문');
  const detail=box?player+' · '+box:'투수와 야수의 '+(site||'훈련')+' 모습을 지켜봤습니다.';
  hsoPost(s,'visit',title,detail+' 선수 평가는 해당 구단의 관찰 기록에 남습니다.',{private:true,mail:!old||d-old.d>45});
}
function hsoExposure(s,v){
  if(!hsoSchoolMode())return;
  const p=hsqProg(s.n);
  p.px[G.year]=(p.px[G.year]||0)+v;
}
const hsoExam=o=>(o.m===6||o.m===12)&&o.d>=10;
function hsoShootDay(s,day){
  const {occupied}=hsoSchedule([s.n]);
  for(let d=day+1;d<=day+15;d++){
    const o=dobj(d);
    if(o.y!==G.year||hsoExam(o)||o.w===0||o.w===6)continue;
    if(G.amL?.lgD?.includes(d)||hsqOffDay(d)||occupied.has(d))continue;
    return d;
  }
  return null;
}
function hsoPressWhy(s,kind){
  const p=s.hso?.press;
  if(!p||p.state!=='open'||G.day>p.due)return '답변 기한이 지났거나 이미 처리했습니다.';
  if(!['team','interview','no'].includes(kind))return '없는 촬영 방식입니다.';
  if(kind==='no')return '';
  if(kind==='interview'&&!p.agree)return '선수와 보호자 모두의 동의를 받아야 합니다.';
  if(!hsoShootDay(s,G.day))return '시험과 대회를 피해 잡을 수 있는 날이 없습니다.';
  return '';
}
function hsoPress(s,kind,topic){
  const w=hsoPressWhy(s,kind); if(w)return w;
  const p=s.hso.press;
  if(kind==='interview'){
    if(topic&&!Object.hasOwn(HSR_TOPICS,topic))return '방송할 인터뷰 주제를 확인하세요.';
    p.topic=topic||'review';
  }else delete p.topic;
  if(kind==='no'){p.state='closed';if(hsoUs(s))hsfLog('지역 방송 촬영 사양');return '';}
  p.state='booked'; p.mode=kind; p.shoot=hsoShootDay(s,G.day);
  if(hsoUs(s))hsfLog(dmd(p.shoot)+' 지역 방송 촬영 확정');
  return '';
}
function hsoFilm(s,p){
  if(p.state!=='booked'||G.day<p.shoot)return;
  if(G.day!==p.shoot||hsoExam(dobj(G.day))){p.state='cancelled';return;}
  const talk=p.mode==='interview'&&p.agree&&hsoOnRoster(s,p.pid);
  p.state='aired';p.mode=talk?'interview':'team';
  const title=talk?s.n+' '+p.name+', 지역 스포츠 뉴스 출연':s.n+' 야구부의 하루, 지역 방송에 소개';
  let body=p.game+'. ';
  if(talk){
    const isP=p.box.includes('이닝');
    const [q,a]=hsrTalk({topic:p.topic||'review',isP,k:isP?'ctl':p.box.includes('홈런')?'power':'base'});
    body+=p.name+' · '+p.box+'. 기자 “'+q+'” '+p.name+' “'+a+'”';
    p.interview={q,a};
  }else{
    delete p.interview; delete p.topic;
    body+='학생의 얼굴과 이름 없이 훈련 장비와 그라운드만 담았습니다.';
  }
  amSupportBook(s).film=G.day;
  hsoExposure(s,talk?2:1);
  hsoPost(s,'press',title,body,{mail:true,stop:true}); /* cafe 12-16: HS director mode pauses on our broadcast day */
}
function hsoOnRoster(s,id){
  const r=amRosters(G.year)[s.n];
  return r&&r.P.concat(r.B).some(u=>u.id===id);
}
/* A real box line triggers the invitation. The school clears the date and scope.
   A personal interview needs both consents. No acceptance by timeout. */
function hsoCoverage(S,g,d,meta){
  if(meta.lvl!=='hs'||d!==G.day||!S.live||!hsoOn())return;
  const dt=dobj(d), term=hsoTerm();
  let stars;
  for(const n of [g.h,g.a]){
    const s=G.schools[n]; if(!s)continue;
    const us=hsoUs(s), old=s.hso?.press;
    if(old?.term===term||old?.state==='booked'||old?.state==='open'||hsoExam(dt))continue;
    if(!us&&hsqU('press',n,d)>(hsoFollow(n)?.14:.007))continue;
    stars=stars||amRecapStars(g);
    const x=stars[n===g.h?0:1]; if(!x)continue;
    const good=tripStand(x.b)||amGameStory(g).score>=2||amRvOn()&&amRvIs(g.h,g.a);
    if(!good&&!us)continue;
    if(!good&&dt.m<5&&!meta.t)continue;
    const game=dmd(d)+' '+(meta.g?'주말리그':amRvTN(meta.t))+' · '+g.a+' '+g.as+'–'+g.hs+' '+g.h;
    const o=hsoState(s);
    const p=o.press={term,d,due:d+14,state:'open',game,pid:x.id,name:x.n,box:x.b,agree:hsqU('agree',n,d,x.id)<.78};
    if(us)hsoPost(s,'press','지역 방송국의 취재 제안',game+'. '+x.n+' · '+x.b+'. '+dmd(p.due)+'까지 내 학교 › 운영실 › 현장 소식에서 촬영 범위를 정합니다.',{private:true,mail:true});
    else if(hsoShootDay(s,d))hsoPress(s,p.agree?'interview':'team',Object.keys(HSR_TOPICS)[Math.floor(hsqU('pressTopic',n,d)*3)]);
  }
}
function hsoPressDaily(){
  if(!hsoOn())return;
  for(const s of Object.values(G.schools)){
    const p=s.hso?.press;
    if(!p)continue;
    if(p.state==='open'&&G.day>p.due)p.state='expired';
    if(p.state==='booked')hsoFilm(s,p);
  }
}

/* The July and August market decisions already exist. Save the school's copy
   before successful persuasion clears the offer or a signing removes the player.
   Never generate another invitation, resolve a choice or touch a player here. */
function hsoUsUpdate(p,state,tid){
  if(!p||p.college||p.hs4School||p.ovsRet||!hsoOn())return;
  const s=G.schools[p.school], o=p.usOff;
  if(!s||o?.y!==G.year)return;
  const L=G.hsoUS||(G.hsoUS=[]);
  let a=L.find(v=>v.y===G.year&&v.id===p.id);
  if(a&&(a.state!=='offer'||state==='offer'))return;
  if(!a){
    a={id:p.id,n:p.name,sch:s.n,pos:posLabel(p),club:o.club,bonus:o.bonus,y:G.year,d:KD(7,10)};
    L.unshift(a);
    if(L.length>20)L.length=20;
  }
  a.state=state;
  if(state!=='offer')a.end=G.day;
  if(tid!=null)a.tid=tid;
  const who=s.n+' '+a.pos+' '+p.name;
  const term=o.club+' · 계약금 '+usdKw(o.bonus);
  const title=state==='offer'?who+', 미국 구단 제안 도착':state==='signed'?who+', 졸업 뒤 미국 직행':who+', 국내 드래프트 선택';
  const body=state==='offer'?term+' 제안을 받았습니다. 선수는 8월 20일까지 진로를 정합니다.':
    state==='signed'?term+'. 올해 국내 신인 지명 대상에서 빠집니다. 고교 직행에는 포스팅비가 발생하지 않습니다. 미국 구단과의 계약이 빅리그 출전을 보장하지는 않습니다.':
    (tid!=null?tshort(tid)+' 구단의 설득을 받아들였습니다. ':'')+o.club+'의 제안을 거절하고 올해 국내 신인 드래프트에 참가합니다.';
  hsoPost(s,'us',title,body,{quiet:true,mail:true,pid:p.id});
}

/* The May digest counts clubs that actually filed a visit, including
   practice series and tournament observers. No scouting grades are published. */
function hsoVisitMark(tid,d){
  const J=hsDir();
  if(!J||!hsoLive())return;
  const V=J.seen?.y===G.year?J.seen:(J.seen={y:G.year,clubs:{}});
  V.clubs[tid]=d;
}
function hsoVisitDigest(J,Y){
  const by=new Set(Object.keys(J.seen?.y===Y?J.seen.clubs:{}).map(Number));
  for(const [t,V] of Object.entries(G.obsVis||{})){
    const day=V[J.n];
    if(day!=null&&day<=G.day&&dobj(day).y===Y)by.add(+t);
  }
  const clubs=[...by].filter(t=>team(t)).map(t=>tshort(t));
  if(!clubs.length)return;
  hsoPost(hsDirSchool(),'visit','올해 '+clubs.length+'개 구단이 우리 부원을 관찰했습니다',
    clubs.join(' · ')+'. 훈련장 방문과 경기 관찰에서 같은 구단은 한 번만 셉니다. 관찰은 지명 약속과 다릅니다.',
    {private:true,mail:true});
}
function hsoStarVisit(s,p){
  if(!hsoOn()||!p||!s||p.team==null||!schTieStarAw(p,3))return;
  const win=(p.aw||[]).filter(a=>parseInt(a,10)>=G.year-3).at(-1);
  const title=tshort(p.team)+' '+p.name+', 모교 '+s.n+'에서 후배들과 겨울 훈련';
  const body=String(win)+' 수상 경력이 있는 선배가 모교를 찾았습니다. 모교 선수들과 비시즌 훈련을 함께했습니다.';
  hsoPost(s,'star',title,body,{tid:p.team,pid:p.id,mail:true,quiet:true});
}
/* Feature performances that can be checked against a real official box.
   Editors limit national features to two per month. A school's own private
   report can still cover its next standout. Never infer a player's ceiling. */
function hsoHeadline(S,g,d,meta){
  if(meta.lvl!=='hs'||!S.live||!hsoOn()||d!==G.day)return;
  const month=dobj(d).m, h=S.features;
  if(h?.m===month&&h.count>=2&&![g.h,g.a].includes(hsDir()?.n))return;
  let best=null;
  for(const b of g.M.values()){
    const u=b.u;
    if(u.kind==='x')continue;
    const key=u.isP?b.so>=10?b.so+'탈삼진':b.outs>=21&&!b.r?ipStr(b.outs)+'이닝 무실점':''
      :b.hr>=2?b.hr+'홈런':b.h>=4?b.h+'안타':b.rbi>=5?b.rbi+'타점':'';
    if(!key)continue;
    const pts=u.isP?b.so+b.outs/5:b.hr*4+b.h+b.rbi;
    if(!best||pts>best.pts)best={u,key,b,pts};
  }
  if(!best)return;
  const {u,b,key}=best, s=G.schools[u.sch];
  if(!s)return;
  const count=h?.m===month?h.count:0, local=count>=2;
  if(local&&!hsoUs(s))return;
  const name=u.src.n||u.src.name, stage=meta.g||amRvTN(meta.t), other=u.sch===g.a?g.h:g.a;
  const title=s.n+' '+name+', '+other+'전 '+key;
  const body=stage+' · '+g.a+' '+g.as+'–'+g.hs+' '+g.h+'. '+u.gr+'학년 '+name+'의 이날 기록은 '+amBoxTxt(b,u.isP)+'입니다.';
  S.features={m:month,count:count+1};
  hsoPost(s,'star',title,body,{private:local,pid:u.kind==='p'?u.id:undefined});
}

/* Loading a July save from before the school office was added still shows a
   pending offer. A projection never writes into a school, player or save. */
function hsoUsList(n){
  const rows=(G.hsoUS||[]).filter(x=>!n||x.sch===n);
  for(const id of G.draftClass||[]){
    const p=G.players[id], o=p?.usOff;
    if(!p?.prospect||p.college||p.hs4School||p.ovsRet||o?.y!==G.year||!G.schools?.[p.school]||n&&n!==p.school)continue;
    if(rows.some(x=>x.y===G.year&&x.id===p.id))continue;
    rows.unshift({y:G.year,d:KD(7,10),id:p.id,n:p.name,pos:posLabel(p),sch:p.school,club:o.club,bonus:o.bonus,
      state:p.usStay?'domestic':'offer'});
  }
  return rows;
}
