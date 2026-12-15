'use strict';
// Compare the same deep drives with and without location and hitter bias.
// The park, outcome class, flight seed, batter, pitcher and fielders stay fixed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const engine=fs.readFileSync(process.env.ENGINE||path.resolve(__dirname,'../dist/engine.js'),'utf8');
const scenario=String.raw`
DEMO.on=false;
withRng(903001,()=>{
  buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);
  G.day=G.cal.open+3;G.entryY=G.year;
  for(const t of G.teams)setEntry(t.id);
});
playStyleFill(true);
const teams=withRng(903010,()=>G.teams.filter(t=>!t.indie).map(t=>gameSide(t.id,G.day,false)));
const pick=list=>list[Math.floor(R()*list.length)];
const schedule=withRng(903011,()=>Array.from({length:160000},(_,i)=>{
  const f=pick(teams),a=pick(teams.filter(s=>s!==f));
  return {b:pick(a.order),p:pick([f.sp,...f.pen]),f,load:(R()-.3)*5,seed:rngHash('1214-of',i)};
}));
BPH=1;CLUTCH=0;PSG=0;GP_AP=null;
let atBat,flight,drives=0;
const output={pa:schedule.length,hr:{},wall:{}};
const record=(kind,launch)=>(L,fs,seed,prior,offset)=>{
  const r=launch(L,fs,seed,prior,offset);
  if(prior)return r;
  const {b,p}=atBat,pitch=PE_SEQ.at(-1),sign=L.side==='R'?-1:1;
  assert.equal(pitch.res,'타격');
  assert.equal(L.side,bipSide(b,p));
  assert.equal(offset,bpDriveOffset(b,L.side,pitch));
  const old=launch(L,fs,seed,false,0);
  assert.equal(old.la,r.la);
  assert.equal(r.pos,bpOFFor(fs,r.a));
  for(const q of [old,r]){
    const d=Math.hypot(q.lx,q.ly),fence=fenceAt(bpDim(),q.a);
    assert.ok(Math.abs(q.a)<=44&&dist2(xyA(d,q.a),[q.lx,q.ly])<1e-6);
    if(kind==='wall')assert.equal(q.ct,BCT.OFFWALL);
    else assert.ok([BCT.HR,BCT.ROBBED].includes(q.ct));
    assert.ok(q.ct===BCT.HR?d>=fence:Math.abs(d-(fence-.5))<1e-6);
  }
  const inside=(pitch.x-.5)*sign,style=batterSprayPreference(pullOf(b));
  const keys=['all',L.side,inside>1/6?'in':inside< -1/6?'out':'middle',style>0?'pull':style<0?'oppo':'neutral'];
  for(const key of keys){
    const row=output[kind][key]??={n:0,before:0,after:0,oldRobbed:0,robbed:0};
    row.n++;
    row.before+=+(sign*Math.round(old.a)>15);
    row.after+=+(sign*Math.round(r.a)>15);
    row.oldRobbed+=+(old.ct===BCT.ROBBED);
    row.robbed+=+(r.ct===BCT.ROBBED);
  }
  assert.equal(flight,null);
  flight=r;
  return r;
};
bpHRBall=record('hr',bpHRBall);
bpWallBall=record('wall',bpWallBall);
for(const x of schedule){
  atBat=x;flight=null;
  const {b,p,f,load,seed}=x;
  PARK=f.tid;f.cur=p;PE_SEQ=null;
  const result=withRng(seed,()=>outcome(b,p,f.defv,load,f,0,{}));
  assert.ok(PE_SEQ?.length);
  if(flight){
    drives++;
    assert.equal(LBIP.k,flight);
    assert.equal(LBIP.ph[2],Math.round(flight.a));
    assert.equal(result,flight.ct===BCT.ROBBED?'OUT':flight.ct===BCT.HR?'HR':'2B');
  }else assert.ok(result!=='HR'&&!LBIP?.wall);
}
assert.equal(drives,output.hr.all.n+output.wall.all.n);
for(const rows of [output.hr,output.wall]){
  for(const keys of [['R','L'],['in','middle','out'],['pull','neutral','oppo']]){
    for(const k in rows.all)assert.equal(keys.reduce((n,key)=>n+rows[key][k],0),rows.all[k]);
  }
  const gain=k=>(rows[k].after-rows[k].before)/rows[k].n;
  assert.ok(gain('in')>0&&gain('out')<0);
  assert.ok(gain('pull')>0&&gain('oppo')<0);
}
return output;`;
console.log(JSON.stringify(new Function('assert',engine+'\n{\n'+scenario+'\n}')(assert)));
