/* Roster mode (owner 12-09): players share roster sets (an Excel workbook; a .fopatch may embed one as data.xlsx).
   Roster mode builds a fresh, unclaimed world for the set's season (default 2027), then every club that appears in the
   선수 sheet loses its generated players and gets the file's players instead. AI clubs and the user's club are treated the
   same way (the user picks a club only after this). Every row registers a new player (ids from another world mean nothing
   here). The 로스터 sheet carries the name, season, first draft order and last season's champion. No main RNG.
   Default list (owner 12-10): the season's roster world is built with a fixed seed (rsWorld), so its player ids are stable for
   one game build. The exported default list carries those ids and a key of that world (기본 목록). A file whose key matches is a
   bulk edit by id: changed cells overwrite, rows without id add players, listed players missing from the file are removed. */
const RS_SHEET='로스터', RS_Y0=2027, RS_YMIN=2026, RS_YMAX=2028;
const RS_KEYS={origin:'패치 원본',league:'리그명',logo:'리그 로고',base:'기본 목록',title:'이름',author:'제작자',ver:'버전',desc:'설명',made:'제작 게임 버전',y:'시즌',champ:'지난 시즌 우승',runner:'지난 시즌 준우승',make:'만드는 방식'};
/* 만드는 방식 (owner 12-17): 능력치 = typed ratings only, blank ratings use age/position (no stats);
   성적 = blank ratings come from the last three seasons. A file without the row keeps the old (성적) behavior. */
const RS_MAKE={능력치:'rate',성적:'stats'};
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
  out.origin=kv.get(RS_KEYS.origin)==='Y';
  out.league=kv.get(RS_KEYS.league)||'';
  out.title=(kv.get(RS_KEYS.title)||'').slice(0,40);
  out.author=(kv.get(RS_KEYS.author)||'').slice(0,40);
  out.base=kv.get(RS_KEYS.base)||''; out.ver=(kv.get(RS_KEYS.ver)||'').slice(0,20); out.desc=(kv.get(RS_KEYS.desc)||'').slice(0,300); out.made=(kv.get(RS_KEYS.made)||'').slice(0,20);
  out.make=RS_MAKE[kv.get(RS_KEYS.make)]||'';
  const y=kv.get(RS_KEYS.y);
  if(y){
    if(/^\d{4}$/.test(y)&&+y>=RS_YMIN&&+y<=RS_YMAX){ out.y=+y; out.yGiven=true; } /* yGiven: the season is written, not the default (owner QC 12-18) */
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
      set.errors.push(`첫 신인 드래프트 순서는 ${G.teams.length}개 구단을 한 번씩 넣어야 합니다. 지난 시즌 최종 순위(한국시리즈 우승·준우승 반영)의 역순을 씁니다.`);
    else set.order=order;
  }
  delete set.kv;
  return set;
}
/* Last season's record from the 구단 sheet (cafe 12-11: the standings were random and did not match the file's champion or draft order).
   지난 시즌 순위: every club once, 1..N, or nothing. 승·패·무 optional per club. 우승 연도: a list of years, added to the club's pre-start titles. */
/* 번호 (owner 12-11): a picture named 12.jpg in the zip goes to the row whose 번호 is 12 */
const RS_NUM_COL=['num','번호','사진 번호. 이 숫자로 사진 파일 이름을 지으면(예: 12.jpg) 이 선수 사진이 됩니다.'];
const RS_CLUB_HIST=[['rank','지난 시즌 순위'],['w','지난 시즌 승'],['l','지난 시즌 패'],['t','지난 시즌 무'],['titles','우승 연도']];
const RS_CLUB_HIST_HELP=[['지난 시즌 순위','시작 직전 시즌 정규시즌 순위(1~구단 수). 모든 구단에 한 번씩 넣으면 지난 시즌 순위표·포스트시즌 대진·첫 신인 드래프트 순서가 이 순위를 따릅니다. 비우면 게임이 치른 순위입니다.'],
  ['지난 시즌 승·패·무','그 시즌 승·패·무. 비우면 순위에 맞는 기록을 게임이 채웁니다.'],
  ['우승 연도','한국시리즈 우승 연도. 2023, 2025처럼 쉼표로 여러 해. 기본 구단 역사에 더해지고, 다른 구단에 적은 해는 그 구단 우승으로 바뀝니다. 지난 시즌 연도를 적으면 지난 시즌 우승으로도 씁니다.']];
/* .fopatch data.xlsx (owner 12-11; fopatch-skip 12-13): the editor's patch file carries the roster-mode workbook of the current league
   (clubs' players with 등록·병역·특성, last season's standings and champion, staff photos) so a roster start from it rebuilds the same rosters
   with nothing skipped. The editor's Excel import reads the same workbook back (ids kept). */
// A maker who starts a roster solely to edit it expects the same starting
// year and the same base IDs when loading the result into another new game.
// Older patch starts recorded the restriction on the save, before roster
// workbooks had an origin column. Carry it to local copies as well.
const rsWasPatch=g=>!!(g?.rosterSet?.origin||(Array.isArray(g?.edited?.k)&&g.edited.k.includes('patch')));
function rsPatchYear(g=G){
  if(g.rosterSet?.y===g.year&&!g.ps?.done)return g.year;
  return Math.min(RS_YMAX,Math.max(RS_YMIN,RS_Y0>g.year?RS_Y0:g.year+1));
}
// A youth player's current salary is capped by ysSet. A new-game sheet
// needs the salary restored on promotion, unless a different club paid it.
// Reimporting it will reapply the same youth cap.
function rsPlayerCells(p){
  const row=exlPlayerCells(p);
  if(p.ys&&row.sal!==''&&p.ysSal0>p.sal&&(p.ysCut?.t??p.team)===p.team)row.sal=p.ysSal0;
  return row;
}
function rsPatchBook(title,author){
  const y=rsPatchYear();
  return rosterSetWorkbook(title||G.rosterSet?.title||'',author||G.rosterSet?.author||'',y,{ids:true,studio:y===G.rosterSet?.y});
}
/* the 구단 sheet's season columns from the world (export): last season's stored standings and the file's extra title years */
function rsSeasonCells(tid,last){
  const h=(G.history||[]).find(x=>x.y===last&&Array.isArray(x.order));
  // Preserve missing ranks independently of a named winner. Older roster
  // saves lack the marker. When they have no postseason result, exporting
  // a fallback order would simulate a new winner on the next import.
  const unset=G.rosterSet?.y===last+1&&(G.rosterSet.defaultRanks||
    G.rosterSet.champ==null&&h?.champ==null&&!h?.ps&&last!==CLUB_LORE_SIM_FROM);
  const i=h&&!unset?h.order.findIndex(o=>(o.tid??o)===tid):-1, o=i>=0?h.order[i]:null;
  const ks=new Set(G.rosterSet&&G.rosterSet.ksT||[]), ys=((G.rosterSet&&G.rosterSet.titles&&G.rosterSet.titles[tid])||[]).filter(y=>!ks.has(y)); /* 12-17: 포스트시즌 시트의 한국시리즈 승리로 생긴 우승 연도는 그 시트로 돌아간다 */
  return [o?i+1:'',o&&o.w!=null?o.w:'',o&&o.l!=null?o.l:'',o&&o.w!=null?o.t||0:'',ys.join(', ')];
}
function rsSeasonRows(sheets,names,set){
  const rows=sheets['구단'], out={rank:null,rec:{},titles:{}};
  if(!Array.isArray(rows)||rows.length<2)return out;
  const head=rows[0].map(exlText), at=k=>head.indexOf(RS_CLUB_HIST.find(x=>x[0]===k)[1]), id=head.indexOf('id'), disp=head.indexOf('구단명');
  if(RS_CLUB_HIST.every(([k])=>at(k)<0))return out;
  const N=G.teams.length, rank=new Map(), seen=new Set(), owner=new Map(), y0=Math.min(...G.teams.map(t=>t.born||1982),1982);
  rows.slice(1).forEach((r,i)=>{
    const line=i+2, cell=k=>at(k)>=0?exlText(r?.[at(k)]):'';
    if(RS_CLUB_HIST.every(([k])=>!cell(k)))return;
    const tid=id>=0&&/^\d+$/.test(exlText(r?.[id]))&&G.teams[+exlText(r[id])]?+exlText(r[id]):disp>=0?names.get(exlText(r?.[disp])):null;
    if(tid==null){ set.errors.push(`구단 ${line}행: 지난 시즌 기록을 넣을 구단을 찾을 수 없습니다.`); return; }
    if(seen.has(tid)){ set.errors.push(`구단 ${line}행: 앞 행과 같은 구단입니다. 지난 시즌 기록은 건너뜁니다.`); return; }
    seen.add(tid);
    if(cell('rank')){ const v=cell('rank').replace(/위$/,''); if(/^\d+$/.test(v)&&+v>=1&&+v<=N)rank.set(tid,+v); else set.errors.push(`구단 ${line}행: 지난 시즌 순위는 1~${N} 사이 숫자로 넣어 주세요.`); }
    const rec={}; let bad=false;
    for(const k of ['w','l','t']){ const v=cell(k); if(!v)continue; if(/^\d+$/.test(v)&&+v<=200)rec[k]=+v; else bad=true; }
    if(bad)set.errors.push(`구단 ${line}행: 지난 시즌 승·패·무는 0~200 사이 숫자로 넣어 주세요.`);
    else if(Object.keys(rec).length){ if(rec.w==null||rec.l==null)set.errors.push(`구단 ${line}행: 지난 시즌 승과 패를 함께 넣어 주세요.`); else out.rec[tid]={w:rec.w,l:rec.l,t:rec.t||0}; }
    if(cell('titles')){
      const ys=[...new Set((cell('titles').match(/\d{4}/g)||[]).map(Number))].sort((a,b)=>a-b), ok=[];
      for(const y of ys){
        if(y<y0||y>=G.year){ set.errors.push(`구단 ${line}행: 우승 연도 ${y}은 ${y0}~${G.year-1} 사이가 아니라 건너뜁니다.`); continue; }
        if(owner.has(y)){ set.errors.push(`구단 ${line}행: ${y}년 우승은 ${tfull(owner.get(y))}에 이미 있습니다. 건너뜁니다.`); continue; }
        owner.set(y,tid); ok.push(y);
      }
      if(!ys.length)set.errors.push(`구단 ${line}행: 우승 연도는 2023, 2025처럼 네 자리 연도로 넣어 주세요.`);
      if(ok.length)out.titles[tid]=ok;
    }
  });
  if(rank.size){
    const v=[...rank.values()];
    if(rank.size!==N||new Set(v).size!==N)set.errors.push(`지난 시즌 순위는 ${N}개 구단에 1~${N}위를 한 번씩 넣어야 합니다. 순위는 기존대로 둡니다.`);
    else out.rank=[...rank].sort((a,b)=>a[1]-b[1]).map(([t])=>t);
  }
  return out;
}
/* Rewrite last season's stored standings and postseason from the file (roster start only; RNG-free: the series scores come from a hash).
   Ranks keep the simulated records in their order (best record to rank 1) unless the file gives a club's 승·패·무. */
/* 승·패·무 for clubs the file leaves blank, by rank: 144 games, .600 for 1st down to .400 for last, file records kept as given */
function rsSeasonFill(h,rec){
  const N=h.order.length, G0=144;
  h.order=h.order.map((o,i)=>{ if(rec[o.tid]||(o.w+o.l))return o; const w=Math.round(G0*(.6-.2*i/Math.max(1,N-1))); return {...o,w,l:G0-w,t:0}; });
}
function rsSeasonApply(set,res){
  const S=set.season||{}, h=(G.history||[]).find(x=>x.y===G.year-1);
  const fileT=S.titles||{}, extra={};
  for(const [tid,ys] of Object.entries(fileT))for(const y of ys){
    const e=(G.history||[]).find(x=>x.y===y&&x.order);
    if(!e){ (extra[tid]=extra[tid]||[]).push(y); continue; }
    if(e===h&&set.champ==null){ set.champ=+tid; continue; }
    if(e===h&&set.champ===+tid)continue;
    if(e.champ==null&&e!==h){ e.champ=+tid; continue; }
    if((e===h?set.champ:e.champ)!==+tid)res.errors.push(`${tfull(+tid)}의 우승 연도 ${y}: 그해 우승 구단이 이미 ${tfull(e===h?set.champ:e.champ)}입니다. 건너뜁니다.`);
  }
  if(h&&S.rank&&Array.isArray(h.order)&&h.order.length===S.rank.length){
    const recs=h.order.map(o=>({...o}));
    h.order=S.rank.map((tid,i)=>{ const o={...recs[i],tid}, f=(S.rec||{})[tid]; return f?{...o,w:f.w,l:f.l,t:f.t}:o; });
    const pct=o=>o.w/Math.max(1,o.w+o.l);
    if(h.order.some((o,i)=>i&&pct(o)>pct(h.order[i-1])+1e-9))res.notes.push('지난 시즌 승·패가 적힌 순위와 승률 순서가 다릅니다. 순위는 파일에 적힌 대로 둡니다.');
    // ranks without 승·패 on a season the world never played (all 0-0): records that fit the rank, so the standings and the bracket read sensibly
    if(h.order.some(o=>!(o.w+o.l)))rsSeasonFill(h,S.rec||{});
  }else if(S.rec&&Object.keys(S.rec).length)res.notes.push('지난 시즌 승·패·무는 지난 시즌 순위를 모든 구단에 넣었을 때만 씁니다.');
  if(h&&set.champ!=null){
    h.champ=set.champ; h.runner=set.runner??null; delete h.ps; delete h.psD;
    const ps=typeof histPsFixed==='function'?histPsFixed(h,h.champ,h.runner):null;
    if(ps){ h.ps=ps; h.psD=1; if(h.runner==null)h.runner=ps.ks[1]; }
    // A maker's explicit champion is authoritative even when the generated
    // standings make the bracket impossible. Never invent a conflicting series.
    else res.notes.push('지정한 우승 기록은 반영했습니다. 정규시즌 1위가 결승에 직행하고 1~5위만 출전하므로 현재 순위로는 포스트시즌 대진표를 만들 수 없습니다. 구단 탭에서 지난 시즌 순위를 확인하세요.');
  }else if(h&&S.rank&&h.champ==null&&!h.ps&&h.y!==CLUB_LORE_SIM_FROM){
    // ranks but no champion (cafe 12-12 뚜땅: the 2026 standings applied but no 한국시리즈 winner, so 연혁 and 역대 우승 skipped the year):
    // the postseason is played out from the standings with the same hashed ladder as the start season (no main RNG) and stored
    const L=typeof histPsLadder==='function'?histPsLadder(h):null;
    if(L){ h.champ=L.champ; h.runner=L.runner; h.ps=L.ps; h.psD=1; res.notes.push(`지난 시즌 우승 구단을 적지 않아 순위로 포스트시즌을 치러 ${tfull(h.champ)} 우승으로 기록했습니다. 다르면 로스터 시트의 지난 시즌 우승에 적어 주세요.`); }
  }
  if(h){
    set.champ=histChamp(h)??null;
    set.runner=histDisp(h).runner??null;
  }
  return extra;
}
/* A zip of pictures only (owner 12-11): names (and club folders) match the world's current players; 로고/구단명.png sets that logo.
   photos: [{path, src}] already resized. Cosmetic only (no edited flag, no RNG). Returns the same report as exlAutoPhotos. */
function rsPhotosOnly(photos){
  const rep={linked:0,logos:0,parts:0,ambiguous:[],unknown:[],dupes:[],kept:[],staff:[],noPhoto:0,rows:0,errors:[]};
  const clubs=exlClubKeys(null), src=new Map(photos.map(x=>[x.path,x.src])), logoF=[], playerF=[];
  for(const x of photos){ const {dirs}=exlFileParts(x.path); if(dirs.some(d=>EXL_LOGO_DIR.test(d)))logoF.push(x.path); else if(dirs.some(d=>EXL_STAFF_DIR.test(d)))rep.staff.push(x.path); else playerF.push(x.path); }
  const players=Object.values(G.players).filter(p=>p.team!=null);
  const rows=players.map(p=>({p,num:'',name:p.name,birth:exlBirth(p),tid:p.team,label:p.name+'('+tnick(p.team)+')',has:false}));
  const m=exlPhotoMatch(rows,playerF,clubs);
  for(const [r,f] of m.assign){ const e=patchImageSet('p:'+r.p.id,src.get(f)); if(e){ rep.errors.push(f+': '+e); continue; } if(G.cimg)delete G.cimg['p:'+r.p.id]; rep.linked++; }
  Object.assign(rep,{ambiguous:m.ambiguous,unknown:m.unknown,dupes:m.dupes,kept:m.kept});
  const seen=new Set(), small=new Map(photos.map(x=>[x.path,x.small]));
  for(const f of logoF){ const lf=exlLogoFile(exlFileParts(f).base), {tid,amb}=exlLogoClub(clubs,lf.name); if(amb){ rep.ambiguous.push({f,names:amb.map(t=>tfull(t))}); continue; } if(tid==null||!G.teams[tid]){ const ov=ovlClubByName(G,lf.name); /* overseas club (owner QC 12-18) */
      if(!ov){ rep.unknown.push(f); continue; } if(seen.has(ov+lf.part)){ rep.dupes.push({f,name:ovlNm(...ov.split(':').map((v,j)=>j?+v:v))}); continue; } seen.add(ov+lf.part);
      const e=lf.part?ovlPartSet(ov,lf.part,src.get(f)):rsLiveOvlLogo(ov,src.get(f),small.get(f)); if(e)rep.errors.push(f+': '+e); else if(lf.part)rep.parts=(rep.parts||0)+1; else rep.logos++; continue; }
    if(seen.has(tid+lf.part)){ rep.dupes.push({f,name:tfull(tid)}); continue; } seen.add(tid+lf.part);
    if(lf.part){ const e=patchImageSet(logoPartKey(lf.part,tid),src.get(f)); if(e)rep.errors.push(f+': '+e); else rep.parts=(rep.parts||0)+1; continue; } /* 워드마크·심볼 (cafe 12-18) */
    const e=patchImageSet('club:'+tid,src.get(f),small.get(f)); if(e){ rep.errors.push(f+': '+e); continue; } if(G.teams[tid].logo?.img){delete G.teams[tid].logo.img; delete G.teams[tid].logo.imgSmall;} rep.logos++; }
  rep.rows=rows.length; rep.noPhoto=players.filter(p=>!patchImage('p:'+p.id)).length;
  if(rep.staff.length)rsStaffPhotos(photos.filter(x=>rep.staff.includes(x.path)),rep);
  return rep;
}
/* staff pictures (스태프사진/구단명/이름.jpg) against the world's current staff: name, club folder for same names. Cosmetic. */
function rsStaffPhotos(list,rep){
  const R=patchStaffRows(), rows=R.map(r=>({p:r.p,num:'',name:r.p.name,tid:r.club,label:r.p.name+'('+(r.club!=null&&G.teams[r.club]?tnick(r.club):'')+')',has:false}));
  const src=new Map(list.map(x=>[x.path,x.src])), m=exlPhotoMatch(rows,list.map(x=>x.path),exlClubKeys(null));
  rep.staffLinked=rep.staffLinked||0; rep.errors=rep.errors||[];
  for(const [r,f] of m.assign){ const e=patchImageSet(patchPhotoPath(r.p.id),src.get(f)); if(e){ rep.errors.push(f+': '+e); continue; } rep.staffLinked++; }
  rep.ambiguous.push(...m.ambiguous); rep.unknown.push(...m.unknown); rep.dupes.push(...m.dupes);
  rep.staff=[];
  return rep;
}
/* Apply a roster set to the current unclaimed world G. Returns a summary for the preview screen. */
/* Auto ratings (owner 12-09, stage 3): a roster file may leave rating cells empty and give only stats. Empty cells of a
   player row are estimated from that player's 기록 rows with the stats->ratings estimator (22g_real_est: MAP inverse of the
   engine's own rate model, recent seasons weigh more, small samples stay near the position prior). The file's own league
   (sum of its season rows) is moved to the engine's scoring environment when it is big enough to be a league. Players with
   no stats get the position prior, lowered for young players. Filled cells are kept. Pure: no RNG, no world reads but G.year.
   Potential is left to the registration rule (current + youth bonus) unless the file gives it. */
const RS_AUTO_B=['con','pow','eye','spd','def','vit'], RS_AUTO_P=['stf','ctl','sta'];
const RS_LG_MIN=4000, RS_LG_CLUBS=4; // A single club's file is not a whole league.
const rsBatValue=l=>({a:.9*l.h+.32*l.d+.65*l.tr+1.10*l.hr+.7*(l.bb+l.hbp),n:l.ab+l.bb+l.hbp});
const rsNum=v=>{ const t=exlText(v); return /^\d+(\.\d+)?$/.test(t)?+t:null; };
const rsOuts=v=>{ const m=/^(\d+)(?:\.([012]))?$/.exec(exlText(v)); return m?+m[1]*3+ +(m[2]||0):null; };
function rsStatLines(stats,y){
  const out=new Map(); if(!Array.isArray(stats)||stats.length<2)return out;
  const h=stats[0].map(v=>exlText(v).replace(/^﻿/,'')), at=k=>h.indexOf(k), g=(r,k)=>{ const i=at(k); return i>=0?rsNum(r[i]):null; };
  const opp=EXL_VS_INPUT.map(([k,l])=>[k,at(l)]).filter(([,i])=>i>=0);
  for(const r of stats.slice(1)){
    const name=exlText(r?.[at('이름')]); if(!name)continue;
    const kind=exlText(r[at('구분')]), yy=kind==='올해'?y-1:kind==='통산'?'통산':/^\d{4}$/.test(kind)?+kind:null; if(yy==null)continue;
    const isP=exlText(r[at('역할')])==='투수', key=JSON.stringify([cosmNameClean(name),exlText(r[at('구단')]),exlDate(exlText(r[at('생년월일')]??''))]);
    const m=opp.length&&exlMatchData(Object.fromEntries(opp.map(([k,i])=>[k,r[i]])),isP,yy==='통산',()=>{});
    const missing=k=>g(r,k)==null;
    const H=isP?'피안타':'안타', HR=isP?'피홈런':'홈런';
    const skip={k:missing('삼진'),bb:missing('볼넷'),hr:missing(HR),avg:missing(H),gs:missing('선발'),era:missing('자책점')};
    skip.babip=skip.k||skip.hr||skip.avg;
    skip.xbh=skip.hr||skip.avg||missing('2루타')||missing('3루타');
    skip.sba=skip.xbh||missing('도루');
    const bb=g(r,'볼넷')||0;
    let L;
    if(isP){
      const outs=rsOuts(r[at('이닝')]); if(outs==null)continue;
      L={isP,g:g(r,'경기')||0,gs:g(r,'선발')||0,outs,h:g(r,H)||0,hr:g(r,HR)||0,bb,hbp:m?.pitHbp||0,so:g(r,'삼진')||0,er:g(r,'자책점')||0};
      L.bf=m?.bfTotal??(outs+L.h+bb+L.hbp);
    }else{
      let pa=g(r,'타석'), ab=g(r,'타수');
      const hbp=g(r,'사구')||0, free=bb+hbp+(g(r,'희생플라이')||0);
      if(pa==null&&ab!=null)pa=ab+free;
      if(ab==null&&pa!=null)ab=Math.max(0,pa-free);
      if(!pa)continue;
      L={isP,g:g(r,'경기')||0,pa,ab,h:g(r,H)||0,d:g(r,'2루타')||0,tr:g(r,'3루타')||0,hr:g(r,HR)||0,bb,hbp,so:g(r,'삼진')||0,sb:g(r,'도루')||0,cs:g(r,'도루실패')||0};
    }
    const mix=exlSeasonMix(r[at(EXL_SEASON_MIX[1])],isP,yy==='통산',()=>{});
    if(mix)L.mix=mix;
    L.skip=skip;
    L.club=exlText(r[at('구단')]);
    if(m&&Object.keys(m).some(k=>k.startsWith('v')))L.vs=m;
    L.y=yy; L.lvl=['퓨처스','2군'].includes(exlText(r[at('리그')]))?'퓨처스':'1군';
    if(!out.has(key))out.set(key,[]);
    out.get(key).push(L);
  }
  return out;
}
/* Career totals cover first-team seasons only. Keep minor-league rows independent. */
function rsLinesOf(rows){
  const S=rows.filter(l=>l.y!=='통산'), T=rows.find(l=>l.y==='통산');
  if(!T)return S;
  const first=S.filter(l=>l.lvl==='1군');
  if(!first.length)return [...S,{...T,y:0,career:true}];
  const rest={...T,skip:{...T.skip}};
  for(const l of first){
    for(const k in l)if(typeof l[k]==='number'&&k!=='y'&&typeof rest[k]==='number')rest[k]-=l[k];
    for(const k in l.skip)if(l.skip[k])rest.skip[k]=true;
  }
  // BF may be reported for the seasons but absent for the career. Use the
  // remaining counters in the same units before comparing the exposure.
  if(T.isP){rest.hbp=Math.max(0,rest.hbp);rest.bf=rest.outs+rest.h+rest.bb+rest.hbp;}
  const minY=Math.min(...first.map(l=>l.y));
  return (T.isP?rest.bf>0&&rest.outs>0:rest.pa>0)?[...S,{...rest,y:minY-1,career:true}]:S;
}
/* Per-year, per-level sampling. Games are usage, PA/BF are evidence, and the
   previous two seasons protect established players returning after an absence.
   No team, player name, salary, prospect grade or lineup enters the estimate. */
const RS_MAJOR_G=144, RS_QUAL_PA=Math.round(RS_MAJOR_G*3.1);
// Anchor to the start year, even after missed seasons. Keep one full year
// of evidence at 1, so the sample-size model and qualification ramps stay
// in PA / BF. The base shares are 50 / 30 / 20 at equal exposure.
const RS_YEAR_SHARE=[50,30,20], RS_FARM_WEIGHT=.42;
const rsYearWeight=ago=>(RS_YEAR_SHARE[ago-1]||0)/RS_YEAR_SHARE[0];
const rsUnit=v=>rrClamp(v,0,1);
function rsLeague(all){
  const totals={};
  for(const rows of all.values())for(const l of rows){
    if(l.y==='통산')continue;
    const kind=l.isP?'pit':'bat', key=l.lvl+l.y, t=(totals[key]??={})[kind]??={};
    if(l.club)(t.clubs??=new Set()).add(l.club);
    for(const [k,rate] of Object.entries(RR_RATES[kind])){
      if(l.skip?.[k])continue;
      const {x,n}=rate(l);
      if(!(n>0&&Number.isFinite(x)))continue;
      const v=t[k]??={a:0,n:0,size:0};
      v.a+=x*n; v.n+=n; v.size+=l.isP?l.bf:l.pa;
    }
    if(l.isP&&l.outs&&!l.skip?.era){
      const v=t.era??={a:0,n:0,size:0};
      v.a+=27*l.er; v.n+=l.outs; v.size+=l.bf;
    }
    if(!l.isP&&l.ab&&!l.skip?.avg){
      const v=t.avg??={a:0,n:0,size:0};
      v.a+=l.h; v.n+=l.ab; v.size+=l.pa;
      if(!l.skip?.xbh&&!l.skip?.bb){
        const o=rsBatValue(l), z=t.batting??={a:0,n:0,size:0};
        z.a+=o.a; z.n+=o.n; z.size+=l.pa;
      }
    }
  }
  const lg={};
  for(const [year,kinds] of Object.entries(totals))for(const [kind,t] of Object.entries(kinds)){
    if(!(t.clubs?.size>=RS_LG_CLUBS))continue;
    for(const [k,v] of Object.entries(t))if(k!=='clubs'&&v.size>=RS_LG_MIN&&v.n>0){
      const dest=(lg[year]??={})[kind]??={};
      dest[k]=v.a/v.n;
    }
  }
  return lg;
}
/* QC 12-17 #1: a traded player may give per-club splits on each club row. Add them up so that the
   row order never decides the season's platoon gap. A side's counts come only from stints that can
   give its AB (AVG-only pitcher rows are turned into AB as rsMatchGrades does); a count kept by only
   some of those stints is dropped instead of being compared with a full-season total. */
function rsVsMerge(list){
  const out={};
  for(const k of ['bfTotal','pitHbp'])if(list.every(m=>m[k]!=null))out[k]=list.reduce((n,m)=>n+m[k],0);
  for(const side of ['L','R','U']){
    const v='v'+side, parts=[];
    for(const m of list){
      const h=m[v+'h']; if(h==null)continue;
      const ab=m[v+'ab']??(m[v+'avg']>0?Math.round(h/m[v+'avg']):null);
      if(ab!=null)parts.push({...m,[v+'ab']:ab});
    }
    if(!parts.length)continue;
    for(const k of Object.keys(EXL_VS_KEYS))if(parts.every(m=>m[v+k]!=null))out[v+k]=parts.reduce((n,m)=>n+m[v+k],0);
  }
  return out;
}
function rsWeightedLines(raw,year,lg){
  // A trade is not a second season of experience or an extra model residual.
  const grouped=new Map();
  for(const a of rsLinesOf(raw.filter(l=>l.y==='통산'||l.y<year))){
    const key=a.lvl+':'+a.y+(a.career?'c':'');
    const row=grouped.get(key);
    if(!row){grouped.set(key,{...a,skip:{...a.skip}});continue;}
    for(const [k,x] of Object.entries(a))if(k!=='y'&&typeof x==='number')row[k]=(row[k]||0)+x;
    for(const k in a.skip)if(a.skip[k])row.skip[k]=true;
    if(a.vs)row.vs=row.vs?rsVsMerge([row.vs,a.vs]):a.vs;
    if(a.mix)row.mix=a.mix;
  }
  const rows=[...grouped.values()], dated=rows.some(l=>!l.career&&l.lvl==='1군');
  return rows.map(l=>{
    const minor=l.lvl==='퓨처스';
    // A career line with no dated major seasons is a limited fallback.
    // A remainder has no season of its own. Never let it re-enter the window.
    const recency=l.career?(dated?0:.65):rsYearWeight(year-l.y);
    const cap=l.isP?600:RS_QUAL_PA;
    const weight=recency*(minor?RS_FARM_WEIGHT:1)*(l.career?Math.min(1,cap/Math.max(1,l.isP?l.bf:l.pa)):1);
    return {...l,y:l.y||year-4,weight,recency,lg:lg[l.lvl+l.y]||null};
  }).filter(l=>l.weight>0).sort((a,b)=>b.y-a.y||(a.lvl==='퓨처스')-(b.lvl==='퓨처스'));
}
// The sample share explains exposure, not a share of each final grade.
// K, BB and batted-ball skills have different denominators and priors.
function rsRatingBreakdown(lines){
  const out=lines.map(l=>{
    const n=l.isP?l.bf:l.pa;
    const rate=l.isP?(l.skip.era||!l.outs?null:27*l.er/l.outs):(l.skip.avg||!l.ab?null:l.h/l.ab);
    return {y:l.career?null:l.y,lvl:l.lvl,g:l.g,n,outs:l.outs,rate,weight:l.weight,units:l.weight*n};
  });
  const sum=out.reduce((n,t)=>n+t.units,0);
  return out.map(t=>({...t,share:sum?t.units/sum:0}));
}
function rsUse(lines,pos){
  const sp=pos==='SP', rp=pos==='RP';
  let peak=0, volume=0, minor=0, major=0, appearances=0;
  for(const l of lines){
    const n=l.isP?l.bf:l.pa, g=l.g||0;
    if(l.lvl==='퓨처스'){minor+=l.recency*n;continue;}
    major+=l.weight*n;
    // The ramps reach 1 at the qualification thresholds without making one
    // extra PA/IP a jump. A reliever's sample grows by outings as well as BF.
    const games=rsUnit(g/(sp?26:rp?55:120));
    let use;
    if(sp){
      const ip=rsUnit(l.outs/(3*RS_MAJOR_G));
      use=.60*ip+.20*rsUnit(n/610)+.20*Math.min(l.skip.gs?games:rsUnit(l.gs/26),rsUnit(ip*1.5));
    }else if(rp){
      use=.42*rsUnit(n/225)+.30*rsUnit(l.outs/165)+.28*Math.min(games,rsUnit(n/110));
    }else{
      const pa=rsUnit(n/RS_QUAL_PA);
      use=.72*pa+.18*Math.min(games,rsUnit(n/200))+.10*rsUnit((n-.75*RS_QUAL_PA)/(.25*RS_QUAL_PA));
    }
    const a=l.recency*use;
    peak=Math.max(peak,a); volume+=a;
    if(!l.career)appearances=Math.max(appearances,l.recency*rsUnit(g/RS_MAJOR_G));
  }
  const ready=rsUnit(peak+.42*(volume-peak));
  return {major,minor,ready,appearances,farm:rsUnit(minor/(sp?350:rp?155:275))};
}
function rsRatingPrior(sample,pos,age,foreign){
  const regular=RR_COEF.pos1[pos], farm=RR_COEF.pos2[pos], base=RR_COEF.pos[pos];
  const ready=foreign?.78+.22*sample.ready:sample.ready, youth=rrClamp(25-age,0,7);
  const prior={};
  for(const k in base){
    const [m,s]=base[k], [a,b]=regular[k], [f,g]=farm[k];
    const reserve=f+(pos==='SP'||k==='vit'?0:(m-f)*.36-youth*(.9-.6*sample.farm));
    const spread=pos==='SP'?g:(s+g)*.5;
    prior[k]=[reserve+(a-reserve)*ready,spread+(b-spread)*ready];
  }
  return prior;
}
// Shrink each *within-year* gap, not two career averages from different
// seasons. A player who only faced one side has no measured contrast.
// Underhand records are shown separately and stay in the overall rates.
function rsMatchGrades(lines,isP,core){
  let influence=0, paired=0, left=0, right=0;
  for(const l of lines){
    const m=l.vs;
    if(!m||l.career||l.weight<=0)continue;
    const a=k=>m['vL'+k], b=k=>m['vR'+k], both=k=>a(k)!=null&&b(k)!=null;
    const count=f=>f('ab')??(isP&&f('avg')>0?Math.round(f('h')/f('avg')):0);
    const x=count(a), y=count(b);
    if(!both('h')||!(x>0&&y>0))continue;
    const rate=(f,n)=>{
      const hit=f('h'), walks=both('bb')?f('bb'):0, hp=both('hbp')?f('hbp'):0;
      const bases=(both('d')?.32*f('d'):0)+(both('tr')?.65*f('tr'):0)+(both('hr')?1.10*f('hr'):0);
      return (.90*hit+bases+.70*(walks+hp)-(both('so')?.12*f('so'):0))/(n+walks+hp);
    };
    const weight=l.weight*2*x*y/(x+y);
    paired+=weight; influence+=weight*(rate(a,x)-rate(b,y));
    left+=l.weight*x; right+=l.weight*y;
  }
  // The baseline tool is already based on all opponents. Centre the offsets
  // on the observed mix to avoid adding a second overall performance bonus.
  const gap=rrClamp((isP?-1:1)*165*influence/(paired+190),-14,14), n=left+right||1;
  const grade=v=>Math.round(rrClamp(v,20,80)*10)/10;
  return {vl:grade(core+gap*right/n),vr:grade(core-gap*left/n),paired};
}
/* After the component fit, check against full batting lines. The power cap,
   K rate and a positional prior can otherwise erase a proven hitter's average
   or walk rate. Use a smooth exposure weight and no award/name modifiers.
   Approximate changes in the game are .0028 AVG per contact point and
   .0023 BB/PA per eye point. Do not extrapolate those rates to the minors.
   12-18: rating 50 is the league average. A line is moved to the reference league by its own
   season's AVG/BB (rsLeague) and compared with the same reference, so a league-average line
   adds nothing. The reference is the engine league the component fit uses (RR_COEF.lg, 22g);
   it was .265/.104 for the move and .258/.082 at 50 before, which lifted average hitters. */
function rsBatRef(lvl){ const b=RR_COEF.lg[lvl].bat, ab=1-b.bb; return {bb:b.bb,avg:(b.hr+(ab-b.k-b.hr)*b.babip)/ab}; }
function rsBatCalibration(r,lines,sample){
  let ab=0,h=0,n=0,bb=0,hr=0,pa=0; const ref=rsBatRef('1군');
  for(const l of lines){
    if(l.career||l.lvl!=='1군'||!l.pa||!l.ab||l.skip.avg||l.skip.hr||l.skip.k||l.ab>l.pa||l.h>l.ab)continue;
    const w=l.weight;
    ab+=l.ab*w;
    if(l.hr>=0&&l.hr<=l.h){ hr+=l.hr*w; pa+=l.pa*w; }
    h+=(l.h-l.ab*((l.lg?.bat?.avg??ref.avg)-ref.avg))*w;
    if(!l.skip.bb&&l.bb+l.ab<=l.pa){
      n+=l.pa*w;
      bb+=(l.bb-l.pa*((l.lg?.bat?.bb??ref.bb)-ref.bb))*w;
    }
  }
  if(!ab)return;
  const trust=sample.ready*rsUnit(sample.major/RS_QUAL_PA);
  if(n){
    const expected=ref.bb+.0023*(r.eye-50);
    r.eye+=trust*rrClamp((bb-expected*n)*340/(n+175),-6,8);
  }
  const expected=ref.avg+.0028*(r.con-50)+.0004*(r.pow-50)+.00016*(r.eye-50)+.00018*(r.spd-50);
  r.con+=trust*rrClamp((h-expected*ab)*325/(ab+145),-6,8);
  // Contact and power are partially substituted in component estimates.
  // At high HR rates the power grade saturates but a sustained high batting
  // average still needs contact. Both rates must be supported in the majors.
  if(pa){
    const slug=rsUnit((hr/pa-.035)/.030);
    const average=rsUnit((h/ab-ref.avg+.009)/.052); /* 9 points under the reference AVG, as before (.256 vs .265) */
    r.con+=trust*slug*average*6.5*ab/(ab+145);
  }
}
/* The profile averages two different contact components. Estimating just
   one leaves half a random player-specific split in the displayed value.
   Centre the two on calibrated contact, using the observed K and in-play
   hit rates to estimate their difference, not another bonus for batting. */
function rsBatParts(r,lines){
  let n=0, k=0, bip=0, hit=0;
  for(const l of lines){
    const balls=l.ab-l.so-l.hr;
    if(l.career||l.lvl!=='1군'||l.skip.babip||!l.pa||balls<=0||l.h<l.hr||l.h-l.hr>balls)continue;
    n+=l.weight*l.pa;
    k+=l.weight*(l.pa*(l.lg?.bat?.k??.196)-l.so);
    bip+=l.weight*balls;
    hit+=l.weight*(l.h-l.hr-balls*(l.lg?.bat?.babip??.32));
  }
  if(n<100||bip<50||![r.con,r.eye,r.pow].every(Number.isFinite))return null;
  // Better contact and plate discipline already prevent strikeouts. Fit
  // only the residual at those grades, or sluggers who hit for average
  // become contact specialists too. Shrink the split for smaller samples.
  const expectedK=.207-.00334*(r.con-50)-.00161*(r.eye-50)+.00029*(r.pow-50);
  const residual=230*((expectedK-.196)*n+k)/(n+130);
  const observed=100*k/(n+130)-90*hit/(bip+140);
  const split=rrClamp(.8*residual+.2*observed,-11,11);
  const grade=x=>Math.round(rrClamp(x,20,80)*10)/10;
  return {bab:grade(r.con-split),avk:grade(.68*(r.con+split)+.32*r.eye)};
}
function rsAdjustEstimate(r,lines,isP,pos,sample,foreign){
  // Account for run prevention and hits without treating a few outs or a
  // couple of hits as a talent estimate. Sparse columns do not mean zero.
  let rate=0, used=0, runs=0, pa=0;
  for(const l of lines){
    if(isP){
      if(!l.outs||l.skip.era)continue;
      const avg=l.lg?.pit?.era||(l.lvl==='퓨처스'?5.4:4.5);
      rate+=l.weight*(avg*l.outs-27*l.er); used+=l.weight*l.outs;
    }else{
      if(!l.ab||l.skip.avg)continue;
      const avg=l.lg?.bat?.avg||(l.lvl==='퓨처스'?.275:.265);
      rate+=l.weight*(l.h-avg*l.ab); used+=l.weight*l.ab;
      if(!l.skip.xbh&&!l.skip.bb){
        const {a,n}=rsBatValue(l), baseline=l.lg?.bat?.batting||(l.lvl==='퓨처스'?.35:.335);
        runs+=l.weight*(a-n*baseline); pa+=l.weight*n;
      }
    }
  }
  if(isP){
    // Blend run prevention with the component estimate. The two measure
    // overlapping outcomes, so don't add an entire second ERA bonus.
    const ipPrior=pos==='SP'?260:150;
    const expected=pos==='SP'?54:49;
    const plus=rrClamp((1.95*rate+.30*(expected-(r.stf+r.ctl)/2)*used)/(used+ipPrior),-5,5);
    r.stf+=plus; r.ctl+=plus;
  }else if(used){
    const target=50+210*rate/used;
    r.con+=rrClamp((target-r.con)*.43*used/(used+200),-6,6);
    // Hits, extra bases and reaching on walks should agree in aggregate
    // without turning every line into the same player profile.
    if(pa){
      const bat=.40*r.con+.35*r.pow+.25*r.eye;
      const blend=rrClamp(.48*((50-bat)*pa+160*runs)/(pa+195),-5,5);
      r.con+=blend; r.pow+=blend; r.eye+=blend;
    }
  }
  if(!isP)rsBatCalibration(r,lines,sample);
  // An entirely minor-league sample can distinguish a good prospect from a
  // reserve. It cannot on its own establish top-flight performance.
  if(!foreign){
    const ceiling=43+3*sample.farm+37*rsUnit(sample.ready*1.18);
    const excess=ovr({isP,r})-ceiling;
    if(excess>0)for(const k in r)if(k!=='vit')r[k]-=excess;
  }
  for(const k in r)r[k]=Math.round(rrClamp(r[k],20,80)*10)/10;
  return r;
}
// Prefer recent, well-sampled seasons. A brief call-up may have captured
// just one pitch. Do not replace any part of a creator's own pitch list.
function rsSeasonPitchGrades(lines){
  let best=0, chosen;
  for(const l of lines){
    if(l.career||!l.mix||!(l.bf>0))continue;
    const confidence=l.weight*l.bf/(l.bf+25);
    if(confidence>best){chosen=l.mix;best=confidence;}
  }
  if(!chosen)return null;
  const pitches=new Map(), out={};
  for(const [kind,u,speed] of chosen){
    const k=kind==='슬러브'?'슬라이더':kind;
    if(k==='직구'&&speed>=EDR_VELO[0]&&speed<=EDR_VELO[1]&&u>0)out['평균 구속']=Math.round(speed);
    if(u>0)pitches.set(k,(pitches.get(k)||0)+u);
  }
  out['직구 비율']=pitches.get('직구')||0;
  pitches.delete('직구');
  const list=[...pitches].sort((a,b)=>b[1]-a[1]).slice(0,EDR_ARS_MAX);
  const shares=edrArsNorm([out['직구 비율'],...list.map(a=>a[1])]);
  out['직구 비율']=shares[0];
  list.forEach(([k],i)=>{
    out['구종 '+(i+1)]=k;
    out['구종 '+(i+1)+' 비율']=shares[i+1];
  });
  return out;
}
// Do not share an undated identity between teammates with the same name.
// Fully identified rows and missing-birthday rows can both supply seasons
// for a unique player. Prefer the exact match for any overlapping year.
function rsRatingSource(play,stats,year){
  const all=rsStatLines(stats,year), lg=rsLeague(all), counts=new Map();
  const h=play[0].map(exlText), at=k=>h.indexOf(k);
  const id=r=>[cosmNameClean(exlText(r[at('이름')])),exlText(r[at('구단')])];
  for(const r of play.slice(1))if(Array.isArray(r)){
    const short=JSON.stringify(id(r));
    counts.set(short,(counts.get(short)||0)+1);
  }
  return (r,isP)=>{
    const pair=id(r), birth=exlDate(exlText(r[at('생년월일')]??''));
    const unique=counts.get(JSON.stringify(pair))===1;
    const from=date=>(all.get(JSON.stringify([...pair,date]))||[]).filter(l=>l.isP===isP);
    const raw=birth||unique?from(birth):[];
    if(unique&&birth){
      const dated=new Set(raw.map(l=>l.y+':'+l.lvl));
      for(const l of from(''))if(!dated.has(l.y+':'+l.lvl))raw.push(l);
    }
    return rsWeightedLines(raw,year,lg);
  };
}
function rsAutoRatings(play,stats,year,source){
  const res={n:0,est:0,keys:[],cells:[],match:0,mix:0};
  if(!Array.isArray(play)||play.length<2)return res;
  const head=play[0].map(exlText), lab=k=>EDR_RL[k];
  const vsKeys=['vl','vr'], vsLabel=k=>exlRxLabel(k);
  const ensure=label=>{
    if(!head.includes(label)){
      head.push(label);
      for(const r of play.slice(1))if(Array.isArray(r)&&r.length<head.length)r.length=head.length;
    }
  };
  for(const k of [...RS_AUTO_B,...RS_AUTO_P])ensure(lab(k));
  play[0]=head;
  const at=k=>head.indexOf(k), history=source||rsRatingSource(play,stats,year);
  for(const r of play.slice(1)){
    if(!Array.isArray(r))continue;
    const name=exlText(r[at('이름')]); if(!name)continue;
    const posT=exlText(r[at('포지션')]), up=posT.toUpperCase(), pk=[up,posT].find(k=>Object.hasOwn(EXL_PIT_POS,k)), isP=pk!=null;
    const keys=isP?RS_AUTO_P:RS_AUTO_B, empty=keys.filter(k=>exlText(r[at(lab(k))])==='');
    const left=vsKeys.filter(k=>!exlText(r[at(vsLabel(k))]));
    const fillPitch=isP&&!EXL_PITCH_COLS.some(([k,label])=>k!=='ars.velo'&&exlText(r[at(label)]));
    if(!empty.length&&!left.length&&!fillPitch)continue;
    const birth=exlDate(exlText(r[at('생년월일')]??'')), by=/^(\d{4})/.exec(birth), age=by?year-+by[1]:27;
    const lines=history(r,isP);
    if(empty.length){
      const newest=lines[0], foreign=!!exlText(r[at('외국인')]);
      const pos=isP?EXL_PIT_POS[pk]||(newest?.g&&newest.gs/newest.g>=.5?'SP':'RP'):
        EDR_POS.includes(up)&&up!=='DH'?up:up==='DH'?'1B':'LF';
      const sample=rsUse(lines,pos), prior=rsRatingPrior(sample,pos,age,foreign);
      const usage=sample.appearances||undefined;
      const base=isP?rrEstPit(lines,{role:pos,prior,blendUsage:true}).r:rrEstBat(lines,{pos,prior,gShare:usage}).r;
      const est=rsAdjustEstimate(base,lines,isP,pos,sample,foreign);
      for(const k of empty)r[at(lab(k))]=est[k];
      if(!isP&&empty.includes('con')){
        const bab=exlRxLabel('bab','BABIP'), avk=exlRxLabel('avk','삼진 회피');
        if(!exlText(r[at(bab)])&&!exlText(r[at(avk)])){
          const grades=rsBatParts({con:est.con,eye:+r[at(lab('eye'))],pow:+r[at(lab('pow'))]},lines);
          if(grades){
            ensure(bab);ensure(avk);
            r[at(bab)]=grades.bab;
            r[at(avk)]=grades.avk;
          }
        }
      }
      res.n++; if(lines.length)res.est++; const who=JSON.stringify([cosmNameClean(name),birth]); res.keys.push(who);
      // QC 12-17 #5: the computed cells, so the editor marks only those as auto (typed ones stay plain)
      for(const k of empty)res.cells.push(who+'|'+lab(k));
    }
    if(fillPitch){
      const mix=rsSeasonPitchGrades(lines);
      if(mix){
        for(const [label,n] of Object.entries(mix)){
          ensure(label);
          if(!exlText(r[at(label)]))r[at(label)]=n;
        }
        res.mix++;
      }
    }
    if(left.length&&(empty.length||lines.some(l=>l.vs))){
      const core=+r[at(lab(isP?'stf':'con'))];
      if(!(core>=20&&core<=80))continue;
      const values=rsMatchGrades(lines,isP,core);
      if(values.paired)res.match++;
      for(const k of left){ensure(vsLabel(k));r[at(vsLabel(k))]=values[k];}
    }
  }
  return res;
}
/* players a roster file lists (the export set) and the key of the world they come from */
const rsListed=()=>Object.values(G.players).filter(p=>p.team!=null&&!p.prospect&&!p.fdPool);
/* cafe 12-16 (뚜땅): extra sheets (fielding records) also reach free agents the file created with 구단 '소속 없음' */
const rsListedFree=()=>Object.values(G.players).filter(p=>p.team==null&&!p.prospect&&!p.fdPool);
/* cafe 12-17: the 무적 pool a shared file writes back out as 소속 없음 rows (not retired or overseas players) */
const rsFreeOut=()=>Object.values(G.players).filter(p=>isFree(p)&&!p.retired&&!p.fdPool&&!p.wv);
function rsBaseKey(){ return G.year+'-'+(rngHash(G.year,...rsListed().map(p=>p.id+':'+p.name+':'+exlBirth(p)).sort())>>>0).toString(36); }
/* 병역 (owner 12-10, cafe): plain labels on the existing p.mil states. Blank keeps the generated default (milInit decides later,
   as for every generated player). A missing discharge month keeps the original
   June cohort. Other months use day 10 and the appropriate term of service. */
const RS_MIL=['군필','미필','면제','상무 복무 중','현역 복무 중','사회복무 중'];
const RS_FRAN_COL=['fran','현 구단 1군 시즌','지난 시즌까지 이 구단의 1군 등록 시즌 수입니다. 다른 구단·퓨처스 시즌은 제외합니다. 비우면 연도별 1군 기록에서 셉니다. 3년 기록만 있고 실제로는 7시즌이면 7을 적습니다. 통산이나 FA 연수와는 별개입니다.'];
const RS_MONTH_COL=['milM','전역 월','복무 중인 선수의 전역 또는 소집해제 월입니다. 1~12 중 하나로 입력하세요. 비우면 6월을 씁니다.'];
const RS_OWNER_HINT=['구단','구단주','새 게임에 표시할 구단주 이름입니다. 비우면 게임이 정합니다.'];
/* club legend (12-16, 29f): Y/1/true names the player a legend of his club now, N/0/false switches the club's legend status off, blank = automatic */
const RS_LEG_COL=['leg','레전드','Y면 지금 구단의 레전드(구단 상징 선수)로 정합니다. 트레이드·방출 대상이 아니고 FA 때 원소속 구단 잔류를 선호합니다. N이면 레전드에서 뺍니다. 비우면 구단 기록으로 자동 판정합니다. 구단 소속 국내 선수만.'];
const rsLegVal=v=>{ const s=exlText(v).trim().toLowerCase(); return ['y','1','true','o','예','레전드'].includes(s)?true:['n','0','false','x','아니오'].includes(s)?false:null; };
const rsLegExport=p=>p.team==null||p.foreign?'':p.legT===p.team?'Y':p.legX===p.team?'N':'';
const rsFranExport=(p,y)=>p.rsFran&&p.rsFran.t===p.team&&!p.foreign?franYrs(p,p.team,y):'';
const RS_MIL_COLS=[['mil','병역',`${RS_MIL.join(', ')} 중 하나. 빈칸이면 게임이 나이에 맞게 정합니다. 외국인 선수는 비웁니다.`],['milY','전역 연도','복무 중인 선수만 시작 시즌 또는 다음 해로 적습니다.']];
/* Roster-mode staff rows [이름,구단,보직,사진] (fopatch-skip 12-13): only rows with a photo are used. A file from another world names
   staff this world does not have, so a row whose name does not match takes the staff member in the same slot (same club and role,
   same order among that club's staff of that role, the order the export writes). */
function rsStaffPhotoRows(rows,names){
  const R=patchStaffRows(), seen=new Map(), out=[];
  for(const r of rows){
    const [nm,club,role,ph]=r.map(exlText), tid=names.get(club)??G.teams.findIndex(t=>tfull(t)===club), k=tid+'|'+role, n=seen.get(k)||0; seen.set(k,n+1);
    if(!ph)continue;
    if(R.some(x=>x.p.name===nm&&x.club===tid&&x.role===role)){ out.push(r); continue; }
    const L=R.filter(x=>x.club===tid&&x.role===role), t=L.length===1?L[0]:L[n];
    out.push(t?[t.p.name,...r.slice(1)]:r);
  }
  return out;
}
/* 특성 (cafe 12-13): same names as the editor Excel. Blank keeps the game's traits; '없음' clears; stored in p.sty once at apply (no RNG). */
const RS_STY_COL=['sty','특성','엑셀에서는 특성1~특성4 칸마다 목록에서 하나씩 고릅니다(한 칸에 쉼표로 적어도 됩니다. 예: 어퍼스윙, 도루 선호). 최대 4개입니다. 특성 적용을 직접으로 정하면 초구 공략, 끈질긴 타석, 당겨치기, 밀어치기도 고를 수 있습니다. 기존 방식에서는 이 네 가지가 고정됩니다.'];
function rsStyCell(p){ if(p.rsStyle)return rsTraitText(playStyles(p)); const f=p.isP?[]:playStyleFixed(p), k=Array.isArray(p.sty)?p.sty:playStyles(p).filter(x=>!f.includes(x)); return k.filter(x=>PLAY_STYLE[x]).map(x=>PLAY_STYLE[x].l).join(', ')||'없음'; }
function rsStySet(p,v){
  const fixed=p.isP?[]:playStyleFixed(p), kOf=t=>Object.keys(PLAY_STYLE).find(x=>x===t||PLAY_STYLE[x].l===t);
  /* a new player gets his own fixed traits (hidden values by id): a trait that clashes with them is left out (note), not a row error */
  const all=String(v??'').split(/[,·\/;]/).map(t=>t.trim()).filter(t=>t&&!fixed.some(k=>k===t||PLAY_STYLE[k].l===t)), clash=all.filter(t=>{ const k=kOf(t); return k&&playStyleClash(fixed,k); });
  const raw=all.filter(t=>!clash.includes(t));
  const room=Math.max(0,(typeof PLAY_STYLE_MAX!=='undefined'?PLAY_STYLE_MAX:4)-fixed.length), cut=raw.length>room?raw.slice(room):[];
  const r=edrStyParse(p,raw.length?raw.slice(0,room):'없음'); if(r.err)return {err:r.err};
  const cur=Array.isArray(p.sty)?p.sty:playStyles(p).filter(k=>!fixed.includes(k)); const same=cur.join()===r.keys.join(); p.sty=r.keys; return {...(same?{}:{ch:true}),...(cut.length?{cut}:{}),...(clash.length?{clash}:{})};
}
function rsMilCells(p){
  const m=p.mil, o=(mil,milY='',milM='')=>({mil,milY,milM});
  if(p.foreign||m===undefined)return o('');
  if(m===null)return o('미필');
  if(m.exempt)return o('면제');
  if(m.done||(m.until&&m.until<=G.day))return o('군필');
  if(m.until&&m.from<=G.day&&['상무','현역',MIL_SOC].includes(m.unit)){
    const d=dobj(m.until);
    return o(m.unit===MIL_SOC?'사회복무 중':m.unit+' 복무 중',d.y,d.m);
  }
  return o('미필'); // an application or a scheduled enlistment: kept unless the row changes the label
}
// The studio shows the same default the appointment would assign. Older
// blank templates still count every explicit military edit, even a likely one.
function rsMilDraft(p){
  if(p.foreign||p.mil!==undefined)return rsMilCells(p);
  const sample={id:p.id,age:p.age};
  milInit(sample);
  return rsMilCells(sample);
}
function rsMilSet(p,v,y,month=''){
  const cur=rsMilCells(p), Y=exlText(y), M=exlText(month);
  if(M&&(!v.endsWith('복무 중')||!/^\d{1,2}$/.test(M)||+M<1||+M>12))return {err:'전역 월은 복무 중인 선수만 1~12로 입력해 주세요.'};
  if(!v||(v===cur.mil&&(!v.endsWith('복무 중')||Y===String(cur.milY)&&(!M||+M===cur.milM))))return {};
  if(p.foreign)return {err:'외국인 선수는 병역을 비워 둡니다.'};
  if(!RS_MIL.includes(v))return {err:'병역은 '+RS_MIL.join(', ')+' 중 하나이거나 빈칸이어야 합니다.'};
  if(v.endsWith('복무 중')){
    if(!/^\d{4}$/.test(Y)||+Y<G.year||+Y>G.year+1)return {err:`${v}이면 전역 연도를 ${G.year} 또는 ${G.year+1}로 적어 주세요.`};
    const unit=v==='사회복무 중'?MIL_SOC:v.slice(0,2), days=unit===MIL_SOC?MIL_SOC_DAYS:MIL_DAYS;
    const until=M&&+M!==6?dnum(+Y,+M,10):sangmuFrom('dec',+Y-2)+MIL_DAYS;
    if(M&&(until<=G.day||until-days>G.day))return {err:'시작일에 이미 복무 중인 선수만 등록할 수 있습니다. 전역 연도와 월을 확인해 주세요.'};
    p.mil={unit,from:until-days,until}; p.e1=false; return {ch:true};
  }
  p.mil=v==='미필'?null:v==='면제'?{exempt:true}:{done:true}; return {ch:true};
}
// New players are validated before registration and service assignments are
// finalized. Reserve only the regular slots a valid row will actually use.
let RS_PENDING=null;
const rsPendKey=(n,c,b)=>exlText(n)+'|'+exlText(c)+'|'+exlDate(exlText(b));
function rsPendingRoster(ys,service,regular){
  const active=service.filter(o=>RS_MIL.includes(o.v)&&o.v.endsWith('복무 중')&&[String(G.year),String(G.year+1)].includes(exlText(o.y)));
  const off=[...ys,...active], key=o=>rsPendKey(o.name,o.club,o.birth);
  const outIds=new Set(off.map(o=>o.id).filter(v=>v!=null));
  const entering=new Set(regular.filter(o=>G.players[o.id]?.ys&&!outIds.has(o.id)).map(o=>o.id));
  for(const o of service)if(o.id!=null&&!outIds.has(o.id)&&G.players[o.id]&&!G.players[o.id].ys&&milServing(G.players[o.id])&&RS_MIL.includes(o.v))entering.add(o.id);
  if(!off.length&&!entering.size)return null;
  return {keys:new Set(off.map(key)),youth:new Set(ys.map(key)),outIds,entering};
}
function rsPendingCount(tid){
  let n=rosterN(tid);
  if(!RS_PENDING)return n;
  for(const p of ownedOf(tid))if(!p.ys&&!p.foreign&&!(p.frehab&&p.frehab!=='hold')&&RS_PENDING.outIds.has(p.id))n--;
  for(const id of RS_PENDING.entering)if(G.players[id]?.team===tid)n++;
  return n;
}
function rosterSetApply(sheets,images=null){
  sheets=exlStyJoin(sheets);
  const res={clubs:[],players:0,removed:0,stats:0,errors:[],notes:[],edited:new Set()};
  if(RS_NO_LAST&&RS_NO_LAST.sheets===sheets)res.notes.push(...RS_NO_LAST.notes); /* 12-19 인물번호 */
  const noRows=[];
  const set=rsSettings(sheets);
  // A club hand-off is a subset of a studio draft. Missing IDs outside that
  // one club must never be read as an instruction to remove other players.
  const part=set.kv?.get(RS_PART_ID);
  if(part!=null){
    const team=/^\d+$/.test(part)&&G.teams[+part], h=sheets.선수?.[0]?.map(exlText)||[], names=rsClubNames(sheets);
    const rows=sheets.선수?.slice(1).filter(r=>exlText(r?.[h.indexOf('이름')]))||[];
    const valid=!!team&&rows.length&&rows.every(r=>names.get(exlText(r[h.indexOf('구단')]))===+part);
    if(!valid)res.errors.push('담당 구단 번호와 선수 시트의 소속 구단을 확인해 주세요.');
    set.base=valid?set.kv.get(RS_PART_BASE)||'':'';
  }
  const baseKey=rsBaseKey(), baseIds=new Set(rsListed().map(p=>p.id)), baseStats=set.base===baseKey?rsBaseStats():null;
  G.rosterSet={y:G.year,title:set.title,author:set.author,ver:set.ver,desc:set.desc,baseKey,baseNext:G.nextId};
  if(set.origin){ G.rosterSet.origin=true; markEdited('patch',G); }
  const names=rsClubNames(sheets);
  rsClubSettings(set,names);
  set.season=rsSeasonRows(sheets,names,set);
  rsHeritageRead(sheets,names,set,res,part);
  if(part==null)rsYearsRead(sheets,names,set,res);
  if(!set.season.rank)G.rosterSet.defaultRanks=true;
  res.errors.push(...set.errors);
  // 선수: every row registers a player; ids and the release column do not carry over between worlds
  let play=sheets['선수'];
  let twoRows=[], careerRows=[];
  const touched=new Map(), ysRows=[], regRows=[], milRows=[], franRows=[], legRows=[], iconRows=[], joinRows=[], styRows=[], moraleRows=[], fileIds=new Set();
  let idMode=false;
  if(Array.isArray(play)&&play.length>1){
    const head=play[0].map(v=>exlText(v).replace(/^﻿/,''));
    const idi=head.findIndex(h=>h.toLowerCase()==='id'), hasIds=idi>=0&&play.slice(1).some(r=>exlText(r?.[idi]));
    // A full studio draft can replace every row. All imported rows then have
    // blank IDs, but omitted players (including foreign players) must still leave.
    const studio=idi>=0&&sheets['스태프']?.[0]?.map(exlText).includes(RS_SLOT);
    idMode=(hasIds||!!studio)&&set.base===baseKey;
    if(hasIds&&!idMode)res.notes.push('id가 적힌 파일이지만 지금 게임의 기본 선수 목록에서 받은 파일이 아닙니다(게임 버전이나 시즌이 다름). id는 쓰지 않고, 적힌 구단의 선수단을 이 파일의 선수로 바꿉니다.');
    if(idMode){
      play=play.map(r=>Array.isArray(r)?r.slice():r);
      play.slice(1).forEach((r,i)=>{ const t=exlText(r?.[idi]); if(!t)return;
        const bad=!/^\d+$/.test(t)||!baseIds.has(+t)?`id ${t} 선수가 기본 선수 목록에 없습니다. 새 선수는 id를 비워 두세요.`:fileIds.has(+t)?`id ${t}가 앞 행과 겹칩니다.`:'';
        if(bad){ res.errors.push(`선수 ${i+2}행: ${bad}`); play[i+1]=head.map(()=>''); return; }
        fileIds.add(+t); });
    }
    // Attach alternate skills by the same identity after the main role is registered.
    const two=(h)=>h.startsWith('겸업')||h.startsWith('twr.')||h==='twpot'||h==='twPath'||h==='twField';
    const mi=head.indexOf('병역'), myi=head.indexOf('전역 연도'), mmi=head.indexOf(RS_MONTH_COL[1]), fri=head.indexOf(RS_FRAN_COL[1]), lgi=head.indexOf(RS_LEG_COL[1]), ici=head.indexOf(RS_ICON_COL[1]), jyi=head.indexOf(RS_JOIN_COL[1]), si=head.indexOf('특성'), styleMode=head.indexOf(RS_STYLE_MODE[1]);
    const caught=head.indexOf('세부 도루 저지');
    let traitIndex;
    const keep=head.map((h,i)=>!(idMode?['삭제','del']:['id','삭제','del']).includes(h.toLowerCase())&&!two(h)&&!RS_CAREER_COLS.some(([k,l])=>h===k||h===l)&&i!==mi&&i!==myi&&i!==mmi&&i!==fri&&i!==lgi&&i!==ici&&i!==jyi&&i!==si&&i!==styleMode&&h!=='번호'&&h!==RS_NO&&h!==RS_PICTURE_KEY?i:-1).filter(i=>i>=0);
    careerRows=rsCareerRows(play,idMode);
    twoRows=rsTwoRows(play).map(o=>({...o,id:idMode&&o.idText?+o.idText:null}));
    // 등록: 정식 or 육성 (roster files only; set after registration)
    const yi=head.indexOf('등록'), at=k=>head.indexOf(k);
    const who=(r,line)=>({line,id:idMode&&exlText(r?.[idi])?+exlText(r[idi]):null,name:exlText(r[at('이름')]),club:exlText(r[at('구단')]),birth:exlDate(exlText(r[at('생년월일')]))});
    const pni=at(RS_NO);
    play.slice(1).forEach((r,i)=>{ if(!r)return;
      if(pni>=0&&exlText(r[pni])&&exlText(r[at('이름')]))noRows.push({...who(r,i+2),no:exlText(r[pni])});
      if(exlText(r[at('사기')]))moraleRows.push(who(r,i+2));
      const reg=exlText(r?.[yi]);
      if(reg==='육성')ysRows.push(who(r,i+2));
      else if(reg==='정식'&&idMode&&exlText(r[idi])&&G.players[+r[idi]]?.ys)regRows.push({...who(r,i+2),salary:exlText(r[at('연봉')])});
      else if(reg&&reg!=='정식')res.errors.push(`선수 ${i+2}행: 등록은 정식 또는 육성으로 적어 주세요.`);
      if(fri>=0&&exlText(r[fri]))franRows.push({...who(r,i+2),v:exlText(r[fri])});
      if(lgi>=0&&exlText(r[lgi]))legRows.push({...who(r,i+2),v:exlText(r[lgi])});
      if(ici>=0&&exlText(r[ici]))iconRows.push({...who(r,i+2),v:exlText(r[ici])});
      if(jyi>=0&&exlText(r[jyi]))joinRows.push({...who(r,i+2),v:exlText(r[jyi])});
      const month=exlText(r[mmi]);
      if(mi>=0&&exlText(r?.[mi]))milRows.push({...who(r,i+2),v:exlText(r[mi]),y:myi>=0?exlText(r[myi]):'',month});
      else if(month||myi>=0&&exlText(r?.[myi]))res.errors.push('선수 '+(i+2)+'행: 전역 연도와 월은 병역에 복무 중인 상태를 선택한 뒤 적어 주세요.');
      const mode=exlText(r[styleMode]);
      let v=exlText(r[si]);
      if(mode&&mode!=='직접'&&mode!=='추천'){
        res.errors.push('선수 '+(i+2)+'행: 특성 적용에 직접 또는 추천을 적거나 비워 주세요.');
        return;
      }
      if(mode==='추천'&&!v){
        traitIndex??=rsTraitIndex(play,sheets['기록'],G.year);
        v=rsTraitText(rsTraitRecords(traitIndex(r)).map(x=>x.key));
      }
      if(mode||v)styRows.push({...who(r,i+2),v,mode,cs:rsNum(r[caught])});
    });
    play=play.map(r=>keep.filter(i=>i!==yi).map(i=>r?.[i]??''));
    const au=rsAutoRatings(play,sheets['기록'],G.year,set.make==='rate'?()=>[]:undefined); res.auto=au.n; res.autoEst=au.est; res.autoMatch=au.match; res.autoMix=au.mix; res.autoKeys=au.keys; res.autoCells=au.cells;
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
  // a default-list file names every player it keeps: listed players missing from it leave the league's rosters
  if(idMode)for(const id of baseIds)if(!fileIds.has(id)&&G.players[id]&&(part==null||G.players[id].team===+part)){ dropP(id); res.removed++; }
  if(!idMode)for(const [tid,o] of touched){
    for(const p of Object.values(G.players)){
      if(p.team!==tid||(p.foreign&&!o.f))continue;
      dropP(p.id); res.removed++;
    }
  }
  apDirty();
  const input={};
  if(play)input['선수']=play;
  if(Array.isArray(sheets['구단'])){
    const club=sheets['구단'], head=club[0].map(exlText), drop=new Set(['연고지','수용 인원',...RS_CLUB_EXTRAS.map(x=>x[1]),...RS_CLUB_HIST.map(x=>x[1])]);
    const keep=head.map((h,i)=>drop.has(h)?-1:i).filter(i=>i>=0);
    input['구단']=club.map(r=>keep.map(i=>r?.[i]??''));
  }
  if(Array.isArray(sheets['기록'])&&idMode)sheets={...sheets,'기록':rsStatsChanged(sheets['기록'],baseStats,play,names)};
  if(Array.isArray(sheets['기록']))input['기록']=sheets['기록'];
  // Job-addressed staff sheets carry full edits. Legacy sheets contain photos only.
  const slots=sheets['스태프']?.[0]?.map(exlText).includes(RS_SLOT);
  if(slots)rsStudioStaff(sheets['스태프'],names,images,res,part==null,set.base!==baseKey);
  else if(Array.isArray(sheets['스태프'])&&sheets['스태프'].length>1){
    const st=sheets['스태프'], hd=(st[0]||[]).map(exlText), keep=['이름','구단','보직','사진'].map(k=>hd.indexOf(k));
    if(keep[3]>=0){ const rows=rsStaffPhotoRows(st.slice(1).map(r=>keep.map(i=>i<0?'':r?.[i]??'')),names); if(rows.length)input['스태프']=[keep.map((i,j)=>['이름','구단','보직','사진'][j]),...rows]; }
    if(hd.some((h,i)=>h&&!keep.includes(i)&&h!=='id'&&st.slice(1).some(r=>exlText(r?.[i]))))res.notes.push('스태프 시트는 로스터 모드에서 사진만 씁니다.');
  }
  if(Object.keys(input).length){
    RS_PENDING=rsPendingRoster(ysRows,milRows,regRows);
    const seasonOnly=new Set();
    // Role-aware files write SP/RP for pitchers (studio drafts). Since 12-16 every roster file has a job-coded staff sheet,
    // so a file whose pitchers are all P keeps the older meaning: P keeps each pitcher's current role.
    const pos=sheets['선수']?.[0]?.map(exlText).indexOf('포지션')??-1;
    const roles=!!slots&&pos>=0&&sheets['선수'].slice(1).some(r=>['SP','RP'].includes(exlText(r?.[pos]).toUpperCase()));
    let p; try{ p=exlPreview(input,images,{roster:true,roles,seasonOnly}); }finally{ RS_PENDING=null; }
    if(p.err){ res.errors.push(p.err); }
    else{
      if(p.delta.length)exlDeltaWrite(p.delta,2);
      if(seasonOnly.size)res.seasonOnly=seasonOnly;
      res.players=p.rows.filter(r=>r.isNew).length;
      for(const r of p.rows)if(!r.isNew&&/^선수 \d+행/.test(r.label||''))res.edited.add(r.label);
      res.stats=p.rows.filter(r=>!r.isNew&&r.changes.some(c=>c.startsWith('시작 전 기록'))).length;
      res.errors.push(...p.errors);
      res.notes.push(...p.notes.filter(n=>!n.includes('스태프')));
    }
  }
  rsStudioIdentity(sheets,set,names,images,res);
  delete G.excelUndo;
  // Names, birthdays and clubs are stable across the following passes.
  // Preserve the original lookup order, including namesakes.
  let people;
  const find=o=>{
    if(o.id!=null)return G.players[o.id];
    if(!people){
      people=new Map();
      for(const q of Object.values(G.players))if(q.team!=null||!q.prospect&&!q.fdPool){ /* cafe 12-16 (뚜땅): free agents (구단 소속 없음) too, matched by name + birth with team null */
        if(!people.has(q.name))people.set(q.name,[]);
        people.get(q.name).push(q);
      }
    }
    const team=o.club==='소속 없음'?null:names.get(o.club);
    return people.get(cosmNameClean(o.name))?.find(q=>(q.team??null)===(team??null)&&exlBirth(q)===o.birth);
  };
  // claimTeam rolls morale for every rostered player. Keep the ordinary draws,
  // restoring only the players whose morale the file actually supplies.
  if(moraleRows.length)G.rosterSet.moraleIds=moraleRows.map(find).filter(Boolean).map(p=>p.id);
  for(const o of regRows){
    const p=find(o); if(!p?.ys)continue;
    const salary=p.sal;
    ysUnset(p);
    if(o.salary)p.sal=salary;
    res.edited.add('선수 '+o.line+'행');
  }
  for(const o of ysRows){
    const p=find(o);
    if(!p||p.ys)continue;
    if(ysOk(p)){
      ysSet(p);
      if(baseIds.has(p.id))res.edited.add('선수 '+o.line+'행');
    }else res.errors.push(`선수 ${o.line}행(${o.name}): 육성선수는 국내 선수, 연봉 1억 이하, 다년계약이 아닐 때만 등록할 수 있습니다.`);
  }
  // Match the base editor: new players count once as additions, even when military status or traits are applied afterward.
  for(const o of legRows){
    const p=find(o); if(!p)continue;
    const on=rsLegVal(o.v);
    if(p.foreign||p.team==null){ res.errors.push('선수 '+o.line+'행('+o.name+'): 레전드는 구단 소속 국내 선수만 적어 주세요.'); continue; }
    if(on==null){ res.errors.push('선수 '+o.line+'행('+o.name+'): 레전드는 Y 또는 N으로 적어 주세요(비우면 자동).'); continue; }
    legSet(p,on);
    if(baseIds.has(p.id))res.edited.add('선수 '+o.line+'행');
  }
  /* club icon (12-18, 29g): '구단 상징' Y/N and '현 구단 입단 연도', stored for the club he is at (import only, idempotent) */
  for(const o of iconRows){
    const p=find(o); if(!p)continue;
    const on=iconVal(o.v);
    if(p.foreign||p.team==null){ res.errors.push('선수 '+o.line+'행('+o.name+'): 구단 상징은 구단 소속 국내 선수만 적어 주세요.'); continue; }
    if(on==null){ res.errors.push('선수 '+o.line+'행('+o.name+'): 구단 상징은 Y 또는 N으로 적어 주세요(비우면 자동).'); continue; }
    iconSet(p,on);
    if(baseIds.has(p.id))res.edited.add('선수 '+o.line+'행');
  }
  for(const o of joinRows){
    const p=find(o); if(!p)continue;
    const msg=iconJoinErr(p,o.v);
    if(msg){ res.errors.push('선수 '+o.line+'행('+o.name+'): '+msg); continue; }
    iconJoinSet(p,o.v);
    if(baseIds.has(p.id))res.edited.add('선수 '+o.line+'행');
  }
  for(const o of franRows){
    const p=find(o); if(!p)continue;
    const max=Math.min(G.year-EXL_STAT_Y0,Math.max(0,p.age));
    const msg=p.foreign||p.team==null?'현 구단 1군 시즌은 구단 소속 국내 선수만 적어 주세요.':
      !/^\d+$/.test(o.v)||+o.v>max?'현 구단 1군 시즌은 0~'+max+' 사이의 정수로 적어 주세요.':'';
    if(msg){ res.errors.push('선수 '+o.line+'행('+o.name+'): '+msg); continue; }
    p.rsFran={t:p.team,y:G.year,n:+o.v};
    if(baseIds.has(p.id))res.edited.add('선수 '+o.line+'행');
  }
  for(const o of milRows){
    const p=find(o); if(!p)continue;
    if(!o.month&&slots&&p.mil===undefined&&rsMilDraft(p).mil===o.v)continue;
    const r=rsMilSet(p,o.v,o.y,o.month);
    if(r.err)res.errors.push(`선수 ${o.line}행(${o.name}): ${r.err}`); else if(r.ch&&baseIds.has(p.id))res.edited.add('선수 '+o.line+'행');
  }
  for(const o of styRows){
    const p=find(o); if(!p)continue;
    const r=o.mode?rsStyleExact(p,o.v):rsStySet(p,o.v);
    // A catcher style contributes to the displayed arm grade. Respect an
    // explicit target after replacing the placeholder's generated styles.
    if(o.mode&&!r.err&&!p.isP&&p.pos==='C'&&o.cs>=20&&o.cs<=80&&edrR1(rt2Val(p,'cs'))!==edrR1(o.cs))rt2Set(p,'cs',edrR1(o.cs));
    if(r.err)res.errors.push(`선수 ${o.line}행(${o.name}): ${r.err} 이 선수는 게임이 정한 특성을 씁니다.`); else if(r.ch&&baseIds.has(p.id))res.edited.add('선수 '+o.line+'행');
    if(r.clash)res.notes.push(`선수 ${o.line}행(${o.name}): ${r.clash.join(', ')}은(는) 이 선수의 고정 특성과 맞지 않아 넣지 않았습니다.`);
    if(r.cut)res.notes.push(`선수 ${o.line}행(${o.name}): 고정 특성이 붙어 ${r.cut.join(', ')}은(는) 넣지 못했습니다(특성은 고정 특성 포함 4개까지).`);
  }
  { const pmap=noRows.length?rsNoStore(noRows,find):null; if(pmap)G.rosterSet.pmap=pmap; } /* 12-19: file number -> player id, for the next export */
  rsTwoApply(twoRows,find,res);
  rsApplyCareer(careerRows,find,res,baseIds);
  rsApplyField(sheets,res);
  if(part==null){
    rsWorldApply(sheets,names,res,images);
    rsSchoolApply(sheets,res,images); /* 학교 sheet (cafe 12-18): display names and logos only */
    rsApplyAwards(sheets.수상,res);
    rsApplyPicks(sheets,res);
    rsPastApply(sheets,res); /* 12-19 stage d (22w): 은퇴인물·은퇴기록·옛구단·옛구단성적 */
  }
  apDirty();
  // last season's champion and the first rookie draft order (both only from the file)
  const titles=rsSeasonApply(set,res);
  // A preview can replace both player history and champions in the same year.
  delete G.caf;
  affReset();
  if(set.order)G.dr1F={y:G.year,ord:[...set.order].reverse()}; // draftOrders: the first season's order is the reverse of ord
  res.ids=idMode; res.edit=res.edited.size; delete res.edited;
  G.rosterSet={...G.rosterSet,usageY:G.year,champ:set.champ,runner:set.runner,order:set.order,...(Object.keys(titles).length?{titles}:{}),clubs:[...touched.keys()].sort((a,b)=>a-b),fClubs:[...touched].filter(([,o])=>o.f).map(([t])=>t).sort((a,b)=>a-b),players:res.players,auto:res.auto||0,autoKeys:res.autoKeys||[]};
  // At roster selection, compare the actual squads. The media forecast at opening day still has its usual variation.
  try{ projRecalc(0); }catch(e){}
  res.clubs=[...touched.keys()].sort((a,b)=>a-b).map(tid=>({tid,name:tfull(tid),n:rosterN(tid)}));
  // non-blocking: the season still plays, the club fixes these in its first weeks
  res.warnings=[];
  for(const c of res.clubs){
    if(ysN(c.tid)>YS_MAX)res.warnings.push(c.name+': 육성선수 '+ysN(c.tid)+'명으로 한도 '+YS_MAX+'명을 넘습니다.');
    if(c.n<ROSTER_MIN)res.warnings.push(c.name+': 정식 선수 '+c.n+'명으로 최소 '+ROSTER_MIN+'명보다 적습니다.');
    if(c.n>ROSTER_MAX)res.warnings.push(c.name+': 정식 선수 '+c.n+'명으로 한도 '+ROSTER_MAX+'명을 넘습니다.');
    try{ const {pay,cap}=capInfo0(c.tid); if(pay>cap)res.warnings.push(c.name+': 연봉 총액 '+money(pay)+'이 샐러리캡 '+money(cap)+'을 넘습니다.'); }catch(e){}
  }
  res.set=set;
  return res;
}
/* 12-17 (cafe: a roster-file star who had just moved as a free agent was traded on 1월 3일): a roster file has no "signed this winter" column, so the
   game finds this winter's free-agent moves from the file itself and gives them the in-game FA lock (p.faTrY, 16_trade faSignLock: no trade before
   the season opens, every club) and the signing mark p.faT (16b tradeFaceNewFA). A player counts when all hold:
   - domestic, on a club now;
   - he has first-team lines in the last completed season (sponSeason()-1) and every one of them is with another club of this league
     (a mid-season trade leaves a line with his current club; a line with a club outside the league = abroad or amateur, not this winter's FA);
   - a multi-year contract (다년 계약 Y, or 2+ years left);
   - FA service reached (svc >= faSvc) or an earlier FA contract.
   A winter trade of such a player looks the same in a file; he is then locked until opening too, which matches the season re-trade rule (recentTr).
   Players traded in this game (trDay; the file's own club changes leave only mvD) are skipped: that move is the game's own. Returns how many were marked.
   Idempotent (a marked player keeps his values), no RNG. */
function rsFaLockMark(){ let n=0; const ly=sponSeason()-1, per=period(), lockY=per==='season'||per==='post'?G.year+1:sponSeason(), sy=stoveY();
  for(const p of Object.values(G.players)){
    if(p.team==null||p.foreign||p.retired||p.faTrY!=null||p.trDay!=null)continue;
    const L=(p.hist||[]).filter(h=>h&&h.y===ly&&h.lvl==='1군'&&!h.y2&&!h.agg);
    if(!L.length||!L.every(h=>h.t!=null&&h.t!==p.team&&!!team(h.t)))continue;
    if(!(p.faC||(p.yrs||0)>=2))continue;
    if(!((p.svc||0)>=faSvc(p)||faPriorN(p)>=1))continue;
    p.faTrY=lockY; if(!p.faT)p.faT={t:p.team,y:sy}; n++;
  }
  return n; }
/* Older roster-file saves (11-09b rules): mark once while the file's first season has not opened yet. Idempotent, no RNG. */
function rsFaLockMigrate(){ const S=G&&G.rosterSet; if(!S||G.rsFaLk||S.y!==G.year||!G.cal||G.day>=G.cal.open||G.last&&G.last.y>=G.year)return 0; G.rsFaLk=1; return rsFaLockMark(); }
/* At the first camp the manager can see the previous season's actual pitching
   role. Aggregate club stints only, never career totals or farm outings. Keep
   imported lines out of salary, FA, milestones and live seasonCounts. */
function rsLastPitchSeason(p){
  const prior=G.year-1, rows=p.hist.filter(h=>h.src==='import'&&h.y===prior&&!h.y2&&h.lvl==='1군');
  if(!rows.length||rows.some(h=>h.impBlank?.includes('gs')))return null;
  return seasonAddRows(rows);
}
/* A remaining starter is competing for a relief job here. Do not score
   starter stamina and the rotation bonus again after the rotation is full.
   Use the same short-outing workload curve as the import. Keep all manager
   preferences, promises, abilities, live statistics and later moves intact. */
function rsOpeningUse(p){
  if(!p?.isP||!Array.isArray(p.hist))return 0;
  const lines=[];
  for(let i=1;i<=3;i++){
    const rows=p.hist.filter(h=>h.src==='import'&&!h.y2&&h.y===G.year-i&&h.lvl==='1군'&&h.g>0);
    if(!rows.length)continue;
    const sum=get=>rows.reduce((n,h)=>n+(+get(h)||0),0), weight=rsYearWeight(i);
    const bf=sum(h=>h.impMatch?.bfTotal??((h.outs||0)+(h.h||0)+(h.bb||0)+(h.impMatch?.pitHbp||0)));
    lines.push({isP:true,lvl:'1군',g:sum(h=>h.g),outs:sum(h=>h.outs||0),bf,weight,recency:weight});
  }
  return lines.length?rsUse(lines,'RP').ready:0;
}
function rsOpeningPen(tid,lean,pool,value){
  if(WORLD_BUILD>0||G.rosterSet?.usageY!==G.year||!G.cal||G.day>G.cal.open)return value;
  const use=new Map(pool.map(p=>[p,rsOpeningUse(p)]));
  if(![...use.values()].some(n=>n>0))return value;
  return p=>entryVal(tid,p,lean,true)+3*use.get(p);
}
/* The pick screen cards after the rosters changed: same formula as the take-mode rebalance (worldForPick). */
function rosterSetPreview(W){
  const P0=new Map((W.preview||[]).map(x=>[x.tid,x]));
  const explain=new Map(), lens=PROJ_LENS, fx=PROJ_FX;
  try{
    PROJ_LENS=1; PROJ_FX=0;
    for(const t of G.teams){
      const parts={};
      parts.total=teamRating(t.id,parts);
      parts.newcomers=foreignOf(t.id).filter(fUnproven).map(p=>p.name);
      explain.set(t.id,parts);
    }
  }finally{PROJ_LENS=lens;PROJ_FX=fx;}
  const axes=['off','def','sp','pen','total'];
  const rank=key=>[...explain].map(([id,o])=>[id,1+[...explain.values()].filter(q=>q[key]>o[key]).length]);
  const ranks=axes.map(k=>new Map(rank(k)));
  const rsPower=tid=>({ranks:ranks.map(m=>m.get(tid)),newcomers:explain.get(tid).newcomers});
  // Resolve the first draft from the imported world, including the postseason and any custom order.
  const order=draftOrders();
  return worldPreview().map(x=>{ const o=P0.get(x.tid)||{}; return {...x,rsPower:rsPower(x.tid),
    rsPick1:order?order.r1.indexOf(x.tid)+1:0,rsPick2:order?order.r2.indexOf(x.tid)+1:0,room:o.room==null?null:o.room+((o.pay||0)-(x.pay||0)),fin:o.fin,ownN:o.ownN,cmp:o.cmp}; });
}
/* All seasons by club and level, plus each first-team career when available. */
const rsStatCols=()=>EXL_STAT_INPUT.filter(([k])=>k!=='id');
function rsStatRows(players,last,seasonOnly){
  const stats=[], noOf=rsNoOfAll(G);
  const sumRows=(rows,p,season=false)=>{
    const isP=p.isP;
    const o={};
    for(const [k] of [...EXL_STAT_COMMON,...(isP?EXL_STAT_P:EXL_STAT_B)])o[k]=rows.reduce((n,h)=>n+(h[exlStatKey(k)]||0),0);
    if(rows.some(h=>h.impWar!=null))o.war=Math.round(10*rows.reduce((sum,h)=>sum+(h.impWar??(h.src==='import'?0:warOf(h,p))),0))/10;
    if(season)for(const h of rows){
      if(h.impMatch)Object.assign(o,h.impMatch);
      if(h.impMix)o.mix=exlMixText(h.impMix);
    }
    if(!isP)o.cs=rows.reduce((n,h)=>n+(h.cs||0),0);
    if(isP)o.outs=Math.floor(o.outs/3)+(o.outs%3?'.'+o.outs%3:'');
    if(season)for(const k of rows[0].impBlank||[])if(rows.every(h=>h.impBlank?.includes(k)))o[k]='';
    return o;
  };
  // owner 12-11: every season (1군 and 퓨처스, one row per club played for) plus the 1군 career line, so a re-import keeps the yearly history
  for(const p of players){
    /* the 1982 floor is for single seasons only: an earlier-total line (y2) always goes into 통산 (review 12-11) */
    const cov=impCover(p.hist), all=(p.hist||[]).filter(h=>(h.lvl==='1군'||h.lvl==='퓨처스')&&!cov(h)&&(h.y2??h.y)<=last&&(h.y2||h.y>=EXL_STAT_Y0));
    const rows=all.filter(h=>h.lvl==='1군');
    if(!all.length)continue;
    const base={name:p.name,team:exlTeamName(p.team),birth:exlBirth(p),role:p.isP?'투수':'타자',pno:noOf(p)};
    const by=new Map();
    const svOf=h=>{ const S=h.lvl==='퓨처스'?histSvc(p,h):null; return S&&!S.mix?S.sv:''; }; /* cafe 12-18: a 상무 season exports as its own line under the service team's name */
    for(const h of all){ if(h.y2)continue; const k=[h.y,h.lvl==='1군'?0:1,h.t??'',h.tn||'',svOf(h)].join('|'); if(!by.has(k))by.set(k,[]); by.get(k).push(h); }
    for(const [k,R] of [...by].sort((a,b)=>{ const x=a[0].split('|'), y2=b[0].split('|'); return x[0]-y2[0]||x[1]-y2[1]; })){
      if(!R.some(h=>h.g))continue;
      const h=R[0];
      stats.push({...base,kind:String(h.y),lvl:h.lvl,club:svOf(h)||h.tn||exlTeamName(h.t??null),...sumRows(R,p,true)});
    }
    if(rows.length&&!seasonOnly?.has(p.id))stats.push({...base,kind:'통산',...sumRows(rows,p)});
  }
  return stats;
}
/* a 기록 row equal to what the default list exported is not an edit (importing it would add an import line) */
const rsStatSig=(head,r)=>JSON.stringify(head.map((h,i)=>h&&exlText(r?.[i])?[h,exlText(r[i])]:null).filter(Boolean));
function rsBaseStats(){ const cols=rsStatCols(), head=cols.map(c=>c[1]); return new Set(rsStatRows(rsListed(),G.year-1).map(o=>rsStatSig(head,exlRow(cols,o)))); }
function rosterSetWorkbook(title,author,year,opt){
  const book=exlWorkbook(false);
  const y=year||(RS_Y0>G.year?RS_Y0:G.year+1), last=y-1;
  const past=(G.history||[]).find(h=>h.y===last&&h.champ!=null);
  const order=(()=>{ try{ const d=G.year===y&&G.rosterSet?.order|| (G.ps&&G.ps.done?draftBaseOrder():null); return d||[]; }catch(e){ return []; } })();
  const meta=G.rosterSet, studio=!!opt?.studio, ids=!!opt?.ids, baseNext=G.rosterSet?.baseNext??Infinity;
  const settings=[['항목','값'],...(ids?[[RS_KEYS.base,G.rosterSet?.baseKey||rsBaseKey()]]:[]),[RS_KEYS.title,title||''],[RS_KEYS.author,author||''],[RS_KEYS.ver,meta?.ver||'1'],[RS_KEYS.desc,meta?.desc||''],[RS_KEYS.made,String(typeof GAME_VER!=='undefined'?GAME_VER:'')],[RS_KEYS.y,y],...(rsWasPatch(G)?[[RS_KEYS.origin,'Y']]:[]),
    [RS_KEYS.league,G.patchLeagueName||''],[RS_KEYS.logo,exlImageName('league')],
    [RS_KEYS.champ,past?tfull(past.champ):''],[RS_KEYS.runner,past&&past.runner!=null?tfull(past.runner):''],
    ...G.teams.map((t,i)=>[rsPick(i+1),order[i]!=null?tfull(order[i]):''])];
  const cols=[RS_NUM_COL,...exlPlayerCols().filter(([k])=>(ids||k!=='id')&&k!=='del'),['ys','등록','정식 또는 육성. 육성은 국내 선수, 연봉 1억 이하, 다년계약이 아닐 때만.'],...RS_MIL_COLS,RS_MONTH_COL,RS_FRAN_COL,RS_LEG_COL,RS_JOIN_COL,RS_ICON_COL,RS_STY_COL,RS_STYLE_MODE,...RS_TW_COLS,...RS_CAREER_COLS];
  if(studio)cols.push(['photoKey',RS_PICTURE_KEY,'사진 한꺼번에에서 파일명으로 연결할 때만 입력합니다.']);
  cols.push(['pno',RS_NO,RS_NO_HELP]); const noOf=rsNoOfAll(G); /* 12-19: after every older column */
  const players=[...rsListed(),...rsFreeOut()], stats=rsStatRows(players,last,studio?opt.seasonOnly:null), statCols=rsStatCols(); /* cafe 12-17 (김응삼): free agents (구단 '소속 없음') and their records ride along */
  const cb=book['구단'], cid=cb[0].map(exlText).indexOf('id');
  const clubSheet=cb.map((r,i)=>i?[...r,...rsSeasonCells(+exlText(r[cid]),last),...RS_KIT.map(([k])=>rsKitCell(G.teams[r[cid]],k)),...rsOwnerCells(+r[cid]),exlImageName('park:'+r[cid]),...LOGO_PARTS.map(x=>exlImageName(x[2]+r[cid]))]:[...r,...RS_CLUB_HIST.map(x=>x[1]),...RS_CLUB_EXTRAS.map(x=>x[1])]);
  // cafe 12-16: every roster file carries the job-addressed staff sheet (names, ages, abilities, contracts). Old photo-only sheets still import.
  const staffSheet=rsStaffSheet();
  return {[RS_SHEET]:settings,'구단':clubSheet,'스태프':staffSheet,'선수':[exlHead(cols),...players.map((p,i)=>exlRow(cols,{num:i+1,...rsPlayerCells(p),...rsMindCells(p),...rsTwoCells(p),...rsCareerCells(p),pos:studio?exlRosterPos(p):p.pos,id:ids&&p.id<baseNext?p.id:'',ys:p.ys?'육성':'정식',...(studio?rsMilDraft(p):rsMilCells(p)),fran:rsFranExport(p,y),leg:rsLegExport(p),joinYr:iconJoinCell(p),icon:iconCell(p),sty:rsStyCell(p),styleMode:p.rsStyle?'직접':'',pno:noOf(p)}))],
    ...rsWorldBook(G,studio),...rsSchoolBook(G,studio),...rsAwardBook(G,studio),...rsHistoryBook(G,studio),...rsPastBook(G,studio),
    '기록':[[...exlHead(statCols),RS_NO],...stats.map(s=>[...exlRow(statCols,s),s.pno||''])],
    '설명':[['시트','열','설명'],
      ['선수','번호·사진','사진 파일을 엑셀과 함께 zip으로 묶어 올리면 이름이 같은 선수에게 붙습니다. 번호로 지어도 됩니다(예: 12.jpg = 번호 12). 동명이인은 생년월일(예시준_20010406.jpg)이나 구단 폴더(사진/구단명/이름.jpg)로 구분합니다. 구단 로고는 로고/구단명.png. 워드마크(유니폼 가슴)·심볼(모자)은 선택이며 로고/구단명_워드마크.png, 로고/구단명_심볼.png로 넣습니다.'],
      ...(ids?[['선수','id','id는 지우지 마세요. 새 선수는 id를 비워 두세요. 행을 지운 선수는 리그에서 빠집니다. 고친 칸만 바뀝니다.'],
        [RS_SHEET,RS_KEYS.base,'이 목록을 만든 기본 리그 표시입니다. 지우거나 고치지 마세요. 게임 버전이 바뀌면 id 대신 행 내용으로 선수단을 바꿉니다.']]:[]),
      [RS_SHEET,'리그명·리그 로고','리그명은 24자까지입니다. 로고 칸에는 함께 묶을 그림 파일 이름을 적습니다.'],
      ['구단','표시 연고지·홈 유니폼·원정 유니폼','표시 연고지는 14자까지로 구단 시장과 지역은 유지합니다. 유니폼 색은 #RRGGBB로 적습니다.'],
      ['구단','모자 글자','모자에 수놓을 영문·숫자 1~2자입니다(예: DC). 비우면 자동 글자를 씁니다. 진행 중인 게임에 가져올 때 빈칸은 지금 글자를 유지하고, 자동으로 되돌리려면 ‘자동’이라고 적습니다.'],
      ...(studio?[['선수',RS_PICTURE_KEY,'예를 들어 735001.jpg를 쓰면 735001 또는 735001.jpg를 적고 편집 화면에서 사진 한꺼번에를 누르세요.']]:[]),
      ...rsStaffGuide(),
      [RS_SHEET,'이름·제작자','로스터 모드 화면에 보이는 이름입니다.'],
      [RS_SHEET,'시즌',`시작 시즌. ${RS_YMIN}~${RS_YMAX}, 빈칸이면 ${RS_Y0}.`],
      [RS_SHEET,'지난 시즌 우승·준우승','시작 직전 시즌의 우승·준우승 구단명입니다. 정규시즌 순위와 따로 입력하세요.'],
      [RS_SHEET,'지명 1~'+G.teams.length+'순위','첫 신인 드래프트 순서. 모든 구단을 한 번씩. 빈칸이면 지난 시즌 최종 순위(한국시리즈 우승·준우승 반영)의 역순입니다.'],
      ['기록','능력치 자동 계산','같은 출전량이면 시작 직전 3년을 최신순 50%·30%·20%로 반영합니다. 퓨처스는 같은 해 1군의 42%로 계산합니다. 직접 넣은 능력치를 우선합니다.'],
      ['기록',EXL_SEASON_MIX[1],EXL_SEASON_MIX[2]+' 선수 표에서 구종을 비워 두면 최근 구사율을 반영합니다.'],
      ['기록','좌·우·언더 상대',EXL_VS_HELP+' 상대별 타수와 안타가 적으면 좌우 차이를 줄입니다.'],
      ...RS_CLUB_HIST_HELP.map(([l,t])=>['구단',l,t]),
      ['선수',RS_NO,RS_NO_HELP],['기록·수상·수비기록·지명이력',RS_NO+'·'+RS_CNO,'선수 시트의 인물번호를 적은 줄은 그 선수에게 연결됩니다. '+RS_CNO_HELP],
      ['선수','전체','선수 시트에 나오는 구단은 그 구단 선수단 전체가 이 시트의 선수로 바뀝니다. 나오지 않는 구단은 그대로입니다. 외국인 선수를 넣지 않은 구단은 원래 외국인 선수를 유지합니다.'],
      ['선수','고향',EDR_HOME_HELP+' 고향 팀 선호(FA 계약), 연고 출신 인기, 선수 대화가 이 값을 따릅니다.'],
      ['기록','구분','시즌 연도(1982년부터, 한 해에 한 줄씩), 올해(시작 직전 시즌) 또는 통산. 통산은 1군 통산이고 적은 1군 시즌을 포함합니다. 둘 다 적으면 통산이 기준이며, 시즌으로 적지 않은 나머지는 이전 합계 한 줄이 됩니다. 통산을 비우면 적은 시즌만 합칩니다.'],
      ['기록','리그·그해 구단','리그는 1군 또는 퓨처스(비우면 1군). 그해 구단은 그 시즌 소속(비우면 지금 구단). 한 해에 두 구단이면 구단마다 한 줄.'],
      ['기록','비율 기록','시즌 타율과 평균자책점은 비웁니다. 게임이 경기·타석·안타·이닝·자책점 같은 누적 기록으로 계산합니다.'],
      ...[...RS_MIL_COLS,RS_MONTH_COL,RS_FRAN_COL,RS_LEG_COL,RS_JOIN_COL,RS_ICON_COL].map(([,l,h])=>['선수',l,h]),RS_OWNER_HINT,
      ...[...RS_TW_COLS,...RS_CAREER_COLS].map(([,l,h])=>['선수',l,h]),...rsWorldGuide(),...rsSchoolGuide(),...rsCareerGuide(),
      ['선수',RS_STY_COL[1],RS_STY_COL[2]],['선수',RS_STYLE_MODE[1],RS_STYLE_MODE[2]],
      ...book['설명'].slice(1).filter(r=>['구단','선수'].includes(r[0])&&!['id','삭제','방출','새 선수 등록'].includes(r[1]))]};
}
/* Empty form with fictional example rows only (no world needed: the title screen offers it). */
function rosterSetTemplate(year=RS_Y0){
  const club=tfull(TEAM_DEF[0]), cols=[...exlPlayerCols().filter(([k])=>!['id','del'].includes(k)),['ys','등록','정식 또는 육성.'],...RS_MIL_COLS,RS_MONTH_COL,RS_FRAN_COL,RS_LEG_COL,RS_JOIN_COL,RS_ICON_COL,RS_STY_COL,RS_STYLE_MODE,...RS_TW_COLS,...RS_CAREER_COLS];
  const statCols=EXL_STAT_INPUT.filter(([k])=>k!=='id');
  const a={name:'하별솔',team:club,pos:'CF',hand:'우투좌타',birth:'2002-05-17',ht:181,wt:80,no:42,'r.con':52,'r.pow':48,pot:61,sal:80,yrs:1,multi:'N',svc:2,ys:'정식',mil:'미필',sty:'도루 선호, 선구안'};
  const b={...a,name:'온새결',pos:'SP',hand:'좌투좌타',birth:'2001-10-21',no:37,'r.con':'','r.pow':'','r.stf':58,'r.ctl':52,'r.sta':60,sty:'이닝이터'};
  const c={...a,name:'로아 델',pos:'1B',hand:'우투우타',birth:'1997-03-04',no:55,foreign:'용병',sal:'',yrs:'',multi:'',svc:'',ys:'',mil:'',sty:''};
  const s={name:a.name,team:club,birth:a.birth,role:'타자'}, p={name:b.name,team:club,birth:b.birth,role:'투수'};
  return {[RS_SHEET]:[['항목','값'],[RS_KEYS.title,'예시 로스터'],[RS_KEYS.author,''],[RS_KEYS.ver,'1'],[RS_KEYS.desc,'가상 예시입니다.'],[RS_KEYS.made,String(typeof GAME_VER!=='undefined'?GAME_VER:'')],[RS_KEYS.y,year],[RS_KEYS.league,''],[RS_KEYS.logo,''],[RS_KEYS.champ,''],[RS_KEYS.runner,''],
      ...TEAM_DEF.filter(d=>!d.exp).map((d,i)=>[rsPick(i+1),''])],
    '구단':[[...exlHead(EXL_CLUB.filter(([k])=>!['city','cap'].includes(k))),...RS_CLUB_HIST.map(x=>x[1]),...RS_CLUB_EXTRAS.map(x=>x[1])],[0,club,TEAM_DEF[0].nick,'','','']],
    ...rsWorldBook(null,true),...rsSchoolBook(null,true),...rsAwardBook(null,true),...rsHistoryBook(null,true),...rsPastBook(null,true),
    '선수':[exlHead([RS_NUM_COL,...cols]),...[a,b,c].map((o,i)=>exlRow([RS_NUM_COL,...cols],{num:i+1,...o}))],
    '스태프':[exlHead(rsStaffCols())],
    '기록':[exlHead(statCols),
      exlRow(statCols,{...s,kind:String(year-1),g:75,pa:250,ab:220,h:67,d:15,tr:2,hr:7,rbi:36,r:42,bb:30,so:41,sb:8}),
      exlRow(statCols,{...s,kind:'통산',g:175,pa:590,ab:520,h:153,d:32,tr:4,hr:18,rbi:84,r:98,bb:70,so:101,sb:19}),
      exlRow(statCols,{...p,kind:String(year-1),g:27,gs:27,w:10,l:8,outs:'152.1',ph:141,phr:12,bb:48,so:139,pr:65,er:58}),
      exlRow(statCols,{...p,kind:'통산',g:56,gs:53,w:20,l:17,outs:'303.2',ph:287,phr:26,bb:95,so:270,pr:139,er:121})],
    '설명':[['시트','열','설명'],
      ['선수','번호·사진','사진 파일을 엑셀과 함께 zip으로 묶어 올리면 이름이 같은 선수에게 붙습니다. 번호로 지어도 됩니다(예: 12.jpg = 번호 12). 동명이인은 생년월일(예시준_20010406.jpg)이나 구단 폴더(사진/구단명/이름.jpg)로 구분합니다. 구단 로고는 로고/구단명.png. 워드마크(유니폼 가슴)·심볼(모자)은 선택이며 로고/구단명_워드마크.png, 로고/구단명_심볼.png로 넣습니다.'],
      [RS_SHEET,'이름·제작자','로스터 모드 화면에 보이는 이름입니다.'],
      [RS_SHEET,'시즌',`시작 시즌. ${RS_YMIN}~${RS_YMAX}, 빈칸이면 ${RS_Y0}.`],
      [RS_SHEET,'지난 시즌 우승·준우승','시작 직전 시즌의 우승·준우승 구단명입니다. 정규시즌 순위와 따로 입력하세요.'],
      [RS_SHEET,'지명 n순위','첫 신인 드래프트 순서. 모든 구단을 한 번씩. 빈칸이면 지난 시즌 최종 순위(한국시리즈 우승·준우승 반영)의 역순입니다.'],
      ['구단','id','0부터 시작하는 구단 번호. 구단명·약칭·구장명·색을 바꿀 수 있습니다.'],
      ['기록','능력치 자동 계산','같은 출전량이면 시작 직전 3년을 최신순 50%·30%·20%로 반영합니다. 퓨처스는 같은 해 1군의 42%로 계산합니다. 직접 넣은 능력치를 우선합니다.'],
      ['기록',EXL_SEASON_MIX[1],EXL_SEASON_MIX[2]+' 선수 표에서 구종을 비워 두면 최근 구사율을 반영합니다.'],
      ['기록','좌·우·언더 상대',EXL_VS_HELP+' 상대별 타수와 안타가 적으면 좌우 차이를 줄입니다.'],
      ...RS_CLUB_HIST_HELP.map(([l,t])=>['구단',l,t]),
      ['선수',RS_NO,RS_NO_HELP],['기록·수상·수비기록·지명이력',RS_NO+'·'+RS_CNO,'선수 시트의 인물번호를 적은 줄은 그 선수에게 연결됩니다. '+RS_CNO_HELP],
      ['선수','전체','선수 시트에 나오는 구단은 그 구단 선수단 전체가 이 시트의 선수로 바뀝니다. 나오지 않는 구단은 그대로입니다. 외국인 선수를 넣지 않은 구단은 원래 외국인 선수를 유지합니다. 소속 없음은 자유계약 선수로 등록합니다.'],
      ...exlPlayerCols().filter(([k])=>!['id','del'].includes(k)).map(([,l,h])=>['선수',l,h]),
      ['선수','등록','정식 또는 육성. 빈칸은 정식.'],
      ...[...RS_MIL_COLS,RS_MONTH_COL,RS_FRAN_COL,RS_LEG_COL,RS_JOIN_COL,RS_ICON_COL].map(([,l,h])=>['선수',l,h]),RS_OWNER_HINT,
      ...[...RS_TW_COLS,...RS_CAREER_COLS].map(([,l,h])=>['선수',l,h]),...rsWorldGuide(),...rsSchoolGuide(),...rsCareerGuide(),
      ['선수',RS_STY_COL[1],RS_STY_COL[2]],['선수',RS_STYLE_MODE[1],RS_STYLE_MODE[2]],
      ['기록','구분','시즌 연도(1982년부터, 한 해에 한 줄씩), 올해(시작 직전 시즌) 또는 통산. 통산은 1군 통산이고 적은 1군 시즌을 포함합니다. 둘 다 적으면 통산이 기준이며, 시즌으로 적지 않은 나머지는 이전 합계 한 줄이 됩니다. 통산을 비우면 적은 시즌만 합칩니다.'],
      ['기록','리그·그해 구단','리그는 1군 또는 퓨처스(비우면 1군). 그해 구단은 그 시즌 소속(비우면 지금 구단). 한 해에 두 구단이면 구단마다 한 줄.'],
      ...rsStaffGuide(),
      ['공통','예시','예시 행은 가상 인물입니다. 지우고 쓰세요.']]};
}
/* 간단 양식 (owner 12-09, stage 3): names + basic counting stats only; ratings are left to the auto estimate. The first sheet
   is a plain guide a user can hand to a chatbot. Fictional example rows only; no data source is named. */
const RS_GUIDE='AI에게 줄 설명';
function rosterSetSimpleTemplate(year=RS_Y0){
  const clubs=TEAM_DEF.filter(d=>!d.exp), club=tfull(clubs[0]), y=year-1;
  const pc=[['name','이름'],['team','구단'],['pos','포지션'],['hand','투타'],['birth','생년월일'],['no','등번호'],['foreign','외국인'],['nat','국적'],['school','출신 학교'],['home','고향'],['edu','학력'],['ys','등록'],['mil','병역'],['milY','전역 연도'],RS_MONTH_COL,RS_FRAN_COL,['sty','특성'],RS_STYLE_MODE,['sal','연봉'],['yrs','계약 남은 연수'],['svc','FA 연수'],['pot','잠재력'],...RS_TW_COLS,...RS_CAREER_COLS];
  const sc=[['name','이름'],['team','구단'],['birth','생년월일'],['kind','구분'],['role','역할'],['lvl','리그'],['club','그해 구단'],['g','경기'],['pa','타석'],['ab','타수'],['h','안타'],['d','2루타'],['tr','3루타'],['hr','홈런'],['bb','볼넷'],['hbp','사구'],['sf','희생플라이'],['so','삼진'],['sb','도루'],['cs','도루실패'],['r','득점'],['rbi','타점'],
    ['gs','선발'],['outs','이닝'],['ph','피안타'],['phr','피홈런'],['w','승'],['l','패'],['sv','세이브'],['hld','홀드'],['pr','실점'],['er','자책점'],['war','WAR']];
  const P=[{name:'하별솔',team:club,pos:'CF',hand:'우투좌타',birth:'2000-05-17',no:42,school:'별마루고',home:'대구·경북',edu:'고졸',ys:'정식',mil:'미필',sty:'도루 선호',sal:180,yrs:1,svc:5,pot:64},{name:'윤가람',team:club,pos:'SS',hand:'우투우타',birth:'1996-08-02',no:6,school:'은하대',edu:'대졸',ys:'정식',mil:'군필'},
    {name:'온새결',team:club,pos:'SP',hand:'좌투좌타',birth:'1999-10-21',no:37,ys:'정식'},{name:'채나루',team:club,pos:'RP',hand:'우투우타',birth:'2001-02-11',no:58,ys:'정식',mil:'상무 복무 중',milY:year},
    {name:'로아 델',team:club,pos:'1B',hand:'우투우타',birth:'1997-03-04',no:55,foreign:'용병',nat:'도미니카공화국',ys:''},{name:'마루한',team:club,pos:'C',hand:'우투우타',birth:'2008-04-09',no:95,ys:'육성'}];
  const b=(o,k,v)=>({name:o.name,team:club,birth:o.birth,kind:k,role:'타자',...v}), p=(o,k,v)=>({name:o.name,team:club,birth:o.birth,kind:k,role:'투수',...v});
  const S=[b(P[0],'올해',{g:131,pa:540,ab:478,h:139,d:24,tr:5,hr:14,bb:52,so:96,sb:21,cs:6,r:78,rbi:61}),b(P[0],'통산',{g:402,pa:1530,ab:1361,h:381,d:66,tr:12,hr:37,bb:140,so:290,sb:55,cs:17,r:210,rbi:170}),
    b(P[1],String(y),{g:138,pa:560,ab:497,h:140,d:27,tr:3,hr:9,bb:48,so:88,sb:12,cs:4,r:70,rbi:58}),b(P[1],String(y-1),{g:120,pa:470,ab:420,h:112,d:20,tr:2,hr:6,bb:38,so:80,sb:9,cs:3,r:55,rbi:44}),b(P[1],'통산',{g:780,pa:2950,ab:2620,h:720,d:130,tr:15,hr:48,bb:260,so:500,sb:70,cs:25,r:380,rbi:320}),
    p(P[2],'올해',{war:3.2,g:28,gs:28,outs:'161.2',ph:150,phr:13,bb:45,so:142,w:11,l:8,sv:0,hld:0,er:62}),p(P[2],'통산',{war:9.1,g:96,gs:84,outs:'498.1',ph:480,phr:44,bb:160,so:420,w:31,l:27,sv:0,hld:1,er:205}),
    p(P[3],'올해',{g:64,gs:0,outs:'61.0',ph:52,phr:5,bb:24,so:70,w:4,l:3,sv:18,hld:9,er:22}),p(P[3],'통산',{g:150,gs:0,outs:'148.2',ph:130,phr:12,bb:60,so:160,w:8,l:7,sv:30,hld:25,er:58}),
    b(P[4],'올해',{g:140,pa:590,ab:520,h:150,d:30,tr:1,hr:31,bb:62,so:130,sb:2,cs:1,r:88,rbi:104}),b(P[4],'통산',{g:140,pa:590,ab:520,h:150,d:30,tr:1,hr:31,bb:62,so:130,sb:2,cs:1,r:88,rbi:104})];
  const g=(a,b2)=>[a,b2];
  return {[RS_GUIDE]:[['구분','설명'],
      g('소개','이 파일은 야구 게임 ‘프런트야구’의 로스터 파일 양식입니다. 아래 규칙대로 선수 시트와 기록 시트를 채워 .xlsx 파일로 돌려주세요.'),
      g('공통','한 행에 한 명(기록 시트는 한 선수의 한 구분)을 적습니다. 예시 행은 지우고 새로 채웁니다. 시트 이름과 첫 행(열 이름)은 바꾸지 않습니다.'),
      g('공통','능력치는 적지 않습니다. 최근 3년 기록(최신순 50%·30%·20%), 출전량, 나이와 포지션을 기준으로 추정합니다. 퓨처스 기록은 같은 해 1군의 42%로 계산합니다.'),
      g('선수 · 잠재력','넣기를 권장합니다. 선수가 앞으로 닿을 수 있는 최고 능력(20~80, 리그 평균 주전 50 안팎, 스타 65 이상). 비우면 나이·능력치·최근 성적으로 추정합니다(젊고 최근 성적이 오르는 선수일수록 높게, 선수마다 조금씩 다르게). 게임 안에서는 다른 선수처럼 스카우트 별점으로만 보입니다.'),
      g('로스터 시트','이름은 로스터 이름, 시즌은 시작 시즌(2026~2028, 보통 2027)입니다. 지난 시즌 우승·준우승과 지명 n순위(첫 신인 드래프트 순서)는 구단 시트의 구단명으로 적고, 모르면 비웁니다.'),
      g('지난 우승팀',`${y}년 우승팀은 로스터 시트의 지난 시즌 우승에 적습니다. 구단 시트의 정규시즌 순위와 별도입니다.`),
      g('구단 시트','게임 속 구단 목록입니다. 선수·기록의 구단 열에는 여기 구단명을 그대로 씁니다. 구단명·약칭은 바꿀 수 있습니다.'),
      g('구단 · 지난 시즌 순위','시작 직전 시즌 정규시즌 순위. 모든 구단에 1위부터 끝까지 한 번씩 적거나 전부 비웁니다. 지난 시즌 순위표, 포스트시즌 대진, 첫 신인 드래프트 순서가 이 순위를 따릅니다.'),
      g('구단 · 지난 시즌 승·무·패','지난 시즌 순위를 넣었을 때 그 시즌 승·무·패를 숫자로 적습니다. 지난 시즌 순위표에 그대로 나옵니다. 비우면 순위에 맞는 기록을 게임이 채웁니다.'),
      g('구단 · 우승 연도','그 구단의 한국시리즈 우승 연도를 2023, 2025처럼 쉼표로 적습니다. 모르면 비웁니다. 지난 시즌 순위만 넣고 우승 구단을 적지 않으면 순위로 포스트시즌을 치러 우승 구단을 정합니다.'),
      g('선수 · 번호','사진을 붙일 때 쓰는 번호입니다. 바꾸지 않아도 됩니다.'),
      g('사진','사진은 엑셀에 붙여 넣지 않습니다. 사진 파일을 선수 이름이나 번호로 지어 zip에 함께 넣거나 편집기의 사진 한꺼번에를 사용하세요.'),
      g('선수 · 이름','12자 이내. 외국인 선수는 이름 사이를 띄어 씁니다(예: 로아 델).'),
      g('선수 · 포지션','C, 1B, 2B, 3B, SS, LF, CF, RF, DH 중 하나. 투수는 SP(선발) 또는 RP(구원).'),
      g('선수 · 투타','우투우타, 우투좌타, 좌투좌타, 좌투우타, 우투양타, 좌투양타 중 하나.'),
      g('선수 · 생년월일','YYYY-MM-DD 형식. 나이는 16~45세.'),
      g('선수 · 등번호','0~99, 한 구단 안에서 겹치지 않게. 모르면 비웁니다. 비운 선수는 적힌 번호를 모두 먼저 준 뒤 그 구단에 남은 번호를 받습니다.'),
      g('선수 · 외국인','외국인 선수는 용병, 아시아쿼터 선수는 아시아. 국내 선수는 비웁니다. 구단마다 용병 3명, 아시아 1명까지.'),
      g('선수 · 국적','외국인 선수만. 미국, 도미니카공화국, 베네수엘라, 일본, 대만, 호주처럼 적습니다. 비우면 게임이 정합니다.'),
      g('선수 · 출신 학교·학력','국내 선수만. 출신 학교는 20자 이내(예: 별마루고, 은하대), 학력은 고졸 또는 대졸. 선수 정보의 출신 소개에 나옵니다. 모르면 비웁니다(학력은 고졸).'),
      g('선수 · 고향',EDR_HOME_HELP+' 고향 팀 선호(FA 계약), 연고 출신 인기, 선수 대화가 이 값을 따릅니다.'),
      g('선수 · 등록','정식 또는 육성. 육성선수는 국내 선수만. 비우면 정식.'),
      g('선수 · 현 구단 1군 시즌',RS_FRAN_COL[2]),
      g('구단 · 구단주',RS_OWNER_HINT[2]),
      g('선수 · 병역',RS_MIL_COLS[0][2]),
      g('선수 · 전역 연도',`복무 중인 선수만. ${year} 또는 ${year+1}년. 전역 월은 1~12(빈칸은 6월). 다른 선수는 비웁니다.`),
      g('선수 · 특성 적용',RS_STYLE_MODE[2]),
      g('선수 · 특성','선수 특성 이름을 쉼표로 구분합니다(예: 도루 선호, 선구안, 이닝이터). 타자 특성은 타자에게, 투수 특성은 투수에게만. 한 선수에 '+(typeof PLAY_STYLE_MAX!=='undefined'?PLAY_STYLE_MAX:4)+'개까지. 특성 적용이 직접이면 빈칸과 없음 모두 특성이 없습니다. 기존 방식은 빈칸이면 게임이 정하고 없음이면 고정 특성만 남습니다.'),
      g('선수 · 계약','연봉은 백만원 단위 정수(1억 = 100)입니다. 육성선수는 정식 등록 때 복원할 연봉을 적습니다. 육성 기간에는 최저 연봉을 적용합니다. 계약 남은 연수는 1~8, FA 연수는 FA 자격까지 쌓은 등록 연수(0~20). 모르면 비웁니다. 외국인 선수는 비웁니다.'),
      g('선수 · 인원','구단마다 정식 선수 45~68명을 권장합니다. 적힌 구단은 선수단 전체가 이 시트의 선수로 바뀌고, 적히지 않은 구단은 그대로입니다.'),
      g('기록 · 공통','이름·구단·생년월일은 선수 시트와 똑같이 씁니다. 역할은 타자 또는 투수. 리그 열에 1군 또는 퓨처스를 적고(비우면 1군), 그해 구단 열에 그 시즌 소속 구단을 적습니다(비우면 지금 구단).'),
      g('기록 · 구분',`올해는 시작 직전 시즌(${y})입니다. 지난 시즌들은 연도(예: ${y-2}, ${y-1}, ${y})로 한 해에 한 줄씩 적습니다. 통산은 1군 통산이며 적은 1군 시즌을 포함합니다. 시즌을 모두 적었다면 통산은 비워도 됩니다.`),
      g('기록 · 타자','경기, 타석, 타수, 안타, 2루타, 3루타, 홈런, 볼넷, 사구, 희생플라이, 삼진, 도루, 도루실패, 득점, 타점. 경기와 타석은 꼭 넣습니다. 사구(몸에 맞는 공)와 희생플라이는 출루율 계산에 쓰이며 모르면 비웁니다. 투수 열은 비웁니다.'),
      g('기록 · 투수','경기, 선발, 이닝, 피안타, 피홈런, 볼넷, 삼진, 자책점, 승, 패, 세이브, 홀드. 경기와 이닝은 꼭 넣습니다. 타자 열은 비웁니다.'),
      g('기록 · 이닝','6⅓이닝은 6.1, 6⅔이닝은 6.2로 적습니다. 소수점 아래는 0, 1, 2만 씁니다.'),
      g('기록 · 숫자','이닝과 WAR 외에는 0 이상의 정수입니다. 타율·평균자책점 같은 비율 기록은 게임이 계산합니다. 1군 WAR은 소수 첫째 자리까지 넣을 수 있습니다.'),
      g('추가 편집','표 가져오기에서 작업용 엑셀을 받으면 이름·구단·생년월일이 미리 채워집니다. 구종·성격, 등록·병역, 기록과 사진 파일명을 더할 수 있습니다.'),
      g('기록 · 없음','퓨처스 기록만 있어도 쓸 수 있습니다. 기록이 전혀 없는 선수는 기록 행을 만들지 않습니다. 게임이 나이와 포지션으로 능력치를 정합니다.'),
      g('저장','.xlsx 엑셀 파일로 저장합니다. 게임의 로스터 모드 화면에서 ‘파일 추가’로 넣습니다.')],
    [RS_SHEET]:[['항목','값'],[RS_KEYS.title,'간단 예시 로스터'],[RS_KEYS.author,''],[RS_KEYS.ver,'1'],[RS_KEYS.desc,'가상 예시입니다.'],[RS_KEYS.made,String(typeof GAME_VER!=='undefined'?GAME_VER:'')],[RS_KEYS.y,year],[RS_KEYS.league,''],[RS_KEYS.logo,''],
      [RS_KEYS.champ,''],[RS_KEYS.runner,''],...clubs.map((d,i)=>[rsPick(i+1),''])],
    '구단':[['id','구단명','약칭','지난 시즌 순위','지난 시즌 승','지난 시즌 무','지난 시즌 패','우승 연도','구장명','주색','보조색','로고',...RS_CLUB_EXTRAS.map(x=>x[1])],...clubs.map((d,i)=>[i,tfull(d),d.nick,'','','','',''])],
    '선수':[['번호',...pc.map(c=>c[1])],...P.map((o,i)=>[i+1,...exlRow(pc,o)])],
    '기록':[sc.map(c=>c[1]),...S.map(o=>exlRow(sc,o))]};
}
