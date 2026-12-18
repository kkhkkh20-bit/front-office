/* 12-18 play insight probe for check-logic (T('[12-18 플레이 분석] ...')) and tools/test/play-insight.test.cjs.
   Runs in a child process because the worker side is async (ES modules + node:sqlite D1 shim):
   - client: src/ui/runtime/72_telemetry.js in a vm with browser stubs (opt-out, error de-dup, payload fields)
   - server: worker/index.js on a fake D1 (ingest by day, admin 403, reply without device number / hash / IP) */
const path=require('node:path'),{execFileSync}=require('node:child_process');
const UID='uPROBE7dev42xyz', UID2='uOTHER9dev77abc', IP='203.0.113.77';
async function client(root){
  const fs=require('node:fs'),vm=require('node:vm');
  const src=fs.readFileSync(path.join(root,'src/ui/runtime/72_telemetry.js'),'utf8');
  const make=(tele)=>{
    const store=new Map(),beacons=[],fetches=[],gaEv=[];
    const ctx={console,JSON,Math,Date,Promise,Set,Map,Blob,TextEncoder,URLSearchParams,
      localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
      navigator:{webdriver:false,sendBeacon:(u,b)=>{beacons.push({u,b});return true;}},
      location:{hostname:'fronttime.example.dev',protocol:'https:',href:'https://fronttime.example.dev/'},
      document:{visibilityState:'visible',addEventListener(){},querySelector:()=>null,createElement:()=>({}),head:{appendChild(){}}},
      performance:{now:()=>1500},setTimeout:()=>0,
      fetch:(u,o)=>{fetches.push({u,o});return Promise.resolve({ok:true});},
      meta:()=>({tele}),setMeta(){},G:null,UI:{title:true},A:{},render:()=>{}};
    ctx.window=ctx; ctx.addEventListener=()=>{};
    vm.createContext(ctx); vm.runInContext(src,ctx,{filename:'72_telemetry.js'});
    ctx.gtag=(...a)=>gaEv.push(a); ctx._teleL=1; /* GA loader already ran */
    return {ctx,store,beacons,fetches,gaEv,run:s=>vm.runInContext(s,ctx)};
  };
  const out={};
  /* on: two identical errors in one session are sent once; other kinds pass through */
  { const C=make(undefined); C.store.set('dsj_uid',UID);
    C.run(`teleEv('session_start',{}); teleEv('js_error',{msg:'boom at x',src:'a.js:10'}); teleEv('js_error',{msg:'boom at x',src:'a.js:10'}); teleEv('js_error',{msg:'other',src:'b.js:2'});
      teleEv('screen',{from:'home',to:'inbox',dwell_s:12}); teleEv('advance',{mode:'day',days:1}); teleEv('session_end',{dur_s:40,last_screen:'inbox'},true);`);
    const bodies=[]; for(const x of C.beacons)bodies.push({u:x.u,j:JSON.parse(await x.b.text())}); for(const f of C.fetches)bodies.push({u:f.u,j:JSON.parse(f.o.body)});
    const ev=bodies.flatMap(b=>b.j.ev);
    out.on={urls:[...new Set(bodies.map(b=>b.u))],n:bodies.length,errN:ev.filter(e=>e.n==='err').length,boomN:ev.filter(e=>e.n==='err'&&e.m==='boom at x').length,kinds:[...new Set(ev.map(e=>e.n))].sort(),
      keys:[...new Set(ev.flatMap(e=>Object.keys(e)))].sort(),top:[...new Set(bodies.flatMap(b=>Object.keys(b.j)))].sort(),uid:bodies.every(b=>b.j.d===UID),end:ev.find(e=>e.n==='end')||null,ga:C.gaEv.length};
    /* a new session (shown again after hidden) may send the same error once more */
    C.beacons.length=0; C.fetches.length=0;
    C.run(`teleSrvStart(); teleEv('js_error',{msg:'boom at x',src:'a.js:10'}); teleSrvFlush(true);`);
    const ev2=[]; for(const x of C.beacons)ev2.push(...JSON.parse(await x.b.text()).ev); for(const f of C.fetches)ev2.push(...JSON.parse(f.o.body).ev);
    out.on.next=ev2.filter(e=>e.n==='err').length; out.on.back=ev2.filter(e=>e.n==='back').map(e=>e.s); }
  /* off: the settings switch stops both GA and the game server */
  { const C=make(false); C.store.set('dsj_uid',UID);
    C.run(`teleEv('session_start',{}); teleEv('js_error',{msg:'boom',src:'a.js:1'}); teleEv('screen',{from:'home',to:'inbox',dwell_s:3}); teleEv('session_end',{dur_s:5,last_screen:'inbox'},true); try{ teleSrv({n:'start'}); teleSrvFlush(true); teleSrvFlush(false); }catch(e){}`);
    out.off={beacons:C.beacons.length,fetches:C.fetches.length,ga:C.gaEv.length,q:C.run('TSV.q.length')}; }
  /* privacy text names the game server and says switching off stops both */
  { const C=make(undefined); out.privacy=C.run('telePrivacyTxt()'); }
  return out;
}
async function server(root){
  const {makeD1,hasSqlite}=require('./d1-shim.cjs'); if(!hasSqlite)return {skip:'node:sqlite'};
  const imp=f=>import(require('node:url').pathToFileURL(path.join(root,f)).href);
  const W=await imp('worker/index.js'),V=await imp('worker/v1/index.js'),RL=await imp('worker/v1/ratelimit.js'),IN=await imp('worker/v1/insight.js');
  V._v1Reset(); RL._resetRL(); IN._teleReset();
  const DB=makeD1(), env={DB,CUP_ADMIN:'s3cret'}, clock={now:Date.UTC(2026,11,17,3)}, ORIGIN='https://fronttime.example.dev';
  const J=async(m,p,b,h={})=>{ const r=await W.handle(new Request(ORIGIN+p,{method:m,body:b==null?undefined:JSON.stringify(b),headers:Object.assign({Origin:ORIGIN,'CF-Connecting-IP':IP,'Content-Type':'application/json'},h)}),env,clock.now); clock.now+=1000; const t=await r.text(); let j={}; try{ j=JSON.parse(t); }catch(e){} return Object.assign(j,{_s:r.status,_t:t}); };
  const sql=(q,...a)=>DB._sqlite.prepare(q).all(...a).map(r=>Object.assign({},r));
  const out={};
  const b1={v:1,d:UID,ver:'0.9-aaaaaaa',ev:[{n:'start'},{n:'f',k:'title',s1:1},{n:'f',k:'team_pick',s1:1},{n:'sc',s:'home',w:12},{n:'end',s:'inbox',w:200,y:'y1:pre',t:['home','advance','inbox']},{n:'err',m:'boom at x',src:'a.js:10',s:'inbox',f:1},{n:'boot',k:'ok'},{n:'zzz',free:'자유 입력'},{n:'sc',s:'<b>',w:3}]};
  out.post1=(await J('POST','/api/v1/tele',b1))._s;
  out.post2=(await J('POST','/api/v1/tele',{v:1,d:UID,ver:'0.9-aaaaaaa',ev:[{n:'start'},{n:'back',s:'inbox',y:'y1:pre'},{n:'sc',s:'home',w:5},{n:'end',s:'home',w:3,y:'y1:season',t:['inbox','home']},{n:'err',m:'boom at x',src:'a.js:10',s:'inbox',f:0}]}))._s;
  out.post3=(await J('POST','/api/v1/tele',{v:1,d:UID2,ver:'0.9-aaaaaaa',ev:[{n:'start'},{n:'end',s:'inbox',w:30,y:'y1:pre',t:['home']}]}))._s;
  out.bad=(await J('POST','/api/v1/tele',{v:1,d:'x',ev:[]}))._s;
  const d1=sql("SELECT day,ver,k,a,b,n,s FROM tele_daily WHERE k!='w' ORDER BY day,k,a,b");
  clock.now+=86400e3;
  out.post4=(await J('POST','/api/v1/tele',{v:1,d:UID,ver:'0.9-bbbbbbb',ev:[{n:'start'},{n:'err',m:'fresh fail',src:'c.js:3',s:'home',f:1},{n:'end',s:'inbox',w:9,y:'y1:pre'}]}))._s;
  const all=sql("SELECT day,ver,k,a,b,n,s FROM tele_daily WHERE k!='w' ORDER BY day,k,a,b");
  const days=[...new Set(all.map(r=>r.day))];
  const pick=(day,k,a='',b='')=>all.filter(r=>r.day===day&&r.k===k&&r.a===a&&r.b===b).reduce((x,r)=>({n:x.n+r.n,s:x.s+r.s}),{n:0,s:0});
  out.days=days; out.rows1=d1.length;
  out.day1={sess:pick(days[0],'sess').n,dev:pick(days[0],'dev').n,endInbox:pick(days[0],'end','inbox').n,backInbox:pick(days[0],'back','inbox').n,err:pick(days[0],'err','boom at x','a.js:10|inbox'),yr:pick(days[0],'yr','y1:pre').n,dwHomeB:pick(days[0],'dw','home','b').n,stuck:pick(days[0],'stuck','inbox').n,bad:all.filter(r=>/자유|zzz|<b>/.test(r.a+r.b)).length};
  out.day2={sess:pick(days[1],'sess').n,dev:pick(days[1],'dev').n};
  out.devRows=sql('SELECT day,h FROM tele_dev'); out.rawUid=JSON.stringify(sql('SELECT * FROM tele_dev'))+JSON.stringify(sql('SELECT * FROM tele_daily'));
  out.noKey=(await J('GET','/api/v1/admin/insight?days=7'))._s;
  out.wrongKey=(await J('GET','/api/v1/admin/insight?days=7',null,{Authorization:'Bearer nope'}))._s;
  const A=await J('GET','/api/v1/admin/insight?days=7',null,{Authorization:'Bearer s3cret'});
  out.admin={s:A._s,text:A._t,stops:A.stops,funnel:A.funnel,years:A.years,errors:A.errors,summary:A.summary,latest:A.latest,vers:A.vers,boot:A.boot,totals:A.totals};
  out.adminVer=(await J('GET','/api/v1/admin/insight?days=30&ver=0.9-aaaaaaa',null,{Authorization:'Bearer s3cret'})).errors;
  /* admin screen (05_play_insight.js) rendered from this reply */
  { const fs=require('node:fs'),vm=require('node:vm'); const ctx={A:{},UI:{},TITLE:{home:'홈',inbox:'소식함'},esc:x=>String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),ldaApi:async()=>({r:{ok:false,status:500},j:{}}),ldaAgo:()=>'방금',render:()=>{},setTimeout:()=>0,URLSearchParams};
    vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(root,'src/ui/cup/05_play_insight.js'),'utf8')+';PIX.d=__d;PIX.st="ok";',Object.assign(ctx,{__d:JSON.parse(A._t)}));
    out.view=vm.runInContext('playInsightView()',ctx); }
  /* 90-day retention */
  clock.now+=91*86400e3; await IN.teleClean(env.DB,clock.now); out.afterClean=sql('SELECT COUNT(*) AS n FROM tele_daily')[0].n;
  return out;
}
async function probe(root){ const r={}; try{ r.client=await client(root); }catch(e){ r.client={err:String(e&&e.stack||e)}; } try{ r.server=await server(root); }catch(e){ r.server={err:String(e&&e.stack||e)}; } r.UID=UID; r.UID2=UID2; r.IP=IP; return r; }
if(require.main===module&&process.argv[2]==='run'){ probe(process.argv[3]).then(r=>process.stdout.write(JSON.stringify(r)),e=>process.stdout.write(JSON.stringify({err:String(e&&e.stack||e)}))); }
let memo=null;
module.exports=root=>memo||(memo=JSON.parse(execFileSync(process.execPath,[__filename,'run',root],{encoding:'utf8',timeout:60000,maxBuffer:32e6})));
module.exports.probe=probe;
