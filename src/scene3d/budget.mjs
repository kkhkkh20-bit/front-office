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
