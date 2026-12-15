/* Round trip a legacy roster through the optional season worksheet. Synthetic data only. */
const assert=require('node:assert/strict');
require('./lib/roster-browser-1214.cjs')(async({page,click,wait,fit,download,q,option,contents,file,plan})=>{
  // Blank source cells remain eligible for recalculation. A manual zero,
  // an explicit matchup, an imported arsenal and ambiguous identities survive.
  const restored=await page.evaluate(()=>{
    const h=['이름','구단','생년월일','포지션','평균 구속','직구 비율','구종 1','구위','세부 좌타·좌투 상대','세부 우타·우투 상대'];
    const row=(y,...tail)=>['예바람','새빛',y+'-01-01','SP',...tail];
    const original=[h,row(1995,142,0,'싱커',61,48),row(1996),row(1996),row(1997)];
    const copy=[h,...[1995,1996,1997,1997,1998].map(y=>row(y,142,0,'싱커',61,48,52))];
    rseKeepAutoCells(original,copy);
    return copy.slice(1).map(r=>r.slice(4));
  });
  assert.deepEqual(restored[0],[142,0,'싱커',61,48,'']);
  assert.ok(restored.slice(1).every(r=>r[5]===52));
  const seed=await page.evaluate(async()=>{
    const c=await exlLoad(), b=rosterSetSimpleTemplate(RS_Y0), team=b.구단[1][1];
    b.선수=[['이름','구단','포지션','생년월일','연봉','프로의식'],
      ['예솔기',team,'SP','1997-03-25',360,18],['예다음',team,'CF','2002-04-26',60,12]];
    b.기록=[['이름','구단','생년월일','구분','역할','경기','타석','타수','안타','그해 구단'],
      ['예다음',team,'2002-04-26',RS_Y0-2,'타자',50,175,160,38,team]];
    return {team,bytes:Array.from(c.write(b))};
  });
  await q('[data-rs-file]').setInputFiles({name:'출전기록.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(seed.bytes)});
  await wait(()=>UI.rs?.preview||UI.rs?.bad);
  assert.deepEqual(await page.evaluate(()=>UI.rs.preview.errors),[]);
  await q('[data-rse-assist]').click();await wait(()=>UI.rse?.tool?.ai);
  await option('task','records');await option('scope',seed.team);await option('missing','splits');
  assert.ok(!(await contents()).includes('예솔기'));
  await q('[data-rsa-opt="include"]').check();
  const text=await contents();
  assert.ok(text.includes('예솔기')&&text.includes('시즌 구종')&&text.includes('좌 상대 타수'));
  await fit('season-request');
  // The default workbook also retains the club's foreign players.
  const subjects=await page.evaluate(()=>UI.rse.tool.ai.targets.map(a=>a[0]));
  assert.ok(subjects.includes('예솔기')&&subjects.includes('예다음'));
  const sheet=await download(()=>click('rseAiWorkbook'));
  const reply=await page.evaluate(async bytes=>{
    const codec=await exlLoad(),book=codec.read(Uint8Array.from(bytes),{table:true}),rows=book.기록,H=rows[0];
    const set=(name,lvl,v)=>{
      const r=rows.find(r=>r[H.indexOf('이름')]===name&&+r[H.indexOf('구분')]===RS_Y0-1&&r[H.indexOf('리그')]===lvl);
      for(const [k,n] of Object.entries(v)){
        if(H.indexOf(k)===-1)throw Error('missing '+k);
        r[H.indexOf(k)]=n;
      }
    };
    set('예솔기','1군',{경기:26,선발:26,이닝:'148.2','상대 타자 수':614,'시즌 구종':'직구 54.5% 146.7, 커브 26.4% 123.5, 포크 19.1% 132.2',
      '좌 상대 타수':270,'좌 상대 안타':60,'우 상대 타수':294,'우 상대 안타':88});
    set('예다음','1군',{경기:122,타석:455,타수:400,안타:120,'좌 상대 타수':150,'좌 상대 안타':57,'우 상대 타수':250,'우 상대 안타':63});
    set('예다음','퓨처스',{경기:8,타석:25,타수:22,안타:9});
    return {count:rows.length,cols:H,bytes:Array.from(codec.write(book))};
  },Array.from(sheet.buffer));
  assert.equal(reply.count,subjects.length*6+1);assert.ok(reply.cols.includes('우 상대 피타율')&&!reply.cols.includes('연봉'));
  await file('최근시즌.xlsx',reply.bytes);
  const review=await plan();assert.deepEqual(review,[[],0,2,3,0]);
  await fit('season-review');
  await click('rsePlanApply');await wait(()=>!UI.rse.tool);
  const check=await page.evaluate(()=>{
    const b=UI.rse.sheets,rows=k=>b[k].slice(1).map(r=>Object.fromEntries(b[k][0].map((h,j)=>[h,exlText(r[j])])));
    const f=rows('선수').find(p=>p.이름==='예솔기'),lines=rows('기록').filter(r=>r.경기&&['예솔기','예다음'].includes(r.이름));
    return [f.연봉,f.프로의식,lines.length,lines.some(r=>r.경기==='50'&&r.안타==='38'),lines.some(r=>r.리그==='퓨처스'&&r.타석==='25')];
  });
  assert.deepEqual(check,['360','18',4,true,true]);
  // Both views must accept a paste with one pitch per line. An HTML text
  // input silently strips newlines when the creator edits the draft again.
  await page.evaluate(()=>{ A.rseTab('s'); A.rseGroup('pitch'); });
  const details=await page.evaluate(()=>{
    const S=UI.rse.sheets.기록,H=S[0],mix=H.indexOf('시즌 구종');
    return [S.findIndex((r,i)=>i&&r[H.indexOf('이름')]==='예솔기'&&r[mix]),mix];
  });
  const [i,col]=details;
  assert.ok(i>0&&col>0);
  const field=page.locator('textarea[data-rse="'+i+':'+col+'"]');
  const lines=['직구 54.5% 146.7','커브 26.4% 123.5','포크 19.1% 132.2'].join('\n');
  await field.fill(lines);await field.blur();
  await click('rseDetail',String(i));
  await wait(()=>!!UI.rse.detail);
  assert.equal(await field.inputValue(),lines);
  for(const width of [1366,390,320]){
    await page.setViewportSize({width,height:768});await field.scrollIntoViewIfNeeded();
    await field.evaluate(t=>t.scrollIntoView({block:'center'}));
    const r=await field.boundingBox();
    assert.ok(r&&r.x>=0&&r.x+r.width<=width+1&&r.width>=width*.6,'repertoire editor '+width);
    assert.ok(await field.evaluate(t=>t.clientWidth>=t.scrollWidth-1&&t.clientHeight>=t.scrollHeight-1),'three complete lines');
    if(process.env.SHOT)await page.screenshot({path:require('node:path').join(process.env.SHOT,'pitch-field-'+width+'.png')});
  }
  await fit('pitch-lines');
  await click('rseDetail','0');
  assert.equal(await field.inputValue(),lines);
  await click('rseSavePreview');await wait(()=>UI.sstep==='roster'&&UI.rs?.preview||UI.rse?.bad);
  const preview=await page.evaluate(()=>{
    const view=UI.rs?.preview;
    if(view?.errors?.length||!view)return {errors:view?.errors||UI.rse?.msg};
    return hubWithPreview(view,()=>{
      const players=rsListed(),p=players.find(o=>o.name==='예솔기'),b=players.find(o=>o.name==='예다음');
      const row=p.hist.find(h=>h.impMix);
      return {pitches:p.ars.map(a=>[a.k,a.u]),fast:p.fbU,speed:veloOf(p),mix:row?.impMix,
        bat:b.hist.filter(h=>h.src==='import').length,against:[p,b].map(q=>rt2Val(q,'vl')>rt2Val(q,'vr')),
        card:rosterRecordCard(b).includes('규정타석 충족')&&rosterRecordCard(p).includes('146.7km/h')};
    });
  });
  assert.deepEqual(preview,{pitches:[['커브',26],['포크',19]],fast:55,speed:147,
    mix:[['직구',54.5,146.7],['커브',26.4,123.5],['포크',19.1,132.2]],bat:3,against:[true,true],card:true});
  console.log('PASS seasonal AI workbook, blank rows, prior seasons, 1군 and 2군, handedness, pitch usage and speed');
});
