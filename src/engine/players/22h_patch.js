/* Store explicit edits only, with the identity recorded before the first edit. */
/* owner 12-11: a whole league of player photos (about 8KB each) fits; the editor warns from PATCH_IMAGES_WARN */
const PATCH_VERSION=1, PATCH_IMAGE_MAX=64000, PATCH_IMAGES_MAX=8000000, PATCH_IMAGES_WARN=3000000;
const patchImagesSize=(g=G)=>Object.values(g?.patchImages||{}).reduce((n,s)=>n+s.length,0);
const PATCH_PLAYER_FIELDS=['age','th','bt','pos','subs','r','pot','mor','injClear','inj','sal','yrs','multi','copt','poutOff','svc','rsy','fEnd','twr','twpot'];
const PATCH_RATINGS=['r','pot','twr','twpot'];
const PATCH_STAFF={
  mgr:{age:'나이',tac:'전술',youth:'육성',disc:'규율',small:'작전',pen:'불펜 운용',ego:'고집',fame:'스타성',rest:'휴식',arm:'투수 혹사',dfn:'수비',eye:'선수 평가',sal:'연봉(백만 원)',yrs:'남은 계약(년)'},
  coach:{age:'나이',sal:'연봉(백만 원)',yrs:'남은 계약(년)'},
  scout:{age:'나이',skill:'등급',pitch:'투수 평가 보정',bat:'타자 평가 보정',potential:'잠재력 평가 보정'}
};
function patchPlayerKey(p){
  return {id:p.id,name:p.name,club:p.team??null,birth:exlBirth(p),pitcher:!!p.isP};
}
function patchRecord(group,key,values){
  const book=G.patchEdits??={};
  const rows=book[group]??={};
  const row=rows[key.id]??={key,values:{}};
  for(const [k,v] of Object.entries(values)){
    row.values[k]=['r','twr','abilities'].includes(k)?{...row.values[k],...v}:structuredClone(v);
  }
}
function patchEditorPlayer(key,p,P){
  const v={};
  for(const k of PATCH_PLAYER_FIELDS){
    if(!Object.hasOwn(P,k))continue;
    if(k==='r'||k==='twr'){
      const ratings=k==='r'?p.r:p.tw?.r;
      v[k]=Object.fromEntries(Object.keys(P[k]).map(a=>[a,ratings[a]]));
    }else if(k==='subs')v[k]=subsOf(p);
    else if(k==='twpot')v[k]=p.tw.pot;
    else if(k==='multi')v[k]=!!p.faC;
    else if(k==='copt')v[k]=p.cOpt&&!p.cOpt.used?p.cOpt.y:0;
    else if(k==='fEnd')v[k]=edrFEnd(p);
    else if(k==='injClear'||k==='poutOff')v[k]=true;
    else if(k==='inj')v[k]=edrInjV(p);
    else v[k]=p[k]??0;
  }
  if(Object.keys(v).length)patchRecord('players',key,v);
}
function patchStaffRows(){
  return G.teams.flatMap(t=>{
    const rows=[];
    const add=(kind,role,p,slot=kind)=>{
      if(!p?.id||p.interim)return;
      rows.push({kind,role,club:t.id,p,key:{id:p.id,name:p.name,club:t.id,role,slot}});
    };
    add('mgr','감독',G.mgr?.[t.id]);
    for(const [role,p] of Object.entries(G.coach?.[t.id]||{}))add('coach',CROLE[role]?.l||role,p,role);
    for(const [i,p] of axOf(t.id).entries())add('coach','보조 '+(CROLE[p.role]?.l||'코치'),p,'assistant:'+i);
    const scouts=t.id===G.user&&!G.unemp?G.scouts:G.lgStaff?.[t.id]?.sc;
    for(const [i,p] of (scouts||[]).entries())add('scout','스카우트',p,'scout:'+i);
    return rows;
  });
}
const PATCH_SCOUT_DETAIL=['pitch','bat','potential'];
function patchStaffValue(row,k){
  const {p,kind}=row;
  if(kind==='coach'&&Object.hasOwn(CAB,k))return cAb(p)[k];
  if(kind==='scout'&&PATCH_SCOUT_DETAIL.includes(k))return staffProfile(p,'scout').office[k]||0;
  if(kind==='mgr'&&p[k]==null)return mgrAttr({...p})[k];
  return p[k];
}
function patchStaffEdit(row,v,cosmeticOnly=false){
  if(!row)return {err:'스태프를 찾을 수 없습니다.'};
  if(!cosmeticOnly&&edrWhy())return {err:edrWhy()};
  const {p,key,kind}=row, next={};
  if(v.name!=null&&v.name!==p.name){
    const err=cosmNameErr(v.name);
    if(err)return {err};
    next.name=cosmNameClean(v.name);
  }
  if(Object.hasOwn(v,'face')){
    if(v.face!==null&&(!Number.isInteger(v.face)||v.face<0||v.face>=PATCH_FACE_COUNT))return {err:'얼굴 번호를 확인해 주세요.'};
    if((p.patchFace??null)!==v.face)next.face=v.face;
  }
  if(!cosmeticOnly){
    for(const [k,value] of Object.entries(v.abilities||{})){
      const isCoachDetail=kind==='coach'&&Object.hasOwn(CAB,k);
      if(!Object.hasOwn(PATCH_STAFF[kind],k)&&!isCoachDetail)return {err:'편집할 수 없는 스태프 능력입니다.'};
      const n=edrNum(value);
      if(!Number.isFinite(n))return {err:'스태프 능력에 숫자를 넣어 주세요.'};
      const bound=k==='sal'?[30,3000]:k==='yrs'?[0,5]:k==='age'?[25,80]:k==='skill'?[1,5]:kind==='scout'&&PATCH_SCOUT_DETAIL.includes(k)?[-20,20]:[0,100];
      const val=clamp(Math.round(n),...bound);
      if(val!==patchStaffValue(row,k))(next.abilities??={})[k]=val;
    }
  }
  if(!Object.keys(next).length)return {n:0};
  patchStaffWrite(row,next);
  patchRecord('staff',key,next);
  edrCommit('staff',p.name+' '+row.role+' 편집',!!next.abilities);
  return {n:1};
}
/* Only interactive edits enter the session stack. Imports have their own transaction.
   Identify the actual storage slot as well as the person before writing or undoing. */
function patchStaffEditUndo(row,data){
  if(!row)return {err:'스태프를 찾을 수 없습니다.'};
  const {kind,club,p}=row, t=String(club), mine=club===G.user&&!G.unemp;
  let path;
  if(kind==='mgr')path=['mgr',t];
  else if(kind==='coach'&&!row.key.slot.startsWith('assistant:'))path=['coach',t,row.key.slot];
  else {
    const group=kind==='scout'?(mine?['scouts']:['lgStaff',t,'sc']):(mine?['coachX']:['orgT',t,'coachX']);
    const list=group.reduce((obj,k)=>obj?.[k],G);
    path=[...group,String(list?.indexOf(p))];
  }
  if(path.reduce((obj,k)=>obj?.[k],G)!==p)return {err:'스태프 명단이 바뀌었습니다. 다시 선택해 주세요.'};
  const identity=[[...path,'id'],p.id,p.id,0], keys=[path[0],'patchEdits'];
  if(kind==='scout'){
    for(const k of ['skill',...PATCH_SCOUT_DETAIL]){
      if(!Object.hasOwn(data.abilities||{},k))continue;
      const n=edrNum(data.abilities[k]), [lo,hi]=k==='skill'?[1,5]:[-20,20];
      if(!Number.isInteger(n)||n<lo||n>hi)return {err:PATCH_STAFF.scout[k]+' 항목에 '+lo+'~'+hi+' 사이의 정수를 입력해 주세요.'};
    }
    if(personNetworkEvidence(p,kind).c?.staffBio?.office)keys.push('personal');
  }
  return edrWithUndo(`${p.name} ${row.role} 편집`,[],[club],()=>patchStaffEdit(row,data),
    {keys,identity});
}
function patchStaffWrite(row,next){
  const {p,kind}=row;
  if(next.name!=null)p.name=next.name;
  if(Object.hasOwn(next,'face')){
    if(next.face===null)delete p.patchFace;
    else p.patchFace=next.face;
  }
  // A known scout's contact profile takes precedence on subsequent reads and rehires.
  const office=kind==='scout'&&PATCH_SCOUT_DETAIL.some(k=>Object.hasOwn(next.abilities||{},k))
    ?staffAttach(p,kind).staff.office:null;
  const remembered=office&&personNetworkEvidence(p,kind).c?.staffBio?.office;
  for(const [k,n] of Object.entries(next.abilities||{})){
    const target=kind==='coach'&&Object.hasOwn(CAB,k)?(p.ab??={...cAb(p)}):
      office&&PATCH_SCOUT_DETAIL.includes(k)?office:p;
    target[k]=n;
    if(target===office&&remembered)remembered[k]=n;
  }
  if(kind==='coach'&&Object.keys(next.abilities||{}).some(k=>Object.hasOwn(CAB,k)))coachSync(p);
  if(kind==='scout'&&next.abilities)stSync(row.club);
}
const PATCH_FACE_COUNT=40;
function patchPhotoPath(key){return 'staff:'+key;}
function patchImageSet(key,image,small){
  const entries=[[key,image]];
  if(key.startsWith('club:')&&(small!==undefined||image!==patchImage(key)))entries.push([key+':small',image==null?null:small]);
  if(entries.some(([,src])=>src!=null&&(typeof src!=='string'||src.length>PATCH_IMAGE_MAX||
      !/^data:image\/(png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(src))))return 'PNG 또는 WebP 이미지 용량을 확인해 주세요.';
  const existing=G.patchImages||{};
  const owners={...G.patchImageOwners};
  if(entries.every(([k,src])=>(src??null)===(existing[owners[k]]??null)))return '';
  for(const [k] of entries)delete owners[k];
  const used=new Set(Object.values(owners));
  const images=Object.fromEntries(Object.entries(existing).filter(([id])=>used.has(id)));
  for(const [k,src] of entries){
    if(src==null)continue;
    let id=Object.keys(images).find(id=>images[id]===src);
    if(!id){
      if(Object.values(images).reduce((n,s)=>n+s.length,src.length)>PATCH_IMAGES_MAX)
        return '패치 이미지 저장 한도('+PATCH_IMAGES_MAX/1e6+'MB)를 넘었습니다. 사용 중인 이미지를 줄여 주세요.';
      let n=1;
      while(Object.hasOwn(images,'i'+n))n++;
      id='i'+n;
      images[id]=src;
    }
    owners[k]=id;
  }
  G.patchImageOwners=owners;
  G.patchImages=images;
  return '';
}
function patchImage(key,g=G){
  return g?.patchImages?.[g.patchImageOwners?.[key]]||'';
}
/* Logo parts (cafe 12-18, LOGO_PARTS): the optional wordmark / symbol image of a club, '' when none. Set or clear (src null) like a zip logo. */
function teamLogoPart(tid,part,g=G){ const k=logoPartKey(part,tid); return k?patchImage(k,g):''; }
function setTeamLogoPart(tid,part,src){
  if(!G?.teams?.[tid])return '구단이 없습니다.';
  const k=logoPartKey(part,tid); if(!k)return '로고 종류를 확인해 주세요.';
  return patchImageSet(k,src||null);
}
function patchClubEdit(id,v){
  const t=G.teams[id];
  if(!t)return '구단을 찾을 수 없습니다.';
  const identity={};
  for(const [k,max] of [['displayCity',14],['homeColor',7],['awayColor',7]]){
    if(!Object.hasOwn(v,k))continue;
    const value=String(v[k]??'').trim();
    if(value.length>max||/[<>&"'\u0000-\u001f]/.test(value))return '연고지 또는 유니폼 색을 확인해 주세요.';
    if(k!=='displayCity'&&value&&!/^#[a-f0-9]{6}$/i.test(value))return '색은 #RRGGBB 형식이어야 합니다.';
    if((t.patchIdentity?.[k]||'')!==value)identity[k]=value;
  }
  const names={};
  for(const k of ['nick','disp','abbr'])if(Object.hasOwn(v,k)&&String(v[k]??'').trim()!==(t[k]||''))names[k]=v[k];
  const colors={};
  for(const k of ['c1','c2','c3','code','emb'])if(Object.hasOwn(v,k)&&v[k]!==t.logo?.[k]){
    if(k[0]==='c'&&k.length===2&&v[k]!=null&&!/^#[a-f0-9]{6}$/i.test(v[k]))return '색은 #RRGGBB 형식이어야 합니다.';
    colors[k]=v[k];
  }
  if(Object.hasOwn(colors,'code')&&colors.code&&!/^[A-Z0-9]{1,3}$/i.test(colors.code))return '로고 글자를 확인해 주세요.';
  if(Object.hasOwn(colors,'emb')&&colors.emb&&!LOGO_EMB.includes(colors.emb))return '로고 상징을 확인해 주세요.';
  let cap=null; /* cafe 12-18: cap lettering, blank = automatic */
  if(Object.hasOwn(v,'capText')){ const c=capTextClean(v.capText); if(c==null)return CAP_TEXT_ERR; if(c!==(t.capText||''))cap=c; }
  const stadium=v.stad==null?null:String(v.stad).replace(/[\u0000-\u001f<>]/g,'').replace(/\s+/g,' ').trim();
  if(stadium!==null&&(!stadium||[...stadium].length>16))return '구장 이름은 1~16자까지 쓸 수 있습니다.';
  if(Object.keys(names).length){
    const err=applyTeamNames([{id,nick:t.nick,...names}]);
    if(err)return err;
  }
  if(Object.keys(colors).length)setTeamLogo(id,colors);
  if(Object.keys(identity).length)t.patchIdentity={...t.patchIdentity,...identity};
  if(cap!=null)setTeamCap(id,cap);
  const stadiumChanged=stadium!==null&&stadium!==stadName(id);
  if(stadiumChanged)stadRenameSet(id,stadium);
  if(Object.keys(names).length||Object.keys(colors).length||Object.keys(identity).length||cap!=null||stadiumChanged)
    edrCommit('cosm',tfull(t)+' 구단 정보 편집',false);
  return '';
}
function patchLeagueName(name){
  const clean=cosmNameClean(name);
  if(!clean||[...clean].length>24||cosmBadWord(clean))return '리그 이름은 1~24자로 입력해 주세요.';
  if(clean!==G.patchLeagueName){
    G.patchLeagueName=clean;
    edrCommit('cosm','리그 이름 '+clean,false);
  }
  return '';
}
/* Archive data is exchanged as sparse, validated editor inputs. */
function patchPayload(title,author,gameVersion){
  const edits=G.patchEdits||{}, identity={clubs:[],league:{}};
  if(G.patchLeagueName)identity.league.name=G.patchLeagueName;
  const images={};
  const attach=(obj,src,path)=>{
    if(!src)return;
    images[path]=src;
    obj.image=path;
  };
  attach(identity.league,patchImage('league'),'logos/league');
  for(const t of G.teams){
    const club={id:t.id};
    for(const k of ['disp','abbr','nick'])if(t[k]!=null&&t[k]!==TEAM_DEF[t.id]?.[k])club[k]=t[k];
    if(t.stad?.name)club.stad=t.stad.name;
    Object.assign(club,t.patchIdentity);
    for(const k of ['c1','c2','c3','emb','code'])if(t.logo?.[k]!=null)club[k]=t.logo[k];
    if(t.capText)club.capText=t.capText;
    const short=tnick(t).replace(/[^\p{L}\p{N}_-]/gu,'_');
    attach(club,patchImage('club:'+t.id)||t.logo?.img,'logos/'+(short&&short!=='league'?short:'club-'+t.id));
    if(Object.keys(club).length>1)identity.clubs.push(club);
  }
  const players=Object.values(edits.players||{}).map(row=>structuredClone(row));
  const byPlayer=new Map(players.map(row=>[String(row.key.id),row]));
  for(const p of Object.values(G.players)){
    const img=patchImage('p:'+p.id)||G.cimg?.['p:'+p.id];
    const face=G.f6u?.[p.id]?G.f6?.[p.id]:edits.players?.[p.id]?.values?.face;
    const legacyName=p.renamed?.[0]?.from;
    const legacyNo=p.noLk===p.team&&p.noT===p.team?p.no:null;
    if(!img&&face==null&&!legacyName&&legacyNo==null)continue;
    let row=byPlayer.get(String(p.id));
    if(!row){
      row={key:{...patchPlayerKey(p),name:legacyName||p.name},values:{}};
      players.push(row);
    }
    if(legacyName&&row.values.name==null)row.values.name=p.name;
    if(legacyNo!=null&&row.values.no==null)row.values.no=legacyNo;
    if(face!=null)row.values.face=face;
    attach(row.values,img,'photos/player-'+p.id);
  }
  const staff=Object.values(edits.staff||{}).map(row=>structuredClone(row));
  const savedStaff=new Set(staff.map(row=>row.key.id));
  for(const row of patchStaffRows()){
    if(!savedStaff.has(row.p.id)&&patchImage(patchPhotoPath(row.p.id)))staff.push({key:row.key,values:{photo:true}});
  }
  for(const row of staff)attach(row.values,patchImage(patchPhotoPath(row.key.id)),'photos/staff-'+row.key.id);
  // Owners and unattached managers do not occupy an active staff slot.
  // They travel with a new-game workbook only, never as live staff edits.
  const bookParks=[];
  for(const t of G.teams){
    const row={id:t.id};
    attach(row,patchImage('park:'+t.id),'photos/park-'+t.id);
    if(row.image)bookParks.push(row);
  }
  // Wordmarks and symbols (cafe 12-18) are workbook-only like the ballpark photos: 구단 sheet 워드마크·심볼 cells.
  const bookLogos=[];
  for(const t of G.teams)for(const x of LOGO_PARTS){
    const row={id:t.id,part:x[0]};
    attach(row,patchImage(x[2]+t.id),'logos/'+x[3]+t.id);
    if(row.image)bookLogos.push(row);
  }
  /* cafe 12-18 (다다고): overseas club logos, their wordmarks and symbols, and school logos ride in the same list.
     ref is the workbook cell's file name (ovl-NPB-0.png, sch-덕수고.png); the written file keeps that name. */
  const bookMark=key=>{ const n=exlImageName(key); if(!n)return; const base=n.replace(/\.[a-z]+$/i,''), row={id:base,part:'',ref:n};
    attach(row,exlImageSrc(key),'logos/'+base); if(row.image)bookLogos.push(row); };
  for(const k of Object.keys(G.ovLogo&&typeof G.ovLogo==='object'?G.ovLogo:{}))bookMark('ovl:'+k);
  for(const k of Object.keys(G.ovLogoPart&&typeof G.ovLogoPart==='object'?G.ovLogoPart:{}))for(const part of Object.keys(OVL_PART_PRE))bookMark(ovlPartKey(part,k));
  for(const k of Object.keys(G.schLogo&&typeof G.schLogo==='object'?G.schLogo:{}))bookMark('sch:'+k);
  const bookFaces=[];
  const activeStaff=new Set(staff.map(row=>row.key.id));
  const addFace=id=>{
    if(id==null||activeStaff.has(id))return;
    const path=patchPhotoPath(id), src=exlImageSrc(path);
    if(!src)return;
    const row={id:exlStaffImageId(id)};
    attach(row,src,'photos/staff-'+row.id);
    bookFaces.push(row);
    activeStaff.add(id);
  };
  for(const t of G.teams)if(rsOwnerExport(t.id))addFace(bossPeek(t.id).own.id);
  for(const m of G.mmarket||[])if(m.rsCandidate)addFace(m.id);
  const abroad=[];
  for(const a of G.abroad||[]){
    if(!a.rsSource||a.end!=null||a.back)continue;
    const row={id:a.id};
    attach(row,patchImage('p:'+a.id),'photos/p'+a.id);
    if(row.image)abroad.push(row);
  }
  return {...(abroad.length?{abroad}:{}),...(bookFaces.length?{bookFaces}:{}),...(bookParks.length?{bookParks}:{}),...(bookLogos.length?{bookLogos}:{}),manifest:{version:PATCH_VERSION,title:String(title||'프런트야구 패치').trim().slice(0,80),author:String(author||'').trim().slice(0,80),
    created:new Date().toISOString(),gameVersion:String(gameVersion),contents:[]},identity,players,staff,images};
}
function patchValidate(p){
  if(p?.manifest?.version!==PATCH_VERSION)throw Error('지원하지 않는 패치 형식입니다.');
  const safeObject=o=>o&&typeof o==='object'&&!Array.isArray(o);
  if(!safeObject(p.identity?.league)||!Array.isArray(p.identity?.clubs)||p.identity.clubs.length>32)
    throw Error('리그·구단 정보 형식을 확인해 주세요.');
  for(const rows of [p.players,p.staff]){
    if(!Array.isArray(rows)||rows.length>20000||rows.some(r=>!safeObject(r?.key)||!safeObject(r?.values)))
      throw Error('선수·스태프 정보 형식을 확인해 주세요.');
  }
  if(!safeObject(p.images)||new Set(Object.values(p.images)).size>3000||
      [...new Set(Object.values(p.images))].reduce((n,s)=>n+(typeof s==='string'?s.length:Infinity),0)>PATCH_IMAGES_MAX)
    throw Error('패치 이미지 저장 한도('+PATCH_IMAGES_MAX/1e6+'MB)를 넘었습니다.');
}
/* World creation allocates 14 pitchers, 17 hitters and 27 reserves per
   club before allocating four preseason imports per club. These IDs are slots
   even when separately generated worlds give the occupants different names. */
function patchWorldPlayerId(id){
  return Number.isInteger(id)&&id>0&&id<=TEAM_DEF.length*(14+17+27+4);
}
function patchFind(rows,player,{starting=false,sameVersion=false}={}){
  const id=new Map(rows.map(r=>[String(r.key.id),r]));
  const fallback=exlLookup(rows.map(r=>({...r,id:r})),r=>[JSON.stringify([r.key.name,r.key.club,player?r.key.birth:r.key.role])]);
  return key=>{
    const exact=id.get(String(key.id));
    const stable=player&&sameVersion&&patchWorldPlayerId(key.id)&&exact?.key.pitcher===key.pitcher;
    if(exact&&(player?stable||exact.key.birth===key.birth:exact.key.role===key.role))return exact;
    return fallback.get(JSON.stringify([key.name,key.club,player?key.birth:key.role]))||
      (starting&&!player&&key.slot!=null?rows.find(r=>r.club===key.club&&r.key.slot===key.slot):null);
  };
}
function patchPreview(payload,faceApi=null,options={}){
  patchValidate(payload);
  return exlDraft(base=>{
    const result={base,state:exlStateKey(),hard:!!G.cfg?.hard,errors:[],players:0,staff:0,unmatchedPlayers:0,unmatchedStaff:0,ratings:0,blocked:0};
    const hard=!!edrWhy(), images=payload.images;
    const problem=(label,err)=>{if(err)result.errors.push(label+' · '+err);};
    const image=(key,path)=>{
      if(path===undefined)return '';
      if(!Object.hasOwn(images,path))return '이미지 파일을 찾을 수 없습니다.';
      return patchImageSet(key,images[path],payload.imageSmalls?.[path]);
    };
    const league=payload.identity.league;
    if(league.name!=null)problem('리그',patchLeagueName(league.name));
    problem('리그',image('league',league.image));
    const clubs=[], clubIds=new Set(), clubNames=[];
    for(const c of payload.identity.clubs){
      if(!Number.isInteger(c?.id)||!G.teams[c.id]){problem('구단','일치하는 구단이 없습니다.');continue;}
      if(clubIds.has(c.id)){problem('구단 '+c.id,'중복 구단입니다.');continue;}
      clubIds.add(c.id);
      const {nick,disp,abbr,...values}=c, t=G.teams[c.id], names={id:c.id,nick:nick??t.nick};
      if(disp!==undefined)names.disp=disp;
      if(abbr!==undefined)names.abbr=abbr;
      if(names.nick!==t.nick||(disp!==undefined&&disp!==(t.disp||''))||(abbr!==undefined&&abbr!==(t.abbr||'')))clubNames.push(names);
      clubs.push(values);
    }
    if(clubNames.length){
      const err=applyTeamNames(clubNames);
      if(err)problem('구단 이름',err);
      else edrCommit('cosm','구단 이름 '+clubNames.length+'곳 편집',false);
    }
    for(const c of clubs){
      const err=patchClubEdit(c.id,c);
      problem('구단 '+c.id,err||image('club:'+c.id,c.image));
    }
    const players=patchFind(Object.values(G.players).map(p=>({p,key:patchPlayerKey(p)})),true,options);
    const staff=patchFind(patchStaffRows(),false,options);
    const seen=new Set(), numbers=new Map();
    for(const {key,values:v} of payload.players){
      const row=players(key), label=String(key.name??key.id);
      if(!row){result.unmatchedPlayers++;problem(label,'일치하는 선수가 없습니다.');continue;}
      if(seen.has(row)){problem(label,'중복 선수입니다.');continue;}
      seen.add(row);
      result.players++;
      const p=row.p, P={};
      for(const k of PATCH_PLAYER_FIELDS)if(Object.hasOwn(v,k)){
        if(['r','twr'].includes(k)){
          const ratings=v[k];
          if(!ratings||typeof ratings!=='object'||Array.isArray(ratings)){
            problem(label,'능력치 형식을 확인해 주세요.');
            continue;
          }
          P[k]=Object.fromEntries(Object.entries(ratings).filter(([a])=>Object.hasOwn(EDR_RL,a)));
        }else P[k]=v[k];
      }
      const ability=PATCH_RATINGS.some(k=>Object.hasOwn(P,k));
      if(hard&&Object.keys(P).length){result.blocked++;problem(label,'어려움 난이도에서 능력·계약 등은 적용할 수 없습니다.');}
      else if(Object.keys(P).length){
        const diff=ability?JSON.stringify([p.r,p.pot,p.tw?.r,p.tw?.pot]):'';
        const r=edrPlayer(p.id,P);
        problem(label,r.err);
        if(!r.err&&ability&&diff!==JSON.stringify([p.r,p.pot,p.tw?.r,p.tw?.pot]))result.ratings++;
      }
      const old=patchPlayerKey(p), applied={};
      if(v.name!=null&&v.name!==p.name){
        const err=setPlayerName(p.id,v.name);
        problem(label,err);
        if(!err)applied.name=p.name;
      }
      if(v.no!=null&&(p.no!==+v.no||p.noT!==p.team)){
        if(p.team==null)problem(label,'소속 구단이 있는 선수만 등번호를 정할 수 있습니다.');
        else{
          if(!numbers.has(p.team))numbers.set(p.team,{});
          numbers.get(p.team)[p.id]=v.no;
        }
      }
      if(v.face!=null){
        const err=faceApi?faceApi.err(p,v.face):'얼굴 템플릿을 불러오지 못했습니다.';
        problem(label,err);
        if(!err&&faceApi.set(p,v.face))applied.face=v.face;
      }
      const imgErr=image('p:'+p.id,v.image);
      problem(label,imgErr);
      if(v.image&&!imgErr){applied.photo=true;if(G.cimg)delete G.cimg['p:'+p.id];}
      if(Object.keys(applied).length){
        patchRecord('players',old,applied);
        edrCommit('cosm',p.name+' 외형 편집',false);
      }
    }
    for(const [tid,values] of numbers){
      const r=setPlayerNos(values,tid);
      problem(tfull(tid),r.err);
      if(r.n)edrCommit('cosm',tfull(tid)+' 등번호 '+r.n+'명 편집',false);
    }
    for(const {key,values:v} of payload.staff){
      const row=staff(key), label=String(key.name??key.id);
      if(!row){result.unmatchedStaff++;problem(label,'일치하는 스태프가 없습니다.');continue;}
      if(seen.has(row)){problem(label,'중복 스태프입니다.');continue;}
      seen.add(row);
      result.staff++;
      if(hard&&Object.keys(v.abilities||{}).length){result.blocked++;problem(label,'어려움 난이도에서 스태프 능력은 적용할 수 없습니다.');}
      const before=G.edited?.n||0;
      const r=patchStaffEdit(row,v,hard);
      problem(label,r.err);
      if((G.edited?.n||0)>before&&Object.keys(v.abilities||{}).some(k=>k!=='age'))result.ratings++;
      if(!r.err&&v.image){
        const err=image(patchPhotoPath(row.p.id),v.image);
        problem(label,err);
        if(!err)patchRecord('staff',row.key,{photo:true});
      }
    }
    result.clubs=G.teams.map(t=>({id:t.id,name:tfull(t),image:patchImage('club:'+t.id)||t.logo?.img||'',colors:tpal(t),short:tnick(t)}));
    result.league={name:G.patchLeagueName,image:patchImage('league')};
    result.delta=exlDelta(base,G);
    result.bal=rosterBal(G); result.bal0=rosterBal(base); /* roster balance vs the league before the patch (22j_roster_bal) */
    return result;
  });
}
function patchApply(preview){
  if(G.live)return {err:'경기를 마친 뒤 패치를 적용해 주세요.'};
  if(preview.base!==G||preview.state!==exlStateKey()||preview.hard!==!!G.cfg?.hard||!exlDeltaCheck(preview.delta,1))
    return {err:'저장 상태가 바뀌었습니다. 파일을 다시 불러와 주세요.'};
  for(const x of preview.ownerChecks||[]){
    const own=bossPeek(x.tid).own;
    if(own.id!==x.id||own.name!==x.name||exlImageSrc(patchPhotoPath(own.id))!==x.before)
      return {err:'구단주 또는 사진이 바뀌었습니다. 파일을 다시 불러와 주세요.'};
  }
  exlDeltaWrite(preview.delta,2);
  return {n:preview.delta.length};
}

/* Prepare staff for an unclaimed world on a separate deterministic stream. */
function patchStartingStaff(){
  withRng(rngHash('patch-staff',G.year),()=>{
    if(G.user==null)G.user=0;
    coachInit();
    stInit();
  });
}
/* The title preview creates staff only for matching. Restore the ordinary
   staff state before appointment, then carry the explicit edits onto its staff. */
function patchBeforeClaim(original){
  const plan=patchStaffRows().flatMap(row=>{
    const edit=G.patchEdits?.staff?.[row.p.id];
    return edit?[{...row,values:edit.values,image:patchImage(patchPhotoPath(row.p.id))}]:[];
  });
  for(const k of ['user','mgr','coach','cmarket','scouts','lgStaff','analysts']){
    if(Object.hasOwn(original,k))G[k]=structuredClone(original[k]);
    else delete G[k];
  }
  for(const t of G.teams){
    const old=original.teams[t.id];
    if(Object.hasOwn(old,'scoutSd'))t.scoutSd=old.scoutSd;
    else delete t.scoutSd;
  }
  return plan;
}
function patchClaimStaff(plan,original){
  if(plan.some(row=>row.kind==='scout'&&row.club!==G.user)&&!G.lgStaff)
    withRng(rngHash('patch-claim-staff',G.year,G.user),stInit);
  for(const row of plan){
    if(row.kind==='mgr'&&!G.mgr[row.club]&&original.mgr?.[row.club])
      G.mgr[row.club]=structuredClone(original.mgr[row.club]);
    const target=patchStaffRows().find(x=>x.club===row.club&&x.kind===row.kind&&x.key.slot===row.key.slot);
    if(!target)continue;
    if(target.p.id!==row.p.id){
      delete G.patchEdits.staff[row.p.id];
      patchImageSet(patchPhotoPath(row.p.id),null);
    }
    patchStaffWrite(target,row.values);
    patchRecord('staff',target.key,row.values);
    if(row.image)patchImageSet(patchPhotoPath(target.p.id),row.image);
  }
}

/* Preserve explicitly matched foreign players after the regular appointment flow,
   so appointment still consumes exactly the usual main RNG draws. */
function patchClaimPlayers(players){
  if(!players.length)return;
  for(const p of players){
    delete p.story;
    delete p.cum;
    delete p.fl;
    cumInit(p);
    G.players[p.id]=p; apDirty();
  }
  apDirty();
  G.mvN=(G.mvN||0)+1;
  viewMemoReset();
}
