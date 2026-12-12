/* Intel lives with the player. A report is private to its club and records one trait. */
const TRAIT_SOURCE={scout:'스카우트 관찰',game:'맞대결 출전',trade:'트레이드 문의',combine:'컴바인',club:'구단 재적'};
const TRAIT_CHANCE={scout:.72,game:.035,trade:1,combine:1};
let _traitSetup=0;
const traitIntelOn=()=>!(WORLD_BUILD||_traitSetup);
function withoutTraitIntel(fn){
  _traitSetup++;
  try{ return fn(); }
  finally{ _traitSetup--; }
}
function traitSubject(p){
  if(p?.P==null||p.isP!=null)return p;
  const subject={id:p.id,isP:!!p.P,pos:p.pos};
  if(Array.isArray(p.sty)){ subject.sty=p.sty; return subject; }
  /* Legacy school players already exist when the feature is installed.
     Use their creation potential because training changes their current tools. */
  const keys=subject.isP?['stf','ctl','sta']:['con','pow','eye','spd','def','vit'];
  const base=clamp((p.pot??50)-10,20,70);
  subject.r=Object.fromEntries(keys.map(k=>[k,base]));
  subject.sty=playStyleRoll(subject);
  return subject;
}
function traitOwn(p,tid){ return tid!=null&&tid>=0&&p?.team===tid&&!p.prospect; }
function traitLearned(p,tid){
  if(tid==null||tid<0)return [];
  return p?.styIntel?.[tid]||[];
}
function traitKnown(p,tid){
  if(!p)return [];
  if(traitOwn(p,tid))return playStyles(p);
  const reports=traitLearned(p,tid);
  if(!reports.length)return [];
  const current=playStyles(traitSubject(p));
  return [...new Set(reports.filter(r=>!r.old).map(r=>r.k))].filter(k=>current.includes(k));
}
function traitVisibility(p,tid){
  const styles=traitKnown(p,tid);
  return {styles,hidden:playStyles(traitSubject(p)).length-styles.length};
}
function traitRecord(p,tid,report){
  const intel=p.styIntel||={};
  (intel[tid]||=[]).push(report);
}
function traitObserve(p,tid,source,day=G.day,event=day){
  if(!traitIntelOn()||!p||!team(tid)||traitOwn(p,tid)||!TRAIT_CHANCE[source])return null;
  const reports=traitLearned(p,tid);
  if(reports.some(r=>r.s===source&&r.d===day))return null;
  const subject=traitSubject(p), known=traitKnown(p,tid);
  const unknown=playStyles(subject).filter(k=>!known.includes(k)).sort();
  if(!unknown.length)return null;
  const key=rngHash('trait-report',p.id,tid,source,day,event);
  const id=withRng(key,()=>R()<TRAIT_CHANCE[source]?unknown[Math.floor(R()*unknown.length)]:null);
  if(id)traitRecord(p,tid,{k:id,d:day,s:source});
  return id;
}
function traitDeparture(p,tid){
  if(!traitIntelOn()||tid==null||p.prospect)return;
  const reports=traitLearned(p,tid);
  for(const k of playStyles(p))if(!reports.some(r=>r.k===k&&!r.old))traitRecord(p,tid,{k,d:G.day,s:'club'});
}
function traitScoutGame(g,day){
  if(WORLD_BUILD)return;
  for(const [side,other] of [['h','a'],['a','h']]){
    const tid=g.S[other].tid;
    for(const id of g.S[side].box.keys())traitObserve(G.players[id],tid,'game',day);
  }
}
/* The same visible trait and manager preference produce the same value for any club. */
function traitMarketMul(p,tid){
  if(!traitIntelOn())return 1;
  const known=traitKnown(p,tid);
  if(!known.length)return 1;
  const mgr=G.mgr?.[tid], mode=G.gplan;
  const tac=mode?.tid===tid&&mode.mid===mgr?.id?mode.L?.tac:null, small=mgr?.small??50;
  let n=0;
  for(const k of known){
    if(k==='argue'){ n-=.015; continue; }
    if((k==='steal'&&tac?.st===0)||(['bunt','buntPref'].includes(k)&&tac?.bu===0))continue;
    const system=['bunt','buntPref','run','level','tagup'].includes(k)?(small-50)*.00015:k==='upper'?(50-small)*.00015:0;
    n+=.004+psFit(p,k)*.009+system;
  }
  return 1+clamp(n,-.04,.04);
}
const TRAIT_STORIES={
  mentor:'같은 포지션의 베테랑과 한 시즌을 보내며 새 플레이를 익혔습니다.',
  postseason:'포스트시즌 큰 경기에서 결정적인 활약을 펼치며 새 플레이를 익혔습니다.',
  slump:'한 달 가까이 부진이 이어져 기존 플레이를 바꿨습니다.',
  recovery:'큰 부상에서 돌아오는 과정에서 몸에 무리가 가는 플레이를 줄였습니다.',
  age:'나이가 들며 신체 부담이 큰 플레이를 줄였습니다.'
};
const TRAIT_PHYSICAL=new Set(['slide','headfirst','run','steal','tagup','rattle','dive','arm','cthrow','homeThrow','iron','workhorse']);
function traitChange(p,tid,y,k,gain,cause){
  const sty=p.sty||playStyleRoll(p), history=p.styHistory||[];
  if(WORLD_BUILD||history.some(r=>r.y===y&&r.g===gain)||gain===sty.includes(k))return false;
  p.sty=gain?[...sty,k]:sty.filter(x=>x!==k);
  p.styHistory=[...history,{y,d:G.day,k,g:gain,c:cause,tid}];
  if(!gain){
    for(const rows of Object.values(p.styIntel||{})){
      // Keep the report for the former trait while excluding it if learned anew.
      for(const report of rows)if(report.k===k)report.old=true;
    }
  }
  const verb=gain?'새 특성 습득':'기존 특성 소실';
  wire('선수',`${p.name} · ${verb}. ${TRAIT_STORIES[cause]}`,{tid,ref:p.id});
  if(tid===ME())mail('코칭스태프',`${p.name} · ${verb}`,`${PLAY_STYLE[k].l}. ${TRAIT_STORIES[cause]}`,{kind:'선수',ref:p.id,acts:[{l:'선수 보기',a:'player',v:p.id}]});
  return true;
}
function traitSlump(p,y){
  const rows=p.gl?.y===y?(p.gl.g||[]):[];
  let start=0;
  for(let end=0;end<rows.length;end++){
    while(rows[start][0]<rows[end][0]-34)start++;
    if(rows[end][0]-rows[start][0]<26)continue;
    const window=rows.slice(start,end+1);
    if(p.isP){
      const outs=sum(window.map(r=>r[2]));
      if(outs>=36&&sum(window.map(r=>r[7]))*27/outs>=7.5)return true;
    }else{
      const ab=sum(window.map(r=>r[2])), bb=sum(window.map(r=>r[5])), hbp=sum(window.map(r=>r[8]||0)), sf=sum(window.map(r=>r[9]||0));
      if(ab>=65&&(sum(window.map(r=>r[3]))+bb+hbp)/(ab+bb+hbp+sf)+sum(window.map(r=>r[4]))/ab<.530)return true;
    }
  }
  return false;
}
function traitCandidates(p){
  const fixed=p.isP?[]:playStyleFixed(p), owned=playStyles(p), cands=[];
  for(const c of playStyleCands(p)){
    const group=Array.isArray(c[0])?c:[c];
    if(group.some(([k])=>owned.includes(k)))continue;
    for(const [k,w] of group)if(w>0&&!playStyleClash(fixed,k))cands.push(k);
  }
  return cands;
}
function traitWinter(y){
  if(!traitIntelOn()||G.styWinter===y||G.cal?.y!==y)return;
  G.styWinter=y;
  const pros=Object.values(G.players).filter(p=>p.team!=null&&team(p.team)&&!p.prospect&&!isAway(p)&&!(p.joinY>y));
  const full=p=>{
    if((p.mvD??-Infinity)>G.cal.open)return false;
    let games=0;
    for(const h of p.hist||[]){
      if(h.y===y&&h.t===p.team&&!h.y2&&h.src!=='import'&&(h.lvl==='1군'||h.lvl==='퓨처스'))games+=h.g||0;
    }
    return games>=(p.isP?12:40);
  };
  const vets=new Map(), mvps=new Set((G.psMvp?.[y]?.g||[]).map(r=>r[2]));
  for(const p of pros){
    if(p.age<32||!full(p))continue;
    const key=p.team+':'+p.pos;
    if(!vets.has(key))vets.set(key,[]);
    vets.get(key).push(p);
  }
  for(const p of pros){
    const tid=p.team, current=playStyles(p), rolled=current.filter(k=>!['first','cut','pull','oppo'].includes(k));
    const check=(cause,odds,options)=>options.length?withRng(rngHash('trait-winter',y,p.id,tid,cause),()=>R()<odds?options[Math.floor(R()*options.length)]:null):null;
    let loss=null, reason=null;
    const physical=rolled.filter(k=>TRAIT_PHYSICAL.has(k));
    const returned=(p.injHist||[]).some(h=>h.days>=45&&h.bk>=G.cal.open&&(p.gl?.y===y&&p.gl.g?.at(-1)?.[0]>=h.bk));
    if(returned&&(loss=check('recovery',.27,physical)))reason='recovery';
    else if(p.age>=34&&(loss=check('age',.16+Math.min(.12,(p.age-34)*.025),physical)))reason='age';
    else if(rolled.length&&traitSlump(p,y)&&(loss=check('slump',.18,rolled)))reason='slump';
    if(loss){ traitChange(p,tid,y,loss,false,reason); continue; }
    if(current.length>=PLAY_STYLE_MAX)continue;
    const cands=traitCandidates(p);
    const post=mvps.has(p.id)&&check('postseason',.24,cands.filter(k=>psFit(p,k)>=0));
    if(post){ traitChange(p,tid,y,post,true,'postseason'); continue; }
    if(p.age>=32||!full(p))continue;
    const mentors=vets.get(tid+':'+p.pos)||[];
    const shared=new Set(mentors.flatMap(playStyles));
    const learned=check('mentor',.28,cands.filter(k=>shared.has(k)&&psFit(p,k)>=-.35));
    if(learned)traitChange(p,tid,y,learned,true,'mentor');
  }
}
