/* Independent record checks. Fixtures are explicit; only the game separation case simulates games. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');let seed=31;const random=Math.random;
Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
try{
const engine=require('./build.cjs').build({root,write:false}).engine;
const helpers=fs.readFileSync(path.join(root,'src/ui/league/04_league_helpers.js'),'utf8');
new Function('assert',engine+'\nfunction wOf(h,p){return warPub(h,p);}\n'+helpers+`
DEMO.on=false;newGame(6);fdStart();fdAdvance(false);let n=0;while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);hireMgr(G.mmarket[0].id,3);for(const t of G.teams)depth(t.id);
const base=JSON.stringify(G),reset=()=>{G=JSON.parse(base);worldReset();_tsC=null;_prC=null;};
let checks=0,failed=0;const test=(name,fn)=>{checks++;try{reset();fn();console.log('PASS '+name);}catch(e){failed++;console.error('FAIL '+name+': '+e.message);}};
const fixture=(isP=false)=>{const p=Object.values(G.players).find(p=>!!p.isP===isP&&p.team!=null&&!p.prospect);return JSON.parse(JSON.stringify(p));};
const bat=(y,t,pa,h,hr)=>({...bz(),y,t,lvl:'1군',pos:'SS',g:Math.ceil(pa/4),pa,ab:pa-10,h,hr,bb:10,rbi:hr*2,pp:{SS:pa}});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
test('같은 해 A→B→A 구단 기록·통산 합계',()=>{const p=fixture(),y=G.year;p.hist=[];addTo(lineFor(p,y,0,'1군'),bat(y,0,80,25,4));addTo(lineFor(p,y,1,'1군'),bat(y,1,120,40,8));addTo(lineFor(p,y,0,'1군'),bat(y,0,50,15,3));p.team=1;G.players[p.id]=p;const a=seasonTotalT(p,y,'1군',0),b=seasonTotalT(p,y,'1군',1),all=seasonTotal(p,y,'1군');assert.equal(a.pa,130);assert.equal(a.h,40);assert.equal(a.hr,7);assert.equal(b.pa,120);assert.equal(all.pa,250);assert.equal(all.t,0);const c=careerOf(p);assert.equal(c.seasons.size,1);assert.equal(c.byTeam[0].ys.size,1);near(c.war,warOf(all,p));near(c.war,c.byTeam[0].war+c.byTeam[1].war);assert.equal(teamTenure(p,0).n,1);});
test('선수 현재 소속으로 전 구단 기여를 덮어쓰지 않음',()=>{const p=fixture(),y=G.year;p.hist=[bat(y,0,400,120,20),bat(y,1,200,60,10),{...bat(y,0,99,99,99),lvl:'퓨처스'}];p.team=1;G.players={[p.id]:p};let a=playerRowsT(y,0,true);assert.equal(a.length,1);assert.equal(a[0].h.hr,20);assert.equal(a[0].p.team,1);assert.equal(careerOf(p).hr,30);assert.equal(careerBoard()[0].hr,30);});
test('은퇴 아카이브·복원·다팀 WAR·시상 시즌 소속 보존',()=>{const p=fixture(),y=G.year;p.hist=[bat(y,0,400,120,20),bat(y,1,200,60,10)];p.team=1;p.aw=[y+' MVP'];G.players={[p.id]:p};const c=careerOf(p),before=playerRowsT(y,0,true)[0];archPlayer(p);delete G.players[p.id];_prC=null;const a=G.arch[p.id],q=archP(a);assert.equal(a.rows.length,2);assert.equal(a.aw[0],p.aw[0]);assert.equal(seasonTotalT(q,y,'1군',0).hr,20);near(careerOf(q).war,c.war);near(careerOf(q).byTeam[0].war,c.byTeam[0].war);near(playerRowsT(y,0,true)[0].w,before.w);const board=careerBoard().filter(x=>x.id===p.id);assert.equal(board.length,1);assert.equal(board[0].hr,30);near(board[0].war,c.war);assert.equal(awTeamOf(q,seasonTotal(q,y,'1군')),0);G=JSON.parse(JSON.stringify(G));worldReset();near(careerOf(archP(G.arch[p.id])).war,c.war);});
test('은퇴 기록과 선수 보관본 중복 합산 금지',()=>{const p=fixture();p.hist=[bat(G.year,0,300,90,20)];G.players={[p.id]:p};archPlayer(p);const sumHR=()=>sum(y1Rows(G.year).filter(x=>!x.isP).map(x=>x.h.hr||0));assert.equal(sumHR(),20);assert.equal(careerBoard().filter(x=>x.id===p.id).length,1);delete G.players[p.id];assert.equal(sumHR(),20);});
test('구단 통계 연도·은퇴 후 보존·현재연도 경기수 혼입 금지',()=>{const p=fixture(),y=G.year;p.hist=[bat(y,0,300,100,20),bat(y,1,100,30,5)];G.players={[p.id]:p};G.sea.tl=G.teams.map(()=>[]);G.sea.tl[0]=[[1,5,2,1,1,G.day],[-1,1,4,0,1,G.day+1],[0,2,2,1,1,G.day+2]];tsArchive(y);assert.equal(G.tsArch[y][0].b.hr,20);assert.equal(G.tsArch[y][0].g,3);archPlayer(p);delete G.players[p.id];G.year++;G.sea.y=G.year;G.sea.rec[0]={w:99,l:1,t:0};assert.equal(tgp(0,y),3);assert.equal(teamStats(y)[0].g,3);assert.equal(teamStats(y)[0].hr,20);});
test('정규 실전 1경기 vs PS 실전 1경기 통계 분리',()=>{G.day=G.cal.open;for(const t of G.teams)setEntry(t.id);const a=0,b=1;let g=simGame(G.day,a,b,{});applyGame(G.day,a,b,g,false);const rec=JSON.stringify(G.sea.rec),hist=JSON.stringify(Object.values(G.players).map(p=>[p.id,p.hist])),tl=JSON.stringify(G.sea.tl);const total=G.sea.rec[a].w+G.sea.rec[a].l+G.sea.rec[a].t;assert.equal(total,1);assert.equal(G.sea.rec[a].w,G.sea.rec[b].l);assert.equal(G.sea.rec[a].l,G.sea.rec[b].w);assert.equal(G.sea.rec[a].t,G.sea.rec[b].t);G.day++;g=simGame(G.day,a,b,{});applyGame(G.day,a,b,g,true);assert.equal(JSON.stringify(G.sea.rec),rec);assert.equal(JSON.stringify(Object.values(G.players).map(p=>[p.id,p.hist])),hist);assert.equal(JSON.stringify(G.sea.tl),tl);});
test('저장 복원·이직 후 특정 구단 조회 불변',()=>{const p=fixture(),y=G.year;p.hist=[bat(y,0,400,120,20),bat(y,1,200,60,10)];p.team=1;G.players[p.id]=p;const query=()=>JSON.stringify({c:careerOf(p).byTeam[0].war,h:seasonTotalT(p,y,'1군',0),rows:playerRowsT(y,0,true).map(x=>({id:x.p.id,h:x.h,w:x.w})).sort((a,b)=>a.id-b.id)});const before=query();switchTeam(0);_prC=null;assert.equal(query(),before);G=JSON.parse(JSON.stringify(G));worldReset();_prC=null;assert.equal(JSON.stringify(playerRowsT(y,0,true).map(x=>({id:x.p.id,h:x.h,w:x.w})).sort((a,b)=>a.id-b.id)),JSON.stringify(JSON.parse(before).rows));});
test('순위 표기 연도는 보관 시즌, 개막 전 새 연도는 별도',()=>{
  const y=G.year,order=G.teams.map((t,i)=>({tid:t.id,w:80-i,l:60+i,t:4}));
  G.history=[{y:y-1,order,champ:0,runner:1}];G.day=G.cal.open-30;
  // Old → new: unplayed pre-season and a played opening day have different sources.
  for(const t of G.teams)G.sea.rec[t.id]={w:0,l:0,t:0};
  const result=standOrder();
  assert.equal(result.y,y-1);assert.equal(result.live,false);assert.equal(result.order[0].w,80);assert.equal(preSeasonY(),y);
  for(const t of G.teams)G.sea.rec[t.id]={w:99,l:1,t:0};
  const played=standOrder();
  assert.equal(played.y,y);assert.equal(played.live,true);assert.equal(played.order[0].w,99);
  assert.equal(G.history[0].order[0].w,80);
});
test('개막일 첫 경기 직후에는 지난해 순위 대신 새 승패 표시',()=>{
  G.day=G.cal.open;G.history=[{y:G.year-1,order:G.teams.map(t=>({tid:t.id,w:80,l:60,t:4}))}];
  G.sea.rec[0]={w:1,l:0,t:0};G.sea.rec[1]={w:0,l:1,t:0};
  const result=standOrder();
  assert.equal(result.live,true);assert.equal(result.y,G.year);
  assert.equal(result.order.find(o=>o.tid===0).w,1);assert.equal(result.order.find(o=>o.tid===1).l,1);
});
test('무타석 주루·아웃 없는 실점도 은퇴 보관과 팀 합계 유지',()=>{const b=fixture(),p=fixture(true),y=G.year;b.hist=[{...bz(),y,t:0,lvl:'1군',g:1,pa:0,r:1,sb:1}];p.hist=[{...pz(),y,t:0,lvl:'1군',g:1,outs:0,bf:4,er:3,h:3}];G.players={[b.id]:b,[p.id]:p};archPlayer(b);archPlayer(p);G.players={};assert.ok(G.arch[b.id]);assert.ok(G.arch[p.id]);const rows=playerRowsT(y,0,true);assert.equal(rows.length,2);assert.equal(rows.find(x=>x.p.id===p.id).r.era,null);assert.equal(rows.find(x=>x.p.id===b.id).h.sb,1);tsArchive(y);assert.equal(G.tsArch[y][0].p.er,3);assert.equal(G.tsArch[y][0].b.r,1);});
test('시상 후보 스냅숏·은퇴 후 수상 이력·저장 보존',()=>{const p=fixture(),y=G.year;p.hist=[bat(y,0,500,180,45),bat(y,1,100,35,10)];p.team=1;p.aw=[];G.players={[p.id]:p};G.arch={};G.day=KD(11,24);for(const t of G.teams)G.sea.rec[t.id]={w:72,l:72,t:0};const A=seasonAwards(y);assert.equal(A.mvp.id,p.id);assert.equal(A.mvp.t,1,'시상 표기 소속은 수상 당시 현 소속 구단');const snapshot=JSON.stringify(A.mvp);dropP(p.id);G=JSON.parse(JSON.stringify(G));worldReset();awardCeremony('mvp');assert.equal(JSON.stringify(G.awards[y].mvp),JSON.stringify({...JSON.parse(snapshot),t:0}),'은퇴한 수상자는 발표 때 그해 성적 구단(타석이 많은 0번 구단)으로 남고 나머지 스냅숏은 그대로'); /* 853f4aab(검수 #621): 발표 때 현재 소속을 다시 확인하고, 무소속·은퇴자는 그해 성적 구단을 쓴다 */assert.ok(G.arch[p.id].aw.includes(y+' MVP'));assert.equal(G.awards[y].pend.mvp,false);});
test('AI 은퇴선수 901명 이상의 개인 기록 영속 보존',()=>{G.arch={};G.archRest={};G.orgT={};G.legends=[];G.hof=[];G.abroad=[];G.trades=[];const p=fixture();for(let i=0;i<901;i++){const q={...p,id:800000+i,name:'보관선수'+i,team:0,aw:[],hist:[bat(G.year-1,0,4,0,0)]};archPlayer(q);}assert.equal(Object.keys(G.arch).length,901,'AI 선수 개인기록이 900명 한도로 사라짐');assert.ok(G.arch[800000]);});
// Old → new: WAR is computed from the historical league table, not p.pw.
// 600 PA at .3875/.4125/.5125 wOBA yield 5/6/10 WAR. Keep the original
// thresholds, including exactly 59 WAR (nine 6s and a 5).
const retFixture=(tid,n,war)=>{
  const p=fixture();p.id=910000+tid;p.team=tid;p.hist=[];p.pw={};p.svc=n;p.age=42;p.no=77;p.noT=tid;p.aw=[];
  const lines={5:[181,18,38,51],6:[201,18,27,53],10:[205,43,36,86]};
  for(let i=0;i<n;i++){
    const y=G.year-n+i,value=war===59?(i===0?5:6):war/n,[hits,hr,d,bb]=lines[value];
    const h={...bat(y,tid,600,hits,hr),ab:600-bb,bb,d};
    const table={v:2,rpw:12,woba:.3125,scale:1.25,sbValue:.25,csCost:.5,stealMean:0,pos:{}};
    G.lg[y]={...G.lg[y],war:table};
    p.hist.push(h);p.pw[warKey(h)]=0;
    assert.equal(warOf(h,p),value);
  }
  G.players[p.id]=p;return p;
};
test('영결 공통 기본 기준·AI와 유저 실제 WAR60/10시즌·우승 미필수',()=>{G.fd=null;G.cfg={...G.cfg,retWar:60};G.history=[];G.champEvents={};G.ps=null;assert.deepEqual(retNoRule(),{war:60,seasons:10});let p=retFixture(0,10,60);assert.deepEqual(retNoStats(p,0),{kwar:60,ovs:0,war:60,ys:10,years:Array.from({length:10},(_,i)=>G.year-10+i)});retireRecord(p);assert.equal(retNosOf(0).find(r=>r.pid===p.id).ys,10);assert.deepEqual(retNosOf(0).find(r=>r.pid===p.id).champYears,[]);p=retFixture(G.user,10,60);const rec=retireRecord(p);assert.equal(rec.canRetNo,true);assert.deepEqual(rec.retNoBasis,{war:60,ys:10});assert.equal(retNosOf(G.user).some(r=>r.pid===p.id),false,'유저 구단 최종 지정은 수동 유지');});
test('영결 설정 WAR40/8시즌을 유저와 AI에 같은 기준 적용',()=>{G.fd=null;G.cfg={...G.cfg,retWar:40};G.history=[];G.champEvents={};G.ps=null;assert.deepEqual(retNoRule(),{war:40,seasons:8});let p=retFixture(0,8,40);retireRecord(p);const r=retNosOf(0).find(r=>r.pid===p.id);assert.ok(r);assert.deepEqual(r.rule,{war:40,seasons:8});p=retFixture(G.user,8,40);assert.equal(retireRecord(p).canRetNo,true);});
test('영결 심사에서 누락 연차 추정 WAR를 AI와 유저 모두 배제',()=>{G.fd=null;G.cfg={...G.cfg,retWar:60};for(const tid of [0,G.user]){const p=retFixture(tid,10,59);p.svc=30;p.pot=80;const rec=retireRecord(p);assert.ok(rec.est&&rec.war>60);near(retNoStats(p,tid).war,59);if(tid===G.user)assert.notEqual(rec.canRetNo,true);else assert.equal(retNosOf(tid).some(r=>r.pid===p.id),false);}});
test('영결 심사에서 창단 이전·타 구단·퓨처스 기록 제외',()=>{G.cfg={...G.cfg,retWar:60};G.fd={done:true};G.startY=G.year-5;const p=retFixture(0,10,100);const other=bat(G.year-1,1,400,120,20),futures={...bat(G.year-1,0,400,120,20),lvl:'퓨처스'};p.hist.push(other,futures);p.pw[warKey(other)]=90;p.pw[warKey(futures)]=90;assert.deepEqual(retNoStats(p,0),{kwar:50,ovs:0,war:50,ys:5,years:Array.from({length:5},(_,i)=>G.year-5+i)});retireRecord(p);assert.equal(retNosOf(0).some(r=>r.pid===p.id),false);});
test('[리뷰5 WAR] 보관 이도류 기록에 투수·타자별 로스터 덮어쓰기',()=>{
  const y=G.year, pid=990001;
  const pitch=(t,war)=>({y,t,g:20,gs:20,outs:330,bf:440,er:40,war});
  const hit=(t,war)=>({...bat(y,t,400,120,30),war});
  const impP={...pitch(0,0),src:'import',lvl:'1군',outs:201};
  const impB={...hit(0,0),src:'import',pa:301};
  for(const mainPitch of [true,false]){
    const Pitch=[pitch(0,4),pitch(1,2)], Bat=[hit(0,3),hit(1,1)];
    const p={id:pid,name:'보관 이도류',isP:mainPitch,pos:mainPitch?'선발':'DH',age:40,
      rows:mainPitch?Pitch:Bat,tw:{isP:!mainPitch,rows:mainPitch?Bat:Pitch}};
    const rows=(tid=null)=> (tid==null?playerRows(y,true):playerRowsT(y,tid,true)).filter(x=>x.p.id===pid);
    const archive=()=>{G.arch={[pid]:p}; _prC=null;};
    const both=(a,n,w)=>{assert.equal(a.length,n); assert.ok(a.every(x=>x.w===w));};
    archive(); both(rows(),2,10); both(rows(0),2,7); both(rows(1),2,3);
    p.preStats=[mainPitch?impP:impB]; archive();
    both(rows(),2,mainPitch?4:6); both(rows(0),2,mainPitch?3:4); both(rows(1),1,mainPitch?1:2);
    const r=rows().find(x=>x.p.isP===mainPitch);
    assert.equal(mainPitch?r.h.outs:r.h.pa,mainPitch?201:301);
    delete p.preStats; p.tw.preStats=[mainPitch?impB:impP]; archive();
    both(rows(),2,mainPitch?6:4); both(rows(0),2,mainPitch?4:3); both(rows(1),1,mainPitch?2:1);
    p.preStats=[mainPitch?impP:impB]; archive();
    both(rows(),2,0); both(rows(0),2,0); both(rows(1),0,0);
  }
  const q=fixture(true); q.hist=[{...pitch(0,4),lvl:'1군'},impP];
  q.tw={hist:[hit(0,3),impB],pos:'DH'};
  archPlayer(q);
  assert.deepEqual(G.arch[q.id].tw.preStats,[impB]);
  assert.equal(G.arch[q.id].tw.rows.length,1);
});
console.log(checks+' club record checks, '+failed+' failed');if(failed)throw new Error(failed+' club record checks failed');
`)(assert);
}finally{Math.random=random;}
