/* ===== Save slot packing (12-12 save size): lossless column layout before deflate =====
 A slot body is deflate(JSON). Long saves are mostly lists of objects with the same keys (season rows, archive rows, club chronicle,
 player maps); deflate's 32 KB window keeps paying for the repeated key names and interleaved values. svcEnc rewrites such lists as
 tables (key-order shapes + one array per key) so like values sit together; svcDec rebuilds the exact same objects (key order included),
 so JSON.stringify(svcDec(svcEnc(x))) === JSON.stringify(x) for any parsed JSON value x. Nothing in G changes: only the stored text.
 Packed text = {"\u0001v":1,"d":<encoded>}. Older plain text still reads (svcOpen passes it through).
   {"\u0001A":T}             array of >=4 plain objects
   {"\u0001M":keys,"t":T}    object with >=20 keys whose values are all plain objects (players, arch, ...)
   {"\u0001G":keys,"n":lens,"t":T}  object with >=4 keys whose values are all arrays of plain objects, >=8 rows in all (clubHist, plog.p, ...)
   T={sh:[key lists],s:[shape per row],c:{key:column}}; a column whose cells are all arrays of plain objects (>=8 rows) is stored
   flat as {"\u0001F":lens,"t":T} (season rows of every player in one table).
 Any key containing \u0001 or equal to __proto__ aborts (svcPack keeps the plain text). Encode and decode work in place on freshly
 parsed JSON. Self-contained: 00_core copies these functions into the save Worker with toString, so they must not use anything
 outside this block. No RNG, no game state. */
function svcBad(k){ return k.indexOf('\u0001')>=0||k==='__proto__'; }
function svcPO(x){ return x!==null&&typeof x==='object'&&!Array.isArray(x); }
/* rows usually repeat the previous row's key order: compare with it before building a lookup string */
function svcTab(L){ const sh=[],ix=new Map(),s=new Array(L.length),C=Object.create(null); let li=-1,lk=null;
  for(let r=0;r<L.length;r++){ const o=L[r],ks=Object.keys(o); let i=-1;
    if(lk&&lk.length===ks.length){ let same=true; for(let q=0;q<ks.length;q++)if(ks[q]!==lk[q]){ same=false; break; } if(same)i=li; }
    if(i<0){ for(const k of ks)if(svcBad(k))throw new Error('svc key'); const sk=ks.length+':'+ks.join('\u0001'); i=ix.get(sk); if(i===undefined){ i=sh.length; ix.set(sk,i); sh.push(ks); } li=i; lk=sh[i]; }
    s[r]=i; for(let q=0;q<ks.length;q++){ const k=ks[q]; (C[k]||(C[k]=[])).push(o[k]); } }
  const c={}; for(const k in C)c[k]=svcCol(C[k]); return {sh,s,c}; }
function svcCol(a){ if(a.length>=4){ let n=0,ok=true; for(const x of a){ if(!Array.isArray(x)){ ok=false; break; } for(const e of x)if(!svcPO(e)){ ok=false; break; } if(!ok)break; n+=x.length; }
    if(ok&&n>=8){ const f=[]; for(const x of a)for(const e of x)f.push(e); return {'\u0001F':a.map(x=>x.length),t:svcTab(f)}; } } return svcEnc(a); }
function svcEnc(v){ if(v===null||typeof v!=='object')return v;
  if(Array.isArray(v)){ let objs=0,deep=false; for(let i=0;i<v.length;i++){ const x=v[i]; if(x!==null&&typeof x==='object'){ deep=true; if(!Array.isArray(x))objs++; } }
    if(objs>=4&&objs===v.length)return {'\u0001A':svcTab(v)}; if(deep)for(let i=0;i<v.length;i++)v[i]=svcEnc(v[i]); return v; }
  const ks=Object.keys(v); for(const k of ks)if(svcBad(k))throw new Error('svc key');
  if(ks.length>=4){ let n=0,arr=true,obj=ks.length>=20; for(const k of ks){ const x=v[k]; if(arr){ if(Array.isArray(x)&&x.every(svcPO))n+=x.length; else arr=false; } if(obj&&!svcPO(x))obj=false; if(!arr&&!obj)break; }
    if(arr&&n>=8){ const f=[]; for(const k of ks)for(const e of v[k])f.push(e); return {'\u0001G':ks,n:ks.map(k=>v[k].length),t:svcTab(f)}; }
    if(obj)return {'\u0001M':ks,t:svcTab(ks.map(k=>v[k]))}; }
  for(const k of ks){ const x=v[k]; if(x!==null&&typeof x==='object')v[k]=svcEnc(x); } return v; }
function svcUn(t){ const C=Object.create(null); for(const k in t.c)C[k]=svcDec(t.c[k]); const P=Object.create(null),out=new Array(t.s.length);
  for(let r=0;r<t.s.length;r++){ const ks=t.sh[t.s[r]],o={}; for(let q=0;q<ks.length;q++){ const k=ks[q],p=P[k]|0; o[k]=C[k][p]; P[k]=p+1; } out[r]=o; } return out; }
function svcDec(v){ if(v===null||typeof v!=='object')return v;
  if(Array.isArray(v)){ for(let i=0;i<v.length;i++){ const x=v[i]; if(x!==null&&typeof x==='object')v[i]=svcDec(x); } return v; }
  if('\u0001A' in v)return svcUn(v['\u0001A']);
  if('\u0001F' in v){ const R=svcUn(v.t),out=[]; let i=0; for(const n of v['\u0001F']){ out.push(R.slice(i,i+n)); i+=n; } return out; }
  if('\u0001G' in v){ const R=svcUn(v.t),o={},K=v['\u0001G']; let i=0; for(let j=0;j<K.length;j++){ o[K[j]]=R.slice(i,i+v.n[j]); i+=v.n[j]; } return o; }
  if('\u0001M' in v){ const R=svcUn(v.t),o={},K=v['\u0001M']; for(let j=0;j<K.length;j++)o[K[j]]=R[j]; return o; }
  for(const k in v){ const x=v[k]; if(x!==null&&typeof x==='object')v[k]=svcDec(x); } return v; }
/* parsed save -> G (plain saves pass through) */
function svcOpen(g){ return g&&typeof g==='object'&&g['\u0001v']===1?svcDec(g.d):g; }
/* JSON text of a save -> packed text; check=true also proves the round trip (Worker) and keeps the plain text if it differs */
function svcPack(j,check){ try{ const e=JSON.stringify({'\u0001v':1,d:svcEnc(JSON.parse(j))}); if(check&&JSON.stringify(svcOpen(JSON.parse(e)))!==j)return j; return e; }catch(err){ return j; } }
/* ===== Piecewise packing (cafe 12-12, iPhone tab killed on every inbox decision in a ~75-season save) =====
 svcPack(j) parses the whole save text, so the save Worker held the text, the parsed save, the packed text, a second parse and a
 second text at once (several times the save size). A save is packed one top-level key of G at a time instead: for G's own top
 level svcEnc only recurses into each value (svcTop proves the transforming shapes cannot apply), so encoding each value's text
 alone gives exactly the same packed text, and the round-trip check runs per piece. svcPiece also feeds the plain text to the save
 fingerprint (svcH* in ui/runtime/00_core.js). Self-contained like the block above apart from svcHAdd (copied into the save Worker with toString). */
/* first: first character of each value's JSON text. false = G's top level could take a table shape: pack the whole text instead */
function svcTop(keys,first){ for(const k of keys)if(svcBad(k))return false; if(keys.length<4)return true; let arr=true,obj=keys.length>=20; for(const c of first){ if(c!=='[')arr=false; if(c!=='{')obj=false; } return !arr&&!obj; }
function svcPre(pack){ return pack?JSON.stringify({'\u0001v':1}).slice(0,-1)+',"d":{':'{'; }
function svcEnd(pack){ return pack?'}}':'}'; }
/* A Worker feeds the fingerprint as pieces arrive. A synchronous save can
   pass null after fingerprinting its immutable texts for the unchanged check.
   Both paths verify the encoded text before it goes into the slot. */
function svcPiece(H,i,k,t,pack){
  const kp=(i?',':'')+JSON.stringify(k)+':';
  if(H){ svcHAdd(H,kp); svcHAdd(H,t); }
  if(!pack)return kp+t;
  try{ const e=JSON.stringify(svcEnc(JSON.parse(t))); if(JSON.stringify(svcDec(JSON.parse(e)))!==t)return null; return kp+e; }catch(err){ return null; } }
