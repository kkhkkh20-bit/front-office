/* ===== Sponsor v2 (sponsor-1213; players said sponsors felt repetitive), simplified 12-14 (owner: "more brands, not more offers") =====
   Starts at the first season settlement played in this save (never during buildWorld): G.sponV2 = first v2 season.
   - Slots (SPON2) are the legacy SPON_SLOT slots with the legacy bases (kit+sleeve+fence+helmet+back = 4700, x economy x club value).
     v2 adds variety only: each slot draws from a wide industry list of the 24 x 8 company catalog (size, HQ region, image, preferred club, boom/bust).
   - The 12-13 extra slots (official partners p_*, digital, extra uniform/park slots) are retired (SPON2_OLD): no new offers, no AI rolls.
     Contracts already signed in old saves pay to the end of their term with their clauses (partner exclusivity, image, local events), then lapse without renewal.
   - New offers: performance bonus, attendance bonus, star clause. No image clause, no local event duty, no rival/clash offers.
   - RNG: legacy slot keys (SPON_SLOT) keep their main R() draws; every v2 draw runs inside withRng(rngHash('spon',...)). Retired slots never touch main R().
   - AI clubs: one stored contract per slot (G.sponAI), rolled at settlement with hashed RNG, paid like the old AI default (x0.85). */
const SPON_IND2={drink:'음료',beer:'맥주',air:'항공',bank:'은행',card:'카드',tel:'통신',auto:'자동차',food:'외식·배달',cvs:'편의점',game:'게임',pharma:'제약·건강',ins:'보험',appl:'가전',build:'건설',travel:'여행',edu:'교육',gear:'스포츠용품',sec:'증권',snack:'식품',mall:'유통',it:'IT·플랫폼',energy:'에너지',beauty:'화장품',tire:'타이어'};
const SPON_PART=['drink','beer','air','bank','card','tel','auto','food','cvs','game','pharma','ins','appl','build','travel','edu'];
const SPON_GRP=[['main','메인'],['uni','유니폼·장비'],['park','구장'],['part','공식 파트너'],['dig','디지털']];
const SPON_PART_L={drink:'공식 음료',beer:'공식 맥주',air:'공식 항공사',bank:'공식 은행',card:'공식 카드',tel:'공식 통신사',auto:'공식 자동차',food:'공식 외식·배달',cvs:'공식 편의점',game:'공식 게임',pharma:'공식 건강 파트너',ins:'공식 보험사',appl:'공식 가전',build:'공식 건설사',travel:'공식 여행사',edu:'공식 교육 파트너'};
const SPON_PART_W={drink:90,beer:100,air:100,bank:110,card:100,tel:110,auto:110,food:80,cvs:70,game:90,pharma:70,ins:90,appl:80,build:90,travel:60,edu:50};
/* 12-13 table (w: weight of the old 4700 total, t: usual term (years), ex: exposure 1-5, ind: industries). Kept only for the retired slots below */
const SPON2_1213=(()=>{ const D={
  main:{l:'메인 스폰서(구단 명칭)',g:'main',indie:1,t:[3,3],ex:5,ind:['bank','sec','tel','build','it','mall','game','energy','auto']},
  chest:{l:'유니폼 가슴 로고',g:'main',w:520,t:[2,3],ex:5,ind:['bank','sec','tel','build','it','mall','game','energy','auto']},
  naming:{l:'구장 명칭권',g:'main',w:700,t:[3,5],ex:5,ind:['bank','tel','it','auto','build','energy','mall','card']},
  kit:{l:'공식 용품(유니폼 공급)',g:'main',w:620,t:[2,4],ex:4,ind:['gear']},
  sleeve:{l:'유니폼 소매 패치',g:'uni',w:330,t:[1,3],ex:4,ind:['bank','card','tel','auto','pharma','game','snack','it','ins']},
  back:{l:'유니폼 등·바지',g:'uni',w:200,t:[1,3],ex:3,ind:['cvs','snack','game','travel','beauty','food','drink']},
  helmet:{l:'헬멧',g:'uni',w:200,t:[1,2],ex:3,ind:['ins','pharma','snack','auto','tire','beauty']},
  cap:{l:'모자',g:'uni',w:170,t:[1,2],ex:3,ind:['drink','snack','beauty','gear','game','it']},
  catcher:{l:'포수 장비',g:'uni',w:90,t:[1,2],ex:2,ind:['tire','ins','pharma','appl','gear']},
  fence:{l:'외야 펜스 메인 보드',g:'park',w:300,t:[1,3],ex:4,ind:['beer','snack','cvs','ins','appl','drink','food','tire']},
  backstop:{l:'포수 뒤 광고판',g:'park',w:260,t:[1,3],ex:4,ind:['sec','card','it','game','auto','beauty','air']},
  board:{l:'전광판',g:'park',w:240,t:[2,3],ex:3,ind:['tel','appl','it','game','bank','card']},
  dugout:{l:'더그아웃',g:'park',w:130,t:[1,2],ex:2,ind:['drink','pharma','ins','appl','edu','snack','beauty','sec']},
  cheer:{l:'응원석',g:'park',w:120,t:[1,2],ex:2,ind:['food','cvs','beer','drink','snack','travel','edu']},
  cast:{l:'중계 화면 광고',g:'dig',w:220,t:[1,2],ex:4,ind:['sec','card','game','it','auto','ins','beauty','air']},
  app:{l:'구단 앱',g:'dig',w:110,t:[1,2],ex:2,ind:['it','tel','card','game','food','mall']},
  video:{l:'공식 영상',g:'dig',w:120,t:[1,2],ex:3,ind:['game','beauty','edu','travel','it','drink']}};
  for(const k of SPON_PART)D['p_'+k]={l:SPON_PART_L[k],g:'part',w:SPON_PART_W[k],t:[2,3],ex:2,ind:[k],x:1};
  const W=Object.values(D).reduce((n,d)=>n+(d.indie?0:d.w),0), K=4700/W; /* same 4700 as SPON_SLOT kit+sleeve+fence+helmet+back */
  const O={}; for(const g of SPON_GRP)for(const k in D)if(D[k].g===g[0]){ O[k]=D[k]; if(!D[k].indie)D[k].b=Math.round(D[k].w*K/5)*5; }
  Object.defineProperty(O.main,'b',{get(){ return INDIE_MAIN_B; }}); return O; })();
/* 12-14 active slots: SPON_SLOT keys, order and bases (b reads SPON_SLOT, sum 4700). ind: wide industry lists so one slot sees many brands */
const SPON2=(()=>{ const D={
  main:{g:'main',t:[3,3],ex:5,ind:['bank','sec','tel','build','it','mall','game','energy','auto','card','ins']},
  kit:{g:'main',t:[2,4],ex:4,ind:['gear']},
  sleeve:{g:'uni',t:[1,3],ex:4,ind:['bank','card','tel','auto','pharma','game','snack','it','ins','air','sec']},
  fence:{g:'park',t:[1,3],ex:4,ind:['beer','snack','cvs','ins','appl','drink','food','tire','sec','card','it','air','energy','build']},
  helmet:{g:'uni',t:[1,2],ex:3,ind:['ins','pharma','snack','auto','tire','beauty','appl','edu','drink']},
  back:{g:'uni',t:[1,3],ex:3,ind:['cvs','snack','game','travel','beauty','food','drink','edu','mall','beer']}};
  const O={}; for(const k in SPON_SLOT){ O[k]=Object.assign({l:SPON_SLOT[k].l},D[k]); if(SPON_SLOT[k].indie)O[k].indie=1; Object.defineProperty(O[k],'b',{get(){ return SPON_SLOT[k].b; },enumerable:true}); } return O; })();
/* retired 12-13 slots: labels, groups and exclusivity for contracts still running in old saves */
const SPON2_OLD={}; for(const k in SPON2_1213)if(!SPON2[k])SPON2_OLD[k]=SPON2_1213[k];
function sponD2(k){ return SPON2[k]||SPON2_OLD[k]||null; }
/* name,size(L/M/S),HQ region(AREA k, empty = nationwide),image sensitivity 1-3,preferred club(w win/p popular/s star/l local). All names are made up. */
const SPON_CO2_RAW={
  drink:'산들바람음료,L,,2,p|해오름음료,L,,1,w|초록잎티,M,,2,s|달빛에이드,M,,3,p|파란방울,M,서울,1,p|물빛소다,S,인천·경기,2,l|소나기워터,S,충청,1,l|청량골샘물,S,대구·경북,2,l',
  beer:'금빛보리맥주,L,,2,w|들녘맥주,L,,1,p|거품공방,M,,1,p|별밤라거,M,,2,s|푸른홉양조,M,서울,1,p|호박돌브루어리,S,부산·울산·경남,1,l|북항양조장,S,인천·경기,2,l|노을빛브루잉,S,광주·전남,2,l',
  air:'한울항공,L,,2,w|바람새항공,L,,2,p|솔개항공,L,,3,s|구름길에어,M,,1,p|은하에어,M,,2,s|새벽별항공,M,,2,w|하늘마루에어,M,부산·울산·경남,1,l|동백에어,M,제주,1,l',
  bank:'다온은행,L,,3,w|새솔은행,L,,3,p|누리뱅크,M,,2,s|가온저축은행,M,,2,p|빛고을은행,S,광주·전남,2,l|한밭저축은행,S,충청,2,l|바다마을금고,S,부산·울산·경남,1,l|팔공저축은행,S,대구·경북,2,l',
  card:'별빛카드,L,,2,p|반디카드,L,,2,w|온새미카드,M,,2,s|다솜페이,M,,1,p|차곡카드,M,,1,w|한가득카드,M,,2,p|포인트숲,S,서울,1,l|동그라미페이,S,인천·경기,1,l',
  tel:'한빛소통,L,,2,w|메아리텔레콤,L,,2,p|하늘다리텔레콤,L,,3,s|바람결모바일,M,,1,p|울림통신,M,,2,w|잇다모바일,M,,1,s|파동넷,M,,1,p|소곤모바일,S,대구·경북,1,l',
  auto:'쾌속모터스,L,,2,w|은빛자동차,L,,2,p|별길자동차,L,,3,s|바퀴나라,M,,1,p|질주모빌리티,M,,1,w|노을모터스,M,,2,s|남도모터스,S,광주·전남,1,l|낙동자동차,S,부산·울산·경남,1,l',
  food:'한그릇배달,L,,2,p|배달별,L,,2,w|뚝배기마을,M,,1,p|치킨공방,M,,1,s|밥심식당,M,,1,p|야식특공대,M,서울,2,w|바삭통닭,S,대구·경북,1,l|국밥한상,S,부산·울산·경남,1,l',
  cvs:'동네가게24,L,,2,p|하루편의점,L,,1,w|꼬마24,M,,1,p|새벽편의점,M,,1,s|골목마트,M,인천·경기,1,l|모퉁이스토어,S,서울,1,l|반짝24,S,광주·전남,1,l|마실스토어,S,충청,1,l',
  game:'별사탕게임즈,L,,1,s|용의둥지게임즈,L,,2,p|도트공장,M,,1,s|판타지아랩,M,,1,p|레벨업스튜디오,M,,2,w|퀘스트하우스,M,,1,s|주사위게임즈,S,인천·경기,1,l|버그잡이게임즈,S,대구·경북,1,l',
  pharma:'튼튼제약,L,,3,w|해맑은약품,L,,3,p|새봄약품,M,,2,p|활력바이오,M,,2,s|맑은숨제약,M,,2,w|든든비타,M,,2,p|숲속한방,S,강원,2,l|약초마을,S,대구·경북,2,l',
  ins:'지킴이생명,L,,3,w|우산화재,L,,3,p|버팀목생명,L,,3,s|한마음손해보험,M,,2,p|안심플러스,M,,2,w|동행보험,M,,2,p|울타리화재,M,충청,2,l|등대보험,S,부산·울산·경남,2,l',
  appl:'반짝전자,L,,2,w|별무리전자,L,,2,s|소리샘오디오,M,,1,p|찬바람가전,M,,1,w|집사가전,M,,1,p|도란도란가전,M,,1,p|온기보일러,S,대구·경북,1,l|바람개비가전,S,광주·전남,1,l',
  build:'주춧돌건설,L,,2,w|반석이앤씨,L,,2,p|높은하늘건설,L,,3,s|바른터건설,M,,2,w|새마루건설,M,,2,p|너른들건설,M,충청,1,l|해안건설,S,부산·울산·경남,1,l|달구벌종합건설,S,대구·경북,1,l',
  travel:'바람따라여행,L,,1,p|한바퀴투어,L,,1,w|길동무투어,M,,1,p|지도밖여행,M,,1,s|쉼표투어,M,,1,p|별자리여행,M,,1,w|섬여행사,S,제주,1,l|나들이여행,S,광주·전남,1,l',
  edu:'생각나무에듀,L,,3,p|지혜숲교육,L,,3,w|공부벌레학원,M,,2,p|수학별,M,,2,s|한글마루,M,,2,p|꿈나래에듀,M,,2,w|연필깎이학원,S,서울,2,l|책갈피스쿨,S,충청,2,l',
  gear:'스윙메이커,L,,1,s|다이아몬드기어,L,,1,w|베이스라인스포츠,L,,1,p|홈플레이트스포츠,M,,1,w|펀치볼스포츠,M,,1,p|런업스포츠,M,,1,s|스파이크하우스,M,부산·울산·경남,1,l|글러브공방,S,서울,1,l',
  sec:'황소증권,L,,2,w|나침반투자증권,L,,2,p|큰바위증권,L,,3,s|바른투자증권,M,,2,w|씨앗증권,M,,1,p|등대자산운용,M,,2,s|오름증권,M,,1,p|다리목투자,S,충청,2,l',
  snack:'바삭제과,L,,1,p|오독식품,L,,2,w|달콤공장,M,,1,s|꿀단지식품,M,,1,p|한줌견과,M,,1,p|들기름방앗간,S,광주·전남,1,l|쫀득떡집,S,대구·경북,1,l|어묵골목,S,부산·울산·경남,1,l',
  mall:'장바구니몰,L,,1,p|한아름마트,L,,1,w|큰손백화점,L,,2,s|알뜰장터,M,,1,p|새벽배송몰,M,,1,w|나들목아울렛,M,,1,p|골목시장몰,S,부산·울산·경남,1,l|오일장마켓,S,인천·경기,1,l',
  it:'클라우드마루,L,,2,s|연결고리,L,,2,p|픽셀다리,L,,1,w|코드나무,M,,1,s|데이터숲,M,,1,p|알고리랩,M,,1,w|링크나루,M,인천·경기,1,l|비트공방,S,서울,1,l',
  energy:'검은돌정유,L,,3,w|푸른전력,L,,2,p|햇빛에너지,L,,2,s|풍차에너지,M,,1,p|아침해솔라,M,,1,w|지열나라,S,제주,1,l|갯벌에너지,S,인천·경기,1,l|동해가스,S,대구·경북,1,l',
  beauty:'꽃잎화장품,L,,3,p|새하얀뷰티,L,,3,s|물광코스메틱,M,,2,p|피부결랩,M,,2,s|볼빨간화장품,M,,2,w|순한잎,M,,2,p|수분크림하우스,M,서울,2,l|유채꽃코스메틱,S,제주,2,l',
  tire:'굴렁쇠타이어,L,,2,w|바퀴살타이어,L,,2,p|접지력타이어,M,,1,s|둥근길타이어,M,,1,p|미끄럼방지타이어,M,,1,w|빗길타이어,S,부산·울산·경남,1,l|단단고무,S,대구·경북,1,l|고무나라,S,충청,1,l'};
const SPON_CO2={}, SPON_COI={};
for(const ind in SPON_CO2_RAW)SPON_CO2[ind]=SPON_CO2_RAW[ind].split('|').map(e=>{ const [co,sz,reg,sens,pref]=e.split(','); return SPON_COI[co]={co,ind,indL:SPON_IND2[ind],sz,reg:reg||'',sens:+sens,pref}; });
const SPON_SZ_L={L:'대기업',M:'중견기업',S:'지역 기업'}, SPON_SENS_L={1:'낮음',2:'보통',3:'높음'}, SPON_PREF_L={w:'성적 좋은 구단',p:'인기 구단',s:'스타 선수가 있는 구단',l:'연고 구단'};

/* ---- mode, slot table ---- */
function sponV2On(y){ return !!(typeof G!=='undefined'&&G&&G.sponV2)&&(y??sponSeason())>=G.sponV2; }
function sponDef(k){ if(SPON2[k]&&sponV2On())return SPON2[k]; return SPON_SLOT[k]||SPON2_OLD[k]||null; }
function sponKeys(y){ return Object.keys(SPON_SLOT); } /* 12-14: v2 uses the same slots */
/* slots shown on the screen: the active slots plus retired slots that still have a running contract (y: sponSeason) */
function sponShowKeys(S,y){ const A=sponKeys(); y=y??sponSeason(); for(const k in (S&&S.c)||{})if(!A.includes(k)&&S.c[k]&&S.c[k].until>=y)A.push(k); return A; }
function sponGrpOf(k){ return (sponD2(k)||{}).g||'main'; }
/* Company info. Legacy names (first-season contracts) are not in the catalog: a neutral profile */
function sponCoInfo(co,ind){ return SPON_COI[co]||{co,ind:null,indL:ind||'',sz:'M',reg:'',sens:2,pref:'p',legacy:1}; }
/* Industry boom/bust: 4-7 season cycle per industry, +-15% on offers (deterministic, no RNG) */
function sponCyc(ind,y){ const h=rngHash('spon','cyc',ind), P=4+h%4, ph=((h>>>8)%1000)/1000; return 1+.15*Math.sin(2*Math.PI*((y-2026)/P+ph)); }
function sponCycL(ind,y){ const a=sponCyc(ind,y), b=sponCyc(ind,y-1); return a>=1.07?'호황':a<=.93?'불황':a>b?'회복':'둔화'; }
/* A slot-legacy draw keeps main R(); a v2-only slot draws from a hashed stream */
function sponR(slot,...tag){ return SPON_SLOT[slot]?R():withRng(rngHash('spon',...tag),()=>R()); }

/* ---- company choice ---- */
function sponPrefFit(tid,pref){ const t=team(tid); if(!t)return 1;
  if(pref==='w'){ const h=G.history&&G.history.length?G.history[G.history.length-1]:null; const i0=h?h.order.findIndex(o=>o.tid===tid):-1, i=i0<0?i0:seasonEq(h,tid,i0+1)-1; /* two leagues: league place on the 10-club scale (plan stage 2) */ return i<0?1:clamp(1.45-i*.1,.5,1.5); }
  if(pref==='p')return clamp(.5+(t.pop||0)*.6,.5,1.6);
  if(pref==='s'){ let v=0; try{ v=teamStar(tid).v; }catch(e){} return clamp(.6+v*.02,.6,1.6); }
  return 1; }
/* live: {slot: {co,ind}} of contracts live this season. Returns weighted candidates for one slot */
function sponCands(tid,slot,y,live,o){ o=o||{}; const d=SPON2[slot], area=teamArea(tid), out=[]; if(!d)return out;
  const used=new Set(Object.entries(live).filter(([k])=>k!==slot).map(([,c])=>c.co));
  const excl={}; for(const k in live){ const dk=sponD2(k); if(dk&&dk.x&&k!==slot)excl[dk.ind[0]]=live[k].co; } /* an official partner from an old save owns its industry until its contract ends */
  for(const ind of d.ind)for(const c of SPON_CO2[ind]){
    if(excl[ind]&&excl[ind]!==c.co)continue; if(used.has(c.co)&&excl[ind]!==c.co)continue; /* an official partner may also take another slot of its own industry */
    if(o.skip&&o.skip.has(c.co))continue;
    let w=sponCyc(ind,y);
    w*=d.ex>=4?(c.sz==='L'?2:c.sz==='M'?1:.3):d.ex<=2?(c.sz==='S'?1.6:c.sz==='M'?1.2:.7):(c.sz==='M'?1.3:1);
    if(c.reg)w*=c.reg===area?4:.1; /* local firms back the home club */
    w*=sponPrefFit(tid,c.pref);
    if(o.recent&&o.recent.has(c.co))w*=.3; /* variety: a company seen at this club lately is less likely */
    out.push([c,w]); }
  return out; }
function sponPickW(L){ let T=0; for(const x of L)T+=x[1]; if(!(T>0))return null; let r=R()*T; for(const [c,w] of L){ r-=w; if(r<=0)return c; } return L[L.length-1][0]; }
function sponLive(S,y){ const o={}; for(const k in (S&&S.c)||{}){ const c=S.c[k]; if(c&&c.y0!=null&&c.until>=y&&c.y0<=y+1)o[k]={co:c.co,ind:c.ind}; } return o; }
function sponRecent(S,y){ const s=new Set(); for(const h of (S&&S.hist)||[])if((h.termUntil??h.until)>=y-3)s.add(h.co); for(const x of (S&&S.off)||[])s.add(x.co); return s; }
function sponLastAtt(tid){ const f=G.last&&G.last.fins&&G.last.fins[tid]; return f&&f.att>0?f.att:0; }
function sponTopStar(tid){ try{ const L=teamStar(tid).L; const p=L&&L[0]&&L[0].p; return p?{pid:p.id,nm:p.name}:null; }catch(e){ return null; } }
function sponStarHere(st,tid){ const p=st&&G.players&&G.players[st.pid]; return !!(p&&p.team===tid); }

/* Fill an offer with v2 terms (runs inside withRng). x keeps id/day/exp/cnt/renew/slot. */
function sponV2Fill(x,tid,o){ o=o||{}; const S=o.S||G.spon, slot=x.slot, d=SPON2[slot], y=o.y??sponFirstTerms().y0;
  let c=null;
  if(o.renewCo&&x.renew)c=sponCoInfo(o.renewCo,o.renewInd);
  else { const live=sponLive(S,y), recent=sponRecent(S,y); const L=sponCands(tid,slot,y,live,{recent,skip:new Set((S.off||[]).filter(z=>z.slot===slot).map(z=>z.co))}); c=sponPickW(L)||sponPickW(sponCands(tid,slot,y,live,{})); }
  if(!c)return null;
  const style=x.style||(o.base?'std':pick(['std','std','bonus','safe','long']));
  const yrs=style==='long'?d.t[1]:style==='safe'?d.t[0]:ri(d.t[0],d.t[1]);
  const home=c.reg&&c.reg===teamArea(tid);
  let amt=d.b*ecoIdx(y)*sponVal(tid)*rnd(.88,1.12)*(style==='bonus'?.82:style==='safe'?1.06:style==='long'?.95:1)*(x.renew?1.05:1)*({L:1.08,M:1,S:.9}[c.sz]||1)*(home?1.06:1)*(c.ind?sponCyc(c.ind,y):1);
  let att=0,attB=0,star=null; const la=sponLastAtt(tid); /* 12-14: no image clause, no local event duty on new offers */
  if(la>0&&R()<.3){ att=Math.round(la*rnd(1,1.06)/100)*100; attB=1; }
  if(c.pref==='s'&&R()<.6){ star=sponTopStar(tid); if(star)amt*=1.05; }
  const bon=style==='bonus'?[.35,.7]:style==='safe'?[0,.1]:[.12,.3];
  Object.assign(x,{co:c.co,ind:c.indL||x.ind,amt:round5(amt),yrs,style,ps:round5(amt*rnd(bon[0],bon[0]+.1)),champ:round5(amt*rnd(bon[1]-.05,bon[1]+.15)),img:false,v2:1,att,attB:attB?round5(amt*rnd(.06,.12)):0,star,loc:0});
  return x; }
/* Taking over a club in the v2 era: v2-only slots continue the AI front office's contracts (amount at today's economy) */
function sponV2Inherit(S,tid){ const y=sponFirstTerms().y0; if(!sponV2On(y))return; const B=sponAiBookFor(tid,y,false); if(!B)return; const EI=ecoIdx(y);
  for(const k in B.c){ if(SPON_SLOT[k]||S.c[k])continue; const c=B.c[k]; if(!(c.s0<=y&&c.until>=y))continue; const amt=round5(c.fx*EI);
    S.c[k]={co:c.co,ind:c.ind,amt,ps:round5(amt*c.ps),champ:round5(amt*c.ch),img:!!c.img,y0:Math.min(c.s0,y),until:c.until,first:1,id:S.nid++,v2:1,att:c.att||0,attB:c.att?round5(amt*.08):0,star:c.star||null,loc:c.loc||0}; } }
function sponV2Keep(o){ return o&&o.v2?{v2:1,att:o.att||0,attB:o.attB||0,star:o.star||null,loc:o.loc||0}:{}; }

/* Renewal talks: a month and a half before season end, contracts ending this season */
function sponV2Talks(){ if(!sponV2On()||G.unemp)return; const S=G.spon; if(!S)return; const o=dobj(G.day); if(!(o.m===8&&o.d===20))return; const y=G.year;
  const E=Object.keys(S.c).filter(k=>S.c[k].until===y&&S.c[k].y0<=y&&!S.c[k].talk); if(!E.length)return; for(const k of E)S.c[k].talk=1;
  const L=E.filter(k=>SPON2[k]), gone=E.filter(k=>!SPON2[k]); /* retired 12-13 slots end without renewal */
  if(!L.length){ mail('마케팅팀',`올해 끝나는 스폰서 ${gone.length}곳`,`${gone.map(k=>`${sponDef(k).l}: ${S.c[k].co}`).join('\n')}\n\n정리된 자리라 재계약 없이 올 시즌으로 끝납니다.`,{kind:'스폰서',acts:[{l:'스폰서 보기',a:'go',v:'club:spon'}]}); return; }
  const big=L.map(k=>[k,S.c[k]]).sort((a,b)=>b[1].amt-a[1].amt)[0];
  mail('마케팅팀',`재계약 협상 시작: 올해 끝나는 스폰서 ${L.length}곳`,`${L.map(k=>`${sponDef(k).l}: ${S.c[k].co}(${S.c[k].ind}) 연 ${money(S.c[k].amt)}`).join('\n')}\n\n시즌이 끝나면 11월 10일부터 재계약 제안과 다른 기업의 제안이 함께 들어옵니다. 재계약 제안은 그때 구단 가치로 새로 산정한 금액보다 5% 높게 시작합니다. 구단 가치가 내려갔으면 지난 계약보다 낮을 수 있습니다.${gone.length?`\n\n정리된 자리라 재계약 없이 끝나는 계약: ${gone.map(k=>`${S.c[k].co}(${sponDef(k).l})`).join(', ')}`:''}`,{kind:'스폰서',acts:[{l:'스폰서 보기',a:'go',v:'club:spon'}]});
  if(big)news('구단',`${tshort(G.user)}, ${big[1].co}와(과) ${sponDef(big[0]).l} 재계약 협상`,`올 시즌으로 계약이 끝나는 ${big[1].co}와(과) 재계약 협상을 시작했습니다.`,0); }
/* Image clause: a sensitive sponsor warns after a scandal, a losing streak or bad press, then may leave early */
function sponImgWhy(tid){ const P=prOf(tid); const w=[]; if(P&&P.press<35)w.push(`언론 논조 ${Math.round(P.press)}`); let st=0; try{ st=truckStreak(tid); }catch(e){} if(st>=6)w.push(`${st}연패`);
  if(tid===G.user&&(G.evlog||[]).some(x=>x.k==='scandal'&&x.d>G.day-40))w.push('선수 사건'); return w; }
function sponV2Image(){ const books=[[G.user,G.unemp?null:G.spon]]; for(const k in (G.sponT||{}))books.push([+k,G.sponT[k]]); const y=sponSeason();
  for(const [tid,S] of books){ if(!S||!S.c)continue; const why=sponImgWhy(tid);
    for(const k of Object.keys(S.c)){ const c=S.c[k]; if(!c.v2||!c.img||c.until<y||c.y0>G.year)continue; const sens=sponCoInfo(c.co,c.ind).sens||2;
      if(!why.length){ if(c.warn&&G.day-c.warn>60)delete c.warn; continue; }
      if(!c.warn){ c.warn=G.day; if(tid===ME())mail('마케팅팀',`${c.co}: 이미지 조항 경고`,`${c.co}(${sponDef(k).l})이(가) 구단 이미지에 우려를 전했습니다(${why.join(', ')}). 상황이 나아지지 않으면 계약을 일찍 끝낼 수 있다고 합니다. 이미지 민감도 ${SPON_SENS_L[sens]}.`,{kind:'스폰서',imp:true,acts:[{l:'스폰서 보기',a:'go',v:'club:spon'}]}); continue; }
      if(G.day-c.warn<20)continue;
      const go=withRng(rngHash('spon','img',tid,k,G.day),()=>R()<.1+.15*(sens-1)); if(!go)continue;
      const x=sponCancel(k,`이미지 조항(${why.join(', ')})`,S,tid); if(!x)continue;
      if(tid===ME()){ mail('마케팅팀',`${c.co} 스폰서 조기 해지`,`${c.co}이(가) 이미지 조항으로 ${sponDef(k).l} 계약을 일찍 끝냈습니다(${why.join(', ')}). 사라진 계약 몫 ${money(x.cut.lost)}. 해지 전까지 몫은 올해 결산에 들어옵니다. 이 자리에는 새 스폰서와 계약할 수 있습니다.`,{kind:'스폰서',imp:true}); news('구단',`${c.co}, ${tshort(tid)} 후원 조기 종료`,'구단 이미지가 나빠졌다는 판단입니다.',-1); }
      else wire('구단',`${c.co}, ${tshort(tid)} 후원 조기 종료`,{tid});
      break; } } }
/* Accepting a rival's offer ends the official partner (exclusivity clause) */
/* The live official partner whose industry this offer's company is in (another company): accepting ends that partner */
function sponClashSlot(o){ const S=G.spon; if(!o||!S||!S.c||!sponV2On())return null; const y=sponSeason(); if(sponD2(o.slot)&&sponD2(o.slot).x)return null;
  for(const k in S.c){ const d=sponD2(k), c=S.c[k]; if(d&&d.x&&c.until>=y&&c.ind===o.ind&&c.co!==o.co)return k; } return null; }
function sponClashWhy(o){ const k=sponClashSlot(o); if(!k)return ''; const c=G.spon.c[k]; return `${c.co}의 ${sponDef(k).l} 독점 조항과 충돌합니다. 수락하면 ${c.co} 계약이 해지됩니다.`; }
/* A partner offer cannot be signed while another company of that industry holds a slot */
function sponPartnerBlock(o){ const S=G.spon; const d=o&&sponD2(o.slot); if(!d||!d.x||!S||!sponV2On())return ''; const y=sponSeason();
  for(const k in S.c){ const c=S.c[k]; if(k!==o.slot&&c.until>=y&&c.ind===o.ind&&c.co!==o.co)return `${c.co}(${sponDef(k).l})이(가) 같은 업종이라 ${d.l} 독점 계약을 맺을 수 없습니다.`; } return ''; }

/* ---- AI clubs: stored contracts, rolled at settlement ---- */
const SPON_AI_KEYS=Object.keys(SPON2).filter(k=>!SPON2[k].indie); /* 12-14: the legacy slots only */
/* store=false: a projection on a copy (reading never changes the save) */
function sponAiRoll(tid,y,store){ const t=team(tid); if(!t||!sponV2On(y))return null; const A0=G.sponAI||{}; const B0=A0[tid]||{c:{},h:[]}; const keys=SPON_AI_KEYS;
  if(!store&&keys.every(k=>B0.c[k]&&B0.c[k].until>=y))return B0;
  let B=B0; if(store){ G.sponAI=A0; A0[tid]=B0; } else B=JSON.parse(JSON.stringify(B0));
  for(const k of Object.keys(B.c))if(!SPON2[k]&&!(B.c[k].until>=y))delete B.c[k]; /* a retired 12-13 slot lapses after its last paid season (no RNG) */
  for(const k of keys){ const c=B.c[k]; if(c&&c.until>=y)continue; const d=SPON2[k];
    withRng(rngHash('spon','ai',tid,k,y),()=>{ const live={}; for(const s in B.c)if(B.c[s].until>=y)live[s]={co:B.c[s].co,ind:B.c[s].ind};
      const recent=new Set(B.h.slice(-40)); const p=sponPickW(sponCands(tid,k,y,live,{recent}))||sponPickW(sponCands(tid,k,y,live,{})); if(!p){ delete B.c[k]; return; }
      const yrs=ri(d.t[0],d.t[1]), home=p.reg&&p.reg===teamArea(tid);
      let fx=d.b*sponVal(tid)*.85*rnd(.9,1.1)*({L:1.08,M:1,S:.9}[p.sz]||1)*(home?1.06:1)*sponCyc(p.ind,y);
      const img=false, loc=0, la=sponLastAtt(tid), att=la>0&&R()<.3?Math.round(la*rnd(1,1.06)/100)*100:0; /* 12-14: same clause set as user offers */
      let star=null; if(p.pref==='s'&&R()<.6){ star=sponTopStar(tid); if(star)fx*=1.05; }
      B.c[k]={co:p.co,ind:p.indL,s0:y,until:y+yrs-1,fx:Math.round(fx*10)/10,ps:Math.round(rnd(.12,.24)*100)/100,ch:Math.round(rnd(.28,.44)*100)/100,img,att,star,loc}; B.h.push(p.co); }); }
  if(B.h.length>60)B.h=B.h.slice(-60); return B; }
function sponAiBook(tid,y){ y=y??sponSeason(); const B=sponAiRoll(tid,y,false); return B?Object.entries(B.c).filter(([,c])=>c.s0<=y&&c.until>=y).map(([slot,c])=>Object.assign({slot},c)):[]; }
function sponAttNow(tid){ try{ return stadProj(tid).att||0; }catch(e){ return 0; } }
/* one AI slot for season y, share f of the season; settle: actual attendance and star checks */
function sponAiBookFor(tid,y,settle){ const B0=G.sponAI&&G.sponAI[tid]; return sponAiRoll(tid,y,!!settle&&!(B0&&SPON_AI_KEYS.every(k=>B0.c[k]&&B0.c[k].until>=y))); } /* settlement stores a missing roll (new or returned club) */
function sponAiSlotPay(B,tid,k,y,f,inPS,won,settle){ const c=B&&B.c[k]; if(!c||!(c.s0<=y&&c.until>=y))return null;
  let base=c.fx*ecoIdx(y)*f; const P=prOf(tid); if(c.img&&P&&P.press<30)base*=.85; if(c.star&&settle&&!sponStarHere(c.star,tid))base*=.8;
  let bon=base*((inPS?c.ps:0)+(won?c.ch:0)); if(settle&&c.att&&sponAttNow(tid)>=c.att)bon+=base*.08; return {base,bon,c}; }

/* ---- season boundary: arm v2 after the first real settlement, roll AI books, local event duty ---- */
function sponV2Season(y){ if(WORLD_BUILD>0)return; if(!G.sponV2)G.sponV2=y+1;
  for(const tid of [...new Set([...(G.teams||[]).map(t=>t.id)])]){ if(sponV2On(y)){ /* local event duty done this season: small fan lift, same for every club */
      const P=prOf(tid); const S=tid===ME()?G.spon:sponLeft(tid); let n=0; const mineK=new Set();
      if(S)for(const k in S.c){ const c=S.c[k]; if(c.loc&&c.y0<=y&&c.until>=y){ n+=c.loc; mineK.add(k); } }
      if(tid!==ME()){ const B=G.sponAI&&G.sponAI[tid]; if(B)for(const k in B.c){ const c=B.c[k]; if(!mineK.has(k)&&c.loc&&c.s0<=y&&c.until>=y&&!(S&&S.c&&S.c[k]&&S.c[k].until>=y))n+=c.loc; } }
      if(P&&n>0)P.fan=clamp(P.fan+Math.min(1,n*.15),0,100); }
    if(tid!==ME())sponAiRoll(tid,y+1,true); } }

/* ---- old saves: v2 fields only (RNG-free, idempotent) ---- */
function sponV2Migrate(){ if(!G)return 0; let n=0; if(G.sponV2!=null&&!(G.sponV2>0)){ delete G.sponV2; n++; }
  if(G.sponAI&&typeof G.sponAI!=='object'){ delete G.sponAI; n++; }
  for(const tid in G.sponAI||{}){ const B=G.sponAI[tid]; if(!B||!B.c){ delete G.sponAI[tid]; n++; continue; } if(!Array.isArray(B.h)){ B.h=[]; n++; } }
  /* 12-14: pending offers for retired slots and rival (clash) offers are dropped; signed contracts stay */
  for(const S of [G.spon,...Object.values(G.sponT||{})]){ if(!S||!Array.isArray(S.off))continue; const k0=S.off.length; S.off=S.off.filter(x=>x&&SPON_SLOT[x.slot]&&!x.clash); n+=k0-S.off.length; }
  return n; }

/* ---- display helpers (screen, person card, mail) ---- */
/* Settlement checks the actual headcount. Rounding to units of 10,000 can put a club on the wrong side of the bonus. */
function sponAttGoal(n){ return Number(n).toLocaleString('ko-KR')+'명'; }
function sponExtraTerms(c,y){
  const rows=[]; y=y??sponSeason();
  if(c.attB&&c.att)rows.push(['관중 보너스',`시즌 관중 ${sponAttGoal(c.att)} 이상이면 +${money(c.attB)}${c.y0===y&&c.bf!=null&&c.bf<1?` · 첫해는 ${Math.round(c.bf*100)}%(${money(Math.round(c.attB*c.bf))})`:''}`]); /* 12-18 QC #3: the first-year share shown like the postseason bonus (sponBonusPaid pays attB x bf) */
  if(c.star)rows.push(['스타 선수 조항',`${c.star.nm} 선수가 팀을 떠나면 다음 해 20% 감액`]);
  if(c.loc)rows.push(['지역 행사 의무',`연 ${c.loc}회(시즌 결산 때 팬 여론 조금 상승)`]);
  return rows;
}
function sponClauseL(c){ const L=[]; if(!c)return L; if(c.ps||c.champ)L.push(`성과 보너스: 가을야구 +${money(c.ps||0)} · 우승 +${money(c.champ||0)}`);
  for(const [label,value] of sponExtraTerms(c))L.push(label+': '+value);
  if(c.img)L.push(c.v2?'이미지 조항: 사건·연패·나쁜 언론 논조면 경고 뒤 조기 해지할 수 있음, 언론 논조 30 밑이면 다음 해 20% 감액':'이미지 조항: 언론 논조 30 밑이면 다음 해 20% 감액');
  if(c.clash)L.push(`독점 충돌: ${c.clash.co}의 ${sponDef(c.clash.slot).l} 계약이 해지됨`);
  return L; }
function sponCoRows(co,ind){ const c=sponCoInfo(co,ind), y=sponSeason(); const R0=[['업종',c.indL||ind||'-']];
  if(c.legacy)return R0.concat([['정보','기존 계약 기업(규모·본사 정보 없음)']]);
  return R0.concat([['규모',SPON_SZ_L[c.sz]],['본사',c.reg||'전국'],['이미지 민감도',SPON_SENS_L[c.sens]],['선호 구단',SPON_PREF_L[c.pref]],['업계 경기',`${sponCycL(c.ind,y)}(${Math.round(sponCyc(c.ind,y)*100)})`]]); }
