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
  const openCandidates=async()=>{
    await wait(()=>UI.rs.lib?.some(r=>r.id===UI.rs.sel));
    // Restoring the previous reading position can also reopen this section.
    if(!await q('.rs-franchise').evaluate(el=>el.open))await q('.rs-franchise summary').click();
    await q('.rs-franchise[open] [data-rse-tenure]').waitFor({state:'visible',timeout:6000});
  };
  await openCandidates();
  const preview=q('.rs-franchise');
  assert.ok((await preview.innerText()).includes('예솔기 7시즌'));
  await preview.scrollIntoViewIfNeeded();await fit('career-preview');
  await q('.rs-franchise [data-a=rsInspect][data-v="0"]').click();
  await wait(()=>UI.rs?.inspect);
  assert.ok((await q('.rs-inspect').innerText()).includes('7시즌'));
  await fit('career-team');
  // Enter via the club list before starting. An editable source still opens a copy.
  const saved=await page.evaluate(()=>UI.rs.sel);
  const target=q('.rs-inspect [data-rse-tenure]');
  assert.equal(await target.getAttribute('data-rse-tenure'),first.team);
  await target.click();
  await wait(()=>!!UI.rse?.sheets);
  const focus=await page.evaluate(()=>{
    const s=UI.rse,{sh,head,idx}=rseRows(s);
    return [rseGroup(s),s.club,s.libId,idx.map(i=>sh[i][head.indexOf('이름')]).sort(),rseColumns(s,head).slice(0,2).map(i=>head[i])];
  });
  assert.deepEqual(focus,['tenure',first.team,null,['예솔기','예바다'].sort(),['이름','현 구단 1군 시즌']]);
  const focused=(await get('예솔기')).i;
  assert.equal(await (await cell(focused,'현 구단 1군 시즌')).inputValue(),'7');
  assert.equal(await (await cell(focused,'현 구단 1군 시즌')).getAttribute('placeholder'),'자동');
  await fit('career-direct');
  for(const width of [320,390]){
    await page.setViewportSize({width,height:800});
    const rect=await (await cell(focused,'현 구단 1군 시즌')).boundingBox();
    assert.ok(rect&&rect.x>=0&&rect.x+rect.width<=width,'editable season visible at '+width);
  }
  await page.setViewportSize({width:1366,height:768});
  await page.waitForTimeout(240);
  const service=await cell(focused,'현 구단 1군 시즌');
  assert.ok(!await service.evaluate(el=>el.matches(':placeholder-shown')),'manual service remains visible');
  await service.fill('');
  assert.ok(await service.evaluate(el=>el.matches(':placeholder-shown')),'clearing shows automatic service before blur');
  await fill(await cell(focused,'현 구단 1군 시즌'),'6');
  await click('rseSavePreview');
  await page.waitForFunction(id=>UI.rs?.preview&&UI.rs.sel!==id&&UI.sstep==='roster',saved);
  assert.deepEqual(await verify(),[[],6,false,3,'사회복무 중',11,'예해솔']);
  await openCandidates();
  assert.ok((await preview.innerText()).includes('래리 버드 룰'));
  await q('.rs-franchise [data-rse-tenure]').click();await wait(()=>!!UI.rse?.sheets);
  assert.deepEqual(await page.evaluate(()=>[rseGroup(UI.rse),UI.rse.club,UI.rse.libId]),['tenure','',null]);
  const old=await page.evaluate(async id=>{
    const rec=await rsLibGet(id),data=await rsReadFile(new File([rec.bytes],rec.name)),P=data.sheets.선수;
    return +P.find(r=>r[P[0].indexOf('이름')]==='예솔기')[P[0].indexOf('현 구단 1군 시즌')];
  },saved);
  assert.equal(old,7);
  const again=await get('예솔기'); assert.equal(again.values['현 구단 1군 시즌'],'6');
  await fill(q('[data-rse-f=q]'),'예솔기');
  await wait(()=>rseRows(UI.rse).idx.length===1);
  await fill(await cell(again.i,'현 구단 1군 시즌'),'7');await click('rseSavePreview');
  await wait(()=>UI.sstep==='roster'&&UI.rs?.preview);
  assert.deepEqual(await verify(),values);
  console.log('PASS club and all-team copy shortcuts leave the original unchanged');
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
  assert.ok((await card.innerText()).includes('래리 버드 룰'));
  assert.ok((await card.innerText()).includes('7시즌 이상'));
  await fit('career-finance');
  const pid=await page.evaluate(()=>{
    G.cfg??={};G.cfg.hard=false;G.cfg.edrAck=false;render();
    return rsListed().find(p=>p.name==='예솔기').id;
  });
  await click('edtFran'); await click('edrAck');
  await wait(()=>UI.edr?.tb?.grp==='fran'&&G.cfg.edrAck);
  await click('edtG','P');
  const years=()=>q('[data-tc="'+pid+'|rsTenure"]');
  const live=()=>page.evaluate(id=>{
    const p=G.players[id];
    return [franYrs(p,0),franNow(0)===id,edrFranBase(p),p.svc,edrFranObserved(p)];
  },pid);
  assert.equal(await years().inputValue(),'7');
  assert.ok((await years().innerText()).includes('자동 · 3시즌'));
  await fit('career-table');
  await years().selectOption('자동');
  assert.deepEqual(await live(),[7,true,'7',3,3]);
  await click('edtApply');
  assert.deepEqual(await live(),[3,false,'자동',3,3]);
  await q('[data-a=fmBack]:visible, [data-a=detailBack]:visible').click({timeout:8000});
  await wait(()=>!UI.edr);
  await fit('career-empty');
  assert.ok((await card.innerText()).includes('구단 경력 편집'));
  await page.evaluate(id=>A.edrPP(id),pid);
  await click('ppTab','ct');
  await years().selectOption('7');
  await fit('career-player');
  await click('ppApply');await wait(()=>UI.edrPP?.review);
  assert.ok((await q('.pp-review').innerText()).includes('샐러리캡'));
  await fit('career-review');
  await click('ppConfirm');
  assert.deepEqual(await live(),[7,true,'7',3,3]);
  await click('ppRevert');
  assert.deepEqual(await live(),[3,false,'자동',3,3]);
  await years().selectOption('7');
  await click('ppApply');await click('ppConfirm');
  await page.keyboard.press('Escape');await wait(()=>!UI.edrPP);
  const exported=await page.evaluate(()=>{
    const b=rsPatchBook('수정본',''), a=b.선수, H=a[0];
    const row=a.find(r=>r[H.indexOf('이름')]==='예솔기');
    return ['현 구단 1군 시즌','FA 연수'].map(k=>+row[H.indexOf(k)]);
  });
  assert.deepEqual(exported,[7,3]);
  assert.ok((await card.innerText()).includes('예솔기'));
  await page.evaluate(()=>{G.cfg.hard=true;render();});
  assert.equal(await page.locator('[data-a=edtFran]').count(),0);
  await page.evaluate(()=>{G.cfg.hard=false;render();});
  console.log('PASS live roster before opening: finance table, automatic count, player review, undo, export, locked difficulty');
  await page.evaluate(()=>A.itab('fin:bud'));await fit('career-budget');
  console.log('PASS old 3-year workbook, tenure-only AI Excel, service undo, owner, preview and shared file, visible cap designation');
}).catch(e=>{console.error(e);process.exitCode=1;});
