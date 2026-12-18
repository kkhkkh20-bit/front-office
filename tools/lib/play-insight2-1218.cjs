/* 12-18 play insight part 2 probe for check-logic (T('[12-18 플레이 분석 2차] ...')) and tools/test/play-insight.test.cjs.
   Child process (ES modules + node:sqlite D1 shim), memoized:
   - client: src/ui/runtime/72_telemetry.js in a vm with a movable clock (profile, feature counts, reuse, cohort return, error groups, opt-out)
   - server: worker/index.js on a fake D1 (cohort retention, feature effect, grouped errors, export JSON/CSV/zip, 403, no device number or IP)
   - docs/claude/PLAY-INSIGHT-SCHEMA.md fields vs the export columns; admin sub-tabs rendered from the reply */
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const UID='uPROBE2dev42xyz', IP='203.0.113.88', KEY='s3cret';
function makeClient(root,tele,G){
  const src=fs.readFileSync(path.join(root,'src/ui/runtime/72_telemetry.js'),'utf8');
  const store=new Map(),beacons=[],fetches=[],off={v:Date.UTC(2026,11,18,3)-Date.now()}; /* pin day 1 to KST noon: with the wall clock, a run between 23:00 and 24:00 KST put "two days + 1h later" three KST days on (th [1,3], gap 3) */
  const RD=Date; class FD extends RD{ constructor(...a){ if(a.length)super(...a); else super(RD.now()+off.v); } static now(){ return RD.now()+off.v; } }
  const ctx={console,JSON,Math,Date:FD,Promise,Set,Map,Blob,TextEncoder,URLSearchParams,
    localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
    navigator:{webdriver:false,sendBeacon:(u,b)=>{beacons.push({u,b});return true;}},
    location:{hostname:'fronttime.example.dev',protocol:'https:',href:'https://fronttime.example.dev/'},
    document:{visibilityState:'visible',addEventListener(){},querySelector:()=>null,createElement:()=>({}),head:{appendChild(){}}},
    performance:{now:()=>1500},setTimeout:()=>0,fetch:(u,o)=>{fetches.push({u,o});return Promise.resolve({ok:true});},
    meta:()=>({tele,slots:{1:{},2:{}}}),setMeta(){},G:G||null,UI:{title:!G},A:{},render:()=>{},SLOT_IDS:[1,2,3,4,5,6,7,8,9,10],
    AUTO_AREAS:[['scout'],['inv'],['tro'],['ev']],autoOn:k=>k==='scout'||k==='inv'};
  ctx.window=ctx; ctx.addEventListener=()=>{};
  vm.createContext(ctx); vm.runInContext(src,ctx,{filename:'72_telemetry.js'}); ctx.gtag=()=>{}; ctx._teleL=1;
  const evs=async()=>{ const L=[]; for(const x of beacons.splice(0))L.push(...JSON.parse(await x.b.text()).ev); for(const f of fetches.splice(0))L.push(...JSON.parse(f.o.body).ev); return L; };
  return {ctx,store,off,evs,run:s=>vm.runInContext(s,ctx)};
}
async function client(root){
  const out={};
  /* a new device on day 1: one session with features, a mail click, two errors of one group, an advance; then back two days later */
  { const G={year:2027,startY:2026,gmP:{y0:2026},cfg:{hard:true},user:1,unemp:false};
    const C=makeClient(root,undefined,null); C.store.set('dsj_uid',UID);
    C.run(`teleEv('session_start',{});`); C.ctx.G=G; C.ctx.UI.title=false; /* the save opens after the title screen */
    C.run(`teleEv('screen',{from:'title',to:'home',dwell_s:3}); teleEv('screen',{from:'home',to:'trade:offer',dwell_s:9});
      teleEv('trade_propose',{done:true}); teleEv('trade_propose',{done:false}); teleEv('mail_action',{kind:'fa_offer',act:'accept'}); teleEv('deleg_set',{});
      teleEv('js_error',{msg:'Cannot read x of 12',src:'https://h.example/app.abc123de.js:10:5',fn:'render'}); teleEv('js_error',{msg:'Cannot read x of 99',src:'app.ff00aa11.js:77',fn:'render'});
      teleEv('advance',{mode:'week',days:7}); teleEv('session_end',{dur_s:120,last_screen:'trade:offer'},true);`);
    const e1=await C.evs(); out.day1=e1; out.prof1=JSON.parse(C.store.get('fo_tele_p')||'null');
    C.off.v+=2*86400e3+3600e3;
    C.run(`teleSrvStart(); teleEv('screen',{from:'title',to:'home',dwell_s:2}); teleEv('trade_propose',{done:false}); teleEv('session_end',{dur_s:30,last_screen:'home'},true);`);
    out.day3=await C.evs(); out.prof3=JSON.parse(C.store.get('fo_tele_p')||'null');
    out.keys=[...new Set([...out.day1,...out.day3].flatMap(e=>Object.keys(e)))].sort();
    out.errKeys=['Cannot read x of 12|https://h.example/app.abc123de.js:10:5|render','Cannot read x of 99|app.ff00aa11.js:77|render','boom at 0x1f2e in https://x.example/a?b=1|promise|','stop|match3d-loader.js:4|'].map(s=>{ const [m,src,fn]=s.split('|'); return {m,src,fn,k:C.run('teleErrKey('+JSON.stringify(m)+','+JSON.stringify(src)+','+JSON.stringify(fn)+')')}; }); }
  /* an old device (saves before this feature): no cohort and no first-advance record */
  { const C=makeClient(root,undefined,null); C.store.set('dsj_uid',UID); C.store.set('fo_tele_s','1');
    C.run(`teleEv('session_start',{}); teleEv('advance',{mode:'day',days:1}); teleEv('session_end',{dur_s:20,last_screen:'home'},true);`);
    out.old=(await C.evs()).map(e=>e.n); }
  /* off: nothing leaves and no profile is kept */
  { const C=makeClient(root,false,{year:2027,startY:2026,cfg:{},user:1});
    C.run(`teleEv('session_start',{}); teleEv('trade_propose',{done:true}); teleEv('screen',{from:'home',to:'trade',dwell_s:3}); teleEv('js_error',{msg:'boom',src:'a.js:1'}); teleEv('session_end',{dur_s:5,last_screen:'trade'},true); try{ teleDay(true); teleSrvFlush(true); }catch(e){}`);
    out.off={sent:(await C.evs()).length,prof:C.store.has('fo_tele_p'),q:C.run('TSV.q.length')}; }
  out.feat=makeClient(root,undefined,null).run('JSON.stringify(TSV_FEAT)');
  return out;
}
async function server(root){
  const {makeD1,hasSqlite}=require('./d1-shim.cjs'); if(!hasSqlite)return {skip:'node:sqlite'};
  const imp=f=>import(require('node:url').pathToFileURL(path.join(root,f)).href);
  const W=await imp('worker/index.js'),V=await imp('worker/v1/index.js'),RL=await imp('worker/v1/ratelimit.js'),IN=await imp('worker/v1/insight.js'),I2=await imp('worker/v1/insight2.js');
  V._v1Reset(); RL._resetRL(); IN._teleReset();
  const DB=makeD1(), env={DB,CUP_ADMIN:KEY}, DAY=86400e3, T0=Date.UTC(2026,11,18,3), clock={now:T0}, ORIGIN='https://fronttime.example.dev';
  let ipn=0; const J=async(m,p,b,h={})=>{ const r=await W.handle(new Request(ORIGIN+p,{method:m,body:b==null?undefined:JSON.stringify(b),headers:Object.assign({Origin:ORIGIN,'CF-Connecting-IP':h.ip||IP,'Content-Type':'application/json'},h.auth?{Authorization:h.auth}:{})}),env,clock.now); const buf=Buffer.from(await r.arrayBuffer()); let j={}; try{ j=JSON.parse(buf.toString('utf8')); }catch(e){}
    return Object.assign(j,{_s:r.status,_t:buf.toString('utf8'),_b:buf,_h:Object.fromEntries(r.headers)}); };
  const post=(d,ev,at,ver='0.9-aaaaaaa')=>{ clock.now=at; return J('POST','/api/v1/tele',{v:1,d,ver,ev},{ip:'198.51.100.'+(++ipn%250)}); };
  const out={posts:[]};
  /* retention: cohort 2026-11-30 (4 devices; back after 1 day: 3, 3 days: 2, 7 days: 1) and 2026-12-14 (2 devices, 1 back after a day) */
  const A=['uCohA1xxxx','uCohA2xxxx','uCohA3xxxx','uCohA4xxxx'], B=['uCohB1xxxx','uCohB2xxxx'];
  for(const [i,d] of A.entries()){ out.posts.push((await post(d,[{n:'rt',w:'2026-11-30',v:'0.9-aaaaaaa',th:[0]}],T0-17*DAY)).
    _s); const th=[[1,3,7],[1,3],[1],[]][i]; if(th.length)out.posts.push((await post(d,[{n:'rt',w:'2026-11-30',v:'0.9-aaaaaaa',th}],T0-8*DAY))._s); }
  for(const [i,d] of B.entries()){ out.posts.push((await post(d,[{n:'rt',w:'2026-12-14',v:'0.9-bbbbbbb',th:[0]}],T0-3*DAY,'0.9-bbbbbbb'))._s); if(!i)out.posts.push((await post(d,[{n:'rt',w:'2026-12-14',v:'0.9-bbbbbbb',th:[1]}],T0-2*DAY,'0.9-bbbbbbb'))._s); }
  /* feature effect: on 12-10 device E1 had used trade_offer (mask 1), E2 not (mask 0); E1 came back the next day */
  const E1='uEffect1xx', E2='uEffect2xx', P='3.1.d.2_3.2.hard.base.week.26_50';
  out.posts.push((await post(E1,[{n:'pd',a:'1',b:P},{n:'pt',a:'1',w:600}],T0-8*DAY))._s, (await post(E2,[{n:'pd',a:'0',b:'1.0.a.1.1.norm.roster.day.0'},{n:'pt',a:'0',w:60}],T0-8*DAY))._s);
  out.posts.push((await post(E1,[{n:'pr',a:'1',g:1},{n:'pd',a:'1',b:P}],T0-7*DAY))._s);
  /* today: features, mail, paths, first advance, errors (two builds/lines of one fault, both first hits), bad input */
  const U='uToday1xxx', U2='uToday2xxx';
  out.posts.push((await post(U,[{n:'start'},{n:'fc',c:{trade_offer:3,deleg:1,bogus:9}},{n:'fn',k:'trade_offer',r:0},{n:'fn',k:'trade_offer',r:1},{n:'sv',s:'trade',r:0},{n:'sv',s:'trade',r:1},{n:'sv',s:'a:b',r:0},
    {n:'mc',c:{'fa_offer|accept':2,'bad kind|x':1}},{n:'fa',w:200,p:['home','roster','inbox']},
    {n:'err',m:'Cannot read x of 12',src:'https://h.example/app.abc123de.js:10:5',fn:'render',s:'home',f:1,g:1,t:['home','advance','trade']},
    {n:'ee',m:'Cannot read x of 12',src:'app.abc123de.js:10',fn:'render'},
    {n:'end',s:'trade',w:10,y:'y1:pre',t:['home','advance','trade'],p:['home','trade:offer','trade']},{n:'pd',a:'zzzzzzz',b:P},{n:'pd',a:'1',b:'9.9.9'},{n:'rt',w:'not-a-week',th:[0]}],T0,'0.9-bbbbbbb'))._s);
  out.posts.push((await post(U2,[{n:'err',m:'Cannot read x of 99',src:'app.ff00aa11.js:77',fn:'render',s:'league:stand',f:1,g:1,t:['league','advance']}],T0+1000,'0.9-bbbbbbb'))._s);
  clock.now=T0+5000;
  out.rawAll=JSON.stringify(DB._sqlite.prepare('SELECT * FROM tele_daily').all())+JSON.stringify(DB._sqlite.prepare('SELECT * FROM tele_dev').all());
  out.prRow=DB._sqlite.prepare("SELECT day,a,b,n FROM tele_daily WHERE k='pr'").all().map(r=>Object.assign({},r));
  out.noKey=(await J('GET','/api/v1/admin/insight/export?days=30&format=json'))._s;
  out.wrongKey=(await J('GET','/api/v1/admin/insight/export?days=30&format=zip',null,{auth:'Bearer nope'}))._s;
  out.noKeyView=(await J('GET','/api/v1/admin/insight?days=90'))._s;
  const auth={auth:'Bearer '+KEY};
  const R=await J('GET','/api/v1/admin/insight?days=30',null,auth); out.view={s:R._s,key3:R.key3,tables:R.tables,text:R._t};
  const R7=await J('GET','/api/v1/admin/insight?days=7',null,auth); out.view7={key3:R7.key3,effect:R7.tables&&R7.tables.feature_effect};
  const X=await J('GET','/api/v1/admin/insight/export?days=30&format=json',null,auth); out.json={s:X._s,cols:X.columns,tables:X.tables,text:X._t,cd:X._h['content-disposition']};
  out.csv={};
  for(const t of Object.keys(I2.EXPORT_COLS)){ const c=await J('GET','/api/v1/admin/insight/export?days=30&format=csv&table='+t,null,auth); out.csv[t]={s:c._s,head:c._t.replace(/^\ufeff/,'').split('\n')[0],type:c._h['content-type'],text:c._t}; }
  out.badTable=(await J('GET','/api/v1/admin/insight/export?days=30&format=csv&table=nope',null,auth))._s;
  const Z=await J('GET','/api/v1/admin/insight/export?days=90&format=zip',null,auth); const zs=Z._b.toString('latin1');
  out.zip={s:Z._s,type:Z._h['content-type'],pk:zs.slice(0,2)==='PK',names:[...zs.matchAll(/PK\x03\x04[\s\S]{26}/g)].map(m=>{ const i=m.index, n=Z._b.readUInt16LE(i+26); return zs.slice(i+30,i+30+n); }),text:zs};
  out.cols=I2.EXPORT_COLS; out.feats=I2.FEATS;
  out.errKeys=['Cannot read x of 12|https://h.example/app.abc123de.js:10:5|render','Cannot read x of 99|app.ff00aa11.js:77|render','boom at 0x1f2e in https://x.example/a?b=1|promise|','stop|match3d-loader.js:4|'].map(s=>{ const [m,src,fn]=s.split('|'); return I2.errKey(m,src,fn); });
  /* admin sub-tabs rendered from the reply */
  { const ctx={A:{},UI:{},ADM:{key:'k'},TITLE:{home:'홈',trade:'트레이드',inbox:'소식함',roster:'선수단',league:'리그'},esc:x=>String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),ldaApi:async()=>({r:{ok:false,status:500},j:{}}),ldaAgo:()=>'방금',render:()=>{},setTimeout:()=>0,URLSearchParams};
    vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(root,'src/ui/cup/05_play_insight.js'),'utf8')+';PIX.d=__d;PIX.st="ok";',Object.assign(ctx,{__d:JSON.parse(R._t)}));
    out.subs={}; for(const k of ['flow','use','eff','ret','err','exp']){ vm.runInContext('PIX.sub='+JSON.stringify(k),ctx); out.subs[k]=vm.runInContext('playInsightView()',ctx); } }
  return out;
}
function doc(root){ const t=fs.readFileSync(path.join(root,'docs/claude/PLAY-INSIGHT-SCHEMA.md'),'utf8'), out={};
  for(const sec of t.split(/^### /m).slice(1)){ const name=sec.split('\n')[0].trim(); out[name]=[...sec.matchAll(/^\| `([a-z0-9_]+)` \|/gm)].map(m=>m[1]); }
  return {tables:out,text:t}; }
async function probe(root){ const r={}; try{ r.client=await client(root); }catch(e){ r.client={err:String(e&&e.stack||e)}; } try{ r.server=await server(root); }catch(e){ r.server={err:String(e&&e.stack||e)}; }
  try{ r.doc=doc(root); }catch(e){ r.doc={err:String(e)}; } r.UID=UID; r.IP=IP; return r; }
if(require.main===module&&process.argv[2]==='run'){ probe(process.argv[3]).then(r=>process.stdout.write(JSON.stringify(r)),e=>process.stdout.write(JSON.stringify({err:String(e&&e.stack||e)}))); }
let memo=null;
module.exports=root=>memo||(memo=JSON.parse(execFileSync(process.execPath,[__filename,'run',root],{encoding:'utf8',timeout:90000,maxBuffer:64e6})));
module.exports.probe=probe;
