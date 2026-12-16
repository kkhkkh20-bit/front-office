/* Roster hub 12-13 browser check: the built index.html (bash build.sh) plus ./assets, with /api/v1/* answered in-process by the real
   Worker (worker/index.js) on fake D1 (node:sqlite) + fake R2. Editor publish -> list -> 받기 -> patch preview (photo kept),
   new-game roster mode 받기 -> library preview -> publish from the preview, report/delete, offline message, 1366x768 and 390x844 fit.
   SHOT=<dir> writes screenshots. CHROMIUM_EXECUTABLE_PATH as in CLAUDE.md. */
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const {chromium}=require('playwright'), {makeD1}=require('./lib/d1-shim.cjs');
const root=path.resolve(__dirname,'..'), siteDir=root;
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.glb':'model/gltf-binary','.wasm':'application/wasm'};
function startSite(){
  const server=http.createServer((q,r)=>{ let u=decodeURIComponent(new URL(q.url,'http://x').pathname); if(u==='/')u='/index.html';
    const f=path.resolve(siteDir,'.'+u); if(!(u==='/index.html'||u.startsWith('/assets/'))||!f.startsWith(siteDir)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); r.end(); return; }
    r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}); fs.createReadStream(f).pipe(r); });
  return new Promise(res=>server.listen(0,'127.0.0.1',()=>res({server,url:'http://127.0.0.1:'+server.address().port+'/'})));
}
function fakeR2(){ const m=new Map(); return {m,
  async put(k,v){ m.set(k,Buffer.from(v instanceof Uint8Array?v:new Uint8Array(await new Response(v).arrayBuffer()))); },
  async get(k){ const b=m.get(k); return b?{body:new Response(b).body}:null; },
  async delete(k){ for(const x of [].concat(k))m.delete(x); },
  async list({prefix=''}={}){ return {objects:[...m.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}; } }; }
(async()=>{
  const {handle}=await import(path.join(root,'worker/index.js'));
  const env={DB:makeD1(),SAVES:fakeR2(),CUP_ADMIN:'s3cret'};
  let offline=false, apiLog=[];
  const site=await startSite();
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  const shotDir=process.env.SHOT;
  try{
    /* migrate once */
    { const r=await handle(new Request('http://127.0.0.1/api/v1/admin/migrate',{method:'POST',headers:{Authorization:'Bearer s3cret'}}),env,Date.now()); assert.equal(r.status,200); }
    let first=true;
    for(const [width,height] of [[1366,768],[390,844]]){
      const phone=width===390;
      const ctx=await browser.newContext({viewport:{width,height},isMobile:phone,hasTouch:phone,deviceScaleFactor:shotDir?2:1});
      const page=await ctx.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/api/**',async route=>{
        const q=route.request(), u=new URL(q.url());
        if(offline)return route.abort('internetdisconnected');
        const h=Object.assign({},q.headers(),{'cf-connecting-ip':'10.1.0.'+(phone?2:1)}); delete h['content-length'];
        const body=['GET','HEAD'].includes(q.method())?undefined:q.postDataBuffer();
        const res=await handle(new Request(q.url(),{method:q.method(),headers:h,body}),env,Date.now());
        const buf=Buffer.from(await res.arrayBuffer()); apiLog.push(q.method()+' '+u.pathname+' '+res.status+' '+((res.headers.get('content-type')||'').includes('json')?buf.toString('utf8').slice(0,400):''));
        return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:buf});
      });
      await page.route(/^https:\/\//,r=>r.abort());
      await page.goto(site.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
      const shot=async n=>{ if(!shotDir)return; fs.mkdirSync(shotDir,{recursive:true}); await page.screenshot({path:path.join(shotDir,`${n}-${width}.png`)}); };
      const fit=async(n,sel)=>{ const f=await page.evaluate(sel=>{ const d=document.documentElement, b=sel&&document.querySelector(sel); const R=b?b.getBoundingClientRect().right:innerWidth; const wide=[...(b||document.body).querySelectorAll('*')].filter(x=>x.getBoundingClientRect().right>R+1).slice(-4).map(x=>x.tagName+'.'+x.className+':'+Math.round(x.getBoundingClientRect().right)); return {w:d.scrollWidth,cw:d.clientWidth,h:d.scrollHeight,ch:d.clientHeight,bw:b?b.scrollWidth:0,bcw:b?b.clientWidth:0,wide}; },sel);
        assert.ok(f.w<=f.cw+1&&(!sel||f.bw<=f.bcw+1),n+' horizontal overflow '+JSON.stringify(f)); return f; };
      /* ---- editor: publish the current save with one custom photo ---- */
      const pid=await page.evaluate(async()=>{ DEMO.on=false; newGame(6); G.cfg=G.cfg||{}; G.cfg.edrAck=true; G.tut={done:true,step:99}; G.medSet=true; UI.title=false;
        const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'); g.fillStyle='#c33'; g.fillRect(0,0,64,64);
        const p=playersOf(G.user)[0]; (G.cimg??={})['p:'+p.id]=c.toDataURL('image/webp',.8); render(); A.edrOpen(); A.edrOpen('patch'); return p.id; });
      await page.locator('.hub-tabs button',{hasText:'로스터 공유소'}).click();
      await page.locator('.hub-bar').waitFor();
      await page.waitForFunction(()=>UI.hub&&UI.hub.items!=null&&!UI.hub.busy);
      if(first)assert.match(await page.locator('.hub-empty').innerText(),/아직 올라온 로스터가 없습니다/);
      await fit('editor hub list','.edr-body');
      await page.locator('.hub-bar .btn',{hasText:'공유소에 올리기'}).click();
      await page.locator('.hub-form').waitFor();
      await page.locator('[data-hub-f=title]').fill(phone?'모바일 로스터':'테스트 리얼 로스터 2027');
      await page.locator('[data-hub-f=desc]').fill('사진 한 장과 구단 정보를 담은 로스터');
      await page.locator('.hub-fa .btn').click();
      assert.match(await page.locator('.hub-form .hub-msg').innerText(),/분류/,'tag required');
      await page.locator('[data-hub-f=tag]').selectOption('fiction');
      await page.locator('.hub-fa .btn').click();
      assert.match(await page.locator('.hub-form .hub-msg').innerText(),/확인하고 체크/,'notice ack required');
      await page.locator('[data-hub-f=ack]').check();
      await fit('publish form','.edr-body'); await shot('editor-publish-form');
      await page.locator('.hub-fa .btn').click();
      await page.waitForFunction(()=>UI.hub&&UI.hub.view==='list'&&UI.hub.sort==='mine',null,{timeout:60000}).catch(async e=>{ throw Error('publish failed: '+await page.evaluate(()=>UI.hub&&UI.hub.form&&UI.hub.form.msg)+' '+apiLog.slice(-4).join(' | ')); });
      const mine=await page.evaluate(()=>UI.hub.mine[0]);
      assert.equal(mine.photos,1,'custom photo packed'); assert.equal(mine.cover,true,'club badge cover by default'); assert.equal(mine.tag,'fiction'); assert.ok(mine.players>200&&mine.clubs===10,JSON.stringify(mine));
      assert.ok(!JSON.stringify(mine).match(/p[0-9a-f]{16}|ft1\./),'no account id/token in the item');
      assert.ok(mine.bal&&mine.bal.a>0&&mine.bal.s>=0&&mine.bal.d>=0,'balance numbers stored '+JSON.stringify(mine.bal));
      await page.locator('.hub-bar .seg button',{hasText:'인기순'}).click();
      await page.waitForFunction(()=>UI.hub.items&&UI.hub.items.length>0&&!UI.hub.busy);
      // 간편 보기에서 복사·신고와 보조 정보는 더보기 아래로 옮겼다.
      assert.equal(await page.locator('[data-a=hubCopy]').count(),0);
      assert.equal(await page.locator('[data-a=hubPlay]').count(),0,'editor never starts another world');
      await page.locator('[data-a="hubExtra"][data-v="'+mine.id+'"]').click();
      assert.ok(await page.locator('.hub-it .rb-tag').count()>=1,'balance badge on the hub card');
      assert.ok(['표준 균형','강화됨','판타지'].includes((await page.locator('.hub-it .rb-tag').first().innerText()).trim()));
      await fit('editor hub list with item','.edr-body'); await shot('editor-hub-list');
      // Capture this test's copy without changing the tester's system clipboard.
      await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{window.testCode=v;}}});});
      await page.locator('[data-a="hubCopy"][data-v="'+mine.id+'"]').click();
      const code=await page.evaluate(()=>window.testCode);
      assert.equal(code,'FO-'+mine.id);
      await page.waitForTimeout(450); /* the copied-code notice can move Link into the previous button's tap guard */
      await page.locator('[data-a="hubLink"][data-v="'+mine.id+'"]').click();
      const invite=await page.evaluate(()=>window.testCode);
      assert.equal(invite,site.url+'#roster='+code,'the share URL only contains the public code');
      const search=page.locator('[data-hub-q]');
      await search.fill(code.toUpperCase()); await search.press('Enter');
      await page.waitForFunction(q=>UI.hub.q===q&&!UI.hub.busy,code.toUpperCase());
      assert.deepEqual(await page.evaluate(()=>UI.hub.items.map(i=>i.id)),[mine.id],'exact share code');
      assert.ok(apiLog.some(l=>l.startsWith('GET /api/v1/rosters/'+mine.id+' 200')),'item endpoint');
      await fit('share code lookup','.edr-body');
      await search.fill(invite); await search.press('Enter');
      await page.waitForFunction(q=>UI.hub.q===q&&!UI.hub.busy,code);
      assert.deepEqual(await page.evaluate(()=>UI.hub.items.map(i=>i.id)),[mine.id],'an invite pasted into search');
      /* 받기 → 적용 전 확인. 진행 중인 게임에는 확인 없이 적용하지 않는다. */
      await page.locator('.hub-it .btn',{hasText:'적용 전 확인'}).first().click();
      await page.waitForFunction(()=>UI.edr&&UI.edr.patchPreview,null,{timeout:60000});
      const pv=await page.evaluate(()=>({players:UI.edr.patchPreview.players,errs:UI.edr.patchPreview.errors.length,tab:UI.edr.hubTab,title:UI.edr.patchPreview.title}));
      assert.equal(pv.tab,'file'); assert.ok(pv.players>=1,'photo row matched '+JSON.stringify(pv));
      assert.equal(await page.locator('.exl-preview .btn',{hasText:'패치 적용'}).count(),1);
      assert.equal(await page.locator('.exl-preview .rb .rb-tag').count(),1,'balance block in the patch preview');
      assert.match(await page.locator('.exl-preview .rb').innerText(),/평균 종합[\s\S]*지금 리그[\s\S]*특급 선수[\s\S]*구단 전력 차/);
      assert.equal(await page.locator('.exl-preview .rb-note').count(),0,'applying to the current save is not a new .fopatch start');
      await fit('editor preview','.edr-body'); await shot('editor-download-preview');
      /* report: own item refused; delete own (two taps) */
      await page.locator('.hub-tabs button',{hasText:'로스터 공유소'}).click();
      await page.locator('.hub-bar .seg button',{hasText:'내가 올린 글'}).click();
      await page.waitForFunction(()=>UI.hub.mine&&UI.hub.mine.length>0);
      /* ---- offline: message, no crash, file export still there ---- */
      offline=true;
      await page.locator('.hub-bar .seg button',{hasText:'최근 업데이트순'}).click();
      await page.waitForFunction(()=>UI.hub&&!UI.hub.busy&&UI.hub.bad);
      assert.match(await page.locator('.hub>.hub-msg').innerText(),/연결하지 못했습니다/);
      await shot('editor-offline');
      await page.locator('.hub-tabs button',{hasText:'파일'}).click();
      assert.equal(await page.locator('[data-a=patchSaveUI]').count(),1,'file export still offered');
      offline=false;
      /* ---- title screen: roster mode -> 공유소 -> 받기 -> preview -> publish from the preview ---- */
      await page.evaluate(()=>{ try{ A.edrClose(); }catch(e){} G=null; UI.title=true; UI.hub=null; A.tsGo('mode'); });
      assert.equal(await page.locator('.start-gallery [data-a=rsOpen]').count(),1);
      await page.evaluate(()=>A.tsGo('main'));
      await page.locator('.fb-menu [data-a=rsMain]').click();
      assert.equal(await page.locator('.hub-tabs [data-a=rsTab]').count(),3);
      assert.equal(await page.evaluate(()=>UI.rs.tab),'hub','board first');
      assert.equal(await page.locator('[data-a=rsSimple],[data-a=rsQuick],[data-a=rseNew],[data-rs-year]').count(),0);
      assert.equal(await page.locator('[data-a=rsTab][data-v=make]').count(),1);
      // File controls moved to their respective tabs. The board opens posts.
      assert.equal(await page.locator('[data-rs-file],[data-rs-edit-file]').count(),0);
      await page.click('[data-a=rsTab][data-v=lib]');
      assert.equal(await page.locator('[data-rs-file][data-rs-direct]').count(),1);
      await page.click('[data-a=rsTab][data-v=make]');
      assert.equal(await page.locator('[data-rs-edit-file]').count(),1);
      await page.click('[data-a=rsTab][data-v=hub]');
      await page.click('[data-a=hubSort][data-v=pop]');
      await page.click('[data-a=hubSort][data-v=new]');
      await page.waitForFunction(()=>UI.hub?.sort==='new'&&!UI.hub.busy);
      await page.waitForFunction(()=>UI.hub&&UI.hub.items&&UI.hub.items.length>0&&!UI.hub.busy,null,{timeout:30000});
      await fit('title hub'); await shot('title-hub-list');
      if(phone){
        // Phone boards scroll with the page. A slow or unavailable last post must give visible feedback.
        const original=await page.evaluate(()=>{
          const list=UI.hub.items;
          // Compact rows need a full page to exercise off-screen progress.
          UI.hub.items=Array.from({length:24},(_,i)=>({...list[0],id:'r'+String(i+1).padStart(12,'0'),cover:false,title:'목록 확인 '+(i+1)}));
          UI.hub.items.push(list[0]);hubDraw();return list;
        });
        await page.locator('.rbp-title').last().click();
        await page.waitForFunction(()=>UI.hub?.backPost?.y>innerHeight);
        const last=page.locator('[data-a=hubPlay]').last(), url='**/api/v1/rosters/'+mine.id+'/file';
        const visible=async sel=>{
          const b=await page.locator(sel).boundingBox();
          assert.ok(b&&b.y>=0&&b.y+b.height<=height&&b.height>=44,sel+' within reach '+JSON.stringify(b));
        };
        let release;
        const blocked=new Promise(resolve=>{ release=resolve; });
        await page.route(url,async route=>{ await blocked; await route.abort().catch(()=>{}); },{times:1});
        try{
          const begun=page.waitForRequest(url);
          await last.click();await begun;
          const signal=await page.evaluateHandle(()=>UI.hub.getReq.controller.signal);
          assert.ok(await page.evaluate(()=>UI.hub.backPost.y>innerHeight));
          await visible('[data-a=hubCancel]');await shot('title-long-download');
          await page.locator('[data-a=hubCancel]').tap();
          assert.ok(await signal.evaluate(s=>s.aborted),'cancel stops the file request');
          assert.ok(await page.evaluate(()=>!UI.rs.hubUse&&!UI.hub.getting&&!UI.hub.bad&&UI.hub.backPost.y>innerHeight));
        }finally{ release(); }
        await page.route(url,route=>route.fulfill({status:404,json:{error:'not_found'}}),{times:1});
        await last.click();await page.locator('.hub-msg.bad').waitFor();
        await visible('[data-a=hubPlay]');await shot('title-long-unavailable');
        await page.click('[data-a=hubBackList]');
        assert.ok(await page.evaluate(()=>scrollY>innerHeight));
        await page.evaluate(list=>{ UI.hub.items=list;hubSay('');window.scrollTo(0,0); },original);
      }
      const downloads=()=>apiLog.filter(l=>l.includes('/rosters/'+mine.id+'/file')).length, count=downloads();
      await page.evaluate(h=>{ UI.title=true; UI.sstep='main'; UI.rs=null; location.hash=h; render(); },'#roster='+code);
      await page.locator('#app [data-a="hubOpenLink"]').click();
      await page.waitForFunction(q=>UI.sstep==='roster'&&UI.rs.tab==='hub'&&UI.hub?.q===q&&UI.hub.items?.length&&!UI.hub.busy,code);
      assert.deepEqual(await page.evaluate(()=>UI.hub.items.map(i=>i.id)),[mine.id],'invite shows only the requested item');
      assert.equal(downloads(),count,'opening the listing must not download the file');
      await fit('title invite');await shot('title-invite');
      await page.evaluate(()=>history.replaceState(null,'',location.pathname));
      assert.equal(await page.locator('.rbp-row [data-a=hubPlay],.rbp-row [data-a=hubFile]').count(),0);
      await page.locator('.rbp-title').click();
      await page.locator('[data-a=hubFile]').waitFor();
      assert.equal(downloads(),count,'reading a post is not a download');
      if(phone){
        // Let the mobile post finish scrolling to its heading before the next gesture.
        await page.waitForTimeout(800);
        await page.locator('[data-a=hubPlay]').tap();
      }else await page.locator('[data-a=hubPlay]').click();
      await page.waitForFunction(()=>UI.sstep==='team'||UI.rs?.tab==='lib'||UI.hub?.bad,null,{timeout:180000});
      const prepared=await page.evaluate(()=>[UI.sstep,UI.rs.preview?.errors,UI.rs.preview?.warnings,UI.rs.lib.length,UI.hub?.msg]);
      assert.equal(prepared[0],'team','valid listing goes straight to the pick screen '+JSON.stringify(prepared).slice(0,330));
      assert.equal(prepared[3],1);assert.equal(downloads(),count+1);
      await fit('one-click team pick');await shot('title-quick-team');
      await page.locator('[data-a=tsGo][data-v=roster]').first().click();
      await page.waitForFunction(()=>UI.rs.tab==='hub'&&!UI.rsStart&&UI.sstep==='roster');
      await page.locator('.hub-thread').waitFor();
      const [downloaded]=await Promise.all([page.waitForEvent('download'),page.locator('[data-a=hubFile]').click()]);
      const bytes=fs.readFileSync(await downloaded.path());
      const stored=await page.evaluate(async()=>Array.from((await rsLibGet(UI.rs.sel)).bytes));
      assert.ok(bytes.equals(Buffer.from(stored)),'portable copy is the original file');
      const reused=await page.evaluate(async()=>{
        const file=await rsLibGet(UI.rs.sel), norm=patchNormalizeImage;
        let photos=0;
        try{
          patchNormalizeImage=async(...a)=>{ if(!a[1])photos++;return norm(...a); };
          const f=new File([file.bytes],file.name),steps=[];
          let cancelled=false;
          try{ await patchReadFile(f,()=>false); }catch(e){ cancelled=e.message.includes('취소'); }
          const stopped=cancelled&&photos===0;
          const d=await rsReadFile(f,null,(i,n)=>{ steps.push([i,n]); });
          return {n:Object.keys(d.patch.images).filter(x=>x.startsWith('photos/')).length,photos,stopped,steps,errors:d.imageErrors||[]};
        }finally{ patchNormalizeImage=norm; }
      });
      assert.ok(reused.stopped&&reused.n>0&&reused.photos===reused.n&&!reused.errors.length,JSON.stringify(reused));
      const total=reused.steps[0][1];
      assert.ok(total>=reused.n&&reused.steps[0][0]===0&&reused.steps.at(-1)[0]===total,'progress covers the complete archive');
      assert.equal(await page.evaluate(()=>UI.sstep),'roster');
      await page.locator('.hub-thread [data-a=hubGet]').click();
      assert.equal(downloads(),count+1,'the same immutable file is read from this device');
      assert.equal(await page.evaluate(()=>UI.rs.lib.length),1);
      await page.waitForFunction(()=>UI.rs.tab==='lib');
      await page.waitForFunction(()=>UI.rs&&UI.rs.preview,null,{timeout:180000});
      if(!phone)console.log('roster-mode skipped items from an editor upload:',JSON.stringify(await page.evaluate(()=>{ const e=UI.rs.preview.errors; const k={}; for(const x of e){ const t=x.replace(/\d+/g,'#').slice(0,60); k[t]=(k[t]||0)+1; } return {n:e.length,kinds:k}; })));
      { const sk=await page.evaluate(()=>UI.rs.preview.errors); assert.equal(sk.length,0,'editor .fopatch opens in roster mode with nothing skipped: '+sk.slice(0,4).join(' / ')); }
      assert.equal(await page.evaluate(()=>UI.rs.tab),'lib');
      assert.ok(await page.evaluate(()=>UI.rs.lib.some(r=>r.kind==='fopatch')),'kept in the roster library');
      assert.equal(await page.locator('[data-a=rsGo]:not([disabled])').count(),1,'new game from the downloaded roster');
      await page.evaluate(()=>{ window.__checkedRoster=UI.rs.preview; });
      await page.locator('[data-a=rsLocalPlay]').first().click();
      await page.waitForFunction(()=>UI.sstep==='team',null,{timeout:120000});
      await page.locator('[data-a=tsGo][data-v=roster]').first().click();
      await page.waitForFunction(()=>UI.rs.tab==='lib'&&!UI.rsStart&&UI.sstep==='roster');
      assert.equal(downloads(),count+1,'playing the saved copy does not download it again');
      assert.ok(await page.evaluate(()=>{ const same=UI.rs.preview===window.__checkedRoster;delete window.__checkedRoster;return same; }),'the displayed selection does not rebuild its world');
      assert.equal(await page.locator('.rs-prev .rb .rb-tag').count(),1,'balance block in the roster preview');
      assert.match(await page.locator('.rs-prev .rb-note').innerText(),/래더 등록과 프런트컵 신청을 할 수 없습니다/);
      assert.ok(await page.evaluate(()=>{ const g=JSON.parse(UI.rs.preview.j); return !!(g.edited&&g.edited.k.includes('patch')); }),'downloaded .fopatch world marked');
      await fit('title preview'); await shot('title-download-preview');
      await page.locator('.hub-tabs button',{hasText:'로스터 게시판'}).click();
      await page.click('[data-a=hubBackList]');
      await page.click('[data-a=rsGuide]');
      await page.locator('[data-a=hubViewMode][data-v=classic]').click();
      assert.equal(await page.evaluate(()=>localStorage.getItem('fo-hub-view')),'classic');
      assert.equal(await page.locator('[data-a=hubGet]').first().textContent(),'받기','legacy file view is available');
      await page.waitForTimeout(450);
      await page.locator('[data-a=hubViewMode][data-v=easy]').click();
      assert.equal(await page.evaluate(()=>localStorage.getItem('fo-hub-view')),'easy');
      await page.locator('[data-a=rsTab][data-v=lib]').click();
      await page.locator('[data-a=rsPublish]').click();
      await page.locator('.hub-form').waitFor();
      await page.locator('[data-hub-f=title]').fill('다시 올린 로스터'+(phone?' 폰':''));
      await page.locator('[data-hub-f=tag]').selectOption('fantasy');
      await page.locator('[data-hub-f=ack]').check();
      await page.locator('[data-hub-f=include]').uncheck();
      assert.equal(await page.locator('[data-hub-f=cover]').count(),0,'no cover choice after opt-out');
      assert.equal(await page.locator('[data-hub-f=ack]').isChecked(),false,'confirm the changed package');
      const clean=await page.evaluate(async()=>{
        const pack=await hubPack(UI.hub.form), files=fflate.unzipSync(pack.bytes);
        const refs=[], wb=(await exlLoad()).read(files['data.xlsx']);
        rsVisitImages(wb,(row,c)=>{if(row[c])refs.push(row[c]);});
        return {media:Object.keys(files).filter(k=>/\.(webp|png|jpe?g)$/i.test(k)),refs,cover:pack.coverSrc};
      });
      assert.deepEqual(clean,{media:[],refs:[],cover:''},'no pictures, cover or dangling workbook references');
      await page.locator('[data-hub-f=include]').check();
      await page.locator('[data-hub-f=ack]').check();
      await fit('title publish'); await shot('title-publish-form');
      await page.locator('.hub-fa .btn').click();
      await page.waitForFunction(()=>UI.hub&&UI.hub.view==='list'&&UI.hub.sort==='mine',null,{timeout:120000}).catch(async e=>{ throw Error('title publish failed: '+await page.evaluate(()=>UI.hub&&UI.hub.form&&UI.hub.form.msg)); });
      const m2=await page.evaluate(()=>UI.hub.mine[0]); assert.equal(m2.tag,'fantasy'); assert.equal(m2.photos,1,'photo survives the second trip'); assert.ok(m2.players>200);
      await page.locator('[data-a=hubPost][data-v="'+m2.id+'"]').click();
      await page.locator('.hub-thread .lnk',{hasText:'글 삭제'}).first().click();
      await page.waitForTimeout(500); /* the app ignores a second tap on a re-labelled button within 0.4 s */
      await page.locator('.hub-thread .lnk',{hasText:'정말 삭제'}).first().click();
      await page.waitForFunction(id=>!UI.hub.mine.some(x=>x.id===id),m2.id,{timeout:15000}).catch(async e=>{ throw Error('delete failed: '+JSON.stringify(await page.evaluate(()=>({msg:UI.hub.msg,mine:UI.hub.mine.map(x=>x.id),del:UI.hub.delAsk})))+' want '+m2.id+' '+apiLog.slice(-3).join(' | ')); });
      await shot('title-mine');
      await page.locator('[data-hub-q]').fill('FO-'+m2.id);
      await page.locator('[data-a="hubFind"]').click();
      await page.waitForFunction(()=>!UI.hub.busy&&UI.hub.bad);
      assert.match(await page.locator('.hub>.hub-msg').innerText(),/코드를 확인/,'deleted item never listed by code');
      /* ---- the 패치로 새 게임 step links to the hub ---- */
      await page.evaluate(()=>{ UI.hub=null; A.tsGo('fopatch'); });
      assert.equal(await page.locator('[data-a=hubOpenTitle]').count(),1);
      /* ---- start a game from the downloaded .fopatch: ladder and Front Cup refuse it with a one-line reason ---- */
      await page.evaluate(async()=>{ UI.hub=null; A.rsOpen(); UI.rs.tab='lib'; await rsLibLoad(); const r=UI.rs.lib.find(x=>x.kind==='fopatch'); if(r)A.rsPick(r.id); });
      await page.waitForFunction(()=>UI.rs&&UI.rs.preview,null,{timeout:180000});
      const st=await page.evaluate(()=>{ A.rsGo(); const tid=UI.world.teams.find(t=>!t.indie).id; A.startGo(tid); return {k:G&&G.edited&&G.edited.k,ul:ulEdited(),cup:cupEdited(),msg:EDITED_PATCH_MSG}; });
      assert.ok(st.k&&st.k.includes('patch'),'started game marked '+JSON.stringify(st));
      assert.equal(st.ul,st.msg); assert.equal(st.cup,st.msg);
      await page.evaluate(()=>{ G.tut={done:true,step:99}; closeSheets&&closeSheets(); A.go('uld'); });
      await page.waitForTimeout(300);
      assert.ok((await page.locator('.ul-edited').first().innerText()).includes('로스터 파일(.fopatch)로 시작한 게임'),'ladder reason line');
      await fit('ladder blocked'); await shot('ladder-blocked');
      await page.evaluate(()=>{ A.go('club:cup'); });
      await page.waitForTimeout(300);
      assert.ok((await page.locator('body').innerText()).includes('로스터 파일(.fopatch)로 시작한 게임은 래더 등록과 프런트컵 신청을 할 수 없습니다'),'cup reason line');
      await fit('cup blocked'); await shot('cup-blocked');
      assert.deepEqual(errors,[],'page errors');
      first=false;
      await ctx.close();
    }
    /* responses seen by the page never carry ids/tokens of other players: list/mine bodies */
    const listBodies=apiLog.filter(l=>/ \/api\/v1\/rosters/.test(l)).join('\n');
    assert.ok(!/"player_id"|secret_hash|"device|10\.1\.0\./.test(listBodies),'private fields in hub responses');
    console.log('roster hub check: PASS ('+apiLog.length+' API calls)');
  }finally{ await browser.close(); site.server.close(); }
})().catch(e=>{ console.error(e); process.exit(1); });
