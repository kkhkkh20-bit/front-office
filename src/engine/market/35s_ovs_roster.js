/* The game, 40-man view and GM desk use the same eligible pool, depth chart
   and active roster. "registered" also includes people sitting out the game. */
function ovgmLimits(lg,d=G.day,y=G.year){
  const september=d>=dnum(y,9,1)&&d<=ovgmBounds(lg,y)[1];
  if(lg==='MLB')return {registered:40,active:september?28:26,pitch:september?14:13,rotation:5};
  if(lg==='AAA')return {registered:28,active:28,pitch:14,rotation:5};
  if(lg==='NPB'){const f=lgbTerm('NPB','foreign',y);return {registered:31,active:26,pitch:13,rotation:6,imports:f+1,foreign:f,oneSide:3,native:'일본'};} /* 12-19: foreign limit from the winter talks (68d), 4 until 2026 */
  if(lg==='CPBL')return {registered:28,active:26,pitch:13,rotation:5,imports:4,foreign:3,native:'대만'};
  return null;
}
const ovgmName=p=>p.e?.n||p.e?.name||G.players?.[p.id]?.name||'—';
const ovgmAge=p=>p.e?.a??p.e?.age??G.players?.[p.id]?.age??28;
const ovgmNation=p=>p.e?.na||p.e?.nat||p.e?.fr?.nat||G.players?.[p.id]?.nat||(p.k===1&&!p.e?.foreign?'대한민국':'');
const ovgmImport=(p,limit)=>!!limit.native&&ovgmNation(p)!==limit.native&&!(limit.native==='일본'&&ovjpLocal(p.e));
const ovgmPersonKey=p=>p.p?'arm':'bat';
function ovgmValue(p,policy){
  const base=p.p?ovsPlatePitV(p):ovsPlateBatV(p),age=ovgmAge(p);
  const h=p.k===0?p.e.cu:p.k===3?p.e.ovPlateLive:p.e.plate;
  let form=0;
  if(h?.sim&&h.y===G.year){
    if(p.p&&h.outs>=30)form=clamp((4.5-h.er*27/h.outs)*.65,-3,3);
    if(!p.p&&h.pa>=40)form=clamp(((h.h+h.bb+h.hbp)/h.pa-.32)*20,-3,3);
  }
  const youth=clamp(27-age,0,6);
  return base+form*(policy==='win'?1.4:.7)+youth*(policy==='youth'?1.25:policy==='balanced'?.35:0);
}
function ovgmSelect(lg,c,people,day=G.day,y=G.year,o=ovgmOffice(lg,c)){
  const limit=ovgmLimits(lg,day,y),policy=o?.policy||'balanced';
  const tac=ovgmTac(lg,c);
  limit.rotation=+tac.rotation;
  const pinned=new Set(ovgmPinned(o?.depth,limit.rotation));
  const pool=[...new Map(people.map(p=>[p.id,p])).values()];
  const score=new Map(pool.map(p=>[p,ovgmValue(p,policy)+(o?.focus?.[ovgmPersonKey(p)]===p.id?100:0)+(pinned.has(p.id)?90:0)]));
  pool.sort((a,b)=>score.get(b)-score.get(a)||a.id-b.id);
  const chosen=[],used=new Set(),foreign=[0,0];let pitching=0;
  const allowed=(p,bench)=>{
    if(lg==='NPB'&&ovjpUntil(p,y)>day)return false;
    if(used.has(p.id)||bench&&o?.reserve?.[ovgmPersonKey(p)]===p.id)return false;
    if(bench&&p.p&&pitching>=limit.pitch&&lg==='MLB')return false;
    if(ovgmImport(p,limit)){
      if(foreign[0]+foreign[1]>=(bench?limit.foreign:limit.imports))return false;
      if(limit.oneSide&&foreign[+!!p.p]>=(bench?limit.oneSide:limit.imports-1))return false;
    }
    return true;
  };
  const take=(p,bench=true)=>{
    if(!p||!allowed(p,bench))return false;
    chosen.push(p);used.add(p.id);if(p.p)pitching++;
    if(ovgmImport(p,limit))foreign[+!!p.p]++;
    return true;
  };
  const grab=cond=>take(pool.find(p=>cond(p)&&allowed(p,true)));
  for(const p of pool)if(o?.focus?.[ovgmPersonKey(p)]===p.id||pinned.has(p.id))take(p);
  const positions=['C','SS','2B','CF','3B','RF','LF','1B'];
  for(const pos of positions)if(!chosen.some(p=>!p.p&&p.pos===pos))grab(p=>!p.p&&p.pos===pos);
  // Fill the batting order before spending the last import place on another arm.
  for(let i=chosen.length-pitching;i<9;i++)if(!grab(p=>!p.p))break;
  for(let i=chosen.filter(p=>p.role==='SP'&&p.p).length;i<limit.rotation;i++)if(!grab(p=>p.p&&p.role==='SP'))break;
  for(const p of pool){
    if(chosen.length>=limit.active)break;
    if(p.p?pitching<limit.pitch:chosen.length-pitching<limit.active-limit.pitch)take(p);
  }
  for(const p of pool){if(chosen.length>=limit.active)break;take(p);}
  const active=chosen.slice().sort((a,b)=>score.get(b)-score.get(a)||a.id-b.id);
  if(lg!=='MLB')for(const p of pool){if(chosen.length>=limit.registered)break;take(p,false);}
  return {pool,active,registered:lg==='MLB'?pool:chosen,limit,policy,positions,tac};
}
/* A GM can prioritize one hitter and one arm, or leave them off the game
   roster. A requested change may never evade eligibility or league quotas. */
function ovgmAssign(lg,c,id,mode,ai=false){
  const o=ovgmSlot(lg,c);
  if(!o||!!o.user===ai||!ai&&!ovgmOwn(lg,c))return '맡은 구단에서만 정할 수 있습니다.';
  if(!['focus','reserve','auto'].includes(mode))return '기용 방침을 확인해 주세요.';
  const people=ovsPlateGroups(lg,G.year,c)[c],p=people.find(q=>q.id===id);
  if(!p&&mode!=='auto')return '현재 구단의 출전 가능 선수가 아닙니다.';
  if(lg==='NPB'&&p&&mode==='focus'&&ovjpUntil(p)>G.day)return dmd(ovjpUntil(p))+'부터 다시 등록할 수 있습니다.';
  const key=p?ovgmPersonKey(p):['arm','bat'].find(k=>o.focus?.[k]===id||o.reserve?.[k]===id);
  if(!key)return '기용할 선수를 다시 선택해 주세요.';
  const focus={...o.focus},reserve={...o.reserve};
  if(focus[key]===id)delete focus[key];
  if(reserve[key]===id)delete reserve[key];
  if(mode==='focus')focus[key]=id;
  if(mode==='reserve')reserve[key]=id;
  const before=ovgmSelect(lg,c,people),next=ovgmSelect(lg,c,people,G.day,G.year,{...o,focus,reserve});
  if(mode==='focus'&&!next.active.some(q=>q.id===id))return '등록 한도 때문에 이 선수를 기용할 수 없습니다.';
  if(next.active.length<before.active.length||next.active.filter(q=>!q.p).length<Math.min(9,before.active.filter(q=>!q.p).length))
    return '대신 등록할 수 있는 선수가 부족합니다.';
  o.focus=focus;o.reserve=reserve;
  if(mode==='reserve')for(const row of Object.values(o.depth||{}))if(row.includes(id))row[row.indexOf(id)]=0;
  ovgmLog(o,(p?ovgmName(p):'선수')+' · '+({focus:'우선 기용',reserve:'출전 명단 제외',auto:'감독에게 위임'})[mode]);
  ovgmInvalidate();return '';
}
function ovgmField(lg,c,people,game,day=G.day,y=G.year){
  const roster=ovgmSelect(lg,c,people,day,y),{active,positions,limit}=roster;
  const bats=active.filter(p=>!p.p),arms=active.filter(p=>p.p),bat=[],spots=new Map();
  const use=(p,pos)=>{if(p){bat.push(p);spots.set(p.id,pos);}};
  const o=ovgmSlot(lg,c),depth=o?.depth,rest=roster.tac.rest;
  const manual=depth?.bat?.some(id=>id&&bats.some(p=>p.id===id));
  if(manual){
    // Keep locked hitters, then cover the remaining defensive positions
    // before filling a free DH slot by the manager's batting preference.
    const picked=new Set(bats.filter(p=>depth.bat.includes(p.id)));
    for(const pos of positions){
      if(picked.size>=9)break;
      const best=bats.find(p=>p.pos===pos);
      if(best&&![...picked].some(p=>p.pos===pos))picked.add(best);
    }
    for(const p of bats){if(picked.size>=9)break;picked.add(p);}
    const order=ovgmArrange(bats.filter(p=>picked.has(p)),depth.bat,9),open=[...positions,'DH'];
    for(const p of order)if(open.includes(p.pos)&&p.pos!=='DH'){
      spots.set(p.id,p.pos);open.splice(open.indexOf(p.pos),1);
    }
    for(const p of order)use(p,spots.get(p.id)||open.shift());
  }else{
    for(const pos of positions)use(bats.find(p=>p.pos===pos),pos);
    for(const pos of [...positions,'DH'])if(![...spots.values()].includes(pos))use(bats.find(p=>!spots.has(p.id)),pos);
    bat.sort((a,b)=>bats.indexOf(a)-bats.indexOf(b));
  }
  const bench=bats.filter(p=>!spots.has(p.id));
  if(bench.length&&bat.length===9&&rest!=='play'&&(rest==='rotate'?game%2===1:game%3===2)){
    const eligible=bat.filter(p=>!depth?.bat?.includes(p.id)&&p.id!==o?.focus?.bat);
    if(eligible.length){
      const spare=rest==='rotate'?eligible[Math.floor(game/2)%eligible.length]:eligible.at(-1);
      const sub=bench.find(p=>p.pos===spots.get(spare.id))||bench[Math.floor(game/3)%bench.length];
      const spot=spots.get(spare.id);spots.delete(spare.id);bat[bat.indexOf(spare)]=sub;spots.set(sub.id,spot);
    }
  }
  const rotation=ovgmArrange(arms.filter(p=>p.role==='SP'),depth?.sp,limit.rotation);
  if(!rotation.length&&arms.length)rotation.push(arms[0]);
  const bullpen=arms.filter(p=>!rotation.includes(p));
  const closer=bullpen.find(p=>p.id===depth?.cl?.[0]);
  if(closer){bullpen.splice(bullpen.indexOf(closer),1);bullpen.unshift(closer);}
  const sp=rotation[game%rotation.length],n=bullpen.length;
  const priority=o?.focus?.arm;
  const rp=closer&&n>1?bullpen[1+game%Math.min(n-1,5)]:n?bullpen[game%Math.min(n,5)]:sp;
  const close=bullpen[0]?.id===priority&&game%3!==2?0:(game+1)%Math.min(n,3);
  const end=closer||(n>1?bullpen[close]===rp?bullpen[(close+1)%n]:bullpen[close]:rp);
  // In an injury crisis a club may forgo its DH. For any missing fielder
  // use an idle, already registered pitcher. No free player or extra import.
  if(bat.length<9&&sp){
    for(const p of arms.slice().reverse()){
      if(bat.length>=8)break;
      if(p===sp||p===rp||p===end)continue;
      const missing=positions.find(pos=>![...spots.values()].includes(pos));
      use(ovgmAsBatter(p,lg),missing);
    }
    use(ovgmAsBatter(sp,lg),'P');
  }
  const z=wpsSt(lg)-8,r={con:z,pow:z,eye:z,stf:z,ctl:z,sta:45},replacement={id:null,r,p:true,k:-1};
  return {bat:bat.length?bat:[{...replacement,p:false}],sp:sp||replacement,
    arms:[sp||replacement,rp||replacement,end||replacement],rotation,bullpen,spots,roster};
}
function ovgmExpectedField(lg,c,people){
  const gm=G.ovl[lg].cur?.gm,ps=gm?.ps;
  const game=(ps||gm)?.sp?.[c]||0;
  const t=ovgmField(lg,c,people||ovsPlateGroups(lg,G.year,c)[c],game);
  if(lg==='NPB'){
    const series=ps?.series.find(s=>s.winner==null&&s.a>=0&&s.b>=0&&(s.a===c||s.b===c));
    const next=ovgmNextGames(lg,c,1)[0];
    const h=series?ovgmPostHost(series):next&&!next.home?next.op:c;
    if(!ovgmUsesDH(lg,h,ovgmFirstYear(lg)))ovgmBatPitcher(t,lg,G.year,c);
  }
  return t;
}
function ovgmLineup(lg,c,people){
  const t=ovgmExpectedField(lg,c,people);
  return {y:G.year,d:G.day,sp:t.sp.id,pool:t.roster.active.map(p=>p.id).sort((a,b)=>a-b).join(','),
    batting:t.bat.filter(p=>p.id!=null).map((p,i)=>({id:p.id,pos:t.spots.get(p.id),order:i+1})),
    rotation:t.rotation.map((p,i)=>({id:p.id,role:(i+1)+'선발'})),
    bullpen:t.bullpen.map((p,i)=>({id:p.id,role:i===0?'마무리':i<=2?'셋업':'중간계투'}))};
}

/* In the Central League's parks the pitcher bats through 2026. A separate
   nested batting line keeps his hits and runs out of the pitching ledger. */
const ovgmUsesDH=(lg,h,y)=>lg!=='NPB'||y>=2027||OVL_C.NPB[h]?.[2]!==0;
function ovgmAsBatter(arm,lg){
  const st=wpsSt(lg);
  return {id:arm.id,p:false,k:-2,arm,r:{con:st-31,pow:st-36,eye:st-28}};
}
function ovgmPitcherBatLine(row,lg,y,c){
  return row.bat??=ovsPlateBlank(y,WPS_LV[lg],c,row.stint,false,false);
}
function ovgmBatPitcher(team,lg,y,c){
  const i=team.bat.findIndex(p=>team.sp.id!=null&&team.sp.id!==p.id&&team.spots.get(p.id)==='DH');
  if(i<0)return;
  // The first eight manually specified hitters keep their slots. In a
  // non-DH park the last hitter is available to hit for the pitcher later.
  const locked=ovgmSlot(lg,c)?.depth?.bat?.some(id=>id&&team.spots.has(id));
  const last=team.bat.length-1;
  if(locked&&i!==last)team.spots.set(team.bat[i].id,team.spots.get(team.bat[last].id));
  const pinch=team.bat.splice(locked?last:i,1)[0],sp=team.sp;
  team.spots.delete(pinch.id);team.spots.set(sp.id,'P');
  const batter=ovgmAsBatter(sp,lg);
  if(sp.row)batter.row=ovgmPitcherBatLine(sp.row,lg,y,c);
  team.bat.push(batter);team.pinch=pinch;
}
