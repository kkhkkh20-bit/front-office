/* Real roster UI and a private IndexedDB. Hold one async boundary at a time.
   Usage after bash build.sh: node tools/check-roster-cancel-1215.cjs */
const assert=require('node:assert/strict');
require('./lib/roster-browser-1214.cjs')(async({page,click,wait,fit})=>{
  await click('rsTab','lib');
  await wait(()=>Array.isArray(UI.rs?.lib));
  await page.evaluate(async()=>{
    const codec=await exlLoad(), bytes=codec.write(rosterSetSimpleTemplate(RS_Y0));
    window.makeFile=()=>new File([bytes],'표본.xlsx');
    window.holdPoint=()=>{
      const p={};
      p.open=new Promise(r=>p.release=r);
      p.hit=new Promise(r=>p.stop=r);
      return p;
    };
    for(const id of ['opening','keep']){
      if(!await rsLibPut({id,bytes:new Uint8Array(bytes),added:Date.now(),title:'취소·삭제 검사 '+id,name:'표본.xlsx',kind:'xlsx',y:RS_Y0}))throw Error('IndexedDB required');
    }
    await rsLibLoad();
    window.libraryIds=async()=>(await rsLibAll()).map(x=>x.id).sort();
  });
  const ids=['keep','opening'];
  // The first read parses the workbook. The next copies it for storage.
  await page.evaluate(async()=>{
    const f=makeFile(), read=f.arrayBuffer.bind(f);
    let n=0;
    window.paused=holdPoint();
    f.arrayBuffer=async()=>{ if(++n===2){paused.stop();await paused.open;}return read(); };
    window.adding=rsAddFile(f);
    await Promise.race([paused.hit,adding.then(()=>{throw Error('no delayed read');})]);
  });
  await click('rsLocalCancel');
  assert.deepEqual(await page.evaluate(async()=>{
    paused.release(); await adding;
    return [await libraryIds(),UI.rs.sel,!!UI.rs.localRequest,UI.sstep];
  }),[ids,null,false,'roster'],'cancel before storing');

  // An aborted write must not be retried as a temporary in-memory save.
  assert.deepEqual(await page.evaluate(async()=>{
    let attempts=0;
    const proto=IDBObjectStore.prototype, put=proto.put;
    proto.put=function(...args){
      const req=put.apply(this,args);
      if(this.name==='files'){ attempts++; queueMicrotask(()=>A.rsLocalCancel()); }
      return req;
    };
    try{
      await rsAddFile(makeFile());
      return [attempts,await libraryIds(),RS_MEM.length,!!UI.rs.localRequest,UI.rs.sel];
    }finally{ proto.put=put; }
  }),[1,ids,0,false,null],'cancel during storage');

  // A late file read cannot take over the screen after cancelling a copy
  // or moving to another tab, even if the user already came back.
  for(const cancel of [true,false]){
    await page.evaluate(async()=>{
      const p=holdPoint(), read=rsReadFile;
      rsReadFile=async(...a)=>{p.stop();await p.open;return read(...a);};
      window.editPending=A.rseLib('keep').finally(()=>{rsReadFile=read;});
      window.continueEdit=p.release;
      await Promise.race([p.hit,editPending.then(()=>{throw Error('no pending editor');})]);
    });
    if(cancel){
      await fit('roster-cancel-edit');
      await click('rsLocalCancel');
    }else{
      await click('rsTab','make');
      await click('rsTab','lib');
    }
    assert.deepEqual(await page.evaluate(async()=>{
      continueEdit();await editPending;
      return [UI.sstep,UI.rs.tab,!!UI.rse,!!UI.rs.localRequest,!!UI.rs.msg,await libraryIds()];
    }),['roster','lib',false,false,false,ids],'cancel pending copy '+cancel);
  }

  // An older read must never launch the deleted file or block another start.
  assert.deepEqual(await page.evaluate(async()=>{
    const p=holdPoint(), read=File.prototype.arrayBuffer;
    File.prototype.arrayBuffer=async function(){p.stop();await p.open;return read.call(this);};
    try{
      const opening=A.rsLocalPlay('opening');
      await Promise.race([p.hit,opening.then(()=>{throw Error('no pending start');})]);
      await A.rsDel('opening');
      p.release();await opening;
      return [await libraryIds(),UI.sstep,UI.rs.sel,!!UI.rs.localRequest,!!document.querySelector('[data-a=rsLocalCancel]'),
        document.querySelector('[data-a=rsLocalPlay][data-v=keep]')?.disabled];
    }finally{ p.release();File.prototype.arrayBuffer=read; }
  }),[['keep'],'roster',null,false,false,false],'pending start cancelled');
  await fit('roster-after-delete');

  await page.setViewportSize({width:390,height:844});
  await click('rsPick','keep');
  await wait(()=>UI.rs?.preview||UI.rs?.bad);
  assert.deepEqual(await page.evaluate(async()=>{
    const s=UI.rs, preview=s.preview, proto=IDBObjectStore.prototype, del=proto.delete;
    proto.delete=function(){throw new DOMException('offline','InvalidStateError');};
    try{
      await A.rsDel('keep');
      return [!!preview,s.preview===preview,s.sel,await libraryIds(),document.body.innerText.includes('지우지 못했습니다')];
    }finally{ proto.delete=del; }
  }),[true,true,'keep',['keep'],true],'failed deletion keeps preview');
  for(const [width,height] of [[390,844],[320,720],[1366,768]]){
    await page.setViewportSize({width,height});
    const b=await page.locator('.rs-lib-notice[role=alert]').boundingBox();
    assert.ok(b&&b.x>=0&&b.x+b.width<=width+1&&b.y>=-1&&b.y+b.height<=height,'deletion failure visible '+width);
  }
  await fit('roster-delete-failed');

  // Force an actual closed handle. A retry has to open a working connection.
  await page.evaluate(async()=>{ (await rsDb()).close();await rsLibLoad(); });
  assert.deepEqual(await page.evaluate(()=>[UI.rs.lib.map(x=>x.id),!!document.querySelector('[data-a=rsLibRetry]')]),[['keep'],true]);
  await click('rsLibRetry');
  await wait(()=>!UI.rs.libFailed);
  assert.deepEqual(await page.evaluate(async()=>{
    const s=UI.rs;
    await A.rsDel('keep');
    return [s.lib.length,s.sel,!!s.preview,!!s.deleteError,await libraryIds()];
  }),[0,null,false,false,[]],'successful retry');

  // A failed first lookup cannot report that the user has no files.
  await page.evaluate(async()=>{
    UI.rs.lib=null; UI.rs.libReq=true;
    const proto=IDBObjectStore.prototype, get=proto.getAll;
    proto.getAll=function(){throw new DOMException('offline','InvalidStateError');};
    try{ await rsLibLoad(); }finally{ proto.getAll=get; }
  });
  assert.deepEqual(await page.evaluate(()=>[document.body.innerText.includes('목록을 불러오지 못했습니다'),
    document.body.innerText.includes('저장된 로스터가 없습니다')]),[true,false]);
  await fit('roster-list-retry');
  await page.setViewportSize({width:390,height:844});
  await click('rsLibRetry');
  await wait(()=>!UI.rs.libFailed&&document.body.innerText.includes('저장된 로스터가 없습니다'));
  // A denied store still allows a temporary import and explicit removal.
  assert.deepEqual(await page.evaluate(async()=>{
    const proto=IDBDatabase.prototype, tx=proto.transaction;
    proto.transaction=function(){throw new DOMException('offline','UnknownError');};
    try{
      const kept=await rsLibPut({id:'ram',kind:'xlsx',name:'임시',bytes:[]});
      const found=(await rsLibGet('ram'))?.temporary;
      await rsLibDel('ram');
      return [kept,found,RS_MEM.length];
    }finally{ proto.transaction=tx; }
  }),[false,true,0]);
  console.log('PASS late read, cancelled write, pending deletion, kept preview, closed database, list retry and layout');
}).catch(e=>{console.error(e);process.exitCode=1;});
