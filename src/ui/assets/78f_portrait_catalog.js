/* New sheets are append-only. Never reinterpret a slot exported by the
   gallery, a patch, a saved career or an older version of the catalogue. */
const WORLD_COACH_PHOTOS={ids:Array.from({length:WORLD_STAFF_SHEETS.length*16},(_,c)=>({c,manager:c<16,a:c<16?49:42}))};
const PORTRAIT29_OFFSETS={f8:360,am:260,f17:544,p:420,f7c:96,worldStaff:WORLD_COACH_PHOTOS.ids.length};
function portrait29Collection(s){
  if(s==='worldStaff')return WORLD_COACH_PHOTOS;
  return s==='f8'?FACE8:s==='am'?FACE21:s==='p'?FACE6:s==='f7c'?FACE7.coach:FACE17;
}
function portrait29Add(s,sheet,ages,profile='KR',glasses=[]){
  // In the standalone build, register these additions after v27 without
  // unpacking the entire face collection just to display the title screen.
  if(typeof foExtendEmbeddedTable==='function'){
    const key={f8:'FACE8',am:'FACE21',p:'FACE6',f7c:'FACE7',f17:'FACE17'}[s];
    if(key&&Object.getOwnPropertyDescriptor(window,key)?.get)
      return foExtendEmbeddedTable(key,()=>portrait29Append(s,sheet,ages,profile,glasses));
  }
  portrait29Append(s,sheet,ages,profile,glasses);
}
function portrait29Append(s,sheet,ages,profile,glasses){
  const {ids}=portrait29Collection(s);
  for(let cell=0;cell<36;cell++){
    const row=Math.floor(cell/6),n=Array.isArray(profile)?profile[row]:profile;
    const a=ages[row]+[0,1,-1,0,1,0][cell%6];
    const g=+glasses.includes(cell);
    const meta=s==='f8'?{r:'front',f:0}:s==='am'?{g,n}:s==='p'?(profile==='KR'?
      {e:'Korean',g,f:0,b:0}:{e:'International',g,f:1,b:0,preset:profile}):
      s==='f7c'?{g}:s==='worldStaff'?{manager:row<profile.managers}:{n,q:+['JP','TW','AU','PH'].includes(n)};
    ids.push({c:ids.length,v:'29',sheet,cell,a,...meta});
  }
}
portrait29Add('f8','staff-a',[42,45,49,53,57,62]);
portrait29Add('f8','staff-b',[33,37,40,45,53,59]);
portrait29Add('f8','staff-c',[28,30,31,32,34,38]);
portrait29Add('f8','staff-d',[49,51,53,55,58,63]);
portrait29Add('f8','staff-e',[28,32,34,37,39,42]);
portrait29Add('f8','staff-f',[41,44,46,48,51,55]);
portrait29Add('f8','staff-g',[28,34,39,45,51,57]);
portrait29Add('am','univ-a',[20,20,20,20,20,20]);
portrait29Add('am','univ-b',[21,21,22,22,21,21]);
portrait29Add('am','univ-c',[21,22,22,21,22,22],'KR',[1,8,12,17,22,26,30,34]);
portrait29Add('f17','world-jp',[21,24,26,28,31,35],'JP');
portrait29Add('f17','world-tw',[22,24,25,27,30,34],'TW');
portrait29Add('f17','world-us',[21,24,26,28,30,35],'US');
portrait29Add('f17','world-mx',[21,24,26,29,31,35],'MX');
portrait29Add('f17','world-do',[21,24,27,29,31,35],'DO');
portrait29Add('f17','world-ve',[21,24,27,31,26,28],['VE','VE','VE','VE','CU','PR']);
for(let i=2;i<=7;i++)portrait29Add('f17','world-us'+i,[21,23,25,27,30,34],'US');
portrait29Add('f17','world-jp2',[21,24,27,30,24,30],['JP','JP','JP','JP','TW','TW']);
portrait29Add('f17','world-do2',[21,24,27,30,24,30],'DO');
portrait29Add('f17','world-south',[24,30,22,29,24,32],['MX','MX','VE','VE','AU','AU']);
portrait29Add('p','pro-a',[21,23,25,27,30,33]);
portrait29Add('p','pro-b',[21,23,25,27,30,33],'KR',[10,17,19,29]);
portrait29Add('p','pro-c',[25,27,29,31,34,37]);
portrait29Add('p','pro-d',[19,20,21,22,23,24],'KR',[3,10,13,20,24,32]);
portrait29Add('p','pro-e',[21,23,25,27,30,33]);
portrait29Add('p','pro-f',[26,28,30,32,35,37],'KR',[4,9,13,18,21,26,33]);
portrait29Add('p','pro-g',[20,20,21,22,23,23]);
portrait29Add('p','pro-h',[21,23,25,27,30,33]);
portrait29Add('p','pro-i',[23,25,27,29,31,34]);
// Explicit appearance tags come from the art briefs. Nationality and the
// player editor's presentation setting are separate fields.
portrait29Add('p','pro-j',[19,21,23,25,29,32],'brown');
portrait29Add('p','pro-k',[20,22,24,26,30,35],'brown',[9,23]);
portrait29Add('p','pro-l',[19,21,24,26,29,35],'black');
portrait29Add('p','pro-m',[19,21,24,26,30,35],'white');
portrait29Add('f7c','coach-a',[33,35,36,38,39,41],'KR',[6,14,22,31]);
portrait29Add('f7c','coach-b',[38,40,42,44,46,48],'KR',[3,11,18,27]);
portrait29Add('f7c','coach-c',[41,44,47,49,52,55],'KR',[1,4,7,10,13,16,20,22,25,28,31,34]);
portrait29Add('f7c','coach-d',[50,52,54,57,60,63],'KR',[4,7,12,15,20,24,28,31,35]);
portrait29Add('f7c','coach-e',[34,37,41,45,49,53]);
// Some sheets start with whole rows of managers ahead of the field coaches.
portrait29Add('worldStaff','bench-a',[49,51,54,56,58,61],{managers:6});
portrait29Add('worldStaff','bench-b',[49,51,54,56,59,62],{managers:6});
portrait29Add('worldStaff','bench-c',[40,43,46,48,51,54],{managers:0});
portrait29Add('worldStaff','bench-d',[40,42,44,47,50,53],{managers:0});
portrait29Add('worldStaff','bench-e',[41,44,46,49,52,55],{managers:0});
portrait29Add('worldStaff','bench-f',[40,43,45,48,51,54],{managers:0});
portrait29Add('worldStaff','bench-g',[56,61,41,44,47,50],{managers:2});

// Reviewed side by side in the same cap at list size. Where several
// different photos read alike, separate them on a new roster. This is a
// preference for automatic assignment only, never a reason to change a face.
function portraitNeighbours(groups){
  const bySlot=new Map();
  for(const list of groups)for(const c of list)bySlot.set(c,list.filter(other=>other!==c));
  return bySlot;
}
const PORTRAIT_NEIGHBOURS={
  p:portraitNeighbours([[675,690],[656,667,651,658],[642,669,662],[446,448],[725,743],[470,482],[639,649]]),
  f7c:portraitNeighbours([[251,271,253,242],[100,125,123],[269,275,265,260],[172,178],[104,115],[98,112],[254,262]]),
  am:portraitNeighbours([[347,359,351],[301,306,321,324,314],[345,348],[308,330],[334,361]]),
  f8:portraitNeighbours([[480,488]])
};
function portraitLookalike(group,c,seen){
  return PORTRAIT_NEIGHBOURS[group].get(c)?.some(i=>seen.has(i))||false;
}

function portrait29Sheets(a,b,kit){
  const {s,c}=a;
  if(!(c>=PORTRAIT29_OFFSETS[s]))return null;
  const id=portrait29Collection(s).ids[c];
  if(id?.v!=='29')return null;
  const im=faceImg('portrait29:'+id.sheet,FACE29_SHEETS[id.sheet]);
  if(!im)return [];
  const cs=b?208:128,photo={grid:6};
  if(s!=='f8'&&kit)Object.assign(photo,{world:true,uniform:kit,mark:kitCapMark(kit)});
  return [{im,cs,cell:id.cell,cr:[0,0,cs,b?384:128,0],photo}];
}
