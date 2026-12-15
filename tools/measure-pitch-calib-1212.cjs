'use strict';
/* Pitch calibration: three independent regular seasons, serially. Public/default GM actions only.
   Raw pePA events are audited against both committed ledgers. No date repair or pitch lists in the output.
   Usage: node tools/measure-pitch-calib-1212.cjs [output.json] [private-pair-dir] */
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),engineFile=process.env.ENGINE||path.join(root,'dist/engine.js'),engine=fs.readFileSync(engineFile,'utf8');
const args=process.argv.slice(2).filter(x=>x!=='--resume'&&x!=='--check');
const out=path.resolve(args[0]||path.join(root,'dist/pitch-calib.json')),checkpoint=args[1]?path.resolve(args[1]):null;
const body=String.raw`
DEMO.on=false;newGame(6);const year=G.year;fdStart();fdAdvance(false);let fd=0;while(G.fd&&!G.fd.done&&fd++<500)fdAdvance(true);if(G.fd&&!G.fd.done)throw Error('Founding draft blocked');
G.tut={done:true,step:99};G.medSet=true;autoAll(true);PITCH_ENGINE=1;
const fields=['n','swings','whiffs','outside','chases','called','zone','zswings','zwhiffs','fouls','inplay'];
const empty=()=>Object.fromEntries(fields.map(k=>[k,0])),sumRows=rows=>{const a=empty();for(const r of rows)for(const k of fields)a[k]+=r[k]||0;return a;};
const equal=(a,b,label)=>{for(const k of fields)if(a[k]!==b[k])throw Error(label+' '+k+': '+a[k]+'/'+b[k]);};
const boxKeys=['pa','ab','h','d','tr','hr','bb','hbp','so','sf'],box=Object.fromEntries([...boxKeys,'outs','pc'].map(k=>[k,0]));let current=null,games=0,actualPA=0,boxPA=0,bunts=0,autoBB=0,lastPulse=0,attempts=0,fallbacks=0,reweighted=0;const samples=[];
const solve0=peSolve;peSolve=function(S,bb,k,hbp,K0){const K=solve0.apply(this,arguments);if(current){attempts++;fallbacks+=K.ok?0:1;if(H.samples&&attempts%23===0&&samples.length<2500){const c={};for(const key of ['T','W','tz','wf','fb','zlC','szM','soM','cqC','foulC','wc2']){const v=S[key];c[key]=Array.isArray(v)?v.map(x=>Array.from(x)):ArrayBuffer.isView(v)?Array.from(v):v;}samples.push({S:c,bb,k,hbp});}}return K;};const audit=new WeakMap(),pending=new Map(),allRaw=empty();
const pa0=pePA;pePA=function(){const result=pa0.apply(this,arguments);if(current){if(arguments[4]?.byCount){reweighted++;fallbacks--;}current.pa++;for(const p of result.seq){const wh=/^헛스윙/.test(p.res),f=p.res==='파울',ip=p.res==='타격'||p.res==='번트',sw=wh||f||ip,z=p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;current.counts.n++;current.counts.swings+=sw?1:0;current.counts.whiffs+=wh?1:0;current.counts.outside+=z?0:1;current.counts.chases+=!z&&sw?1:0;current.counts.called+=p.res==='스트라이크'||p.res==='루킹 삼진'?1:0;current.counts.zone+=z?1:0;current.counts.zswings+=z&&sw?1:0;current.counts.zwhiffs+=z&&wh?1:0;current.counts.fouls+=f?1:0;current.counts.inplay+=ip?1:0;}}return result;};
/* A club can play twice on the same day. Preserve each pre-halt sample
   until the matching continuation is committed, even across a retry. */
const park0=suspPark;
suspPark=function(day,h,a,g){
 const entry=park0.apply(this,arguments);
 if(audit.has(g))pending.set(entry.id,audit.get(g));
 return entry;
};
const sim0=simGame;
simGame=function(day,h,a,ps,options){
 const previous=current,eligible=G.year===year&&day>=G.cal.open&&!ps&&!options?.farm&&!options?.sides;
 const saved=options?.resume&&(G.suspG||[]).find(e=>e.snap===options.resume),prior=saved&&pending.get(saved.id);
 if(eligible&&options?.resume&&!prior)throw Error('Missing pre-halt pitch counts');
 current=eligible?{counts:{...(prior?.counts||empty())},pa:prior?.pa||0,resumedId:saved?.id}:null;
 try{const g=sim0.apply(this,arguments);if(current)audit.set(g,current);return g;}finally{current=previous;}
};
const apply0=applyGame;applyGame=function(day,h,a,g,ps){const result=apply0.apply(this,arguments),raw=audit.get(g);if(raw){if(raw.resumedId!=null)pending.delete(raw.resumedId);const pit=sumRows(Object.values(g.pitchStats||{})),bat=sumRows(Object.values(g.batPitch||{}));equal(pit,raw.counts,'Pitcher vs raw events');equal(bat,raw.counts,'Batter vs raw events');for(const r of Object.values(g.pitchStats||{}))for(const k of ['n','swings','whiffs','outside','chases','zone'])if(Object.values(r.types).reduce((n,t)=>n+(t[k]||0),0)!==r[k])throw Error('Pitch-type conservation '+k);for(const k of fields)allRaw[k]+=raw.counts[k];games++;actualPA+=raw.pa;
for(const row of g.pbp)if(typeof row[1]==='number'){
 if(row[18]?.ibb)autoBB++;
 else if(row[18]?.bunt||row[3]==='SAC')bunts++;
}
for(const s of [g.S.h,g.S.a]){for(const x of s.box.values())if(x.pa!=null){boxPA+=x.pa||0;for(const k of boxKeys)box[k]+=x[k]||0;}for(const id of s.pitchers){const x=s.box.get(id);box.outs+=x.outs||0;box.pc+=x.pc||0;}}audit.delete(g);}return result;};
function defaults(){
 if(G.gameOver)throw Error('Career ended');if(G.autoMode!=='easy')autoAll(true);if(G.live)throw Error('Unexpected live match');G.res=null;
 if(G.iv&&!G.iv.done){let n=0;while(!G.iv.done&&n++<12)ivAnswer(0);}
 for(const e of [...(G.evs||[])])if(!e.done)evPick(e.id,evAutoIdx(e),true);
 for(const o of [...(G.offers||[])])answerOffer(o.id,false);
 if(G.draft&&!G.draft.done)advanceDraft(false);for(const c of G.comp||[])if(c.stage!=='done')compAuto(c);
 if(G.contract&&!G.contract.done&&G.day>=KD(12,10))confirmContracts();
 if(!G.unemp){const n=rosterN(G.user),up=Math.max(0,rosterN(G.user,G.day+1)-n);if(n+up>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX-up);const L=ysList(G.user).filter(p=>!(p.joinY>G.year)).sort((a,b)=>ovr(a)-ovr(b)||a.id-b.id);for(let i=0;i<L.length-YS_MAX;i++)releasePlayer(L[i].id);if(!G.mgr[G.user]){if(!G.mmarket?.length)refreshMgrMarket();if(G.mmarket[0])hireMgr(G.mmarket[0].id,2);}}
 for(let i=0;i<(G.fa?.pool?.length||0)*2+2;i++){const x=faFinalWait();if(x){const turn=x.q.turn||0;faFinalAnswer(x.p.id,'keep');const after=faFinalRecord(x.p.id);if(after&&(after.q.turn||0)===turn)faFinalAnswer(x.p.id,'drop');continue;}const ll=faLastLookWait();if(ll){faLastLookDrop(ll.p.id);continue;}break;}
 for(const j of (G.jobs||[]).filter(j=>!j.done&&!j.hid&&(j.who==null||j.who===legMeK())).sort((a,b)=>(b.terms?.sal||0)-(a.terms?.sal||0)))jobAnswer(jobRef(j),!!G.unemp,!G.unemp);
}
const started=H.now();let stalled=0,days=0;while(!G.ps){if(++days>550||G.year!==year)throw Error('Regular season did not finish');defaults();const before=G.day;advance('day');stalled=G.day===before?stalled+1:0;if(stalled>=4)throw Error('Blocked '+dstr(G.day)+' '+blocker());if(H.now()-lastPulse>30000){H.log('seed '+H.seed+' '+dstr(G.day)+' · '+games+' games');lastPulse=H.now();}}
const pitchers=G.pitchY?.[year]||{},batters=G.batPY?.[year]||{};equal(sumRows(Object.values(pitchers)),allRaw,'Season pitcher ledger');equal(sumRows(Object.values(batters)),allRaw,'Season batter ledger');
const scheduled=G.teams.reduce((n,t)=>{const r=G.sea.rec[t.id];return n+r.w+r.l+(r.t||0);},0)/2;if(games!==scheduled)throw Error('Game count '+games+'/'+scheduled);
const types={};for(const r of Object.values(pitchers))for(const [name,t] of Object.entries(r.types)){const v=types[name]??(types[name]={...empty(),velo:0,rpm:0,ab:0,h:0});for(const k in v)v[k]+=t[k]||0;}
const metricsJson=JSON.stringify({pitchers,batters});if(/"(seq|pitches|pbp)":/.test(metricsJson))throw Error('Pitch list in season ledgers');if(H.samples)H.saveSamples(JSON.stringify(samples));
if(pending.size)throw Error('Pending suspended games: '+pending.size);
const ordinaryPA=boxPA-bunts-autoBB;
return {complete:true,seed:H.seed,year,games,boxPA,actualPA,bunts,autoBB,ordinaryPA,ordinaryCoverage:actualPA/ordinaryPA,coverage:actualPA/boxPA,counts:allRaw,types,box,attempts,fallbacks,reweighted,pitchers:Object.keys(pitchers).length,batters:Object.keys(batters).length,rates:{zone:allRaw.zone/allRaw.n,swing:allRaw.swings/allRaw.n,whiff:allRaw.whiffs/allRaw.swings,chase:allRaw.chases/allRaw.outside,zswing:allRaw.zswings/allRaw.zone,zcontact:1-allRaw.zwhiffs/allRaw.zswings,avg:box.h/box.ab,ops:(box.h+box.bb+box.hbp)/(box.ab+box.bb+box.hbp+box.sf)+(box.h+box.d+2*box.tr+3*box.hr)/box.ab,k:box.so/box.pa,bb:box.bb/box.pa,pip:3*box.pc/box.outs},mainRngCalls:H.calls(),seconds:(H.now()-started)/1000,metricBytes:H.bytes(metricsJson),warnings:H.warnings};
`;
const runBody=new Function('H','Math','console',engine+body);if(process.argv.includes('--check')){console.log('PASS compiled measurement body; no simulation run');process.exit(0);}
const writeReport=()=>{for(const r of report.runs)for(const t of Object.values(r.types||{}))for(const k of ['called','zswings','zwhiffs','fouls','inplay'])delete t[k];fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');};
let report={collectorSha256:crypto.createHash('sha256').update(body).digest('hex'),baseCommit:require('node:child_process').execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),engineSha256:crypto.createHash('sha256').update(engine).digest('hex'),engineFile,label:process.env.LABEL||'after',mode:'PITCH_ENGINE=1 after the unmodified new-game world; real regular-season days; serial seeds',definitions:{coverage:'simulated PAs / all PAs',ordinaryCoverage:'simulated PAs / PAs excluding bunts and automatic walks',whiff:'whiffs / swings',chase:'outside swings / outside deliveries',zone:'in-zone deliveries / all observed deliveries; HBP is outside',contact:'in-zone contact, including fouls / in-zone swings',pip:'recorded game pitch counts / (pitcher outs / 3); includes existing fallback and bunt counts',box:'all completed first-team regular-season game boxes',storage:'only counters in season ledgers; existing broadcast storage is unchanged'},runs:[]};
if(process.argv.includes('--resume')&&fs.existsSync(out)){const saved=JSON.parse(fs.readFileSync(out,'utf8'));if(saved.engineSha256!==report.engineSha256||saved.collectorSha256!==report.collectorSha256||saved.runs.some(r=>!r.complete||![11,22,33].includes(r.seed)))throw Error('Resume input does not match this engine/collector');report=saved;}
for(const seed of [11,22,33]){
 if(report.runs.some(r=>r.seed===seed)){console.log('REUSE completed seed '+seed);continue;}
 let state=seed|0,calls=0;const math=Object.create(Math);math.random=()=>{calls++;state=state+0x6D2B79F5|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
 const warnings=[],H={seed,samples:!!checkpoint,now:()=>performance.now(),calls:()=>calls,bytes:s=>Buffer.byteLength(s),warnings,log:s=>console.log(s),saveSamples:j=>{fs.mkdirSync(checkpoint,{recursive:true});fs.writeFileSync(path.join(checkpoint,'seed-'+seed+'-pairs.json.gz'),zlib.gzipSync(j));}};
 const con={...console,error:(...a)=>warnings.push(a.map(x=>x?.stack||String(x)).join(' ').slice(0,800))};
 const run=runBody(H,math,con);report.runs.push(run);writeReport();console.log('DONE '+seed+' '+run.games+' games '+JSON.stringify(run.rates));
}
writeReport();console.log('PASS 3 seasons, raw events / both roles / pitch types conserved -> '+out);
