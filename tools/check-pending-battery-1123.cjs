const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'dist/engine.js'),'utf8');
const rows=new Function(source+String.raw`
withRng(112352,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.day=G.cal.open+20;
const initial=JSON.stringify(G),out=[];
for(const tid of [G.user,G.teams.find(t=>t.id!==G.user).id]){
 const c=JSON.parse(JSON.stringify(G.coach[tid].cc));c.sk=70;c.ab={...c.ab,cat:88,ana:79,ctl:83};
 const measure=x=>{G=JSON.parse(initial);worldReset();G.coach[tid].cc=x;const old=FO_RNG;let calls=0;FO_RNG=()=>{calls++;throw Error('Battery query consumed main RNG');};try{return {value:coachBatteryPlan(tid),calls,active:coachActiveNow(x)};}finally{FO_RNG=old;}};
 const missing=measure(null);
 for(const kind of ['next-jy','next-cs','away','legacy-active','current-active']){const x=JSON.parse(JSON.stringify(c));delete x.jy;delete x.cs;delete x.sisAway;if(kind==='next-jy')x.jy=G.year+1;if(kind==='next-cs')x.cs=G.year+1;if(kind==='away')x.sisAway=G.day+10;if(kind==='current-active'){x.jy=G.year;x.cs=G.year;}const r=measure(x);out.push({tid,kind,...r,expected:kind.endsWith('active')?r.value:missing.value});}
}
return out;
`)();
let failed=0;for(const r of rows){try{if(!r.kind.endsWith('active'))assert.equal(r.value,r.expected);else assert.ok(Number.isFinite(r.value)&&r.value>=-.75&&r.value<=.75);assert.equal(r.calls,0);assert.equal(r.active,r.kind.endsWith('active'));console.log('PASS',JSON.stringify(r));}catch(e){failed++;console.log('FAIL',JSON.stringify(r));}}
assert.equal(failed,0,'Inactive user and AI battery coaches must exactly equal a vacancy');
console.log('Battery activity cases passed:',rows.length);
