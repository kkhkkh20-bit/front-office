/* Preferred plays. Stage 3 (owner 12-12): rolled from ratings on a per-player hash and stored once in p.sty (playStyleFill).
   first/cut/pull/oppo stay derived from the hidden values their effects read. The switch is for paired checks, never persisted. */
let PLAYER_STYLES=1, _playStyleLegacy=0;
const playStylesOn=()=>!!PLAYER_STYLES&&!_playStyleLegacy&&!(WORLD_BUILD>0);
const PLAY_STYLE={
  first:{l:'초구 공략',d:'초구 스윙과 장타가 조금 늘고 볼넷과 타석당 투구 수가 줄어듭니다.'},
  cut:{l:'끈질긴 타석',d:'파울로 공을 더 던지게 하고 볼넷이 늘며 삼진이 조금 줄어듭니다.'},
  pull:{l:'당겨치기',d:'당겨 친 타구가 늘어 당겨치는 쪽 수비 배치에 더 자주 걸립니다.'},
  oppo:{l:'밀어치기',d:'밀어 친 타구가 늘어 당겨치는 쪽 시프트의 반대편을 노립니다.'},
  bunt:{l:'번트 장인',d:'희생번트와 기습번트가 성공할 가능성이 높아집니다.'},
  run:{l:'적극 주루',d:'한 베이스 더 뛰려는 시도가 늘고 주루사 위험도 높아집니다.'},
  slide:{l:'거친 슬라이딩',d:'병살 연결을 막을 가능성이 높아지고 슬라이딩 부상 위험이 조금 늘어납니다.'},
  steal:{l:'도루 선호',d:'감독 판단으로 맡겼을 때 도루를 더 자주 시도합니다.'},
  dive:{l:'몸 날리는 수비',d:'더 넓은 범위의 타구를 잡지만 실책과 수비 피로가 조금 늘어납니다.'},
  arm:{l:'강견 과시',d:'외야 송구로 주자의 진루를 억제하지만 송구 실책 위험이 조금 늘어납니다.'},
  /* Stage 3 (owner 12-12: almost every player shows 2-4 traits). Each one changes a simulated probability (see playStyleRates and the hooks it names). */
  upper:{l:'어퍼스윙',d:'뜬공과 홈런이 늘지만 삼진과 내야 뜬공도 조금 늘어납니다.'},
  level:{l:'레벨스윙',d:'라인드라이브와 인플레이 안타가 늘고 삼진이 줄지만 홈런은 조금 줄어듭니다.'},
  contact:{l:'컨택 우선',d:'삼진이 크게 줄고 인플레이 안타가 조금 늘지만 홈런은 줄어듭니다.'},
  free:{l:'적극 스윙',d:'홈런이 조금 늘지만 삼진이 늘고 볼넷이 줄어듭니다.'},
  eye:{l:'선구안',d:'볼에 잘 속지 않아 볼넷이 늘고 삼진이 조금 줄어듭니다.'},
  spray:{l:'전방향 타격',d:'타구를 고르게 보내 수비 배치에 덜 걸리고 인플레이 안타가 조금 늘어납니다.'},
  buntPref:{l:'번트 선호',d:'작전 지시가 허용하면 희생번트를 더 자주 시도합니다.'},
  headfirst:{l:'1루 헤드퍼스트',d:'내야 땅볼 접전에서 1루로 몸을 던져 세이프가 조금 늘지만, 피로할수록 손가락·어깨 부상 위험이 커집니다.'},
  argue:{l:'판정 분쟁',d:'삼진 판정에 자주 항의하고 드물게 퇴장당합니다. 퇴장되면 그 경기에서 빠지고 팀 분위기가 조금 가라앉습니다.'},
  tagup:{l:'적극 태그업',d:'뜬공 아웃 때 태그업 진루를 더 자주 시도하고 홈 승부도 마다하지 않습니다.'},
  iron:{l:'강철 체력',d:'경기에 나설 때 쌓이는 피로가 덜해 연속 출장에 강합니다.'},
  block:{l:'블로킹 장인',d:'포수로 나서면 폭투와 포일이 줄어듭니다.'},
  cthrow:{l:'저격 포수',d:'포수 송구가 강해 상대가 도루를 덜 시도하고 성공률도 낮아집니다.'},
  gbp:{l:'땅볼 유도',d:'땅볼이 많아 피홈런과 장타가 줄고 병살이 늘어납니다.'},
  fbp:{l:'뜬공 투수',d:'뜬공이 많아 병살은 적고 피홈런 위험이 조금 큽니다.'},
  nibble:{l:'코너 공략',d:'스트라이크 존 구석을 노려 피홈런이 줄지만 볼넷이 늘어납니다.'},
  attack:{l:'정면 승부',d:'볼넷이 줄지만 한가운데 몰린 공이 장타로 이어지기도 합니다.'},
  workhorse:{l:'이닝이터',d:'투구 수가 많아져도 구위가 덜 떨어집니다.'},
  pickoff:{l:'견제 장인',d:'견제와 퀵모션이 좋아 상대가 도루를 덜 시도합니다.'},
  mix:{l:'다양한 볼배합',d:'구종을 고르게 섞어 타순이 돌아도 타자가 덜 익숙해집니다.'},
  kArtist:{l:'결정구 보유',d:'완성도 높은 변화구로 삼진을 더 잡아냅니다.'},
  /* owner 12-12 additions. Pitch-level ones act in the pitch engine (46e peSetup/peResolve via playStylePESetup/playStylePEAnchor). */
  guess:{l:'게스 히팅',d:'노린 공이 오면 강하게 받아쳐 장타가 늘지만, 빗나가면 삼진과 빗맞은 타구가 늘어납니다.'},
  take:{l:'공 지켜보기',d:'초반 공을 지켜봐 타석당 투구 수와 볼넷이 늘지만 루킹 삼진도 늘어납니다.'},
  rattle:{l:'투수 흔들기',d:'리드를 크게 잡아 견제를 많이 끌어내고 투수의 제구를 흔들지만 견제사도 늘어납니다.'},
  homeThrow:{l:'홈 보살 선호',d:'외야에서 홈으로 자주 던져 홈 보살이 늘지만 그 사이 다른 주자가 한 베이스 더 가기도 합니다.'},
  hiball:{l:'2스트라이크 하이볼',d:'포수로 나서면 2스트라이크 뒤 높은 직구를 요구해 삼진이 늘지만 몰리면 장타를 맞습니다.'},
  outside:{l:'바깥쪽 승부',d:'포수로 나서면 바깥쪽 코스를 주로 요구해 피홈런이 줄지만 볼넷이 조금 늘어납니다.'},
  weakspot:{l:'약점 파고들기',d:'포수로 나서면 타자가 약한 구종을 더 자주 요구해 강한 타구와 피홈런이 줄어듭니다.'},
  chatter:{l:'타자 흔들기',d:'포수로 나서면 타자에게 말을 걸어 집중을 흐트러뜨려 유인구에 더 속게 만듭니다.'},
  fbPref:{l:'직구 선호',d:'직구 비중이 높아 볼넷이 줄지만 타자가 노리기 쉬워 피홈런이 조금 늘어납니다.'}
};
const PLAY_STYLE_MAX=4;
/* Owner 12-12: traits are rolled per player, weighted by that player's ratings, and stored once (p.sty).
   Roll = pure hash per player and trait (rngHash, never the main R()); the chance follows the ratings at assignment.
   Opposite pairs share one roll. Most players get 1-3, some none. */
const _psZ=(v,m=50,s=12)=>((v??m)-m)/s;
const psChance=(base,z)=>clamp(base*Math.exp(z),0,.8);
function playStyleCands(p){
  const r=p.r||{}, h=k=>hn(k,p.id), z=_psZ;
  if(p.isP){ const own=pitchOwnK(p), g=gbT(p);
    return [[['gbp',psChance(.16,g*.9)],['fbp',psChance(.16,-g*.9)]],
      [['nibble',psChance(.1,z(r.ctl)*.6-z(r.stf)*.5)],['attack',psChance(.1,z(r.stf)*.6+z(r.ctl)*.2)]],
      ['fbPref',psChance(.1,h('dtfb')*.6+z(r.stf)*.3)],['workhorse',psChance(.1,z(r.sta,55,10)*.9)],['pickoff',psChance(.08,h('dthold')*.8)],
      ['mix',own.length>=4?psChance(.14,h('stmix')*.4):0],['kArtist',psChance(.1,z(r.stf,55,10)*.6+(Math.max(...own.map(k=>h('dtp'+k)))-.9)*.5)]];
  }
  const OF=['LF','CF','RF'].includes(p.pos), C=p.pos==='C', field=p.pos!=='DH', armZ=trt(p,'arm')/4*.7+z(r.def)*.3, temp=(persV(p,'temp')-12)/8;
  const A=[[['upper',psChance(.12,(z(r.pow)-z(r.con))*.9-h('bgb')*.4)],['level',psChance(.12,(z(r.con)-z(r.pow))*.9+h('bgb')*.4)]],
    [['contact',psChance(.09,z(r.con,55,10)*.8+h('dtk')*.3)],['free',psChance(.09,(z(r.pow)-z(r.con))*.5-z(r.eye)*.7)]],
    ['eye',psChance(.08,z(r.eye,55,10)*.9)],['take',psChance(.07,z(r.eye)*.7+h('dtapproach')*.4)],['guess',psChance(.06,z(r.pow)*.6-z(r.con)*.3)],
    ['spray',psChance(.07,z(r.con,55,12)*.8-Math.abs(h('pull'))*.4)],
    ['bunt',psChance(.06,z(r.con)*.4+z(r.spd,55)*.6-z(r.pow)*.6)],['buntPref',psChance(.06,z(r.spd,55)*.5-z(r.pow)*.8)],
    ['run',psChance(.07,z(r.spd,55,10)*.7+h('dtbr')*.4)],['steal',psChance(.07,z(r.spd,58,9)*.9+h('dtsb')*.3)],['slide',psChance(.05,z(r.pow)*.4-h('dtdp')*.4)],
    ['headfirst',psChance(.05,z(r.spd,55)*.6+temp*.3)],['tagup',psChance(.05,z(r.spd)*.5+h('dtbr')*.5)],['rattle',psChance(.06,z(r.spd,60,10)*.8)],
    ['argue',psChance(.05,temp*.9)],['iron',psChance(.05,z(r.vit,52,10)*.9+h('stiron')*.3)]];
  if(field)A.push(['dive',psChance(.07,z(r.def,55,10)*.5+trt(p,'rng')/4*.5)]);
  if(OF)A.push(['arm',psChance(.12,armZ)],['homeThrow',psChance(.08,armZ*.8)]);
  if(C)A.push(['block',psChance(.18,h('dtcat')*.7)],['cthrow',psChance(.18,trt(p,'arm')/4*.7)],['hiball',psChance(.12,0)],['outside',psChance(.12,0)],['weakspot',psChance(.12,h('dtlead')*.6)],['chatter',psChance(.1,temp*.5)]);
  return A;
}
/* The roll itself: same player -> same result; only the chances depend on ratings. */
function playStyleRoll(p){
  if(!p||!Number.isFinite(p.id))return [];
  const fixed=p.isP?[]:playStyleFixed(p), hit=[], U=k=>rngHash('trait3',p.id,k)/4294967296;
  for(const c of playStyleCands(p)){
    if(Array.isArray(c[0])){ const [[a,pa],[b,pb]]=c, u=U(a+'/'+b); if(u<pa)hit.push([a,u/pa]); else if(u<pa+pb)hit.push([b,(u-pa)/pb]); }
    else { const u=U(c[0]); if(u<c[1])hit.push([c[0],u/c[1]]); }
  }
  hit.sort((x,y)=>x[1]-y[1]||x[0].localeCompare(y[0],'en'));
  return hit.filter(([k])=>!playStyleClash(fixed,k)).slice(0,Math.max(0,PLAY_STYLE_MAX-fixed.length)).map(x=>x[0]);
}
/* A rolled trait never contradicts a hidden-value one (first-pitch swinger vs patient hitter; pull/opposite vs all-fields). */
const playStyleClash=(fixed,k)=>(k==='take'||k==='eye')&&fixed.includes('first')||k==='spray'&&(fixed.includes('pull')||fixed.includes('oppo'));
/* Store once: new worlds (after buildWorld), loaded saves (migrateDraft) and players created later (each advance). Idempotent, RNG-free. */
/* Player ids are local to a world. A temporary game may use the same ids
   before the original roster's first advance. Keep the traits first shown
   through edits and roster copies, without retaining discarded worlds. */
const _psSeen=new WeakMap();
function playStylePending(){
  if(!G)return null;
  let seen=_psSeen.get(G);
  if(!seen||seen.size>20000)_psSeen.set(G,seen=new Map());
  return seen;
}
function playStyleFill(reset){
  if(!G||!G.players||WORLD_BUILD>0)return 0;
  const seen=reset?null:_psSeen.get(G); let n=0;
  for(const p of Object.values(G.players))if(p&&Number.isFinite(p.id)&&!Array.isArray(p.sty)){ p.sty=seen?.get(p.id)??playStyleRoll(p); n++; }
  _psSeen.delete(G); return n;
}
const _playStyleCache=new WeakMap();
/* first/cut/pull/oppo stay derived from the hidden values their batting/spray effects read (batterPlatePreference/batterSprayPreference). */
function playStyleFixed(p){
  const out=[],patience=plateOf(p),pull=pullOf(p);
  if(Math.abs(patience)>=1.15)out.push(patience<0?'first':'cut');
  if(Math.abs(pull)>=1.15)out.push(pull>0?'pull':'oppo');
  return out;
}
function playStyles(p){
  if(!p||!Number.isFinite(p.id))return [];
  const stored=Array.isArray(p.sty), seen=stored?null:playStylePending();
  const c=_playStyleCache.get(p); if(c&&c.seen===seen&&c.sty===p.sty&&c.rsStyle===p.rsStyle&&(!p.rsStyle||c.pull===p.rx?.pull)&&c.pos===p.pos&&c.isP===p.isP)return c.v;
  const fixed=p.isP?[]:playStyleFixed(p), rolled=stored?p.sty:seen?.get(p.id)??playStyleRoll(p);
  if(seen)seen.set(p.id,rolled);
  const v=Object.freeze([...fixed,...rolled.filter(k=>PLAY_STYLE[k]&&!fixed.includes(k)&&!playStyleClash(fixed,k)&&(!p.isP)===!PS_PIT[k])].slice(0,PLAY_STYLE_MAX));
  _playStyleCache.set(p,{seen,sty:p.sty,rsStyle:p.rsStyle,pull:p.rx?.pull,pos:p.pos,isP:p.isP,v}); return v;
}
const PS_PIT={gbp:1,fbp:1,nibble:1,attack:1,fbPref:1,workhorse:1,pickoff:1,mix:1,kArtist:1};
function playStyleHas(p,k){ return !!p&&playStylesOn()&&playStyles(p).includes(k); }
function playStyleConflict(p,x){
  if(!p||p.isP||!x)return '';
  if(x.ap===0&&playStyles(p).includes('first'))return '초구 공략 · 신중한 접근과 성향이 다릅니다';
  if(x.ap===2&&playStyles(p).includes('cut'))return '끈질긴 타석 · 적극적인 접근과 성향이 다릅니다';
  if(x.st===0&&playStyles(p).includes('steal'))return '도루 선호 · 도루 금지를 우선합니다';
  if(x.bu===0&&playStyles(p).includes('bunt'))return '번트 장인 · 번트 금지를 우선합니다';
  if(x.bu===0&&playStyles(p).includes('buntPref'))return '번트 선호 · 번트 금지를 우선합니다';
  if(x.ap===2&&playStyles(p).includes('take'))return '공 지켜보기 · 적극적인 접근과 성향이 다릅니다';
  if(x.ap===0&&playStyles(p).includes('free'))return '적극 스윙 · 신중한 접근과 성향이 다릅니다';
  return '';
}

/* Per-game counters are committed only with applyGame, alongside the existing box.
   Queries and simulations not applied to the league never write player saves. */
function playStyleEvent(side,p,k,n=1){
  if(!playStylesOn()||!side||!p)return;
  const M=side.playStyleEvents||(side.playStyleEvents=new Map());
  let x=M.get(p.id); if(!x)M.set(p.id,x={}); x[k]=(x[k]||0)+n;
}
function playStyleSteal(s,r,value,pi){
  if(!playStyleHas(r,'steal')||pi===0||pi===2||gpLevel(s,'st')===0)return value;
  let small=50; try{ small=mgrFx(s.tid)?.small??50; }catch(e){}
  return value*(1.26+clamp(small,0,100)*.0016);
}
/* Review 12-12: a slide (and its injury exposure) happens only on a real double-play try at 2nd (u<chance).
   A broken-up DP returns truthy with _psDpBreak set: the caller records the force out at 2nd with the batter safe at 1st
   on the same draw, so no branch the no-trait game would not have run consumes main R(). */
let _psDpBreak=false;
function playStyleDPRoll(u,chance,r,bs){
  _psDpBreak=false;
  if(!playStyleHas(r,'slide'))return u<chance;
  if(!(u<chance))return false;
  playStyleEvent(bs,r,'slideTry');
  const x=bs?.box?.get(r.id); if(x)x.roughSlides=(x.roughSlides||0)+1;
  if(u>=chance*.82){ playStyleEvent(bs,r,'dpBreak'); _psDpBreak=true; }
  return true;
}
/* review 12-12: diving outs only (46d bxPA dive); dz[14] also holds STOP plays */
function playStyleDiveOuts(s,p){ return s?.bx?.get(p.id)?.dive||0; }
function playStyleFatigue(s,p){ return (playStyleHas(p,'dive')?Math.min(1.5,playStyleDiveOuts(s,p)*.18):0)-(playStyleHas(p,'iron')?1.2:0); }
function playStyleGameStats(S,pbp,onlyId=null){
  if(!playStylesOn())return;
  /* A departure during a rain suspension credits just that player. Mood
     and all remaining players still wait for the completed game. */
  if(onlyId==null)playStyleEjectMood(S);
  const M=new Map(), add=(id,k,n)=>{ if(!n||onlyId!=null&&id!==onlyId)return; let o=M.get(id); if(!o)M.set(id,o={});o[k]=(o[k]||0)+n; };
  for(const s of [S.h,S.a]){
    for(const [id,x] of s.playStyleEvents||[])for(const k in x)add(id,k,x[k]);
    for(const [id,x] of s.bx||[]){ const p=G.players[id]; if(!p||p.isP)continue; add(id,'diveOut',playStyleDiveOuts(s,p)); }
    for(const [id,rows] of s.fd||[]){ const p=G.players[id]; if(!p||p.isP)continue;
      for(const pos of ['LF','CF','RF'])add(id,'armError',rows[pos]?.e||0);
    }
  }
  for(const r of pbp){
    const n=r[22]?.n, p=twAs(S[r[0]%2?'h':'a'],G.players[r[1]]), o=r[3]; if(n==null||!p||p.isP)continue;
    add(p.id,'pa',1);add(p.id,'pitches',n);
    /* The replay builder also emits one-pitch records. Only a simulated delivery can
       contribute a first-pitch AB, including when replay storage was disabled. */
    if(n===1&&(r[22].first||r[15]?.simulated&&r[15].pitches?.length===1)&&
       ['1B','2B','3B','HR','OUT','DP'].includes(o)&&gamePA(r).ab){
      add(p.id,'firstAB',1);if(['1B','2B','3B','HR'].includes(o))add(p.id,'firstH',1);
    }
    const bunt=r[18]?.bunt; if(bunt){add(p.id,'buntTry',1);if(bunt==='sac'||bunt==='hit')add(p.id,'buntOK',1);}
  }
  for(const [id,x] of M){ const p=twAs(S.h,twAs(S.a,G.players[id]));if(!p||p.isP)continue;
    const a=p.playStyleStats?.y===G.year?p.playStyleStats:(p.playStyleStats={y:G.year});
    for(const k in x)a[k]=(a[k]||0)+x[k];
  }
}

/* A new automatic steal must not add a success draw to the main stream.
   Replay the old attempt's draw; only a newly created success uses a side seed. */
let _playStyleStealExtra=null;
function playStyleStealTry(s,r,fn,outs=0){
  _playStyleStealExtra=null;if(!playStyleHas(r,'steal'))return fn();
  /* review 12-12: with two outs a caught stealing would end the half and skip the PA's main draws: keep the no-trait decision */
  if(outs>=2){ _playStyleLegacy++; try{ return fn(); }finally{ _playStyleLegacy--; } }
  const original=FO_RNG,next=original||FO_RNG0,draws=[];let prior;
  _playStyleLegacy++;FO_RNG=()=>{const u=next();draws.push(u);return u;};
  try{prior=fn();}finally{FO_RNG=original;_playStyleLegacy--;}
  if(!draws.length)return prior;
  const key=rngHash('styles-steal1211',r.id,SIMDAY,...draws);
  const result=withRng(key,()=>{const side=FO_RNG;let i=0;FO_RNG=()=>i<draws.length?draws[i++]:side();try{return fn();}finally{FO_RNG=side;}});
  if(!prior&&result)_playStyleStealExtra=key;return result;
}
function playStyleStealRoll(manual){const key=_playStyleStealExtra;_playStyleStealExtra=null;return key!=null&&!manual?withRng(key,R):R();}
/* A newly created steal of third can enable a second-base attempt. The real
   and called-off flows share these tags and leave the original main draws intact. */
function playStyleStealFollow(seed,tag,fn){return seed!=null?withRng(rngHash('styles-follow1211',seed,tag),fn):fn();}

/* ===== Stage 3 effects (owner 12-12). Thresholds/multipliers on existing draws only; new randomness is keyed (withRng). ===== */
/* Per-PA rates in outcome(): batter swing path / approach, pitcher command. */
/* Double-edged (owner 12-12, FM preferred-moves rule): f = how well the player's ratings support the trait, -1..1.
   The upside scales with f, so a trait rolled onto a player who lacks the required ratings costs him. */
function playStyleRates(b,p,fs){
  const B=playStyles(b),P=p&&p.isP?playStyles(p):[]; let bb=1,k=1,hr=1,bab=0; const f=x=>psFit(b,x), g=x=>psFit(p,x);
  if(B.includes('upper')){hr*=1+.10*f('upper');k*=1.05;bab-=.004;}
  if(B.includes('level')){hr*=.92;k*=1-.04*f('level');bab+=.004*f('level');}
  if(B.includes('contact')){k*=.92-.04*f('contact');hr*=.94;bab+=.003*f('contact');}
  if(B.includes('free')){k*=1.08;bb*=.88;hr*=1+.06*f('free');}
  if(B.includes('eye')){bb*=1+.08*f('eye');k*=1-.02*f('eye');}
  if(B.includes('spray'))bab+=.003*f('spray');
  if(B.includes('headfirst'))bab+=.0015*f('headfirst');
  if(B.includes('upper')&&B.includes('pull'))hr*=1.04; if(B.includes('level')&&B.includes('oppo'))bab+=.002; /* synergies */
  if(P.includes('nibble')){bb*=1.08-.04*g('nibble');hr*=.94-.03*g('nibble');}
  if(P.includes('attack')){bb*=.9;hr*=1.06-.06*g('attack');}
  if(P.includes('gbp'))hr*=.95; if(P.includes('fbp'))hr*=1.04; if(P.includes('kArtist'))k*=1+.04*g('kArtist');
  if(fs?.psRattle){ const m=psMind(p); bb*=1+.04*m;k*=1-.03*m;hr*=1+.02*m; } /* a rattling runner distracts the pitcher, more so a shaky one */
  return {bb,k,hr,bab};
}
/* Opponent mental (mentalOf, -2.2..2.2): rattling works more on a low-mental pitcher or batter. */
const psMind=q=>q?clamp(1-mentalOf(q)*.35,.4,1.7):1;
/* Launch angle shift (degrees) for the physics model; the classic mix reads its sign. */
function playStyleLa(b,p){ if(!playStylesOn())return 0; return (playStyleHas(b,'upper')?2.5:playStyleHas(b,'level')?-1.5:0)+(playStyleHas(p,'gbp')?-1.5:playStyleHas(p,'fbp')?1.5:0); }
const playStyleBunt=b=>playStyleHas(b,'buntPref')?1.6:1;
const playStyleFp=(p,v)=>playStyleHas(p,'workhorse')?v*.85:v;
const playStyleTto=p=>playStyleHas(p,'mix')?.75:1;
const playStylePick=p=>playStyleHas(p,'pickoff')?.8:1;
const playStyleWP=fs=>playStyleHas(fielderAt(fs,'C'),'block')?.85:1;
const playStylePB=c=>playStyleHas(c,'block')?.75:1;
const playStyleCArm=c=>playStyleHas(c,'cthrow')?4:0;
/* After a resolved PA: head-first slides on close infield grounders, call arguments / ejection after a strikeout. */
const PS_IF={P:1,C:1,'1B':1,'2B':1,'3B':1,SS:1};
function playStyleAfterPA(bs,b,o,bip,half,inn,n,ev,fs){
  if(!playStylesOn()||!bs||!b)return;
  const c=fs&&fielderAt(fs,'C'); if(c&&c!==b&&playStyleHas(c,'chatter')&&ev&&ev.length<400&&rngHash('style-chat1212',c.id,b.id,SIMDAY,half,n)/4294967296<.03)ev.push({h:half,t:`${c.name} 포수가 타석의 ${b.name}에게 말을 걸며 신경을 건드립니다`});
  if(bip&&bip.t==='GB'&&PS_IF[bip.pos]&&(o==='1B'||o==='OUT')&&playStyleHas(b,'headfirst')&&rngHash('style-hf1212',b.id,SIMDAY,bs.tid,half,n)/4294967296<(o==='1B'?.45:.2)){
    const x=bs.box?.get(b.id); if(x)x.hfSlides=(x.hfSlides||0)+1; playStyleEvent(bs,b,'hfSlide');
  }
  if(o==='K'&&playStyleHas(b,'argue')&&!bs.farm){
    const u=withRng(rngHash('style-argue1212',b.id,SIMDAY,bs.tid,half,n),()=>[R(),R()]); if(u[0]>=.16)return;
    playStyleEvent(bs,b,'argue');
    const q=u[1]<.08?playStyleEject(bs,b):null;
    if(ev&&ev.length<400)ev.push({h:half,t:q?`퇴장: ${b.name}, 삼진 판정에 거세게 항의하다 퇴장 명령을 받습니다. ${q.name}이(가) 대신 들어갑니다`:`판정 항의: ${b.name}, 삼진 판정에 불만을 드러냅니다`});
    // The disputed strikeout still belongs to this hitter. The replacement
    // takes over only after that PA has been written to the play log.
    if(q){ playStyleEvent(bs,b,'eject'); bs.changes?.push({at:n+1,half,lineup:bs.order.map((p,o)=>({id:p.id,n:p.name,o,pos:bs.posOf[p.id]}))}); }
  }
}
/* Ejection = the same swap a pinch hitter uses (47_mgr_style phSub). No eligible bench player: a warning only. */
function playStyleEject(bs,b){
  const i=bs.order.indexOf(b), pos=bs.posOf[b.id]; if(i<0||!pos||!bs.bench)return null; let best=null; const D=new Map();
  for(const q of bs.bench){ if(q.isP||!healthy(q)||bs.order.includes(q)||bs.out.includes(q)||pos==='C'&&!isC(q))continue;
    const pl=DFX_GRP[pos]&&dfxOn()?dfxPlan(bs,b,q,D,3):null; /* 12-17 대수비: same group before an emergency glove, fielders may slide */
    const g=pos==='DH'?offV(q):pl?pl.sc+offV(q)*.3:defAt(q,pos)+offV(q)*.3; if(!best||(pl&&best.pl?pl.cls<best.pl.cls||(pl.cls===best.pl.cls&&g>best.g):g>best.g))best={q,g,pl}; }
  if(!best)return null; const q=best.q;
  (bs.outI=bs.outI||{})[b.id]=i; (bs.subIn=bs.subIn||{})[q.id]=i; bs.order[i]=q; bs.posOf[q.id]=pos; bs.out.push(b); bs.bench.splice(bs.bench.indexOf(q),1); bs.box.set(q.id,bz()); if(best.pl)dfxSet(bs,best.pl);
  bs.defv=sideDefV(bs); sideTraits(bs); return q;
}
/* Committed with applyGame: an ejection costs the player and (a little) his teammates in that game some mood. */
function playStyleEjectMood(S){
  for(const s of [S.h,S.a])for(const [id,x] of s.playStyleEvents||[]){ if(!x.eject)continue; const p=G.players[id]; if(p)p.mor=clamp((p.mor??60)-2*x.eject,0,100);
    for(const q of [...(s.order||[]),...(s.out||[])]){ const t=G.players[q.id]; if(t&&t.id!==id&&!t.isP)t.mor=clamp((t.mor??60)-.5*x.eject,0,100); } }
}

/* ===== Pitch-engine traits (owner 12-12). A PA where one applies is played through the pitch engine on its side stream (like the
   first-pitch / patient batters), so the main R() count per PA is unchanged. Setup shapes location and pitch selection; anchor moves the result. ===== */
const PS_PE_BAT=['guess','take'], PS_PE_C=['hiball','outside','weakspot','chatter'];
function playStylePE(b,p,fs){ if(!playStylesOn())return false; const c=fs&&fielderAt(fs,'C');
  return PS_PE_BAT.some(k=>playStyleHas(b,k))||playStyleHas(p,'fbPref')||!!c&&PS_PE_C.some(k=>playStyleHas(c,k)); }
function playStylePESetup(S,b,p,fs){ if(!playStylesOn())return; const c=fs&&fielderAt(fs,'C'), fbW=m=>{ const W=peOwnMix(S); for(let cc=0;cc<12;cc++)if(m(cc))for(let t=0;t<S.T;t++)if(S.fb[t])W[cc][t]*=m(cc); };
  if(playStyleHas(b,'guess'))for(let cc=0;cc<12;cc++){ const bb=(cc/3)|0, s=cc%3; if(s<2)S.szM[cc]*=1.15; S.cqC[cc]+=bb>s?.08:s===2?-.06:0; }
  if(playStyleHas(b,'take'))for(let cc=0;cc<12;cc++)if(cc%3<2){ S.szM[cc]*=.8; S.soM[cc]*=.85; }
  if(playStyleHas(p,'fbPref'))fbW(()=>1.5);
  const high=playStyleHas(c,'hiball'), away=playStyleHas(c,'outside'), weak=playStyleHas(c,'weakspot');
  if(high){ fbW(cc=>cc%3===2?1.4:0); for(let cc=2;cc<12;cc+=3)S.zlC[cc]-=.12; }
  if(away)for(let cc=0;cc<12;cc++)S.zlC[cc]-=.06;
  if(peOn()){
    /* Shape swings before the solve. playStyleRates already changes the PA targets. */
    if(playStyleHas(b,'free'))for(let cc=0;cc<12;cc++)if(cc%3<2){ S.szM[cc]*=1.06; S.soM[cc]*=1.06; }
    if(playStyleHas(b,'eye')){ const m=1-.06*psFit(b,'eye'); for(let cc=0;cc<12;cc++)S.soM[cc]*=m; }
    if(playStyleHas(p,'nibble'))S.center=-.16;
    if(playStyleHas(p,'attack'))S.center=.16;
    S.highFB=high; S.away=away; S.weakSpot=weak;
    /* A uniform cqC shift disappears in peCQNorm. Apply these absolute
       contact effects on non-HR contact only. HR has its own anchor. */
    S.cqBase=(away?-.04:0)+(weak?-.05:0);
  }
  if(c&&playStyleHas(c,'chatter'))for(let cc=0;cc<12;cc++)S.soM[cc]*=1.05;
}
function playStylePEAnchor(A,b,p,fs){ if(!playStylesOn())return; const c=fs&&fielderAt(fs,'C');
  if(playStyleHas(b,'guess')){const f=psFit(b,'guess');A.k*=1.06-.03*f;A.hrA*=1+.1*f;A.bb*=.95;}
  if(playStyleHas(b,'take')){A.bb*=1+.08*psFit(b,'take');A.k*=1.03;}
  if(playStyleHas(p,'fbPref')){A.bb*=.96;A.k*=.98;A.hrA*=1.03-.05*psFit(p,'fbPref');}
  if(c&&playStyleHas(c,'hiball')){A.k*=1.03;A.hrA*=1.03;}
  if(c&&playStyleHas(c,'outside')){A.hrA*=.95;A.bb*=1.04;}
  if(c&&playStyleHas(c,'weakspot')){A.k*=1.03;A.hrA*=.97;}
  if(c&&playStyleHas(c,'chatter')){const m=psMind(b);A.k*=1+.02*m;A.bb*=1-.02*m;}
}
const playStylePEKey=fs=>playStylesOn()&&fs?'|'+(fielderAt(fs,'C')?.id??''):'';
/* Pickoff outs (06_game cR('pk') side stream): a rattling runner draws more throws and is picked off more; a pickoff artist picks off more. */
function playStylePkM(r,p){ return (playStyleHas(r,'rattle')?1.5:1)*(playStyleHas(p,'pickoff')?1.25:1); }
const playStyleRattle=base=>playStylesOn()&&base.slice(0,2).some(r=>r&&playStyleHas(r,'rattle'));

/* ===== Trait guide (owner 12-12, FM preferred moves): required ratings (r), fit positions (g good / b bad), game-plan fit (plan). ===== */
const PS_RL={con:'컨택',pow:'파워',eye:'선구',spd:'주력',def:'수비',stf:'구위',ctl:'제구',sta:'체력',arm:'송구'};
const PS_REQ={upper:['pow'],level:['con'],contact:['con'],free:['pow'],eye:['eye'],take:['eye'],guess:['con','eye'],spray:['con'],bunt:['con'],buntPref:['con','spd'],
  headfirst:['spd'],run:['spd'],steal:['spd'],tagup:['spd'],rattle:['spd'],dive:['def'],arm:['arm'],homeThrow:['arm'],nibble:['ctl'],attack:['stf'],fbPref:['stf'],kArtist:['stf'],workhorse:['sta'],pickoff:['ctl'],block:['def'],cthrow:['arm']};
function psRating(p,x){ const r=p?.r||{}; return x==='arm'?(r.def??50)*.4+(50+trt(p,'arm')*2)*.6:r[x]; }
/* -1..1: 52 is an ordinary regular; +-15 is full support / full mismatch. No requirement -> 0 (neutral). */
function psFit(p,k){ const q=PS_REQ[k]; if(!p||!q)return 0; return clamp(q.reduce((s,x)=>s+((psRating(p,x)??52)-52)/15,0)/q.length,-1,1); }
const PS_POS={dive:{g:'유격수·중견수·2루수',b:'1루수·포수'},arm:{g:'우익수·중견수',b:'좌익수'},homeThrow:{g:'우익수·중견수',b:'좌익수'},block:{g:'포수'},cthrow:{g:'포수'},
  hiball:{g:'포수'},outside:{g:'포수'},weakspot:{g:'포수'},chatter:{g:'포수'},steal:{g:'중견수·유격수·2루수',b:'포수·1루수'},slide:{b:'포수'},iron:{g:'포수·유격수'},headfirst:{b:'포수'}};
const PS_PLAN={bunt:'스몰볼 감독·번트 적극과 잘 맞음',buntPref:'스몰볼 감독·번트 적극과 잘 맞고 번트 금지와 충돌',steal:'도루 적극과 잘 맞고 도루 금지와 충돌',run:'스몰볼 감독과 잘 맞음',
  first:'적극적 접근과 잘 맞고 신중한 접근과 충돌',cut:'신중한 접근과 잘 맞고 적극적 접근과 충돌',take:'신중한 접근과 잘 맞고 적극적 접근과 충돌',eye:'신중한 접근과 잘 맞음',
  free:'적극적 접근과 잘 맞고 신중한 접근과 충돌',guess:'적극적 접근과 잘 맞음',upper:'빅볼 감독과 잘 맞음',level:'스몰볼 감독과 잘 맞음',rattle:'도루 적극과 잘 맞음',tagup:'스몰볼 감독과 잘 맞음',
  workhorse:'투구 수 한도를 넉넉히 둘 때 잘 맞음',pull:'당겨치는 쪽 수비 배치 상대에게 불리',oppo:'당겨치는 쪽 수비 배치 상대에게 유리'};
const PS_SYN={upper:'당겨치기와 함께면 홈런이 더 늘어남',pull:'어퍼스윙과 함께면 홈런이 더 늘어남',level:'밀어치기와 함께면 안타가 더 늘어남',oppo:'레벨스윙과 함께면 안타가 더 늘어남',arm:'홈 보살 선호와 함께면 홈 승부에 더 강함',homeThrow:'강견 과시와 함께면 홈 승부에 더 강함',chatter:'멘탈이 약한 타자에게 더 잘 통함',rattle:'멘탈이 약한 투수에게 더 잘 통함'};
const PS_NEG={argue:1}; /* always a cost (FM: argues with officials) */
function playStyleGuide(k){ const req=(PS_REQ[k]||[]).map(x=>PS_RL[x]).join('·'), pos=PS_POS[k];
  return [req&&'필요 능력치: '+req+' (부족하면 오히려 손해)',PS_NEG[k]&&'항상 손해를 보는 특성입니다',pos?.g&&'잘 맞는 자리: '+pos.g,pos?.b&&'안 맞는 자리: '+pos.b,PS_PLAN[k]&&'운영 방침: '+PS_PLAN[k],PS_SYN[k]&&'조합: '+PS_SYN[k]].filter(Boolean); }
/* Club plan / manager style clash shown in the 경기 운영 menu (plan levels: tac.bu / tac.st 0 restrained, 2 aggressive). */
function playStylePlanClash(p,tid){ if(!p||p.isP||tid==null)return ''; let tac=null, sm=50; try{ tac=tacOf(tid); }catch(e){} try{ sm=mgrFx(tid)?.small??50; }catch(e){}
  const a=playStyles(p);
  if(a.includes('buntPref')&&(tac?.bu===0||sm<35))return '번트 선호 · 번트를 아끼는 운영 방침과 맞지 않습니다';
  if(a.includes('steal')&&tac?.st===0)return '도루 선호 · 도루를 아끼는 운영 방침과 맞지 않습니다';
  if(a.includes('upper')&&sm>70)return '어퍼스윙 · 스몰볼 감독의 작전 야구와 맞지 않습니다';
  return ''; }
