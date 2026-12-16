/* Restore points (cafe 11-28 디송: autosave overwrote the slot before a misclick, no way back).
   Device option in localStorage (not in G: saves and same-output hashes stay as before). Bodies are the packed slot body just
   written by a successful save, kept in a separate IndexedDB 'danjang-restore'/'pts' (slot store untouched). Index list in localStorage.
   Modes: off | key (new month, day before the draft, FA opening day) | week (every 7 days + key). Up to RP_KEEP per slot.
   Restore goes through importText (same checks as a backup file): into an empty slot, or over the current slot after confirmation
   (the current state is kept as a restore point first). No game RNG, no G changes. */
const RP_CFG='danjang-rp-cfg', RP_LIST='danjang-rp-list', RP_KEEP=3;
const RP_MODES=[['key','주요 시점'],['week','매주'],['off','끄기']];
const RpDB=(()=>{ let DB=null;
  const idb=()=>{ if(DB)return DB; DB=new Promise((res,rej)=>{ try{ const r=indexedDB.open('danjang-restore',1); r.onupgradeneeded=()=>{ try{ r.result.createObjectStore('pts'); }catch(e){} }; r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); r.onblocked=()=>rej(new Error('blocked')); }catch(e){ rej(e); } }); DB.catch(()=>{ DB=null; }); return DB; };
  const tx=(mode,fn)=>idb().then(db=>new Promise((res,rej)=>{ let out; const t=db.transaction('pts',mode); const rq=fn(t.objectStore('pts')); if(rq)rq.onsuccess=()=>{ out=rq.result; }; t.oncomplete=()=>res(out); t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error||new Error('abort')); }));
  const ok=()=>{ try{ return typeof indexedDB==='object'&&!!indexedDB&&typeof indexedDB.open==='function'; }catch(e){ return false; } };
  return { ok, put:(k,v)=>tx('readwrite',st=>st.put(v,k)), read:k=>tx('readonly',st=>st.get(k)), drop:k=>tx('readwrite',st=>st.delete(k)) }; })();
function rpMode(){ try{ const v=localStorage.getItem(RP_CFG); return RP_MODES.some(x=>x[0]===v)?v:'key'; }catch(e){ return 'key'; } }
function rpList(){ try{ const a=JSON.parse(localStorage.getItem(RP_LIST)||'[]'); return Array.isArray(a)?a.filter(x=>x&&x.k&&SLOT_IDS.includes(x.n)).map(x=>rpVerified.get(x.k)||x):[]; }catch(e){ return []; } }
function rpSetList(a){ try{ localStorage.setItem(RP_LIST,JSON.stringify(a)); return true; }catch(e){ return false; } }
function rpOf(n){ return rpList().filter(x=>x.n===n).sort((a,b)=>b.at-a.at); }
/* bucket: what period this day belongs to. A new bucket (or a key day not yet kept) makes a point on the next good save */
function rpReason(g,last){ const d=g.day, o=dobj(d), mon=o.y*12+o.m, wk=Math.floor(d/7), mode=rpMode(); if(mode==='off')return null;
  const draft=g.cal&&g.cal.draft, fa=g.fa&&g.fa.openDay;
  if(draft&&d===draft-1&&!(last&&last.day===d))return '드래프트 전날';
  if(fa&&d===fa&&!(last&&last.day===d))return 'FA 개장';
  if(!last||last.wid!==(g.wid||null))return '시작';
  if(mode==='week'&&wk!==last.wk)return '주간';
  if(mon!==last.mon)return `${o.m}월`;
  return null; }
let _rpBusy=false, _rpAudit=null;
const rpUnavailable=new Set();
function rpDetails(g){
  const o=dobj(g.day), t=g.teams?.find(t=>t.id===g.user);
  return {day:g.day,date:dstr(g.day),y:g.year,name:g.name??(t?tfull(t):''),wid:g.wid||null,mon:o.y*12+o.m,wk:Math.floor(g.day/7)};
}
function saveSlotDetails(n,info){
  return [`슬롯 ${n} · ${info.name||'이름 확인 불가'}`,
    `게임 날짜 ${info.date||'확인 불가'} · ${info.y==null?'시즌 확인 불가':info.y+'시즌'}`];
}
function rpPut(n,body,g,why,keep){
  if(!RpDB.ok()||!body||!g)return Promise.resolve(false);
  const at=Date.now(), k=n+':'+sbToken(at), row={k,n,at,...rpDetails(g),why};
  return RpDB.put(k,body).then(async()=>{
    const all=rpList(), mine=all.filter(x=>x.n===n).sort((a,b)=>(b.k===keep)-(a.k===keep)||b.at-a.at);
    const drop=mine.slice(RP_KEEP-1), next=all.filter(x=>!drop.includes(x)).concat(row);
    if(!rpSetList(next)){ await RpDB.drop(k).catch(()=>{}); return false; }
    for(const x of drop)RpDB.drop(x.k).catch(()=>{});
    return true;
  }).catch(()=>false);
}
// The frozen header travels with the packed body, even if the user advances before disk commit.
function rpAfterSave(n,data,saved=G){
  try{
    if(_rpBusy||!G||!data||rpMode()==='off'||UI.title)return;
    const why=rpReason(saved,rpOf(n)[0]||null); if(!why)return;
    _rpBusy=true;
    if(typeof SB_PEND!=='undefined'&&SB_PEND.has(n)){
      const head={...rpDetails(saved),user:saved.user,year:saved.year};
      sbSettle(n).then(ok=>ok&&rpPut(n,data,head,why)).catch(()=>{}).finally(()=>{ _rpBusy=false; });
    }else rpPut(n,data,saved,why).finally(()=>{ _rpBusy=false; });
  }catch(e){ _rpBusy=false; }
}
function rpWhen(x){ try{ return new Date(x.at).toLocaleString('ko-KR',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}); }catch(e){ return ''; } }
/* 12-16 owner: restore points open per slot (slot ⋯ › 복원 지점); the mode buttons sit under 고급 */
const rpRowHtml=x=>{ const cur=G?curSlot():null; return `<div class="slot rp-row"><div><b>슬롯 ${x.n} · ${esc(rpUnavailable.has(x.k)?'본문을 읽을 수 없음':x.y==null?'게임 날짜 확인 중':`${x.date} · ${x.y}시즌`)}</b><div>${esc(x.name||'')} · ${esc(x.why||'')} · 저장 ${esc(rpWhen(x))}</div></div><div class="row"><button class="btn small" data-a="rpLoad" data-v="${esc(x.k)}">빈 슬롯에 복원</button>${G&&x.n===cur?`<button class="btn small" data-a="rpOver" data-v="${esc(x.k)}">지금 슬롯 되돌리기</button>`:''}</div></div>`; };
function rpSlotHtml(n){ rpAudit(); const list=rpOf(n), cur=G&&!UI.title&&curSlot()===n; return `<div class="slot-rp" data-rp-slot="${n}">${list.length?`<div class="slots">${list.map(rpRowHtml).join('')}</div>`:'<p class="small muted">남긴 복원 지점이 없습니다.</p>'}<div class="row">${cur?'<button class="btn small" data-a="rpNow">지금 남기기</button>':''}<button class="btn small" data-a="slotRp" data-v="${n}">닫기</button></div>${UI.rpMsg?`<div class="note" role="status">${esc(UI.rpMsg)}</div>`:''}</div>`; }
function rpModeHtml(){ const mode=rpMode(); return `<div class="sv-adv-s rp-mode"><h3 class="small"><b>자동 복원 지점</b>${hq(`슬롯마다 최근 ${RP_KEEP}개를 남깁니다. 주요 시점: 매달 첫 저장·드래프트 전날·FA 개장일. 매주: 매주와 주요 일정. 복원은 슬롯 ⋯ › 복원 지점에서 하고, 복원 전에는 현재 진행을 복원 지점으로 따로 저장합니다.`,'자동 복원 지점')}</h3><div class="row">${RP_MODES.map(([k,t])=>`<button class="btn small${mode===k?' on':''}" data-a="rpMode" data-v="${k}" aria-pressed="${mode===k}">${t}</button>`).join('')}</div>${UI.rpMsg&&UI.rpSlot==null?`<div class="note" role="status">${esc(UI.rpMsg)}</div>`:''}</div>`; }
const rpVerified=new Map();
function rpAudit(){
  if(_rpAudit)return;
  const old=rpList().filter(x=>x.y==null&&!rpUnavailable.has(x.k));
  if(!old.length)return;
  _rpAudit=(async()=>{
    for(const x of old){
      // Yield between large legacy snapshots so only one packed save is decoded at a time.
      await new Promise(resolve=>setTimeout(resolve,0));
      const r=await rpGame(x.k);
      if(r.err)rpUnavailable.add(x.k);
    }
  })().finally(()=>{ _rpAudit=null; if(document.querySelector('.slot-rp'))render(); });
}
async function rpGame(k){
  const x=rpList().find(r=>r.k===k);
  if(!x)return {err:'복원 지점을 찾지 못했습니다.'};
  let body=null;
  try{ body=await RpDB.read(k); }catch(e){}
  const g=body?unpack(body):null;
  if(!g)return {err:'복원 지점 본문을 읽지 못했습니다. 브라우저 데이터가 지워졌을 수 있습니다.'};
  const row={...x,...rpDetails(g)};
  if(x.day!==row.day||x.date!==row.date||x.y!==row.y){
    rpVerified.set(k,row);
    const rows=rpList();
    if(rows.some(r=>r.k===k))rpSetList(rows);
  }
  return {x:row,g};
}
function rpMessage(text){ UI.rpMsg=text; render(); return false; }
function rpSourceSame(source){
  return source.g===G&&source.slot===curSlot()&&source.title===UI.title&&source.fp===(G?gFp():null);
}
function rpRestore(k,over){
  const source={g:G,slot:curSlot(),title:UI.title,fp:G?gFp():null};
  const selected=rpList().find(x=>x.k===k);
  if(!selected||over&&(!G||selected.n!==source.slot))return false;
  if(over&&meta().slots[source.slot]?.lock)return rpMessage('보관 중인 슬롯은 되돌릴 수 없습니다.');
  if(!over&&!SLOT_IDS.some(n=>!slotUsed(n)))return rpMessage('빈 슬롯이 없어 복원할 수 없습니다.');
  return rpGame(k).then(r=>{
    if(r.err)return rpMessage(r.err);
    if(!rpSourceSame(source))return rpMessage('진행이 바뀌었습니다. 복원 지점을 다시 골라 주세요.');
    saveConfirm({subj:over?'현재 슬롯을 이 시점으로 되돌릴까요?':'빈 슬롯에 이 시점을 복원할까요?',
      lines:saveSlotDetails(r.x.n,r.x),warn:source.g?'현재 진행은 복원 지점으로 따로 저장됩니다.':'복원한 진행은 빈 슬롯에 저장됩니다.',ok:'복원하기'},
    ()=>rpCommitRestore(k,source,over));
    return false;
  });
}
let _rpRestoring=false;
async function rpCommitRestore(k,source,over){
  if(_rpRestoring)return false;
  if(!rpSourceSame(source)||!rpList().some(x=>x.k===k))return rpMessage('진행 또는 복원 지점이 바뀌었습니다. 다시 확인해 주세요.');
  _rpRestoring=true;
  try{
    const r=await rpGame(k);
    if(r.err)return rpMessage(r.err);
    if(!rpSourceSame(source))return rpMessage('복원을 기다리는 사이 진행이 바뀌었습니다. 다시 골라 주세요.');
    if(source.g){
      const kept=await rpPut(source.slot,packG(),source.g,'복원 전',k);
      if(!kept)return rpMessage('현재 진행을 복원 지점으로 저장하지 못해 복원하지 않았습니다. 오래된 복원 지점을 정리한 뒤 다시 시도하세요.');
      if(!rpSourceSame(source))return rpMessage('복원을 기다리는 사이 진행이 바뀌었습니다. 다시 골라 주세요.');
    }
    const opt=over?{slot:source.slot,rev:SLOT_REV,body:sbGet(source.slot)}:{empty:true};
    // The exact active game was just backed up and rechecked above.
    const ok=await importText(JSON.stringify(r.g),undefined,{...opt,progressKept:!!source.g});
    if(ok)UI.impMsg='';
    UI.rpMsg=ok?`${r.x.date} 시점을 슬롯 ${curSlot()}에 복원했습니다.${source.g?' 복원 전 진행은 복원 지점에 남아 있습니다.':''}`:(UI.impMsg||'복원하지 못했습니다.');
    render();
    if(ok)toast(UI.rpMsg);
    return ok;
  }finally{ _rpRestoring=false; }
}
try{ document.addEventListener('toggle',e=>{ if(e.target.open&&e.target.dataset?.sv==='rp')rpAudit(); },true); }catch(e){}
Object.assign(A,{
  rpMode(v){ if(!RP_MODES.some(x=>x[0]===v))return; try{ localStorage.setItem(RP_CFG,v); UI.rpMsg=''; }catch(e){ UI.rpMsg='저장 공간이 가득 차 설정을 바꾸지 못했습니다.'; } render(); },
  async rpNow(){
    if(!G)return;
    const n=curSlot(), g=G;
    // A second read of the slot could return another tab's more recent game.
    const z=await saveCurrentSnapshot();
    if(g!==G||n!==curSlot())return rpMessage('진행 또는 슬롯이 바뀌었습니다. 다시 시도하세요.');
    if(!z)return rpMessage('현재 진행을 저장하지 못해 복원 지점을 남기지 않았습니다.');
    const snapshot=z.game;
    const ok=await rpPut(n,z.body,snapshot,'직접');
    UI.rpMsg=ok?`${dstr(snapshot.day)} 시점을 복원 지점으로 남겼습니다.`:'복원 지점을 남기지 못했습니다. 저장 공간을 확인해 주세요.';
    render();
  },
  slotRp(v){ const n=+v; if(!SLOT_IDS.includes(n))return; UI.rpSlot=UI.rpSlot===n?null:n; UI.rpMsg=''; render(); },
  rpLoad(k){ return rpRestore(k,false); },
  rpOver(k){ return rpRestore(k,true); },
  rpClean(){
    const old=rpList().sort((a,b)=>a.at-b.at)[0];
    if(!old){ toast('정리할 복원 지점이 없습니다. 파일로 내보내거나 브라우저 저장 공간을 확인하세요.',{error:true}); return; }
    saveConfirm({subj:'가장 오래된 복원 지점 하나를 지울까요?',lines:[`슬롯 ${old.n} · 저장 ${rpWhen(old)}`],
      warn:'현재 진행과 저장 슬롯은 그대로 남습니다.',ok:'복원 지점 지우기'},async()=>{
      try{
        await RpDB.drop(old.k);
        if(!rpSetList(rpList().filter(x=>x.k!==old.k)))throw Error('index');
        rpVerified.delete(old.k); rpUnavailable.delete(old.k);
        toast('오래된 복원 지점을 정리했습니다. 다시 저장을 눌러 주세요.');
        render();
      }catch(e){ toast('복원 지점을 정리하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.',{error:true}); }
    });
  },
  async saveRetry(){
    if(!G||UI.title)return;
    _lsFail=null; // A manual retry should try local storage again after cleanup.
    const ok=await saveCurrentConfirmed();
    if(ok)toast('진행 상황을 저장했습니다.');
    else if(!SAVE_ERR)setSaveError('저장을 확정하지 못했습니다. 잠시 뒤 다시 시도하세요.');
  }
});
