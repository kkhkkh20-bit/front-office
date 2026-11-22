/* Real portrait pipeline: an unsigned domestic FA keeps the former club's shirt and identity. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.resolve(__dirname,'..'),out=process.env.FAFACE_OUT||path.join(root,'artifacts/fa-former-uniform-1122');fs.mkdirSync(out,{recursive:true});
const checks=[];function check(name,ok,data){checks.push({name,ok:!!ok,data});console.log((ok?'PASS ':'FAIL ')+name+' '+JSON.stringify(data));}
(async()=>{const server=await startHtmlServer(path.join(root,'index.html'));let browser;try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath())});
 for(const width of [1366,390]){const ctx=await browser.newContext({viewport:{width,height:width===390?844:768}}),p=await ctx.newPage();
  await p.route('https://**/*',r=>r.abort());await p.route(u=>new URL(u).pathname.startsWith('/assets/'),async r=>{const file=path.resolve(root,'.'+decodeURIComponent(new URL(r.request().url()).pathname));if(!file.startsWith(path.join(root,'assets')+path.sep)||!fs.existsSync(file))return r.fulfill({status:404,body:''});await r.fulfill({body:fs.readFileSync(file),contentType:file.endsWith('.webp')?'image/webp':'image/png'});});
  await p.addInitScript(()=>{const random=Math.random;let count=0;Math.random=()=>{count++;return random();};window.faFaceCalls=()=>count;});
  await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&UI.title===true);
  await p.evaluate(()=>{withRng(1122,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.day=KD(11,1);G.comp=[];G.fa={pool:[],offers:{},ai:{},open:true,openDay:G.day+5,closed:false,results:[],cap:3,outN:{},y0:G.year};window.faFaceCases=[];
   for(const [n,min,max] of [['v6',0,100],['v13',100,160],['v18',160,10000]]){const q=domestic(n==='v6'?0:1).find(x=>!faFaceCases.some(c=>c.id===x.id));const index=face6Pool(q).find(i=>i>=min&&i<max);face6Idx(q);G.f6[q.id]=index;G.f6r[q.team+':'+index]=q.id;faFaceCases.push({n,id:q.id,from:q.team,index});faceSVG(q);}
  });
  await p.waitForFunction(()=>faFaceCases.every(c=>{const u=faceSVG(G.players[c.id]);return u!==F6WAIT&&F6B.get(u)?.c===c.index;}),null,{timeout:30000});
  await p.evaluate(()=>{for(const c of faFaceCases){const q=G.players[c.id];c.before=faceSVG(q);q.faFrom=q.team;q.faGrade='A';q.team=null;q.ask={annual:q.sal,years:3};q.ask0=q.sal;G.fa.pool.push(q.id);}UI.faSel=null;UI.faQ='';UI.faPos='all';UI.it={};A.go('transfer:fa');render();});
  const initial=await p.evaluate(()=>faFaceCases.map(c=>{const u=faceSVG(G.players[c.id]);return {n:c.n,photo:!!F6B.get(u),same:u===c.before,descriptor:F6B.get(u),team:G.players[c.id].team};}));
  for(const c of initial){check(width+' '+c.n+' FA uses its existing real portrait',c.photo&&c.same&&c.team===null,c);}
  if(initial.every(c=>c.photo)){
   check(width+' rendered FA list has loaded photo avatars',await p.evaluate(()=>faFaceCases.every(c=>{const root=document.querySelector('.tf-fa')||[...document.querySelectorAll('section.card')].find(e=>e.querySelector('h2')?.textContent.startsWith('전체 FA'));return root?.innerHTML.includes(faceSVG(G.players[c.id]));})));
   const stable=await p.evaluate(()=>{const players=JSON.stringify(G.players),rnd=faFaceCalls();for(let i=0;i<3;i++)for(const c of faFaceCases){faceSVG(G.players[c.id]);faceBust(faceSVG(G.players[c.id]));}return {players:players===JSON.stringify(G.players),rng:rnd===faFaceCalls()};});check(width+' portrait reads leave player contracts and RNG unchanged',stable.players&&stable.rng,stable);
   check(width+' custom uploaded photograph wins',await p.evaluate(()=>{const q=G.players[faFaceCases[0].id],k=cimgKey(q),u='data:image/png;base64,iVBORw0KGgo=';G.cimg=G.cimg||{};G.cimg[k]=u;const yes=faceSVG(q)===u;delete G.cimg[k];return yes;}));
   check(width+' unrelated free player does not inherit stale FA club',await p.evaluate(()=>{const q=G.players[faFaceCases[0].id];G.fa.pool=G.fa.pool.filter(id=>id!==q.id);const yes=face6Src(q)==null;G.fa.pool.push(q.id);return yes;}));
   check(width+' ordinary teamless player stays on existing fallback',await p.evaluate(()=>face6Src({id:999999,age:28,team:null})==null));
   check(width+' photographs-off preference remains respected',await p.evaluate(()=>{G.f6off=true;const yes=face6Src(G.players[faFaceCases[0].id])==null;G.f6off=false;return yes;}));
   await p.screenshot({path:path.join(out,'FA-former-club-'+width+'.png')});
   const signed=await p.evaluate(()=>{const c=faFaceCases[0],q=G.players[c.id];q.team=2;G.fa.pool=G.fa.pool.filter(id=>id!==q.id);return {index:G.f6[q.id],url:faceSVG(q),expected:f6T(2)};});
   await p.waitForFunction(()=>{const u=faceSVG(G.players[faFaceCases[0].id]);return u!==F6WAIT&&F6B.get(u)?.t===f6T(2);});
   check(width+' after signing new uniform keeps the same face',await p.evaluate(()=>{const c=faFaceCases[0],a=F6B.get(faceSVG(G.players[c.id]));return a.t===f6T(2)&&a.c===c.index;}),{index:signed.index});
   check(width+' no document overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+2)));
  }
  await ctx.close();
 }
}finally{await browser?.close();await server.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(checks,null,2));}assert.ok(checks.every(x=>x.ok));console.log('Former-club FA portrait checks passed: '+checks.length);
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
