'use strict';
/* Exercise the generated title loader with a failed first file, a fake clock
   and local release replies. The full page is covered by check-boot-retry-1216. */
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {prepareTitle}=require('../lib/site-title.cjs');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function failedLoader(reply){
  const timers=new Map(),downloads=[],requests=[],reloads=[],storage={fbBootAuto:'{"n":3,"t":12}'};
  const el=()=>({dataset:{},style:{setProperty(){}},classList:{add(){}},append(){},remove(){},removeAttribute(){},
    addEventListener(type,fn){this[type]=fn;},querySelector(){return el();}});
  const retry=el(),box=el(),shell=el(),resume=el(),start=el();
  Object.assign(shell,{isConnected:true,querySelector:s=>s.includes('tsCont')?resume:s.includes('mode')?start:null,
    querySelectorAll:()=>[start,resume]});
  const document={
    getElementById:id=>({'site-title':shell,'boot-retry':retry,'boot-status':box})[id]||el(),
    createElement:el, querySelector:()=>({content:'installed'}),
    head:{append(tag){
      if(!tag.src)return;
      downloads.push(tag.src);
      queueMicrotask(()=>tag.onerror());
    }},
  };
  const window=el();
  const context={window,document,AbortController,location:{hash:'',reload(){reloads.push(true);}},
    localStorage:{getItem(){return null;}},sessionStorage:{...storage,removeItem(k){delete this[k];}},
    setTimeout(fn,delay){timers.set(fn,delay);return fn;},clearTimeout(id){timers.delete(id);},
    fetch(url,opts){requests.push({url,opts});return reply(opts);}};
  vm.runInNewContext('('+prepareTitle+')([{id:"engine",url:"/engine.js"}],"")',context);
  await window.fronttimeOpen();
  assert.equal(box.dataset.failed,'1');assert.equal(retry.hidden,false);
  assert.deepEqual(downloads,['/engine.js']);assert.equal(timers.size,0);
  return {retry,timers,downloads,requests,reloads,storage:context.sessionStorage};
}
const response=build=>({ok:true,json:async()=>({build})});
test('게임 파일 재시도는 새 빌드일 때만 문서를 다시 받는다',async()=>{
  const a=await failedLoader(async()=>response('new'));
  await a.retry.click();await tick();
  assert.equal(a.reloads.length,1);assert.equal(a.downloads.length,1);
  assert.match(a.requests[0].url,/^release\.json\?t=\d+$/);
  assert.equal(a.requests[0].opts.cache,'no-store');assert.equal(a.timers.size,0);
  for(const reply of [async()=>response('installed'),async()=>({ok:false}),async()=>{throw Error('offline');},
    async()=>({ok:true,json:async()=>{throw Error('partial response');}})]){
    const b=await failedLoader(reply);
    await b.retry.click();await tick();
    assert.equal(b.reloads.length,0);assert.equal(b.downloads.length,2);
    assert.match(b.downloads[1],/^\/engine\.js\?retry=\d+$/);
    assert.equal(b.timers.size,0);assert.equal(b.retry.hidden,false);
    await b.retry.click();assert.equal(b.reloads.length,1);assert.equal(b.requests.length,1);
  }
});
test('버전 확인 중 연속 재시도는 한 번만 요청하고 한 번만 새로고침한다',async()=>{
  let resolve;const waiting=new Promise(r=>{resolve=r;});
  const a=await failedLoader(()=>waiting);
  const first=a.retry.click(),second=a.retry.click();
  resolve(response('new'));await Promise.all([first,second]);await tick();
  assert.equal(a.requests.length,1);assert.equal(a.reloads.length,1);
});
test('버전 확인이 멈추면 응답 본문까지 취소하고 게임 파일 재시도를 진행한다',async()=>{
  for(const inBody of [false,true]){
    const a=await failedLoader(({signal})=>{
      const wait=()=>new Promise((_,reject)=>signal?.addEventListener('abort',()=>reject(Error('timeout')),{once:true}));
      return inBody?Promise.resolve({ok:true,json:wait}):wait();
    });
    const click=a.retry.click();await tick();
    assert.equal(a.timers.size,1,'missing deadline during release check');
    for(const [fn,ms] of Array.from(a.timers)){
      assert.ok(ms>0&&ms<=5000);a.timers.delete(fn);fn();
    }
    await tick();
    assert.equal(a.requests[0].opts.signal.aborted,true);assert.equal(a.downloads.length,2);
    assert.equal(a.reloads.length,0);assert.equal(a.timers.size,0);
    assert.ok(!a.retry.disabled);await click;
  }
});
test('시작 화면 파일이 정상으로 돌아오면 이전 실패 횟수를 남기지 않는다',async()=>{
  const a=await failedLoader(async()=>response('new'));
  assert.equal(a.storage.fbBootAuto,undefined);
});
