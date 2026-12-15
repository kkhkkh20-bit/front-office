/* ===== Detailed ratings, stage 1 (ratings-1213, owner-approved FM/OOTP-style numeric ratings) =====
   Every field is a number on the internal 20-80 scale (screens show it 1-100 through dv) and is read by the game engine or growth.
   Fields are derived, not stored: core rating (p.r) + the player's fixed shape (hash of the player id, no RNG) + an editor offset (p.rx[k]).
   So old saves need no migration, growth/aging/training of the core rating moves every field that hangs on it, and the AI and the user's club
   read the same numbers. New shape terms (hash 'rt2...') are zero-mean across the league and are 0 while the new-game world is built
   (WORLD_BUILD>0), so the built world and its RNG stream stay identical to main. p.rx (editor only) = {key: offset in rating points}.
   Wiring (each stage of a plate appearance reads one family):
     take/swing  -> eye (walks, chase in the pitch engine)
     contact     -> avoid K (strikeouts; two-strike whiffs in the pitch engine)
     batted ball -> BABIP contact (hits on balls in play), gap (doubles), power (HR)
   Pitch-type matchups: batters have a skill vs fastballs / breaking balls / off-speed pitches (zero-mean shape around their hitting).
   The plate appearance anchor moves by the pitcher's mix-weighted gap (strong pitches weigh more); pitchers and catchers lean the mix toward
   the batter's weak family (bounded). In the pitch engine the same skills move whiff and contact quality per pitch.
   Dropped: catcher framing (every pitch is called by the fixed ABS zone in this game, so framing has nothing to act on). */
let RT2_OFF=0; /* >0 while a new game is set up outside buildWorld (newGame, UI startGo: overseas lines and world players are simulated), so the start world equals main */
const RT2_ON=()=>!(WORLD_BUILD>0)&&!(RT2_OFF>0);
let PSG=0; /* 1 while a postseason game is simulated (06_game simGame0) */
const rxD=(p,k)=>{ const x=p&&p.rx&&p.rx[k]; return typeof x==='number'&&Number.isFinite(x)?x:0; };
const rtH=(k,p,s)=>RT2_ON()&&p&&p.id!=null?hn('rt2'+k,p.id)*s:0;
/* pitch families: owner 12-13 (fastball / breaking: slider, curve, cutter, sweeper / off-speed: changeup, splitter, fork) */
const PFAM_K=['fb','brk','off'], PFAM_L={fb:'직구',brk:'변화구',off:'오프스피드'}, PFAM_U={fb:.55,brk:.3,off:.15}; /* U: league pitch usage share, used to center the shape */
const pitchFam=n=>/직구|투심|싱커/.test(n)?'fb':/체인지업|포크|스플리터|너클볼/.test(n)?'off':'brk';
/* --- batting --- */
const babOff=p=>rtH('bab',p,5); /* BABIP contact vs strikeout contact split of the core contact rating (mean 0, composite unchanged) */
const conBabV=(p,con)=>(con??p.r.con)+babOff(p)+rxD(p,'bab');
const conKV=(p,con)=>(con??p.r.con)-babOff(p)+rxD(p,'avk')/.68;
const avkV=(p,con,eye)=>conKV(p,con)*.68+(eye??p.r.eye)*.32+trt(p,'k')*.48; /* same weights as batProbs k: .17 contact + .08 eye + .002/trait */
const conCompV=(p,con)=>(conBabV(p,con)+conKV(p,con))/2; /* shown 컨택 = OOTP-style composite of BABIP and avoid-K contact */
const gapV=(p,con,pow)=>((con??p.r.con)+(pow??p.r.pow))/2+trt(p,'gap')*3+rxD(p,'gap'); /* screen = engine (12-14): batProbs d2 gives the trait .004 per point and the editor offset .004/3, one core point is .08/60, so in core points the trait counts x3 and the offset x1 */
const buntBase=(p,con,spd)=>50+((con??p.r.con)-50)*.4+((spd??p.r.spd)-50)*.25+rtH('bunt',p,7);
const buntV=(p,con,spd)=>clamp(buntBase(p,con,spd)+rxD(p,'bunt'),20,80);
const buntAdj=b=>RT2_ON()&&b&&b.r&&b.r.con!=null?(buntV(b)-50)*.0025:0; /* sacrifice/bunt-hit success roll */
const pullOf=b=>hn('pull',b.id)+rxD(b,'pull')/10; /* spray tendency (shifts read the same value) */
const pullV=b=>clamp(50+pullOf(b)*10,20,80);
/* batter skill vs pitch family: shape from the core tools (bat speed/power for fastballs, eye for spin, contact for change of speed) + hash,
   centered so the usage-weighted mean is 0 (no league-wide shift); editor offsets add on top */
const _famM=new WeakMap();
function batFam(b){ if(!b||!b.r||b.isP&&!b.tw)return {fb:0,brk:0,off:0}; const r=b.r, key=r.con+':'+r.pow+':'+r.eye+':'+(RT2_ON()?1:0)+':'+(b.rx?JSON.stringify(b.rx):'');
  const c=_famM.get(b); if(c&&c.k===key)return c.v; const v={fb:0,brk:0,off:0};
  if(RT2_ON()){ const raw={fb:((r.pow??50)-(r.con??50))*.25+hn('rt2fb',b.id)*5,brk:((r.eye??50)-(r.pow??50))*.2+hn('rt2brk',b.id)*5,off:((r.con??50)-(r.pow??50))*.15+hn('rt2off',b.id)*5};
    const m=PFAM_K.reduce((s,k)=>s+PFAM_U[k]*raw[k],0); for(const k of PFAM_K)v[k]=raw[k]-m; }
  for(const k of PFAM_K)v[k]+=rxD(b,'pf'+k); _famM.set(b,{k:key,v}); return v; }
const hitBaseV=(b,con,pow,eye)=>(con??b.r.con)*.4+(pow??b.r.pow)*.3+(eye??b.r.eye)*.3;
const famRaw=(b,k,con,pow,eye)=>hitBaseV(b,con,pow,eye)+batFam(b)[k];
const famV=(b,k,con,pow,eye)=>clamp(famRaw(b,k,con,pow,eye),20,80);
/* --- running --- */
const sbV=(p,spd)=>(spd??p.r.spd)+trt(p,'sb')+rxD(p,'sb');
const brV=(p,spd)=>(spd??p.r.spd)+trt(p,'br')+rxD(p,'br'); /* screen = engine (12-14): runAdvance0 reads speed + the base-running shape, never eye */
/* --- fielding (range/hands/arm strength live in 03b dsubOf, editor offsets included there) --- */
const reaOff=p=>rtH('rea',p,4)+rxD(p,'rea'); /* first step (reaction) vs range (closing speed) */
const accOff=p=>rtH('acc',p,4)+rxD(p,'acc'); /* throwing accuracy vs arm strength */
const blkOff=c=>trt(c,'cat',6)+rxD(c,'blk'); /* catcher blocking (lead 15%, passed balls) */
const pbBlk=c=>RT2_ON()&&c?clamp(1-blkOff(c)*.03,.6,1.4):1;
/* --- pitching --- */
const mvT=p=>trt(p,'mv')+rxD(p,'mv');
const quickBase=p=>50+rtH('qk',p,8);
const quickV=p=>clamp(quickBase(p)+rxD(p,'qk'),20,80); /* time to the plate (slide step) */
/* --- mental (hidden; screens show them through the scout/coach read) --- */
function bigOf(p){ return RT2_ON()?clamp(clamp(hn('rt2big',p.id)*.8+(persV(p,'pro')-12)/8*.2-(persV(p,'temp')-12)/8*.2,-2.2,2.2)+rxD(p,'big')/12,-2.5,2.5):0; } /* cafe 12-15: editor offset on top of the clamped natural value (see mentalOf) */ /* postseason only */
const bigRt=p=>Math.round(clamp(50+bigOf(p)*12,20,85));
const adaptBase=p=>50+hn('rt2adp',p.id)*8+(persV(p,'pro')-12)*.8;
function adaptRt(p){ if(p.foreign&&p.adapt!=null)return p.adapt; return Math.round(clamp(adaptBase(p)+rxD(p,'adp'),20,85)); }
/* a new club: the first 30 days after a trade/FA move cost a player with low adaptability up to 2 points (foreign players use their own adaptation) */
function adaptPen(p){ if(!RT2_ON()||!p||p.foreign||p.team==null||!p.acq||p.acq.tid!==p.team||p.acq.d==null||p.acq.k==='draft'||p.acq.k==='fd'||SIMDAY==null)return 0; const t=SIMDAY-p.acq.d; if(!(t>=0&&t<30))return 0;
  return Math.max(0,55-adaptRt(p))*.08*(1-t/30); }
const leadRt=p=>{ const v=Math.round(clamp(20+(leadOf(p).cha-1)/19*60,20,80)); return Number.isFinite(v)?v:50; };
/* --- physical --- */
const recBase=p=>50+rtH('rec',p,7);
const recV=p=>clamp(recBase(p)+rxD(p,'rec'),20,80); /* fatigue recovery per day */
const recF=p=>RT2_ON()?clamp(1+(recV(p)-50)*.006,.8,1.2):1;
/* ===== pitch-type matchup on the plate-appearance anchor ===== */
const RT2M={k:1,lean:.05,lo:.75,hi:1.3,q:25,m0:-.65}; /* k: rating points of form per point of matchup; lean: mix tilt per point of batter weakness (bounded lo..hi); q: pitch grade over the pitcher's mean per x1 weight; m0: league mean of the leaned matchup over batter-pitcher pairs (measured 12-13: -.65, sd 2.1), so the league total stays put */
const _mxW=new WeakMap();
function famMixOf(prof){ let v=_mxW.get(prof); if(v)return v; const P=prof.pitches||[]; const W={fb:0,brk:0,off:0}, Q={fb:0,brk:0,off:0}; let gm=0, wn=0;
  const weight=x=>peWeight(x,P.length)*(PE_FBK.test(x.name)?1.2:1);
  for(const x of P){ const w=weight(x); gm+=w*(x.value??50); wn+=w; }
  gm=wn?gm/wn:50;
  for(const x of P){ const f=pitchFam(x.name), w=weight(x); W[f]+=w; Q[f]+=w*clamp(1+((x.value??50)-gm)/RT2M.q,.6,1.6); }
  for(const k of PFAM_K)Q[k]=W[k]?Q[k]/W[k]:1; v={W,Q}; _mxW.set(prof,v); return v; }
const famLean=f=>clamp(Math.exp(-RT2M.lean*f),RT2M.lo,RT2M.hi);
/* matchup value (rating points, + = the batter is strong against what this pitcher throws) */
function pitchMatch(b,p,fs){ if(!RT2_ON()||!b||!p||!p.isP)return 0; let prof; try{ prof=peProfile(p,fs); }catch(e){ return 0; } const F=batFam(b), X=famMixOf(prof); let s=0, n=0;
  for(const k of PFAM_K){ const w=X.W[k]*famLean(F[k]); s+=w*F[k]*X.Q[k]; n+=w; } return n?s/n-RT2M.m0:0; }
/* pitch-engine shape (per batter-pitcher pair): whiff and contact quality per pitch from the batter's family skill, mix leaned like the anchor */
function rt2PESetup(S,b,p,prof){ if(!RT2_ON()||!b||!b.r)return; const F=batFam(b), P=prof.pitches; S.cqT=new Float64Array(S.T);
  let lean=false; for(let t=0;t<S.T;t++){ const f=F[pitchFam(P[t].name)]; S.wf[t]*=Math.exp(-.025*f); S.cqT[t]=.02*f; if(f)lean=true; }
  if(lean){ const W=peOwnMix(S); for(let t=0;t<S.T;t++){
    const weight=famLean(F[pitchFam(P[t].name)]);
    /* A catcher targeting a weakness adds half the usual log-weight. */
    const factor=S.weakSpot?weight*Math.sqrt(weight):weight;
    for(const w of W)w[t]*=factor;
  } }
  const con=b.r.con??50, eye=b.r.eye??50;
  const ak=(avkV(b,con,eye)-(con*.68+eye*.32))*.02; S.wc2=Math.exp(-ak); } /* avoid-K over what contact/eye alone give: two-strike whiffs */
/* ===== tendencies (owner 12-14: "pulling is a trait, not an ability"): words + this season's real share on screens, never a 1-100 field,
   never in sorting, compare tables, overall, potential, growth or AI value. Labels use the engine's own shares (46b) ===== */
function sprayPullShare(b,pow){ const h=pullOf(b), pw=cc(pow??b.r.pow,0); return clamp(.40+(pw-.5)*.18+h*.05,.28,.56)+batterSprayPreference(h)*.07; } /* = 46b bipDir pull share */
function batGbShare(b,pow){ const pw=cc(pow??b.r.pow,0); return clamp(.43-(pw-.5)*.10+hn('bgb',b.id)*.03-playStyleLa(b,null)*.012,.25,.62); } /* = 46b bipMix ground-ball share vs a neutral pitcher */
const sprayLabel=s=>s>=.50?'극단 당겨치기':s>=.445?'당겨치기':s<=.30?'극단 밀어치기':s<=.355?'밀어치기':'보통';
const batGbLabel=s=>s>=.47?'땅볼형':s<=.39?'뜬공형':'중립';
const pitGbLabel=p=>{ const g=gbT(p); return g>.5?'땅볼형':g<-.5?'뜬공형':'중립'; }; /* gbT: the pitcher term of 46b/46c */
/* scouting fog on derived fields (12-14): any player outside our club shows each derived field with a fixed error (same half-season key and
   sd*.5 scale as pfamTxt), so a player's shape is not read exactly. sd: the report's error when its core tools are estimates; for a pro
   player whose core tools are public (exact report) the covering pro scout's read (none: 7). Display only: id hash, no RNG; engine and AI read the true values */
function rt2FogSd(p,rp){ if(!p||p.id==null||!rp)return 0; if(!rp.exact)return rp.sd>0?Math.min(rp.sd,12):0; if(p.team===G.user&&!G.unemp)return 0;
  if(typeof edrRevealOn==='function'&&edrRevealOn())return 0; let sc=null; try{ const ref=p.team!=null?p.team:p.faFrom; sc=ref!=null?coverOf(ref).sc:null; }catch(e){} return sc?clamp(scCurSd(sc,p),2.5,7):7; } /* S3 12-15: the covering scout's 안목 error (scCurSd), was 7-skill */
const rt2Fog=(p,rp,k)=>{ const sd=rt2FogSd(p,rp); return sd?hn('rfg'+k+halfK(),p.id)*sd*.5:0; };
/* ===== field list (screens and editor) ===== */
/* [key, label, group, side 'b'|'p'|'c'(catcher), editable] */
const RT2_FIELDS=[
  ['bab','BABIP','타격','b',1],['avk','삼진 회피','타격','b',1],['gap','갭 파워','타격','b',1],['bunt','번트','타격','b',1],['pull','당겨치기','타격','b',1],
  ['pffb','직구 대응','구종별 대응','b',1],['pfbrk','변화구 대응','구종별 대응','b',1],['pfoff','오프스피드 대응','구종별 대응','b',1],
  ['vl','좌투수 상대','타격','a',1],['vr','우투수 상대','타격','a',1],
  ['sb','도루','주루','b',1],['br','주루 센스','주루','b',1],
  ['rng','수비 범위','수비','b',1],['rea','반응 속도','수비','b',1],['fld','포구','수비','b',1],['arm','송구 강도','수비','b',1],['acc','송구 정확도','수비','b',1],['dp','병살 처리','수비','b',1],['blk','블로킹','수비','c',1],['cs','도루 저지','수비','c',1],
  ['mv','무브먼트','투구','p',1],['gb','땅볼 성향','투구','p',1],['hold','견제','투구','p',1],['qk','퀵모션','투구','p',1],
  ['cmp','승부처','정신','a',1],['cns','꾸준함','정신','a',1],['big','큰 경기','정신','a',1],['adp','적응력','정신','a',1],
  ['rec','회복력','신체','a',1]];
/* current internal value of a field (the editor shows and sets these) */
function rt2Val(p,k){ const r=p.r||{};
  switch(k){ case 'bab':return conBabV(p); case 'avk':return avkV(p); case 'gap':return gapV(p); case 'bunt':return buntV(p); case 'pull':return pullV(p);
    case 'pffb':case 'pfbrk':case 'pfoff':return famV(p,k.slice(2)); case 'sb':return sbV(p); case 'br':return brV(p);
    case 'rng':case 'fld':case 'arm':return dsubVals(p)[k]; case 'rea':return dsubVals(p).rng+reaOff(p); case 'acc':return dsubVals(p).arm+accOff(p);
    case 'dp':return dpShow(p); case 'blk':return (r.def??50)+blkOff(p); case 'cs':return catArm(p);
    case 'mv':return ((r.stf??50)+(r.ctl??50))/2+mvT(p); case 'gb':return 50+gbT(p)*15; case 'hold':return holdOf(p); case 'qk':return quickV(p);
    case 'vl':case 'vr':return p.isP?(r.stf??50)+(k==='vl'?1:-.5)*(p.th==='좌'?3:-2)+trt(p,k,3)+rxD(p,k):(r.con??50)+platB0(p,k==='vl')+trt(p,k,3)+rxD(p,k);
    case 'cmp':return mentalRt(p); case 'cns':return consRt(p); case 'big':return bigRt(p); case 'adp':return adaptRt(p); case 'rec':return recV(p); }
  return null; }
function rt2Applies(p,k){ const f=RT2_FIELDS.find(x=>x[0]===k); if(!f)return false; return f[3]==='a'||(f[3]==='p'?!!p.isP:f[3]==='c'?!p.isP&&p.pos==='C':!p.isP); }
// Undo a grade's current offset before any display clamp. Ground-ball
// tendency applies its natural pitch limit before the editor offset.
function rt2EditBase(p,k,cur){
  switch(k){
    case 'bunt':return buntBase(p);
    case 'pull':return 50+10*hn('pull',p.id);
    case 'pffb':case 'pfbrk':case 'pfoff':return famRaw(p,k.slice(2))-rxD(p,k);
    case 'gb':return 50+15*naturalGbT(p);
    case 'qk':return quickBase(p);
    case 'rec':return recBase(p);
    case 'adp':return adaptBase(p);
  }
  return (DSUB_K.includes(k)?p.r.def+dsubOf(p)[k]:cur)-rxD(p,k);
}
// Set a 20–80 target and return its resulting grade without drawing RNG.
function rt2Set(p,k,v){ const cur=rt2Val(p,k); if(cur==null)return null; if(k==='adp'&&p.foreign&&p.adapt!=null){ p.adapt=Math.round(clamp(v,15,85)); return p.adapt; } const o=p.rx||(p.rx={});
  const base=rt2EditBase(p,k,cur);
  // The exported grade uses tenths. An age modifier can land on a half
  // tenth, so rounding the offset to tenths too would push each copy up.
  o[k]=Math.round((v-base)*100)/100; if(!o[k])delete o[k]; if(!Object.keys(o).length)delete p.rx; _famM.delete(p); return rt2Val(p,k); }
const rt2Label=(k,p)=>{ const f=RT2_FIELDS.find(x=>x[0]===k); if(!f)return k; if(p&&p.isP&&(k==='vl'||k==='vr'))return k==='vl'?'좌타자 상대':'우타자 상대'; return f[1]; };
/* editor columns (table group 세부, popup tab 세부 능력): fields of batters or pitchers; catcher-only fields stay locked for other batters */
const rt2EdKeys=isP=>RT2_FIELDS.filter(f=>f[3]==='a'||(isP?f[3]==='p':f[3]!=='p')).map(f=>'rx.'+f[0]);
const RT2_HINT={bab:'인플레이 타구가 안타가 되는 확률. 컨택은 BABIP와 삼진 회피 쪽의 평균입니다.',avk:'삼진 확률. 투 스트라이크 헛스윙도 줄어듭니다.',gap:'2루타 비율.',bunt:'희생번트·번트 안타 성공률.',pull:'당겨 친 타구 비율(시프트가 이 값을 봅니다). 좋고 나쁨 없음.',
  pffb:'직구 계열 상대: 그 투수 배합에 따라 삼진·장타 확률, 투구 엔진의 헛스윙·타구 질.',pfbrk:'변화구 상대: 슬라이더·커브·너클커브·커터·스위퍼.',pfoff:'오프스피드 상대: 체인지업·포크·스플리터·너클볼.',vl:'왼손 상대 능력(타자는 좌투수, 투수는 좌타자).',vr:'오른손 상대 능력.',
  sb:'도루 성공률.',br:'추가 진루 판단.',rng:'인플레이 타구를 아웃으로 만드는 범위.',rea:'라인드라이브·첫발 반응.',fld:'포구 실책.',arm:'송구 강도: 외야 주자 진루 억제, 포수 도루 저지.',acc:'내야 송구 실책.',dp:'병살 완성.',blk:'포일 감소, 투수 리드 15%.',cs:'도루 시도·성공 억제(포수).',
  mv:'피홈런·인플레이 안타 감소.',gb:'땅볼/뜬공 성향(병살·피홈런).',hold:'견제: 도루 억제와 투수 앞 타구 처리.',qk:'퀵모션: 도루 시도·성공 억제.',cmp:'득점권·접전 후반 능력 보정.',cns:'경기별 컨디션·슬럼프 폭.',big:'포스트시즌 능력 보정.',adp:'이적 뒤 첫 30일 적응(외국인은 한국 생활 적응).',rec:'하루 피로 회복량.'};
/* scouting line: batter strengths/weaknesses by pitch family as the report's evaluator sees them (same error sd as the report, fixed per half season) */
function pfamTxt(p,sd){ if(!p||p.isP||!RT2_ON()||!(sd==null||sd<8))return ''; const F=batFam(p), e=k=>F[k]+(sd?hn('pfr'+k+halfK(),p.id)*sd*.5:0);
  const L=PFAM_K.map(k=>[k,e(k)]).sort((a,b)=>a[1]-b[1]), w=L.filter(x=>x[1]<=-4).map(x=>PFAM_L[x[0]]+'에 약함'), s=L.filter(x=>x[1]>=4).reverse().map(x=>PFAM_L[x[0]]+'에 강함');
  return w.length||s.length?`구종별 대응: ${[...w,...s].join(' · ')}.${w.length?' 상대 투수가 그 공을 더 많이 던질 수 있습니다.':''}`:''; }
