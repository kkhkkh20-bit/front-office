import {InstancedMesh,Object3D} from 'three';
import {masonry} from './architecture.mjs';

// From home plate measure along (u) and outside (v) each foul line. The
// benches, doors, signs and player entrances keep their surveyed positions.
// Join them to the rake of the lower bowl with box seating and wide aisles.
export function fieldBoxes(s,owned){
 const shell=masonry(s,s.stadium,owned),seats=[],frame=new Object3D();
 frame.scale.setScalar(.325);
 const concrete=s.day?'#737f89':'#536170',tread=s.day?'#59656c':'#48505a';
 const wall=s.day?'#194750':'#123548',pad='#0c2a3b',rail='#82949a';
 for(const sign of [-1,1]){
  const xyz=(u,v,h)=>[sign*(u+v)*Math.SQRT1_2,h,(u-v)*Math.SQRT1_2];
  // A stepped service concourse fills the wedge between the straight
  // dugout and the curved lower bowl. It meets the old front rail.
  const edge=[[0,22.3],[5,23.35],[11.8,22.95],[20,21.37],[30.3,19.5],
    [36.7,18.66],[49.2,16.65],[55,15.67],[62,14.1]];
  for(let i=0;i<edge.length-1;i++){
   const [u,r]=edge[i],[v,t]=edge[i+1],start=i===0?21.76:i===1?17.23:i<4?13.25:11.39;
   const end=i===0?17.23:i>=6?13.67:i>=4?11.39:13.25;
   const p=xyz(u,r+.56,.96),q=xyz(v,t+.56,.96);
   shell.quad(p,q,xyz(v,end,.96),xyz(u,start,.96),tread,concrete);
   shell.beam(xyz(u,r,1.45),xyz(v,t,1.45),.066,rail);
   shell.beam(xyz(u,r,1.15),xyz(v,t,1.15),.076,pad);
   for(let j=u;j<v;j+=1.43){
    const d=r+(t-r)*(j-u)/(v-u);
    shell.beam(xyz(j,d,.91),xyz(j,d,1.49),.044,rail);
   }
  }
  function section(a,b,rows,y,rise=.32){
   const h=y+rows*rise,l=Math.hypot(b[0]-a[0],b[1]-a[1]);
   const at=(k,depth,height)=>xyz(a[0]+k*(b[0]-a[0])-(b[1]-a[1])*depth/l,
    a[1]+k*(b[1]-a[1])+(b[0]-a[0])*depth/l,height);
   const face=(d,u,v,col,other=col)=>shell.quad(at(0,d,u),at(1,d,u),at(1,d,v),at(0,d,v),col,other);
   const bars=(d,h,size,c)=>shell.beam(at(0,d,h),at(1,d,h),size,c);
   const width=.81;
   for(const k of [0,1]){
    const d=rows*width;
    shell.quad(at(k,0,0),at(k,d,0),at(k,d,h-rise),at(k,0,y),pad,wall);
    for(const inc of [.18,.63])shell.beam(at(k,0,y+inc),at(k,d,h-rise+inc),.044,rail);
    for(let i=0;i<=rows;i++)shell.beam(at(k,width*i,y+rise*i-.26),at(k,width*i,y+rise*i+.65),.04,rail);
   }
   face(0,0,y+.17,pad,wall);
   bars(-.015,y+.158,.087,'#306068');
   bars(-.015,y+.261,.046,rail);
   for(let i=0,n=Math.ceil(l/1.6);i<=n;i++){
    const k=i/n;
    shell.beam(at(k,0,.08),at(k,0,y+.251),.023,pad);
   }
   if(y>2.6){
    // Rubber strip and hand rail on the walkway immediately above the
    // dugout. Keep the roof plate and every logo unobstructed.
    bars(.12,y+.673,.045,rail);bars(.12,y+.467,.024,rail);
    for(let i=0;i<=14;i++)shell.beam(at(i/14,.12,y),at(i/14,.12,y+.686),.035,rail);
   }
   for(let i=0;i<rows;i++){
    const height=y+i*rise,lo=width*i,hi=width*(i+1);
    shell.quad(at(0,lo,height),at(1,lo,height),at(1,hi,height),at(0,hi,height),tread);
    if(i+1<rows)face(hi,height,height+rise,concrete);
    // An aisle on either side, plus a centre aisle in longer sections.
    const cols=Math.floor((l-1.48)/.582);
    for(let j=0;j<cols;j++){
     if(cols>32&&Math.abs(j-cols/2)<1.5)continue;
     const [x,y,z]=at((.74+(j+.5)*(l-1.48)/cols)/l,lo+.49,height+.158);
     frame.position.set(x,y,z);
     frame.rotation.y=Math.atan2(-x,19-z);
     frame.updateMatrix();seats.push(frame.matrix.clone());
    }
   }
   face(rows*width,0,h-rise,wall);bars(rows*width,h-rise,.104,wall);
  }
  section([-.2,21.84],[4.5,17.29],4,1.07);
  section([4.5,17.29],[11.77,12.32],6,1.07);
  section([11.69,13.36],[30.34,13.36],6,3.035,.31);
  section([30.31,10.69],[36.7,10.69],10,1.144);
  section([36.7,10.69],[49.2,11.22],7,1.144);
  section([49.2,11.22],[62,13.63],3,1.144);
  // Vault on the ends of the player tunnel, shaded bench trim and the
  // blue padded corners immediately next to the on-deck circle.
  for(const u of [11.67,30.33]){
   shell.quad(xyz(u,8.36,0),xyz(u,13.44,0),xyz(u,13.44,2.71),xyz(u,8.36,2.71),pad,wall);
   shell.beam(xyz(u,8.36,1.16),xyz(u,13.44,1.16),.044,'#7ea7ad');
   shell.beam(xyz(u,8.36,2.645),xyz(u,13.44,2.645),.111,rail);
   for(let i=0;i<4;i++)shell.beam(xyz(u,8.36+i*1.53,.01),xyz(u,8.36+i*1.53,2.68),.06,pad);
  }
 }
 shell.build('FieldBoxes');
 const base=s.stadium.getObjectByName('Seats_T1');
 const crowd=new InstancedMesh(base.geometry,base.material,seats.length);
 crowd.name='Seats_Boxes';
 seats.forEach((m,i)=>crowd.setMatrixAt(i,m));
 s.stadium.add(crowd);
 return seats.length;
}
