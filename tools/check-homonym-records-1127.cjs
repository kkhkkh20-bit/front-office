/* Cafe 11-27 (tomseaver): a retired (archived) player and a current player share a name. Each name opens that player's own records,
   an unmarked ambiguous name is not linked to the current player, and the career leaderboard tells them apart by birth year. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const out=process.env.HOMONYM_OUT||'/tmp/homonym-records-1127';fs.mkdirSync(out,{recursive:true});const s=await startHtmlServer(process.env.HOMONYM_HTML||path.join(__dirname,'../index.html'));const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
try{for(const [width,height] of [[390,844],[1366,768]]){const c=await b.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));await p.goto(s.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
const ids=await p.evaluate(()=>{DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
  const P=Object.values(G.players),q=P.find(x=>x.team!=null&&!x.foreign&&!x.isP&&!x.prospect&&!P.some(y=>y!==x&&y.name===x.name));const aid=G.nextId+900000;
  G.arch=G.arch||{};G.arch[aid]={id:aid,name:q.name,isP:false,pos:'SS',age:37,y:G.year-3,retY:G.year-3,t:q.team,rows:[{y:G.year-4,t:q.team,g:144,pa:9000,ab:8000,h:2600,hr:420,rbi:1400,war:88,outs:0}]};
  q.hist=(q.hist||[]).concat([{y:G.year-1,t:q.team,lvl:'1군',g:120,pa:9100,ab:8100,h:2650,hr:430,rbi:1500,bb:500,so:900,war:90,pos:'SS'}]);
  UI.it=UI.it||{};UI.it.histv='ldr';A.go('league:hist');return {cur:q.id,arc:aid,name:q.name};});
await p.waitForTimeout(300);
const press=async loc=>{if(width<1100)await loc.tap();else await loc.click();};
const rows=await p.evaluate(nm=>[...document.querySelectorAll('.ldr-r')].map(e=>e.innerText).filter(t=>t.includes(nm)),ids.name);
assert.ok(rows.some(t=>t.includes(ids.name+"('"))&&new Set(rows.map(t=>t.replace(/^\s*\d+\s*/,'').split(/\s/)[0])).size>=2,'leaderboard tells namesakes apart: '+JSON.stringify(rows.slice(0,4)));
/* archived namesake: its button opens its own archive sheet */
await press(p.locator('.ldr-r button[data-a=player][data-v="'+ids.arc+'"]').first());await p.waitForTimeout(250);
assert.equal(await p.evaluate(()=>UI.sheet),ids.arc,'archived namesake opens its own sheet');await p.screenshot({path:path.join(out,width+'-arch.webp'),type:'webp',quality:80,scale:'css'});
await p.evaluate(()=>{UI.sheet=null;renderSheet();});
/* text links: a marked past name -> that player; an unmarked ambiguous name -> not the current player */
const lk=await p.evaluate(x=>{const d=document.createElement('div');d.id='hm-test';d.textContent=pidName({id:x.arc,name:x.name})+' 은퇴 기록 / '+x.name+' 소식 / '+pidName({id:x.cur,name:x.name})+' 현역';document.body.appendChild(d);autoLink(d);return [...d.querySelectorAll('a[data-a=player]')].map(a=>+a.dataset.v);},ids);
assert.deepEqual(lk,[ids.arc,ids.cur],'marked names open their own player, unmarked ambiguous name stays text: '+lk);
await p.evaluate(()=>{const d=document.getElementById('hm-test');d.style.cssText='position:fixed;top:0;left:0;z-index:99999;background:#fff';});await press(p.locator('#hm-test a[data-a=player]').first());await p.waitForTimeout(250);assert.equal(await p.evaluate(()=>UI.sheet),ids.arc,'past namesake link opens archived records');
if(width<1100)assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow at 390px');
assert.deepEqual(errors,[],'page errors');await c.close();console.log('PASS homonym records',width);}
}finally{await b.close();await s.close();}})().catch(e=>{console.error('FAIL',e&&e.stack||e);process.exit(1);});
