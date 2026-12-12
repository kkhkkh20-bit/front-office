/* Ordered shortest-column packing. Only DOM layout styles are changed; no game/save state. */
let panelFlowObserver=null, panelFlowFrame=0;
const panelFlowWatched=new Set();
function panelFlowSchedule(){ if(panelFlowFrame)return; panelFlowFrame=requestAnimationFrame(()=>{panelFlowFrame=0;panelFlowMount();}); }
function panelFlowMount(){
  if(typeof document==='undefined')return;
  if(!panelFlowObserver)panelFlowObserver=new ResizeObserver(panelFlowSchedule);
  const targets=new Set();
  for(const root of document.querySelectorAll('.panel-flow')){
    targets.add(root);
    if(!root.clientWidth||getComputedStyle(root).display==='none')continue;
    /* Optional column wrappers become transparent without moving their children or focus. */
    const items=[];const collect=el=>{for(const c of el.children){targets.add(c);if((c.classList.contains('setc')||c.classList.contains('panel-flow-column'))&&!c.querySelector(':scope > h2,:scope > h3')){c.setAttribute('data-flow-probe','');c.classList.add('panel-flow-column');if(getComputedStyle(c).display!=='none'){c.removeAttribute('data-flow-probe');collect(c);}}else if(getComputedStyle(c).display!=='none')items.push(c);}};collect(root);
    root.style.flex='0 1 auto';
    if(!root.clientWidth)continue;
    const mobile=matchMedia('(max-width:699px)').matches,max=mobile?1:Math.min(3,items.length||1,Math.max(1,Math.floor((root.clientWidth+12)/312)));
    let placement=[],height=0,chosen=1;
    for(let cols=max;cols>=1;cols--){
      root.style.setProperty('--flow-cols',cols);
      for(const e of items){e.style.gridColumn='auto';e.style.gridRow='auto';e.style.height='auto';}
      const tails=Array(cols).fill(0),pos=[];let joined=null;
      for(let i=0;i<items.length;i++){
        const e=items[i],h=Math.ceil(e.getBoundingClientRect().height/(typeof uiZ==='function'?uiZ():1));
        const col=joined??tails.indexOf(Math.min(...tails));joined=null;
        pos.push({e,col,top:tails[col],h});tails[col]+=h+12;
        /* Explicit option: keep a short panel (<=3 body lines) beside its next panel as one packing unit. */
        if(e.hasAttribute('data-flow-join-next')&&i+1<items.length){const body=[...e.children].filter(x=>!/^H[1-6]$/.test(x.tagName));const lines=body.reduce((n,x)=>n+x.getBoundingClientRect().height/(parseFloat(getComputedStyle(x).lineHeight)||20),0);if(lines<=3)joined=col;}
      }
      placement=pos;height=Math.max(...tails)-12;chosen=cols;
      const z=typeof uiZ==='function'?uiZ():1, visible=Math.max(0,(innerHeight-root.getBoundingClientRect().top-12)/z), ends=tails.map(h=>Math.min(h,visible));
      if(cols===1||Math.max(...ends)-Math.min(...ends)<=Math.max(0,(innerHeight*.3-12)/z))break;
    }
    root.style.setProperty('--flow-cols',chosen);
    for(const {e,col,top,h} of placement){e.style.gridColumn=String(col+1);e.style.gridRow=(top+1)+' / span '+Math.max(1,h);targets.add(e);}
    root.dataset.flowColumns=String(chosen);targets.add(root);
  }
  for(const el of panelFlowWatched)if(!targets.has(el)||!el.isConnected){panelFlowObserver.unobserve(el);panelFlowWatched.delete(el);}
  for(const el of targets)if(el.isConnected&&!panelFlowWatched.has(el)){panelFlowObserver.observe(el);panelFlowWatched.add(el);}
}
if(typeof window!=='undefined')window.addEventListener('resize',panelFlowSchedule);
