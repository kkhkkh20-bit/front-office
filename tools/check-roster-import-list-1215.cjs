/* Exercise the three importers against a private, populated IndexedDB.
   Usage after bash build.sh: node tools/check-roster-import-list-1215.cjs */
const assert=require('node:assert/strict');
require('./lib/roster-browser-1214.cjs')(async({page,click,wait,fit})=>{
  await click('rseNew');await wait(()=>UI.rse?.sheets);
  await page.evaluate(async()=>{
    const y=rsSettings(UI.rse.sheets).y;
    const row={id:'stored',title:'다시 읽을 명단',players:2,added:1,y,name:'저장.xlsx',bytes:new Uint8Array([7])};
    if(!await rsLibPut(row))throw Error('private test store not available');
    const proto=IDBObjectStore.prototype,get=proto.getAll;
    window.broken=false;
    proto.getAll=function(...args){
      if(window.broken&&this.name==='files')throw new DOMException('read failed','UnknownError');
      return get.apply(this,args);
    };
    UI.rs.lib=null;
    window.broken=true;
  });
  const checkNotice=async(action,label)=>{
    const b=page.locator('[data-a="'+action+'"]');
    await b.waitFor({state:'visible',timeout:30000});
    assert.match(await b.locator('..').innerText(),/목록을 불러오지 못했습니다/);
    await fit(label+'-failure');
  };
  const recover=async(action,selector)=>{
    await page.evaluate(()=>{window.broken=false;});
    await click(action);
    await page.locator(selector+' option[value=stored]').waitFor({state:'attached',timeout:30000});
    assert.equal(await page.locator('[data-a="'+action+'"]').count(),0);
    assert.match(await page.locator(selector).innerText(),/다시 읽을 명단/);
  };
  await click('rseTable');
  await checkNotice('rseTableRetry','table');
  const draft='이름\t연봉\n검수용\t210';
  await page.locator('[data-rsx-text]').fill(draft);
  await recover('rseTableRetry','[data-rsx-lib]');
  assert.equal(await page.locator('[data-rsx-text]').inputValue(),draft);
  await click('rseToolBack');
  // A previous failed title read must not disable the table's own retry.
  await page.evaluate(()=>{UI.rs.lib=[];UI.rs.libFailed=true;window.broken=true;});
  await click('rseTable');await wait(()=>UI.rse?.tool?.libFailed);
  await click('rseToolBack');
  await click('rseTeams');
  await checkNotice('rseTeamsRetry','clubs');
  assert.doesNotMatch(await page.locator('[data-rsc-id]').innerText(),/없습니다/);
  const [out]=await page.locator('[data-rsc-out]').selectOption({index:2});
  await recover('rseTeamsRetry','[data-rsc-id]');
  assert.equal(await page.locator('[data-rsc-out]').inputValue(),out);
  await click('rseToolBack');
  // Only eligible rows belong in each picker. Keep last confirmed metadata and
  // volatile rows during an outage, then replace them on a good read.
  await page.evaluate(()=>{
    const y=UI.rse.y;
    UI.rs.lib=[{id:'old',title:'이전 명단',players:1,y,added:2},
      {id:'stale',temporary:true,players:1,y,added:3},
      {id:'other',title:'전년도',players:1,y:y-1,added:4}];
    RS_MEM.push({id:'temp',title:'임시 명단',temporary:true,players:1,y,added:5,bytes:new Uint8Array([8])});
    window.broken=true;
  });
  await click('rseTeams');
  await wait(()=>UI.rse?.tool?.libFailed);
  const rows=()=>page.evaluate(()=>UI.rse.tool.lib.map(r=>[r.id,'bytes' in r]));
  assert.deepEqual(await rows(),[['temp',false],['old',false]]);
  await recover('rseTeamsRetry','[data-rsc-id]');
  assert.deepEqual(await rows(),[['temp',false],['stored',false]]);
  await page.evaluate(async()=>{await rsLibDel('temp');window.broken=true;});
  await page.evaluate(()=>{
    UI.rse=null;UI.rs=null;
    withRng(121502,()=>{DEMO.on=false;newGame(6);hireMgr(G.mmarket[0].id,3);});
    G.tut={done:true,step:99};G.medSet=true;UI.title=false;
    closeSheets();(G.cfg??={}).hard=true;render();A.edrOpen('patch');
  });
  await click('edrHubTab','lib');
  await checkNotice('rslRetry','in-game');
  assert.doesNotMatch(await page.locator('[data-rsl-id]').innerText(),/없음/);
  const opt=page.locator('[data-rsl-opt=clubs]');
  const value=!await opt.isChecked();
  await opt.setChecked(value);
  await recover('rslRetry','[data-rsl-id]');
  assert.equal(await opt.isChecked(),value);
  assert.deepEqual(await page.evaluate(async()=>[(await rsLibAll()).map(r=>[r.id,...r.bytes]),UI.edr.localRoster.files.map(r=>r.id)]),[[['stored',7]],['stored']]);
  console.log('PASS roster import recovery: table, clubs, live, temporary rows, drafts and options');
}).catch(e=>{console.error(e);process.exitCode=1;});
