const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),engine=require('./build.cjs').build({root,write:false}).engine,ui=fs.readFileSync(path.join(root,'src/ui/career/64b_legacy.js'),'utf8');
// old→new: lgClubView now links the career thresholds from a help button.
const menu=fs.readFileSync(path.join(root,'src/ui/shell/03_menu.js'),'utf8');
const start=menu.indexOf('function hiI('),end=menu.indexOf('function tipRest(',start);
assert.ok(start>=0&&end>start,'help renderer');
const help=menu.slice(start,end);
new Function('assert','A','UI','esc','csec','badge',engine+'\n'+help+'\n'+ui+`
{
DEMO.on=false;newGame(6);myCInit();G.gmP={name:'검수 단장',age:55,y0:G.year};G.gmSince=G.year;const base=JSON.stringify(G),reset=()=>{G=JSON.parse(base);worldReset();};
const finals=()=>{G.day=dnum(G.year,10,31);const U=G.user,ids=[U,...G.teams.map(t=>t.id).filter(t=>t!==U)];G.ps={done:true,finDay:G.day,seeds:ids.slice(0,5),order:ids.map(tid=>({tid})),champ:U,runner:ids[1],res:{wc:[ids[3],ids[4]],spo:[ids[2],ids[3]],po:[ids[1],ids[2]],ks:[U,ids[1]]},days:[]};for(const [i,tid]of ids.entries()){G.sea.rec[tid]={w:90-i*3,l:54+i*3,t:0};team(tid).trust=90;team(tid).cash=100000;}return U;};
// #1: real settlement, with/without rendering; read-only queries must not create a cache.
const results=[];for(const view of [false,true]){reset();const U=finals();G.gmJoin={y:G.year,tid:U,w:50,l:40};const before=JSON.stringify(G);if(view){const card=lgClubView();assert.match(card,/구단이 공로를 기리는 방법/);assert.match(card,/data-tip="한 구단에서/);assert.equal(JSON.stringify(G),before,'레거시 조회는 세이브를 쓰지 않음');}settlement();const r=G.gmRec.L.find(x=>x.u&&x.k===legMeK()&&x.t===U&&x.y1===G.year);assert.ok(r);assert.equal(r.w,40);assert.equal(r.l,14);results.push([r.w,r.l,r.c]);}assert.deepEqual(results[0],results[1]);console.log('#1 readonly 화면과 실제 결산의 부임 후 승패 일치 통과');
// #2: the completed champion's outgoing AI GM keeps the season, incoming player gets none.
reset();const old=G.user;const U=finals(),target=G.ps.runner;G.ps.champ=target;const former={...team(target).gm};assert.ok(former.id);switchTeam(target);settlement();const r=G.gmRec.L.find(x=>x.k===former.id&&x.t===target&&x.y1===G.year);assert.ok(r);assert.equal(r.c,1);assert.equal(r.w,87);assert.equal(r.l,57);assert.ok(!G.gmRec.L.some(x=>x.u&&x.t===target&&x.y1===G.year));console.log('#2 시즌 종료 후 이직해도 전임 성적·우승 귀속 통과');
// #3~6: offers belong to a person and team; exactly 15 seasons, corporate teams only.
reset();const tid=G.user;G.gmRec={y:G.year,L:[{k:legMeK(),n:legMeName(),t:tid,y0:G.year-14,y1:G.year,s:15,w:900,l:500,c:2,u:1}]};team(tid).trust=90;team(tid).indie=true;assert.equal(legOwnerOffer(),null);team(tid).indie=false;assert.ok(legOwnerOffer());assert.equal(G.gmLeg.pres.s,15);assert.match(lgClubView(),/15시즌 이상/);const offer=JSON.stringify(G.gmLeg.pres);const pTid=G.user;G.user=G.teams.find(t=>t.id!==G.user).id;assert.match(legPresAns(true),/이전 구단/);assert.equal(JSON.stringify(G.gmLeg.pres),offer);G.user=pTid;assert.equal(gmSucceed({name:'후임 단장',age:42,bg:'corp'}),'');assert.match(legPresAns(true),/전임 단장/);assert.equal(JSON.stringify(G.gmLeg.pres),offer);console.log('#3~6 제안 구단·인물 귀속, 독립구단 제외, 15시즌 기준 통과');
// #7~8: leaving closes a stint even when returning in the same season.
reset();const a=G.user,b=G.teams.find(t=>t.id!==a).id;G.day=G.cal.open+40;G.gmRec={y:G.year-1,L:[{k:legMeK(),n:legMeName(),t:a,y0:G.year-14,y1:G.year-1,s:14,w:800,l:500,c:2,u:1}]};myCEnd('이직');switchTeam(b);myCEnd('이직');G.day+=31;switchTeam(a);const owners=legOwners();G.last={y:G.year,order:G.teams.map(t=>({tid:t.id,w:80,l:64})),ps:{champ:a}};team(a).trust=90;legSeason(owners);const rows=G.gmRec.L.filter(x=>x.u&&x.t===a);assert.equal(rows.length,2);assert.equal(rows[1].s,1);assert.equal(legCur(rows[0]),false);assert.equal(legCur(rows[1]),true);assert.ok(!G.gmLeg?.pres);console.log('#7~8 같은 해 복귀도 별도 임기, 과거 임기는 재임 중 아님 통과');
// #9: displayed top list is deduplicated but the rank counts every valid rolling window.
reset();G.history=[];for(let y=2000;y<=2006;y++)G.history.push({y,champ:0,order:G.teams.map(t=>({tid:t.id,w:t.id===0?100:70,l:t.id===0?44:74}))});G.myC.seas=Array.from({length:5},(_,i)=>({y:2000+i,tid:1,w:90,l:54,ch:0}));const W=legWins5();assert.equal(W.me.rk,4,'우승한 겹치는 3개 구간을 순위에서 모두 셈');console.log('#9 5년 순위는 겹치는 구간 포함 통과');
// #10: archive and actual drop path preserve a franchise star without awards.
reset();const p=domestic(G.user)[0];p.draft={y:G.year-5,tid:G.user,rd:3,no:22};p.fr={tid:G.user};p.aw=[];p.hist=[{...ZB,y:G.year,lvl:'1군',t:G.user,g:50,pa:180,ab:160,h:40}];if(p.isP)p.hist=[{...ZP,y:G.year,lvl:'1군',t:G.user,g:20,outs:180,er:20,h:45,bb:18,so:50}];archPlayer(p);assert.equal(G.arch[p.id].fr.tid,G.user);delete G.players[p.id];assert.ok(lgStars().some(x=>x.id===p.id));console.log('#10 은퇴·보관 프랜차이즈 스타 집계 통과');
// Additional: succession after the final preserves the outgoing player's championship.
reset();const endTid=finals(),oldK=legMeK();myCInit();assert.equal(gmSucceed({name:'승계 단장',age:42,bg:'corp'}),'');settlement();assert.ok(G.gmRec.L.some(x=>x.k===oldK&&x.t===endTid&&x.c===1));assert.ok(!G.gmRec.L.some(x=>x.k===legMeK()&&x.t===endTid));console.log('추가: 결산 전 세대교체도 전임 우승 귀속 통과');
// #11: even 260 protected lineage rows respect the advertised 240-row limit.
reset();const D={y:G.year,L:Array.from({length:260},(_,i)=>({k:'u'+i,n:'단장'+i,t:0,y0:1900+i,y1:1900+i,s:1,w:70,l:74,c:0,u:1}))};legTrim(D);assert.equal(D.L.length,LEG_MAX);console.log('#11 계보만 260행이어도 240행 상한 통과');
// Permanent archive must remain visible in the actual legacy timeline after recent-feed pruning.
reset();G.myC.seas=[{y:G.year,tid:G.user,w:80,l:64,ch:0}];chron('star','영구스타보존검사',null,G.user);chron('gm','영구공로자보존검사',null,G.user);const ai=G.teams.find(t=>t.id!==G.user).id;chron('gm','AI공로자혼입금지',null,ai);for(let i=0;i<1000;i++)chron('coach','AI일상'+i,null,ai);assert.ok(!G.chron.some(c=>c.t==='영구스타보존검사'));const timeline=lgTimeline();assert.match(timeline,/영구스타보존검사/);assert.match(timeline,/영구공로자보존검사/);assert.doesNotMatch(timeline,/AI공로자혼입금지/);console.log('추가: 최근소식 정리 후에도 실제 단장 연표의 스타·공로자 보존, AI 제외 통과');
console.log('레거시 독립 감사: 11개 제보 재현 회귀 통과');
}
`)(assert,{}, {},x=>String(x??''),(h,b)=>h+b,()=>'<badge>');
