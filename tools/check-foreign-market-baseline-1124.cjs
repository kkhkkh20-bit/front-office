/* Whole initial save + following main RNG comparison. amBootMs is a wall-clock
   profiling measurement, normalized to zero; no game field is omitted. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const engine=path.resolve(__dirname,'../dist/engine.js');
const run=file=>new Function('hash',fs.readFileSync(file,'utf8')+String.raw`
let value=112424,calls=0;FO_RNG=()=>{calls++;value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};DEMO.on=false;newGame(6);G.amBootMs=0;const save=JSON.stringify(G),count=calls;return {hash:hash(save),calls:count,next:R()};`)(s=>crypto.createHash('sha256').update(s).digest('hex'));
/* owner 11-26 overseas depth: MLB/AAA/NPB clubs grow to ~30 via a separately seeded pass, so only G.ovr.L differs from main (old hash 86c1847e…189e -> new dfe8b663…8a11); main RNG calls and next value are unchanged. */
const current=run(engine),baseline=process.env.FOREIGN_MARKET_BASE_ENGINE?run(process.env.FOREIGN_MARKET_BASE_ENGINE):{hash:'dfe8b663ced0594923cd964950f2c960fcb1213f64a4fcc2a0d71c5d217c8a11',calls:1511372,next:0.6247502127662301};
assert.deepEqual(current,baseline,'foreign market changed the complete initial world or main RNG');console.log('PASS full newGame state and main RNG match main16c369cd',current);
