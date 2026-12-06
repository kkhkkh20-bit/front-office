# 경기 시뮬레이션 사실성 검수

2026-12-06 · `codex/review-simreal-1206` · 원격 `main` `5c7433b19fe357b9bef497f81d1b9deb53ea7687`

첫 시즌 세 시드, 2,150경기에서 71홈런 이상과 70도루 이상은 각각 0건이었다. 개인 최다는 40홈런·41도루였다. 폭투·포일의 3루 주자 득점 차단과 대량 점수차에서의 자동 도루를 실제 경기 로그에서 재현했다.

## 측정 기준

- `tools/check-same-output.cjs`의 시드 RNG, 6번 구단 새 게임, 창단 지명, 감독 고용, 초기 외국인 영입 및 기본 응답 자동 진행을 사용했다. 정규시즌이 열린 뒤 `applyGame`의 원본이 반환한 1군 경기 박스만 집계했다. 경기 결과, 능력치, 일정 및 RNG는 변경하지 않았다.
- 타자 타율은 `H/AB`, 홈런·삼진·볼넷은 `HR/SO/BB ÷ PA`, 도루는 팀 경기당 성공 수 및 `SB/(SB+CS)`, 평균자책점은 `27×ER/OUTS`다. 합계의 분모에는 양 팀 기록을 모두 포함했다. 선수 타율과 평균자책점 분포는 각각 447타석과 144이닝부터 집계했다. 홈런·도루 빈도에는 규정타석 조건을 두지 않았다.
- 실제 2026 정규시즌 720경기에서 타율 .268, 홈런 2.41%/PA, 삼진 19.48%/PA, 볼넷 9.38%/PA, 도루 0.628개/팀경기, 성공률 74.53%, 평균자책점 4.66이었다. 2023~2026 리그 타율은 .262~.277, 평균자책점은 4.14~4.91이었다. [공식 타석·홈런](https://koreabaseball.com/Record/Team/Hitter/Basic1.aspx), [공식 도루·볼넷·삼진](https://koreabaseball.com/Record/Team/Hitter/BasicOld.aspx), [공식 연도별 구단 성적](https://www.koreabaseball.com/Record/History/Team/Record.aspx)
- 현실 단일 시즌 최다는 56홈런과 84도루다. 70도루 자체는 실재한 범위이며 발생 빈도와 상위권의 분포를 봐야 한다. 2025년 홈런·도루 1위는 각각 50개·49개, 2026년 1위는 45개·55개였다. [공식 역대 기록](https://www.koreabaseball.com/MediaNews/Notice/View.aspx?bdSe=8445), [2025 시즌 결산](https://www.koreabaseball.com/MediaNews/Notice/View.aspx?bdSe=11708), [2025 도루왕 기록](https://www.koreabaseball.com/record/player/hitterdetail/Basic.aspx?playerId=62415), [2026 리더보드](https://www.koreabaseball.com/Record/Ranking/Top5.aspx)

## 리그 평균과 분포

시드 11·22의 집계는 개막일 첫 5경기 직후부터 시작해 715경기씩, 구단당 143경기를 포함한다. 시드 33은 개막 경기 전에 기록기를 설치했다.

| 표본 | 경기 | 타율 | HR/PA | SO/PA | BB/PA | 도루/팀경기 | 도루 성공률 | ERA | 득점/팀경기 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 실제 2026 | 720 | .268 | 2.41% | 19.48% | 9.38% | 0.628 | 74.53% | 4.66 | 5.07 |
| 시드 11 | 715 | .267 | 2.78% | 19.95% | 8.76% | 0.734 | 75.79% | 4.47 | 4.77 |
| 시드 22 | 715 | .275 | 2.43% | 19.28% | 8.84% | 0.600 | 73.15% | 4.62 | 4.97 |
| 시드 33 | 720 | .269 | 2.57% | 20.07% | 8.77% | 0.587 | 73.48% | 4.43 | 4.71 |

리그 타율과 평균자책점은 실제 2023~2026 범위 안이었다. 실제 2026보다 세 시드의 홈런율이 0.02~0.37%p 높았고 볼넷률은 0.53~0.61%p 낮았다. 도루는 시드에 따라 실제보다 0.041개 적거나 0.106개 많았다. 시드 합산 팀별 범위는 타율 .247~.295, HR/PA 1.82~3.12%, SO/PA 18.13~22.13%, BB/PA 7.60~10.34%, 도루 0.308~1.049개/팀경기, ERA 3.45~5.18이었다. 실제 2026 팀별 타율은 .244~.286, ERA는 3.86~5.30이었다. [2026 공식 구단 성적](https://www.koreabaseball.com/Record/History/Team/Record.aspx)

| 시드 | 출전 타자 / 규정 타자 / 규정 투수 | 타율 10·50·90백분위 / 최고 | 홈런 중앙 / 90백분위 / 최고 | 도루 중앙 / 90백분위 / 최고 | ERA 최저 / 중앙 / 90백분위 |
| --- | ---: | --- | --- | --- | --- |
| 11 | 173 / 65 / 24 | .241 / .272 / .305 / .379 | 18 / 30 / 40 | 12 / 27 / 41 | 2.69 / 3.87 / 4.70 |
| 22 | 176 / 75 / 20 | .252 / .281 / .313 / .343 | 14 / 24 / 39 | 8 / 21 / 29 | 1.43 / 3.70 / 4.49 |
| 33 | 172 / 72 / 18 | .238 / .278 / .308 / .352 | 15 / 28 / 38 | 8 / 24 / 34 | 2.35 / 3.65 / 5.14 |

백분위는 정렬 후 `round((n-1)×분위수)` 위치의 값이다. 규정 이닝 투수 62명 중 한 명이 1점대였다. 시드 22 라파엘 토레스(`#634`)가 176이닝 28자책으로 1.43을 기록했다. 실제 2025년 폰세의 1.89는 2010년 이후 첫 규정이닝 1점대였다. 이 표본에서 낮은 ERA의 빈도나 원인은 확정할 수 없다. [폰세 공식 시즌 기록](https://koreabaseball.com/Record/Retire/Pitcher.aspx?playerId=55730), [규정이닝 1점대 비교](https://www.koreabaseball.com/MediaNews/News/KboPhoto/View.aspx?bdSe=515420)

출전 타자 521명·시즌 기준 50홈런, 57홈런, 71홈런, 60도루, 70도루, 85도루 도달은 모두 0건이었다. 50–50, 60–60, 70–70도 0건이었다. 11번 시드 정형근(`#338`)이 566타석 40홈런, 크리스 모리스(`#646`)가 664타석 41도루·9실패를 기록했다. 이 관측 빈도의 범위는 기본 시작·첫 시즌 세 시드까지다. 장기 저장, 커스텀 로스터, 최대 반발계수 시대의 자연 발생 빈도는 미측정이다.

## 극단 기록의 생성 경로

- **홈런.** `src/engine/league/02_records.js:2,8–10,33–35`의 파워 지수 `1.6`과 투수 피홈런 억제를 `src/engine/matches/06_game.js:2–3,106–112,164–168`에서 상대 확률로 결합한다. 이 확률에 구장·공인구·타구 물리 배수를 곱한다. 구장 지수는 `src/engine/finance/37_stadium.js:41–47`, 공인구 상한 `1.18`은 `src/engine/league/88_league_rules.js:13–14`에 있다. 엔진 함수 직접 호출에서 타자 `id=911`, 투수 `id=912`, 타자 파워 99, 투수 구위·제구 40, 기세 0일 때 중립 구장·공인구의 홈런 구간은 8.24%였다. 기본 구장 중 가장 높은 타석 방향 배수 `1.17984`와 공인구 `1.18`을 함께 적용하면 11.47%다. 650타석 전체가 동일 대결이라고 가정한 기대값은 53.56개에서 74.57개로 뛴다. 홈런성 타구 포획 판정, 실제 원정 비율, 상대 투수·컨디션 변화는 이 단순 기대값에 포함되지 않는다.
- **홈런 실경기 스트레스 재현.** 시드 22 시즌 집계 직후 시험용 상태에서 강진성(`#174`)을 좌타, 파워·주력 99, 컨택·선구안 75로 두고 매 경기 1번으로 냈다. 홈 2번 구장(`×1.17984`), 원정 0번 투수 전원 구위·제구 40, 공인구 `×1.18`로 `simGame`을 144회 호출하면 **679타석 98홈런, 36도루, 0도루실패**가 나온다. 상대 전력·구장과 출전 기회가 한 방향으로 고정된 재현이다. 순위표와 부상·시즌 누적 피로는 반영하지 않았다. 이 조건에서 71홈런이 가능한 경로를 구장·상대·공인구 배수가 함께 만든다는 점을 확인했다.
- **도루.** `src/engine/matches/06_game.js:12,284–287` 및 `src/engine/players/48_sim_traits.js:53–54`. 한 차례 출루 후 다음 타석들에서 2루가 빌 때마다 다시 시도할 수 있고, 2루에 닿은 뒤에는 3루 도루 기회도 생긴다. 주력 99, 스몰볼 50, 중립 포수·투수 기준 0~1아웃 때 한 번의 2루 도루 시도율은 28.44%, 3루는 17.57%다. 성공률 상한은 둘 다 92%다. 시즌 누계는 앞 타순의 높은 타석 수, 출루, 빈 베이스 기회 및 약한 상대 배터리가 겹칠 때 크게 늘 수 있다.
- **도루 실경기 스트레스 재현.** 시드 `1206070`의 경량 생성 세계에서 홈 0번의 이경훈(`#41`)을 1번, 파워 20·주력/컨택/선구안 99로 두었다. 원정 1번 투수는 구위·제구 40으로 고정했다. 기본 공인구에서 스몰볼 50·상대 포수 어깨 55는 144경기 **737타석 101도루·8실패**였다. 같은 시드에서 스몰볼 100·포수 어깨 20으로 함께 바꾸면 **738타석 153도루·13실패**가 나왔다. 0~1아웃 때 한 기회의 2루 도루 시도율은 28.44%에서 56.11%, 3루는 17.57%에서 34.66%가 된다. 도루를 많이 만들려면 순수 주력 외에 같은 주자가 주루 기회를 반복해서 갖도록 높은 출루율과 타석 수가 필요하다. 양쪽 모두 `simGame`의 경기 결과를 사용했고 경기 사이 성장·피로 누적·로스터 변화는 적용하지 않았다.

## 재현된 오류

### P2 · 3루에 주자가 있으면 폭투·포일 판정이 막힌다

`src/engine/matches/06_game.js:269–270,279–280`. 폭투와 포일 양쪽 가드가 `!base[2]`를 요구하고, 진루 목록도 최대 3루까지만 담는다. 만루나 3루 주자 단독 상황에서는 제구·블로킹에 관계없이 이 경로의 발생 확률이 0%다. 3루 주자의 폭투·포일 득점과 그로 인한 실점·자책점 및 승패 변동이 빠진다. 실제 경기에서는 만루 폭투만으로 역전 득점이 발생한다. [2026년 5월 19일 실제 사례](https://www.koreabaseball.com/MediaNews/News/KboPhoto/View.aspx?bdSe=531236)

시드 22·33의 1,435경기에서 플레이별 기록상 직전 상태에 3루 주자가 남아 있던 타석 13,748개가 있었다. 폭투 960회·포일 122회 중 3루 주자가 이미 있던 경우는 0회였다. 표본은 아래 재현 코드에서 일반 타석 줄의 `r[5]`, 주루 줄의 `r[4]`, 폭투·포일 태그 `r[5]`로 확인할 수 있다. 봉쇄된 경로의 리그 평균자책점 영향량은 따로 측정하지 않았다.

### P3 · 정규시즌 자동 도루가 9회 대량 점수차에서도 같은 확률로 작동한다

`src/engine/matches/06_game.js:284–287`. 시도율에 주력, 아웃 수, 감독 성향, 포수 어깨가 들어가지만 이닝과 점수차는 쓰지 않는다. 자동 경기에서 9회 이후에도 대량 점수차를 반영한 시도 억제나 수비 무관심 판정이 없으며, 성공하면 개인 도루에 더해진다. 실제 경기에서 수비가 주자를 견제하지 않고 내준 진루는 무관심 도루로 처리되는 사례가 있다. [2025년 5월 5일 실제 사례](https://www.koreabaseball.com/MediaNews/News/KboPhoto/View.aspx?bdSe=484549)

시드 22의 2026-04-11 홈 1번·원정 6번 경기에서 이정훈(`#154`)이 9회말 1–19로 뒤진 상태에서 도루에 성공했다. 같은 시드 2026-04-03 홈 0번·원정 2번 경기에서는 저스틴 헤이스(`#648`)가 9회초 8–2로 앞선 상태에서 도루에 성공했다. 시드 22·33의 1,435경기에서 9회 이후 5점 이상 차이로 뒤진 공격의 도루 시도는 43회, 앞선 공격의 시도는 18회였다. 점수차는 직전 타석의 스코어를 사용했고 견제사, 폭투, 포일 등 별도 태그를 제외했다.

## 확인 범위

- 기존 `docs/claude/REVIEW-*.md` 10건을 대조했다. 이도류 타격 누락 등 기보고 항목을 검수 결과에서 제외하고 경기 박스에서 직접 합산했다.
- `node tools/check-static.js` 통과. `정적 점검: 문제 없음 (최상위 선언 12249개)`.
- `node tools/check-foreign-market-baseline-1124.cjs` 통과. `PASS full newGame state and main RNG match main16c369cd`, 주 난수 1,511,372회, 다음 값 `0.6247502127662301`.
- `ONLY="도루 실패로 잡은 아웃"` 규칙 1개 통과.
- `ONLY="담장이 가깝고 낮은 구장"` 규칙 1개 통과.

## 재현 코드

`bash build.sh --engine-out dist/engine.js`로 엔진을 만든 뒤 아래 코드를 저장하고 저장소 루트에서 `node simreal.cjs 11`, `node simreal.cjs 22`, `node simreal.cjs 33`을 한 번에 하나씩 실행한다. 결과는 `dist/simreal-<시드>.json`에 기록된다. 시드 22의 `stress` 필드는 정규시즌 표본에서 제외한다.

<details>
<summary>Node.js 실행 코드</summary>

```js
const fs = require('node:fs');
const runner = fs.readFileSync('tools/check-same-output.cjs', 'utf8').split('const RUNNER=String.raw`')[1].split('`;')[0];
const engine = fs.readFileSync('dist/engine.js', 'utf8');
const instrumentation = String.raw`
const teams = new Map(), bats = new Map(), arms = new Map();
const add = (map, id, source, keys, context) => {
  if (!map.has(id)) map.set(id, {...context});
  const row = map.get(id);
  for (const key of keys) row[key] = (row[key] || 0) + (source[key] || 0);
};
const bk = ['pa','ab','h','hr','bb','so','sb','cs','r'];
const pk = ['outs','er'];
const originalApply = applyGame;
let games = 0;
const tactics = {lateDown:0, lateUp:0, examples:[], wp:0, pb:0, thirdBeforeWpPb:0, thirdPA:0};
const snapshot = () => ({seed:SEED,games,day:dstr(G.day),teams:[...teams.values()],bats:[...bats.values()],arms:[...arms.values()],tactics});
applyGame = function(day,h,a,g,ps) {
  const result = originalApply.apply(this,arguments);
  if (ps || !RAIN_GI || period() !== 'season') return result;
  games++;
  let lastAway = 0, lastHome = 0, bases = [], half = -1;
  for (const r of g.pbp) {
    if (r[0] !== half) { half=r[0]; bases=[]; }
    if (typeof r[1] === 'number' && typeof r[7] === 'number' && typeof r[8] === 'number') {
      if (bases[2]) tactics.thirdPA++;
      lastAway = r[7]; lastHome = r[8];
      bases = r[5];
    }
    if (r[1] === 'SB' && (r[5] === 'WP' || r[5] === 'PB')) {
      tactics[r[5].toLowerCase()]++;
      if (bases[2]) tactics.thirdBeforeWpPb++;
    }
    if ((r[1] === 'CS' || r[1] === 'SB') && r[5] == null && r[0] >= 16 && Math.abs(lastAway-lastHome) >= 5) {
      const lead = r[0] % 2 ? lastHome-lastAway : lastAway-lastHome;
      tactics[lead<0?'lateDown':'lateUp']++;
      if (tactics.examples.length < 8) tactics.examples.push({day:dstr(day),h,a,tag:r[1],id:r[2],name:G.players[r[2]]?.name,half:r[0],lead,score:[lastAway,lastHome]});
    }
    if ((r[1] === 'CS' || r[1] === 'SB') && Array.isArray(r[4])) bases=r[4];
  }
  for (const s of [g.S.h,g.S.a]) {
    add(teams,s.tid,{games:1},['games'],{id:s.tid});
    for (const [id,x] of s.box) {
      const p = G.players[id];
      if (s.pitchers.includes(id)) {
        add(teams,s.tid,x,pk,{id:s.tid});
        add(arms,id,x,pk,{id,name:p?.name});
      } else {
        add(teams,s.tid,x,bk,{id:s.tid});
        add(bats,id,x,bk,{id,name:p?.name,ratings:p?.r ? {...p.r} : null});
      }
    }
  }
  if (games % 120 === 0) {
    console.error('progress',SEED,games,dstr(day));
    WRITE('dist/simreal-partial-'+SEED+'.json',JSON.stringify(snapshot()));
  }
  return result;
};
if (SEED === 33) runTo('opening',()=>period()==='season'&&G.day>=G.cal.open,400);
runTo('regular end',()=>period()==='post'||G.day>G.cal.end,400);
const natural = snapshot();
WRITE('dist/simreal-'+SEED+'.json',JSON.stringify(natural));
if (SEED === 22) {
  const home = G.teams.map(t=>t.id).sort((a,b)=>parkHRM(b,'L')-parkHRM(a,'L'))[0];
  const away = G.teams.find(t=>t.id!==home).id;
  const start = G.day+8;
  const target = gameSide(home,start,false).order.find(p=>!p.isP);
  if (!target) throw new Error('Missing stress-test hitter');
  Object.assign(target.r,{pow:99,spd:99,con:75,eye:75});
  target.bt='좌';
  for (const p of playersOf(away)) if (p.isP) Object.assign(p.r,{stf:40,ctl:40});
  lgrInit().y[G.year]={...lgRuleNow(),ball:1.18};
  const result={home,away,id:target.id,name:target.name,park:parkHRM(home,'L'),games:0};
  for (let i=0;i<144;i++) {
    const day=start+i, h=gameSide(home,day,false), a=gameSide(away,day,false);
    let index=h.order.findIndex(p=>p.id===target.id);
    if (index<0) {
      index=h.order.findIndex(p=>h.posOf[p.id]==='DH');
      const replaced=h.order[index];
      h.order[index]=target;
      h.bench=h.bench.filter(p=>p.id!==target.id);
      delete h.posOf[replaced.id];
      h.posOf[target.id]='DH';
      h.box.delete(replaced.id);
      h.box.set(target.id,bz());
    }
    h.order.unshift(...h.order.splice(index,1));
    h.start=h.order.map((p,o)=>({id:p.id,n:p.name,o,pos:h.posOf[p.id]}));
    const game=simGame(day,home,away,false,{sides:{h,a},pitchRecords:false});
    const b=game.S.h.box.get(target.id);
    for (const key of bk) result[key]=(result[key]||0)+(b[key]||0);
    result.games++;
  }
  natural.stress=result;
}
return natural;`;
const seed = Number(process.argv[2] || 11);
const setup = runner.split(seed === 33 ? "runTo('opening'" : "runTo('open+40'")[0];
const result = new Function('SEED','HASH','WRITE',engine+'\n'+setup+'\n'+instrumentation)(seed,()=>0,fs.writeFileSync);
fs.writeFileSync('dist/simreal-'+seed+'.json',JSON.stringify(result));
console.log('done',seed,result.games,result.day);
```

</details>

도루 통제 시험은 아래 코드를 별도 파일로 저장해 `node simreal-steal.cjs neutral`, `node simreal-steal.cjs edge`를 순서대로 실행한다.

<details>
<summary>도루 통제 시험 코드</summary>

```js
const fs = require('node:fs');
const engine = fs.readFileSync('dist/engine.js','utf8');
const onlySetup = fs.readFileSync('tools/check-same-output.cjs','utf8')
  .split('const RUNNER=String.raw`')[1].split('const snap=')[0];
const body = String.raw`
DEMO.on=false;
buildWorld({lite:true});
G.day=G.cal.open;
const home=0, away=1;
const target=gameSide(home,G.day,false).order[0];
Object.assign(target.r,{pow:20,spd:99,con:99,eye:99});
for(const p of playersOf(away)) if(p.isP) Object.assign(p.r,{stf:40,ctl:40});
mgrOf(home).small=EDGE ? 100 : 50;
const t={seed:SEED,edge:EDGE,id:target.id,name:target.name,games:0,pa:0,h:0,hr:0,bb:0,sb:0,cs:0};
for(let i=0;i<144;i++){
  const day=G.cal.open+i;
  const h=gameSide(home,day,false), a=gameSide(away,day,false);
  a.cArm=EDGE ? 20 : 55;
  let index=h.order.findIndex(p=>p.id===target.id);
  if(index<0){
    index=h.order.findIndex(p=>h.posOf[p.id]==='DH');
    const replaced=h.order[index];
    h.order[index]=target;
    h.bench=h.bench.filter(p=>p.id!==target.id);
    delete h.posOf[replaced.id];
    h.posOf[target.id]='DH';
    h.box.delete(replaced.id);
    h.box.set(target.id,bz());
  }
  h.order.unshift(...h.order.splice(index,1));
  h.start=h.order.map((p,o)=>({id:p.id,n:p.name,o,pos:h.posOf[p.id]}));
  const game=simGame(day,home,away,false,{sides:{h,a},pitchRecords:false});
  const b=game.S.h.box.get(target.id);
  for(const k of ['pa','h','hr','bb','sb','cs']) t[k]+=b[k]||0;
  t.games++;
}
return t;`;
console.log(JSON.stringify(new Function('SEED','EDGE',engine+'\n'+onlySetup+'\n'+body)(1206070,process.argv[2]==='edge')));
```

</details>
