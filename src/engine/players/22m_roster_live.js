/* Reuse a local roster on an existing career. Rebuild a strict subset of the
   payload using the destination's keys. No external player or staff ID is ever
   used to locate a person. All inspection runs on a copy, even on hard mode. */
const RS_LIVE_DEFAULTS={players:true,staff:true,logos:true,clubs:false,replace:false,world:false,two:false,career:false,field:false,mind:false,heritage:false,schools:false};
/* Folders that hold pictures without naming a club (owner QC 12-18). */
const RS_LIVE_PHOTO_ROOT=/^((선수\s*)?사진|선수|photos?|players?|pictures?|images?)$/i;
/* Every sheet the live import can apply. A file with any of them can open a preview. */
const RS_LIVE_SHEETS=['선수','스태프','구단','로스터','수상','지명이력','수비기록','해외선수','해외기록','해외구단','구단연혁','구단인물','학교'];
const rsLiveHasData=data=>!!(data&&(data.patch||data.photos||RS_LIVE_SHEETS.some(k=>data.sheets?.[k]?.length)));
/* Shared player matcher for every sheet of a live import (owner QC 12-18): the
   same name key and birthday everywhere. Returns all candidates; club, when
   given (null = none found), narrows them. Callers require exactly one. */
function rsLiveIndex(list){
  const by=new Map();
  for(const p of list){
    const k=rsPersonKey(p.name)+'|'+rsInDate(exlBirth(p));
    if(!by.has(k))by.set(k,[]);
    by.get(k).push(p);
  }
  return (name,birth,club)=>{
    const d=rsInDate(birth), n=rsPersonKey(name);
    if(!n||!/^\d{4}-\d\d-\d\d$/.test(d))return [];
    const all=by.get(n+'|'+d)||[];
    return club===undefined?all:all.filter(p=>p.team===club);
  };
}
function rsLivePreview(data,opts={}){
  const opt={...RS_LIVE_DEFAULTS,...opts};
  const plan=exlDraft(()=>rsLiveCollect(data,opt));
  const p=patchPreview(plan.payload,null,{sameVersion:false});
  const edits=opt.world||opt.two||opt.heritage||opt.career||opt.field||opt.mind;
  /* 학교 이름·로고 (cafe 12-18) is display only like the editor's school page: allowed on 어려움 too */
  const school=opt.schools&&!!book0(data).학교;
  if(opt.schools&&!school)plan.report.skip.push('이 파일에는 학교 시트가 없어 학교 이름·로고는 건너뜁니다.');
  if((edits||school||plan.owners.length||plan.parts.length)&&!p.errors.length){
    const why=(edits||school)&&edrWhy(), reason=edits?why:why&&!G.cfg?.hard?why:'';
    if(reason)p.errors.push(reason);
    else exlDraft(base=>{
      exlDeltaWrite(p.delta,2);
      for(const x of plan.owners){
        const k='P:own:'+x.id;
        if(opt.replace){
          patchImageSet(k,null);
          if(G.cimg)delete G.cimg[k];
          if(G.cimgO)delete G.cimgO[k];
        }
        const err=patchImageSet(patchPhotoPath(x.id),x.src);
        if(err)p.errors.push(x.label+' · '+err);
      }
      // Wordmark and symbol (logo parts) use the same storage and size rule as the studio.
      for(const x of plan.parts){
        const ov=/^ovl(Word|Sym)?:/.exec(x.key), k=ov&&x.key.slice(x.key.indexOf(':')+1);
        const err=!ov?patchImageSet(x.key,x.src):ov[1]?ovlPartSet(k,ov[1]==='Word'?'word':'sym',x.src):rsLiveOvlLogo(k,x.src,x.small);
        if(err)p.errors.push(x.label+' · '+err);
      }
      if(edits||school)rsLiveAdditions(data,opt,plan.report,p.errors);
      p.delta=p.errors.length?[]:exlDelta(base,G);
    });
  }
  return {...p,report:plan.report,ownerChecks:plan.owners.map(({tid,id,name,before})=>({tid,id,name,before}))};
}
const book0=data=>data?.sheets||{};
/* the overseas emblem from a picture zip: same checks as the 해외구단 sheet (logoMerge) */
function rsLiveOvlLogo(key,src,small){
  const S={...(G.ovLogo&&typeof G.ovLogo==='object'?G.ovLogo:{})}, L=logoMerge(S[key]||null,{img:src,...(small?{imgSmall:small}:{})},{sch:1});
  if(typeof L==='string')return L;
  S[key]=L; G.ovLogo=S;
  return '';
}
function rsLiveCollect(data,opt){
  const book=data.sheets||{}, patch=data.patch, names=rsClubNames(book);
  const report={players:0,staff:0,owners:0,logos:0,clubs:[],keep:0,skip:[],warn:[],matched:[],league:''};
  const payload={manifest:{version:PATCH_VERSION},identity:{league:{},clubs:[]},players:[],staff:[],images:Object.create(null),imageSmalls:Object.create(null)};
  const roster=rsListed(), staff=patchStaffRows(), set=rsSettings(book);
  const photos=new Map(), clubs=new Map(), seen=new Map();
  const link=(dest,label,src,small,warn)=>{
    if(!src){ report.skip.push(label+' · 그림을 찾지 못했습니다.'); return; }
    // Owner QC 12-18: one file reached twice (sheet cell and zip name) is one
    // picture. Only two different pictures for one target ask for a choice.
    if(seen.has(dest)){
      if(seen.get(dest)===src){ const pic=photos.get(dest); if(pic&&!pic.small&&small)pic.small=small; return; }
      photos.delete(dest); report.skip.push(label+' · 같은 대상에 서로 다른 그림이 여러 장입니다. 하나만 남겨 주세요.'); return;
    }
    seen.set(dest,src);
    const current=exlImageSrc(dest);
    if(current&&(!opt.replace||current===src)){ report.keep++; return; }
    photos.set(dest,{src,small,label,warn});
  };
  const img=(dest,label,file)=>{
    if(!file||EXL_IMAGE_OFF.includes(file))return;
    link(dest,label,exlImageGet(file,data.images),data.images?.[exlImageRef(file)+':small']);
  };
  const byBirth=rsLiveIndex(roster);
  const findPlayer=(name,birth,club)=>{
    const all=byBirth(name,birth);
    return all.length>1?all.filter(p=>p.team===club):all;
  };
  const findStaff=(name,role,club)=>staff.filter(r=>r.club===club&&r.role===role&&rsPersonKey(r.p.name)===rsPersonKey(name));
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
  // Resolve executives against the destination. File IDs alone can point at
  // a different team, and the same office can have a new incumbent.
  const offices=opt.staff?G.teams.map(t=>({tid:t.id,own:bossPeek(t.id).own})):[];
  if(opt.staff&&h.includes('구단주 사진'))for(const row of rows.slice(1)){
    const get=k=>exlText(row?.[h.indexOf(k)]), file=get('구단주 사진');
    if(!file||EXL_IMAGE_OFF.includes(file))continue;
    const name=get('구단주'), teamName=exlNameKey(get('구단명')||get('약칭')), id=get('id');
    const matches=offices.filter(x=>teamName&&[tfull(x.tid),tnick(x.tid)].some(n=>exlNameKey(n)===teamName)&&
      (!id||/^\d+$/.test(id)&&+id===x.tid)&&name&&rsPersonKey(name)===rsPersonKey(x.own.name));
    if(matches.length!==1){ report.skip.push('구단주 '+(name||'이름 없음')+' · 구단과 이름이 일치하지 않습니다.'); continue; }
    const {tid,own}=matches[0];
    img(patchPhotoPath(own.id),tnick(tid)+' 구단주 '+own.name,file);
  }
  const addClub=(id,source,file,legacy=false)=>{
    if(!Number.isInteger(id)||!G.teams[id]||clubs.has(id)){
      report.skip.push((source.disp||'구단')+' · 일치하는 구단 번호가 없거나 중복됩니다.'); return;
    }
    const entry={id}, label=tfull(id);
    if(opt.clubs){
      const t=G.teams[id], pal=tpal(t);
      const prev={disp:label,abbr:tnick(t),stad:stadName(id),c1:pal[0],c2:pal[1],...t.patchIdentity,capText:t.capText||''};
      for(const k of ['disp','abbr','stad','c1','c2','displayCity','homeColor','awayColor','capText']){
        // 모자 글자 (owner QC 12-18): blank keeps the current letters (old files),
        // '자동'/'auto' resets to the automatic letters ('' = automatic).
        const raw=exlText(source[k]), v=k==='capText'&&raw?capTextClean(raw)??raw:raw;
        if((v||k==='capText'&&raw)&&v!==prev[k])entry[k]=v;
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
      const tid=id?/^\d+$/.test(id)?+id:null:names.get(src.disp);
      addClub(tid,src,get('로고'));
      if(opt.logos&&Number.isInteger(tid)&&G.teams[tid])for(const x of LOGO_PARTS)img(x[2]+tid,tfull(tid)+' '+x[1],get(x[1]));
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
    const ownerDir=dirs.findIndex(d=>/^(구단주(?:\s*사진)?|owners?)$/i.test(d));
    if(ownerDir>=0){
      if(!opt.staff)continue;
      const folders=dirs.slice(ownerDir+1);
      const matches=offices.filter(x=>rsPersonKey(x.own.name)===rsPersonKey(base)&&
        (!folders.length||folders.length===1&&[tfull(x.tid),tnick(x.tid)].map(exlNameKey).includes(folders[0])));
      if(matches.length!==1){ report.skip.push(photo.path+' · 구단주 이름과 구단 폴더를 확인해 주세요.'); continue; }
      const {tid,own}=matches[0];
      link(patchPhotoPath(own.id),tnick(tid)+' 구단주 '+own.name,photo.src);
      continue;
    }
    if(logo){
      if(!opt.logos)continue;
      // 로고/구단명.png is the emblem; _워드마크/_심볼 are the optional logo parts.
      const lf=exlLogoFile(base), {tid:id,amb}=exlLogoClub(pictureClubs,lf.name), part=lf.part&&logoPartOf(lf.part);
      if(amb)report.skip.push(photo.path+' · 이름이 같은 구단('+amb.map(t=>tfull(t)).join(', ')+')이 있습니다. 구단 전체 이름이나 구단 번호로 적어 주세요.');
      else if(id==null||!G.teams[id]){
        // Owner QC 12-18: an overseas club name takes the overseas emblem or part.
        const ov=ovlClubByName(G,lf.name);
        if(ov)link(part?ovlPartKey(part[0],ov):'ovl:'+ov,ovlNm(...ov.split(':').map((v,j)=>j?+v:v))+' '+(part?part[1]:'로고'),photo.src,part?null:photo.small);
        else report.skip.push(photo.path+' · '+(ov===false?'이름이 같은 해외 구단이 여럿입니다. 구단 전체 이름으로 적어 주세요.':'구단을 찾지 못했습니다.'));
      }
      else if(part)link(part[2]+id,tfull(id)+' '+part[1],photo.src);
      else{ link('club:'+id,tfull(id),photo.src,photo.small); if(!clubs.has(id))clubs.set(id,{id}); }
      continue;
    }
    if(!(isStaff?opt.staff:opt.players))continue;
    if(isStaff&&exlStaffClubMissing(dirs,tid)){ report.skip.push(photo.path+' · 구단을 찾지 못했습니다.'); continue; }
    // Owner QC 12-18: a player picture inside an unknown club folder is never
    // matched league-wide. Only a picture outside any club folder may be.
    if(!isStaff&&tid==null&&dirs.length&&!RS_LIVE_PHOTO_ROOT.test(dirs[dirs.length-1])){ report.skip.push(photo.path+' · 구단 폴더를 찾지 못했습니다. 폴더 이름을 구단명이나 약칭으로 적어 주세요.'); continue; }
    const matches=isStaff?staff.filter(r=>rsPersonKey(r.p.name)===rsPersonKey(base)&&(tid==null||r.club===tid)):
      roster.filter(p=>q.name&&rsPersonKey(p.name)===rsPersonKey(q.name)&&(!q.birth||exlBirth(p)===q.birth)&&(tid==null||p.team===tid)&&(q.no==null||p.noT===p.team&&p.no!=null&&+p.no===q.no));
    if(matches.length!==1){ report.skip.push(photo.path+' · '+(matches.length?'동명이인을 구분할 수 없습니다. 구단 폴더에 넣어 주세요.':'이름이나 구단을 확인해 주세요.')); continue; }
    const m=matches[0], wide=!isStaff&&tid==null;
    link(isStaff?patchPhotoPath(m.p.id):'p:'+m.id,photo.path,photo.src,null,
      wide?photo.path+' → '+(m.team!=null&&G.teams[m.team]?tnick(m.team):'무소속')+' '+m.name+' ('+exlBirth(m)+') · 구단 폴더 없이 이름으로 연결했습니다.':null);
  }
  const put=(key,obj)=>{
    const pic=photos.get(key); if(!pic)return;
    obj.image=key; payload.images[key]=pic.src;
    if(pic.small)payload.imageSmalls[key]=pic.small;
    report.matched.push(pic.label);
    if(pic.warn)report.warn.push(pic.warn);
    if(key.startsWith('p:'))report.players++;
    else if(key.startsWith('staff:'))report.staff++;
    else report.logos++;
  };
  put('league',payload.identity.league);
  for(const [id,entry] of clubs){
    put('club:'+id,entry);
    if(Object.keys(entry).length<2)continue;
    payload.identity.clubs.push(entry);
    const labels={disp:'이름',abbr:'약칭',stad:'구장',c1:'주색',c2:'보조색',homeColor:'홈',awayColor:'원정',displayCity:'연고지',capText:'모자 글자',image:'로고'};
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
  const owners=[];
  for(const {tid,own} of offices){
    const path=patchPhotoPath(own.id), pic=photos.get(path);
    if(!pic)continue;
    owners.push({...pic,tid,id:own.id,name:own.name,before:exlImageSrc(path)});
    report.matched.push(pic.label);
  }
  report.owners=owners.length;
  const parts=[];
  for(const t of G.teams)for(const x of LOGO_PARTS){
    const key=x[2]+t.id, pic=photos.get(key);
    if(!pic)continue;
    parts.push({key,src:pic.src,label:pic.label});
    report.matched.push(pic.label); report.logos++;
  }
  // Overseas emblems and parts are written in the draft like the club parts.
  for(const [key,pic] of photos)if(/^ovl(Word|Sym)?:/.test(key)){
    parts.push({key,src:pic.src,small:pic.small,label:pic.label});
    report.matched.push(pic.label); report.logos++;
  }
  return {payload,report,owners,parts};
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
    const find=rsLiveIndex(rsListed()), seen=new Set();
    for(const row of rsTwoRows(book.선수)){
      const matches=find(row.name,row.birth,names.get(row.club)??null);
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
    // Owner QC 12-18: the default season (2027) is not a written season.
    const set=rsSettings(book), same=!!set.yGiven&&set.y===G.year;
    if(!same&&(book.해외선수?.length>1||book.해외기록?.length>1))report.skip.push(set.yGiven?'시즌이 달라 해외 구단명만 반영합니다. 해외 선수는 현재 시즌과 같은 로스터에서 추가해 주세요.':'로스터 시트에 시즌이 없어 해외 선수·해외 기록은 건너뜁니다. 시즌('+G.year+')을 적은 파일로 다시 가져와 주세요.');
    const res={errors,skip:report.skip}, source=same?book:{해외구단:book.해외구단};
    rsWorldApply(source,names,res,data.images,true);
    report.abroadN=res.abroadN||0; report.aliasN=res.aliasN||0; report.ovLogoN=res.ovLogoN||0; report.abroadStats=res.abroadStats||0;
    report.ovClubs=res.ovClubs||[];
  }
  /* cafe 12-18 (다다고): school names and logos from the 학교 sheet, any season (display only) */
  if(opt.schools&&!errors.length){
    const res={errors,skip:report.skip};
    rsSchoolApply(book,res,data.images,true);
    report.schoolN=res.schoolN||0; report.schools=res.schools||[];
  }
  if(opt.heritage&&!errors.length){
    const start=G.rosterSet?.y;
    const hy=rsSettings(book);
    if(!start||!hy.yGiven||hy.y!==start)report.skip.push('구단 역사는 같은 시작 연도의 로스터 게임에서만 추가합니다.');
    else{
      const set={champ:G.rosterSet.champ,season:{titles:G.rosterSet.titles||{}}}, res={errors,skip:report.skip};
      rsHeritageRead(book,names,set,res,null,true);
      for(const k of ['storyN','iconN','retiredN','ovN'])report[k]=res[k]||0;
    }
  }
  if(!errors.length&&(opt.career||opt.field||opt.mind))rsLiveProfiles(book,names,opt,report,errors);
  if(errors.length)return;
  const changes=[['겸업',report.two],['해외 선수',report.abroadN],['해외 기록',report.abroadStats],['지명',report.picks],['이력',report.pastN],['수비 기록',report.fieldN],['수상',report.medalN],['메이저 선호도',report.mlbCount],['구단 상징',report.clubIconN],['성격 기본값',report.mindN],['구단 연혁',report.storyN],['구단 인물',report.iconN],['해외 구단 연혁',report.ovN]].filter(([,n])=>n);
  if(changes.length)edrCommit('player','로스터에서 '+changes.map(([l,n])=>l+' '+n).join(' · ')+' 반영',true);
  else if(report.aliasN||report.ovLogoN||report.schoolN)edrCommit('cosm',[report.aliasN&&'해외 구단명 '+report.aliasN+'곳',report.ovLogoN&&'해외 구단 로고 '+report.ovLogoN+'곳',report.schoolN&&'학교 '+report.schoolN+'곳'].filter(Boolean).join(' · ')+' 변경',false);
}

/* Older roster starts had no marker for a missing personality. Reproduce the
   original domestic creation on the same isolated seed. No live player, clock,
   random stream, player counter or transaction is used as scratch storage. */
function rsLegacyMind(p,birth,club,y){
  const origin=G.patchEdits?.players?.[p.id]?.key;
  if(!origin||p.rsMind||p.foreign||!p.pers||!(p.id>=G.rosterSet?.baseNext)||
      p.name!==origin.name||birth!==origin.birth||origin.club!==p.team||origin.pitcher!==!!p.isP)return null;
  const base=G,day=dnum(y,1,2);
  try{
    G={...base,players:{},year:y,day,nextId:p.id};
    return withRng(rngHash('xlnew',y,day,p.id,p.name,birth,club),()=>
      newPlayer({name:p.name,age:y-Number(birth.slice(0,4)),isP:p.isP,pos:p.pos,base:50,team:null}).pers);
  }finally{ G=base; }
}
function rsLiveProfiles(book,names,opt,report,errors){
  const set=rsSettings(book),start=G.rosterSet?.y||G.startY||G.year;
  if(!set.kv?.has(RS_KEYS.y)||set.errors?.length||set.y!==start){
    report.skip.push('지명·수상·수비 기록·선호도와 성격은 시작 시즌('+start+'년)이 같은 파일에서만 가져옵니다.');return;
  }
  const sh=Array.isArray(book.선수)?book.선수:[],head=(sh[0]||[]).map(exlText);
  const get=(row,k)=>exlText(row?.[head.indexOf(k)]);
  const find=rsLiveIndex(rsListed()),seen=new Set();
  const rows=new Map(opt.career&&sh.length?rsCareerRows(sh,false).map(r=>[r.line,r.v]):[]);
  if(opt.mind&&!G.rosterSet?.baseNext)report.skip.push('성격 복구는 로스터로 시작한 게임에만 적용됩니다.');
  const ic=opt.career&&(head.includes(RS_ICON_COL[1])||head.includes(RS_JOIN_COL[1])); /* 12-18 club icon columns (29g) ride with 지명·수상 */
  for(let i=1;i<sh.length;i++){
    const row=sh[i],name=get(row,'이름'),birth=rsInDate(get(row,'생년월일')),club=get(row,'구단');
    const v=rows.get(i+1), found=find(name,birth,names.get(club)??null), p=found.length===1?found[0]:null;
    const iv=ic?get(row,RS_ICON_COL[1]):'', jv=ic?get(row,RS_JOIN_COL[1]):'';
    if(!v&&!opt.mind&&!iv&&!jv)continue;
    if(!p){if(name)report.skip.push(name+' · 같은 구단·이름·생년월일의 한 명을 찾지 못했습니다.');continue;}
    if(seen.has(p.id)){errors.push(name+' · 같은 선수가 여러 행에 있습니다.');continue;}
    seen.add(p.id);
    const updated=[];
    if(v){
      const info=rsReadCareer(v,p,G.year);
      if(info.err){errors.push(name+' · '+info.err);continue;}
      if(info.draft&&!p.rsDraft&&!p.draft){
        p.rsDraft=info.draft;report.picks=(report.picks||0)+1;updated.push('지명');
      }
      if(info.mlb!=null&&p.rsMlb==null&&!ovsBeen(p)){
        p.mlb=p.rsMlb=info.mlb;report.mlbCount=(report.mlbCount||0)+1;updated.push('메이저 선호도');
      }
    }
    if(iv||jv){
      const on=iv?iconVal(iv):null, err=iv&&(p.foreign||p.team==null)?'구단 상징은 구단 소속 국내 선수만 적어 주세요.':iv&&on==null?'구단 상징은 Y 또는 N으로 적어 주세요(비우면 자동).':jv?iconJoinErr(p,jv):'';
      if(err){errors.push(name+' · '+err);continue;}
      const before=iconCell(p)+':'+iconJoinCell(p);
      if(iv)iconSet(p,on);
      if(jv)iconJoinSet(p,jv);
      if(iconCell(p)+':'+iconJoinCell(p)!==before){report.clubIconN=(report.clubIconN||0)+1;updated.push('구단 상징·입단 연도');}
    }
    if(opt.mind){
      const keys=Object.keys(RS_NEUTRAL_MIND).filter(k=>head.includes(EDR_PERS[k][0])&&!get(row,EDR_PERS[k][0]));
      const rolled=keys.length&&rsLegacyMind(p,birth,club,start);
      const same=rolled?keys.filter(k=>rolled[k]===p.pers[k]):[];
      // Two independent matching traits are required. Keep any diverging
      // value, including edits made after the start of this career.
      if(same.length>=2){
        for(const k of same){
          p.pers[k]=RS_NEUTRAL_MIND[k]; (p.rsMind??={})[k]=p.pers[k];
        }
        report.mindN=(report.mindN||0)+1;
        updated.push(same.map(k=>EDR_PERS[k][0]).join('·')+' 기본값');
      }
    }
    if(updated.length)report.matched.push(name+' · '+updated.join(' · '));
  }
  if(opt.career&&!errors.length){
    const res={errors,notes:[]};
    rsApplyAwards(book.수상,res,true);
    rsApplyPicks(book,res,true);
    report.pastN=res.pastN||0;
    report.medalN=res.medalN||0;
    report.skip.push(...res.notes);
  }
  if(opt.field&&!errors.length){
    const res={errors,notes:[]};
    rsApplyField(book,res,true);
    report.fieldN=res.fieldN||0;
    report.skip.push(...res.notes);
  }
}
