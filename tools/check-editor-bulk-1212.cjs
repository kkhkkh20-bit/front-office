const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright'), {startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const server=await startHtmlServer(path.join(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      const page=await context.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.route('**/assets/vendor/frontoffice-xlsx-v3.js',r=>r.fulfill({
        path:path.join(__dirname,'../assets/vendor/frontoffice-xlsx-v3.js'),contentType:'application/javascript'
      }));
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      const fixture=await page.evaluate(()=>{
        DEMO.on=false; newGame(6); G.cfg=G.cfg||{}; G.cfg.edrAck=true; G.tut={done:true,step:99}; G.medSet=true; UI.title=false;
        render(); A.edrOpen('bulk');
        const tid=G.teams.find(t=>t.id!==G.user).id;
        const p=exlBulkRoster(tid).find(p=>!p.foreign&&!p.isP&&p.age<40);
        return {tid,id:p.id,name:p.name,age:p.age};
      });
      await page.getByRole('combobox',{name:'선수단 구단'}).selectOption(String(fixture.tid));
      const csv=width===390, format=csv?'csv':'xlsx';
      const download=page.waitForEvent('download');
      await page.getByRole('button',{name:csv?'CSV 내보내기':'엑셀 내보내기'}).click();
      const bytes=fs.readFileSync(await (await download).path());
      const file=page.getByLabel('수정한 선수단 파일');
      const upload=(name,buffer)=>file.setInputFiles({name,mimeType:csv?'text/csv':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer});
      await upload('roster.'+format,bytes);
      await page.getByText('변경된 값이 없습니다.').waitFor();
      assert.ok(await page.getByRole('button',{name:'이 변경 적용'}).isDisabled());
      await file.setInputFiles({name:'error.csv',mimeType:'text/csv',buffer:Buffer.from('id,나이\n'+fixture.id+',100')});
      await page.getByText(/선수 2행 · 나이/).waitFor();
      assert.ok(await page.getByRole('button',{name:'이 변경 적용'}).isDisabled());
      const edited=await page.evaluate(async ({format,id,age,raw})=>{
        const codec=format==='xlsx'?await exlLoad():null;
        const book=codec?codec.read(new Uint8Array(raw)):{선수:exlParseCsv(new TextDecoder().decode(new Uint8Array(raw)))};
        const [head,...rows]=book.선수;
        const idCol=head.indexOf('id'), row=rows.find(r=>Number(r[idCol])===id);
        for(const [k,v] of [['이름','새벽하늘'],['나이',age+1],['국적','호주'],['출신 학교','새별고']])row[head.indexOf(k)]=v;
        book.선수=[head,row];
        return Array.from(codec?codec.write(book):new TextEncoder().encode(exlCsv(book.선수)));
      },{format,id:fixture.id,age:fixture.age,raw:Array.from(bytes)});
      await upload('edited.'+format,Buffer.from(edited));
      const preview=page.getByRole('region',{name:'변경 미리보기'});
      await preview.getByText('국적 한국 → 호주').waitFor();
      assert.match(await preview.innerText(),/나이 .* → .*출신 학교/s);
      assert.equal(await page.evaluate(id=>G.players[id].name,fixture.id),fixture.name);
      const fit=await page.evaluate(()=>{
        const d=document.documentElement,b=document.querySelector('.edr-body'),s=document.querySelector('.edr-sheet').getBoundingClientRect();
        return {w:d.scrollWidth,cw:d.clientWidth,h:d.scrollHeight,ch:d.clientHeight,bw:b.scrollWidth,bcw:b.clientWidth,s:[s.left,s.top,s.right,s.bottom]};
      });
      assert.ok(fit.w<=fit.cw+1&&fit.bw<=fit.bcw+1&&fit.s[0]>=-1&&fit.s[2]<=width+1,JSON.stringify(fit));
      if(width===1366)assert.ok(fit.h<=fit.ch+1,JSON.stringify(fit));
      if(process.env.SHOT){
        fs.mkdirSync(process.env.SHOT,{recursive:true});
        await page.screenshot({path:path.join(process.env.SHOT,`preview-${width}.png`)});
      }
      await page.getByRole('button',{name:'이 변경 적용'}).click();
      await page.getByText('1명의 변경을 적용했습니다.').waitFor();
      const saved=await page.evaluate(id=>{
        const p=G.players[id];
        return {name:p.name,age:p.age,nat:p.nat,school:p.school,blocked:!!editedBlock(),undo:!!G.excelUndo};
      },fixture.id);
      assert.deepEqual(saved,{name:'새벽하늘',age:fixture.age+1,nat:'호주',school:'새별고',blocked:true,undo:false});
      assert.deepEqual(errors,[]);
      console.log(`PASS bulk editor ${format} ${width}×${height}`);
      await context.close();
    }
  }finally{if(browser)await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
