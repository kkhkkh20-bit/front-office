/* Roster mode (owner 12-09): players share roster sets (an Excel workbook; a .fopatch may embed one as data.xlsx).
   Roster mode builds a fresh, unclaimed world for the set's season (default 2027), then every club that appears in the
   선수 sheet loses its generated players and gets the file's players instead. AI clubs and the user's club are treated the
   same way (the user picks a club only after this). Every row registers a new player (ids from another world mean nothing
   here). The 로스터 sheet carries the name, season, first draft order and last season's champion. No main RNG. */
const RS_SHEET='로스터', RS_Y0=2027, RS_YMIN=2026, RS_YMAX=2028;
const RS_KEYS={title:'이름',author:'제작자',ver:'버전',desc:'설명',made:'제작 게임 버전',y:'시즌',champ:'지난 시즌 우승',runner:'지난 시즌 준우승'};
const rsPick=n=>'지명 '+n+'순위';
/* clubs by every name a file may use: the current names plus the names the file's 구단 sheet gives each id */
function rsClubNames(sheets){
  const names=exlLookup(G.teams,t=>[tfull(t),tnick(t)]);
  const rows=sheets['구단'];
  if(Array.isArray(rows)&&rows.length>1){
    const head=rows[0].map(exlText), id=head.indexOf('id'), disp=head.indexOf('구단명'), abbr=head.indexOf('약칭');
    for(const r of rows.slice(1)){
      const tid=id>=0&&/^\d+$/.test(exlText(r[id]))?+exlText(r[id]):null;
      if(tid==null||!G.teams[tid])continue;
      for(const k of [disp,abbr])if(k>=0&&exlText(r[k])&&!names.has(exlText(r[k])))names.set(exlText(r[k]),tid);
    }
  }
  return names;
}
function rsSettings(sheets){
  const out={title:'',author:'',y:RS_Y0,order:null,champ:null,runner:null,errors:[]};
  const rows=sheets[RS_SHEET];
  if(!Array.isArray(rows))return out;
  const kv=new Map();
  for(const r of rows.slice(1)){ const k=exlText(r?.[0]); if(k&&!kv.has(k))kv.set(k,exlText(r?.[1])); }
  out.title=(kv.get(RS_KEYS.title)||'').slice(0,40);
  out.author=(kv.get(RS_KEYS.author)||'').slice(0,40);
  out.ver=(kv.get(RS_KEYS.ver)||'').slice(0,20); out.desc=(kv.get(RS_KEYS.desc)||'').slice(0,300); out.made=(kv.get(RS_KEYS.made)||'').slice(0,20);
  const y=kv.get(RS_KEYS.y);
  if(y){
    if(/^\d{4}$/.test(y)&&+y>=RS_YMIN&&+y<=RS_YMAX)out.y=+y;
    else out.errors.push(`시즌은 ${RS_YMIN}~${RS_YMAX} 사이로 넣어 주세요. ${RS_Y0}시즌으로 시작합니다.`);
  }
  return {...out,kv};
}
/* club-dependent settings are read after the 구단 sheet renames */
function rsClubSettings(set,names){
  const kv=set.kv||new Map(), club=(k,label)=>{
    const v=kv.get(k);
    if(!v)return null;
    const tid=names.get(v);
    if(tid==null){ set.errors.push(`${label}: 구단 ‘${v}’을 찾을 수 없습니다.`); return null; }
    return tid;
  };
  set.champ=club(RS_KEYS.champ,'지난 시즌 우승');
  set.runner=club(RS_KEYS.runner,'지난 시즌 준우승');
  if(set.champ!=null&&set.runner===set.champ){ set.errors.push('우승과 준우승 구단이 같습니다. 준우승은 건너뜁니다.'); set.runner=null; }
  const picks=[];
  for(let i=1;i<=G.teams.length;i++){ const v=kv.get(rsPick(i)); if(v)picks.push([i,v]); }
  if(picks.length){
    const order=picks.map(([i,v])=>names.get(v));
    if(picks.length!==G.teams.length||order.some(t=>t==null)||new Set(order).size!==order.length)
      set.errors.push(`첫 신인 드래프트 순서는 ${G.teams.length}개 구단을 한 번씩 넣어야 합니다. 지난 시즌 순위의 역순을 씁니다.`);
    else set.order=order;
  }
  delete set.kv;
  return set;
}
/* Apply a roster set to the current unclaimed world G. Returns a summary for the preview screen. */
function rosterSetApply(sheets){
  const res={clubs:[],players:0,removed:0,stats:0,errors:[],notes:[]};
  const set=rsSettings(sheets);
  G.rosterSet={y:G.year,title:set.title,author:set.author,ver:set.ver,desc:set.desc};
  const names=rsClubNames(sheets);
  rsClubSettings(set,names);
  res.errors.push(...set.errors);
  // 선수: every row registers a player; ids and the release column do not carry over between worlds
  let play=sheets['선수'];
  const touched=new Map(), ysRows=[];
  if(Array.isArray(play)&&play.length>1){
    const head=play[0].map(v=>exlText(v).replace(/^﻿/,''));
    // two-way ratings cannot be set on a new player: the row registers with its main role
    const two=(h)=>h.startsWith('겸업')||h.startsWith('twr.')||h==='twpot';
    const keep=head.map((h,i)=>!['id','삭제','del'].includes(h.toLowerCase())&&!two(h)?i:-1).filter(i=>i>=0);
    if(play.slice(1).some(r=>head.some((h,i)=>two(h)&&exlText(r?.[i]))))res.notes.push('겸업 능력치 열은 로스터 모드에서 쓰지 않습니다. 겸업 선수는 주 역할로 등록합니다.');
    // 등록: 정식 or 육성 (roster files only; set after registration)
    const yi=head.indexOf('등록'), at=k=>head.indexOf(k);
    if(yi>=0)for(const r of play.slice(1))if(exlText(r?.[yi])==='육성')ysRows.push([exlText(r[at('이름')]),exlText(r[at('구단')]),exlDate(exlText(r[at('생년월일')]))]);
    play=play.map(r=>keep.filter(i=>i!==yi).map(i=>r?.[i]??''));
    const col=play[0].map(exlText), ti=col.indexOf('구단'), fi=col.indexOf('외국인');
    for(const r of play.slice(1)){
      const tid=ti>=0?names.get(exlText(r[ti])):null;
      if(tid==null)continue;
      const o=touched.get(tid)||{n:0,f:false};
      o.n++; if(fi>=0&&exlText(r[fi]))o.f=true;
      touched.set(tid,o);
    }
  }
  // clubs in the file start from an empty roster (their own imports stay only when the file lists none for that club)
  for(const [tid,o] of touched){
    for(const p of Object.values(G.players)){
      if(p.team!==tid||(p.foreign&&!o.f))continue;
      dropP(p.id); res.removed++;
    }
  }
  apDirty();
  const input={};
  if(play)input['선수']=play;
  if(Array.isArray(sheets['구단'])){
    const club=sheets['구단'], head=club[0].map(exlText), drop=new Set(['연고지','수용 인원','모기업']);
    const keep=head.map((h,i)=>drop.has(h)?-1:i).filter(i=>i>=0);
    input['구단']=club.map(r=>keep.map(i=>r?.[i]??''));
  }
  if(Array.isArray(sheets['기록']))input['기록']=sheets['기록'];
  if(sheets['스태프'])res.notes.push('스태프 시트는 로스터 모드에서 쓰지 않습니다.');
  if(Object.keys(input).length){
    const p=exlPreview(input);
    if(p.err){ res.errors.push(p.err); }
    else{
      if(p.delta.length)exlDeltaWrite(p.delta,2);
      res.players=p.rows.filter(r=>r.isNew).length;
      res.stats=p.rows.filter(r=>!r.isNew&&r.changes.some(c=>c.startsWith('시작 전 기록'))).length;
      res.errors.push(...p.errors);
      res.notes.push(...p.notes.filter(n=>!n.includes('스태프')));
    }
  }
  delete G.excelUndo;
  for(const [name,club,birth] of ysRows){
    const p=Object.values(G.players).find(q=>q.name===cosmNameClean(name)&&q.team!=null&&q.team===names.get(club)&&exlBirth(q)===birth);
    if(p&&ysOk(p))ysSet(p); else if(p)res.errors.push(name+': 육성선수는 국내 선수, 연봉 1억 이하, 다년계약이 아닐 때만 등록할 수 있습니다.');
  }
  apDirty();
  // last season's champion and the first rookie draft order (both only from the file)
  const h=(G.history||[]).find(x=>x.y===G.year-1);
  if(h&&set.champ!=null){ h.champ=set.champ; h.runner=set.runner??null; }
  if(set.order)G.dr1F={y:G.year,ord:[...set.order].reverse()}; // draftOrders: the first season's order is the reverse of ord
  G.rosterSet={...G.rosterSet,champ:set.champ,runner:set.runner,order:set.order,clubs:[...touched.keys()].sort((a,b)=>a-b),fClubs:[...touched].filter(([,o])=>o.f).map(([t])=>t).sort((a,b)=>a-b),players:res.players};
  try{ projRecalc(.7); }catch(e){}
  res.clubs=[...touched.keys()].sort((a,b)=>a-b).map(tid=>({tid,name:tfull(tid),n:rosterN(tid)}));
  // non-blocking: the season still plays, the club fixes these in its first weeks
  res.warnings=[];
  for(const c of res.clubs){
    if(c.n<ROSTER_MIN)res.warnings.push(c.name+': 정식 선수 '+c.n+'명으로 최소 '+ROSTER_MIN+'명보다 적습니다.');
    if(c.n>ROSTER_MAX)res.warnings.push(c.name+': 정식 선수 '+c.n+'명으로 한도 '+ROSTER_MAX+'명을 넘습니다.');
    try{ const {pay,cap}=capInfo0(c.tid); if(pay>cap)res.warnings.push(c.name+': 연봉 총액 '+money(pay)+'이 샐러리캡 '+money(cap)+'을 넘습니다.'); }catch(e){}
  }
  res.set=set;
  return res;
}
/* The pick screen cards after the rosters changed: same formula as the take-mode rebalance (worldForPick). */
function rosterSetPreview(W){
  const P0=new Map((W.preview||[]).map(x=>[x.tid,x]));
  return worldPreview().map(x=>{ const o=P0.get(x.tid)||{}; return {...x,room:o.room==null?null:o.room+((o.pay||0)-(x.pay||0)),fin:o.fin,ownN:o.ownN,cmp:o.cmp}; });
}
/* Workbook for sharing: 로스터 settings, clubs, players without ids, and three recent seasons plus career stats in the importable form. */
function rosterSetWorkbook(title,author,year){
  const book=exlWorkbook(false);
  const y=year||(RS_Y0>G.year?RS_Y0:G.year+1), last=y-1;
  const past=[...(G.history||[])].reverse().find(h=>h.y<=last&&h.champ!=null);
  const order=(()=>{ try{ const d=G.ps&&G.ps.done?draftBaseOrder():null; return d||[]; }catch(e){ return []; } })();
  const settings=[['항목','값'],[RS_KEYS.title,title||''],[RS_KEYS.author,author||''],[RS_KEYS.ver,'1'],[RS_KEYS.desc,''],[RS_KEYS.made,String(typeof GAME_VER!=='undefined'?GAME_VER:'')],[RS_KEYS.y,y],
    [RS_KEYS.champ,past?tfull(past.champ):''],[RS_KEYS.runner,past&&past.runner!=null?tfull(past.runner):''],
    ...G.teams.map((t,i)=>[rsPick(i+1),order[i]!=null?tfull(order[i]):''])];
  const cols=[...EXL_PLAY.filter(([k])=>!['id','del'].includes(k)),['ys','등록','정식 또는 육성. 육성은 국내 선수, 연봉 1억 이하, 다년계약이 아닐 때만.']];
  const players=Object.values(G.players).filter(p=>p.team!=null&&!p.prospect&&!p.fdPool);
  const stats=[];
  const sumRows=(rows,isP)=>{
    const o={};
    for(const [k] of [...EXL_STAT_COMMON,...(isP?EXL_STAT_P:EXL_STAT_B)])o[k]=rows.reduce((n,h)=>n+(h[exlStatKey(k)]||0),0);
    if(isP)o.outs=Math.floor(o.outs/3)+(o.outs%3?'.'+o.outs%3:'');
    return o;
  };
  for(const p of players){
    const rows=(p.hist||[]).filter(h=>h.lvl==='1군'&&(h.y2??h.y)<=last);
    if(!rows.length)continue;
    const base={name:p.name,team:tfull(p.team),birth:exlBirth(p),role:p.isP?'투수':'타자'};
    for(const yy of [last-2,last-1,last]){
      const R=rows.filter(h=>!h.y2&&h.y===yy);
      if(R.length&&R.some(h=>h.g))stats.push({...base,kind:String(yy),...sumRows(R,p.isP)});
    }
    stats.push({...base,kind:'통산',...sumRows(rows,p.isP)});
  }
  const statCols=EXL_STAT_INPUT.filter(([k])=>k!=='id');
  return {[RS_SHEET]:settings,'구단':book['구단'],'선수':[exlHead(cols),...players.map(p=>exlRow(cols,{...exlPlayerCells(p),ys:p.ys?'육성':'정식'}))],
    '기록':[exlHead(statCols),...stats.map(s=>exlRow(statCols,s))],
    '설명':[['시트','열','설명'],
      [RS_SHEET,'이름·제작자','로스터 모드 화면에 보이는 이름입니다.'],
      [RS_SHEET,'시즌',`시작 시즌. ${RS_YMIN}~${RS_YMAX}, 빈칸이면 ${RS_Y0}.`],
      [RS_SHEET,'지난 시즌 우승·준우승','시작 전 시즌 우승·준우승 구단. 빈칸이면 정하지 않습니다.'],
      [RS_SHEET,'지명 1~'+G.teams.length+'순위','첫 신인 드래프트 순서. 모든 구단을 한 번씩. 빈칸이면 지난 시즌 순위의 역순입니다.'],
      ['선수','전체','선수 시트에 나오는 구단은 그 구단 선수단 전체가 이 시트의 선수로 바뀝니다. 나오지 않는 구단은 그대로입니다. 외국인 선수를 넣지 않은 구단은 원래 외국인 선수를 유지합니다.'],
      ['기록','구분','시즌 연도(최근 세 시즌) 또는 올해, 통산. 통산에는 위 시즌 기록이 포함됩니다.'],
      ...book['설명'].slice(1).filter(r=>['구단','선수'].includes(r[0])&&!['id','삭제','방출','새 선수 등록'].includes(r[1]))]};
}
/* Empty form with fictional example rows only (no world needed: the title screen offers it). */
function rosterSetTemplate(){
  const club=tfull(TEAM_DEF[0]), cols=[...EXL_PLAY.filter(([k])=>!['id','del'].includes(k)),['ys','등록','정식 또는 육성.']];
  const statCols=EXL_STAT_INPUT.filter(([k])=>k!=='id');
  const a={name:'하별솔',team:club,pos:'CF',hand:'우투좌타',birth:'2002-05-17',ht:181,wt:80,no:42,'r.con':52,'r.pow':48,pot:61,sal:80,yrs:1,multi:'N',svc:2,ys:'정식'};
  const b={...a,name:'온새결',pos:'SP',hand:'좌투좌타',birth:'2001-10-21',no:37,'r.con':'','r.pow':'','r.stf':58,'r.ctl':52,'r.sta':60};
  const c={...a,name:'로아 델',pos:'1B',hand:'우투우타',birth:'1997-03-04',no:55,foreign:'용병',sal:'',yrs:'',multi:'',svc:'',ys:''};
  const s={name:a.name,team:club,birth:a.birth,role:'타자'}, p={name:b.name,team:club,birth:b.birth,role:'투수'};
  return {[RS_SHEET]:[['항목','값'],[RS_KEYS.title,'예시 로스터'],[RS_KEYS.author,''],[RS_KEYS.ver,'1'],[RS_KEYS.desc,'가상 예시입니다.'],[RS_KEYS.made,String(typeof GAME_VER!=='undefined'?GAME_VER:'')],[RS_KEYS.y,RS_Y0],[RS_KEYS.champ,''],[RS_KEYS.runner,''],
      ...TEAM_DEF.filter(d=>!d.exp).map((d,i)=>[rsPick(i+1),''])],
    '구단':[exlHead(EXL_CLUB.filter(([k])=>!['city','cap','parent'].includes(k))),[0,club,TEAM_DEF[0].nick,'','','']],
    '선수':[exlHead(cols),...[a,b,c].map(o=>exlRow(cols,o))],
    '기록':[exlHead(statCols),
      exlRow(statCols,{...s,kind:String(RS_Y0-1),g:75,pa:250,ab:220,h:67,d:15,tr:2,hr:7,rbi:36,r:42,bb:30,so:41,sb:8}),
      exlRow(statCols,{...s,kind:'통산',g:175,pa:590,ab:520,h:153,d:32,tr:4,hr:18,rbi:84,r:98,bb:70,so:101,sb:19}),
      exlRow(statCols,{...p,kind:String(RS_Y0-1),g:27,gs:27,w:10,l:8,outs:'152.1',ph:141,phr:12,bb:48,so:139,pr:65,er:58}),
      exlRow(statCols,{...p,kind:'통산',g:56,gs:53,w:20,l:17,outs:'303.2',ph:287,phr:26,bb:95,so:270,pr:139,er:121})],
    '설명':[['시트','열','설명'],
      [RS_SHEET,'이름·제작자','로스터 모드 화면에 보이는 이름입니다.'],
      [RS_SHEET,'시즌',`시작 시즌. ${RS_YMIN}~${RS_YMAX}, 빈칸이면 ${RS_Y0}.`],
      [RS_SHEET,'지난 시즌 우승·준우승','시작 전 시즌 우승·준우승 구단. 빈칸이면 정하지 않습니다.'],
      [RS_SHEET,'지명 n순위','첫 신인 드래프트 순서. 모든 구단을 한 번씩. 빈칸이면 지난 시즌 순위의 역순입니다.'],
      ['구단','id','0부터 시작하는 구단 번호. 구단명·약칭·구장명·색을 바꿀 수 있습니다.'],
      ['선수','전체','선수 시트에 나오는 구단은 그 구단 선수단 전체가 이 시트의 선수로 바뀝니다. 나오지 않는 구단은 그대로입니다. 외국인 선수를 넣지 않은 구단은 원래 외국인 선수를 유지합니다. 소속 없음은 자유계약 선수로 등록합니다.'],
      ...EXL_PLAY.filter(([k])=>!['id','del'].includes(k)).map(([,l,h])=>['선수',l,h]),
      ['선수','등록','정식 또는 육성. 빈칸은 정식.'],
      ['기록','구분','최근 세 시즌의 연도, 올해(시작 직전 시즌) 또는 통산. 통산에는 위 시즌 기록이 포함됩니다.'],
      ['공통','예시','예시 행은 가상 인물입니다. 지우고 쓰세요.']]};
}
