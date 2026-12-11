/* Preferred plays, phase 1-1..1-3. Derived only: never migrate/write player traits.
   The four deployed styles are read verbatim; hidden values add at most the remaining slots.
   The switch is for paired calibration/compatibility checks, never persisted. */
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
  arm:{l:'강견 과시',d:'외야 송구로 주자의 진루를 억제하지만 송구 실책 위험이 조금 늘어납니다.'}
};
const _playStyleCache=new Map();
/* Match the four deployed predicates without calling their world-build guards.
   They remain the only source of batting/spray effects; this list only displays them. */
function playStyles(p){
  if(!p||p.isP||!Number.isFinite(p.id))return [];
  const key=p.id+':'+p.pos,cached=_playStyleCache.get(key);if(cached)return cached;
  const out=[],patience=trt(p,'approach',1),pull=hn('pull',p.id);
  if(Math.abs(patience)>=1.15)out.push(patience<0?'first':'cut');
  if(Math.abs(pull)>=1.15)out.push(pull>0?'pull':'oppo');
  /* Preserve the deployed four. Among their non-holders only a small existing
     hidden-value tail gains another style, keeping about half the league plain. */
  if(out.length||trt(p,'cons')>=4){
    const z=k=>trt(p,k)/4,A=[['bunt',z('vr')],['run',z('br')],['slide',-z('dp')],['steal',z('sb')],['dive',z('rng')],...(['LF','CF','RF'].includes(p.pos)?[['arm',z('arm')]]:[])];
    A.sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'en'));
    const need=!out.length;out.push(...A.filter((x,i)=>x[1]>=1.05||need&&i===0).slice(0,3-out.length).map(x=>x[0]));
  }
  if(_playStyleCache.size>30000)_playStyleCache.clear();_playStyleCache.set(key,Object.freeze(out));return out;
}
function playStyleHas(p,k){ return playStylesOn()&&playStyles(p).includes(k); }
function playStyleConflict(p,x){
  if(!p||p.isP||!x)return '';
  if(x.ap===0&&playStyles(p).includes('first'))return '초구 공략 · 신중한 접근과 성향이 다릅니다';
  if(x.ap===2&&playStyles(p).includes('cut'))return '끈질긴 타석 · 적극적인 접근과 성향이 다릅니다';
  if(x.st===0&&playStyles(p).includes('steal'))return '도루 선호 · 도루 금지를 우선합니다';
  if(x.bu===0&&playStyles(p).includes('bunt'))return '번트 장인 · 번트 금지를 우선합니다';
  return '';
}
/* Read visibility is independent of the true simulation traits; never changes the save. */
function playStylesVisible(p,rp,own){
  const all=playStyles(p); if(own)return {known:true,all:true,styles:all};
  if(!rp||rp.unseen||rp.historical||!rp.sc)return {known:false,all:false,styles:[]};
  const skill=rp.sc.skill??0;
  return {known:skill>=1,all:skill>=4,styles:all.slice(0,skill>=4?3:skill>=2?1:0)};
}

/* Per-game counters are committed only with applyGame, alongside the existing box.
   Queries and simulations not applied to the league never write player saves. */
function playStyleEvent(side,p,k,n=1){
  if(!playStylesOn()||!side||!p)return;
  const M=side.playStyleEvents||(side.playStyleEvents=new Map());
  let x=M.get(p.id); if(!x)M.set(p.id,x={}); x[k]=(x[k]||0)+n;
}
function playStyleSteal(s,r,value,pi){
  if(!playStyleHas(r,'steal')||pi===0||pi===2||s?.tac?.st===0)return value;
  let small=50; try{ small=mgrOf(s.tid)?.small??50; }catch(e){}
  return value*(1.26+clamp(small,0,100)*.0016);
}
function playStyleDPRoll(u,chance,r,bs){
  if(!playStyleHas(r,'slide'))return u<chance;
  playStyleEvent(bs,r,'slideTry');
  const x=bs?.box?.get(r.id); if(x)x.roughSlides=(x.roughSlides||0)+1;
  const reduced=chance*.82;
  if(u<chance&&u>=reduced)playStyleEvent(bs,r,'dpBreak');
  return u<reduced;
}
function playStyleDiveOuts(s,p){
  const d=s?.bx?.get(p.id)?.dz; return d?Object.values(d).reduce((n,a)=>n+(a[14]||0),0):0;
}
function playStyleFatigue(s,p){ return playStyleHas(p,'dive')?Math.min(1.5,playStyleDiveOuts(s,p)*.18):0; }
function playStyleGameStats(S,pbp){
  if(!playStylesOn())return;
  const M=new Map(), add=(id,k,n)=>{ if(!n)return; let o=M.get(id); if(!o)M.set(id,o={});o[k]=(o[k]||0)+n; };
  for(const s of [S.h,S.a]){
    for(const [id,x] of s.playStyleEvents||[])for(const k in x)add(id,k,x[k]);
    for(const [id,x] of s.bx||[]){ const p=G.players[id]; if(!p||p.isP)continue; add(id,'diveOut',playStyleDiveOuts(s,p)); }
    for(const [id,rows] of s.fd||[]){ const p=G.players[id]; if(!p||p.isP)continue;
      for(const pos of ['LF','CF','RF'])add(id,'armError',rows[pos]?.e||0);
    }
  }
  for(const r of pbp){
    const n=r[22]?.n, p=G.players[r[1]], o=r[3]; if(n==null||!p||p.isP)continue;
    add(p.id,'pa',1);add(p.id,'pitches',n);
    if(n===1&&!['BB','HBP','SAC'].includes(o)&&!r[13]){add(p.id,'firstAB',1);if(['1B','2B','3B','HR'].includes(o))add(p.id,'firstH',1);}
    const bunt=r[18]?.bunt; if(bunt){add(p.id,'buntTry',1);if(bunt==='sac'||bunt==='hit')add(p.id,'buntOK',1);}
  }
  for(const [id,x] of M){ const p=G.players[id];if(!p||p.isP)continue;
    const a=p.playStyleStats?.y===G.year?p.playStyleStats:(p.playStyleStats={y:G.year});
    for(const k in x)a[k]=(a[k]||0)+x[k];
  }
}

/* A new automatic steal must not add a success draw to the main stream.
   Replay the old attempt's draw; only a newly created success uses a side seed. */
let _playStyleStealExtra=null;
function playStyleStealTry(s,r,fn){
  _playStyleStealExtra=null;if(!playStyleHas(r,'steal'))return fn();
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
