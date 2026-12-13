/* Controlled annual-ledger replay, not a multi-season simulation.
   node tools/reproduce-cash-flat-1213.cjs PRE_SETTLEMENT OLD_ENGINE NEW_ENGINE OUT_JSON */
const fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict');
const [file,oldEngine,newEngine,out]=process.argv.slice(2);
const sample=JSON.parse(z.gunzipSync(fs.readFileSync(file)));
const src=String.raw`
G=sample.game;delete G.hoL;team(G.user).cash=cash;supportCap=()=>100000;b3Restrained=()=>false;
let calls=sample.calls,state=(seed+Math.imul(calls,0x6D2B79F5))|0;
FO_RNG=()=>{calls++;state=(state+0x6D2B79F5)|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
settlement();const f=G.last.fins[G.user];return {calls,cash:f.cash,inc:f.inc,exp:f.exp,net:f.net,support:f.support,cash0:f.cash0};`;
const result=[];
for(const [kind,engine] of [['before',oldEngine],['after',newEngine]]){
 let cash=-2535;
 for(let n=1;n<=3;n++){
  const row=new Function('sample','cash','seed',fs.readFileSync(engine,'utf8')+src)(JSON.parse(JSON.stringify(sample)),cash,11);
  result.push({kind,n,...row});cash=row.cash;
 }
}
assert(result.slice(0,3).every(r=>r.cash===-2535&&r.net===0),'fixed-cash reproduction');
assert(result.slice(3).every((r,i)=>r.calls===result[i].calls&&r.cash>r.cash0),'recovery or RNG mismatch');
fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
console.log('PASS repeated deficit ledger and main RNG');
