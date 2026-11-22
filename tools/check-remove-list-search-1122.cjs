/* Owner-requested removal: search controls disappear and stale queries cannot hide candidates. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),acorn=require('acorn');
const root=path.resolve(__dirname,'..'),out=process.env.NOSEARCH_OUT||path.join(root,'artifacts/remove-list-search-1122');fs.mkdirSync(out,{recursive:true});const checks=[];
function check(name,ok,data){checks.push({name,ok:!!ok,data});console.log((ok?'PASS ':'FAIL ')+name+' '+JSON.stringify(data));}
function scan(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,e.name);if(e.isDirectory())scan(file);else if(file.endsWith('.js')){const s=fs.readFileSync(file,'utf8'),ast=acorn.parse(s,{ecmaVersion:'latest'});function walk(n){if(!n||typeof n!=='object')return;if(n.type==='CallExpression'&&n.callee.name==='filterBar'&&n.arguments[0]?.type==='ObjectExpression'){const q=n.arguments[0].properties.find(p=>p.key?.name==='q');if(q)check('list renderer has no search field '+path.relative(root,file),false,s.slice(q.start,q.end).slice(0,80));}for(const v of Object.values(n))if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v);}walk(ast);}}}
scan(path.join(root,'src/ui'));
const network=fs.readFileSync(path.join(root,'src/ui/career/84_personal_network.js'),'utf8');
check('network has no search input',!network.includes('<input type="search"'));
/* Operator-only ladder/admin lookup controls are outside ordinary game lists. */
if(process.argv.includes('--static')){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(checks,null,2));assert.ok(checks.every(c=>c.ok));process.exit(0);}
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.join(root,'index.html'));let browser;const errors=[];
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath())});
for(const width of [1366,390]){
 const ctx=await browser.newContext({viewport:{width,height:width===390?844:768}}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.route('https://**/*',r=>r.abort());await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length&&UI.title===true);
 await p.evaluate(()=>{withRng(1122,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.day=KD(5,15);UI.it={};UI.rscope='all';UI.rlayout='table';G.fa={pool:[],offers:{},ai:{},open:true,openDay:G.day-20,closed:false,results:[],cap:3,outN:{},y0:G.year};
  for(let i=0;i<6;i++){const q=newPlayer({age:29,isP:i%2===0,base:55,pot:65,team:null});q.faFrom=i%G.teams.length;q.faGrade=['A','B','C'][i%3];q.faPrevSal=q.sal=100;q.ask={annual:200,years:3};q.ask0=200;G.fa.pool.push(q.id);G.fa.ai[q.id]={};}
  newPlayer({age:24,isP:true,base:45,pot:60,team:null});const c=contactRecord('pl:'+domestic(G.user)[0].id);personNetworkNote(c,{day:G.day,kind:'meal',text:'식사 기록'});
  window.nsCases=[
   {n:'roster',open:()=>{UI.it.roster='list';A.go('roster');},q:v=>UI.rq=v},
   {n:'FA',open:()=>A.go('transfer:fa'),q:v=>UI.faQ=v},
   {n:'foreign',open:()=>A.go('transfer:foreign'),q:v=>UI.ffq=v},
   {n:'coach market',open:()=>A.smkGo('coach'),q:v=>UI.cmkQ=v},
   {n:'scout market',open:()=>A.smkGo('sc'),q:v=>UI.smkQ=v},
   {n:'analyst market',open:()=>A.smkGo('an'),q:v=>UI.smkQ=v},
   {n:'trade finder',open:()=>A.go('trade:find'),q:v=>UI.findName=v},
   {n:'free agents',open:()=>A.go('transfer:free'),q:v=>UI.freeMarket={...(UI.freeMarket||{}),q:v}},
   {n:'network',open:()=>{UI.it.relv='network';A.go('club:rel');},q:v=>UI.network={...(UI.network||{}),query:v}}
  ];render();});
 for(let i=0;i<9;i++){
  const result=await p.evaluate(i=>{const x=nsCases[i];x.q('');x.open();render();render();const el=()=>document.querySelector('#app main.content'),before=el().textContent.replace(/\s+/g,' ').trim();x.q('__NO_MATCH_1122__');render();return {name:x.n,before,after:el().textContent.replace(/\s+/g,' ').trim(),search:el().querySelectorAll('input[type="search"],input[data-fbq],input[data-network-query],#free-search').length};},i);
  check(width+' '+result.name+' has no search control',result.search===0,result.search);check(width+' '+result.name+' ignores removed query',result.before===result.after);
  if(['roster','FA','coach market','free agents'].includes(result.name))await p.screenshot({path:path.join(out,result.name.replaceAll(' ','-')+'-'+width+'.png')});
 }
 const filter=await p.evaluate(()=>{UI.rq='__NO_MATCH_1122__';UI.rpos={bat:'C',pit:'all'};UI.seg='bat';UI.it.roster='list';A.go('roster');return [...document.querySelectorAll('.rt tr[data-a="player"]')].map(e=>G.players[+e.dataset.v]?.pos);});
 check(width+' position filter still works',filter.length>0&&filter.every(x=>x==='C'),filter);

 const focus=await p.evaluate(()=>{for(const p of domestic(G.user).slice(0,12)){const c=contactRecord('pl:'+p.id);personNetworkNote(c,{day:G.day,kind:'chat',text:'개인 교류 기록'});}const L=networkRows().filter(r=>r.known&&Number.isFinite(r.bond)).sort((a,b)=>b.bond-a.bond||String(a.name).localeCompare(String(b.name),'ko'));const target=L.at(-1);A.networkOpen(target.key);return {count:L.length,page:UI.network.page,expected:Math.floor((L.length-1)/8),visible:document.querySelector('.network-list')?.textContent.includes(target.name)};});
 check(width+' network shortcut reaches the right page without search',focus.count>8&&focus.page===focus.expected&&focus.visible,focus);
 check(width+' profile name editing remains available',await p.evaluate(()=>gpForm('gpSave','저장').includes('id="gp-name"')));
 check(width+' no page overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2&&(innerWidth<1100||document.documentElement.scrollHeight<=innerHeight+2)));
 await ctx.close();
}check('browser has no uncaught error',errors.length===0,errors);
}finally{await browser?.close();await server.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(checks,null,2));}assert.ok(checks.every(c=>c.ok));console.log('Search-removal checks passed: '+checks.length);
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
