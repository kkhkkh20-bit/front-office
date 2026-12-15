'use strict';
/* Run after build.sh --engine-out dist/engine.js. A deliberately wide stress
   sample, not a distribution of real players. Sum pitch branches forward
   independently of peSolve's backwards recurrence, including speed rounding
   and the geometric series of fouls with two strikes. No games are played. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const engine=fs.readFileSync(process.env.ENGINE||path.resolve(__dirname,'../dist/engine.js'),'utf8');
const {peSetup,peLimitTargets,peSolve,peReweight,pePitch,peFastballWhiff,PE,PE_SPIN,PE_VOFF,PE_VELO_CORRECTION}=
  new Function(engine+';return {peSetup,peLimitTargets,peSolve,peReweight,pePitch,peFastballWhiff,PE,PE_SPIN,PE_VOFF,PE_VELO_CORRECTION};')();
let seed=0x12141412;
const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
const ability=()=>20+Math.floor(random()*61);
const result={profiles:0,countPitchPairs:0,limited:0,reweighted:0,maxDirectError:0,maxReweightedError:0,maxMassError:0,maxVelocityBias:0};
function meanMiss(w,profile){
  let total=0;
  for(let d=-2;d<=2;d++){
    const speed=Math.min(profile.max,profile.velo+d);
    const probability=peFastballWhiff(w,speed,profile.velo,profile.max);
    assert(probability>=0&&probability<=1,'Invalid velocity-adjusted probability');
    total+=probability*(Math.abs(d)===2?1:2)/8;
  }
  result.maxVelocityBias=Math.max(result.maxVelocityBias,Math.abs(total-w));
  return total;
}
function forward(S,K,profile){
  const end=[0,0,0,0],visit=Array(12).fill(0);
  visit[0]=1;
  for(let c=0;c<12;c++){
    const alt=K.byCount?.[c],mix=alt?alt.mix:S.W[c],sum=mix.reduce((a,b)=>a+b,0);
    assert(Math.abs(sum-1)<1e-11&&mix.every(v=>v>=0),'Invalid pitch mix at count '+c);
    let ball=0,strike=0,foul=0,live=0,hbp=0;
    for(let t=0;t<S.T;t++){
      const q=alt?alt.pitches[t]:{...pePitch(S,c,t,K.dz,K.mw),h:K.h};
      assert(Object.values(q).every(n=>Number.isFinite(n)&&n>=0&&n<=1),'Probability out of range at count '+c);
      const fast=profile.pitches[t].name==='직구';
      if(!profile.pitches[t].use)assert.equal(mix[t],0,'Disabled pitch in final selection');
      const wz=fast?meanMiss(q.wz,profile):q.wz,wo=fast?meanMiss(q.wo,profile):q.wo;
      const mass=mix[t]*(1-q.h);
      ball+=mass*(1-q.z)*(1-q.so);
      strike+=mass*(q.z*(1-q.sz+q.sz*wz)+(1-q.z)*q.so*wo);
      const touch=mass*(q.z*q.sz*(1-wz)+(1-q.z)*q.so*(1-wo));
      foul+=touch*q.f;live+=touch*(1-q.f);hbp+=mix[t]*q.h;
      result.countPitchPairs++;
    }
    result.maxMassError=Math.max(result.maxMassError,Math.abs(ball+strike+foul+live+hbp-1));
    const two=c%3===2,n=visit[c]/(two?1-foul:1);
    if(c>=9)end[0]+=n*ball;else visit[c+3]+=n*ball;
    if(two)end[1]+=n*strike;else visit[c+1]+=n*(strike+foul);
    end[2]+=n*hbp;end[3]+=n*live;
  }
  assert(Math.abs(end.reduce((a,b)=>a+b,0)-1)<1e-11,'Terminal mass');
  return end;
}
let warm=null;
// Keep the original 4,096 cases and random draws. Rotate through every pitch
// as a sole option or part of a mixed staff, including a disabled fastball.
const all=Object.keys(PE.T);
for(const k of ['직구','싱커','스플리터','너클볼','너클커브'])assert(all.includes(k),k);
for(const table of [PE_SPIN,PE_VOFF,PE_VELO_CORRECTION]){
  assert.deepEqual(Object.keys(table).sort(),[...all].sort());
  assert(Object.values(table).every(Number.isFinite));
}
const legacyN=4096,extendedN=4096;
for(let i=0;i<legacyN+extendedN;i++){
  const j=i-legacyN;
  const names=j<0?['직구','슬라이더','커브','체인지업','투심','포크'].slice(0,1+i%6):
    Array.from({length:1+Math.floor(j/all.length)%7},(_,n)=>all[(j+n)%all.length]);
  const profile={velo:130+i%32,pitches:names.map(name=>({name,use:1+random()*89,value:ability()}))};
  if(j>=0&&names.length>1&&j%3===0)profile.pitches[j%names.length].use=0;
  profile.max=Math.min(161,profile.velo+i%5);
  const b={id:100+i,bt:i%2?'우':'좌',r:{con:ability(),eye:ability(),pow:ability()},sty:[]};
  const p={id:10000+i,isP:true,th:i%2?'좌':'우',r:{ctl:ability(),stf:ability(),sta:ability()},sty:[]};
  const S=peSetup(b,p,profile,i%3-1,(i%7)%3-1);
  const m=[.45,1,1.35,1.7,2.808][i%5];
  const A={
    bb:i%23 ? .015+random()*.26 : 0,
    k:i%19 ? .03+random()*.55 : 0,
    hbp:i%29 ? .004+random()*.014 : 0,
    hrA:.004+random()*.102,wall:random()*.049
  };
  A.bb*=m;
  const requested=A.bb;
  peLimitTargets(A,m);
  const {bb,k,hbp}=A;
  assert(bb+k+hbp+Math.max(A.hrA/.9,(A.hrA+A.wall)/.95)<=1+1e-12,'No room for contact at profile '+i);
  result.limited+=+(requested!==bb);
  const fit=peSolve(S,bb,k,hbp,i%4?null:warm);
  const K=fit.ok?fit:peReweight(S,bb,k,hbp);
  assert(K,'Unresolved profile '+i);
  if(fit.ok)warm=fit;else result.reweighted++;
  const end=forward(S,K,profile);
  const err=Math.max(Math.abs(end[0]-bb),Math.abs(end[1]-k),Math.abs(end[2]-hbp));
  assert(err<=(fit.ok ? .001+1e-12 : 1e-10),'Terminal error at profile '+i+' = '+err);
  const key=fit.ok?'maxDirectError':'maxReweightedError';
  result[key]=Math.max(result[key],err);
  result.profiles++;
}
assert(result.limited&&result.reweighted&&result.reweighted<result.profiles,'One solver path was never exercised');
assert(result.maxMassError<1e-11&&result.maxVelocityBias<1e-12,'Pitch mass or velocity centering');
console.log(JSON.stringify(result));
