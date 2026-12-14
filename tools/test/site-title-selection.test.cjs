/* Exercise the lightweight website script without evaluating a game bundle or save body. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {prepareTitle}=require('../lib/site-title.cjs');

function menu(raw,keys=[],hash='',onInvite=null){
  const label={textContent:''};
  const resume={dataset:{a:'tsCont',v:'1'},hidden:true,disabled:true,querySelector:()=>label};
  const start={disabled:true,classList:{add(){}},append(){}};
  let entry=null;
  resume.before=el=>{entry=el;};
  const title={
    isConnected:true,
    querySelector:s=>s.includes('tsCont')?resume:s.includes('hubOpenLink')?entry:start,
    querySelectorAll:()=>[resume,start],addEventListener(){}
  };
  const other={querySelector:()=>({}),addEventListener(){}};
  const document={getElementById:id=>id==='site-title'?title:other,createElement:()=>({dataset:{},appendChild(child){this.child=child;return child;},remove(){entry=null;}})};
  const reads=[];
  const localStorage={getItem(k){reads.push(k);if(raw instanceof Error)throw raw;return raw;}};
  for(const k of keys)Object.defineProperty(localStorage,k,{enumerable:true,get(){reads.push(k);throw Error('body read');}});
  const location={hash}, window={addEventListener(type,fn){this[type]=fn;}};
  vm.runInNewContext('('+prepareTitle.toString()+')([], "")',{window,location,localStorage,document});
  if(onInvite)onInvite(()=>entry,v=>{location.hash=v;window.hashchange();});
  else assert.equal(entry,null,'ordinary titles have no link control');
  assert.deepEqual(reads,['danjang-meta']);
  assert.equal(start.disabled,false);
  assert.equal(resume.disabled,false);
  return resume.hidden?null:[resume.dataset.v,label.textContent];
}

test('the site can select a numbered local save after a broken metadata write',()=>{
  assert.deepEqual(menu('{"slots":', ['danjang-v4-s6']),['6','슬롯 6']);
  assert.deepEqual(menu('{"active":2}', ['danjang-v4-s1','danjang-v4-s2']),['2','슬롯 2']);
});
test('a usable active IndexedDB save wins and a lost or nonexistent one has no stale label',()=>{
  const slots={1:{idb:true,lost:true,name:'손상'},4:{idb:true,name:'선택 구단',date:'오늘'}};
  assert.deepEqual(menu(JSON.stringify({active:4,slots}),['danjang-v4-s2']),['4','선택 구단 · 오늘']);
  assert.deepEqual(menu(JSON.stringify({active:1,slots}),['danjang-v4-s2']),['2','슬롯 2']);
  assert.equal(menu(JSON.stringify({active:1,slots:{1:{name:'유령'}}})),null);
});
test('legacy migration can choose a slot, unavailable storage still allows New Game',()=>{
  assert.deepEqual(menu(null,['danjang-v4']),[undefined,'저장된 게임']);
  assert.equal(menu(null,['danjang-v4-s0','danjang-v4-s11','danjang-v4-s1:partial']),null);
  assert.equal(menu(new Error('disabled')),null);
});

test('only an exact public roster fragment adds a title action and existing saves stay available',()=>{
  const good='#roster=FO-r1234aabbccdd';
  const result=menu(null,['danjang-v4-s7'],good,(entry,change)=>{
    const button=entry();
    assert.equal(button.dataset.a,'hubOpenLink');
    assert.equal(button.child.textContent,'공유 로스터 보기');
    change(good); assert.equal(entry(),button);
    for(const q of [good+'-',good+'&q=1','#roster=FO-','',good.slice(0,-1)]){
      change(q); assert.equal(entry(),null);
    }
    change(good.toUpperCase());assert.ok(entry());
  });
  assert.deepEqual(result,['7','슬롯 7']);
});
