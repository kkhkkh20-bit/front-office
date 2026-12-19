/* mgr-ask 12-19: 감독에게 건의 menu on the player profile (cafe 1163). SHOT=<dir> writes screenshots. Needs index.html (bash build.sh).
   Plays a new game to the season once at 1366, then loads the same save at 390. For a 1군 and a 2군 player of ours it checks:
   the menu sits right after 만나기 and looks the same (button box and font), it lists only the asks for that player,
   the open panel is on top (not clipped), PC has no page scroll and 390 has no horizontal overflow, and 2군 기용 건의 answers. */
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
const SIZES=[[1366,768],[390,844]];
(async()=>{
  const server=await startHtmlServer(path.join(__dirname,'../index.html'));
  let browser, save=null;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of SIZES){
      const phone=width<=700;
      const context=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone,deviceScaleFactor:process.env.SHOT?2:1});
      const page=await context.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      const shot=async n=>{ if(!process.env.SHOT)return; fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`${n}-${width}.png`)}); };
      const fit=async n=>{ const f=await page.evaluate(()=>{ const d=document.documentElement; return {w:d.scrollWidth,cw:d.clientWidth,h:d.scrollHeight,ch:d.clientHeight}; });
        assert.ok(f.w<=f.cw+1,n+' horizontal overflow '+JSON.stringify(f)); if(width>=1100)assert.ok(f.h<=f.ch+1,n+' page scroll on PC '+JSON.stringify(f)); };
      if(!save){ save=await page.evaluate(()=>{ DEMO.on=false; newGame(6); G.cfg=G.cfg||{}; G.cfg.edrAck=true; G.tut={done:true,step:99}; G.medSet=true; UI.title=false;
        for(let n=0;n<400&&!(period()==='season'&&G.day>=G.cal.open+12);n++){ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
          for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
          if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
          if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){} if(!G.mgr[G.user]&&(G.mmarket||[]).length)try{ hireMgr(G.mmarket[0].id,3); }catch(x){}
          const d0=G.day; advance('day'); if(G.day===d0)break; }
        return JSON.stringify(G); }); }
      const day=await page.evaluate(s=>{ DEMO.on=false; G=JSON.parse(s); worldReset(); UI.title=false; UI.sheet=null; UI.tab='roster'; render(); return dmd(G.day)+' '+period(); },save);
      console.log(width,'day',day);
      const pick=await page.evaluate(()=>{ const L=playersOf(G.user).filter(p=>!p.foreign&&!p.prospect&&!(p.joinY>G.year)&&healthy(p)).sort((a,b)=>b.name.length-a.name.length||a.id-b.id);
        const e1=L.find(p=>p.e1&&!p.isP), f=L.find(p=>!p.e1&&!p.isP&&!fmAskWhy(p))||L.find(p=>!p.e1); return {e1:e1&&e1.id,f:f&&f.id}; });
      assert.ok(pick.e1!=null&&pick.f!=null,'players '+JSON.stringify(pick));
      for(const [tag,id,want] of [['e1',pick.e1,['askDown','askUse']],['farm',pick.f,['askUp','askFm']]]){
        await page.evaluate(id=>{ closeSheets(); A.player(id); },id); await page.waitForFunction(id=>UI.sheet===id,id);
        const look=await page.evaluate(()=>{ const a=[...document.querySelectorAll('.mgr-ask')].find(e=>e.offsetParent), t=[...document.querySelectorAll('.pl-talk')].find(e=>e.offsetParent); if(!a||!t)return {a:!!a,t:!!t};
          const st=e=>{ const b=e.querySelector('.mmenu-b'), c=getComputedStyle(b), r=b.getBoundingClientRect(); return {h:Math.round(r.height),fs:c.fontSize,bg:c.backgroundColor,bd:c.borderTopColor,rad:c.borderTopLeftRadius,fw:c.fontWeight}; };
          const r=a.getBoundingClientRect(); return {a:true,t:true,next:t.nextElementSibling===a,A:st(a),T:st(t),x:[Math.round(r.left),Math.round(r.right)],vw:innerWidth}; });
        assert.ok(look.a&&look.t,tag+' menus '+JSON.stringify(look)); assert.ok(look.next,tag+' 건의 is not right after 만나기'); assert.deepEqual(look.A,look.T,tag+' 건의 looks different from 만나기');
        await fit(tag+' profile'); await shot(tag+'-profile');
        const btn=page.locator('.mgr-ask>.mmenu-b:visible').first(); await btn.scrollIntoViewIfNeeded(); await btn.click();
        await page.locator('.mgr-ask .mmenu-p:not([hidden])').first().waitFor({state:'attached'});
        const r=await page.evaluate(()=>{ const p=document.querySelector('.mgr-ask.open>.mmenu-p'); if(!p||p.hidden)return {open:false};
          const items=[...p.querySelectorAll('.mmenu-i')]; const bad=items.map(i=>{ const b=i.getBoundingClientRect(), x=b.left+b.width/2, y=b.top+b.height/2, e=document.elementFromPoint(x,y); return e&&i.contains(e)&&x>=0&&y>=0&&x<=innerWidth&&y<=innerHeight?null:i.textContent.slice(0,12); }).filter(Boolean);
          return {open:true,acts:items.map(i=>i.dataset.a),txt:items.map(i=>i.textContent),bad}; });
        assert.ok(r.open,tag+' menu did not open'); assert.deepEqual(r.acts,want,tag+' asks'); assert.deepEqual(r.bad,[],tag+' items clipped'); console.log(width,tag,r.txt.join(' | '));
        await fit(tag+' menu'); await shot(tag+'-menu');
        if(tag==='farm'){ await page.locator('.mgr-ask.open .mmenu-i[data-a="askFm"]').first().click({force:true}); await page.waitForTimeout(200);
          const t=await page.evaluate(()=>{ const e=document.getElementById('toast'); return e?e.textContent:''; }); assert.ok(/2군 감독|건의|정규시즌|이미|거절/.test(t),'askFm answer '+t); console.log(width,'askFm:',t); await fit(tag+' after'); await shot(tag+'-after'); }
      }
      assert.deepEqual(errors,[],'page errors');
      console.log(width,'ok');
      await context.close();
    }
  }finally{ if(browser)await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
