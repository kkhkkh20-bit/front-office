/* Roster pictures (owner 12-11): club name + logo (SVG upload) and player photos reach every screen, and travel through
   an Excel+picture zip, the roster editor (photo/logo cells, saved as .zip) and roster mode. Cosmetic edits never mark the
   save as edited. PC 1366x768 no page scroll, 390x844 no horizontal overflow. SHOT=<dir> saves screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs');
const SVG='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#e4572e"/><path d="M28 70 50 24 72 70Z" fill="#fff"/></svg>';
(async()=>{
 const root=path.resolve(__dirname,'..');
 let server,browser;
 try{
  server=await startSiteServer(root); /* the workbook codec loads from assets/vendor */
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message)); page.on('dialog',d=>d.accept());
   await page.route('https://**/*',r=>r.abort());await page.goto(server.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const shot=async n=>{ if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`pictures-${width}-${n}.png`)}); } };
   const fit=async w=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
     assert.ok(m.sw<=m.cw+1,`${w} ${width}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${w} ${width}: PC page scroll ${m.sh}>${m.ch}`); };
   const face=await page.evaluate(async()=>{ const c=document.createElement('canvas'); c.width=320; c.height=400; const x=c.getContext('2d');
     x.fillStyle='#1d3557'; x.fillRect(0,0,320,400); x.fillStyle='#f1c27d'; x.beginPath(); x.arc(160,170,95,0,7); x.fill(); x.fillStyle='#222'; x.fillRect(110,140,30,14); x.fillRect(180,140,30,14);
     const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.9)); return Array.from(new Uint8Array(await b.arrayBuffer())); });
   const faceBuf=Buffer.from(face);
   /* ---- in game: club identity + logo (SVG) ---- */
   const ids=await page.evaluate(()=>{
    DEMO.on=false;newGame(1);G.tut={done:true,step:99};G.medSet=true;UI.title=false;G.cfg=G.cfg||{};G.cfg.edrAck=true;save();render();
    const p=playersOf(G.user).filter(q=>!q.isP&&!q.foreign).sort((a,b)=>ovr(b)-ovr(a))[0];
    return {p:p.id,user:G.user,edited:JSON.stringify(G.edited||null)}; });
   await page.evaluate(()=>A.edrOpen('identity')); await page.locator(`[data-patch-image="club:${ids.user}"]`).waitFor({state:'attached'});
   /* one step: a redraw between typing and the click would reset the inputs */
   await page.evaluate(()=>{ const set=(k,v)=>{ document.querySelector('[data-patch-field="'+k+'"]').value=v; }; set('disp','별빛 여우단'); set('abbr','여우단'); document.querySelector('[data-a="patchClubSave"]').click(); });
   await page.waitForFunction(()=>document.querySelector('[data-patch-field="disp"]')?.defaultValue==='별빛 여우단');
   await page.locator(`[data-patch-image="club:${ids.user}"]`).setInputFiles({name:'fox.svg',mimeType:'image/svg+xml',buffer:Buffer.from(SVG)});
   /* old→new: the one-step 128px upload is now an explicit crop with 256px and 64px copies. */
   await page.locator('#phdlg [data-a="phCropOk"]').click();
   await page.waitForFunction(u=>!!patchImage('club:'+u)&&!!patchImage('club:'+u+':small'),ids.user,{polling:250});
   const logo=await page.evaluate(async u=>{
     const size=async src=>{const im=new Image(); im.src=src; await im.decode();return {len:src.length,w:im.naturalWidth,h:im.naturalHeight,ok:/^data:image\/(webp|png);/.test(src)};};
     return {big:await size(patchImage('club:'+u)),small:await size(patchImage('club:'+u+':small')),name:tfull(u)};
   },ids.user);
   assert.ok(logo.big.w===256&&logo.big.h===256&&logo.small.w===64&&logo.small.h===64&&logo.big.ok&&logo.small.ok&&logo.big.len<64000&&logo.small.len<64000&&logo.name==='별빛 여우단',`logo ${JSON.stringify(logo)}`);
   await shot('identity'); await fit('identity');
   /* ---- Excel + photo zip ---- */
   await page.evaluate(()=>A.edrOpen('excel')); await page.locator('[data-exl-file]').waitFor({state:'attached'});
   const zip=await page.evaluate(async ([id,face])=>{ const codec=await exlLoad(); const book=exlWorkbook(false), sh=book['선수'], pi=sh[0].indexOf('사진'), ii=sh[0].indexOf('id');
     const row=sh.find((r,i)=>i&&r[ii]===id); row[pi]='사진/얼굴.JPG';
     return Array.from(globalThis.fflate.zipSync({'리그.xlsx':codec.write(book),'사진/얼굴.jpg':Uint8Array.from(face)})); },[ids.p,face]);
   await page.setInputFiles('[data-exl-file]',{name:'리그-사진.zip',mimeType:'application/zip',buffer:Buffer.from(zip)});
   await page.locator('.exl-preview').waitFor();
   const pv=await page.evaluate(()=>{ const p=UI.edr.exlPreview; return {rows:p.rows.map(r=>r.changes.join('|')),errors:p.errors}; });
   assert.ok(pv.rows.length===1&&pv.rows[0].includes('사진')&&!pv.errors.length,`excel preview ${JSON.stringify(pv)}`);
   await shot('excel-preview'); await fit('excel-preview');
   await page.click('[data-a="exlApply"]');
   const ph=await page.evaluate(id=>{ const src=patchImage('p:'+id); const im=new Image(); im.src=src; return im.decode().then(()=>({w:im.naturalWidth,h:im.naturalHeight,len:src.length,edited:JSON.stringify(G.edited||null)})); },ids.p);
   assert.ok(ph.w===160&&ph.h===160&&ph.len<64000,`photo ${JSON.stringify(ph)}`);
   assert.equal(ph.edited,ids.edited,'pictures and names do not mark the save as edited');
   /* ---- screens: header, standings, roster, player ---- */
   await page.evaluate(()=>{ closeSheets(); UI.edr=null; A.tab('home'); render(); }); await page.waitForTimeout(300);
   assert.ok(await page.evaluate(()=>[...document.querySelectorAll('img.bup')].length>0),'uploaded logo on home');
   await shot('home'); await fit('home');
   await page.evaluate(()=>{ A.tab('league'); render(); }); await page.waitForTimeout(300);
   assert.ok(await page.evaluate(()=>[...document.querySelectorAll('img.bup')].length>0),'uploaded logo in league tab');
   await shot('league'); await fit('league');
   await page.evaluate(()=>{ A.tab('roster'); render(); }); await page.waitForTimeout(300);
   assert.ok(await page.evaluate(id=>{ const src=patchImage('p:'+id); return [...document.querySelectorAll('img')].some(i=>i.getAttribute('src')===src); },ids.p),'photo in roster tab');
   await shot('roster'); await fit('roster');
   await page.evaluate(id=>A.player(id),ids.p); await page.waitForTimeout(400);
   assert.ok(await page.evaluate(id=>{ const src=patchImage('p:'+id); return [...document.querySelectorAll('img')].some(i=>i.getAttribute('src')===src); },ids.p),'photo on player screen');
   await shot('player'); await fit('player');
   /* ---- title: roster editor photo + logo cells, saved as a zip, then roster mode ---- */
   await page.evaluate(()=>{ closeSheets(); UI.title=true; UI.sstep=null; render(); A.rseHome(); });
   await page.waitForFunction(()=>UI.rse&&UI.rse.sheets,null,{timeout:240000});
   await page.evaluate(()=>{ A.rseTab('c'); });
   await page.locator('[data-rse-img]').first().waitFor({state:'attached'});
   await page.locator('[data-rse-img]').first().setInputFiles({name:'logo.svg',mimeType:'image/svg+xml',buffer:Buffer.from(SVG)});
   await page.locator('#phdlg [data-a="phCropOk"]').click();
   await page.waitForFunction(()=>document.querySelector('.rse-ph img'));
   await shot('rse-clubs'); await fit('rse-clubs');
   await page.evaluate(()=>{ A.rseTab('p'); });
   await page.locator('[data-rse-img]').first().setInputFiles({name:'face.jpg',mimeType:'image/jpeg',buffer:faceBuf});
   /* old→new: center-crop on selection → user can reframe the portrait and confirm. */
   await page.locator('#phdlg .phc-stage').press('ArrowRight');
   await page.locator('#phdlg [data-a="phCropOk"]').click();
   await page.waitForFunction(()=>document.querySelector('.rse-ph img'));
   const cell=await page.evaluate(()=>{ const s=UI.rse, sh=s.sheets['선수'], i=sh[0].indexOf('사진'), ni=sh[0].indexOf('이름'); const r=sh.slice(1).find(r=>r[i]); return {name:r[ni],file:r[i],used:Object.keys(rseUsedImages(s))}; });
   assert.ok(cell.used.length===2&&cell.used.some(n=>n.startsWith('logos/'))&&cell.used.some(n=>n.startsWith('photos/')),`editor cells ${JSON.stringify(cell)}`);
   if(width<1100){ await page.evaluate(()=>{ const t=document.querySelector('.rse-tw'); if(t)t.scrollLeft=t.scrollWidth; }); }
   await shot('rse-players'); await fit('rse-players');
   await page.click('[data-a="rseSave"]');
   await page.waitForFunction(()=>UI.rse&&UI.rse.libId&&!UI.rse.dirty);
   const lib=await page.evaluate(async id=>{ const r=(await rsLibAll()).find(x=>x.id===id); return {name:r.name,kind:r.kind}; },await page.evaluate(()=>UI.rse.libId));
   assert.ok(/\.zip$/.test(lib.name)&&lib.kind==='zip',`saved as zip ${JSON.stringify(lib)}`);
   await page.evaluate(()=>A.rsOpen()); await page.evaluate(()=>rsLibLoad());
   const libId=await page.evaluate(()=>UI.rse.libId);
   await page.evaluate(id=>A.rsPick(id),libId);
   await page.waitForFunction(()=>UI.rs&&UI.rs.preview,null,{timeout:240000});
   const rs=await page.evaluate(n=>{ const W=JSON.parse(UI.rs.preview.j); const owners=W.patchImageOwners||{};
     const p=Object.values(W.players).find(q=>q.name===n&&owners['p:'+q.id]); return {photo:!!p,logos:Object.keys(owners).filter(k=>/^club:\d+$/.test(k)).length,small:Object.keys(owners).filter(k=>/^club:\d+:small$/.test(k)).length,errors:UI.rs.preview.errors.filter(e=>e.includes('그림'))}; },cell.name);
   assert.ok(rs.photo&&rs.logos===1&&rs.small===1&&!rs.errors.length,`roster mode world ${JSON.stringify(rs)}`);
   await shot('roster-mode'); await fit('roster-mode');
   await page.evaluate(()=>A.rsGo()); await page.waitForTimeout(300);
   const pick=await page.evaluate(()=>({own:pickWorld()===UI.world,logo:document.querySelectorAll('img.bup').length,mine:badge(0,18,pickWorld()).includes('bimg bup'),other:badge(1,18,pickWorld()).includes('bimg bup')}));
   assert.ok(pick.own&&pick.logo>0&&pick.mine&&!pick.other,'pick screen shows the roster world logo on its own club '+JSON.stringify(pick));
   await shot('pick'); await fit('pick');
   assert.deepEqual(errors,[],`page errors ${width}`);
   await context.close();
  }
  console.log('roster pictures 1211: PASS');
 }catch(e){ console.error(e); process.exitCode=1; }
 finally{ if(browser)await browser.close(); if(server)await server.close(); }
})();
