/* ===== 리그 수준 표(LEAGUE_LV, 세계 척도 P1 11-18) =====
   해외·외국인 리그의 수준을 한 표에 모은다. 예전에는 두 표였다(외국인 후보 LG_ADJ · 해외 시즌 OVS_ADJ). 값은 하나도 바꾸지 않았다.
   능력은 내부 20~80 하나(국내 기준 절대 척도)이고, 리그 차이는 '기록을 만들 때의 오프셋'으로만 넣는다.
   필드
   - bat·pit: 외국인 후보·상주 후보군(G.ovp)의 지난 리그 기록 오프셋 [타자, 투수]. 예전 LG_ADJ. 양수면 KBO보다 쉬운 리그라 같은 선수도 성적이 좋게 나온다.
   - ovsBat·ovsPit: KBO와 이어진 선수(해외파·KBO를 떠난 외국인)의 해외 시즌 오프셋. 예전 OVS_ADJ. 없으면 bat·pit를 쓴다.
     MLB는 두 값이 다르다(일부러 둘 다 둔다): 후보 기록 [-12,-26]은 콜업·백업 선수의 짧은 MLB 기록이라 투수에 더 가혹하고,
     해외 시즌 [-19,-18]은 KBO 출신 실제 MLB 성적에 맞췄다(국내 능력 62 타자 OPS 약 .73·투수 ERA 약 4.2).
     NPB(1군 계약 리그 이름)는 해외 시즌 값만 있다. 외국인 후보의 일본 1군 기록은 'NPB 1군' 값을 쓴다.
   - env: 리그 환경 편차(기록이 실력에서 얼마나 흔들리는가, 능력 척도). 예전 FENV. 없으면 2.
   - st·sd: 그 리그 주전의 대략 평균과 폭(내부 척도, 감사 문서 6절). 아직 어떤 계산도 읽지 않는다(P2 세계 선수 생성용 자리).
   - lb: 화면에 보여 줄 리그 수준(KBO 기준) [짧은 말, 설명]. 예전 LG_LV. */
const LEAGUE_LV={
  'KBO':{st:52,sd:5},
  'MLB':{bat:-29,pit:-47,wbF:[-12,-26],ovsBat:-35,ovsPit:-37,wb:[-19,-18],env:1,st:73,wbSt:63,sd:5,lb:['우리 리그보다 훨씬 높음','같은 성적이면 훨씬 좋은 선수입니다. 다만 출전이 적어 표본이 작습니다.']},
  'NPB':{ovsBat:-22,ovsPit:-24,wb:[-10,-8],st:65,wbSt:57,sd:5},
  '트리플A':{bat:-18,pit:-23,wbF:[-1,-2],wb:[-1,-2],env:1,st:62,wbSt:52,sd:5,lb:['우리 리그보다 높음','같은 성적이면 우리 리그에서 더 잘합니다. 기록을 가장 믿을 만한 리그라 스카우트가 먼저 찾습니다.']},
  '더블A':{bat:-9,pit:-6,wbF:[7,13],wb:[7,13],env:1.5,st:54,sd:5,lb:['우리 리그와 비슷하거나 조금 높음','같은 성적이면 비슷하거나 조금 나은 선수입니다. 같은 성적이라도 트리플A·MLB 선수보다는 약합니다.']},
  '독립리그':{bat:8,pit:15,env:3,st:42,sd:6,lb:['우리 리그보다 많이 낮음','성적을 크게 깎아서 보세요. 상대 수준이 들쭉날쭉해 기록을 믿기 어렵습니다.']},
  '멕시코리그':{bat:-3,pit:-17,wbF:[8,-4],wb:[8,-4],env:3.5,st:53,wbSt:47,sd:5,lb:['우리 리그와 비슷(극단적 타고투저)','타자 성적은 조금 깎아서 보세요. 투수는 ERA가 높아도 실력이 나쁘지 않을 수 있습니다. 고지대 구장이 많아 기록이 실력과 자주 어긋납니다.']},
  '도미니카 윈터리그':{bat:-7,pit:-7,wbF:[3,5],wb:[3,5],env:3.5,st:55,sd:6,lb:['우리 리그와 비슷하거나 조금 높음','성적을 그대로 믿기보다 표본을 보세요. 짧은 시즌에 구장·상대 차이가 커서 기록이 실력과 자주 어긋납니다.']},
  '베네수엘라 윈터리그':{bat:-7,pit:-7,wbF:[3,5],wb:[3,5],env:3.5,st:55,sd:6,lb:['우리 리그와 비슷하거나 조금 높음','성적을 그대로 믿기보다 표본을 보세요. 짧은 시즌에 구장·상대 차이가 커서 기록이 실력과 자주 어긋납니다.']},
  'NPB 1군':{bat:-21,pit:-29,wbF:[-7,-12],wb:[-7,-12],env:1.5,st:65,wbSt:57,sd:5,lb:['우리 리그보다 꽤 높음','같은 성적이면 더 좋은 선수입니다. 투고타저 리그라 투수 성적은 조금 깎아서 보세요.']},
  'NPB 2군':{bat:-9,pit:-6,wbF:[-1,6],wb:[-1,6],env:2,st:54,sd:5,lb:['우리 리그와 비슷하거나 조금 높음(투고타저)','같은 성적이면 조금 나은 선수입니다. 투고타저라 투수 성적은 타자보다 덜 믿으세요.']},
  '일본 독립리그':{bat:8,pit:14,env:2.5,st:41,sd:5,lb:['우리 리그보다 많이 낮음','성적을 크게 깎아서 보세요.']},
  'CPBL':{bat:2,pit:-5,wbF:[7,2],wb:[7,2],env:2.5,st:49,wbSt:46,sd:5,lb:['우리 리그보다 조금 낮음(타고투저)','타자 성적은 크게 깎아서 보세요. 투수 성적은 리그 타고 탓에 덜 깎아도 됩니다.']},
  'ABL':{bat:9,pit:11,env:3,st:43,sd:6,lb:['우리 리그보다 많이 낮음','성적을 크게 깎아서 보세요.']}
};
/* 표에서 뽑은 보기(같은 배열을 계속 돌려준다: 호출부는 읽기만 한다) */
const _LV_F={}, _LV_O={};
for(const k in LEAGUE_LV){ const L=LEAGUE_LV[k]; if(L.bat!=null)_LV_F[k]=Object.freeze([L.bat,L.pit]); if(L.ovsBat!=null)_LV_O[k]=Object.freeze([L.ovsBat,L.ovsPit]); }
/* 외국인 후보·후보군 기록 오프셋 [타자, 투수]. 표에 없으면 undefined(예전 LG_ADJ[l]과 같다) */
/* owner 11-29 step 3: other leagues raised to keep the ladder under the new AAA (internal: AA 45->54, NPB2 49->54, winter 49->55, CPBL 46->49, LMB 47->53), offsets re-measured with off-cal the same way; wbF/wb/wbSt keep the old values for the start world */
/* owner 11-28 step 2b: AAA internal 62 (display ~70), NPB 65 (~74), both +8~10 like MLB; candidate offsets recalibrated so the same line means the same level (measured: AAA 52/-1,-2 == 62/-18,-23; NPB1 57/-7,-12 == 65/-21,-29; MLB 63/-12,-26 == 73/-29,-47). wbF: old candidate offsets in world build and the first preseason */
const _LV_WF={}; for(const k in LEAGUE_LV)if(LEAGUE_LV[k].wbF)_LV_WF[k]=Object.freeze(LEAGUE_LV[k].wbF.slice());
const lgAdjF=l=>(_LV_WF[l]&&ovsAdjOld()&&_LV_WF[l])||_LV_F[l];
/* 해외 시즌 오프셋: 해외 시즌 값 → 후보 값 → [0,0](예전 ovsAdj와 같다) */
/* owner 11-28: MLB is two levels above KBO. Measured KBO 1.021 OPS -> MLB .851 (real KBO stars drop .20-.25), so the MLB season offset went -19/-18 -> -23/-20. wb: old values while building the new-game world and through the first preseason (start world unchanged) */
const _LV_W={}; for(const k in LEAGUE_LV)if(LEAGUE_LV[k].wb)_LV_W[k]=Object.freeze(LEAGUE_LV[k].wb.slice());
const ovsAdjOld=()=>{ try{ return typeof fImportFutureOn==='function'?!fImportFutureOn():WORLD_BUILD>0; }catch(e){ return WORLD_BUILD>0; } }; /* world build and the first preseason (same gate as the import changes): the new-game world stays identical */
const ovsAdj=l=>(_LV_W[l]&&ovsAdjOld()&&_LV_W[l])||_LV_O[l]||_LV_F[l]||[0,0];
/* owner 11-28 step 2: MLB is two levels above (regular average internal 73 = display 85, was 63). Offsets -35/-37 make internal 73 an average MLB line (OPS .735, ERA 4.2).
   Same start-world gate: world build and the first preseason keep the old level (wbSt) */
const lgSt=k=>{ const L=LEAGUE_LV[k]; if(!L)return null; return L.wbSt!=null&&ovsAdjOld()?L.wbSt:L.st; };
/* 리그 환경 편차(없으면 undefined, 호출부가 ??2) */
const lgEnv=l=>{ const L=LEAGUE_LV[l]; return L?L.env:undefined; };
/* 리그 수준 말(예전 LG_LV 보기) */
const LG_LV={}; for(const k in LEAGUE_LV)if(LEAGUE_LV[k].lb)LG_LV[k]=LEAGUE_LV[k].lb;
const lgLv=l=>(LG_LV[l]||['',''])[0];
/* 20-80(KBO 기준) 표기일 때만: 그 리그 주전 평균을 KBO 기준으로 환산한 말(카드·명단의 리그 맥락 풍선 도움말). st는 대략값이라 '약'을 붙인다 */
const lgKboHint=l=>{ const L=LEAGUE_LV[l]; return L&&L.st!=null&&l!=='KBO'&&dv20()?`KBO 환산: 이 리그 주전 평균 약 ${dvKbo(L.st)}`:''; };
/* ===== Display names for real league trademarks (owner 11-24: the game is a fictional league; no license).
   Internal keys AND engine-generated/stored text never change (lvl 'MLB'/'NPB 1군', a.lg, a.how 'KBO 퇴단', G.wps/G.news/G.wire/story text,
   team names): the world stays byte-identical to main. Renderers show lgName(key);
   stored display text (old saves: news, wire, mail, story, records) goes through lgTxt at render time (lk, and the UI text
   scrub lgScrub in 00_core). The only user-visible 'KBO' allowed is the title-screen disclaimer (LG_DISCLAIMER). Pure, RNG-free. */
const LG_NM={KBO:['리그','리그'],MLB:['미국 프로야구','미국'],AAA:['트리플A','트리플A'],NPB:['일본 프로야구','일본'],'NPB 1군':['일본 1군','일본 1군'],'NPB 2군':['일본 2군','일본 2군'],
  CPBL:['대만 프로야구','대만'],ABL:['호주 리그','호주'],LMB:['멕시코 리그','멕시코'],'멕시코리그':['멕시코 리그','멕시코'],'멕시칸리그':['멕시코 리그','멕시코']};
const LG_DISCLAIMER='가상의 리그를 다룬 게임으로, KBO 및 실제 구단·선수와 관련이 없습니다.';
const LG_TM=/(두산 내규|KIA|키움|삼성): |KBO|MLB|NPB|CPBL|ABL|WBC|메이저리그|메이저리거|멕시칸 ?리그|재팬시리즈|타이완시리즈|센트럴 ?리그|퍼시픽 ?리그|아메리칸 ?리그|내셔널 ?리그|세리에 델 레이|월드시리즈|클라이맥스 ?시리즈|(^|[^A-Za-z0-9_])[AN]L (동부|중부|서부)/;
/* consonant-final names (CPBL, ABL) become vowel-final names: fix the particle that follows */
const _lgPt=nm=>(m,p)=>nm+({을:'를',은:'는',과:'와',이:'가'}[p]||p||'');
/* vowel-final names (재팬시리즈) become consonant-final names (일본 챔피언십) */
const _lgPtC=nm=>(m,p)=>nm+({를:'을',는:'은',와:'과',가:'이',로:'으로'}[p]||p||'');
const _lgW=(s,f)=>new RegExp('(^|[^A-Za-z0-9_])'+s+'(?![A-Za-z0-9_])',f||'g');
/* iOS Safari before 16.4 cannot parse regex lookbehind; a captured prefix (^|[^A-Za-z0-9_]) replaces it and the replacer puts the prefix back (GA4 12-02: iOS first-screen drop) */
const LG_PRE=r=>r instanceof RegExp&&r.source.startsWith('(^|[^A-Za-z0-9_])');
const LG_RX=[
  [/KBO ?리그/g,'리그'],[/KBO (재?퇴단)/g,'국내 리그 $1'],[/KBO 복귀/g,'국내 복귀'],[/KBO (출신|경력|적응|환산|기록|통산|무대|타자|투수|선수|구단|팀|시절|데뷔|최종 순위)/g,'국내 리그 $1'],
  [/KBO (신인 드래프트|골든글러브|올스타|포스트시즌|한국시리즈)/g,'$1'],[/KBO (규정|규약|규칙|기준|제도)/g,'리그 $1'],
  [/KBO (징계|사무국|총재|이사회|상벌위원회|제재금|공개 트라이아웃|트라이아웃)/g,'KPBA $1'],[/KBO판/g,'국내판'],[/KBO식/g,'국내식'],[/KBO에서/g,'국내 리그에서'],[/KBO에/g,'국내 리그에'],
  [_lgW('KBO'),'리그'],
  [/(^|[^A-Za-z0-9_])NPB ?([12])군/g,'일본 $1군'],[/메이저리거/g,'빅리거'],[/메이저리그/g,'미국 프로야구'],
  [_lgW('MLB·NPB'),'미국·일본 프로야구'],[/(^|[^A-Za-z0-9_])MLB 콜업/g,'빅리그 콜업'],[/(^|[^A-Za-z0-9_])MLB 마이너/g,'미국 마이너'],
  [_lgW('MLB'),'미국 프로야구'],[_lgW('NPB'),'일본 프로야구'],
  [_lgW('CPBL(을|은|과|이(?![가-힣]))?'),_lgPt('대만 프로야구')],[_lgW('ABL(을|은|과|이(?![가-힣]))?'),_lgPt('호주 리그')],
  [/멕시칸 ?리그/g,'멕시코 리그'],
  /* competitions and divisions (owner 11-24 follow-up): display only */
  [_lgW('WBC'),'국가대항 야구대회'], /* 한국시리즈 stays (owner 11-24) */
  [/재팬시리즈(?:(를|는|와|가|로)(?![가-힣]))?/g,_lgPtC('일본 챔피언십')],[/타이완시리즈(?:(를|는|와|가|로)(?![가-힣]))?/g,_lgPtC('대만 챔피언십')],
  [/센트럴 ?리그/g,'일본 동부 리그'],[/퍼시픽 ?리그/g,'일본 서부 리그'],[/아메리칸 ?리그/g,'동부 리그'],[/내셔널 ?리그/g,'서부 리그'],
  [/(^|[^A-Za-z0-9_])AL (동|중|서)부/g,'동부 리그 $1지구'],[/(^|[^A-Za-z0-9_])NL (동|중|서)부/g,'서부 리그 $1지구'],
  [/세리에 델 레이/g,'카리브 챔피언십'],
  /* club names are never rewritten: user-chosen names must show as typed (cafe 11-25) */
  [/(두산 내규|KIA|키움|삼성)(: )/g,'실제 구단 사례$2'],[/월드시리즈/g,'미국 챔피언십 시리즈'],[/클라이맥스 ?시리즈/g,'일본 플레이오프']];
function lgTxt(s){ if(s==null)return s; s=String(s); if(!LG_TM.test(s))return s;
  const i=s.indexOf(LG_DISCLAIMER); if(i>=0)return lgTxt(s.slice(0,i))+LG_DISCLAIMER+lgTxt(s.slice(i+LG_DISCLAIMER.length));
  for(const [r,t] of LG_RX)s=s.replace(r,LG_PRE(r)?(m,p,...g)=>p+(typeof t==='function'?t(m.slice(p.length),...g):String(t).replace(/\$(\d)/g,(x,d)=>g[d-1]??'')):t); return s; }
/* key → display name; short gives '미국'·'일본'·'대만' for tight labels. Unknown keys pass through lgTxt ('트리플A', '독립리그' stay) */
function lgName(k,short){ if(k==null)return ''; const v=LG_NM[k]; return v?v[short?1:0]:lgTxt(String(k)); }
