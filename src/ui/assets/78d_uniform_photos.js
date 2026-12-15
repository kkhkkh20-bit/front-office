/* The saved slot names a person. Choose a source photograph separately from
   the uniform. Existing home sets keep their hand-finished artwork. */
// These v18 crops cut through the cap, the left side of the head, or have
// too little contrast for the cap mask at one or more resolutions. For an
// edited cap use the same person's centred, measured photograph at all sizes.
// Keep the original rejection guard in capSelfMask / capCrestBox intact.
const KIT_CENTRED_CAPS={2:[183],4:[163],5:[172,176,177,178,179],8:[245,332,336]};
// v18 thumbnails, indexed by club and saved slot. Downsampling blends
// these crown edges with the wall. Use the width from the same HD pose,
// in 128px units. The two patches also need the saturated-cloth mask to
// clear the wing/cloud tips. Both still pass capCrownFits before repair.
const KIT_SMALL_PANELS={
  '2:167':{width:62,patch:[60,8,19,16]},'7:310':{width:62,patch:[59,4,17,16]},
  '2:306':{width:57},'2:310':{width:59},'8:282':{width:62},'8:290':{width:61}
};
function kitPhotoSheets(a,b,kit){
  if(!kit)return faceSheets(a,b);
  const sheet=portrait29Sheets(a,b,kit);
  if(sheet)return sheet;
  const c=a.c,tid=kit.key,domestic=typeof tid==='number',away=kitAway(tid);
  const native=domestic&&tid<TEAM_DEF.length+2&&!away;
  if(a.s==='worldStaff'){
    const sheet=Math.floor(c/16),im=faceImg('world-staff:'+sheet,WORLD_STAFF_SHEETS[sheet]);
    if(!im)return [];
    const cs=b?310:128;
    return [{im,cs,cell:c%16,cr:[0,0,cs,b?464:128,0],photo:{uniform:kit,world:true,mark:kitCapMark(kit)}}];
  }
  const coach=a.s==='f7c',editor=a.s==='f8'&&c<KIT_STAFF_PICKS.length,woman=a.s==='f8'&&!editor;
  if(coach&&c>=COACH25.offset||woman||editor){
    const L=faceSheets(a,b);
    const fit=editor?KIT_STAFF_PICKS[c]:woman?KIT_COACH_F[c-196]:KIT_COACH_M[c-COACH25.offset];
    if(fit&&tid!=='free'){
      const caps=faceSheets({s:'p',c:PORTRAITS27.pro.offset+3},b),mark=kitMark(kit);
      const jackets=editor&&faceSheets({s:'f7c',c:84},b);
      const source=(sheets,n)=>sheets.find(y=>!y.im.bad&&(n>128||y.cs===128))?.im||sheets.find(y=>!y.im.bad)?.im;
      for(const x of L){
        x.photo={uniform:kit,fit,cap:source(caps,x.cs),mark,woman,slot:woman?36+c-196:c-COACH25.offset};
        if(woman)x.cr=[0,0,x.cs,b?x.cs:128,0];
        if(editor){
          x.photo.jacket=source(jackets,x.cs);
          if(!x.photo.jacket){delete x.photo;continue;}
          x.photo.pick=c;
          const unit=x.cs/192;
          x.cr=[(fit[0]-78)*unit,0,156*unit,b?x.cs:128,0];
        }
      }
    }
    return L;
  }
  const p27=portrait27Entry(a);
  // These finished home photos include the real jacket or jersey. A new
  // initial should never borrow a different pose or repaint the torso.
  if(kit.homeLetter&&native&&!p27&&(coach&&a.t===tid||
      a.s==='am'&&tid<TEAM_DEF.length&&a.t===photoTeamKey(tid))){
    const L=faceSheets(a,b),mark=kitCapMark(kit);
    for(const x of L)x.photo={uniform:kit,homeSlot:c,coach,mark};
    return L;
  }
  if((a.s==='p'||coach)&&!p27){
    // The first 100 home/road sets have native road photos at list size.
    const road=away&&a.v==='a'&&!b&&FACE6.away?.[tid];
    // Names and cap marks do not require a lower-resolution substitute
    // pose. Keep the measured exceptions and custom jersey colours.
    const edited=coach?kit.custom:kit.shirtEdit||kit.custom&&KIT_CENTRED_CAPS[tid]?.includes(c);
    if((native||road)&&!edited&&a.t===tid){
      const L=faceSheets(a,b);
      if(kit.custom)capTag(a,b,L,kit);
      return L;
    }
    const set=coach?'staff':c<100?'v6c':c<160?'v13':c<260?'v18A':'v18B';
    const L=faceSheets({s:a.s,t:TEAM_DEF.length,c},b),mark=kitMark(kit);
    for(const x of L){
      // The borrowed fallback sheet has different seams and embroidery.
      if(x.im!==f23Img(set,x.cs,TEAM_DEF.length))continue;
      const patches=EXP_PORTRAIT_PATCHES[set+'/'+x.cs][x.cell];
      x.photo={uniform:kit,expansion:{pal:[kit.cap,kit.accent]},patches,mark,coach};
    }
    return L;
  }
  const am=a.s==='am'&&!p27;
  if(am&&native&&tid<TEAM_DEF.length&&!kit.custom&&a.t===photoTeamKey(tid))return faceSheets(a,b);
  // Every stock source has its own reviewed cap matte. Suppress the mark
  // from the previous team when the target is supplied separately.
  const src=am?{...a,t:FACE21.photo.source}:a;
  const L=faceSheets(src,b);
  const same=a.u==null&&!kit.custom;
  for(const x of L){
    const prev=x.photo||{},mark=kit.stitch?.initial?kitCapMark(kit):same&&prev.mark||kitMark(kit);
    x.photo={...prev,uniform:kit,mark,am,id:prev.id??c};
    if(p27){x.photo.p27=p27.family;x.photo.id=p27.n;}
    if(a.s==='f17'&&!prev.generated){
      x.photo.foreign=true;
      x.photo.id=c<60?FOREIGN24.legacyOffset+c:FACE17.ids[c].c;
    }
  }
  return L;
}
// The v7/v21 home sheets have a baked-in white (club 6: gold) symbol.
// Search only the front panel. The v21 neutral shot is a different pose,
// so use its horizontal guide but stop at the gap above the brim. Staff
// guides are indexed by the saved slot, even on a single-cell HD image.
function kitHomeCapPatch(data,n,tid,staff,id){
  const guide=staff?EXP_PORTRAIT_PATCHES['staff/'+n]?.[id]?.[0]:FACE21.photo.anchors[id];
  if(!guide||tid>=TEAM_DEF.length)return guide;
  const [ax,ay,aw,ah]=guide,scale=staff?1:n/384;
  const cx=(ax+aw/2)*scale,cy=ay+ah/2,radius=staff?aw:aw*scale*.225;
  const x0=Math.round(cx-radius*1.22),x1=Math.round(cx+radius*1.22);
  const y0=staff?Math.max(0,Math.round(cy-radius)):0,y1=staff?Math.round(cy+radius*.88):Math.floor(n*.31);
  let left=n,top=n,right=0,bottom=0,count=0;
  for(let y=y0;y<=y1;y++){
    if(!staff&&count>4&&y-bottom>radius*.25)break;
    for(let x=x0;x<=x1;x++){
      const i=4*(y*n+x),r=data[i],g=data[i+1],b=data[i+2];
      const bright=staff?(tid===6?g>131&&r>172:tid===5?b>126&&g>150:Math.min(r,g,b)>109&&Math.max(r,g,b)>132):
        tid===6?g>143&&r>172&&g-b>75:Math.min(r,g,b)>151&&Math.max(r,g,b)>199&&r-b<50;
      if(!bright)continue;
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);count++;
    }
  }
  if(count<4||right-left>radius*1.8||bottom-top>radius*1.8)return null;
  const pad=Math.round(n/144),y=Math.max(0,top-pad);
  return [left-pad,y,right-left+1+2*pad,bottom-y+1+pad];
}
// Native v7/v21 homes share a pose across the club colourways, but have
// no separate cap matte. Widths measured on the blue home strip with
// capRefMask + kitCapProfile, in 128px cell units, by original slot.
const KIT_STAFF_CAP_WIDTH=[
  45,39,41,41,35,42,39,39,35,43,41,42,40,41,35,40,39,40,40,40,
  40,45,39,35,36,39,35,41,41,41,42,42,43,42,40,40,46,40,43,42,
  39,40,42,40,36,39,41,46,42,38,35,38,46,39,41,41,43,40,38,42
];
const KIT_GRAD_CAP_WIDTH=[
  44,48,49,49,45,44,46,47,47,45,48,46,43,45,48,54,50,49,50,51,
  53,49,49,50,46,47,50,53,50,49,48,52,51,48,47,46,42,48,44,43,
  42,48,46,43,55,53,48,43,60,44,48,48,46,44,46,50,50,48,50,44,
  47,50,45,53,53,48,48,45,49,48,48,45,41,41,47,44,46,44,49,55,
  43,56,46,41,42,42,42,42,41,40,43,48,48,46,45,44,48,37,49,46,
  44,44,52,49,49,46,47,51,45,50,50,50,51,47,48,46,49,47,53,50,
  49,53,52,48,52,50,47,49,46,47,45,51,47,49,57,46,51,50,54,52,
  49,52,54,48,53,53,51,56,56,49,54,51,52,47,49,54,50,47,55,50,
  51,54,47,47,50,47,50,51,51,51,52,46,47,49,52,50,50,47,47,48,
  49,51,51,56,56,51,52,55,53,52,51,46,47,53,56,45,57,49,52,50
];
function kitHomeCapCanvas(im,n,cell,photo){
  const {c,g,d}=capCell(im,n,cell);
  const box=kitHomeCapPatch(d.data,n,photo.uniform.key,photo.coach,photo.homeSlot);
  if(!box)return c;
  const [x,y,w,h]=box;
  const width=photo.coach?(KIT_STAFF_CAP_WIDTH[photo.homeSlot]??40):(KIT_GRAD_CAP_WIDTH[photo.homeSlot]??49);
  const frame=kitPhotoStamp(n,box,null,width*n/128);
  // The purple v23 staff crown extends a few pixels past the green
  // shield's guide. Clear both tips without enlarging the new letter.
  const pad=photo.uniform.key===TEAM_DEF.length+1?n/64:0;
  expPortraitHeal(d.data,n,[x-pad,y,w+pad*2,h]);
  g.putImageData(d,0,0);
  g.imageSmoothingQuality='high';
  drawContain(g,photo.mark,frame.left,frame.top,frame.size,frame.size);
  c.crestTop=frame.cropTop;
  return c;
}
function kitPhotoCanvas(im,n,cell,photo){
  if(photo.homeSlot!=null)return kitHomeCapCanvas(im,n,cell,photo);
  if(photo.expansion)return expPortraitCanvas(im,n,cell,photo);
  if(photo.world)return kitWorldCanvas(im,n,cell,photo);
  if(photo.fit)return kitCoachCanvas(im,n,cell,photo);
  const kit=photo.uniform;
  if(photo.mark?.ok)photo={...photo,mark:kitEmbroidery(kit,photo.mark)};
  let c,g,d;
  if(photo.school){
    c=paintSchoolPortrait(im,n,{...photo,unchanged:false,school:{v:JSON.stringify([kit.cap,kit.home])}});
    g=c.getContext('2d');d=g.getImageData(0,0,n,n);
  }else{
    ({c,g,d}=capCell(im,n,cell));
    const rgb=photoRGB(kit.cap),mark=photo.mark?.ok?markPixels(photo.mark):null;
    if(photo.am){
      const anchor=FACE21.photo.anchors[photo.id];
      if(anchor){
        amPhotoPaint(d.data,n,rgb,anchor,mark,128,128,kit);
        if(mark)c.crestTop=Math.max(0,Math.floor(anchor[1]*n/384));
      }
    }else{
      const family=photo.p27,id=photo.id;
      const anchor=family?PORTRAITS27[family].anchors[id]:FOREIGN_CAP_MASK_DATA.a[id];
      const mask=family?portrait27CapMask(family,id,n):null;
      if(anchor)foreignPhotoPaint(d.data,n,rgb,anchor,mark,128,128,family?180:id,mask,kit);
    }
  }
  kitJersey(d.data,n,photo);
  g.putImageData(d,0,0);
  return c;
}
// These two 4 by 4 sheets have a blue cap and no lettering. Sample inside
// each cell so fractional sheet boundaries never show a neighbour's jersey.
function kitGridCell(im,n,cell,cols){
  const c=document.createElement('canvas');c.width=c.height=n;
  const g=c.getContext('2d'),step=im.naturalWidth/cols;
  g.imageSmoothingQuality='high';
  g.drawImage(im,step*(cell%cols)+2,step*Math.floor(cell/cols)+2,step-4,step-4,0,0,n,n);
  return c;
}
function kitWorldCanvas(im,n,cell,photo){
  const c=kitGridCell(im,n,cell,photo.grid||4),g=c.getContext('2d');
  const d=g.getImageData(0,0,n,n),data=d.data,mask=kitStudioMask(data,n);
  const mark=photo.mark?.ok?markPixels(kitEmbroidery(photo.uniform,photo.mark)):null;
  if(!kitStudioCap(data,n,mask,photo.uniform,mark)){
    const anchor=photo.grid?[0,0,384,146,163,29,58]:[0,0,384,146,164,12,56];
    foreignPhotoPaint(data,n,photoRGB(photo.uniform.cap),anchor,null,0,0,180,mask);
    amPhotoCrest(data,n,anchor,mark,128,128,mask);
  }
  kitJersey(data,n,photo);
  g.putImageData(d,0,0);
  return c;
}
/* A neutral jersey under studio lighting. Limit the print to light cloth
   below the chin. Preserve skin, shadows, the neck opening and the dark
   background. Coordinates are fractions of the uncropped photo. */
function kitJersey(data,n,photo){
  const raglan=!!photo.expansion,shoulder=photo.world ? .7 : .58;
  const y0=Math.ceil(n*.585),mask=new Float32Array(n*n);
  // FACE21 and expansion sets have brighter grey walls than the other
  // portraits. The raglan shirt front also stops short of the sheet edges.
  const grey=raglan||photo.am;
  const low=grey?174:148,fade=grey?26:40,inset=raglan?Math.ceil(n/64):0;
  // A white beard can be as bright as a jersey. On neutral studio shots
  // follow fabric upwards from the shoulders, allowing diagonal edges.
  for(let y=n-1;y>=y0;y--){
    const v=y/n;
    const next=(y+1)*n;
    for(let x=inset;x<n-inset;x++){
      if(photo.world&&y<n-2&&!mask[next+x]&&!(x&&mask[next+x-1])&&!(x+1<n&&mask[next+x+1]))continue;
      const i=(y*n+x)*4,r=data[i],g=data[i+1],b=data[i+2],u=Math.abs((x+.5)/n-.5);
      const level=(r+g+b)/3,spread=Math.max(r,g,b)-Math.min(r,g,b);
      const cool=!grey&&b>=r&&b>=g&&v>=.7,limit=cool?68:46;
      // Only feather a shoulder pixel into a bright piece of fabric
      // directly below it. A grey studio background can be equally cool.
      const floor=cool&&photo.world&&u>.245&&mask[next+x]>.65?52:low;
      if(level<floor||spread>=limit||r>b+25||v<shoulder+Math.max(0,.128-u)*.84)continue;
      const alpha=clamp((level-floor)/fade,0,1)*clamp((limit-spread)/22,0,1)*clamp((v-.585)/.03,0,1)*clamp((25-r+b)/15,0,1);
      mask[y*n+x]=alpha;
    }
  }
  kitTailor(data,n,photo,mask,y0);
}

/* Coach25, coach27 and the field-coach section of staff10 were shot
   bareheaded in warm-up jackets. Fit the same photographed cap used by
   the players. Each row is [centre, front brim, width, collar] at 192px.
   These are coordinates of shipped cells, independent of a person's job. */
const KIT_COACH_M=[
  [98,50,95,131],[100,48,90,128],[98,50,96,126],[99,46,96,125],[96,50,92,121],[98,51,95,126],
  [98,54,94,128],[97,54,94,124],[96,51,97,126],[96,49,94,126],[97,51,93,126],[96,51,98,130],
  [100,59,83,129],[96,56,88,125],[98,55,86,133],[98,57,79,121],[98,55,90,126],[98,54,88,125],
  [95,50,84,116],[93,50,89,122],[96,58,82,113],[98,48,87,113],[97,47,83,115],[96,49,84,112],
  [98,50,78,119],[98,51,83,114],[97,48,83,115],[101,52,86,116],[101,49,86,119],[99,51,81,115],
  [99,49,91,123],[96,49,86,112],[98,50,81,120],[96,47,95,116],[97,49,89,117],[98,51,89,120]
];
const KIT_COACH_F=[
  [96,39,79,103],[96,39,81,102],[95,38,84,104],[96,41,77,99],[96,39,77,97],[96,37,82,105],
  [96,41,84,107],[96,44,79,107],[96,41,80,110],[95,42,86,105],[96,41,82,109],[96,42,84,110]
];
// Staff-editor cells 0..39 also serve non-uniformed roles. For field jobs
// only, fit the club jacket at the chin (last column) and cap at the brow.
const KIT_STAFF_PICKS=[
  [95,38,76,100],[95,38,81,103],[95,40,88,104],[96,38,77,96],[96,41,82,109],
  [97,41,81,113],[95,40,79,108],[96,39,79,103],[96,39,78,102],[96,41,82,109],
  [95,39,82,111],[95,38,75,99],[96,40,90,106],[96,37,75,98],[96,39,81,108],
  [96,38,87,98],[96,39,79,105],[95,40,78,108],[95,36,80,105],[96,39,81,99],
  [95,40,78,106],[95,42,79,106],[95,39,80,105],[95,37,85,100],[94,38,82,99],
  [96,40,82,107],[96,39,86,105],[96,39,85,105],[96,38,82,105],[96,39,82,106],
  [96,40,90,108],[96,40,83,113],[94,41,79,110],[96,40,81,112],[96,39,83,103],
  [96,40,83,110],[96,38,74,101],[95,40,79,113],[96,38,79,103],[96,40,77,108]
];
// Top edges of the left and right sleeves, in the same 192px frame.
// Sample every eight pixels in the outer 56px. Interpolate across the
// raised collar. Working from the source edge keeps grey walls neutral.
const KIT_JACKET_EDGES=[
  [186,177,171,167,162,158,154,150,145,149,153,156,161,165,169,175],
  [173,167,162,159,155,151,147,144,136,142,145,149,152,156,160,166],
  [170,164,160,156,152,149,145,140,136,142,146,149,152,156,160,166],
  [176,167,162,159,155,152,148,144,137,143,146,150,153,157,160,164],
  [157,153,147,144,140,137,135,130,126,132,134,138,142,146,150,156],
  [182,173,168,163,160,155,150,147,140,146,148,152,157,160,165,173],
  [163,157,153,148,143,140,139,132,127,133,137,140,144,148,153,161],
  [174,168,162,158,155,151,148,144,137,143,147,151,155,159,163,169],
  [161,156,152,148,144,141,137,133,130,134,138,142,146,150,154,160],
  [168,162,159,155,151,146,142,138,137,142,145,149,152,156,160,166],
  [163,158,154,151,148,144,139,136,128,134,137,141,145,149,152,156],
  [176,170,166,163,159,155,150,146,141,145,150,154,158,162,166,172],
  [192,185,169,163,158,154,150,146,140,145,148,154,157,163,168,176],
  [162,154,150,146,141,137,134,130,128,131,134,139,142,146,150,156],
  [168,161,156,152,147,143,139,135,131,134,138,142,146,151,156,164],
  [192,176,163,157,151,147,142,137,132,136,140,144,149,155,164,180],
  [177,165,158,153,149,147,143,140,139,140,146,148,152,155,161,171],
  [164,155,149,145,142,138,135,131,129,133,137,141,144,147,153,163],
  [160,152,148,142,138,134,130,126,123,129,131,135,139,145,150,158],
  [171,163,157,151,145,143,139,134,133,137,139,142,148,152,155,159],
  [158,149,143,140,136,132,128,125,120,126,129,133,137,139,143,149],
  [174,160,153,147,143,137,132,127,120,126,131,135,138,143,148,156],
  [163,155,150,145,142,136,133,128,128,132,136,139,143,149,154,162],
  [171,158,153,147,142,137,131,128,123,126,131,136,140,144,148,154],
  [192,174,159,152,147,142,138,133,130,135,139,145,149,155,165,183],
  [162,155,150,145,139,135,131,127,124,130,133,137,141,146,151,159],
  [155,148,141,138,133,129,125,121,116,122,125,130,134,138,142,148],
  [179,165,155,149,145,140,136,132,128,132,134,138,141,146,151,159],
  [181,166,156,151,146,142,138,133,132,136,141,145,149,154,161,173],
  [160,153,147,141,136,132,129,126,118,124,127,131,134,138,143,151],
  [190,173,165,161,156,151,147,143,140,143,146,149,153,158,172,192],
  [154,148,144,139,135,130,128,125,121,125,128,132,135,140,143,147],
  [169,161,156,152,147,142,137,134,134,137,139,143,148,153,158,166],
  [154,145,140,136,132,128,124,121,115,121,126,129,134,137,141,147],
  [152,147,142,138,133,128,125,124,118,121,125,128,133,139,144,152],
  [171,164,158,154,150,146,145,138,132,137,140,145,153,157,161,167],
  [192,155,139,134,130,127,124,120,120,123,126,128,132,136,147,167],
  [192,159,136,127,123,121,118,116,115,118,120,122,126,133,158,192],
  [173,152,140,133,130,128,124,118,121,125,128,131,136,144,165,192],
  [192,155,135,126,122,118,114,110,108,113,116,119,125,133,153,191],
  [181,145,130,122,120,117,114,111,111,114,117,120,123,131,147,177],
  [173,149,138,134,132,129,126,117,122,128,131,134,138,144,160,190],
  [164,150,142,139,136,135,132,129,127,131,133,134,137,141,150,166],
  [178,154,144,137,135,132,128,119,121,126,130,133,136,140,148,162],
  [192,167,148,144,142,139,136,132,130,134,138,141,143,148,170,192],
  [165,143,129,123,121,119,116,113,116,120,123,126,130,141,171,192],
  [192,166,146,138,134,133,130,128,126,123,132,134,136,141,158,190],
  [155,144,136,132,128,125,122,119,119,122,125,129,133,137,144,156]
];
const KIT_CAP_LAYERS=new Map();
function kitCoachCap(photo){
  if(!photo.cap?.ok)return null;
  const kit=photo.uniform,n=photo.cap.naturalWidth,key=kit.cap+'-'+n;
  if(KIT_CAP_LAYERS.has(key))return KIT_CAP_LAYERS.get(key);
  const {c,g,d}=capCell(photo.cap,n,0),mask=portrait27CapMask('pro',3,n);
  foreignPhotoPaint(d.data,n,photoRGB(kit.cap),PORTRAITS27.pro.anchors[3],null,0,0,180,mask,kit);
  for(let i=0;i<mask.length;i++)d.data[i*4+3]=255*mask[i];
  g.putImageData(d,0,0);
  if(KIT_CAP_LAYERS.size>=24)KIT_CAP_LAYERS.delete(KIT_CAP_LAYERS.keys().next().value);
  KIT_CAP_LAYERS.set(key,c);
  return c;
}
// Isolate just the zipped jacket from the existing coach 84 photograph.
// Reuse its highlights, sleeve seams and crest. Keep the original head,
// glasses and neck from the staff editor photograph.
function kitStaffJacket(g,n,photo){
  const [cx,,,chin]=photo.fit,scale=n/192;
  const jacket=kitCoachCanvas(photo.jacket,photo.jacket.naturalWidth,0,
    {uniform:photo.uniform,slot:24,fit:KIT_COACH_M[24]});
  g.save();
  g.scale(scale,scale);g.translate(cx,chin);g.scale(.87,.85);g.translate(-99,-119);
  g.clip(new Path2D('M3 192Q8 166 20 155L68 127Q68 118 75 111Q76 141 99 141Q123 141 124 111Q133 121 134 127L174 153Q186 161 192 192Z'));
  g.drawImage(jacket,0,0,192,192);
  g.restore();
  if(photo.mark?.ok)drawContain(g,photo.mark,(cx+22)*scale,Math.min(134,chin+32)*scale,17*scale,17*scale);
}
function kitCoachCanvas(im,n,cell,photo){
  const {c,g,d}=capCell(im,n,cell),kit=photo.uniform;
  const [cx,brim,width,collar]=photo.fit,scale=n/192;
  const cloth=photoRGB(kitJacket(kitClothView(kit))),trim=photoRGB(kit.accent);
  const outline=KIT_JACKET_EDGES[photo.slot],w=photo.slot-36;
  const exposure=photo.woman?[216,211,200,73,84,64,79,77,57,66,200,64][w]:photo.slot<12?56:45;
  for(let x=0;x<n;x++){
    const u=x/scale,offset=Math.abs(u-cx);
    if(photo.jacket){
      // Clear exposed shirt collars outside the neck. Sample the plain
      // studio wall on the matching side, above the shoulders.
      const bg=(Math.round((collar-22)*scale)*n+Math.round((u<cx?8:184)*scale))*4;
      for(let y=Math.ceil((collar-20)*scale);y<n;y++){
        const h=y/scale-collar,i=(y*n+x)*4;
        if(photo.pick===25&&h<25&&Math.max(d.data[i],d.data[i+1],d.data[i+2])<68)continue;
        const w=clamp((h+20)/4,0,1)*clamp((offset-19+h*.55)/3,0,1);
        for(let k=0;k<3;k++)d.data[i+k]+=w*(d.data[bg+k]-d.data[i+k]);
      }
      continue;
    }
    const fx=u<=56?u/8:u>=136?8+(u-136)/8:0,j=Math.floor(fx);
    const border=u<=56||u>=136?outline[j]+(outline[j+1]-outline[j])*(fx-j):
      collar+Math.max(0,(offset-28)/12)*((u<cx?outline[7]:outline[8])-collar);
    for(let y=Math.ceil(border*scale);y<n;y++){
      const h=y/scale-collar;
      if(offset<Math.max(0,26-h*.75))continue;
      const i=(y*n+x)*4,r=d.data[i],v=d.data[i+1],b=d.data[i+2];
      const level=.2126*r+.7152*v+.0722*b;
      if((r>v+17&&r>b+25&&w!==9)||w===10&&level<102)continue;
      const alpha=clamp(y-border*scale,0,1);
      const shade=clamp(level/exposure,.16,1.55);
      const seam=Math.abs(offset-32-h*.82);
      const ink=seam<1.05&&h>14?trim:cloth;
      for(let k=0;k<3;k++){
        const dyed=ink[k]*Math.min(1,shade)+(255-ink[k])*Math.max(0,shade-1)*.43;
        d.data[i+k]+=alpha*(dyed-d.data[i+k]);
      }
    }
  }
  const cap=kitCoachCap(photo);
  if(cap){
    // Clear the top of the old hair silhouette behind the new crown.
    for(let y=0;y<(brim-9)*scale;y++){
      const left=(y*n+Math.round(23*scale))*4,right=(y*n+Math.round(169*scale))*4;
      for(let x=Math.floor(24*scale);x<169*scale;x++){
        const f=(x/scale-23)/146,i=(y*n+x)*4;
        for(let k=0;k<3;k++)d.data[i+k]=d.data[left+k]*(1-f)+d.data[right+k]*f;
      }
    }
  }
  g.putImageData(d,0,0);
  if(photo.jacket?.ok)kitStaffJacket(g,n,photo);
  else if(photo.mark?.ok)drawContain(g,photo.mark,(cx+23)*scale,161*scale,19*scale,19*scale);
  if(cap){
    g.scale(scale,scale);
    g.imageSmoothingQuality='high';
    g.shadowColor='rgba(9,13,23,.32)';g.shadowBlur=scale*3;g.shadowOffsetY=scale*3;
    const top=brim-width*.46,s=cap.width/128;
    g.drawImage(cap,40*s,14*s,49*s,38*s,cx-width*.5,top,width,width*.74);
    g.shadowColor='transparent';
    if(photo.mark?.ok){
      // The 49px source crop includes a pixel of air on either side.
      const frame=kitCapFrame(width*47/49,cx,top+width*.22);
      drawContain(g,kitEmbroidery(photo.uniform,photo.mark),frame.left,frame.top,frame.size,frame.size);
    }
  }
  return c;
}
