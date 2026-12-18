/* 12-18 stats dashboard part 2 probe for check-logic (T('[12-18 통계 대시보드 2차] ...')).
   Child process (ES modules + node:sqlite D1 shim), memoized:
   - server: worker/index.js on a fake D1 with two versions and error groups on several days; /stats pages, admin insight with and without the key
   - client: the served /stats/app.js run in a vm with the admin reply; GA4 summary answered by a fake fetch (ok) or failing (fail);
     every page rendered, AI text and the error fix-request text collected */
const path=require('node:path'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const UID='uDASH2dev77abc', IP='203.0.113.77', KEY='d2s3cret', ORIGIN='https://fronttime.example.dev', GA='https://kkhkkh20-bit.github.io/frontga4/';
const DAY=86400e3, T0=Date.UTC(2026,11,18,3);
const kst=t=>new Date(t+9*3600e3).toISOString().slice(0,10);
function gaFiles(){ const days=Array.from({length:60},(x,i)=>kst(T0-(59-i)*DAY));
  return {'data/meta.json':[{updated_at:kst(T0)+'T11:57+09:00',start:days[0],end:kst(T0),property:'0',realtime_users:17}],'data/summary.json':[{active_users:4321,new_users:4000,sessions:9000,avg_engagement_sec_per_session:1200,event_count:1,bounce_rate_pct:19.5}],
    'data/daily.json':days.map((d,i)=>({date:d,active_users:200+i,new_users:80+i,sessions:500,avg_engagement_sec_per_session:900})),'data/realtime.json':Array.from({length:30},(x,i)=>({minutes_ago:29-i,users:10+i%5})),
    'data/daily_newret.json':days.map((d,i)=>({date:d,new:80+i,returning:120+i})),
    'brief.md':'# 요약\n\n## 한 줄 요약\n지금까지 4,321명이 다녀갔습니다.\n\n## 지표\n- 누적 방문자: 4,321명\n\n## 핵심 발견 (중요한 순, 1개)\n\n1. [문제] **첫 화면 이탈이 큽니다**\n   설명\n\n## 표\n'}; }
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
  const R=await J('GET','/api/v1/admin/insight?days=30',null,{auth:'Bearer '+KEY}); out.reply={s:R.s,j:R.j,len:R.t.length};
  out.pages={}; for(const p of ['/stats','/stats/','/stats/app.js','/stats/app.css']){ const r=await J('GET',p); out.pages[p]={s:r.s,robots:r.h['x-robots-tag']||'',csp:r.h['content-security-policy']||'',body:r.t}; }
  return out;
}
/* run the served client in a vm; ga: 'ok' answers the frontga4 files, 'fail' rejects every GA4 request */
async function client(js,reply,ga){
  const store=new Map(), root={innerHTML:''}, reqs=[], noop=()=>{};
  const el=()=>({style:{},setAttribute:noop,removeAttribute:noop,appendChild:noop,dataset:{}});
  const files=gaFiles();
  const ctx={console,JSON,Math,Date,Promise,Object,Array,String,Number,RegExp,Error,isNaN,encodeURIComponent,setTimeout:()=>0,clearTimeout:noop,innerWidth:1366,innerHeight:768,navigator:{},
    localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
    location:{hash:'',origin:ORIGIN},
    document:{getElementById:id=>id==='app'?root:null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,createElement:el,body:{appendChild:noop},documentElement:{setAttribute:noop,removeAttribute:noop,getAttribute:()=>null}},
    fetch:(u,o)=>{ reqs.push({u:String(u),o:o||{}}); if(String(u).indexOf(GA)!==0)return Promise.reject(new Error('offline'));
      if(ga!=='ok')return Promise.reject(new TypeError('Failed to fetch')); const k=String(u).slice(GA.length).split('?')[0], b=files[k];
      return Promise.resolve(b==null?{ok:false,status:404}:{ok:true,status:200,json:()=>Promise.resolve(JSON.parse(JSON.stringify(b))),text:()=>Promise.resolve(String(b))}); }};
  ctx.window=ctx; ctx.addEventListener=noop; vm.createContext(ctx);
  vm.runInContext(js,ctx,{filename:'stats-app.js'});
  const run=s=>vm.runInContext(s,ctx);
  ctx.__reply=reply; run('__stats.key="k"; __stats.d=__reply; __stats.st="ok";');
  await run('__statsT.gaLoad()');
  const out={ga:run('__stats.ga.st'),pages:{},reqs:reqs.map(r=>({u:r.u,cred:r.o.credentials||'',hdr:JSON.stringify(r.o.headers||{})}))};
  for(const p of run('Object.keys(__statsT.pages)')){ run('__stats.page='+JSON.stringify(p)); out.pages[p]=run('__statsT.shell()'); }
  run('__stats.page="err"; __stats.escr="league:stand"'); out.errScr=run('__statsT.shell()'); out.errScrN=run('__statsT.errList().length'); run('__stats.escr=""');
  out.ask=run('__statsT.askText()'); out.fix=run('__stats.d.tables.errors.map(function(e){ return __statsT.fixText(e); })');
  return out;
}
async function probe(root){ const r={UID,IP,KEY,GA};
  try{ r.server=await server(root); }catch(e){ r.server={err:String(e&&e.stack||e)}; return r; }
  if(r.server.skip)return r;
  const js=r.server.pages['/stats/app.js'].body;
  for(const ga of ['ok','fail']){ try{ r['client_'+ga]=await client(js,r.server.reply.j,ga); }catch(e){ r['client_'+ga]={err:String(e&&e.stack||e)}; } }
  return r; }
if(require.main===module&&process.argv[2]==='run'){ probe(process.argv[3]).then(r=>process.stdout.write(JSON.stringify(r)),e=>process.stdout.write(JSON.stringify({err:String(e&&e.stack||e)}))); }
let memo=null;
module.exports=root=>memo||(memo=JSON.parse(execFileSync(process.execPath,[__filename,'run',root],{encoding:'utf8',timeout:120000,maxBuffer:64e6})));
module.exports.probe=probe;
