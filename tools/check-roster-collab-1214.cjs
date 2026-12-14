/* End-to-end collaboration with synthetic workbooks. Two clubs deliberately
   use the same player names, but different dates of birth and different photos. */
const assert=require('node:assert/strict');
const run=require('./lib/roster-browser-1214.cjs');
const profile=page=>page.evaluate(()=>{
  const snapshot=()=>{
    const player=(n,t=0)=>rsListed().find(p=>p.name===n&&p.team===t);
    const pairs=[player('온새결'),player('온새결',1)];
    const seasons=p=>p.hist.filter(o=>o.src==='import'&&o.lvl==='1군');
    return {
      people:pairs.map(p=>[p.sal,edrPersOf(p).pro,veloOf(p),p.ars.map(o=>[o.k,o.u]),seasons(p).reduce((n,o)=>n+o.g,0),seasons(p).reduce((n,o)=>n+o.outs,0)]),
      youth:[0,1].map(i=>!!player('윤가람',i).ys),service:[0,1].map(i=>rsMilCells(player('채나루',i))),
      photos:pairs.map(o=>exlImageSrc('p:'+o.id)),winner:G.rosterSet.champ
    };
  };
  return UI.title?hubWithPreview(UI.rs.preview,snapshot):snapshot();
});
async function wholeLeague({page,act,click,wait,fit,q}){
  await click('rseNew');await wait(()=>UI.rse?.sheets);
  const files=await page.evaluate(async()=>{
    const b=UI.rse.sheets, codec=await exlLoad(), out=[];
    window.__clubBaseline=JSON.stringify(b);
    for(const {id,name} of rsTeamRows(b).values()){
      const part=rsTeamExtract(b,id,{staff:id%2===0}), h=part.선수[0];
      part.구단[1][part.구단[0].indexOf('구장명')]='연습 구장 '+id;
      const r=part.선수.slice(1).find(row=>!exlText(row[h.indexOf('외국인')])&&row[h.indexOf('등록')]==='정식');
      r[h.indexOf('출신 학교')]='연습'+id+'고';
      out.push({id,name,bytes:Array.from(codec.write(part))});
    }
    return out;
  });
  assert.equal(files.length,10);
  await click('rseTeams');await wait(()=>UI.rse.tool.lib);
  const start=Date.now();
  const parts=files.reverse().map(f=>({name:f.name+' 공동 제작.xlsx',mimeType:'application/octet-stream',buffer:Buffer.from(f.bytes)}));
  await q('[data-rsc-file]').setInputFiles([...parts,parts[0]]);
  await wait(()=>UI.rse.tool.error);
  assert.match(await page.evaluate(()=>UI.rse.tool.error),/10개까지/);
  await q('[data-rsc-file]').setInputFiles(parts);
  await wait(()=>UI.rse.tool.step===1||(!UI.rse.tool.loading&&UI.rse.tool.error));
  const summary=await page.evaluate(()=>{
    const {error,sources,from}=UI.rse.tool;
    return error||[sources.reduce((n,s)=>n+s.sheets.선수.length-1,0),[...from.values()]];
  });
  assert.deepEqual(summary,[750,['9','8','7','6','5','4','3','2','1','0']]);
  assert.ok(await act('rseTeamsPlan').isEnabled());await fit('league-files');
  await click('rseTeamsPlan');
  assert.deepEqual(await page.evaluate(()=>{
    const t=UI.rse.tool,p=t.plan;return p?[p.errors,p.teams.length,p.players,p.removed]:t.error;
  }),[[],10,750,750]);
  await fit('league-review');await click('rseTeamsApply');await wait(()=>!UI.rse.tool);
  assert.deepEqual(await page.evaluate(()=>{
    const b=UI.rse.sheets, h=b.선수[0];
    return [...rsTeamRows(b).values()].map(({id,name,row})=>[
      row[b.구단[0].indexOf('구장명')],b.선수.slice(1).some(r=>r[h.indexOf('구단')]===name&&r[h.indexOf('출신 학교')]==='연습'+id+'고')
    ]);
  }),Array.from({length:10},(_,i)=>['연습 구장 '+i,true]));
  await click('rseUndo');
  assert.equal(await page.evaluate(()=>window.__clubBaseline===JSON.stringify(UI.rse.sheets)),true);
  await click('rseBack');await wait(()=>UI.sstep==='roster'&&!UI.rse);
  console.log('PASS all ten separate clubs, 750 players, reverse file order, review and undo, elapsed ms',Date.now()-start);
}
async function create(actions){
  const {page,act,click,wait,fit,download,q,option,file,plan}=actions;
  if(process.env.ROSTER_STRESS)await wholeLeague(actions);
  const sample=await page.evaluate(async()=>{
    const codec=await exlLoad(), files=[];
    for(const id of [0,1]){
      const b=rosterSetSimpleTemplate(2027), club=b.구단[id+1][1], h=b.선수[0];
      b.구단[id+1][b.구단[0].indexOf('우승 연도')]='2026';
      b.로스터.find(r=>r[0]==='이름')[1]=club+' 작업본';
      if(!id)b.기록=b.기록.filter(r=>r[0]!=='온새결'||r[3]!=='통산');
      for(const rows of [b.선수,b.기록]){
        const birth=rows[0].indexOf('생년월일'), team=rows[0].indexOf('구단');
        for(const r of rows.slice(1)){
          r[team]=club;
          if(id)r[birth]=r[birth].slice(0,4)+'-03-19';
        }
      }
      h.push('프로의식','평균 구속','직구 비율','구종 1','구종 1 비율');
      b.선수.find(r=>r[1]==='윤가람')[h.indexOf('연봉')]=50;
      const p=b.선수.find(r=>r[1]==='온새결');
      for(const [key,v] of Object.entries({연봉:180,프로의식:18,'평균 구속':147,'직구 비율':65,'구종 1':'투심','구종 1 비율':35}))p[h.indexOf(key)]=v;
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      canvas.width=canvas.height=180; ctx.fillStyle=id?'#00a799':'#923477';ctx.fillRect(0,0,180,180);
      const photo=new Uint8Array(await (await new Promise(r=>canvas.toBlob(r))).arrayBuffer());
      const name=id?'1999-03-19_온새결.png':'온새결_19991021.png';
      const zip=fflate.zipSync({'로스터.xlsx':codec.write(b),['사진/'+name]:photo});
      files.push({club,bytes:Array.from(zip)});
    }
    return {files,other:Array.from(codec.write(rosterSetSimpleTemplate(2028)))};
  });
  const inputs=sample.files.map(({club,bytes})=>({name:club+' 협업 원본 명단과 사진.zip',mimeType:'application/zip',buffer:Buffer.from(bytes)}));
  const [club,second]=sample.files.map(f=>f.club);
  const wrong={name:'다른 시즌.xlsx',mimeType:'application/octet-stream',buffer:Buffer.from(sample.other)};
  await q('[data-rs-file]').setInputFiles(inputs[0]);
  await wait(()=>UI.rs?.preview||UI.rs?.bad);
  assert.deepEqual(await page.evaluate(()=>[UI.rs.preview.errors,UI.rs.preview.champ,UI.rs.preview.summary.photos]),[[],club,1]);
  await q('[data-rse-assist]').click();await wait(()=>UI.rse?.tool?.ai);
  const missing=async()=>{
    await option('scope',club);await option('missing','careerSeasons');
    assert.equal(await act('rseAiWorkbook').count(),0);
    await q('[data-rsa-opt=include]').check();
    assert.deepEqual(await page.evaluate(()=>UI.rse.tool.ai.targets),[['온새결',club,'1999-10-21']]);
  };
  await missing();await click('rseToolBack');
  const original=await page.evaluate(()=>JSON.stringify(UI.rse.sheets));
  const imageCount=await page.evaluate(()=>Object.keys(UI.rse.images).length);
  const load=async files=>{
    await q('[data-rsc-file]').setInputFiles(files);
    await wait(()=>UI.rse.tool.step===1||(!UI.rse.tool.loading&&UI.rse.tool.error));
    return page.evaluate(()=>UI.rse.tool.error);
  };
  await click('rseTeams');
  await wait(()=>UI.rse.tool.lib);
  assert.match(await load([inputs[0],wrong]),/다른 시즌\.xlsx.*2027시즌/);
  assert.ok(await page.evaluate(o=>JSON.stringify(UI.rse.sheets)===o,original));
  const merge=async shots=>{
    assert.equal(await load(inputs),'');
    assert.deepEqual(await page.evaluate(()=>UI.rse.tool.sources.map(src=>src.sheets.선수.length-1)),[6,6]);
    assert.ok(await act('rseTeamsPlan').isDisabled());
    const select=id=>q('[data-rsc-source="'+id+'"]').selectOption(String(id));
    await select(0);await select(1);
    if(shots)await fit('contributions');
    await click('rseTeamsPlan');
    assert.deepEqual(await page.evaluate(()=>{
      const t=UI.rse.tool,p=t.plan;return p?[p.errors,p.photos,p.staff,p.teams.map(c=>c.name)]:t.error;
    }),[[],2,0,[club,second]]);
    if(shots)await fit('replace');
    await click('rseTeamsApply');await wait(()=>!UI.rse.tool);
    assert.deepEqual(await page.evaluate(()=>[rsSettings(UI.rse.sheets).kv.get(RS_KEYS.champ),Object.keys(rseUsedImages(UI.rse)).length]),[club,2]);
  };
  await merge(true);await click('rseUndo');
  assert.equal(await page.evaluate(()=>Object.keys(UI.rse.images).length),imageCount);
  assert.ok(await page.evaluate(o=>JSON.stringify(UI.rse.sheets)===o&&Object.keys(rseUsedImages(UI.rse)).length===1,original));
  await click('rseTeams');await wait(()=>UI.rse.tool.lib);await merge(false);
  console.log('PASS wrong season blocked, two contributions applied together, base title kept, single-step undo');
  // Decode the actual download, fill only the requested cells, then feed it
  // back through the visible file input. Simulate an incomplete response.
  const complete=async(sheet,edits)=>{
    const x=await download(()=>click('rseAiWorkbook'));
    assert.ok(x.name.endsWith('.xlsx'));
    const filled=await page.evaluate(async({bytes,sheet,edits})=>{
      const codec=await exlLoad(),book=codec.read(Uint8Array.from(bytes),{table:true,sheets:[sheet,'AI에게 줄 설명']});
      const [h,...rows]=book[sheet];
      for(const r of rows)for(const [key,v] of Object.entries(edits[r[0]]||{})){
        if(!h.includes(key)||exlText(r[h.indexOf(key)]))throw Error('Unexpected filled/absent work cell '+key);
        r[h.indexOf(key)]=v;
      }
      return {header:h,ids:rows.map(r=>r.slice(0,3)),guide:book['AI에게 줄 설명']?.length,bytes:Array.from(codec.write(book))};
    },{bytes:Array.from(x.buffer),sheet,edits});
    assert.ok(filled.guide>4&&filled.ids.every(r=>r[1]===club));
    assert.ok(!filled.header.some(k=>['연봉','사진','구종 1','프로의식'].includes(k)));
    await file(x.name,filled.bytes);
    assert.equal(await page.evaluate(()=>UI.rse.tool.sheet),sheet);
    return filled.ids;
  };
  const apply=async()=>{await click('rsePlanApply');await wait(()=>!UI.rse.tool);};
  await click('rseAi');await option('task','records');await missing();await fit('career');
  const career={경기:213,선발:206,이닝:'1197.2',승:75,패:59,세이브:0,홀드:2,삼진:851,볼넷:321,피안타:1235,피홈런:116,실점:550,자책점:513,WAR:30.2};
  assert.deepEqual(await complete('기록',{온새결:career}),[['온새결',club,'1999-10-21']]);
  assert.deepEqual(await plan(),[[],0,1,1,0]);await apply();
  assert.equal(await page.evaluate(scope=>rsAiTargets(UI.rse.sheets,{task:'records',scope,missing:'careerSeasons'}).length,club),0);
  await click('rseAi');await option('task','status');await option('scope',club);
  assert.equal(await act('rseAiWorkbook').count(),0);
  await q('[data-rsa-opt=include]').check();await fit('registration');
  const ids=await complete('등록·병역',{윤가람:{등록:'육성'},채나루:{병역:'현역 복무 중','전역 연도':2028}});
  assert.equal(ids.length,6);
  assert.deepEqual(await plan(),[[],0,2,0,0]);
  assert.equal(await page.evaluate(()=>UI.rse.tool.plan.missing.length),4);
  await fit('missing');await apply();
  console.log('PASS only missing totals exported, both worksheets editable and re-importable, empty answers skipped');
  await click('rseTeams');await wait(()=>UI.rse.tool.lib);
  const team=id=>q('[data-rsc-out]').selectOption(String(id));
  await team(1);
  assert.equal(await q('[data-rsc-export=pictures]').isChecked(),false);
  await q('[data-rsc-export=staff]').uncheck();
  const plain=await download(()=>click('rseTeamsExport'));
  assert.ok(plain.name.endsWith('.xlsx')&&plain.name.includes(second));
  await team(0);
  await q('[data-rsc-export=staff]').check();await q('[data-rsc-export=pictures]').check();
  await fit('export');
  const rich=await download(()=>click('rseTeamsExport'));
  assert.ok(rich.name.endsWith('.zip')&&rich.name.includes(club));
  const inspect=async x=>page.evaluate(async({bytes,zip})=>{
    const codec=await exlLoad(), u=Uint8Array.from(bytes), files=zip?fflate.unzipSync(u):{}, b=codec.read(zip?files['로스터.xlsx']:u);
    const set=rsSettings(b), h=b.선수[0];
    return [b.구단.length-1,b.선수.length-1,(b.스태프?.length||1)-1,
      [...new Set(b.선수.slice(1).map(r=>r[h.indexOf('구단')]))],set.base,set.kv.get(RS_PART_ID),
      b.선수.slice(1).filter(r=>r[h.indexOf('사진')]).length,Object.keys(files).filter(k=>EXL_IMG_RE.test(k)).length,
      b.기록.slice(1).filter(r=>r[0]==='온새결'&&r[3]==='통산').map(r=>String(r[b.기록[0].indexOf('경기')]))];
  },{bytes:Array.from(x.buffer),zip:x===rich});
  assert.deepEqual(await inspect(plain),[1,6,0,[second],'','1',0,0,['96']]);
  const staffCount=await page.evaluate(name=>{
    const [h,...rows]=UI.rse.sheets.스태프; return rows.filter(r=>r[h.indexOf('구단')]===name).length;
  },club);
  assert.ok(staffCount>0);
  assert.deepEqual(await inspect(rich),[1,6,staffCount,[club],'','0',1,1,['213']]);
  assert.equal(await load([rich,{...rich,name:'second copy.zip'}]),'');
  assert.ok(await act('rseTeamsPlan').isDisabled(),'two contributions to the same slot need a choice');
  await click('rseToolBack');await wait(()=>UI.rse.tool.lib);
  assert.equal(await load([plain,rich]),'');
  assert.deepEqual(await page.evaluate(()=>[...UI.rse.tool.from.entries()]),[[0,'1'],[1,'0']]);
  await click('rseTeamsPlan');
  assert.deepEqual(await page.evaluate(()=>{
    const t=UI.rse.tool,p=t.plan;return p?[p.errors,p.staff,p.players,p.photos,p.removed]:t.error;
  }),[[],staffCount,12,1,12]);
  await click('rseToolBack');await click('rseToolBack');await click('rseToolBack');
  console.log('PASS single-club download with optional staff and pictures, conflict review, matching slots in reverse order');
  await click('rseSavePreview');await wait(()=>UI.sstep==='roster'&&UI.rs?.preview||UI.rse?.bad);
  assert.deepEqual(await page.evaluate(()=>UI.rs?.preview?.errors||UI.rse?.msg),[]);
  const preview=await profile(page),{photos,...data}=preview;
  assert.ok(photos.every(Boolean)&&photos[0]!==photos[1]);
  assert.deepEqual(data,{people:[[180,18,147,[['투심',35]],213,3593],[180,18,147,[['투심',35]],96,1495]],
    // Year only → year and June (the legacy discharge month for a blank cell).
    youth:[true,false],service:[{mil:'현역 복무 중',milY:2028,milM:6},{mil:'상무 복무 중',milY:2027,milM:6}],winner:0});
  const pack=await download(()=>click('rsShare'));
  assert.ok(pack.name.endsWith('.fopatch'));
  return {pack,preview};
}
async function receive({page,q,click,wait,fit},{pack,preview}){
  await wait(()=>UI.rs?.lib?.length===0);
  await q('[data-rs-file]').setInputFiles(pack);
  await wait(()=>UI.rs?.preview?.patch||UI.rs?.bad);
  assert.deepEqual(await page.evaluate(()=>UI.rs.preview.errors),[]);
  assert.deepEqual(await profile(page),preview);
  await click('rsGo');await wait(()=>UI.sstep==='team');await fit('recipient');
  await page.evaluate(()=>A.startGo(2));await wait(()=>!UI.title&&G?.players);
  assert.deepEqual(await page.evaluate(()=>[G.user,G.history.find(h=>h.y===2026)?.champ,rsWasPatch(G)]),[2,0,true]);
  assert.deepEqual(await profile(page),preview);
  console.log('PASS recipient can manage another club with the right career, salary, pitches, personality, service, photos and championship');
}
// Close the creator's browser. Only the portable file crosses to the recipient.
run(create).then(output=>run(test=>receive(test,output))).catch(e=>{console.error(e);process.exitCode=1;});
