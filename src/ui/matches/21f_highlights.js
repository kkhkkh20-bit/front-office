// Saved 'hl' games retain their pace. A fresh broadcast opens in this mode.
const CAST_MODES=[
  ['key','핵심 장면','득점과 승부처를 결정구 중심으로 봅니다.'],
  ['hl','주요 장면','득점에 이르는 과정과 위기 탈출, 마지막 접전을 봅니다.'],
  ['all','전 경기','첫 공부터 마지막 공까지 모든 투구를 봅니다.']
];
/* cafe 12-15b (댄싱고구마): 관전 보기 모드·배속 remembered per device (localStorage, never G). Pure UI */
const CAST_PREF_KEY='fronttime-cast-pref', CAST_SPDS=[1,1.5,2,3];
function castDef(){ let o={}; try{ o=JSON.parse(localStorage.getItem(CAST_PREF_KEY)||'{}')||{}; }catch(e){} return {mode:CAST_MODES.some(m=>m[0]===o.mode)?o.mode:'hl',spd:CAST_SPDS.includes(+o.spd)?+o.spd:1}; }
function castDefSet(k,v){ try{ const o=castDef(); o[k]=v; localStorage.setItem(CAST_PREF_KEY,JSON.stringify(o)); }catch(e){} }
function castDefCard(){ const P=castDef(), chips=(a,L,cur)=>'<div class="chips">'+L.map(([v,l])=>`<button data-a="${a}" data-v="${v}" class="${String(cur)===String(v)?'on':''}" aria-pressed="${String(cur)===String(v)}">${l}</button>`).join('')+'</div>';
  return '<section class="card cast-pref-card"><h2 class="sec">관전 기본값'+hq('경기를 볼 때 처음 열리는 보기 모드와 재생 속도입니다. 관전 화면에서 바꾸면 그 값이 다음 관전에도 이어집니다. 이 기기에만 저장됩니다.','관전 기본값')+'</h2>'+chips('castPrefMode',CAST_MODES.map(([k,l])=>[k,l]),P.mode)+chips('castPrefSpd',CAST_SPDS.map(v=>[v,v+'배속']),P.spd)+'</section>'; }
try{ if(!UI.castSpd&&castDef().spd!==1)UI.castSpd=castDef().spd; }catch(e){} /* screens that open with UI.castSpd||1 keep the saved speed too */
function castPace(mode){ return mode==='key'||mode==='all'?mode:'hl'; }
function castModeButtons(mode){
  return '<div class="cs-mode" role="group" aria-label="중계 범위">'+CAST_MODES.map(([key,label,hint])=>
    `<button type="button" data-a="castMode" data-v="${key}" class="${mode===key?'on':''}" title="${hint}" aria-pressed="${mode===key}">${label}</button>`).join('')+'</div>';
}
function castModeLabel(mode){
  return CAST_MODES.find(([key])=>key===castPace(mode))[1];
}
function castSceneIndex(g,segments,short){
  const keep=new Set(),inSeg=new Set(),start=new Map(),scenes=segments.sort((a,b)=>a.s-b.s);
  scenes.forEach((q,n)=>{
    for(let k=q.s;k<q.j;k++){
      keep.add(k);
      if(!short&&(q.kind!=='play'||q.why==='final'))inSeg.add(k);
    }
    q.n=n+1;q.b=cBefore(g,q.s);start.set(q.s,q);
  });
  return {n:g.pbp.length,rows:g.pbp,keep,inSeg,start,scenes};
}
function castNotable(g,k){
  const row=g.pbp[k];
  if(row[5]==='OFE'||row[3]==='1B'&&g.pbp[k+1]?.[5]==='OFE')return true;
  if(row[24]?.triple||row[24]?.trap||row[24]?.relay?.trap||row[24]?.extra||row[24]?.relay?.result==='out'&&row[24].relay.base===4)return true;
  if(g.broadcast?.regular&&typeof row[1]==='number'&&g.broadcast.players?.[row[1]]?.sinceHit>=9&&
     ['1B','2B','3B','HR'].includes(row[3])&&!pcToday(g,k,row[1]).h)return true;
  return (g.incidents||[]).some(e=>e.k===k)||(g.injS||[]).some(e=>e.at===k)||pcRecords(g,k).length>0||pcAppearance(g,k).length>0;
}
function castScored(x,b){
  // Read both official team totals. This also covers the runs on a fielding error.
  if(x[1]==='SB')return !!pbpRunnerScore(x);
  return Number.isFinite(x[7])&&Number.isFinite(x[8])&&(x[7]>b.sa||x[8]>b.sh);
}
function castEditReel(g,full,plays,delta){
  const L=g.pbp,covered=k=>full.some(q=>k>=q.s&&k<q.j);
  const pin=new Set(),candidates=new Map(plays.map(q=>[q.s,q]));
  for(let k=0;k<L.length;k++){
    const x=L[k],b=cBefore(g,k),scored=castScored(x,b);
    if(!scored&&k!==L.length-1&&!castNotable(g,k))continue;
    pin.add(k);
    if(!covered(k)&&!candidates.has(k)){
      const why=scored?'score':k===L.length-1?'final':'record';
      candidates.set(k,{kind:'play',why,s:k,j:k+1,half:x[0],sc:10*(delta.get(k)||0)});
    }
  }
  const fixed=[],optional=[];
  for(const q of candidates.values())(pin.has(q.s)?fixed:optional).push(q);
  let escapes=0,gems=0;
  // Never sacrifice a scoring play for a defensive highlight. Caps apply to
  // the optional slots only, including when a game has ten or more scores.
  const extras=optional.sort((a,b)=>b.sc-a.sc).filter(q=>q.why!=='escape'||escapes++<4)
    .filter(q=>q.why!=='gem'||gems++<3).slice(0,Math.max(0,9-fixed.length));
  const reel=castSceneIndex(g,[...full,...fixed,...extras],false);
  // Short edition: the deciding pitch of each score and at most two other
  // turning points drawn from the main edition. No future play is labelled.
  const swing=[];
  for(const k of reel.keep){
    if(pin.has(k))continue;
    const x=L[k],b=cBefore(g,k),w=delta.get(k)||0;
    if(typeof x[1]!=='number'&&x[1]!=='CS'&&x[1]!=='SB')continue;
    const threat=b.bases[1]||b.bases[2],close=x[0]>=12&&Math.abs(b.sa-b.sh)<=2;
    const stop=threat&&(typeof x[1]==='number'?x[4]:x[3])===3;
    if(w>=.1||stop||close&&w>=.045)swing.push({k,weight:w+(stop?.07:0)+(close?.025:0)});
  }
  for(const turn of swing.sort((a,b)=>b.weight-a.weight).slice(0,2))pin.add(turn.k);
  reel.key=castSceneIndex(g,[...pin].map(k=>({
    kind:'play',s:k,j:k+1,half:L[k][0],why:candidates.get(k)?.why||'key'
  })),true);
  return reel;
}
function castPitchStart(g,k,seq,mode){
  if(!mode||mode==='all'||(g.incidents||[]).some(e=>e.k===k))return 0;
  if(mode==='key')return Math.max(0,seq.length-1);
  return cHlSegs(g).inSeg.has(k)?0:Math.max(0,seq.length-2);
}
function castReelProgress(g,k){
  const c=UI.cast,mode=castPace(c?.mode),slider=document.getElementById('md-seek');
  if(c?.recap){
    const {games,index,edit}=c.recap,n=edit.scenes.filter(q=>q.s<=c.k).length;
    mdSet('md-progress',(games.length>1?(index+1)+'/'+games.length+'경기 · ':'')+'하이라이트 '+n+' / '+edit.scenes.length);
    slider?.removeAttribute('aria-valuetext');
    return;
  }
  if(!c||c.pre||mode==='all'||!g.pbp?.length){
    slider?.removeAttribute('aria-valuetext');
    mdSet('md-progress',k+' / '+(g.pbp||[]).length+' 장면');return;
  }
  const scenes=cHlSegs(g,mode).scenes;
  const n=scenes.filter(q=>q.s<=c.k).length;
  mdSet('md-progress',castModeLabel(mode)+' '+n+' / '+scenes.length);
  if(slider)slider.setAttribute('aria-valuetext',k+' / '+g.pbp.length+' 전체 기록');
}
// All copy before the pitch comes from the starting lineup and already played
// rows. In particular a hit, strikeout or late substitution cannot leak here.
function castSituation(b){
  const occupied=[3,2,1].filter(n=>b.bases[n-1]);
  const behind=b.half%2?b.sa-b.sh:b.sh-b.sa;
  const walkOff=b.half>=17&&b.half%2;
  if(behind>0){
    const tying=occupied[behind-1];
    if(tying)return '동점 주자 '+tying+'루';
    if(occupied.length+1===behind)return '동점 주자가 타석에';
    return behind+'점 차 추격';
  }
  if(behind<0)return -behind+'점 차 리드';
  if(walkOff)return '끝내기 기회';
  if(occupied[0]>=2)return b.sa?'균형을 깰 기회':'선취점 기회';
  return b.sa?b.sa+' 대 '+b.sh+' 동점':'첫 득점을 노리는 양 팀';
}
function castMatchup(g,k,b){
  const L=g.pbp,x=L[k],side=x[0]%2?'h':'a';
  if(x[1]==='PC')return {text:'구원 투수 '+pNmAny(x[2],g),pit:x[2],change:true};
  if(typeof x[1]!=='number')return {text:'주자 '+pNmAny(x[2],g),pit:cPit(g,k)};
  const name=pNmAny(x[1],g),pitcher=pNmAny(x[2],g);
  let faced=0,sub=false,incoming=false;
  for(let i=k-1;i>=0;i--){
    const r=L[i];
    if(r[1]===x[1]&&r[2]===x[2])faced++;
    if(r[0]!==x[0]||i!==k-1)continue;
    if(r[1]==='PC'&&r[2]===x[2])incoming=true;
  }
  const box=g.box?.[side];
  let lineup=box?.lineup;
  for(const change of box?.changes||[]){
    if(change.at>k)break;
    if(change.at===k&&!change.runner&&lineup&&!lineup.some(p=>p.id===x[1])&&
        change.lineup?.some(p=>p.id===x[1]))sub=true;
    lineup=change.lineup;
  }
  const inherited=incoming?b.bases.filter(Boolean).length:0;
  const duel=['첫','두 번째','세 번째','네 번째','다섯 번째'][faced]||String(faced+1)+'번째';
  const context=sub?'대타 기용':inherited?'승계 주자 '+inherited+'명':incoming?'구원 등판':duel+' 맞대결';
  return {text:name+' vs '+pitcher,context,pit:x[2],name,pitcher,sub,incoming,inherited,faced};
}
function castSetupCall(g,k,b){
  const m=castMatchup(g,k,b);
  if(m.sub)return '대타 '+m.name+', '+m.pitcher+(josaPick(m.pitcher,'을(를)')||'를')+' 상대합니다.';
  if(m.inherited)return m.pitcher+', 주자 '+m.inherited+'명을 안고 '+m.name+(josaPick(m.name,'와(과)')||'와')+' 맞섭니다.';
  if(m.faced&&b.half>=8&&!b.bases[1]&&!b.bases[2])return m.name+' vs '+m.pitcher+', 오늘 '+m.context+'입니다.';
  return '';
}
function castSegment(g,q,total){
  const tid=q.half%2===0?g.away:g.home,b=q.b;
  const match=castMatchup(g,q.s,b);
  const pc=match.pit==null?null:cPitchTotalBefore(g,q.s,match.pit);
  const balls=match.change||pc==null?'':' · '+pc+'구';
  const duel=pcMeetings(g,q.s);
  // Keep result words out of the short title card. The full call includes previous home runs and strikeouts.
  if(duel&&!match.sub&&!match.incoming)match.context=duel.scope+' '+duel.record;
  const runners=b.outs?b.outs+'사':'무사';
  const head=cHalfTxt(q.half)+' · '+runners+' '+cHlBases(b.bases);
  return `<section class="cs-hl" style="${castClubStyle(tid)}">
    <div class="cs-hl-side">${castBadge(tid,46)}</div>
    <div class="cs-hl-copy"><header><b>${head}</b><span>${esc(q.cue||castSituation(b))}</span></header>
     <span>${esc(match.text+balls)}${match.context?' <i>· '+esc(match.context)+'</i>':''}</span></div>
    <div class="cs-hl-index"><span>${UI.cast?.recap?'하이라이트':castModeLabel(UI.cast?.mode)}</span><b>${q.n}<small> / ${total}</small></b></div>
  </section>`;
}
// Estimate the change from this play only. Never count plays skipped by a cut
// as part of the next hitter's contribution.
function castOddsChange(g,k,after,b=cBefore(g,k)){
  const last=k===g.pbp.length-1;
  if(last&&g.hs===g.as)return null;
  const state=after.outs<3?after:{...after,half:after.half+1,outs:0,bases:[0,0,0]};
  const p=wpHome(b,wpMax(g)),q=last?Number(g.hs>g.as):wpHome(state,wpMax(g));
  const own=G.user===g.home||G.user===g.away;
  const home=own?G.user===g.home:q>=p;
  const percent=(w,end=false)=>end?Math.round(w*100):Math.max(1,Math.min(99,Math.round(w*100)));
  const from=percent(home?p:1-p),to=percent(home?q:1-q,last);
  if(from===to)return null;
  return {tid:home?g.home:g.away,from,to};
}
function castScoreKind(g,k,st,home,before=cBefore(g,k)){
  const prior=home?before.sh-before.sa:before.sa-before.sh;
  const margin=home?st.sh-st.sa:st.sa-st.sh;
  if(home&&st.half>=17&&prior<=0&&margin>0&&k===g.pbp.length-1)return '끝내기';
  if(margin===0)return '동점';
  if(margin<0)return '추격';
  if(prior<0)return '역전';
  if(!prior)return before.sh+before.sa?'앞서 가는':'선취';
  return '추가';
}
// Use the saved touches only. A fielder stepping on his own bag does not
// create another throw. On an errant throw the ball never reaches the receiver.
function castFieldFinish(row){
  const play=row?.[24];
  if(!play)return null;
  const relay=play.relay;
  let path,title;
  if(play.triple){
    path=play.line?[play.pos,'1B']:['3B','2B','1B'];title='삼중살';
  }else if(play.trap){
    path=play.trap;title=play.error==='rundown'?'협살 탈출':'협살 아웃';
    if(play.error==='rundown')path=path.slice(0,-1);
  }else if(relay?.trap){
    path=relay.trap;title='협살 아웃';
  }else if(relay?.result==='out'){
    path=[play.pos,relay.via,relay.to].filter(Boolean);title=relay.base===4?'홈 보살':'보살';
  }else if(row[3]==='DP'&&play.pivot){
    path=[play.pos,play.step?null:play.pivot,play.firstTo||'1B'].filter(Boolean);title='병살';
  }else return null;
  const numbers=path.map(pos=>['','P','C','1B','2B','3B','SS','LF','CF','RF'].indexOf(pos));
  if(!numbers.length||numbers.some(n=>n<1))return null;
  if(play.error==='rundown')numbers[numbers.length-1]='E'+numbers.at(-1);
  return {title,path,code:numbers.join('-')};
}
function castClearTurn(){
  const cap=document.getElementById('cs-cap'),impact=document.getElementById('cs-flash');
  const swing=document.getElementById('cs-swing');
  if(cap)delete cap.dataset.moment;
  if(impact){impact.className='cs-flash';delete impact.dataset.team;}
  if(swing){swing.hidden=true;swing.textContent='';}
  document.querySelectorAll('#cs-stage .cs-fw,#cs-stage .md-clutch').forEach(node=>node.remove());
}
function castTurn(g,k,st,scored,homer){
  const shift=castOddsChange(g,k,st),strip=document.getElementById('cs-swing');
  const cap=document.getElementById('cs-cap');
  if(strip&&shift&&(scored||Math.abs(shift.to-shift.from)>=6)){
    const club=castClub(shift.tid);
    strip.dataset.trend=shift.to>shift.from?'up':'down';
    strip.title=club.name+' 승리 확률 추정치 · 이닝과 점수 차, 아웃, 주자 상황 기준';
    strip.innerHTML=`<span>${esc(club.name)} 승리 확률</span><strong>${shift.from}% <i>→</i> <em>${shift.to}%</em></strong>`;
    strip.hidden=false;
  }
  if(!scored)return;
  const tid=st.half%2?g.home:g.away,club=castClub(tid);
  const fx=document.getElementById('cs-flash');
  if(cap){cap.dataset.moment=homer?'homer':'run';cap.style.setProperty('--impact',club.primary);}
  if(!homer)return;
  if(fx){
    fx.style.setProperty('--impact',club.primary);
    fx.dataset.team=String(tid);
    fx.className='cs-flash homer';
  }
  cFireworks();
  if(UI.cast.play)sfx('homer',tid===g.home?.57:.38);
}
