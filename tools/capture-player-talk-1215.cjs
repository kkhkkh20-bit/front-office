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
      /* player-talk2 (owner: "감독 대화창처럼"): a successful act opens the same 면담 window as manager meetings (.meet-page): place in the heading,
         face, lines, 3 answer options; an answer adds GM line + reply + one result line in stage words; 면담 마치기 returns to the player screen */
      const scene=async (n,pid)=>{ await page.locator('.meet-page').waitFor({state:'visible'});
        const r=await page.evaluate(()=>{ const d=document.querySelector('.meet-page');
          const top=e=>{ const q=e.getBoundingClientRect(), x=q.left+q.width/2, y=q.top+q.height/2, h=document.elementFromPoint(x,y); return !!h&&e.contains(h); };
          return {pt:!!(UI.meet&&UI.meet.pt),head:d.querySelector('.meet-heading .eyebrow').textContent,face:!!d.querySelector('.meet-heading .mt-h .av,.meet-heading .mt-h img,.meet-heading .mt-h svg'),
            lines:d.querySelectorAll('.mt-log .mt-l').length,ch:d.querySelectorAll('.mt-opts [data-v^="pt:"]').length,chTop:[...d.querySelectorAll('.mt-opts [data-v^="pt:"]')].every(top)}; });
        assert.ok(r.pt&&r.face&&r.lines>=2&&r.ch===3&&r.chTop,n+' talk window '+JSON.stringify(r)); assert.ok(!/선수 면담실/.test(r.head),n+' place '+r.head);
        await fit(n+' scene'); await shot(n+'-scene');
        // On phones the answer can land under the previous tap. Let the
        // shell's 400 ms protection expire before deliberately choosing it.
        await page.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=410);
        await page.locator('.mt-opts [data-v="pt:1"]').click();
        const r2=await page.evaluate(()=>{ const S=[...document.querySelectorAll('.meet-page .mt-log .mt-sys')], last=S[S.length-1]; return {lines:document.querySelectorAll('.meet-page .mt-log .mt-l').length,ch:document.querySelectorAll('.mt-opts [data-v^="pt:"]').length,res:last?last.textContent:''}; });
        assert.ok(r2.lines===r.lines+2&&r2.ch===0,n+' answer step '+JSON.stringify(r2)); assert.ok(/친밀도/.test(r2.res)&&!/[0-9%]/.test(r2.res),n+' result line '+r2.res);
        await fit(n+' answer'); await shot(n+'-answer');
        await page.locator('.meet-page [data-a="meetClose"]').first().click(); await page.waitForFunction(id=>!UI.meet&&UI.sheet===id,pid);
        const msg=await page.evaluate(()=>UI.pTalkMsg&&UI.pTalkMsg.t); assert.ok(msg,n+' summary kept'); await fit(n+' closed'); return msg; };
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
      const m1=await scene('meal',pid);
      const r=await page.evaluate(id=>({last:G.personal.last.meal===G.day,t:UI.personalTarget===id}),pid);
      assert.ok(r.last&&r.t,'meal ran: '+JSON.stringify(r));
      await openMenu('fresh again');
      assert.ok(await page.locator('.pl-talk.open .mmenu-i.act-off[data-v^="meal:"]').count()===1,'meal now on cooldown');
      await fit('after'); await shot('after');
      await page.locator('.pl-talk.open .mmenu-i[data-v^="meal:"]').first().click({force:true}); await seen('cooldown reason',/다시 할 수|꽉 찼|잔액/);

      const notes=await page.evaluate(id=>{
        const start=G.day, before=G.personal.cash, p=G.players[id];
        const same=plTalkNote(p).includes(UI.pTalkMsg.t);
        const at=offset=>{
          closeSheets(); G.day=start+offset; render(); A.player(id);
          const box=document.createElement('div'); box.innerHTML=plTalkMenu(p);
          const meal=box.querySelector('.mmenu-i[data-v^="meal:"]');
          return [!!plTalkNote(p),!!document.querySelector('.pl-talk-note'),meal?.classList.contains('act-off')];
        };
        const next=at(1),ready=at(PERSONAL_ACT.meal.days);
        return [same,next,ready,before===G.personal.cash&&G.personal.last.meal===start];
      },pid);
      assert.deepEqual(notes,[true,[false,false,true],[false,false,false],true],'old meal cooldown cannot follow a player into a new day');

      /* 2) progressed save: no G.personal, no salary earned yet. Paid meal is off and says why, free chat works */
      await setup('progressed');
      if(process.env.SEASON&&width===1366){ await page.evaluate(()=>{ for(let n=0;n<400&&!(period()==='season'&&G.day>=G.cal.open+3);n++){ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
          for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
          if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
          if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){} if(!G.mgr[G.user]&&(G.mmarket||[]).length)try{ hireMgr(G.mmarket[0].id,3); }catch(x){}
          const d0=G.day; advance('day'); if(G.day===d0)break; }
          delete G.personal; if(G.myC)G.myC.earn=0; UI.sheet=null; UI.tab='roster'; render(); });
        console.log(width,'season day',await page.evaluate(()=>dmd(G.day)+' '+period())); }
      const pid2=await openFromList('progressed');
      await openMenu('progressed'); await shot('progressed-menu');
      assert.ok(await page.locator('.pl-talk.open .mmenu-i.act-off[data-v^="meal:"]').count()===1,'meal off without cash');
      await page.locator('.pl-talk.open .mmenu-i[data-v^="meal:"]').first().click({force:true}); await seen('no cash reason',/잔액/);
      await openMenu('progressed chat'); await page.locator('.pl-talk.open .mmenu-i[data-v^="chat:"]').first().click(); const m2=await scene('chat',pid2);
      await fit('progressed'); await shot('progressed-after');

      assert.deepEqual(errors,[],'page errors');
      console.log(width,'ok',m1,'|',m2);
      await context.close();
    }
  }finally{ if(browser)await browser.close(); await server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
