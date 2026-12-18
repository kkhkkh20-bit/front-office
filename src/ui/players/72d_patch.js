/* Reuse the save codec. Load the spreadsheet bundle only for the optional workbook. */
const PATCH_FILE_MAX=24*1024*1024;
const PATCH_JSON_MAX=4*1024*1024;
const PATCH_IMAGE_INPUT_MAX=20*1024*1024; // owner 12-11: phone photos of any size are resized on import
function patchFileBytes(src){
  const [head,data]=src.split(',');
  const ext=/^data:image\/(png|webp);base64$/.exec(head)?.[1];
  if(!ext)throw Error('패치 이미지에는 PNG 또는 WebP가 필요합니다.');
  return {ext,bytes:Uint8Array.from(atob(data),c=>c.charCodeAt(0))};
}
const PATCH_LOGO_EDGE=256, PATCH_LOGO_SMALL=64;
const PATCH_LOGO_HINT='권장 형식은 512px 이상의 정사각형 PNG이며, 배경은 투명하게 저장해 주세요.';
// Compact PNG/WebP files already in memory still go through image
// decoding, size checks and normalization. Avoid two Blob transfers per face.
function patchArchiveImage(bytes,type){
  if(bytes instanceof Uint8Array&&bytes.length*4/3+32<=PATCH_IMAGE_MAX&&/^image\/(png|webp)$/.test(type))
    return {type,size:bytes.length,packed:bytes};
  return new Blob([bytes],{type});
}
async function patchNormalizeImage(file,logo,keep=false,pair=false,budget=PATCH_IMAGE_MAX,park=false){
  if(file.size>PATCH_IMAGE_INPUT_MAX)throw Error('이미지 원본은 20MB까지 올릴 수 있습니다.');
  if(file.type&&!/^image\/(png|webp|jpeg|gif|svg\+xml)$/.test(file.type))throw Error('그림은 PNG·JPG·WebP·SVG로 올려 주세요.');
  const packed=file.packed instanceof Uint8Array;
  const url=packed?'data:'+file.type+';base64,'+btoa(String.fromCharCode(...file.packed)):URL.createObjectURL(file);
  try{
    const im=new Image();
    im.src=url;
    await im.decode();
    let w=im.naturalWidth,h=im.naturalHeight;
    // an SVG without its own size draws at any size
    if((!w||!h)&&file.type==='image/svg+xml')w=h=512;
    if(!w||!h||w*h>24000000)throw Error('이미지 해상도가 너무 큽니다.');
    if(park){
      if(keep&&packed&&w<=1440&&h<=1080&&url.length<=budget)return url;
      // A ballpark is landscape, not a headshot. Keep its aspect ratio and
      // downsample from the original until it fits the same image allowance.
      const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
      for(const [edge,q] of [[1440,.82],[1280,.72],[1120,.68],[960,.62],[840,.59],[720,.55],[600,.53],[480,.52],[360,.49],[256,.44],[128,.42]]){
        const scale=Math.min(1,edge/w,edge*.75/h);
        canvas.width=Math.max(1,Math.round(w*scale));
        canvas.height=Math.max(1,Math.round(h*scale));
        g.imageSmoothingQuality='high';g.drawImage(im,0,0,canvas.width,canvas.height);
        const src=canvas.toDataURL('image/webp',q);
        if(/^data:image\/(webp|png);base64,/.test(src)&&src.length<=budget)return src;
      }
      throw Error('구장 전경의 크기를 줄이지 못했습니다. 다른 사진을 선택해 주세요.');
    }
    const edge=logo?Math.max(w,h):Math.min(w,h);
    const out=logo&&file.type==='image/svg+xml'?PATCH_LOGO_EDGE:Math.min(edge,logo?PATCH_LOGO_EDGE:160);
    const encode=(n,quality)=>{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=n;
      const g=canvas.getContext('2d');
      g.imageSmoothingQuality='high';
      const scale=n/edge;
      g.drawImage(im,(n-w*scale)/2,(n-h*scale)/2,w*scale,h*scale);
      let src=canvas.toDataURL('image/webp',quality);
      if(!/^data:image\/webp/.test(src))src=canvas.toDataURL('image/png');
      if(src.length>PATCH_IMAGE_MAX)src=canvas.toDataURL('image/webp',.68);
      if(logo&&src.length>PATCH_IMAGE_MAX)throw Error('이미지를 저장할 수 있도록 용량을 줄여 주세요.');
      return src;
    };
    let large;
    if(keep&&w===h&&w===out&&/^image\/(png|webp)$/.test(file.type)&&file.size*4/3+32<=PATCH_IMAGE_MAX){
      if(packed)large=url;
      else{
        const bytes=new Uint8Array(await file.arrayBuffer());
        large='data:'+file.type+';base64,'+btoa(String.fromCharCode(...bytes));
      }
    }
    large??=encode(out,logo?.88:.82);
    // A small number of high-detail photographs can consume the team's entire
    // allowance. Reduce only oversize portraits, resampling from the source.
    if(!logo&&large.length>budget){
      for(const [n,q] of [[160,.68],[136,.68],[120,.66],[100,.64],[80,.61],[64,.56]]){
        large=encode(Math.min(out,n),q);
        if(large.length<=budget)break;
      }
      if(large.length>budget)throw Error('사진 용량을 줄이지 못했습니다. 더 작은 사진을 고르거나 일부를 제외해 주세요.');
    }
    return pair?{large,small:out<=PATCH_LOGO_SMALL?large:encode(PATCH_LOGO_SMALL,.84)}:large;
  }finally{if(!packed)URL.revokeObjectURL(url);}
}
async function patchWriteFile(payload,workbook){
  if(!globalThis.fflate)await exlLoad();
  const codec=workbook?await exlLoad():null;
  if(!globalThis.fflate)throw Error('패치 압축 도구를 불러오지 못했습니다.');
  if(workbook&&!codec)throw Error('엑셀 도구를 불러오지 못했습니다.');
  const {zipSync,strToU8}=globalThis.fflate;
  const {manifest,identity,players,staff,images}=payload;
  const paths=new Map(), files=Object.create(null);
  const logoPaths=new Set(), photoPaths=new Map();
  const named=new Set();
  if(workbook&&(payload.bookFaces?.length||payload.bookParks?.length||payload.bookLogos?.length))rsVisitImages(workbook,(row,c)=>{ if(row[c])named.add(exlImageKey(row[c])); });
  const parks=(payload.bookParks||[]).filter(o=>named.has(exlImageKey(o.image)));
  const faces=(payload.bookFaces||[]).filter(o=>named.has(exlImageKey(o.image)));
  const marks=(payload.bookLogos||[]).filter(o=>named.has(exlImageKey(o.image)));
  for(const o of [identity.league,...identity.clubs,...players.map(r=>r.values),...staff.map(r=>r.values),...faces,...parks,...marks,...(workbook?.해외선수?payload.abroad||[]:[])]){
    if(!o.image)continue;
    const path=o.image;
    let src=images[path];
    let data;
    try{ data=patchFileBytes(src); }
    catch(e){
      const bytes=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0));
      src=await patchNormalizeImage(new Blob([bytes]),path.startsWith('logos/'),false,false,PATCH_IMAGE_MAX,parks.includes(o));
      data=patchFileBytes(src);
    }
    const logo=path.startsWith('logos/');
    if(!logo&&photoPaths.has(src)){o.image=photoPaths.get(src);continue;}
    let name=path+'.'+data.ext;
    if(logo&&logoPaths.has(name))name=path+'-'+o.id+'.'+data.ext;
    if(logo)logoPaths.add(name);
    else photoPaths.set(src,name);
    paths.set(name,src);
    files[name]=data.bytes;
    o.image=name;
  }
  if([...new Set(paths.values())].reduce((n,v)=>n+v.length,0)>PATCH_IMAGES_MAX)
    throw Error('패치 이미지 저장 한도('+PATCH_IMAGES_MAX/1e6+'MB)를 넘었습니다.');
  for(const [name,o] of [['identity.json',identity],['players.json',players],['staff.json',staff]])
    files[name]=strToU8(JSON.stringify(o));
  if(workbook){
    const ren=Object.create(null);
    if(identity.league.image)ren.league=identity.league.image;
    for(const r of players)if(r.values?.image&&r.key?.id!=null)ren['p'+r.key.id]=r.values.image;
    for(const a of payload.abroad||[])if(a.image)ren['p'+a.id]=a.image;
    for(const f of faces)ren[exlImageKey('staff-'+f.id)]=f.image;
    for(const park of parks)ren['park-'+park.id]=park.image;
    for(const m of marks)ren[m.ref?exlImageKey(m.ref):logoPartOf(m.part)[3]+m.id]=m.image;
    for(const c of identity.clubs)if(c.image)ren['club-'+c.id]=c.image;
    for(const r of staff)if(r.values?.image&&r.key?.id!=null)ren['staff-'+r.key.id]=r.values.image;
    files['data.xlsx']=codec.write(exlImageRename(workbook,ren));
  }
  manifest.contents=['manifest.json',...Object.keys(files)];
  files['manifest.json']=strToU8(JSON.stringify(manifest));
  const bytes=zipSync(files,{level:3});
  if(bytes.length>PATCH_FILE_MAX)throw Error('패치 파일은 24MB까지 저장할 수 있습니다.');
  return bytes;
}
async function patchReadFile(file,onRead){
  if(!/\.fopatch$/i.test(file.name)||file.size>PATCH_FILE_MAX)throw Error('24MB 이하의 .fopatch 파일을 골라 주세요.');
  if(!globalThis.fflate)await exlLoad();
  if(!globalThis.fflate)throw Error('패치 압축 도구를 불러오지 못했습니다.');
  const {unzipSync}=globalThis.fflate;
  let sum=0,count=0;
  const files=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:({name,originalSize})=>{
    if(++count>4000)throw Error('패치 파일 항목이 너무 많습니다.');
    const json=/^(manifest|identity|players|staff)\.json$/.test(name);
    const image=/^(logos|photos)\/[\p{L}\p{N}_-]{1,80}\.(png|webp)$/u.test(name);
    if(!json&&!image)return false;
    if(originalSize>(json?PATCH_JSON_MAX:PATCH_IMAGE_INPUT_MAX)||(sum+=originalSize)>PATCH_FILE_MAX)
      throw Error('패치 내부 파일 용량을 넘었습니다.');
    return true;
  }});
  const read=name=>{
    const bytes=files[name];
    if(!bytes||bytes.length>PATCH_JSON_MAX)throw Error(name+' 파일을 확인해 주세요.');
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  };
  const p={manifest:read('manifest.json'),identity:read('identity.json'),players:read('players.json'),staff:read('staff.json'),images:{}};
  patchValidate(p);
  const clubImages=new Set(p.identity.clubs.map(c=>c?.image));
  p.imageSmalls={};
  let size=0;
  const references=new Set([p.identity.league,...p.identity.clubs,...p.players.map(r=>r.values),...p.staff.map(r=>r.values)].map(o=>o?.image).filter(s=>typeof s==='string'));
  const seen=new Set(),smallSeen=new Set(); let index=0;
  const progress=()=>{
    if(onRead&&onRead(index,references.size)===false)throw Error('파일 확인을 취소했습니다.');
  };
  for(const name of references){
    // A cancelled file must not keep decoding the rest of the league in the background.
    if(index%25===0)progress();
    index++;
    const bytes=Object.hasOwn(files,name)&&files[name];
    const ext=/\.(png|webp)$/.exec(name)?.[1];
    if(!bytes||!ext||!name.includes('/'))continue;
    try{
      const club=clubImages.has(name);
      const img=await patchNormalizeImage(patchArchiveImage(bytes,'image/'+ext),name.startsWith('logos/'),true,club);
      const src=club?img.large:img;
      if(!seen.has(src)){ seen.add(src); size+=src.length; }
      if(club&&img.small!==src){
        if(!smallSeen.has(img.small)){ smallSeen.add(img.small); size+=img.small.length; }
        p.imageSmalls[name]=img.small;
      }
      if(size>PATCH_IMAGES_MAX)throw Error('패치 이미지 저장 한도('+PATCH_IMAGES_MAX/1e6+'MB)를 넘었습니다.');
      p.images[name]=src;
    }catch(e){
      if(size>PATCH_IMAGES_MAX)throw e;
      (p.imageErrors??=[]).push(name+' · '+e.message);
    }
  }
  if(index)progress();
  return p;
}
const patchInput=(key,label,val='',type='text')=>'<label>'+label+'<input type="'+type+'" data-patch-field="'+key+'" value="'+esc(val)+'"></label>';
function patchPreviewView(p){
  if(!p)return '';
  const logo=(src)=>src?'<img width="30" height="30" alt="" src="'+esc(src)+'">':'';
  const issue=[...p.errors];
  return '<div class="exl-preview" style="overflow-wrap:anywhere"><h3>적용 미리보기</h3>'+
    '<p>'+logo(p.league.image)+esc(p.league.name||p.title||'리그')+'</p>'+
    '<p>선수 일치 '+p.players+'명 · 미일치 '+p.unmatchedPlayers+'명 / 스태프 일치 '+p.staff+'명 · 미일치 '+p.unmatchedStaff+'명</p>'+
    '<p>능력치 변경 '+p.ratings+'명 · 난이도로 제한 '+p.blocked+'명 · 오류 '+issue.length+'건</p>'+
    (typeof rbView==='function'?rbView(p.bal,p.bal0,{base:UI.title?'기본 리그':'지금 리그',patch:!!UI.title}):'')+
    '<button class="btn primary" data-a="patchApplyUI">패치 적용</button>'+
    '<details><summary>구단 이름과 로고</summary><ul>'+p.clubs.map(t=>'<li>'+ (logo(t.image)||'<span class="pill" style="background:'+t.colors[0]+';color:white">'+esc(t.short||'')+'</span>')+' '+esc(t.name)+'</li>').join('')+'</ul></details>'+
    (issue.length?'<details><summary>오류 및 건너뛴 항목</summary><ul>'+issue.map(e=>'<li>'+esc(e)+'</li>').join('')+'</ul></details>':'')+'</div>';
}
function patchFileInput(){
  return '<label class="exl-file">패치 파일 불러오기 <input type="file" style="max-width:100%" data-patch-file accept=".fopatch" aria-label="패치 파일 불러오기"></label>';
}
function patchEditorView(S){
  const tabs='<div class="seg itabs hub-tabs" role="group" aria-label="파일 받기"><button class="'+(['lib','hub'].includes(S.hubTab)?'':'on')+'" data-a="edrHubTab" data-v="file">파일</button><button class="'+(S.hubTab==='lib'?'on':'')+'" data-a="edrHubTab" data-v="lib">내 로스터</button><button class="'+(S.hubTab==='hub'?'on':'')+'" data-a="edrHubTab" data-v="hub">로스터 공유소</button></div>';
  if(S.hubTab==='lib')return tabs+rslView(S);
  if(S.hubTab==='hub'&&typeof hubView==='function')return tabs+hubView();
  return tabs+patchFileInput()+patchPreviewView(S.patchPreview)+(edrWhy()?'':[
    '<div class="edr-grid2">',
    patchInput('title','패치 제목',S.patchTitle??'프런트야구 패치'),patchInput('author','제작자',S.patchAuthor??''),'</div>',
    '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:8px 0">','<label class="chk" style="position:static;width:auto;margin:0"><input type="checkbox" data-patch-workbook'+(S.patchWorkbook?' checked':'')+'> 엑셀 사본 포함</label>',
    '<button class="btn" data-a="patchSaveUI">패치 파일로 저장</button><button class="btn" data-a="edrHubPub">공유소에 올리기</button></div>',
    '<p class="small muted">패치에는 에디터에서 바꾼 선수·스태프 값, 구단·리그 정보, 선수 사진과 구단 로고가 담깁니다.</p>'+exlImageNote()
  ].join(''));
}
function patchClubView(S){
  const t=G.teams[S.tid]||G.teams[0], I=t.patchIdentity||{}, P=tpal(t);
  const fields=[['disp','구단명',tfull(t)],['abbr','약칭',tnick(t)],['displayCity','표시 연고지',I.displayCity||t.city],
    ['stad','구장명',stadName(t.id)],['c1','주색',P[0],'color'],['c2','보조색',P[1],'color'],
    ['homeColor','홈 유니폼',I.homeColor||'#f2f4f6','color'],['awayColor','원정 유니폼',I.awayColor||P[0],'color']];
  return edrSel('patchClub',t.id,G.teams.map(c=>[c.id,tfull(c)]))+
    '<div class="row">'+badge(t.id,48)+'<b>'+esc(tfull(t))+'</b></div><div class="edr-grid2">'+
    fields.map(f=>patchInput(...f)).join('')+capTextInput('data-patch-field="capText"',t)+'</div>'+capTextHint()+'<button class="btn primary" data-a="patchClubSave">구단 정보 적용</button>'+
    patchImageField('club:'+t.id,'구단 로고')+

    '<h3 class="edr-h">리그</h3>'+patchInput('league','리그 이름',G.patchLeagueName||'')+
    '<button class="btn" data-a="patchLeagueSave">리그 이름 적용</button>'+patchImageField('league','리그 로고');
}
/* save-size note (owner 12-11): uploaded pictures live in the save; warn once they add up */
function exlImageNote(){
  if(!G)return '';
  const n=patchImagesSize()+Object.values(G.cimg||{}).reduce((a,s)=>a+(typeof s==='string'?s.length:0),0);
  return n>=PATCH_IMAGES_WARN?'<p class="small bad">올린 사진·로고가 저장 파일에서 '+(n/1e6).toFixed(1)+'MB를 차지합니다. 더 많아지면 저장과 불러오기가 느려질 수 있어요.</p>':'';
}
function patchImageField(key,label){
  const img=patchImage(key)||(key.startsWith('club:')?G.teams[+key.slice(5)]?.logo?.img:'');
  return '<div class="row">'+(img?'<img src="'+esc(img)+'" width="40" height="40" alt="">':'')+
    '<label class="btn">'+label+(img?' 바꾸기':' 올리기')+'<input type="file" hidden data-patch-image="'+esc(key)+'" accept="'+
    (key.startsWith('staff:')?'image/*':'image/png,image/jpeg,image/webp,image/svg+xml')+'"></label>'+
    (img?'<button class="btn" data-a="patchImageRemove" data-v="'+esc(key)+'">이미지 지우기</button>':'')+'</div>'+
    (key.startsWith('club:')?'<p style="font-size:var(--ui-caption)">'+PATCH_LOGO_HINT+'</p>':'');
}
function patchStaffAbilities(row){
  const fields={...PATCH_STAFF[row.kind],...(row.kind==='coach'?CAB:{})};
  return Object.entries(fields).map(([k,label])=>{
    if(row.kind==='scout'){
      if(k==='skill')label+=' (1~5)';
      if(PATCH_SCOUT_DETAIL.includes(k))label+=' (-20~20)';
    }
    return patchInput('ability-'+k,label,patchStaffValue(row,k)??'','number');
  }).join('');
}
function patchScoutRatings(row){
  if(row.kind!=='scout')return '';
  const rating=k=>staffOfficeV(row.p,'scout',k);
  return '<p class="small muted">현재 평가력 · 투수 '+rating('pitch')+' · 타자 '+rating('bat')+' · 잠재력 '+rating('potential')+'<br>등급과 전문 분야에 보정값을 더해 계산합니다. 최대 90입니다.</p>';
}
function patchStaffView(S){
  const t=G.teams[S.tid]||G.teams[0], rows=patchStaffRows().filter(row=>row.club===t.id);
  const row=rows.find(r=>r.p.id===S.patchStaffId)||rows[0];
  return edrSel('patchClub',t.id,G.teams.map(c=>[c.id,tfull(c)]))+
    (!row?'<p>편집할 스태프가 없습니다.</p>':edrSel('patchStaff',row.p.id,rows.map(r=>[r.p.id,r.role+' · '+r.p.name]))+
    '<div class="row">'+avImg(row.p,false)+esc(row.p.name)+'</div>'+
    '<div class="edr-grid2">'+patchInput('name','이름',row.p.name)+patchInput('face','얼굴 번호 (0~39)',row.p.patchFace??'','number')+
    patchStaffAbilities(row)+'</div>'+patchScoutRatings(row)+
    '<button class="btn primary" data-a="patchStaffSave" data-v="'+esc(row.p.id)+'">스태프 적용</button>'+
    patchImageField(patchPhotoPath(row.p.id),'스태프 사진'));
}
function patchFields(){
  const fields=document.querySelectorAll('#sheet [data-patch-field]');
  return Object.fromEntries([...fields].filter(el=>el.value!==el.defaultValue).map(el=>[el.dataset.patchField,el.value]));
}
function patchStatus(msg,bad=false){
  if(UI.title){ UI.patchMsg=msg; render(); }
  else { const S=edrSt(); S.msg=msg; S.bad=bad; edrRedraw(); }
}
function patchTitleView(){
  const p=UI.patchPreview;
  return '<div class="gut"><div class="wrap" style="max-width:760px"><button class="lnk tsback" data-a="patchBack">← 시작 방식</button>'+
    '<h2 class="ts-h">패치로 새 게임</h2>'+
    (p?'':'<div class="card" style="margin:8px 0 12px;padding:10px 12px"><b>패치 파일(.fopatch)이 있으면 여기서 불러와 그 세계로 시작합니다.</b>'+
    '<ol class="small" style="margin:6px 0 0 18px;padding:0;line-height:1.7"><li>파일이 없다면 먼저 일반 새 게임을 쉬움·보통으로 시작하세요.</li><li>설정의 <b>에디터</b>에서 선수·구단·리그를 고칩니다. <b>엑셀</b> 탭에서 선수 목록을 받아 한꺼번에 고쳐 올릴 수 있습니다.</li><li>에디터의 <b>패치 파일</b>에서 <b>패치 파일로 저장</b>을 누르면 .fopatch 파일이 생깁니다.</li><li>이 화면에서 그 파일을 고르면 미리보기를 보고 시작합니다. 다른 사람이 만든 파일도 똑같이 쓸 수 있습니다.</li></ol></div>')+
    patchFileInput()+(p?'':'<p><button class="lnk" data-a="hubOpenTitle">로스터 공유소에서 받기</button></p>')+
    '<div class="sdiff-row">'+[['soft','쉬움'],['norm','보통'],['hard','어려움']].map(([k,l])=>
      '<button class="btn'+((UI.diff||'norm')===k?' primary':'')+'" data-a="patchDiff" data-v="'+k+'">'+l+'</button>').join('')+'</div>'+
    (UI.patchMsg?'<p class="small" role="status">'+esc(UI.patchMsg)+'</p>':'')+patchPreviewView(p)+'</div></div>';
}
function patchTitlePreview(){
  if(!UI.patchPayload||!UI.world||UI.sstep!=='fopatch')return;
  const base=G;
  try{
    G=structuredClone(UI.world);
    delete G.realSw;
    delete G.previewTake;
    delete G.win;
    if(UI.diff==='hard')(G.cfg??={}).hard=true;
    if(UI.patchPayload.staff.length)patchStartingStaff();
    const sameVersion=String(UI.patchPayload.manifest.gameVersion)===String(GAME_VER);
    const p=patchPreview(UI.patchPayload,COSM_F,{starting:true,sameVersion});
    p.title=UI.patchPayload.manifest.title;
    p.errors.push(...UI.patchPayload.imageErrors||[]);
    if(!sameVersion)p.errors.unshift('제작 버전이 다릅니다. 일치하지 않는 선수나 스태프가 있을 수 있습니다.');
    UI.patchPreview=p;
    UI.patchMsg='';
  }catch(e){UI.patchMsg=e.message;}
  finally{G=base;}
}
Object.assign(A,{
  patchBack(){
    if(UI.patchStart){UI.world=UI.patchStart.original;UI.worldJ=UI.patchStart.originalJ;}
    UI.patchStart=UI.patchPreview=UI.patchPayload=null;
    UI.patchRequest=null;
    UI.patchMsg='';
    UI.diff=null;
    A.tsGo('mode'); /* owner 12-10: patch start lives under 새 게임 */
  },
  patchDiff(v){ UI.diff=v; patchTitlePreview(); render(); },
  patchApplyUI(){
    if(UI.title){
      const p=UI.patchPreview;
      if(!p)return;
      const base=G;
      try{
        G=p.base;
        const r=patchApply(p);
        if(r.err){patchStatus(r.err,true);return;}
        markEdited('patch',G); terrHomeSet(G); /* 12-17 연고 권역 */ edSealSet(G); /* owner 12-13 -> 12-16: a .fopatch start joins the ladder/Front Cup only by the deck rules; editing after this seal still blocks (22d_edited) */
        UI.patchStart={original:UI.world,originalJ:UI.worldJ};
        UI.world=G;
        UI.worldJ=true;
        UI.patchPreview=UI.patchPayload=null;
        UI.smode='take';
        UI.weakS=UI.shuffleS=false;
        UI.sstep='team';
      }finally{G=base;}
      render();
      return;
    }
    const S=edrSt(), p=S.patchPreview;
    if(!p)return;
    const r=patchApply(p);
    if(!r.err){
      S.patchPreview=null;
      if(G.user!=null)setTeamVars(team(G.user));
    }
    edrSay(r,'패치를 적용했습니다.');
  },
  async patchSaveUI(){
    if(edrWhy())return;
    const S=edrSt(), base=G;
    try{
      const payload=patchPayload(edrQ('[data-patch-field="title"]').value,edrQ('[data-patch-field="author"]').value,GAME_VER);
      const workbook=edrQ('[data-patch-workbook]').checked?rsPatchBook(payload.manifest.title,payload.manifest.author):null;
      const bytes=await patchWriteFile(payload,workbook);
      if(G===base&&UI.edr===S)exlDownload(bytes,'프런트야구.fopatch','application/zip');
    }catch(e){if(G===base&&UI.edr===S)patchStatus(e.message,true);}
  },
  patchClubSave(){
    if(edrWhy())return;
    const S=edrSt();
    const err=patchClubEdit(S.tid??0,patchFields());
    if(!err&&G.user!=null)setTeamVars(team(G.user));
    edrSay({err,n:err?0:1},'구단 정보를 적용했습니다.');
  },
  patchLeagueSave(){
    if(edrWhy())return;
    const err=patchLeagueName(edrQ('[data-patch-field="league"]').value);
    edrSay({err,n:err?0:1},'리그 이름을 적용했습니다.');
  },
  patchStaffSave(v){
    if(edrWhy())return;
    const fields=patchFields(), data={abilities:{}};
    if(Object.hasOwn(fields,'name'))data.name=fields.name;
    if(Object.hasOwn(fields,'face'))data.face=fields.face===''?null:+fields.face;
    for(const [k,value] of Object.entries(fields))if(k.startsWith('ability-'))data.abilities[k.slice(8)]=value;
    edrSay(patchStaffEditUndo(patchStaffRows().find(r=>String(r.p.id)===String(v)),data),'스태프 정보를 적용했습니다.');
  },
  patchImageRemove(key){
    if(edrWhy())return;
    const err=patchImageSet(key,null);
    if(!err){if(key.startsWith('club:'))setTeamLogo(+key.slice(5),{img:null});edrCommit('cosm','패치 이미지 삭제',false);}
    edrSay({err,n:err?0:1},'이미지를 지웠습니다.');
  }
});
if(typeof document!=='undefined')document.addEventListener('input',e=>{
  const S=UI.edr, el=e.target;
  if(S?.v!=='patch'||!el.dataset)return;
  if(el.dataset.patchField==='title')S.patchTitle=el.value;
  if(el.dataset.patchField==='author')S.patchAuthor=el.value;
  if(el.hasAttribute('data-patch-workbook'))S.patchWorkbook=el.checked;
});
/* open a .fopatch for the patch preview: title screen 'fopatch' step or the editor's 파일 받기 tab (file input and roster hub) */
async function patchOpenFile(file){
    const S=UI.edr, title=UI.title, base=G, token={};
    const current=()=>UI.patchRequest===token&&(title?UI.title&&UI.sstep==='fopatch':!UI.title&&G===base&&UI.edr===S&&S?.v==='patch');
    UI.patchRequest=token;
    if(title){UI.patchPreview=UI.patchPayload=null;}else S.patchPreview=null;
    patchStatus('패치 파일을 확인하고 있습니다.');
    try{
      const data=await patchReadFile(file);
      if(!current())return;
      if(data.manifest.roster===true){
        if(title){ UI.patchPayload=null; UI.patchMsg=''; A.rsOpen(); await rsAddFile(file,data); }
        else{ S.hubTab='lib'; await rslRead(S,file,'',data); }
        return;
      }
      if(title){
        UI.patchPayload=data;
        UI.patchMsg='기본 리그를 만드는 중입니다.';
        ensureWorld();
        patchTitlePreview();
        render();
      }else{
        const sameVersion=String(data.manifest.gameVersion)===String(GAME_VER);
        const p=patchPreview(data,COSM_F,{sameVersion});
        if(!sameVersion)p.errors.unshift('제작 버전이 다릅니다. 일치하지 않는 선수나 스태프가 있을 수 있습니다.');
        p.title=data.manifest.title;
        p.errors.push(...data.imageErrors||[]);
        S.patchPreview=p;
        patchStatus('');
      }
    }catch(err){if(current())patchStatus(err.message,true);}
}
if(typeof document!=='undefined')document.addEventListener('change',async e=>{
  const el=e.target,S=UI.edr;
  if(S&&el.dataset.edr==='patchClub'){S.tid=+el.value;S.patchStaffId=null;edrRedraw();return;}
  if(S&&el.dataset.edr==='patchStaff'){S.patchStaffId=el.value;edrRedraw();return;}
  const file=el.files?.[0];
  if(!file)return;
  if(el.matches('[data-patch-file]')){
    await patchOpenFile(file);
  }else if(S&&el.dataset.patchImage&&!edrWhy()){
    const key=el.dataset.patchImage, base=G, club=key.startsWith('club:'), staff=key.startsWith('staff:');
    const put=src=>{
      if(UI.edr!==S||G!==base||edrWhy())return;
      const row=staff&&patchStaffRows().find(r=>patchPhotoPath(r.p.id)===key);
      const err=club?patchImageSet(key,src.large,src.small):patchImageSet(key,src);
      if(!err){
        if(row)patchRecord('staff',row.key,{photo:true});
        edrCommit('cosm','패치 이미지 변경',false);
      }
      edrSay({err,n:err?0:1},'이미지를 적용했습니다.');
    };
    try{ el.value=''; }catch(x){}
    /* club and league logos go through the shared crop + logo touch-up step (logoCrop, 71b_photo_edit.js) */
    if(!staff){ logoCrop(file,{pair:club,title:club?(tfull(G.teams[+key.slice(5)])||'구단')+' 로고 자르기':'리그 로고 자르기',done:put}); return; }
    try{ put(await patchNormalizeImage(file,false,false,false)); }
    catch(err){if(UI.edr===S&&G===base)patchStatus(err.message,true);}
  }
});
