/* Forensic replay of the 327192ab Futures RNG failure; does not modify game sources or existing assertions.
   Build first, then: FUTURES_RNG_OUT=artifacts/futures-rng node tools/audit-futures-rng-1122.cjs
   Requires the b589c66f ancestor for the unchanged historical engine control. */
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.FUTURES_RNG_OUT||path.join(root,'artifacts/futures-rng-1122'));fs.mkdirSync(out,{recursive:true});const originalRandom=Math.random,summaries=[];
const logic=fs.readFileSync(path.join(root,'tools/check-logic.js'),'utf8');const helpers=logic.slice(logic.indexOf('let fr893World=null;'),logic.indexOf('function fr893Course'));
const variants=process.argv.length>2?process.argv.slice(2):['current','old-hook','old-arm','old-both','baseline'];for(const variant of variants){
 let engine=fs.readFileSync(path.join(root,'dist/engine.js'),'utf8');
 if(variant==='old-hook')engine=engine.replace('const ra=WORLD_BUILD>0?x.er:(x.r||0), hook=','const ra=x.er, hook=');
 if(variant==='old-arm'||variant==='old-both'){
  const old=cp.execFileSync('git',['show','b589c66f:src/engine/matches/06_game.js'],{encoding:'utf8'});const start='  /* 혹사 금지';let a=engine.indexOf(start),b=engine.indexOf('  function needChange',a);let x=old.indexOf(start),y=old.indexOf('  function needChange',x);engine=engine.slice(0,a)+old.slice(x,y)+engine.slice(b);engine=engine.replaceAll('overLimit(fs)','(fs.box.get(fs.cur.id).pc>lim(fs)+armM(fs))');
 }
 if(variant==='old-both')engine=engine.replace('const ra=WORLD_BUILD>0?x.er:(x.r||0), hook=','const ra=x.er, hook=');
 if(variant==='baseline'){const html=cp.execFileSync('git',['show','b589c66f:index.html'],{cwd:root,encoding:'utf8',maxBuffer:128*1024*1024});engine=html.split('<script id="engine">\n')[1].split('</script>')[0];}
 let state=11,calls=0,active=false;const draws=[],events=[];globalThis.__seed=v=>{state=v;calls=0;active=v===893009;};globalThis.__rngState=()=>state;globalThis.__audit=(kind,data)=>{if(active)events.push({kind,draw:calls,...data});};
 Math.random=()=>{calls++;state|=0;state=state+0x6D2B79F5|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;const value=((t^t>>>14)>>>0)/4294967296;if(active)draws.push({n:calls,value,stack:new Error().stack.split('\n').slice(2,8).map(x=>x.trim().replace(/ \(.*/,''))});return value;};
 // Observe without adding/removing any game draw; raw hash is checked against the original failing run.
 engine=engine.replace('function needChange(fs){ const x=fs.box.get(fs.cur.id); const mm=mgrOf(fs.tid);',"function needChange(fs){ const x=fs.box.get(fs.cur.id); const mm=mgrOf(fs.tid); __audit('needChange',{tid:fs.tid,id:fs.cur.id,sp:fs.curIsSP,farm:fs.farm,box:{...x},limit:lim(fs),worldBuild:WORLD_BUILD,arm:armDirOn(fs.tid),mgr:{arm:mm.arm,pen:mm.pen,interim:mm.interim}});");
 engine=engine.replace(/function bringIn\(fs,inn,lead,half,nr(?:,fire)?\)\{/g,m=>m+"__audit('bringIn',{tid:fs.tid,id:fs.cur.id,sp:fs.curIsSP,inn,half,box:{...fs.box.get(fs.cur.id)}});");
 const code=engine+'\n'+helpers+String.raw`
 const ctx=fr893Fresh();const before=JSON.stringify(G),side0=flSide,game0=simGame;let rawGame;
 flSide=function(...args){const s=side0(...args);__audit('side',{tid:s?.tid,sp:s?.sp?.id,order:s?.order.map(p=>p.id),pen:s?.pen.map(p=>p.id),nextRot:s?.nextRot});return s;};
 simGame=function(...args){rawGame=game0(...args);return rawGame;};
 flPairsR=()=>[[ctx.h,ctx.a]];__seed(893009);const n=flPlayDay(ctx.d),b=G.fl.games[0];
 const v={score:[b.hs,b.as,b.inn,b.w,b.l,b.sv],box:b.box,rot:G.fl.rot};return {ctx,before:JSON.parse(before),n,hash:fr893Hash(v),rng:__rngState(),v,pbp:rawGame.pbp,events:rawGame.ev,sideSummary:Object.fromEntries(['h','a'].map(k=>[k,{sp:rawGame.S[k].sp.id,pitchers:rawGame.S[k].pitchers,box:[...rawGame.S[k].box],farm:rawGame.S[k].farm}]))};`;
 const result=new Function(code)();result.draws=draws;result.decisions=events;fs.writeFileSync(path.join(out,variant+'.json'),JSON.stringify(result,null,2));const summary={variant,node:process.version,hash:result.hash,rng:result.rng,draws:draws.length,beforeSha:crypto.createHash('sha256').update(JSON.stringify(result.before)).digest('hex'),score:result.v.score,pitchers:Object.fromEntries(Object.entries(result.sideSummary).map(([k,v])=>[k,v.pitchers]))};summaries.push(summary);console.log(JSON.stringify(summary));const legacy=['old-hook','old-both','baseline'].includes(variant);assert.equal(summary.hash,legacy?1329720789:2710920388,'forensic replay hash: '+variant);assert.equal(summary.rng,legacy?191801894:1286378543,'forensic replay RNG state: '+variant);assert.equal(summary.draws,legacy?1121:934,'forensic replay draw count: '+variant);
}

Math.random=originalRandom;assert.ok(summaries.every(r=>r.beforeSha===summaries[0].beforeSha),"all five controls must start from the same complete fixture");fs.writeFileSync(path.join(out,"summary.json"),JSON.stringify(summaries,null,2));
if(variants.includes('current')&&variants.includes('old-hook')){
  const current=JSON.parse(fs.readFileSync(path.join(out,'current.json'))),legacy=JSON.parse(fs.readFileSync(path.join(out,'old-hook.json')));
  const firstCall=current.draws.findIndex((r,i)=>JSON.stringify(r.stack)!==JSON.stringify(legacy.draws[i]?.stack));
  assert.equal(firstCall,472,'first 472 main draws must have identical call paths');
  assert.ok(current.draws.every((r,i)=>r.value===legacy.draws[i].value),'same main generator, without inserted/reseeded random values');
  assert.ok(current.draws[firstCall].stack.includes('at bringIn')&&legacy.draws[firstCall].stack.includes('at gauss'),'draw473 changes from next PA to relief choice');
  const field=current.decisions.find(r=>r.kind==='needChange'&&r.draw===472&&r.id===356);
  assert.ok(field&&field.box.pc===53&&field.box.r===4&&field.box.er===2&&field.box.outs===6&&field.limit===60&&!field.arm&&field.worldBuild===0,'the exact 4RA/2ER runtime boundary must explain the hook');
  assert.ok(current.pbp[27][1]==='PC'&&current.pbp[27][2]===359&&legacy.pbp[27][2]===356,'third inning changes356 to359 only under the approved run hook');
  const transition={firstDifferentDraw:firstCall+1,commonDecision:field,currentCall:current.draws[firstCall],legacyCall:legacy.draws[firstCall],currentFirstChangedPbp:current.pbp[27],legacyFirstChangedPbp:legacy.pbp[27],conclusion:'Identical inputs; approved #277 real-runs hook changes the third-inning pitcher and later game draws. #356 is not causal.'};
  fs.writeFileSync(path.join(out,'transition.json'),JSON.stringify(transition,null,2));
}
