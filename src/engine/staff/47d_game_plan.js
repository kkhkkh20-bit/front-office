/* ===== 12-06g 경기 운영 계획 (game plan, phase 1; owner 12-06: FM-tactics style, the manager runs the games and executes the agreed plan) =====
 The GM opens the manager's own current plan (03_depth depth(): lineup, batting order, rotation, bullpen order) and edits it with him:
   lines: lnR / lnL (lineup + batting order + positions vs RHP / LHP starters), rot (rotation order), pen (cl/su/mr/mu roles),
          pc (starter pitch-count cap), late (lead by 1-3 from the 7th: setup A -> setup B -> closer, next one when tired).
 Submitting asks the manager line by line: odds from relation, ego (stubbornness), evidence (ratings, form, position familiarity) and how often the GM
 has been changing things (gpOdds, shown before submitting). Rolls use withRng(rngHash('gp1206',...)) only, never main R().
 Accepted lines are stored in G.gplan.L; a line equal to the manager's own choice is not stored (it stays the manager's, dynamic).
 Sim (user club only, regular season + postseason, never the world build or farm/cup/ladder sides): depth() applies rot/pen (gpDepth),
 simGame0 applies the lineup for the opposing starter's hand after both sides are built (gpSideApply: rested/hurt/absent players fall back to the
 manager's pick), bringIn follows the late plan (gpLatePick), lim() caps the starter (s.gpPc). With no G.gplan every hook returns at once,
 so the game stream is unchanged. The plan belongs to the manager it was agreed with (mid) and the club (tid); a new manager or club voids it.
 Weekly (gpWeek, no main R): plans that work raise the relation, clear failures or absent planned players make the manager ask for a revision
 (and drop the plan after GP_REV_DAYS without one), frequent submissions strain the relation and can make a '프런트 개입' news story.
 AI clubs never get a plan (their managers keep their own logic). Old saves: no G.gplan = no plan; nothing to migrate. */
const GP_LINES=['lnR','lnL','rot','pen','pc','late','tac','php','pi','field','situ','tw']; /* cafe 12-19 tw: 이도류 등판일 타석 / 다음 날 지명타자 (47_two_way twPlanOf) */
const GP_LBL={lnR:'우투 상대 라인업',lnL:'좌투 상대 라인업',rot:'선발 로테이션',pen:'불펜 역할',pc:'선발 투구 수 한도',late:'리드 시 후반 계투',tac:'작전 성향',php:'대타 1순위',pi:'선수별 지시',field:'수비 전술',situ:'상황별 지시',tw:'이도류 출장'};
/* 12-07 v5 per-player instructions (plan line 'pi': {id:{st,bu,ap | pc,cd}}), only non-default values are stored. Batters: st steal 0 금지 / 1 감독 판단 / 2 그린라이트, bu bunt 0 금지 / 1 허용, ap approach 0 신중 / 1 보통 / 2 적극.
   Pitchers: pc own pitch cap as a starter (GP_PC), cd reliever use 0 상황 무관 / 1 접전만 (3점 차 이내). AI clubs never have a plan, so every instruction stays at the manager's default. */
const GP_PI={st:['도루',['금지','감독 판단','그린라이트'],1],bu:['번트',['금지','허용'],1],ap:['타석 접근',['신중','보통','적극'],1],cd:['등판 조건',['상황 무관','접전만'],0]};
const GP_FIELD={auto:'감독 판단',base:'기본',in:'내야 전진',dp:'병살 대형',deep:'외야 후진',left:'좌타 시프트',right:'우타 시프트',off:'안 함'};
const GP_FIELD_ROWS={
  base:['평소',['base','auto']],
  in:['3루 주자 · 2아웃 전 · 접전(후반)',['in','base','auto']],
  dp:['1루 주자 · 2아웃 전',['dp','base','auto']],
  deep:['후반 리드 지키기',['deep','base','auto']],
  left:['당겨치는 좌타자',['left','off','auto']],
  right:['당겨치는 우타자',['right','off','auto']]
};

const GP_FIELD_CONDITIONS={
  base:'평소',custom:'직접 설정',in:'3루 주자·2아웃 전·접전',dp:'1루 주자·2아웃 전',
  deep:'9회(후반) 1점 차 리드',bunt:'번트 예상 타자',left:'당겨치는 좌타자',
  right:'당겨치는 우타자',fast:'발 빠른 타자',power:'장타자',walk:'끝내기 위기'
};
const GP_FIELD_AXES={
  id:['내야 깊이',{auto:'감독 판단',normal:'보통',in:'전진',corners:'코너만 전진',dp:'병살 대형',back:'후진'}],
  ia:['내야 좌우',{auto:'감독 판단',normal:'정상',left:'좌타 시프트',right:'우타 시프트',pull:'타석 맞춤 시프트',partial:'부분 시프트',five:'5인 내야'}],
  od:['외야 깊이',{auto:'감독 판단',normal:'보통',in:'전진',deep:'후진(장타 방지)'}],
  oa:['외야 좌우',{auto:'감독 판단',normal:'정상',left:'좌측으로',right:'우측으로',pull:'당겨치는 쪽으로'}],
  sp:['특수',{none:'없음',line:'라인 수비',bunt:'번트 수비',hold:'견제 강화'}]
};
const GP_FIELD_MAX=12;
const GP_FIELD_WHEN={
  outs:['아웃',{any:'무관',lt2:'2아웃 전',0:'무사',1:'1아웃',2:'2아웃'}],
  score:['수비 팀 점수 차',{any:'무관',one:'1점 차',within1:'1점 차 이내',tie:'동점',lead1:'1점 리드',trail1:'1점 열세'}],
  hitter:['타자',{any:'무관',pull:'당겨치는 타자',left:'좌타석',right:'우타석',bunt:'번트 예상',fast:'발 빠른 타자',power:'장타자'}]
};
const GP_FIELD_INNING=[1,5,6,7,8,9,10];
const GP_FIELD_EXAMPLE={runners:4,inn:7,outs:'lt2',score:'one',hitter:'any'};
function gpFieldWhen(value){
  const runners=value?.runners, inn=value?.inn;
  const when={runners:Number.isInteger(runners)&&runners>=0&&runners<=7?runners:0,inn:GP_FIELD_INNING.includes(inn)?inn:1};
  for(const [k,[,opts]] of Object.entries(GP_FIELD_WHEN))
    when[k]=typeof value?.[k]==='string'&&Object.hasOwn(opts,value[k])?value[k]:'any';
  return when;
}
const gpFieldWhenActive=w=>!!(w.runners||w.inn>1||w.outs!=='any'||w.score!=='any'||w.hitter!=='any');
// Keep default predicates outside stored plans and suspended-game snapshots.
const GP_FIELD_AUTO_IN=[8,7].map(inn=>gpFieldWhen({runners:4,outs:'lt2',inn,score:'within1'}));
const GP_FIELD_AUTO_DP=gpFieldWhen({runners:1,outs:'lt2'});
function gpFieldLegacyAxes(pick){
  switch(pick){
    case 'in': case 'dp': return {id:pick};
    case 'deep': return {od:'deep'};
    case 'left': case 'right': return {ia:pick,oa:pick==='right'?'left':'right'};
    case 'base': case 'off': return {id:'normal',ia:'normal',od:'normal',oa:'normal'};
    default: return {};
  }
}
function gpFieldRule(condition,axes={},bands={}){
  const rule={condition};
  for(const [axis,[,options]] of Object.entries(GP_FIELD_AXES)){
    rule[axis]=Object.hasOwn(options,axes[axis])?axes[axis]:axis==='sp'?'none':'auto';
  }
  rule.bands=bands;
  if(condition==='custom')rule.when=gpFieldWhen(axes.when);
  return rule;
}
function gpFieldPreset(name){
  if(name==='auto')return gpFieldRule('base');
  const shift=name==='pull'?{ia:'pull',oa:'pull'}:gpFieldLegacyAxes(name);
  return gpFieldRule('base',{...gpFieldLegacyAxes('base'),...shift});
}
const GP_FIELD_AUTO={rules:[gpFieldRule('base')]};
function gpFieldFix(v,tid){
  if(!v)return {rules:[gpFieldRule('base')]};
  const clean=(r)=>{
    const bands={};
    for(const [key,x] of Object.entries(r.bands||{})){
      const id=Number(key), p=G.players[id];
      if(!Number.isInteger(id)||!p||!x||(tid!=null&&p.team!==tid))continue;
      const d=x.d===-1||x.d===1?x.d:0, a=x.a===-1||x.a===1?x.a:0;
      if(r.condition!=='base'||d||a)bands[id]={d,a};
    }
    const rule=gpFieldRule(r.condition,r,bands);
    if(r.legacy?.condition===r.condition&&GP_FIELD_ROWS[r.condition]?.[1].includes(r.legacy.pick)){
      rule.legacy={condition:r.condition,pick:r.legacy.pick,...(r.legacy.fo?{fo:1}:{})}; /* fo: formation replaced by a board preset, trigger kept */
    }
    return rule;
  };
  let rows=v.rules;
  if(!Array.isArray(rows)&&!rows&&!v.bands&&!Object.hasOwn(GP_FIELD_ROWS,v.mode)){
    rows=[{condition:'base',bands:v.players}];
  }else if(!Array.isArray(rows)){
    rows=Object.entries(GP_FIELD_ROWS).flatMap(([condition,[,choices]])=>{
      const value=v.rules?.[condition]??(v.mode===condition?condition:'auto');
      const pick=choices.includes(value)?value:'auto';
      const axes=gpFieldLegacyAxes(pick);
      const bands=v.bands?.[condition]??(condition==='base'?v.players:null);
      return [{...axes,condition,bands,legacy:{condition,pick}}];
    });
  }
  const base=rows.find(r=>r?.condition==='base')||{condition:'base'};
  return {rules:[...rows.filter(r=>r&&r.condition!=='base'&&Object.hasOwn(GP_FIELD_CONDITIONS,r.condition)).slice(0,GP_FIELD_MAX-1).map(clean),clean(base)]};
}
function gpFieldMigrate(){
  const g=G.gplan;
  if(g?.L?.field)g.L.field=gpFieldFix(g.L.field,g.tid);
}
function gpFieldBands(F,index){
  const normal=F?.rules.at(-1)?.bands, specific=F?.rules[index]?.bands;
  return specific&&specific!==normal?{...normal,...specific}:normal;
}
/* Recorded spray angles use field coordinates. Switch hitters have no per-point batting side in old saves. */
function gpFieldSpray(b,side){
  const S=b?.spr;
  const current=S?.y===G.year?S.points:[];
  const previous=(S?.y===G.year-1?S:b?.sprP);
  const points=[...(previous?.y===G.year-1?previous.points||[]:[]),...(current||[])].slice(-250);
  let n=0,left=0,right=0;
  for(const pt of points){
    const a=pt?.[2]; if(!Number.isFinite(a))continue;
    n++; if(a < -15)left++; else if(a > 15)right++;
  }
  return {n,left,right,pull:side==='R'?left:right,known:b?.bt!=='양'};
}
function gpFieldShift(spray,side,style){
  return spray.known&&spray.n>=30&&style>0&&spray.pull/spray.n>=(style===2?.42:.48)?(side==='R'?'right':'left'):'base';
}
function gpFieldChoice(rules,style,inn,outs,base,lead,readSpray,side){
  const level=row=>rules?.[row]&&rules[row]!=='auto'?Math.max(1,style):style;
  const C={inn,outs,base,lead,side,spray:readSpray};
  let row='base';
  if(gpFieldLegacyMatches('in',level('in'),C))row='in';
  else if(gpFieldLegacyMatches('dp',style,C))row='dp';
  else if(level('deep')>0&&inn>=8&&lead>=1&&lead<=3&&!base[1]&&!base[2])row='deep';
  else {
    const shift=side==='R'?'right':'left', lv=level(shift);
    if(lv>0&&gpFieldShift(readSpray(),side,lv)!=='base')row=shift;
  }
  const choice=rules?.[row]||'auto';
  return {row,pick:choice==='auto'?row:choice==='off'?'base':choice};
}

// Legacy rows and manager defaults keep the six-row table's thresholds.
function gpFieldLegacyMatches(condition,style,C){
  const {inn,base,lead,side,spray}=C;
  switch(condition){
    case 'in': return style>0&&gpFieldWhenMatches(GP_FIELD_AUTO_IN[style===2?1:0],C,style);
    case 'dp': return gpFieldWhenMatches(GP_FIELD_AUTO_DP,C,style);
    case 'deep': return style>0&&inn>=8&&lead>=1&&lead<=3&&!base[1]&&!base[2];
    case 'left': case 'right':
      return style>0&&condition===(side==='R'?'right':'left')&&gpFieldShift(spray(),side,style)===condition;
    default: return condition==='base';
  }
}
const GP_FIELD_MANAGER=[0,1,2].map(style=>({rules:['in','dp','deep','left','right','base']
  .filter(condition=>style>0||condition==='dp'||condition==='base')
  .map(condition=>({...gpFieldRule(condition),legacy:{condition,pick:'auto'}}))}));
function gpFieldWhenMatches(w,C,style){
  if(!w||!gpFieldWhenActive(w)||C.inn<w.inn)return false;
  for(let i=0;i<3;i++)if((w.runners&(1<<i))&&!C.base[i])return false;
  if(w.outs!=='any'&&(w.outs==='lt2'?C.outs>=2:C.outs!==Number(w.outs)))return false;
  const score=C.lead;
  if(w.score==='one'&&Math.abs(score)!==1||w.score==='within1'&&Math.abs(score)>1
    ||w.score==='tie'&&score!==0||w.score==='lead1'&&score!==1||w.score==='trail1'&&score!==-1)return false;
  if(w.hitter==='pull')return gpFieldShift(C.spray(),C.side,Math.max(1,style))!=='base';
  return w.hitter==='any'||gpFieldMatches(w.hitter,C,style,true);
}
function gpFieldMatches(condition,C,style,handOnly=false){
  const {inn,outs,base,lead,side,batter,isBot,buntLikely,spray}=C;
  switch(condition){
    case 'in': return !!base[2]&&outs<2&&Math.abs(lead)<=1;
    case 'dp': return !!base[0]&&outs<2;
    case 'deep': return inn>=9&&lead===1;
    case 'bunt': return buntLikely;
    case 'left': case 'right':
      return condition===(side==='R'?'right':'left')&&(handOnly||gpFieldShift(spray(),side,Math.max(1,style))===condition);
    case 'fast': return (batter?.r.spd??0)>=68;
    case 'power': return (batter?.r.pow??0)>=68;
    case 'walk': return isBot&&inn>=9&&lead>=0&&base.filter(Boolean).length>lead;
    default: return condition==='base';
  }
}
function gpFieldContext(batter,p,inn,outs,base,lead,isBot,buntLikely){
  const side=bipSide(batter,p);
  let sample;
  return {batter,side,inn,outs,base,lead,isBot,buntLikely,spray:()=>sample??=gpFieldSpray(batter,side)};
}
function gpFieldResolve(F,style,C,previewIndex){
  const {inn,outs,base,lead,spray,side}=C;
  F=F||GP_FIELD_AUTO;
  const index=previewIndex??F.rules.findIndex(r=>{
    if(r.condition==='custom')return gpFieldWhenMatches(r.when,C,style);
    const legacy=r.legacy?.condition===r.condition?r.legacy:null;
    return legacy?gpFieldLegacyMatches(r.condition,legacy.pick==='auto'?style:Math.max(1,style),C)
      :gpFieldMatches(r.condition,C,style);
  });
  const rule=F.rules[index], legacy=rule?.legacy;
  /* a migrated 12-11 table row keeps its old formation; edited axes apply on top of it (auto axes follow the old row, not the global manager judgment) */
  const legacyPick=legacy&&legacy.condition===rule.condition&&!legacy.fo?(legacy.pick==='auto'?rule.condition:legacy.pick==='off'?'base':legacy.pick):null;
  const original=legacyPick?gpFieldRule(rule.condition,gpFieldLegacyAxes(legacy.pick)):null;
  if(original){
    if(Object.keys(GP_FIELD_AXES).every(axis=>rule[axis]===original[axis])){
      const axes={id:'normal',ia:'normal',od:'normal',oa:'normal',sp:'none',...gpFieldLegacyAxes(legacyPick)};
      return {axes,players:gpFieldBands(F,index),pick:legacyPick,index,guardHome:false,active:false};
    }
  }
  const pick=legacyPick??gpFieldChoice(null,style,inn,outs,base,lead,spray,side).pick;
  const auto=gpFieldLegacyAxes(pick), axes={};
  for(const axis in GP_FIELD_AXES)axes[axis]=rule?.[axis]&&rule[axis]!=='auto'?rule[axis]:auto[axis]||'normal';
  if(axes.ia==='pull'||axes.oa==='pull'){
    const shift=previewIndex!=null?(side==='R'?'right':'left'):gpFieldShift(spray(),side,Math.max(1,style));
    if(axes.ia==='pull')axes.ia=shift==='base'?'normal':shift;
    if(axes.oa==='pull')axes.oa=shift==='base'?'normal':shift==='right'?'left':'right';
  }
  axes.sp=rule?.sp||'none';
  return {axes,players:gpFieldBands(F,index),pick,index,guardHome:rule?.id==='in'&&rule.id!==original?.id&&!!base[2]&&outs<2,
    active:Object.keys(GP_FIELD_AXES).some(k=>rule&&rule[k]!== (k==='sp'?'none':'auto'))};
}
function gpFieldExpectedBunt(bs,b,inn,outs,base,lead,level,slot){
  if(outs!==0||!base[0]||base[2]||inn>10||lead>1||lead< -2||bs.gpPI?.[b.id]?.bu===0)return false;
  const m=mgrFx(bs.tid);
  return level!==0&&(slot>=6||offV(b)<45)&&(inn>=6||(m.small??50)>=60);
}
function gpPiFix(v,tid){ const o={}; if(!v||typeof v!=='object')return o; for(const id of Object.keys(v).map(Number).filter(Number.isInteger).sort((a,b)=>a-b)){ const p=G.players[id], x=v[id]||{}; if(!p||(tid!=null&&p.team!==tid))continue; const y={};
    if(!p.isP){ if(x.st===0||x.st===2)y.st=x.st; if(x.bu===0)y.bu=0; if(x.ap===0||x.ap===2)y.ap=x.ap; } else { if(GP_PC.includes(+x.pc))y.pc=+x.pc; if(x.cd===1)y.cd=1; }
    if(Object.keys(y).length)o[id]=y; } return o; }
/* the manager's word on one player's instruction (null = fine) */
function gpPiWhy(id,x,tid){ const p=G.players[id], m=gpMgr(tid); if(!p||!x)return null; const sm=m&&!m.interim?(m.small??50):50, spd=p.r&&p.r.spd||50;
  if(x.st===2&&spd<55)return `${p.name}은(는) 발이 느려 그린라이트는 아웃만 늘어납니다`; if(x.st===0&&spd>=68)return `${p.name}의 발을 묶으면 아깝습니다`;
  if(x.bu===0&&sm>=65&&offV(p)<45)return `${p.name}은(는) 번트를 대야 할 타자입니다`; if(x.ap===2&&(p.r.eye||0)>=(p.r.pow||0)+12)return `${p.name}은(는) 공을 보는 타자라 적극 타격은 맞지 않습니다`; if(x.ap===0&&(p.r.pow||0)>=(p.r.eye||0)+12)return `${p.name}은(는) 장타자라 기다리면 손해입니다`;
  if(x.pc&&x.pc<90&&p.r.sta>=60)return `${p.name}은(는) 더 던질 수 있는 투수입니다`; if(x.pc&&x.pc>=110)return `${p.name} 혹사가 걱정됩니다`; return null; }
/* starter's pitch cap: his own instruction, else the team cap (06_game lim / overLimit) */
function gpCapOf(fs){ const x=fs.gpPI&&fs.cur&&fs.gpPI[fs.cur.id]; return x&&x.pc?x.pc:fs.gpPc||0; }
/* 패전조·롱릴리프 (all clubs, 06_game bringIn): the plan's pick, else a bullpen-role request, else the most durable arm outside closer and setup. No randomness */
function gpLrNat(pen){ if(!pen||pen.length<6)return null; let b=null; for(let i=4;i<pen.length;i++){ const p=pen[i]; if(p&&(!b||p.r.sta>b.r.sta))b=p; } return b; }
function gpLrOf(fs){ if(fs.gpLr!=null){ const p=fs.pen.find(q=>q.id===fs.gpLr); if(p)return p; } const b=typeof bproleOf==='function'?fs.pen.find(p=>bproleOf(fs.tid,p)==='lr'):null; return b||gpLrNat(fs.pen); }
/* batting approach as small symmetric rating shifts on the batProbs inputs (적극: fewer BB and K, a bit more contact and power; 신중: the reverse). GP_AP is set per game in simGame0 */
let GP_AP=null; const _gpApC=new Map();
function gpApB(b){ const a=GP_AP&&b?GP_AP.get(b.id):null; if(a==null||a===1)return b; const d=a===2?1:-1, k=b.id+':'+d+':'+b.r.con+':'+b.r.pow+':'+b.r.eye; let q=_gpApC.get(k); if(!q){ q=Object.create(b); q.r=Object.assign({},b.r,{con:b.r.con+2*d,pow:b.r.pow+1.5*d,eye:b.r.eye-3*d}); if(_gpApC.size>400)_gpApC.clear(); _gpApC.set(k,q); } return q; }
function gpApSet(S){ GP_AP=null; _gpApC.clear(); for(const k of ['h','a']){ const P=S[k]&&S[k].gpPI; if(!P)continue; for(const id in P)if(P[id].ap!=null)(GP_AP=GP_AP||new Map()).set(+id,P[id].ap); } }
/* 12-07 owner spec: the pinch hitter the manager reaches for first, vs a right-handed (R) / left-handed (L) pitcher; null = the manager picks */
const gpPhK=v=>({R:v&&v.R!=null?+v.R:null,L:v&&v.L!=null?+v.L:null});
function gpPhFit(o,tid){ const ok=id=>{ const p=id!=null&&G.players[id]; return !!p&&p.team===tid&&(!p.isP||twIs(p)); }; /* cafe 12-19: an 이도류 may be the designated pinch hitter */ const k=gpPhK(o); return {R:ok(k.R)?k.R:null,L:ok(k.L)?k.L:null}; }
const GP_RES_T={agree:'동의',note:'의견을 남기고 따름',modify:'조정해서 따름'}; /* review 12-07: one wording for the outcome everywhere (screen, notes) */
const GP_PEN={cl:'마무리',su:'필승조',mr:'중간계투',mu:'추격조'};
const GP_PC=[80,90,100,110], GP_SU_MAX=3, GP_REV_DAYS=10;
let _gpOff=0;
function gpOn(){ return !WORLD_BUILD&&!!G&&!!G.cal&&(period()==='season'||period()==='post'); }
/* the agreed plan of club tid, or null (never for AI clubs, other managers, the world build or with the plan switched off for a natural read) */
function gpCur(tid){ const g=G&&G.gplan; if(!g||_gpOff||tid==null||tid!==G.user||G.unemp||g.tid!==tid||WORLD_BUILD)return null; const m=G.mgr&&G.mgr[tid]; if(!m||m.id!==g.mid||!g.L)return null; gpPurge(g); return g; }
/* the manager's own reading with no agreed lines (for evidence and 'back to the manager' detection) */
// mvLog may run before the roster changes. Only invalidate the named player then.
function gpPurge(g,leavingId){ const tid=g.tid, L=g.L;
  const ok=id=>{ const p=id!=null&&G.players[id]; if(leavingId!=null ? String(id)!==String(leavingId) : p&&p.team===tid)return true;
    if(id!=null){ const departed=g.departed=g.departed||{}; departed[id]={name:p?.name||'은퇴·말소 선수',closer:id===L.pen?.cl||departed[id]?.closer===true}; }
    return false; };
  let n=0; const nz=id=>{ if(id!=null&&!ok(id)){ n++; return null; } return id; };
  for(const k of ['lnR','lnL'])if(Array.isArray(L[k]))for(const x of L[k])x[0]=nz(x[0]); if(Array.isArray(L.rot)){ const a=L.rot.filter(ok); n+=L.rot.length-a.length; L.rot=a; }
  if(L.pen&&typeof L.pen==='object'){ L.pen.cl=nz(L.pen.cl); if(L.pen.lr!==undefined)L.pen.lr=nz(L.pen.lr); for(const r of ['su','mr','mu'])if(Array.isArray(L.pen[r])){ const a=L.pen[r].filter(ok); n+=L.pen[r].length-a.length; L.pen[r]=a; } }
  if(L.php)for(const h of ['R','L'])L.php[h]=nz(L.php[h]); if(L.pi)for(const id of Object.keys(L.pi))if(!ok(+id)){ delete L.pi[id]; n++; }
  if(L.field){
    if(leavingId==null)L.field=gpFieldFix(L.field,tid);
    else {
      for(const rule of Array.isArray(L.field.rules)?L.field.rules:[])delete rule?.bands?.[leavingId];
      // Older saves use either a flat player map or maps by condition.
      delete L.field.players?.[leavingId];
      for(const bands of Object.values(L.field.bands||{}))delete bands?.[leavingId];
    }
  }
  return n; } /* review 12-07: ids of players who left the club are dropped (a re-signed player does not bring back old agreements); RNG-free, idempotent */
function gpNatTw(tid,d){ try{ return typeof twShowDH==='function'?twShowDH(tid,d):d; }catch(e){ return d; } }
function gpNatRun(f){ _gpOff++; try{ return f(); }finally{ _gpOff--; } }
/* cafe 12-13: before opening day (and in winter) games keep the manager's rotation (review 12-06 #5), but the plan screen built its rotation and
   bullpen from that depth, so a just-agreed SP5 swap snapped back on the board while the header said 합의. The screen reads depth through this
   (agreed rot/pen applied in any period); sims never do. Read-only, no RNG */
let _gpShow=0;
function gpShowRun(f){ _gpShow++; try{ return f(); }finally{ _gpShow--; } }
/* ---------- 12-06g2 tactics: one 'tac' line of levels 0/1/2 (1 = the manager's own way). Every club's game reads tacOf: the user club's agreed levels, otherwise its manager's defaults (parity) ---------- */
const GP_TAC={st:['도루',['자제','감독 성향','적극']],bu:['희생번트',['자제','감독 성향','적극']],ph:['대타',['자제','감독 성향','적극']],pr:['대주자',['자제','감독 성향','적극']],hook:['선발 교체',['빠르게','감독 성향','길게']],ibb:['고의4구',['안 함','상황별','적극']],al:['수비 위치',['정석','상황별','적극']],cl:['마무리 기용',['세이브 상황만','감독 성향','동점에도']]};
const GP_TAC_OFF=['st','bu','ph','pr'], GP_TAC_DEF=['hook','ibb','al','cl'];
/* the manager's defaults: defence-minded managers move fielders more, bullpen-first managers use the closer in tie games; the rest is level 1 (their own style is already in the base rules) */
function gpTacNat(tid){ const o={}; for(const k in GP_TAC)o[k]=1; let m=null; try{ m=typeof mgrFx==='function'?mgrFx(tid):null; }catch(e){} if(m&&!m.interim){ try{ mgrAttr(m); }catch(e){} const df=m.dfn??50; if(df>=65)o.al=2; else if(df<=32)o.al=0; if((m.pen??50)>=66)o.cl=2; } return o; }
function tacOf(tid){ const n=gpTacNat(tid), g=gpOn()?gpCur(tid):null, t=g&&g.L.tac; if(t&&typeof t==='object')for(const k in GP_TAC)if(t[k]===0||t[k]===1||t[k]===2)n[k]=t[k]; return n; }
const tacFix=t=>{ const o={}; for(const k in GP_TAC){ const v=t&&+t[k]; o[k]=v===0||v===1||v===2?v:1; } return o; };
const gpMgr=tid=>{ const m=G.mgr&&G.mgr[tid]; return m||null; };
const gpEgo=m=>m&&!m.interim?(m.ego??50):50, gpRel=m=>m&&!m.interim?(m.rel??60):60;
/* ---------- depth: rotation and bullpen (03_depth depth() calls this only when gpCur(tid)) ---------- */
function gpDepth(tid,sp,pen,pit){ const g=gpOn()||_gpShow&&!WORLD_BUILD?gpCur(tid):null; if(!g)return null; /* review 12-06 #5: league regular season / postseason only (cup and ladder exports read depth through gpNatRun) */ const L=g.L; let S=sp, P=pen;
  if(Array.isArray(L.rot)&&L.rot.length){ const ok=new Set(pit.map(p=>p.id)); const want=L.rot.map(id=>G.players[id]).filter(p=>p&&ok.has(p.id)&&rpPlanOf(tid,p)!=='sp2');
    const n=sp.length, out=want.slice(0,n), late=new Set(L.pen&&typeof L.pen==='object'?[L.pen.cl,...(L.pen.su||[])].filter(x=>x!=null):[]);
    for(const p of sp)if(out.length<n&&!out.includes(p)&&!late.has(p.id))out.push(p); /* an absent planned starter: the manager's next man fills in */
    if(out.length<n){ const alt=pen.filter(p=>!out.includes(p)&&!late.has(p.id)).map(p=>[spV(p)+roleBias(tid,p)+roleKeepSP(p),p]).sort((a,b)=>b[0]-a[0]); for(const [,p] of alt)if(out.length<n)out.push(p); for(const p of sp)if(out.length<n&&!out.includes(p))out.push(p); } /* cafe 12-18: never the agreed closer or setup men while another arm can start */
    const off=sp.filter(p=>!out.includes(p)); S=out; P=[...pen.filter(p=>!out.includes(p)),...off]; }
  if(L.pen&&typeof L.pen==='object')P=gpPenOrder(L.pen,P);
  return {sp:S,pen:P}; }
/* bullpen order the sim reads (06_game bringIn: pen[0] closer, pen[1..3] setup, the end of the list first in blowouts): cl, su, mr, unplanned, mu */
function gpPenOrder(R,pen){ const has=new Set(pen.map(p=>p.id)), pick=ids=>(ids||[]).map(id=>G.players[id]).filter(p=>p&&has.has(p.id));
  const used=new Set(), take=a=>a.filter(p=>!used.has(p.id)&&(used.add(p.id),true));
  let cl=take(pick(R.cl!=null?[R.cl]:[])); const su=take(pick(R.su)), mr=take(pick(R.mr)), mu=take(pick(R.mu)), lr=take(pick(R.lr!=null?[R.lr]:[])); const rest=pen.filter(p=>!used.has(p.id));
  if(!cl.length){ const c=su.shift()||rest.shift()||mr.shift(); if(c)cl=[c]; } /* planned closer out: the first setup man closes */
  return [...cl,...su,...mr,...rest,...mu,...lr]; }
/* entry: the manager keeps agreed players on the 1st team (entryVal bonus, user club only) */
function gpEntB(tid,p){ const g=gpOn()?gpCur(tid):null; if(!g||!p)return 0; const ids=gpIds(g.L); return ids.has(p.id)?4:0; }
function gpIds(L){ const S=new Set(); try{ for(const k of ['lnR','lnL'])for(const x of (L[k]||[]))S.add(x[0]); for(const id of (L.rot||[]))S.add(id); if(L.pen)for(const r of ['su','mr'])for(const id of (L.pen[r]||[]))S.add(id); if(L.pen&&L.pen.cl!=null)S.add(L.pen.cl); if(L.pen&&L.pen.lr!=null)S.add(L.pen.lr); if(L.php)for(const h of ['R','L'])if(L.php[h]!=null)S.add(L.php[h]); }finally{ S.delete(null); S.delete(undefined); } return S; }
/* ---------- the game: lineup by the opposing starter's hand, late relief, pitch cap (06_game simGame0) ---------- */
function gpSideApply(s,o,day,ps){ if(!s||!gpOn())return; const g=gpCur(s.tid); if(!g)return; const L=g.L;
  if(L.field)s.gpField=L.field;
  if(L.situ&&o)gpSitStart(s,o,L.situ);
  if(L.pc)s.gpPc=L.pc; if(L.php)s.php=gpPhK(L.php); if(L.pen&&L.pen.lr!=null)s.gpLr=L.pen.lr;
  if(L.pen&&Array.isArray(L.pen.su))s.gpSu=L.pen.su.slice();
  if(L.pen&&Array.isArray(L.pen.mu))s.gpMu=L.pen.mu.slice();
  if(L.pi){ const P=gpPiFix(L.pi,s.tid); if(Object.keys(P).length)s.gpPI=P; }
  if(L.late){ const su=L.pen&&Array.isArray(L.pen.su)?L.pen.su.map(id=>s.pen.find(p=>p.id===id)).filter(p=>p&&p!==s.pen[0]):s.pen.slice(1,3); s.gpL={a:su[0]||null,b:su[1]||null}; }
  const ln=L[o&&o.sp&&o.sp.th==='좌'?'lnL':'lnR']; if(Array.isArray(ln)&&ln.length===9)gpLnApply(s,ln,ps);
  if(s.php)gpTwPh(s); }
/* cafe 12-19: an 이도류 named first pinch hitter waits on the bench as his batting side (twView) on a day he could DH (not today's starter, rested).
   phSub then uses him as any designated pinch hitter; he leaves the bullpen for the day. No RNG */
function gpTwPh(s){ for(const h of ['R','L']){ const id=s.php[h], p=id!=null?G.players[id]:null; if(!p||p.team!==s.tid||!p.isP||!twIs(p)||s.twPH||p===s.sp||(s.twB&&s.twB.id===p.id)||!twDHReady(p,s.sp,SIMDAY))continue;
  const v=twView(p); s.twPH=v; s.bench.push(v); s.pen=s.pen.filter(q=>q.id!==p.id); s.spAll=(s.spAll||[]).filter(q=>q.id!==p.id); } }
/* QC 12-18 #4: who can take the field on day (the game's lineup and the 포지션 배치도 preview use this same test) */
const gpPlayable=(p,day)=>!!p&&healthy(p)&&!(p.susp>day);
/* cafe 12-18 #2 (마스터쉐프): a player who fills a plan slot on the day (injury, rest, suspension) does not inherit that batting slot. The rule order
   (orderList, the manager's own batting rules) of the nine who play gives each newcomer his slot; the agreed players keep their agreed order around
   him. Read-only, no RNG */
function gpOrdFace(p){ return p&&p.isP&&!p.twV&&typeof twIs==='function'&&twIs(p)?twBatFace(p):p; }
function gpOrdMerge(order,isNew,tid){ const nw=order.filter(isNew); if(!nw.length||nw.length===order.length)return order;
  let R; try{ R=orderList(order.map(gpOrdFace),tid).map(p=>p.id); }catch(e){ return order; } const ri=p=>{ const i=R.indexOf(p.id); return i<0?order.length:i; };
  const out=order.filter(p=>!isNew(p)); for(const p of [...nw].sort((a,b)=>ri(a)-ri(b)))out.splice(Math.min(ri(p),out.length),0,p); return out; }
/* cafe 12-18 #1 (마스터쉐프): an agreed lineup slot given to a backup while the regular at that spot was hurt is a stand-in (g.sub
   [{k:'lnR'|'lnL',pos,o:regular,i:backup,d,at?}]). A stand-in is a slot where the manager's own lineup with the injured batters healthy (lineupBats)
   puts an injured regular and the agreed line has someone else. On the day the regular is healthy and on the active roster, the manager puts him
   back in that slot (his agreed batting slot when he had one, else the rule slot) and tells the GM; a backup the GM named while the regular was
   healthy is never a stand-in and stays. Old saves (no g.subV): the plan date g.d decides (injury record covers it), once, no RNG */
const gpInjNow=p=>!!p&&(p.injOut>0||!!p.frehab);
function gpInjAt(p,d,y){ if(d===G.day&&gpInjNow(p))return true; return (p.injHist||[]).some(h=>h&&h.d!=null&&(y==null||h.y==null||h.y===y)&&h.d<=d&&d<(h.ret??(h.d+(h.days||0)))); }
function gpSubOf(tid,line,inj){ const out=[]; if(!Array.isArray(line)||line.length!==9||!inj.length)return out;
  let ln; try{ const {bats}=depthPools(tid), on=new Set(bats.map(p=>p.id)); ln=lineupBats(tid,[...bats,...inj.filter(p=>!on.has(p.id))]); }catch(e){ return out; }
  for(const X of inj){ const pos=Object.keys(ln).find(k=>ln[k]&&ln[k].id===X.id); if(!pos||line.some(x=>x[0]===X.id))continue; const y=line.find(x=>x[1]===pos); if(y&&y[0]!=null&&y[0]!==X.id)out.push({pos,o:X.id,i:y[0]}); }
  return out; }
function gpSubBats(tid,f){ return playersOf(tid).filter(p=>!p.isP&&f(p)&&!(typeof isAway==='function'&&isAway(p))); }
function gpSubNext(tid,prev,L,ch){ const old=prev&&Array.isArray(prev.sub)?prev.sub:[], out=old.filter(x=>!ch.has(x.k)&&Array.isArray(L[x.k])); const inj=gpSubBats(tid,gpInjNow);
  for(const k of ['lnR','lnL']){ if(!ch.has(k)||!Array.isArray(L[k]))continue; const b=prev&&prev.L&&prev.L[k];
    for(const x of gpSubOf(tid,L[k],inj)){ const r={k,...x,d:G.day}, i=Array.isArray(b)?b.findIndex(y=>y[0]===x.o):-1, ps=old.find(y=>y.k===k&&y.o===x.o&&y.at!=null); if(i>=0)r.at=i; else if(ps)r.at=ps.at; out.push(r); } }
  return out; }
function gpSubOld(g){ const out=[]; if(g.d==null||!g.L)return out; const inj=gpSubBats(g.tid,p=>gpInjAt(p,g.d,g.y)); for(const k of ['lnR','lnL'])for(const x of gpSubOf(g.tid,g.L[k],inj))out.push({k,...x,d:g.d}); return out; }
/* daily before the games (07_daily, after the entry moves); every step is read-only but the line swap and the mail (withRng) */
function gpSubDaily(){ const g=G.gplan; if(!g||!g.L||G.unemp||g.tid!==G.user)return; const tid=g.tid; if(!gpCur(tid))return;
  if(g.subV==null){ const S=gpSubOld(g); if(S.length)g.sub=S; g.subV=1; }
  if(!Array.isArray(g.sub)||!g.sub.length)return; const act=new Set(actOf(tid).map(p=>p.id)), back=new Map(), keep=[];
  for(const x of g.sub){ const X=G.players[x.o], line=g.L[x.k]; if(!X||X.team!==tid||!Array.isArray(line))continue; const j=line.findIndex(y=>y[0]===x.i&&y[1]===x.pos); if(j<0||line.some(y=>y[0]===x.o))continue; /* the GM changed that slot since: nothing to end */
    if(!healthy(X)||gpInjNow(X)||!act.has(X.id)){ keep.push(x); continue; }
    line.splice(j,1); const at=x.at!=null?Math.min(x.at,line.length):(()=>{ const o=gpOrdMerge([...line.map(y=>G.players[y[0]]).filter(Boolean),X],p=>p.id===X.id,tid); return Math.max(0,o.findIndex(p=>p.id===X.id)); })(); line.splice(at,0,[X.id,x.pos]);
    const b=back.get(X.id)||{X,pos:x.pos,Y:G.players[x.i]}; back.set(X.id,b); }
  if(keep.length)g.sub=keep; else delete g.sub; const m=gpMgr(tid);
  for(const {X,pos,Y} of back.values())gpMail(`${X.name} 복귀, ${POSS[pos]} 선발로 돌립니다`,`${m?m.name+' 감독: "':'"'}${X.name}이(가) 돌아왔습니다. 부상 동안 ${Y?Y.name+'에게 맡긴 ':''}${POSS[pos]} 자리는 오늘부터 다시 ${X.name}이(가) 선발로 나갑니다." 경기 운영 계획에서 부상 대체로 정한 지정이 끝났습니다. ${Y?Y.name+'은(는) 벤치에서 대기합니다.':''}`); }
function gpLnApply(s,plan,ps){ const rest=s.gpRest||new Set(); const all=[...s.order,...s.bench].filter(p=>p&&!p.isP&&!p.twV); const av=new Map(all.filter(p=>gpPlayable(p,SIMDAY)&&!rest.has(p.id)).map(p=>[p.id,p]));
  const mgrAt={}; for(const p of s.order)mgrAt[s.posOf[p.id]]=p; const ln={}, used=new Set(), reports=[];
  const logRest=(player,back,pos)=>{ const fat=player.fat||0,day=SIMDAY; reports.push(()=>restLog(s.tid,day,player,back,pos,fat)); };
  const dh=G.players[plan.find(x=>x[1]==='DH')?.[0]], tw=dh?.isP;
  /* QC 12-18 #1: the agreed DH plays. The manager's game-day 이도류 DH (s.twB) takes DH only when the plan's DH cannot (injured, resting) */
  const twSd=tw&&dh===s.sp&&twSdOk(dh,SIMDAY); /* cafe 12-19: the plan's DH is today's starter (등판일 타석: 함) */
  let pick=tw&&twDHCands(s.tid,depth(s.tid))?.includes(dh)&&(twSd||twDHReady(dh,s.sp,SIMDAY))?twView(dh,twSd):dh&&!tw&&av.has(dh.id)?null:s.twB;
  if(pick){ ln.DH=pick; used.add(pick.id); }
  const was={}; for(const p of s.order)was[p.id]=s.posOf[p.id]; const tired=(p,pos)=>{ if(fatigueWeekRest(p,SIMDAY))return true; if(was[p.id]===pos)return typeof rrRest==='function'?rrRest(s.tid,SIMDAY,ps,pos,p,false,p.fat||0):false; /* cafe 12-12: the manager's own draws for his starter at this spot ran in gameSide; the GM's slot rule is checked here for the plan's starter (deterministic, same answer as gameSide when it already applied it) */ const m=mgrFx(s.tid), re=!m||m.interim?50:mgrRestEff(m), fat=p.fat||0, thr=(pos==='C'?55:66)+(50-re)*.35; const c0=fat>thr&&(withRng(rngHash('gp1206r',s.tid,SIMDAY,p.id),R)<clamp((fat-thr)/30+(re-50)/150,.12,.95)||fat>=100); return typeof rrRest==='function'?rrRest(s.tid,SIMDAY,ps,pos,p,c0||fatigueBatterRest(s.tid,p,pos,SIMDAY),fat):c0; }; /* review 12-07: a starter the plan puts somewhere new gets that spot's rest check (catcher threshold, the GM's rest rules); the manager's own starters at their own spot were checked in gameSide */ /* review 12-06 #4: a bench player the plan starts gets the manager's fatigue rest check (gameSide only checked the manager's own starters); off the main stream */
  const rN=new Set(); for(const [id,pos] of plan){ const p=av.get(id); if(p&&!used.has(p.id)&&!ln[pos]){ if(tired(p,pos)){ av.delete(p.id); rest.add(p.id); rN.add(p.id); continue; } ln[pos]=p; used.add(p.id); } }
  const kept=[]; for(const [id0,pos] of plan){ if(ln[pos])continue; let q=mgrAt[pos], bk=false; const pp=G.players[id0]; if(pp&&rest.has(pp.id)&&typeof rrBack==='function'){ const bq=rrBack(s.tid,ps,pos); if(bq&&av.has(bq.id)&&!used.has(bq.id)&&(pos!=='C'||isC(bq))&&!fatigueWeekRest(bq,SIMDAY)){ q=bq; bk=true; } } /* cafe 12-12: a resting plan starter's slot goes to the GM's named backup first */
    if(pos==='DH'&&!bk&&!pick&&s.twB&&!used.has(s.twB.id)){ pick=s.twB; ln.DH=pick; used.add(pick.id); if(pp&&rN.has(pp.id)&&typeof restLog==='function')logRest(pp,pick,pos); continue; } /* QC 12-18 #1: the agreed DH sits today: the manager's 이도류 DH, as without a plan */
    if(!q||used.has(q.id)||!av.has(q.id)){ q=null; let bs=-1e9; const cOnly=pos==='C'&&[...av.values()].some(x=>!used.has(x.id)&&isC(x)); for(const x of av.values()){ if(used.has(x.id)||(cOnly&&!isC(x)))continue; const v=posScore(x,pos)-posFitPen(x,pos)/1.25-posOnlyPen(s.tid,x,pos); if(v>bs){ bs=v; q=x; } } }
    const og=!!q&&!bk&&restOutGrp(q,pos), back=x=>!!x&&!used.has(x.id)&&rest.has(x.id)&&gpPlayable(x,SIMDAY)&&all.includes(x)&&!restOutGrp(x,pos)&&(pos!=='C'||isC(x)); let kq=pp&&!used.has(pp.id)&&(rN.has(pp.id)&&(!q||og)||og&&back(pp))?pp:null; if(!kq&&og){ let bs=-1e9; for(const x of all)if(x!==pp&&back(x)){ const v=posScore(x,pos)-posFitPen(x,pos)/1.25; if(v>bs){ bs=v; kq=x; } } } if(kq){ q=kq; rest.delete(kq.id); rN.delete(kq.id); kept.push([pos,kq]); } /* QC 12-18 #2: nobody can replace a tired plan starter: he plays (as gameSide does), the GM hears why. Cafe 1165 (12-19): also when the only one left is untrained across the IF/OF line, the manager's own rest day for him included (his rest note is dropped below); with the plan's own man gone, a resting player of the group plays instead */
    if(!q)return false; ln[pos]=q; used.add(q.id); if(pp&&rN.has(pp.id)&&typeof restLog==='function')logRest(pp,q,pos); }
  const order0=plan.map(([,pos])=>ln[pos]); if(order0.length!==9||new Set(order0.map(p=>p.id)).size!==9)return false;
  const order=gpOrdMerge(order0,p=>!plan.some(([id,pos])=>id===p.id&&ln[pos]===p),s.tid); /* cafe 12-18 #2: a stand-in takes his rule slot, not the absent player's */
  const posOf={}; for(const k in ln)posOf[ln[k].id]=k;
  for(const [pos,p] of kept)if(typeof rrFail==='function')rrFail(s.tid,SIMDAY,ps,pos,p,reports);
  if(kept.length&&s.restWrites){ const K=new Set(kept.map(([,p])=>p.id)); s.restWrites=s.restWrites.filter(w=>!(w.pid!=null&&K.has(w.pid))); }
  const tw0=s.twB&&G.players[s.twB.id]; s.twB=pick; if(pick&&pick.bk){ s.twSD=s.sp; s.twRule=twRuleOf(s.tid); } else { delete s.twSD; delete s.twRule; } if(pick){ s.pen=s.pen.filter(p=>p.id!==pick.id); s.spAll=(s.spAll||[]).filter(p=>p.id!==pick.id); }
  if(tw0&&(!pick||pick.id!==tw0.id)){ const dd=depth(s.tid); if(dd.sp.includes(tw0)&&s.spAll&&!s.spAll.includes(tw0))s.spAll=dd.sp.filter(p=>p===tw0||s.spAll.includes(p)); if(dd.pen.includes(tw0)&&tw0!==s.sp&&!s.pen.includes(tw0)){ const i=dd.pen.indexOf(tw0), j=s.pen.findIndex(p=>dd.pen.indexOf(p)>i); s.pen.splice(j<0?s.pen.length:j,0,tw0); } } /* the manager's 이도류 DH sits: back with the pitchers as on a day without him at DH */
  s.order=order; s.posOf=posOf; s.bench=all.filter(p=>!used.has(p.id)); s.defv=teamDefV(ln);
  s.start=order.map((p,i)=>({id:p.id,n:p.name,o:i,pos:posOf[p.id]})); const box=new Map(); if(s.sp)box.set(s.sp.id,s.box.get(s.sp.id)||pz()); order.forEach(p=>box.set(p.bk||p.id,bz())); s.box=box; sideTraits(s); s.gpLn=1; const RL={}; for(const [id,pos] of plan){ const pp=G.players[id]; RL[pos]=pp&&pp.team===s.tid&&rest.has(pp.id)?pp:ln[pos]; } s.gpRrLn=RL; /* cafe 12-12: streaks (rrTrack) follow the plan's starters; one who rested gets his day off recorded */ if(s.restWrites)s.restWrites.push(...reports); else for(const write of reports)write(); return true; }
/* 7th inning on, lead 1-3: A in the 7th, B in the 8th, the closer from the 9th; a tired arm (not in av) passes to the next one, then the manager */
function gpLateList(fs,inn){ const g=fs.gpL; if(!g)return []; const cl=fs.pen[0], A=g.a, B=g.b; return (inn>=9?[cl,B,A]:inn===8?[B,A]:[A,B]).filter(Boolean); }
/* review 12-06 #2: at the start of the 7th/8th/9th with a 1-3 run lead the board's arm for the inning comes in (06_game half -> bringIn gpF) unless the current pitcher is already that arm or an earlier choice on the inning's list */
function gpLateDue(fs,inn,av){ const c=gpLatePick(fs,inn,av); if(!c)return null; const L=gpLateList(fs,inn), ic=L.indexOf(fs.cur); return ic>=0&&ic<=L.indexOf(c)?null:c; }
function gpLatePick(fs,inn,av){ return gpLateList(fs,inn).find(p=>av.includes(p))||null; }
/* ---------- the plan as the screen shows it ---------- */
function gpLnOf(d,tid){ const posOf={}; for(const k in d.ln)posOf[d.ln[k].id]=k; return orderList(d.start,tid).map(p=>[p.id,posOf[p.id]]); }
function gpPenOf(pen){ const R={cl:null,su:[],mr:[],mu:[],lr:null}; const lr=gpLrNat(pen); if(lr)R.lr=lr.id; pen.forEach((p,i)=>{ if(lr&&p===lr)return; if(i===0)R.cl=p.id; else if(i<=3)R.su.push(p.id); else if(pen.length>=7&&i>=pen.length-2)R.mu.push(p.id); else R.mr.push(p.id); }); return R; }
/* the manager's own plan (no agreed lines) */
function gpNat(tid=G.user){ return gpNatRun(()=>{ const d=depth(tid), ln=gpLnOf(gpNatTw(tid,d),tid); /* cafe 12-19: the manager's own lineup includes his 이도류 DH (twShowDH), so a plan built from it keeps him */ return {lnR:ln,lnL:ln.map(x=>[...x]),rot:d.sp.map(p=>p.id),pen:gpPenOf(d.pen),pc:0,late:0,tac:gpTacNat(tid),php:{R:null,L:null},pi:{},field:gpFieldFix(null),situ:[],tw:twPlanNat(tid)}; }); }
/* what the screen opens with: agreed lines where there are any, the manager's current choice elsewhere */
function gplDefault(tid=G.user){ const g=gpCur(tid), d=gpShowRun(()=>depth(tid)), N=gpNat(tid), L=g?g.L:{}; const pen=gpPenOf(d.pen);
  return {lnR:L.lnR?gpLnFix(L.lnR,N.lnR,tid):N.lnR,lnL:L.lnL?gpLnFix(L.lnL,N.lnL,tid):N.lnL,rot:d.sp.map(p=>p.id),pen:L.pen?gpPenFit(L.pen,d.pen):pen,pc:L.pc||0,late:L.late?1:0,tac:L.tac?Object.assign(gpTacNat(tid),tacFix(L.tac)):gpTacNat(tid),php:L.php?gpPhFit(L.php,tid):{R:null,L:null},pi:L.pi?gpPiFix(L.pi,tid):{},field:gpFieldFix(L.field,tid),situ:gpSitFix(L.situ),tw:L.tw?twPlanFix(L.tw):twPlanNat(tid),...(g?.book?{_book:g.book}:{})}; }
/* cafe 12-12: 포지션 진단 / 전력 구성 drew the manager's own lineup (depth) while 경기 운영 fields the agreed one. Screens read this: depth(tid)
   with ln/start/order taken from the agreed lineup for the next game (lnL when the opponent's projected starter is a lefty, else lnR), lines whose
   player left the entry filled as the plan screen shows them (gplDefault/gpLnFix). No agreed lineup (AI clubs, no plan, off season): depth as is.
   Read-only, no RNG */
/* batting face of an 이도류 pitcher for screens: a plain copy (twFlat), never stored; DH when he has no fielding spot */
function twBatFace(p){ const v=twFlat(p); if(!p.tw.pos)v.pos='DH'; return v; }
/* cafe 12-18 (선수 명단 UI): with no agreed lineup the preview applies the game's own 이도류 DH rule (twShowDH), so a two-way pitcher who bats today sits in the DH slot, not at the bottom of the roster */
function gpShowDepth(tid){ const d=gpShowDepth0(tid); return d.gpH?d:twShowDH(tid,d); }
function gpShowDepth0(tid){ const d=depth(tid); const g=gpOn()?gpCur(tid):null; if(!g)return d; const L=g.L;
  let h='R'; try{ const x=teamGames(tid,G.day,1)[0]; const sp=x&&x.op!=null?(projStarters(x.op,1)[0]||{}).sp:null; if(sp&&sp.th==='좌')h='L'; }catch(e){}
  const raw=L['ln'+h]; if(!Array.isArray(raw)||raw.length!==9)return d;
  let fx; try{ fx=gpLnFix(raw,gpNat(tid)['ln'+h],tid,p=>gpPlayable(p,G.day)); }catch(e){ return d; } /* QC 12-18 #4: an injured or suspended agreed starter is replaced here as in the game */
  const ln={}, order=[]; for(const [id,pos] of fx){ const p0=G.players[id]; if(!p0||p0.team!==tid||ln[pos]||!POSS[pos])return d; const p=pos==='DH'&&p0.isP&&twIs(p0)?twBatFace(p0):p0; ln[pos]=p; order.push(p); } /* cafe 12-17: an 이도류 pitcher at DH shows as his batting side (stats, ratings, traits), not as a pitcher row */
  const nw=new Set(fx.filter((x,i)=>x[0]!==raw[i][0]).map(x=>x[0])), ord=gpOrdMerge(order,p=>nw.has(p.id),tid); /* cafe 12-18 #2: the stand-in's slot as in the game */
  const on=new Set(order.map(p=>p.id)), seen=new Set(), bench=[...d.bench,...d.start].filter(p=>!p.isP&&!on.has(p.id)&&!seen.has(p.id)&&(seen.add(p.id),true));
  return {...d,ln,start:ORDER.filter(k=>ln[k]).map(k=>ln[k]),order:ord,bench,gpH:h}; }
/* review 12-06 #3: an agreed line whose player left the club (trade, release) shows the manager's pick for that position, as the game does */
function gpLnFix(L,N,tid,can){ const bats=actOf(tid).filter(p=>!p.isP&&(!can||can(p))), active=new Set(bats.map(p=>p.id)); const out=L.map(x=>[...x]); const tw=x=>x[1]==='DH'&&G.players[x[0]]?.team===tid&&G.players[x[0]].isP&&twIs(G.players[x[0]])&&(!can||can(G.players[x[0]])); const used=new Set(out.filter(x=>active.has(x[0])||tw(x)).map(x=>x[0]));
  if(can)N=N.filter(y=>active.has(y[0])); /* can: only players who can play that day fill a line */
  for(const x of out){ if(active.has(x[0])||tw(x))continue; const n=N.find(y=>y[1]===x[1]); let id=n&&!used.has(n[0])?n[0]:null; if(id==null){ const q=N.find(y=>!used.has(y[0])); id=q?q[0]:null; } if(id==null){ const b=bats.filter(p=>!used.has(p.id)).sort((a,c)=>posScore(c,x[1])-posScore(a,x[1]))[0]; id=b?b.id:null; } if(id!=null){ x[0]=id; used.add(id); } } return out; }
function gpPenFit(R,pen){ const on=new Set(pen.map(p=>p.id)), f=a=>(a||[]).filter(id=>on.has(id)); const o={cl:on.has(R.cl)?R.cl:null,su:f(R.su),mr:f(R.mr),mu:f(R.mu),lr:on.has(R.lr)?R.lr:null}; const seen=new Set([o.cl,...o.su,...o.mr,...o.mu,o.lr]); for(const p of pen)if(!seen.has(p.id))o.mr.push(p.id); if(o.cl==null){ const c=o.su.shift()??o.mr.shift(); o.cl=c??null; } return o; }
const gpKey=(k,v)=>JSON.stringify(k==='tw'?twPlanFix(v):k==='php'?gpPhK(v):k==='tac'?tacFix(v):k==='pi'?gpPiFix(v):k==='field'?gpFieldFix(v):k==='situ'?gpSitFix(v):k==='pen'&&v?{cl:v.cl??null,su:v.su||[],mr:v.mr||[],mu:v.mu||[],lr:v.lr??null}:v??null);
const gpSame=(k,a,b)=>gpKey(k,a&&a[k])===gpKey(k,b&&b[k]);
/* ---------- validation and warnings ---------- */
function gpCheck(D,tid=G.user,only){ const err=[], warn=[]; const own=p=>p&&p.team===tid, on=k=>!only||only.has(k); /* only: the changed lines (review 12-06 #3) */
  for(const k of ['lnR','lnL']){ if(!on(k))continue; const L=D[k]; if(!Array.isArray(L)||L.length!==9){ err.push(GP_LBL[k]+': 9명이 필요합니다.'); continue; }
    const ids=L.map(x=>x[0]), ps=L.map(x=>x[1]); if(new Set(ids).size!==9)err.push(GP_LBL[k]+': 같은 선수가 두 번 들어갔습니다.'); if(new Set(ps).size!==9||ps.some(x=>!ORDER.includes(x)))err.push(GP_LBL[k]+': 자리가 겹치거나 빠졌습니다.');
    for(const [id,pos] of L){ const p=G.players[id]; if(!own(p)||p.isP&&!(pos==='DH'&&twDHCands(tid,depth(tid))?.includes(p))){ err.push(GP_LBL[k]+': 타순에 배치할 수 없는 선수가 있습니다.'); break; } if(pos==='DH')continue; const f=posFitPen(p,pos);
      if(pos==='C'&&p.pos!=='C')warn.push({k,id,t:`${p.name}: 포수 경험이 없습니다`,bad:1}); else if(f>=4)warn.push({k,id,t:`${p.name}: ${POSS[pos]} 경험이 거의 없습니다`,bad:f>=8?1:0}); else if(f>1)warn.push({k,id,t:`${p.name}: ${POSS[pos]}는 아직 낯선 자리입니다`,bad:0}); } }
  if(!on('rot')&&!on('pen')){} else if(!Array.isArray(D.rot)||!D.rot.length||new Set(D.rot).size!==D.rot.length)err.push('선발 로테이션: 같은 투수가 두 번 들어갔거나 비었습니다.');
  else for(const id of D.rot){ const p=G.players[id]; if(!own(p)||!p.isP){ err.push('선발 로테이션: 우리 투수가 아닌 선수가 있습니다.'); break; } if(p.r.sta<rpThr(tid)-8)warn.push({k:'rot',id,t:`${p.name}: 선발로 길게 던질 체력이 모자랍니다`,bad:0}); }
  const P=D.pen; if(!on('pen')&&!on('rot')&&!on('late')){} else if(!P||P.cl==null)err.push('불펜 역할: 마무리를 한 명 정해 주세요.'); else if((P.su||[]).length>GP_SU_MAX)err.push(`불펜 역할: 필승조는 ${GP_SU_MAX}명까지입니다.`);
  if(P&&(D.rot||[]).some(id=>id===P.cl||(P.su||[]).includes(id)))err.push('불펜 역할: 선발 투수를 마무리·필승조로 정할 수 없습니다.');
  if(D.pc&&!GP_PC.includes(+D.pc))err.push('투구 수 한도를 골라 주세요.');
  if(on('tac')&&D.tac&&Object.keys(GP_TAC).some(k=>D.tac[k]!=null&&![0,1,2].includes(+D.tac[k])))err.push('작전 성향 값을 골라 주세요.');
  if(on('situ')&&D.situ){
    if(!Array.isArray(D.situ)||gpSitFix(D.situ).length!==D.situ.length)err.push('상황별 지시의 조건과 작전별 개수를 확인해 주세요.');
    else for(const r of D.situ)if(!r.off&&r.k==='cl'&&r.a==='early'&&r.to&&r.to<6)err.push('마무리 조기 투입은 6회부터 가능합니다.');
  }
  if(on('php')&&D.php)for(const h of ['R','L']){ const id=D.php[h]; if(id==null)continue; const p=G.players[id]; if(!own(p)||p.isP&&!twIs(p)){ err.push('대타 1순위: 우리 야수가 아닌 선수가 있습니다.'); break; } if((D[h==='L'?'lnL':'lnR']||[]).some(x=>x[0]===id))warn.push({k:'php',id,t:`${p.name}: ${h==='L'?'좌투':'우투'} 상대 선발 타순에 있어 대타로 나가지 않습니다`,bad:0}); }
  if(P&&P.lr!=null&&(P.lr===P.cl||(P.su||[]).includes(P.lr)||(D.rot||[]).includes(P.lr)))err.push('불펜 역할: 패전조는 마무리·필승조·선발과 겹칠 수 없습니다.');
  if(on('pi')&&D.pi&&typeof D.pi==='object'){ for(const id in D.pi){ const p=G.players[id]; if(!own(p)){ err.push('선수별 지시: 우리 선수가 아닌 선수가 있습니다.'); break; } } const P2=gpPiFix(D.pi,tid); for(const id in P2){ const w=gpPiWhy(+id,P2[id],tid); if(w)warn.push({k:'pi',id:+id,t:w,bad:0}); } }
  if(D.late&&P&&(P.su||[]).length<2)warn.push({k:'late',t:'필승조가 두 명 이상이어야 후반 계투 순서대로 갑니다',bad:0});
  return {err,warn}; }
function gpDefenseOnly(a,b){ return a.length===b.length&&a.every(([id],i)=>id===b[i][0])&&a.some(([,pos],i)=>pos!==b[i][1]); }
function gpChanged(D,tid=G.user){ const cur=gplDefault(tid); return new Set(GP_LINES.filter(k=>!gpSame(k,D,cur))); }
/* ---------- the manager's view of one changed line ---------- */
function gpEvid(k,D,N,tid){ const m=gpMgr(tid); let e=0; const why=[];
  if(k==='lnR'||k==='lnL'){ const sc=(p,pos)=>posScore(p,pos)+mgrForm(tid,p)*.7-posFitPen(p,pos)/1.25; const sum=L=>L.reduce((a,[id,pos])=>{ const p=G.players[id]; return a+(p?sc(p.isP&&twIs(p)?twView(p):p,pos):-50); },0);
    const dv=sum(D[k])-sum(N[k]); e+=clamp(dv/30,-.3,.1); const setD=JSON.stringify([...D[k]].map(x=>x.join(':')).sort()), setN=JSON.stringify([...N[k]].map(x=>x.join(':')).sort());
    if(setD===setN){ e+=.03; why.push('타순만 바꿈'); } else if(dv<=-3)why.push('감독 라인업보다 타격·수비 합계가 낮음'); else if(dv>=3)why.push('타격·수비 합계가 더 높음');
    const hand=k==='lnL'?'좌':'우', adv=L=>L.filter(([id])=>{ const p=G.players[id]; return p&&(p.bt==='양'||(hand==='좌'?p.bt==='우':p.bt==='좌')); }).length, da=adv(D[k])-adv(N[k]);
    if(da){ e+=clamp(da*.03,-.06,.09); why.push(`${hand}투 상대 유리한 타자 ${da>0?'+':''}${da}명`); }
    for(const [id,pos] of D[k]){ const p=G.players[id]; if(!p||pos==='DH')continue; if(pos==='C'&&p.pos!=='C'){ e-=.3; why.push(`${p.name} 포수 경험 없음`); } else if(posFitPen(p,pos)>=4){ e-=.08; why.push(`${p.name} ${POSS[pos]} 경험 부족`); } } }
  else if(k==='rot'){ const a=D.rot.filter(id=>!N.rot.includes(id)), r=N.rot.filter(id=>!D.rot.includes(id)), v=id=>{ const p=G.players[id]; return p?spV(p):0; };
    if(!a.length&&!r.length){ e+=.02; why.push('순번만 바꿈'); } else { const dv=a.reduce((s,id)=>s+v(id),0)-r.reduce((s,id)=>s+v(id),0); e+=clamp(dv/15,-.35,.08); why.push(dv<0?'빠지는 선발보다 들어오는 투수 능력이 낮음':'들어오는 투수 능력이 충분함');
      for(const id of a){ const p=G.players[id]; if(p&&p.r.sta<rpThr(tid)-5){ e-=.1; why.push(`${p.name} 선발 체력 부족`); } } } }
  else if(k==='pen'){ const pv=id=>{ const p=G.players[id]; return p?penV(p):0; }; const dc=pv(D.pen.cl)-pv(N.pen.cl); if(D.pen.cl!==N.pen.cl){ e+=clamp(dc/10,-.3,.06); why.push(dc<-2?'새 마무리 구위가 지금 마무리보다 약함':'마무리 교체'); }
    const ds=(D.pen.su||[]).reduce((s,id)=>s+pv(id),0)/Math.max(1,(D.pen.su||[]).length)-(N.pen.su||[]).reduce((s,id)=>s+pv(id),0)/Math.max(1,(N.pen.su||[]).length); if(gpKey('pen',{su:D.pen.su})!==gpKey('pen',{su:N.pen.su})){ e+=clamp(ds/12,-.2,.05); why.push(ds<-2?'필승조 평균 구위가 낮아짐':'필승조 조정'); }
    if(D.pen.cl===N.pen.cl&&gpKey('pen',{su:D.pen.su})===gpKey('pen',{su:N.pen.su})){ e+=.03; why.push('중간·추격조만 조정'); } }
  else if(k==='pc'){ const pc=+D.pc||0; if(pc){ const pen=m&&!m.interim?(m.pen??50):50; e-=clamp((92-pc)/50,0,.3)*(pen>=62?.4:1); if(pc>=110)e-=.05; why.push(pc<90?'선발을 짧게 끊으면 불펜 부담':pc>=110?'선발 혹사 우려':'무리 없는 한도'); } }
  else if(k==='late'){ if(D.late){ const pen=m&&!m.interim?(m.pen??50):50; e+=(pen-50)/200; why.push(pen>=60?'불펜 중심 감독이라 선호':pen<=40?'선발을 길게 쓰는 감독이라 꺼림':'상황 따라 판단하던 부분'); } }
  else if(k==='pi'){ const A=gpPiFix(D.pi,tid), B=gpPiFix(N.pi,tid); let n=0; for(const id in A){ if(JSON.stringify(A[id])===JSON.stringify(B[id]))continue; n++; e-=.02; const w=gpPiWhy(+id,A[id],tid); if(w){ e-=.06; why.push(w); } } if(n>=5){ e-=.05; why.unshift(`선수 ${n}명에게 따로 지시`); } else if(n&&!why.length)why.push(`선수 ${n}명 개별 지시`); }
  else if(k==='php'){ for(const h of ['R','L']){ const id=D.php&&D.php[h], p=id!=null&&G.players[id]; if(!p)continue; e-=.02; why.push(`${h==='L'?'좌투':'우투'} 상대 대타 1순위 ${p.name}`); } }
  else if(k==='situ'){
    const list=gpSitFix(D.situ).filter(r=>!r.off);
    const early=list.some(r=>r.a==='early'), young=list.some(r=>r.a==='young');
    if(early){ e-=(m?.pen??50)<45?.08:.02; why.push('마무리를 앞당기면 9회에 쓸 투수가 줄어듦'); }
    if(young)why.push('접전에서는 경험이 적은 대타의 부담도 고려');
    if(list.some(r=>r.a==='ban'&&r.k==='bu'&&r.bat==='heart'))why.push('중심 타선은 강공 유지');
    if(!why.length)why.push(list.length?'조건이 겹치면 위에서부터 한 가지를 따름':'상황별 지시 해제');
  }
  else if(k==='tw'){ const T=twPlanFix(D.tw), Nt=twPlanFix(N.tw), re=m&&!m.interim?mgrRestEff(m):50; /* cafe 12-19: a manager who rests players often dislikes extra 이도류 turns */
    for(const q of ['sd','nd']){ if(T[q]===Nt[q])continue; e-=.03; const l=q==='sd'?'등판일 타석 '+(T[q]?'함':'안 함'):'다음 날 지명타자 '+(T[q]?'출장':'쉼'); if(T[q]&&re>=60){ e-=.08; why.push(l+': 휴식을 중시하는 감독이라 꺼림'); } else why.push(l); } }
  else if(k==='tac'){ const T=tacFix(D.tac), Nt=tacFix(N.tac), sm=m&&!m.interim?(m.small??50):50, pn=m&&!m.interim?(m.pen??50):50; let n=0;
    for(const q in GP_TAC){ if(T[q]===Nt[q])continue; n++; e-=.03; const up=T[q]>Nt[q];
      if(['st','bu','pr'].includes(q)&&(up?sm<=35:sm>=65)){ e-=.08; why.push(`${GP_TAC[q][0]} ${GP_TAC[q][1][T[q]]}: ${up?'빅볼':'작전 야구'} 감독이라 꺼림`); }
      else if(q==='hook'&&(up?pn>=62:pn<=40)){ e-=.07; why.push(`선발 ${up?'길게':'빨리'}: ${pn>=62?'불펜 중심':'선발 중심'} 감독이라 꺼림`); }
      else if(q==='cl'&&!up&&pn>=66){ e-=.05; why.push('마무리를 아끼는 운용은 감독 방식과 다름'); }
      else why.push(`${GP_TAC[q][0]} ${GP_TAC[q][1][T[q]]}`); }
    if(n>=4){ e-=.05; why.unshift(`작전 ${n}개를 한꺼번에 바꿈`); } }
  return {e,why}; }
/* players in a changed line who cannot play now (the manager plays someone else that day; the line itself stands) */
const GP_DIS=.45;
function gpFix(k,D,tid){ const bad=id=>{ const p=G.players[id]; if(!p||p.team!==tid)return null; if(p.susp>G.day)return p.name+'(출장 정지)'; if(!healthy(p))return p.name+(p.injOut||p.frehab?'(부상)':'(출전 불가)'); if(!p.isP&&(p.fat||0)>=85)return p.name+'(피로)'; return null; };
  let ids=[]; if(k==='lnR'||k==='lnL')ids=(D[k]||[]).map(x=>x[0]); else if(k==='rot')ids=D.rot||[]; else if(k==='pen'&&D.pen)ids=[D.pen.cl,...(D.pen.su||[])].filter(x=>x!=null); else if(k==='php'&&D.php)ids=[D.php.R,D.php.L].filter(x=>x!=null); return ids.map(bad).filter(Boolean); }
/* submissions in the last n days (for churn) */
function gpRecent(n){ return (Array.isArray(G.gpLog)?G.gpLog:[]).filter(x=>G.day-x.d<n&&x.d<=G.day).length; }
/* odds for each changed line: [{k,l,p,why,back}] — back: the line goes back to the manager's own choice (always agreed, not stored) */
function gpDefenseEvid(next,prev){
  let e=0; const why=[];
  for(let i=0;i<next.length;i++){
    const [id,pos]=next[i], old=prev[i][1], p=G.players[id];
    if(!p||pos===old||pos==='DH')continue;
    const loss=posFitPen(p,pos)-(old==='DH'?0:posFitPen(p,old));
    e-=clamp(loss/35,0,.15);
    if(loss>=3)why.push(p.name+' '+POSS[pos]+' 수비 경험 부족');
  }
  return {e,why};
}
function gpOdds(D,tid=G.user){ const cur=gplDefault(tid), N=gpNat(tid), m=gpMgr(tid); const out=[];
  const churn=Math.min(.2,gpRecent(14)*.05), listen=typeof mplOn==='function'&&mplOn('listen')?.2:0;
  for(const k of GP_LINES){ if(gpSame(k,D,cur))continue; if(gpSame(k,D,N)||(k==='pc'&&!+D.pc)||(k==='late'&&!D.late)){ out.push({k,l:GP_LBL[k],p:1,why:['감독 본래 운영으로 돌아감'],back:true}); continue; }
    const defense=(k==='lnR'||k==='lnL')&&gpDefenseOnly(D[k],cur[k]);
    const ev=defense?gpDefenseEvid(D[k],cur[k]):gpEvid(k,D,k==='tac'?cur:N,tid); const p=!m||m.interim?.9:clamp(.62+(gpRel(m)-60)/110-(gpEgo(m)-50)/90+ev.e-churn+listen,.05,.95);
    out.push({k,l:GP_LBL[k],p:Math.round(p*100)/100,why:ev.why,fix:gpFix(k,D,tid),defense}); }
  return out; }
const gpNoWhy={lnR:'지금 라인업이 더 낫다고 봅니다',lnL:'좌투수 상대도 지금 타순이 더 낫다고 봅니다',rot:'지금 선발 순번이 더 안정적이라고 봅니다',pen:'지금 불펜 보직을 유지하면 좋겠습니다',pc:'투구 수는 선발의 당일 상태를 보고 정하고 싶습니다',late:'후반 계투는 상대 타순에 맞춰 바꾸고 싶습니다',tac:'지금 쓰는 작전이 우리 팀에 더 맞는다고 봅니다',tw:'이도류 출장은 그날 몸 상태를 보고 정하고 싶습니다',php:'대타는 상대 투수와 주자 상황을 보고 고르고 싶습니다',pi:'선수별 지시는 경기 흐름에 맞춰 내리고 싶습니다',field:'수비 위치는 타석마다 직접 정하고 싶습니다',situ:'이 상황은 경기 흐름도 살피고 싶습니다'};
/* submit: returns {res:'none'|'agree'|'partial'|'refuse'|'err', lines:[{k,l,ok,p,msg}], err:[]} */
function gpSubmit(D,tid=G.user){ if(G.unemp||tid!==G.user)return {res:'err',err:['맡은 구단이 없습니다.'],lines:[]}; const m=gpMgr(tid); if(!m)return {res:'err',err:['감독이 없습니다.'],lines:[]};
  const chk=gpCheck(D,tid,gpChanged(D,tid)); if(chk.err.length)return {res:'err',err:chk.err,lines:[]};
  const odds=gpOdds(D,tid); if(!odds.length)return {res:'none',err:[],lines:[]};
  const prev=gpCur(tid), L=prev?JSON.parse(JSON.stringify(prev.L)):{}; const n=G.gpN=(G.gpN|0)+1; const lines=[]; let asked=0, acc=0, no=0;
  let fixN=0; /* owner 12-07: a legal plan always goes through. The manager comments, a plan he disagrees with costs relationship, and players who cannot play (injury, fatigue, suspension) are replaced on the day by his pick */
  for(const o of odds){ if(!o.back)asked++; if(o.back)delete L[o.k]; else L[o.k]=o.k==='pen'?JSON.parse(JSON.stringify(D.pen)):o.k==='pc'?+D.pc:o.k==='late'?1:o.k==='tac'?tacFix(D.tac):o.k==='php'?gpPhK(D.php):o.k==='pi'?gpPiFix(D.pi,tid):o.k==='field'?gpFieldFix(D.field,tid):o.k==='situ'?gpSitFix(D.situ):o.k==='tw'?twPlanFix(D.tw):JSON.parse(JSON.stringify(D[o.k]));
    const fx=o.back?[]:o.fix||[], dis=!o.back&&o.p<GP_DIS; if(fx.length)fixN++; if(dis)no++; else if(!o.back)acc++;
    lines.push({k:o.k,l:o.l,ok:true,dis,fix:fx,p:o.p,msg:o.back?'제 방식대로 돌아가겠습니다.':fx.length?`그렇게 하겠습니다. 다만 ${fx.slice(0,3).join(', ')}은(는) 그날 제가 다른 선수로 정하겠습니다.`:dis?`${(o.defense?'수비 배치는 지금 구성이 더 낫다고 봅니다':gpNoWhy[o.k])}${o.why.length?` (${o.why.slice(0,2).join(', ')})`:''}. 그래도 단장님 뜻대로 하겠습니다.`:'좋습니다. 그렇게 가 보겠습니다.'}); }
  const back=lines.some(x=>x.ok&&odds.find(o=>o.k===x.k).back);
  if(Object.keys(L).length){ const r=G.sea&&G.sea.rec&&G.sea.rec[tid]||{w:0,l:0}, sub=gpSubNext(tid,prev,L,new Set(odds.map(o=>o.k))); G.gplan={tid,mid:m.id,d:G.day,y:G.year,L,...(sub.length?{sub}:{}),subV:1,...(D._book?{book:D._book}:{}),review:odds.filter(o=>!o.back).map(o=>o.defense?o.k+':def':o.k),ev:{d:G.day,w:r.w||0,l:r.l||0,y:G.year}}; } else delete G.gplan;
  if(asked){ const L0=Array.isArray(G.gpLog)?G.gpLog.filter(x=>G.day-x.d<60):[]; const churn=L0.some(x=>G.day-x.d<7); L0.push({d:G.day,n:asked,a:acc}); G.gpLog=L0;
    if(!m.interim){ m.rel=clamp((m.rel??60)-Math.min(2,no)-(churn?1:0),0,100); } gpPress(tid); }
  const res=fixN?'modify':no?'note':'agree';
  return {res,err:[],lines,churn:asked&&gpRecent(7)>1}; }
/* heavy meddling: four or more submissions in 30 days makes a story (once per 45 days); news() randomness stays off the main stream */
function gpPress(tid){ if(gpRecent(30)<4)return; if(G.gpNews!=null&&G.day-G.gpNews<45)return; G.gpNews=G.day; const m=gpMgr(tid), nm=m?m.name+' 감독':'감독';
  try{ withRng(rngHash('gp1206n',G.year,G.day),()=>news('언론',`${tshort(tid)} 프런트 개입 논란`,`${tshort(tid)} 프런트가 최근 한 달 사이 ${gpRecent(30)}차례 경기 운영 계획 수정을 ${nm}에게 요구했다는 이야기가 나온다. 라인업과 불펜 운용까지 단장실 의견이 들어간다는 평가다.`,-2,{tid})); }catch(e){} }
/* GM hands everything back to the manager (no ask) */
function gpClear(){ if(!G.gplan)return '이미 감독의 운영 계획대로입니다.'; delete G.gplan; const m=gpMgr(G.user); return `${m?m.name+' 감독':'감독'}에게 경기 운영을 모두 맡겼습니다.`; }
/* ---------- weekly review (07_daily, no main R) ---------- */
function gpWeek(){ const g=G.gplan; if(!g)return; const tid=G.user, m=gpMgr(tid);
  if(G.unemp||g.tid!==tid||!m||m.id!==g.mid){ delete G.gplan; if(!G.unemp&&m&&g.tid===tid)gpMail(`새 감독과 경기 운영 계획`,`${m.name} 감독은 자기 운영 계획으로 시작합니다. 경기 운영 계획 화면에서 다시 맞춰 주십시오.`); return; }
  if(period()!=='season')return;
  if(g.rev&&!g.rev.expired&&G.day-g.rev.d>=GP_REV_DAYS){ g.rev.expired=true; if(!m.interim)m.rel=clamp((m.rel??60)-2,0,100); gpMail('경기 운영 계획 불만',`${m.name} 감독: "수정을 요청한 지 ${GP_REV_DAYS}일이 지났습니다. 계획대로 하겠지만 결과는 프런트가 책임지셔야 합니다." 관계 나빠짐.`); return; } /* One penalty per unresolved request; the plan stays. */
  const r=G.sea&&G.sea.rec&&G.sea.rec[tid]; if(!g.ev||(g.ev.y??g.y)!==G.year||(r&&((r.w||0)<(g.ev.w||0)||(r.l||0)<(g.ev.l||0))))g.ev={d:G.day,w:r&&r.w||0,l:r&&r.l||0,y:G.year}; /* review 12-07: a new season starts a new baseline */ const ev=g.ev; const why=[];
  if(r){ const w=(r.w||0)-ev.w, l=(r.l||0)-ev.l, n=w+l; if(n>=10){ const pct=w/n; if(pct>=.58){ if(!m.interim)m.rel=clamp((m.rel??60)+1,0,100); gpMail('경기 운영 계획 순항',`${m.name} 감독: "합의한 운영으로 ${w}승 ${l}패입니다. 잘 맞고 있습니다." 관계 조금 좋아짐.`); g.ev={d:G.day,w:r.w||0,l:r.l||0,y:G.year}; }
    else if(pct<=.38){ if(!m.interim)m.rel=clamp((m.rel??60)-1,0,100); why.push(`합의 뒤 ${w}승 ${l}패`); g.ev={d:G.day,w:r.w||0,l:r.l||0,y:G.year}; } else if(n>=20)g.ev={d:G.day,w:r.w||0,l:r.l||0,y:G.year}; } }
  gpPurge(g);
  const L=g.L, scope=g.review?Object.fromEntries(Object.entries(L).filter(([k])=>g.review.includes(k)||g.review.includes(k+':def'))):L;
  const gone=[...gpIds(scope)].map(id=>G.players[id]).filter(p=>p&&(!healthy(p)||(entryOn()&&!p.e1)));
  const departed=Object.values(g.departed||{}).filter(p=>!p.closer||!!scope.pen);
  if(gone.length+departed.length>=2||gone.some(p=>p.id===L.pen?.cl)||departed.some(p=>p.closer)){
    why.push(`계획에 든 ${[...gone,...departed].slice(0,3).map(p=>p.name).join('·')} 등을 쓸 수 없음(부상·2군·이적)`);
  }
  delete g.departed;
  let lgE=4.6; try{ lgE=lgOf(G.year).era||4.6; }catch(e){}
  for(const id of (scope.rot||[])){ const p=G.players[id]; const f=p&&spForm(p); if(f&&f.n>=3&&f.era>lgE+2)why.push(`${p.name} 최근 선발 부진(평균자책 ${f.era.toFixed(2)})`); }
  const slump=[...new Set([...((!g.review||g.review.includes('lnR'))&&L.lnR||[]),...((!g.review||g.review.includes('lnL'))&&L.lnL||[])].map(x=>x[0]))].map(id=>G.players[id]).filter(p=>p&&p.team===tid&&mgrForm(tid,p)<=-3.5); if(slump.length>=2)why.push(`${slump.slice(0,3).map(p=>p.name).join('·')} 타격 부진`);
  if(why.length&&!g.rev){ g.rev={d:G.day,why:why.slice(0,3)}; gpMail('경기 운영 계획 수정 요청',`${m.name} 감독: "합의한 계획이 지금 잘 맞지 않습니다. ${why.slice(0,3).join(' / ')}. ${GP_REV_DAYS}일 안에 다시 맞춰 주시면 좋겠습니다." 계획에 없는 상황과 쓸 수 없는 선수는 이미 감독이 정합니다.`); }
  if(!why.length&&g.rev&&g.rev.expired)delete g.rev; }
function gpMail(subj,body){ try{ withRng(rngHash('gp1206m',G.year,G.day,subj),()=>mail('감독실',subj,body,{kind:'감독',acts:[{l:'경기 운영 계획',a:'go',v:'roster:gplan'}]})); }catch(e){} }

function gpBullpenStatus(p,day,ps=false,memo=null){
  return !relAvail(p,day,ps,true,memo)?'휴식':consecDays(p,day)>0?'연투 주의':'가능';
}
function gpLineupStatus(L,warnings=[],tid=G.user){
  const filled=new Set(L.filter(([id])=>id!=null).map(([id])=>id)).size;
  const positions=L.filter(([id])=>id!=null).map(([,pos])=>pos);
  const issue=positions.length!==new Set(positions).size?'수비 위치 중복':positions.some(pos=>!ORDER.includes(pos))?'잘못된 수비 위치':filled<L.length?'선수 중복 또는 빈자리':filled!==9?'선발 빈자리':L.some(([id])=>G.players[id]?.team!==tid||G.players[id]?.isP)?'우리 야수가 아닌 선수가 있습니다':warnings[0]?.t||'수비 중복 없음';
  return '선발 '+filled+'/9 · '+issue;
}
