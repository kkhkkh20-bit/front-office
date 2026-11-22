// Runs in the browser. Await native layout events while consuming the app's
// queued animation callbacks at the existing virtual time, without a sleep.
function waitForPitchViewport(drain=true){
 return new Promise(resolve=>{
  const observer=new ResizeObserver(()=>{
   if(drain)pitchVisualFrame();
   const r=__s.host.getBoundingClientRect(),aspect=__s.camera.aspect,ratio=r.width/r.height;
   // A queued layout callback can change the host after the engine's observer
   // already ran. Its next native resize delivery must update the camera first.
   if(r.width>0&&r.height>0&&Math.abs(aspect-ratio)<1e-6){observer.disconnect();resolve({aspect,ratio});}
  });
  observer.observe(__s.host);
 });
}
module.exports={waitForPitchViewport};
