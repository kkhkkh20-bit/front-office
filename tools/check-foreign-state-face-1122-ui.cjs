/* Synthetic contract states; real negotiation controls at desktop/mobile widths. */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'),out=process.env.FOREIGN_FACE_OUT||path.join(root,'artifacts','foreign-face-1122');fs.mkdirSync(out,{recursive:true});
 const server=await startHtmlServer(process.env.FOREIGN_FACE_HTML||path.join(root,'index.html')),results=[],errors=[];let b;
 const check=(w,n,ok,data)=>{results.push({w,n,ok:!!ok,data});console.log((ok?'PASS ':'FAIL ')+w+' '+n+' '+JSON.stringify(data));};
 try{
  b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const width of [1366,390]){
   const c=await b.newContext({viewport:{width,height:width===390?844:900}}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.route('https://**/*',r=>r.abort());
   await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);await p.waitForFunction(()=>typeof newGame==='function'&&UI.title===true&&UI.sstep==='main');
   await p.evaluate(()=>{withRng(1122,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;window.testBase=JSON.stringify(G);window.resetForeign=()=>{G=JSON.parse(testBase);worldReset();uiSaveSync();UI.title=false;UI.sheet=null;UI.negWin=null;UI.fo=null;UI.cfm=null;UI.sub={};UI.it={};};});
   const click=async l=>{await p.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=400);await l.click();};
   try{
    const id=await p.evaluate(()=>{resetForeign();G.day=KD(12,5);for(const q of foreignOf(G.user))q.team=null;const q=newForeign('아시아',{isP:false});q.team=G.user;q.age=27;q.sal=100;q.newSal=100;q.rsy=1;q.fRel=true;setOvr(q,60);G.contract={y:G.year,tid:G.user,ended:[],foreignEnd:[q.id],foreignDrop:[],released:[],fre:{},done:false};UI.negWin={k:'fre',id:q.id};render();renderSheet();return q.id;});
    await p.locator('.negw [data-a="negClose"]:visible').first().waitFor();await click(p.locator('.negw [data-a="negClose"]:visible').first());
    const released=await p.evaluate(id=>{const C=G.contract;C.foreignDrop=[id];C.fFree=[id];confirmContracts();const q=G.players[id];UI.ff={t:'asia',r:'all',s:'rk'};A.go('transfer:foreign');return q.team==null&&G.fmarket.includes(id)&&!q.newSal;},id);
    check(width,'rights-release fixture reached real market',released);
    await click(p.locator('[data-a="negOpen"][data-v="fm:'+id+'"]').first());
    check(width,'new market panel discarded renewal mode',await p.evaluate(()=>UI.fo&&!UI.fo.re&&Number.isFinite(UI.fo.g)&&Number.isFinite(UI.fo.i)));
    await click(p.locator('.negw [data-a="foRec"]').first());
    check(width,'market recommendation is finite',await p.evaluate(()=>Number.isFinite(UI.fo.g)&&Number.isFinite(UI.fo.i)&&!document.querySelector('.negw').textContent.includes('NaN')));
    await click(p.locator('.negw [data-a="foSlot"][data-v="yb"]'));
    check(width,'market slot switch works after renewal',await p.evaluate(()=>UI.fo.slot==='yb'&&!UI.fo.re));
    await click(p.locator('.negw [data-a="foSlot"][data-v="asia"]'));await click(p.locator('.negw [data-a="foRec"]'));
    await click(p.locator('.negw [data-a="foGo"]'));
    if(await p.locator('[data-a="cfmOk"]').count())await click(p.locator('[data-a="cfmOk"]').first());
    const got=await p.evaluate(id=>({team:G.players[id].team,user:G.user,msg:UI.fo?.msg||'',mode:UI.fo?.re}),id);
    check(width,'market proposal reaches new-signing path',got.team===got.user||(!got.mode&&!got.msg.includes('재계약 기간'))&&!!got.msg,got);
    await p.screenshot({path:path.join(out,'negotiation-'+width+'.png')});
    const reverse=await p.evaluate(id=>{const q=G.players[id];q.team=G.user;q.newSal=100;G.contract={y:G.year,tid:G.user,ended:[],foreignEnd:[id],foreignDrop:[],released:[],fre:{},done:false};UI.fo={id,re:false,g:42,i:0};UI.negWin={k:'fre',id};renderSheet();const renewal=UI.fo.re===true&&Number.isFinite(UI.fo.g)&&UI.fo.g!==42;const old=UI.fo;renderSheet();const retained=UI.fo===old;UI.negWin=null;const z=newForeign('용병',{isP:false,market:true});z.ask=100;UI.fo={id:z.id,re:true,g:42,i:0};G.fmarket.push(z.id);UI.negWin={k:'fm',id:z.id};renderSheet();return {renewal,retained,ordinary:!UI.fo.re&&Number.isFinite(UI.fo.g)&&UI.fo.g!==42};},id);
    check(width,'reverse mode, same-mode draft, ordinary foreigner controls',Object.values(reverse).every(Boolean),reverse);
   }catch(e){check(width,'negotiation path completed',false,e.message);}
   try{
    const got=await p.evaluate(()=>{resetForeign();G.day=G.cal.open+20;G.teams[G.user].born=G.year;for(const q of foreignOf(G.user))q.team=null;G.contract=null;G.sea.repl[G.user]=0;for(let i=0;i<3;i++){const q=newForeign('용병',{isP:i<2});q.team=G.user;q.sal=100;q.fy=G.year;delete q.opt;}const q=newForeign('용병',{isP:false,market:true});q.ask=100;q.ask0=100;q.fsrc='agent';q.fpub=0;G.fmarket=[q.id];window.quotaPid=q.id;UI.ff={t:'yb',r:'all',s:'rk'};A.go('transfer:foreign');return {max:fMaxYB(G.user),text:document.querySelector('main')?.innerText||document.body.innerText,defaultTab:document.querySelector('[data-a="itab"][data-v="fview:market"]')?.classList.contains('on')?'market':UI.it.fview};});
    check(width,'new club quota and default market',got.max===4&&got.text.includes('3/4')&&!got.text.includes('3/3')&&(width>1000||got.defaultTab==='market'),{max:got.max,defaultTab:got.defaultTab,has34:got.text.includes('3/4')});
    await p.screenshot({path:path.join(out,'quota-three-'+width+'.png')});
    const q4=await p.evaluate(()=>{const q=G.players[quotaPid],r=signForeign(G.user,q.id);render();return {r,team:q.team,user:G.user,max:fMaxYB(G.user),text:document.body.innerText};});
    check(width,'fourth signing remains allowed with 4/4 display',q4.team===q4.user&&q4.text.includes('4/4')&&!q4.text.includes('4/3'),{r:q4.r,team:q4.team,has44:q4.text.includes('4/4')});
    const expired=await p.evaluate(()=>{resetForeign();G.teams[G.user].born=G.year-2;UI.ff={t:'yb',r:'all',s:'rk'};A.go('transfer:foreign');return {max:fMaxYB(G.user),text:document.body.innerText};});
    check(width,'expired benefit uses ordinary quota',expired.max===3&&/외국인 선수 \d\/3/.test(expired.text));
   }catch(e){check(width,'quota path completed',false,e.message);}
   try{
    const id=await p.evaluate(()=>{resetForeign();const q=domestic(0).find(x=>!x.foreign&&!x.prospect);window.facePid=q.id;delete q.img;delete (G.fam||{})[q.id];G.cimg={};face6Idx(q);G.f6[q.id]=15;G.f6r['0:15']=q.id;window.faceSmall=null;return q.id;});
    await p.waitForFunction(()=>{const s=face6Src(G.players[facePid]);if(s&&s!==F6WAIT){faceSmall=s;return true;}return false;});
    await p.evaluate(()=>{const q=G.players[facePid];q.team=null;q.faFrom=0;G.fa={pool:[q.id],offers:{},neg:{}};A.player(String(q.id));});
    await p.waitForTimeout(150);
    const photo=await p.evaluate(()=>{const q=G.players[facePid],src=face6Src(q),html=avImg(q),small=html.match(/src="([^"]+)"/);return {origin:src===faceSmall,small:small&&small[1]===faceSmall,big:faceSVG(q)===faceSmall,team:q.team,idx:face6Idx(q)};});
    check(width,'FA uses original club photo including team zero',photo.origin&&photo.small&&photo.big&&photo.team==null&&photo.idx===15,photo);
    await p.screenshot({path:path.join(out,'fa-photo-'+width+'.png')});
    const control=await p.evaluate(()=>{G=JSON.parse(JSON.stringify(G));const q=G.players[facePid],s=face6Src(q),reload=s===faceSmall;q.img='data:image/png;base64,custom';const upload=avImg(q).includes(q.img);delete q.img;G.cimg[cimgKey(q)]='data:image/png;base64,override';const custom=faceSVG(q)===G.cimg[cimgKey(q)];delete G.cimg[cimgKey(q)];q.team=1;const signed=face6Src(q)!==faceSmall;q.team=null;G.fa.pool=[];const nonfa=face6Src(q)==null;return {reload,upload,custom,signed,nonfa};});
    check(width,'reload, custom images, new uniform, non-FA controls',Object.values(control).every(Boolean),control);
   }catch(e){check(width,'photo path completed',false,e.message);}
   check(width,'no horizontal overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await c.close();
  }
  check('all','no page errors',errors.length===0,errors);fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({results,errors},null,2));if(results.some(x=>!x.ok))process.exitCode=1;
 }finally{await b?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
