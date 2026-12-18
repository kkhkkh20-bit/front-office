/* A referral competes for an existing scout's attention. It cannot start
   a visit, imply a grade, assign a signing right or unlock school funding. */
const HSR_LIMIT=2, HSR_DIRECT=28, HSR_RECALL=365;
const HSR_ATTR={so:'탈삼진',ctl:'제구',long:'이닝 소화',base:'출루',power:'장타',run:'주루'};
const HSR_TOPICS={review:'경기 복기',work:'훈련 습관',team:'팀에서 맡은 역할'};
const HSR_STATES={sent:'검토 중',pass:'관찰 보류',watch:'관찰 예정',miss:'일정 불발',seen:'관찰 완료',ask:'면담 요청',no:'면담 사양',due:'면담 기한 만료',book:'면담 확정',met:'면담 완료',left:'추천 종료'};
const hsrRows=(s,y=G.year)=>(s?.hso?.refs||[]).filter(r=>r.y===y);
const hsrLook=r=>r.state==='watch'||r.state==='met'&&!r.second;
const hsrNow=(r,d=G.day)=>r.y===G.year&&hsrLook(r)&&d>=r.start&&d<=r.until;
const hsrLabel=r=>r.direct?'현장 어필':'구단 추천';
const hsrOffice=()=>hsoOn()&&!G.unemp&&ME()>=0&&userRole()==='pro';
const hsrSame=(a,b)=>String(a)===String(b);
const hsrRefs=s=>s?.hso?.refs||[];
function hsrPeople(s){
  if(!s||!hsoOn())return [];
  const out=hsoStudents(s.n).map(x=>{
    const y=G.year, o=x.o, gr=hsqGr(x), isP=hsqIsP(x);
    const st=x.k==='p'?o.amY?.find(z=>z.y===y&&!z.syn):hsnLine({kind:x.k,src:o},y,s.n);
    const blocked=Math.max(hsqXOut(x),o.ig===y?dnum(y,6,1):0);
    const consent=hsqU('refOK',s.n,x.id,y)<.88;
    const line=hsrLine(isP,st);
    const why=blocked>=G.day?'부상·출전 제한 중입니다.':!line?'올해 공식전 기록이 필요합니다.':
      !consent?'선수 또는 보호자가 자료 공유를 원하지 않습니다.':
      hsrRows(s).some(z=>hsrSame(z.id,x.id))?'올해 이미 소개한 선수입니다.':'';
    return {id:x.id,k:x.k,n:x.n,gr,isP,pos:isP?'투수':o.pos||'야수',st,line,why,
      strengths:line?hsrStrengths(isP,st):[]};
  });
  return out.sort((a,b)=>+!!a.why-+!!b.why||b.gr-a.gr||(b.strengths[0]?.pts||0)-(a.strengths[0]?.pts||0)||a.n.localeCompare(b.n,'ko'));
}
function hsrLine(isP,z){
  if(!z||!(z.g>0)||!(isP?z.outs>0:z.pa>0))return '';
  return z.g+'경기 · '+(isP?hsnIp(z.outs)+'이닝 · '+z.so+'탈삼진 · '+z.bb+'볼넷':
    z.pa+'타석 · '+z.h+'안타 · '+z.hr+'홈런 · '+z.sb+'도루');
}
/* Scores use only this season's official record and shrink small samples.
   They rank arguments in the letter, never a player's tools or potential. */
function hsrStrengths(isP,z){
  const a=[];
  const add=(k,txt,v,w)=>a.push({k,txt,pts:Math.round(clamp(v,0,1)*Math.min(w,1)*100)});
  if(isP){
    const f=Math.max(z.bf||0,z.outs), w=f/32;
    add('so',f+'타자 상대 '+z.so+'탈삼진',z.so/f*3,w);
    add('ctl',f+'타자 상대 '+z.bb+'볼넷',1-z.bb/f*4,w);
    add('long',z.g+'경기 '+hsnIp(z.outs)+'이닝',z.outs/z.g/18,z.outs/30);
  }else{
    const on=z.h+z.bb+z.hbp, xb=z.d+z.tr+z.hr;
    add('base',z.pa+'타석 · 안타·볼넷·사구 '+on+'개',on/z.pa*2,z.pa/18);
    add('power','2루타 '+z.d+'개 · 3루타 '+z.tr+'개 · 홈런 '+z.hr+'개',(xb+z.hr)/z.pa*6,z.pa/18);
    add('run',z.sb+'도루 · 실패 '+z.cs+'회',z.sb/4,z.sb/Math.max(1,z.sb+z.cs));
  }
  return a.sort((u,v)=>v.pts-u.pts);
}
function hsrRemember(s,tid,sc,d,via){
  if(!s||!hsoLive()||!sc?.name||sc.id==null||d!==G.day)return;
  const o=hsoState(s), C=o.contacts||(o.contacts={});
  // The first person who came to school or saw a game on this date.
  if(!C[tid]||C[tid].d<d)C[tid]={d,sid:sc.id,n:sc.name,via};
}
// After a GM becomes a school director, G.user still points at the
// previous employer. Its actual scouts stay with the team's new AI front
// office. Never expose its private reports / trip approvals to the director.
const hsrActiveClub=tid=>tid!==G.user||!G.unemp||hsoLive()&&!!hsDir()?.n;
function hsrPriorJob(s,tid){
  const last=G.unemp;
  if(hsoUs(s)&&last?.from===tid&&['fired','fire','resign','leave','expire'].includes(last.k)&&
      Number.isFinite(last.since)&&last.since<=G.day&&G.day-last.since<=HSR_RECALL)return '운영 이사 전 소속 구단';
  // The same documented professional stints count for staff at every school.
  for(const c of [s.coach,s.cpAssist,...(s.hso?.a||[])]){
    const ch=c?.cp?.ch||c?.ch;
    if(!Array.isArray(ch))continue;
    const held=ch.some(r=>Array.isArray(r)&&(r[2]==='p'||r[2]==='m')&&r[3]===tid&&r[1]>=G.year-1&&r[1]<=G.year);
    if(held)return (c.nm||c.name||'지도자')+' 전 소속 구단';
  }
  return '';
}
function hsrScouts(s,tid){
  if(!s||!hsrActiveClub(tid))return [];
  const area=areaDef(s.area);
  return clubAmScouts(tid).filter(sc=>sc.region===area?.reg&&sc.id!=null&&sc.name);
}
function hsrClubs(s,players){
  if(!hsoOn()||!s)return [];
  const home=amHomeClub(s)?.id, alumni=hsoAlumni(s,players), rows=[];
  for(const t of G.teams){
    const tid=t.id, sc=hsrScouts(s,tid);
    if(!sc.length)continue;
    const a=alumni.find(p=>p.tid===tid), v=s.hso?.contacts?.[tid], tie=schTieOf(s,tid);
    const visit=Math.max(v?.d??-Infinity,G.obsVis?.[tid]?.[s.n]??-Infinity);
    const near=visit<=G.day&&G.day-visit<=HSR_RECALL;
    const reasons=[];
    if(tid===home)reasons.push('연고 협력 구단');
    if(a)reasons.push('현역 동문 '+a.n);
    const job=hsrPriorJob(s,tid);
    if(job)reasons.push(job);
    const network=hsdNetwork(s,tid);
    if(network)reasons.push('단장 인맥 · 자동 관찰 검토 +'+network+'%p');
    if(tie?.c>=G.year-1)reasons.push(tie.c+'년 코칭 클리닉');
    if(tie?.p>=G.year-1)reasons.push(tie.p+'년 2군 교류전');
    if(near)reasons.push((dobj(visit).y===G.year?'':dobj(visit).y+'년 ')+dmd(visit)+' '+(v?.d===visit?v.via:'학교 방문'));
    if(!reasons.length)continue;
    // A remembered visit still permits a formal letter after the scout moves.
    // A direct conversation must name a recent visitor still on the same beat.
    const recent=v&&v.d<=G.day&&G.day-v.d<=HSR_DIRECT&&sc.find(x=>hsrSame(x.id,v.sid)&&x.name===v.n);
    const person=recent||sc[0];
    rows.push({tid,who:person.name,sid:person.id,reasons,direct:!!recent,d:recent?v.d:null,home:tid===home});
  }
  return rows.sort((a,b)=>+b.direct-+a.direct||+b.home-+a.home||b.reasons.length-a.reasons.length||a.tid-b.tid);
}
function hsrCan(s,p,c,mode,k){
  if(!hsoLive()||!s||G.schools[s.n]!==s)return '시즌이 시작된 뒤 신청하세요.';
  if(G.day<dnum(G.year,3,1)||G.day>dnum(G.year,7,31))return '선수 소개는 3월 1일부터 7월 31일까지입니다.';
  if(hsrRows(s).length>=HSR_LIMIT)return '올해 두 명을 모두 소개했습니다.';
  if(!p||p.why)return p?.why||'우리 학교 부원을 선택하세요.';
  if(!c)return '연고, 동문, 근무, 교류나 방문 기록이 있는 구단을 선택하세요.';
  if(mode!=='letter'&&mode!=='field')return '소개 방식을 다시 확인하세요.';
  if(mode==='field'&&!c.direct)return '최근 28일 내에 우리 학교를 본 담당 스카우트가 없습니다.';
  if(!p.strengths.some(x=>x.k===k))return '공식 기록에서 강조할 내용을 선택하세요.';
  return '';
}
function hsrNote(s,r,title,body,urgent=false){
  if(!hsoUs(s))return;
  hsoPost(s,'ref',r.n+' · '+tshort(r.tid)+' '+title,body,{private:true,mail:urgent});
}
function hsrSubmit(s,id,tid,mode,k,expected){
  if(!hsoOn()||!s)return '추천할 학교가 없습니다.';
  const p=hsrPeople(s).find(x=>hsrSame(x.id,id)), c=hsrClubs(s).find(v=>v.tid===tid);
  const why=hsrCan(s,p,c,mode,k); if(why)return why;
  if(expected!=null&&!hsrSame(c.sid,expected))return '구단의 담당자가 바뀌었습니다. 다시 확인하세요.';
  const detail=p.strengths.find(x=>x.k===k), direct=mode==='field', y=G.year;
  const r={y,d:G.day,tid,id:p.id,n:p.n,g:p.gr,pos:p.pos,isP:p.isP,sch:s.n,
    key:String(rngHash('hs-ref',s.n,y,p.id,tid,G.day)),k,line:p.line,txt:detail.txt,pts:detail.pts,
    network:hsdNetwork(s,tid),direct,sid:c.sid,sc:c.who,via:direct?dmd(c.d)+' 현장 관찰':c.reasons[0],
    state:'sent',reply:G.day+(direct?2:5)};
  const o=hsoState(s);
  o.refs=[r,...hsrRefs(s).filter(v=>v.y>=y-2)].slice(0,HSR_LIMIT*3);
  hsrNote(s,r,hsrLabel(r)+' 접수',c.who+' 스카우트에게 '+detail.txt+' 기록을 전달했습니다. '+dmd(r.reply)+'까지 답변을 기다립니다.');
  return '';
}

function hsrMember(s,r){
  const x=hsoStudents(s.n).find(v=>hsrSame(v.id,r.id)&&v.n===r.n);
  if(!x||x.k==='p'&&(G.players[x.id]!==x.o||x.o.team!=null||!x.o.prospect))return null;
  if(x.k==='e'&&x.o.s!==s.n)return null;
  return x;
}
function hsrClear(x){
  return !!x&&hsqXOut(x)<G.day&&!(x.o.ig===G.year&&G.day<=dnum(G.year,6,1));
}
function hsrClose(s,r,state,body){
  r.state=state; r.end=G.day;
  hsrNote(s,r,HSR_STATES[state],body);
}
function hsrReview(s,r,decision){
  if(r.state!=='sent'||G.day>r.reply||!hsrRows(s).includes(r))return '추천서를 검토할 기간이 지났습니다.';
  const sc=hsrScouts(s,r.tid);
  if(!hsrMember(s,r)||!sc.length){
    hsrClose(s,r,'left','선수 소속이나 구단 담당 권역이 달라져 자료 검토를 종료했습니다.');
    return '';
  }
  const who=sc.find(x=>hsrSame(x.id,r.sid))||sc[0];
  const chance=.32+.36*r.pts/100+(r.g===3?.12:0)+(r.direct?.10:0)+(r.network||0)/100;
  const ok=decision==='watch'||decision==='auto'&&hsqU('refReply',r.key)<chance;
  if(!ok){
    hsrClose(s,r,'pass','구단이 올해는 기존 관찰 일정을 유지하기로 했습니다. 선수 평가와 학교 후원에는 불이익이 없습니다.');
    return '';
  }
  r.state='watch'; r.start=G.day;
  r.until=Math.min(G.day+42,dnum(G.year,8,25));
  r.sc=who.name; r.sid=who.id;
  hsrNote(s,r,'관찰 예정',r.sc+' 스카우트가 '+HSR_ATTR[r.k]+' 기록을 확인했습니다. '+dmd(r.until)+'까지 학교 방문과 대회 출장을 검토합니다.');
  return '';
}
/* A letter can change *where* a scout goes but never the total number of
   available school visits, the 28-day cooldown or a manual assignment. */
function hsrWeight(s,tid,d,id){
  const refs=s?.hso?.refs;
  if(!refs||!hsoLive())return 0;
  let w=0;
  for(const r of refs){
    if(r.tid!==tid||!hsrNow(r,d)||id!=null&&!hsrSame(id,r.id))continue;
    w=Math.max(w,r.state==='met'?.88:r.direct?1.75:1.32);
  }
  return w;
}
function hsrObserve(s,tid,sc,d,via,id,box){
  if(!s||!hsoLive()||d!==G.day||!sc?.name)return;
  hsrRemember(s,tid,sc,d,via);
  if(!hsrWeight(s,tid,d,id))return;
  if(id==null&&(hsqOffDay(d)||hsoExam(dobj(d))||G.amL?.lgD?.includes(d)||hsoSchedule([s.n]).occupied.has(d)))return;
  for(const r of hsrRows(s)){
    if(r.tid!==tid||!hsrNow(r,d)||r.ob?.d===d||id!=null&&!hsrSame(r.id,id))continue;
    const x=hsrMember(s,r);
    if(!hsrClear(x))continue;
    const entry={d,via,sid:sc.id,n:sc.name};
    if(box)entry.box=box;
    if(r.state==='met'){
      r.second=entry;
      hsrNote(s,r,'면담 뒤 재관찰',sc.name+' 스카우트가 '+via+'에서 '+r.n+' 선수의 '+HSR_ATTR[r.k]+' 항목을 다시 확인했습니다.');
      continue;
    }
    r.ob=entry;
    const body=sc.name+' 스카우트가 '+via+'에서 '+r.n+' 선수를 관찰했습니다.'+(box?' '+box+'.':'');
    const consent=hsqU('refMeet',r.key)<.83;
    if(!consent||d>dnum(G.year,8,19)||hsqU('refAsk',r.key)>.44+.40*r.pts/100){
      hsrClose(s,r,'seen',body+' 추가 면담 일정은 없습니다.');
      continue;
    }
    r.state='ask'; r.due=Math.min(d+10,dnum(G.year,8,24)); r.consent=true;
    if(!hsrSlot(s,r)){
      delete r.consent; delete r.due;
      hsrClose(s,r,'seen',body+' 시험과 경기 일정을 피해 만날 수 있는 날이 없어 면담은 진행하지 않습니다.');
      continue;
    }
    hsrNote(s,r,'스카우트 면담 요청',body+' 선수와 보호자가 동의했습니다. '+dmd(r.due)+'까지 운영실 › 선수 추천에서 방과 후 면담 일정을 정하세요.',true);
  }
}
/* QC 12-18 #2: one check for an amateur scout's day, used both ways: a personal test (70_combine) and a confirmed referral
   interview never share a scout's day. Returns the reason, or ''. skip: the interview being checked. */
function amScoutBusy(tid,sid,d,skip){
  if(combineBusy(tid,sid,d))return 'test';
  for(const school of Object.values(G.schools||{})){
    if(!school.hso?.refs)continue;
    if(school.hso.refs.some(x=>x!==skip&&x.tid===tid&&x.at===d&&hsrSame(x.ob?.sid,sid)&&['book','met'].includes(x.state)))return 'ref';
  }
  return '';
}
function hsrBusy(r,d){ return !!amScoutBusy(r.tid,r.ob.sid,d,r); }
/* QC 12-18 #4: the school's own schedule without this interview (hsoSchedule counts booked interviews as occupied days) */
function hsrSched(s,r){ const st=r.state; r.state='_chk'; try{ return hsoSchedule([s.n]); }finally{ r.state=st; } }
/* why day d does not work for this interview, or '' */
function hsrDayWhy(s,r,d,schedule){
  const dt=dobj(d);
  if(dt.w===0||dt.w===6)return '주말';
  if(hsoExam(dt))return '시험 기간';
  if((schedule||hsrSched(s,r)).occupied.has(d))return '학교';
  if(G.amL?.lgD?.includes(d))return '주말리그 경기';
  if(hsqOffDay(d))return '학교 휴무';
  if(hsrBusy(r,d))return '스카우트의 다른';
  return '';
}
function hsrSlot(s,r){
  if(!r?.consent||!r.ob||r.state!=='ask'||G.day>r.due)return null;
  const schedule=hsoSchedule([s.n]);
  // A June request must be bookable for the first school day after exams.
  for(let d=G.day+1;d<=Math.min(G.day+35,dnum(G.year,8,31));d++){
    if(!hsrDayWhy(s,r,d,schedule))return d;
  }
  return null;
}
function hsrMeet(s,key,k,expected){
  const r=hsrRows(s).find(x=>x.key===key);
  if(!r||r.state!=='ask'||G.day>r.due)return '답변 기한이 지났거나 이미 처리한 면담입니다.';
  if(k==='no'){
    hsrClose(s,r,'no','이번 면담을 사양했습니다. 이미 마친 관찰은 그대로 남습니다.');
    return '';
  }
  if(!Object.hasOwn(HSR_TOPICS,k)||!r.consent||!hsrClear(hsrMember(s,r)))return '선수의 참여 가능 여부와 동의를 확인하세요.';
  if(!clubAmScouts(r.tid).some(x=>hsrSame(x.id,r.ob.sid)&&x.name===r.ob.n))return '관찰한 스카우트의 소속이 바뀌었습니다.';
  const d=hsrSlot(s,r);
  if(!d||expected!=null&&!hsrSame(d,expected))return '면담 가능한 날짜를 다시 확인하세요.';
  r.state='book';r.topic=k;r.at=d;
  hsrNote(s,r,'면담 확정',dmd(d)+' 방과 후 지도자 동석 영상 면담 · '+HSR_TOPICS[k]);
  return '';
}
/* Only non-sensitive questions. The school and the receiving club retain the
   conversation. Public interviews are a separate opt-in through the press desk. */
function hsrTalk(r){
  const p=r.isP;
  const traits={
    so:['삼진이 필요할 때 어떻게 승부하나요?','두 스트라이크 뒤에 급해지면 공이 몰려요. 포수가 어디에 앉는지 끝까지 보려고 해요.'],
    ctl:['볼이 연달아 나오면 어떻게 하나요?','주자가 있어도 한 번 숨을 고르고, 제일 자신 있는 공으로 스트라이크부터 잡으려고 해요.'],
    long:['긴 이닝을 던질 때 무엇을 확인하나요?','이닝이 끝나면 포수랑 먼저 이야기해요. 팔이 무거워지면 숨기지 않고 코치님께 말씀드려요.'],
    base:['타석에 서기 전에는 뭘 보나요?','앞 타자 때 투수의 공을 봐요. 제가 칠 수 있는 코스를 하나 정해 두면 벗어난 공에 손이 덜 나가요.'],
    power:['장타를 노릴 때 달라지는 게 있나요?','세게 치려다 앞쪽 어깨가 빨리 열릴 때가 있어요. 공이 올 때까지 기다렸다가 중심에 맞히는 게 먼저예요.'],
    run:['뛸 타이밍은 언제 정하나요?','벤치 사인을 확인하고 투수의 첫 동작을 봐요. 포수 송구도 중요하지만 귀루부터 놓치지 않으려고 해요.']
  };
  if(r.topic==='review')return traits[r.k];
  if(r.topic==='work')return p?['요즘 훈련에서 신경 쓰는 부분은요?','불펜에서 포수가 요구한 위치와 실제로 간 위치를 적어요. 피곤할 때 어느 쪽으로 빗나가는지 보고 있어요.']:
    ['다음 경기를 어떻게 준비하나요?','지난 타석을 적어 놓고 배트가 늦었던 공부터 확인해요. 훈련할 때는 한 번에 한 가지만 고쳐요.'];
  return p?['마운드를 내려온 뒤에는 무엇을 하나요?','다음 투수한테 타자가 어떤 공에 반응했는지 얘기해 줘요. 제가 던질 때 놓친 것도 포수한테 물어봐요.']:
    ['타석 밖에서 동료를 어떻게 돕나요?','벤치로 돌아오면 타석에서 본 공을 다음 타자에게 알려 줘요. 수비 때는 아웃 수를 옆 친구랑 먼저 맞춰요.'];
}
function hsrInterview(s,r){
  const x=hsrMember(s,r), sc=clubAmScouts(r.tid).find(v=>hsrSame(v.id,r.ob.sid)&&v.name===r.ob.n);
  if(r.at!==G.day||!sc||!r.consent||!hsrClear(x)){
    hsrClose(s,r,'seen','선수와 스카우트의 일정을 맞추지 못해 면담을 취소했습니다. 관찰 기록은 남습니다.');
    return;
  }
  /* QC 12-18 #4: the day is checked again against the school schedule (a game or event added after booking): postpone, else cancel */
  const why=hsrDayWhy(s,r,G.day);
  if(why){
    const schedule=hsrSched(s,r);
    let nd=null;
    for(let d=G.day+1;d<=Math.min(G.day+14,dnum(G.year,8,31));d++)if(!hsrDayWhy(s,r,d,schedule)){ nd=d; break; }
    if(nd){
      r.at=nd;
      hsrNote(s,r,'면담 연기',dmd(G.day)+' 면담이 '+why+' 일정과 겹쳐 '+dmd(nd)+' 방과 후로 미뤘습니다.',true);
    }
    else hsrClose(s,r,'seen',dmd(G.day)+' 면담이 '+why+' 일정과 겹치고, 2주 안(8월 말까지)에 다시 잡을 날이 없어 취소했습니다. 관찰 기록은 남습니다.');
    return;
  }
  r.state='met'; r.start=G.day+1; r.until=Math.min(G.day+28,dnum(G.year,8,31));
  const [q,a]=hsrTalk(r);
  hsrNote(s,r,'면담 완료',sc.name+' 스카우트가 물었습니다. “'+q+'” '+r.n+' “'+a+'”',true);
}

function hsrInbox(tid=ME()){
  if(!hsoOn()||tid==null||tid<0)return [];
  return Object.values(G.schools).flatMap(s=>hsrRows(s).filter(r=>r.tid===tid))
    .sort((a,b)=>+(b.state==='sent')-+(a.state==='sent')||b.d-a.d||a.sch.localeCompare(b.sch,'ko'));
}
function hsrRespond(tid,key,d,decision){
  if(!hsrOffice()||ME()!==tid||G.day!==d||!['watch','pass'].includes(decision))return '구단과 검토 날짜를 다시 확인하세요.';
  const r=hsrInbox(tid).find(x=>x.key===key);
  if(!r)return '우리 구단에 온 추천서가 아닙니다.';
  return hsrReview(G.schools[r.sch],r,decision);
}
function hsrDirectorAi(s){
  const rows=hsrRows(s);
  if(rows.length>=HSR_LIMIT||rows.some(r=>r.d===G.day))return;
  const p=hsrPeople(s).filter(x=>!x.why)
    .sort((a,b)=>b.strengths[0].pts-a.strengths[0].pts+(b.gr-a.gr)*14)[0];
  if(!p||p.strengths[0].pts<25)return;
  const options=hsrClubs(s).map(c=>({c,v:hsqU('refClub',G.year,s.n,p.id,c.tid)+
    (c.direct?.35:0)+(c.home?.16:0)-(rows.some(x=>x.tid===c.tid)?.55:0)}));
  const c=options.sort((a,b)=>b.v-a.v)[0]?.c;
  if(!c)return;
  hsrSubmit(s,p.id,c.tid,c.direct?'field':'letter',p.strengths[0].k,c.sid);
}
function hsrDay(dt){
  if(!hsoLive()||dt.m<3||dt.m>9)return;
  let sent=0;
  for(const s of Object.values(G.schools)){
    const ai=!hsoUs(s);
    if(ai&&(dt.m===4||dt.m===6)&&dt.d===1+Math.floor(hsqU('refDay',G.year,dt.m,s.n)*(dt.m===6?8:24))){
      hsrDirectorAi(s);
    }
    for(const r of hsrRefs(s)){
      if(r.y!==G.year)continue;
      if(r.state==='sent'){
        if(r.d===G.day&&r.tid===ME()&&!r.notice){sent++;r.notice=true;}
        if(G.day===r.reply)hsrReview(s,r,'auto');
        else if(G.day>r.reply)hsrClose(s,r,'miss','회신 기간이 지나 이번 소개를 마쳤습니다.');
      }
      if(r.state==='watch'&&G.day>r.until)hsrClose(s,r,'miss','담당 스카우트가 일정 안에 선수를 직접 보지 못했습니다.');
      if(r.state==='ask'){
        if(G.day>r.due)hsrClose(s,r,'due','기한 안에 면담을 확정하지 않아 진행하지 않습니다.');
        else if(ai){
          const v=hsqU('refTopic',r.key);
          hsrMeet(s,r.key,v<.08?'no':v<.50?'review':v<.75?'work':'team');
        }
      }
      if(r.state==='book'&&r.at<=G.day)hsrInterview(s,r);
    }
  }
  if(sent&&hsrOffice()){
    const fresh=hsrInbox().filter(x=>x.state==='sent'&&x.d===G.day);
    const names=fresh.map(x=>x.sch+' '+x.n+'('+HSR_ATTR[x.k]+')').join(', ');
    mail('스카우트팀','고교 추천 선수 '+sent+'명',names+'. 추천서에 답하지 않으면 회신 기한에 담당 스카우트가 판단합니다.',{kind:'스카우트',acts:[{l:'추천서 검토',a:'amDesk',v:'refs'}]});
  }
}

/* A club can use its ordinary Wednesday visits for a referred player. Give a
   pending request more weight as the deadline approaches. The trip planner
   still compares games, other schools and priority players and respects the
   user's manual assignment. Only a real outing produces an observation. */
function hsrPlanRefs(tid,w0){
  const end=w0+6, wed=w0+2;
  if(!hsoLive()||end<dnum(G.year,3,1)||w0>dnum(G.year,8,31))return null;
  const out={campus:{},event:{}};
  const clear=wed>=G.day&&!hsqOffDay(wed)&&!hsoExam(dobj(wed))&&!G.amL?.lgD?.includes(wed);
  for(const s of Object.values(G.schools)){
    if(!s.hso?.refs)continue;
    for(const r of s.hso.refs){
      if(r.tid!==tid||r.y!==G.year||!hsrLook(r)||r.start>end||r.until<Math.max(w0,G.day))continue;
      const v=r.state==='met'?.60:r.direct?1.55:1.15;
      out.event[s.n]=Math.max(out.event[s.n]||0,v);
      if(!clear||!hsrNow(r,wed)||wed-(G.obsVis?.[tid]?.[s.n]??-Infinity)<OBS_GAP)continue;
      const reg=areaDef(s.area)?.reg;
      if(!reg||hsoSchedule([s.n]).occupied.has(wed))continue;
      const score=v+Math.min(3,(wed-r.start)*.11);
      out.campus[reg]=Math.max(out.campus[reg]||0,score);
    }
  }
  return out;
}
/* Ordinary members aren't in the draft prospect feed. Keep a temporary list
   of their real box lines just for their own scouting department. */
function hsrDepthBox(g,d,meta){
  if(!hsoLive()||meta.lvl!=='hs'||d!==G.day)return;
  for(const n of [g.h,g.a]){
    const s=G.schools?.[n];
    if(!s?.hso?.refs)continue;
    for(const r of s.hso.refs){
      if(!hsrNow(r,d)||typeof r.id!=='string')continue;
      const b=[...g.M.values()].find(v=>v.u.kind==='f'&&v.u.sch===n&&v.u.id===r.id);
      if(!b)continue;
      const rec={id:r.id,tid:r.tid,kind:'f',sch:n,b:amBoxTxt(b,b.u.isP),ev:meta.g?'wl:'+meta.g:meta.t,gk:g.h+'-'+g.a};
      (_amToday.refs||(_amToday.refs=[])).push(rec);
    }
  }
}
function hsrSeeDepth(x,tid,sc,d,k){
  const s=G.schools?.[x.sch];
  if(tid!==x.tid||!hsrWeight(s,tid,d,x.id))return;
  const r=hsrRows(s).find(r=>r.tid===tid&&r.id===x.id);
  const m=r&&hsrMember(s,r);
  if(m?.k!=='f'||!hsrClear(m)||r.ob?.d===d)return;
  const ob=amFS().ob, v=ob[x.id]||(ob[x.id]={});
  v[tid]=Math.min(OBS_MAX,Math.round(((v[tid]||0)+TRIP_OTHER)*100)/100);
  hsrObserve(s,tid,sc,d,tripName(k),x.id,x.b);
  _amFE=null;
}

/* Link only the same player in the same graduating year. The report points
   to the career chosen by hs4Finish, including a converted depth member. */
function hsrLinkSenior(out,school,id,row,y){
  const s=G.schools?.[school];
  if(!s?.hso?.refs?.length)return;
  const before=G.players[id]?.amDep;
  for(const r of s.hso.refs){
    if(r.outcome||r.y+3-r.g!==y||r.sch!==school)continue;
    if(r.id===id||before!=null&&r.id===before)out.push({s,r,row});
  }
}
function hsrGraduate(reports,y){
  for(const {s,r,row} of reports){
    const [id,,k,place,,kind]=row;
    const pick=k==='pro'?G.dlog?.[y]?.find(x=>x.id===id):null;
    const name=pick?tshort(pick.t)+' 지명':k==='college'?place+(kind==='team'?' 야구부':' 일반 진학'):
      k==='overseas'?place+' 해외 직행':HS4_PATH[k];
    if(!name||r.outcome)continue;
    r.outcome={id,y,k,name};
    if(pick)r.outcome.tid=pick.t;
    hsrNote(s,r,'졸업 후 진로',r.y+'년에 소개한 '+r.n+' 선수의 진로가 정해졌습니다. '+name+'.');
  }
}
