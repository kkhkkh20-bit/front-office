/* Device display preferences. Follow the employer until the player explicitly
   chooses a skin. Never write palette data to a career, club, logo or photo. */
const FO_TONE_KEY='fronttime-preset-tone';
const FO_SKIN_KEY='fronttime-ui-skin', FO_SKIN_COLORS='fronttime-ui-skin-colors';
const FO_SKINS=[['team','구단 색 · 기본'],['custom','직접 설정'],['base','블루'],['charcoal','차콜'],['classic','클래식'],['burgundy','버건디'],['gold','골드']];
const FO_SKIN_BLUE={main:'#255fcc',bg:'#0b1320'};
function foSkinKey(value){return FO_SKINS.some(([key])=>key===value)?value:'team';}
function foSkin(){
  return foSkinKey(typeof document!=='undefined'?document.documentElement.dataset.foSkin:null);
}
function foSkinHex(v){return typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():'';}
function foSkinReadColors(data){
  try{
    const pair=JSON.parse(data),main=foSkinHex(pair?.main),bg=foSkinHex(pair?.bg);
    if(main&&bg)return {main,bg};
  }catch(e){}
  return null;
}
/* Keep the exact primary fill. Pick its foreground at the WCAG 4.5:1
   crossover. Bound the luminance of reading surfaces, including a white
   wallpaper behind the 89% panel or 92% striped rows. */
function foSkinPalette({main,bg},club){
  const rgb=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16));
  const mix=(a,b,k)=>{const end=rgb(b);return '#'+rgb(a).map((x,i)=>Math.round(x+(end[i]-x)*k).toString(16).padStart(2,'0')).join('');};
  const light=h=>rgb(h).reduce((v,x,i)=>{
    const c=x/255;
    return v+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  },0);
  const shade=(h,max)=>{
    if(light(h)<=max)return h;
    let low=0,high=1;
    for(let i=0;i<9;i++){
      const mid=(low+high)/2;
      if(light(mix('#000000',h,mid))<=max)low=mid;else high=mid;
    }
    return mix('#000000',h,low);
  };
  const darkInk=light(main)>.183, white='#ffffff';
  const back=shade(club?mix('#0d1217',bg,.15):bg,.024);
  const surface=(n,k,cap)=>shade(mix(n,back,k),cap);
  const [r,g,b]=rgb(main);
  // A neutral reading surface and a warmer red for active controls keep
  // crimson kits from tinting the text and table rows pink.
  const warm=club&&r>g*1.6&&r>b*1.3;
  const accent=warm?mix(main,'#a9430f',.34):main;
  const select=(n,k,cap)=>shade(mix(warm?'#423936':n,accent,k),cap);
  const hover=darkInk?mix(main,light(main)>.48?'#000000':white,.09):shade(mix(main,white,.08),.182);
  return {
    bg:back,panel:surface('#1a222c',.35,.014),panel2:surface('#222c38',.35,.021),
    head:surface('#2a3746',.32,.035),'fr-head':club?shade(mix('#121820',bg,.68),.023):back,
    'fr-line':surface('#35404e',.28,.056),'fr-line2':surface('#54647a',.22,.13),
    'fr-open':select('#364453',.35,.043),'fr-chip':select('#53657b',.44,.10),
    'fr-hover':select('#333e4b',.20,.039),sf0:surface('#161e29',.42,.024),
    sf1:surface('#324051',.32,.047),sf2:select('#45566b',.24,.077),
    go:main,'go-hi':hover,'go-ink':darkInk?'#000000':white,
    // Fade away from the text colour, including custom colours near the
    // 4.5:1 crossover. A black overlay under dark text loses contrast.
    'go-start':darkInk?mix(main,white,.1):mix(main,'#000000',.24),
    'go-drop':darkInk?hover:mix(main,'#000000',.32),
    'go-edge':light(main)<.08?mix(main,white,.46):'transparent',
    'acc-btn':shade(main,.16),'acc-btn-hi':shade(hover,.182),focus:warm?'#fff1d8':mix(main,white,.76)
  };
}
let foSkinClub=null,foSkinCustom=null,foSkinLocalOnly=false;
function foSkinPair(){return foSkinCustom||foSkinClub||FO_SKIN_BLUE;}
function foPresetSkin(skin){return skin!=='team'&&skin!=='custom';}
function foSkinTone(value){
  const tone=value==='full'?'full':'accent';
  let local=false;
  try{localStorage.setItem(FO_TONE_KEY,tone);}catch(e){local=true;}
  document.documentElement.dataset.foTone=tone;
  foApplySkin(foSkin(),local||foSkinLocalOnly);
}
function foToneLabel(){return document.documentElement.dataset.foTone==='full'?'색감 · 기존':'색감 · 포인트';}
function foSkinStatus(){return foSkinLocalOnly?'지금 열린 창에만 적용':'이 기기에 저장';}
function foSkinPaint(skin){
  const style=document.documentElement.style;
  // Keep the two live previews independent of the active skin. Presets keep
  // their own CSS values. No layout, grade or state token is written here.
  for(const key of ['team','custom']){
    const colors=key==='team'?foSkinClub||FO_SKIN_BLUE:foSkinPair();
    const vars=foSkinPalette(colors,key==='team');
    for(const k of ['bg','panel2','go','go-ink'])style.setProperty('--fo-'+key+'-'+k,vars[k]);
    if(key===skin)for(const [k,v] of Object.entries(vars))style.setProperty('--fo-paint-'+k,v);
  }
}
function foSkinTeam(t){
  const pal=t&&tpal(t);
  const pair=pal?{main:foSkinHex(pal[0])||FO_SKIN_BLUE.main,bg:foSkinHex(pal[2])||FO_SKIN_BLUE.bg}:null;
  if(pair?.main===foSkinClub?.main&&pair?.bg===foSkinClub?.bg)return;
  foSkinClub=pair;
  foSkinPaint(foSkin());
}
function foApplySkin(value,sessionOnly=false){
  if(typeof document==='undefined')return;
  foSkinLocalOnly=sessionOnly;
  const skin=foSkinKey(value);
  foSkinPaint(skin);
  document.documentElement.dataset.foSkin=skin;
  for(const card of document.querySelectorAll('.fo-skin-card')){
    card.querySelector('.fo-skin-note').textContent=foSkinStatus();
    for(const button of card.querySelectorAll('[data-a="foSkinChoose"]')){
      button.setAttribute('aria-pressed',String(button.dataset.v===skin));
    }
    const tone=card.querySelector('[data-a="foSkinTone"]');
    if(tone){
      tone.hidden=!foPresetSkin(skin);
      tone.dataset.v=document.documentElement.dataset.foTone==='full'?'accent':'full';
      tone.textContent=foToneLabel();
    }
    card.querySelector('.fo-custom-fields').hidden=skin!=='custom';
    for(const field of card.querySelectorAll('[data-skin-color]')){
      const v=foSkinPair()[field.dataset.skinColor];
      if(field.value!==v)field.value=v;
    }
  }
}
function foSkinChoose(value){
  if(value!==foSkinKey(value))return;
  let saved=true;
  if(value==='custom')foSkinCustom={...foSkinPair()};
  try{
    if(value==='custom')localStorage.setItem(FO_SKIN_COLORS,JSON.stringify(foSkinCustom));
    localStorage.setItem(FO_SKIN_KEY,value);
  }catch(e){saved=false;}
  foApplySkin(value,!saved);
}
function foSkinFromTeam(){
  foSkinCustom=foSkinClub||FO_SKIN_BLUE;
  foSkinChoose('custom');
}
/* The control finish belongs to the device, not to the skin or save slot. */
const FO_BUTTON_KEY='fronttime-button-style';
function foButtonStyle(){
  return document.documentElement.dataset.foButtons==='classic'?'classic':'modern';
}
function foApplyButtons(value){
  document.documentElement.dataset.foButtons=value==='classic'?'classic':'modern';
  for(const b of document.querySelectorAll('[data-a="foButtonsChoose"]')){
    const on=b.dataset.v===foButtonStyle();
    b.setAttribute('aria-pressed',String(on));
    b.classList.toggle('on',on);
  }
}
function foButtonsChoose(value){
  if(value!=='modern'&&value!=='classic')return;
  foApplyButtons(value);
  try{localStorage.setItem(FO_BUTTON_KEY,value);}
  catch(e){toast('버튼 스타일을 지금 열린 창에만 적용했습니다.');}
}
function foButtonPicker(){
  const option=(key,text)=>`<button type="button" data-a="foButtonsChoose" data-v="${key}" class="${foButtonStyle()===key?'on':''}" aria-pressed="${foButtonStyle()===key}">${text}</button>`;
  return `<div class="row between fo-button-picker"><b>버튼 스타일</b><div class="seg" role="group" aria-label="버튼 스타일">
    ${option('modern','새 버튼')}${option('classic','기존 버튼')}
  </div></div>`;
}
/* A separate device preference, also available before a career is open. */
const FO_RATING_KEY='fronttime-rating-colors';
const FO_RADAR_CLASSIC_KEY='fronttime-radar-classic';
let foRadarClassic=false;
function foApplyRadarClassic(value){
  foRadarClassic=value==='1';
  for(const input of document.querySelectorAll('input[data-radar-classic]'))input.checked=foRadarClassic;
}
let foRatingLocalOnly=false;
function foRatingStatus(){return foRatingLocalOnly?'지금 열린 창에만 적용':'이 기기에 저장';}
function foApplyRating(value,sessionOnly=false){
  ratingUsePrevious=value!=='current';
  foRatingLocalOnly=sessionOnly;
  for(const card of document.querySelectorAll('.fo-rating-card')){
    card.querySelector('.fo-rating-note').textContent=foRatingStatus();
    for(const b of card.querySelectorAll('[data-a="foRatingChoose"]')){
      b.setAttribute('aria-pressed',String((b.dataset.v==='previous')===ratingUsePrevious));
    }
  }
}
function foRatingChoose(value){
  if(value!=='previous'&&value!=='current')return;
  let saved=true;
  try{localStorage.setItem(FO_RATING_KEY,value);}catch(e){saved=false;}
  foApplyRating(value,!saved);
}
function foRatingCard(){
  const small=dv20(), samples=small?[30,45,55,65,70]:[30,45,60,75,85];
  const option=(key,label,bands)=>`<button type="button" class="fo-rating-choice" data-a="foRatingChoose" data-v="${key}" aria-pressed="${bands===ratingPalette()}">
    <span>${label}${foChoiceMark()}</span><span class="fo-rating-preview" aria-hidden="true">${samples.map(n=>`<b style="color:${ratingInk(n,small,bands)}">${n}</b>`).join('')}</span></button>`;
  return `<section class="card fo-rating-card"><header class="ui-bar"><h2>능력치 색상</h2>
    <label class="chk fo-radar-classic"><input type="checkbox" data-radar-classic${foRadarClassic?' checked':''}>이전 차트</label>
    <span class="fo-rating-note" role="status">${foRatingStatus()}</span></header>
    <div class="fo-rating-options" role="group" aria-label="선수와 스태프 능력치 색상">
      ${option('previous','이전 색 · 기본',FO_PREVIOUS_INKS)}${option('current','현재 색',FO_GRADES)}
    </div></section>`;
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
  try{foApplyButtons(localStorage.getItem(FO_BUTTON_KEY));}catch(e){foApplyButtons(null);}
  try{foApplyRating(localStorage.getItem(FO_RATING_KEY));}catch(e){foApplyRating(null,true);}
  try{foApplyRadarClassic(localStorage.getItem(FO_RADAR_CLASSIC_KEY));}catch(e){foApplyRadarClassic(null);}
  document.addEventListener('change',e=>{
    if(!e.target.matches?.('input[data-radar-classic]'))return;
    const value=e.target.checked?'1':'0';
    foApplyRadarClassic(value);
    try{localStorage.setItem(FO_RADAR_CLASSIC_KEY,value);}
    catch(e){toast('이전 차트를 지금 열린 창에만 적용했습니다.');}
  });
  let initial='',unavailable=false;
  try{
    document.documentElement.dataset.foTone=localStorage.getItem(FO_TONE_KEY)==='full'?'full':'accent';
    initial=localStorage.getItem(FO_SKIN_KEY);
    foSkinCustom=foSkinReadColors(localStorage.getItem(FO_SKIN_COLORS));
  }catch(e){unavailable=true;}
  foApplySkin(initial==='custom'&&!foSkinCustom?'team':initial,unavailable);
  window.addEventListener('storage',e=>{
    if(![FO_SKIN_KEY,FO_SKIN_COLORS,FO_RATING_KEY,FO_RADAR_CLASSIC_KEY,FO_TONE_KEY,FO_BUTTON_KEY,null].includes(e.key))return;
    if(e.storageArea&&e.storageArea!==window.localStorage)return;
    if(e.key===FO_RADAR_CLASSIC_KEY||e.key===null)foApplyRadarClassic(e.newValue);
    if(e.key===FO_RADAR_CLASSIC_KEY)return;
    if(e.key===FO_BUTTON_KEY||e.key===null)foApplyButtons(e.newValue);
    if(e.key===FO_BUTTON_KEY)return;
    if(e.key===FO_TONE_KEY||e.key===null){
      document.documentElement.dataset.foTone=e.newValue==='full'?'full':'accent';
      if(e.key===FO_TONE_KEY)return foApplySkin(foSkin());
    }
    if(e.key===FO_RATING_KEY||e.key===null)foApplyRating(e.newValue);
    if(e.key===FO_RATING_KEY)return;
    if(e.key!==FO_SKIN_KEY)foSkinCustom=foSkinReadColors(e.newValue);
    const skin=e.key===FO_SKIN_COLORS?foSkin():e.newValue;
    foApplySkin(skin==='custom'&&!foSkinCustom?'team':skin);
  });
  function updateSkinColor(e){
    const field=e.target,k=field.dataset?.skinColor;
    if((k!=='main'&&k!=='bg')||foSkin()!=='custom'||!field.closest('.fo-custom-fields'))return;
    const value=foSkinHex(field.value);
    if(!value){if(e.type==='change')field.value=foSkinPair()[k];return;}
    foSkinCustom={...foSkinPair(),[k]:value};
    if(e.type==='change')foSkinChoose('custom');
    else foApplySkin('custom',foSkinLocalOnly);
  }
  document.addEventListener('input',updateSkinColor);
  document.addEventListener('change',updateSkinColor);
}
function foChoiceMark(){
  return '<svg class="fo-picked" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m3 8.2 3.2 3.3 6.8-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function foSkinCard(){return foSkinPicker()+foRatingCard()+foBackground.card();}
function foSkinPicker(){
  const current=foSkin();
  const choice=([key,label])=>`<button type="button" class="fo-skin" data-a="foSkinChoose" data-v="${key}" aria-pressed="${current===key}">
    <span class="fo-skin-name">${label}</span>
    <span class="fo-skin-demo" aria-hidden="true">${key==='team'&&foSkinClub?badge(G.user,18):stateGlyph(conditionArt(CND[1]))}<span class="fo-skin-go">${ICO.ff}${foChoiceMark()}</span></span></button>`;
  const field=([key,label])=>`<div class="fo-skin-field">
    <label>${label}<input type="color" data-skin-color="${key}" value="${foSkinPair()[key]}"></label>
    <input type="text" aria-label="${label} 색상 코드" spellcheck="false" autocomplete="off" maxlength="7" data-skin-color="${key}" value="${foSkinPair()[key]}"></div>`;
  return `<section class="card fo-skin-card"><header class="ui-bar"><h2>화면 스킨</h2><button class="tc-i" type="button" data-a="foSkinTone" data-v="${document.documentElement.dataset.foTone==='full'?'accent':'full'}" title="포인트 색감과 기존 색감 전환"${foPresetSkin(current)?'':' hidden'}>${foToneLabel()}</button><span class="fo-skin-note" role="status">${foSkinStatus()}</span></header>
    <div class="fo-skins" role="group" aria-label="화면 스킨">${FO_SKINS.map(choice).join('')}</div>
    <div class="fo-custom-fields"${current==='custom'?'':' hidden'}>
      ${[['main','메인색'],['bg','배경색']].map(field).join('')}
      <div class="row between">
        <span>밝은 배경은 읽기 편하게 어두워집니다.<span class="fo-custom-wall">배경색은 ‘스킨 기본’에서 보입니다.</span></span>
        <button type="button" class="btn" data-a="foSkinFromTeam">${foSkinClub?'구단 색 가져오기':'기본 색 가져오기'}</button>
      </div>
    </div>${foButtonPicker()}</section>`;
}
