const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

function fixture(){
  const read=rel=>fs.readFileSync(path.join(__dirname,'../../src/ui',rel),'utf8');
  const trade=read('market/14_trade_center.js'),confirm=read('actions/41_guard_boot.js');
  const G={mailSeq:0,mail:[]},UI={},toasts=[];
  const mail=(from,subj,body,options={})=>{
    const m={id:'m'+(++G.mailSeq),from,subj,body,...options};
    G.mail.unshift(m);
    return m;
  };
  const code=trade.slice(trade.indexOf('function stampToInbox('),trade.indexOf('function stampView('))+
    confirm.slice(confirm.indexOf('function cfmBundle('),confirm.indexOf('/* Phone back button'));
  const api=vm.runInNewContext(code+'\n;({stampToInbox,cfmBundle})',{G,UI,mail,toast:t=>toasts.push(t)});
  return {G,UI,toasts,mail,...api};
}
test('trade confirmation keeps the full press report in one approval receipt',()=>{
  const {G,UI,toasts,stampToInbox,cfmBundle}=fixture();
  UI.stamp={title:'삼각 트레이드 성사',msg:'삼각 트레이드 성사: 두 구단이 수락했습니다.',grade:'B',fans:[{nick:'팬',t:'<b>환영</b>'}]};
  stampToInbox();stampToInbox();
  assert.equal(UI.stamp,null);
  assert.equal(G.mail.length,1);
  const bundle=cfmBundle(0);
  assert.equal(bundle.n,1);
  assert.equal(G.mail.length,0);
  assert.match(bundle.txt,/삼각 트레이드 성사: 두 구단이 수락했습니다\./);
  assert.match(bundle.txt,/언론 평점 B/);
  assert.match(bundle.txt,/팬 게시판 반응\n· 팬: 환영/);
  assert.deepEqual(toasts,['삼각 트레이드 성사 · 두 구단이 수락했습니다.']);
});
test('ordinary approval summaries stay short, with interviews and important notices kept separate',()=>{
  const {G,UI,toasts,mail,stampToInbox,cfmBundle}=fixture();
  const old=mail('홍보팀','기존','이전 안내');
  const pending=mail('홍보팀','[인터뷰 요청] 거래','질문');
  const important=mail('운영팀','중요','알림',{imp:true});
  mail('홍보팀','기록','첫 줄\n두 번째 줄',{kind:'기록'});
  UI.stamp={title:'지명',msg:'첫 번째 지명'};stampToInbox();
  const bundle=cfmBundle(1);
  assert.equal(bundle.n,3);
  assert.match(bundle.txt,/홍보팀: 첫 줄/);
  assert.doesNotMatch(bundle.txt,/두 번째 줄|이전 안내/);
  assert.deepEqual(G.mail,[important,pending,old]);
  assert.deepEqual(toasts,['지명 · 첫 번째 지명']);
});
