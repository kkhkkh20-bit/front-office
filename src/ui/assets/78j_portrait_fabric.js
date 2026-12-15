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
// Only the optional legacy automatic mode classifies uploads. The default
// uses the same artwork as the club badge regardless of colours or detail.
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
  if(!kit?.mark||typeof document==='undefined')return null;
  if(kit.upload){
    const image=mark||kitMark(kit);
    // Never cache a substitute monogram while the actual image is loading.
    if(image&&!image.bad&&(!kit.autoCap||!image.ok||kitSingleThread(image)))return image;
  }
  const {shape,letters}=kit.stitch||{},[lg,id]=String(kit.key).split(':');
  const label=letters||(lg==='sch'?kit.name[0]:KIT_CITY_LETTERS[lg]?.split(' ')[id])||kitCapInitial(kit.name);
  const ink=cLum(kit.cap)>.64?'#182339':shape===6?'#ffce47':'#f4f3ec';
  const key=JSON.stringify([ink,shape,shape==null?label:'']);
  const cached=KIT_STITCH_CACHE.get(key);
  if(cached)return cached;
  const c=document.createElement('canvas');c.width=c.height=160;
  const g=c.getContext('2d');
  g.scale(1.6,1.6);
  const path=KIT_STITCH_PATH[shape]&&new Path2D(KIT_STITCH_PATH[shape]);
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
  if(KIT_STITCH_CACHE.size>=96)KIT_STITCH_CACHE.delete(KIT_STITCH_CACHE.keys().next().value);
  KIT_STITCH_CACHE.set(key,c);
  return c;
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
  const size=Math.min(width*.223,height*.68),scale=384/n,cy=top+height*.463;
  amPhotoCrest(data,n,anchor||[0,0,384,146,(cx-size/2)*scale,(cy-size/2)*scale,size*scale],mark,128,128,mask);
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
