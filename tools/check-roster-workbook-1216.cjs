/* Synthetic workbook only. Check the packaged site and the single-file build
   with the same input. Neither test opens the public board. */
const assert=require('node:assert/strict');
require('./lib/roster-browser-1214.cjs')(async({page,click,wait})=>{
  await click('rsTab','lib');
  await wait(()=>Array.isArray(UI.rs?.lib));
  const read=await page.evaluate(async()=>{
    const c=await exlLoad(),{strToU8:bytes,strFromU8:text,zipSync,unzipSync}=fflate;
    const book=c.write({선수:[['이름','생년월일','연봉']],참고:[['주석']]});
    const files=unzipSync(book), rel='xl/_rels/workbook.xml.rels', f='xl/worksheets/sheet1.xml';
    const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    files[rel]=bytes(text(files[rel]).replace('</Relationships>',
      '<Relationship Id="shared" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>'));
    files['xl/sharedStrings.xml']=bytes('<sst xmlns="'+ns+'"><si><r><rPr/><t>예</t></r><r><t>구름</t></r><rPh><t>제외</t></rPh></si></sst>');
    files[f]=bytes('<worksheet xmlns="'+ns+'"><sheetData><row r="1">'+
      '<c r="A1" t="inlineStr"><is><t>이름</t></is></c><c r="B1" t="inlineStr"><is><t>생년월일</t></is></c></row>'+
      '<row r="3"><c t="s"><v>0</v></c><c r="B3"><v>1</v></c><c r="C3"><f>1+2</f><v>3</v></c>'+
      '<c r="D3" t="inlineStr"><is><r><t>행</t></r><t xml:space="preserve"> &amp; 열</t></is></c>'+
      '<c r="E3" t="e"><v>#REF!</v></c><c r="F3" t="d"><v>2016-03-01T00:00</v></c>'+
      '<c r="IV3"><v>9</v></c><c r="IW3"><v>11</v></c></row></sheetData></worksheet>');
    const z=zipSync(files), sync=c.read(z), asyncBook=await exlReadWorkbook(c,z,()=>true);
    const rows=asyncBook.선수, r=rows[2];
    const names=c.read(z,{table:true,names:true});
    const other=c.read(z,{table:true,sheets:['참고']});
    const bad={...files,[f]:bytes('<!DOCTYPE worksheet><worksheet/>')};
    const reject=async files=>{try{ await exlReadWorkbook(c,zipSync(files),()=>true); return false; }catch{return true;}};
    const b='xl/workbook.xml';
    files[b]=bytes(text(files[b]).replace('<sheets>','<workbookPr date1904="1"/><sheets>'));
    const alt=(await exlReadWorkbook(c,zipSync(files),()=>true)).선수[2][1];
    const stats=c.write({기록:[['연도','리그'],[2020,'1부']]});
    return [JSON.stringify(sync)===JSON.stringify(asyncBook),rows[1],r.slice(0,6),r.length,r[255],alt,names,other.참고,
      sync.참고,await reject(bad),await reject({...files,[f]:bytes('<worksheet>')}),c.read(stats).기록.length];
  });
  assert.deepEqual(read,[true,[],['예구름','1900-01-01',3,'행 & 열','#REF!','2016-03-01'],256,9,'1904-01-02',
    ['선수','참고'],[['주석']],[],true,true,1]);
  const stop=await page.evaluate(async()=>{
    const c=await exlLoad(), rows=Array.from({length:750},(_,i)=>['하늘'+i,'2002-09-12',i]);
    const data=c.write({로스터:[['항목','값'],[RS_KEYS.y,2026]],선수:[['이름','생년월일','연봉'],...rows]});
    const before=(await rsLibAll()).length, progress=rsImageProgress;
    let started=false,at=0,label='';
    rsImageProgress=(s,use)=>{
      const run=progress(s,use);
      return (i,n,sheet)=>{
        const ok=run(i,n,sheet);
        if(!at&&sheet?.name==='선수'&&i>0){
          started=RS_WORLDS[2026]?.early===use;
          label=document.querySelector('[data-rs-progress]')?.textContent;
          at=i;
          A.rsLocalCancel();
        }
        return ok;
      };
    };
    try{
      // The filename and currently selected creation year are intentionally different.
      await rsAddFile(new File([data],'2028.xlsx'),null,'',true);
      return [started,at>0&&at<rows.length,label?.includes('선수 시트'),!RS_WORLDS[2026],!RS_WORLDS[2028],
        !UI.rs?.preview&&!UI.rs?.bad&&!UI.rs?.localRequest,UI.sstep,(await rsLibAll()).length===before];
    }finally{rsImageProgress=progress;}
  });
  assert.deepEqual(stop,[true,true,true,true,true,true,'roster',true]);
  const cases=await page.evaluate(()=>{
    const Native=globalThis.Worker, queue=[];
    globalThis.Worker=class{postMessage(){queue.push(this);}terminate(){this.done=true;}};
    try{
      const a={}, b={}, c={};
      rsWorld(2026,a);
      queue[0].onerror({preventDefault(){}});
      const fallback=!RS_WORLDS[2026]&&!a.abortWarm&&queue[0].done;
      rsWorld(2026,b);
      const late=queue[1].onmessage;
      b.abortWarm();
      rsWorld(2026,c);
      late({data:{j:'discard'}});
      const current=RS_WORLDS[2026]?.early===c;
      const live=rsWorld(2026);
      const reuse=queue.length===3&&live.busy&&!c.abortWarm&&!live.early;
      queue[2].onmessage({data:{j:'current'}});
      return [fallback,current,reuse,RS_WORLDS[2026].j,queue.every(x=>x.done)];
    }finally{globalThis.Worker=Native;delete RS_WORLDS[2026];}
  });
  assert.deepEqual(cases,[true,true,true,'current',true]);
  const inputs=await page.evaluate(async()=>{
    const b=rosterSetSimpleTemplate(RS_Y0), c=await exlLoad();
    const name=tfull(JSON.parse(RS_WORLDS[RS_Y0].j).teams[0]);
    b.선수=[['이름','구단','생년월일','포지션','투타']];
    b.기록=[b.기록[0]];
    for(let i=1;i<=47;i++)b.선수.push(['나'+String.fromCharCode(0xac00+i)+'별',name,'2004-03-06',i<20?'SP':i<25?'C':'CF','우투우타']);
    const bytes=c.write(b), zip=fflate.zipSync({'data.xlsx':bytes});
    // A short club roster must remain in preview even from the start button.
    const short={...b,선수:b.선수.slice(0,2)};
    await rsAddFile(new File([c.write(short)],'short.xlsx'),null,'',true);
    return [Array.from(bytes),Array.from(zip),UI.sstep,UI.rs.preview?.warnings?.length>0,!UI.rsStart];
  });
  assert.deepEqual(inputs.slice(2),['roster',true,true]);
  for(const [name,body] of [['league.xlsx',inputs[0]],['league.zip',inputs[1]]]){
    await click('rsTab','hub');
    const [dialog]=await Promise.all([page.waitForEvent('filechooser'),page.locator('label:has([data-rs-direct])').first().click()]);
    // The board can refresh between opening the native file picker and returning.
    await page.evaluate(()=>render());
    await dialog.setFiles({name,mimeType:'application/octet-stream',buffer:Buffer.from(body)});
    await wait(()=>UI.sstep==='team'||UI.rs?.bad||UI.rs?.preview&&!UI.rs?.localRequest&&UI.rs?.tab==='lib');
    const status=await page.evaluate(()=>[UI.sstep,!!UI.rsStart,UI.rs?.preview?.errors,UI.rs?.preview?.warnings,UI.rs?.msg]);
    assert.deepEqual(status.slice(0,4),['team',true,[],[]],name+': '+JSON.stringify(status).slice(0,230));
    await click('tsGo','roster');
    await wait(()=>UI.sstep==='roster'&&!UI.rsStart);
  }
  console.log('PASS workbook dates and text, XML checks, cancellation, worker reuse, preview warnings and direct XLSX/ZIP starts');
}).catch(e=>{console.error(e);process.exitCode=1;});
