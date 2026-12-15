/* Real Excel -> local recommendations -> portable roster -> playable game.
   No network, user records or uploads. The first workbook predates the mode column. */
const assert=require('node:assert/strict');
require('./lib/roster-browser-1214.cjs')(async({page,click,wait,fit,download,q,act,contents})=>{
  const input=await page.evaluate(async()=>{
    const codec=await exlLoad(), b=rosterSetSimpleTemplate(RS_Y0), team=b.구단[1][1];
    const names=['예은강','예솔빛','예단비','예가람'];
    b.선수=[['이름','구단','포지션','생년월일','연봉','특성'],
      ...names.map((n,i)=>[n,team,['CF','SP','SS','RF'][i],'2002-08-0'+(i+1),70,i===2?'도루 선호':''])];
    b.기록=[['이름','구단','생년월일','구분','역할','리그','경기','타석','타수','안타','볼넷','삼진','선발','이닝'],
      [names[0],team,'2002-08-01',RS_Y0-1,'타자','1군',125,510,422,134,80,40,'',''],
      [names[1],team,'2002-08-02',RS_Y0-1,'투수','1군',29,'','','',25,141,28,'171.2'],
      [names[2],team,'2002-08-03',RS_Y0-1,'타자','2군',95,365,330,87,30,12,'',''],
      [names[3],team,'2002-08-04',RS_Y0-1,'타자','1군',8,14,12,1,1,6,'','']];
    return {team,bytes:Array.from(codec.write(b))};
  });
  await q('[data-rs-file]').setInputFiles({name:'특성검사.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(input.bytes)});
  await wait(()=>UI.rs?.preview||UI.rs?.bad);
  assert.deepEqual(await page.evaluate(()=>UI.rs.preview.errors),[]);
  await q('.rs-ed').click(); await wait(()=>UI.rse?.sheets);
  await click('rseSimple','off');await click('rseTab','p');await click('rseGroup','ability');
  const get=async()=>page.evaluate(()=>{
    const P=UI.rse.sheets.선수, H=rseHead(P);
    return Object.fromEntries(P.map((r,i)=>[r[H.indexOf('이름')],{i,c:H.indexOf('특성'),v:exlText(r[H.indexOf('특성')]),mode:exlText(r[H.indexOf('특성 적용')])}]));
  });
  const players=await get(), a=players.예은강, b=players.예솔빛, c=players.예단비, d=players.예가람;
  assert.ok(a&&b&&c&&d);
  assert.deepEqual([a.v,b.v,c.v,d.v],['','','도루 선호','']);
  await fit('trait-studio');
  await click('rseTraitList');await wait(()=>UI.rse?.tool?.type==='traits');
  await fit('trait-many');
  await click('rseToolBack');
  await page.evaluate(ids=>{UI.rse.sel=Object.fromEntries(ids.map(i=>[i,true]));render();},[a.i,b.i,c.i,d.i]);
  await click('rseTraitList');
  const select=x=>q('[data-rst-check="'+x.i+'"]');
  const row=x=>q('[data-rst-row="'+x.i+'"]');
  const result=await page.evaluate(()=>UI.rse.tool.rows.map(r=>[r.info.name,r.items.map(x=>x.key).sort(),r.checked]));
  assert.deepEqual(Object.fromEntries(result.map(([n,...x])=>[n,x])),{
    예은강:[['contact','eye'],true],예솔빛:[['attack','workhorse'],true],예단비:[['contact'],false],예가람:[[],false]
  });
  assert.match(await row(a).innerText(),/510타석/);assert.match(await row(c).innerText(),/2군/);
  assert.match(await row(c).innerText(),/기존/);
  const pick=(p,k)=>act('rseTraitToggle',p.i+':'+k);
  assert.equal(await pick(c,'steal').getAttribute('aria-pressed'),'true');
  await fit('trait-recommend');
  await click('rseTraitFilter');assert.ok(await select(d).isDisabled());
  // Open the final row at phone size. The sticky footer must not cover
  // the text area or the apply action when focus moves to the new input.
  await page.setViewportSize({width:390,height:740});
  await click('rseTraitInline',d.i);
  await q('[data-rst-inline]').fill('과감한 주루. 뜬공 투수.');
  const box=await page.evaluate(()=>{
    const r=s=>document.querySelector(s).getBoundingClientRect();
    return [r('[data-rst-inline]').top,r('[data-a=rseTraitReadOne]').bottom,Math.min(innerHeight,r('.rst-footer').top)];
  });
  assert.ok(box[0]>=0&&box[1]<=box[2]+1,'inline memo behind footer '+box);
  await fit('trait-inline');
  await click('rseTraitReadOne',d.i);
  assert.match(await row(d).innerText(),/적극 주루/);assert.ok(!await select(d).isDisabled());
  await click('rseTraitInline',d.i);await q('[data-rst-inline]').fill('');await click('rseTraitReadOne',d.i);
  assert.ok(await select(d).isDisabled());
  await click('rseTraitSelect','all');assert.ok(await select(c).isChecked());
  await click('rseTraitSelect','none');assert.ok(await act('rseTraitApply').isDisabled());
  await click('rseTraitSelect','blank');assert.ok(!(await select(c).isChecked()));
  await q('[data-rst-clear]').check();assert.match(await act('rseTraitApply').innerText(),/3명/);
  await click('rseTraitApply');
  const out=await get();
  assert.equal(out.예가람.v,'없음');assert.equal(out.예은강.mode,'직접');assert.deepEqual(out.예단비,c);
  await click('rseUndo');assert.deepEqual(await get(),players);
  await page.evaluate(ids=>{UI.rse.sel=Object.fromEntries(ids.map(i=>[i,true]));render();},[a.i,b.i,c.i,d.i]);
  await click('rseTraitList');await click('rseTraitNotes');
  const header='이름\t구단\t생년월일\t플레이 메모\t출처\n';
  const line='예은강\t'+input.team+'\t20020801\t밀어치기. 다이빙 캐치가 많다.\t검증용 <img src=x onerror=alert(1)>';
  await q('[data-rst-note]').fill(header+line+'\n'+line);
  await click('rseTraitRead');assert.match(await q('.rst-notes [role=alert]').innerText(),/중복/);
  await q('.rst-ai summary').click();
  assert.ok(!(await contents()).includes('예은강'));await q('[data-rst-include]').check();
  assert.ok((await contents()).includes('예은강')&&!(await contents()).includes('연봉'));
  await fit('trait-notes');
  await q('[data-rst-note]').fill(header+line);
  await click('rseTraitRead');
  assert.equal(await row(a).locator('img').count(),0);
  assert.match(await row(a).innerText(),/검증용 <img/);
  await click('rseTraitToggle',a.i+':contact');
  assert.equal(await act('rseTraitToggle',a.i+':contact').getAttribute('aria-pressed'),'false');
  await fit('trait-evidence');
  await click('rseTraitApply');
  assert.equal((await get()).예은강.v,'밀어치기, 몸 날리는 수비, 선구안');
  await q('[data-rse-f=q]').fill('예가람');await q('[data-rse-f=q]').blur();await wait(()=>rseRows(UI.rse).idx.length===1);
  await click('rseSty',d.i+':'+d.c);
  await fit('trait-choose');
  await click('rseTraitOne');assert.match(await q('.rst-head').innerText(),/예가람/);
  await q('[data-rst-note]').fill('초구부터 적극적으로 공략한다. 당겨치기. 판정 분쟁 소문.');
  await click('rseTraitRead');await fit('trait-single');
  await click('rseTraitApply');
  assert.equal((await get()).예가람.v,'초구 공략, 당겨치기');
  await click('rseSty',d.i+':'+d.c);
  await click('rseStyT','cut');assert.match(await q('.sty-rv [role=status]').innerText(),/함께/);
  await click('rseStySet','');await click('rseStyX');
  assert.deepEqual((await get()).예가람,d);
  await click('rseUndo');assert.equal((await get()).예가람.mode,'직접');
  // Keep prior choices and take the author straight to the conflicts.
  await click('rseSty',d.i+':'+d.c);
  await click('rseTraitOne');
  await page.setViewportSize({width:390,height:740});
  if(!await q('.rst-ai').evaluate(el=>el.open))await q('.rst-ai summary').click();
  await q('[data-rst-note]').fill('밀어치기. 다이빙 캐치. 강견. 적극적인 주루.');
  await click('rseTraitRead');
  assert.ok(!await q('.rst-ai').evaluate(el=>el.open));
  const visible=await pick(d,'oppo').evaluate(el=>{
    const r=el.getBoundingClientRect();
    return r.top>=0&&r.bottom<=document.querySelector('.rst-footer').getBoundingClientRect().top;
  });
  assert.ok(visible,'Selected player and conflicting option above the phone footer');
  assert.equal(await pick(d,'pull').getAttribute('aria-pressed'),'true');
  assert.equal(await pick(d,'first').getAttribute('aria-pressed'),'true');
  assert.ok(await pick(d,'oppo').isDisabled());
  assert.match(await row(d).innerText(),/먼저 ‘당겨치기’/);
  assert.ok(await pick(d,'run').isDisabled());
  assert.match(await row(d).innerText(),/네 자리가/);
  assert.ok(!(await select(d).isChecked()));
  await fit('trait-merge');
  await click('rseTraitToggle',d.i+':pull');
  await click('rseTraitToggle',d.i+':oppo');
  assert.ok(await pick(d,'pull').isDisabled());
  assert.ok(await select(d).isChecked());
  await click('rseTraitApply');
  assert.deepEqual((await get()).예가람.v.split(', ').sort(),['초구 공략','밀어치기','몸 날리는 수비','강견 과시'].sort());
  await click('rseUndo');
  assert.equal((await get()).예가람.v,'초구 공략, 당겨치기');
  await click('rseSavePreview');await wait(()=>UI.sstep==='roster'&&UI.rs?.preview||UI.rse?.bad);
  const proof=()=>page.evaluate(()=>hubWithPreview(UI.rs.preview,()=>{
    const find=n=>Object.values(G.players).find(p=>p.name===n);
    const f=find('예가람');
    return [UI.rs.preview.errors,playStyles(find('예은강')).slice().sort(),playStyles(find('예솔빛')).slice().sort(),
      playStyles(find('예단비')).includes('steal'),playStyles(f),batterPlatePreference(f),batterSprayPreference(pullOf(f))];
  }));
  const want=[[],['dive','eye','oppo'],['attack','workhorse'],true,['first','pull'],-1,1];
  assert.deepEqual(await proof(),want);
  const prev=await page.evaluate(()=>UI.rs.sel);
  const contains=await page.evaluate(async id=>{
    const rec=await rsLibGet(id),data=await rsReadFile(new File([rec.bytes],rec.name));
    return JSON.stringify(data.sheets).includes('검증용');
  },prev);
  assert.equal(contains,false);
  const pack=await download(()=>click('rsShare'));assert.ok(pack.name.endsWith('.fopatch'));
  await q('[data-rs-file]').setInputFiles(pack);
  await page.waitForFunction(id=>UI.rs?.preview&&UI.rs.sel!==id,prev);
  assert.deepEqual(await proof(),want);
  await click('rsGo');await wait(()=>UI.sstep==='team');
  await page.evaluate(()=>A.startGo(0));await wait(()=>!UI.title&&G?.players);
  assert.deepEqual(await page.evaluate(()=>playStyles(Object.values(G.players).find(p=>p.name==='예가람'))),want[4]);
  console.log('PASS old sheet, three levels of playing time, protected rows, bulk undo, local memo, exact styles, export, restart and new game at 1366/390/320');
}).catch(err=>{console.error(err);process.exitCode=1;});
