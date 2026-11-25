/* Future agency profiles, bounded package discounts and exact shared RNG. */
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const engine=fs.readFileSync(path.join(__dirname,'../dist/engine.js'),'utf8'),digest=s=>crypto.createHash('sha256').update(s).digest('hex');
new Function('assert','digest',engine+String.raw`
DEMO.on=false;withRng(112424,()=>{buildWorld({lite:true});claimTeam(6);});G.day=KD(1,5);G.startY=G.year-1;const ibSaved=JSON.stringify(G);let ibPassed=0;
const ibReset=()=>{G=JSON.parse(ibSaved);worldReset();},ibNoRng=fn=>{const old=FO_RNG;FO_RNG=()=>{throw Error('operation consumed shared RNG');};try{return fn();}finally{FO_RNG=old;}},ibTest=(name,fn)=>{ibReset();fn();ibPassed++;console.log('PASS '+name);};
const ibMake=(kind='용병')=>withRng(rngHash('import-test-player',G.nextId,kind),()=>newForeign(kind,{market:true}));
ibTest('power-speed profile trades conserve weighted overall and potential while retaining a real rare-athlete branch',()=>{
 let id=1;while(rngHash('f-import-athlete',id)/4294967296<.025)id++;const p={id,isP:false,pos:'1B',pot:70,r:{con:60,pow:67,eye:54,spd:66,def:48}},o=ovr(p),pow=p.r.pow;assert.ok(ibNoRng(()=>fImportShape(p))>0);assert.ok(p.r.spd<58);assert.equal(p.r.pow,pow);assert.ok(Math.abs(ovr(p)-o)<.05);assert.equal(p.pot,70);
 while(rngHash('f-import-athlete',++id)/4294967296>=.025){}const rare={id,isP:false,pos:'DH',pot:73,r:{con:65,pow:72,eye:64,spd:70,def:50}},raw=JSON.stringify(rare);assert.equal(ibNoRng(()=>fImportShape(rare)),0);assert.equal(JSON.stringify(rare),raw);
});
ibTest('1000 future agency hitters retain exact pre-change IDs, names and shared draws while reducing fast-slugger frequency',()=>{
 /* Actual4f legacy/new controls: both consume1255292 draws including next R,
    names/IDs byte-identical. Original1B both DISPLAY60+:33/284; now4/284. */
 const random=FrontOfficeCore.createSeededRandom(112425),old=FO_RNG;let calls=0;FO_RNG=()=>{calls++;return random();};let L,next;try{L=Array.from({length:1000},()=>newForeign('용병',{market:true,isP:false}));next=R();}finally{FO_RNG=old;}
 /* old->new (merge of main 11-25): main's newPlayer bodyFit (22e_body, body type pulls speed/power) changes generated ratings and so the simulated-record draws: 1255292/.8630735615734011/8c9b9af4... -> 1234084/.8899453859776258/1eba38a4.... Identical with the 11-25 elite cap disabled (KW.elite=1e9), so the cap adds no shared draw. */assert.equal(calls,1234084);assert.equal(next,.8899453859776258);assert.equal(digest(L.map(p=>p.name).join('|')),'1eba38a4f3cfc6762b1f7db61373cb05fd2bec92e9fd0309eb930077d98afa97');assert.equal(L[0].id,1255);assert.equal(L.at(-1).id,2254);
 const corner=L.filter(p=>p.pos==='1B'),both=corner.filter(p=>p.r.pow>=61.5&&p.r.spd>=61.5),middle=L.filter(p=>['CF','SS'].includes(p.pos));assert.ok(corner.length>=200);/* old->new (main bodyFit): heavy 1B bodies are slow, so this sample has 0/280 fast sluggers (was 4/284); the rare-athlete exemption must still be present in the sample. */assert.ok(both.length/corner.length<.04&&corner.some(p=>p.r.pow>=58&&rngHash('f-import-athlete',p.id)/4294967296<.025));assert.ok(middle.filter(p=>p.r.spd>=61.5).length/middle.length>.15);assert.ok(L.every(p=>p.fpkg===1&&p.ask<=foCap(p)&&p.prev&&p.prev.pa>0));
});
ibTest('near-cap cash demands bound appeal discounts and both human/AI term signing share the same rejection',()=>{
 const q=ibMake();q.ask=100*USD;q.fpkg=1;G.fmarket=[q.id];for(const t of G.teams){for(const p of foreignOf(t.id))delete G.players[p.id];t.cash=100000;}G.players[q.id]=q;assert.equal(ibNoRng(()=>foPackageMin(q)),93*USD);assert.ok(ibNoRng(()=>foNeedG(q,0,foFloor(q),1.25))>=93*USD);const raw=JSON.stringify(G);assert.match(ibNoRng(()=>signForeignT(G.user,q.id,70*USD,0)),/총액은 최소/);assert.equal(JSON.stringify(G),raw);
 const ai=G.teams.find(t=>t.id!==G.user).id;assert.match(ibNoRng(()=>signForeignT(ai,q.id,70*USD,0)),/총액은 최소/);assert.equal(JSON.stringify(G),raw);assert.equal(ibNoRng(()=>signForeignT(G.user,q.id,93*USD,0)),'');assert.equal(q.team,G.user);assert.equal(q.sal,93*USD);assert.equal(foPackageMin(q),0);
});
ibTest('risky lower quotes stay differentiated; old active talks, signed deals and Asia terms migrate without repricing or hidden ability changes',()=>{
 const q=ibMake(),talk=ibMake(),asia=ibMake('아시아'),signed=ibMake();for(const p of [q,talk,signed]){delete p.fpkg;p.fprice=1;p.ask=p.sal=100*USD;}talk.fneg={n:1,mood:70};signed.team=G.user;G.fmarket=[q.id,talk.id,asia.id,signed.id];const keep=[talk,asia,signed].map(p=>JSON.stringify(p)),tools=JSON.stringify(q.r),rngAsk=q.ask;
 assert.equal(ibNoRng(()=>fMarketPriceFix()),1);assert.equal(q.fpkg,1);assert.equal(q.ask,rngAsk);assert.equal(JSON.stringify(q.r),tools);for(let i=0;i<3;i++)assert.equal(JSON.stringify([talk,asia,signed][i]),keep[i]);const raw=JSON.stringify(G);assert.equal(ibNoRng(()=>fMarketPriceFix()),0);assert.equal(JSON.stringify(G),raw);assert.equal(foPackageMin(talk),0);assert.equal(foPackageMin(asia),0);assert.equal(foPackageMin(signed),0);q.ask=60*USD;assert.equal(foPackageMin(q),53*USD);
});
ibTest('historical generation and direct/scout people never receive agency quality or tool rewrites',()=>{
 const q=ibMake(),r=JSON.stringify(q);WORLD_BUILD++;try{assert.equal(ibNoRng(()=>fAgencyBalance(q,'agent')),0);assert.equal(JSON.stringify(q),r);}finally{WORLD_BUILD--;}assert.equal(ibNoRng(()=>fAgencyBalance(q,'scout')),0);assert.equal(JSON.stringify(q),r);G.startY=G.year;assert.equal(ibNoRng(()=>fAgencyBalance(q,'agent')),0);assert.equal(JSON.stringify(q),r);q.foreign='아시아';const a=JSON.stringify(q);assert.equal(ibNoRng(()=>fAgencyBalance(q,'agent')),0);assert.equal(JSON.stringify(q),a);
});
console.log(JSON.stringify({passed:ibPassed,total:5}));
`)(assert,digest);
