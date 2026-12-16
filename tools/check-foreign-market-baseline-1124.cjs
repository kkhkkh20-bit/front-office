/* Whole initial save + following main RNG comparison. amBootMs is a wall-clock
   profiling measurement, normalized to zero; no game field is omitted. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const engine=path.resolve(__dirname,'../dist/engine.js');
const run=file=>new Function('hash',fs.readFileSync(file,'utf8')+String.raw`
let value=112424,calls=0;FO_RNG=()=>{calls++;value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};DEMO.on=false;newGame(6);G.amBootMs=0;const save=JSON.stringify(G),count=calls;return {hash:hash(save),calls:count,next:R()};`)(s=>crypto.createHash('sha256').update(s).digest('hex'));
/* owner 11-26 overseas depth: MLB/AAA/NPB clubs grow to ~30 via a separately seeded pass, so only G.ovr.L differs from main (old hash 86c1847e…189e -> new dfe8b663…8a11); main RNG calls and next value are unchanged. */
/* 12-15 old→new dfe8b663…8a11 → 75921637…66af. Measured in an independent
   build of c6ae9899e before the overseas GM work. The 11-26 snapshot predates
   the current world data. The RNG count and next draw are unchanged. */
const reference=process.env.FOREIGN_MARKET_BASE_ENGINE;
const current=run(engine),baseline=reference?run(reference):{hash:'759216372451af0557d011199d6ba9007d895fafe6b17e6e6c475868ed1a66af',calls:1511372,next:0.6247502127662301};
assert.deepEqual(current,baseline,'foreign market changed the complete initial world or main RNG');console.log('PASS full newGame state and main RNG match',reference?'reference build':'c6ae9899e',current);
