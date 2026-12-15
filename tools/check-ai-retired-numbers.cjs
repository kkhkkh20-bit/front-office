const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..');
const engine=process.env.AI_RETIRED_ENGINE?fs.readFileSync(process.env.AI_RETIRED_ENGINE,'utf8'):require('./build.cjs').build({root,write:false}).engine;
const ui=['src/ui/career/08_ob_feats_abroad.js','src/ui/career/49_person_cards.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
new Function('assert',engine+'\n'+ui+String.raw`
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}function avImg(){return '';}function csec(l,b){return l+b;}
DEMO.on=false;newGame(6);const initial=JSON.stringify(G),checks=[];
function reset(){G=JSON.parse(initial);G.retNos=[];G.orgT={};G.history=[];G.champEvents={};G.ob=[];G.legends=[];G.chron=[];G.wire=[];G.ps=null;G.startY=G.year-20;G.unemp=null;}
// old→new: archived rows and the season's league table determine WAR.
// The small legacy cache deliberately disagrees. Keep both sides of 60 and
// the nine-season control independently reproducible from the box scores.
function league(y){
  G.lg[y]={...G.lg[y],war:{v:2,rpw:12,woba:.3125,scale:1.25,sbValue:.25,csCost:.5,stealMean:0,pos:{},fipRaw:4.2}};
}
function fixture(tid,war=60,n=10){
  const p=playersOf(tid).find(p=>!p.isP&&!p.foreign);
  p.hist=[];p.pw={};p.age=40;p.svc=n;p.no=42;p.noT=tid;
  const lines={5.9:[185,19,41,62],6:[185,28,29,55],7:[185,23,39,80],8:[186,36,42,76]};
  for(let i=0;i<n;i++){
    const v=war===59.9?(i===0?5.9:6):war===70?(i===0?6:8):war===75?(i<5?7:8):6;
    const [hits,hr,d,bb]=lines[v],y=G.year-n+i;
    const h={...bz(),y,lvl:'1군',t:tid,pos:p.pos,g:144,pa:600,ab:600-bb,h:hits,d,hr,bb};
    league(y);p.hist.push(h);p.pw[warKey(h)]=0;
    assert.ok(Math.abs(warOf(h,p)-v)<1e-9,'recorded season WAR '+v);
  }
  const T=retNoStats(p,tid);
  assert.equal(T.ys,n);
  assert.ok(Math.abs(T.war-war)<1e-9,'career line '+T.war+' vs '+war);
  return p;
}
function pass(label,run){reset();run();checks.push(label);}
const ai=0; // Team zero is an AI team when the user starts at team six.
pass('공통 기준 실제 WAR 60·10시즌 자동 지정·우승 참고 이력 / 저장필드 / 여론·평판 불변',()=>{const p=fixture(ai),y=p.hist[3].y;G.history=[{y,champ:ai}];G.orgT[ai]={med:{prev:3},custom:'preserve'};const fan=G.pr.fan,press=G.pr.press,rep=G.rep;const rec=retireRecord(p),r=retNosOf(ai)[0];assert.equal(retNosOf(ai).length,1);assert.equal(r.no,42);assert.equal(r.tid,ai);assert.equal(r.pid,p.id);assert.equal(r.y,G.year);assert.equal(r.war,60);assert.equal(r.ys,10);assert.deepEqual(r.champYears,[y]);assert.equal(G.orgT[ai].custom,'preserve');assert.equal(G.orgT[ai].med.prev,3);assert.equal(G.pr.fan,fan);assert.equal(G.pr.press,press);assert.equal(G.rep,rep);assert.ok(G.wire.some(w=>w.tid===ai&&w.ref===p.id));assert.ok(G.chron.some(c=>c.tid===ai&&c.ref===p.id&&c.gm===0));const ob=obFromPlayer(p,rec);assert.ok(ob);assert.equal(r.ob,ob.id);assert.ok(ob.retNo);retireRecord(p);assert.equal(retNosOf(ai).length,1,'반복 심사는 결번 중복 없음');});
pass('60 미만 WAR와 추정 보정은 자동 심사 불가',()=>{const p=fixture(ai,59.9);p.svc=30;p.pot=80;G.history=[{y:p.hist[0].y,champ:ai}];const r=retireRecord(p);assert.ok(r.est&&r.war>60);assert.equal(retNosOf(ai).length,0);});
pass('9시즌·빈 1군 연도는 공통 10시즌 조건 미달',()=>{const p=fixture(ai,70,9);p.hist.push({y:G.year-10,lvl:'1군',t:ai,pa:0});G.history=[{y:p.hist[0].y,champ:ai}];retireRecord(p);assert.equal(retNosOf(ai).length,0);});
pass('우승 미필수·타구단/재임 밖/귀속 불명 우승은 참고 이력에서 제외',()=>{const p=fixture(ai);G.history=[{y:p.hist[0].y,champ:1},{y:G.year-12,champ:ai}];G.champEvents={old:{y:p.hist[0].y}};retireRecord(p);assert.equal(retNosOf(ai).length,1);assert.deepEqual(retNosOf(ai)[0].champYears,[]);});
pass('명시적 우승 이벤트와 당해 포스트시즌 우승은 참고 이력 보존',()=>{let p=fixture(ai);G.champEvents={fixture:{tid:ai,y:p.hist[0].y}};retireRecord(p);assert.equal(retNosOf(ai).length,1);reset();p=fixture(ai);const h=p.hist.pop();delete p.pw[warKey(h)];h.y=G.year;p.hist.push(h);G.warFz=G.year;league(h.y);p.pw[warKey(h)]=0;assert.equal(warOf(h,p),6);G.ps={champ:ai,done:true,finDay:G.day};retireRecord(p);assert.equal(retNosOf(ai).length,1);});
pass('동일 번호 충돌은 소유자 유지, 현재 번호 사용자는 회수',()=>{const p=fixture(ai);G.history=[{y:p.hist[0].y,champ:ai}];const q=playersOf(ai).find(q=>q!==p);q.no=42;q.noT=ai;G.orgT[ai]={retNos:[{name:'기존 결번',no:42,pid:'other',y:G.year-1}]};retireRecord(p);assert.equal(retNosOf(ai).length,1);assert.equal(retNosOf(ai)[0].pid,'other');reset();const r=fixture(ai);G.history=[{y:r.hist[0].y,champ:ai}];const holder=playersOf(ai).find(q=>q!==r);holder.no=42;holder.noT=ai;retireRecord(r);assert.notEqual(holder.no,42);assert.equal(holder.noT,ai);assert.notEqual(setPlayerNo(holder.id,42),'');});
pass('현재 사용자 구단은 기존 수동 지정 유지',()=>{const p=fixture(G.user,75,10);G.history=[{y:p.hist[0].y,champ:G.user}];const rec=retireRecord(p);assert.equal(G.retNos.length,0);assert.equal(rec.canRetNo,true);assert.equal(rec.retNo,undefined);assert.ok(retNoCands().some(x=>x.r.pid===p.id));assert.match(retireNumber('p'+p.id),/지정했습니다/);assert.equal(G.retNos.length,1);});
pass('이직 전 구단 자동 지정과 취임/복귀 후 목록 복원',()=>{const old=G.user;switchTeam(ai);switchTeam(old);const p=fixture(ai);G.history=[{y:p.hist[0].y,champ:ai}];retireRecord(p);assert.equal(retNosOf(ai).length,1);switchTeam(ai);assert.equal(G.retNos[0].pid,p.id);switchTeam(old);assert.equal(retNosOf(ai)[0].pid,p.id);});
pass('명시된 옛 구단 번호는 인정, 귀속 없는 번호는 추정 제외',()=>{let p=fixture(ai);G.history=[{y:p.hist[0].y,champ:ai}];p.team=1;p.noT=1;p.no=7;retireRecord(p);assert.equal(retNosOf(ai).length,0);p.noBy={[ai]:42};retireRecord(p);assert.equal(retNosOf(ai)[0].no,42);});
pass('무적 은퇴 실제 경로와 해외복귀 후 은퇴 공통 경로',()=>{const p=fixture(ai);G.history=[{y:p.hist[0].y,champ:ai}];p.team=null;p.freeSince=G.year-2;freeYear();assert.equal(retNosOf(ai)[0].pid,p.id);assert.ok(retNosOf(ai)[0].ob);reset();const q=fixture(ai);G.history=[{y:q.hist[0].y,champ:ai}];q.team=null;q.retFrom=ai;q.ovsExp=3;retireOut(q,'해외 복귀 후 은퇴');assert.equal(retNosOf(ai)[0].pid,q.id);assert.ok(G.arch[q.id]);});
pass('야인일 때 전 구단도 AI 심사·전용 목록 동기화',()=>{const tid=G.user,p=fixture(tid);G.history=[{y:p.hist[0].y,champ:tid}];G.unemp={since:G.day};retireRecord(p);assert.equal(G.retNos[0].pid,p.id);assert.equal(G.orgT[tid].retNos[0].pid,p.id);});
pass('서로 다른 두 AI 구단은 각자 실제 기여와 번호로 독립 지정',()=>{const p=fixture(ai),base=p.hist.slice(),oldWar={...p.pw};p.hist=[];p.pw={};for(const h of base){const other={...h,t:1,y:h.y-10};league(other.y);p.hist.push(h,other);p.pw[warKey(h)]=oldWar[warKey(h)];p.pw[warKey(other)]=0;assert.equal(warOf(other,p),6);}p.noBy={1:17};G.history=[{y:base[0].y,champ:ai},{y:base[0].y-10,champ:1}];retireRecord(p);assert.equal(retNosOf(ai)[0].no,42);assert.equal(retNosOf(1)[0].no,17);});
pass('투수의 실제 성적 WAR도 동일하게 심사',()=>{const p=playersOf(ai).find(p=>p.isP&&!p.foreign);p.hist=[];p.no=0;p.noT=ai;p.svc=10;for(let i=0;i<10;i++){const y=G.year-10+i;league(y);p.hist.push({y,lvl:'1군',t:ai,outs:600,er:10,w:20,g:30,gs:30,hr:15,bb:45,so:200});}assert.ok(careerOf(p).war>=60);G.history=[{y:p.hist[0].y,champ:ai}];retireRecord(p);assert.equal(retNosOf(ai)[0].pid,p.id);assert.equal(retNosOf(ai)[0].no,0);});
pass('전 구단 7번 결번·마지막 구단 55번: 배지/OB목록/인물카드 및 아들 요청 정합성',()=>{const p=fixture(ai);G.history=[{y:p.hist[0].y,champ:ai}];p.noBy={[ai]:7};p.team=1;p.noT=1;p.no=55;const rec=retireRecord(p),ob=obFromPlayer(p,rec);assert.equal(ob.no,55);assert.match(obRetNoText(ob),new RegExp(tshort(ai)+' 7번 영구결번'));assert.doesNotMatch(obTag(ob.id),/55번 영구결번/);assert.match(personGone('ob',ob.id,'ob:'+ob.id).info,/7번 영구결번/);assert.doesNotMatch(personGone('ob',ob.id,'ob:'+ob.id).info,/55번 영구결번/);switchTeam(ai);const view=obView();assert.match(view,/7번 영구결번/);assert.doesNotMatch(view,/55번 영구결번/);const son=playersOf(ai).find(q=>q.id!==p.id);for(const q of playersOf(ai))if(q.no===55){q.no=1;q.noT=ai;}son.father=ob.id;son.draft={rd:1,no:1,y:G.year};G.evs=[];sonDrafted(son);const e=G.evs.find(e=>e.k==='son2');if(e){assert.equal(e.data.no,55);assert.equal(e.data.rn,false);}assert.equal(sonRetOwn(retNosOf(ai)[0],ob),true);});
pass('복수 구단 결번은 각각 구단과 번호 표기, 옛 단일 결번과 0번 호환',()=>{const o={id:'display-ob',fid:-900,retNo:true,no:55,retNos:[{tid:0,no:7},{tid:1,no:0}]};G.ob.push(o);const text=obRetNoText(o);assert.match(text,new RegExp(tshort(0)+' 7번 영구결번'));assert.match(text,new RegExp(tshort(1)+' 0번 영구결번'));assert.doesNotMatch(text,/55번/);assert.equal(obRetNoText({retNo:true,no:0}),'0번 영구결번');});
console.log(JSON.stringify({passed:checks.length,checks},null,2));
`)(assert);
