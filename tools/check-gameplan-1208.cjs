const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    /* 12-10 phone landscape added (old: 1366x768 and 390x844 only): the 합의/되돌리기 bar hid behind lists/menus on phones */
    for(const [width,height] of [[1366,768],[390,844],[844,390]]){
      const phone=width!==1366;
      const page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',msg=>{ if(msg.type()==='error'&&!msg.text().includes('Failed to load resource'))errors.push(msg.text()); });
      await page.route('https://**/*',route=>route.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(()=>{
        DEMO.on=false;
        withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
        ovsWorldStart(); wpsMigrate();
        G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
        UI.title=false; UI.trimHidden=true; G.day=G.cal.open+5;
        if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
        G.entryY=G.year;
        for(const team of G.teams)setEntry(team.id);
        roleSync(G.user);
        A.go('roster:gplan');
      });
      /* 12-10 player report: after a lineup edit on a phone the manager bar (합의/되돌리기) was scrolled away or covered. Its buttons must be hit-testable at any scroll position, above the bottom nav. */
      const barOk=async label=>{
        for(const top of phone?[0,400,1e6]:[0]){
          const r=await page.evaluate(top=>{
            const w=document.querySelector('.gp-wrap'); if(w&&top)w.scrollTop=top;
            const m=document.querySelector('.gp-mbar'), nav=document.querySelector('.bnav'); if(!m)return {miss:true};
            const navTop=nav&&nav.getBoundingClientRect().height?nav.getBoundingClientRect().top:innerHeight;
            return {bad:[...m.querySelectorAll('button')].map(b=>{ const q=b.getBoundingClientRect(), x=q.left+q.width/2, y=q.top+q.height/2, h=document.elementFromPoint(x,y);
              return (h===b||b.contains(h))&&q.bottom<=navTop+1&&q.top>=0?null:b.textContent.trim()+'@'+Math.round(q.top)+' hit '+(h&&String(h.className||h.tagName)); }).filter(Boolean)};
          },top);
          assert.ok(!r.miss,label+' manager bar missing');
          assert.deepEqual(r.bad,[],label+' manager bar buttons hidden at scroll '+top);
        }
        await page.evaluate(()=>{ const w=document.querySelector('.gp-wrap'); if(w)w.scrollTop=0; });
      };
      const checkLayout=async tab=>{
        const dimensions=await page.evaluate(()=>({
          width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,
          windowWidth:innerWidth,windowHeight:innerHeight,
        }));
        assert.ok(dimensions.width<=dimensions.windowWidth+1,tab+' horizontal overflow '+JSON.stringify(dimensions));
        if(width===1366)assert.ok(dimensions.height<=dimensions.windowHeight+1,tab+' document scroll '+JSON.stringify(dimensions));
      };
      for(const tab of ['def','off','pit']){
        await page.evaluate(tab=>A.gpTab(tab),tab);
        await page.locator('.gp-'+tab).waitFor();
        await checkLayout(tab);
        // 경기 운영 has its own main-menu entry and one set of board buttons.
        assert.equal(await page.locator('main.content nav.sec-row:visible,.rt-tabs:visible').count(),0,tab+' has unrelated roster navigation');
        const board=page.locator('button[data-a="gpTab"]:visible');
        assert.deepEqual(await board.evaluateAll(bs=>bs.map(b=>b.dataset.v)),['prep','def','off','pit']);
        assert.deepEqual(await board.evaluateAll(bs=>bs.filter(b=>b.classList.contains('on')).map(b=>b.dataset.v)),[tab]);
        /* owner 12-11: on a portrait phone the 수비·공격·투수 switch is the first row of the page, and the board selects show full labels */
        if(width<700){
          const top=await page.evaluate(()=>{ const w=document.querySelector('.gp-wrap'), t=document.querySelector('.gp-phtabs [data-a="gpTab"]'); if(w)w.scrollTop=0;
            return {first:!!w&&w.firstElementChild===document.querySelector('.gp-phtabs'),n:document.querySelectorAll('[data-a="gpTab"]').length,top:t?Math.round(t.getBoundingClientRect().top-w.getBoundingClientRect().top):null,
              cut:[...document.querySelectorAll('.gp-board-controls select')].filter(s=>s.scrollWidth>s.clientWidth+1||s.getBoundingClientRect().width<120).map(s=>s.options[s.selectedIndex]?.text)}; });
          /* 12-15 old→new: 경기 준비 joins the three original tabs in the pinned row. */
          assert.deepEqual(await page.locator('.gp-phtabs [data-a="gpTab"]').evaluateAll(bs=>bs.map(b=>b.dataset.v)),['prep','def','off','pit']);
          assert.ok(top.first&&top.n===4&&top.top!=null&&top.top<12,tab+' phone board switch at the top '+JSON.stringify(top));
          assert.deepEqual(top.cut,[],tab+' board selects clipped');
        }
      }
      /* 12-13 mobile-fix 8–9 old→new: 경기 운영 moved from the squad row to the main menu. Keep one route and exercise the actual link. */
      await page.evaluate(()=>A.go('roster:list'));
      await page.locator('.gp-wrap').waitFor({state:'detached'});
      assert.equal(await page.locator('.subtabs button').filter({hasText:'경기 운영'}).count(),0,'duplicate 경기 운영 in squad tabs');
      if(phone)await page.locator('.bnav [data-a="menu"]').tap();
      const open=page.locator((phone?'.menu-quick':'.fmside')+' [data-a="go"][data-v="roster:gplan"]');
      await open.waitFor();
      assert.equal(await open.count(),1,'경기 운영 main entry');
      assert.equal((await open.innerText()).trim(),'경기 운영');
      const entry=await open.boundingBox();
      assert.ok(entry&&entry.width>0&&entry.x>=0&&entry.x+entry.width<=width&&entry.y>=0&&entry.y+entry.height<=height,'경기 운영 entry off screen '+JSON.stringify(entry));
      if(phone)await open.tap();else await open.click();
      await page.locator('.gp-wrap').waitFor();
      assert.equal(await page.locator('.menu-sheet:visible').count(),0,'menu still covers the game plan');

      await page.evaluate(()=>{
        A.gpTab('def');
        const select=document.querySelector('[data-list-action="gpFieldBatter"]');
        const p=G.players[+select.value];
        p.bt='우';
        p.spr={y:G.year,points:Array(40).fill(['SS','OUT',-30,40])};
        render();
      });
      const ss=page.locator('.gp-def .fp-SS');
      const rect=()=>ss.evaluate(e=>({x:e.offsetLeft,y:e.offsetTop,h:e.offsetHeight}));
      const depth=page.getByLabel('내야 깊이',{exact:true}), shift=page.getByLabel('내야 좌우',{exact:true});
      await page.getByRole('button',{name:'+ 상황 추가',exact:true}).click();
      const formations=page.getByRole('group',{name:'팀 대형'});
      await formations.getByRole('button',{name:'내야 전진',exact:true,pressed:true}).waitFor();
      await page.getByLabel('이닝',{exact:true}).selectOption('8');
      await page.getByLabel('수비 팀 점수 차',{exact:true}).selectOption('lead1');
      await page.getByRole('button',{name:'1루',exact:true}).click();
      assert.match(await page.locator('.gp-field-chips [aria-pressed=true]').innerText(),/1루 주자.*3루 주자.*8회 이후.*1점 리드/);
      await formations.getByRole('button',{name:'기본',exact:true}).click();
      // The preview uses a reference park. Compare the offsets with an
      // actual fielder in the same park for neutral, deep and shifted play.
      for(const preset of ['base','deep','right','base']){
        await formations.locator('[data-v="'+preset+'"]').click();
        const positions=await page.evaluate(name=>{
          const dim={lf:99,cf:122,rf:99};
          const fs={gpPosition:{active:true,axes:gpFieldPreset(name)}};
          return ['LF','CF','RF'].map(pos=>{
            const style=document.querySelector('.gp-def .fp-'+pos).style;
            const x=parseFloat(style.getPropertyValue('--gp-dx')),y=parseFloat(style.getPropertyValue('--gp-dy'));
            const [bx,by]=bpStart(null,pos,dim,'R'),[fx,fy]=bpStart(fs,pos,dim,'R');
            return {pos,x,y,dx:(fx-bx)*1.22,dy:(by-fy)*1.22};
          });
        },preset);
        for(const q of positions)assert.ok(Number.isFinite(q.x)&&Number.isFinite(q.y)&&
          Math.abs(q.x-q.dx)<=.0051&&Math.abs(q.y-q.dy)<=.0051,'outfield '+preset+' '+JSON.stringify(q));
      }
      const beforePreset=await rect();
      await formations.getByRole('button',{name:'내야 전진',exact:true}).click();
      assert.ok((await rect()).y-beforePreset.y>=beforePreset.h*.25,'formation preset moves the shortstop');
      if(process.env.SHOT&&[1366,390].includes(width)){
        fs.mkdirSync(process.env.SHOT,{recursive:true});
        await page.evaluate(phone=>{
          const w=document.querySelector('.gp-wrap'), col=document.querySelector('.gp-def>.gp-tcol');
          w.scrollTop=0; col.scrollTop=0;
          if(phone)w.scrollTop=document.querySelector('.gp-def .fmp-box').getBoundingClientRect().top-220;
        },phone);
        await page.screenshot({path:path.join(process.env.SHOT,`board-${width}.png`),animations:'disabled'});
        if(phone){
          await page.evaluate(()=>{
            const w=document.querySelector('.gp-wrap'), rules=document.querySelector('.gp-rules-head');
            w.scrollTop+=rules.getBoundingClientRect().top-w.getBoundingClientRect().top-60;
          });
          await page.screenshot({path:path.join(process.env.SHOT,`rules-${width}.png`),animations:'disabled'});
        }
      }
      await page.getByLabel('조건',{exact:true}).selectOption('in');
      await page.locator('.gp-field-details summary').click();
      await depth.selectOption('normal');
      await shift.selectOption('normal');
      const plain=await rect();
      await depth.selectOption('in');
      assert.ok((await rect()).y-plain.y>=plain.h*.25,'SS moves toward home by at least 25% of card height');
      await depth.selectOption('normal');
      await page.evaluate(()=>{
        window.gpTestAnimations=[];
        window.gpTestAnimate=Element.prototype.animate;
        Element.prototype.animate=function(frames,options){
          if(this.matches('.gp-def .fp-SS'))window.gpTestAnimations.push({frames,options});
          return window.gpTestAnimate.call(this,frames,options);
        };
      });
      await shift.selectOption('right');
      assert.ok(plain.x-(await rect()).x>=plain.h*.25,'SS moves toward pull side by at least 25% of card height');
      const animations=await page.evaluate(()=>{
        Element.prototype.animate=window.gpTestAnimate;
        const moves=window.gpTestAnimations;
        delete window.gpTestAnimate;
        delete window.gpTestAnimations;
        return moves;
      });
      assert.ok(animations.some(({frames,options})=>options.duration===300&&frames[0].translate!==frames[1].translate),'field movement is animated');
      await page.getByRole('button',{name:/평소/}).click();
      await depth.selectOption('normal');
      await shift.selectOption('normal');
      const beforePlayer=(await rect()).x;
      await ss.locator('.fmc-m').click();
      await page.getByRole('dialog').getByRole('button',{name:'당겨',exact:true}).click();
      assert.ok((await rect()).x<beforePlayer-1,'player shades toward pull side');
      await page.getByRole('dialog').getByRole('button',{name:'닫기'}).click();
      assert.match(await page.locator('.gp-spray').textContent(),/40타구.*100%/);
      await page.getByRole('button',{name:'+ 상황 추가',exact:true}).click();
      await page.getByRole('button',{name:'3루',exact:true}).click();
      await page.getByLabel('이닝',{exact:true}).selectOption('1');
      await page.getByLabel('수비 팀 점수 차',{exact:true}).selectOption('any');
      await page.getByLabel('아웃',{exact:true}).selectOption('any');
      await page.getByLabel('타자',{exact:true}).selectOption('pull');
      await formations.getByRole('button',{name:'타석 맞춤 시프트',exact:true}).click();
      await page.getByRole('button',{name:'합의',exact:true}).click();
      assert.equal(await page.evaluate(()=>gpCur(G.user).L.field.rules.at(-1).id),'normal');
      const agreed=await page.evaluate(()=>gpCur(G.user).L.field.rules.find(r=>r.condition==='custom'));
      assert.equal(agreed?.ia,'pull');
      assert.deepEqual(agreed?.when,{runners:0,inn:1,outs:'any',score:'any',hitter:'pull'});
      await checkLayout('tactics board');
      await page.evaluate(()=>A.gpTab('off'));
      const policy=page.getByRole('group',{name:'휴식 정책'});
      await policy.getByRole('button',{name:'보통',pressed:true}).waitFor();
      await policy.getByRole('button',{name:'적극'}).click();
      await policy.getByRole('button',{name:'적극',pressed:true}).waitFor();
      assert.equal(await page.evaluate(()=>G.teams[G.user].restPolicy),'active');
      await checkLayout('active rest policy');
      await policy.getByRole('button',{name:'최소'}).click();
      await policy.getByRole('button',{name:'최소',pressed:true}).waitFor();
      await policy.getByRole('button',{name:'보통'}).click();
      await policy.getByRole('button',{name:'보통',pressed:true}).waitFor();
      const order=()=>page.evaluate(()=>gpDraft().lnR.map(x=>x[0]));
      const before=await order();
      if(!phone){
        await page.locator('.fmr[data-gpd="s:0"]').dragTo(page.locator('.fmr[data-gpt="s:1"]'));
      }else{
        await page.locator('button[data-a="gpTap"][data-v="s:0"]').first().tap();
        await page.locator('button[data-a="gpTap"][data-v="s:1"]').first().tap();
      }
      assert.deepEqual((await order()).slice(0,2),[before[1],before[0]]);
      await barOk('after lineup swap');
      const menu=page.locator('.fmr[data-gpd="s:0"] [data-a="gpMenu"]');
      await menu.click();
      const weekRest=page.locator('.gpm [data-a="gpWeekRest"]');
      await weekRest.click();
      assert.equal(await weekRest.getAttribute('aria-pressed'),'true');
      assert.equal(await page.evaluate(id=>G.players[id].fatRest.until-G.day,before[1]),6);
      await weekRest.click();
      assert.equal(await weekRest.getAttribute('aria-pressed'),'false');
      await page.locator('.gpm [data-a="gpPi"][data-v$=":ap:2"]').click();
      await menu.click();
      await barOk('after player menu edit');
      if(phone&&width>=700){
        const restore=await page.locator('[data-a="gpLnAct"][data-v="undo"]').boundingBox();
        const player=await menu.boundingBox();
        assert(restore.x>=player.x+player.width,'lineup restore and player menu aligned at the same tap position after scrolling');
      }
      await page.locator('[data-a="gpLnAct"][data-v="undo"]').click();
      assert.deepEqual(await order(),before);
      assert.equal(await page.evaluate(id=>gpDraft().pi[id].ap,before[1]),2);
      const bench=page.locator('tr[data-v^="b:"]:visible').first();
      const benchId=Number((await bench.getAttribute('data-v')).slice(2));
      await bench.click();
      await page.locator('button[data-a="gpTap"][data-v="ph:R"]').first().click();
      assert.equal(await page.evaluate(()=>gpDraft().php.R),benchId);
      const refreshed=await page.evaluate(()=>{
        A.gpTap('s:0');
        const old=UI.gpD;
        return advRunStart((function*(){ G.day++; yield; })(),()=>{ A.go('roster:gplan'); })
          .then(()=>UI.gpD!==old&&UI.gpD._day===G.day&&UI.gpSel==null&&Object.keys(UI.gpD.pi).length===0);
      });
      assert.ok(refreshed,'draft and tap selection must refresh together on advancement');
      const rosterRefresh=await page.evaluate(()=>{
        const old=gpDraft(), id=old.lnR[0][0], p=G.players[id];
        p.e1=false;
        const current=gpDraft();
        p.e1=true;
        return current!==old&&!current.lnR.some(x=>x[0]===id);
      });
      assert.ok(rosterRefresh,'a same-day roster edit must invalidate the cached board');
      await page.evaluate(()=>{
        A.gpTab('pit');
        const pen=gpDraft().pen;
        pen.mr.push(...pen.su.splice(0));
        render();
      });
      await page.locator('.fmc-face[data-a="gpTap"][data-v^="pen:"]:visible').last().click();
      await page.locator('[data-a="gpTap"][data-v="sk:su.1"]:visible').first().click();
      assert.equal(await page.evaluate(()=>gpDraft().pen.su.length),0);
      /* 12-11 owner: real drag and drop with mouse (1366) and touch long-press (phones; CDP touch events) on all three boards; legal drops outlined, the one under the pointer glows, 합의/되돌리기 unchanged */
      const cdp=phone?await page.context().newCDPSession(page):null;
      const drag=async(from,to,opt={})=>{
        const src=page.locator(from).first(), dst=page.locator(to).first();
        if(opt.dstTop)await dst.evaluate(e=>e.scrollIntoView({block:'start'})); else await src.evaluate(e=>e.scrollIntoView({block:'center'}));
        const a2=await src.boundingBox(), b=await dst.boundingBox();
        const ax=a2.x+a2.width/2, ay=a2.y+Math.min(a2.height/2,30), bx=b.x+b.width/2, by=b.y+Math.min(b.height/2,30);
        if(phone&&opt.dstTop){
          const live=await page.evaluate(({ax,ay,bx,by})=>{
            const target=(x,y)=>document.elementFromPoint(x,y)?.closest('[data-a]')?.dataset.a;
            return [target(ax,ay),target(bx,by)];
          },{ax,ay,bx,by});
          assert.deepEqual(live,['gpTap','gpTap'],'both pitcher cards are reachable above the decision bar at '+width);
        }
        const mid=()=>page.evaluate(sel=>({st:gpDndState(),tg:document.querySelectorAll('[data-gst=tgt][data-dnd]').length,over:!!document.querySelector(sel+'.over'),ghost:!!document.querySelector('.gp-ghost')}),to);
        let m;
        if(!phone){
          await page.mouse.move(ax,ay); await page.mouse.down();
          for(let k=1;k<=12;k++)await page.mouse.move(ax+(bx-ax)*k/12,ay+(by-ay)*k/12);
          m=await mid(); await page.mouse.up();
        }else{
          const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
          await T('touchStart',ax,ay);
          if(!opt.swipe)await page.waitForTimeout(450);
          for(let k=1;k<=12;k++)await T('touchMove',ax+(bx-ax)*k/12,ay+(by-ay)*k/12);
          m=await mid(); await T('touchEnd');
        }
        await page.waitForTimeout(60);
        return m;
      };
      await page.evaluate(()=>A.gpTab('off'));
      const ord0=await order();
      let m=await drag('.fmr[data-gpd="s:2"]','.fmr[data-gpt="s:4"]');
      assert.ok(m.st&&m.st.on&&m.tg>0&&m.over&&m.ghost,'batting order drag shows targets, hover glow and ghost '+JSON.stringify(m));
      let ord1=await order();
      assert.deepEqual([ord1[2],ord1[4]],[ord0[4],ord0[2]],'drag reorders the batting order');
      assert.equal(await page.evaluate(()=>gpDndState()),null);
      assert.equal(await page.locator('.gp-ghost').count(),0);
      await barOk('after drag reorder');
      if(phone){ /* a quick swipe (no hold) scrolls instead of dragging */
        m=await drag('.fmr[data-gpd="s:0"]','.fmr[data-gpt="s:3"]',{swipe:true});
        assert.ok(!(m.st&&m.st.on),'swipe without a hold must not start a drag');
        assert.deepEqual(await order(),ord1);
      }
      await page.locator('[data-a="gpLnAct"][data-v="undo"]').click();
      assert.deepEqual(await order(),ord0,'되돌리기 still restores after a drag');
      /* A held finger need not move while rows scroll past it. The sticky tabs and decision bar are outside the playable area. */
      // All nine slots fit above the bottom edge at 390x844 after the redundant header is gone.
      const shortBoard=phone&&width<600&&height>780;
      if(shortBoard)await page.setViewportSize({width,height:780});
      if(phone)for(const up of [true,false]){
        const p=await page.evaluate(up=>{
          const wrap=document.querySelector('.gp-wrap');
          const top=document.querySelector('.gp-phtabs')?.getBoundingClientRect().bottom||wrap.getBoundingClientRect().top;
          const bottom=document.querySelector('.gp-mbar').getBoundingClientRect().top;
          const slot=i=>document.querySelector('.fmr[data-gpt="s:'+i+'"]').getBoundingClientRect();
          const dst=up?2:innerWidth<600?8:4, src=dst+(up?3:-3), y=up?top+12:bottom-12;
          wrap.scrollTop+=slot(dst).top+slot(dst).height/2-y;
          const r=slot(src), x=r.left+r.width/2, from=r.top+r.height/2;
          const at=y=>document.elementFromPoint(x,y)?.closest('[data-gpt]')?.dataset.gpt;
          return {x,y,from,start:wrap.scrollTop,h:r.height,ready:at(from)==='s:'+src&&at(y)==='s:'+dst};
        },up);
        assert.ok(p.ready,'edge drag starts on visible lineup cards '+JSON.stringify(p));
        const touch=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:y==null?[]:[{x:p.x,y,id:1}]});
        await touch('touchStart',p.from);
        await page.waitForFunction(()=>gpDndState()?.on);
        await touch('touchMove',p.y);
        await page.waitForFunction(start=>document.querySelector('.gp-wrap').scrollTop!==start,p.start,{timeout:3000});
        const samples=await page.evaluate(async p=>{
          const w=document.querySelector('.gp-wrap'), samples=[];
          for(let i=0;i<14;i++){
            await new Promise(r=>requestAnimationFrame(r));
            const t=document.elementFromPoint(p.x,p.y)?.closest('[data-gpt]')?.dataset.gpt;
            const over=document.querySelector('[data-gpt].over')?.dataset.gpt;
            samples.push([w.scrollTop-p.start,t&&gpFits(gpDndState().t,t)?t:null,over||null]);
          }
          return samples;
        },p);
        // CDP can acknowledge the command one frame before pointercancel is dispatched.
        // Record the result synchronously after the game listener, and require cleanup in that event.
        await page.evaluate(()=>{
          window.qcBoardCancel=null;
          document.addEventListener('pointercancel',()=>{
            window.qcBoardCancel=[!!gpDndState()?.on,document.querySelectorAll('.gp-ghost,[data-gpt].over,[data-dnd]').length];
          },{once:true,capture:true});
        });
        await touch('touchCancel');
        await page.waitForFunction(()=>window.qcBoardCancel!==null,undefined,{timeout:3500});
        assert.deepEqual(await page.evaluate(()=>window.qcBoardCancel),[false,0]);
        assert.ok(samples.some(([d])=>(up?-d:d)>=p.h),'scroll at visible edge '+JSON.stringify(samples));
        assert.ok(samples.every(([,target,over])=>target===over),'hover follows the card under a stationary finger '+JSON.stringify(samples));
        assert.equal(await page.locator('.gp-ghost,[data-gpt].over,[data-dnd]').count(),0);
        assert.deepEqual(await order(),ord0,'cancelling the held drag preserves batting order');
      }
      if(shortBoard)await page.setViewportSize({width,height});

      await page.evaluate(()=>A.gpTab('def'));
      const posOf=()=>page.evaluate(()=>Object.fromEntries(gpDraft().lnR.map(x=>[x[1],x[0]])));
      const pos0=await posOf();
      /* two field cards whose centers are not covered by another card (on 844x390 the pitcher card sits over SS) */
      const [fa,fb]=await page.evaluate(()=>['LF','RF','CF','3B','1B','SS','2B','C'].filter(x=>{ const e=document.querySelector('.fmc[data-gpd="f:'+x+'"]'); if(!e)return false; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(), h=document.elementFromPoint(r.left+r.width/2,r.top+Math.min(r.height/2,30)); return h&&h.closest('[data-gpd]')===e; }).slice(0,2));
      m=await drag('.fmc[data-gpd="f:'+fa+'"]','.fmc[data-gpt="f:'+fb+'"]');
      assert.ok(m.over&&m.tg>0,'position drag highlights '+JSON.stringify(m));
      const pos1=await posOf();
      assert.deepEqual([pos1[fa],pos1[fb]],[pos0[fb],pos0[fa]],'drag swaps defensive positions');
      await page.evaluate(()=>A.gpTab('pit'));
      const pen0=await page.evaluate(()=>{ const D=gpDraft(); return {r0:D.rot[0],pen:document.querySelector('.fmc[data-gpd^="pen:"]').dataset.gpd}; });
      /* owner 12-12 pen order: relievers now start one row below the rotation (old: 마무리 sat beside 선발), so on 844x390 a centered source pushed r:0 under the header; scroll r:0 to the top of the board instead (both cards stay visible) */
      m=await drag(`.fmc[data-gpd="${pen0.pen}"]`,'.fmc[data-gpt="r:0"]',{dstTop:true});
      assert.ok(m.over,'pitcher drag highlights the rotation slot '+JSON.stringify(m));
      const pen1=await page.evaluate(()=>{ const D=gpDraft(); return {r0:D.rot[0],}; });
      assert.equal(pen1.r0,+pen0.pen.slice(4),'reliever dragged into the rotation');
      assert.ok(await page.evaluate(id=>!!gpPenAt(gpDraft().pen,id),pen0.r0),'old starter moves to the bullpen');
      await checkLayout('after drags');
      if(cdp)await cdp.detach();
      assert.deepEqual(errors,[]);
      console.log('PASS '+width+'x'+height+' tactics board, three boards, '+(phone?'tap':'drag')+', pointer drag on three boards, player menu, manager bar, undo, advance and layout');
      await page.close();
    }
  }finally{
    if(browser)await browser.close();
    server.close();
  }
})().catch(error=>{ console.error(error); process.exitCode=1; });
