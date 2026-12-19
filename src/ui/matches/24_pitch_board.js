/* 포수 시점: x=0..1은 존 왼쪽→오른쪽, y=0..1은 높음→낮음.
   공이 존 밖으로 빠진 위치도 표시한다. 공개되는 공은 재생한 순서까지만. */
function mdLiveCount(){
 return `<div class="cs-bso" id="cs-bso" role="group" aria-labelledby="cs-count-summary" data-outs="0"><div class="md-count-lamps" aria-hidden="true"><b>B</b><span id="cs-B"><i></i><i></i><i></i></span></div><div class="md-count-lamps" aria-hidden="true"><b>S</b><span id="cs-S"><i></i><i></i></span></div><div class="md-count-numeric" aria-hidden="true"><b>카운트</b><strong id="md-count-short">0–0</strong></div><div aria-hidden="true"><b>O</b><span id="cs-Ob"><i></i><i></i><i></i></span></div><span class="md-hud-diamond" id="md-hud-diamond" role="img" aria-label="주자 없음">${[1,2,3].map(n=>`<i data-base="${n}"></i>`).join('')}</span><span id="cs-count-summary" class="md-sr">0볼 · 0스트라이크 · 0아웃</span></div>`;
}
function mdFieldTrack(){
 return '<section class="md-field-track" aria-label="투구 분석" hidden><div class="md-field-zone"><header><b id="md-track-type">구속</b><span><strong id="md-track-speed"></strong> km/h</span></header><button type="button" class="md-hud-open" data-a="castPitchDetail" aria-controls="md-pitch-detail" title="이번 타석 투구 기록 열기" aria-label="이번 타석 투구 기록 열기"></button></div></section><div class="md-contact-layer"><div class="md-contact-card" id="md-contact-card" role="status" aria-atomic="true" hidden></div></div>';
}
// Use the flight seen in the replay. The distance is from home to the recorded
// landing point in metres, not the wall-relative depth or the last pitch speed.
function mdHomerStats(row){
 const air=row?.[3]==='HR'&&castAirRecord(row);
 return air?{air,stats:[['비거리',Math.round(air.distance),'m'],['타구 속도',air.speed,'km/h'],['발사각',air.angle,'°']]}:null;
}
function mdShowContact(row,g){
 const card=document.getElementById('md-contact-card');
 if(!card)return;
 const homer=mdHomerStats(row);
 if(!homer){card.hidden=true;mdSet(card.id,'');return;}
 const {air,stats}=homer;
 const tid=row[0]%2?g.home:g.away,name=pcName(g,row[1]);
 const kind=['홈런','솔로 홈런','2점 홈런','3점 홈런','만루 홈런'][row[6]]||'홈런';
 // Direction from home plate. The replay's 3D X axis points toward left field.
 const r=59/air.distance,x=(54-air.x*r).toFixed(1),y=(68-air.z*r).toFixed(1);
 const stat=([label,value,unit])=>`<div><dt>${label}</dt><dd>${value}<small>${unit}</small></dd></div>`;
 card.style.cssText=castClubStyle(tid);
 mdSet(card.id,`<div class="md-contact-title">${castBadge(tid,48)}
   <span><b>${kind}</b><strong>${esc(name)}</strong></span>
  </div>
  <dl>${stats.map(stat).join('')}</dl>
  <svg viewBox="0 0 108 74" role="img" aria-label="홈에서 본 타구 방향">
   <path class="md-contact-field" d="M54 68 18 32Q54 1 90 32Z"/>
   <path class="md-contact-base" d="M54 68 42 56 54 44 66 56Z"/>
   <path class="md-contact-vector" d="M54 68 ${x} ${y}"/>
   <circle cx="${x}" cy="${y}" r="4"/>
  </svg>`);
 card.hidden=false;
}
/* owner 12-11: phones open the zone box by default as a small square docked bottom-right of the field; hiding it is remembered (fo_pitchbox) */
function mdPitchBoxOpen(){ try{ return innerWidth<=699&&localStorage.getItem('fo_pitchbox')!=='0'; }catch(e){ return false; } }
if(typeof document!=='undefined'&&!globalThis._mdPbox){ globalThis._mdPbox=1;
  document.addEventListener('click',e=>{ const sm=e.target&&e.target.closest&&e.target.closest('#md-pitch-detail>summary'); if(sm)sm.parentElement.dataset.user='1'; },true);
  document.addEventListener('toggle',e=>{ const d=e.target; if(d&&d.id==='md-pitch-detail'&&d.dataset.user&&innerWidth<=699)try{ localStorage.setItem('fo_pitchbox',d.open?'1':'0'); }catch(_){} },true); }
function mdPitchDock(){
 return `<section class="md-pitch-dock md-panel" aria-label="최근 투구"><div class="cs-pitch" id="cs-pitch" aria-live="polite"></div>${typeof castZoomCtl==='function'?castZoomCtl():''}<details class="md-pitch-detail" id="md-pitch-detail"${mdPitchBoxOpen()?' open':''}><summary>투구판</summary><div class="md-pitch-detail-body"><header><b>이번 타석 투구 기록</b><span id="cs-pitch-source">포수 시점</span></header><div class="md-zone-map" role="img" aria-label="9칸 스트라이크존 · 투구 대기"><div class="md-zone-grid">${Array.from({length:9},()=>'<i></i>').join('')}</div><div id="md-pitch-dots"></div></div><ol class="md-pitch-history" id="md-pitch-history" aria-label="이번 타석 투구 기록"></ol></div></details></section>`;
}
function cPitchTotalBefore(g,k,pid){
  let total=0;for(let i=0;i<k;i++){const x=g.pbp[i];if(typeof x[1]!=='number'||x[2]!==pid||x[18]?.ibb)continue;const seq=storedPitchSequence(x);if(!seq)return null;total+=seq.length;}return total;
}
// Pitch x runs from the third-base side (0) to the first-base side (1), seen
// from behind the plate. The 3D 중계 lens looks in from centre field, so the
// panel mirrors x there to match the ball on screen (cafe 12-17).
function cZoneView(on3D,lens){return on3D&&lens==='broadcast'?'pitcher':'catcher';}
function cZoneX(x,view){return view==='pitcher'&&Number.isFinite(x)?1-x:x;}
function cZoneViewNow(){try{return cZoneView(typeof c3DActive==='function'&&c3DActive(),typeof castPitchView==='function'?castPitchView():'broadcast');}catch(e){return 'catcher';}}
function cPitchLocationText(q,view=cZoneViewNow()){
  const zx=cZoneX(q.x,view),side=zx<0?'존 왼쪽 바깥':zx>1?'존 오른쪽 바깥':zx<1/3?'왼쪽':zx>2/3?'오른쪽':'가운데';
  const height=q.y<0?'높게 벗어남':q.y>1?'낮게 벗어남':q.y<1/3?'높은 코스':q.y>2/3?'낮은 코스':'중간 높이';
  return side+' · '+(q.res==='몸에 맞는 공'?'타자 몸쪽':height);
}
// Foul and swinging strike look alike at speed: tag the dot and give each its own sound.
function cPitchSwingTag(res){return res==='파울'?'foul':/헛스윙/.test(res||'')?'whiff':'';}
function cPitchSoundCue(res){return res==='파울'?'foul':/헛스윙/.test(res||'')?'whiff':/타격|번트|몸에 맞는 공/.test(res||'')?'':'mitt';}
function cPitchClass(q){return /볼|몸에 맞는 공/.test(q.res)?'ball':/타격|번트/.test(q.res)?'contact':'strike';}
function cPitchPanel(g,k,seq,shown){
  const x=g.pbp[k],q=seq[shown-1],saved=!!storedPitchSequence(x),source=document.getElementById('cs-pitch-source'),info=document.getElementById('cs-pitch');
  if(!info)return;
  cPitchLast=[g,k,seq,shown];
  const view=cZoneViewNow();
  if(source){source.textContent=(!x?'경기 종료':typeof x[1]!=='number'?'투구 대기':saved?'투구 기록':'투구 재현')+' · '+(view==='pitcher'?'투수\u00a0뒤\u00a0시점':'포수\u00a0시점'); /* the view label wraps as one piece at 390px */source.title=saved?'이 경기의 투구 기록입니다.':'이 경기는 공별 기록이 없어 타석 결과로 투구 순서와 위치를 추정해 그렸습니다.';}
  mdSet('md-track-type',q?esc(q.t):'구속');
  mdSet('md-track-speed',Number.isFinite(q?.v)?String(q.v):'—');
  const list=seq.slice(0,shown),start=Math.max(0,list.length-6);
  mdSet('md-pitch-dots',list.slice(start).map((p,i)=>{
   const zx=cZoneX(p.x,view),left=p.res==='몸에 맞는 공'?(zx<0?7:93):clamp(20+60*zx,7,93),top=clamp(15+70*p.y,7,93),tag=cPitchSwingTag(p.res);
   const label=(start+i+1)+'구 '+p.t+' '+(Number.isFinite(p.v)?p.v+'km/h':'구속 미기록')+' · '+p.res+' · '+cPitchLocationText(p,view);
   return `<span class="md-pitch-dot ${cPitchClass(p)}${tag?' '+tag:''}${i===list.length-start-1?' latest':''}"${tag?` data-tag="${tag==='foul'?'파울':'헛스윙'}"`:''} style="left:${left}%;top:${top}%;--field-x:${p.res==='몸에 맞는 공'?(zx<0?5:95):clamp(30+40*zx,5,95)}%;--field-y:${clamp(28+43*p.y,5,95)}%" title="${esc(label)}" data-index="${start+i+1}" data-x="${p.x}" data-y="${p.y}">${start+i+1}</span>`;
  }).join(''));
  mdSet('md-pitch-history',list.map((p,i)=>`<li><i>${i+1}</i><b>${esc(p.t)}</b><span>${Number.isFinite(p.v)?p.v+'<small> km/h</small>':'구속 미기록'}</span><em class="${cPitchClass(p)}">${esc(p.res)}</em><small class="md-history-location">${esc(cPitchLocationText(p,view))}</small></li>`).join(''));
  if(shown)castScrollTail(document.getElementById('md-pitch-history'));
  const map=document.querySelector('.md-zone-map');
  if(map){
    // Leave the top lane clear for high pitches, including the preceding dots.
    map.dataset.call=list.slice(start).some(p=>p.y<-.11)?'':q?q.res:'투구 대기';
    map.dataset.callType=q?cPitchClass(q):'';
    map.dataset.view=view;
  }
  if(map)map.setAttribute('aria-label',q?`${shown}구 ${q.t} ${Number.isFinite(q.v)?q.v+'km/h':'구속 미기록'} · ${q.res} · ${cPitchLocationText(q,view)} · ${view==='pitcher'?'투수 뒤 시점':'포수 시점'}`:'9칸 스트라이크존 · 투구 대기');
  info.innerHTML=q?cPitchTxt(q,shown-1):`<span class="md-pitch-wait">${x?typeof x[1]==='number'?'첫 공을 기다립니다':x[1]==='PC'?'투수 교체':'주루 상황':'경기 종료'}</span>`;info.className='cs-pitch'+(q?' on':'');
  if(q){const terminal=shown===seq.length,n=terminal?{b:q.b,s:q.s}:cCountAfter(q);cCount(n.b,n.s);if(c3DActive())Match3D.scoreboard({b:n.b,s:n.s,pitch:Number.isFinite(q.v)?{t:q.t,v:q.v}:null,playText:q.res});}
  else cCount(0,0);
  if(x&&typeof x[1]==='number'){
    const total=cPitchTotalBefore(g,k,x[2]),text=total==null?'투구 수 미기록':(total+shown)+'구';
    const count=document.getElementById('cs-pitcher-count'),side=document.getElementById('cs-face-pitches');
    if(count)count.textContent=text;
    if(side)side.textContent=text;
  }
}
function cShowPitch(g,k,seq,index){if(!UI.cast)return;UI.cast.pitch={k,shown:index+1};cPitchPanel(g,k,seq,index+1);}
let cPitchLast=null;
function cPitchRefresh(){if(cPitchLast&&UI.cast)cPitchPanel(...cPitchLast);}
function cPitchReset(g,k){const state=UI.cast?.pitch,seq=cPitchSeq(g,k);cPitchPanel(g,k,seq,state?.k===k?Math.min(seq.length,state.shown):0);}
