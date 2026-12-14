/* Local, synthetic round trip from an older three-season workbook. */
const assert=require('node:assert/strict');
require('./lib/roster-browser-1214.cjs')(async({page,click,wait,fit,download,q,option,contents,file,plan})=>{
  const first=await page.evaluate(async()=>{
    const c=await exlLoad(), b=rosterSetSimpleTemplate(RS_Y0), team=b.구단[1][1];
    const drop=b.구단[0].indexOf('구단주');
    if(drop>=0)for(const row of b.구단)row.splice(drop,1);
    b.선수=[['이름','구단','포지션','생년월일','연봉','FA 연수','병역','전역 연도'],
      ['예솔기',team,'SP','1993-08-01',800,3,'군필'],['예바다',team,'SS','2002-08-02',50,1,'상무 복무 중',RS_Y0]];
    b.기록=[['이름','구단','생년월일','구분','역할','경기','이닝','그해 구단'],
      ...[1,2,3].map(i=>['예솔기',team,'1993-08-01',RS_Y0-i,'투수',24,'130.1',team])];
    return {team,bytes:Array.from(c.write(b))};
  });
  await q('[data-rs-file]').setInputFiles({name:'세시즌.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(first.bytes)});
  await wait(()=>UI.rs?.preview||UI.rs?.bad);
  const source=await page.evaluate(()=>[UI.rs.preview.errors,UI.rs.preview.summary.clubs[0].candidates,UI.rs.sel]);
  assert.deepEqual(source.slice(0,2),[[],[]]);
  await q('[data-rse-assist]').click();await wait(()=>UI.rse?.tool?.ai);
  await option('task','tenure');await option('scope',first.team);
  assert.ok(!(await contents()).includes('예솔기'),'No automatic identity handoff');
  await q('[data-rsa-opt="include"]').check();
  assert.ok((await contents()).includes('예솔기'));
  await fit('career-request');
  const sheet=await download(()=>click('rseAiWorkbook'));
  const reply=await page.evaluate(async bytes=>{
    const codec=await exlLoad(), book=codec.read(Uint8Array.from(bytes),{table:true}), rows=book.프랜차이즈;
    const found=rows.find(r=>r[0]==='예솔기');
    rows[0].push('병역','연봉');
    found[3]=7;found[4]='미필';found[5]=55;
    return [rows[0],rows.length,Array.from(codec.write(book))];
  },Array.from(sheet.buffer));
  assert.deepEqual(reply.slice(0,2),[['이름','구단','생년월일','현 구단 1군 시즌','병역','연봉'],3]);
  await file('현구단경력.xlsx',reply[2]);
  assert.deepEqual(await plan(),[[],0,1,0,0]);
  await click('rsePlanApply');await wait(()=>!UI.rse.tool);
  const get=async name=>page.evaluate(n=>{
    const t=UI.rse.sheets.선수,h=t[0],i=t.findIndex(r=>r[h.indexOf('이름')]===n);
    return {i,values:Object.fromEntries(h.map((k,j)=>[k,exlText(t[i][j])]))};
  },name);
  const p=await get('예솔기'),m=await get('예바다');
  assert.deepEqual(['현 구단 1군 시즌','병역','FA 연수','연봉'].map(k=>p.values[k]),['7','군필','3','800']);
  assert.equal(await page.evaluate(()=>rseGroup(UI.rse)),'contract');
  const cell=async(i,k)=>{
    const c=await page.evaluate(k=>rseSheet(UI.rse)[0].indexOf(k),k);assert.ok(c>=0,k);
    return q('[data-rse="'+i+':'+c+'"]');
  };
  const fill=async(field,v)=>{await field.fill(v);await field.blur();};
  await (await cell(p.i,'현 구단 1군 시즌')).scrollIntoViewIfNeeded();
  await fit('career-editor');
  await fill(await cell(m.i,'병역'),'군필');
  assert.deepEqual(['전역 연도','전역 월'].map(k=>k in m.values),[true,true]);
  const done=await get('예바다');
  assert.deepEqual([done.values['전역 연도'],done.values['전역 월']],['','']);
  await click('rseUndo');
  const undo=await get('예바다');
  assert.deepEqual([undo.values.병역,undo.values['전역 월']],['상무 복무 중','6']);
  await fill(await cell(m.i,'병역'),'사회복무 중');
  await fill(await cell(m.i,'전역 월'),'11');
  await click('rseTab','c');await click('rseGroup','base');
  await fill(await cell(1,'구단주'),'예해솔');
  await fit('career-club');
  await click('rseSavePreview');await wait(()=>UI.sstep==='roster'&&UI.rs?.preview||UI.rse?.bad);
  assert.notEqual(await page.evaluate(()=>UI.rs.sel),source[2]);
  const verify=async()=>page.evaluate(()=>hubWithPreview(UI.rs.preview,()=>{
    const a=rsListed().find(p=>p.name==='예솔기'),b=rsListed().find(p=>p.name==='예바다');
    return [UI.rs.preview.errors,franYrs(a,0),franNow(0)===a.id,a.svc,rsMilCells(b).mil,rsMilCells(b).milM,bossPeek(0).own.name];
  }));
  const values=[[],7,true,3,'사회복무 중',11,'예해솔'];
  assert.deepEqual(await verify(),values);
  await q('.rs-franchise summary').click();
  const preview=q('.rs-franchise');
  assert.ok((await preview.innerText()).includes('예솔기 7시즌'));
  await preview.scrollIntoViewIfNeeded();await fit('career-preview');
  await q('.rs-franchise [data-a=rsInspect][data-v="0"]').click();
  await wait(()=>UI.rs?.inspect);
  assert.ok((await q('.rs-inspect').innerText()).includes('7시즌'));
  await fit('career-team');await click('rsInspect','back');
  const pack=await download(()=>click('rsShare'));assert.ok(pack.name.endsWith('.fopatch'));
  const prev=await page.evaluate(()=>UI.rs.sel);
  await q('[data-rs-file]').setInputFiles(pack);
  await page.waitForFunction(id=>UI.rs?.preview&&UI.rs.sel!==id,prev);
  assert.deepEqual(await verify(),values);
  await click('rsGo');await wait(()=>UI.sstep==='team');
  await page.evaluate(()=>A.startGo(0));await wait(()=>!UI.title&&G?.players);
  await page.evaluate(()=>{A.go('club:fin');A.itab('fin:lim');});
  const card=q('.fran-card');
  await card.waitFor({state:'visible',timeout:8000});
  assert.ok((await card.innerText()).includes('예솔기'));
  await fit('career-finance');
  await page.evaluate(()=>A.itab('fin:bud'));await fit('career-budget');
  console.log('PASS old 3-year workbook, tenure-only AI Excel, service undo, owner, preview and shared file, visible cap designation');
}).catch(e=>{console.error(e);process.exitCode=1;});
