/* Independent baseline comparison: ordinary interviews keep complete state and RNG behavior. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),current=fs.readFileSync(path.join(root,'dist/engine.js'),'utf8');
const baseline=cp.execFileSync('git',['show','bba127726572279226d8ed02c1d9ca22ed50ed80:index.html'],{cwd:root,maxBuffer:100*1024*1024}).toString().match(/<script id="engine">\n([\s\S]*?)<\/script>/)[1];
const test=fs.readFileSync(path.join(__dirname,'check-regular-title-reactions-1121.cjs'),'utf8');
const common=test.match(/const common=String.raw`([\s\S]*?)`;\n/)[1];
let seed,calls;const now=Date.now,random=Math.random;
/* Keep fixture telemetry deterministic in both independent engine runs. */
Date.now=()=>1795392000000;Math.random=()=>{calls++;seed=(seed+0x6d2b79f5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=t+Math.imul(t^(t>>>7),61|t)^t;return ((t^(t>>>14))>>>0)/4294967296;};
/* The reference engine predates coach/schema migrations. Give both interview
   implementations exact copies of one current save, including every migrated
   field, so the complete-state assertions measure interview behavior. */
const fixtureStart=common.indexOf('const base=JSON.stringify(G),own=G.user;');assert.ok(fixtureStart>=0,'Shared interview fixture marker is present');
const fromSave=common.slice(fixtureStart);let fixture;
const probe=source=>{seed=1121;calls=0;return new Function('fixture',source+'DEMO.on=false;_achMem=achMetaFix(null);_achChamp0={};G=JSON.parse(fixture);worldReset();'+fromSave+String.raw`
const out=[];for(const mode of ['answer','skip','expire']){setup();const a=__rtCalls();withRng(773,()=>{ivRequest('season_end',{rk:2});if(mode==='answer'){let n=0;while(G.iv&&!G.iv.done&&n++<10)ivAnswer(0);G.day++;ivNewsPub();}else if(mode==='skip')ivSkip();else{G.day=G.iv.exp+1;ivDaily();}});out.push({mode,rng:__rtCalls()-a,state:JSON.stringify(G)});}return out;
`)(fixture);};
globalThis.__rtCalls=()=>calls;
function differences(a,b,p='',out=[]){if(Object.is(a,b))return out;if(!a||!b||typeof a!=='object'||typeof b!=='object'){out.push(p+': '+JSON.stringify(a)?.slice(0,140)+' vs '+JSON.stringify(b)?.slice(0,140));return out;}for(const k of new Set([...Object.keys(a),...Object.keys(b)])){differences(a[k],b[k],p+'.'+k,out);if(out.length>=5)break;}return out;}
try{seed=1121;calls=0;fixture=new Function(current+common+'return base;')();const before=probe(baseline),after=probe(current);for(let i=0;i<before.length;i++){assert.equal(after[i].rng,before[i].rng);const diff=differences(JSON.parse(before[i].state),JSON.parse(after[i].state));assert.deepEqual(diff,[],before[i].mode+' changed ordinary interview state');console.log('PASS ordinary interview complete-state and RNG parity: '+before[i].mode);}}finally{Math.random=random;Date.now=now;delete globalThis.__rtCalls;}
