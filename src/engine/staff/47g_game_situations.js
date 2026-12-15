/* Ordered exceptions to the eight team tactics. Keep a sparse, canonical
   array on the agreement, and only this opponent's rows on a game side.
   The rules change choices, never player ability, eligibility or a roll. */
const GP_SIT_MAX=6;
const GP_SIT_ACT={
  st:{more:'적극',less:'자제',ban:'금지'},
  bu:{more:'적극',less:'자제',ban:'금지'},
  ph:{more:'적극',young:'24세 이하 우선',less:'자제',ban:'금지'},
  pr:{more:'적극',less:'자제',ban:'금지'},
  hook:{now:'다음 타자 전 교체',less:'빠르게',more:'길게'},
  ibb:{more:'적극',ban:'금지'},
  al:{in:'내야 전진',dp:'병살 대형',deep:'외야 후진',pull:'타석 맞춤 시프트',base:'기본 대형',hold:'견제 강화',line:'라인 수비'},
  cl:{early:'바로 투입',more:'동점 교체 시 우선',less:'세이브 상황만'}
};
const GP_SIT_SCORE={any:'점수 무관',tie:'동점',close:'1점 차 이내',tight:'2점 차 이내',save:'1~3점 리드',protect:'동점 또는 1점 리드',
  lead:'리드',up1:'1점 리드',up2:'2점 리드',up3:'3점 이상 리드',trail:'열세',down1:'1점 열세',down2:'2점 열세',down3:'3점 이상 열세',large:'3점 차 이상'};
const GP_SIT_ON={any:'주자 무관',on:'주자 있음',risp:'득점권',first:'1루',second:'2루',third:'3루',pair:'1·2루',corners:'1·3루',both:'2·3루',full:'만루',empty:'주자 없음'};
const GP_SIT_BASE=['empty','first','second','pair','third','corners','both','full'];
const GP_SIT_OUT={any:'아웃 무관',none:'무사',one:'1아웃',two:'2아웃',lt2:'2아웃 전'};
const GP_SIT_BAT={any:'타순 무관',top:'1~2번',heart:'중심 타선 3~5번',bottom:'6~9번',tail:'7~9번',
  ...Object.fromEntries(Array.from({length:9},(_,i)=>['b'+(i+1),(i+1)+'번 타자']))};
const GP_SIT_ARM={any:'투수 무관',sp:'선발 상대',rp:'불펜 상대'};
const GP_SIT_VIA={series:'이번 시리즈',runM:'감독 주루안',runC:'코치 주루안',penM:'감독 계투안',penC:'코치 계투안'};
const GP_SIT_HINT={
  st:'주력과 빈 베이스를 확인합니다. 금지는 그린라이트보다 우선하며, 개인별 금지도 유지됩니다.',
  bu:'무사 1루 또는 1·2루에서 10회까지 검토합니다. 개인 번트 금지가 우선합니다.',
  ph:'적극은 5회, 자제는 7회부터 검토합니다. 지정 대타가 우선이며 마지막 백업 포수는 남겨 둡니다.',
  pr:'6회 이후 3점 열세부터 2점 리드까지, 1·2루의 느린 주자와 벤치 선수를 비교합니다.',
  hook:'타석이 끝나면 다음 타자 기준으로 판단합니다. 투구 한도와 부상·휴식 기준을 지킵니다.',
  ibb:'1루가 비고 득점권에 주자가 있을 때 다음 타자와 비교합니다. 적극이어도 무조건 거르지 않습니다.',
  al:'수비 탭의 조건별 대형을 먼저 확인하고, 평소 배치에만 이 지시를 적용합니다.',
  cl:'바로 투입은 6회부터 가능합니다. 앞서 합의한 후반 계투보다 우선하며, 등판할 수 없으면 기존 계투를 따릅니다.'
};
const GP_SIT_SAMPLES={
  st:[{from:7,score:'tie',a:'more'},{score:'down3',a:'ban'},{arm:'rp',outs:'lt2',a:'more'}],
  bu:[{bat:'heart',a:'ban'},{from:7,score:'close',bat:'tail',a:'more'}],
  ph:[{from:7,on:'risp',score:'tight',a:'more'},{from:6,score:'large',a:'young'}],
  pr:[{from:8,score:'close',a:'more'},{score:'down3',a:'ban'}],
  hook:[{from:6,on:'risp',pc:80,a:'now'},{from:5,score:'up3',a:'more'}],
  ibb:[{from:7,score:'close',bat:'heart',a:'more'},{score:'down3',a:'ban'}],
  al:[{from:8,score:'up1',a:'deep'},{from:7,score:'close',on:'third',outs:'lt2',a:'in'}],
  cl:[{from:8,score:'protect',bat:'heart',a:'early'},{from:9,score:'tie',a:'more'}]
};
function gpSitOptions(k){
  const attack=GP_TAC_OFF.includes(k), take=(o,keys)=>Object.fromEntries(['any',...keys].map(key=>[key,o[key]]));
  const bases={st:['on','risp','first','second','pair','corners'],bu:['first','pair'],pr:['on','risp','first','second','pair','corners','both','full'],ibb:['second','third','both']};
  const hand=attack?{any:'투수 손 무관',L:'좌투 상대',R:'우투 상대'}:{any:'타석 무관',L:'좌타석',R:'우타석'};
  return {score:GP_SIT_SCORE,on:bases[k]?take(GP_SIT_ON,bases[k]):GP_SIT_ON,
    ...(k==='bu'?{}:{outs:GP_SIT_OUT}),bat:GP_SIT_BAT,hand,...(attack?{arm:GP_SIT_ARM}:{})};
}
function gpSitClean(x){
  if(!x||!Object.hasOwn(GP_SIT_ACT,x.k)||!Object.hasOwn(GP_SIT_ACT[x.k],x.a))return null;
  const r={k:x.k,a:x.a}, options=gpSitOptions(x.k);
  for(const key of ['from','to']){
    if(x[key]==null||x[key]===0)continue;
    if(!Number.isInteger(x[key])||x[key]<1||x[key]>12)return null;
    if(key!=='from'||x[key]>1)r[key]=x[key];
  }
  if(r.to&&(r.from||1)>r.to)return null;
  for(const key of ['score','on','outs','bat','hand','arm']){
    if(x[key]==null||x[key]==='any')continue;
    if(!options[key]||!Object.hasOwn(options[key],x[key]))return null;
    r[key]=x[key];
  }
  if(x.pc){
    if(x.k!=='hook'||![50,60,70,75,80,85,90,95,100,105,110].includes(x.pc))return null;
    r.pc=x.pc;
  }
  if(x.op!=null){
    if(!Number.isInteger(x.op)||!G.teams?.some(t=>t.id===x.op))return null;
    r.op=x.op;
    if(Object.hasOwn(GP_SIT_VIA,x.via))r.via=x.via;
  }
  if(x.vs!=null){
    if(!GP_TAC_OFF.includes(r.k)||r.op==null||!Number.isInteger(x.vs)||x.vs<0||r.arm==='rp')return null;
    r.vs=x.vs;r.arm='sp';
  }
  if(r.via==='series'&&(r.vs==null||r.k!=='st'))return null;
  if(x.off)r.off=1;
  return r;
}
function gpSitFix(rows){
  if(!Array.isArray(rows)||!rows.length)return [];
  const clean=rows.map(gpSitClean).filter(Boolean);
  return Object.keys(GP_TAC).flatMap(k=>clean.filter(r=>r.k===k).slice(0,GP_SIT_MAX));
}
function gpSitWhen(r){
  if(r.k==='cl'&&r.a==='more')r={...r,from:Math.max(9,r.from||1),score:'tie'};
  if(r.a==='early'&&!(r.from>=6))r={...r,from:6};
  const range=r.from&&r.to===r.from?r.from+'회만':r.from&&r.to?r.from+'~'+r.to+'회':r.to?r.to+'회까지':r.from?r.from+'회부터':'';
  const choices=gpSitOptions(r.k);
  return [r.op!=null?tshort(r.op)+'전':'',r.vs!=null?'선발 '+(G.players[r.vs]?.name||'기존 지정 투수')+' 상대':'',range,...Object.entries(choices).map(([key,o])=>(key!=='arm'||r.vs==null)&&r[key]&&o[r[key]]),r.pc?r.pc+'구 이상':''].filter(Boolean).join(' · ')||'항상';
}
const gpSitLabel=r=>gpSitWhen(r)+' → '+GP_TAC[r.k][0]+' '+GP_SIT_ACT[r.k][r.a];
/* Two opposing pitchers may have the same name. Compare the canonical
   instruction itself, independent of presentation, source and on/off. */
const gpSitEqual=(a,b)=>['k','a','from','to','score','on','outs','bat','hand','arm','pc','op','vs'].every(k=>a[k]===b[k]);
function gpSitLead(r,l){
  if(r.k==='cl'&&r.a==='more'&&l!==0)return false;
  if(!r.score)return true;
  const d=Math.abs(l);
  return ({tie:l===0,close:d<=1,tight:d<=2,save:l>=1&&l<=3,protect:l===0||l===1,
    lead:l>0,up1:l===1,up2:l===2,up3:l>=3,trail:l<0,down1:l===-1,down2:l===-2,down3:l<=-3,large:d>=3})[r.score];
}
const gpSitBases=(r,m)=>!r.on||(r.on==='on'?!!m:r.on==='risp'?!!(m&6):r.on===GP_SIT_BASE[m]);
const gpSitOuts=(r,o)=>!r.outs||(r.outs==='lt2'?o<2:r.outs===['none','one','two'][o]);
const gpSitBatter=(r,b)=>!r.bat||(r.bat==='top'?b<=2:r.bat==='heart'?b>=3&&b<=5:r.bat==='bottom'?b>=6:r.bat==='tail'?b>=7:r.bat==='b'+b);
const gpSitFrom=r=>Math.max(r.from||1,r.a==='early'?6:r.k==='cl'&&r.a==='more'?9:1);
function gpSitMatches(r,c){
  if(r.off||gpSitFrom(r)>c.inn||r.to<c.inn||r.pc>c.pc||r.op!=null&&r.op!==c.op)return false;
  if(r.vs!=null&&(c.arm!=='sp'||r.vs!==c.pid))return false;
  return gpSitLead(r,c.lead)&&gpSitBases(r,c.mask)&&gpSitOuts(r,c.outs)&&gpSitBatter(r,c.slot)&&
    (!r.hand||r.hand===c.hand)&&(!r.arm||r.arm===c.arm);
}
/* The score predicates distinguish -3 from -4 and +3 from +4. Beyond
   these representatives their truth values do not change. */
function gpSitCovers(q,r){
  if(q.off||r.off||q.k!==r.k||gpSitFrom(q)>gpSitFrom(r)||(q.to||99)<(r.to||99)||(q.pc||0)>(r.pc||0))return false;
  const covers=(samples,test)=>samples.every(v=>!test(r,v)||test(q,v));
  return ['op','vs','hand','arm'].every(k=>q[k]==null||q[k]===r[k])&&
    covers([-4,-3,-2,-1,0,1,2,3,4],gpSitLead)&&covers([0,1,2,3,4,5,6,7],gpSitBases)&&
    covers([0,1,2],gpSitOuts)&&covers([1,2,3,4,5,6,7,8,9],gpSitBatter);
}
/* Evaluate the actual moment of each choice. Offensive and defensive margins
   are both expressed from the club giving the order. Conditions for two
   consecutive steals can differ. No reference to the current draft. */
function gpSitStart(s,o,rows){
  if(WORLD_BUILD||s.farm||s.fest||o.farm||o.fest||s.tid!==G.user||G.unemp)return;
  const current=gpSeriesLive();
  const planned=current?.op===o.tid&&current.expected?.find(q=>q.d===G.day&&(!q.dh||q.dh===rrGi(s.tid,G.day)))?.id;
  const active=gpSitFix(rows).filter(r=>!r.off&&(r.op==null||r.op===o.tid)&&
    (r.vs==null||r.vs===o.sp?.id||r.vs===planned));
  if(!active.length)return;
  s.gpSitu={}; s.gpNow={};
  for(const r of active)(s.gpSitu[r.k]??=[]).push({r,n:0,used:0,...(r.vs!=null&&r.vs!==o.sp?.id?{skip:'예상 선발 변경'}:{})});
}
function gpSitContext(bs,fs,inn,outs,base,lead,attack){
  const i=bs.idx%bs.order.length, b=bs.order[i], p=fs.cur, left=p?.th==='좌';
  return {inn,outs,lead:attack?lead:-lead,slot:i+1,pid:p?.id,op:attack?fs.tid:bs.tid,
    mask:(base[0]?1:0)|(base[1]?2:0)|(base[2]?4:0),pc:fs.box?.get(p?.id)?.pc||0,
    hand:(attack?left:b?.bt==='양'?!left:b?.bt==='좌')?'L':'R',arm:fs.curIsSP?'sp':'rp'};
}
function gpSitChoose(s,k,c,half,track=true){
  const list=s.gpSitu?.[k];
  if(!list)return null;
  const x=s.gpNow[k]=list.find(o=>gpSitMatches(o.r,c))||null;
  if(k==='ph'&&x?.r.a!=='young'&&(c.lead< -4||c.lead>3))return s.gpNow[k]=null;
  if(x&&track){
    x.n++;
    if(!x.first)x.first=[half,c.lead,c.slot];
  }
  return x?.r.a;
}
function gpSitUsed(s,k,index){
  const x=s.gpNow?.[k];
  if(!x||x.used>=x.n)return;
  x.used++;
  if(Number.isInteger(index))(x.plays??=[]).push(index);
}
const gpSitAction=(s,k)=>s?.gpNow?.[k]?.r.a;
function gpLevel(s,k){
  const a=s?.gpNow?.[k]?.r.a;
  if(a==='more'||a==='young')return 2;
  if(a==='less'||a==='ban'||a==='now')return 0;
  return s?.tac?s.tac[k]:1;
}
/* Resolve against the established field board first. Only the '평소' row
   may be replaced. Individual offsets still belong to that row. */
function gpSitField(fs,style,C,commit,index){
  const original=gpFieldResolve(fs.gpField,style,C), x=fs.gpNow?.al;
  if(!x)return original;
  const F=fs.gpField||GP_FIELD_AUTO;
  if(original.index!==F.rules.length-1){
    if(commit)x.skip='수비 탭의 조건 우선';
    return original;
  }
  const a=x.r.a, rule=a==='hold'||a==='line'?gpFieldRule('base',{sp:a}):gpFieldPreset(a);
  const pos=gpFieldResolve({rules:[rule]},style,C);
  if(commit)gpSitUsed(fs,'al',index);
  return {...pos,index:original.index,players:original.players};
}

/* Select pitchers before the ordinary change check, at the next batter's
   slot. A voluntary change cannot turn into an emergency call-up. */
function gpSitPitch(bs,fs,inn,outs,base,lead,half,bring){
  if(!fs.gpSitu?.cl&&!fs.gpSitu?.hook)return false;
  const c=gpSitContext(bs,fs,inn,outs,base,lead,false);
  const closer=fs.pen[0], fresh=!fs.box.get(fs.cur.id)?.bf;
  const cl=gpSitChoose(fs,'cl',c,half), hook=fs.curIsSP&&gpSitChoose(fs,'hook',c,half);
  if(!fs.curIsSP)fs.gpNow.hook=null;
  const call=key=>bring(fs,inn,-lead,half,base.filter(Boolean).length,null,null,false,false,key);
  if(cl==='early'){
    const x=fs.gpNow.cl;
    if(fs.cur===closer)x.skip??='이미 등판 중';
    else if(fresh)x.skip??='직전 교체 직후';
    else if(!closer||fs.used.has(closer.id))x.skip??='등판 종료 또는 미지정';
    else if(call('cl'))return true;
    else x.skip??='휴식·등판 조건';
  }
  if(hook==='now'&&!fresh){
    if(call('hook'))return true;
    fs.gpNow.hook.skip='등판 가능한 불펜 없음';
  }
  return false;
}
/* Keep this independent of how often a trait replays the steal roll. */
function gpSitTurn(k,bs,fs,inn,outs,base,lead,half,MG,preview=false){
  const attack=GP_TAC_OFF.includes(k), s=attack?bs:fs;
  if(!s.gpSitu?.[k])return;
  s.gpNow[k]=null;
  if(k==='st'&&(mgStOrd(MG,bs)||mgMan(MG,bs,'run')))return;
  if(k==='bu'&&(mgMan(MG,bs,'run')||MG?.sd===bs&&MG.cur?.pl!=null||outs||!base[0]||base[2]||inn>10))return;
  if(k==='ibb'&&(mgMan(MG,fs,'pc')||base[0]||!base[1]&&!base[2]))return;
  if(k==='al'&&fs.alU)return;
  if(k==='pr'&&(inn<6||!base[0]&&!base[1]||lead< -3||lead>2))return;
  if(k==='ph'&&inn<5)return;
  if((k==='ph'||k==='pr')&&mgMan(MG,bs,'sub'))return;
  gpSitChoose(s,k,gpSitContext(bs,fs,inn,outs,base,lead,attack),half,!preview);
}
