'use strict';
/* Read-only balance observation over the real daily engine. Never skip a day or repair game state.
   Run serially: node tools/measure-longrun-1212.cjs --seeds 11,22,33,44,55 --seasons 20 --out docs/claude/longrun-1212-data.json
   Build first: bash build.sh --engine-out dist/engine.js
   --winter starts after the previous championship. Count full seasons after the appointment.
   --seed-worker is internal. --checkpoints DIR keeps compressed real saves outside the committed report.
   User-team policy: autoAll(true); unavoidable GM decisions use the documented public/default actions.
   No spectator conversion, forced expansion, rating/cash edits, pitch-record suppression or RNG probes. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),zlib=require('node:zlib');
const {parseArgs}=require('node:util'),{performance}=require('node:perf_hooks');
const root=path.resolve(__dirname,'..');
const {values:opt}=parseArgs({options:{seeds:{type:'string',default:'11,22,33,44,55'},seasons:{type:'string',default:'20'},team:{type:'string',default:'6'},out:{type:'string',default:'docs/claude/longrun-1212-data.json'},engine:{type:'string',default:'dist/engine.js'},extension:{type:'string',default:''},checkpoints:{type:'string',default:''},winter:{type:'boolean'},'owner-track':{type:'boolean'},'seed-worker':{type:'string'},help:{type:'boolean'}}});
if(opt.help){console.log('node tools/measure-longrun-1212.cjs [--seeds 11,22,33,44,55] [--seasons 20] [--team 6] [--out file.json] [--checkpoints DIR] [--extension FILE] [--owner-track] [--winter]');process.exit(0);}
const seeds=opt.seeds.split(',').map(Number),seasons=Number(opt.seasons),teamId=Number(opt.team);
if(!seeds.length||new Set(seeds).size!==seeds.length||seeds.some(n=>!Number.isInteger(n)||n<0||n>0xffffffff)||!Number.isInteger(seasons)||seasons<1||!Number.isInteger(teamId))throw Error('Invalid seeds/seasons/team');
const engineFile=path.resolve(root,opt.engine),engine=fs.readFileSync(engineFile,'utf8')+(opt.extension?'\n'+fs.readFileSync(path.resolve(root,opt.extension),'utf8'):''),outFile=path.resolve(root,opt.out);
function atomic(file,obj){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(obj,null,2)+'\n');fs.renameSync(file+'.tmp',file);}
const source=String.raw`
const rows=[],seasonsByYear=new Map(),markets=new Map(),cohorts=new Map(),retired=new Map(),initialTeams=new Set(),firstYears=new Map();
let pendingBoundary=null,obsDepth=0;
let initialYear,started=H.now(),engineMs=0,gmMs=0,observedMs=0,lastBoundary=started,lastCpu=H.cpu(),days=0,unemployedDays=0;
let actions={},warningCounts={},lastHeartbeat=0,activeCount=0;
const recordAction=(k,detail)=>{actions[k]=(actions[k]||0)+1;if(H.actions.length<200)H.actions.push({day:G?.day,date:G?dstr(G.day):null,year:G?.year,kind:k,detail:String(detail||'').slice(0,180)});};
const errorLog=(...a)=>{const key=a.map(x=>x?.message||String(x)).join(' ').slice(0,300);warningCounts[key]=(warningCounts[key]||0)+1;};
const observe=fn=>{const outer=obsDepth++===0,t=H.now(),n=H.calls();try{return fn();}finally{obsDepth--;if(outer)observedMs+=H.now()-t;if(H.calls()!==n)throw Error('An observer consumed main RNG');}};
const leagueTeams=()=>G.teams, ids=()=>new Set(leagueTeams().map(t=>t.id));
const leaguePlayers=()=>{const I=ids();return Object.values(G.players).filter(p=>I.has(p.team)&&!p.prospect&&!(p.joinY>G.year)&&!p.fleft);};
const getRow=y=>{let r=seasonsByYear.get(y);if(!r){r={year:y,index:y-initialYear+1,injury:{players:new Set(),episodes:new Map(),playerDays:0,peak:0,end:0},retirements:[],boxBat:{},boxPit:{},boxGames:0};seasonsByYear.set(y,r);}return r;};
const histRows=(p,y)=> (p.hist||[]).filter(h=>h.y===y&&h.lvl==='1군'&&!h.pre&&!h.y2&&h.src!=='import');
const sumStats=L=>{const o={};for(const h of L)for(const k of ['pa','ab','h','d','tr','hr','bb','hbp','sf','so','outs','er','g'])o[k]=(o[k]||0)+(h[k]||0);return o;};
const currentCareer=p=>careerOfAll(p).war;
const cohort=()=>observe(()=>{const P=leaguePlayers().map(p=>({id:p.id,war:currentCareer(p)})).sort((a,b)=>b.war-a.war||a.id-b.id),n=Math.ceil(P.length*.05);cohorts.set(G.year,{ids:new Set(P.slice(0,n).map(p=>p.id)),population:P.length,n,cutoff:P[n-1]?.war??null});});
const finance=(r,stage)=>observe(()=>{const cap=capOf(r.year);const T=leagueTeams().map(t=>{const P=playersOf(t.id).filter(p=>!p.prospect&&!(p.joinY>r.year)&&!p.fleft);return{id:t.id,name:tname(t.id),payroll:P.reduce((n,p)=>n+(p.sal||0),0),domesticPayroll:P.filter(p=>!p.foreign).reduce((n,p)=>n+(p.sal||0),0),capPayroll:capPay(t.id),cap,capRatio:capPay(t.id)/cap,cash:t.cash,debt:loanDebt(t.id),roster:P.length,...(G.last?.y===r.year&&G.last.fins?.[t.id]?{settlement:G.last.fins[t.id]}:{})};});r[stage]={day:G.day,date:dstr(G.day),teams:T};});
const regular=()=>observe(()=>{const y=G.year,r=getRow(y),P=new Map(Object.values(G.players).map(p=>[p.id,p]));for(const a of Object.values(G.arch||{}))if(!P.has(a.id))P.set(a.id,archP(a));for(const x of retired.get(y)||[])if(!P.has(x.id))P.set(x.id,x.player);
 const bat=[],pit=[];let war=0,foreignWar=0,positiveWar=0,foreignPositiveWar=0;
 for(const base of P.values())for(const [h,p] of twRowsBoth(base)){if(h.y!==y||h.lvl!=='1군'||h.pre||h.y2||h.src==='import')continue;(p.isP?pit:bat).push(h);const w=warOf(h,p);if(!Number.isFinite(w))throw Error('Nonfinite WAR '+p.id);war+=w;positiveWar+=Math.max(0,w);if(p.foreign){foreignWar+=w;foreignPositiveWar+=Math.max(0,w);}}
 const B=r.boxBat,Q=r.boxPit,BH=sumStats(bat),QH=sumStats(pit),den=B.ab+B.bb+B.hbp+B.sf;if(!r.boxGames||B.h!==Q.h)throw Error('Actual league box reconciliation failed '+y+' '+B.h+'/'+Q.h);
 r.league={games:r.boxGames,batting:B,pitching:Q,histCoverage:{battingPA:BH.pa/B.pa,pitchingOuts:QH.outs/Q.outs},ops:den&&B.ab?(B.h+B.bb+B.hbp)/den+(B.h+B.d+2*B.tr+3*B.hr)/B.ab:null,era:Q.outs?Q.er*27/Q.outs:null,war,foreignWar,foreignWarShare:war?foreignWar/war:null,positiveWar,foreignPositiveWar,foreignPositiveWarShare:positiveWar?foreignPositiveWar/positiveWar:null};
 delete r.boxBat;delete r.boxPit;
 const P0=leaguePlayers().filter(p=>!p.foreign);r.domestic80={display:P0.filter(p=>dv(ovr(p))>=80).length,raw:P0.filter(p=>ovr(p)>=80).length,population:P0.length,maxDisplay:Math.max(...P0.map(p=>dv(ovr(p)))),maxRaw:Math.max(...P0.map(ovr))};
 r.regular={day:G.day,date:dstr(G.day),teams:standingsNow().map((t,i)=>{if(!firstYears.has(t.tid))firstYears.set(t.tid,y);return{...t,rank:i+1,name:tname(t.tid),expansion:!initialTeams.has(t.tid),firstActiveYear:firstYears.get(t.tid)};})};
});
const market=()=>observe(()=>{const F=G.fa;if(!F||F.y0<initialYear)return;let m=markets.get(F.y0);if(!m){m={entrants:new Set(),contracts:new Map(),closed:false};markets.set(F.y0,m);}for(const id of F.pool||[])m.entrants.add(id);for(const x of F.results||[]){m.entrants.add(x.id);const key=[x.id,x.day,x.to].join(':');if(!m.contracts.has(key)){const total=x.terms?ctRecMoney(x).tot:x.annual*x.years;m.contracts.set(key,{id:x.id,from:x.from,to:x.to,day:x.day,annual:x.annual,years:x.years,total,grade:x.grade,kind:x.kind});}}m.closed ||= !!F.closed;});
function publish(){for(const r of rows){const m=markets.get(r.year);r.fa=m?{players:m.entrants.size,contracts:[...m.contracts.values()],closed:m.closed}:null;}H.publish(rows);}
function finish(y){const r=observe(()=>{const r=getRow(y);if(!r.regular||!r.finance||H.ownerTrack&&!r.owner?.settlement)throw Error('Missing real season/settlement '+y);const c=cohorts.get(y);r.starCohort=c?{population:c.population,n:c.n,cutoffCareerWar:c.cutoff}:null;r.retirements=(retired.get(y)||[]).map(({hist,player,...x})=>({...x,star:!!c?.ids.has(x.id)}));r.champion=G.history.find(x=>x.y===y)?.champ??null;r.runner=G.history.find(x=>x.y===y)?.runner??null;r.injury={uniquePlayers:r.injury.players.size,episodes:r.injury.episodes.size,playerDays:r.injury.playerDays,peak:r.injury.peak,end:r.injury.end};
 const j=JSON.stringify(G),b=H.bytes(j),zip=H.zipBytes(j);r.save={jsonBytes:b,gzipBytes:zip,players:Object.keys(G.players).length,archivedPlayers:Object.keys(G.arch||{}).length,topFields:Object.entries(G).map(([k,v])=>[k,H.bytes(JSON.stringify(v)??'')]).sort((a,b)=>b[1]-a[1]).slice(0,12)};H.checkpoint(y,j);return r;});if(typeof measurementSeason==='function')r.extension=measurementSeason();r.timing={engineMs,gmMs,observationMs:observedMs,elapsedMs:H.now()-lastBoundary,cpuMs:H.cpu()-lastCpu,days,unemployedDays};r.actions=actions;r.warnings=warningCounts;rows.push(r);H.log('SEASON '+H.seed+' '+r.index+'/'+H.seasons+' '+y+' OPS '+r.league.ops?.toFixed(3)+' ERA '+r.league.era?.toFixed(2)+' '+(r.save.jsonBytes/1e6).toFixed(2)+'MB '+(r.timing.engineMs/1000).toFixed(1)+'s');publish();retired.delete(y);cohorts.delete(y);lastBoundary=H.now();lastCpu=H.cpu();engineMs=gmMs=observedMs=days=unemployedDays=0;actions={};warningCounts={};}
const consoleError=console.error;console.error=(...a)=>{errorLog(...a);consoleError(...a);};
DEMO.on=false;
let appointment;
if(H.winter){
 newGame(H.team,{real:true});
 initialYear=G.winS?.y;
 if(initialYear!==G.year+1||!G.ps?.done)throw Error('Missing winter appointment');
 appointment={year:G.year,day:G.day};
}else{
 newGame(H.team);
 initialYear=G.year;
}
for(const t of leagueTeams()){initialTeams.add(t.id);firstYears.set(t.id,initialYear);}
if(!H.winter){
 fdStart();fdAdvance(false);let fd=0;
 while(G.fd&&!G.fd.done&&fd++<500)fdAdvance(true);
 if(G.fd&&!G.fd.done)throw Error('Founding draft did not finish');
}
G.tut={done:true,step:99};G.medSet=true;autoAll(true);
const retire0=retireRecord;retireRecord=function(p){const details=observe(()=>({id:p.id,age:p.age,isP:!!p.isP,foreign:p.foreign||false,team:p.team,display:dv(ovr(p)),raw:ovr(p),hist:JSON.parse(JSON.stringify(p.hist||[])),player:JSON.parse(JSON.stringify(p))}));const result=retire0.apply(this,arguments);observe(()=>{if(!retired.has(G.year))retired.set(G.year,[]);const L=retired.get(G.year);if(!L.some(x=>x.id===p.id))L.push({...details,careerWar:result.warExact});});return result;};
const injury0=injure;injure=function(p,day,ctx){const before=p.injOut||0,result=injury0.apply(this,arguments);if(p.injOut>0)observe(()=>{const I=getRow(G.year).injury;if(I.players){const e=(p.injHist||[]).find(x=>x.d===day)||(p.injHist||[]).at(-1),key=e?.id??[p.id,day,p.injK,before>0?'repeat':'new'].join(':');if(!I.episodes.has(key))I.episodes.set(key,{id:p.id,day,days:p.injOut});}});return result;};
const apply0=applyGame;applyGame=function(day,hid,aid,g,ps){const result=apply0.apply(this,arguments);if(!ps&&day>=G.cal.open&&!G.ps)observe(()=>{const r=getRow(G.year);r.boxGames++;for(const s of [g.S.h,g.S.a])for(const [id,x] of s.box){const h=x.outs!=null?r.boxPit:r.boxBat;for(const k of ['pa','ab','h','d','tr','hr','bb','hbp','sf','so','outs','er','g'])h[k]=(h[k]||0)+(x[k]||0);}});return result;};
const seasonEnd0=seasonEnd;seasonEnd=function(){const result=seasonEnd0.apply(this,arguments);regular();return result;};
const ownerRow=()=>{const r=getRow(G.year);return r.owner??={daysByTrust:{},exits:[]};};
if(H.ownerTrack){
 const fired0=firedFlow;
 firedFlow=function(y,msg,kind){
  ownerRow().exits.push({day:G.day,tid:G.user,trust:team(G.user).trust,kind:kind||'fire',msg});
  return fired0.apply(this,arguments);
 };
 const settle0=settlement;
 settlement=function(){
  if(G.last?.y===G.year)return settle0.apply(this,arguments);
  const r=ownerRow(), t=G.unemp?null:team(G.user), before=t?.trust??null;
  const result=settle0.apply(this,arguments);
  const report=G.last, evaluation=t?.ownerResult;
  r.settlement={tid:t?.id??null,before,after:t?report.trust.after:null,rank:t?report.order.findIndex(x=>x.tid===t.id)+1:null,
    earned:evaluation?.earned??null,goals:evaluation?.met??null,bonus:evaluation?.bonus??0,
    detail:evaluation?.goals??null,trustDelta:t?report.trust.after-before:null};
  return result;
 };
}
const offseason0=offseason;offseason=function(){finance(getRow(G.year),'finance');const result=offseason0.apply(this,arguments);market();return result;};
const newYear0=newYear;newYear=function(){const y=G.year,result=newYear0.apply(this,arguments);if(G.year!==y){
 if(y>=initialYear)pendingBoundary=y;
 if(G.year>=initialYear)cohort();
}return result;};
if(!H.winter)cohort();
getRow(G.year);lastBoundary=H.now();lastCpu=H.cpu();engineMs=gmMs=observedMs=0;
function act(k,fn){const result=fn();recordAction(k,result);return result;}
function autopilot(){
 if(G.gameOver)throw Error('Actual career ended: '+JSON.stringify(G.gameOver));
 if(G.autoMode!=='easy')autoAll(true);
 if(G.live||G.res){if(G.live)throw Error('Unexpected live match requiring play');G.res=null;}
 if(G.iv&&!G.iv.done){let n=0;while(!G.iv.done&&n++<12)act('interview-default',()=>ivAnswer(0));}
 for(const e of [...(G.evs||[])])if(!e.done){const i=typeof evAutoIdx==='function'?evAutoIdx(e):(e.def??0);act('event-'+e.k,()=>evPick(e.id,i,true));}
 for(const o of [...(G.offers||[])])act('trade-decline',()=>answerOffer(o.id,false));
 if(G.draft&&!G.draft.done)act('draft-auto',()=>advanceDraft(false));
 for(const c of G.comp||[])if(c.stage!=='done')act('compensation-auto',()=>compAuto(c));
 if(G.contract&&!G.contract.done&&G.day>=KD(12,10))act('confirm-contracts',()=>confirmContracts());
 if(!G.unemp){const n=rosterN(G.user),up=Math.max(0,rosterN(G.user,G.day+1)-n);if(n+up>ROSTER_MAX)act('trim-roster',()=>trimRoster(G.user,ROSTER_MAX-up));const L=ysList(G.user).filter(p=>!(p.joinY>G.year)).sort((a,b)=>ovr(a)-ovr(b)||a.id-b.id);for(let i=0;i<L.length-YS_MAX;i++)act('release-development',()=>releasePlayer(L[i].id));
  if(!G.mgr[G.user]){if(!G.mmarket?.length)act('manager-market',()=>refreshMgrMarket());const p=G.mmarket[0];if(p)act('hire-manager',()=>hireMgr(p.id,2));}
 }
 for(let n=0;n<(G.fa?.pool?.length||0)*2+2;n++){const x=faFinalWait();if(x){const turn=x.q.turn||0;act('FA-keep-final',()=>faFinalAnswer(x.p.id,'keep'));const after=faFinalRecord(x.p.id);if(after&&(after.q.turn||0)===turn)act('FA-drop-final',()=>faFinalAnswer(x.p.id,'drop'));continue;}const ll=faLastLookWait();if(ll){act('FA-last-look-drop',()=>faLastLookDrop(ll.p.id));continue;}break;}
 const jobs=(G.jobs||[]).filter(j=>!j.done&&!j.hid&&(j.who==null||j.who===legMeK())).sort((a,b)=>(b.terms?.sal||0)-(a.terms?.sal||0)||a.tid-b.tid);for(const j of jobs)act(G.unemp?'job-accept':'job-decline',()=>jobAnswer(jobRef(j),!!G.unemp,!G.unemp));
}
let stalls=0,loops=0;
while(rows.length<H.seasons||!markets.get(initialYear+H.seasons-1)?.closed){
 if(++loops>(H.seasons+2)*500)throw Error('Daily loop safety limit');
 const d=G.day,y=G.year;const g0=H.now();autopilot();gmMs+=H.now()-g0;
 const t=H.now(),o=observedMs;advance('day');engineMs+=H.now()-t-(observedMs-o);if(G.day<d)throw Error('Calendar moved backwards');stalls=G.day===d?stalls+1:0;
 if(stalls>=4)throw Error('Blocked '+dstr(G.day)+': '+blocker());
 if(G.day>d){days+=G.day-d;if(G.unemp)unemployedDays+=G.day-d;observe(()=>{const r=getRow(G.year);if(r.injury.players){const P=leaguePlayers().filter(p=>p.injOut>0);for(const p of P)r.injury.players.add(p.id);r.injury.playerDays+=P.length;r.injury.peak=Math.max(r.injury.peak,P.length);r.injury.end=P.length;}if(!r.opening&&G.day>=G.cal.open)finance(r,'opening');
 if(H.ownerTrack&&G.day>=G.cal.open&&G.day<=G.cal.end&&!G.unemp){
  const owner=ownerRow(), trust=team(G.user).trust;
  owner.daysByTrust[trust]=(owner.daysByTrust[trust]||0)+1;
 }});}
 // Keep the partial first winter separate from the first full season.
 if(appointment&&y<initialYear&&G.year===initialYear&&typeof measurementSeason==='function')
   appointment.extension=observe(()=>measurementSeason());
 market();if(pendingBoundary!=null){finish(pendingBoundary);pendingBoundary=null;}if(H.now()-lastHeartbeat>30000){H.log('PROGRESS '+H.seed+' '+dstr(G.day)+' '+rows.length+'/'+H.seasons+' '+(G.unemp?'unemployed':'delegated team '+G.user));lastHeartbeat=H.now();}
 if(G.year>initialYear+H.seasons+1)throw Error('Last FA market failed to close');
}
publish();return {rows,...(appointment?{appointment}:{}),initialYear,lastDay:G.day,lastDate:dstr(G.day),userTeam:G.user,unemployed:!!G.unemp,mainRngCalls:H.calls(),complete:rows.length===H.seasons&&rows.every(r=>r.fa?.closed)};
`;
if(opt['seed-worker']!==undefined){
 const seed=Number(opt['seed-worker']);let state=seed|0,calls=0;const math=Object.create(Math);math.random=()=>{calls++;state|=0;state=state+0x6D2B79F5|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 let current=[];const H={seed,seasons,team:teamId,winter:!!opt.winter,ownerTrack:!!opt['owner-track'],actions:[],now:()=>performance.now(),cpu:()=>{const x=process.cpuUsage();return(x.user+x.system)/1000;},calls:()=>calls,bytes:s=>Buffer.byteLength(s,'utf8'),zipBytes:s=>zlib.gzipSync(s,{level:6}).length,log:s=>console.log(s),publish:rows=>{current=rows;atomic(outFile,{seed,complete:false,rows,actions:H.actions});},checkpoint:(year,save)=>{if(!opt.checkpoints)return;const dir=path.resolve(root,opt.checkpoints);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'seed-'+seed+'-'+year+'.json.gz'),zlib.gzipSync(save));}};
 const captureConsole={...console,error:(...a)=>{if(H.errors.length<100)H.errors.push(a.map(x=>x?.stack||String(x)).join(' ').slice(0,1000));}};H.errors=[];
 try{const result=new Function('H','Math','console',engine+source)(H,math,captureConsole);atomic(outFile,{seed,...result,actions:H.actions,engineWarnings:H.errors});if(!result.complete)process.exitCode=1;}catch(e){atomic(outFile,{seed,complete:false,error:e.stack,rows:current,actions:H.actions,engineWarnings:H.errors});console.error('FAILED seed '+seed+': '+e.stack);process.exitCode=1;} 
}else{
 const report={schema:1,baseCommit:cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),engineSha256:crypto.createHash('sha256').update(engine).digest('hex'),seeds,seasons,team:teamId,createdAt:new Date().toISOString(),environment:{node:process.version,platform:process.platform,arch:process.arch},definitions:{money:'million KRW',star:'Top ceil(5%) of active league players by actual domestic first-team career WAR at year start (after founding draft for year one).',rating80:'Display dv(ovr)>=80; native ovr>=80 also recorded.',injuries:'Unique injured players, newly observed episodes, injured player-days and peak concurrent injured; league roster only for daily census.',save:'UTF-8 JSON.stringify(G) at each year turn; gzip is a comparison encoding, not the browser save envelope.',timing:'Actual daily engine time excluding read-only observation; GM action time and elapsed/CPU recorded separately.',expansion:'Natural default expansion only; no forced new clubs.',policy:'autoAll(true), default events, auto draft/compensation, reject trade/job offers while employed, accept first highest-salary job while unemployed; trim roster/development limits, hire first manager, keep/drop final FA as needed. All actions logged.'},runs:[],complete:false};
 fs.mkdirSync(path.dirname(outFile),{recursive:true});const runsDir=outFile.replace(/\.json$/,'')+'-runs';fs.mkdirSync(runsDir,{recursive:true});
 for(const seed of seeds){const file=path.join(runsDir,'seed-'+seed+'.json');const args=[__filename,'--seed-worker',String(seed),'--seasons',String(seasons),'--team',String(teamId),'--out',file,'--engine',engineFile];if(opt.extension)args.push('--extension',path.resolve(root,opt.extension));if(opt.winter)args.push('--winter');if(opt['owner-track'])args.push('--owner-track');if(opt.checkpoints)args.push('--checkpoints',path.resolve(root,opt.checkpoints));const r=cp.spawnSync(process.execPath,args,{cwd:root,stdio:'inherit',env:process.env});const run=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{seed,complete:false,error:'Worker exited '+r.status+' '+r.signal};report.runs.push(run);atomic(outFile,report);}
 report.complete=report.runs.length===seeds.length&&report.runs.every(r=>r.complete&&r.rows.length===seasons);atomic(outFile,report);console.log((report.complete?'COMPLETE':'INCOMPLETE')+' '+report.runs.reduce((n,r)=>n+r.rows.length,0)+'/'+(seeds.length*seasons)+' seasons -> '+outFile);if(!report.complete)process.exitCode=1;
}
