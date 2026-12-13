const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
// Run twice with the same output path, first on a pristine build, then the working tree.
const [mode,file,out]=process.argv.slice(2);
assert.ok(['before','after'].includes(mode)&&file&&out,'before|after path/to/index.html output-directory');
const screens=[
 ['inbox','inbox','main .ibx'],['gplan','roster:gplan','main .ws-page, main section'],['promo','club:fin','main section'],['club','club:info','main section'],
 ['roster','roster','.roster-list table.rt'],
 ['profile','roster','.pfh-t'],
 ['foreign','transfer:foreign','.foreign-candidates table,.foreign-candidates .fr-list'],
 ['free','transfer:free','.free-table'],
 ['calendar','cal','.sch-t,.cal-grid'],
 ['stats','league:rec','.stx-table'],
 ['finance','club:fin','.fr-t'],
 ['tryout','transfer:tryout','.try-t'],
 ['fa','transfer:fa','.tf-fa table,.ws-panel:has([data-fbar=fa])>.fl']
];
(async () => {
  fs.mkdirSync(out,{recursive:true});
  const server = await startHtmlServer(file);
  let browser;
  const errors=[];
  try {
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for (const [width,height] of [[1366,768],[390,844]]) {
      const page=await browser.newPage({viewport:{width,height}});
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(()=>{
        DEMO.on=false; FO_RNG=FrontOfficeCore.createSeededRandom(1213);
        newGame(6); fdStart(); fdAdvance(false);
        let n=0; while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
        if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
        G.tut={done:true,step:99}; G.medSet=true; G.day=KD(6,1);
        UI.title=false; UI.trimHidden=true;
        G.entryY=G.year;
        for(const t of G.teams)setEntry(t.id);
        for(const day of Object.keys(G.cal.sched).map(Number).filter(d=>d>=G.cal.open).slice(0,4)){
          G.day=day;
          for(const [h,a] of G.cal.sched[day])applyGame(day,h,a,simGame(day,h,a,false),false);
        }
        G.stops=[]; G.evs=[]; G.live=null; G.res=null; G.day=KD(6,1);
        const own=domestic(G.user).find(p=>!p.ys&&!p.isP);
        own.hist=Array.from({length:14},(_,i)=>({...ZB,y:G.year-1-i,t:G.user,lvl:'1군',g:120,pa:480,ab:420,h:125}));
        own.name='아주 긴 이름을 가진 선수';
        window.slimOwn=own.id;
        const released=G.teams.filter(t=>t.id!==G.user).flatMap(t=>domestic(t.id).filter(p=>!p.ys).slice(0,4));
        for(const p of released)toFree(p,'UI 검증',false,true);
      });
      for(const [name,route,selector] of screens.filter(([name])=>!process.env.SCREEN||process.env.SCREEN===name)) {
        await page.evaluate(([name,route])=>{
          closeSheets();
          if(name==='finance'){UI.it=UI.it||{};UI.it.fin='rep'}
          if(name==='tryout'){const t=tryInit(G.year); t.ann=G.day;t.ids=freeList().map(p=>p.id)}
          if(name==='fa'){
            G.fa={pool:[],offers:{},ai:{},open:true,openDay:G.day-2,closed:false,results:[],cap:3,outN:{},y0:G.year};
            for(const p of freeList()){p.faFrom=1;p.faGrade='B';p.faPrevSal=500;p.sal=500;p.ask={annual:900,years:4};p.ask0=900;G.fa.pool.push(p.id)}
          }
          A.go(route);
          if(name==='profile'){A.player(window.slimOwn);A.ptab('story')}
        },[name,route]);
        await page.waitForTimeout(320);
        const panel=page.locator(selector).filter({visible:true}).first();
        await panel.waitFor({timeout:5000});
        const metrics=await panel.evaluate(el=>{
          const box=e=>e.getBoundingClientRect();
          const rows=[...el.querySelectorAll(':scope>tbody>tr:not(.grp,.r2tr,.sch-mh),:scope:not(table)>*')].filter(e=>box(e).height);
          let bottom=innerHeight;
          for(let a=el.parentElement;a;a=a.parentElement){
            if(getComputedStyle(a).overflowY!=='visible')bottom=Math.min(bottom,box(a).top+a.clientTop+a.clientHeight);
          }
          const visible=rows.filter(x=>box(x).bottom<=bottom+.1&&box(x).top>=0);
          const labels=sel=>[...document.querySelectorAll(sel)].map(e=>[e.dataset.v??null,e.textContent.trim()]);
          return {
            top:Math.round(box(el).top), headerEnd:Math.round(box(el.tHead||el).top+(el.tHead?box(el.tHead).height:0)),
            first:Math.round(box(rows[0]).top),count:new Set(visible.map(x=>Math.round(box(x).top))).size,
            menu:labels('.fmside button,.bnav button,.fm-sub nav>button,main.content nav.sec-row>button,nav.sec-row2>button'),
            columns:[...el.querySelectorAll('thead th')].map(e=>e.textContent.trim()),
            heights:rows.map(e=>Math.round(box(e).height)),
            x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight
          };
        });
        const key=name+'-'+width, dest=path.join(out,mode+'-'+key);
        fs.writeFileSync(dest+'.json',JSON.stringify(metrics));
        await page.screenshot({path:dest+'.png'});
        const dump=await page.evaluate(()=>{const o=[];const tb=document.querySelector('main table.rt')||document.querySelector('main table');let e=tb;while(e&&e.tagName!=='MAIN'){const p=e.parentElement;for(const c of [...p.children]){const b=c.getBoundingClientRect();if(b.height&&b.top<260){const cs=getComputedStyle(c);o.push([c.tagName+'.'+String(c.className).replace(/ /g,'.').slice(0,50),Math.round(b.top),Math.round(b.bottom),cs.marginTop,cs.marginBottom,cs.paddingTop,cs.paddingBottom,cs.gap])}}e=p;}return o;});
        fs.writeFileSync(dest+'-gap.json',JSON.stringify(dump,null,0).replace(/\],/g,'],\n'));
        console.log(mode,key,metrics.top,metrics.headerEnd,metrics.first,metrics.count);
        if(mode!=='after')continue;
        const prior=JSON.parse(fs.readFileSync(path.join(out,'before-'+key+'.json')));
        assert.ok(metrics.x<=1&&metrics.y<=1,key+' page overflow');
        assert.deepEqual(metrics.menu,prior.menu,key+' navigation');
        assert.deepEqual(metrics.columns,prior.columns,key+' column order');
        assert.ok(metrics.top<prior.top&&metrics.count>=prior.count,key+' density');
        if(['roster','stats','profile','finance'].includes(name)){
          assert.ok(metrics.heights.length && metrics.heights.every(h=>h<=32),key+' compact rows');
        }
        if(width===1366 && ['roster','stats','finance'].includes(name)){
          assert.ok(metrics.top<=120,key+' table start');
        }
        if(name==='roster'){
          if(width===1366){
            assert.ok(metrics.headerEnd<=120,key+' header end');
            assert.ok(metrics.count>=prior.count+4,key+' full player rows');
          }
          assert.ok(metrics.heights.every((h,i)=>h<=prior.heights[i]),key+' row height');
          // The short first-team list may fit entirely. Scroll the full squad.
          const scope=page.locator('.roster-caption select[data-list-action=rscope]');
          await scope.selectOption('all');
          const pinned=await panel.evaluate(t=>{
            const sc=t.closest('.ws-scroll'),th=t.querySelector('.rtc-cur');
            const y=th.getBoundingClientRect().top;
            sc.scrollTop=100;
            const ok=sc.scrollTop>0&&Math.abs(th.getBoundingClientRect().top-y)<2;
            sc.scrollTop=0;return ok;
          });
          assert.ok(pinned,key+' sticky header');
          await scope.selectOption('one');
          const toggle=page.locator('.roster-caption .fbar-b');
          await toggle.click();
          await page.locator('#fbp-roster select[data-list-action=rsea]').selectOption('car');
          await page.keyboard.press('Escape');
          assert.equal(await toggle.locator('b').textContent(),'1');
          await toggle.click();
          await page.locator('#fbp-roster [data-a=fbarReset]').click();
          await page.keyboard.press('Escape');
          assert.equal(await toggle.locator('b').count(),0);
        }
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally {await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
