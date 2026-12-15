'use strict';
/* Exact expected pitch events for observed batter/pitcher setups. No RNG or world simulation.
   Inputs are optional private pair samples from measure-pitch-calib-1212.cjs.
   ENGINE=/path/main.js SET='[{"z":1.04,"o":1.2,"wz":1,"wo":1,"f":0}]' node ... <pairs.json.gz> */
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path');
let engine=fs.readFileSync(process.env.ENGINE||path.resolve(__dirname,'../dist/engine.js'),'utf8');
if(!engine.includes('S.wc?.[c%3]'))engine=engine.replace('S.wf[t]*(em??Math.exp(mw))','S.wf[t]*(em??Math.exp(mw))*(S.wc?.[c%3]??1)').replaceAll('m=S.wf[t]*em,','m=S.wf[t]*em*(S.wc?.[c%3]??1),');
/* Candidates specify absolute factors on PE, so disable the bundled calibration.
   z2 and o2 can override those factors at two strikes. */
const api=new Function(engine+';PITCH_ENGINE=0;return {PE,peCompile,peSolve,peStep,pePitch};')();
const data=JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[2]))).slice(0,+(process.env.N||2000));
const old={wz:api.PE.wz,wo:api.PE.wo,sz:[...api.PE.sz],so:[...api.PE.so],foul:[...api.PE.foul]};
const candidates=process.env.SET?JSON.parse(process.env.SET):[
 {z:1,o:1,wz:1,wo:1,f:0},
 ...[1,1.025,1.05,1.075].flatMap(z=>[1.15,1.20,1.25].map(o=>({z,o,wz:1,wo:1,f:0})))
];
for(const set of candidates){
 api.PE.wz=old.wz*(set.wz??1);api.PE.wo=old.wo*(set.wo??1);
 api.PE.sz=old.sz.map((x,i)=>x*((i%3===2?set.z2:null)??set.z??1));api.PE.so=old.so.map((x,i)=>x*((i%3===2?set.o2:null)??set.o??1));api.PE.foul=old.foul.map(x=>x+(set.f??0));
 const a={n:0,zone:0,sw:0,zsw:0,zwh:0,chase:0,wh:0,foul:0,bb:0,k:0,failed:0,err:0};
 for(const pair of data){const S={...pair.S};S.W0=S.W;api.peCompile(S);if(set.wc)S.wc=set.wc.map((x,i)=>x*(i===2?S.wc2??1:1));const K=api.peSolve(S,pair.bb,pair.k,pair.hbp);a.failed+=K.ok?0:1;a.err=Math.max(a.err,K.err);if(!K.ok)continue;
  const vis=new Float64Array(12),g=1-K.h,q=new Float64Array(4),em=Math.exp(K.mw);vis[0]=1;
  for(let b=0;b<4;b++)for(let s=0;s<3;s++){const c=b*3+s;api.peStep(S,c,K.dz,em,q);const v=vis[c]/(1-(s===2?q[2]*g:0));
   a.n+=v;for(let t=0;t<S.T;t++){const p=api.pePitch(S,c,t,K.dz,K.mw,em),w=v*g*S.W[c][t];a.zone+=w*p.z;a.sw+=w*(p.z*p.sz+(1-p.z)*p.so);a.zsw+=w*p.z*p.sz;a.zwh+=w*p.z*p.sz*p.wz;a.chase+=w*(1-p.z)*p.so;a.wh+=w*(p.z*p.sz*p.wz+(1-p.z)*p.so*p.wo);a.foul+=w*(p.z*p.sz*(1-p.wz)+(1-p.z)*p.so*(1-p.wo))*p.f;}
   if(b<3)vis[c+3]+=v*g*q[0];else a.bb+=v*g*q[0];if(s<2)vis[c+1]+=v*g*(q[1]+q[2]);else a.k+=v*g*q[1];
  }
 }
 const p=x=>+(x*100).toFixed(3);console.log(JSON.stringify({set,n:data.length,failed:a.failed,maxErr:+a.err.toFixed(6),zone:p(a.zone/a.n),swing:p(a.sw/a.n),whiff:p(a.wh/a.sw),foul:p(a.foul/(a.sw-a.wh)),chase:p(a.chase/(a.n-a.zone)),zswing:p(a.zsw/a.zone),zcontact:p(1-a.zwh/a.zsw),ppa:+(a.n/(data.length-a.failed)).toFixed(4),bb:p(a.bb/(data.length-a.failed)),k:p(a.k/(data.length-a.failed))}));
}
