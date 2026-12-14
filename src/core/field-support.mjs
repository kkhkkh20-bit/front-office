/* One job per defender, in real stadium metres (+x = third base).
   A support player has to get there from his recorded starting position.
   This also works for a fifth infielder and large individual shifts. */
import {fieldCoord} from './play-timing.mjs';
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const diff=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const add=(a,b,d=1)=>[a[0]+b[0]*d,a[1]+b[1]*d];
const norm=p=>{const n=Math.hypot(...p)||1;return [p[0]/n,p[1]/n];};
const base=[[0,0],[-19.3975,19.3975],[0,38.795],[19.3975,19.3975],[0,0]];
const OF=['LF','CF','RF'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function relaySpot(ball,n){
 const target=base[n]||base[2],gap=dist(ball,target);
 // Align with both gloves. Keep the relay man off the base path.
 return add(target,norm(diff(ball,target)),clamp(gap*.46,12,51));
}
export function supportPoint(x,z){
 // The diagram changes scale at second base. Preserve full 3D coordinates
 // through that six-metre gap without changing legacy 2D map arithmetic.
 return Object.defineProperty(fieldCoord(x,z),'xz',{value:[x,z]});
}
export function fieldSupport({start,speed={},primary,ball,air=false,out=false,ms=2500,
  reserve=[],bags=[],target=1,occupied=[],relay=null}){
 if(!start||!primary||!ball)return [];
 const busy=new Set([primary,...reserve]),jobs=[];
 const valid=p=>p&&!busy.has(p)&&start[p]?.every(Number.isFinite);
 const pace=p=>clamp(7.1+((speed[p]??50)-50)*.027,5.6,8.36);
 const nearest=(list,at)=>list.filter(valid).sort((a,b)=>dist(start[a],at)/pace(a)-dist(start[b],at)/pace(b))[0];
 const behind=(bag,from,m)=>add(bag,norm(diff(bag,from)),m);
 const assign=(p,role,goal,lag=165,look=ball,until=ms+1050)=>{
   if(!valid(p)||!goal)return;
   busy.add(p);
   const from=start[p],distance=dist(from,goal);
   const run=pace(p),available=Math.max(.28,(until-lag)/1000);
   const travel=Math.min(distance,Math.max(0,available-.24)*run);
   const pos=add(from,norm(diff(goal,from)),travel);
   const duration=distance<.15?0:Math.ceil(1000*(travel/run+.24));
   jobs.push({pos:p,role,goal,pt:pos,look,ms:duration,lag});
 };
 const bag=base[target]||base[1],left=ball[0]>=0;
 const infieldOf=OF.includes(primary)&&Math.hypot(...(start[primary]||ball))<52;
 if(OF.includes(primary)&&!infieldOf||Math.hypot(...ball)>61){
   const unit=norm(ball),lateral=[-unit[1],unit[0]];
   const others=OF.filter(p=>valid(p)&&Math.hypot(...start[p])>52);
   const anchor=add(ball,unit,air?8.5:10.5);
   const backup=nearest(others,anchor);
   if(backup){
     // Approach from the teammate's own side, five metres outside the
     // primary's glove lane, instead of crossing the catch point.
     const side=dot(diff(start[backup],anchor),lateral)>=0?1:-1;
     const goal=add(anchor,lateral,side*5);
     assign(backup,'backup',goal,120,ball,ms+660);
   }
   for(const p of others)if(valid(p)){
     const turn=norm(diff(ball,start[p]));
     assign(p,'shade',add(start[p],turn,Math.min(14,dist(start[p],ball)*.35)),225);
   }
   if(relay)assign(relay,'relay',relaySpot(ball,target),110,ball,ms+1600);
   const two=nearest(['2B','SS'],base[2]);
   if(!bags.includes(2))assign(two,'second',base[2],190);
   const spare=nearest(['2B','SS'],ball);
   if(spare){
     const cut=relaySpot(ball,target);
     assign(spare,relay?'trailer':'cut',relay?add(cut,norm(diff(bag,ball)),8):cut,185);
   }
   assign('C','home',[0,-.84],210);
   assign('3B','third',base[3],195);
   assign('1B','first',base[1],160);
   const back=target===4||target===3?target:occupied[1]||occupied[2]?4:3;
   assign('P','backstop',behind(base[back],ball,6.6),245,ball,ms+2280);
   return jobs;
 }
 if(!air){
   if(primary==='P'||primary==='C'){
     // Help on the slow roller, check up clear of the pitcher's path
     // to first, the other middle infielder rotates to cover second.
     const side=nearest(['2B','SS','3B'],ball);
     if(side)assign(side,'charge',add(start[side],norm(diff(ball,start[side])),clamp(dist(start[side],ball)-5.4,0,8.5)),105);
     if(!occupied[1]&&!occupied[2]&&primary==='P'&&left&&valid('3B')){
       assign('3B','charge',add(start['3B'],norm(diff(ball,start['3B'])),clamp(dist(start['3B'],ball)-5.2,0,5.3)),175);
     }
   }
   if(target===1){
     if(!occupied[2]&&!occupied[1])assign('C','backupFirst',behind(base[1],ball,5.6),185,base[1],ms+1630);
     assign('RF','backupFirst',behind(base[1],ball,12),140,base[1],ms+1940);
   }
   if(valid('P')&&primary==='1B')assign('P','firstLine',[-14.9,17],110,base[1]);
   else if(valid('P'))assign('P','clear',add(start.P,norm(diff(base[0],start.P)),2.5),165);
   assign('CF','shade',add(start.CF||base[2],norm(diff(ball,start.CF||base[2])),10),245);
   assign('LF','shade',behind(base[3],ball,14),210);
   assign('RF','shade',behind(base[1],ball,14),210);
 }else{
   const near=nearest(['SS','2B','3B','1B'],ball);
   if(near&&!occupied.some(Boolean))assign(near,'backup',behind(ball,base[0],5),170);
 }
 assign('1B','first',base[1]);assign('3B','third',base[3]);
 const help=nearest(['SS','2B'],base[2]);
 if(bags.includes(2)||primary==='2B'&&target===2||primary==='SS'&&target===2)
   assign(help,'backupSecond',behind(base[2],ball,7),135,base[2]);
 else assign(help,'second',base[2]);
 return jobs;
}
