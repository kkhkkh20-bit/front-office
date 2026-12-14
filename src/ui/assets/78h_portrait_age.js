/* The age pass changes the rendering, never the person's assigned slot.
   Only the built-in gallery has guides. No camera, user photo or inference
   code is involved in the game. GM portraits already have authored stages. */
function portraitAgeAddress(a,age){
  if(!a||!Number.isFinite(age)||age<33||a.ageStage)return a;
  const {s,c}=a;
  let base;
  if(s==='p')base=f6Look(c);
  else if(s==='am')base=FACE21.ids[c]?.a;
  else if(s==='hsPortrait')base=18;
  else if(s==='f17')base=FACE17.ids[c]?.a;
  else if(s==='f7c')base=FACE7.coach.ids[c]?.a;
  else if(s==='worldStaff')base=WORLD_COACH_PHOTOS.ids[c]?.a;
  else if(s==='f7v')base=FACE7.civ.ids[c]?.a;
  else if(s==='f8'){
    const x=FACE8.ids[c];
    if(!x||!['front','staff','scout','ana','doc','agent'].includes(x.r))return a;
    base=x.a;
  }else return a;
  const stage=Math.min(9,Math.floor((age-Math.max(26,base||27)-3)/4));
  return stage>0?{...a,ageStage:stage}:a;
}

function portraitAgeGuide(a,photo){
  let {s,c,t}=a;
  // The original v18 player and v7 coaching shoots have different poses
  // by club. International and alternate strips share expansion set A.
  if(s==='p'&&c>=160&&c<360||s==='f7c'&&c<60){
    if(photo?.uniform||+t>=12)t=TEAM_DEF.length;
    if(t>0){if(s==='p')c-=160;s+=t;}
  }
  const row=PORTRAIT_GUIDES[s]?.[c];
  return row?.length===12?row:null;
}

// Local, smoothly blended adjustments for automatic templates that are
// shared by multiple people. Sample from the untouched frame, in eye units.
// No resampling of the uniform, crest, backdrop or other parts of the card.
function portraitShapePaint(g,n,shape,X,Y,gap,tilt,half,ala,lip,depth,drift){
  if(!Number.isInteger(shape)||shape<1||shape>32)return;
  const bit=b=>(shape-1)&b?1:-1;
  const jaw=bit(1)*.079,cheek=bit(2)*.063,eye=bit(4)*.044;
  const length=bit(8)*.067,mouth=bit(16)*.086;
  const x0=Math.max(0,Math.floor(X-gap*(half+.48))),x1=Math.min(n,Math.ceil(X+gap*(half+.48)));
  const y0=Math.max(0,Math.floor(Y-gap*.38)),y1=Math.min(n,Math.ceil(Y+gap*(depth+.39)));
  const w=x1-x0,h=y1-y0;
  if(w<4||h<4)return;
  const pixels=g.getImageData(x0,y0,w,h),dst=pixels.data,src=dst.slice();
  const ramp=t=>t<0?0:t>1?1:t*t*(3-2*t);
  const bump=t=>t<=-1||t>=1?0:(1-t*t)**2;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const dx=(x0+x+.5-X)/gap,v=(y0+y+.5-Y)/gap-dx*tilt;
    if(v<-.25||v>depth+.26)continue;
    const u=dx-drift*Math.min(1.1,Math.max(0,v/lip)),d=Math.abs(u);
    const face=ramp((half+.37-d)/.38)*ramp((v+.25)/.2)*ramp((depth+.26-v)/.35);
    if(!face)continue;
    const lower=bump((v-depth*.74)/(.52*depth));
    const mid=bump((v-ala*.78)/.69);
    const orbit=bump((d-.51)/.47)*bump(v/.38);
    const lips=bump((v-lip)/.36)*bump(u/.97);
    const nose=bump((v-ala)/.37)*bump(u/.54);
    const horiz=u*(jaw*lower+cheek*mid+mouth*lips-mouth*.66*nose)+
      eye*orbit*((u<0?-1:1)+(d-.5)*1.15);
    const vert=length*(.64*nose+lower*.93)+cheek*.31*orbit;
    const sx=Math.max(0,Math.min(w-1.001,x-gap*face*horiz));
    const sy=Math.max(0,Math.min(h-1.001,y-gap*face*vert));
    const l=Math.floor(sx),t=Math.floor(sy),fx=sx-l,fy=sy-t;
    const pos=(t*w+l)*4,end=(y*w+x)*4;
    for(let k=0;k<4;k++){
      const i=pos+k,j=i+w*4;
      dst[end+k]=(1-fy)*((1-fx)*src[i]+fx*src[i+4])+fy*((1-fx)*src[j]+fx*src[j+4]);
    }
  }
  g.putImageData(pixels,x0,y0);
}

// All geometry is expressed relative to the two eye centres on the original
// sheet. Adjust for the actual crop, including custom crest clearance.
function portraitRenderDetails(g,n,a,cs,x,y,w,pad,photo){
  const point=portraitAgeGuide(a,photo);
  if(!point)return;
  const [lx,ly,rx,ry,nose,lm,rm,corner,chin,left,right,mouth]=point;
  const d=rx-lx,cx=(lx+rx)/2,cy=(ly+ry)/2;
  const scale=cs*n/(w*1000),gap=d*scale;
  if(d<70||gap<8||chin<=mouth||mouth<=nose)return;
  const X=cx*scale-x*n/w,Y=cy*scale-y*n/w+pad,tilt=(ry-ly)/d;
  const hat=a.s!=='f7v'&&(a.s!=='f8'||!!photo?.fit);
  const depth=(chin-cy)/d,lip=(mouth-cy)/d,smile=(corner-cy)/d;
  const ala=(nose-cy)/d,edge=(rm-lm)/(2*d),half=(right-left)/(2*d);
  const jawOffset=((lm+rm)/2-cx)/d;
  if(a.shape)portraitShapePaint(g,n,a.shape,X,Y,gap,tilt,half,ala,lip,depth,jawOffset);
  if(!a.ageStage)return;
  const x0=Math.max(0,Math.floor(X-gap*(half+.32))),x1=Math.min(n,Math.ceil(X+gap*(half+.32)));
  const y0=Math.max(0,Math.floor(Y-gap*(hat?.14:1.98))),y1=Math.min(n,Math.ceil(Y+gap*depth));
  if(x1<=x0||y1<=y0)return;
  const box=g.getImageData(x0,y0,x1-x0,y1-y0),data=box.data;
  const stage=a.ageStage/9,grey=stage*(.36+.64*stage),soft=Math.max(.024,.73/gap);
  const stride=(x1-x0)*4,original=data.slice();
  const fade=t=>Math.min(1,Math.max(0,t)),hill=t=>Math.max(0,1-t*t);
  const fold=(d,width)=>hill(d/width)-.46*hill((d-width)/(width*1.3));
  // Fixed grain in source space prevents flickering after a job change.
  function grain(u,v){
    let h=Math.imul(Math.floor(u*149),374761393)^Math.imul(Math.floor(v*149),668265263)^Math.imul(a.c+1,2246822519);
    h=Math.imul(h^(h>>>13),1274126177);
    return ((h^(h>>>16))>>>0)/4294967296;
  }
  for(let py=y0,i=0;py<y1;py++)for(let px=x0;px<x1;px++,i+=4){
    const dx=(px+.5-X)/gap,v=(py+.5-Y)/gap-dx*tilt;
    // The mouth is off the eye midline on tilted and three-quarter shots.
    const u=Math.abs(dx-(v<0?-v*tilt:jawOffset*Math.min(1.2,v/lip)));
    const r=data[i],b=data[i+2],green=data[i+1],light=(r+2*green+b)/4;
    const texture=grain(dx,v),warm=fade((r-b-3)/18)*fade((r-green-2)/10);
    // Sample the untouched image. Feedback from the preceding column would
    // otherwise turn individual silver strands into horizontal bands.
    const prev=original[Math.max(1,i-3)],next=original[Math.min(original.length-3,i+5)];
    const upper=original[Math.max(1,i+1-stride)],lower=original[Math.min(original.length-3,i+1+stride)];
    const relief=green-(prev+next+upper+lower)*.25;
    // Keep headwear, background, frames and shirt fabric out of the skin pass.
    if(warm>0&&v>-.08&&v<depth&&u<half){
      const mask=warm*fade((half-u)*6)*fade((depth-v)*5)*fade((v+.08)*10);
      const eye=u-.5,outer=u-.76;
      const under=hill(eye/.34),orbital=.23-1.12*eye*eye+.016*Math.sin(eye*25);
      const cheek=hill((v-.5)/.38)*hill((u-.71)/.36);
      let shadow=under*(19*hill((v-.16)/.14)+24*fold(v-orbital,soft));
      shadow+=cheek*7;
      if(outer>0&&outer<.39&&v<.34){
        const fan=hill((outer-.16)/.23)*fade(outer*12);
        shadow+=fan*(19*fold(v-.025-.25*outer,soft)+14*fold(v-.07-.53*outer,soft*.8));
      }
      if(v>ala-.06&&v<lip+.38){
        const f=fade((v-ala+.05)/Math.max(.12,smile-ala+.05));
        const line=.31+(edge-.22)*f*(2-f)+.09*(v-smile);
        const strength=fade((v-ala+.06)*6)*fade((lip+.38-v)*3.2);
        shadow+=strength*(22*fold(u-line,soft*1.7)+8*hill((u-line)/.115));
      }
      const change=stage*mask*((texture-.5)*7+Math.max(-10,Math.min(10,relief*.76))-shadow*fade(light/105));
      data[i]+=change+(light-r)*.12*stage*mask;
      data[i+1]+=change;data[i+2]+=change+(light-b)*.12*stage*mask;
    }
    if(a.ageStage<2||light>=125||warm>.9)continue;
    // Silver strands are confined to dark, textured regions of actual hair.
    // Staff may have visible hair above the forehead. Baseball caps do not.
    let hair=0;
    if(!hat&&v<-.28){
      const crown=fade(3.1*(1.28-(u/(half+.04))**2-((v+.34)/1.52)**2));
      hair=crown*fade((-v-.28)*4)*(.66+.34*fade(u));
    }
    if(v>=(hat?0:-1.2)&&v<.42){
      const side=hill((u-half+.01)/.255)*hill((v+.08)/.51);
      hair=Math.max(hair,1.07*side);
    }
    if(hat&&v>lip-.18&&v<depth-.025){
      const jaw=hill(u/.92)*fade((depth-v)*6);
      hair=Math.max(hair,jaw*fade((v-lip-.13)*6+u*1.9));
    }
    if(!hair||i<stride||i+stride>=data.length)continue;
    const strand=grain(dx+v*.09,v*.38),contrast=Math.abs(prev-next)+Math.abs(upper-lower);
    const strands=fade(contrast/8)*fade(light/26);
    const amount=grey*hair*fade((125-light)/52)*(1-warm)*strands*
      (52+44*strand+18*texture);
    data[i]+=amount;data[i+1]+=amount;data[i+2]+=amount;
  }
  g.putImageData(box,x0,y0);
}
