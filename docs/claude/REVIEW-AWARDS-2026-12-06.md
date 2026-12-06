# 포스트시즌·시상·기록 엔진 검수 — 2026-12-06

기준은 `git fetch origin main` 직후의 `5c7433b19fe357b9bef497f81d1b9deb53ea7687`이다. 새로 재현한 오류는 6건이며 모두 P2다. 기존 리뷰 #38의 포스트시즌 이도류 누계 혼합, #44의 보관 원본 유실, #47의 팀·리그 합계 누락, #51의 타격 타이틀 후보 누락은 제외했다.

## 1. 신인왕이 이도류의 전년도 타석과 당해 타석을 빠뜨린다 — P2

- 위치 — `src/engine/media/22_club_history.js:203-204,231-232`, `src/engine/media/93_award_race.js:18-19`.
- 엔진 재현 — 국내 이도류 ID 242를 입단 2년 차로 두고, 전년 투구 90아웃(30이닝), 타격 61타석, 올해 투구 300아웃과 타격 400타석을 넣어 `seasonAwards(2026)`을 실행한다. 이전 60타석 상한을 넘었는데 신인왕 ID가 242다. 같은 선수의 전년 타석을 60으로 내리고 올해 투구 기록만 지우면, 올해 500타석이 있어도 신인왕 후보와 수상자가 모두 비어 있다.
- 영향 — 이전 타석이 자격 심사에서 누락되고, 올해 지명타자로만 출전한 자격 충족 선수는 심사에서 빠진다. 두 사례 모두 주 포지션 이력만 읽는 경로에서 발생한다.

## 2. 이도류의 지명타자 골든글러브 후보가 누락된다 — P2

- 위치 — `src/engine/media/22_club_history.js:218,233-239`.
- 엔진 재현 — 팀 144경기, ID 242의 지명타자 400타석(40홈런), 투구 100이닝을 넣고 `seasonAwards(2026)`을 호출한다. 엔진의 지명타자 기준은 297타석이다. 투수 부문에서 ID 242가 288표를 받고, 지명타자 후보와 수상자는 비어 있다.
- 영향 — 타격 성적이 지명타자 부문 표결에 전달되지 않는다. 같은 이력에서 정규시즌 MVP의 후보 기록에는 40홈런이 들어간다.

## 3. 기록이 보관된 이도류는 같은 시즌 MVP 후보에서 사라진다 — P2

- 위치 — `src/engine/media/22_club_history.js:214-220,228-230`, `src/engine/players/44_free_agents.js:16-21`.
- 엔진 재현 — ID 242의 당해 주 포지션 투구 기록은 비워 두고 지명타자 500타석·40홈런을 입력한다. 현역에서 `seasonAwards(2026)`을 실행하면 ID 242가 125표로 MVP다. `archPlayer(p)`로 보관하고 현역 맵에서 같은 ID를 삭제한 다음 다시 실행하면 MVP 후보와 수상자가 비어 있다.
- 영향 — 시상 후보 산정 전에 선수 기록이 보관되면 타격 500타석이 보관본에 남아 있어도 MVP 자격을 잃는다. `awMvpPool`의 두 번째 역할 탐색이 현역만 돌고, 보관 후보 수집은 당해 주 이력 행을 요구한다.

## 4. 이도류의 시즌 홈런 신기록이 갱신되지 않는다 — P2

- 위치 — `src/engine/players/34_feats.js:69-84`.
- 엔진 재현 — 이전 시즌 최고 홈런을 39로 두고 ID 242의 당해 지명타자 기록에 40홈런을 넣는다. `featSeason(2026)` 이후 `G.sbest.hr.v`는 39이고 `srec`과 `hr40` 이벤트는 모두 0건이다.
- 영향 — 시즌 신기록과 40홈런 달성 기록이 빠진다. 별도 타격 타이틀 순위표에 관한 기존 #51과 달리 시즌 결산에서 저장하는 `G.sbest`와 `G.feats`가 재현 대상이다.

## 5. 이도류의 프로 통산 첫 100홈런이 집계되지 않는다 — P2

- 위치 — `src/engine/media/23_notes_odds.js:115-121,127`, `src/engine/players/47_two_way.js:24-30`, `src/engine/matches/06_game.js:403-404`.
- 엔진 재현 — 직전 세 시즌 타격 이력에 33홈런씩 총 99홈런을 둔다. 통산 캐시가 없는 상태에서 `storyGame`에 주 포지션 투구 경기 결과를 먼저 전달하고, 다음 호출에는 `twView(p)`와 1홈런 타격 결과를 전달한다. 투구 호출에서 홈런 캐시가 0으로 생기고, 타격 호출 뒤 캐시는 1이다. 기대값 100과 달성 이벤트 1건에 대해 실제값은 1과 0건이다.
- 영향 — 실제 타격 기록이 남아도 양쪽 역할이 통산 캐시를 공유하기 때문에 해당 시점의 이정표를 놓친다.

## 6. 이도류의 타격 WAR가 명예의 전당·영구결번 심사에서 빠진다 — P2

- 위치 — `src/engine/media/22_club_history.js:3-6,29-30,298-300,306-315`.
- 엔진 재현 — ID 242에게 같은 구단에서 10시즌씩 투구·타격 기록을 주고 등번호 77번, 수상 0회로 `retireRecord(p)`를 실행한다. 같은 WAR 함수로 계산한 투구 WAR는 16.6968, 타격 WAR는 46.0000, 합계는 62.6968이다. 은퇴 기록의 정확 WAR는 16.6968이다. 명예의 전당 기준 WAR 38과 영구결번 기준 10시즌·WAR 60을 합산 경력이 충족하지만, `hofList()`에서 ID가 빠지고 `canRetNo`가 설정되지 않는다.
- 영향 — 프로 통산과 구단별 공헌을 보는 두 은퇴 심사에서 같은 타격 경력이 누락된다. 두 역할의 연도가 같으므로 합산 경력도 10시즌이다.

## 포스트시즌 및 검증

- 시드 112424로 새 게임을 한 번 열고 144경기분 순위표를 설정한 뒤 `seasonEnd()`, `psDay()`로 실제 포스트시즌 16경기를 진행했다. 구단 ID와 시드 순서가 일치하는 이 사례에서 4위가 와일드카드 1승 뒤 진출하고, 준플레이오프에서 3위를 3–1로 이겼다. 2위가 플레이오프를 3–2, 1위가 한국시리즈를 4–2로 이겼다. 네 라운드 대진·진출·우승 확정에 새 오류는 재현되지 않았다.
- `node tools/check-static.js` 통과. 최상위 선언 12,249개.
- `node tools/check-foreign-market-baseline-1124.cjs` 통과. `PASS full newGame state and main RNG match`, 난수 1,511,372회, 다음 값 0.6247502127662301.
- `ONLY="PS원자정상"`은 기준 경기·주 난수 고정값 비교에서 실패했다(`tools/check-logic.js:1779`). 기대값은 시드 949003·4–3·24명·난수 상태 -1646369480이고 실제값은 시드 949002·5–4·26명·난수 상태 1384926476이었다. 앞선 박스·우승·양 팀 수치 검증은 통과했다. 위 대진 재현과 별개인 기준 테스트 실패이며 원인은 확인하지 못했다.
- 규칙 필터 통과 — `12-05h 이도류 MVP` 1/1, `C1205-01` 1/1, `시즌 최고 타율은 원값` 1/1, `12-01 외국인 명예의 전당` 1/1, `12-06r 외국인 구단 지정 영구결번` 4/4.
- 대진은 경기 엔진을 그대로 실행했다. 나머지는 같은 세계에서 선수 기록·날짜·보관 상태를 설정하고 실제 엔진 함수에 직접 전달했다. 자연 은퇴·일반 시즌 전체·다중 시드·브라우저 시상 연출은 검증하지 않았다.

## 재현 스크립트

저장소 루트에서 엔진을 빌드한 뒤 아래 코드를 별도 `.cjs`로 저장해 Node로 실행한다. 같은 프로세스에서 대진을 먼저 진행한 후 나머지 사례를 순차 실행한다.

```js
const fs = require('node:fs');
new Function(fs.readFileSync('dist/engine.js','utf8')+String.raw`
let value=112424;
FO_RNG=()=>{value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
DEMO.on=false;newGame(6);
const y=G.year, log=(k,v)=>console.log(k,JSON.stringify(v));
G.day=dnum(y,10,15); G.noRain=true;
G.teams.forEach((t,i)=>G.sea.rec[t.id]={w:88-i*4,l:56+i*4,t:0});
seasonEnd();
const seeds=G.ps.seeds.slice(), pairs=[];
for(let i=0;i<24&&!G.ps.done;i++){
 const s=G.ps.cur; if(!s.gi)pairs.push([s.round,s.hi,s.lo]); G.day=s.days[s.gi]; psDay(G.day);
}
log('bracket',{seeds,pairs,res:G.ps.res,done:G.ps.done,champ:G.ps.champ,played:Object.fromEntries(Object.entries(G.ps.days).map(([k,v])=>[k,v.d.length]))});
const p=Object.values(G.players).find(p=>p.team===G.user&&p.isP);
const tid=p.team;
const pit=(yy,outs)=>({...ZP,y:yy,t:tid,lvl:'1군',outs,g:Math.ceil(outs/18),so:Math.round(outs*.28),er:Math.round(outs/12),w:Math.floor(outs/40),h:Math.round(outs*.22),bb:Math.round(outs*.07),bf:Math.round(outs*1.35)});
const bat=(yy,pa,hr=0,hits=Math.floor(pa*.3))=>({...ZB,y:yy,t:tid,lvl:'1군',pos:'DH',pa,ab:Math.floor(pa*.9),g:Math.ceil(pa/4),h:hits,hr,rbi:hr*2,bb:Math.floor(pa*.1),pp:{DH:pa}});
const alt=(hist)=>({m:'two',r:{con:60,pow:60,eye:60,spd:50,def:50,vit:60},pot:60,pos:'DH',hist,v:{}});
p.hist=[pit(y-1,90),pit(y,300)]; p.tw=alt([bat(y-1,61),bat(y,400,40,125)]);
p.draft={y:y-2}; p.foreign=null; p.ovsExp=false; G.abroad=[];
G.players={[p.id]:p}; G.arch={};
let A=seasonAwards(y);
log('rookie ineligible',{id:p.id,pastPA:p.tw.hist[0].pa,pastOuts:p.hist[0].outs,rookie:A.roy?.id});
log('golden glove',{dhPA:400,threshold:297,dh:A.gg.DH??null,p:A.gg.P??null,mvp:A.mvp,candidate:A.cand.mvp[0]});
p.hist=[pit(y-1,90)]; p.tw=alt([bat(y-1,60),bat(y,500,40,125)]);
A=seasonAwards(y);
log('rookie eligible',{priorPA:60,priorOuts:90,pa:500,rookie:A.roy??null,mvp:A.mvp});
archPlayer(p); const saved=p; delete G.players[p.id];
const archivedA=seasonAwards(y); log('archived MVP',{savedBatPA:G.arch[p.id]?.tw?.rows?.find(h=>h.y===y)?.pa,live:A.mvp?.id,archived:archivedA.mvp?.id??null,archiveKeys:Object.keys(G.arch[p.id]||{})});
G.players[p.id]=saved; G.arch={};
G.feats=[]; G.sbest={hr:{v:39,name:'Previous',y:y-1}};
featSeason(y);
log('season record',{currentHR:40,best:G.sbest.hr,recordEvents:G.feats.filter(f=>f.k==='srec'||f.k==='hr40')});
p.hist=[pit(y,300)];p.tw=alt([bat(y-3,450,33,130),bat(y-2,450,33,130),bat(y-1,450,33,130),bat(y,399,0,125)]);delete p.cum;delete p.fl;delete p.sct;
storyGame(p,{outs:18,h:4,so:4},G.day,1,{});
storyGame(twView(p),{pa:4,ab:4,h:1,hr:1},G.day,1,{});
log('milestone',{entered:99,gameHR:1,cachedHR:p.cum.hr,events:G.feats.filter(f=>f.k==='mile')});
p.hist=Array.from({length:10},(_,i)=>pit(y-i,150));
p.tw=alt(Array.from({length:10},(_,i)=>bat(y-i,550,45,180)));
p.aw=[];p.svc=10;p.noT=tid;p.no=77;G.awards={};
const main=careerOf(p).war,other=careerOf(twFlat(p)).war, noMain=retNoStats(p,tid),noOther=retNoStats(twFlat(p),tid);
const r=retireRecord(p);
log('retirement',{main,other,noMain,noOther,rule:retNoRule(),hofThreshold:38,combined:main+other,recordWAR:r.warExact,hof:hofList().some(z=>z.pid===p.id),retNo:!!r.canRetNo});
`)();
```
