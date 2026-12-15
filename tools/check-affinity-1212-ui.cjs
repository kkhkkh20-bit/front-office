/* affinity-1212 UI: profile "구단 호감" line, club-page rivals fact, standings 라이벌 mark at 1366x768 and 390px.
   Usage: build index.html first (bash build.sh), then node tools/check-affinity-1212-ui.cjs */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const root=path.resolve(__dirname,'..'),out=process.env.SHOT_DIR||path.join(root,'docs/claude/affinity-1212-ui');fs.mkdirSync(out,{recursive:true});
const server=await startHtmlServer(path.join(root,'index.html'));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
for(const width of [1366,390].filter(w=>!process.env.WIDTH||w===Number(process.env.WIDTH))){
  const page=await browser.newPage({viewport:{width,height:width===1366?768:844}});await page.route('https://**/*',r=>r.abort());
  await page.goto(server.url);await page.waitForFunction(()=>typeof newGame==='function');await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
  const info=await page.evaluate(()=>{let seed=11;FO_RNG=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
    hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};UI.title=false;UI.patchClosed=true;
    /* a long-serving user player with a title, and a rival club built from real events */
    const p=Object.values(G.players).filter(q=>q.team===G.user&&!q.foreign).sort((a,b)=>b.age-a.age)[0];
    for(let i=1;i<=8;i++)(p.hist=p.hist||[]).unshift({y:G.year-i,t:G.user,lvl:'1군',g:120,pa:450});
    G.history=G.history||[];G.history.push({y:G.year-2,champ:G.user,order:[]});
    const o=G.teams.find(t=>t.id!==G.user&&rivGeo(G.user,t.id)>=8)||G.teams.find(t=>t.id!==G.user);
    for(const c of ['race','ps','ps','bc','mv'])rivEv(G.user,o.id,c);affReset();
    UI.person=null;render();A.player(p.id);UI.ptab='story';render();typeof renderSheet==='function'&&renderSheet();return {pid:p.id,name:p.name,riv:rivalsOf(G.user,2),line:affLineH('pl:'+p.id)};});
  assert.ok(info.riv.length>0,JSON.stringify(info));assert.match(info.line,/좋아하는 구단/,JSON.stringify(info));
  await page.waitForTimeout(300);
  const chk=async name=>{const r=await page.evaluate(()=>({scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight}));
    assert.ok(r.scrollW<=width+1,name+' horizontal overflow '+JSON.stringify(r));if(width===1366)assert.ok(r.scrollH<=768+1,name+' page scroll '+JSON.stringify(r));};
  const aff=page.locator('.aff-line').first();await aff.waitFor({timeout:5000});await aff.scrollIntoViewIfNeeded();await chk('profile');
  await page.screenshot({path:path.join(out,'profile-'+width+'.png')});
  await page.evaluate(()=>{UI.sheet=null;UI.person=null;typeof renderSheet==='function'&&renderSheet();A.go('club');render();});await page.waitForTimeout(300);
  const rf=page.getByText('라이벌',{exact:false}).locator('visible=true').first();await rf.waitFor({timeout:5000});await rf.scrollIntoViewIfNeeded();await chk('club');
  await page.screenshot({path:path.join(out,'club-'+width+'.png')});
  await page.evaluate(()=>{A.go('league:stand');render();});await page.waitForTimeout(300);
  const mk=page.locator('.riv-mk:visible').first();await mk.waitFor({timeout:5000});await mk.scrollIntoViewIfNeeded();await chk('standings');
  await page.screenshot({path:path.join(out,'standings-'+width+'.png')});
  console.log('PASS affinity UI',width,info.name,JSON.stringify(info.riv));await page.close();}
}finally{if(browser)await browser.close();await server.close();}})().catch(e=>{console.error(e);process.exit(1);});
