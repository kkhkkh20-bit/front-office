import {Color,Vector3} from 'three';

const anchor=new Vector3();
function marker(a,t){
 const color=t.u?.S==='#f2f4f6'?t.u.H:t.u?.S||t.col||'#182436';
 const c=new Color(color);
 a.label.style.setProperty('--plate-color',color);
 a.label.style.setProperty('--plate-ink',.2126*c.r+.7152*c.g+.0722*c.b>.179?'#081524':'#fff');
 a.label.dataset.no=t.no??(a.pitcher?'P':'B');
}
export function makeLabel(s,a,t){
 const practice=s.venue?.kind==='school';
 const label=document.createElement(practice?'div':'button');
 label.className='cs-nameplate';if(!practice)label.dataset.a='castPlayer';
 const name=document.createElement('b'),role=document.createElement('span');label.append(name,role);
 const line=document.createElementNS('http://www.w3.org/2000/svg','line');
 line.setAttribute('class','cs-name-leader');s.labelLines.append(line);s.labels.append(label);
 a.labelLine=line;a.label=label;a.labelName=name;a.labelRole=role;
 updateLabel(a,t);
}
export function updateLabel(a,t){
 a.labelName.textContent=t.name||String(t.id);
 a.labelRole.textContent=t.position||t.lab||'';
 a.label.dataset.v=t.id;
 a.positionLabel=t.position||t.lab||'';
 a.label.title=a.labelName.textContent+' · '+a.positionLabel;
 marker(a,t);
}
function hide(a){a.label.hidden=true;if(a.labelLine)a.labelLine.style.display='none';}
function priority(a){return a.highlight?4:a.role==='batter'?3:a.pitcher?2:0;}
// Measure the overlays together before writing any transforms. On a short
// screen the score and pitch box can each cover half the field height.
function overlays(host){
 const blocked=[],layout=host.closest('.md-layout');
 if(!layout)return blocked;
 const origin=host.getBoundingClientRect();
 const selector='.md-field-hud,.md-score-change,.md-field-track,.cs-mgr,.cs-view-options summary,.cs-face';
 for(const node of layout.querySelectorAll(selector)){
  const r=node.getBoundingClientRect();
  if(!r.width||!r.height||r.left>=origin.right||r.right<=origin.left||
      r.top>=origin.bottom||r.bottom<=origin.top||getComputedStyle(node).visibility==='hidden')continue;
  blocked.push({l:r.left-origin.left,r:r.right-origin.left,t:r.top-origin.top,b:r.bottom-origin.top});
 }
 return blocked;
}
// Labels are anchored at their bottom centre. Prefer a vertical adjustment
// on the player's own side, keeping a clear lane for the pitch.
function freeSlot(blocked,w,h,x,y,width,height,side){
 const half=width/2,pad=5;
 const clear=(x,y)=>!blocked.some(b=>x+half+pad>b.l&&x-half-pad<b.r&&y+pad>b.t&&y-height-pad<b.b);
 x=Math.min(w-half-pad,Math.max(half+pad,x));
 y=Math.min(h-pad,Math.max(height+pad,y));
 if(clear(x,y))return [x,y];
 let best=Infinity,choice=null;
 const trySlot=(u,v)=>{
  if(u<half+pad||u>w-half-pad||v<height+pad||v>h-pad)return;
  const dist=(u-x)**2+(v-y)**2;
  if(dist<best&&clear(u,v)){best=dist;choice=[u,v];}
 };
 for(const b of blocked){
  trySlot(x,b.t-pad);
  trySlot(x,b.b+height+pad);
  if(side<=0)trySlot(b.l-half-pad,y);
  if(side>=0)trySlot(b.r+half+pad,y);
 }
 return choice;
}
// In a tag play two labels can fit without overlapping each other and
// still cover the runner's hand. Reserve the entire catch window first.
function protectContact(s,list,blocked,w,h){
 if(s.shot!=='field'||s.defense||!s.followRunner&&!list.some(a=>a.motion==='tag_glove'||a.motion?.startsWith('slide')))return;
 for(const a of list){
  if(!a.root.visible||!(a.highlight||a.role==='runner'||a.role==='batter'||a.motion==='tag_glove'))continue;
  const p=a.root.position;
  anchor.copy(p).project(s.camera);
  if(anchor.z< -1||anchor.z>1||Math.abs(anchor.x)>1.08||Math.abs(anchor.y)>1.1)continue;
  const x=(anchor.x+1)*w/2,b=(1-anchor.y)*h/2;
  anchor.copy(p);anchor.y+=2.02;anchor.project(s.camera);
  const t=(1-anchor.y)*h/2,half=Math.max(9,(b-t)*.27);
  blocked.push({l:x-half,r:x+half,t,b:b+4});
  if(a.motion==='tag_glove'&&a.gloveGrip){
   a.gloveGrip.getWorldPosition(anchor);anchor.project(s.camera);
   const gx=(anchor.x+1)*w/2,gy=(1-anchor.y)*h/2;
   blocked.push({l:gx-12,r:gx+12,t:gy-12,b:gy+12});
  }
 }
}
export function layoutLabels(s){
 const w=s.host.clientWidth,h=s.host.clientHeight,blocked=overlays(s.host);
 const list=[...s.actors.values()].sort((a,b)=>priority(b)-priority(a));
 const broadcast=s.shot==='broadcast',atPlate=s.shot==='plate';
 protectContact(s,list,blocked,w,h);
 for(const a of list){
  if(!a.label)continue;
  const card=!!s.defense?.cards[a.key],batter=a.role==='batter';
  if(!a.root.visible||a.noLabel||s.shot==='hitter'&&!card||(s.cameraMode==='hero'&&s.heroCut?.portrait&&a.key!==s.heroKey)||!(card||a.highlight||batter||a.role==='runner'||a.pitcher)){
   hide(a);continue;
  }
  // Avoid a third plate over the catcher and the path of every pitch.
  if(!card&&a.role==='catcher'&&(broadcast||atPlate)&&/포구 준비|투구 포구/.test(a.highlight)){
   hide(a);continue;
  }
  // When following a hit, only identify the defender involved in that play.
  if(!card&&s.shot==='field'&&a.pitcher&&!a.highlight){hide(a);continue;}
  const fixed=!card&&(broadcast&&(batter||a.pitcher)||atPlate&&batter);
  if(fixed){
   anchor.copy(a.root.position);
   anchor.y+=batter?.92:1.08;
  }else{
   if(a.head)a.head.getWorldPosition(anchor);
   else anchor.copy(a.root.position).add(new Vector3(0,1.8,0));
   anchor.y+=.27;
  }
  anchor.project(s.camera);
  if(anchor.z< -1||anchor.z>1||Math.abs(anchor.x)>1.04||Math.abs(anchor.y)>1.1){
   hide(a);continue;
  }
  let px=(anchor.x+1)*w/2,py=(1-anchor.y)*h/2;
  const hx=px,hy=py,side=px>w/2?1:-1;
  const len=a.labelName.textContent.length;
  const lw=card?150:Math.min(w<=600?72:118,Math.max(fixed?64:47,13*len+(fixed?38:16)));
  const lh=card?38:24;
  if(fixed){
   const scale=h*(atPlate?.218:batter?.137:.148);
   px+=side*(Math.min(scale,w*.106)+lw*.42);py+=10;
   if(broadcast&&side>0&&w<610)py-=h*.205;
   a.label.dataset.side=side>0?'right':'left';
  }else{
   delete a.label.dataset.side;
   if(s.shot==='field'&&a.highlight&&s.ballMotion&&!card){
    // Keep the catch window and the ball's approach unobstructed.
    const ball=anchor.copy(s.ball.position).project(s.camera);
    const bx=(ball.x+1)*w/2;
    if(s.arcLive||Math.abs(px-bx)<lw*.92){
     const direction=s.arcLive?(hx>w*.62?-1:1):px>=bx?1:-1;
     px+=direction*Math.min(w*.21,lw*.82);
     py-=8;
    }
   }
  }
  const slot=freeSlot(blocked,w,h,px,py,lw,lh,fixed?side:0);
  if(!slot){hide(a);continue;}
  [px,py]=slot;
  blocked.push({l:px-lw/2,r:px+lw/2,t:py-lh,b:py});
  const line=a.labelLine;
  line.style.display=!fixed&&(Math.abs(py-hy)>14||Math.abs(px-hx)>14)?'':'none';
  if(!line.style.display){
   line.setAttribute('x1',hx);line.setAttribute('y1',hy);line.setAttribute('x2',px);line.setAttribute('y2',py);
  }
  a.label.hidden=false;a.label.classList.toggle('active',!!a.highlight);
  const xy=px.toFixed(0)+','+py.toFixed(0);
  if(a.labelXY!==xy){
   a.label.style.transform=`translate(${px.toFixed(0)}px,${py.toFixed(0)}px) translate(-50%,-100%)`;
   a.labelXY=xy;
  }
 }
}
