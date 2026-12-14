// Synthetic movement, in metres at the front of the plate. These are
// pitch families, not tracking measurements. Never change a logged point.
// [arm-side movement, induced vertical movement, bend exponent, spin in rpm]
export const PITCH_SHAPE={
 '직구':[.186,.465,2.02,2260],
 '투심':[.402,.177,2.19,2080],
 '커터':[-.128,.243,2.48,2380],
 '슬라이더':[-.278,.012,2.44,2460],
 '스위퍼':[-.498,.059,2.19,2610],
 '커브':[-.225,-.361,2.08,2650],
 '체인지업':[.328,.051,2.38,1710],
 '포크':[.086,-.168,2.68,1270],
 '싱커':[.425,.118,2.22,2090],
 '스플리터':[.140,-.090,2.62,1480],
 '너클커브':[-.205,-.430,2.12,2680],
 '너클볼':[.020,-.120,2.30,260]
};
const limit=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
export function pitchShape(q={},span=16.6){
 const [side,lift,bend,rpm]=PITCH_SHAPE[q?.t]||[0,0,2,1800];
 const sign=q?.th==='좌'?-1:1;
 const release=limit(Number.isFinite(q?.v)&&q.v>0?q.v:135,80,180)/3.6;
 // A ball slows in flight. Use physical time before the viewer's playback
 // multiplier so a 3× replay, a paused frame and a 1× pitch all agree.
 const seconds=span*1.053/release,gravity=.5*9.80665*seconds*seconds;
 const slot=q?.delivery==='sidearm'?.44:q?.delivery==='submarine'?.82:q?.delivery==='three_quarter'?.19:0;
 const arm=side*Math.cos(slot)+lift*Math.sin(slot);
 const vertical=lift*Math.cos(slot)-side*Math.sin(slot);
 return {lateral:arm*sign,lift:vertical,bend,rpm,gravity,seconds,drag:.051};
}
// Start at the animated hand, cross the recorded location, then continue
// another metre to the pocket on a take. No interpolation towards a mitt
// in front of the plate. Axis +X points to the third-base side.
export function pitchRoute(q,start,end){
 const plateZ=q?.res==='몸에 맞는 공'?end.z:Math.max(end.z,.3);
 const span=Math.max(.01,start.z-plateZ);
 const p=pitchShape(q,span);
 return {...p,x0:start.x,y0:start.y,z0:start.z,x:end.x,y:end.y,z:plateZ,
  span,run:Math.max(.01,start.z-end.z)/span};
}
export function samplePitch(path,t,out){
 const u=t*(1+path.drag*(1-t))*path.run;
 const bend=u-Math.pow(Math.max(0,u),path.bend);
 out.x=path.x0+(path.x-path.x0)*u-path.lateral*bend;
 out.y=path.y0+(path.y-path.y0)*u+path.gravity*u*(1-u)-path.lift*bend;
 out.z=path.z0-path.span*u;
 return out;
}
