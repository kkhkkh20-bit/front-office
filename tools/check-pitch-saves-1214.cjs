'use strict';
/* Read back measure-longrun-1212.cjs --checkpoints files in a fresh engine.
   node tools/check-pitch-saves-1214.cjs dist/pitch-first.json dist/saves-first [otherDir ...]
   Additional directories contain the same seasons run with other observers
   or no observer. Files are compared before populating any runtime caches. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const assert=require('node:assert/strict');
const [file,dir,...others]=process.argv.slice(2);
if(!file||!dir)throw Error('Expected an audit report and at least one checkpoint directory');
const report=JSON.parse(fs.readFileSync(file,'utf8'));
const engine=fs.readFileSync(path.join(__dirname,'../dist/engine.js'),'utf8');
const observer=fs.readFileSync(path.join(__dirname,'lib/pitch-audit-1214.js'),'utf8');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
assert.ok(report.complete,'Incomplete run');
assert.equal(report.engineSha256,hash(engine+'\n'+observer),'Build or pitch observer changed');
const load=new Function(engine+`
return world=>{
  let calls=0;
  G=world;worldReset();FO_RNG=()=>{calls++;throw Error('Reading percentiles consumed RNG');};
  return {calls:()=>calls,pctPeers,pctPool,pctOf,pctVals,bxPool,leaguePercentile,pitchStatValue,pitchStatPercentile,pitchTypeValue,pitchTypePercentile,
    seasonTotal,lgBat,wrcPlus,tendency:p=>batterSprayPreference(pullOf(p))};
};`)();
function read(folder,name){
  const raw=zlib.gunzipSync(fs.readFileSync(path.join(folder,name))).toString();
  const save=JSON.parse(raw);
  assert.ok(Number.isFinite(save.amBootMs),'Missing startup time');
  const normal=JSON.stringify({...save,amBootMs:0});
  // Verify the original JSON byte sequence differs only in startup time.
  assert.equal(raw.replace(/"amBootMs":\d+/,'"amBootMs":0')===normal,true,'Unexpected save format');
  return {save,sha256:hash(normal),size:Buffer.byteLength(normal)};
}
// Compare by sorting peers from worst to best, then taking the midpoint of
// each tie. Include the subject, and leave ranks blank below 15 observations.
function ranks(values,direction){
  const result=new Map(),a=values.filter(Number.isFinite).sort((x,y)=>direction*(x-y));
  if(a.length>=15)for(let i=0,j;i<a.length;i=j){
    j=i+1;
    while(j<a.length&&a[j]===a[i])j++;
    result.set(a[i],Math.round((i+j)/2/a.length*100));
  }
  return v=>result.get(v)??null;
}
const ratio=(n,d,min)=>Number.isFinite(n)&&Number.isFinite(d)&&d>=min?n/d:null;
// Only point records in surviving player profiles are visible on the spray
// chart. The 250-ball window is smaller than the season ledger. Exclude HR
// and infielders when diagnosing balls between outfielders. These symmetric
// bands are a geometry check; the game does not score a new type of hit.
function checkSprays(save,y,api){
  const r={profiles:0,points:0,hits:0,hr:0,ofHits:0,left:0,right:0,xb:0,xbLeft:0,xbRight:0,
    highVolume:0,bothGaps:0,oldHits:0,lineHits:0,oppo11HR:0,foulOuts:0};
  // The field and the batter use different coordinate systems. A switch
  // hitter's saved dots have no pitcher hand. Exclude those from the
  // batter-relative comparison instead of inferring a batting side.
  const tendencies=Array.from({length:3},()=>({profiles:0,pull:0,middle:0,opposite:0}));
  const angles=Array(91).fill(0),ofAngles=Array(91).fill(0);
  // The initial fielder and the bearing are different observations.
  // A center fielder can retrieve balls on either side of the gap.
  const outfield=Object.fromEntries(['1B','2B','3B'].map(o=>[o,
    {LF:0,CF:0,RF:0,alley:0,line:0,byAngle:Array(9).fill(0)}]));
  for(const p of Object.values(save.players)){
    const old=[p.spr,p.sprP].find(s=>s?.y===y-1);
    if(old?.points)r.oldHits+=old.points.filter(pt=>pt.length===2&&pt[1]!=='OUT').length;
    const s=[p.spr,p.sprP].find(v=>v?.y===y);
    if(!s?.points)continue;
    const tally={},n=Object.values(s.z).reduce((a,t)=>a+t[0],0);
    assert.equal(s.points.length,Math.min(n,250),'spray window');
    r.profiles++;
    let count=0,l=0,h=0;
    const hand=p.bt==='우'?-1:p.bt==='좌'?1:0;
    const group=hand&&s.points.filter(pt=>pt[1]!=='HR'&&Math.abs(pt[2])<=45).length>=150?tendencies[api.tendency(p)+1]:null;
    if(group)group.profiles++;
    for(const [pos,o,a,d] of s.points){
      assert.ok(['OUT','1B','2B','3B','HR'].includes(o),'non-batted result plotted');
      const foul=Math.abs(a)>45;
      assert.ok(Number.isInteger(a)&&(!foul||o==='OUT'&&Math.abs(a)<=180&&d>0&&d<100),'invalid spray angle');
      assert.ok(Number.isInteger(d)&&d>=0&&(o==='HR'?d>=100:d<=100),'invalid spray depth');
      if(foul)r.foulOuts++;
      else if(o!=='HR'){
        if(group){
          const relative=hand*a;
          group[relative>15?'pull':relative< -15?'opposite':'middle']++;
        }
        angles[a+45]++;
      }
      const t=tally[pos]??(tally[pos]=[0,0,0,0]);
      r.points++;t[0]++;
      if(o==='OUT')continue;
      r.hits++;count++;t[1]++;
      if(o!=='1B')t[2]++;
      if(o==='HR'){
        r.hr++;t[3]++;
        if(p.bt==='우'&&a===11||p.bt==='좌'&&a===-11)r.oppo11HR++;
        continue;
      }
      if(Math.abs(a)>=42)r.lineHits++;
      if(!['LF','CF','RF'].includes(pos))continue;
      r.ofHits++;
      ofAngles[a+45]++;
      const left=a>=-24&&a<=-12,right=a>=12&&a<=24;
      l+=+left;h+=+right;
      const sample=outfield[o];
      sample[pos]++;
      sample.alley+=+(left||right);
      sample.line+=+(Math.abs(a)>=42);
      sample.byAngle[Math.min(8,Math.floor(Math.abs(a)/5))]++;
      if(o==='2B'||o==='3B'){r.xb++;r.xbLeft+=+left;r.xbRight+=+right;}
    }
    for(const [pos,t] of Object.entries(tally)){
      assert.ok(t.every((v,i)=>v<=s.z[pos][i]),'more spray points than season totals');
      if(n<=250)assert.deepEqual(t,s.z[pos],'point result vs season zone');
    }
    r.left+=l;r.right+=h;
    if(count>=75){r.highVolume++;if(l&&h)r.bothGaps++;}
  }
  assert.ok(r.xb>0&&r.xbLeft>0&&r.xbRight>0,'missing gap extra-base hits');
  const sum=ns=>ns.reduce((n,x)=>n+x,0);
  assert.equal(sum(angles),r.points-r.hr-r.foulOuts);
  assert.equal(sum(ofAngles),r.ofHits);
  assert.equal(sum(ofAngles.slice(45-24,45-12+1)),r.left);
  assert.equal(sum(ofAngles.slice(45+12,45+24+1)),r.right);
  for(const s of Object.values(outfield))assert.equal(sum(s.byAngle),s.LF+s.CF+s.RF);
  assert.equal(sum(Object.values(outfield).map(s=>s.LF+s.CF+s.RF)),r.ofHits);
  assert.equal(outfield['2B'].alley+outfield['3B'].alley,r.xbLeft+r.xbRight);
  return {spray:r,tendencies,angles,ofAngles,outfield};
}
// Cross-check the Futures audit against the schedule and the final table.
// A roster shortage is recorded as a skip before the first plate appearance.
// A thrown error, a missing game or a duplicate result must still fail.
function checkFutures(save,y,farm){
  const f=save.fl,played=new Map(),skipped=[];
  assert.equal(f.y,y);
  assert.deepEqual(save.flErr||[],[],'Futures or representative game error');
  const standings=Object.fromEntries(Object.keys(f.rec).map(t=>[t,{w:0,l:0,d:0,rs:0,ra:0}]));
  for(const [day,r] of Object.entries(f.byDay)){
    assert.ok(f.playedDays[day],'Unfinished Futures day '+day);
    assert.equal(Object.keys(r.done).length,r.P.length);
    for(const [h,a] of r.P){
      const pair=h+':'+a,key=day+'/'+pair;
      if(r.done[pair]==='skip'){
        assert.ok(save.flSkip?.[h]||save.flSkip?.[a],'Skip without a recorded shortage');
        skipped.push({day:+day,h,a});
      }else{
        assert.equal(r.done[pair],'played',key);
        assert.ok(!played.has(key),'Duplicate fixture '+key);
        played.set(key,r.r);
      }
    }
  }
  const score=(t,rs,ra)=>{
    const row=standings[t];
    row[rs>ra?'w':rs<ra?'l':'d']++;
    row.rs+=rs;row.ra+=ra;
  };
  let runs=0;
  for(const {d,h,a,r,hs,as} of f.games){
    const key=d+'/'+h+':'+a;
    assert.equal(played.get(key),r,'Unscheduled Futures game '+key);
    assert.ok(played.delete(key),'Duplicate Futures score '+key);
    score(h,hs,as);score(a,as,hs);runs+=hs+as;
  }
  assert.equal(played.size,0,'Missing Futures result');
  assert.deepEqual(standings,f.rec,'Futures standings');
  assert.equal(f.games.length,farm.games,'Futures games observed');
  assert.equal(runs,farm.box.r,'Futures runs allowed');
  return {games:f.games.length,skipped,runs};
}
// Match the original one-season balance scenario (446 PA / 144 IP). Verify
// the actual league inputs from game totals before comparing the rankings.
function leaders(save,y,regular,api){
  const den=h=>h.ab+h.bb+h.hbp+h.sf;
  const value=h=>(.69*h.bb+.72*h.hbp+.89*(h.h-h.d-h.tr-h.hr)+1.27*h.d+1.62*h.tr+2.10*h.hr)/den(h);
  const b=regular.box,w=value(b),scale=Math.max(.8,w/Math.max(.2,(b.h+b.bb+b.hbp)/den(b)));
  const runs=b.r/regular.pa,lg=api.lgBat(y,'1군');
  assert.equal(lg.pa,regular.pa,'League plate appearances');
  assert.equal(lg.woba,w,'League wOBA');
  assert.equal(lg.scale,scale,'League wOBA scale');
  assert.equal(lg.rpa,runs,'Runs per plate appearance');
  const batting=[],pitching=[];
  for(const p of Object.values(save.players)){
    const h=api.seasonTotal(p,y,'1군');
    if(!h)continue;
    if(p.isP&&h.outs>=432)pitching.push(27*h.er/h.outs);
    if(!p.isP&&h.pa>=446){
      const observed=api.wrcPlus(h,y);
      const stats={bb:0,hbp:0,sf:0,h:0,d:0,tr:0,hr:0,...h};
      const expected=Math.round(100*((value(stats)-w)/scale+runs)/runs);
      assert.equal(observed,expected,'Qualified hitter wRC+');
      batting.push(observed);
    }
  }
  batting.sort((a,b)=>b-a);pitching.sort((a,b)=>a-b);
  assert.ok(batting.length>=30&&pitching.length>=5,'Incomplete standings');
  return {hitters:batting.length,pitchers:pitching.length,
    wrcPlus:[batting[0],batting[4],batting[9],batting[19],batting[29],batting.at(-3)],
    era:[pitching[0],pitching[4]]};
}
function check(save,y,regular){
  const api=load(save),bat=save.batPY[y],pit=save.pitchY[y],arms=Object.values(pit);
  const totals={batterPeers:0,pitcherPeers:0,otherRole:0,archived:0,ranked:0,belowMinimum:0};
  const sum=(rows,k)=>rows.reduce((s,r)=>s+(r[k]||0),0);
  for(const records of [Object.values(bat),arms]){
    for(const k of ['n','swings','whiffs','called','chases','outside','zone','zswings','zwhiffs','fouls','inplay','foulOuts']){
      assert.equal(sum(records,k),regular[k],'Lost '+k+' on reload');
    }
    assert.ok(records.every(r=>r.foulOuts>=0&&r.foulOuts<=r.inplay),'Invalid foul catch counter');
  }
  // Qualify both sides from the stored club stints, independently of pctPeers.
  const expected=[new Set(),new Set()],contact=[[],[]],chances=[];
  function add(id,side,arm,archive,second){
    const rows=(side||[]).filter(h=>h.y===y&&!h.y2&&h.src!=='import'&&(archive||h.lvl==='1군'));
    const lines=rows.map(row=>row[arm?'qp':'qb']).filter(Boolean);
    const n=sum(lines,0);
    if(n>=40)contact[+arm].push([n,sum(lines,1),Math.max(...lines.map(a=>a[2])),sum(lines,4),sum(lines,5)]);
    if(!arm){
      const ch=rows.flatMap(r=>Object.values(r.dz||{})).reduce((s,d)=>s+d.slice(0,12).reduce((a,v)=>a+(v||0),0),0);
      if(ch>=40)chances.push(ch);
    }
    if(sum(rows,arm?'outs':'pa')<(arm?60:50))return;
    expected[+arm].add(String(id));
    totals.archived+=+archive;totals.otherRole+=+second;
  }
  for(const p of Object.values(save.players))if(!p.fdPool){
    add(p.id,p.hist,!!p.isP,false,false);
    if(p.tw)add(p.id,p.tw.hist,!p.isP,false,true);
  }
  const archiveLines=p=>[...(p.rows||[]),...(p.preStats||[]).filter(r=>r?.lvl==='1군'&&!r.pre)];
  for(const [id,p] of Object.entries(save.arch||{}))if(!save.players[id]&&p){
    add(id,archiveLines(p),!!p.isP,true,false);
    if(p.tw&&!!p.tw.isP!==!!p.isP)add(id,archiveLines(p.tw),!!p.tw.isP,true,true);
  }
  for(const arm of [true,false]){
    const peers=api.pctPeers(arm,y);
    assert.deepEqual(peers.map(([p])=>String(p.id)).sort(),[...expected[+arm]].sort(),'Missing or duplicate eligible peer');
    assert.equal(api.pctPool(arm,y).length,peers.length);
  }
  totals.batterPeers=expected[0].size;totals.pitcherPeers=expected[1].size;
  const pool=api.bxPool(y);
  assert.deepEqual(pool.D.map(t=>t.ch).sort(),chances.sort(),'Fielding peers');
  totals.fieldingPeers=chances.length;totals.contactPeers=contact.map(rows=>rows.length);
  const compare=(key,v,actual,rank,seen)=>{
    assert.equal(actual,v,'Saved ratio '+key);
    assert.equal(seen,rank(v),'Saved percentile '+key);
    if(seen==null)totals.belowMinimum++;else totals.ranked++;
  };
  for(const arm of [false,true]){
    const rows=arm?pool.P:pool.B;
    const observed=rows.map(t=>[t.n,Math.round(t.ev*t.n),t.evM,Math.round(t.hh*t.n),Math.round(t.brl*t.n)]);
    assert.deepEqual(observed.sort(),contact[+arm].sort(),'Contact peers and contact totals');
    for(const [i,key] of [[1,'ev'],[2,'evM'],[3,'hh'],[4,'brl']]){
      const dir=arm?-1:1,values=contact[+arm].map(x=>i===2?x[i]:x[i]/x[0]).sort((a,b)=>a-b),rank=ranks(values,dir);
      const measured=rows.map(row=>row[key]).sort((a,b)=>a-b);
      measured.forEach((v,j)=>compare(key,values[j],v,rank,api.leaguePercentile(measured,v,dir)));
    }
  }
  const hitters=api.pctPeers(false,y).map(([p,h])=>({p,r:bat[p.id],v:api.pctVals(p,h)}));
  const discipline={whiffR:r=>ratio(r.whiffs,r.swings,50),chaseR:r=>ratio(r.chases,r.outside,100),
    zc:r=>ratio(r.zswings-r.zwhiffs,r.zswings,50)};
  for(const [key,formula] of Object.entries(discipline)){
    const values=hitters.map(({r})=>{const v=r&&formula(r);return v==null?null:v*100;});
    const rank=ranks(values,key==='zc'?1:-1);
    hitters.forEach(({p,v},i)=>compare(key,values[i],v[key],rank,api.pctOf(p,key,v[key],y)));
  }
  const overall={whiff:r=>ratio(r.whiffs,r.swings,100),chase:r=>ratio(r.chases,r.outside,100),csw:r=>ratio(r.whiffs+r.called,r.n,200)};
  const summary={velo:t=>ratio(t.velo,t.n,50),rpm:t=>ratio(t.rpm,t.n-(t.noSpin||0),50),avg:t=>ratio(t.h,t.ab,30)};
  const types={usage:(t,r)=>ratio(t.n,r.n,200),velo:summary.velo,whiff:t=>ratio(t.whiffs,t.swings,40),
    chase:t=>ratio(t.chases,t.outside,60),zone:t=>ratio(t.zone,t.zone+t.outside,100)};
  const names=new Set(arms.flatMap(p=>Object.keys(p.types)));
  function field(formulas,name,typeMetric){
    for(const [key,formula] of Object.entries(formulas)){
      const rows=arms.filter(r=>!name||r.types[name]);
      const values=rows.map(r=>formula(name?r.types[name]:r,r)),rank=ranks(values,key==='avg'?-1:1);
      rows.forEach((r,i)=>{
        const v=typeMetric?api.pitchTypeValue(r,name,key):api.pitchStatValue(name?r.types[name]:r,key);
        const seen=typeMetric?api.pitchTypePercentile(arms,name,key,v):api.pitchStatPercentile(arms,key,v,name);
        compare((name||'pitcher')+'/'+key,values[i],v,rank,seen);
      });
    }
  }
  field(overall);
  for(const name of names){field(summary,name,false);field(types,name,true);}
  for(const lvl of ['1군','퓨처스'])assert.equal(save.bxLg?.[y]?.[lvl]?.hardMin,153,'95 mph season threshold '+lvl);
  assert.equal(regular.hard,regular.hard95,'Strong contact vs 95 mph');
  const chart=checkSprays(save,y,api);
  assert.ok(chart.spray.foulOuts>0&&chart.spray.foulOuts<=regular.foulOuts,'Foul outs in rolling spray sample');
  const qualified=leaders(save,y,regular,api);
  assert.equal(api.calls(),0);
  return {...totals,...chart,leaders:qualified};
}
const results=[];
for(const r of report.runs)for(const row of r.rows){
  const name='seed-'+r.seed+'-'+row.year+'.json.gz';
  const {save,sha256,size}=read(dir,name);
  for(const folder of others)assert.equal(read(folder,name).sha256,sha256,'Different save '+name);
  const futures=checkFutures(save,row.year,row.extension.farm);
  const totals=check(save,row.year,row.extension.regular);
  results.push({seed:r.seed,year:row.year,sha256,size,futures,...totals});
}
assert.equal(results.length,report.seeds.length*report.seasons);
console.log(JSON.stringify(results));
