import {CanvasTexture,Color,SRGBColorSpace} from 'three';

// One set of decoded images per club and match. Keep image data outside
// actor keys, replays and saves. Only local, embedded badge art is used.
export function syncClubArt(s,park,kits,letters){
 s.letters=letters;
 if(!park)return;
 const teams=s.clubArt||(s.clubArt=new Map());
 for(const team of [park,park.visitor]){
  if(!team)continue;
  const {tid,crest,mark,kit,capMark,capLetter,pattern,primary,secondary,school,word,sym}=team,old=teams.get(tid);
  if(old&&old.crest===crest&&old.mark===mark&&old.kit===kit&&old.capMark===capMark&&old.capLetter===capLetter&&old.primary===primary&&old.secondary===secondary&&old.pattern===pattern&&old.school===school&&old.word===word&&old.sym===sym)continue;
  const assets={tid,crest,mark,kit,capMark,capLetter,pattern,primary,secondary,school,word,sym,version:(old?.version||0)+1};
  teams.set(tid,assets);
  const load=src=>{
   if(typeof src!=='string'||!src.startsWith('data:image/')||typeof Image==='undefined')return null;
   const image=new Image(),ref={pending:[]};
   image.onload=()=>{
    if(teams.get(tid)===assets&&image.naturalWidth&&image.naturalHeight){
     ref.image=image;
     for(const update of ref.pending)update();
    }
    ref.pending=null;
   };
   image.onerror=()=>{ref.pending=null;};
   image.src=src;
   return ref;
  };
  assets.badge=load(crest);
  assets.cap=capLetter?load(capMark):load(sym||kits?.[mark]||capMark)||assets.badge; // sym: the club's cap symbol (cafe 12-18)
  if(kit){assets.home=load(kit.h);assets.away=load(kit.a);}
  assets.wordmark=load(word); // optional club wordmark for the chest (cafe 12-18)
 }
}
function ink(s,key,w,h,paint,ref){
 const cache=s.numberTextures||(s.numberTextures=new Map());
 // s.inkUse: the sheets the player being built wears (scene.mjs dropInks frees them with the player).
 if(cache.has(key)){const tex=cache.get(key);s.inkUse?.add(tex);return tex;}
 // Phone profiles draw the sheet at half size; the paint code keeps its full-size coordinates.
 const k=s.quality?.ink||1,c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
 const g=c.getContext('2d');
 g.scale(k,k);
 paint(g,ref?.image);
 const tex=new CanvasTexture(c);
 tex.flipY=false;tex.colorSpace=SRGBColorSpace;tex.anisotropy=4;
 if(!ref?.image)ref?.pending?.push(()=>{
  g.clearRect(0,0,w,h);
  paint(g,ref.image);
  tex.needsUpdate=true;
  s.dirty=true;
 });
 cache.set(key,tex);s.ownedTextures.push(tex);s.inkUse?.add(tex);return tex;
}
function lettering(g,text,size,x,y,width,color,stroke){
 g.font='italic 1000 '+size+'px "Noto Sans KR","Malgun Gothic",sans-serif';
 g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 g.lineWidth=size*.116;g.strokeStyle=stroke;g.strokeText(text,x,y,width);
 g.lineWidth=size*.039;g.strokeStyle=color;g.strokeText(text,x,y,width);
 g.fillStyle=color;g.fillText(text,x,y,width);
}
// Front lettering follows a club's identity, not its founding position.
const scripts=new Map(Object.entries({
 맘모스:'MAMMOTHS',볼츠:'BOLTS',토치스:'TORCHES',하이커스:'HIKERS',크레인스:'CRANES',
 카이츠:'KITES',타이즈:'TIDES',스위프츠:'SWIFTS',오비츠:'ORBITS',페넌츠:'PENNANTS',뉴오비츠:'ORBITS',
 다이노스:'DINOS',위즈:'WIZ',히어로즈:'HEROES',레인저스:'RANGERS',썬더스:'THUNDERS',
 팰컨스:'FALCONS',마린스:'MARINES',블루윙스:'BLUEWINGS',스타즈:'STARS',유니콘스:'UNICORNS',뉴스타즈:'STARS',
 코메츠:'COMETS',하운즈:'HOUNDS',시걸스:'SEAGULLS',스파크스:'SPARKS',스톰:'STORM',
 레드폭스:'REDFOX',블레이즈:'BLAZES',웨이브스:'WAVES',앵커스:'ANCHORS'
}));
export const jerseyWord=(title,school)=>school?title:scripts.get(title)||title;
function wordmark(g,font,text,centre,width,colour,edge){
 const glyphs=Array.from(text,c=>font?.glyphs[c]);
 if(!text||!glyphs.every(Boolean)||typeof Path2D==='undefined'){
  lettering(g,text,Math.min(100,width/Math.max(2,text.length)*1.62),centre,132,width,colour,edge);
  return;
 }
 const span=glyphs.reduce((sum,[advance])=>sum+advance+21,-21);
 const h=Math.min(104,width*font.height/span);
 g.save();g.translate(centre,175);g.transform(1,0,-.145,1,0,0);
 g.scale(Math.min(width/span,.176),-h/font.height);g.translate(-span/2,0);
 g.strokeStyle=edge;g.fillStyle=colour;g.lineJoin='round';g.lineWidth=74;
 for(const [advance,d] of glyphs){
  const p=new Path2D(d);
  g.stroke(p);g.fill(p);g.translate(advance+21,0);
 }
 g.restore();
}
function stamp(g,image,x,y,w,h,edge){
 const scale=Math.min(w/image.naturalWidth,h/image.naturalHeight);
 const dw=image.naturalWidth*scale,dh=image.naturalHeight*scale;
 g.save();
 if(edge){
  g.shadowColor=edge;g.shadowBlur=1.8;
  for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]]){
   g.shadowOffsetX=dx;g.shadowOffsetY=dy;
   g.drawImage(image,x-dw/2,y-dh/2,dw,dh);
  }
 }
 g.shadowColor='transparent';g.drawImage(image,x-dw/2,y-dh/2,dw,dh);
 g.restore();
}
// Contracts store the advertiser name, not a logo. Give the same company
// the same type treatment at all placements, independent of club and season.
const colours=[
 ['#123664','#038dc7'],['#004d4d','#0eac78'],['#552072','#ea3f57'],
 ['#1c2069','#ff6216'],['#b61533','#e33426'],['#14459e','#00a585']
];
function label(g,name,x,y,w,h){
 if(!name||!g.save)return;
 let id=0;
 for(const ch of name)id=(Math.imul(31,id)+ch.charCodeAt(0))>>>0;
 const [base,accent]=colours[id%colours.length];
 g.save();g.translate(x,y);g.scale(w/480,h/120);
 g.fillStyle='#fffef7';g.strokeStyle=base;g.lineWidth=5;
 g.beginPath();
 if(g.roundRect)g.roundRect(3,3,474,114,16);else g.rect(3,3,474,114);
 g.fill();g.stroke();
 g.save();g.translate(63,60);g.rotate(-.26);
 g.fillStyle=base;g.beginPath();g.arc(0,0,42,0,Math.PI*2);g.fill();
 g.fillStyle=accent;g.beginPath();g.arc(0,0,42,0,Math.PI);g.fill();
 g.fillStyle='#fff';
 if(id%3===0){
  g.fillRect(-10,-27,20,54);g.fillRect(-27,-10,54,20);
 }else if(id%3===1){
  g.beginPath();g.moveTo(-27,17);g.lineTo(-7,-24);g.lineTo(27,17);
  g.lineTo(11,17);g.lineTo(-5,1);g.lineTo(-13,17);g.fill();
 }else{
  g.strokeStyle='#fff';g.lineWidth=12;g.beginPath();g.arc(0,0,20,0,Math.PI*1.75);g.stroke();
 }
 g.restore();
 g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 g.font='900 82px "Noto Sans KR","Malgun Gothic",sans-serif';
 g.fillStyle=g.strokeStyle=base;g.lineWidth=3.1;
 g.strokeText(name,287,61,335);g.fillText(name,287,61,335);
 g.restore();
}
function identity(s,t){
 const art=s.clubArt?.get(t.u?.tid);
 return {art,id:[t.u?.tid,art?.version,t.club,t.code]};
}
// Shared 512 × 896 sheet. Front 384 px, surname 128 px, back number
// 384 px. Keeping the ink on the shirt lets it wrinkle with every build.
export function jerseySheet(s,t,inkColor,edge,light){
 const {art,id}=identity(s,t),p=t.u?.patches||{};
 const title=jerseyWord(t.club||t.code||'',art?.school),no=t.no??'';
 const script=light?art?.home:art?.away;
 return ink(s,JSON.stringify(['kit',...id,no,t.back,inkColor,edge,light,p.kit,p.main]),512,896,(g,image)=>{
  if(image&&script){
   // Project the centre cloth between the two sleeve seams in the
   // standard 256-unit V5b layout. Keep the sides of the 3D jersey free
   // for the shoulder panels, cuffs and patches as the arms rotate.
   const f=image.naturalWidth/256;
   g.drawImage(image,70.5*f,45*f,115*f,138*f,0,0,512,384);
   const feather=(x0,y0,x1,y1)=>{
    const gradient=g.createLinearGradient(x0,y0,x1,y1);
    gradient.addColorStop(0,'transparent');gradient.addColorStop(1,'#fff');
    g.fillStyle=gradient;g.fillRect(0,0,512,384);
   };
   g.globalCompositeOperation='destination-in';
   feather(0,0,26,0);feather(512,0,486,0);
   feather(0,0,0,27);feather(0,384,0,306);
   g.globalCompositeOperation='source-over';
  }else{
   // Expansion clubs, schools and custom teams keep their own lettering,
   // including when two teams play in the same city.
   g.save();g.translate(256,131);g.rotate(-.091);g.translate(-256,-131);
   if(image&&art?.wordmark?.image===image)stamp(g,image,256,140,400,124,edge); // uploaded wordmark: contain in the lettering band
   else{
    if(image)stamp(g,image,93,134,95,114,edge);
    wordmark(g,s.letters,title,image?299:249,image?304:393,inkColor,edge);
   }
   if(!art?.school){
    g.beginPath();g.moveTo(69,207);g.quadraticCurveTo(269,176,450,192);
    g.lineTo(444,202);g.quadraticCurveTo(264,190,84,221);g.closePath();
    g.strokeStyle=edge;g.lineWidth=5;g.stroke();g.fillStyle=inkColor;g.fill();
   }
   g.restore();
  }
  label(g,p.kit,56,7,153,34);
  label(g,p.main,303,7,153,34);
  if(no!=='')lettering(g,String(no),87,373,282,154,inkColor,edge);
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  const embroider=(text,font,y,width,size)=>{
   if(!text)return;
   g.font=font;g.strokeStyle=edge;g.fillStyle=inkColor;
   g.lineWidth=size;g.strokeText(text,256,y,width);
   g.lineWidth=size*.31;g.strokeStyle=inkColor;g.strokeText(text,256,y,width);
   g.fillText(text,256,y,width);
  };
  embroider(t.back,'900 97px "Noto Sans KR","Malgun Gothic",Arial,sans-serif',448,457,11);
  embroider(String(no),'900 391px "Arial Black",Arial,sans-serif',709,450,24);
 },script||art?.wordmark||art?.badge);
}
export function mark(s,t,bg){
 const {art,id}=identity(s,t);
 // The first frame can precede the team's PNG decode.
 const code=art?.capLetter||(t.code||t.club||'').slice(-1);
 const color=new Color(bg);
 const fg=color.r*.22+color.g*.7+color.b*.08>.58?'#132139':'#fffffc';
 return ink(s,JSON.stringify(['hat',...id,bg]),256,256,(g,image)=>{
  if(image)stamp(g,image,128,128,246,246,bg);
  else lettering(g,code,231,128,132,220,fg,bg);
 },art?.cap);
}
// A single atlas for both sleeves, the helmet, the nape and the thigh.
// Padding keeps colours from bleeding into adjacent strips at low mip levels.
export function patchSheet(s,t){
 const {art,id}=identity(s,t),p=t.u?.patches||{};
 return ink(s,JSON.stringify(['patch',...id,p.sleeve,p.helmet,p.back]),512,512,(g,image)=>{
  [p.sleeve,p.helmet,p.back].forEach((name,i)=>label(g,name,16,128*i+8,480,112));
  if(image)stamp(g,image,256,448,114,114,'#fff');
 },art?.badge);
}
