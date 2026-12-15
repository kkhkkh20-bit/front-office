/* A preview may only be reused while its world and file are unchanged. */
const assert=require('node:assert/strict');
require('./lib/roster-browser-1214.cjs')(async({page,click,wait,q})=>{
  const result=await page.evaluate(async()=>{
    const codec=await exlLoad(), b=rosterSetSimpleTemplate(RS_Y0), team=b.구단[1][1];
    b.기록=b.기록.slice(0,1);
    b.선수=[['이름','구단','포지션','생년월일','연봉','특성'],['예솔빛',team,'CF','2002-08-01',70,'도루 선호']];
    const read=rsReadFile, apply=rsApplyData;
    const count=window.calls=[0,0];
    rsReadFile=(...a)=>{count[0]++;return read(...a);};
    rsApplyData=(...a)=>{count[1]++;return apply(...a);};
    await rsAddFile(new File([codec.write(b)],'사본확인.xlsx'));
    const s=UI.rs, rec=await rsLibGet(s.sel), data=s.data, w=RS_WORLDS[s.y];
    const checks=[rsReadyFile(data,w)===s.preview,rsReadyFile(data,{...w})===null,rsSameFile(data,rec)];
    for(const field of ['id','name','added'])checks.push(!rsSameFile(data,{...rec,[field]:rec[field]+'x'}));
    for(const n of [0,rec.bytes.length-1]){
      const bytes=rec.bytes.slice();bytes[n]^=1;
      checks.push(!rsSameFile(data,{...rec,bytes}));
    }
    checks.push(!rsSameFile(data,{...rec,bytes:rec.bytes.slice(1)}));
    await rsChoose(rec.id);
    checks.push(s.data===data);
    b.선수[1][0]='예단비';
    window.revision={...rec,bytes:new Uint8Array(codec.write(b))};
    return [s.preview.errors,checks,count];
  });
  assert.deepEqual(result,[[],Array(10).fill(true),[1,1]]);
  const edit=async()=>{
    await q('.rs-ed').click();
    await wait(()=>UI.rse?.sheets||UI.rse?.fail);
    return page.evaluate(()=>{
      const rows=UI.rse.sheets.선수, k=rows[0].indexOf('이름');
      const p=rows.find(r=>r[k]==='예솔빛'||r[k]==='예단비'), name=p[k];
      p[k]='예가람';
      return [name,UI.rs.data.sheets.선수[1][0],UI.rs.preview.j.includes('예가람'),window.calls];
    });
  };
  assert.deepEqual(await edit(),['예솔빛','예솔빛',false,[1,1]]);
  await click('rseBack');
  await wait(()=>UI.sstep==='roster');
  // Simulate a second tab replacing the record without changing its metadata.
  assert.equal(await page.evaluate(()=>rsLibPut(window.revision)),true);
  assert.deepEqual(await edit(),['예단비','예솔빛',false,[2,2]]);
  await click('rseBack');
  await wait(()=>UI.sstep==='roster');
  assert.deepEqual(await page.evaluate(async()=>{
    await rsChoose(window.revision.id);
    return [UI.rs.data.sheets.선수[1][0],window.calls];
  }),['예단비',[3,3]]);
  assert.equal(await page.evaluate(async()=>{
    const codec=await exlLoad(), b=rosterSetSimpleTemplate(RS_Y0);
    b.기록=b.기록.slice(0,1);
    b.선수=[['이름','구단','포지션','생년월일'],['예별빛',b.구단[1][1],'CF','잘못된 날짜']];
    await rsAddFile(new File([codec.write(b)],'오류.xlsx'));
    const s=UI.rs;
    return !!s.preview.errors.length&&!rsSameFile(s.data,await rsLibGet(s.sel))&&!rsReadyFile(s.data,RS_WORLDS[s.y]);
  }),true);
  assert.deepEqual(await page.evaluate(async()=>{
    let resume,entered;
    const read=rsLibGet, latch=new Promise(r=>{resume=r;}), ready=new Promise(r=>{entered=r;});
    const old=UI.rs.sel, newer=window.revision.id;
    rsLibGet=async id=>{const saved=await read(id);if(id===old){entered();await latch;}return saved;};
    try{
      const early=A.rseLib(old);
      await Promise.race([ready,early.then(()=>{throw Error('no editor read');})]);
      await rsChoose(newer);
      resume();await early;
      return [UI.sstep,UI.rs.sel===newer,UI.rs.data.sheets.선수[1][0],!!UI.rs.localRequest];
    }finally{resume();rsLibGet=read;}
  }),['roster',true,'예단비',false],'new selection wins over an earlier edit');
  const parity=await page.evaluate(async()=>{
    const ok=[];
    for(const type of ['image/png','image/webp'])for(const [w,h] of [[80,80],[111,80],[280,310]]){
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      const g=canvas.getContext('2d');
      g.fillStyle='rgba(0,40,240,0.5)';g.fillRect(1,2,w-2,h/2);
      const file=await new Promise(resolve=>canvas.toBlob(resolve,type));
      const packed=patchArchiveImage(new Uint8Array(await file.arrayBuffer()),type);
      if(!packed.packed)throw Error('Expected compact image');
      for(const logo of [true,false]){
        const normalize=f=>patchNormalizeImage(f,logo,true,logo);
        ok.push(JSON.stringify(await normalize(packed))===JSON.stringify(await normalize(file)));
      }
    }
    const bad=new Uint8Array([1,2,3]), type='image/png';
    for(const input of [patchArchiveImage(bad,type),new Blob([bad],{type})]){
      ok.push(await patchNormalizeImage(input,false,true).then(()=>false,()=>true));
    }
    ok.push(patchArchiveImage(new Uint8Array(PATCH_IMAGE_MAX),type) instanceof Blob,
      patchArchiveImage(bad,'image/jpeg') instanceof Blob);
    return ok;
  });
  assert.deepEqual(parity,Array(16).fill(true));
  console.log('PASS roster preview reuse, isolated edit, replacement, invalid file and image parity');
}).catch(e=>{console.error(e);process.exitCode=1;});
