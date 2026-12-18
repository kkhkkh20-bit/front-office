/* Shader warm-up without three's compileAsync (GA4 12-19: 'currentProgram.isReady' was the top 3D error).
 * compileAsync keeps polling every 10 ms with no way to stop it. The mount only waits 8 s, and closing
 * the broadcast disposes the materials (or the context is lost and properties are replaced): the next
 * poll then reads properties.get(m).currentProgram === undefined and throws in a timer.
 * This version stops when the scene is no longer alive or the time is up, and treats a material
 * without a program (disposed, context reset) as done. Resolves true when every program is ready. */
export function compileReady(renderer,scene,camera,{alive=()=>true,ms=8000,step=10,now=()=>performance.now(),later=setTimeout}={}){
 let mats=[...renderer.compile(scene,camera)]; /* a compile error still throws to the caller, as before */
 const until=now()+ms;
 const pending=m=>{const p=renderer.properties?.get(m)?.currentProgram;if(!p||typeof p.isReady!=='function')return false;try{return p.isReady()===false;}catch(e){return false;}};
 return new Promise(done=>{
  const poll=()=>{
   if(!alive()){done(false);return;}
   mats=mats.filter(pending);
   if(!mats.length){done(true);return;}
   if(now()>=until){done(false);return;}
   later(poll,step);
  };
  poll();
 });
}
