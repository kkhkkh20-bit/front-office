/* End-to-end, synthetic data only. Serve the real worker against in-memory SQLite and object storage. */
const assert=require('node:assert/strict');
const {makeD1}=require('./lib/d1-shim.cjs');
require('./lib/roster-browser-1214.cjs')(async({page,act,click,q,wait,fit,loadTitle})=>{
  page.setDefaultTimeout(20000);
  const {handle}=await import('../worker/index.js');
  const files=new Map(), env={DB:makeD1(),CUP_ADMIN:'local-only',SAVES:{
    async put(key,bytes){files.set(key,Buffer.from(bytes));},
    async get(key){return files.has(key)?{body:new Response(files.get(key)).body}:null;},
    async delete(keys){ for(const key of [].concat(keys))files.delete(key); }
  }};
  const schema=await handle(new Request('http://127.0.0.1/api/v1/admin/migrate',{method:'POST',headers:{Authorization:'Bearer local-only'}}),env,Date.now());
  assert.equal(schema.status,200);
  let offline=false, published=0;
  const logs=[];
  await page.route('**/api/**',async route=>{
    const rq=route.request(), method=rq.method(), u=new URL(rq.url());
    if(offline)return route.abort('internetdisconnected');
    if(!['localhost','127.0.0.1'].includes(u.hostname))return route.abort();
    const headers={...rq.headers(),'cf-connecting-ip':'127.0.0.9'};
    delete headers['content-length'];
    const res=await handle(new Request(rq.url(),{method,headers,body:method==='GET'?undefined:rq.postDataBuffer()}),env,Date.now());
    if(method==='POST'&&u.pathname.endsWith('/rosters')&&res.ok)published++;
    logs.push(method+' '+u.pathname+' '+res.status);
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
  });
  const ready=()=>page.waitForFunction(()=>UI.hub?.talk&&!UI.hub.talk.loading&&!UI.hub.talk.busy,null,{timeout:15000});
  const reply=q('[data-hub-write=reply]');
  const body='사진과 투수진을 확인해 주세요.\n\n선수별 특성을 정리했습니다.\n'+'긴소개'.repeat(80)+'끝';
  const publish=async()=>{
    await q('[data-hub-f=ack]').check();
    await click('hubPublish');
    await page.waitForFunction(()=>UI.hub?.sort==='mine'&&!UI.hub.form||UI.hub?.form?.bad);
    assert.equal(await page.evaluate(()=>UI.hub.form?.msg||''),'');
    return page.evaluate(()=>UI.hub.mine[0].id);
  };
  try{
    await page.evaluate(async()=>{ await ulNet().ensurePlayer('로스터제작팀'); });
    await click('rseNew'); await wait(()=>UI.rse?.sheets);
    await click('rsePost'); await wait(()=>UI.hub?.form||UI.rse?.bad);
    assert.ok(await page.evaluate(()=>!!UI.hub?.form));
    await q('[data-hub-f=title]').fill('푸른 구장 기록판');
    await q('[data-hub-f=desc]').fill(body);
    await q('[data-hub-f=tag]').selectOption('fiction');
    await fit('post-write');
    const original=await publish(), key='rosters/'+original+'.fopatch', orig=Buffer.from(files.get(key));
    assert.equal(published,1);
    await fit('post-board');
    await click('hubPost',original); await ready();
    assert.equal(await q('.hub-article .hub-prose').textContent(),body);
    await click('hubEditText','post');
    await q('[data-hub-write=edit]').fill('고친 내용\n\n'+'긴 본문'.repeat(60));
    await click('hubSaveText'); await ready();
    assert.match(await q('.hub-article .hub-prose').textContent(),/^고친 내용\n\n/);
    await reply.fill('질문을 남겨 주세요.');
    await click('hubAddText'); await ready();
    assert.equal(await q('.hub-comment .hub-tag').innerText(),'글쓴이');
    await click('hubBackList');
    assert.equal(await act('hubTalk',original).textContent(),'댓글 1');
    await page.evaluate(()=>{ulNet().forget();UI.hub=null;A.hubOpenTitle();});
    await act('hubTalk',original).waitFor();
    await click('hubTalk',original); await ready();
    assert.equal(await act('hubEditText','post').count(),0);
    await reply.fill('불펜을 바꿔 봐도 될까요?\n감사합니다.');
    await click('hubBackList');
    await click('hubTalk',original); await ready();
    assert.match(await reply.inputValue(),/불펜/);
    await click('hubAddText'); await ready();
    assert.equal(await page.locator('.hub-comment').count(),1,'first click confirms the nickname');
    offline=true;
    await click('hubAddText'); await ready();
    assert.match(await reply.inputValue(),/불펜/);
    offline=false;
    await click('hubAddText'); await ready();
    assert.equal(await page.locator('.hub-comment').count(),2);
    const mine=await page.evaluate(()=>UI.hub.talk.comments.find(c=>c.mine).id);
    await click('hubEditText',mine); await q('[data-hub-write=edit]').fill('바꿨습니다.');
    await click('hubSaveText'); await ready();
    assert.equal(await q('[data-hub-row="'+mine+'"] .hub-prose').textContent(),'바꿨습니다.');
    await fit('post-discussion');
    await click('hubDelText',mine); await click('hubDelText',mine); await ready();
    assert.equal(await page.locator('.hub-comment').count(),1);
    await click('hubFlagText'); await click('hubSendFlag','spam'); await ready();
    assert.equal((await env.DB.prepare('SELECT COUNT(*) AS n FROM roster_comment_reports').first()).n,1);
    await click('hubRemix',original);
    await wait(()=>UI.rse?.sheets||UI.rs?.bad||UI.hub?.bad);
    assert.equal(await page.evaluate(()=>UI.rse?.hubParent?.id),original);
    const first=await page.evaluate(()=>UI.rse.sheets.선수[0].indexOf('이름'));
    const name=q('[data-rse="1:'+first+'"]');
    const oldName=await name.inputValue();
    await name.fill('가상투수'); await name.blur();
    // A private scouting note should survive as a confirmed style only.
    const marker='local-only-scouting-0541';
    await page.evaluate(()=>{ UI.rse.sel={1:true}; render(); });
    await click('rseTraitList');
    const {chosen,keyToAdd,kept,replace}=await page.evaluate(()=>{
      const {info,previous}=UI.rse.tool.rows[0];
      const keys=info.isP?['gbp','fbp','mix','kArtist','workhorse','pickoff','fbPref']:['oppo','run','steal','bunt','iron','tagup','headfirst'];
      const keyToAdd=keys.find(k=>!previous.includes(k)&&!rsTraitConflict([...previous,k]));
      const kept=previous.slice(), replace=kept.length===PLAY_STYLE_MAX?kept.pop():null;
      return {chosen:PLAY_STYLE[keyToAdd].l,keyToAdd,kept:kept.map(k=>PLAY_STYLE[k].l),replace};
    });
    await click('rseTraitInline','1');
    await q('[data-rst-inline]').fill(chosen+'. '+marker);
    await click('rseTraitReadOne','1');
    if(replace){
      assert.ok(await act('rseTraitToggle','1:'+keyToAdd).isDisabled());
      await click('rseTraitToggle','1:'+replace);
      await click('rseTraitToggle','1:'+keyToAdd);
    }
    await click('rseTraitSelect','all');
    await click('rseTraitApply');
    const style=(fromFile=false)=>page.evaluate(file=>{
      const sh=file?UI.rs.data.sheets.선수:UI.rse.sheets.선수;
      return ['특성','특성 적용'].map(k=>sh[1][sh[0].indexOf(k)]||'');
    },fromFile);
    const expected=await style();
    for(const label of [chosen,...kept])assert.ok(expected[0].split(', ').includes(label),label);
    assert.equal(expected[1],'직접');
    await click('rseSave');
    await wait(()=>!UI.rse.saving&&UI.rse.libId);
    const copyKey=await page.evaluate(()=>UI.rse.libId);
    assert.notEqual(copyKey,'hub-'+original);
    await loadTitle(true);
    await page.evaluate(()=>{DEMO.on=false;A.tsGo('mode');});
    await click('rsOpen'); await click('rsTab','lib');
    await click('rsPick',copyKey); await wait(()=>UI.rs?.preview);
    await click('rseLib',copyKey); await wait(()=>UI.rse?.sheets);
    assert.equal(await name.inputValue(),'가상투수');
    assert.equal(await page.evaluate(()=>UI.rse.hubParent.id),original);
    assert.deepEqual(await style(),expected);
    await fit('post-copy');
    await click('rseWork');
    await q('[data-rsw-meta=desc]').fill('구단 명단 수정');
    await click('rsePost'); await wait(()=>UI.hub?.form||UI.rse?.bad);
    assert.equal(await q('[data-hub-f=desc]').inputValue(),'구단 명단 수정');
    assert.match(await q('.hub-form .hub-lineage').innerText(),/로스터제작팀/);
    assert.equal(await q('[data-hub-f=tag]').inputValue(),'fiction');
    assert.equal(published,1);
    await click('hubPublish'); assert.match(await q('.hub-form .hub-msg').innerText(),/확인하고 체크/);
    await q('[data-hub-f=desc]').fill('선수 한 명의 이름과 특성 수정');
    const copy=await publish();
    assert.notEqual(copy,original);
    assert.equal(published,2);
    assert.deepEqual(files.get(key),orig);
    const {unzipSync}=require('../vendor/fflate.min.js');
    const bundle=unzipSync(new Uint8Array(files.get('rosters/'+copy+'.fopatch')));
    for(const bytes of [...Object.values(bundle),...Object.values(unzipSync(bundle['data.xlsx']))]){
      assert.equal(Buffer.from(bytes).includes(marker),false);
    }
    await click('hubPost',copy); await ready();
    assert.match(await q('.hub-lineage').innerText(),/푸른 구장 기록판/);
    await fit('post-derived');
    await click('hubPost',original); await ready();
    assert.equal(await act('hubPost',copy).count(),1);
    await click('hubBackPost'); await ready();
    await click('hubGet',copy); await wait(()=>UI.rs?.tab==='lib'&&UI.rs.preview);
    assert.equal(await page.evaluate(()=>UI.rs.data.sheets.선수.some(row=>row.includes('가상투수'))),true);
    assert.deepEqual(await style(true),expected);
    await click('rsPick','hub-'+original); await wait(()=>UI.rs?.preview);
    await click('rseLib','hub-'+original); await wait(()=>UI.rse?.sheets);
    assert.equal(await page.evaluate(()=>UI.rse.simple),true);
    await q('[data-rsq-find]').fill(oldName);
    await fit('quick-list');
    await click('rseDetail','1');
    assert.equal(await name.inputValue(),oldName);
    await click('rseDetail','0');
    await click('rseBack'); await click('rsTab','hub');
    if(await act('hubBackList').count())await click('hubBackList');
    await click('hubViewMode','classic');
    await click('hubPost',copy); await ready();
    await fit('post-classic');
    await click('hubBackList');
    await click('hubViewMode','easy');
    await click('hubQuickEdit',copy); await wait(()=>UI.rse?.sheets);
    assert.deepEqual(await page.evaluate(()=>[UI.rse.simple,UI.rse.hubParent?.id,!!UI.rse.libId]),[true,copy,false]);
    await q('[data-rsq-find]').fill('가상투수');
    await click('rseDetail','1');
    assert.equal(await name.inputValue(),'가상투수');
    await click('rseDetail','0');
    await click('rseSimple','off');
    await click('rseSimple','on');
    assert.equal(await page.evaluate(()=>UI.rse.simple),true);
    console.log('PASS real worker, editable post, guest, offline drafts, comments, local copy, restart, private note redaction, republished style, attribution and original integrity, 1366/390/320');
  }catch(e){
    console.error(logs.slice(-12),await page.evaluate(()=>[UI.sstep,UI.hub?.view,UI.hub?.msg,UI.hub?.form?.msg,UI.rse?.msg,UI.rs?.msg]));
    throw e;
  }
}).catch(err=>{console.error(err);process.exitCode=1;});
