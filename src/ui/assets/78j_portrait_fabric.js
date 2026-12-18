/* Front-panel embroidery, in the same order as the photographed home kits.
   Keep the full badge for the club UI, jersey patches and jacket pockets.
   These open silhouettes have to read at 7-10 pixels in a trade row. */
const KIT_STITCH_PATH=[
  'M67 6 74 23 93 24 79 36 83 54 67 44 51 54 55 36 41 24 60 23ZM53 34Q22 45 10 80L46 60 9 93 77 56 69 50 35 64Z',
  'M7 58 32 41 37 17 51 31 77 34 74 40 94 47 87 58 68 61 63 81 47 76 46 60 36 77 24 75 29 55ZM59 41 63 47 70 42Z',
  'M5 26Q32 15 50 45Q67 12 95 20Q73 28 59 67L49 75 40 67Q26 34 5 26ZM19 69Q50 88 81 69Q52 99 19 69',
  'M67 4 23 51 46 51 34 93 77 40 55 40ZM7 23 30 36 33 30 12 19ZM5 70 29 64 27 58 5 65ZM71 21 74 27 94 17 92 13ZM70 64 93 77 95 72 73 58Z',
  'M86 20C58 8 21 29 21 53S63 89 87 51C82 92 25 102 10 68S36 -2 86 20ZM84 30C59 23 36 47 50 58Q66 68 84 46C69 83 31 77 30 55S60 12 84 30',
  'M7 12 37 28 63 28 93 12 85 62 50 91 15 62ZM23 35 30 54 46 58 37 43ZM77 35 63 43 54 58 70 54ZM39 69 50 78 61 69Z',
  'M50 4C63 26 47 30 63 44Q73 40 70 22C117 62 81 88 51 88S-6 62 29 34Q27 49 38 49C30 26 49 26 50 4ZM48 46C53 65 25 65 49 82Q69 73 48 46',
  'M21 50C3 50 3 24 25 25C30 10 46 8 55 18C65 9 79 17 79 26C98 27 97 50 80 50H64L43 67H57L26 94 35 72H19L45 50Z',
  'M5 64C22 13 66 2 80 40C60 19 35 39 57 51Q74 60 93 40Q88 78 54 65C36 59 33 48 5 64ZM6 80Q32 61 54 75Q73 85 94 67Q79 96 51 82Q28 73 6 85Z',
  'M45 30A14 14 0 1 1 55 30V40H76V48H55V82Q75 78 80 66L72 64 90 54 93 74 86 69Q73 88 50 93Q27 88 14 69L7 74 10 54 28 64 20 66Q25 78 45 82V48H24V40H45ZM43 17A7 7 0 1 0 57 17A7 7 0 1 0 43 17Z',
  'M50 6 63 35 95 38 70 60 77 92 50 75 23 92 30 60 5 38 37 35Z',
  'M8 29 32 47 50 14 68 47 92 29 83 68H17ZM18 75H82V84H18Z',
  'M21 71 65 13Q77 1 88 12T86 33L32 81 35 86 27 93 10 76 17 68ZM19 20A13 13 0 1 0 20 20Z',
  'M4 80 36 19 55 48 66 30 96 80ZM26 59 37 53 47 59 36 39Z'
];
const KIT_STITCH_CACHE=new Map();
// The nicknames on the jerseys are English, even when the save contains
// only their Korean spellings (e.g. 코메츠 = Comets and 나이츠 = Knights).
// Index by name, never by the destination club ID or its original colours.
const KIT_NICK_INITIAL=new Map();
for(const [key,names] of Object.entries({
  A:'앵커스 아치스 에어로스 아퀴덕츠 오로라스',
  B:'블레이즈 볼츠 블루윙스 베어스 베어캣츠 블루노츠 벌룬스 블루스',
  C:'코메츠 크레인스 클리퍼스 콜러스 크라운스 클라우드레퍼즈 코요테스 코튼킹스 코르세어스 코럴스 캐피털스',
  D:'다이노스 델타스 데저트캣츠 데저트로즈',
  E:'엠파이어 이글스 익스플로러스',
  F:'팰컨스 팔콘스 플라밍고스 포저스 피들러스',
  G:'자이언츠 골드러시 글래스메이커스',
  H:'하운즈 하이커스 히어로즈 하버스 하트랜더스 하이롤러스 하베스터스 하버라이츠 핫스프링스',
  I:'아이언스 아이스보츠 아이언맨', K:'카이츠 나이츠 기아 키움 케이티 고려대 건국대 경희대 경북고 경기고 경남고 계명대',
  L:'라이온즈 랜더스 롯데 엘지 랜턴스 론스타 리버티 런처스 라일락스 레더워커스',
  M:'맘모스 마린스 모터스 매그파이스 마린타이거스 마운틴호크스 마야스',
  N:'노스스타 노스맨 뉴오비츠 뉴스타즈 엔씨',
  O:'오비츠 오비터스 아울스 오션스 올멕스',
  P:'페넌츠 파일럿츠 피치스 피크스 파인스 프레리독스 팜트리스 피닉스 퓨마스',
  R:'레드폭스 레인저스 리버보츠 레드클레이스 레이서스 라이징스 레이븐스 라이스킹스 리버크로서스 레드스내퍼스',
  S:'시걸스 스파크스 스톰 스위프츠 스타즈 선샤인 스카우츠 선셋 스팀 시라이언스 서퍼스 스콜피온스 스노호크스 시독스 솔티즈 실버러시 샤치즈 스노베어스 선버즈 스틸호스 실버마이너스 실버스타스 시에라스 서던크로스 서프 에스에스지',
  T:'썬더스 선더스 토치스 타이즈 타이거즈 타이거스 트윈스 타이드러너스 서러브레즈 타이탄스 탈라베라스 터쿼이즈',
  U:'유니콘스', V:'볼케이노스 바이퍼스',
  W:'웨이브스 위즈 윈디스 랭글러스 와사치스 와일드캐터스 울브스'
}))for(const name of names.split(' '))KIT_NICK_INITIAL.set(name,key);
function kitNameInitial(name){
  if(!name)return '';
  const word=String(name).normalize('NFKC').trim();
  const known=KIT_NICK_INITIAL.get(word);
  if(known)return known;
  // For custom names, skip decorative characters and numbers. Decompose
  // Latin accents without splitting Korean syllables into jamo.
  const first=word.replace(/[À-ž]/g,ch=>ch.normalize('NFD')[0]).match(/[a-z가-힣]/i)?.[0];
  if(!first)return '';
  const c=first.charCodeAt(0)-44032;
  if(c<0)return first.toUpperCase();
  const onset=Math.floor(c/588);
  return onset===11?'AAYYEEYYOWWOYUWWWYEUI'[Math.floor(c%588/28)]:'GGNDDRMBBSSEJJCKTPH'[onset];
}
// A club's own cap lettering (cafe 12-18, t.capText) wins in every cap mode.
function kitCapText(t){
  return typeof capTextClean==='function'&&capTextClean(t?.capText)||'';
}
// The automatic letters, shown as the placeholder of the cap lettering fields.
function kitCapAutoText(t){
  if(kitCapMode!=='initial'||!t)return '자동';
  return kitInitialSpec(tnick(t),{...t,capText:''})?.letters||'자동';
}
function kitInitialSpec(name,t){
  const own=kitCapText(t);
  if(own)return {letters:own,initial:true,own:true};
  if(kitCapMode!=='initial')return;
  const letters=kitNameInitial(name)||kitNameInitial(t?.nick)||kitNameInitial(t?.logo?.code)||kitNameInitial(t?.city)||'B';
  return {letters,initial:true};
}
// Single-letter cap artwork. Wide counters survive the 44px trade list.
// These paths also avoid differences in the fonts installed on phones.
const KIT_CAP_LETTERS={
  A:'M6 88V78H14L36 12 59 7 85 78H94V88H58V78H66L62 65H36L32 78H40V88ZM40 53H58L49 25Z',
  B:'M14 10H54Q82 10 82 30Q82 42 68 47Q86 51 86 67Q86 88 56 88H14V78H23V20H14ZM40 21V42H51Q64 42 64 31Q64 21 51 21ZM40 53V77H54Q68 77 68 65Q68 53 54 53Z',
  C:'M84 10V37H73Q69 21 53 21Q31 21 31 49Q31 77 54 77Q72 77 78 61L88 66Q81 90 51 90Q12 90 12 49Q12 9 52 9Q66 9 75 16Z',
  D:'M12 10H48Q88 10 88 49Q88 88 48 88H12V78H21V20H12ZM39 22V76H48Q69 76 69 49Q69 22 48 22Z',
  E:'M15 10H84V34H73L69 22H41V42H61V55H41V76H69L74 63H85V88H15V78H24V20H15Z',
  F:'M16 10H85V35H74L70 22H43V43H66V56H43V78H55V88H16V78H25V20H16Z',
  G:'M83 11V35H72Q67 21 52 21Q29 21 29 50Q29 78 52 78Q62 78 67 74V57H51V46H91V57H84V82Q69 90 50 90Q10 90 10 50Q10 9 51 9Q66 9 74 16Z',
  H:'M9 10H43V20H35V41H65V20H57V10H91V20H82V78H91V88H57V78H65V55H35V78H43V88H9V78H18V20H9Z',
  I:'M26 10H74V21H60V77H74V88H26V77H40V21H26Z',
  J:'M36 10H88V21H77V64Q77 90 45 90Q13 90 13 59H29Q30 77 45 77Q59 77 59 62V21H36Z',
  K:'M9 10H43V20H34V45L59 20H53V10H89V20H80L54 45 81 78H91V88H54V78H61L41 55 34 62V78H43V88H9V78H17V20H9Z',
  L:'M16 10H55V20H43V76H68L75 57H86L83 88H16V78H25V20H16Z',
  M:'M5 10H35L50 52 65 10H95V20H87V78H95V88H64V78H71V33L53 82H46L28 33V78H35V88H5V78H13V20H5Z',
  N:'M9 10H36L67 60V20H58V10H91V20H82V88H65L33 37V78H42V88H9V78H18V20H9Z',
  O:'M50 8Q89 8 89 49Q89 90 50 90Q11 90 11 49Q11 8 50 8ZM50 21Q30 21 30 49Q30 77 50 77Q70 77 70 49Q70 21 50 21Z',
  P:'M15 10H56Q86 10 86 34Q86 59 56 59H42V78H55V88H15V78H24V20H15ZM42 22V47H54Q68 47 68 34Q68 22 54 22Z',
  Q:'M50 8Q88 8 88 47Q88 66 77 77L92 89H69L64 85Q57 87 50 87Q12 87 12 47Q12 8 50 8ZM50 21Q30 21 30 47Q30 73 49 74L39 63 50 55 65 67Q70 60 70 47Q70 21 50 21Z',
  R:'M11 10H55Q84 10 84 33Q84 49 67 54L82 77L93 81V89H69L49 57H38V78H48V88H11V78H20V20H11ZM38 22V45H53Q66 45 66 33Q66 22 53 22Z',
  S:'M80 10V35H69Q65 21 47 21Q33 21 33 30C33 43 84 36 84 64Q84 90 51 90Q35 90 25 83L16 89V62H27Q33 78 52 78Q67 78 67 68C67 53 16 62 16 33Q16 9 47 9Q63 9 72 15Z',
  T:'M10 9Q50 15 90 9L88 37H77L73 23H59V77L70 80V89H30V80L41 77V23H27L23 37H12Z',
  U:'M9 10H44V20H35V60Q35 77 50 77Q66 77 66 60V20H57V10H91V20H82V60Q82 90 49 90Q17 90 17 60V20H9Z',
  V:'M6 10H43V20H34L51 69 68 20H59V10H94V20H85L59 88H40L15 20H6Z',
  W:'M3 10H34V20H26L34 64 45 22H56L67 64 75 20H67V10H97V20H90L75 88H59L50 51 41 88H25L10 20H3Z',
  X:'M8 10H44V20H36L51 39 65 20H58V10H91V20H83L60 48 83 78H92V88H56V78H64L49 58 34 78H42V88H8V78H16L40 49 17 20H8Z',
  Y:'M7 10H42V20H35L51 43 66 20H59V10H93V20H85L59 56V78H70V88H30V78H41V56L15 20H7Z',
  Z:'M17 10H84V23L38 76H70L74 61H85V88H15V75L61 22H31L28 37H17Z',
  // Three of the founding clubs start with S. The Seagulls use the
  // rounded S, the Sparks a sloping stroke and the Storm a cut corner.
  스파크스:'M91 10L81 35H67L69 24H42L37 38 77 46 82 54 72 81 60 89H8L18 63H32L30 75H57L62 60 22 52 17 44 27 17 39 10Z',
  스톰:'M27 10H73L84 21V36H67V25L63 22H37L33 26V37L38 41H71L84 53V76L72 88H27L15 76V62H32V72L36 76H63L67 72V59L62 55H28L16 44V21Z'
};
// City monograms, disambiguated where two clubs share the same city.
const KIT_CITY_LETTERS={
  MLB:'NY B T BA TB CH CL D KC M H TX S A SA NE P AT MI W C SL MW CI PI LA SF SD AZ CO',
  AAA:'SC W B N D CH C T O SP SL R TA S LV SY LH G J RO I M NA L IN OK SA EP RE AB',
  NPB:'T O N H Y TR F S SE C SA K',CPBL:'T N TY TC TN K',
  LMB:'TJ M MO S T CH D NL A SL MC P O ME C CA V VE L Q'
};
function kitCapInitial(name){
  const word=String(name||'').trim();
  const latin=word.match(/^[a-z\d]+/i)?.[0];
  if(latin)return (latin.length<3?latin:latin[0]).toUpperCase();
  const c=word.charCodeAt(0)-44032;
  if(!(c>=0&&c<11172))return 'B';
  // Initial consonant, or the vowel for a silent first consonant.
  const first=Math.floor(c/588);
  return first===11?'AAYYEEYYOWWWYUWUWYEUI'.charAt(c%588/28):'GGNDDLMBBSSEJJCKTPH'[first];
}
function kitStitchSpec(t,id){
  const l=t?.logo||{},nick=t?tnick(t):'',name=t?.disp||nick;
  const emb=l.emb,shape=emb?LOGO_EMB.indexOf(emb):-1;
  if(shape>=0&&KIT_STITCH_PATH[shape])return {shape};
  if(l.code)return {letters:l.code};
  // The editor's text-only badge uses the first two characters when the
  // owner leaves its code empty. Keep those characters on the cap as well.
  if(emb==='글자')return {letters:Array.from(nick||t.code||'BC').slice(0,2).join('')};
  if(TEAM_DEF[id]&&nick===TEAM_DEF[id].nick)return {shape:id};
  if((id===10||id===11)&&!t?.disp&&!t?.abbr)return {shape:id};
  if(id>=10&&!t?.disp&&!t?.abbr&&t?.city){
    const city=t.patchIdentity?.displayCity||t.city;
    return {letters:(kitCapInitial(city)+kitCapInitial(nick)).slice(0,2)};
  }
  const first=name.split(/\s+/)[0];
  return {letters:kitCapInitial((t?.abbr||first===t?.city)?nick:first)};
}
// Only the optional automatic mode classifies uploaded images.
function kitSingleThread(mark){
  if(mark.singleThread!=null)return mark.singleThread;
  const d=markPixels(mark);
  let n=0,holes=0;
  const sum=[0,0,0],sq=[0,0,0];
  for(let y=1;y<128;y+=2){
    let runs=0,last=false;
    for(let x=1;x<128;x+=2){
      const i=(y*128+x)*4,solid=d[i+3]>142;
      if(solid&&!last)runs++;
      last=solid;
      if(!solid)continue;
      n++;
      for(let j=0;j<3;j++){const v=d[i+j];sum[j]+=v;sq[j]+=v*v;}
    }
    if(runs>4)holes++;
  }
  return mark.singleThread=!!n&&holes<8&&sq.every((v,j)=>v/n-(sum[j]/n)**2<36**2);
}
function kitEmbroidery(kit,mark){
  const initial=kit?.stitch?.initial;
  if((!kit?.mark&&!initial)||typeof document==='undefined')return null;
  if((kit.upload||kit.sym)&&!initial){
    const image=mark||kitMark(kit);
    // Never cache a substitute monogram while the actual image is loading.
    // A club's own cap symbol (cafe 12-18) is meant for the cap, so the automatic mode keeps it.
    if(image&&!image.bad&&(!kit.autoCap||kit.sym||!image.ok||kitSingleThread(image)))return image;
  }
  const {shape,letters}=kit.stitch||{},[lg,id]=String(kit.key).split(':');
  const label=letters||(lg==='sch'?kit.name[0]:KIT_CITY_LETTERS[lg]?.split(' ')[id])||kitCapInitial(kit.name);
  const ink=cLum(kit.cap)>.64?'#182339':shape===6?'#ffce47':'#f4f3ec';
  const glyph=initial&&label==='S'&&(kit.name==='스파크스'||kit.name==='스톰')?kit.name:label;
  const key=JSON.stringify([ink,shape,shape==null?glyph:'',!!initial]);
  const cached=KIT_STITCH_CACHE.get(key);
  if(cached)return cached;
  const c=document.createElement('canvas');c.width=c.height=160;
  const g=c.getContext('2d');
  g.scale(1.6,1.6);
  const outline=initial?KIT_CAP_LETTERS[glyph]:KIT_STITCH_PATH[shape];
  const path=outline&&new Path2D(outline);
  if(!path){
    g.font='900 86px Georgia, "Noto Serif CJK KR", serif';
    g.textBaseline='alphabetic';g.textAlign='center';g.lineJoin='round';
    const m=g.measureText(label),w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
    const height=label.length===1?76:label.length===2?56:47;
    g.translate(50,48);g.scale(Math.min(1.22,85/(w||86)),Math.min(1.4,height/(h||86)));
    g.transform(1,0,-.065,1,0,0);g.translate(0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
  }
  // Underlay, relief and a fine diagonal satin stitch. The footprint
  // filter in amPhotoCrest integrates the thread at list resolution.
  for(const [color,dx,dy,width] of [['#0a0e19a6',1,4,5],['#9da3ad',0,1.8,3],[ink,0,0,2]]){
    g.save();g.translate(dx,dy);g.strokeStyle=g.fillStyle=color;g.lineWidth=width;g.lineJoin='round';
    if(path){g.stroke(path);g.fill(path,'evenodd');}
    else{g.strokeText(label,0,0);g.fillText(label,0,0);}
    g.restore();
  }
  g.resetTransform();g.globalCompositeOperation='source-atop';
  g.strokeStyle='#141b2a27';g.lineWidth=1.4;g.beginPath();
  for(let i=-160;i<164;i+=5){g.moveTo(i,0);g.lineTo(i+120,160);}
  g.stroke();
  // Bend embroidery around the crown. The top recedes, the side running
  // away from the studio light picks up less sheen. Do this once per mark.
  const flat=g.getImageData(0,0,160,160).data,raised=g.createImageData(160,160);
  for(let y=0;y<160;y++)for(let x=0;x<160;x++){
    const u=x/80-1,v=y/80-1;
    const xx=Math.round(80+80*u*(1-.06*v+.04*u*u)),yy=y-Math.round(u*u*6);
    if(xx<0||xx>=160||yy<0)continue;
    const i=(y*160+x)*4,s=(yy*160+xx)*4;
    if(!flat[s+3])continue;
    const sheen=1.02-.08*u-.07*v-.13*u*u;
    for(let j=0;j<3;j++)raised.data[i+j]=flat[s+j]*sheen;
    raised.data[i+3]=flat[s+3];
  }
  g.putImageData(raised,0,0);
  c.ok=c.fit=c.stitched=true;
  if(initial)c.initial=label;
  if(KIT_STITCH_CACHE.size>=96)KIT_STITCH_CACHE.delete(KIT_STITCH_CACHE.keys().next().value);
  KIT_STITCH_CACHE.set(key,c);
  return c;
}

// A single letter fills about 82% of the artwork square. Aim for 19–20%
// of the photographed crown width in ink, with air above the visor. Size
// the entire artwork uniformly so a W stays wide and an I stays narrow.
const KIT_CAP_STAMP=.235;
function kitCapFrame(width,cx,cy,room=width){
  const size=Math.min(width*KIT_CAP_STAMP,room*.78);
  return {left:cx-size/2,top:cy-size/2,size};
}
// Finished club sheets have a symbol to erase. Its edges vary by club
// and by resolution, so use only its centre. Measure the cloth below
// the mark and discard an isolated wide scanline (e.g. a dark wall).
function kitPhotoStamp(n,box,cloth,width){
  const [x,y,w,h]=box,cx=x+w/2,cy=y+h/2;
  if(!width){
    const spans=[];
    for(let j=1;j<=5;j++){
      const row=Math.round(cy+j*n/32)*n;
      let l=0,r=n-1;
      while(l<r&&!cloth(row+l))l++;
      while(r>l&&!cloth(row+r))r--;
      spans.push(r-l+1);
    }
    width=clamp(spans.sort((a,b)=>a-b)[3],n*.26,n*.58);
  }
  // Some v18 crowns reach the top edge of the source cell. Keep the
  // whole letter in frame. A compact crop reserves the crown, even if
  // the uploaded artwork is a single thin horizontal stroke.
  const frame=kitCapFrame(width,cx,cy,cy*2.5);
  frame.top=Math.max(frame.top,frame.size*.1);
  frame.cropTop=Math.max(0,Math.floor(cy-width*.265));
  return frame;
}
// A measured anchor supplies the panel centre on tilted poses. Limit
// the vertical shift to the central part of the usable front panel.
function kitPanelCrest(data,n,mask,fit,mark,anchor){
  if(!mark)return;
  const {width,top,height,cx}=fit,scale=384/n;
  const x=anchor?(anchor[4]+anchor[6]/2)/scale:cx;
  // A high, tilted bill can reveal blue-black hair below it. The first
  // gap in the centre of the cloth ends the front panel. Never size a
  // letter from a second patch of colour below that gap.
  let depth=height;
  if(anchor)for(let y=top+Math.ceil(height*.25);y<top+height*.86;y++){
    const mid=n*y+Math.floor(x),delta=Math.round(width*.045);
    if(mask[mid]+mask[mid-delta]+mask[mid+delta]<1.5){depth=y-top;break;}
  }
  const panel=depth-Math.min(.064*width,.17*depth);
  const y=anchor?clamp((anchor[5]+anchor[6]/2)/scale-top,panel*.49,panel*.54):panel*.53;
  const frame=kitCapFrame(width,x,top+y,panel);
  amPhotoCrest(data,n,[0,0,0,0,frame.left*scale,frame.top*scale,frame.size*scale],mark,128,128,mask);
}

// The grey studio background occasionally has a blue cast (especially on
// staff photos). Start on the front panel, follow strong blue cloth and
// allow one antialiased edge pixel. A faint tint must not grow the mask.
function kitStudioMask(data,n){
  const end=Math.ceil(n*.38)*n,mask=new Float32Array(n*n);
  const seen=new Uint8Array(end),queue=new Int32Array(end);
  let head=0,tail=0;
  for(let k=0;k<end;k++){
    const i=k*4;
    mask[k]=clamp((data[i+2]-Math.max(data[i],data[i+1])-8)/22,0,1);
  }
  for(let y=Math.floor(n*.07);y<n*.19;y++){
    const k=y*n+(n>>1);
    if(mask[k]>.7){seen[k]=1;queue[tail++]=k;break;}
  }
  while(head<tail){
    const k=queue[head++],x=k%n;
    for(let row=k-n;row<=k+n;row+=n){
      if(row<0||row>=end)continue;
      for(let j=row-(x>0?1:0);j<=row+(x<n-1?1:0);j++){
        if(!mask[j]||seen[j])continue;
        seen[j]=1;
        if(mask[j]>.55)queue[tail++]=j;
      }
    }
  }
  for(let k=0;k<end;k++)if(!seen[k])mask[k]=0;
  return mask;
}
// Measure the silhouette on the undecorated studio caps. Their crowns,
// tilts and visor depths differ even within the same 6x6 sheet. Keep the
// actual cloth as the alpha mask, never extend a drawn brim onto the face.
function kitCapProfile(mask,n,limit){
  let l=n,r=0,top=n;
  const bottom=new Int16Array(n);
  for(let x=0;x<n;x++){
    let count=0;
    for(let y=0;y<limit;y++)if(mask[y*n+x]>.55){
      top=Math.min(y,top);bottom[x]=y+1;count++;
    }
    if(count>=n*.023){l=Math.min(x,l);r=Math.max(x,r);}
  }
  const width=r-l+1,cx=(l+r+1)/2;
  if(width<n*.25||width>n*.86)return;
  const brim=new Float32Array(n),radius=Math.max(2,Math.round(width*.035));
  for(let x=l;x<=r;x++){
    let sum=0,count=0;
    for(let j=Math.max(l,x-radius);j<=Math.min(r,x+radius);j++)if(bottom[j]){
      const weight=radius+1-Math.abs(x-j);
      sum+=weight*bottom[j];count+=weight;
    }
    brim[x]=sum/Math.max(1,count);
  }
  const height=brim[Math.floor(cx)]-top;
  if(height<width*.17)return;
  return {l,r,width,cx,top,height,brim};
}
function kitStudioCap(data,n,mask,kit,mark,anchor){
  const rgb=photoRGB(kit.cap),limit=Math.ceil(n*(anchor ? .55 : .38));
  const fit=kitCapProfile(mask,n,limit);
  if(!fit)return false;
  const {l,r,width,cx,top,height,brim}=fit,base=capMidtone(data,mask),gold=capGoldRamp(kitGold(rgb),100);
  const dark=clamp((65-rgb[1]*.6-rgb[2]*.25-rgb[0]*.15)/50,0,1);
  const unit=width/125;
  // Studio key light from upper left. Preserve source folds and thread.
  // Dark wool reflects ambient light even where the dye is almost black.
  for(let x=0;x<n;x++){
    const u=(x+.5-cx)*2/width,a=Math.abs(u),edge=brim[clamp(x,l,r)];
    const arc=width*(.064+.054*a*a),join=edge-arc;
    for(let y=top;y<limit;y++){
      const k=y*n+x,i=k*4,alpha=mask[k];
      if(!alpha)continue;
      if(anchor&&data[i]>=data[i+1]&&data[i]>data[i+2])continue;
      const lum=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
      const cloth=clamp(lum/base,.12,2.15);
      const depth=clamp((y+.5-top)/(height*1.22),0,1),v=(y+.5-join)/unit;
      const panel=Math.max(0,1-(u+.18)**2*.73),roll=.54+.45*panel-.145*depth;
      const falloff=clamp((edge-y-.15)/unit,0,1);
      const bill=clamp(v+.5,0,1);
      const side=(a-.73*Math.sqrt(depth*(2-depth)))*62;
      const seam=Math.min(Math.abs(u)*62,Math.abs(side));
      const pit=Math.max(0,1-Math.abs(v)/1.55);
      const rib=(1-bill)*(.095*clamp(1-seam,0,1)-.054*clamp(1-Math.abs(seam-1.45),0,1));
      const stitch=bill*clamp(1-Math.abs((edge-y-.5)/unit-2.8),0,1)*(.35+.65*((x/unit|0)%4<2));
      const grain=((Math.imul(x,1664525)^Math.imul(y+7,1013904223))>>>8&31)/31-.5;
      const surface=roll+.10*bill-.21*pit-rib+.12*stitch+.072*grain;
      const shade=clamp((.26+.745*cloth)*surface*(.55+.45*falloff),.11,1.75);
      if(gold){capDyeGold(data,i,100*shade,alpha,gold);continue;}
      const glint=clamp((shade-.94)*.23,0,.21);
      const reflection=dark*(5+22*panel)*(Math.max(0,shade-.29)+stitch*.55)+5*stitch;
      for(let j=0;j<3;j++){
        const target=rgb[j]*Math.min(shade,1.06)+(255-rgb[j])*glint+reflection*(.89+j*.11);
        data[i+j]+=alpha*(target-data[i+j]);
      }
    }
  }
  kitPanelCrest(data,n,mask,fit,mark,anchor);
  return true;
}

// Locate the inside edge of both white shoulders. Follow the middle of
// the opening as it narrows: the V is often offset and may end below the
// crop. Do not infer the neck by drawing two fixed lines from the bottom.
function kitNeckline(mask,n,y0){
  const a=new Float32Array(n),b=new Float32Array(n);
  let first=-1,end=n-1,cx=Math.floor(n/2);
  for(let y=y0;y<n;y++){
    let l=cx,r=cx;
    while(l>.16*n&&mask[y*n+l]<.43)l--;
    while(r<.84*n&&mask[y*n+r]<.43)r++;
    if(l<=.16*n||r>=.84*n)continue;
    if(first<0)first=y;
    a[y]=l+.85;b[y]=r+.15;
    cx=Math.round((l+r)/2);
    if(r-l<=.016*n){end=y;break;}
  }
  if(first<0)return;
  const smooth=points=>{
    const out=new Float32Array(n),radius=Math.max(2,Math.round(n*.014));
    for(let y=first;y<=end;y++){
      let sum=0,weights=0;
      for(let j=Math.max(first,y-radius);j<=Math.min(end,y+radius);j++)if(points[j]){
        const w=radius+1-Math.abs(y-j);
        sum+=points[j]*w;weights+=w;
      }
      out[y]=weights?sum/weights:out[y-1];
    }
    if(end<n-1)out[end]=cx;
    return out;
  };
  const left=smooth(a),right=smooth(b);
  return {first,end,cx,left,right};
}
// Distance normal to the collar, including the curved part at the turn
// into the placket. A steep neck edge needs the same piping width as a V.
function kitCollarDistance(edge,neck,n,x,y){
  const reach=Math.ceil(n*.041);
  let min=reach*reach;
  for(let j=Math.min(y,neck.end);j>=Math.max(neck.first,y-reach);j--){
    const dx=edge[j]-x,dy=y-j;
    min=Math.min(min,dx*dx+dy*dy);
  }
  return Math.sqrt(min)/n;
}
function kitTailor(data,n,photo,mask,y0){
  const kit=kitClothView(photo.uniform),tid=kit.key,k=kit.pattern,home=!kitAway(tid);
  const base=home?kit.home:kit.away,p=kit.cap,a=kit.accent;
  const trim=Math.abs(cLum(p)-cLum(base))>.26?p:Math.abs(cLum(a)-cLum(base))>.26?a:cLum(base)>.5?'#14223c':'#eef1f6';
  const body=photoRGB(base),ink=photoRGB(trim),edge=photoRGB(a);
  const domestic=typeof tid==='number'&&tid<12,neutral=home&&base==='#f7f8fc';
  const pin=domestic?[0,7,11].includes(tid):[0,3,6].includes(k);
  const taped=photo.am||photo.foreign&&photo.id<180||photo.expansion;
  const sleeve=!taped&&(domestic?[1,3,5,6,8,10,11].includes(tid):[1,4,5,7].includes(k));
  const reverse=domestic&&tid===5&&neutral;
  const shoulder=reverse?edge:ink,accent=reverse?ink:tid===6&&a==='#091330'?[250,196,55]:edge;
  const thread=tid===3&&neutral?[235,232,226]:accent;
  const neck=kitNeckline(mask,n,y0),cx=neck?.cx||n/2;
  // Leave the existing coloured neck tape on the photographed shirts.
  const collar=neck&&!taped;
  const seamY=neck?.first||.76*n;
  for(let y=y0;y<n;y++)for(let x=0;x<n;x++){
    const alpha=mask[y*n+x];
    if(!alpha)continue;
    const i=4*(y*n+x),level=(data[i]+data[i+1]+data[i+2])/3;
    const u=(x+.5-cx)/n,rise=(y-seamY)/n,border=u<0?neck?.left:neck?.right;
    const origin=border?Math.abs((border[seamY]-cx)/n):.19;
    const cut=Math.abs(u)-origin-.82*rise-.36*rise*rise+.012;
    const panel=sleeve?clamp(cut*n+.5,0,1):0;
    const facing=panel?clamp((.0045-Math.abs(cut-.026))*n+.21,0,1)*.87:0;
    const distance=neck&&Math.abs(u)<.36&&rise>=0?kitCollarDistance(border,neck,n,x+.5,y):1;
    const hem=collar?clamp((.019-distance)*n+.5,0,1):0;
    const piping=collar?clamp((.004-Math.abs(distance-.011))*n+.25,0,1)*(tid===7 ? .24 : .83):0;
    const placket=neck&&neck.end<n-1&&(y-neck.end)/n;
    const lap=placket>0?Math.abs(u):1;
    const button=lap<.024&&placket>0?Math.hypot(u,placket-.046):1;
    const px=(u*(1-.27*rise)+.004*Math.sin(22*u+rise*7))*16.5;
    const stripe=pin&&lap>.031&&distance>.027?clamp((.047-Math.abs(px-Math.round(px)))*n/16.5+.29,0,.53)*(1-panel):0;
    const fold=1-.086*Math.exp(-(((distance-.023)/.008)**2))-.111*clamp(1-Math.abs(lap-.026)*n*.62,0,1);
    const raised=button<.014?(button>.010 ? .69 : button<.004 ? .72 : 1.08):1;
    // The neutral cell is almost pure white. Return a soft highlight
    // across the shoulder so the folds remain visible in black fabric.
    const roll=panel*clamp(1-Math.abs(rise-.36*cut-.032)*8,0,1);
    const wave=panel?1+.42*Math.cos(51*cut-22*rise)+.17*Math.cos(89*cut+20*rise):0;
    const glint=(.018*panel+.103*roll*wave)*(1-.51*u)*clamp(level/230,0,1);
    const seam=1-.15*clamp(1-Math.abs(cut)*n*.43,0,1)*panel;
    const tuck=photo.world?Math.exp(-(((Math.abs(u)-.285-.48*rise)/.058)**2))*.051:0;
    const light=(level/244)**1.46*(neutral ? .954 : 1)*fold*raised*seam*(1-tuck);
    for(let j=0;j<3;j++){
      const cotton=body[j]-(neutral?j*6:0);
      let color=cotton+(ink[j]-cotton)*stripe;
      color+=(shoulder[j]-color)*panel;
      color+=(ink[j]-color)*hem;
      color+=(accent[j]-color)*piping;
      color+=(thread[j]-color)*facing;
      const dyed=color*Math.min(1,light)+(255-color)*(glint+clamp((light-1)*.4,0,.28));
      data[i+j]+=alpha*(dyed-data[i+j]);
    }
  }
}
