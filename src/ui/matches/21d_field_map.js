/* Lightweight broadcast for devices without WebGL. The same percentage space
   as cTargets / cBall is used here. Draw the park once per size, never per
   frame, and let the browser animate the teams above it. */
function castMapMount(g){
  const canvas=document.getElementById('cs-map'),field=document.getElementById('cs-diamond');
  if(!canvas||!field||canvas._observer)return;
  let last='';
  const draw=()=>{
    if(!canvas.isConnected){canvas._observer?.disconnect();return;}
    const w=canvas.clientWidth,h=canvas.clientHeight,d=field.clientWidth;
    if(!d||!w||!h)return;
    const key=[w,h,d,field.offsetLeft,field.offsetTop].join();
    if(last===key)return;
    last=key;
    const ratio=Math.min(2,Math.max(1.25,devicePixelRatio||1),2304/w,1680/h);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    const p=canvas.getContext('2d');if(!p)return;
    p.setTransform(d*ratio/100,0,0,field.clientHeight*ratio/100,(field.offsetLeft-canvas.offsetLeft)*ratio,(field.offsetTop-canvas.offsetTop)*ratio);
    castDrawPark(p,g,[0,6].includes(dobj(g.day).w));
  };
  if(typeof ResizeObserver!=='undefined'){
    const observer=canvas._observer=new ResizeObserver(draw);
    observer.observe(field);observer.observe(canvas);
  }
  draw();
}
function castDrawPark(p,g,day){
  const ellipse=(x,y,a,b,fill)=>{
    p.beginPath();p.ellipse(x,y,a,b,0,0,Math.PI*2);
    p.fillStyle=fill;p.fill();
  };
  const line=(s,color,d=.2)=>{
    p.lineWidth=d;p.strokeStyle=color;p.stroke(new Path2D(s));
  };
  const fill=(s,color)=>{
    p.fillStyle=color;p.fill(new Path2D(s));
  };
  const grad=(y,b,...colors)=>{
    const r=p.createLinearGradient(0,y,0,b);
    colors.forEach((c,i)=>r.addColorStop(i/(colors.length-1),c));
    return r;
  };
  // The pitch, lineup and stored simulation are independent of the decoration.
  let index=0;
  const noise=()=>{
    let n=Math.imul(++index,0x9e3779b9);
    n=Math.imul(n^(n>>>16),0x21f0aaad);
    return ((n^(n>>>15))>>>0)/4294967296;
  };
  const home=castClub(g.home),away=castClub(g.away);
  const {dim,dome,cap}=castVenue(g),occupied=cCrowd(g).occ??.78;
  if(dome)day=false;
  const chalk='#fffce7',ochre=day?'#bf7b4c':'#865338';
  p.fillStyle='#102837';p.fillRect(-180,-60,460,240);
  // Bowl, split seating blocks, aisles, railings, light banks and dugouts.
  const C=64,R=53.35;
  const rail=(r,width,style,from=-1.64,to=1.64)=>{
    p.beginPath();p.arc(50,C,r,Math.min(from,to)-Math.PI/2,Math.max(from,to)-Math.PI/2);
    p.lineWidth=width;p.strokeStyle=style;p.stroke();
  };
  rail(68,31,'#394854');
  rail(66,24,'#112c40');
  const rows=Math.max(8,Math.min(19,Math.round(cap/1420)));
  for(let j=0;j<rows;j++){
    const r=56+j*1.3+(j>=6?2.8:0);
    rail(r,1.2,j%2?'#113349':'#10283e');
    rail(r-.14,.52,'#446989');
    for(let i=0;i<Math.floor(3.18*r/.98);i++){
      const t=(i*.98+.11)/r-1.59;
      if(Math.abs(((t+2.2)% .22)-.11)<.014||noise()>=occupied)continue;
      const x=50+Math.sin(t)*r,y=C-Math.cos(t)*r;
      const team=t>0?home:away;
      const c=noise()<.56?team.primary:['#d8d5cd','#b1c8de','#48638e','#778a92','#ffedcf','#24334c'][Math.floor(noise()*6)];
      ellipse(x,y,.43,.49,c);
      ellipse(x,y-.31,.27,.32,noise()>.38?'#282832':'#d5a588');
      if(noise()>.54)ellipse(x,y-.38,.25,.19,noise()>.3?team.primary:'#f7edd6');
    }
  }
  rail(64.3,2.8,'#293743');
  rail(64.3,1.5,'#152637');
  for(const side of [-1,1]){
    const tid=side===1?home:away;
    rail(64.3,1.2,tid.primary,side*.87,side*1.32);
    rail(64.3,1.2,'#5493a9',side*.31,side*.65);
    for(let i=1;i<=7;i++){
      const t=side*(i-.5)*.22;
      const point=r=>[50+Math.sin(t)*r,C-Math.cos(t)*r];
      line(`M${point(55)}L${point(80)}`,'#89919a',.86);
      line(`M${point(55)}L${point(80)}`,'#465566',.31);
    }
  }
  if(dome){
    rail(69,7,'#30445c');rail(71.9,.43,'#a4b4be');rail(65.63,.4,'#86a4bf');
    for(let j=-8;j<=8;j++){
      rail(68.4,1.8,'#81b6da',j*.193-.067,j*.193+.067);
      rail(68.5,.94,'#ecf9ff',j*.193-.063,j*.193+.063);
    }
  }
  rail(55,.33,'#bcc5c7');
  // Outfield and foul territory. The two mowing passes cross at right angles.
  p.save();
  p.beginPath();p.arc(50,C,R,Math.PI,2*Math.PI);
  p.lineTo(103,114);p.lineTo(-3,114);p.closePath();p.clip();
  p.fillStyle=grad(10,99,...(day?['#5eaa5c','#408752','#276744']:['#347c49','#2a6e41','#174a35']));
  p.fillRect(-10,0,120,120);
  for(const s of [-1,1]){
    p.save();p.translate(50,63);p.rotate(s*Math.PI/4);
    for(let i=-8;i<8;i++){
      p.fillStyle=s===1?'#092b2542':'#e4faab14';p.fillRect(i*11,-85,5.5,176);
    }
    p.restore();
  }
  // Warning track, foul grass and infield apron, following the bases exactly.
  rail(R-1.15,4.55,ochre);
  rail(R-3.55,.2,'#583f2b66');
  fill('M50 89L-4 41V109H104V41Z','#0a2d3224');
  const clay=grad(46,99,...(day?['#bd774a','#d89a68','#af7047']:['#975e38','#be8454','#8c5536']));
  const infield='M23 69 Q29 47.4 50 47.4 Q71 47.4 77 69 L69 76.4 L50 93.7 L31 76.4 Z';
  fill(infield,clay);line(infield,'#5d462f80',.32);
  const square='M50 58.4L65.5 73L50 86.6L34.5 73Z';
  fill(square,day?'#3d9051':'#2c6e3a');
  p.save();p.clip(new Path2D(square));
  for(let i=-4;i<6;i++)line(`M${i*7+10} 95l64-60`,'#103e3230',4.8);
  p.restore();
  line(square,'#543e3545',.25);
  for(const [x,y] of [...CBS,CHM]){
    ellipse(x,y,3.35,3.3,clay);ellipse(x,y,2.6,2.8,'#ecae8355');
  }
  for(const side of [-1,1]){
    p.save();p.translate(50,89);p.scale(side,1);
    line('M0 0L51 -45.35',chalk,.3);
    line('M8 -4.9L18.3 -14.1L17.35 -15.36',chalk,.16);
    line('M20.1 -5.8L27.7 -12.61L26.72 -13.6M20.1 -5.8l-.98-1.02',chalk,.19);
    line('M1.7 1.8v-5.2h4v5.2Z',chalk,.2);
    p.translate(39,-1);p.rotate(-.732);
    p.fillStyle='#643d2d';p.fillRect(-18,-9.9,36,26);
    p.fillStyle='#101f29';p.fillRect(-16,-8.9,32,1);
    p.fillStyle='#273940';p.fillRect(-17,-7.6,34,12);
    p.fillStyle='#778584';
    for(let j=0;j<15;j++)p.fillRect(j*2.2-15.5,-8.7,.22,3);
    p.fillStyle=side>0?home.primary:away.primary;p.fillRect(-16,-6.3,32,3);
    p.fillStyle='#1d323e';p.fillRect(-16,-3.3,32,8.8);
    p.fillStyle='#aabecb';p.fillRect(-16,-6.42,32,.26);
    p.restore();
  }
  ellipse(50,72.3,3.55,3.3,'#1a322d55');
  ellipse(50,72,3.34,3.06,grad(69,75,'#be7545','#dca46f','#ba794a'));
  ellipse(50,72.7,1.2,1.46,'#9c6246');
  fill('M48.95 71.3H51.05V71.86H48.95Z',chalk);
  fill('M49.04 88H50.96V89L50 89.87L49.04 89Z',chalk);
  // Turf and clay grain is baked just once. No costly SVG filter on a moving layer.
  p.fillStyle='#0e150f1b';
  for(let i=0;i<32500;i++){
    if(i===16250)p.fillStyle='#eff7de1e';
    p.fillRect(100*noise(),8+100*noise(),.22,.16);
  }
  p.restore();
  rail(R+1.08,2.96,'#0d2230');
  rail(R+1,.76,'#335258');
  rail(R+.05,.37,'#f2c76a');
  for(const s of [-1,1]){
    const left=s<0,x=left ? .6 : 99.4;
    rail(R+1.5,1.9,left?away.primary:home.primary,left?-.91:.55,left?-.55:.91);
    line(`M${x} 44v-10`,'#ffce36',.54);
    line(`M${x-.21} 44v-10`,'#fff3b0',.14);
  }
  p.save();
  p.font='800 2.12px system-ui, sans-serif';p.textAlign='center';p.textBaseline='middle';
  for(const [a,value] of [[-1,dim.lf],[0,dim.cf],[1,dim.rf]]){
    const x=50+Math.sin(a)*(R+1.61),y=C-Math.cos(a)*(R+1.61);
    p.save();p.translate(x,y);p.rotate(a*.73);
    p.fillStyle='#102733';p.fillRect(-3.46,-1.23,6.92,2.51);
    p.fillStyle='#fbe9aa';p.fillText(String(value),0,0,6.12);
    p.restore();
  }
  p.restore();
  if(!day){
    for(const x of [2,24,76,98]){
      const y=x<10||x>90?24:6,light=p.createRadialGradient(x,y,0,x,y,51);
      light.addColorStop(0,'#e8faff45');light.addColorStop(1,'#a5cce200');
      p.fillStyle=light;p.fillRect(x-50,y-50,100,100);
    }
  }
}
/* Vector players at scoreboard size. The centre of the player's feet, rather
   than the nameplate, tracks the base. Limb groups have local pivot points. */
function castFigure(u,cls,no,id){
  const colour=(s,b)=>/^#[a-f0-9]{6}$/i.test(s)?s:b;
  const shirt=colour(u.S,'#f3f6f9'),trim=colour(u.D,'#263951'),cap=colour(u.H,trim);
  const batting=!!u.bat,running=/\brun\b/.test(cls),catcher=/ctch/.test(cls),pitching=/pit/.test(cls);
  const face=['#efb484','#ffd2a6','#d89365','#e9ad7d','#f9be90'][Number(id)%5]||'#f5c299';
  const back=catcher||batting,flip=batting?u.bat==='L':u.glove==='R',mirror=flip?-1:1;
  const num=Number.isInteger(+no)&&no!=null?String(+no):'';
  // Keep the flag readable on either throwing/batting side and on catchers.
  const flag=typeof u.tid==='string'&&u.tid.startsWith('watch-')&&NT_FLAGS[FO_NATIONS.get(G.teams[u.tid]?.disp)];
  const mark=flag?`<image class="map-cap-flag" href="${flag}" x="-4.8" y="-22.6" width="9.6" height="7.2" transform="translate(1 0) scale(${mirror} 1)"/>`:
    catcher?'':`<path d="M2-21L5-18 2-16 -1-18Z" fill="${castClubInk(cap)}"/>`;
  const legs=[-1,1].map(s=>`<g transform="scale(${s} 1)">
    <g class="map-leg ${s<0?'rear':'lead'}">
      <path fill="#e9ecf0" d="M-1 5Q6 2 8 7L11 13 10 20 6 20 5 14 -1 11Z"/>
      <path d="M3 11L8 14 8 19" fill="none" stroke="#7f8d9c" stroke-width="1.8"/>
      <path d="M7 7L10 13" fill="none" stroke="${trim}" stroke-width="1.5"/>
      <path fill="${catcher?'#202d3d':cap}" d="M5 14H11V20H6Z"/>
      <path fill="#1a222e" d="M6 18L10 18Q16 19 14 22H5Z"/>
      <path d="M6 21.4H14" stroke="#c9d4e1" stroke-width="1.2"/>
    </g></g>`).join('');
  const hand=`<g class="map-arm">
    <path fill="${shirt}" d="M-7-9Q-15-11-16 0L-9 1 -4-6Z"/>
    <path fill="${trim}" d="M-16-2L-9 0 -9 4 -16 3Z"/>
    <path fill="${face}" d="M-15 2L-10 3 -11 9Q-15 12-16 6Z"/>
    ${pitching?'<circle cx="-13.5" cy="8" r="2.65" fill="#fffdf1"/>':''}
  </g>`;
  const mitt=`<g class="map-mitt">
    <path fill="${shirt}" d="M7-9Q14-10 15 0L9 2Z"/>
    <path fill="${trim}" d="M8-2L15-3 16 5 9 6Z"/>
    <g transform="translate(${pitching?5:11} ${pitching?-1:5}) rotate(${pitching?-32:10})">
      <path d="M-5 4Q-8 1-7-4Q-6-6-4-3Q-6-8-2-7Q1-9 2-7Q6-8 6-4Q8 0 5 5Q2 8-5 4Z" fill="#8a4829" stroke="#462216" stroke-width="1.6"/>
      <path d="M-5-3L-2 1 4-2M-2-5L-1-1M2-5V-2M-4 4L2 5" stroke="#f3b465" stroke-width="1.3" fill="none"/>
    </g>
  </g>`;
  const swing=`<g class="map-swing">
    <path d="M-6-5L-24-30" stroke="#532d19" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M-6-5L-16-19L-24-30" stroke="#f6c78e" stroke-width="3.1" stroke-linecap="round"/>
    <path d="M-11-12L-7-6" stroke="#fff" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M-9 0L-11-7 -9-11" stroke="${trim}" stroke-width="5" stroke-linecap="round" fill="none"/>
  </g>`;
  return `<ellipse cy="20" cx="1" rx="16" ry="4.2" fill="#05172269"/>
   <g class="map-player" transform="scale(${mirror} 1)">
    ${legs}
    <g class="map-torso">
      ${!batting&&!catcher?hand:''}
      <path fill="${shirt}" d="M-9-9Q0-14 9-8L11 5 7 9 -8 8 -11 4Z" stroke="#182638" stroke-width="1.3"/>
      <path fill="#0a1b393c" d="M-9-8L-5 4 8 5 7 8 -9 7Z"/>
      <path d="M-9 7H8" stroke="#191e2a" stroke-width="2.6"/>
      ${back?'':`<path d="M-6-8L0-3 6-8M0-3V6" stroke="${trim}" stroke-width="1.2" fill="none"/>`}
      <text transform="scale(${mirror} 1)" x="0" y="4" text-anchor="middle" style="font:900 9.5px sans-serif;fill:${castClubInk(shirt)}">${num}</text>
      <circle cy="-14" r="10" fill="#362721"/>
      ${catcher?'':`<path fill="${face}" d="M-8-14Q-8-4 0-4Q9-4 10-15Z"/>
        <path d="M-3-11v2M5-11v2" stroke="#302727" stroke-width="2" stroke-linecap="round"/>`}
      <path fill="${cap}" stroke="#101c29" stroke-width="1.3" d="M-10-13Q-11-25 0-25Q11-25 11-14Q1-11-10-13Z"/>
      <path fill="#ffffff5c" d="M-8-18Q-7-22-2-23L-3-19Z"/>
      ${catcher?'<path d="M-9-12Q1-7 9-12M-7-14L-4-5H3L7-14" stroke="#9aa5ad" stroke-width="2.6" fill="none"/>':
        `<path d="M-7-14Q7-18 14-13L13-10 3-12 -7-11Z" fill="${cap}" stroke="#151c28" stroke-width="1"/>`}
      ${mark}
      ${batting?swing:running||catcher?`<g transform="scale(-1 1)">${hand}</g>`:mitt}
    </g>
   </g>`;
}
function castMapPlayer(node,u,cls,no,id){
  const key=JSON.stringify([u,cls,no,id]);
  if(node._figure===key)return;
  node._figure=key;node.innerHTML=castFigure(u,cls,no,id);
}
// Animate a tapered trace on the same keyframes as the fallback ball.
// Dash offsets are distances, not time, so a high arc has no second ball.
function castMapTrace(ball,frames,duration,easing,pitch){
 if(!castPref('trace')||duration<8||!ball?.parentNode)return;
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');
 svg.setAttribute('aria-hidden','true');svg.setAttribute('class','cs-map-trace');
 const pts=frames.map(p=>[parseFloat(p.left),parseFloat(p.top)]);
 const dist=[0];
 for(let i=1;i<pts.length;i++)dist.push(dist[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 if(!dist.at(-1))return;
 const length=pitch?41:20;
 for(const i of [0,1,2]){
  const line=document.createElementNS(ns,'path');
  line.setAttribute('d','M'+pts.map(p=>p.join(',')).join(' L'));
  line.setAttribute('fill','none');line.setAttribute('vector-effect','non-scaling-stroke');
  line.setAttribute('stroke',pitch?'#fff4d4':'#ffda91');
  line.setAttribute('opacity',String([.24,.45,.84][i]));
  line.setAttribute('stroke-width',String(1+i*.7));
  line.setAttribute('pathLength','100');
  const segment=length*(1-i*.32);
  line.setAttribute('stroke-dasharray',segment+' 200');
  line.animate(frames.map((f,j)=>({offset:f.offset??j/(frames.length-1),
    strokeDashoffset:String(segment-dist[j]*100/dist.at(-1))})),{duration,easing,fill:'both'});
  svg.append(line);
 }
 ball.parentNode.insertBefore(svg,ball);return svg;
}
/* The lightweight broadcast replays the same recipients and route as the
   3D stage. All positions here are diagram percentages. */
function castMapDefender(g,k,card,pos){
 const f=c3DFielder(g,k,pos);
 return f&&card('d'+f.id);
}
async function castMapTrap(g,k,i,runner,card){
 const x=g.pbp[k],play=x[24],seq=play.trap,pick=seq[0]==='P';
 const a=CBS[i],b=CPATH[i+2],leg=t=>a.map((v,j)=>v+(b[j]-v)*t);
 let right=!pick,pt=pick?CFP.P:CHM;
 if(!pick)await cBall(CFP.P,CHM,280);
 cFx('협살','out');
 for(let n=1;n<seq.length;n++){
  const last=n===seq.length-1,where=leg(right?(last?.63:.86):(last?.37:.14));
  const who=castMapDefender(g,k,card,seq[n]);
  if(who)cPlace(who,where,310);
  if(runner)cPlace(runner,leg(right?.58:.42),380);
  if(last&&play.error==='rundown'){
    const wide=[where[0]+2.1,where[1]-1.1],miss=[wide[0]+4.2,wide[1]-1.65];
    await cBall(pt,wide,433);cFx('송구 실책','bad');
    if(runner)cPlace(runner,b,920);
    if(who)cPlace(who,miss,740);
    await cBall(wide,miss,448,false,true);await cSleep(482);
    return;
  }
  await cBall(pt,where,410);
  await cSleep(140);pt=where;right=!right;
 }
 cCap(pbpCall(g,k).c,'bad','defense');
}
// Same braking point in the web map and the 3D replay. The recorded
// margin is in tenths of a second, measured at third.
function castChaseFraction(relay){return clamp(1-relay.gap/38,.49,.68);}
function castChasePoint(relay,t=castChaseFraction(relay)){
 return CBS[1].map((v,i)=>v+(CBS[2][i]-v)*t);
}
function castReturnLead(order,n){
 const from=CPATH[n],to=CPATH[n+1],u=clamp((order.leads?.[n-1]||8)/27.43,.1,.6);
 return from.map((v,i)=>v+(to[i]-v)*u);
}
async function castMapPlay(g,k,card,fl,spot,b){
 const x=g.pbp[k],order=x[24];
 if(!order)return false;
 let pt=spot;
 async function send(to,where,ms){
   const f=castMapDefender(g,k,card,to);
   if(f)cPlace(f,where,ms*.84);
   await cBall(pt,where,ms);sfx('mitt',.37);
   pt=where;
 }
 if(order.triple&&order.line){
   const trail=card('o'+b.bases[0]),lead=card('o'+b.bases[1]);
   cBoard(g,{...b,outs:1},false,true);
   const step=Math.max(160,(order.triple[1]-order.triple[0])*1000);
   if(fl)cPlace(fl,CBS[1],step);
   if(lead)cPlace(lead,CBS[1],order.back[1]);
   if(trail)cPlace(trail,CBS[0],order.back[0]);
   await cSleep(step);pt=CBS[1];cBallHide();
   lead?.classList.add('gone');
   cBoard(g,{...b,bases:[b.bases[0],0,0],outs:2},false,true);
   await send('1B',CBS[0],Math.max(350,(order.triple[2]-order.triple[1])*1000));
   trail?.classList.add('gone');
   cFx('직선타 삼중살','hl');return true;
 }
 if(order.triple){
   if(fl)cPlace(fl,CBS[2],414);
   await cSleep(427);pt=CBS[2];cBallHide();
   cBoard(g,{...b,bases:[b.bases[0],0,0],outs:1},false,true);
   await send('2B',CBS[1],456);
   cBoard(g,{...b,bases:[0,0,0],outs:2},false,true);
   await send('1B',CBS[0],439);
   cFx('5-4-3 삼중살','hl');return true;
 }
 if(g.pbp[k+1]?.[5]==='OFE'&&g.pbp[k+1][2]===x[1])return true;
 if(order.appeal){await send(order.appeal+'B',CPATH[order.appeal],416);return true;}
 if(order.extra?.before)await send(order.extra.to,CPATH[order.extra.base],405);
 if(order.pivot){
   if(order.step){if(fl)cPlace(fl,CBS[1],340);await cSleep(340);pt=CBS[1];}
   else await send(order.pivot,CBS[1],398);
   if(x[3]==='DP')await send(order.firstTo||'1B',CBS[0],401);
   if(order.extra&&!order.extra.before)await send(order.extra.to,CPATH[order.extra.base],404);
   return true;
 }
 if(order.first){
   if(order.first.kind==='step'){
     cBallHide();if(fl)cPlace(fl,CBS[0],446);await cSleep(446);
   }else await send(order.first.to,CBS[0],order.first.kind==='toss'?335:434);
   if(order.extra&&!order.extra.before)await send(order.extra.to,CPATH[order.extra.base],404);
   return true;
 }
 if(order.relay){
   const r=order.relay,base=CPATH[r.base];
   if(r.result==='return'&&x[3]==='OUT')return true;
   if(r.via){
     const cut=base.map((v,i)=>v+(spot[i]-v)*.48);
     await send(r.via,cut,410);
     if(r.result==='hold')return true;
   }
   await send(r.to,base,r.via?401:630);
   if(r.trap){
     const runner=card('o'+r.id),first=castMapDefender(g,k,card,r.to);
     const back=r.trap.at(-1);
     cFx('협살','out');
     cCap('3루에 공이 먼저 도착합니다. 2루로 돌아서는 '+pcName(g,r.id)+'!','','defense');
     if(runner)cPlace(runner,castChasePoint(r,.43),357);
     if(first)cPlace(first,castChasePoint(r,.74),359);
     await cSleep(362);pt=castChasePoint(r,.74);cBallHide();
     if(runner)cPlace(runner,castChasePoint(r,.32),415);
     await send(back,castChasePoint(r,.32),402);
     runner?.classList.add('gone');
     cCap(pcFielder(g,x[0],back,k)+'의 태그! 협살 아웃입니다.','bad','defense');
     cRundownBoard(g,k,b,true);await cSleep(495);
   }
   return true;
 }
 return false;
}
