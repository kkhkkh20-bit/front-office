/* Reuse a local roster on an existing career. Rebuild a strict subset of the
   payload using the destination's keys. No external player or staff ID is ever
   used to locate a person. All inspection runs on a copy, even on hard mode. */
const RS_LIVE_DEFAULTS={players:true,staff:true,logos:true,clubs:false,replace:false,world:false,two:false};
function rsLivePreview(data,opts={}){
  const opt={...RS_LIVE_DEFAULTS,...opts};
  const plan=exlDraft(()=>rsLiveCollect(data,opt));
  const p=patchPreview(plan.payload,null,{sameVersion:false});
  if((opt.world||opt.two)&&!p.errors.length){
    const reason=edrWhy();
    if(reason)p.errors.push(reason);
    else exlDraft(base=>{
      exlDeltaWrite(p.delta,2);
      rsLiveAdditions(data,opt,plan.report,p.errors);
      p.delta=p.errors.length?[]:exlDelta(base,G);
    });
  }
  return {...p,report:plan.report};
}
function rsLiveCollect(data,opt){
  const book=data.sheets||{}, patch=data.patch, names=rsClubNames(book);
  const report={players:0,staff:0,logos:0,clubs:[],keep:0,skip:[],matched:[],league:''};
  const payload={manifest:{version:PATCH_VERSION},identity:{league:{},clubs:[]},players:[],staff:[],images:Object.create(null),imageSmalls:Object.create(null)};
  const roster=rsListed(), staff=patchStaffRows(), set=rsSettings(book);
  const photos=new Map(), clubs=new Map(), seen=new Set();
  const link=(dest,label,src,small)=>{
    if(!src){ report.skip.push(label+' · 그림을 찾지 못했습니다.'); return; }
    if(seen.has(dest)){ photos.delete(dest); report.skip.push(label+' · 같은 대상의 그림이 여러 장입니다.'); return; }
    seen.add(dest);
    const current=exlImageSrc(dest);
    if(current&&(!opt.replace||current===src)){ report.keep++; return; }
    photos.set(dest,{src,small,label});
  };
  const img=(dest,label,file)=>{
    if(!file||EXL_IMAGE_OFF.includes(file))return;
    link(dest,label,exlImageGet(file,data.images),data.images?.[exlImageRef(file)+':small']);
  };
  const byBirth=new Map();
  const born=(name,birth)=>JSON.stringify([exlNameKey(name),rsInDate(birth)]);
  for(const p of roster){
    const k=born(p.name,exlBirth(p));
    if(!byBirth.has(k))byBirth.set(k,[]);
    byBirth.get(k).push(p);
  }
  const findPlayer=(name,birth,club)=>{
    if(!name||!/^\d{4}-\d\d-\d\d$/.test(rsInDate(birth)))return [];
    const all=byBirth.get(born(name,birth))||[];
    return all.length>1?all.filter(p=>p.team===club):all;
  };
  const findStaff=(name,role,club)=>staff.filter(r=>r.club===club&&r.role===role&&exlNameKey(r.p.name)===exlNameKey(name));
  const connect=(player,name,birth,role,club,file,legacy=false)=>{
    if(!file||EXL_IMAGE_OFF.includes(file)||!(player?opt.players:opt.staff))return;
    const matches=player?findPlayer(name,birth,club):findStaff(name,role,club);
    const label=(player?'선수 ':'스태프 ')+(name||'이름 없음');
    if(matches.length!==1){
      report.skip.push(label+' · '+(matches.length?'동명이인을 구분할 수 없습니다.':player?'이름·생년월일이 일치하지 않습니다.':'이름·구단·보직이 일치하지 않습니다.')); return;
    }
    const key=player?'p:'+matches[0].id:patchPhotoPath(matches[0].p.id);
    if(legacy)link(key,label,patch.images?.[file]); else img(key,label,file);
  };
  for(const [sheet,player] of [['선수',true],['스태프',false]]){
    const rows=book[sheet]||[], h=(rows[0]||[]).map(exlText);
    if(h.includes('사진')){
      for(const row of rows.slice(1)){
        const get=k=>exlText(row?.[h.indexOf(k)]);
        connect(player,get('이름'),get('생년월일'),get('보직'),names.get(get('구단')),get('사진'));
      }
    }else if(patch){
      for(const {key,values} of (player?patch.players:patch.staff)||[])
        connect(player,values.name||key.name,key.birth,key.role,key.club,values.image,true);
    }
  }
  const rows=book['구단']||[], h=(rows[0]||[]).map(exlText);
  const addClub=(id,source,file,legacy=false)=>{
    if(!Number.isInteger(id)||!G.teams[id]||clubs.has(id)){
      report.skip.push((source.disp||'구단')+' · 일치하는 구단 번호가 없거나 중복됩니다.'); return;
    }
    const entry={id}, label=tfull(id);
    if(opt.clubs){
      const t=G.teams[id], pal=tpal(t);
      const prev={disp:label,abbr:tnick(t),stad:stadName(id),c1:pal[0],c2:pal[1],...t.patchIdentity};
      for(const k of ['disp','abbr','stad','c1','c2','displayCity','homeColor','awayColor']){
        const v=exlText(source[k]);
        if(v&&v!==prev[k])entry[k]=v;
      }
    }
    if(opt.logos&&file){
      if(legacy)link('club:'+id,label,patch.images?.[file],patch.imageSmalls?.[file]);
      else img('club:'+id,label,file);
    }
    clubs.set(id,entry);
  };
  if(opt.clubs||opt.logos){
    for(const row of rows.slice(1)){
      const get=k=>exlText(row?.[h.indexOf(k)]), id=get('id');
      const src={disp:get('구단명'),abbr:get('약칭'),stad:get('구장명'),c1:get('주색'),c2:get('보조색')};
      for(const [k,tag] of RS_KIT)src[k]=get(tag);
      addClub(id?/^\d+$/.test(id)?+id:null:names.get(src.disp),src,get('로고'));
    }
    if(!rows.length&&patch)for(const c of patch.identity.clubs)addClub(c.id,c,c.image,true);
    const league=set.league||patch?.identity?.league.name;
    if(opt.clubs&&league&&league!==G.patchLeagueName){ payload.identity.league.name=league; report.league=league; }
    if(opt.logos){
      const file=exlText(rsLeagueLogo(book)?.[1]);
      if(file)img('league','리그 로고',file);
      else if(patch?.identity?.league.image)link('league','리그 로고',patch.images?.[patch.identity.league.image]);
    }
  }
  // A pictures-only zip lacks birthdays. Require an unambiguous file name, with
  // an optional club folder and shirt number. Bare numbers and IDs are unsafe.
  const pictureClubs=exlClubKeys(book);
  for(const photo of [...data.photos||[],...data.staffPhotos||[]]){
    const q=pbParse(photo.path), {dirs,base}=exlFileParts(photo.path);
    const tid=dirs.slice().reverse().map(d=>pictureClubs.get(d)).find(v=>v!=null);
    const logo=dirs.some(d=>EXL_LOGO_DIR.test(d)), isStaff=dirs.some(d=>EXL_STAFF_DIR.test(d));
    if(logo){
      if(!opt.logos)continue;
      const id=pictureClubs.get(exlNameKey(base));
      if(id!=null&&G.teams[id]){ link('club:'+id,tfull(id),photo.src,photo.small); if(!clubs.has(id))clubs.set(id,{id}); }
      else report.skip.push(photo.path+' · 구단을 찾지 못했습니다.');
      continue;
    }
    if(!(isStaff?opt.staff:opt.players))continue;
    if(isStaff&&exlStaffClubMissing(dirs,tid)){ report.skip.push(photo.path+' · 구단을 찾지 못했습니다.'); continue; }
    const matches=isStaff?staff.filter(r=>exlNameKey(r.p.name)===exlNameKey(base)&&(tid==null||r.club===tid)):
      roster.filter(p=>q.name&&exlNameKey(p.name)===exlNameKey(q.name)&&(!q.birth||exlBirth(p)===q.birth)&&(tid==null||p.team===tid)&&(q.no==null||p.noT===p.team&&p.no!=null&&+p.no===q.no));
    if(matches.length!==1){ report.skip.push(photo.path+' · 이름이나 구단을 확인해 주세요.'); continue; }
    link(isStaff?patchPhotoPath(matches[0].p.id):'p:'+matches[0].id,photo.path,photo.src);
  }
  const put=(key,obj)=>{
    const pic=photos.get(key); if(!pic)return;
    obj.image=key; payload.images[key]=pic.src;
    if(pic.small)payload.imageSmalls[key]=pic.small;
    report.matched.push(pic.label);
    if(key.startsWith('p:'))report.players++;
    else if(key.startsWith('staff:'))report.staff++;
    else report.logos++;
  };
  put('league',payload.identity.league);
  for(const [id,entry] of clubs){
    put('club:'+id,entry);
    if(Object.keys(entry).length<2)continue;
    payload.identity.clubs.push(entry);
    const labels={disp:'이름',abbr:'약칭',stad:'구장',c1:'주색',c2:'보조색',homeColor:'홈',awayColor:'원정',displayCity:'연고지',image:'로고'};
    report.clubs.push(tfull(id)+(entry.disp?' → '+entry.disp:'')+' · '+Object.keys(entry).filter(k=>k!=='id').map(k=>labels[k]).join(', '));
  }
  for(const p of roster){
    const values={}; put('p:'+p.id,values);
    if(values.image)payload.players.push({key:patchPlayerKey(p),values});
  }
  for(const r of staff){
    const values={}; put(patchPhotoPath(r.p.id),values);
    if(values.image)payload.staff.push({key:r.key,values});
  }
  report.skip.push(...data.imageErrors||[],...patch?.imageErrors||[]);
  return {payload,report};
}
function rsLiveUndo(change){
  if(!change||G.live||change.base!==G||change.after!==exlStateKey()||!exlDeltaCheck(change.delta,2))
    return {err:'진행 상태가 달라져 되돌릴 수 없습니다.'};
  exlDeltaWrite(change.delta,1);
  return {n:change.delta.length};
}

/* Performance data is opt-in. Never apply foreign file IDs, transfer a player,
   replace an existing career or recompute someone else's current season. */
function rsLiveAdditions(data,opt,report,errors){
  const book=data.sheets||{},names=rsClubNames(book);
  if(opt.two){
    const players=rsListed(), seen=new Set();
    for(const row of rsTwoRows(book.선수)){
      const team=names.get(row.club);
      const matches=players.filter(p=>p.team===team&&p.name===row.name&&exlBirth(p)===row.birth);
      if(matches.length!==1){report.skip.push(row.name+' · 같은 구단·이름·생년월일의 한 명을 찾지 못했습니다.');continue;}
      const p=matches[0];
      if(seen.has(p.id)){errors.push(row.name+' · 겸업을 두 번 지정했습니다.');continue;}
      seen.add(p.id);
      const r=rsTwoAttach(p,row,true);
      if(r.err)errors.push(row.name+' · '+r.err);
      else if(r.skip)report.skip.push(row.name+' · '+r.skip);
      else{report.two=(report.two||0)+1;report.matched.push(r.label);}
    }
  }
  if(opt.world){
    const same=rsSettings(book).y===G.year;
    if(!same&&(book.해외선수?.length>1||book.해외기록?.length>1))report.skip.push('시즌이 달라 해외 구단명만 반영합니다. 해외 선수는 현재 시즌과 같은 로스터에서 추가해 주세요.');
    const res={errors,skip:report.skip}, source=same?book:{해외구단:book.해외구단};
    rsWorldApply(source,names,res,data.images,true);
    report.abroadN=res.abroadN||0; report.aliasN=res.aliasN||0; report.abroadStats=res.abroadStats||0;
  }
  if(errors.length)return;
  if(report.two||report.abroadN||report.abroadStats)edrCommit('player','로스터에서 겸업 '+(report.two||0)+'명 · 해외 선수 '+(report.abroadN||0)+'명 · 지난 기록 '+(report.abroadStats||0)+'건 추가',true);
  else if(report.aliasN)edrCommit('cosm','해외 구단명 '+report.aliasN+'곳 변경',false);
}
