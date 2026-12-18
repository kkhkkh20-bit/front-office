// Memory budget for the 3D broadcast (cafe 12-17: on phones the tab reloaded
// within one or two plate appearances). Measured at 390x844, DPR 3: the scene
// held ~290 MB of GPU textures and ~280 MB of JS memory (heap + buffers).
// Pure helpers: no three.js and no DOM, so node tests can load them.

export const GUARD_KEY='fo3d-guard',LIVE_KEY='fo3d-live';

// ratio: pixel-ratio cap, tex: largest texture edge (0 = keep), ink: scale of
// the drawn jersey/number sheets, shadow: shadow maps allowed, aa: MSAA.
const PROFILES={
 full:{ratio:1.8,tex:0,ink:1,shadow:true,aa:true},
 lite:{ratio:1.5,tex:512,ink:.5,shadow:false,aa:true},
 min:{ratio:1,tex:256,ink:.5,shadow:false,aa:false},
 software:{ratio:1,tex:0,ink:1,shadow:false,aa:true}
};

// Phones (small touch screen) and low-memory devices get the lite profile.
// After a lost context or a tab that died during 3D, one step lower.
export function quality({software=false,deviceMemory=0,screenMin=Infinity,coarse=false,guard=null,forced=null}={}){
 const base=screenMin<=600&&coarse||deviceMemory>0&&deviceMemory<=4?'lite':'full';
 const name=software?'software':PROFILES[forced]?forced:guard?(base==='full'?'lite':'min'):base;
 return {name,...PROFILES[name]};
}

// A recorded loss blocks the automatic 3D start; 'retry' means the user chose
// 3D again after it (allowed, one profile lower).
export function blocks(guard){return guard==='context'||guard==='crash';}

// First mip level whose larger edge fits the cap. Keeps at least one level.
export function mipStart(levels,cap){
 if(!cap||!levels?.length)return 0;
 let i=0;
 while(i<levels.length-1&&Math.max(levels[i].width,levels[i].height)>cap)i++;
 return i;
}

// Image size scaled down to fit the cap, or null if it already fits.
export function fitSize(w,h,cap){
 if(!cap||!w||!h||Math.max(w,h)<=cap)return null;
 const r=cap/Math.max(w,h);
 return [Math.max(1,Math.round(w*r)),Math.max(1,Math.round(h*r))];
}

// Per-player textures of a removed actor that no remaining actor uses.
export function unusedInks(gone,others){
 const out=[];
 for(const tex of gone||[])if(![...others].some(set=>set?.has(tex)))out.push(tex);
 return out;
}

// Automatic quality while the broadcast plays (owner 12-18: no settings menu).
// Levels stack on top of the start profile, cheapest loss of picture first:
// 1 pixel ratio (next lower profile ratio), 2 shadows + MSAA (MSAA only at the
// next renderer start), 3 crowd density and player/crowd detail, 4 render scale.
export const AUTO_KEY='fo3d-auto',AUTO_MAX=4;
// win/need/upWait count rendered time (ms), not wall time. cap: one hitch counts
// at most this long. stall: a longer gap is a pause, not a slow frame. slowFps
// sits under 30 so a display capped at 30 Hz (phone power saving) is not "slow".
// upWait doubles after every raise. bounce: a drop this soon after a raise
// locks the level for the session.
export const AUTO={win:2500,need:2000,cap:100,stall:1000,slowFps:28,fastFps:55,upWait:20000,settle:2000,bounce:30000};
const RATIOS=[PROFILES.full.ratio,PROFILES.lite.ratio,PROFILES.min.ratio];

// q.eff: the pixel ratio actually used at start (renderScale; a large PC window
// or a 1x screen draws below the cap), so step 1 always changes the picture.
export function autoProfile(q,level){
 const n=Math.max(0,Math.min(AUTO_MAX,level|0)),lower=RATIOS.find(r=>r<Math.min(q.ratio,q.eff??q.ratio)-1e-9);
 return {...q,level:n,ratio:n>=1&&lower?lower:q.ratio,shadow:n>=2?false:!!q.shadow,aa:n>=2?false:q.aa,
  crowd:n>=3?.6:1,detail:n>=3?.7:1,scale:n>=4?.75:1};
}
// Next level in direction dir that changes the live picture (skips no-op steps).
export function autoNext(q,level,dir){
 const key=p=>[p.ratio,p.shadow,p.crowd,p.detail,p.scale].join();
 const k=key(autoProfile(q,level));
 for(let n=level+dir;n>=0&&n<=AUTO_MAX;n+=dir)if(key(autoProfile(q,n))!==k)return n;
 return level;
}
export function autoState(level=0){
 return {level:Math.max(0,Math.min(AUTO_MAX,level|0)),top:0,gaps:[],sum:0,fast:0,hold:0,lastUp:-Infinity,ups:0,fps:0};
}
// Pause measuring until now+ms (hidden tab, loading, screen change, after a step).
export function autoHold(st,now,ms){st.hold=Math.max(st.hold,now+ms);st.gaps.length=0;st.sum=0;}
// One rendered frame that followed another rendered frame by gap ms.
// Returns the new level, or null when the level stays.
export function autoFrame(st,q,now,gap){
 if(now<st.hold)return null;
 if(!(gap>0)||gap>AUTO.stall){st.gaps.length=0;st.sum=0;return null;}
 const g=Math.min(gap,AUTO.cap);st.gaps.push(g);st.sum+=g;
 while(st.sum-st.gaps[0]>=AUTO.win)st.sum-=st.gaps.shift();
 if(st.sum<AUTO.need)return null;
 const fps=st.fps=1000*st.gaps.length/st.sum;
 let next=st.level;
 if(fps<AUTO.slowFps){st.fast=0;next=autoNext(q,st.level,1);if(next!==st.level&&now-st.lastUp<AUTO.bounce)st.top=next;}
 else if(fps>=AUTO.fastFps){st.fast+=g;if(st.fast>=AUTO.upWait*2**st.ups&&st.level>st.top){next=autoNext(q,st.level,-1);if(next<st.top)next=st.level;else if(next!==st.level){st.lastUp=now;st.ups++;}}}
 else st.fast=0;
 if(next===st.level)return null;
 st.level=next;st.fast=0;autoHold(st,now,AUTO.settle);
 return next;
}
// Remembered level for this browser on this device. Only hashes are stored:
// dev = browser family + screen size, gpu = WebGL renderer name.
export function autoHash(text){let h=0x811c9dc5;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h.toString(36);}
export function autoDevice({ua='',screenW=0,screenH=0}={}){return autoHash(String(ua).replace(/[\d._]+/g,'')+'|'+Math.min(screenW,screenH)+'x'+Math.max(screenW,screenH));}
export function autoLoad(raw,dev,gpu){
 try{const o=JSON.parse(raw);if(!o||o.dev!==dev||gpu!=null&&o.gpu!==autoHash(gpu)||!Number.isInteger(o.level))return 0;return Math.max(0,Math.min(AUTO_MAX,o.level));}catch(e){return 0;}
}
export function autoSave(dev,gpu,level){return JSON.stringify({dev,gpu:autoHash(gpu),level});}
