/* ===== 12-19 overseas managers for domestic clubs (cafe 12-19: hire a foreign manager who brings his own coaches) =====
   - A club meets an overseas agency (35j AGC) and asks it to introduce manager candidates from that agency's region. The candidates join
     the domestic manager market (G.mmarket) and are hired through the normal hireMgr path (contract, promises, clan option).
   - Each candidate asks to bring 1~3 of his own coaches (his clan, built like mkClan but overseas). Taking the clan hires them with him
     (hireClan). Declining costs some of his trust in the GM. Clan coaches carry c.ovc and leave with him more often (89b clanLeave).
   - Adaptation: in the first season he works, the effect code (mgrFx, 24n) reads his abilities slightly lower, and his clan coaches
     coach slightly lower (effC, 24_coaches). Screens show only a stage word, never a number.
   - AI clubs use the same generator, rarely (rebuilding plan, or an in-season firing after a poor run), inside aiMgrHire after the
     normal pick draw (that draw is kept, so the main stream is not shifted before the choice), and pay the same agency fee.
   Every new draw runs under withRng(rngHash(...)); the name registry is saved and restored like refreshMgrMarket. Nothing runs while the
   world is built. Old saves need no migration (no field until a candidate is introduced). No real people's names (wpsName). */
const OVM={v:1,rel:30,aiP:.06,coachDrop:2,pull:{prep:.3,early:.3,late:.15}};
const OVM_REG={us:{lg:'MLB',nat:['미국'],role:'빅리그'},la:{lg:'LMB',nat:['도미니카','베네수엘라','멕시코'],role:'멕시코 리그'},jp:{lg:'NPB',nat:['일본'],role:'일본 리그'},
  tw:{lg:'CPBL',nat:['대만'],role:'대만 리그'},au:{lg:'ABL',nat:['호주'],role:'호주 리그'}};
const OVM_STAGE={prep:'적응 준비',early:'적응 중',late:'거의 적응',done:'적응 완료'};
/* keep the domestic name registry as it was (same as refreshMgrMarket's withMarketRng) */
function ovmQuiet(seed,make){
  const names=_nmSet,nameDay=_nmDay,allNames=_nmAll,nameCount=G.nmK;
  _nmSet=names&&new Set(names);
  _nmAll={...allNames,s:allNames.s&&new Set(allNames.s)};
  try{ return withRng(seed,make); }
  finally{ _nmSet=names;_nmDay=nameDay;_nmAll=allNames; if(nameCount===undefined)delete G.nmK; else G.nmK=nameCount; }
}
const ovmBuilding=()=>typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0;
/* one overseas manager with his clan; k = agency key, i = index within that agency's year */
function ovmMake(k,y,i,tid){
  const a=agcDef(k);
  if(!a)return null;
  const RG=OVM_REG[a.reg]||OVM_REG.us;
  return ovmQuiet(rngHash('ovm1219',k,y,i,tid),()=>{
    const m=mkMgr(),used=new Set();
    m.id='ovm'+rngHash('ovm-id',k,y,i,tid);
    m.name=wpsName(a.reg==='la'?'la':a.reg,used);
    m.fame=clamp(m.fame+ri(4,14),20,95);
    m.sal=round5(clamp(m.sal*1.25,220,1400));
    m.age=clamp(m.age+ri(0,4),45,66);
    const nat=pick(RG.nat),yrs=ri(4,14);
    m.career=`${RG.role} ${pick(['감독','수석코치','감독 대행','마이너리그 감독'])} 출신 · ${nat} · 지도자 경력 ${yrs+ri(4,10)}년`;
    m.ovm={v:OVM.v,agc:k,reg:a.reg,lg:RG.lg,nat,y,ask:0};
    const n=1+(m.fame>=70?2:m.fame>=50?1:0);
    const pool=['pc','bc','dc','cc'],roles=['hc'];
    while(roles.length<n&&pool.length)roles.push(pool.splice(Math.floor(R()*pool.length),1)[0]);
    m.clan=roles.map(r=>{ const c=mkCoach(r,{clan:m.id,boost:3}); c.name=wpsName(a.reg==='la'?'la':a.reg,used); c.car=`${RG.role} 코치 출신 · ${nat}`; c.ovc={mid:m.id,nat}; return c; });
    m.ovm.ask=m.clan.length;
    mgrFix(m);
    return m;
  });
}
/* the user's (or an AI club's) request through an agency: once per agency per season, agency trust 30+, the meeting fee */
function ovmAskWhy(k,tid=G.user){
  const a=agcDef(k);
  if(!a)return '없는 에이전시입니다.';
  if(staffOff())return STAFF_OFF_MSG;
  if(tid===G.user&&G.unemp)return '구단이 없습니다.';
  const st=agcState(k,tid),fee=AGC_COST[a.tier];
  if(st.rel<OVM.rel)return `관계 ${OVM.rel} 이상이면 감독 후보를 소개받을 수 있습니다(지금 ${st.rel}).`;
  if(st.ovmY===G.year)return '이번 시즌에는 이미 감독 후보를 소개받았습니다.';
  if(opsFunds(tid)<fee)return `자금이 부족합니다. 소개 비용 ${money(fee)}.`;
  return '';
}
function ovmAsk(k,tid=G.user){
  const why=ovmAskWhy(k,tid);
  if(why)return {msg:why,list:[]};
  const a=agcDef(k),st=agcState(k,tid),fee=AGC_COST[a.tier],n=a.tier>=3?2:1,list=[];
  ledger(tid,'etc',fee,{ho:'단장 결정 지출'});
  st.ovmY=G.year;
  for(let i=0;i<n;i++){
    const m=ovmMake(k,G.year,i,tid);
    if(!m||(G.mmarket||[]).some(x=>x.id===m.id))continue;
    (G.mmarket=G.mmarket||[]).push(m);
    list.push(m);
  }
  if(tid===ME()&&list.length)addLog(`${a.n}에서 해외 감독 후보 ${list.map(m=>m.name).join(', ')}을(를) 소개받았습니다(${money(fee)}).`);
  return {msg:list.length?`${a.n}에서 ${list.map(m=>`${m.name}(${m.ovm.nat})`).join(', ')} 감독 후보를 소개받았습니다. 감독 채용 후보에 올랐습니다.`:'소개할 감독 후보가 없습니다.',list};
}
/* the season the manager first works, and his adaptation stage on a day */
function ovmStage(y0,day=G.day){
  if(y0==null)return 'done';
  const y=G.year;
  if(y>y0)return 'done';
  if(y<y0||G.cal&&day<G.cal.open)return 'prep';
  return dobj(day).m<7?'early':'late';
}
const ovmStageWord=m=>m&&m.ovm&&m.ovm.y0!=null?OVM_STAGE[ovmStage(m.ovm.y0)]:'';
/* mgrFx hook: during adaptation the effect code reads a copy with ability scores pulled toward 40 (styles unchanged) */
let _ovmFxC={g:null,m:{}};
function ovmAdaptFx(tid,real){
  if(!real||!real.ovm||real.ovm.y0==null||real.interim)return real;
  const s=ovmStage(real.ovm.y0),f=OVM.pull[s];
  if(!f)return real;
  if(_ovmFxC.g!==G)_ovmFxC={g:G,m:{}};
  const key=real.id+':'+G.day,c=_ovmFxC.m[tid];
  if(c&&c.k===key&&c.src===real)return c.v;
  mgrAttr(real);
  const v=Object.assign({},real);
  for(const k of ['tac','disc','eye','rest'])if(Number.isFinite(v[k])&&v[k]>40)v[k]=Math.round(v[k]-(v[k]-40)*f);
  v.adapt=s;
  _ovmFxC.m[tid]={k:key,src:real,v};
  return v;
}
/* effC hook: an overseas clan coach coaches a little lower in his first season */
function ovmCoachAdapt(c){
  if(!c||!c.ovc||c.ovc.y0==null)return 0;
  const s=ovmStage(c.ovc.y0);
  return s==='done'?0:OVM.coachDrop;
}
/* hireMgr / mgrNew hook: start the adaptation clock, mark the clan, and a declined clan costs trust */
function ovmHired(m,tid,withClan){
  if(!m||!m.ovm)return;
  const y0=ctStartS();
  m.ovm.y0=y0;
  for(const c of Object.values(coachesOf(tid)))if(c&&c.ovc&&c.clan===m.id)c.ovc.y0=y0;
  if(!withClan&&m.ovm.ask>0){
    m.rel=clamp((m.rel??60)-8,0,100);
    if(tid===ME())note('감독',`${m.name} 감독은 함께 일하던 코치들을 데려오고 싶어 했습니다. 사단 없이 선임해 단장과의 관계가 조금 나빠졌습니다.`);
  }
  if(tid===ME())note('감독',`${m.name} 감독은 ${m.ovm.nat} 출신이라 첫 시즌은 언어·문화 적응 기간입니다(${OVM_STAGE[ovmStage(y0)]}). 적응하는 동안 운영 능력이 조금 덜 나옵니다.`);
  else wire('감독',`${tname(tid)}, ${m.ovm.nat} 출신 ${m.name} 감독 선임 · 코치 ${(m.clan||[]).length}명 동행`,{tid,x:{mid:m.id,hire:1,ovm:1}});
}
/* AI: rarely, a rebuilding club or one that fired its manager in season goes to an overseas agency (same fee, same generator) */
function ovmAiPick(t){
  if(!t||ovmBuilding()||t.id===ME()||staffOff())return null;
  const pl=planOf(t,true),r=G.sea&&G.sea.rec&&G.sea.rec[t.id]||{},g=(r.w||0)+(r.l||0),poor=g>=30&&(r.w||0)/g<.43;
  if(!(pl==='build'||pl==='tight'||poor))return null;
  if(withRng(rngHash('ovm-ai',G.year,G.day,t.id),R)>=OVM.aiP)return null;
  const ks=AGC.map(a=>a.k).filter(k=>!ovmAskWhy(k,t.id));
  if(!ks.length)return null;
  const k=ks[Math.floor(withRng(rngHash('ovm-ai-k',G.year,G.day,t.id),R)*ks.length)];
  const a=agcDef(k),st=agcState(k,t.id);
  ledger(t.id,'etc',AGC_COST[a.tier],{ho:'해외 감독 후보 소개'});
  st.ovmY=G.year;
  return ovmMake(k,G.year,0,t.id);
}
/* candidate card line (no numbers for adaptation) */
function ovmInfo(m){
  if(!m||!m.ovm)return null;
  const a=agcDef(m.ovm.agc);
  return {nat:m.ovm.nat,lg:m.ovm.lg,agc:a?a.n:'',ask:m.ovm.ask,clan:(m.clan||[]).map(c=>c.name),stage:m.ovm.y0!=null?OVM_STAGE[ovmStage(m.ovm.y0)]:OVM_STAGE.prep};
}
