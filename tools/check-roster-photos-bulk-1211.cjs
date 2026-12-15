/* Bulk roster photos (owner 12-11): '양식 받기' gives a zip with the Excel, empty club photo folders, 로고/ and 사용법.txt;
   a zip of the Excel plus pictures named by 번호 / club folder / name attaches them and the roster screen lists what attached,
   what is ambiguous (same name) and what matched nobody; a zip of pictures only matches current players by name; the
   '만드는 법' guide opens over the page. PC 1366x768 no page scroll, 390x844 no horizontal overflow. SHOT=<dir> saves screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..');
 let server,browser;
 try{
  server=await startSiteServer(root);
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  for(const [width,height] of [[1366,768],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<1100,hasTouch:width<1100}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message)); page.on('dialog',d=>d.accept());
   await page.route('https://**/*',r=>r.abort());await page.goto(server.url,{waitUntil:'domcontentloaded',timeout:60000});
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const shot=async n=>{ if(process.env.SHOT){ fs.mkdirSync(process.env.SHOT,{recursive:true}); await page.screenshot({path:path.join(process.env.SHOT,`bulk-${width}-${n}.png`)}); } };
   const fit=async w=>{ const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight}));
     assert.ok(m.sw<=m.cw+1,`${w} ${width}: horizontal overflow ${m.sw}>${m.cw}`); if(width>=1100)assert.ok(m.sh<=m.ch+1,`${w} ${width}: PC page scroll ${m.sh}>${m.ch}`); };
   await page.evaluate(()=>A.rsOpen());
   await page.click('[data-a="rsTab"][data-v="make"]');
   await page.waitForFunction(()=>RS_WORLDS[RS_Y0]&&RS_WORLDS[RS_Y0].j,null,{timeout:300000});
   /* ---- 양식 받기 ---- */
   await page.evaluate(()=>{ window.__dl=null; exlDownload=(b,n)=>{ window.__dl={b:Array.from(b),n}; }; });
   await page.click('[data-a="rsSimple"]');
   await page.waitForFunction(()=>window.__dl,null,{polling:250});
   const tpl=await page.evaluate(()=>{ const z=globalThis.fflate.unzipSync(Uint8Array.from(window.__dl.b)); return {n:window.__dl.n,keys:Object.keys(z),txt:new TextDecoder().decode(z['사용법.txt'])}; });
   const clubDirs=tpl.keys.filter(k=>/^사진\/[^/]+\/$/.test(k));
   assert.ok(tpl.n==='로스터-양식.zip'&&tpl.keys.includes('로스터-양식.xlsx')&&tpl.keys.includes('로고/')&&clubDirs.length>=10&&/1\. 바로 시작하기/.test(tpl.txt)&&/3\. 양식 받기/.test(tpl.txt),`template zip ${JSON.stringify(tpl.keys.slice(0,6))} ${clubDirs.length}`);
   /* ---- Excel + pictures: 번호, club folder, name, same name, unknown, logo ---- */
   const zip=await page.evaluate(async ()=>{
    const codec=await exlLoad(), z=globalThis.fflate.unzipSync(Uint8Array.from(window.__dl.b)), book=codec.read(z['로스터-양식.xlsx']);
    const P=book['선수'], h=P[0], ni=h.indexOf('이름'), ti=h.indexOf('구단'), C=book['구단'], c0=C[1][1], c1=C[2][1];
    P[2][ni]=P[1][ni]; P[2][ti]=c1; /* row 2: same name as row 1, other club */
    const pic=async (color,sq)=>{ const c=document.createElement('canvas'); c.width=sq?400:640; c.height=sq?400:480; const x=c.getContext('2d'); x.fillStyle=color; x.fillRect(0,0,c.width,c.height); return new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/jpeg',.9))).arrayBuffer()); };
    const files={'로스터.xlsx':codec.write(book)};
    files['사진/'+c1+'/'+P[1][ni]+'.jpg']=await pic('#c33',false);
    files['사진/'+P[1][ni]+'.jpg']=await pic('#3c3',false);
    files['사진/3.jpg']=await pic('#33c',true);
    files['사진/'+c0+'/'+P[4][ni]+'.jpg']=await pic('#cc3',false);
    files['사진/모르는사람.jpg']=await pic('#333',true);
    files['로고/'+c0+'.png']=await pic('#fff',true);
    return {b:Array.from(globalThis.fflate.zipSync(files)),dup:P[1][ni],n:P.length-1};
   });
   await page.setInputFiles('[data-rs-file]',{name:'사진-로스터.zip',mimeType:'application/zip',buffer:Buffer.from(zip.b)});
   await page.waitForFunction(()=>UI.rs&&UI.rs.preview&&document.querySelector('[data-rs-photo]'),null,{timeout:300000,polling:500});
   /* old→new: one logo now has two owners. Check the full mark and its list thumbnail separately. */
   const res=await page.evaluate(()=>({txt:document.querySelector('[data-rs-photo]').innerText,ph:UI.rs.preview.photo,W:(()=>{ const W=JSON.parse(UI.rs.preview.j); return {photos:Object.keys(W.patchImageOwners||{}).filter(k=>k.startsWith('p:')).length,logos:Object.keys(W.patchImageOwners||{}).filter(k=>/^club:\d+$/.test(k)).length,small:Object.keys(W.patchImageOwners||{}).filter(k=>/^club:\d+:small$/.test(k)).length}; })()}));
   assert.ok(res.ph.linked===3&&res.ph.logos===1&&res.ph.ambiguous.length===1&&res.ph.unknown.length===1&&res.ph.noPhoto===zip.n-3,`photo report ${JSON.stringify(res.ph)}`);
   assert.ok(/사진 3장 연결/.test(res.txt)&&/이름이 겹쳐 못 붙인 사진 1장/.test(res.txt)&&/구단 폴더/.test(res.txt)&&/사진 없는 선수/.test(res.txt),`result text ${res.txt}`);
   assert.ok(res.W.photos===3&&res.W.logos===1&&res.W.small===1,`world pictures ${JSON.stringify(res.W)}`);
   await page.evaluate(()=>{ const d=document.querySelector('[data-rs-photo]'); if(d)d.scrollIntoView(); });
   await shot('result'); await fit('result');
   /* ---- pictures only ---- */
   const only=await page.evaluate(()=>{ const W=JSON.parse(RS_WORLDS[RS_Y0].j), L=Object.values(W.players).filter(p=>p.team!=null), p=L.find(q=>L.filter(x=>x.name===q.name).length===1);
     const c=document.createElement('canvas'); c.width=c.height=300; c.getContext('2d').fillRect(0,0,300,300);
     return new Promise(r=>c.toBlob(async b=>{ const u=new Uint8Array(await b.arrayBuffer()); r({b:Array.from(globalThis.fflate.zipSync({['사진/'+p.name+'.png']:u})),name:p.name}); },'image/png')); });
   await page.setInputFiles('[data-rs-file]',{name:'사진만.zip',mimeType:'application/zip',buffer:Buffer.from(only.b)});
   await page.waitForFunction(()=>UI.rs&&UI.rs.preview&&UI.rs.preview.photo&&UI.rs.preview.photo.linked===1,null,{timeout:300000,polling:500});
   await shot('photos-only'); await fit('photos-only');
   /* ---- guide ---- */
   await page.click('[data-a="rsGuide"]');
   /* Pin the order of all sections, including start/edit and stadium setup. */
   const guide=await page.locator('.rs-guide-ov li b').allTextContents();
   assert.deepEqual(guide,['바로 시작하기','원본을 두고 수정하기','양식 받기','AI로 만들기','대상 선수만 엑셀로 받기','AI 답변 확인','명단과 기록 채우기','선수 특성 추천','특성을 엑셀로 정하기','기존 선수에 더하기','한 선수의 통산·시즌 기록','구단 호감','프랜차이즈 예외','시즌 기록과 병역',
     '게임 안에서 보완하기','따로 작업한 파일 합치기','지난 우승팀 정하기','선수 이력과 성격','지난 수상 기록','리그 꾸미기','홈구장 사진과 구단 역사','구단별로 합치기','사진 넣기','검사하고 시작하기','수정본 올리기','공유하기']);
   const copy=await page.locator('.rs-guide-ov li p').allTextContents();
   assert.equal(copy.length,guide.length);
   assert.ok(copy.every(t=>t.trim()),'each heading has instructions');
   const numbered=tpl.txt.split(/\r?\n/).filter(line=>/^\d+\. /.test(line));
   assert.deepEqual(numbered,guide.map((heading,i)=>(i+1)+'. '+heading+' - '+copy[i]),'onscreen and ZIP guides agree');
   const help=await page.locator('.rs-guide-ov').innerText();
   assert.ok(help.includes('Shift+F2')&&help.includes('도구 → 새 게임용 로스터 저장 → 내 로스터에 사본 저장'));
   for(const label of ['구장 전경','레전드·영구결번','파일로 시작','사본 수정','구단 호감','현 구단 1군 시즌','프랜차이즈 지정','대상 선수만 엑셀로 받기','작업 엑셀 받기','시즌 기록은 있고 통산만 빈 선수','담당 구단 파일 받기','파일에서 열기','예시준_20010406.jpg'])
     assert.ok(help.includes(label)&&tpl.txt.includes(label),'missing club/worksheet guide route '+label);
   for(const label of ['AI로 사본 보충','통산 미입력 선수만','AI 요청문 복사','AI 결과 파일 열기','수정 요청 복사','링크 복사','적용 안내 복사','기록 붙여넣기','작업용 엑셀 받기','내 로스터에 사본 저장','선수 사기도 가져오기','검색 결과만 선택','지난 시즌 우승','구단 주고받기','사진 한꺼번에','공유 파일 받기'])
     assert.ok(help.includes(label),'missing guide route '+label);
   await shot('guide'); await fit('guide');
   /* The close action must stay reachable after the last step. The shell
      suppresses a second tap in the opening button's spot for 400 ms. */
   await page.locator('.rs-guide-ov li').last().scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=410);
   const visible=await page.evaluate(()=>['.rs-guide-ov li:last-child b','.rs-guide-ov [data-a="rsGuide"]'].every(sel=>{
     const el=document.querySelector(sel),r=el.getBoundingClientRect();
     return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }));
   assert.ok(visible,'both the last guide step and the close button remain visible');
   await shot('guide-end');
   await page.click('.rs-guide-ov [data-a="rsGuide"]');
   assert.ok(!(await page.$('.rs-guide-ov')),'guide closes');
   assert.deepEqual(errors,[],`page errors ${width}`);
   await context.close();
  }
  console.log('roster photos bulk 1211: PASS');
 }catch(e){ console.error(e); process.exitCode=1; }
 finally{ if(browser)await browser.close(); if(server)await server.close(); }
})();
