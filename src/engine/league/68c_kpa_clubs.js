/* Club relations use the same actual transactions and first-team box scores for every club. */
const KPA_SAL_CUT=.25, KPA_SAL_MIN=20, KPA_LOAD_GAP=28;

function kpaClubStatement(tid,kind,day,p,title,body,key){
  if(WORLD_BUILD||!kpaOn()||!team(tid))return false;
  const S=G.kpa;
  if(S.seen[key]!=null)return false;
  S.seen[key]=day;
  withRng(rngHash('kpa-club-statement',kind,tid,day,key),()=>{
    kpaRelAdd(tid,-5);
    const fresh=!prOf(tid), pr=fanAwayPr(tid,G.clubT?.[tid]);
    if(fresh&&tid!==G.user)pr.fan=50; /* review10 12-12: a club without a ledger counted as fan 50 at the gate (37_stadium); start there so the cut lowers attendance */
    pr.fan=clamp(pr.fan-2,0,100);
    pr.press=clamp(pr.press-2,0,100);
    kpaLog(kind,title,tid);
    news('리그',KPA.s+' 성명: '+title,body,0,{tid,ref:p.id});
    if(tid===ME())mail(KPA.name,'선수협이 우리 구단에 개선을 요구했습니다',body,{kind:'리그',ref:p.id});
  });
  return true;
}

function applyRenewalPay(p,salary,season){
  const previous=p.sal;
  p.sal=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),salary);
  kpaSalarySettled(p,previous,season);
}

function kpaSalarySettled(p,previous,season){
  if(WORLD_BUILD||!kpaOn()||!kpaActive(p)||p.faC||p.ext||p.ctEnd===season||!Number.isFinite(previous)||!Number.isFinite(p.sal))return false;
  const loss=previous-p.sal;
  if(loss<KPA_SAL_MIN||loss<previous*KPA_SAL_CUT)return false;
  const percent=Math.round(loss/previous*100), tid=p.team;
  return kpaClubStatement(tid,'salary',G.day,p,`${tshort(tid)}, ${p.name} 연봉 ${percent}% 삭감`,
    `${KPA.s}는 ${money(previous)}에서 ${money(p.sal)}로 줄어든 연봉의 산정 근거와 구단의 설명을 요구했습니다.`,
    'salary:'+season+':'+p.id);
}

function kpaGameLoad(day,g,base){
  if(WORLD_BUILD||!kpaOn()||day<G.cal.open||day>G.cal.end)return;
  const S=G.kpa;
  for(const s of [g.S.h,g.S.a]){
    const key='workload:'+s.tid;
    if(day-(S.cd[key]??-999)<KPA_LOAD_GAP)continue;
    for(const id of s.pitchers){
      const p=G.players[id], line=s.box.get(id);
      if(!p||p.team!==s.tid||p.retY!=null||!line)continue;
      const pc=Math.max(0,(line.pc||0)-(base?base.get(id)||0:line.pc0||0));
      const starter=id===s.sp?.id, streak=consecDays(p,day)+1;
      const short=starter&&(p.lsD||[]).some(d=>d<day&&day-d<4);
      const startLoad=starter&&(pc>=125||pc>=115&&short), reliefLoad=!starter&&pc>=18&&streak>=4&&pc7(p,day+1)>=70;
      if(!startLoad&&!reliefLoad)continue;
      const facts=starter?`선발 ${pc}구${short?' · 직전 선발 뒤 휴식 2일 이하':''}`:`${streak}일 연속 등판 · 이날 ${pc}구`;
      const title=`${tshort(s.tid)}, ${p.name} 투수 혹사 논란`;
      const body=`${facts}. ${KPA.s}는 선수의 건강을 우선하고 충분한 휴식을 보장하라고 요구했습니다.`;
      if(kpaClubStatement(s.tid,'workload',day,p,title,body,key+':'+day))S.cd[key]=day;
      break;
    }
  }
}

function kpaClubMeetings(day,slot){
  if(WORLD_BUILD||!kpaOn())return;
  const S=G.kpa, key=G.year+':'+slot;
  kpaRepsCheck(S,false);
  for(const t of G.teams){
    const prev=S.meet?.[t.id], p=G.players[S.reps[t.id]];
    if(!p||prev?.key===key)continue;
    const from=prev?.day??day-150;
    const last=S.concern?.[t.id], concern=last&&last.d>from&&last.d<=day?last:null;
    const prior=prev?.pid===p.id?prev.score:50;
    const score=clamp(Math.round((prior+kpaRel(t.id))/2)+(concern?-5:5),0,100);
    const mood=kpaMood(t.id,score>=55?1:score<=45?-1:0,'선수 대표 면담');
    const gm=t.id===ME()?meName():t.gm?.name;
    const topic=concern?.t||'선수단 휴식과 계약 협상';
    const row={key,day,pid:p.id,name:p.name,gm:gm||'단장대행',score,topic,mood};
    (S.meet??={})[t.id]=row;
    if(t.id===ME())mail(KPA.name,`${p.name} 선수 대표와 면담을 마쳤습니다`,
      `${row.gm} 단장과 ${p.name} 대표가 ${topic} 문제를 논의했습니다. 대표와의 관계는 ${score}점입니다.${mood?' 국내 선수 사기 '+(mood>0?'+':'')+mood+'.':''}`,{kind:'리그',ref:p.id});
  }
}

function kpaWinterAward(y,E){
  if(WORLD_BUILD||!kpaOn()||G.kpa.award?.y>=y)return;
  G.kpa.award={y,day:E.done,winners:E.winners.map(({id,name,t,label})=>({id,name,t,label}))};
  kpaLog('award',`${y}년 선수 투표 시상식 · 수상 ${E.winners.length}건 발표`,null);
}
