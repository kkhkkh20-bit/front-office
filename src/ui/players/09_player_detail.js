/* 능력치 설명(커뮤니티 11-12: 몸·성격 수치가 어디에 영향을 주는지 모호하다): 마우스를 올리면 보이고, 선수 상세 i에도 모은다 */
const ATTR_HELP={
  '컨택':'공을 맞히는 능력. 삼진이 줄고 안타·타율이 오릅니다. 2루타(갭 파워)에도 절반이 들어갑니다.','파워':'장타력. 홈런이 늘고, 2루타(갭 파워)에도 절반이 들어갑니다.','선구안':'볼을 골라내는 능력. 볼넷이 늘고 삼진이 줄어 출루율이 오릅니다.','주루':'발 빠르기. 내야안타·도루·추가 진루가 늘어납니다.','종합 수비':'수비 범위 40%·송구 30%·포구 30%의 평균입니다. 종합 능력(OVR)에는 이 값이 들어갑니다.','수비':'수비 범위 40%·송구 30%·포구 30%를 합친 값입니다. 같은 수치라도 유격수는 범위·어깨, 1루수는 포구, 우익수는 어깨에 따라 적합도가 달라집니다.',
  '구위':'공의 힘. 탈삼진이 늘고 강한 타구를 덜 맞습니다.','제구':'원하는 곳에 던지는 능력. 볼넷이 줄어듭니다.','스태미나':'투수가 긴 이닝을 던지는 힘. 선발로 오래 버티고 등판 뒤 회복도 빠릅니다.',
  '체력':'경기마다 쌓이는 피로가 적고 회복이 빨라 휴식이 덜 필요합니다. 높으면 30대 노화 하락도 덜합니다. 투수는 스태미나와 같습니다.',
  '내구성':'부상을 잘 당하지 않는 정도. 낮으면 부상이 잦습니다.',
  '출장 체력':'체력과 회복력으로 본 시즌 출장 정도입니다. 높으면 쉬는 날이 적어 더 많은 경기에 나섭니다. 경기당 실력인 종합 능력에는 들어가지 않습니다.',
  '부상 위험':'내구성, 나이, 누적 피로, 최근 부상 이력 등을 반영한 경기 전 상대 위험입니다. 휴식으로 누적 피로를 줄일 수 있습니다.',
  /* 세부 수비 능력: 경기 계산(48_sim_traits rngV·errV·catArm·catLead, 06_game dpF)과 같은 뜻 */
  '수비 범위':'타구를 따라가 아웃으로 만드는 능력. 높을수록 그 자리로 간 타구가 안타가 덜 됩니다. 나이가 들면 가장 먼저 떨어집니다(하락 나이보다 몇 년 일찍).','포구':'공을 놓치지 않는 능력. 낮으면 실책이 늘어납니다(내야 땅볼 실책은 송구도 40% 영향). 나이가 들어도 오래 유지됩니다.',
  '송구':'어깨. 내야 땅볼 송구 실책을 줄이고, 외야수는 주자의 추가 진루를 막고, 유격·2루수는 병살을 더 완성합니다.','송구·도루 저지':'포수 어깨. 도루 시도와 성공률을 낮춥니다.',
  '병살 처리':'유격·2루수의 병살 완성 능력. 송구(어깨)가 절반 들어갑니다.','병살·중계':'유격·2루수의 병살 완성 능력. 송구(어깨)가 절반 들어갑니다.','블로킹':'원바운드 공을 막는 능력. 포일(패스트볼)을 줄이고 투수 리드에 15% 들어갑니다.',
  '투수 리드':'포수 수비·리드 감각·블로킹·경험. 그 경기 투수 전원의 결과(삼진·볼넷·피안타)에 조금씩 더해집니다.','견제·수비':'견제와 투수 앞 타구 처리. 도루와 투수 앞 땅볼 안타를 줄입니다.',
  /* ratings-1213 (48r_ratings): 경기 계산과 같은 값 */
  'BABIP':'맞힌 공을 안타로 만드는 능력(인플레이 타구 안타 확률). 삼진 회피와 함께 컨택을 이룹니다.','삼진 회피':'투 스트라이크에서도 공을 맞혀 삼진을 피하는 능력. 컨택(삼진 쪽)과 선구안으로 정해집니다.',
  '갭 파워':'외야 사이를 가르는 장타. 2루타가 늘어납니다.','홈런 파워':'홈런을 치는 힘.','번트':'희생번트·번트 안타 성공률을 높입니다.',
  '직구 대응':'직구·투심·싱커 계열을 상대하는 능력. 높으면 이 구종에 헛스윙이 적고 강한 타구가 많습니다. 투수는 약한 구종 쪽으로 배합을 조금 기웁니다.','변화구 대응':'슬라이더·커브·너클커브·커터·스위퍼를 상대하는 능력. 낮으면 변화구 많은 투수에게 약합니다.','오프스피드 대응':'체인지업·포크·스플리터·너클볼 같은 느린 공을 상대하는 능력.',
  '도루':'도루 성공률(스피드에 더해지는 기술).','주루 센스':'한 베이스 더 가는 판단. 외야 안타 때 추가 진루가 늘어납니다. 경기 계산처럼 스피드에 주루 기술을 더한 값입니다.',
  '반응 속도':'타구에 대한 첫 반응. 라인드라이브와 첫발이 중요한 타구를 아웃으로 만듭니다.','송구 강도':'어깨. 외야수는 주자의 추가 진루를 막고, 포수는 도루를 저지합니다.','송구 정확도':'송구 실책을 줄입니다(내야 땅볼 실책의 40%).','도루 저지':'포수의 도루 저지(송구 강도와 팝타임).',
  '구속':'직구 평균~최고 구속(km/h). 다른 구단 투수는 스카우트가 본 구위로 환산합니다.','무브먼트':'공의 변화. 피홈런과 강한 타구를 줄입니다.','견제':'견제와 투수 앞 타구 처리. 도루와 투수 앞 땅볼 안타를 줄입니다.','퀵모션':'주자가 있을 때 홈까지 던지는 빠르기. 도루 시도와 성공을 줄입니다.',
  '프로의식':'훈련 성장 속도와 자율 훈련, 기복과 승부처 집중에 영향을 줍니다.','승부처':'득점권·경기 후반 접전에서 능력에 더해집니다.','꾸준함':'경기마다의 컨디션과 몇 주 단위 슬럼프 폭이 작습니다.','큰 경기':'포스트시즌 경기에서 능력에 더해집니다.','적응력':'트레이드·FA 이적 뒤 첫 30일 적응. 외국인은 한국 생활 적응입니다.','리더십':'더그아웃 리더 선정과 팀 분위기(케미)에 영향을 줍니다.',
  '좌투 상대':'왼손 투수를 상대할 때의 타격(컨택 기준). 높을수록 왼손 투수에게 강합니다.','우투 상대':'오른손 투수를 상대할 때의 타격(컨택 기준).','좌타 상대':'왼손 타자를 상대할 때의 투구(구위 기준).','우타 상대':'오른손 타자를 상대할 때의 투구(구위 기준).',
  '회복력':'하루마다 풀리는 피로의 양. 높으면 연투·연전 뒤에도 빨리 회복합니다.',
  /* 12-14 성향: 좋고 나쁨이 없는 스타일. 정렬·비교·종합·잠재력에 들어가지 않는다 */
  '타구 방향':'성향(좋고 나쁨 없음). 당겨치기 쪽일수록 당겨 친 타구가 많아 수비 시프트에 걸리기 쉽습니다. 파워·타격 습관·당겨치기/밀어치기 특성으로 정해지고, 옆 숫자는 올해 실제 당겨 친 타구 비율입니다.','타구 유형':'성향(좋고 나쁨 없음). 땅볼형은 병살·내야 안타, 뜬공형은 장타·뜬공 아웃이 많습니다. 옆 숫자는 올해 실제 땅볼 비율입니다.','도루 시도':'성향. 적극이면 감독 판단으로 맡겼을 때 도루를 더 자주 시도합니다(도루 선호 특성). 옆 숫자는 올해 도루 시도 횟수입니다.','번트 시도':'성향. 적극이면 작전이 허용할 때 희생번트를 더 자주 댑니다(번트 선호 특성). 옆 숫자는 올해 희생번트 수입니다.'};
function attrHelp(l){ const k=String(l).replace(/\(.*?\)/g,'').replace(/·?\s*(결정구|보유.*)$/,'').trim(); if(ATTR_HELP[k])return ATTR_HELP[k]; for(const x in ATTR_HELP)if(k===x||k.startsWith(x))return ATTR_HELP[x]; return ''; }
function attrHelpList(){ return `<p class="small">${ratingKey()}</p><dl class="attr-help">${Object.entries(ATTR_HELP).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`; }
/* ---------- 세부 능력치 · 레이더 · 성장 차트 ---------- */
/* One scouted view for the attribute list, summary, chart and broadcast.
   Pitch selection and simulation still read the original engine profile. */
/* Ratings S3 (12-15): the scout's 안목 step next to an estimate; the numbers and the meaning stay in the ? tooltip */
function scEyeTag(p,rp,sep=' · '){ let e=null; try{ e=scEyeInfo(p,rp); }catch(x){} if(!e)return ''; const nm=rp.sc&&rp.sc.name?rp.sc.name+' 스카우트 ':'';
  return `${sep}<span class="sc-eye">안목 ${esc(e.w)}</span> ${hiI(`${nm}안목${e.cur!=null?` · 현재 판단 ${dv(e.cur)} · 잠재 판단 ${dv(e.pot)}`:''}. 추정 오차 ±${Math.max(1,Math.round(dvSd(50,e.sd)))}. 안목(날카로움·좋음·보통·무딤)이 높을수록 추정 범위가 좁아지고, 같은 스카우트가 같은 반 시즌에 본 값은 바뀌지 않습니다. 경기와 다른 구단은 실제 능력으로 계산합니다.`)}`; }
const reportDerived=(p,rp,k,v)=>clamp(v+rt2Fog(p,rp,k),20,80);
const reportPitchName=k=>k==='직구'?k:k+' · '+{fb:'직구',brk:'변화',off:'오프'}[pitchFam(k)];
function reportPlayerView(p,rp){
  if(rp?.exact&&!scoutSaved(rp)&&!rp.historicalTools)return p;
  const r={...p.r};
  for(const t of rp?.tools||[])if(t.cur!=null&&Object.hasOwn(r,t.k))r[t.k]=t.cur;
  return {...p,r};
}
// Compare and sort only the velocity available in this report. A missing
// grade cannot fall back to the live player's fastball.
function reportVelocity(p,rp){
  if(!p?.isP)return null;
  const t=rp?.tools?.find(t=>t.k==='stf');
  const stf=scoutToolValue(p,rp,t);
  if(!Number.isFinite(stf))return null;
  const v=stf===p.r.stf?p:{...p,r:{...p.r,stf}};
  return {avg:veloOf(v),max:veloMax(v)};
}
function reportPitchProfile(p,rp){
  const t=rp?.tools?.find(x=>x.k==='stf');
  if(!p?.isP||!t)return null;
  // Exact reports round tool grades for display. Use the unrounded current
  // stuff for km/h. The comparison arrows supply their own historical grades.
  const stf=scoutToolValue(p,rp,t);
  if(!Number.isFinite(stf))return null;
  const raw=pitchProfile(reportPlayerView(p,rp),stf);
  const pitches=raw.pitches.map(x=>({...x,value:reportDerived(p,rp,'pt'+x.name,x.value)}));
  const best=pitches.filter(x=>x.active).reduce((a,x)=>x.value>a.value?x:a);
  const bonus=rt2FogSd(p,rp)?clamp((best.value-stf-4)*.0016,-.012,.025):raw.bonus;
  return {...raw,pitches,best,bonus};
}
const velocityGrade=km=>clamp(20+(km-130)/25*60,20,80);
function detailOf(p,rp,showInjuryRisk=false){
  if(scoutSaved(rp))p=reportPlayerView(p,rp);
  const tv={}, tf={}; for(const t of rp.tools){ tv[t.k]=t.cur; tf[t.k]=t.fut; } const id=p.id; const o=(k,s)=>hn('dt'+k,id)*(s||4);
  const c=v=>clamp(v,20,80), cf=(k,v)=>reportDerived(p,rp,k,v);
  const pitch=p.isP?reportPitchProfile(p,rp):null;
  if(p.isP&&!pitch)return {groups:[],radar:[],pitch:null,exact:false};
  const G2=[];
  /* ratings-1213: every row is the same number the game engine reads (48r_ratings rt2Val with the shown/scouted core tools). FM grouping: 기술(타격·구종별 대응·주루·수비 / 투구·구종) · 정신 · 신체.
     12-14: tendencies (spray, batted-ball type, steal/bunt preference) are words in their own group '성향', not 1-100 fields */
  if(!p.isP){ const L=platB0(p,true), Rr=platB0(p,false);
    G2.push(['타격',[['컨택',c(conCompV(p,tv.con))],['BABIP',cf('bab',conBabV(p,tv.con))],['삼진 회피',cf('avk',avkV(p,tv.con,tv.eye))],['갭 파워',cf('gap',gapV(p,tv.con,tv.pow))],['홈런 파워',c(tv.pow)],['선구안',c(tv.eye)],['번트',cf('bunt',buntV(p,tv.con,tv.spd))],['좌투 상대',cf('vl',tv.con+L+o('vl',3)+rxD(p,'vl'))],['우투 상대',cf('vr',tv.con+Rr+o('vr',3)+rxD(p,'vr'))]]]);
    G2.push(['구종별 대응',PFAM_K.map(k=>[PFAM_L[k]+' 대응',cf('pf'+k,famV(p,k,tv.con,tv.pow,tv.eye))])]);
    G2.push(['주루',[['스피드',c(tv.spd)],['도루',cf('sb',sbV(p,tv.spd))],['주루 센스',cf('br',brV(p,tv.spd))]]]);
    const ds=dsubVals(p,tv.def), isC=p.pos==='C'; /* 세부 수비 능력(03b_def_sub): 경기·AI 평가와 같은 값. 종합 수비는 범위 40%·송구 30%·포구 30%의 평균 */
    G2.push(['수비',[['종합 수비',c(tv.def)],['수비 범위',cf('rng',ds.rng)],['반응 속도',cf('rea',ds.rng+reaOff(p))],['포구',cf('fld',ds.fld)],['송구 강도',cf('arm',ds.arm)],['송구 정확도',cf('acc',ds.arm+accOff(p))],...(isC?[['블로킹',cf('blk',tv.def+blkOff(p))],['도루 저지',cf('cs',catArm(Object.assign({},p,{r:Object.assign({},p.r,{def:tv.def})})))],['투수 리드',cf('lead',catLead(Object.assign({},p,{r:Object.assign({},p.r,{def:tv.def})})))]]:[['병살 처리',cf('dp',dpShow(p,tv.def))]])]]); } /* 포수 리드: 투수 전원의 결과에 더해진다 */
  else {
    const active=pitch.pitches.filter(x=>x.active);
    const held=pitch.pitches.filter(x=>!x.active);
    const L=p.th==='좌'?3:-2;
    G2.push(['투구',[['구속(km/h)',pitch.velo+'~'+pitch.max,'t'],['구위',c(tv.stf)],['무브먼트',cf('mv',(tv.stf+tv.ctl)/2+mvT(p))],['제구',c(tv.ctl)],['좌타 상대',cf('vl',tv.stf+L+o('vl',3)+rxD(p,'vl'))],['우타 상대',cf('vr',tv.stf-L/2+o('vr',3)+rxD(p,'vr'))],['견제',cf('hold',holdOf(p))],['퀵모션',cf('qk',quickV(p))]]]);
    G2.push(['구종',[...active,...held].map(x=>[
      reportPitchName(x.name)+(x===pitch.best?' · 결정구':x.active?'':' · 보유'),x.value
    ])]);
    G2.push(['투구 정보',[['투구 팔',p.th==='좌'?'좌완':'우완','t'],['타순 세 바퀴째',(()=>{ const n=pitch.activeCount, pn=clamp(1.6-.3*(n-2),.4,1.6); return `구종 ${n}개 · ${pn<=.7?'잘 버팀':pn<=1.1?'보통':'맞기 쉬움'}`; })(),'t']]]); }
  G2.push(['정신',rt2MindRows(p)]);
const batPlayWord=(p,tv)=>{ const v=(tv&&tv.vit!=null?tv.vit:(p.r.vit||52))*.55+recV(p)*.45; return v>=60?'풀타임 가능':v>=46?'가끔 휴식':'자주 휴식'; };
  const body=[[p.isP?'스태미나':'체력',c(p.isP?tv.sta:tv.vit)],['내구성',cf('dur',80-(clamp(medInj(p),.03,.42)-.03)/.39*60)],['회복력',cf('rec',recV(p))]];
  if(!p.isP)body.push(['출장 체력',batPlayWord(p,tv),'t']); /* cafe 1161 (owner 12-19): batter stamina stays out of OVR; its worth shows as how often he can play */
  if(showInjuryRisk&&!p.prospect&&p.retY==null)body.push(['부상 위험',injProfileRisk(p),'t']);
  G2.push(['체력·몸',body]);
  G2.push(['성향',tendRows(p,tv)]);
  const radar=!p.isP?[['컨택',c(tv.con),c(tf.con)],['파워',c(tv.pow),c(tf.pow)],['선구안',c(tv.eye),c(tf.eye)],['주루',c(tv.spd),c(tf.spd)],['수비',tv.def,tf.def],['체력',c(tv.vit),c(tf.vit)]]
    :[['구위',c(tv.stf),c(tf.stf)],['제구',c(tv.ctl),c(tf.ctl)],['스태미나',c(tv.sta),c(tf.sta)],['무브먼트',cf('mv',(tv.stf+tv.ctl)/2+mvT(p)),cf('mv',(tf.stf+tf.ctl)/2+mvT(p))],['구속(km/h)',velocityGrade(pitch.velo),velocityGrade(pitch.velo),pitch.velo+'~'+pitch.max],['결정구',pitch.best.value,pitch.best.value]];
  return rateViewSafe(p,{groups:G2,radar,pitch,exact:!!rp.exact}); }
/* 12-17 scout NaN: a missing or non-finite rating shows '-' (text row), never NaN or a number made from NaN; logged once per player */
const _rateViewWarn=new Set();
function rateViewSafe(p,d){ let bad=''; const ok=v=>typeof v!=='number'||Number.isFinite(v);
  for(const g of d.groups)g[1]=g[1].map(r=>{ if(r[2]||ok(r[1]))return r; bad=bad||r[0]; return [r[0],'-','t']; });
  d.radar=d.radar.map(r=>{ if(ok(r[1])&&ok(r[2]))return r; bad=bad||r[0]; return [r[0],ok(r[1])?r[1]:20,ok(r[2])?r[2]:20,r[3]??'-']; });
  if(bad&&p&&!_rateViewWarn.has(p.id)){ _rateViewWarn.add(p.id); try{ console.warn('rating not finite',p.id,bad); }catch(e){} }
  return d; }
/* 12-14: fastball speed as a km/h range (average ~ top) from the shown stuff (scouted for another club's pitcher) */
function veloRangeTxt(p,stf,unit='km'){ const vp=stf==null||stf===p.r.stf?p:{...p,r:{...p.r,stf}}; return veloOf(vp)+'~'+veloMax(vp)+unit; }
/* 12-14 성향 (owner: "당겨치기는 특성이지 능력치가 아니다"): words from the engine's own shares (48r sprayPullShare / batGbShare / pitGbLabel, play styles steal·buntPref)
   + this season's real share from the tracked balls in play (qb/qp: GB idx 7, pull idx 11). Never in sorting, compare tables, overall, potential or AI value */
function tendRows(p,tv){ let h=null; try{ h=seasonTotal(p,G.year,'1군'); }catch(e){} const q=h&&(p.isP?h.qp:h.qb), n=q&&q[0]>=20?q[0]:0, pc=i=>n?' · '+Math.round(q[i]/n*100)+'%':'';
  if(p.isP)return [['타구 유형',pitGbLabel(p)+pc(7),'t']];
  const pow=tv&&tv.pow!=null?tv.pow:p.r.pow, at=(h&&(h.sb||0)+(h.cs||0))||0, sh=(h&&h.sh)||0;
  return [['타구 방향',sprayLabel(sprayPullShare(p,pow))+pc(11),'t'],['타구 유형',batGbLabel(batGbShare(p,pow))+pc(7),'t'],['도루 시도',(playStyleHas(p,'steal')?'적극':'보통')+(at?' · '+at+'회':''),'t'],['번트 시도',(playStyleHas(p,'buntPref')?'적극':'보통')+(sh?' · '+sh+'회':''),'t']]; }
/* 정신(ratings-1213): 프로의식과 같이 승부처·꾸준함·큰 경기·적응력·리더십도 말로만 보인다(구단주 12-15: 히든 능력은 FM처럼 숫자 대신 말). 정확도는 성격과 같은 정보원(우리 선수는 감독·코치, 다른 구단은 담당 스카우트):
   오차가 크면 '같음'을 붙이고, 정보원이 없으면 '알 수 없음'. 에디터 '숨은 값 보기'만 실제 숫자 */
const RT2_MIND_W={cmp:['매우 강함','강한 편','보통','약한 편','매우 약함'],cns:['매우 꾸준함','꾸준한 편','보통','기복 있는 편','기복 심한 편'],big:['매우 강함','강한 편','보통','약한 편','매우 약함'],adp:['매우 빠름','빠른 편','보통','느린 편','매우 느림'],ld:['매우 좋음','좋은 편','보통','아쉬운 편','부족함']};
function rt2MindWord(k,e){ return RT2_MIND_W[k][e>=66?0:e>=57?1:e>=43?2:e>=34?3:4]; }
function rt2MindRows(p){
  // leadOf and initPers can fill missing fields. Viewing a report must not
  // freeze a player's leadership at the age and ability of the first view.
  if(!p.lead||!p.pers||p.mor==null)p={...p};
  initPers(p); const rd=mentalRead(p,'pro'), rev=typeof edrRevealOn==='function'&&edrRevealOn(), sd=rd.sd>=99?99:rd.sd*1.2; /* error of the report, internal points */
  const sh=(k,v)=>{ if(rev)return String(dv(v)); if(sd>=99)return '알 수 없음'; const e=v+hn('mrx'+k+(rd.src||'')+halfK(),p.id)*sd*.5; return rt2MindWord(k,e)+(rd.sd>=4?' 같음':''); };
  return [['프로의식',rev?String(dv(clamp(20+(persV(p,'pro')-4)/16*60,20,80))):rd.t,'t'],['승부처',sh('cmp',mentalRt(p)),'t'],['꾸준함',sh('cns',consRt(p)),'t'],['큰 경기',sh('big',bigRt(p)),'t'],['적응력',sh('adp',adaptRt(p)),'t'],['리더십',sh('ld',leadRt(p)),'t']]; } /* exact: 확인된 능력(정수 그대로). 아니면 5점 단위 스카우트 평가(dvG) */
/* Player charts use the report the viewer can see. A range is plotted at its
   midpoint. Neither SVG coordinates nor accessible text reveal the hidden grade. */
function radarReference(){ return dv20()?dvKbo(pcInv(63)):63; }
function radarKey(estimated,saved=false){
  const n=radarReference(), tip=(saved?'이적 시점에 저장된 평가입니다. ':'')+'바깥선에 가까울수록 높습니다. 점선은 1군 비교 기준 '+n+'입니다.'+(estimated?' 추정 범위는 중간값으로 그립니다.':'');
  return `<span class="small keep pf-rd-key${foRadarClassic?' rd-classic':''}" title="${tip}"><i class="k1"></i>${saved?'이적 당시':estimated?'추정':'현재'}<i class="k3"></i>1군 ${n}</span>`;
}
function radarField([label,v,,alias],rgLab,exact){
  const shown=String(alias??(rgLab?rgLab(v):dvG(v,exact))??'—');
  // Velocity is average to maximum in km/h. Rank and plot it from the
  // visible average. All other ranges are estimates on the rating scale.
  const speed=label==='구속(km/h)'&&/^(\d+)~\d+$/.exec(shown);
  const score=speed?dv(velocityGrade(+speed[1])):ratingMid(shown);
  return {label,shown,score,range:alias!=null||!!rgLab};
}
function profileRadar(ax,rgLab,exact){
  const cx=138, cy=123, R=92, small=dv20(), ref=radarReference();
  const unit=x=>clamp(small?(x-20)/60:x/100,0,1);
  const axes=ax.map((axis,i)=>{
    const {label,shown,score,range}=radarField(axis,rgLab,exact);
    const a=i*2*Math.PI/ax.length, sx=Math.sin(a), sy=-Math.cos(a);
    const xy=r=>[(cx+sx*R*r).toFixed(1),(cy+sy*R*r).toFixed(1)];
    return {label,shown,score,range,xy,sx,sy,point:xy(score==null?0:unit(score))};
  });
  const ring=r=>axes.map(x=>x.xy(r).join(',')).join(' ');
  const guide=[100,80,60,40,20].map(v=>`<polygon points="${ring(v/100)}" class="rd-ring" fill="var(--chart-${v})"/>`).join('');
  const spokes=`<g class="rd-spokes">${axes.map(({xy})=>`<path d="M${cx} ${cy} L${xy(1).join(' ')}"/>`).join('')}</g>`;
  const points=axes.every(x=>x.score!=null)?axes.map(x=>x.point.join(',')).join(' '):'';
  // Keep both reference strokes outside the player line. Native SVG scales
  // with the viewBox. The id uses only the plotted, public coordinates.
  const clipId=points&&!foRadarClassic?'rd-out-'+points.replace(/[., ]/g,'-'):'';
  const clip=clipId?`<defs><clipPath id="${clipId}"><path clip-rule="evenodd" d="M0 0H276V246H0Z M${points}Z"/></clipPath></defs>`:'';
  const area=points?`<polygon class="rd-area" points="${points}"/>`:'';
  const labels=axes.map(({label,shown,range,score,sx,sy,xy,point})=>{
    const pole=Math.abs(sx)<.01, x=pole?cx:cx+Math.sign(sx)*110;
    const y=pole?(sy<0?22:237):Math.round(cy+R*sy)-3;
    const color=score==null?'var(--dim)':ratingInk(score,small), [px,py]=point;
    const val=`class="rd-v${range?' rd-rg':''}" fill="${color}"`;
    const fit='textLength="52" lengthAdjust="spacingAndGlyphs"';
    const text=pole?`<text x="${x}" y="${y}" class="rd-n">${esc(label)}<tspan dx="6" ${val}>${esc(shown)}</tspan></text>`
      :`<text x="${x}" y="${y}" class="rd-n" ${label.length>=4?fit:''}>${esc(label)}</text><text x="${x}" y="${y+19}" ${val} ${shown.length>=6?fit:''}>${esc(shown)}</text>`;
    const dot=foRadarClassic&&!range&&score!=null?`<circle cx="${px}" cy="${py}" r="3.2"/>`:'';
    return `<g class="rd-axis"><title>${esc(label)} ${esc(shown)} · 1군 기준 ${ref}</title><path d="M${cx} ${cy} L${xy(1).join(' ')}"/>${dot}${text}</g>`;
  }).join('');
  const benchmark=ring(unit(ref));
  const summary=axes.map(x=>x.label+' '+x.shown).join(', ');
  return `<svg class="radar rd-big${foRadarClassic?' rd-classic':''}" viewBox="0 0 276 246" text-anchor="middle" role="img" aria-label="능력 차트 · ${small?'20–80':'100점'} · 1군 기준 ${ref} · ${esc(summary)}">
    ${guide}${foRadarClassic?'':spokes}${clip}<g${clipId?` clip-path="url(#${clipId})"`:''}><polygon class="rd-ref-edge" points="${benchmark}"/><polygon class="rd-ref" points="${benchmark}"/></g>
    ${area}${foRadarClassic?spokes:''}${labels}</svg>`;
}
function radarSVG(ax,showFut,big,rgLab,ex){
  if(big)return profileRadar(ax,rgLab,ex); /* No individual potential layer, owner 11-30. */
  const n=ax.length, cx=110, cy=104, R=78; const pt=(i,v)=>{ const a=-Math.PI/2+i*2*Math.PI/n, r=R*clamp((v-20)/60,0,1); return [cx+r*Math.cos(a),cy+r*Math.sin(a)]; };
  const ring=v=>ax.map((_,i)=>pt(i,v).map(x=>x.toFixed(1)).join(',')).join(' ');
  const poly=k=>ax.map((a,i)=>pt(i,a[k]).map(x=>x.toFixed(1)).join(',')).join(' ');
  const lab=ax.map((a,i)=>{ const [x,y]=pt(i,92); const anc=Math.abs(x-cx)<8?'middle':x>cx?'start':'end'; return `<text x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="${anc}" class="rd-l">${a[0]} <tspan fill="${rcol(Math.round(a[1]))}" font-weight="800">${a[3]!=null?esc(a[3]):dvG(a[1],ex)}</tspan></text>`; }).join('');
  return `<svg class="radar" viewBox="-30 0 280 208" role="img" aria-label="능력치 레이더">
    ${[35,50,65,80].map(v=>`<polygon points="${ring(v)}" fill="none" stroke="${v===50?'#55606e':'#2a333e'}" stroke-dasharray="${v===50?'3 3':''}"/>`).join('')}
    ${ax.map((_,i)=>{ const [x,y]=pt(i,80); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#2a333e"/>`; }).join('')}
    ${showFut?`<polygon points="${poly(2)}" fill="color-mix(in srgb, var(--chart-cmp) 8%, transparent)" stroke="var(--chart-cmp)" stroke-dasharray="4 3" stroke-width="1.4"/>`:''}
    <polygon points="${poly(1)}" fill="color-mix(in srgb, var(--acc) 28%, transparent)" stroke="var(--acc)" stroke-width="2"/>${lab}</svg>`; }
function growthSVG(p){ let ex=ovrMine(p); if(!ex)try{ ex=!!scoutReport(p).exact; }catch(e){} /* owner 12-12: the overall line is the true value, so only where our report is exact; else WAR bars only */ const H=ex?(p.oh||[]).slice(-10).filter(h=>h.y!==G.year).concat(hideOvr(p)?[]:[{y:G.year,o:Math.round(ovr(p))}]).slice(-10):[]; const wars=[...new Set(p.hist.filter(h=>h.src!=='import'&&h.lvl==='1군').map(h=>h.y))].sort().slice(-10).map(y=>({y,w:wOf(seasonTotal(p,y,'1군'),p)}));
  if(H.length<2&&wars.length<2)return ''; const ys=[...new Set([...H.map(x=>x.y),...wars.map(x=>x.y)])].sort((a,b)=>a-b); const W=300, Hh=120, x=y=>14+(ys.indexOf(y))*(W-28)/Math.max(1,ys.length-1);
  const oy=v=>Hh-14-(clamp(v,20,80)-20)/60*(Hh-30); const wy=v=>Hh-14-clamp(v,-2,10)/12*(Hh-30)-(Hh-30)*2/12;
  const bars=wars.map(w=>{ const y0=wy(0), y1=wy(w.w); return `<rect x="${(x(w.y)-7).toFixed(1)}" y="${Math.min(y0,y1).toFixed(1)}" width="14" height="${Math.abs(y1-y0).toFixed(1)}" fill="${w.w>=0?'color-mix(in srgb, var(--good) 33%, transparent)':'color-mix(in srgb, var(--bad) 33%, transparent)'}"/><text x="${x(w.y).toFixed(1)}" y="${(Math.min(y0,y1)-3).toFixed(1)}" text-anchor="middle" class="gr-w">${w.w.toFixed(1)}</text>`; }).join('');
  const line=H.length>=2?`<polyline points="${H.map(h=>`${x(h.y).toFixed(1)},${oy(h.o).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2.2"/>${H.map(h=>`<circle cx="${x(h.y).toFixed(1)}" cy="${oy(h.o).toFixed(1)}" r="3" fill="var(--acc)"/><text x="${x(h.y).toFixed(1)}" y="${(oy(h.o)-7).toFixed(1)}" text-anchor="middle" class="gr-o">${dv(h.o)}</text>`).join('')}`:'';
  return `<svg class="growth" viewBox="0 0 ${W} ${Hh+14}" role="img" aria-label="성장 추이">${bars}${line}${ys.map(y=>`<text x="${x(y).toFixed(1)}" y="${Hh+8}" text-anchor="middle" class="gr-y">${String(y).slice(2)}</text>`).join('')}</svg>
    <p class="small muted">${H.length>=2?'<span class="lg" style="background:var(--acc)"></span>종합 능력(해마다 겨울 기준) ':''}<span class="lg" style="background:color-mix(in srgb, var(--good) 55%, transparent)"></span>1군 WAR</p>`; }
/* 측정 데이터(트래킹): 능력치를 모르는 선수도 볼 수 있는 객관적 수치 */
function trackCard(p){ if(p.prospect)return ''; const T=trackOf(p); if(!T)return ''; const it=(l,v,sub)=>`<div class="kb"><span>${l}</span><b>${v}</b>${sub?`<i>${sub}</i>`:''}</div>`;
  const L=p.isP?[it('직구 평균',T.velo+'km/h','경기 계산 공통 구속'),it('직구 최고 상한',T.vmax+'km/h','평균 구속 기반 환산')]
    :[it('평균 타구속도',T.ev+'km/h',`최고 ${T.evmax}km/h`),it('강한 타구',T.hh+'%','능력 환산 추정'),it('헛스윙률',T.whiff+'%'),it('볼 스윙률',T.chase+'%'),it('1루 도달',T.run.toFixed(2)+'초'),it('송구 속도',T.arm+'km')];
  return `<section class="card"><div class="row between"><h2 class="sec">능력 환산 추정값</h2><span class="small muted">경기 기록이 아닌 핵심 능력 환산 추정</span></div><div class="trk">${L.join('')}</div></section>`; }
function detailCard(p){ const rp=leagueCurrentReport(p); if(hideOvr(p)||!rp.tools||!rp.tools.length)return ''; const shown=rp.exact?{...rp,tools:rp.tools.map(t=>({...t,cur:scoutToolValue(p,rp,t)}))}:rp; const d=detailOf(p,shown,true); const fut=false; /* owner 11-30: no per-ability potential (radar layer off) */
  /* 능력치 변화(FM 화살표): 우리 선수는 약 6개월 전 능력과 비교해 오른 항목은 ▲와 막대의 밝은 부분, 떨어진 항목은 ▼ */
  const OLD={}; let RT=''; const DL=p.team===G.user&&rp.exact?rDelta(p):null; if(DL&&rp.tools.some(t=>Math.abs(DL.d[t.k]||0)>=.5)){ RT=`${dsh(DL.from)} 대비`; const od=detailOf(p,{...rp,historicalTools:true,tools:shown.tools.map(t=>({...t,cur:t.cur-(DL.d[t.k]||0)}))}); for(const [,L] of od.groups)for(const [l,v,t] of L)if(!t)OLD[String(l).split(' · ')[0]]=v; }
  const bar=r=>{ const h=bar0(r), t=attrHelp(r[0]); return t&&!h.startsWith('<div class="dt" title=')?h.replace('<div class="dt"','<div class="dt" title="'+esc(t)+'"'):h; };
  const bar0=([l,v,t])=>t==='t'?`<div class="dt" title="${esc(attrHelp(l))}"><span>${esc(l)}</span><b class="dt-t">${esc(String(v))}</b></div>`:t==='n'||t==='i'?`<div class="dt" title="${esc(attrHelp(l)||(t==='n'?'성향: 좋고 나쁨이 없습니다':'낮을수록 구단에 유리합니다'))}"><span>${esc(l)}</span><b class="num" style="text-align:center;color:${t==='n'?'var(--ink)':rcol(100-v)}">${Math.round(v)}</b><span class="track"><span class="mid"></span><span class="now" style="width:${Math.round((v-20)/60*100)}%;--c:${t==='n'?'var(--dim)':rcol(100-v)}"></span></span></div>`:(()=>{ const o=OLD[String(l).split(' · ')[0]]; const dd=o!=null?dvG(v,d.exact)-dvG(o,d.exact):0; /* 화면에 보이는 숫자(rchip과 같은 기준)로 오르내림을 센다 */ const w=x=>Math.round((clamp(x,20,80)-20)/60*100);
    const ar=dd>=1?`<i class="dar up" title="${esc(RT)} ${dvG(o,d.exact)} → ${dvG(v,d.exact)}">▲${dd}</i>`:dd<=-1?`<i class="dar dn" title="${esc(RT)} ${dvG(o,d.exact)} → ${dvG(v,d.exact)}">▼${-dd}</i>`:'';
    const gb=dd>=1?`<span class="gain" style="left:${w(o)}%;width:${Math.max(1,w(v)-w(o))}%"></span>`:dd<=-1?`<span class="loss" style="left:${w(v)}%;width:${Math.max(1,w(o)-w(v))}%"></span>`:'';
    return `<div class="dt"><span>${esc(l)}</span><span class="dtv">${rchipG(v,d.exact)}${ar}</span><span class="track"><span class="mid"></span><span class="now" style="width:${w(dd>=1?o:v)}%;--c:${rcol(v)}"></span>${gb}</span></div>`; })();
  const gr=growthSVG(p);
  return `<section class="card"><div class="row between"><h2 class="sec">능력치</h2><span class="small muted">${rp.exact?'코치진 평가':'스카우트 추정'} ${hiI(`세부 항목은 핵심 능력치(${p.isP?'구위·제구·스태미나':'컨택·파워·선구안·주루·수비·체력'})에 선수마다 다른 모양을 더한 값이고, 경기 계산이 같은 값을 읽습니다. 100점 만점, 63이 1군 평균.${rp.exact?'':' 다른 구단 선수는 스카우트 추정이라 오차가 있습니다.'}`)}${scEyeTag(p,rp)}</span></div>
    <div class="dgrid"><div class="dradar">${radarSVG(d.radar,fut,false,null,d.exact)}<p class="small muted"><span class="lg" style="background:var(--acc)"></span>현재${fut?' <span class="lg" style="background:var(--chart-cmp)"></span>잠재력(점선)':''} · 점선 고리가 1군 평균(63)</p></div>
      <div class="dgroups">${d.groups.map(([h,L])=>`<div class="dg"><div class="eyebrow">${h}</div>${L.map(bar).join('')}</div>`).join('')}</div></div>
    ${RT?`<p class="small muted dleg"><i class="dar up">▲</i> 오른 항목 · <i class="dar dn">▼</i> 떨어진 항목 (${RT}, 막대의 밝은 부분이 오른 만큼)</p>`:''}
    ${gr?`<div class="eyebrow" style="margin-top:10px">성장 추이</div>${gr}`:''}</section>`; }


