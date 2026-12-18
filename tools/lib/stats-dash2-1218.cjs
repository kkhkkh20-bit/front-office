/* 12-18 stats dashboard part 2 probe for check-logic (T('[12-18 통계 대시보드 2차] ...')).
   Child process (ES modules + node:sqlite D1 shim), memoized:
   - server: worker/index.js on a fake D1 with two versions and error groups on several days; /stats pages, admin insight with and without the key
   - client: the served /stats/app.js run in a vm with the admin reply; GA4 summary answered by a fake fetch (ok) or failing (fail);
     every page rendered, AI text and the error fix-request text collected */
const path=require('node:path'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const UID='uDASH2dev77abc', IP='203.0.113.77', KEY='d2s3cret', ORIGIN='https://fronttime.example.dev', GA='https://kkhkkh20-bit.github.io/frontga4/';
const DAY=86400e3, T0=Date.UTC(2026,11,18,3);
const kst=t=>new Date(t+9*3600e3).toISOString().slice(0,10);
/* 12-19 part 3: all 37 frontga4 files + brief.md, real shapes (was meta/summary/daily/realtime/daily_newret/brief only) */
function gaFiles(){ return require('./stats-ga4-fixture-1219.cjs').make(kst(T0),60); }
async function server(root){
  const {makeD1,hasSqlite}=require('./d1-shim.cjs'); if(!hasSqlite)return {skip:'node:sqlite'};
  const imp=f=>import(require('node:url').pathToFileURL(path.join(root,f)).href);
  const W=await imp('worker/index.js'),V=await imp('worker/v1/index.js'),RL=await imp('worker/v1/ratelimit.js'),IN=await imp('worker/v1/insight.js');
  V._v1Reset(); RL._resetRL(); IN._teleReset();
  const env={DB:makeD1(),CUP_ADMIN:KEY}, clock={now:T0}; let ipn=0;
  const J=async(m,p,b,h={})=>{ const r=await W.handle(new Request(ORIGIN+p,{method:m,body:b==null?undefined:JSON.stringify(b),headers:Object.assign({Origin:ORIGIN,'CF-Connecting-IP':h.ip||IP,'Content-Type':'application/json'},h.auth?{Authorization:h.auth}:{})}),env,clock.now);
    const t=Buffer.from(await r.arrayBuffer()).toString('utf8'); let j={}; try{ j=JSON.parse(t); }catch(e){} return {s:r.status,t,j,h:Object.fromEntries(r.headers)}; };
  const post=(d,ev,at,ver)=>{ clock.now=at; return J('POST','/api/v1/tele',{v:1,d,ver,ev},{ip:'198.51.100.'+(++ipn%250)}); };
  const out={posts:[]};
  /* 'old fault' in both versions (first in OLD 9 days ago, last in NEW yesterday); 'new fault' only in NEW; sessions on 40 days for the previous-period series */
  for(let d=40;d>=1;d--){ const ver=d>3?'0.9-aaaaaaa':'0.9-bbbbbbb';
    for(let i=0;i<3;i++){ const ev=[{n:'start'},{n:'f',k:'title'}];
      if((d===9||d===5||d===1)&&i<2)ev.push({n:'err',m:'old fault at 12',src:'app.js:5',fn:'render',s:'home',f:1,g:1,t:['home','advance','trade_propose']});
      if(d<=2&&i===0)ev.push({n:'err',m:'new fault '+UID,src:'ui.93b5b1ac770d.js:173',fn:'teamRec',s:'league:stand',f:1,g:1});
      ev.push({n:'end',s:['home','inbox','roster:list','trade','league:stand','staff','cal','me','club:fin','scout','train','overseas:mlb'][(i*5+d)%12],w:40,y:'y1:pre',t:['home','advance','inbox']});
      out.posts.push((await post(UID+'n'+i+'d'+d,ev,T0-d*DAY,ver)).s); } }
  clock.now=T0;
  out.noKey=(await J('GET','/api/v1/admin/insight?days=7')).s; out.wrongKey=(await J('GET','/api/v1/admin/insight?days=7',null,{auth:'Bearer nope'})).s;
  out.noKeyExport=(await J('GET','/api/v1/admin/insight/export?days=7&format=json')).s;
  const R14=await J('GET','/api/v1/admin/insight?days=14',null,{auth:'Bearer '+KEY}); out.d14={s:R14.s,days:R14.j.days}; /* 12-19: 14-day chip */
  const R=await J('GET','/api/v1/admin/insight?days=30',null,{auth:'Bearer '+KEY}); out.reply={s:R.s,j:R.j,len:R.t.length};
  out.pages={}; for(const p of ['/stats','/stats/','/stats/lib.js','/stats/ga4.js','/stats/app.js','/stats/app.css']){ const r=await J('GET',p); out.pages[p]={s:r.s,robots:r.h['x-robots-tag']||'',csp:r.h['content-security-policy']||'',body:r.t}; }
  return out;
}
/* run the served client in a vm; ga: 'ok' answers the frontga4 files, 'fail' rejects every GA4 request */
async function client(js,reply,ga,pre){
  const store=new Map(), root={innerHTML:''}, reqs=[], noop=()=>{};
  const el=()=>({style:{},setAttribute:noop,removeAttribute:noop,appendChild:noop,dataset:{}});
  const files=gaFiles();
  const ctx={URL,Blob,console,JSON,Math,Date,Promise,Object,Array,String,Number,RegExp,Error,isNaN,encodeURIComponent,setTimeout:()=>0,clearTimeout:noop,innerWidth:1366,innerHeight:768,navigator:{},
    localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
    location:{hash:'',origin:ORIGIN},
    document:{getElementById:id=>id==='app'?root:null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,createElement:el,body:{appendChild:noop},documentElement:{setAttribute:noop,removeAttribute:noop,getAttribute:()=>null}},
    fetch:(u,o)=>{ reqs.push({u:String(u),o:o||{}}); if(String(u).indexOf(GA)!==0)return Promise.reject(new Error('offline'));
      if(ga!=='ok')return Promise.reject(new TypeError('Failed to fetch')); const k=String(u).slice(GA.length).split('?')[0], b=files[k];
      return Promise.resolve(b==null?{ok:false,status:404}:{ok:true,status:200,json:()=>Promise.resolve(JSON.parse(JSON.stringify(b))),text:()=>Promise.resolve(String(b))}); }};
  ctx.window=ctx; ctx.addEventListener=noop; vm.createContext(ctx);
  (pre||[]).forEach((c,i)=>vm.runInContext(c,ctx,{filename:'stats-pre'+i+'.js'})); /* 12-19: /stats/lib.js and /stats/ga4.js load before app.js */
  vm.runInContext(js,ctx,{filename:'stats-app.js'});
  const run=s=>vm.runInContext(s,ctx);
  ctx.__reply=reply; run('__stats.key="k"; __stats.d=__reply; __stats.st="ok";');
  await run('__statsT.gaLoad()');
  const out={ga:run('__stats.ga.st'),pages:{},reqs:reqs.map(r=>({u:r.u,cred:r.o.credentials||'',hdr:JSON.stringify(r.o.headers||{})}))};
  for(const p of run('Object.keys(__statsT.pages)')){ run('__stats.page='+JSON.stringify(p)); out.pages[p]=run('__statsT.shell()'); }
  run('__stats.page="err"; __stats.escr="league:stand"'); out.errScr=run('__statsT.shell()'); out.errScrN=run('__statsT.errList().length'); run('__stats.escr=""');
  out.ask=run('__statsT.askText()'); out.csv=run('__stats.page="err"; __statsT.shell(); __statsT.csvOf("errs")'); out.gins=JSON.parse(run('JSON.stringify(__statsT.gaIns())')); out.menu=JSON.parse(run('JSON.stringify(__statsT.menu)')); out.fix=run('__stats.d.tables.errors.map(function(e){ return __statsT.fixText(e); })');
  return out;
}
async function probe(root){ const r={UID,IP,KEY,GA};
  try{ r.server=await server(root); }catch(e){ r.server={err:String(e&&e.stack||e)}; return r; }
  if(r.server.skip)return r;
  const js=r.server.pages['/stats/app.js'].body;
  for(const ga of ['ok','fail']){ try{ r['client_'+ga]=await client(js,r.server.reply.j,ga,[r.server.pages['/stats/lib.js'].body,r.server.pages['/stats/ga4.js'].body]); }catch(e){ r['client_'+ga]={err:String(e&&e.stack||e)}; } }
  return r; }
if(require.main===module&&process.argv[2]==='run'){ probe(process.argv[3]).then(r=>process.stdout.write(JSON.stringify(r)),e=>process.stdout.write(JSON.stringify({err:String(e&&e.stack||e)}))); }
let memo=null;
module.exports=root=>memo||(memo=JSON.parse(execFileSync(process.execPath,[__filename,'run',root],{encoding:'utf8',timeout:120000,maxBuffer:64e6})));
module.exports.probe=probe;
