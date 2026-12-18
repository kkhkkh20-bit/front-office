/* 12-18 play insight part 3 probe (first-visit source, device, UTM, insights) for check-logic (T('[12-18 플레이 분석 3차] ...'))
   and tools/test/play-insight.test.cjs. Child process (ES modules + node:sqlite D1 shim), memoized:
   - client: src/ui/runtime/72_telemetry.js in a vm with a referrer, page query, user agent, width and display mode per page load
   - server: worker/index.js on a fake D1 with source/device groups of known size (segments, UTM, caps, insights, week/version, 403)
   - admin: src/ui/cup/05_play_insight.js rendered from the reply (insights header, 유입·기기·변화 tabs, UTM link builder, AI copy text) */
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const UID='uPROBE3dev42xyz', IP='203.0.113.99', KEY='s3cret', SECRET='secretword', SECRET_PATH='SECRETPATH';
const UA={android:'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  iphone:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  win:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  kakao:'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 KAKAOTALK 10.8.0'};
function corePart(root){ const t=fs.readFileSync(path.join(root,'src/ui/runtime/00_core.js'),'utf8').split(/\r?\n/);
  return t.filter(l=>/^(const INAPP=|function inappKind\(|function isIOSLike\()/.test(l)).join('\n'); }
/* one page load: o = {ref, search, ua, w, pwa, tele, store} */
function page(root,o){
  const src=fs.readFileSync(path.join(root,'src/ui/runtime/72_telemetry.js'),'utf8');
  const store=o.store||new Map(),beacons=[],fetches=[];
  const ctx={console,JSON,Math,Date,Promise,Set,Map,Blob,TextEncoder,URLSearchParams,
    localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
    navigator:{webdriver:false,userAgent:o.ua||'',maxTouchPoints:0,sendBeacon:(u,b)=>{beacons.push({u,b});return true;}},
    location:{hostname:'fronttime.example.dev',protocol:'https:',href:'https://fronttime.example.dev/'+(o.search||''),search:o.search||'',origin:'https://fronttime.example.dev',pathname:'/'},
    document:{visibilityState:'visible',referrer:o.ref||'',addEventListener(){},querySelector:()=>null,createElement:()=>({}),head:{appendChild(){}}},
    innerWidth:o.w||0,matchMedia:q=>({matches:!!o.pwa&&/standalone/.test(q)}),
    performance:{now:()=>1500},setTimeout:()=>0,fetch:(u,x)=>{fetches.push({u,o:x});return Promise.resolve({ok:true});},
    meta:()=>({tele:o.tele}),setMeta(){},G:null,UI:{title:true},A:{},render:()=>{}};
  ctx.window=ctx; ctx.addEventListener=()=>{};
  vm.createContext(ctx); vm.runInContext(corePart(root),ctx); vm.runInContext(src,ctx,{filename:'72_telemetry.js'}); ctx.gtag=()=>{}; ctx._teleL=1;
  const evs=async()=>{ const L=[]; for(const x of beacons.splice(0))L.push(...JSON.parse(await x.b.text()).ev); for(const f of fetches.splice(0))L.push(...JSON.parse(f.o.body).ev); return L; };
  const bodies=async()=>{ const L=[]; for(const x of beacons)L.push(await x.b.text()); for(const f of fetches)L.push(f.o.body); return L.join('\n'); };
  return {ctx,store,evs,bodies,run:s=>vm.runInContext(s,ctx)};
}
const PLAY=`teleEv('session_start',{}); teleEv('title_view',{}); G={year:2027,startY:2027,cfg:{},user:1,unemp:false}; UI.title=false;
  teleEv('screen',{from:'title',to:'home',dwell_s:5}); teleEv('advance',{mode:'day',days:1}); teleEv('js_error',{msg:'boom',src:'a.js:1'}); teleEv('js_error',{msg:'other boom',src:'b.js:2'});
  teleEv('session_end',{dur_s:50,last_screen:'home'},true);`;
async function client(root){
  const out={}, one=(L,n)=>L.filter(e=>e.n===n);
  /* A: new device from a Naver search with a query, opened through a cafe UTM link (Android Chrome, 390 px) */
  { const P=page(root,{ref:'https://search.naver.com/search.naver?where=nexearch&query=%ED%94%84%EB%9F%B0%ED%8A%B8+'+SECRET,search:'?utm_source=Naver-Cafe&utm_medium=Notice&utm_campaign=Notice-1218&fbclid='+SECRET,ua:UA.android,w:390});
    P.store.set('dsj_uid',UID); P.run(PLAY); const raw=await P.bodies(), L=await P.evs();
    out.A={sg:one(L,'sg'),f:one(L,'f'),x1:one(L,'x1'),es:one(L,'es'),pt:one(L,'pt'),pd:one(L,'pd'),rt:one(L,'rt'),src:JSON.parse(P.store.get('fo_tele_src')||'null'),
      keys:[...new Set(L.flatMap(e=>Object.keys(e)))].sort(),leak:[raw,...P.store.values()].join('\n')};
    /* the same device opens the game again from Google two days later: a return visit, first source unchanged */
    const Q=page(root,{ref:'https://www.google.com/search?q='+SECRET,ua:UA.android,w:390,store:P.store}); Q.run(`teleEv('session_start',{}); teleSrvFlush(true);`);
    const L2=await Q.evs(); out.A2={sg:one(L2,'sg'),x1:one(L2,'x1')}; }
  /* B: cafe article link without UTM (iPhone Safari) */
  { const P=page(root,{ref:'https://cafe.naver.com/frontbaseball/123?art='+SECRET_PATH,ua:UA.iphone,w:375}); P.store.set('dsj_uid','uB'+UID); P.run(PLAY);
    const L=await P.evs(); out.B={sg:one(L,'sg'),src:JSON.parse(P.store.get('fo_tele_src')||'null'),leak:[await P.bodies(),...P.store.values()].join('\n')}; }
  /* C: UTM values outside the lists, too long, odd characters; D: a valid YouTube link */
  { const P=page(root,{search:'?utm_source='+'x'.repeat(50)+'&utm_medium=EVIL%3Cscript%3E&utm_campaign=Spring%20Sale!!',ua:UA.win,w:1366}); P.run(PLAY); out.C={sg:one(await P.evs(),'sg'),src:JSON.parse(P.store.get('fo_tele_src')||'null')}; }
  { const P=page(root,{search:'?utm_source=YouTube&utm_medium=video&utm_campaign=yt-1218',ua:UA.win,w:1366}); P.run(PLAY); out.D={src:JSON.parse(P.store.get('fo_tele_src')||'null')}; }
  /* E: KakaoTalk in-app browser without a referrer; F: home-screen app on Windows; G: a device from before this feature */
  { const P=page(root,{ua:UA.kakao,w:412}); P.run(PLAY); out.E={src:JSON.parse(P.store.get('fo_tele_src')||'null')}; }
  { const P=page(root,{ua:UA.win,w:1366,pwa:true}); P.run(PLAY); out.F={src:JSON.parse(P.store.get('fo_tele_src')||'null')}; }
  { const P=page(root,{ref:'https://cafe.naver.com/x',ua:UA.win,w:1366}); P.store.set('fo_tele_s','1'); P.run(PLAY); const L=await P.evs(); out.G={src:JSON.parse(P.store.get('fo_tele_src')||'null'),sg:one(L,'sg'),x1:one(L,'x1')}; }
  /* off: nothing leaves, nothing kept */
  { const P=page(root,{ref:'https://cafe.naver.com/x',search:'?utm_source=youtube',ua:UA.win,w:1366,tele:false}); P.run(PLAY+' try{ teleVisit(); teleSrvFlush(true); }catch(e){}');
    out.off={sent:(await P.evs()).length,src:P.store.has('fo_tele_src'),prof:P.store.has('fo_tele_p'),q:P.run('TSV.q.length')}; }
  const P=page(root,{}); out.lists={usrc:P.run('JSON.stringify(TL_USRC)'),umed:P.run('JSON.stringify(TL_UMED)')};
  out.privacy=P.run('telePrivacyTxt()');
  return out;
}
async function server(root){
  const {makeD1,hasSqlite}=require('./d1-shim.cjs'); if(!hasSqlite)return {skip:'node:sqlite'};
  const imp=f=>import(require('node:url').pathToFileURL(path.join(root,f)).href);
  const W=await imp('worker/index.js'),V=await imp('worker/v1/index.js'),RL=await imp('worker/v1/ratelimit.js'),IN=await imp('worker/v1/insight.js'),I2=await imp('worker/v1/insight2.js'),I3=await imp('worker/v1/insight3.js');
  V._v1Reset(); RL._resetRL(); IN._teleReset();
  const DB=makeD1(), env={DB,CUP_ADMIN:KEY}, DAY=86400e3, T0=Date.UTC(2026,11,18,3), clock={now:T0}, ORIGIN='https://fronttime.example.dev';
  let ipn=0; const J=async(m,p,b,h={})=>{ const r=await W.handle(new Request(ORIGIN+p,{method:m,body:b==null?undefined:JSON.stringify(b),headers:Object.assign({Origin:ORIGIN,'CF-Connecting-IP':h.ip||IP,'Content-Type':'application/json'},h.auth?{Authorization:h.auth}:{})}),env,clock.now); const buf=Buffer.from(await r.arrayBuffer()); let j={}; try{ j=JSON.parse(buf.toString('utf8')); }catch(e){}
    return Object.assign(j,{_s:r.status,_t:buf.toString('utf8'),_h:Object.fromEntries(r.headers)}); };
  const post=(d,ev,at,ver)=>{ clock.now=at; return J('POST','/api/v1/tele',{v:1,d,ver,ev},{ip:'198.51.'+(Math.floor(++ipn/250)%250)+'.'+(ipn%250)}); };
  const out={posts:[]}, WK='2026-11-23', Y=T0-DAY, NEW='0.9-bbbbbbb', OLD='0.9-aaaaaaa', PD='1.0.a.1.1.norm.base.day.0';
  /* last week (older version): sessions and an old error group */
  for(let i=0;i<20;i++)out.posts.push((await post('uOld'+i+'xxxx',[{n:'start'},...(i<4?[{n:'err',m:'old fault',src:'app.js:5',fn:'render',s:'home',f:1,g:1}]:[])],T0-10*DAY,OLD))._s);
  /* yesterday: four first-visit groups of known size */
  const G=[['cafe.mobile.android.chrome.400_767.0.18_23.mon',60,{adv1:40,r1:40,r7:25,title:25,es:6,host:'cafe.naver.com',utm:10}],
    ['google.pc.windows.chrome.1440p.0.12_17.tue',50,{adv1:15,r1:20,r7:7,title:5,es:20,host:'google.com',utm:0}],
    ['youtube.mobile.ios.safari.lt400.0.18_23.sat',8,{adv1:4,r1:6,r7:6,title:0,es:0,host:'youtube.com',utm:0}],
    ['direct.tablet.ios.safari.768_1099.1.6_11.sun',6,{adv1:3,r1:5,r7:5,title:0,es:0,host:'',utm:0}]];
  for(const [gi,[g,N,c]] of G.entries())for(let i=0;i<N;i++){ const s=g.split('.')[0], u=i<c.utm?'naver_cafe|notice|notice-1218':undefined, x=u?{u}:{};
    const ev=[{n:'start'},Object.assign({n:'sg',g,s,r:0,b:g.split('.').slice(6).join('.')},x,c.host?{h:c.host}:{}),Object.assign({n:'f',k:'title',g},x)];
    if(i<c.adv1)ev.push(Object.assign({n:'f',k:'adv1',g},x));
    ev.push(Object.assign({n:'rt',w:WK,v:NEW,th:[0,...(i<c.r1?[1]:[]),...(i<c.r7?[7]:[])],g},x));
    ev.push({n:'x1',s:i<c.title?'title':'home',w:300,g},{n:'pd',a:'1',b:PD,g},{n:'pt',a:'1',w:600,g});
    if(i<c.es)ev.push({n:'es',g});
    if(gi===0&&i<3)ev.push({n:'err',m:'fresh fault',src:'app.js:9',fn:'teamRec',s:'home',f:1,g:1});
    if(gi===1&&i<15)ev.push({n:'err',m:'spike thing',src:'app.js:7',fn:'render',s:'trade',f:1,g:1});
    out.posts.push((await post('uG'+gi+'n'+i+'xx',ev,Y,NEW))._s); }
  /* an old device back from Naver; bad input: path in the host, markup in UTM, a short segment */
  out.posts.push((await post('uOldDev1xx',[{n:'start'},{n:'sg',g:'old.pc.mac.safari.1440p.0.6_11.wed',s:'naver',r:1,b:'6_11.wed'}],Y,NEW))._s);
  out.posts.push((await post('uBad1xxxxx',[{n:'sg',g:'cafe.mobile.android.chrome.400_767.0.18_23.mon',s:'cafe',r:0,b:'18_23.mon',h:'search.naver.com/search?query='+SECRET,u:'naver_cafe|notice|Bad Camp!'},{n:'sg',g:'cafe.mobile',s:'evil<b>',r:0,b:'x'},{n:'f',k:'title',g:'cafe.mobile.android.chrome.400_767.0.18_23.mon',u:'<b>|x|Secret Word!'}],Y,NEW))._s);
  /* UTM cap: 45 different campaigns on one day (outside the 7-day window) keep at most UTM_MAX keys */
  for(let i=0;i<45;i++)out.posts.push((await post('uCap'+i+'xxxx',[{n:'sg',g:'cafe.pc.windows.chrome.1440p.0.12_17.wed',s:'cafe',r:0,b:'12_17.wed',u:'naver_cafe|post|camp'+i}],T0-20*DAY,NEW))._s);
  clock.now=T0;
  const sql=(q,...a)=>DB._sqlite.prepare(q).all(...a).map(r=>Object.assign({},r));
  out.capKeys=sql("SELECT DISTINCT a FROM tele_daily WHERE k='ut' AND day=?",'2026-11-28').map(r=>r.a);
  out.rawAll=JSON.stringify(sql('SELECT * FROM tele_daily'))+JSON.stringify(sql('SELECT * FROM tele_dev'));
  out.badRows=sql("SELECT k,a,b,n FROM tele_daily WHERE k IN ('sn','ut','uf','rd','vs') AND day='2026-12-17'");
  out.noKey=(await J('GET','/api/v1/admin/insight?days=7'))._s; out.noKeyExp=(await J('GET','/api/v1/admin/insight/export?days=7&format=json'))._s;
  out.wrongKey=(await J('GET','/api/v1/admin/insight/export?days=7&format=csv&table=segments',null,{auth:'Bearer nope'}))._s;
  const auth={auth:'Bearer '+KEY};
  const R=await J('GET','/api/v1/admin/insight?days=7',null,auth); out.view={s:R._s,insights:R.insights,labels:R.seg_labels,tables:R.tables,text:R._t};
  const X=await J('GET','/api/v1/admin/insight/export?days=7&format=json',null,auth); out.json={s:X._s,tables:X.tables,cols:X.columns,text:X._t};
  out.csv={}; for(const t of ['insights','segments','utm','week_compare','ver_compare']){ const c=await J('GET','/api/v1/admin/insight/export?days=7&format=csv&table='+t,null,auth); out.csv[t]={s:c._s,head:c._t.replace(/^﻿/,'').split('\n')[0],text:c._t}; }
  const R30=await J('GET','/api/v1/admin/insight?days=30',null,auth); out.view30={s:R30._s,ins:R30.insights&&R30.insights.length,segs:R30.tables&&R30.tables.segments.length};
  /* /stats dashboard: noindex, no key or data in the page, data only with the key header */
  { const P=await imp('worker/stats/page.js'), S={}; /* 12-19: + lib.js, ga4.js */ for(const p of ['/stats','/stats/','/stats/lib.js','/stats/ga4.js','/stats/app.js','/stats/app.css','/stats/manifest.webmanifest','/stats/icon.svg','/stats/nope']){ const r=await W.handle(new Request(ORIGIN+p),env,clock.now); S[p]={s:r.status,robots:r.headers.get('x-robots-tag'),csp:r.headers.get('content-security-policy')||'',type:r.headers.get('content-type'),body:await r.text()}; }
    const post=await W.handle(new Request(ORIGIN+'/stats/',{method:'POST',body:'x'}),env,clock.now); S.post=post.status;
    out.stats={pages:S,paths:P.STATS_PATHS,manifest:P.STATS_MANIFEST,client:(await imp('worker/stats/client.js')).CLIENT_JS,kpi:R.kpi,series:(R.kpi_series||[]).length,
      wrangler:fs.readFileSync(path.join(root,'wrangler.jsonc'),'utf8'),site:fs.readFileSync(path.join(root,'tools/build-site.cjs'),'utf8').includes("{filename:'robots.txt',data:Buffer.from('User-agent: *\\nDisallow: /stats\\n')}"),
      ui:fs.readFileSync(path.join(root,'src/ui/cup/05_play_insight.js'),'utf8').includes('href="/stats/" target="_blank" rel="noopener"')}; }
  out.cols=I2.EXPORT_COLS; out.usrc=I3.UTM_SRC; out.umed=I3.UTM_MED;
  out.judge={sig:I3.judge(25,60,7,50).v,small:I3.judge(5,6,38,118).v,none:I3.judge(30,60,28,60).v,tiny:I3.judge(2,3,0,3).v,smallDiff:I3.judge(31,100,25,100).v,ratioOnly:I3.judge(90,100,84,100).v,z:Math.round(I3.z2(25,60,7,50)*100)/100};
  out.fold={seg:I3.segOf('cafe.mobile.android.chrome.400_767.0.18_23.mon'),segBad:I3.segOf('cafe.mobile.android.chrome.400_767.0.18_23.xyz'),utm:[I3.utmOf('naver_cafe|notice|notice-1218'),I3.utmOf('EVIL|<x>|Spring Sale'),I3.utmOf('-|-|-'),I3.utmOf('a|b'),I3.utmOf('youtube|video|'+'z'.repeat(30))],
    host:[I3.hostOf('cafe.naver.com'),I3.hostOf('search.naver.com/search?q=1'),I3.hostOf('x'.repeat(70)+'.com')]};
  /* admin screen from the reply */
  { const ctx={A:{},UI:{},ADM:{key:'k'},TITLE:{home:'홈',trade:'트레이드',inbox:'소식함',roster:'선수단',league:'리그'},esc:x=>String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),ldaApi:async()=>({r:{ok:false,status:500},j:{}}),ldaAgo:()=>'방금',render:()=>{},setTimeout:()=>0,URLSearchParams,
      hq:(t,l)=>'<button class="hi-i hq" data-tip="'+t+'">?</button>',location:{origin:'https://fronttime.example.dev',pathname:'/'}};
    vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(root,'src/ui/cup/05_play_insight.js'),'utf8')+';PIX.d=__d;PIX.st="ok";',Object.assign(ctx,{__d:JSON.parse(R._t)}));
    out.subs={}; for(const k of ['flow','src','env','chg']){ vm.runInContext('PIX.sub='+JSON.stringify(k),ctx); out.subs[k]=vm.runInContext('playInsightView()',ctx); }
    vm.runInContext("PIX.sub='env';PIX.dim='pwa'",ctx); out.subs.envPwa=vm.runInContext('playInsightView()',ctx);
    vm.runInContext("A.pixGo('env:dev')",ctx); out.go=vm.runInContext('PIX.sub+":"+PIX.dim',ctx);
    out.utmLinks=[vm.runInContext("pixUtmLink('https://fronttime.example.dev/?a=1#z',{s:'youtube',m:'video',c:'  Notice 1218!! '})",ctx),vm.runInContext("pixUtmLink('https://fronttime.example.dev/',{s:'evil',m:'<x>',c:'-_'+'a'.repeat(40)})",ctx)];
    out.toolVals={s:JSON.parse(vm.runInContext('JSON.stringify(PIX3_USRC.map(x=>x[0]))',ctx)),m:JSON.parse(vm.runInContext('JSON.stringify(PIX3_UMED.map(x=>x[0]))',ctx))};
    out.ask=vm.runInContext('pixAskText(PIX.d)',ctx); }
  return out;
}
function doc(root){ const t=fs.readFileSync(path.join(root,'docs/claude/PLAY-INSIGHT-SCHEMA.md'),'utf8'), out={};
  for(const sec of t.split(/^### /m).slice(1)){ const name=sec.split('\n')[0].trim(); out[name]=[...sec.matchAll(/^\| `([a-z0-9_]+)` \|/gm)].map(m=>m[1]); }
  return {tables:out,text:t,privacy:fs.readFileSync(path.join(root,'docs/privacy.md'),'utf8')}; }
async function probe(root){ const r={}; try{ r.client=await client(root); }catch(e){ r.client={err:String(e&&e.stack||e)}; } try{ r.server=await server(root); }catch(e){ r.server={err:String(e&&e.stack||e)}; }
  try{ r.doc=doc(root); }catch(e){ r.doc={err:String(e)}; } r.UID=UID; r.IP=IP; r.SECRET=SECRET; r.SECRET_PATH=SECRET_PATH; return r; }
if(require.main===module&&process.argv[2]==='run'){ probe(process.argv[3]).then(r=>process.stdout.write(JSON.stringify(r)),e=>process.stdout.write(JSON.stringify({err:String(e&&e.stack||e)}))); }
let memo=null;
module.exports=root=>memo||(memo=JSON.parse(execFileSync(process.execPath,[__filename,'run',root],{encoding:'utf8',timeout:120000,maxBuffer:64e6})));
module.exports.probe=probe;
