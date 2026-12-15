/* player-talk 12-15: 만나기 menu on the player profile. SHOT=<dir> writes screenshots. Needs index.html (bash build.sh).
   Fix 12-15 (cafe 디오): at 701-1099px (PC at 125-150% Windows scaling, narrow window) .qacts scrolls sideways, so the
   dropdown was clipped and the button looked dead. Each case checks the open panel is really on top (elementFromPoint),
   opened by a real click from the roster list, on a fresh game (cash 50) and on a progressed save (no G.personal, earn 0,
   SEASON=1 also simulates to opening day at 1366). Off items must show a reason, never nothing. */
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');
const SIZES=[[1366,768],[1920,1080],[1024,768],[1093,614],[390,844]];
(async()=>{
  const server=await startHtmlServer(path.join(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of SIZES){
      const phone=width<=700;
      const context=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone,deviceScaleFactor:process.env.SHOT?2:1});
      const page=await context.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{ if(m.text().startsWith('talk-debug'))console.log(m.text()); });
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      const shot=async n=>{ if(!process.env.SHOT)return; fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`${n}-${width}.png`)}); };
      const fit=async n=>{ const f=await page.evaluate(()=>{ const d=document.documentElement; return {w:d.scrollWidth,cw:d.clientWidth,h:d.scrollHeight,ch:d.clientHeight}; });
        assert.ok(f.w<=f.cw+1,n+' horizontal overflow '+JSON.stringify(f)); if(width>=1100)assert.ok(f.h<=f.ch+1,n+' page scroll on PC '+JSON.stringify(f)); };
      /* the open panel's items must be the topmost element at their own centre (not clipped / covered) */
      const onTop=async n=>{ const r=await page.evaluate(()=>{ const p=document.querySelector('.pl-talk.open>.mmenu-p'); if(!p||p.hidden)return {open:false};
        const bad=[...p.querySelectorAll('.mmenu-i')].map(i=>{ const b=i.getBoundingClientRect(), x=b.left+b.width/2, y=b.top+b.height/2, e=document.elementFromPoint(x,y);
          return e&&i.contains(e)&&x>=0&&y>=0&&x<=innerWidth&&y<=innerHeight?null:(i.textContent.slice(0,12)+'@'+Math.round(x)+','+Math.round(y)+'->'+(e?e.className:'none')); }).filter(Boolean);
        return {open:true,bad,n:p.querySelectorAll('.mmenu-i').length}; });
        assert.ok(r.open,n+' menu did not open'); assert.ok(r.n>=2,n+' menu items '+r.n); assert.deepEqual(r.bad,[],n+' menu items clipped/covered'); };
      const openMenu=async n=>{ const btn=page.locator('.pl-talk>.mmenu-b:visible').first(); await btn.waitFor(); await btn.scrollIntoViewIfNeeded(); await btn.click();
        await page.locator('.pl-talk .mmenu-p:not([hidden])').first().waitFor({state:'attached'}); await onTop(n); };
      /* the result must be visible: the note under the toolbar or a toast */
      const seen=async (n,want)=>{ await page.waitForTimeout(150); const r=await page.evaluate(()=>{ const vis=e=>!!e&&!!e.offsetParent&&e.getBoundingClientRect().height>0;
        const note=document.querySelector('.pl-talk-note'), t=document.getElementById('toast'), toastEl=t&&t.classList.contains('on')&&getComputedStyle(t).visibility!=='hidden'?t:null;
        if(!(note&&vis(note))&&!toastEl)console.log('talk-debug',JSON.stringify({note:!!note,np:note&&note.parentElement&&note.parentElement.className,toast:t&&t.className+'|'+t.textContent}));
        return {msg:UI.pTalkMsg&&UI.pTalkMsg.t,note:vis(note)?note.textContent:'',toast:toastEl?toastEl.textContent:''}; });
        assert.ok(r.msg&&(r.note.includes(r.msg)||r.toast.includes(r.msg)),n+' result not shown '+JSON.stringify(r)); if(want)assert.ok(want.test(r.msg),n+' unexpected result '+r.msg); return r.msg; };
      /* player-talk2: a successful act opens the scene window (place, face, lines, 3 answers, result words), fully on screen and on top;
         an answer adds two lines and removes the answers; 닫기 removes it and the one-line note becomes the summary */
      const scene=async n=>{ await page.locator('#pltk [role="dialog"]').waitFor({state:'visible'});
        const r=await page.evaluate(()=>{ const d=document.querySelector('#pltk .pltk'), b=d.getBoundingClientRect(), vw=innerWidth, vh=innerHeight;
          const top=e=>{ const q=e.getBoundingClientRect(), x=q.left+q.width/2, y=q.top+q.height/2, h=document.elementFromPoint(x,y); return !!h&&e.contains(h); };
          return {inView:b.left>=0&&b.top>=0&&b.right<=vw+0.5&&b.bottom<=vh+0.5,box:[b.left,b.top,b.right,b.bottom].map(Math.round),place:d.querySelector('.pltk-head .muted').textContent,
            face:!!d.querySelector('.pltk-head .av,.pltk-head img,.pltk-head svg'),lines:d.querySelectorAll('.pltk-log .mt-l').length,ch:d.querySelectorAll('.pltk-ch .btn').length,
            res:d.querySelector('.pltk-res').textContent,num:/[0-9]|%/.test(d.querySelector('.pltk-res').textContent.replace('결과','')),btnTop:[...d.querySelectorAll('.pltk-ch .btn,.pltk-b .btn')].every(top),note:!!document.querySelector('.pl-talk-note')}; });
        assert.ok(r.inView,n+' scene clipped '+JSON.stringify(r.box)); assert.ok(r.place&&r.face&&r.lines>=2&&r.ch===3,n+' scene shape '+JSON.stringify(r));
        assert.ok(/친밀도/.test(r.res)&&!r.num,n+' result words '+r.res); assert.ok(r.btnTop,n+' scene buttons covered'); assert.ok(!r.note,n+' note shown with the window open');
        await fit(n+' scene'); await shot(n+'-scene');
        const l0=r.lines; await page.locator('#pltk .pltk-ch .btn').nth(1).click();
        const r2=await page.evaluate(()=>({lines:document.querySelectorAll('#pltk .pltk-log .mt-l').length,ch:document.querySelectorAll('#pltk .pltk-ch .btn').length}));
        assert.ok(r2.lines===l0+2&&r2.ch===0,n+' answer step '+JSON.stringify(r2)); await shot(n+'-answer');
        await page.locator('#pltk .pltk-b .btn').click(); await page.waitForFunction(()=>!UI.pTalk&&!document.querySelector('#pltk [role="dialog"]'));
        const msg=await page.evaluate(()=>UI.pTalkMsg&&UI.pTalkMsg.t); assert.ok(msg,n+' summary kept'); return msg; };
      /* 만나기 sits right after 면담 and is on screen without scrolling the action row */
      const nextTo=async n=>{ const r=await page.evaluate(()=>{ const t=[...document.querySelectorAll('.pl-talk')].find(e=>e.offsetParent); if(!t)return null; const prev=t.previousElementSibling, b=t.getBoundingClientRect();
        return {prev:prev&&prev.dataset?prev.dataset.v:null,cls:prev&&prev.className,x:[Math.round(b.left),Math.round(b.right)],vw:innerWidth}; });
        assert.ok(r,n+' no talk button'); assert.equal(r.prev,'bond',n+' 만나기 not next to 면담 '+JSON.stringify(r)); assert.ok(r.x[0]>=0&&r.x[1]<=r.vw,n+' 만나기 off screen '+JSON.stringify(r)); };
      const setup=async kind=>page.evaluate(kind=>{ DEMO.on=false; newGame(6); G.cfg=G.cfg||{}; G.cfg.edrAck=true; G.tut={done:true,step:99}; G.medSet=true; UI.title=false;
        if(kind==='fresh')personalState().cash=50; else { delete G.personal; if(G.myC)G.myC.earn=0; }
        UI.sheet=null; UI.tab='roster'; render(); },kind);
      /* real entry: click one of our players in the roster list (data-a="player"), not A.player() */
      const openFromList=async n=>{ const id=await page.evaluate(()=>{ const els=[...document.querySelectorAll('[data-a="player"]')].filter(e=>{ const p=G.players[+e.dataset.v], r=e.getBoundingClientRect(); return p&&p.team===G.user&&!p.foreign&&!(p.joinY>G.year)&&r.width>0&&r.height>0; });
          if(!els.length)return null; els[0].setAttribute('data-talk-pick','1'); return +els[0].dataset.v; });
        assert.ok(id!=null,n+': no clickable player of ours in the roster list');
        const el=page.locator('[data-talk-pick="1"]').first(); await el.scrollIntoViewIfNeeded(); await el.click();
        await page.waitForFunction(id=>UI.sheet===id,id); return id; };

      /* 1) fresh game, cash 50: paid act runs, turns off, and pressing it again says why */
      await setup('fresh'); const pid=await openFromList('fresh');
      await fit('profile'); await shot('profile'); await nextTo('profile');
      await openMenu('fresh'); await fit('menu'); await shot('menu');
      await page.locator('.pl-talk.open .mmenu-i[data-v^="meal:"]').first().click();
      const m1=await scene('meal');
      const r=await page.evaluate(id=>({last:G.personal.last.meal===G.day,t:UI.personalTarget===id}),pid);
      assert.ok(r.last&&r.t,'meal ran: '+JSON.stringify(r));
      await openMenu('fresh again');
      assert.ok(await page.locator('.pl-talk.open .mmenu-i.act-off[data-v^="meal:"]').count()===1,'meal now on cooldown');
      await fit('after'); await shot('after');
      await page.locator('.pl-talk.open .mmenu-i[data-v^="meal:"]').first().click({force:true}); await seen('cooldown reason',/다시 할 수|꽉 찼|잔액/);

      /* 2) progressed save: no G.personal, no salary earned yet. Paid meal is off and says why, free chat works */
      await setup('progressed');
      if(process.env.SEASON&&width===1366){ await page.evaluate(()=>{ for(let n=0;n<400&&!(period()==='season'&&G.day>=G.cal.open+3);n++){ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
          for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
          if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
          if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){} if(!G.mgr[G.user]&&(G.mmarket||[]).length)try{ hireMgr(G.mmarket[0].id,3); }catch(x){}
          const d0=G.day; advance('day'); if(G.day===d0)break; }
          delete G.personal; if(G.myC)G.myC.earn=0; UI.sheet=null; UI.tab='roster'; render(); });
        console.log(width,'season day',await page.evaluate(()=>dmd(G.day)+' '+period())); }
      await openFromList('progressed');
      await openMenu('progressed'); await shot('progressed-menu');
      assert.ok(await page.locator('.pl-talk.open .mmenu-i.act-off[data-v^="meal:"]').count()===1,'meal off without cash');
      await page.locator('.pl-talk.open .mmenu-i[data-v^="meal:"]').first().click({force:true}); await seen('no cash reason',/잔액/);
      await openMenu('progressed chat'); await page.locator('.pl-talk.open .mmenu-i[data-v^="chat:"]').first().click(); const m2=await scene('chat');
      await fit('progressed'); await shot('progressed-after');

      assert.deepEqual(errors,[],'page errors');
      console.log(width,'ok',m1,'|',m2);
      await context.close();
    }
  }finally{ if(browser)await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
