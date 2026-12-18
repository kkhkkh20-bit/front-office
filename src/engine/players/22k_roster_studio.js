/* Portable roster extensions. A club's market and schedule still use its original location.
   Pre-appointment staff IDs are temporary, so the workbook addresses a job, never a save ID. */
const RS_KIT=[['displayCity','표시 연고지'],['homeColor','홈 유니폼'],['awayColor','원정 유니폼'],['capText','모자 글자']];
// capText (cafe 12-18) lives on the team, the others on patchIdentity. Blank = automatic.
const rsKitCell=(t,k)=>k==='capText'?t?.capText||'':t?.patchIdentity?.[k]||'';
// Owner names belong to new roster starts. A mid-career cosmetic overlay
// must not replace a live executive.
const RS_CLUB_EXTRAS=[...RS_KIT,['ownerName','구단주'],['ownerAge','구단주 나이'],['ownerPhoto','구단주 사진'],['parkPhoto','구장 전경'],['logoWord','워드마크'],['logoSym','심볼']]; /* logo parts (cafe 12-18): LOGO_PARTS */
const rsOwnerErr=v=>cosmNameErr(v)||(cosmNameClean(v)!==exlText(v).replace(/\s+/g,' ')?'이름에 사용할 수 없는 문자가 있습니다.':'');
function rsOwnerExport(tid){
  const o=bossPeek(tid).own;
  return G.rosterSet?.owners?.includes(tid)||exlImageSrc(patchPhotoPath(o.id))?o.name:'';
}
const RS_SLOT='보직 코드';
const rsLeagueLogo=book=>book?.[RS_SHEET]?.find((r,i)=>i&&exlText(r?.[0])===RS_KEYS.logo);
const rsStaffCols=()=>[
  ['name','이름'],['photo','사진'],['club','구단'],['role','보직'],['slot',RS_SLOT],
  ['age','스태프 나이'],['sal',PATCH_STAFF.mgr.sal],['yrs',PATCH_STAFF.mgr.yrs],
  ...exlStaffColumns().filter(([k])=>!['id','name','photo','club','role','age','sal','yrs'].includes(k)),['career','감독 경력']
];
// A generated staff name can contain a substring forbidden for user-entered
// names. Keep that job's attributes and photo, without exporting a rejected
// rename. Blank names already mean "use the name assigned to this job".
const rsStaffExportName=row=>cosmNameErr(row.p.name)?'':row.p.name;
function rsStaffSheet(){
  const cols=rsStaffCols();
  return [exlHead(cols),...patchStaffRows().map(row=>exlRow(cols,{...exlStaffCells(row),name:rsStaffExportName(row),slot:row.key.slot,career:row.p.rsCareer||''})),
    ...(G.mmarket||[]).filter(m=>m.rsCandidate).map(m=>exlRow(cols,rsCandidateCells(m)))];
}
/* 보직 코드 list for the 설명 sheet: a blank form has no staff rows to copy from. */
function rsStaffGuide(){
  const coach=Object.entries(CROLE).map(([k,v])=>k+' '+v.l).join(', ');
  return [['스태프','보직 코드','구단·보직 코드로 자리를 찾아 이름, 사진, 나이(25~80), 보직별 능력과 계약을 고칩니다. 빈칸은 그대로입니다. 보직은 확인용으로 비워도 됩니다. 편집한 감독·코치는 취임할 때 함께 시작합니다.'],
    ['스태프','보직 코드 목록','mgr 감독, '+coach+', assistant:0부터 보조 코치, scout:0부터 스카우트. 분석원·의료진·프런트는 시즌 중 게임이 정하므로 이 시트에 없습니다.']];
}
function rsStudioIdentity(sheets,set,names,images,res){
  if(set.league){
    const err=patchLeagueName(set.league);
    if(err)res.errors.push('로스터 · '+err);
  }
  const logo=exlText(rsLeagueLogo(sheets)?.[1]);
  if(logo){
    const err=exlImagePut('league',logo,images);
    if(err)res.errors.push('로스터 · 리그 로고 · '+err);
  }
  const rows=sheets['구단'], head=rows?.[0]?.map(exlText)||[];
  if(!RS_CLUB_EXTRAS.some(([,label])=>head.includes(label)))return;
  const seen=new Set();
  rows.slice(1).forEach((row,i)=>{
    const get=l=>exlText(row?.[head.indexOf(l)]), id=get('id');
    const fields=Object.fromEntries(RS_KIT.map(([k,l])=>[k,get(l)]).filter(([,v])=>v));
    const owner=get('구단주'), photo=get('구단주 사진'), age=rsWorldNum(get('구단주 나이'),18,110);
    const park=get('구장 전경'), parts=LOGO_PARTS.map(x=>[x,get(x[1])]).filter(([,v])=>v);
    if(!owner&&age==null&&!photo&&!park&&!parts.length&&!Object.keys(fields).length)return;
    const tid=id?(/^\d+$/.test(id)?+id:null):names.get(get('구단명'));
    let err=!owner&&(photo||age!=null)?'나이와 사진을 넣으려면 구단주 이름을 입력해 주세요.':
      Number.isNaN(age)?'구단주 나이는 18~110 사이 정수입니다.':tid==null||seen.has(tid)||!G.teams[tid]?'구단 번호를 확인해 주세요.':
      owner&&rsOwnerErr(owner)?'구단주 · '+rsOwnerErr(owner):patchClubEdit(tid,fields);
    if(!err&&park){
      err=exlImagePut('park:'+tid,park,images);
      if(!err&&!EXL_IMAGE_OFF.includes(park))res.parkN=(res.parkN||0)+1;
    }
    for(const [x,v] of parts){ if(err)break; err=exlImagePut(x[2]+tid,v,images); if(!err&&!EXL_IMAGE_OFF.includes(v))res.logoPartN=(res.logoPartN||0)+1; }
    if(!err&&owner){
      const own=bossOf(tid).own;
      own.name=cosmNameClean(owner);
      if(age!=null){ own.age=age; (G.rosterSet.ownerAges??=[]).push(tid); }
      if(photo)err=exlImagePut(patchPhotoPath(own.id),photo,images);
      (G.rosterSet.owners??=[]).push(tid);
    }
    if(err)res.errors.push('구단 '+(i+2)+'행: '+err);
    seen.add(tid);
  });
}
/* Old four-column sheets still mean "match staff photos only". This path is explicitly
   enabled by the job column. Validate each row before delegating to the shared editor. */
function rsStudioStaff(rows,names,images,res,full=true,loose=false){
  const slots=new Map(patchStaffRows().map(r=>[r.club+'|'+r.key.slot,r])), seen=new Set();
  const cols=rsStaffCols(), candidates=[];
  for(const {values:v,line} of exlReadRows(rows,cols,'스태프',res)){
    const fail=msg=>res.errors.push('스태프 '+line+'행: '+msg);
    if(v.slot==='candidate'){ if(full)candidates.push({v,line}); continue; }
    const row=slots.get(names.get(v.club)+'|'+v.slot);
    // A file saved from another world can name assistant or scout seats this world does not have.
    if(!row&&loose&&names.get(v.club)!=null){ res.notes.push('스태프 '+line+'행: 이 리그에 없는 자리('+v.slot+')라 건너뜁니다.'); continue; }
    if(!row||v.role&&v.role!==row.role){ fail('구단·보직과 보직 코드가 일치하지 않습니다.'); continue; }
    if(!v.role)v.role=row.role;
    if(seen.has(row)){ fail('앞 행과 같은 보직입니다.'); continue; }
    seen.add(row);
    if(v.career&&(row.kind!=='mgr'||!rsWorldText(v.career,96))){ fail('감독 경력은 감독 보직에만 96자 이내로 입력해 주세요.'); continue; }
    const old=exlStaffCells(row);
    const fields=Object.fromEntries(Object.entries(v).filter(([k])=>!['slot','photo','career'].includes(k)));
    const err=exlStaffEdit(row,fields,old,names);
    if(err){ fail(err); continue; }
    if(v.career){ row.p.career=row.p.rsCareer=v.career; }
    if(v.photo){
      const error=exlImagePut(patchPhotoPath(row.p.id),v.photo,images);
      if(error)fail(error);
    }
  }
  if(candidates.length)rsCandidates(candidates,images,res);
}
/* Coaches and scouts are rebuilt during appointment. Carry only the edited jobs across
   the ordinary claim, keeping the normal manager vacancy for an untouched club. */
function rsBindStaff(){
  for(const row of patchStaffRows()){
    const photo=!!patchImage(patchPhotoPath(row.p.id));
    if(!photo&&!row.p.rsCareer&&!G.patchEdits?.staff?.[row.p.id])continue;
    patchRecord('staff',row.key,{name:row.p.name,...(photo?{photo:true}:{})});
  }
}
function rsClaimTeam(tid,original){
  const imports=G.rosterSet?.fClubs?.includes(tid)?foreignOf(tid):null;
  const morale=(G.rosterSet?.moraleIds||[]).map(id=>[id,G.players[id]?.mor]);
  // claimTeam regenerates the ordinary candidate market. Reattach the named
  // candidates once, without drawing extra random people or wiping the new pool.
  const candidates=(G.mmarket||[]).filter(m=>m.rsCandidate);
  if(candidates.length)G.mmarket=G.mmarket.filter(m=>!m.rsCandidate);
  const plan=patchBeforeClaim(original);
  if(!Object.hasOwn(original,'coachDepthV'))delete G.coachDepthV;
  claimTeam(tid,0);
  if(plan.length)patchClaimStaff(plan,original);
  for(const row of plan)if(row.kind==='mgr'&&row.p.rsCareer){
    const m=G.mgr[row.club]; if(m)m.career=m.rsCareer=row.p.rsCareer;
  }
  if(candidates.length){
    const names=new Set(candidates.map(m=>m.name));
    G.mmarket=[...candidates,...(G.mmarket||[]).filter(m=>!names.has(m.name))];
  }
  if(imports)patchClaimPlayers(imports);
  for(const [id,value] of morale)if(G.players[id]&&value!=null)G.players[id].mor=value;
  if(G.rosterSet){
    delete G.rosterSet.moraleIds;
    // Backups can also be opened by earlier clients with the old name repair.
    G.nmFix=Math.max(1,G.nmFix||0);
  }
}
function rsClubSummary(){
  const players=rsListed(), staff=patchStaffRows();
  const clubs=G.teams.map(t=>{
    const L=players.filter(p=>p.team===t.id), pitch=L.filter(p=>p.isP).length;
    // The finance screen excludes serving players from the current payroll.
    const fran=G.year<FRAN_Y?null:franNow(t.id), candidates=G.year<FRAN_Y?[]:franCands(t.id).map(p=>({
      name:p.name,years:franYrs(p,t.id),picked:p.id===fran
    }));
    return {id:t.id,name:tfull(t),short:tnick(t),mark:exlImageSrc('club:'+t.id),n:L.length,pitch,hit:L.length-pitch,candidates,
      photo:L.filter(p=>exlImageSrc('p:'+p.id)).length,records:L.filter(p=>p.hist?.some(h=>h.src==='import')).length,
      staff:staff.filter(r=>r.club===t.id&&patchImage(patchPhotoPath(r.p.id))).length};
  });
  const total=k=>clubs.reduce((n,c)=>n+c[k],0);
  return {clubs,players:players.length,photos:total('photo'),staff:total('staff'),logos:clubs.filter(c=>c.mark).length,
    records:total('records'),league:G.patchLeagueName||'',logo:patchImage('league'),bytes:patchImagesSize()};
}

/* A renamed player has two legal keys: the original identity and the row in this
   workbook. Resolve a unique new identity back to its original ID before comparing
   generated history. Changed lines keep their spreadsheet line number for errors. */
function rsStatsChanged(rows,base,play,names){
  if(!rows.length||!play?.length)return rows;
  const head=rows[0].map(exlText), col=play[0].map(exlText);
  const at=(row,key)=>exlText(row?.[col.indexOf(key)]);
  const key=(n,c,b)=>JSON.stringify([n,names.get(c)??c,exlDate(b)]);
  const byKey=new Map();
  for(const r of play.slice(1)){
    const id=at(r,'id'), p=id&&G.players[+id];
    const k=key(at(r,'이름'),at(r,'구단'),at(r,'생년월일'));
    byKey.set(k,byKey.has(k)?null:p);
  }
  const ni=head.indexOf('이름'), ti=head.indexOf('구단'), bi=head.indexOf('생년월일'), ci=head.indexOf('그해 구단');
  if(head.includes('id'))return rows;
  return [[...head,'id'],...rows.slice(1).map(row=>{
    if(!row)return [];
    const p=byKey.get(key(exlText(row[ni]),exlText(row[ti]),exlText(row[bi])));
    if(!p)return row;
    if(base.has(rsStatSig(head,row)))return [];
    const original=Array.from(row);
    original[ni]=p.name; original[ti]=exlTeamName(p.team); original[bi]=exlBirth(p);
    const club=names.get(exlText(row[ci]));
    if(club!=null)original[ci]=tfull(club);
    if(base.has(rsStatSig(head,original)))return [];
    const linked=row.slice(0,head.length);
    linked[head.length]=p.id;
    return linked;
  })];
}
// Never mutate the original workbook when marking a preview or a merged draft.
function rsMarkOrigin(book){
  const rows=(book[RS_SHEET]||[['항목','값']]).map(r=>r.slice());
  const row=rows.find(r=>exlText(r[0])===RS_KEYS.origin);
  if(row)row[1]='Y'; else rows.push([RS_KEYS.origin,'Y']);
  book[RS_SHEET]=rows;
}
/* Both local and public packages use the same image references. Only archive the
   named images. Opting out also removes sparse JSON pointers and workbook cells. */
function rsVisitImages(book,visit){
  const league=rsLeagueLogo(book);
  if(league)visit(league,1);
  for(const [sheet,column] of [['구단','로고'],...LOGO_PARTS.map(x=>['구단',x[1]]),['구단','구단주 사진'],['구단','구장 전경'],['선수','사진'],['스태프','사진'],['해외선수','사진'],['해외구단','로고'],...LOGO_PARTS.map(x=>['해외구단',x[1]]),['학교','로고']]){
    const rows=book[sheet], c=rows?.[0]?.indexOf(column)??-1;
    if(c>=0)for(const row of rows.slice(1))visit(row,c);
  }
}
function rsBookImages(book,images){
  const keys=new Set();
  rsVisitImages(book,(row,c)=>{ if(row[c])keys.add(exlImageKey(row[c])); });
  return Object.fromEntries(Object.entries(images).filter(([path])=>keys.has(exlImageKey(path))));
}
function rsOmitPictures(payload,book){
  const {identity,staff,players}=payload;
  for(const obj of [identity.league,...identity.clubs,...staff.map(r=>r.values),...players.map(r=>r.values)]){
    delete obj.image; delete obj.photo;
  }
  payload.images={}; delete payload.imageSmalls; delete payload.abroad; delete payload.bookFaces; delete payload.bookParks; delete payload.bookLogos;
  rsVisitImages(book,(row,c)=>{ row[c]=''; });
  const alias=book.선수?.[0]?.indexOf(RS_PICTURE_KEY)??-1;
  if(alias>=0)for(const row of book.선수.slice(1))row[alias]='';
}
