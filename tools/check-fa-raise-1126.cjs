/* Owner 11-26 FA raise market: the per-player market panel in the FA negotiation room (interest list, best public offer only roughly, days left,
   agent messages) and the raise flow (관심 등록 -> 제시 -> rival raise relayed to the inbox -> 조건 올리기 -> 포기), 1366 and 390.
   PC no page scroll, 390 no horizontal overflow. FA_RAISE_1126_OUT: screenshot directory. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const OUT=process.env.FA_RAISE_1126_OUT||path.join(os.tmpdir(),'fa-raise-1126');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'fa-raise-1126-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;fs.mkdirSync(OUT,{recursive:true});
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
 for(const width of [1366,390]){
  const mobile=width===390,ctx=await browser.newContext({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url,{timeout:90000});
  await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
  const ids=await page.evaluate(()=>{ withRng(1126,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);}); G.tut={done:true,step:99};G.medSet=true; worldReset();UI.title=false;UI.trimHidden=true;UI.patchClosed=true;closeSheets();
   G.aiTruth=1; G.day=KD(11,20); for(const t of G.teams)t.cash=100000; team(G.user).trust=90;
   G.fa={pool:[],offers:{},ai:{},open:true,openDay:G.day-10,closed:false,results:[],cap:3,outN:{},y0:G.year}; faRzInit();
   const others=G.teams.filter(t=>t.id!==G.user); const mk=(i,base,ask)=>{ const p=newPlayer({age:27+i,isP:i===2,base,pot:base+4,team:others[i].id}); p.team=null; p.faFrom=others[i].id; p.faGrade='C'; p.faPrevSal=250; p.sal=250; p.ask={annual:ask,years:4}; p.ask0=ask; G.fa.pool.push(p.id); G.fa.ai[p.id]={}; return p; };
   const p=mk(0,64,700), q=mk(1,58,400); mk(2,56,300);
   const T=others.filter(t=>t.id!==p.faFrom&&faAiOk(t.id,p,null)).slice(0,3); G.fa.ai[p.id][T[0].id]={annual:620,years:4}; faRzS().st[p.id]=G.day-1; faRzS().it[p.id]={[T[0].id]:{d:G.day-3}}; faRzInterest(p,T[1],{annual:600,years:4},G.day-2); if(T[2])faRzInterest(p,T[2],{annual:600,years:4},G.day-1); faRzLog(p.id,tname(T[0].id)+' 첫 제시: '+faRzVague({annual:620,years:4}));
   G.fa.warned={[p.id]:1}; A.go('transfer:fa'); UI.faSel=p.id; render(); /* the first render after a new G clears screen state (uiSaveSync) */ return {p:p.id,q:q.id,T:T.map(t=>t.id)}; });
  const t=async(name,fn)=>{try{await fn();console.log('PASS '+width+' '+name);}catch(e){fails++;console.error('FAIL '+width+' '+name+': '+e.message.split('\n')[0]);}};
  const fit=async()=>{ if(!mobile)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2),'PC has no page scroll'); else assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'390: no horizontal overflow'); };
  const panel=page.locator(`.fz[data-fz="${ids.p}"]`).first();
  const inView=async()=>{ await panel.scrollIntoViewIfNeeded(); const b=await panel.boundingBox(); assert.ok(b&&b.x>=0&&b.x+b.width<=width+1,'panel inside the viewport width '+JSON.stringify(b)); };
  await t('market panel: interest list, best public offer only roughly, days left, actions',async()=>{
   await panel.waitFor({state:'visible'}); const tx=(await panel.innerText()).replace(/\s+/g,' ');
   assert.match(tx,/최고 공개 조건/); assert.match(tx,/4년 \d+억대/,'rival offer shown as a band: '+tx); assert.ok(!tx.includes('6.2억'),'exact rival salary leaked: '+tx);
   assert.match(tx,/남은 기간 \d+일/); assert.match(tx,/관심/); for(const l of ['관심 등록','제시','조건 올리기','조건 추가','포기']) /* old→new (owner 11-27): button 레이즈 → 조건 올리기 */assert.ok(tx.includes(l),'button '+l);
   assert.ok(await panel.locator('.fz-c').count()>=2,'interested clubs listed'); await inView(); await fit(); await page.screenshot({path:path.join(OUT,`market-${width}.png`)}); });
  await t('관심 등록 then 제시 (opening price under the ask)',async()=>{
   await panel.locator('[data-a="faInt"]').click(); await page.waitForFunction(id=>G.fa.rz.it[id][G.user]&&document.querySelector(`.fz[data-fz="${id}"]`)?.innerText.includes('관심 철회'),ids.p);
   await page.locator(`.fz[data-fz="${ids.p}"] [data-a="faBid"]`).click(); await page.waitForFunction(id=>!!G.fa.offers[id],ids.p);
   const o=await page.evaluate(id=>({o:G.fa.offers[id],ask:G.players[id].ask.annual,msg:UI.faMsg&&UI.faMsg.t}),ids.p); assert.ok(o.o.annual<o.ask,'opening price under the ask '+JSON.stringify(o)); assert.ok(o.msg,'agent answer shown'); await fit(); });
  await t('rival raise is relayed to the inbox and 조건 올리기 beats it',async()=>{
   const m=await page.evaluate(({p,T})=>{ const pl=G.players[p]; delete G.fa.offers[p].rej; faRzS().uo[p]=offScore(G.fa.offers[p]); let mail=null; for(let i=0;i<25&&!mail;i++){ G.day++; faRzDaily(pl,G.day); mail=G.mail.find(x=>(x.acts||[]).some(a=>a.a==='faRaise')&&x.ref===p); } if(!mail){ G.fa.ai[p][T[0]]={annual:Math.round(G.fa.offers[p].annual*1.08/5)*5,years:4}; faRzS().rl[p]=-1; faRzRelay(pl,[{tid:T[0],a:G.fa.ai[p][T[0]].annual,y:4,kind:'raise'}]); mail=G.mail.find(x=>(x.acts||[]).some(a=>a.a==='faRaise')&&x.ref===p); } render(); return mail&&{subj:mail.subj,body:mail.body}; },{p:ids.p,T:ids.T});
   assert.ok(m&&/년을 제시했습니다/.test(m.body),'relay mail '+JSON.stringify(m));
   const before=await page.evaluate(id=>{ const b=faRzBest(G.players[id],G.user); return {mine:G.fa.offers[id]&&G.fa.offers[id].annual,rv:b&&b.annual}; },ids.p);
   await page.locator(`.fz[data-fz="${ids.p}"] [data-a="faRaise"]`).click(); await page.waitForFunction(()=>UI.faMsg&&UI.faMsg.t);
   const after=await page.evaluate(id=>({mine:G.fa.offers[id]&&G.fa.offers[id].annual,msg:UI.faMsg.t,log:(G.fa.rz.log[id]||[]).map(x=>x.t).join('|')}),ids.p);
   assert.ok(after.mine>before.mine||/조건 올림/.test(after.log) /* old→new: log 레이즈 → 조건 올림 */,'raise moved our offer '+JSON.stringify([before,after])); await inView(); await fit(); await page.screenshot({path:path.join(OUT,`raise-${width}.png`)}); });
  await t('포기 removes our offer and interest',async()=>{ await page.locator(`.fz[data-fz="${ids.p}"] [data-a="faQuit"]`).click(); await page.waitForFunction(id=>!G.fa.offers[id]&&!G.fa.rz.it[id][G.user],ids.p); await fit(); });
  await t('market table marks our interest',async()=>{ await page.evaluate(id=>{ faRzInt(id); UI.faSel=null; A.go('transfer:fa'); },ids.q); const txt=await page.evaluate(()=>document.body.innerText); assert.ok(/관심/.test(txt),'관심 status'); await fit(); });
  assert.deepEqual(errors,[],'page errors');
  await ctx.close(); }
 }catch(e){ fails++; console.error('FAIL '+e.stack.split('\n').slice(0,3).join(' ')); }
 finally{ if(browser)await browser.close(); await srv.close(); }
 if(fails){ console.error('fa-raise-1126: '+fails+' failed'); process.exit(1); } console.log('fa-raise-1126: all passed'); })();
