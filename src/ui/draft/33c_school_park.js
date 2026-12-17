/* School ground viewer. Amateur results contain scores and sometimes a
   director's box summary, never the pitches or the venue of a tournament.
   A separate practice scene uses the current school squad and facilities. */
function schoolParkButton(n){
  return `<button class="btn small" data-a="schoolPark" data-v="${esc(n)}">구장 보기</button>`;
}
// Neighbouring expansion schools often start with the same city name.
// Use the city and program initials, different outlines and a shared
// accent on the cap, team page and backstop. Never depend on roster order.
function schoolMonoLetters(n){
  const name=String(n).replace(/[^가-힣A-Za-z0-9]/g,''), short=name.replace(/[고대](?:B|\d+)?$/,'');
  return short.length>2?short[0]+short[2]:short||'고';
}
function schoolMonogram(n,base,edge){
  const name=String(n).replace(/[^가-힣A-Za-z0-9]/g,''), seed=rngHash('school-mark',name);
  const letters=schoolMonoLetters(n);
  const college=/대(?:B|\d+)?$/.test(name);
  const outline=(college?[
    'M48 4 89 16V45Q89 75 48 92Q7 75 7 45V16Z',
    'M6 10H90V52L74 78 48 91 22 78 6 52Z',
    'M48 5Q69 14 90 11V44Q90 76 48 91Q6 76 6 44V11Q27 14 48 5Z'
  ]:[
    'M48 5A43 43 0 1 1 47.99 5Z',
    'M48 4 91 38V58L48 92 5 58V38Z',
    'M24 8H72L90 27V66L66 88H30L6 66V27Z'
  ])[seed%3];
  const trim=college?'M48 11 60 19 48 27 36 19ZM38 70H58L48 79Z':
    seed&4?'M32 23H64L48 14ZM32 70H64L48 80Z':'M28 20H68V24H28ZM28 70H68V74H28Z';
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 96 96">
    <path d="${outline}" fill="${base}" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>
    <path d="${outline}" transform="translate(6 6) scale(.875)" stroke="${edge}" fill="none" stroke-width="3"/>
    <path d="${trim}" fill="${edge}"/>
    <text x="48" y="59" font-family="sans-serif" font-weight="900" font-size="32" text-anchor="middle" fill="#fff">${letters}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
function schoolGround(n){
  const S=G.schools?.[n];
  if(!S)return null;
  const fc=schFac({...S}),kit=kitSchool(n);
  const primary=kit?.cap||'#0a4855',secondary=kit?.accent||'#ffca63';
  const facilities=Object.fromEntries(SCH_FAC_K.filter(k=>fc[k])
    .map(k=>[k,G.year-fc[k].b>=SCH_FAC[k].life?'old':'ready']));
  const venue={kind:'school',name:n+' 야구장',facilities,dome:false,
    turf:!!fc.turf,lights:!!fc.light,area:S.area};
  const club={school:true,tid:'school:'+n,home:n,name:n,primary,secondary,
    capMark:kit?.stitch?.initial?kitCapSource(kitClothView(kit)):null,
    capLetter:kit?.stitch?.letters,
    crest:kit?.mark||schoolMonogram(n,primary,secondary),pattern:kit?.pattern||0};
  return {...club,name:venue.name,venue,visitor:club};
}
// Use the same membership sources as the school page, including last-year
// draft candidates. Reading a park must not register players or create a
// new amateur season. Ordinary members exist only in the local display list.
function schoolPracticeMembers(n){
  const y=G.year,S=G.schools[n],players=[];
  const player=(src,isP,grade,kind)=>{
    const id=src.id;
    const body=kind==='p'?cAppearance(src):{race:cRaceKey(src.race)||cBaseRace(src),ht:src.ht,wt:src.wt};
    players.push({id,name:src.name||src.n,grade,isP:!!isP,pos:src.pos,
      th:src.th||src.t,bt:src.bt||src.b,delivery:src.delivery,no:src.no??null,...body});
  };
  for(const id of G.draftClass||[]){
    const p=G.players[id];
    if(p?.school===n&&!p.college&&!p.ovsRet&&amPlayable(p,y))player(p,p.isP,3,'p');
  }
  for(const e of Object.values(G.amU?.L||{})){
    if(e.c||e.s!==n)continue;
    const g=amGrade(e,y);if(g>=1&&g<=3)player(e,e.P,g,'e');
  }
  // amFill reads through amFS. That helper initialises absent tables in
  // partial legacy saves, so only visit it when none need to be created.
  if(['lv','cv','fr','sv','ob'].every(k=>G.amF?.[k])){
    for(const f of amFill(n,y,'hs',S.lv))player(f,f.isP,f.gr,'f');
  }
  return players.sort((a,b)=>b.grade-a.grade);
}
function schoolGroundData(park){
  const {home,tid,primary,secondary}=park,roster=schoolPracticeMembers(home),pool=roster.slice();
  const take=fn=>{const i=pool.findIndex(fn);return i<0?null:pool.splice(i,1)[0];};
  const pit=take(p=>p.isP),field={};
  for(const pos of ['C','SS','2B','3B','1B','CF','RF','LF'])field[pos]=take(p=>!p.isP&&p.pos===pos);
  for(const pos of Object.keys(field))field[pos]??=take(p=>!p.isP);
  const bat=take(p=>!p.isP)||take(p=>p.isP);
  const cap=cLum(primary)>.74&&cLum(secondary)<.55?secondary:primary;
  const kit={tid,H:cap,D:cap,S:'#f7f6ef'},train={tid,H:cap,D:secondary,S:cap};
  const targets=[];
  function put(p,slot){
    if(!p)return;
    const batting=slot==='B',pitching=slot==='P',left=p.th==='좌',side=bSide(p,pit);
    const cls=batting?'of bat '+(side==='L'?'lhb':'rhb'):'df'+
      (pitching?' pit'+(left?' lhp':''):slot==='C'?' ctch':'');
    // Ordinary members have string IDs. Keep the source key separate from
    // the local numeric slot used by the motion and equipment selectors.
    targets.push({id:roster.indexOf(p)+1,k:(batting?'o':'d')+'sch-'+slot,sourceId:p.id,slot,
      pt:batting?(side==='L'?CBATL:CBAT):CFP[slot],cls,club:home,code:home,
      name:p.name,lab:batting?'타자':POSS[slot],back:p.name,no:p.no,
      race:p.race,ht:p.ht,wt:p.wt,
      u:batting?{...train,bat:side,helm:cap}:{...kit,glove:left?'R':'L'}});
  }
  put(pit,'P');for(const pos in field)put(field[pos],pos);put(bat,'B');
  const bench={h:{players:pool.slice(0,9),staff:G.schools[home]?.coach?1:0},a:{players:[],staff:0}};
  return {park,targets,bench,live:false,half:0,home,away:home,
    crowd:{home:primary,away:primary,occ:.28},th:pit?.th,delivery:pit?pitchDelivery(pit):null};
}
function schoolRecentResult(n){
  const r=hsdOfficialSeason()?.res?.[n]?.at(-1);
  if(!r)return '<span class="sp-note">이번 시즌 공식 경기 기록이 없습니다.</span>';
  const [day,other,rs,ra,tag,inn,box]=r;
  const tour=AM_TOURS().find(t=>t.k===tag)?.n||'주말리그';
  return `<span>최근 경기　${dmd(day)} · ${esc(tour)}</span>
    <strong>${esc(n)}　${rs} – ${ra}　${esc(other)}</strong>
    ${inn&&inn!==9?`<span>${inn}회 종료</span>`:''}${hsdGameSummary(box)}`;
}
function schoolGroundPlan(park){
  const v=park.venue,dirt='#c28a57',grass=v.turf?'#2e8961':dirt;
  return `<svg viewBox="0 0 700 390" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(v.name)} 배치도">
   <path fill="#0e282e" d="M0 0H700V390H0Z"/>
   <path fill="${grass}" stroke="#436477" stroke-width="7" d="M89 118Q350 -76 611 118L646 337L350 378L54 337Z"/>
   <path stroke="#ffca69" stroke-width="3" d="M89 118Q350 -76 611 118" fill="none"/>
   <path fill="${v.turf?'#b87550':'#af7449'}" d="M224 230Q350 115 476 230L350 343Z"/>
   <path fill="${grass}" stroke="#eedcc8" stroke-width="2" d="M350 206L424 266L350 330L276 266Z"/>
   <circle fill="#cc9060" cx="350" cy="266" r="19"/><path stroke="#fff" stroke-width="3" fill="none" d="M94 114L350 330L606 114M342 266H358"/>
   ${[[350,331],[275,266],[350,206],[425,266]].map(([x,y])=>`<rect x="-5" y="-5" width="10" height="10" fill="#fff" transform="translate(${x},${y}) rotate(45)"/>`).join('')}
   ${v.lights?[86,577].map(x=>`<rect x="${x}" y="89" width="37" height="13" fill="#eef8ff" rx="2" stroke="#b0cada"/>`).join(''):''}
   <text x="350" y="97" font-size="24" text-anchor="middle" fill="#fff" font-weight="800">${esc(v.name)}</text>
   <text x="350" y="126" font-size="17" text-anchor="middle" fill="#fff">${v.turf?'인조잔디':'흙구장'} · ${v.lights?'야간 조명':'주간 훈련'}</text>
  </svg>`;
}
function schoolParkOpen(n){
  if(UI.cast||document.querySelector('dialog.school-ground'))return;
  const park=schoolGround(n);if(!park)return;
  const data=schoolGroundData(park),v=park.venue,dialog=document.createElement('dialog');
  const duel=['P','B'].map(key=>data.targets.find(t=>t.slot===key));
  const canPitch=duel.every(Boolean)&&data.targets.some(t=>t.slot==='C');
  const facility=SCH_FAC_K.filter(k=>v.facilities[k]&&k!=='turf'&&k!=='light')
    .map(k=>SCH_FAC[k].n+(v.facilities[k]==='old'?' (노후)':'')).join(' · ');
  dialog.className='school-ground';dialog.setAttribute('aria-labelledby','sp-title');
  dialog.style.setProperty('--school',park.primary);
  dialog.innerHTML=`<header>${schBadge(n,52)||clubBadgeImage({s:park.crest},52)}<div><h2 id="sp-title">${esc(v.name)}</h2>
    <p>${esc(v.area||'고교 야구부')} · ${v.turf?'인조잔디':'흙구장'}${v.facilities.turf==='old'?' (노후)':''} · ${v.lights?'야간 조명':'주간 전용'}</p></div>
    <button class="sp-close" type="button" autofocus>닫기</button></header>
    <div class="sp-field"><div class="sp-plan">${schoolGroundPlan(park)}</div>
      <div class="sp-model" data-state="pending"><span role="status" class="cs-3d-status">구장을 준비하고 있습니다.</span></div>
      <div class="sp-label" aria-live="polite">교내 연습경기</div></div>
    <nav aria-label="구장 시점">
      <div class="sp-lenses">${[['park','구장'],['wide','전체'],['plate','포수 뒤'],['hitter','타석'],['broadcast','중계']].map(([k,l])=>`<button type="button" data-shot="${k}" aria-pressed="${k==='park'}">${l}</button>`).join('')}</div>
      <div class="sp-practice"><button type="button" data-drill aria-pressed="false">투구 훈련</button>${v.lights?'<button type="button" data-light>야간 보기</button>':''}
      ${canPitch?'<button type="button" data-throw>한 구 던지기</button>':''}</div>
    </nav>
    <footer><div class="sp-team"><b>${canPitch?`투수　${esc(duel[0].name)}　·　타자　${esc(duel[1].name)}`:'학교 시설'}</b>
      <span>${esc(facility||'야구부 훈련장')}</span></div>
      <div class="sp-record">${schoolRecentResult(n)}</div></footer>`;
  const host=dialog.querySelector('.sp-model'),pitch=dialog.querySelector('[data-throw]');
  const toggle=dialog.querySelector('[data-light]'),panel=dialog.querySelector('nav');
  const drill=dialog.querySelector('[data-drill]'),tag=dialog.querySelector('.sp-label');
  const mode=()=>data.practiceOnly?'투구 훈련':'교내 연습경기';
  let daylight=true,view='park',cycle=0,attempt=0;
  const timers=new Set();
  const finish=()=>{
    attempt++;
    for(const id of timers)clearTimeout(id);timers.clear();
    if(typeof Match3D!=='undefined'&&!UI.cast){
      Match3D.dispose();Match3D.pitchView?.(castPitchView());
    }
    dialog.remove();
  };
  const close=()=>{if(dialog.open)dialog.close();if(dialog.isConnected)finish();};
  const later=(fn,ms)=>{
    const id=setTimeout(()=>{timers.delete(id);if(dialog.open&&host.dataset.state==='ready')fn();},ms);
    timers.add(id);
  };
  const show=next=>{
    view=next;
    for(const b of panel.querySelectorAll('button[data-shot]'))b.setAttribute('aria-pressed',String(b.dataset.shot===view));
    if(host.dataset.state==='ready')Match3D.pitchView?.(view);
  };
  async function mount(){
    const token=++attempt;
    panel.hidden=true;host.dataset.state='loading';dialog.dataset.mode='loading';
    host.querySelector('.cs-3d-status').textContent='구장을 준비하고 있습니다.';
    try{
      if(typeof foLoadEmbedded3D==='function')foLoadEmbedded3D();
      if(typeof Match3D!=='undefined'){
        Match3D.dispose();Match3D.sync(data);
        const ok=await Match3D.mount(host,{venue:v,day:daylight,view});
        if(token!==attempt||!dialog.open)return;
        if(ok){dialog.dataset.mode='ready';panel.hidden=false;show(view);return;}
      }
    }catch(e){console.warn('학교 구장 보기',e);}
    if(token!==attempt||!dialog.open)return;
    host.dataset.state='fallback';dialog.dataset.mode='plan';
    dialog.querySelector('.sp-label').textContent='구장 배치도';
  }
  drill.onclick=()=>{
    data.practiceOnly=!data.practiceOnly;
    drill.setAttribute('aria-pressed',String(data.practiceOnly));
    drill.textContent=data.practiceOnly?'연습경기':'투구 훈련';
    tag.textContent=mode();
    Match3D.sync(data);
  };
  if(pitch)pitch.onclick=()=>{
    if(pitch.disabled||!Match3D.ready())return;
    pitch.disabled=drill.disabled=true;if(toggle)toggle.disabled=true;
    // A single bullpen throw, no generated plate appearance or change
    // to the game, commentary, year, fatigue, player or random stream.
    const ms=Match3D.pitchReleaseMs(data.delivery,true),flight=552;
    const q={x:[.36,.68,.52][cycle%3],y:[.48,.62,.35][cycle%3],th:data.th||'우'};
    cycle++;
    Match3D.windup(ms,data.delivery,true);
    later(()=>{
      Match3D.receive('dsch-C','pitch',flight,CFP.P,q);
      Match3D.flight(CFP.P,CHM,flight,false,false,q);
    },ms);
    if(!data.practiceOnly)later(()=>{
      Match3D.umpireCall('strike',900);
      tag.textContent='교내 연습경기 · 스트라이크';
    },ms+flight+40);
    later(()=>{
      Match3D.hideBall();Match3D.sync(data);tag.textContent=mode();
      pitch.disabled=drill.disabled=false;if(toggle)toggle.disabled=false;
    },ms+flight+1152);
  };
  if(toggle)toggle.onclick=()=>{
    daylight=!daylight;toggle.textContent=daylight?'야간 보기':'주간 보기';
    mount();
  };
  for(const b of panel.querySelectorAll('button[data-shot]'))b.onclick=()=>show(b.dataset.shot);
  dialog.querySelector('.sp-close').onclick=close;
  dialog.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}});
  dialog.addEventListener('close',()=>{if(dialog.isConnected)finish();},{once:true});
  dialog.addEventListener('click',e=>{
    if(e.target===dialog){
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
    }
  });
  document.body.append(dialog);dialog.showModal();mount();
}
Object.assign(A,{schoolPark(v){ schoolParkOpen(String(v)); }});
