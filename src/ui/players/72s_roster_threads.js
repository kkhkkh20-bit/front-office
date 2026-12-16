/* Public posts, independent copies and discussion. The board owns the text and
   attribution. Save slots never contain accounts, comments or pending drafts. */
function hubById(s,id){
  return s.talk?.item?.id===id?s.talk.item:(s.mine||[]).concat(s.items||[]).find(x=>x.id===id);
}
function hubSource(rec){
  const key=/^hub-(r[0-9a-f]{12})(?:-r[0-9a-f]{12})?$/.exec(rec.id);
  const id=key?.[1]||rec.hubParent?.id;
  if(!/^r[0-9a-f]{12}$/.test(id))return null;
  const ref=hubById(UI.hub||{},id)||rec.hubParent||rec;
  return {id,title:ref.title||'공유 로스터',author:ref.author||'',tag:ref.tag||''};
}
function hubPostTitle(it){
  if(it.state&&it.state!=='shown')return `<b class="hub-t">${esc(it.title)}</b>`;
  return `<button class="hub-t hub-post-title" data-a="hubPost" data-v="${esc(it.id)}">${esc(it.title)}</button>
    <button class="hub-talk-link" data-a="hubTalk" data-v="${esc(it.id)}" aria-label="${esc(it.title)} 댓글 ${it.comments|0}개">댓글 ${it.comments|0}</button>
    ${it.derived?'<span class="hub-saved">수정본</span>':''}`;
}
function hubCount(value,max){
  const n=[...value].length;
  return `<span data-hub-count="${max}"${n>max?' class="bad"':''}>${n.toLocaleString('ko-KR')} / ${max.toLocaleString('ko-KR')}자</span>`;
}
function hubAccount(){
  try{ return ulNet().signedIn()?ulNet().player()?.id||'member':''; }catch(e){ return ''; }
}
function hubScrollStart(){
  const el=document.querySelector('.hub');
  if(!el)return;
  const panel=el.closest('.hub-panel,.ui-scroll');
  if(panel)panel.scrollTop=0;
  if(el.getBoundingClientRect().top<0)el.scrollIntoView({block:'start'});
}
function hubTalkFocus(sel,block='nearest'){
  const node=document.querySelector(sel);
  if(!node)return;
  node.focus({preventScroll:true});
  node.scrollIntoView({block});
}
function hubThreadHere(s,t){
  return UI.hub===s&&s.talk===t&&s.view==='thread'&&(UI.title?UI.rs?.tab==='hub'&&UI.sstep==='roster':UI.edr?.hubTab==='hub');
}
function hubTalkDraw(s,t,focus){
  if(!hubThreadHere(s,t))return;
  const active=document.activeElement;
  const field=active?.dataset?.hubWrite;
  const selection=field&&[active.selectionStart,active.selectionEnd];
  const panel=document.querySelector('.hub-panel');
  const y=panel?.scrollTop;
  hubDraw();
  if(y!=null&&document.querySelector('.hub-panel'))document.querySelector('.hub-panel').scrollTop=y;
  if(focus)hubTalkFocus(focus);
  else if(selection){
    const edit=document.querySelector(`[data-hub-write="${field}"]`);
    if(edit){ edit.focus({preventScroll:true}); edit.setSelectionRange(...selection); }
  }
}
function hubRelated(ref){
  return `<button class="lnk hub-related" data-a="hubPost" data-v="${esc(ref.id)}">${esc(ref.title)} <span>· ${esc(ref.author)}</span></button>`;
}
function hubWriteField(key,title,value,limit,hint,send,btn,disabled){
  return `<div class="hub-compose">
    <label>${title}<textarea data-hub-write="${key}" rows="${limit>500?6:2}" placeholder="${esc(hint)}"${disabled}>${esc(value)}</textarea></label>
    <div class="hub-compose-bar">${hubCount(value,limit)}
      ${key==='reply'?'':`<button class="btn" data-a="hubStopEdit"${disabled}>취소</button>`}
      <button class="btn${key==='reply'?'':' primary'}" data-a="${send}"${disabled}>${btn}</button></div>
  </div>`;
}
function hubCommentView(t,c,lock){
  const id=esc(c.id), editing=t.edit?.id===c.id;
  const hideActions=!!t.edit;
  return `<li class="hub-comment" data-hub-row="${id}" tabindex="-1">
    <div class="hub-by"><b>${esc(c.author)}</b>${c.byAuthor?'<span class="hub-tag">글쓴이</span>':''}
      <span>${hubDay(c.created)}${c.edited?' · 수정됨':''}</span>
      ${hideActions?'':`<span class="hub-inline">
        ${c.mine?`<button class="lnk" data-a="hubEditText" data-v="${id}"${lock}>수정</button>
          <button class="lnk" data-a="hubDelText" data-v="${id}"${lock}>${t.del===c.id?'정말 삭제':'삭제'}</button>`:
          `<button class="lnk" data-a="hubFlagText" data-v="${id}" aria-expanded="${t.flag===c.id}"${lock}>신고</button>`}
      </span>`}
    </div>
    ${editing?hubWriteField('edit','댓글 수정',t.edit.value,500,'수정할 내용','hubSaveText','저장',lock):`<p class="hub-prose">${esc(c.body)}</p>`}
    ${t.flag===c.id?`<div class="hub-rep" role="group" aria-label="댓글 신고 이유">
      ${[['offensive','불쾌한 내용'],['spam','광고·도배'],['other','기타']].map(([k,l])=>`<button class="btn" data-a="hubSendFlag" data-v="${k}"${lock}>${l}</button>`).join('')}
      <button class="btn" data-a="hubFlagText" data-v=""${lock}>취소</button></div>`:''}
  </li>`;
}
function hubThreadView(s,t){
  const p=t.item, title=UI.title, work=title&&UI.rs?.hubUse;
  const lock=t.busy||work||s.getting||t.loading?' disabled':'';
  const notice=`<div class="hub-thread-bar">
    <button class="btn" data-a="hubBackList"${t.busy?' disabled':''}>← 목록</button>
    ${t.history.length?`<button class="lnk" data-a="hubBackPost"${t.busy?' disabled':''}>이전 글</button>`:''}
    ${work?`<span role="status" data-rs-progress>${esc(hubBusyText(s,t.id))}</span><button class="lnk" data-a="hubCancel">취소</button>`:
      p?`<button class="lnk" data-a="hubLink" data-v="${esc(t.id)}">링크 복사</button>`:''}
  </div>
  ${s.msg&&!work?`<p class="hub-msg${s.bad?' bad':''}" tabindex="-1" role="status">${esc(s.msg)}</p>`:''}`;
  if(!p)return `<section class="hub-thread">${notice}${t.loading?'<p role="status">글을 불러오는 중입니다.</p>':'<button class="btn" data-a="hubRefreshText">다시 불러오기</button>'}</section>`;
  const writing=t.edit?' disabled':lock;
  const id=esc(p.id), saved=UI.rs?.lib?.some(r=>r.id===hubLocalKey(p));
  const info=[hubTag(p.tag),p.season?p.season+'시즌':'','구단 '+p.clubs+'개','선수 '+p.players+'명','사진 '+p.photos+'장','받기 '+p.downloads+'회',hubMB(p.bytes)].filter(Boolean).join(' · ');
  const author=hubAccount()?hubNick():'';
  const report=s.rep===p.id?`<div class="hub-rep" role="group" aria-label="게시글 신고 이유">${HUB_REASONS.map(([k,l])=>`<button class="btn" data-a="hubReport" data-v="${id}:${k}">${l}</button>`).join('')}<button class="btn" data-a="hubRepAsk" data-v="">취소</button></div>`:'';
  return `<section class="hub-thread" aria-label="로스터 게시글">
    ${notice}
    <article class="hub-article">
      <div class="hub-post-head">
        <span class="hub-cv">${hubCover(p)}</span>
        <div><h3 tabindex="-1">${esc(p.title)}</h3><p class="hub-by">${esc(p.author)} · ${hubDay(p.created)}${p.edited?' · 수정됨':''}${p.updated?' · 파일 교체 '+hubDay(p.updated):''}</p></div>
        <div class="hub-thread-acts">
          <button class="btn primary" data-a="${title?'hubPlay':'hubGet'}" data-v="${id}"${lock}>${title?saved?'시작하기':'받고 시작':'적용 전 확인'}</button>
          ${title?`<button class="btn" data-a="hubFile" data-v="${id}"${lock}>다운로드</button>`:''}
          ${title?`<button class="btn" data-a="hubRemix" data-v="${id}"${lock}>사본 수정</button>`:''}
        </div>
      </div>
      <div class="hub-by">${esc(info)} ${hubBalBadge(p)}</div>
      ${p.derived?`<div class="hub-lineage">원본 · ${p.parent?hubRelated(p.parent):'현재 볼 수 없는 글입니다.'}</div>`:''}
      ${t.edit?.id==='post'?hubWriteField('edit','본문 수정',t.edit.value,3000,'로스터 소개','hubSaveText','본문 저장',lock):
        `<p class="hub-prose">${esc(p.body||'작성자가 남긴 소개가 없습니다.')}</p>`}
      <div class="hub-by">
        ${title?`<button class="lnk" data-a="hubGet" data-v="${id}"${lock}>선수단 미리보기</button>`:''}
        <button class="lnk" data-a="hubCopy" data-v="${id}">코드 복사</button>
        ${p.mine?`<button class="lnk" data-a="hubEditText" data-v="post"${writing}>본문 수정</button>`:
          `<button class="lnk" data-a="hubRepAsk" data-v="${s.rep?'':id}"${lock}>게시글 신고</button>`}
      </div>${report}
      ${p.mine&&title?`<div class="row"><button class="btn small" data-a="hubReplace"${t.replace?' disabled':writing}>파일 교체</button>
        <button class="lnk" data-a="hubDel" data-v="${id}"${t.replace?' disabled':writing}>${s.delAsk===p.id?'정말 삭제':'글 삭제'}</button></div>${hubReplaceView(t)}`:''}
      ${p.copies?.length?`<div class="hub-lineage">이 글에서 만든 수정본${p.copies.map(hubRelated).join('')}</div>`:''}
    </article>
    <section class="hub-discussion" aria-label="댓글">
      <div class="hub-thread-bar"><h4 tabindex="-1">댓글 ${p.comments|0}</h4>
        <button class="lnk" data-a="hubRefreshText"${writing}>새로고침</button></div>
      ${hubWriteField('reply',author?esc(author)+' 님으로 작성':'공개 댓글',t.draft,500,'오류 제보나 수정 의견을 남겨 주세요.','hubAddText',author?'댓글 등록':'닉네임 확인',writing)}
      ${t.comments.length?`<ol>${t.comments.map(c=>hubCommentView(t,c,lock)).join('')}</ol>`:'<p class="hub-empty">첫 댓글을 남겨 보세요.</p>'}
      ${t.before?`<button class="btn hub-more" data-a="hubMoreText"${lock}>이전 댓글 더 보기</button>`:''}
    </section>
  </section>`;
}

function hubKeepDraft(s){
  const t=s.talk;
  if(!t||!t.draft)return;
  const drafts=s.drafts??=new Map();
  drafts.set(hubAccount()+'/'+t.id,t.draft);
  if(drafts.size>10)drafts.delete(drafts.keys().next().value);
}

// Prepare an isolated, validated preview before uploading anything.
function hubReplaceView(t){
  const x=t.replace;
  if(!x)return '';
  const choices=(UI.rs.lib||[]).map(r=>`<option value="${esc(r.id)}">${esc(r.title||r.name)} ${esc(r.ver||'')} · ${esc(r.y)}시즌</option>`).join('');
  return `<div class="hub-replace" role="group" aria-label="로스터 파일 교체">
    <b>로스터 파일 교체</b>
    <p>글 주소와 본문, 댓글, 다운로드 수는 유지됩니다. 이미 받은 파일과 진행 중인 게임은 그대로 남습니다.</p>
    ${x.pack?`<p>${esc(x.name)} · ${x.year}시즌 · ${x.pack.clubs}구단 · 선수 ${x.pack.players}명 · ${hubMB(x.pack.bytes.length)}</p>
      <label><input type="checkbox" data-hub-rights${x.ack?' checked':''}${t.busy?' disabled':''}> 사진 등 포함한 자료를 공개할 권한이 있습니다.</label>
      <button class="btn primary" data-a="hubReplaceCommit"${t.busy?' disabled':''}>이 파일로 교체</button>`:t.busy?'':`
      ${choices?`<select data-hub-local aria-label="내 로스터에서 선택"><option value="">내 로스터에서 선택</option>${choices}</select>`:''}
      <label class="btn rs-add">기기에서 파일 선택<input type="file" data-hub-replacement accept=".fopatch,.zip,.xlsx"></label>`}
    <button class="btn" data-a="hubReplaceCancel"${t.busy?' disabled':''}>취소</button>
    <span role="status" class="${x.error?'bad':'muted'}">${esc(x.msg||'')}</span></div>`;
}
async function hubReplacement(file,local){
  const s=UI.hub,t=s?.talk,x=t?.replace;
  if(!x||t.busy||!t.item?.mine||!UI.title||!hubThreadHere(s,t))return;
  const here=()=>hubThreadHere(s,t)&&t.replace===x;
  t.busy=true; x.error=false; x.msg='새 명단을 검사하고 있습니다.'; hubTalkDraw(s,t);
  try{
    if(local){
      const r=await rsLibGet(local);
      if(!r)throw Error('선택한 파일을 찾지 못했습니다.');
      if(r.hubParent?.id&&r.hubParent.id!==t.id)throw Error('다른 원본의 사본은 수정본으로 올려 주세요.');
      file=new File([r.bytes],r.name);
    }
    const data=await rsReadFile(file);
    if(!here())return;
    if(data.imageErrors?.length||data.patch?.imageErrors?.length)throw Error('사진 파일을 확인한 뒤 다시 시도해 주세요.');
    if(!data.patch&&!(data.sheets?.선수?.length>1&&data.sheets?.구단?.length>1))throw Error('선수와 구단 정보가 있는 로스터 파일을 선택하세요.');
    const year=rsSettings(data.sheets||{}).y, start=Date.now();
    rsWorld(year);
    while(RS_WORLDS[year]?.busy&&here()&&Date.now()-start<120000)await new Promise(done=>setTimeout(done,120));
    if(!here())return;
    const w=RS_WORLDS[year];
    if(!w?.j)throw Error('시즌 준비에 실패했습니다. 다시 시도해 주세요.');
    const preview=rsApplyData(data,w);
    if(!preview?.j||preview.errors?.length)throw Error(preview?.errors?.[0]||'파일을 확인해 주세요.');
    const p=t.item;
    x.pack=await hubPack({source:preview,title:p.title,nick:p.author,cover:'none',include:true,desc:preview.desc},preview);
    x.name=file.name; x.year=year; x.msg='확인 후 교체하면 기존 첨부 파일로 되돌릴 수 없습니다.';
  }catch(e){ x.error=true; x.msg=e.message||'파일을 확인해 주세요.'; }
  finally{ t.busy=false; if(here())hubTalkDraw(s,t); }
}
Object.assign(A,{
  hubReplace(){
    const s=hubSt(),t=s.talk;
    if(!UI.title||!t?.item?.mine||t.busy||t.loading)return;
    t.replace={revision:t.item.revision||''}; hubTalkDraw(s,t);
  },
  hubReplaceCancel(){ const s=hubSt(),t=s.talk; if(t&&!t.busy){t.replace=null;hubTalkDraw(s,t);} },
  async hubReplaceCommit(){
    const s=hubSt(),t=s.talk,x=t?.replace,p=t?.item;
    if(!x?.pack||!p?.mine||t.busy||!hubThreadHere(s,t))return;
    if(!x.ack){x.error=true;x.msg='공개 권한을 확인해 주세요.';hubTalkDraw(s,t);return;}
    const {bytes,players,clubs,bal}=x.pack;
    const fd=new FormData();
    fd.set('meta',JSON.stringify({revision:x.revision,title:p.title,tag:p.tag,season:x.year,players,clubs,ver:String(GAME_VER),bal:bal?{a:bal.avg,s:bal.stars,d:bal.spread}:null}));
    fd.set('file',new Blob([bytes],{type:'application/zip'}),'roster.fopatch');
    t.busy=true;x.error=false;x.msg='파일 교체 중…';hubTalkDraw(s,t);
    const r=await hubReq('PUT','/rosters/'+p.id+'/file',{body:fd,auth:true});
    t.busy=false;
    if(!hubThreadHere(s,t))return;
    if(!r.ok){x.error=true;x.msg=r.status===409?'파일이 이미 바뀌었습니다. 글을 다시 열어 주세요.':hubErr(r,'파일을 교체하지');hubTalkDraw(s,t);return;}
    t.replace=null;
    await hubReadThread(s,t,{notice:'로스터 파일을 교체했습니다.'});
  }
});
if(typeof document!=='undefined')document.addEventListener('change',e=>{
  const el=e.target,t=UI.hub?.talk;
  if(!t?.replace||t.busy)return;
  if(el.matches?.('[data-hub-rights]'))t.replace.ack=el.checked;
  if(el.matches?.('[data-hub-replacement]')&&el.files?.[0])hubReplacement(el.files[0]);
  if(el.matches?.('[data-hub-local]')&&el.value)hubReplacement(null,el.value);
});

function hubLocalPost(s,item){
  for(const rows of [s.items,s.mine]){
    const row=rows?.find(r=>r.id===item.id);
    if(row)for(const key of ['comments','desc','derived','downloads','revision','updated','season','clubs','players','photos','bytes','ver','bal'])
      if(Object.hasOwn(item,key))row[key]=item[key];
  }
}
async function hubReadThread(s,t,{more=false,focus='',notice=''}={}){
  const seq=++t.req, before=more?t.before:'';
  t.loading=true;
  s.msg=''; s.bad=false;
  hubTalkDraw(s,t);
  const path='/rosters/'+t.id+'/comments'+(before?'?before='+encodeURIComponent(before):'');
  let r=await hubReq('GET',path,{auth:true});
  if(r.status===401)r=await hubReq('GET',path);
  if(UI.hub!==s||s.talk!==t||t.req!==seq)return;
  t.loading=false;
  if(!r.ok||r.data?.item?.id!==t.id||!Array.isArray(r.data.comments)){
    if(r.status===404){ t.item=null; t.comments=[]; t.edit=null; }
    s.bad=true; s.msg=(notice?notice+' ':'')+hubErr(r,'게시글을 읽지');
    hubTalkDraw(s,t,'.hub-thread .hub-msg'); return;
  }
  if(t.edit&&!more)t.edit=null;
  const old=more?t.comments:[];
  const ids=new Set(old.map(c=>c.id));
  t.comments=old.concat(r.data.comments.filter(c=>!ids.has(c.id)));
  t.item=r.data.item; t.before=r.data.before||'';
  hubLocalPost(s,t.item);
  s.msg=notice;
  if(more&&t.comments[old.length])focus='[data-hub-row="'+t.comments[old.length].id+'"]';
  hubTalkDraw(s,t,focus);
}
function hubShowThread(id,comments=false,previous){
  const s=hubSt();
  if(!/^r[0-9a-f]{12}$/.test(id)||s.talk?.busy||s.getting||UI.title&&UI.rs?.hubUse)return;
  const from=s.view==='thread'?s.talk:null;
  if(!from)s.backPost={id,y:window.scrollY,top:document.querySelector('.hub .hub-list')?.scrollTop||0,panel:document.querySelector('.hub-panel')?.scrollTop||0};
  hubKeepDraft(s); hubResetMenu(s);
  const history=previous||(from?[...from.history,from.id].slice(-15):[]);
  s.view='thread';
  const t=s.talk={id,history,req:0,item:null,comments:[],draft:s.drafts?.get(hubAccount()+'/'+id)||''};
  const r=hubReadThread(s,t,{focus:comments?'.hub-discussion h4':'.hub-post-head h3'});
  hubScrollStart();
  return r;
}
async function hubWriteThread(s,t,job){
  if(!t?.item||t.busy||t.loading||!hubThreadHere(s,t))return;
  const edit=t.edit, post=job==='save'&&edit?.id==='post';
  const fail=msg=>{ s.msg=msg; s.bad=true; t.busy=false; hubTalkDraw(s,t,'.hub-thread .hub-msg'); };
  const value=job==='add'?t.draft:job==='save'?edit?.value:undefined;
  if(value!=null){
    if(!post&&!value.trim())return fail('댓글을 입력해 주세요.');
    if([...value].length>(post?3000:500))return fail(post?'본문은 3,000자까지 입력할 수 있습니다.':'댓글은 500자까지 입력할 수 있습니다.');
  }
  const base='/rosters/'+t.id, cid=job==='delete'?t.del:job==='report'?t.flag:job==='save'&&!post?edit?.id:'';
  if(job!=='add'&&!post&&!t.comments.some(c=>c.id===cid))return;
  const path=post?base:base+'/comments'+(cid?'/'+cid:'')+(job==='report'?'/report':'');
  const method=job==='save'?'PUT':job==='delete'?'DELETE':'POST';
  const json=job==='report'?{reason:t.reason}:job==='delete'?undefined:{body:value};
  const guest=!hubAccount();
  t.busy=true; s.msg=''; hubTalkDraw(s,t);
  if(!await hubSignIn()){ if(UI.hub===s&&s.talk===t)return fail(HUB_OFFLINE); t.busy=false; return; }
  if(!hubThreadHere(s,t)){ t.busy=false; return; }
  if(guest&&job==='add'){
    t.busy=false; s.msg='공개될 닉네임은 ‘'+hubNick()+'’입니다. 내용을 확인한 뒤 등록해 주세요.'; s.bad=false;
    hubTalkDraw(s,t,'[data-hub-write="reply"]'); return;
  }
  const r=await hubReq(method,path,{auth:true,json});
  t.busy=false;
  if(UI.hub!==s||s.talk!==t)return;
  if(!r.ok)return fail(hubErr(r,'변경 내용을 저장하지'));
  if(job==='add'){ t.draft=''; s.drafts?.delete(hubAccount()+'/'+t.id); s.drafts?.delete('/'+t.id); }
  t.del=null; t.flag=null; t.edit=null;
  const notice=job==='report'?'댓글을 신고했습니다.':job==='add'?'댓글을 등록했습니다.':job==='delete'?'댓글을 삭제했습니다.':post?'본문을 수정했습니다.':'댓글을 수정했습니다.';
  // Update a loaded older page in place, so editing it does not discard the other comments.
  if((job==='save'&&cid)||job==='delete'){
    if(job==='delete'){ t.comments=t.comments.filter(c=>c.id!==cid); t.item.comments=Math.max(0,t.item.comments-1); }
    else Object.assign(t.comments.find(c=>c.id===cid),{body:r.data.body,edited:r.data.edited});
    hubLocalPost(s,t.item); s.msg=notice; s.bad=false;
    hubTalkDraw(s,t,job==='delete'?'.hub-discussion h4':'[data-hub-row="'+cid+'"]'); return;
  }
  return hubReadThread(s,t,{notice,focus:post?'.hub-post-head h3':'.hub-discussion h4'});
}
Object.assign(A,{
  hubPost(id){ return hubShowThread(id); },
  hubTalk(id){ return hubShowThread(id,true); },
  hubRemix(id){ return hubUseTitle(id,false,'quick'); },
  hubBackPost(){
    const history=hubSt().talk?.history.slice()||[];
    if(history.length)return hubShowThread(history.pop(),false,history);
  },
  hubBackList(){
    const s=hubSt(), last=s.backPost;
    if(s.talk?.busy)return;
    if(UI.title)hubCancelUse(UI.rs);
    hubKeepDraft(s); s.view='list'; s.talk=null; s.msg=''; s.bad=false; hubResetMenu(s); hubDraw();
    const panel=document.querySelector('.hub-panel'), list=document.querySelector('.hub .hub-list');
    if(panel)panel.scrollTop=last?.panel||0;
    if(list)list.scrollTop=last?.top||0;
    if(last&&window.innerWidth<900)window.scrollTo(0,last.y||0);
    if(last)hubTalkFocus(`.hub-post-title[data-v="${last.id}"]`);
  },
  hubRefreshText(){ const s=hubSt(); if(s.talk&&!s.talk.busy)return hubReadThread(s,s.talk); },
  hubMoreText(){ const s=hubSt(); if(s.talk?.before&&!s.talk.loading)return hubReadThread(s,s.talk,{more:true}); },
  hubAddText(){ const s=hubSt(); return hubWriteThread(s,s.talk,'add'); },
  hubEditText(id){
    const s=hubSt(), t=s.talk, c=id==='post'?t?.item:t?.comments.find(c=>c.id===id);
    if(!c?.mine||t.busy)return;
    t.del=null; t.flag=null; t.edit={id,value:c.body}; s.msg='';
    hubTalkDraw(s,t,'[data-hub-write="edit"]');
  },
  hubStopEdit(){ const s=hubSt(); if(s.talk){ s.talk.edit=null; hubTalkDraw(s,s.talk); } },
  hubSaveText(){ const s=hubSt(); if(s.talk?.edit)return hubWriteThread(s,s.talk,'save'); },
  hubDelText(id){
    const s=hubSt(), t=s.talk;
    if(!t||t.busy)return;
    if(t.del===id)return hubWriteThread(s,t,'delete');
    t.del=id; t.flag=null; hubTalkDraw(s,t,`[data-hub-row="${id}"]`);
  },
  hubFlagText(id){ const s=hubSt(), t=s.talk; if(!t)return; t.flag=id!==t.flag?id:''; t.del=null; hubTalkDraw(s,t); },
  hubSendFlag(reason){
    const s=hubSt(), t=s.talk;
    if(t?.flag){ t.reason=reason; return hubWriteThread(s,t,'report'); }
  }
});
if(typeof document!=='undefined'){
  document.addEventListener('input',e=>{
    const el=e.target, key=el.dataset?.hubWrite, s=UI.hub, t=s?.talk;
    if(!key&&el.dataset?.hubF!=='desc')return;
    if(key==='reply'&&t)t.draft=el.value;
    if(key==='edit'&&t?.edit)t.edit.value=el.value;
    const count=el.closest('.hub-compose,.hub-wide')?.querySelector('[data-hub-count]');
    if(count){
      const n=[...el.value].length, limit=+count.dataset.hubCount;
      count.textContent=n.toLocaleString('ko-KR')+' / '+limit.toLocaleString('ko-KR')+'자';
      count.classList.toggle('bad',n>limit);
    }
  });
}

function rhCommentsHtml(comments){
  if(!comments.length)return '';
  return `<h3 class="sec">신고된 댓글</h3><ul class="hub-list">${comments.map(c=>`<li class="hub-it">
    <div class="hub-tx"><b>${esc(c.title)}</b><span class="hub-m">${esc(c.author)} · ${hubDay(c.created)} · ${c.state==='review'?'검토 대기':'공개'}</span>
      <span class="hub-prose">${esc(c.body)}</span>
      <span class="hub-m">신고 ${c.reports}건 · 불쾌한 내용 ${c.offensive} · 광고·도배 ${c.spam} · 기타 ${c.reports-c.offensive-c.spam}</span></div>
    <div class="hub-act">${[['show','다시 공개'],['hide','내림'],['delete','삭제']].map(([k,l])=>`<button class="btn" data-a="rhaComment" data-v="${esc(c.id)}:${k}">${l}</button>`).join('')}</div>
  </li>`).join('')}</ul>`;
}
A.rhaComment=async v=>{
  const [id,key]=v.split(':'), del=key==='delete';
  if(del&&!confirm('이 댓글을 삭제할까요?'))return;
  const opt=del?{method:'DELETE'}:{method:'PUT',body:JSON.stringify({hide:key==='hide'})};
  const {r,j}=await ldaApi('/api/v1/admin/rosters/comments/'+encodeURIComponent(id),opt).catch(()=>({r:{ok:false},j:{}}));
  RHA.msg=r.ok?'':j.message||'댓글을 처리하지 못했습니다.';
  if(r.ok)RHA.st='';
  render();
};
