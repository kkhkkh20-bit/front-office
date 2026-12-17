'use strict';
function wOf(h,p){ return warPub(h,p); }
const SAVE='danjang-v4';
const UI={open:{},mail:null,mf:'default',talkMsg:null,tab:'home',sheet:null,posSheet:null,game:null,seg:'bat',lseg:'stand',lf:{team:'all',kind:'bat',sort:'war'},trade:{tid:null,give:[],get:[],msg:'',seg:'bat',side:'get',sort:'cur'},leagueTeam:null,confirmNew:false,offer:null,ext:null,fmsg:'',confirmRel:null};
/* ===== 저장소 층(SaveStore): 저장 본문·목록(META)·구형 세이브가 브라우저 저장소에 닿는 곳은 모두 여기를 지난다(docs/design/save-storage-adapter.md) =====
   기본 구현(web)은 예전과 똑같이 localStorage(동기)와 IndexedDB 'danjang-saves'/'slots'(비동기 보조 저장소)를 그대로 쓴다. 키·값·예외도 그대로라, 호출하는 쪽의 try/catch·되읽기 확인이 예전처럼 동작한다.
   - get/set/remove/keys/usage: 동기. set·remove는 저장소 예외(공간 부족 등)를 그대로 던진다. get은 없으면 null.
   - big.ok/put/read/drop: 슬롯 본문 보조 저장소. ok는 동기, 나머지는 Promise.
   나중에 Steam(Electron)·Android(Capacitor) 빌드가 파일 저장으로 바꿀 때는 부팅(99_boot) 전에 SaveStore.use(구현)을 부른다. 지금은 아무 데서도 부르지 않는다 */
const SaveStore=(()=>{
  let DB=null;
  const idb=()=>{ if(DB)return DB; DB=new Promise((res,rej)=>{ try{ const r=indexedDB.open('danjang-saves',1); r.onupgradeneeded=()=>{ try{ r.result.createObjectStore('slots'); }catch(e){} }; r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); r.onblocked=()=>rej(new Error('blocked')); }catch(e){ rej(e); } }); DB.catch(()=>{ DB=null; }); return DB; };
  const tx=(mode,fn)=>idb().then(db=>new Promise((res,rej)=>{ let out; const t=db.transaction('slots',mode); const rq=fn(t.objectStore('slots')); if(rq)rq.onsuccess=()=>{ out=rq.result; }; t.oncomplete=()=>res(out); t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error||new Error('abort')); }));
  const web={ name:'web',
    get:k=>localStorage.getItem(k),
    set:(k,v)=>{ localStorage.setItem(k,v); },
    remove:k=>{ localStorage.removeItem(k); },
    keys:()=>{ const out=[]; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k!=null)out.push(k); } return out; },
    usage:()=>{ let b=0; for(const k of web.keys()){ const v=localStorage.getItem(k); b+=(k.length+(v?v.length:0))*2; } return b; }, /* 대략의 바이트(UTF-16) */
    big:{ ok:()=>{ try{ return typeof indexedDB==='object'&&!!indexedDB&&typeof indexedDB.open==='function'; }catch(e){ return false; } },
      put:(n,d)=>tx('readwrite',st=>st.put(d,n)), read:n=>tx('readonly',st=>st.get(n)), drop:n=>tx('readwrite',st=>st.delete(n)), keys:()=>tx('readonly',st=>st.getAllKeys()) } };
  let impl=web;
  const NEED=['get','set','remove','keys','usage'], NEED_BIG=['ok','put','read','drop'];
  return { get:k=>impl.get(k), set:(k,v)=>impl.set(k,v), remove:k=>impl.remove(k), keys:()=>impl.keys(), usage:()=>impl.usage(),
    big:{ ok:()=>impl.big.ok(), put:(n,d)=>impl.big.put(n,d), read:n=>impl.big.read(n), drop:n=>impl.big.drop(n), keys:()=>typeof impl.big.keys==='function'?impl.big.keys():Promise.resolve(SLOT_IDS) },
    web, current:()=>impl.name||'',
    /* 다른 저장 구현으로 바꾼다(앞 구현을 돌려준다). 부팅 전에 한 번만 부르는 용도: 이미 읽은 메모리 사본(SB)은 옮기지 않는다 */
    use(next){ if(!next||NEED.some(f=>typeof next[f]!=='function')||!next.big||NEED_BIG.some(f=>typeof next.big[f]!=='function'))throw new Error('SaveStore.use: get/set/remove/keys/usage와 big.ok/put/read/drop이 모두 있어야 합니다'); const prev=impl; impl=next; return prev; } };
})();
/* 저장: 슬롯 10개, lz-string 압축. 브라우저 저장 공간(보통 5MB 안팎)을 넘으면 저장 오류를 띄우고 파일 내보내기를 권한다 */
const SLOTS=10, META='danjang-meta'; const SLOT_IDS=Array.from({length:SLOTS},(_,i)=>i+1);
function meta(){ try{ const m=JSON.parse(SaveStore.get(META)||'null'); if(m&&typeof m==='object'&&!Array.isArray(m)){ if(!m.slots||typeof m.slots!=='object'||Array.isArray(m.slots))m.slots={}; if(!SLOT_IDS.includes(m.active))m.active=1; return m; } }catch(e){} return {active:1,slots:{}}; } /* 구조가 빠진 목록({"active":1} 등)도 고쳐 읽는다(검수 11-09 #15: 부팅 멈춤) */
/* 본문을 꽉 채워도 비동기 저장의 임시 목록을 적을 여유는 남긴다. 실제 세이브가 아닌 예비 공간이다. */
const SAVE_RESERVE=SAVE+'-reserve';
function saveReserve(){try{if(SaveStore.get(SAVE_RESERVE)==null)SaveStore.set(SAVE_RESERVE,' '.repeat(2048));}catch(e){}}
let _metaWriteErr=null;
function setMeta(m){const s=JSON.stringify(m);_metaWriteErr=null;try{SaveStore.set(META,s);return SaveStore.get(META)===s;}catch(e){_metaWriteErr=e;try{if(SaveStore.get(SAVE_RESERVE)==null)return false;SaveStore.remove(SAVE_RESERVE);SaveStore.set(META,s);_metaWriteErr=null;return SaveStore.get(META)===s;}catch(x){_metaWriteErr=x;return false;}}} /* 목록 갱신은 예비 공간을 먼저 비워 한 번 더 시도한다. */
const slotKey=n=>`${SAVE}-s${n}`;
/* ===== 슬롯 본문 보조 저장소: IndexedDB(사용자 11-12, 커뮤니티 "빈 슬롯인데 저장 공간 부족") =====
   브라우저 localStorage는 모든 슬롯을 합쳐 5~10MB 안팎이라, 오래 한 세이브 여러 개를 두면 저장이 막혔다.
   - 평소에는 지금처럼 localStorage에 쓴다(동기·즉시 확정). 저장 목록(META)·판번호(rev)·다른 탭 충돌 검사는 그대로 localStorage에 둔다.
   - localStorage가 가득 차서 본문을 못 쓰면 그 본문을 IndexedDB(용량이 훨씬 큼)에 쓰고, 목록 항목에 idb 표시를 남긴다.
     이어서 지금 진행 중이 아닌 다른 슬롯 본문도 IndexedDB로 옮겨 localStorage 공간을 비운다(복사를 확인한 뒤에만 지운다).
   - 이 탭에서 쓴 본문은 메모리(SB)에 두고 읽는다. 부팅 때 idb 표시 슬롯이 있으면 IndexedDB에서 먼저 읽어 온 뒤 이어하기를 연다.
   - localStorage 쓰기가 다시 성공하면 그 슬롯은 localStorage로 돌아오고 IndexedDB 사본과 표시를 지운다. */
const SB=new Map(), SB_REV=new Map(), SB_SEQ={}, SB_PEND=new Set(), SB_CTX=new Map(); /* 본문 사본은 읽은 판번호와 함께 보관한다. */
/* 다른 사이트(itch 껍데기 등) 안에 끼워 열린 화면인가(카페 11-13 쌉싸코: 휴대폰에서 저장해도 다시 켜면 이어하기가 없음).
   아이폰·아이패드(모든 브라우저가 WebKit)는 다른 사이트 안에서 쓴 저장을 그 사이트별로 따로 두고, 첫 화면으로 직접 방문한 기록이 없으면 7일 안에 지운다.
   그래서 끼워 연 화면에서는 저장이 사라질 수 있다고 알리고, 이 주소를 새 창으로 바로 열게 한다 */
function saveEmbedded(){ try{ return window.top!==window.self; }catch(e){ return true; } }
function isIOSLike(){ try{ const u=navigator.userAgent||''; return /iP(hone|ad|od)/.test(u)||(/Macintosh/.test(u)&&(navigator.maxTouchPoints||0)>1); }catch(e){ return false; } }
function saveEmbedBanner(){ if(!saveEmbedded())return ''; let url=''; try{ url=location.href.split('#')[0]; }catch(e){} return `<div class="note warn" role="alert" style="margin:0 0 12px">다른 사이트 안에서 열린 화면입니다. ${isIOSLike()?'아이폰·아이패드에서는':'일부 휴대폰 브라우저에서는'} 이 상태의 저장이 브라우저 정책으로 사라질 수 있습니다. 아래 버튼으로 게임 주소를 직접 열어 플레이하고, 중요한 진행은 설정의 '파일로 내보내기'로 백업하세요.<div class="row" style="margin-top:8px"><a class="btn small primary" href="${esc(url)}" target="_blank" rel="noopener">새 창에서 열기(저장 안전)</a></div></div>`; }
/* 앱 안 브라우저(카카오톡·네이버·인스타그램 등) 안내(GA 개선안 P1-2, 11-17): 저장이 그 앱의 브라우저에만 남고 앱이 정리하면 사라질 수 있어 Chrome·Safari로 열기를 권한다. 닫을 수 있고 플레이는 막지 않는다 */
const INAPP=[['kakaotalk',/KAKAOTALK/i],['naver',/NAVER\(inapp/i],['instagram',/Instagram/i],['facebook',/FBAN|FBAV|FB_IAB/],['line',/\bLine\//],['everytime',/everytime/i],['band',/\bBAND\//],['daum',/DaumApps/i]];
function inappKind(u){ try{ u=u==null?navigator.userAgent||'':u; for(const [k,r] of INAPP)if(r.test(u))return k; if(/Android/.test(u)&&/; wv\)/.test(u))return 'webview'; }catch(e){} return ''; }
function inappOs(){ try{ const u=navigator.userAgent||''; return isIOSLike()?'ios':/Android/.test(u)?'android':'other'; }catch(e){ return 'other'; } }
function inappIntent(){ try{ return `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=com.android.chrome;end`; }catch(e){ return ''; } }
/* 12-16 funnel: one line + one open button. KakaoTalk (both OSes) has its own open-in-browser link; other Android apps use the Chrome intent; other iOS apps can only copy the address */
function inappOpenURL(k,os){ try{ if(k==='kakaotalk')return 'kakaotalk://web/openExternal?url='+encodeURIComponent(location.href.split('#')[0]); return os==='android'?inappIntent():''; }catch(e){ return ''; } }
function inappOff(){ try{ return sessionStorage.getItem('fo_inapp_x')==='1'; }catch(e){ return false; } }
function inappBanner(){ const k=inappKind(); if(!k||UI.inappX||inappOff())return ''; let web=false; try{ web=/^https?:$/.test(location.protocol); }catch(e){} if(!web)return ''; const os=inappOs();
  if(!UI.inappShown&&!globalThis.__foInappShown){ UI.inappShown=1; globalThis.__foInappShown=1; setTimeout(()=>{ try{ teleEv('inapp_notice_shown',{app:k,os}); }catch(e){} },0); } /* the website title sends it once per page; the game does not repeat it */
  const url=inappOpenURL(k,os), v=os==='ios'?'safari':'chrome';
  const how=url?`<a class="btn small primary" href="${esc(url)}" data-a="inappGo" data-v="${v}">${os==='ios'?'Safari로 열기':k==='kakaotalk'?'브라우저로 열기':'Chrome으로 열기'}</a>`:`<button class="btn small primary" data-a="inappGo" data-v="copy">주소 복사</button>`;
  return `<div class="note warn inapp" role="note"><b class="inapp-t">앱 안 브라우저는 저장이 지워질 수 있습니다</b><span class="inapp-b">${how}<button class="btn small" data-a="inappGo" data-v="close">닫기</button></span></div>`; }
const INAPP_COPIED='주소를 복사했습니다. ··· 메뉴의 \'Safari로 열기\'를 누르거나 Safari 주소창에 붙여 넣으세요.';
function inappCopy0(t){ try{ const x=document.createElement('textarea'); x.value=t; x.setAttribute('readonly',''); x.style.cssText='position:fixed;left:-9999px'; document.body.appendChild(x); x.select(); const ok=document.execCommand('copy'); x.remove(); return !!ok; }catch(e){ return false; } }
function inappCopy(t){ try{ if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t).then(()=>true,()=>inappCopy0(t)); }catch(e){} return Promise.resolve(inappCopy0(t)); }
/* 저장이 지워지지 않게 브라우저에 영구 보관을 요청한다(지원하는 브라우저만, 결과는 기록만) */
let SAVE_PERSIST=null; function savePersistAsk(){ try{ if(navigator.storage&&navigator.storage.persist&&!saveEmbedded())navigator.storage.persist().then(v=>{ SAVE_PERSIST=!!v; }).catch(()=>{}); }catch(e){} }
function sbOk(){ try{ return !!SaveStore.big.ok(); }catch(e){ return false; } }
const sbPut=(n,d)=>SaveStore.big.put(n,d), sbDrop=n=>SaveStore.big.drop(n);
const sbBodyKey=(n,it)=>it&&it.idbKey!=null?it.idbKey:n;
const sbRead=n=>SaveStore.big.read(sbBodyKey(n,meta().slots[n]));
const sbFlag=(m,n)=>!!(m&&m.slots&&m.slots[n]&&m.slots[n].idb);
const sbTag=it=>it?.writeKey||it?.idbKey||'';
const sbStamp=it=>JSON.stringify([it?.rev||0,sbTag(it)]);
const sbOwn=(c,m=meta())=>revOf(m,c.n)===c.rev&&sbTag(m.slots[c.n])===c.key;
function sbLsGet(n){ try{ return SaveStore.get(slotKey(n)); }catch(e){ return null; } }
/* 본문 읽기: 이 탭이 IndexedDB에서 읽었거나 쓴 본문(SB)이 먼저, 없으면 localStorage */
function sbForget(n){SB.delete(n);SB_REV.delete(n);}
function sbBaseGet(n,it){if(it&&it.idb)return SB_REV.get(n)===sbStamp(it)?SB.get(n)??null:null;return sbLsGet(n);}
function sbGet(n){const m=meta(),it=m.slots[n],ctx=SB_CTX.get(n);if(SB_PEND.has(n)&&ctx&&sbOwn(ctx,m))return SB.get(n)??null;if(it&&(it.pending||it.deleting))return null;if(it&&it.idb){if(SB_REV.get(n)!==sbStamp(it)){sbForget(n);return null;}return SB.get(n)??null;}const ls=sbLsGet(n);if(SB.has(n))sbForget(n);return ls;}
/* 다른 탭이 목록을 바꾸면 표시가 없는 슬롯의 메모리 사본을 버린다 */
try{ window.addEventListener('storage',e=>{ try{ if(e.key!==META&&!(e.key||'').startsWith(SAVE+'-s'))return; const m=meta(); for(const n of [...SB.keys()])if(!SB_PEND.has(n)&&(!sbFlag(m,n)||SB_REV.get(n)!==sbStamp(m.slots[n])))sbForget(n); }catch(x){} }); }catch(e){}
/* 목록의 idb 표시를 고친다(판번호가 그대로일 때만) */
function sbMark(n,on,rev){ try{ const m=meta(); const it=m.slots[n]; if(!it||(rev!=null&&it.rev!==rev))return false; if(!!it.idb===!!on)return true; if(on)it.idb=true; else delete it.idb; return setMeta(m); }catch(e){ return false; } }
/* 본문 쓰기: localStorage 우선, 공간이 없으면 IndexedDB. true면 이 탭에서는 바로 읽을 수 있다.
   IndexedDB로 쓰는 중(SB_PEND)에는 아직 확정이 아니다: sbSettle(n)이 확정(true)·실패(false)를 알려 준다(외부 검수 11-17 P1: 확정 전에 저장됨으로 기억해 다시 저장을 건너뜀).
   위치 표시(idb)는 본문보다 먼저 붙인다: 표시를 못 붙이면 새로고침 뒤 새 본문을 찾을 수 없으니 저장 실패로 돌려준다(외부 검수 11-17 P2: 표시만 실패해도 성공 안내).
   표시를 먼저 붙였다가 본문 쓰기가 실패하면 표시를 되돌려 localStorage에 남은 마지막 본문을 그대로 연다 */
const SB_WAIT=new Map();
async function sbSettle(n){ for(;;){ const w=SB_WAIT.get(n); if(!w)return true; const r=await w; if(r!==null||SB_WAIT.get(n)===w)return r===true; } } /* 마지막 쓰기의 결과. 더 새 쓰기에 밀린 쓰기(null)는 그 새 쓰기의 결과를 기다린다(localStorage로 확정되면 표가 지워져 true) */
/* 비동기 본문은 판마다 새 키에 쓴다. 늦은 옛 탭의 쓰기는 새 본문을 덮을 수 없다.
   본문·확정 기록을 확인한 뒤에만 목록과 활성 슬롯을 공개한다. */
let _sbNonce=0;
const sbToken=rev=>{try{if(typeof crypto!=='undefined'&&crypto.randomUUID)return crypto.randomUUID();}catch(e){}let clock='';try{clock=performance.timeOrigin+':'+performance.now();}catch(e){}return rev+':'+clock+':'+(++_sbNonce);};
const sbPrefix=n=>'slot:'+n+':';
/* Announce a live writer before publishing its pending row. The lock is scoped
   to the unique write key. It covers only this operation and is released on tab
   close. The request callback runs after the synchronous claim and sbSet. */
function sbHoldWriter(c){
  try{ window.navigator?.locks?.request('danjang:'+c.key,()=>SB_CTX.get(c.n)===c?SB_WAIT.get(c.n):undefined).catch(()=>{}); }catch(e){}
}
async function sbWriterReleased(key){
  let timer;
  try{
    const locks=window.navigator?.locks;
    if(!locks||!key)return true;
    const stop=new AbortController();
    timer=setTimeout(()=>stop.abort(),4000);
    await locks.request('danjang:'+key,{mode:'shared',signal:stop.signal},()=>{});
    return true;
  }catch(e){ return e?.name!=='AbortError'; }finally{ if(timer)clearTimeout(timer); }
}
function sbUndo(c,failed){const m=meta();if(!sbOwn(c,m))return false;
  try{if(c.lsTouched&&sbLsGet(c.n)===c.data){if(c.ls0!=null)SaveStore.set(slotKey(c.n),c.ls0);else SaveStore.remove(slotKey(c.n));}}catch(e){}
  if(c.old)m.slots[c.n]=Object.assign({},c.old,failed&&c.own?{fail:c.info.day}:{});else delete m.slots[c.n];
  if(c.activate&&m.active===c.n)m.active=c.active;const ok=setMeta(m)||setMeta(m);
  if(ok){if(c.old?.idb&&c.body0!=null){SB.set(c.n,c.body0);SB_REV.set(c.n,sbStamp(c.old));}else sbForget(c.n);if(c.own){SLOT_REV=c.old?.rev||0;SLOT_TAG=sbTag(c.old);}}return ok;}
function sbFinish(c,idb){if(c.options?.valid&&!c.options.valid())return false;const m=meta();if(!sbOwn(c,m))return false;const info={...c.info};delete info.pending;delete info.fail;
  if(idb){info.idb=true;info.idbKey=c.key;info.idbCommit=c.commit;}else{delete info.idb;delete info.idbKey;delete info.idbCommit;}
  m.slots[c.n]=info;if(c.activate)m.active=c.n;return setMeta(m);}
async function sbClean(n){if(!sbOk())return;try{const keys=await SaveStore.big.keys();for(const k of keys){if(k!==n&&!String(k).startsWith(sbPrefix(n)))continue;const it=meta().slots[n];if(!it)continue;const refs=[it.idbKey,it.idbCommit,it.writeKey,it.pending?.key,it.pending?.commit,it.pending?.old?.idbKey,it.pending?.old?.idbCommit,it.deleting?.old?.idbKey,it.deleting?.old?.idbCommit];if(it.idb&&!it.idbKey||it.pending?.old?.idb&&!it.pending.old.idbKey||it.deleting?.old?.idb&&!it.deleting.old.idbKey)refs.push(n);if(!refs.includes(k))await sbDrop(k);}}catch(e){}}
/* localStorage에 못 들어간 크기는 기억해 두고(10분), 그보다 큰 본문은 바로 IndexedDB로: 수 MB를 매번 써 보다 실패하는 비용을 줄인다(성능 11-18) */
let _lsFail=null;
function sbSet(n,data,c){let ls=false;const skip=_lsFail&&data.length>=_lsFail.n&&Date.now()-_lsFail.t<600e3;if(!c.options.forceIDB&&!skip){try{c.lsTouched=true;SaveStore.set(slotKey(n),data);ls=sbLsGet(n)===data;}catch(e){c.writeError=e;} if(!ls&&data.length>500000)_lsFail={n:data.length,t:Date.now()};}
  if(ls){if(!sbFinish(c,false)){sbUndo(c,true);return false;}sbForget(n);SB_WAIT.delete(n);SB_CTX.delete(n);saveReserve();sbClean(n);return true;}
  if(!sbOk()){sbUndo(c,true);return false;}
  const m=meta();if(!sbOwn(c,m))return false;m.slots[n].idb=true;
  if(!setMeta(m)&&!setMeta(m)){SAVE_ERR_SB=saveWriteMessage(_metaWriteErr,'저장 목록에 보조 저장소(IndexedDB) 위치를 기록하지 못했습니다.');sbUndo(c,true);return false;}
  SB.set(n,data);SB_REV.set(n,sbStamp(c.info));SB_PEND.add(n);let done;SB_WAIT.set(n,new Promise(r=>{done=r;}));
  (async()=>{let ok=false;try{await sbPut(c.key,data);if(await SaveStore.big.read(c.key)!==data)throw Error('verify');if(!sbOwn(c))throw Error('changed');
      if(c.options.valid&&!c.options.valid())throw Error('stale');const finalInfo={...c.info,idb:true,idbKey:c.key,idbCommit:c.commit};
      await sbPut(c.commit,JSON.stringify({saveCommit:1,n,rev:c.rev,key:c.key,info:finalInfo}));
      const mark=JSON.parse(await SaveStore.big.read(c.commit));if(mark.rev!==c.rev||mark.key!==c.key)throw Error('commit');
      if(!sbFinish(c,true))throw Error('changed');try{SaveStore.remove(slotKey(n));}catch(e){}ok=true;
    }catch(e){const stale=c.options.valid&&!c.options.valid();sbUndo(c,!stale);try{await sbDrop(c.commit);}catch(x){}if(!stale){svDrop(n);setSaveError(saveWriteMessage(e,'보조 저장소(IndexedDB)에 저장을 확정하지 못했습니다.'));try{toast(SAVE_ERR,{error:true});}catch(x){}}}
    finally{if(SB_CTX.get(n)===c){SB_PEND.delete(n);SB_CTX.delete(n);if(!ok&&SB_REV.get(n)===sbStamp(c.info))sbForget(n);}done(ok);if(ok){if(c.own&&SAVE_ERR===c.error0)setSaveError('');saveReserve();sbClean(n);if(!c.options.forceIDB)sbOffload(n);}}
  })();return true;}
let SAVE_ERR_SB='';
/* 진행 중이 아닌 슬롯도 동일한 확정 절차로 옮긴다. */
let _sbOff=false;async function sbOffload(keep){if(_sbOff||!sbOk())return;_sbOff=true;try{for(const n of SLOT_IDS){if(n===keep||n===CUR_SLOT)continue;const m=meta(),it=m.slots[n],b=sbLsGet(n);if(!it||it.lock||it.pending||b==null)continue;await writeSlotConfirmed(n,b,it,it.rev||0,{forceIDB:true,body:b});}}catch(e){}finally{_sbOff=false;}}
/* 현재 본문을 마지막에 지운다. 어느 삭제든 실패하면 본문·목록은 남기고 실패를 돌려준다. */
async function sbRemove(n,exp=revOf(meta(),n)){if(SB_PEND.has(n)&&!await sbSettle(n))return false;const m=meta(),it=m.slots[n],ls=sbLsGet(n);if(revOf(m,n)!==exp||it?.pending)return false;let savedBody=null,savedMark=null;
  /* 본문이 없거나 읽기 오류인 슬롯(목록만 남은 칸)은 지킬 본문이 없으니 그대로 지운다(카페 11-21: 본문 없는 슬롯을 지울 수 없었음) */
  if(it?.idb){try{savedBody=await SaveStore.big.read(sbBodyKey(n,it));if(typeof savedBody!=='string')savedBody=null;else if(it.idbCommit)savedMark=await SaveStore.big.read(it.idbCommit);}catch(e){savedBody=null;savedMark=null;}}
  try{const keys=sbOk()?await SaveStore.big.keys():[];if(revOf(meta(),n)!==exp)return false;SaveStore.remove(slotKey(n));if(sbLsGet(n)!=null)throw Error('remove');
    const current=it?.idb?sbBodyKey(n,it):null,owned=[...new Set([...keys.filter(k=>k===n||String(k).startsWith(sbPrefix(n))),...(current!=null?[current]:[]),...(it?.idbCommit?[it.idbCommit]:[])])];
    owned.sort((a,b)=>(a===current?1:0)-(b===current?1:0));for(const k of owned){if(revOf(meta(),n)!==exp)throw Error('changed');await sbDrop(k);}
    if(revOf(meta(),n)!==exp)throw Error('changed'); /* 지운 뒤 판번호가 바뀌었으면 본문을 되돌려 둔다(예전: 본문만 지우고 실패로 돌려 목록이 빈 본문을 가리킴) */sbForget(n);SB_SEQ[n]=(SB_SEQ[n]||0)+1;return true;
  }catch(e){if(revOf(meta(),n)===exp){if(ls!=null)try{SaveStore.set(slotKey(n),ls);}catch(x){}if(savedBody!=null)try{await sbPut(sbBodyKey(n,it),savedBody);if(savedMark!=null)await sbPut(it.idbCommit,savedMark);}catch(x){}}return false;}}
async function sbCommitted(n){if(SB_PEND.has(n)&&!await sbSettle(n))return null;const m=meta(),it=m.slots[n],rev=revOf(m,n),stamp=sbStamp(it);if(it?.pending||it?.deleting)return null;try{const body=it?.idb?await SaveStore.big.read(sbBodyKey(n,it)):sbLsGet(n);if(it?.idbCommit){const z=JSON.parse(await SaveStore.big.read(it.idbCommit));if(z.saveCommit!==1||z.rev!==rev||z.key!==it.idbKey){sbForget(n);return null;}}const now=meta();if(sbStamp(now.slots[n])!==stamp||now.slots[n]?.pending||now.slots[n]?.deleting||typeof body!=='string')return null;if(it?.idb){SB.set(n,body);SB_REV.set(n,stamp);}return {body,rev,info:it?{...it}:null};}catch(e){sbForget(n);return null;}}
/* 旧一覧のない数値キーと、確定印のある版だけを発見する。 */
async function sbOrphan(n,keys){const found=[];for(const k of keys)if(String(k).startsWith(sbPrefix(n))&&String(k).endsWith(':commit'))try{const z=JSON.parse(await SaveStore.big.read(k));if(z.saveCommit!==1||z.n!==n||!z.info||z.info.pending||z.info.idbKey!==z.key||z.info.rev!==z.rev)continue;const body=await SaveStore.big.read(z.key);if(unpack(body))found.push({body,info:{...z.info,idb:true,idbCommit:k}});}catch(e){}
  found.sort((a,b)=>(b.info.rev||0)-(a.info.rev||0));if(found.length)return found[0];const body=await SaveStore.big.read(n),g=unpack(body);return g?{body,info:{...slotInfoOf(g),rev:revNext(0),idb:true}}:null;}
async function sbRefresh(ns){if(!sbOk())return !(ns||SLOT_IDS).some(n=>sbFlag(meta(),n));let all=true,keys=[];try{keys=await SaveStore.big.keys();}catch(e){}
  for(const n of ns||SLOT_IDS){if(SB_PEND.has(n)){if(!await sbSettle(n))all=false;continue;}let m=meta(),it=m.slots[n],rev=revOf(m,n);try{if(it?.deleting){if(!sbStaleDel(it)){all=false;continue;}const row={...it};delete row.deleting;m=meta();if(sbStamp(m.slots[n])!==sbStamp(it)||!m.slots[n]?.deleting){all=false;continue;}m.slots[n]=row;if(!setMeta(m)){all=false;continue;}it=row;rev=row.rev||0;}
    if(it?.pending){
      const key=it.pending.key;
      if(!await sbWriterReleased(key)){all=false;continue;}
      m=meta();it=m.slots[n];
      if(it?.deleting||(it?.pending&&it.pending.key!==key)){all=false;continue;}
    }
    if(it?.pending){const p=it.pending,old=p.old,body=old?.idb?await SaveStore.big.read(sbBodyKey(n,old)):sbLsGet(n);m=meta();
      // A successful commit removes pending without changing the revision or tag.
      if(!m.slots[n]?.pending||m.slots[n].pending.key!==p.key||sbStamp(m.slots[n])!==sbStamp(it)){all=false;continue;}
      if(old&&unpack(body)){m.slots[n]={...old,fail:it.day};if(!setMeta(m)){all=false;continue;}it=m.slots[n];rev=it.rev||0;if(it.idb){SB.set(n,body);SB_REV.set(n,sbStamp(it));}}
      else{delete m.slots[n];setMeta(m);sbForget(n);all=false;continue;}}
    if(!it){const o=await sbOrphan(n,keys);if(!o)continue;m=meta();if(m.slots[n]){all=false;continue;}m.slots[n]=o.info;if(!setMeta(m)){all=false;continue;}SB.set(n,o.body);SB_REV.set(n,sbStamp(o.info));continue;}
    if(!it.idb){sbForget(n);if(sbLsGet(n)==null&&!it.pending)await sbRepair(n,keys);continue;}if(!await sbCommitted(n)){sbForget(n);if(!await sbRepair(n,keys))all=false;continue;}
  }catch(e){sbForget(n);all=false;}}return all;}
/* 지우다 멈춘 표시(탭이 닫힘 등): 2분이 지났거나 시각이 없는 옛 표시는 끝난 작업으로 보고 푼다. 그 사이 다른 탭이 지우는 중이면 건드리지 않는다 */
const sbStaleDel=it=>!(it&&it.deleting&&it.deleting.at>Date.now()-120e3);
/* 목록이 가리키는 본문을 읽지 못하는 슬롯(카페 11-21 "저장 본문 없음"): 되살릴 수 있으면 되살리고, 본문이 확실히 없으면 항목에서 보조 저장소 위치를 떼어 lost로 표시한다(삭제·덮어쓰기가 막히지 않게).
   되살리는 순서: 목록 키의 본문(확정 기록의 판번호만 어긋남) → localStorage 본문 → 같은 슬롯의 다른 확정본·옛 숫자 키. 판번호·키가 그대로일 때만 고치므로 여러 번 돌려도 결과가 같다(난수·게임 상태와 무관).
   읽기 자체가 오류(큰 값 읽기 실패 등)면 고치지 않고 둔다: 그래도 삭제·덮어쓰기는 된다. true면 지금 항목이 일관됨 */
async function sbRepair(n,keys){const it=meta().slots[n];if(!it||it.pending||it.deleting||SB_PEND.has(n))return false;const stamp=sbStamp(it);let body,err=false,fix=null;
  if(it.idb){try{body=await SaveStore.big.read(sbBodyKey(n,it));}catch(e){err=true;}}
  if(typeof body==='string'&&unpack(body))fix={info:{...it},body};
  else{const ls=sbLsGet(n);if(ls!=null&&unpack(ls)){const x={...it};delete x.idb;delete x.idbKey;delete x.idbCommit;fix={info:x,body:ls};}
    else if(sbOk()){let o=null;try{o=await sbOrphan(n,(keys||[]).filter(k=>k!==it.idbCommit));}catch(e){err=true;}if(o){const keep={};for(const f of ['memo','lock'])if(it[f]!=null)keep[f]=it[f];fix={info:Object.assign({},o.info,keep,{rev:it.rev}),body:o.body};}}}
  if(fix){const info={...fix.info};delete info.pending;delete info.deleting;delete info.lost;delete info.fail;
    if(info.idb&&info.idbCommit&&info.idbKey!=null){try{await sbPut(info.idbCommit,JSON.stringify({saveCommit:1,n,rev:info.rev,key:info.idbKey,info}));}catch(e){return false;}}
    const m=meta();if(!m.slots[n]||sbStamp(m.slots[n])!==stamp||m.slots[n].pending||m.slots[n].deleting)return false;m.slots[n]=info;if(!setMeta(m))return false;if(info.idb){SB.set(n,fix.body);SB_REV.set(n,sbStamp(info));}else sbForget(n);return true;}
  if(err||!it.idb)return false;
  const m=meta();if(!m.slots[n]||sbStamp(m.slots[n])!==stamp||m.slots[n].pending||m.slots[n].deleting)return false;const row={...m.slots[n]};delete row.idb;delete row.idbKey;delete row.idbCommit;row.lost=1;m.slots[n]=row;if(!setMeta(m))return false;sbForget(n);return true;}
/* 지울 때 본문이 아직 남아 있는가(삭제가 중간에 실패했을 때 목록을 되돌릴지 정한다). 읽기 오류면 남은 것으로 본다 */
async function sbAlive(n,info){if(sbLsGet(n)!=null)return true;if(!info?.idb)return false;try{return typeof await SaveStore.big.read(sbBodyKey(n,info))==='string';}catch(e){return true;}}
/* 목록 항목은 있는데 본문을 못 읽는 칸(진행 중인 저장·삭제는 아님): 덮어쓰기를 막지 않는다 */
function sbLostRow(n,m=meta()){const it=m.slots[n];return !!it&&!it.pending&&!(it.deleting&&!sbStaleDel(it))&&!SB_PEND.has(n)&&sbGet(n)==null;}
function sbNeedBoot(){return sbOk();}
function backupMark(g,day){if(g&&Number.isFinite(day))g.bkAt=Math.max(Number.isFinite(g.bkAt)?g.bkAt:-Infinity,day);}
/* 이 탭이 연 슬롯: 저장은 늘 여기로. 다른 탭이 활성 슬롯 기록을 바꿔도 이 탭의 저장 대상은 바뀌지 않는다(검수 11-06) */
let CUR_SLOT=null; function curSlot(){ return CUR_SLOT??(meta().active||1); }
/* 슬롯 판번호(rev): 이 탭이 열거나 저장할 때 기억한 판번호와 지금 목록의 판번호가 다르면 다른 탭이 그사이 저장한 것. 늦게 쓴 탭이 앞선 진행을 덮지 않게 이 탭의 저장을 막는다(검수 11-07) */
function slotClearConflict(){
  if(!SAVE_CONFL)return;
  SAVE_CONFL=false;
  setSaveError('');
}
let SLOT_REV=0, SLOT_TAG='', SAVE_CONFL=false, SLOT_NEW=false; function slotRevSync(n,m){ m=m||meta(); SLOT_REV=revOf(m,n);SLOT_TAG=sbTag(m.slots[n]);slotClearConflict();SLOT_NEW=false; } /* SLOT_NEW: 이 슬롯에 다른 게임(새 게임·가져온 백업)을 처음 쓰는 중 */
function revOf(m,n){ return (m.slots[n]&&m.slots[n].rev)||0; }
/* 새 판번호: 무작위 소수를 붙여, 슬롯을 지우고 같은 번호로 다시 만들어도 옛 탭의 판번호와 겹치지 않는다(검수 11-09 #1: 복사본 판번호가 늘 0이라 옛 탭이 새 복사본을 덮음) */
function revNext(r0){ let nonce; try{const a=new Uint32Array(1);crypto.getRandomValues(a);nonce=a[0]/4294967296;}catch(e){const t=typeof performance!=='undefined'?performance.now():Date.now();nonce=((t*1000+(revNext.seq=(revNext.seq||0)+1))%1048576)/1048576;} return Math.max(Math.floor(r0)+1,Date.now())+nonce; } /* 저장 판번호는 경기 난수와 독립된 보조 값을 사용한다. */
function slotHas(n){ return sbGet(n)!=null; }
/* 이번 실행에서 열지 못한 슬롯(본문 손상·복원 실패): 이어하기 대상에서 뺀다(검수 11-09 #16) */
const SLOT_BAD={}, SLOT_BAD_AT={};
function slotBad(n,why){ SLOT_BAD[n]=why; try{ SLOT_BAD_AT[n]={body:sbGet(n),rev:revOf(meta(),n)}; }catch(e){ SLOT_BAD_AT[n]=null; } }
function slotBadCurrent(n,m){ if(!SLOT_BAD[n])return false; const old=SLOT_BAD_AT[n]; try{ if(old&&(old.rev!==revOf(m,n)||old.body!==sbGet(n))){ delete SLOT_BAD[n]; delete SLOT_BAD_AT[n]; return false; } }catch(e){} return true; }
/* 이어하기 대상: 활성 슬롯에 본문이 있으면 그것, 없으면(지워짐·첫 저장 실패·목록 유실) 본문이 남은 다른 슬롯(검수 11-09 #9·#11·#12) */
function contSlot(m){ m=m||meta(); return [m.active,...SLOT_IDS].find(n=>SLOT_IDS.includes(n)&&!slotBadCurrent(n,m)&&slotHas(n))??null; }
/* An IndexedDB write in another tab invalidates the cached body. The slot can still
   be opened via slotLoad, which reads and verifies the new body before switching. */
function slotCanOpen(n,m){
  const it=m.slots[n];
  return slotHas(n)||!!(it?.idb&&!it.pending&&!it.deleting&&!it.lost&&sbOk()&&!slotBadCurrent(n,m));
}
function titleResumeSlot(m){
  if(G&&slotCanOpen(curSlot(),m))return curSlot();
  if(SLOT_IDS.includes(m.active)&&!slotBadCurrent(m.active,m)&&slotCanOpen(m.active,m))return m.active;
  return contSlot(m);
}
function slotIsLive(n,m){
  return !!G&&!SAVE_CONFL&&n===curSlot()&&slotHas(n)&&revOf(m,n)===SLOT_REV&&sbTag(m.slots[n])===SLOT_TAG;
}
function setActive(n){ const m=meta(); m.active=n; return setMeta(m); } /* 목록을 새로 읽어 활성 번호만 바꾼다(검수 11-09 #4: 예전에 읽은 목록 전체를 다시 써 다른 탭 판번호를 되돌림) */
function slotClubName(g){
  const j=g.unemp&&g.ovgm?.job;
  if(g.unemp&&g.hsDir?.n&&!j)return g.hsDir.n+' 야구부'; /* 12-16 HS director (HS start or after leaving a club) */
  if(!j||!ovgmValid(j.lg,j.c))return g.unemp?.k==='overseas'?'자유 계약 단장':'';
  return g.rsIntl?.clubs?.[j.lg]?.[j.c]||OVL_C[j.lg][j.c].slice(0,2).join(' ');
}
function slotInfoOf(g){ const t=(g.teams||[]).find(x=>x.id===g.user); return {tid:g.user,name:slotClubName(g)||(t?`${tfull(t)}`:''),date:Number.isFinite(g.day)?dstr(g.day):'',day:g.day,y:g.year,at:Date.now(),...(g.wid?{wid:g.wid}:{})}; }
/* 다른 탭과 겹쳐 저장하지 못한 진행을 버리기 전 한 번 묻는다(불러오기와 같은 방식). 같은 것을 다시 누르면 true(검수 11-09zr #5: 새 게임 준비만 열어도 진행이 사라짐) */
function confDrop(k){
  const ask=slotPromptCurrent('confDrop');
  if(!G||!SAVE_CONFL||(ask?.key===k&&saveActionSame(ask.source))){slotPromptClear();return true;}
  slotPrompt('confDrop',{key:k,source:saveActionSource()},`새 게임을 시작하면 이 탭의 미저장 진행(${dstr(G.day)})이 사라집니다. 남기려면 먼저 파일로 내보내세요. 그래도 시작하려면 한 번 더 누르세요.`);
  if(!UI.title)try{ toast(UI.slotMsg,{error:true}); }catch(e){}
  try{ render(); }catch(e){}
  return false;
}
/* 화면을 옮기기 전 저장: 다른 탭과 겹쳐 저장을 막은 상태면 이미 안내했으니 그대로 옮긴다 */
function saveOK(){ return saveNow()||SAVE_CONFL; }
function slotUsed(n,m){ m=m||meta(); try{ return !!m.slots[n]||sbGet(n)!=null; }catch(e){ return !!m.slots[n]; } } /* 목록에 빠졌어도 본문이 있으면 빈 슬롯이 아니다 */
/* 저장 형식: '\u0001' + 원래 바이트 길이(15비트 두 글자) + deflate(raw) 바이트를 15비트씩 글자로 담는다(0xD800 아래 글자만 써서 브라우저 저장소에서 깨지지 않게).
   예전 LZ 저장('\u0001'로 시작하지 않음)과 아주 옛날 JSON 저장('{')도 그대로 읽는다. LZ는 시즌이 쌓이면 한 번에 0.8초 넘게 걸려 화면이 굳었다 */
const ZMK='\u0001';
function z15(u){ const n=u.length, out=new Uint16Array(Math.ceil(n*8/15)+3); out[0]=((n>>>15)&0x7fff)+32; out[1]=(n&0x7fff)+32; let acc=0,bits=0,o=2;
  for(let i=0;i<n;i++){ acc=(acc<<8)|u[i]; bits+=8; if(bits>=15){ bits-=15; out[o++]=((acc>>>bits)&0x7fff)+32; acc&=(1<<bits)-1; } } if(bits)out[o++]=((acc<<(15-bits))&0x7fff)+32;
  let s=ZMK; for(let i=0;i<o;i+=8192)s+=String.fromCharCode.apply(null,out.subarray(i,Math.min(o,i+8192))); return s; }
function unz15(s){ const n=((s.charCodeAt(1)-32)<<15)|(s.charCodeAt(2)-32), u=new Uint8Array(n); let acc=0,bits=0,k=0;
  for(let i=3;i<s.length&&k<n;i++){ acc=(acc<<15)|(s.charCodeAt(i)-32); bits+=15; while(bits>=8&&k<n){ bits-=8; u[k++]=(acc>>>bits)&255; } acc&=(1<<bits)-1; } return u; }
let ZERR=''; const ZOK=typeof fflate!=='undefined'&&typeof TextEncoder!=='undefined';
/* 저장본에서만 무적 선수의 최근 경기·기용 기록을 뺀다(지금 플레이 중인 데이터는 그대로: 검수 11-06) */
/* 결과를 숨긴 채 보던 중계 상태(로컬 저장·내보내기 공용): 장면·투구·재생/일시정지·배속·모드·경기 전 화면·동석 연결, 경기 전 선수 상태(가벼운 항목)까지(검수 11-09zzc #3~#8·#10) */
function castHoldSync(){ const c=UI.cast||UI.castRet, g=G&&c&&c.hold&&G.games[c.g]; if(!g)return; if(c.fin||(c.k||0)>=(g.pbp||[]).length){ delete G.castHold; return; }
  const H0=G.castHold, S=typeof SPOIL_SNAP!=='undefined'&&SPOIL_SNAP, ids=['h','a'].flatMap(sd=>['bat','pit'].flatMap(k=>((g.box&&g.box[sd]&&g.box[sd][k])||[]).map(x=>x.id)));
  const ps=S&&S.day===g.day&&S.y===spoilYear(g)?Object.fromEntries(ids.filter(id=>S.P[id]).map(id=>[id,Object.fromEntries(SPOIL_K.filter(spoilLite).map(k=>[k,S.P[id][k]]))])):H0&&H0.gid===g.gid&&H0.ps||null;
  G.castHold={g:c.g,gid:g.gid,k:c.k||0,play:UI.cast===c?!!c.play:!!c.wasPlay,pre:c.pre?1:0,spd:c.spd||1,mode:castPace(c.mode),...(c.pitch&&c.pitch.k===c.k&&c.pitch.shown>0?{pi:c.pitch.shown}:{}),...(UI.cwAfter?{cw:UI.cwAfter}:{}),...(ps?{ps}:{})}; }
/* 저장 전 화면 상태가 이 세이브(G) 것인지 먼저 맞춘다(검수 11-09zzc #1: 가져온 백업에 이전 게임의 중계 위치가 저장됨) */
let _saveGStage=false; /* 가져오기 저장 확인 전에는 현재 화면 상태를 건드리거나 새 게임에 섞지 않는다 */
function prepG(){ if(!prepSides())return JSON.stringify(G); const P=prepImg(); return P?prepJoin(P):JSON.stringify(G); }
/* what every save does to G just before it becomes text (screen state, ratings stamp). false = staged import: stamp only */
function prepSides(){ if(_saveGStage){ rdgStampSafe(); return false; } try{ if(typeof uiSaveSync==='function')uiSaveSync(); }catch(e){} castHoldSync(); if(G){ const w=UI.wkres; if(w)G.wkHold={from:w.from,to:w.to,rk0:w.rk0}; else delete G.wkHold; } rdgStampSafe(); return true; }
/* 능력치 지문(엔진 22d_edited): 정상 저장이 문자열로 만들기 직전에 적는다. 불러올 때 saveCheck가 이주 전 원본과 맞춰 본다 */
function rdgStampSafe(){ try{ if(G)rdgStamp(G); }catch(e){} }
/* 직접 넣은 사진(G.cimg·cimgO, base64 수백 KB~수 MB)은 거의 바뀌지 않는다: 사진 묶음 JSON은 바뀔 때만 다시 만들고, 나머지만 문자열화해 뒤에 잇는다(성능 11-18, IndexedDB로 가는 큰 세이브).
   사진이 작으면(256KB 미만) 예전처럼 한 번에. 사진 키가 JSON 맨 뒤로 갈 뿐 내용은 같다 */
/* uiSaveSync runs on actual career changes, outside save formatting and
   temporary engine previews. Keep the photo revision and DOM token sequences
   monotone, so pending work can never match a previous slot by accident. */
function dropPriorScreenCaches(){
  const stale=c=>c?.g&&c.g!==G;
  for(const k of ['_atC','_atS','_trk','_ntP'])if(stale(UI[k]))UI[k]=null;
  if(stale(_covC))_covC=null;
  if(stale(_fenceEffC))_fenceEffC={};
  if(stale(_lgR))_lgR={k:null};
  if(stale(_msMemo))_msMemo={g:null,r:null,m:null};
  if(stale(_tnA))_tnA={k:null,re:null,m:null};
  if(stale(_imgC))_imgC={g:null,v:_imgC.v,o:{},s:'',t:{}};
  if(stale(officeBook))officeBook=null;
  if(stale(collegeBook))collegeBook=null;
  if(FACE_VIEW_G!==G){ FACE_VIEWS.clear(); FACE_VIEW_KEYS.clear(); FACE_VIEW_G=null; }
}

const IMG_KS=['cimg','cimgO','patchImages']; let _imgC={g:null,v:0,o:{},s:'',t:{}};
function imgBig(){ if(!G)return false; let n=0; for(const k of IMG_KS){ const M=G[k]; if(M&&typeof M==='object')for(const x in M){ const v=M[x]; n+=typeof v==='string'?v.length:0; } } return n>=262144; }
/* the photo texts, rebuilt only when a photo changed (t: text per key, s: the joined tail of the save text) */
function imgCache(){ const C=_imgC; let same=C.g===G; if(same)for(const k of IMG_KS){ const M=G[k], O=C.o[k]; if(!M!==!O){ same=false; break; } if(!M)continue; const ks=Object.keys(M); if(ks.length!==Object.keys(O).length||ks.some(x=>M[x]!==O[x])){ same=false; break; } }
  if(!same){ const o={},T={}; let t=''; for(const k of IMG_KS){ const M=G[k]; if(M===undefined)continue; o[k]=M&&typeof M==='object'?{...M}:M; const x=JSON.stringify(M); T[k]=x; t+=','+JSON.stringify(k)+':'+x; } _imgC={g:G,v:C.v+1,o,s:t,t:T}; } return _imgC; }
function prepImg(){ if(!imgBig())return null; const C=imgCache(); const R={}; for(const k in G)if(!IMG_KS.includes(k))R[k]=G[k]; return {rest:JSON.stringify(R),img:C.s,iv:C.v}; }
/* The save text as pieces (cafe 12-12 long save): one per top-level key of G, in the order prepG() writes them (big photos last, cached).
   prepG() === '{' + keys.map((k,i)=>JSON.stringify(k)+':'+text(i)).join(',') + '}'. Call after prepSides().
   gKeys() lists the keys and the first character of each text from the values alone (JSON.stringify skips undefined, functions and
   symbols; nothing in a save has toJSON), so the save Worker can start before the texts exist. */
function gKeys(){ const big=imgBig(), keys=[], first=[], fc=v=>v===null?'n':Array.isArray(v)?'[':typeof v==='object'?'{':typeof v==='string'?'"':'x', skip=v=>v===undefined||typeof v==='function'||typeof v==='symbol';
  for(const k in G){ if(big&&IMG_KS.includes(k))continue; const v=G[k]; if(skip(v))continue; keys.push(k); first.push(fc(v)); }
  let img=null; if(big){ const C=imgCache(); img={keys:[],iv:C.v}; for(const k of IMG_KS){ if(G[k]===undefined||C.t[k]===undefined)continue; img.keys.push(k); keys.push(k); first.push(C.t[k][0]); } }
  return {keys,first,img}; }
function gText(P,i){ const k=P.keys[i]; return P.img&&P.img.keys.includes(k)?imgCache().t[k]:JSON.stringify(G[k]); }
function gParts(){ const P=gKeys(); P.txt=P.keys.map((k,i)=>gText(P,i)); return P; }
function prepJoin(P){ return P.rest.length>2?P.rest.slice(0,-1)+P.img+'}':'{'+P.img.slice(1)+'}'; } /* 무적 선수의 기용 기록(use·l10)도 지우지 않는다: 시상·기록에 쓰인다(검수 11-06) */
/* 12-12 save size: the deflated text is the column layout of 00z_save_pack (svcPack, lossless, about a third smaller); the LZ fallback stays plain */
const svcJ=j=>typeof svcPack==='function'?svcPack(j,true):j;
function packJ(j){ if(ZOK){ try{ return z15(fflate.deflateSync(new TextEncoder().encode(svcJ(j)),{level:6})); }catch(e){ ZERR=String(e&&e.message||e); } } return LZString.compressToUTF16(j); } /* deflate가 실패하면 예전 LZ로 저장 */
/* the same packing on this thread (no Worker, or a failed one): pieces go through svcPiece and a streaming deflate, one at a time.
   P from gKeys() or gParts(); a text already used (or never made) is made again from G, which does not change inside this synchronous call */
function packPartsSync(P,knownHash){
  const get=i=>{
    const t=P.txt?.[i];
    if(P.txt)P.txt[i]=null;
    return t??gText(P,i);
  };
  function run(pack,hash){
    const enc=new TextEncoder(), out=[];
    const d=new fflate.Deflate({level:6},c=>out.push(c));
    const H=hash==null?svcH():null;
    if(H)svcHAdd(H,'{');
    d.push(enc.encode(svcPre(pack)));
    for(let i=0;i<P.keys.length;i++){
      const piece=svcPiece(H,i,P.keys[i],get(i),pack);
      if(piece==null)return null;
      d.push(enc.encode(piece));
    }
    if(H)svcHAdd(H,'}');
    d.push(enc.encode(svcEnd(pack)),true);
    let n=0;
    for(const chunk of out)n+=chunk.length;
    const bytes=new Uint8Array(n);
    n=0;
    for(const chunk of out){ bytes.set(chunk,n); n+=chunk.length; }
    return {s:z15(bytes),h:hash??svcHEnd(H)};
  }
  // A retry regenerates previously consumed pieces. Hash those texts afresh.
  return run(svcTop(P.keys,P.first),knownHash)||run(false);
}
/* Fingerprint of a save text (12-12 long save): the "same as the last save" memory keeps this 64-bit hash plus length, not the text.
   Streaming (svcHAdd over pieces gives the same value as over the joined text); copied into the save Worker with toString */
function svcH(){ return [-2128831035,623249553,0]; }
function svcHAdd(H,s){ let a=H[0],b=H[1]; const n=s.length; for(let i=0;i<n;i++){ const c=s.charCodeAt(i); a=Math.imul(a^c,16777619); b=Math.imul(b^c,1540483477); b^=b>>>15; } H[0]=a; H[1]=b; H[2]+=n; }
function svcHEnd(H){ return (H[0]>>>0).toString(36)+'.'+(H[1]>>>0).toString(36)+'.'+H[2]; }
function svcHash(s){ const H=svcH(); svcHAdd(H,s); return svcHEnd(H); }
const svFp=j=>svcHash(j);
function packG(){ return packJ(prepG()); }
function unpack(s){ if(!s)return null; try{ const txt=s[0]==='{'?s:s[0]===ZMK?new TextDecoder().decode(fflate.inflateSync(unz15(s))):LZString.decompressFromUTF16(s); const g=typeof svcOpen==='function'?svcOpen(JSON.parse(txt)):JSON.parse(txt); return g&&!saveCheck(g)?g:null; }catch(e){ return null; } }
let SAVE_ERR='';
function setSaveError(text){
  if(SAVE_ERR===text)return;
  SAVE_ERR=text;
  if(typeof saveStatusUpdate==='function')saveStatusUpdate();
}
function saveWriteMessage(e,where){
  const quota=e?.name==='QuotaExceededError'||e?.name==='NS_ERROR_DOM_QUOTA_REACHED';
  const backup=quota&&G?' 창을 닫기 전에 ‘파일로 내보내기’로 백업하세요.':'';
  return (quota?'브라우저 저장 공간이 가득 차 저장하지 못했습니다.':where)+' 마지막 정상 저장은 그대로입니다.'+backup;
}
/* Debounce button presses, but still request a checkpoint every 12 s during a run.
   A slow Worker may be compressing for several seconds. Queue only the next request,
   not another copy of the save. A due request samples G when the Worker is free.
   saveNow / pagehide cancel that request and supersede any in-flight result (_svSeq). */
const SV_MAX=12000;
let _svT=null, _svAuto=false, _svCost=0;
const svIdle=()=>Math.round(Math.min(3000,Math.max(700,_svCost*5)));
function svCancel(){
  if(_svT)clearTimeout(_svT.timer);
  _svT=null;
}
function svSchedule(idle=svIdle()){
  if(!G)return;
  if(_svT&&_svT.game!==G)svCancel();
  if(_svT?.due)return;
  // An outstanding navigation save can otherwise repack the pre-run
  // state as the worker starts. Preserve the same hard checkpoint deadline.
  if(UI.advRun?.worker&&!UI.advRun.accepted)idle=SV_MAX;
  const now=Date.now(), first=_svT?_svT.first:now;
  svCancel();
  const job=_svT={game:G,first,due:false};
  job.timer=setTimeout(()=>{
    if(_svT!==job)return;
    job.due=true;
    if(!_svAuto)svKick(job);
  },Math.max(0,Math.min(idle,first+SV_MAX-now)));
}
function svKick(job){
  job.deferred=false;
  const go=async()=>{
    if(_svT!==job)return;
    if(UI.advRun?.partial){ job.deferred=true; return; }
    _svT=null;
    if(G!==job.game)return;
    _svAuto=true;
    try{ await saveStoreAsync(); }
    finally{
      _svAuto=false;
      if(_svT?.due)svKick(_svT);
    }
  };
  try{
    if(typeof requestIdleCallback==='function'){ requestIdleCallback(go,{timeout:1500}); return; }
  }catch(e){}
  go();
}
function saveDayHooks(){
  G.stops=G.stops||[];
  tutTick();
  try{ guideMailTick(); }catch(e){}
}
function save(){
  if(!G)return;
  // Confirming a calendar request also calls save(). Fast runs have not
  // advanced yet. The day hooks belong to the first completed date, on
  // whichever thread simulates it, and never to an unfinished slice.
  const run=UI.advRun;
  if(!run?.fast||run.began&&!run.partial)saveDayHooks();
  svSchedule();
}
function saveNow(){
  if(UI.advRun?.partial)advBeforeSave();
  if(G&&!_saveGStage){ G.stops=G.stops||[]; tutTick(); }
  svCancel();
  return saveStore();
}
function saveFlush(event){
  if(UI.advRun?.partial)advBeforeSave();
  if(UI.advRun?.worker){
    const R=UI.advRun;
    R.flush=true;
    advRunStop(R);
    // A running worker cannot hand back an unfinished day synchronously.
    if(event?.type==='beforeunload'&&R.started){
      event.preventDefault();
      event.returnValue='';
    }
  }
  const h0=G&&JSON.stringify(G.castHold||null);
  try{ castHoldSync(); }catch(e){}
  if(_svT||_svBusy||_svFail||(G&&JSON.stringify(G.castHold||null)!==h0)){
    svCancel();
    saveStore();
  }
}
try{ window.addEventListener('pagehide',saveFlush); document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden')saveFlush(); }); window.addEventListener('beforeunload',saveFlush); }catch(e){}
/* 저장 순번: 늦게 끝난 몰아 저장(비동기)이 그사이 바로 저장한 더 새 상태를 덮지 않게 한다 */
let _svSeq=0, _svBusy=false, _svFail=false;
function slotInfo(){ return Object.assign({tid:G.user,name:slotClubName(G)||tname(G.user),date:dstr(G.day),day:G.day,y:G.year,at:Date.now(),over:!!G.gameOver},G.wid?{wid:G.wid}:{}); } /* day·wid: 기기 옮기기로 받은 저장이 같은 게임의 어느 슬롯보다 앞인지 비교(카페 11-17 계정 연동 문의) */
/* 성공(true)은 같은 슬롯을 다시 읽어 방금 쓴 내용과 같을 때만(검수 11-06: 저장 실패인데 성공 안내)
   exp: 쓰기 직전 기대하는 판번호. 이 탭이 연 슬롯이면 SLOT_REV, 빈 슬롯에 새로 쓰는 복사는 0.
   순서(검수 11-09 #3: 두 탭이 같은 판번호를 확인하고 둘 다 성공): 목록을 새로 읽어 판번호 확인 → 목록에 새 판번호를 먼저 적어 슬롯을 차지 → 본문 쓰기 → 목록·본문이 여전히 이 탭 것인지 다시 확인.
   차지한 뒤에는 다른 탭이 판번호가 달라 쓰지 않으므로 그 탭의 본문을 덮지 않는다. 본문 쓰기가 실패하면 목록을 되돌린다 */
function writeSlot(n,data,info,exp,options={}){
  try{return writeSlotInner(n,data,info,exp,options);}
  finally{if(typeof saveStatusUpdate==='function')saveStatusUpdate();}
}
function writeSlotInner(n,data,info,exp,options){if(options.valid&&!options.valid())return false; const own=n===curSlot()&&exp==null; if(own)exp=SLOT_REV;
  const confl=()=>{ if(own){ if(!SAVE_CONFL){ try{ toast('다른 탭(창)에서 이 슬롯을 더 최근에 저장했습니다. 이 탭의 진행은 저장하지 않습니다. 남기려면 설정의 "빈 슬롯에 따로 저장"을, 최신 저장을 보려면 처음 화면의 이어하기를 누르세요.',{error:true}); }catch(e){} } SAVE_CONFL=true; SAVE_ERR='다른 탭(창)에서 이 슬롯을 더 최근에 저장해, 이 탭의 진행은 저장하지 않았습니다. 이 탭 진행을 남기려면 "빈 슬롯에 따로 저장"이나 파일로 내보내기를 하세요.'; } else SAVE_ERR=`슬롯 ${n}에 다른 탭(창)이 그사이 저장해 쓰지 않았습니다.`; return false; };
  const full=e=>{setSaveError(saveWriteMessage(e,'브라우저 저장소에 기록하지 못했습니다.'));return false;};
  if(own&&SAVE_CONFL)return confl();
  try{ const m=meta(), old=m.slots[n]?{...m.slots[n]}:null, act0=m.active, b0=sbGet(n); if(old&&old.lock){ SAVE_ERR=`슬롯 ${n}은(는) 보관 슬롯이라 덮어쓰지 않습니다. 보관을 풀어야 쓸 수 있습니다.`; return false; } /* 보관 슬롯은 자동 저장·덮어쓰기가 절대 쓰지 않는다(플레이테스트 3) */ if(revOf(m,n)!==exp)return confl();
    if(old?.pending||old?.deleting||SB_PEND.has(n)){SAVE_ERR='이 슬롯의 이전 저장 또는 삭제가 아직 확정되지 않았습니다. 잠시 뒤 다시 시도하세요.';return false;}
    if(old?.idb&&b0==null&&!options.lost&&!(own&&SLOT_NEW)){SAVE_ERR='보조 저장소에서 최신 본문을 읽지 못해 덮어쓰지 않았습니다.';return false;}
    if(own&&!SLOT_NEW&&SLOT_TAG!==sbTag(old))return confl();
    if(Object.prototype.hasOwnProperty.call(options,'body')&&options.body!==b0)return confl();
    info=Object.assign({},info,{rev:revNext(exp)});delete info.pending;delete info.fail;delete info.idb;delete info.idbKey;delete info.idbCommit;
    if(old&&old.memo!=null&&info.memo==null&&!options.replace&&!(own&&SLOT_NEW))info.memo=old.memo;
    const key=sbPrefix(n)+sbToken(info.rev);info.writeKey=key;const c={n,rev:info.rev,info,old,active:act0,activate:own||!!options.activate,own,body0:b0,ls0:sbLsGet(n),data,key,commit:key+':commit',options,error0:SAVE_ERR};
    m.slots[n]={...info,pending:{old,key,commit:c.commit}};SB_CTX.set(n,c);sbHoldWriter(c);
    if(!setMeta(m)){ SB_CTX.delete(n);setSaveError(saveWriteMessage(_metaWriteErr,'저장 목록을 기록하지 못했습니다.')); return false; }
    /* 판번호를 확인한 뒤 차지하기 전에 다른 탭이 저장을 끝냈으면 본문이 바뀌어 있다: 그 본문을 덮지 않고 충돌로 본다. 목록은 그 본문 기준으로 고치고 새 판번호를 남겨 옛 판번호 탭도 막는다(검수 11-09zr #1: 두 탭 모두 성공) */
    if(!sbOwn(c)){SB_CTX.delete(n);return confl();}
    if(sbBaseGet(n,old)!==b0||sbLsGet(n)!==c.ls0){slotFix(n,c.rev,sbLsGet(n)??sbBaseGet(n,old));SB_CTX.delete(n);return confl();}
    SAVE_ERR_SB=''; if(!sbSet(n,data,c)){sbUndo(c,true);SB_CTX.delete(n);if(SAVE_ERR_SB){ setSaveError(SAVE_ERR_SB); return false; } return full(c.writeError); }
    const mine=sbOwn(c);if(!mine)return confl();if(sbGet(n)!==data){sbUndo(c,true);return full();}
    if(own){SLOT_REV=info.rev;SLOT_TAG=key;SLOT_NEW=false;}if(!SB_PEND.has(n))setSaveError('');return true;}catch(e){return full(e);}}
/* 외부에서 가져오기·복사·슬롯 변경은 이 약속이 true로 끝난 뒤에만 화면과 활성 게임을 바꾼다. */
async function writeSlotConfirmed(n,data,info,exp,options={}){n=+n;if(SB_PEND.has(n)&&!await sbSettle(n))return false;
  if(meta().slots[n]?.pending||meta().slots[n]?.deleting){SAVE_ERR='다른 탭의 저장 또는 삭제가 아직 확정되지 않아 덮어쓰지 않았습니다.';return false;}
  if(sbFlag(meta(),n)&&!options.lost&&!await sbCommitted(n)){SAVE_ERR='최신 저장 본문을 읽지 못해 덮어쓰지 않았습니다.';return false;}
  if(options.valid&&!options.valid())return false;if(!writeSlot(n,data,info,exp,options))return false;const stamp=sbStamp(meta().slots[n]);if(!await sbSettle(n))return false;
  const z=await sbCommitted(n);return !!(z&&sbStamp(z.info)===stamp&&z.body===data);}
async function saveCurrentConfirmed(){ return !G||!!(await saveCurrentSnapshot()); }
async function saveCurrentSnapshot(){
  const g=G,n=curSlot();
  if(!g)return null;
  for(let attempt=0;attempt<2;attempt++){
    if(!saveNow())return null;
    const j=prepG();
    if(!await sbSettle(n)||G!==g||curSlot()!==n)return null;
    const z=await sbCommitted(n);
    // Reading the body and commit receipt can yield again. Never mark or retry a different game.
    if(!z||G!==g||curSlot()!==n||prepG()!==j)return null;
    const disk=unpack(z.body);
    if(disk&&JSON.stringify(disk)===j){
      _svJ=svFp(j); _svN=n; _svP=null;
      return {body:z.body,game:disk};
    }
    // A restored game marked by svMark can still differ from disk. Force one fresh write.
    svDrop(n);
  }
  return null;
}
/* 목록 항목을 지금 본문 기준으로 고친다(판번호 r이 그대로일 때만). 본문이 없으면 항목을 뺀다 */
function slotFix(n,r,body){try{const m=meta();if(revOf(m,n)!==r)return;const row=m.slots[n]||{},ls=sbLsGet(n),prior=row.pending?.old||row.deleting?.old||row,raw=body??ls??sbBaseGet(n,prior),h=unpack(raw),memo=row.memo;if(h){m.slots[n]=Object.assign(slotInfoOf(h),{rev:r},row.writeKey?{writeKey:row.writeKey}:{},memo!=null?{memo}:{},row.lock?{lock:true}:{},ls==null&&prior.idb?{idb:true,idbKey:prior.idbKey,idbCommit:prior.idbCommit}:{});if(prior.idb&&ls==null){SB.set(n,raw);SB_REV.set(n,sbStamp(m.slots[n]));}else sbForget(n);}else delete m.slots[n];setMeta(m);}catch(e){}}
/* 바뀐 것이 없으면 쓰지 않는다: 진행 없이 처음 화면으로 나간 탭이 판번호를 올려 다른 탭 저장을 막지 않게(검수 11-09 #7) */
/* 같은 상태 기억(_svJ)은 저장이 확정된 뒤에만 바꾼다. IndexedDB로 쓰는 중이면 _svP(확정 대기)로 두고, 실패하면 기억을 지워 같은 상태라도 다시 쓴다(외부 검수 11-17 P1) */
let _svJ=null, _svN=null, _svP=null, _svWarn=false; function svMark(){ _svJ=G?gFp():null; _svN=curSlot(); _svP=null; }
/* svFp(prepG()) without making the whole text: one piece at a time (boot of a long save) */
function gFp(){ return prepSides()?gPartsHash(gKeys()):svFp(JSON.stringify(G)); }
function gPartsHash(P){
  const H=svcH();
  svcHAdd(H,'{');
  for(let i=0;i<P.keys.length;i++){
    svcHAdd(H,(i?',':'')+JSON.stringify(P.keys[i])+':');
    svcHAdd(H,P.txt?.[i]??gText(P,i));
  }
  svcHAdd(H,'}');
  return svcHEnd(H);
}
function svSame(n,j){ return (j===_svJ&&n===_svN&&slotHas(n))||(!!_svP&&_svP.n===n&&_svP.j===j&&SB_PEND.has(n)); } /* 같은 상태를 쓰는 중이면 겹쳐 쓰지 않는다(결과는 확정 대기가 알린다) */
function svDone(n,j){ if(!SB_PEND.has(n)){ _svJ=j; _svN=n; _svP=null; return; } const p=_svP={n,j}; sbSettle(n).then(ok=>{ if(_svP!==p)return; _svP=null; if(ok){ _svJ=j; _svN=n; } else svDrop(n); }); }
function svDrop(n){ if(_svN===n)_svJ=null; if(_svP&&_svP.n===n)_svP=null; if(n===curSlot())_svFail=true; } /* 확정 실패: 같은 상태라도 다시 쓰고, 탭을 숨길 때도 다시 시도한다 */
function savePend(){ return !!G&&!SAVE_CONFL&&SB_PEND.has(curSlot()); }
/* 처음 화면·슬롯 전환처럼 저장이 확정돼야 하는 곳: IndexedDB 쓰기가 끝나지 않았으면 기다렸다 fn을 다시 부른다(기다리면 true). 실패·무응답이면 넘어가지 않고 알린다 */
function saveHold(fn,what){ if(!savePend())return false; if(UI._svHold)return true; UI._svHold=true; const n=curSlot(); let fin=false;
  const end=ok=>{ if(fin)return; fin=true; UI._svHold=false; if(ok&&!SB_PEND.has(n)){ fn(); return; } if(!ok&&!SAVE_ERR)SAVE_ERR='보조 저장소(IndexedDB) 저장이 끝나지 않았습니다. 잠시 뒤 다시 시도하거나 파일로 내보내기로 백업하세요.'; const msg=`지금 게임(${G?dstr(G.day):''})의 저장이 확정되지 않아 ${what||'넘어가지'} 않았습니다. ${SAVE_ERR||''}`.trim(); UI.slotMsg=msg; try{ toast(msg); }catch(e){} try{ render(); }catch(e){} };
  sbSettle(n).then(end,()=>end(false)); setTimeout(()=>end(false),8000); return true; }
function saveStore(){ if(!G)return false;
  // Includes a late synchronous fallback if the compression worker failed.
  if(UI.advRun?.partial)advBeforeSave();
  const n=curSlot(); ++_svSeq; _svBusy=false; const same=()=>{ _svFail=false; _svWarn=false; if(!SAVE_CONFL&&!SB_PEND.has(n))setSaveError(''); return true; };
  if(!ZOK){ const j=prepG(), h=svFp(j); if(svSame(n,h))return same(); const pk=packJ(j), ok=writeSlot(n,pk,slotInfo()); if(ok){ svDone(n,h); try{ rpAfterSave(n,pk); }catch(e){} } _svFail=!ok; return ok; }
  prepSides();
  const P=gParts(), hash=gPartsHash(P);
  if(svSame(n,hash))return same();
  let r=null; try{ r=packPartsSync(P,hash); }catch(e){ ZERR=String(e&&e.message||e); } if(!r){ const j=prepG(); r={s:LZString.compressToUTF16(j),h:svFp(j)}; }
  const ok=writeSlot(n,r.s,slotInfo()); if(ok){ svDone(n,r.h); try{ rpAfterSave(n,r.s); }catch(e){} } _svFail=!ok; return ok; }
function saveAutoResult(ok){
  _svFail=!ok;
  if(ok)_svWarn=false;
  else if(!SAVE_CONFL&&!_svWarn){ _svWarn=true; try{ toast(`자동 저장에 실패했습니다. ${SAVE_ERR}`,{error:true}); }catch(e){} }
  return ok;
}
async function saveStoreAsync(){ if(!G)return; if(!ZOK||!zWorker())return saveAutoResult(saveStore()); const t0=performance.now(); const n=curSlot(), seq=++_svSeq, g=G, info=slotInfo();
  // Compression can finish on a different game day. Freeze restore keys with the slot header.
  const saved={day:info.day,year:info.y,name:info.name,user:info.tid,wid:info.wid,cal:{draft:g.cal?.draft},fa:{openDay:g.fa?.openDay}};
  prepSides(); _svBusy=true; let data=null, h=null;
  const W=packPartsWorker(); let tm=performance.now()-t0; /* a piece that does not round-trip (or a Worker error) falls back to saveStore() below: packed or plain on this thread */ if(!W){ _svBusy=false; return saveAutoResult(saveStore()); } try{ const r=await W; if(r&&typeof r.s==='string'&&r.s[0]===ZMK){ data=r.s; h=r.h; } }catch(e){ _zIV=-1; }
  if(seq===_svSeq&&G===g&&h!=null&&svSame(n,h)){ _svBusy=false; _svFail=false; _svWarn=false; if(!SAVE_CONFL&&!SB_PEND.has(n))setSaveError(''); return true; } /* nothing changed since the last save */
  if(SB_PEND.has(n)){ try{ await sbSettle(n); }catch(e){} } /* 앞 저장(IndexedDB 확정)이 끝나길 기다렸다 쓴다: 겹치면 '확정되지 않았습니다'로 실패해 실패 안내와 동기 저장이 뒤따랐다(성능 11-18) */
  if(seq!==_svSeq)return; _svBusy=false; if(G!==g)return; let ok; const t1=performance.now(); if(data==null)ok=saveStore(); else if((ok=writeSlot(n,data,info))){ svDone(n,h); try{ rpAfterSave(n,data,saved); }catch(e){} } tm+=performance.now()-t1; _svCost=_svCost?_svCost*.5+tm*.5:tm; /* 화면 스레드에서 쓴 시간(문자열화·쓰기) */
  return saveAutoResult(ok); } /* Notify once per failure streak, including on the synchronous fallback. */
function slotRecover(n,g,body,m0){ if(m0.slots[n])return m0; try{ const m=meta(); if(m.slots[n]||sbGet(n)!==body)return m0;
  const r=revNext(0); m.slots[n]=Object.assign(slotInfoOf(g),{rev:r}); if(!slotHas(m.active))m.active=n;
  if(!setMeta(m))return m0;
  if(revOf(meta(),n)!==r)return m0;
  if(sbGet(n)!==body){ slotFix(n,r); return m0; }
  return m;
 }catch(e){ return m0; } }
function load(){ const m=meta();
  try{ const old=SaveStore.get(SAVE); if(old&&!SLOT_IDS.some(n=>m.slots[n]&&unpack(sbGet(n)))){ const g=unpack(old); if(g){ /* 목록에 본문 없는 항목만 남아 있어도 구형 세이브를 옮긴다(검수 11-09zr #11) */ /* 목록만 비고 슬롯 본문이 남아 있으면 그 본문을 목록에 다시 올리고, 구형 세이브는 빈 슬롯으로 옮긴다(검수 11-07: 슬롯 1을 덮어씀) */ let act=null; for(const n of SLOT_IDS){ if(!slotHas(n))continue; const h=unpack(sbGet(n)); if(h){ if(!m.slots[n])m.slots[n]=slotInfoOf(h); if(act==null)act=n; } }
    const to=SLOT_IDS.find(n=>!slotHas(n)); if(act!=null&&!slotHas(m.active))m.active=act; try{ if(to==null)throw 0; SaveStore.set(slotKey(to),old); /* 이미 압축된 형식이면 그대로 옮긴다(다시 압축하면 다음 실행에서 못 연다) */ if(unpack(sbGet(to))){ m.slots[to]=slotInfoOf(g); if(act==null)m.active=to; if(setMeta(m))SaveStore.remove(SAVE); } }catch(e){ if(act!=null)setMeta(m); }
    if(act==null){ CUR_SLOT=m.slots[m.active]?m.active:(to||1); slotRevSync(CUR_SLOT,m); return g; } } } }catch(e){} /* 새 슬롯을 읽을 수 있을 때만 원본을 지우고, 못 옮겨도 읽은 원본으로 이어서 시작한다(검수 11-06) */
  /* 활성 슬롯 본문이 없거나 손상됐으면 본문이 남은 다른 슬롯을 연다. 못 연 슬롯은 이유를 처음 화면에 보인다(검수 11-09 #9·#11·#12·#14) */
  CUR_SLOT=null; for(let n;(n=contSlot(m))!=null;){ let g=null,body=null; try{ body=sbGet(n); g=unpack(body); }catch(e){} if(g){ const fixed=slotRecover(n,g,body,m); CUR_SLOT=n; slotRevSync(n,fixed);slotRollbackNotice(n,g);return g; } slotBad(n,'저장 본문을 읽을 수 없습니다'); UI.slotMsg=`슬롯 ${n}을(를) 불러오지 못했습니다. 저장 본문이 손상됐습니다. 내보내기 백업이 있으면 그걸로 가져오세요.`; } return null; }
function slotRollbackNotice(n,g){if(meta().slots[n]?.fail){UI.slotMsg=`슬롯 ${n}의 최근 저장이 실패해 마지막으로 확정된 ${dstr(g.day)} 진행을 열었습니다.`;try{toast(UI.slotMsg);}catch(e){}return UI.slotMsg;}return '';}
function slotSize(n){ try{ const s=sbGet(n); return s?Math.round(s.length*2/1024):0; }catch(e){ return 0; } }
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=s=>document.querySelector(s);
const hand=p=>p.isP?`${p.th}투`:`${p.th}투${p.bt}타`;
/* cafe 12-16: player info shows the pitcher delivery (오버핸드·스리쿼터·사이드암·언더핸드, 48_sim_traits pitchDelivery: seeded per id, no main R()) */
const handFull=p=>p&&p.isP&&typeof pitchDelivery==="function"&&typeof DELIVERY_LABEL!=="undefined"?`${p.th}투${p.bt?p.bt+"타":""} ${DELIVERY_LABEL[pitchDelivery(p)]||""}`.trim():hand(p);
const recStr=r=>`${r.w}승 ${r.l}패${r.t?` ${r.t}무`:''}`;
/* 결과를 먼저 계산해 둔 우리 경기: 실시간 진행 중이거나 중계를 끝까지 보기(또는 닫기) 전에는 그 경기를 돌려준다. 결과(전적·순위·날짜 띠 점수)는 그동안 감춘다 */
function spoilG(){ if(!G)return null; if(G.live){ const g=G.games[G.live.i]; return g&&G.live.upto<g.line.a.length+g.line.h.length?g:null; }
  if(G.castHold&&castHoldIdx(G.castHold)<0)delete G.castHold; /* 잘못된 중계 위치(음수·없는 경기)는 버린다(검수 11-09zzc #9) */
  if(!UI.cast&&!UI.castRet&&G.castHold&&!UI.title){ const H=G.castHold; UI.cast={g:castHoldIdx(H),k:H.k,play:H.play!==false,pre:H.pre?1:0,spd:[1,1.5,2,3].includes(H.spd)?H.spd:1,mode:castPace(H.mode),hold:1,...(H.pi>0?{pitch:{k:H.k,shown:H.pi}}:{})}; if(H.cw&&G.cwS&&G.cwS.id===H.cw)UI.cwAfter=H.cw; setTimeout(()=>{ try{ render(); }catch(e){} },0); } /* 새로고침해도 보던 중계를 그 장면·재생 상태 그대로 다시 열어 결과를 숨긴다(검수 11-06, 11-09zzc #6·#7·#8·#10) */
  const c=UI.cast||UI.castRet||(G.castHold&&UI.title?{g:castHoldIdx(G.castHold),k:G.castHold.k,hold:1}:null), g=c&&G.games[c.g]; if(!g||!c.hold||c.fin)return null; if(c.k>=(g.pbp||[]).length){ c.fin=true; delete G.castHold; return null; } return g; } /* 끝 장면에 한 번 닿으면 되감아도 공개 상태 */
/* 저장된 중계 위치의 경기 번호: 경기 id(gid)로 찾는다(같은 날 두 경기). 장면 번호가 범위 밖이면 -1 */
function castHoldIdx(H){ const i=H&&H.gid!=null?(G.games||[]).findIndex(x=>x.gid===H.gid):H?H.g:-1, g=G.games&&G.games[i]; return g&&Number.isInteger(H.k)&&H.k>=0&&H.k<=(g.pbp||[]).length?i:-1; }
/* A tiebreaker or playoff fixture can give away the final regular-season result.
   Suppress only the later UI schedule until the held broadcast is finished. */
function spoilFinalSchedule(d,sg){ return d>G.cal?.end&&(sg===undefined?spoilG():sg)?.day===G.cal.end; }
function liveHidden(){ return !!spoilG(); }
/* 중계로 볼 경기 날 기사(맞대결·기록·팬 글)는 중계를 마칠 때까지 따로 두었다가(G._nh, 저장에도 남는다) 끝나면 제자리로. render마다 확인 */
function spoilNews(){ if(!G||!G.news)return; const sg=spoilG();
  if(sg){ const h=G.news.filter(n=>n.d>=sg.day); if(h.length){ G._nh=[...(G._nh||[]),...h]; G.news=G.news.filter(n=>n.d<sg.day); } } /* 숨긴 뒤 새로 생긴 당일 기사도(검수 11-09zzc #12) */
  else if(!sg&&G._nh){ G.news=[...G._nh,...G.news].sort((a,b)=>(b.id||0)-(a.id||0)); G._nh=null; }
  /* 결과가 든 소식(동석 보고 등, sgid)도 같은 방식으로 따로 둔다(검수 11-09zzc #11) */
  if(sg&&G.mail){ const h=G.mail.filter(m=>m.sgid!=null&&m.sgid===sg.gid||gpBriefHeld(m,sg)); if(h.length){ G._mh=[...(G._mh||[]),...h]; G.mail=G.mail.filter(m=>!h.includes(m)); } }
  else if(!sg&&G._mh){ G.mail=[...G._mh,...G.mail]; G._mh=null; } }
function myRec(){ const r=Object.assign({},G.sea.rec[G.user]); const g=spoilG(); if(g){ if(!/차전/.test(g.kind||'')){ if(g.res==='승')r.w--; else if(g.res==='패')r.l--; else r.t--; } } return r; }
function myRank(){ return liveHidden()?'-':userRank(); } /* 결정전 결과 반영(검수 11-09zn) */
/* 중계로 볼 정규시즌 경기는 순위표·일정표에서도 중계를 마칠 때까지 빼고 그린다(달력과 같게, 검수 11-09l). 그리는 동안만 전적·경기 목록을 바꿔 끼운다 */
function spoilStand(fn){ return viewMemoHold(()=>spoilStand0(fn)); } /* records change for a moment: no read memo */
function spoilStand0(fn){ const g=spoilG(), S=G&&G.sea; if(!g||/차전/.test(g.kind||'')||!S||!S.rec||!S.rec[g.home]||!S.rec[g.away])return fn();
  const o={rec:S.rec,tl:S.tl,rh:S.rh,ulog:S.ulog}, h=g.home, a=g.away, sg=Math.sign(g.hs-g.as), cut=(L,f)=>{ let i=-1; L.forEach((x,j)=>{ if(f(x))i=j; }); return i<0?L:L.filter((_,j)=>j!==i); };
  S.rec=o.rec.map(x=>Object.assign({},x)); if(sg>0){ S.rec[h].w--; S.rec[a].l--; } else if(sg<0){ S.rec[a].w--; S.rec[h].l--; } else { S.rec[h].t--; S.rec[a].t--; }
  if(o.tl)S.tl=o.tl.map((L,t)=>t===h||t===a?cut(L||[],x=>x[5]===g.day&&x[4]===(t===h?a:h)&&x[1]===(t===h?g.hs:g.as)&&x[2]===(t===h?g.as:g.hs)):L);
  if(o.rh)S.rh=o.rh.filter(s=>s[0]<g.day); if(o.ulog)S.ulog=cut(o.ulog,x=>x.gid!=null&&g.gid!=null?x.gid===g.gid:x.d===g.day&&x.h===h&&x.a===a); /* 같은 날 두 경기는 경기 id로(검수 11-09zzc #17) */
  try{ return fn(); } finally{ for(const k in o)if(o[k]!==undefined)S[k]=o[k]; } }
const ICO={
  help:'<svg class="ico ico-help" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.5"/><path d="M9.1 9.2a2.95 2.95 0 0 1 5.84.54c0 2.4-2.94 2.4-2.94 4.06"/><circle cx="12" cy="17" r="1.15" fill="currentColor" stroke="none"/></svg>',
  info:'<svg class="ico ico-info" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="8.5"/><path d="M10 9.5v4.3"/><circle cx="10" cy="6.25" r="1.07" fill="currentColor" stroke="none"/></svg>',
  full:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',cal:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',mail:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/></svg>',brief:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12h.01"/><path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M22 13a18.15 18.15 0 0 1-20 0"/><rect width="20" height="14" x="2" y="6" rx="2"/></svg>',users:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/></svg>',trophy:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"/><path d="M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"/><path d="M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"/><path d="M4 22h16"/><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/><path d="M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"/></svg>',wallet:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>',ff:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/></svg>'};
const wide=()=>typeof matchMedia!=='undefined'&&matchMedia('(min-width:980px)').matches;
/* Display only. Grade bands shared by numeric chips, plain text, bars and charts.
   The second cutoff in each row is the equivalent displayed 20–80 grade.
   Use the displayed estimate, never the player's hidden ability. */
const FO_GRADES=[
  [80,68,'var(--grade-80)','최상'],[70,60,'var(--grade-70)','우수'],
  [55,50,'var(--grade-55)','양호'],[40,41,'var(--grade-40)','보통'],[0,0,'var(--grade-low)','낮음']
];
/* The pre-redesign colour boundaries (75, 68.5, 65, 55, 50, 45, 35)
   projected once onto each public integer scale. Use the displayed score,
   never an underlying player value. The five descriptive grades stay put. */
const FO_PREVIOUS_INKS=[
  [88,73,'var(--prev-sky)','하늘색'],[78,67,'var(--prev-blue)','파랑'],
  [74,63,'var(--prev-cyan)','청록'],[58,53,'var(--prev-green)','초록'],
  [51,48,'var(--prev-lime)','연두'],[43,43,'var(--prev-yellow)','노랑'],
  [33,33,'var(--prev-orange)','주황'],[0,0,'var(--prev-red)','빨강']
];
// Existing players start with the familiar colours unless this device opted into current.
let ratingUsePrevious=true;
function ratingPalette(){ return ratingUsePrevious?FO_PREVIOUS_INKS:FO_GRADES; }
function ratingBand(n,small=dv20(),bands=FO_GRADES){ return bands.find(g=>n>=g[small?1:0])||bands[bands.length-1]; }
function ratingMid(shown){
  const m=String(shown).match(/^(\d+)(?:~(\d+))?$/);
  return m?m[2]?Math.round((+m[1]+ +m[2])/2):+m[1]:null;
}
function ratingInk(n,small=dv20(),bands=ratingPalette()){ return ratingBand(n,small,bands)[2]; }
function ratingTextInk(shown){
  const n=ratingMid(shown);
  return n==null?'var(--muted)':ratingInk(n);
}
function rcol(v){ return ratingInk(dv(v)); }
/* A difference is secondary text. Retain the sign even without color. */
function ratingDelta(diff){
  return Number.isFinite(diff)?`<em class="ui-delta" data-sign="${diff>0?'up':diff<0?'down':'same'}">${diff>0?'+':''}${diff}</em>`:'';
}
function ratingChip(n,small=dv20()){
  const g=ratingBand(n,small);
  return `<b class="rc" style="--c:${ratingUsePrevious?ratingInk(n,small):g[2]}" title="${g[3]}" data-grade="${g[0]}">${esc(String(n))}</b>`;
}
/* 글 속 선수·구단 이름을 누를 수 있게 */
let _lk={k:null};
/* 12-12 long save: inside one render (G is only read) later calls reuse the map without listing every player and the whole archive again */
function linkMap(){ const r=typeof UI!=='undefined'&&UI._rendering?UI._rN:null, rs=G.year+':'+G.day+':'+(G.mvN||0)+':'+G.user; if(r!=null&&_lk.g===G&&_lk.rk===r&&_lk.rs===rs)return _lk;
  const m=linkMap0(); m.rk=r; m.rs=rs; return m; }
function linkMap0(){ const ps=Object.values(G.players); const k0=(typeof UI!=='undefined'?UI._rN:0)+':'+G.year+':'+G.day+':'+(G.mvN||0)+':'+ps.length+':'+Object.keys(G.arch||{}).length+':'+G.user; if(_lk.g===G&&_lk.k0===k0)return _lk; /* 성능: 한 화면(UI._rN)에서 날짜·이동 기록·선수 수·구단이 같으면 전체 열쇠를 다시 만들지 않는다 */ let h1=2166136261>>>0, h2=5381; const mix=v=>{ const t=String(v); for(let i=0;i<t.length;i++){ const c=t.charCodeAt(i); h1=Math.imul(h1^c,16777619)>>>0; h2=(Math.imul(h2,33)+c)>>>0; } h1=Math.imul(h1^124,16777619)>>>0; }; for(const p of ps){ mix(p.id); mix(p.name); mix(p.team); mix(p.prospect?1:0); } /* 성능: 선수 전체를 JSON으로 잇는 대신 두 개의 32비트 해시(slotsRosterKey와 같은 방식) */ const k=G.year+':'+G.day+':'+G.user+':'+JSON.stringify(G.teams.map(t=>[t.id,t.city,t.nick,t.disp||"",t.abbr||""]))+':'+ps.length+':'+Object.keys(G.arch||{}).length+'#'+h1.toString(36)+'.'+h2.toString(36); if(_lk.g===G&&_lk.k===k){ _lk.k0=k0; return _lk; }
  const names={}, dup=new Set(); const sc=p=>(p.team===G.user?3:p.team!=null?2:p.foreign?1:0);
  for(const p of Object.values(G.players)){ if(!p.name||p.name.length<2||p.prospect&&!(G.draft&&!G.draft.done))continue; const c=names[p.name]; if(c!=null&&c!==p.id)dup.add(p.name); if(c==null||sc(p)>sc(G.players[c]))names[p.name]=p.id; }
  for(const id in (G.arch||{})){ const a=G.arch[id]; if(a&&a.name&&!G.players[id]&&names[a.name]!=null)dup.add(a.name); } /* cafe tomseaver 11-27: a retired/departed (archived) namesake makes an unmarked name ambiguous too; it used to open the current player's records */
  const teams={}; for(const t of G.teams){ teams[tfull(t)]=t.id; teams[t.nick]=t.id; teams[tnick(t)]=t.id; }
  const ppl={}, pplT={}; const addP=(n,a,v)=>{ if(n&&n.length>=2){ if(!pplT[n])pplT[n]={a,v}; if(names[n]==null&&!ppl[n])ppl[n]={a,v}; } }; /* pplT: 선수와 이름이 같아도 직함(단장·감독·코치…)이 붙으면 그 사람으로(일고회장 11-12) */
  try{ const B=bossOf(G.user); addP(B.own.name,'person','own'); addP(B.ceo.name,'person','ceo'); }catch(e){}
  for(const t of G.teams){ const m=G.mgr[t.id]; if(m&&m.name)addP(m.name,t.id===G.user?'person':'lteam',t.id===G.user?'mgr':t.id);
    if(t.id!==G.user&&t.gm&&!t.gm.interim)addP(t.gm.name,'person','gm:'+t.id);
    const C=G.coach&&G.coach[t.id]; if(C)for(const r of CKEYS)if(C[r])addP(C[r].name,t.id===G.user?'person':'lteam',t.id===G.user?'c:'+r:t.id); }
  for(const m of [...(G.mmarket||[]),...(G.exMgr||[])])addP(m.name,'person','xmgr:'+m.id); for(const a of G.abroad||[])if(!a.back)addP(a.name,'person','abr:'+a.id); for(const o of G.ob||[])addP(o.name,'person','ob:'+o.id); /* 떠난 사람도 소식 속 이름을 누르면 인물 창(현역 이름이 먼저) */
  const er=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); const tk=Object.keys(teams).sort((a,b)=>b.length-a.length).map(er); const pk=[...Object.keys(names),...Object.keys(ppl)].sort((a,b)=>b.length-a.length).map(er);
  const src=`(${tk.join('|')})|(^|[^가-힣A-Za-z])(${pk.join('|')})(\u2063[\u200b\u200c]+\u2064)?`; /* 뒤쪽 확인((?<!…))은 iOS 16.3 이하 사파리에서 문법 오류라 앞 글자를 잡아 그대로 돌려준다(모바일 접속 불가 제보 11-11) */ _lk={g:G,k,k0,names,dup,teams,ppl,pplT,re:new RegExp(src,'g'),re1:new RegExp(src)}; return _lk; }
function linkify(h,pp,L,self){ if(!G||!h)return h; L=L||linkMap(); /* autoLink는 한 번 구한 표를 넘긴다 */ return h.replace(L.re,(m,t,pre,pn,mk,off,str)=>{ if(t)return `<a class="tl" data-a="lteam" data-v="${L.teams[t]}">${t}</a>`; pre=pre||''; if(self&&pn===self&&!mk)return pre+pn; /* 카페 11-25: 선수 창 안의 그 선수 이름은 이름표(이름→선수)로 잇지 않는다. 은퇴·아마 선수 창에서 같은 이름의 현역 선수 창이 열렸다 */ if(pp&&L.names[pn]!=null&&L.pplT[pn]&&!mk){ const q=L.pplT[pn]; return `${pre}<a class="ml" data-a="${q.a}" data-v="${q.v}">${pn}</a>`; } /* 감독·코치 화면(또는 data-person 안)에서는 표시 없는 동명이인 이름을 사람 쪽으로(꺼끼꺼 11-12) */ if(L.names[pn]!=null&&!L.pplT[pn]&&!mk&&typeof off==='number'&&typeof str==='string'){ const after=str.slice(off+m.length,off+m.length+11), before=str.slice(Math.max(0,off-6),off+pre.length); if(/^\s?(?:(?:대표팀|국가대표팀?|퓨처스|2군|수석|신임|임시|전)\s?)?([가-힣]{0,3}코치|단장|감독|구단주|사장|스카우트|대행|기자|해설위원|캐스터)/.test(after) /* 카페 11-20 리아네트: '김태우 대표팀 감독'처럼 직함 앞에 소속 말이 끼면 선수로 이어졌다 */||/(단장|감독|코치|구단주|사장|스카우트|기자)\s?$/.test(before))return m; /* 기자 이름이 같은 이름의 선수로 이어지던 문제 */ } /* 직함이 붙었는데 인물 목록에 없는 사람(고교 감독 등)은 같은 이름 선수로 잇지 않는다(일고회장 11-12) */ if(L.names[pn]!=null&&L.pplT[pn]&&!mk&&typeof off==='number'&&typeof str==='string'){ const after=str.slice(off+m.length,off+m.length+11), before=str.slice(Math.max(0,off-6),off+pre.length); if(/^\s?(?:(?:대표팀|국가대표팀?|퓨처스|2군|수석|신임|임시|전)\s?)?([가-힣]{0,3}코치|단장|감독|구단주|사장|스카우트|대행|기자|해설위원|캐스터)/.test(after) /* 카페 11-20 리아네트: '김태우 대표팀 감독'처럼 직함 앞에 소속 말이 끼면 선수로 이어졌다 */||/(단장|감독|코치|구단주|사장|스카우트|기자)\s?$/.test(before)){ const q=L.pplT[pn]; return `${pre}<a class="ml" data-a="${q.a}" data-v="${q.v}">${pn}</a>`; } } {
    /* A single-player fan post carries a known subject. Explicit player tags and staff roles still take precedence. */
    const id=mk?pnmId(mk):L.subject?.name===pn?L.subject.id:null, q=id==null?null:G.players[id]||(G.arch&&G.arch[id]); if(q&&q.name===pn)return `${pre}<a class="pl" data-a="player" data-v="${id}">${pn}</a>`; if(mk)return pre+pn; } /* marked name: that exact player, also when retired/archived (cafe 11-27: the marker of a past namesake opened the current player's records); an unknown marker never falls back to a same-name player */ if(L.names[pn]!=null&&!mk&&((L.dup&&L.dup.has(pn))||L.pplT[pn]))return pre+pn; /* 카페 11-21(댄싱고구마): 선수 번호 표시가 없는 이름이 동명이인 선수(또는 같은 이름의 감독·코치)와 겹치면 누구인지 알 수 없으니 엉뚱한 사람 창을 띄우지 않고 글자로 둔다. 번호 표시(pidName)가 있으면 위에서 그 선수로 잇는다 */ if(L.names[pn]!=null)return `${pre}<a class="pl" data-a="player" data-v="${L.names[pn]}">${pn}</a>`; const q=L.ppl[pn]; return pre+(q?`<a class="ml" data-a="${q.a}" data-v="${q.v}">${pn}</a>`:pn); }); }
/* 조사 자동 맞춤: 화면에 "을(를)·이(가)·은(는)·와(과)·(으)로·(이)라"가 남으면 앞 글자 받침을 보고 고른다 */
const JOSA_RE=/을\(를\)|이\(가\)|은\(는\)|와\(과\)|과\(와\)|\(으\)로|\(이\)라/g;
/* 키보드 안내 '(Space)' 등은 터치 기기에서 숨긴다(플레이 테스트 11-13) */
const kbdHint=k=>typeof matchMedia==='function'&&matchMedia('(hover:none),(pointer:coarse)').matches?'':` (${k})`;
/* 안내 글의 키보드 표현을 기기에 맞춘다: 터치 기기에서는 스페이스바 대신 '진행하기' 버튼 */
const touchDev=()=>typeof matchMedia==='function'&&matchMedia('(hover:none),(pointer:coarse)').matches;
function devTxt(s){ s=String(s||'').replace(/한 경기씩 보려면 '1경기 진행'을 누르세요\./g,"하루씩 넘기려면 '진행하기' 옆의 '하루 진행'을, 시즌 중 우리 경기를 직접 보려면 그 자리의 '중계'를 누르세요.").replace(/'1경기 진행'/g,"'하루 진행'"); if(!touchDev())return s; return s.replace(/스페이스바\(또는 ([^)]*)\)/g,'$1').replace(/스페이스바로/g,"'진행하기' 버튼으로").replace(/스페이스바만/g,"'진행하기' 버튼만").replace(/스페이스바/g,"'진행하기' 버튼"); }
function josaTail(s){ for(let i=s.length-1;i>=0;i--){ const c=s[i]; if(c===')'){ let d=1; for(i--;i>=0;i--){ if(s[i]===')')d++; else if(s[i]==='('&&--d===0)break; } continue; } if(/["'”’」』\]\s.·\u2063\u2064\u200b\u200c]/.test(c))continue; return c; } return ''; } /* 이름 뒤 보이지 않는 선수 번호(pidName)는 건너뛴다 */
function josaPick(prev,j){ const c=josaTail(prev); let jong=-1; if(/[가-힣]/.test(c))jong=(c.charCodeAt(0)-0xAC00)%28; else if(/[0-9]/.test(c))jong=[1,1,0,1,0,0,1,1,1,0][+c]?8:0; else if(/[A-Za-z]/.test(c))jong=/[lmnr]/i.test(c)?4:0; else return null;
  const has=jong>0; switch(j){ case '을(를)':return has?'을':'를'; case '이(가)':return has?'이':'가'; case '은(는)':return has?'은':'는'; case '와(과)': case '과(와)':return has?'과':'와'; case '(으)로':return has&&jong!==8?'으로':'로'; case '(이)라':return has?'이라':'라'; } return null; }
function josaFix(root){ if(!root)return; const W=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let prev=''; let n;
  while((n=W.nextNode())){ const v=n.nodeValue; if(v&&JOSA_RE.test(v)){ JOSA_RE.lastIndex=0; let out='', last=0, m; while((m=JOSA_RE.exec(v))){ const before=prev+v.slice(0,m.index); const r=josaPick(before.slice(-40),m[0]); out+=v.slice(last,m.index)+(r??m[0]); last=m.index+m[0].length; } out+=v.slice(last); n.nodeValue=out; }
    if(v&&v.trim())prev=(prev+n.nodeValue).slice(-60); } }
/* 화면을 그린 뒤, 누를 수 없는 글자 속 이름을 찾아 링크로 바꾼다 */
const NOLINK='a,button,[data-a],select,option,textarea,input,svg,script,style,.nolink,.kbar,.seg,.chips,.bnav,.sbar,.cast,label,.tcd';
/* 표 머리 WAR·OPS에 용어 풀이(마우스를 올리면). 정렬 버튼을 막지 않게 title만 단다(플레이테스트 4 #14) */
function glossTh(root){ if(typeof GLOSS==='undefined')return; for(const th of root.querySelectorAll('th')){ if(th.title)continue; const t=th.textContent.trim(); if(t==='WAR'||t==='OPS')th.title=GLOSS[t]; } }
/* cafe 12-05 rename: text written before the player renamed a club (news, mail, logs, fan posts) still holds the old name. Display only:
   swap a club's former FULL names for its current full name. Sources: G.tnOld (applyTeamNames/resetTeamNames), postseason name snapshots,
   the club name saved with each article (fanCtx, also in saves renamed before this update) and the default name when the club never had an
   in-game rename (Codex 12-06 #6). Whole names only: an alias must have a space or 4+ characters, may not be (or be inside) any name in use
   or any name the club really had in an earlier season, and is matched only as a whole token (a particle such as 은/는/이/가/전 may follow).
   A target name with a real-league trademark (LG_TM) is never written into old text (#9). Keys live in a Map (no prototype names, #5). */
let _tnA={k:null,re:null,m:null};
const TN_JOSA='(?:에서|에게|으로|까지|부터|보다|처럼|이다|은|는|이|가|을|를|의|와|과|도|에|로|만|전|다)';
function tnAliasMap(){ if(!G||!G.teams)return null; const k=JSON.stringify([G.teams.map(t=>[t.city,t.nick,t.disp||'',t.abbr||'']),G.tnOld||null,(G.history||[]).length,(G.news||[]).length,G.year,!!(G.ps&&G.ps.names),!!(G.last&&G.last.ps)]);
  if(_tnA.g===G&&_tnA.k===k)return _tnA; const cand=new Map(), add=(tid,v)=>{ tid=+tid; if(typeof v!=='string')return; v=v.trim(); if(!G.teams[tid]||!(/\s/.test(v)||v.length>=4))return; if(!cand.has(v))cand.set(v,new Set()); cand.get(v).add(tid); };
  const hist=tid=>(G.tnames&&G.tnames[tid])||[], closed=(tid,y)=>hist(tid).some(x=>x.y1!=null&&x.y0<=y&&x.y1>=y);
  for(const tid in (G.tnOld||{}))for(const v of (Array.isArray(G.tnOld[tid])?G.tnOld[tid]:[]))add(tid,v);
  const snap=(P,y)=>{ if(!P||!P.names)return; y=Number.isInteger(P.y)?P.y:y; for(const tid in P.names){ const n=P.names[tid]; if(n&&typeof n==='object'&&!closed(+tid,y))add(tid,tfull(n)); } };
  try{ snap(G.ps,G.year); for(const h of G.history||[])snap(h.ps,h.y); if(G.last)snap(G.last.ps,G.last.y); }catch(e){}
  for(const n of G.news||[]){ const c=n&&n.fanCtx; if(c&&Number.isInteger(c.tid)&&c.teamCity&&c.teamNick&&!closed(c.tid,dobj(n.d||0).y))add(c.tid,c.teamCity+' '+c.teamNick); }
  if(typeof TEAM_DEF!=='undefined')for(const t of G.teams){ const d=TEAM_DEF[t.id]; if(d&&!hist(t.id).length)add(t.id,d.city+' '+d.nick); }
  const now=[]; for(const t of G.teams)now.push(tfull(t),tnick(t),t.nick); for(const tid in (G.tnames||{}))for(const x of hist(tid))if(x.y1!=null)now.push(tfull(x),tnick(x),x.nick);
  const m=new Map(); for(const [v,S] of cand){ if(S.size!==1||now.some(n=>n&&(n===v||n.includes(v))))continue; const tid=[...S][0], to=tfull(G.teams[tid]); if(!to||to===v||typeof LG_TM!=='undefined'&&(LG_TM.lastIndex=0,LG_TM.test(to)))continue; m.set(v,to); }
  const keys=[...m.keys()].sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  _tnA={g:G,k,m,re:keys.length?new RegExp(`(^|[^가-힣A-Za-z0-9])(${keys.join('|')})(?=$|[^가-힣A-Za-z0-9]|${TN_JOSA}(?:$|[^가-힣A-Za-z0-9]))`,'g'):null}; return _tnA; }
function tnAliasTxt(v){ const A=tnAliasMap(); if(!A||!A.re||v==null)return v; A.re.lastIndex=0; return String(v).replace(A.re,(x,pre,a)=>pre+(A.m.get(a)||a)); }
function tnAliasScrub(root){ const A=tnAliasMap(); if(!A||!A.re||!root)return; const W=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); const L=[]; let n; while((n=W.nextNode())){ A.re.lastIndex=0; if(A.re.test(n.nodeValue))L.push(n); }
  for(const t of L){ const pe=t.parentElement; if(pe&&(/^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(pe.tagName)||pe.closest('.tn-l')))continue; const nv=tnAliasTxt(t.nodeValue); if(nv!==t.nodeValue)t.nodeValue=nv; } }
function autoLink(root){ try{ tnAliasScrub(root); }catch(e){} try{ josaFix(root); }catch(e){} try{ glossTh(root); }catch(e){} if(!G||!root||UI.cast)return; const L=linkMap(); const W=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{ const v=n.nodeValue; if(!v||v.length<2||!/[가-힣A-Za-z]/.test(v))return NodeFilter.FILTER_REJECT; const pe=n.parentElement; if(!pe||pe.closest(NOLINK))return NodeFilter.FILTER_REJECT; return L.re1.test(v)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT; }});
  const list=[]; let n; while((n=W.nextNode()))list.push(n); for(const t of list){ const sp=document.createElement('span'); const pe=t.parentElement; sp.innerHTML=linkify(esc(t.nodeValue),!!(pe&&(pe.closest('[data-person]')||(UI.tab==='staff'&&!pe.closest('[data-player-ctx]')))),L,pe&&pe.closest('[data-self-name]')?.dataset.selfName); const f=document.createDocumentFragment(); while(sp.firstChild)f.appendChild(sp.firstChild); t.parentNode.replaceChild(f,t); } }
const lk=t=>linkify(esc(lgTxt(t))); /* stored news/wire/mail text from old saves may hold real league names: show fictional names (owner 11-24) */
/* Display-only scrub of real league trademarks (owner 11-24, lgTxt in 01b_league_lv). Old saves keep display text and keys
   (lvl, a.lg, a.how) that renderers interpolate in many places; this converts text nodes and tooltip attributes as they reach
   the page, so every screen, modal and toast shows fictional names. Keys in data-* actions are untouched. Idempotent. */
const LG_ATTR=['title','data-tip','aria-label','placeholder','alt'];
function lgScrub(root){ if(!root||typeof lgTxt!=='function')return;
  if(root.nodeType===3){ const v=root.nodeValue; if(v&&LG_TM.test(v)){ const pe=root.parentElement; if(!pe||!/^(SCRIPT|STYLE|TEXTAREA)$/.test(pe.tagName)){ const nv=lgTxt(v); if(nv!==v)root.nodeValue=nv; } } return; }
  if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
  if(LG_TM.test(root.textContent||'')){ const W=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n; const L=[]; while((n=W.nextNode()))if(LG_TM.test(n.nodeValue))L.push(n); for(const t of L)lgScrub(t); }
  const els=root.querySelectorAll?root.querySelectorAll('[title],[data-tip],[aria-label],[placeholder],[alt]'):[];
  const one=el=>{ for(const a of LG_ATTR){ const v=el.getAttribute&&el.getAttribute(a); if(v&&LG_TM.test(v)){ const nv=lgTxt(v); if(nv!==v)el.setAttribute(a,nv); } } };
  if(root.nodeType===1)one(root); for(const el of els)one(el); }
/* School display names (cafe 12-16, schNmTxt in 12_scout_area): text nodes and tooltip attributes show the renamed school; keys in
   data-* stay original. The subtree pre-check is a plain substring test (textContent joins adjacent nodes, so word edges are only checked per node). Skips inputs and .sch-raw (the editor list shows original names). No alias: returns at once. Idempotent. */
function schScrub(root){ if(!root||typeof schAliasMap!=='function')return; const M=schAliasMap(); if(!M||!M.re)return; const re=M.re, hit=v=>{ re.lastIndex=0; return re.test(v); };
  const skip=pe=>!!pe&&(/^(SCRIPT|STYLE|TEXTAREA)$/.test(pe.tagName)||!!pe.closest('.sch-raw'));
  if(root.nodeType===3){ const v=root.nodeValue; if(v&&hit(v)&&!skip(root.parentElement)){ const nv=schNmTxt(v); if(nv!==v)root.nodeValue=nv; } return; }
  if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
  const tc=root.textContent||''; if([...M.m.keys()].some(k=>tc.includes(k))){ const W=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n; const L=[]; while((n=W.nextNode()))if(hit(n.nodeValue))L.push(n); for(const t of L)schScrub(t); }
  const els=root.querySelectorAll?root.querySelectorAll('[title],[data-tip],[aria-label]'):[]; if(root.nodeType===1)schScrubAttr(root); for(const el of els)schScrubAttr(el); }
function schScrubAttr(el){ if(!el||el.nodeType!==1||typeof schAliasMap!=='function')return; const M=schAliasMap(); if(!M||!M.re||el.closest('.sch-raw'))return;
  for(const a of ['title','data-tip','aria-label']){ const v=el.getAttribute(a); if(!v)continue; M.re.lastIndex=0; if(M.re.test(v)){ const nv=schNmTxt(v); if(nv!==v)el.setAttribute(a,nv); } } }
(function lgScrubStart(){ if(typeof document==='undefined'||typeof MutationObserver==='undefined')return;
  const go=()=>{ try{ lgScrub(document.body); }catch(e){} try{ schScrub(document.body); }catch(e){}
    try{ (window.__lgMO=new MutationObserver(ms=>{ for(const m of ms){ try{ if(m.type==='childList')m.addedNodes.forEach(lgScrub); else if(m.type==='characterData')lgScrub(m.target); else if(m.type==='attributes'){ const v=m.target.getAttribute(m.attributeName); if(v&&LG_TM.test(v))m.target.setAttribute(m.attributeName,lgTxt(v)); } }catch(e){} try{ if(m.type==='childList')m.addedNodes.forEach(schScrub); else if(m.type==='characterData')schScrub(m.target); else if(m.type==='attributes')schScrubAttr(m.target); }catch(e){} } })
      ).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:LG_ATTR}); }catch(e){} };
  if(document.body)go(); else document.addEventListener('DOMContentLoaded',go); })();
/* 창단 드래프트 등급: 숫자 대신 색 구간만. 우리 스카우트 추정이라 틀릴 수 있다 */
const GCOL={S:'var(--r75)',A:'var(--r65)',B:'var(--r55)',C:'var(--r50)',D:'var(--r45)',E:'var(--r35)',F:'var(--r20)'}; const rcolG=v=>GCOL[GRD(v)]; /* 등급 글자와 같은 색 */
function fdGrade(p){ if(!G.fd||!p)return null; const S=fdSeenBy(G.user,p); return {g:GRD(S.o),c:rcolG(S.o),up:p.age<=26&&S.pot-S.o>=6,o:S.o}; }
const gchip=x=>x?`<b class="gch" style="--c:${x.c}" title="스카우트 추정 등급">${x.g}${x.up?'<i>↑</i>':''}</b>`:'';
const rchip=v=>v==null?'<b class="rc q" title="알 수 없음">-</b>':ratingChip(dv(v));
const rchipG=(v,exact)=>v==null?rchip(v):ratingChip(dvG(v,exact)); /* 스카우트 평가 값(dvG): exact면 rchip과 같다 */
const rchipRep=rp=>rchipG(rp&&rp.cur!=null?Math.round(rp.cur):null,rp&&rp.exact);
/* 구단 엠블럼: 구단 상징을 직접 그린 오리지널 SVG */
const EMB={
  코메츠:'<circle cx="15.2" cy="8" r="2.7" fill="#fff"/><path d="M13.3 6.4 4.8 14.6l1.6 1.4 8.3-7.4Z" fill="#fff" opacity=".9"/><path d="M14.6 9.8 7.6 16.4l.9.9 7.4-6.3Z" fill="#fff" opacity=".55"/><path d="M12.2 5.6 6.4 10.2l.6.8 6.2-4.1Z" fill="#fff" opacity=".45"/>',
  하운즈:'<path d="M7.2 16.2V11L9 8l.6-3.4 2 2.6 2.6.3 3 2.4.2 1.8-2.8.6-1.7 2.2v2.7Z" fill="#fff"/><circle cx="12.6" cy="8.9" r=".7" fill="C3"/><path d="M9.6 4.6 8.6 9.2 10.6 7.4Z" fill="C3" opacity=".55"/>',
  시걸스:'<path d="M4.4 10.6Q8 6.4 12 10.2 16 6.4 19.6 10.6 16 9 12 12.6 8 9 4.4 10.6Z" fill="#fff"/><path d="M6 14.6Q9 13.2 12 15.2 15 13.2 18 14.6" fill="none" stroke="#fff" stroke-width="1.1" opacity=".6" stroke-linecap="round"/>',
  스파크스:'<path d="M12 3.8 13.5 9.4 19 11 13.5 12.6 12 18.2 10.5 12.6 5 11 10.5 9.4Z" fill="#fff"/><path d="M17.2 4.8 17.8 6.6 19.6 7.2 17.8 7.8 17.2 9.6 16.6 7.8 14.8 7.2 16.6 6.6Z" fill="#fff" opacity=".7"/>',
  스톰:'<path d="M7.4 11.6a3 3 0 0 1 1-5.8 3.7 3.7 0 0 1 7 1.1 2.4 2.4 0 0 1 .9 4.7Z" fill="#fff"/><path d="M12.4 11.6 10.2 15.4h2l-1.2 3 3.6-4.6h-2.1l1.3-2.2Z" fill="#ffe27a"/>',
  레드폭스:'<path d="M5.8 5.4 9.6 8.8h4.8l3.8-3.4-.9 6L12 16.8l-5.3-5.4Z" fill="#fff"/><path d="M8.2 11.6 12 15.2l3.8-3.6-1.8.2L12 13.4l-2-1.6Z" fill="C3" opacity=".55"/><circle cx="10" cy="10.8" r=".75" fill="C3"/><circle cx="14" cy="10.8" r=".75" fill="C3"/>',
  블레이즈:'<path d="M12 3.6c2.6 3.4 5.2 5.2 4.6 9.1-.4 3-2.5 4.6-4.6 4.6-2.5 0-4.6-1.9-4.6-4.5 0-2.3 1.4-3.5 2-4.9.8 1.6 1.4 2.2 2 2.4-.4-2.4-.2-4.5.6-6.7Z" fill="#fff"/><path d="M12 10.4c1 1.4 2 2.3 1.8 3.8-.2 1.2-1 1.9-1.8 1.9-1 0-1.9-.8-1.9-1.8 0-1 .7-1.6 1-2.3.4.6.6.8.8.9-.1-.9 0-1.6.1-2.5Z" fill="C1"/>',
  썬더스:'<path d="M13.8 3.6 7.4 12.2h3.9l-1.5 6.4 7-9h-4Z" fill="#fff"/>',
  웨이브스:'<path d="M5 16.4C5 10.6 10 6.6 14.8 7.4c-2.6 1-3.6 3-2.2 4.6 1.6 1.6 4 .6 6-.8-.6 3.6-3.2 5.2-6.6 5.2Z" fill="#fff"/><path d="M5.2 18.2q1.7-1.2 3.4 0t3.4 0 3.4 0 3.4 0" fill="none" stroke="#fff" stroke-width="1" opacity=".6" stroke-linecap="round"/>',
  앵커스:'<circle cx="12" cy="5.6" r="1.5" fill="none" stroke="#fff" stroke-width="1.2"/><path d="M12 7.1v9.4M9.2 9.4h5.6" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><path d="M6.4 12.2c.4 2.8 2.8 4.6 5.6 4.6s5.2-1.8 5.6-4.6" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><path d="M5.2 13.4 6.4 11.4l1.6 1.6ZM18.8 13.4l-1.2-2-1.6 1.6Z" fill="#fff"/>',
  별:'<path d="M12 4.2l2.1 4.6 5 .5-3.8 3.3 1.1 4.9L12 14.9l-4.4 2.6 1.1-4.9-3.8-3.3 5-.5Z" fill="#fff"/>',
  왕관:'<path d="M5.4 15.2 4.6 7.8l3.9 3.1L12 5.6l3.5 5.3 3.9-3.1-.8 7.4Z" fill="#fff"/><path d="M5.6 17.2h12.8" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>',
  배트:'<path d="M6.2 18.2 16.2 6.4c.7-.8 1.9-.7 2.3.1.3.7 0 1.3-.6 1.9L7.6 19.4Z" fill="#fff"/><circle cx="7.8" cy="7.8" r="2.6" fill="none" stroke="#fff" stroke-width="1.2"/><path d="M6.2 6.6q1.6 1.2 3.2 2.4" stroke="#fff" stroke-width=".6" fill="none"/>',
  산:'<path d="M3.8 17.2 9.4 8.6l2.6 3.7 2.2-2.7 6 7.6Z" fill="#fff"/><path d="M8.2 10.4 9.4 8.6l1.2 1.7-1.2.7Z" fill="C1"/>'
};
function badge(tid,sz,world=G){ const t=(world&&world.teams[tid])||TEAM_DEF[tid]; if(!t)return ''; const P=tpal(t); const c1=P[0],c2=P[1]==='#ffffff'?'#e8ecf2':P[1],c3=P[2]; const LG=t.logo||{}; const custom=t.patchIdentity||t.disp||t.abbr||LG.c1||LG.c2; const code=LG.code||(custom?tnick(t):t.code)||''; const key='club:'+tid; const large=patchImage(key,world); const image=large?(sz<=32&&patchImage(key+':small',world)||large):LG.img&&(sz<=32&&LG.imgSmall||LG.img);
  const big=sz>=34;
  if(!image&&(!LG.emb||LG.emb==='글자')&&clubVectorTeam(t,tid))
    return `<img class="badge bimg" data-bt="${esc(tid)}" src="${clubVectorArt(t,tid,sz<48?'mini':'crest')}" width="${sz}" height="${sz}" alt="" decoding="async" draggable="false">`;
  { const B=!custom&&!t.logo&&!image?domesticBadgeData(t.id??tid,world):null; /* 게임 전(구단 선택)은 TEAM_DEF라 id가 없어 번호로 찾는다 */ if(B)return `<img class="badge bimg${B.c?' bcrest':''}" data-bt="${t.id!=null?t.id:tid}" src="${B.c&&!(B.m&&sz<B.m)?B.c:(sz>32?B.l:B.s)}" width="${sz}" height="${sz}" alt="" decoding="async" draggable="false">`; } /* 구단 엠블럼은 크기와 관계없이 메인 로고(v2 crest)로 통일(사용자 11-07). 신생 구단(v23b)은 B.m(40)보다 작은 자리에 글자 없는 마크를 쓴다(리본의 XI·XII가 작은 크기에서 뭉개져서). 모자·유니폼 마크는 3D·사진 쪽에서 따로 쓴다. 예전 설명: 승인된 구단 원형 배지(assets/badges/v1): 이미지에 배경·테두리가 있어 효과를 더하지 않는다. 32px 이하는 64px, 그보다 크면 128px 원본. 플레이어가 로고를 바꾸면 그쪽이 우선 */
  if(image&&/^data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+$/.test(image))return `<img class="badge bimg bup" src="${image}" width="${sz}" height="${sz}" alt="" decoding="async" draggable="false">`; /* 플레이어가 올린 로고 이미지: 방패에 넣어 자르지 않고 그림 그대로(contain, 투명 배경 유지. 마인2 11-16). 예전 96px 정사각형 저장도 그대로 보인다 */
  const ek=LG.emb||(custom?'글자':(TEAM_DEF[t.id]||t).nick); const g=ek==='글자'?null:(EMB[ek]||EMB[t.nick]); /* 구단 이름을 바꿔도 엠블럼은 원래 구단 것(로고를 따로 고르면 그것) */
  return `<svg class="badge" width="${sz}" height="${sz}" viewBox="0 0 24 24" aria-hidden="true">${logoShieldBody(c1,c2,c3,g,code,big)}</svg>`; }
/* Shield, symbol and letters of an edited logo. Clubs (badge) and school logos (schLogoSrc, cafe 12-17) draw the same art. */
function logoShieldBody(c1,c2,c3,g,code,big,sch){ const ko=!!sch&&/[가-힣]/.test(code), /* club output unchanged */ fs=ko?[8.2,8.2,6,4.4][Math.min(3,code.length)]:code.length>=3?6.6:8.2;
  const inner=g?g.replace(/C1/g,c1).replace(/C3/g,c3):`<text x="12" y="14.4" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="${fs}" fill="#fff">${esc(code)}</text>`;
  return `<path d="M12 1.2 21.4 4.4V11c0 5.8-4 9.9-9.4 11.8C6.6 20.9 2.6 16.8 2.6 11V4.4Z" fill="${c3}"/><path d="M12 2.4 20.2 5.2V11c0 5-3.4 8.6-8.2 10.4C7.2 19.6 3.8 16 3.8 11V5.2Z" fill="${c1}" stroke="${c2}" stroke-width=".7"/>${big?`<path d="M3.8 15.2h16.4" stroke="${c2}" stroke-width=".35" opacity=".5"/>`:''}<g transform="translate(12 11.2) scale(${big?.86:.92}) translate(-12 -11)">${inner}</g>${big?`<text x="12" y="19.4" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="${ko?2.4:2.6}" letter-spacing=".25" fill="#fff" opacity=".85">${esc(code)}</text>`:''}`; }
/* 큰 로고가 일부 브라우저에서 깨져 보이는 경우(테스터 11-07, 고양 스톰) 마크 이미지로 한 번만 바꾼다 */
if(typeof document!=='undefined')document.addEventListener('error',e=>{ const i=e.target; if(!i||!i.classList||!i.classList.contains('bimg')||i.dataset.fb)return; const B=domesticBadgeData(i.dataset.bt); i.dataset.fb=1; if(B)i.src=i.width>32?B.l:B.s; },true);
const tb=(tid,label)=>`<span class="tname">${badge(tid,18)}${label??tname(tid)}</span>`;
/* 구단 고유색: 주색(헤더·강조), 밝은색(버튼·포인트), 어두운색(배경) */
const TCOL=new Proxy({},{get:(o,code)=>{ const p=TPAL[code]; return p?[p[0],p[3],p[2]]:undefined; }});
function setTeamVars(t){ const r=document.documentElement.style; const c=t&&(t.logo&&t.logo.c1?(P=>[P[0],P[3],P[2]])(tpal(t)):(P=>P&&[P[0],P[3],P[2]])(tpBase(t))); /* 신생 구단은 키트 색(expKit) */ const h=t?t.hue:212;
  r.setProperty('--team',c?c[0]:hslHex(h,52,34)); r.setProperty('--team-hi',c?c[1]:hslHex(h,60,50)); r.setProperty('--team-dk',c?c[2]:hslHex(h,42,16));
  if(typeof foSkinTeam==='function')foSkinTeam(t&&!G.unemp?t:null);
}
const TITLE={cal:'캘린더',home:'홈',inbox:'소식함',roster:'선수단',trade:'트레이드',transfer:'영입·계약',scout:'스카우팅',train:'훈련',staff:'스태프·육성',cfg:'설정 · 권한',me:'단장 프로필',league:'리그',overseas:'해외 리그',club:'구단·재정',uld:'래더'};
/* 예산 여유 칩의 짧은 꼴(휴대폰·좁은 화면, 카페 11-18 "남은 예산이 늘 보이게"): 100억 이상은 정수 억, 그 아래는 소수 한 자리 억, 1억 미만은 만 */
function moneyShort(v){ v=mvAdj(v); const n=v<0, a=Math.abs(Math.round(v)); const s=a>=10000?Math.round(a/100)+'억':a>=100?(Math.round(a/10)/10)+'억':money0(a); return (n?'-':'')+s; }
/* summary strip: games behind a live (spoiler-hidden) game are left out, like myRec/myRank. Click = standings */
function sumStrip(r){ let L=typeof tlOf==='function'?tlOf(G.user):[]; const sg=spoilG(); if(sg&&!/차전/.test(sg.kind||''))L=L.slice(0,-1); const rd=L.reduce((a,x)=>a+(x[1]||0)-(x[2]||0),0); let sk=''; if(L.length){ const v=Math.sign(L[L.length-1][0]); let n=0; for(let i=L.length-1;i>=0&&Math.sign(L[i][0])===v;i--)n++; sk=v>0?n+'연승':v<0?n+'연패':''; }
  const rk0=myRank(), rk=rk0==='-'?'-위':uiRaceTxt(G.user,rk0+'위'), rkS=rk0==='-'?'-위':uiRaceTxt(G.user,rk0+'위',null,null,1) /* two-league plan stage 1: league (division) place */, rec=`${r.w}승 ${r.t?r.t+'무 ':''}${r.l}패`; return `<button class="chipn lk sumst" data-a="go" data-v="league:stand" title="${esc(`${rk} · ${rec} · 득실차 ${rd>=0?'+':''}${rd}${sk?' · '+sk:''} · 누르면 순위표`)}" aria-label="${esc(`${rk}, ${rec}, 득실차 ${rd}${sk?', '+sk:''}. 누르면 순위표`)}"><b class="ss-rk">${rkS}</b><span class="ss-rec">${rec}</span>${L.length?`<span class="ss-rd ${rd>=0?'pos':'neg'}">득실 ${rd>=0?'+':''}${rd}</span>`:''}${sk?`<span class="ss-sk ${sk.endsWith('승')?'w':'l'}">${sk}</span>`:''}</button>`; }
/* Keep the row about the current task. The finance page still owns the
   full statement and its legacy spending restrictions. Never suppress debt. */
function showHeaderBudget(){
  if(UI.negWin||UI.ngt)return true;
  if(UI.cast||UI.meet||UI.sheet!=null||UI.person)return false;
  if(UI.tab==='home'&&!wide())return true;
  if(UI.tab==='trade'||UI.tab==='transfer')return true;
  const sub=UI.sub?.[UI.tab];
  return UI.tab==='club'&&['fin','inv','ops','fans','spon'].includes(sub)||
    /* Training now lives under Staff. Its remembered tab can be active
       after a direct link or a switch within the training group. */
    UI.tab==='staff'&&(['smkt','scouts'].includes(sub)||
      curSub('staff')==='train'&&UI.it?.mg_staff_train==='camp')||
    UI.tab==='train'&&sub==='camp';
}
function headerBudgetAlert(cash,over){
  if(cash>=0&&!over.length)return '';
  const detail=over.length?over.join('·')+' 예산 초과':'';
  const label=(cash<0?'현금 -'+money(-cash):'예산 초과');
  const hint=[cash<0?label:'',detail,'예산은 올해 쓰기로 정한 한도입니다. 재정 화면에서 확인하세요.'].filter(Boolean).join(' · ');
  // The same precise debt appears in the header, accessible name and ledger.
  // Allow the caption and amount to stack beside the date on small phones.
  const content=cash<0?`현금 <b>-${esc(money(-cash))}</b>`:esc(label);
  return `<button class="chipn lk bud" data-a="go" data-v="club:mkt" title="${esc(hint)}" aria-label="${moneyRealOn()?MV_BASE_Y+'년 가치 기준. ':''}${esc(hint)}"><span class="bud-alert">${content}</span></button>`;
}
// After a sheet action the header can refresh without a full render.
// Always format its three balances using the selected price basis.
function metaChips(context=false){ return mvRun(()=>metaChipsView(context)); }
function metaChipsView(context){
  const job=ovgmJob();
  if(job){
    const {lg,c}=job,r=ovlTeamRec(lg,c,G.year);
    if(wide()||!r||!r.w&&!r.l&&!r.t)return '';
    return `<button class="chipn lk sumst" data-a="ovgmLeaguePage" data-v="${lg}:stand" aria-label="${esc(ovlNm(lg,c))} 순위표">
      <b class="ss-rk">${r.rk}위</b><span class="ss-rec">${ovgmRecord(r)}</span></button>`;
  }
  const t=team(G.user); const per=period(); const ci=capInfo(G.user); const r=myRec(); const c=[];
  if((per==='season'||per==='post')&&!wide())c.push(sumStrip(r)); /* owner 12-13: PC top bar drops rank/record (home and standings show them); phones keep it. 12-11 owner (UI reference mockup 1): rank · record · run difference · streak strip (old: "w-l · n위" chip) */
  if(!G.unemp&&b3Of(G.user)){ const b=budget(), sm=v=>v>=0?money(v):'-'+money(-v), left=v=>v>=0?money(v)+' 남음':money(-v)+' 부족', S3=b3Left(G.user,'s'), P3=b3Left(G.user,'p'), O3=b3Left(G.user,'o'), sw=b.sweepEst>0&&(per!=='off'||!(G.last&&G.last.y>=G.year))?b.sweepEst:0, col=v=>v>0?'var(--good)':v<0?'var(--bad)':'inherit', C=Math.round(t.cash||0), cc=C>=0?'var(--good)':'var(--bad)', av=finBuildRoom().available; /* owner 12-02 three budgets (19d): the two numbers the GM spends from; cash-display 12-12 (cafe): 보유 현금 added, since construction pays from cash, not 운영비 */
    if(context&&!showHeaderBudget())return c.join('')+headerBudgetAlert(C,[S3<0&&'영입',O3<0&&'운영',P3<0&&'연봉'].filter(Boolean));
    if(typeof moneyViewChip==='function')c.push(moneyViewChip());
    const access=finOpsAccess(t,O3);
    const indieRoom=t.indie?` 독립구단이${access.fromSign>0?' 영입 예산을 옮겨':''} 지금 쓸 수 있는 운영비는 ${money(access.available)}입니다.${access.limited?' 상단에는 약정액과 유보금을 뺀 지금의 결제 한도를 표시합니다.':''}`:'';
    const ops=`<b style="color:${access.limited?'var(--warn)':col(O3)}">${sm(access.own)}</b>`;
    // Two actionable balances. A negative bank balance is still an alert.
    const bank=C<0?`현금 <b style="color:${cc}">${sm(C)}</b>`:'';
    c.push(`<button class="chipn lk bud" data-a="go" data-v="club:mkt" title="남은 이적자금 ${left(S3)}. 기존 국내 연봉과 진행 중인 제안은 미리 뺐습니다. 새 계약의 첫해 연봉·계약금·보상금과 트레이드 현금에 씁니다. 운영비 ${left(O3)}. 직원 급여와 시설 유지비 등 남은 고정비를 뺀 잔액입니다.${indieRoom} 연봉 예산 ${left(P3)}. 상위 40명 산정액 기준입니다. 예산은 올해 쓰기로 정한 한도이고 보유 현금 ${sm(C)}은 실제 잔고입니다. 시설·구장 공사는 조달 가능액과 시설 예산 잔액 중 더 적은 금액(지금 ${money(av)})까지 쓸 수 있습니다.${sw?` 지금 그대로면 결산 때 쌓인 현금 중 ${money(sw)}를 모기업이 회수합니다.`:''} 누르면 재정 화면." aria-label="${moneyRealOn()?MV_BASE_Y+'년 가치 기준. ':''}남은 이적자금 ${left(S3)}, 추가 운영비 ${left(O3)}.${indieRoom} 보유 현금 ${sm(C)}${sw?`, 결산 회수 예정 ${money(sw)}`:``}, 올해 예산 열기"><span class="bud-f">이적자금 <b style="color:${col(S3)}">${sm(S3)}</b> · 추가 운영비 ${ops}${access.limited?' 가능':O3>=0&&S3>=0?' 남음':''}${bank?' · '+bank:''}${sw?`<em class="small bud-sw" style="font-style:normal;color:var(--warn)"> · 회수 예정 ${money(sw)}</em>`:''}</span><span class="bud-m" aria-hidden="true">이적 <b style="color:${col(S3)}">${sm(S3)}</b> · 운영 ${ops}${bank?' · '+bank:''}${sw?'<em class="small" style="font-style:normal;color:var(--warn)"> ⚠</em>':''}</span><span class="bud-s" aria-hidden="true"><i>이적 <b style="color:${col(S3)}">${sm(S3)}</b></i><i>운영 ${ops}</i>${bank||sw?`<i>${bank}${sw?'<em style="font-style:normal;color:var(--warn)">회수 예정</em>':''}</i>`:''}</span></button>`); }
  else if(!G.unemp){ const b=budget(); const buy=Math.max(0,Math.round(spendable(G.user))), cash=t.cash||0; const R=G.buySeen; if(!R||R.y!==G.year){ G.buySeen={y:G.year,v:buy,d:G.day,dv:0}; } else if(R.d!==G.day){ const dv=buy-R.v; G.buySeen={y:G.year,v:buy,d:G.day,dv:Math.abs(dv)>=5000?dv:0}; } const dv=G.buySeen.dv||0;
    /* owner 11-26 (FM-style): the chip shows what limits actions now: 영입 가능액 (spendable: one-off spending such as trade cash, FA bonus/compensation, facilities) and 보유 현금 (actual money).
       예산 여유 (owner target, judged at settlement) moved to the tooltip and the finance screen. A projected season-end reserve sweep shows as 회수 예정 so it is never a surprise (cafe 카르텔 11-26). */
    const sm=v=>v>=0?money(v):'-'+money(-v), sw=b.sweepEst>0&&(per!=='off'||!(G.last&&G.last.y>=G.year))?b.sweepEst:0;
    const bdn=(()=>{ try{ const t=team(G.user); if(!t||t.indie)return ''; const sp=spendable(G.user), lh=loanHold(G.user), rs=(t.faBDue||0)+(typeof faCompReserve==='function'?faCompReserve(G.user):0)+champFundReserve(G.user), cash=t.cash||0, def=cash-lh-rs-sp; return ` 계산: 보유 현금 ${sm(cash)}${def>0?` − 올해 예상 적자·목표 초과 ${money(def)}`:def<0?` + 구단주 지원 여유 ${money(-def)}`:''}${lh?` − 올해 대출 상환 ${money(lh)}`:''}${rs?` − 보상금 등 유보 ${money(rs)}`:''} = ${sm(sp)}. 캠프·코치 연수 같은 운영비는 보유 현금에서 냅니다(지금 ${money(opsFunds(G.user))}).`; }catch(e){ return ''; } })(); /* owner 12-02: show why 영입 가능액 is what it is */
    if(context&&!showHeaderBudget())return c.join('')+headerBudgetAlert(cash,[]);
    if(typeof moneyViewChip==='function')c.push(moneyViewChip());
    c.push(`<button class="chipn lk bud" data-a="go" data-v="club:mkt" title="영입 가능액 = 지금 한 번에 쓸 수 있는 돈(트레이드 현금·FA 계약금·보상금·시설 공사 등)${b.indie?': 독립구단은 보유 현금만(약정분·신구장 분담금 제외)':': 보유 현금 + 구단주 지원 목표 안의 여유 - 약정분. 목표를 넘겨 쓴 돈과 결산 때 구단 현금으로 메울 적자도 미리 뺍니다(결산 때 낼 돈도 쓰는 즉시 줄어듦)'}.${bdn} 보유 현금 = 실제 가진 돈. 예산 여유 ${sm(b.roomGoal)}는 구단주가 정한 올해 지출 목표까지 남은 폭으로, 결산 때 이 목표를 지켰는지로 평가받습니다(음수여도 돈이 없다는 뜻은 아님). 연봉 상한까지 남은 금액은 재정 화면에 따로 있습니다.${sw?` 지금 그대로면 결산 때 쓰지 않고 쌓인 현금 중 ${money(sw)}를 모기업이 회수합니다. 결산 전에 쓰면 회수액이 줄어듭니다.`:''} 누르면 재정 화면." aria-label="영입 가능액 ${money(buy)}, 보유 현금 ${sm(cash)}${sw?`, 결산 회수 예정 ${money(sw)}`:''}, 누르면 재정 화면"><span class="bud-f">영입 가능액 <b style="color:${buy>0?'var(--good)':'var(--bad)'}">${money(buy)}</b>${dv?`<em class="small" style="font-style:normal;color:${dv>0?'var(--good)':'var(--bad)'}"> ${dv>0?'▲':'▼'}${money(Math.abs(dv))}</em>`:''}<span class="bud-cash"> · 보유 현금 <b style="color:${cash>=0?'var(--good)':'var(--bad)'}">${sm(cash)}</b></span>${sw?`<em class="small bud-sw" style="font-style:normal;color:var(--warn)"> · 회수 예정 ${money(sw)}</em>`:''}</span><span class="bud-m" aria-hidden="true">영입 <b style="color:${buy>0?'var(--good)':'var(--bad)'}">${moneyShort(buy)}</b> · 현금 <b style="color:${cash>=0?'var(--good)':'var(--bad)'}">${moneyShort(cash)}</b>${sw?'<em class="small" style="font-style:normal;color:var(--warn)"> ⚠</em>':''}</span><span class="bud-s" aria-hidden="true"><i>영입 <b style="color:${buy>0?'var(--good)':'var(--bad)'}">${moneyShort(buy)}</b></i><i>현금 <b style="color:${cash>=0?'var(--good)':'var(--bad)'}">${moneyShort(cash)}</b>${sw?'<em style="font-style:normal;color:var(--warn)">⚠</em>':''}</i></span></button>`); } void ci;
  return c.join(''); }
function blkLink(b){ if(ovgmDraftDue())return '<button data-a="ovgmTask" data-v="draft">신인 지명</button>';if(/^건강한/.test(b))return '<button data-a="rosterRecovery">국내 무적 선수 보충</button><button data-a="tab" data-v="roster">선수단·육성선수 확인</button>';if(b.includes('창단'))return '<button data-a="tab" data-v="home">드래프트로</button>'; if(G.draft&&!G.draft.done)return '<button data-a="goWork" data-v="신인드래프트">드래프트로</button>'; if(b.includes('감독'))return '<button data-a="goWork" data-v="감독">감독 후보</button>'; if(G.live)return '<button data-a="tab" data-v="home">경기 보기</button>'; if(b.includes('로스터'))return '<button data-a="tab" data-v="roster">선수단</button>'; if(b.includes('보상'))return '<button data-a="go" data-v="transfer:fa">FA 보상 처리</button>'; if(/FA .*(최종 입찰|라스트|답해)/.test(b))return '<button data-a="go" data-v="transfer:fa">FA 협상으로</button>'; /* cafe 11-28 괴즐케사: the FA final-reply blocker had no way in */ return ''; }

