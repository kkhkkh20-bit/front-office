// Build short crowd responses from the stadium recordings bundled with the
// broadcast. Only use the rising vowel in the anticipation clip. Its falling
// tail includes a shouted comment and must never follow a successful hit.
function sndAudience(c,bank){
 const sr=c.sampleRate,random=FrontOfficeCore.createSeededRandom(0x42415345);
 const rise=bank.ooh?.getChannelData(0),claps=bank.amb2?.getChannelData(0);
 const park=bank.amb1?.getChannelData(0);
 if(!rise||!claps||!park)return;
 const source=(buf,head,tail)=>{
  const n=Math.floor((tail-head)*sr),out=c.createBuffer(1,n,sr),d=out.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(buf[i+Math.floor(head*sr)]||0)*Math.min(1,i/(.025*sr),(n-i)/(.18*sr));
  return out;
 };
 bank.ooh=source(rise,.19,2.66);
 if(bank.sigh)bank.sigh=source(bank.sigh.getChannelData(0),0,1.63);
 const cheer=(duration,strength)=>{
  const n=Math.floor(sr*duration),out=c.createBuffer(2,n,sr);
  const left=out.getChannelData(0),right=out.getChannelData(1);
  function mix(data,from,to,at,rate,vol,pan,fade=.093){
   const len=Math.floor((to-from)*sr/rate),pos=Math.round(at*sr),edge=Math.max(2,Math.min(fade*sr,len*.32));
   const l=vol*Math.sqrt(1-pan),r=vol*Math.sqrt(1+pan);
   let ptr=from*sr;
   for(let j=0;j<len&&pos+j<n;j++,ptr+=rate){
    if(pos+j<0)continue;
    const k=Math.floor(ptr),a=data[k]||0,b=data[k+1]||0;
    const x=(a+(b-a)*(ptr-k))*Math.min(1,j/edge,(len-j)/edge);
    left[pos+j]+=x*l;right[pos+j]+=x*r;
   }
  }
  // The near section reacts first. Scatter deeper voices and applause
  // behind it, with separate arrival times at the two microphones.
  mix(rise,1.88,2.84,-.047,1.013,.57,0);
  for(let at=-.15;at<duration-.23;at+=.11+random()*.12){
   const lane=random()*1.8-.9;
   const amt=at<.54?1:.86;
   mix(rise,1.69+random()*.53,2.85,at,.77+.47*random(),(.21+.14*random())*amt,lane,.18);
  }
  for(let at=-.24;at<duration;at+=.68){
   mix(claps,.03+random()*.42,1.71+random()*.44,at,.84+.27*random(),.52,random()*1.7-.85);
  }
  mix(park,16.05,17.84,.02,.95+random()*.09,.6,-.54);
  if(strength>.4){
   mix(park,36.78,38.28,.47,1.06,.47,.66);
   mix(park,32.87,35.53,1.22,.98,.67,-.33);
  }
  if(strength>.8)mix(park,11.84,14.85,2.24,1.01,.84,.4);
  for(const d of [left,right]){
   let bass=0;
   for(let i=0;i<n;i++){
    const t=i/sr,decay=Math.min(1,t/.088)*(1-Math.max(0,(t/duration-.26*strength)/(1-.26*strength)))**1.33;
    bass+=.011*(d[i]-bass);
    d[i]=.84*Math.tanh(1.56*(d[i]-.87*bass))*decay;
   }
  }
  return out;
 };
 bank.cheer_hit=cheer(2.1,.22);
 bank.cheer_run=cheer(3.34,.67);
 bank.cheer_big=cheer(5.42,1);
 // A high ball can hang longer than the recording. Sustain its vowel until
 // the catch or landing cuts it off, without time-stretching the clap bed.
 const hold=Math.ceil(sr*5.7),drive=c.createBuffer(2,hold,sr);
 for(let ch=0;ch<2;ch++){
  const d=drive.getChannelData(ch);
  d.set(bank.ooh.getChannelData(0));
  for(let j=0;j<10;j++){
   const off=Math.floor((1.87+j*.377+ch*.018)*sr);
   const k=Math.floor((1.69+random()*.18)*sr);
   const len=Math.floor(.91*sr),rate=.87+random()*.22;
   for(let i=0;i<len&&off+i<hold;i++){
    const env=Math.sin(Math.PI*i/len)**2*Math.min(1,(hold-off-i)/(.39*sr));
    d[off+i]+=.78*env*rise[k+Math.floor(i*rate)];
   }
  }
 }
 bank.drive=drive;
}
// Original rhythmic calls, in half-beats. The bass drum and struck rim
// answer several short brass voices. No loop underneath the entire game.
const CAST_CALLS=[
 [[0,0,1.33],[2,7,.83],[3,7,.78],[4,9,.79],[5,7,1.62]],
 [[0,5,.66],[1,7,.63],[2,9,1.65],[4,7,.72],[5,2,.63],[6,5,1.47]],
 [[0,0,.65],[1,0,.74],[2,4,1.18],[4,7,1.18],[6,12,1.48]],
 [[0,7,1.26],[2,4,.68],[3,5,.74],[4,7,.68],[5,9,.62],[6,7,1.45]]
];
function sndBand(c,idx){
 const sr=c.sampleRate,beat=[.207,.194,.223,.197][idx];
 const n=Math.ceil((beat*8+.58)*sr),out=c.createBuffer(2,n,sr);
 const random=FrontOfficeCore.createSeededRandom(0x534f4e47+idx);
 const L=out.getChannelData(0),R=out.getChannelData(1);
 const table=new Float32Array(2048);
 for(let i=0;i<table.length;i++){
  const p=i*Math.PI*2/table.length;
  let x=0;
  for(const [m,gain] of [1,.94,.72,.53,.38,.29,.18,.12,.09,.064,.04,.025].entries()){
   x+=Math.sin(p*(m+1)+m*.32)*gain;
  }
  table[i]=.58*Math.tanh(x);
 }
 function brass(at,note,dur,gain,pan){
  const start=Math.round((at*beat+.012+random()*.024)*sr),len=Math.floor(dur*beat*sr);
  const f=264*2**(note/12)*(.993+random()*.014),period=2048*f/sr;
  let phase=random()*2048;
  for(let i=0;i<len&&i+start<n;i++){
   const t=i/sr,release=(len-i)/sr;
   const env=Math.min(1,t/.034)*Math.min(1,release/.059)*(.9+.1*Math.cos(t*14));
   const wobble=.005*Math.sin(t*34+pan*4);
   phase+=period*(1+wobble-.052*Math.exp(-t*85)-.026*Math.exp(-31*release));
   const x=gain*env*(table[Math.floor(phase)&2047]+.048*(random()-.5));
   L[start+i]+=x*(1-pan);R[start+i]+=x*(1+pan);
  }
 }
 function drum(at,amp,rim){
  const start=Math.round(at*beat*sr);
  let z=0,ring=0;
  for(let i=0;i<.41*sr&&i+start<n;i++){
   const t=i/sr,w=random()*2-1;
   z+=.32*(w-z);ring+=.06*(z-ring);
   const head=2*Math.PI*(86*t+.86*(1-Math.exp(-58*t)));
   const x=rim?(.69*(w-ring)+.45*Math.sin(2*Math.PI*462*t))*Math.exp(-50*t):
    (.71*Math.sin(head)+.36*Math.sin(head*1.61)+.22*Math.sin(head*2.31)+.27*ring)*Math.exp(-11*t)+1.27*z*Math.exp(-72*t);
   const y=x*amp*Math.min(1,t/.0019);
   L[start+i]+=y*(rim?1.16:.94);R[start+i]+=y*(rim?.84:1.06);
  }
 }
 for(const [at,n,d] of CAST_CALLS[idx]){
  brass(at,n,d,.45,-.25);
  brass(at,n,d*.97,.34,.33);
  if(at>=2)brass(at,n-5,d*.95,.215,-.03);
  else brass(at+.15,n+12,d*.64,.14,.07);
 }
 const patterns=[[0,1.5,2,4,5.5,6.5,7],[0,1,3,4,5,6,7],[0,2,3.5,4,6,6.5,7],[0,1,2.5,3,4,5,6]];
 for(const t of patterns[idx])drum(t,t%2===0?1.27:.84,false);
 for(const t of [1,2,3.5,5,6])drum(t,.32,true);
 let peak=1;
 for(const d of [L,R]){
  const near=Math.round(sr*(d===L?.049:.071)),far=Math.round(sr*(d===L?.167:.134));
  for(let i=0;i<n;i++){
   if(i>=near)d[i]+=d[i-near]*.208;
   if(i>=far)d[i]+=d[i-far]*.221;
   peak=Math.max(peak,Math.abs(d[i]));
  }
 }
 for(const d of [L,R])for(let i=0;i<n;i++)d[i]=.86*d[i]/peak;
 return out;
}
function sndSection(tid,home,cup=false){
 const c=sndReady();
 if(!c)return;
 const index=Math.abs(tid||0)%CAST_CALLS.length;
 const band=SND.buf['band'+index]??=sndBand(c,index);
 const offset=(Math.floor((tid||0)/CAST_CALLS.length)%5-2)/12;
 const level=cup?.61:home?.45:.33;
 return sndOne(c,band,level,2**offset,home?.24:-.36,'band');
}
function sndRally(g,k,b){
 const c=UI.cast,x=g.pbp[k];
 if(!c?.play||!sndOn()||!x||typeof x[1]!=='number'||x[18]?.ibb)return;
 const home=b.half%2===1,tid=home?g.home:g.away;
 const chance=b.bases[1]||b.bases[2];
 const close=b.half>=12&&Math.abs(b.sh-b.sa)<=2;
 if(!chance&&!close||SND.rally?.tok===CT.tok&&SND.rally.k===k)return;
 if(!chance&&pcH(g,k,'stands')>.43||chance&&!close&&pcH(g,k,'stands')>.72)return;
 const now=SND.ctx?.currentTime||0;
 if(SND.rally?.tok===CT.tok&&now-SND.rally.at<8)return;
 SND.rally={k,at:now,tok:CT.tok};sndSection(tid,home);
}
function sndFadeGroup(group,time=.15){
 const c=SND.ctx;if(!c)return;
 for(const shot of SND.shots){
  if(shot.group!==group||shot.fading)continue;
  const {g,s}=shot;shot.fading=true;
  const t=c.currentTime;
  g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);
  g.gain.linearRampToValueAtTime(0,t+time);s.stop(t+time+.01);
 }
}
