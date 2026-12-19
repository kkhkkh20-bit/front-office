/* 12-19 foreign signing flow: the negotiation sheet shows the original club's review deadline and the in-season swap chooser; the market
   list shows the deadline tag. 1366x768: no page scroll; 390x844: no horizontal overflow; rendering does not change the save.
   Screenshots in $FGN1219_OUT. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.FGN1219_OUT||path.join(os.tmpdir(),'fgn-flow-1219');
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'fgn1219-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  for(const [width,height,touch] of [[1366,768,0],[390,844,1]]){
   const ctx=await browser.newContext({viewport:{width,height},isMobile:!!touch,hasTouch:!!touch}),page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const id=await page.evaluate(()=>{DEMO.on=false;withRng(121902,()=>{buildWorld({lite:true});claimTeam(6);});ovlInit();wpsMigrate();ovsWorldStart();
     G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;
     G.day=KD(1,10);for(const isP of [true,true,false])if(foreignOf(G.user).filter(x=>x.foreign==='용병').length<fMaxYB(G.user)){const q=newForeign('용병',{market:true,isP});q.ask=Math.min(q.ask,40*USD);(G.fmarket=G.fmarket||[]).push(q.id);signForeign(G.user,q.id);}
     G.day=KD(6,15);G.sea.repl[G.user]=0;ovrOpportunityWeek();
     const yb=foreignOf(G.user).filter(x=>x.foreign==='용병');
     const e=[...G.wps.L,...ovrAll()].filter(e=>e.lg==='AAA'&&!['jp','tw','au'].includes(e.o)&&e.a>=25&&!ovqWhy(G.user,e.i)&&yb.some(o=>!!o.isP===!!e.P)).sort((a,b)=>ovqRosterQuote(a)-ovqRosterQuote(b)||a.i-b.i)[0];
     if(!e)return 'no candidate '+[!!G.ovr,(G.wps?.L||[]).length,ovrAll().length,[...G.wps.L,...ovrAll()].filter(e=>e.kop).length,yb.length,period()];e.kop.end=G.day+3;const q=ovsInquire(G.user,e.i);const p=q.p;if(!p)return 'inquiry '+q.why;p.name='크리스토퍼 알렉산더 반더빌트 주니어';
     for(const o of yb)o.name=o.name+' 반더빌트';G.day+=6;foAppeal(p,G.user); /* lazy player preference (fpref) is set on first look, before the snapshot */UI.it=Object.assign(UI.it||{},{fview:'market'});render();return p.id;});
   if(typeof id!=='number'){console.log('FAIL '+width+' setup '+id);fails++;await ctx.close();continue;}
   const r=await page.evaluate(id=>{const before=JSON.stringify(G);A.go('transfer:foreign');render();
     const tag=/원 구단 검토 [0-9]+월 [0-9]+일까지/.test(document.body.textContent);window.__t0=(document.querySelector('main')||document.body).textContent.replace(/\s+/g,' ').slice(0,400);
     A.negOpen('fm:'+id);const sheet=document.querySelector('.fo')||document.body,txt=sheet.textContent||'';
     const out=[...document.querySelectorAll('[data-a="foOut"]')];if(out[0])out[0].click();
     const t2=(document.querySelector('.fo')||document.body).textContent||'';
     const B=JSON.parse(before),diff=Object.keys(G.players).filter(k=>JSON.stringify(G.players[k])!==JSON.stringify(B.players[k])).slice(0,3).map(k=>k+':'+Object.keys({...G.players[k]||{},...B.players[k]||{}}).filter(f=>JSON.stringify((G.players[k]||{})[f])!==JSON.stringify((B.players[k]||{})[f])).join('/')+(k==id?'(target)':''));window.__dbg=window.__t0+' || '+diff+' | rows '+document.querySelectorAll('.fr-r,.tf-row,tr').length+' | '+(document.body.textContent.match(/검토[^·]{0,20}/g)||[]).slice(0,3);
     return {dbg:window.__dbg,tag,win:/원 구단 검토 기한 [0-9]+월 [0-9]+일/.test(txt)&&/연장/.test(txt),chooser:out.length>0,picked:/계약되면 방출할 선수/.test(t2)&&!!document.querySelector('[data-a="foOut"].on'),
       go:!document.querySelector('[data-a="foGo"]')?.disabled,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,same:before===JSON.stringify(G)};},id);
   const ok=r.tag&&r.win&&r.chooser&&r.picked&&r.go&&r.sw<=width+1&&(width<1100||r.sh<=height+1)&&r.same&&!errors.length;if(!ok)fails++;
   console.log((ok?'PASS ':'FAIL ')+width+' negotiation · tag '+r.tag+' · deadline '+r.win+' · swap '+r.chooser+'/'+r.picked+' · offer '+r.go+' · scroll '+r.sw+'x'+r.sh+(r.same?'':' · save changed')+(ok?'':' · '+r.dbg)+(errors.length?' · errors '+errors.slice(0,2).join(' | '):''));
   await page.evaluate(()=>{const b=document.querySelector('.fo-win');b&&b.scrollIntoView({block:'center'});});await page.waitForTimeout(200);
   await page.screenshot({path:path.join(OUT,'neg-'+width+'.png')});
   await ctx.close();
  }
 }finally{if(browser)await browser.close();await srv.close();}
 console.log(fails?'FAIL '+fails:'PASS fgn flow UI 1219');process.exitCode=fails?1:0;
})().catch(e=>{console.error(e);process.exitCode=1;});
