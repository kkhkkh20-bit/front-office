/* Restore points (cafe 11-28 디송: autosave overwrote the slot before a misclick, no way back).
   Device option in localStorage (not in G: saves and same-output hashes stay as before). Bodies are the packed slot body just
   written by a successful save, kept in a separate IndexedDB 'danjang-restore'/'pts' (slot store untouched). Index list in localStorage.
   Modes: off | key (new month, day before the draft, FA opening day) | week (every 7 days + key). Up to RP_KEEP per slot.
   Restore goes through importText (same checks as a backup file): into an empty slot, or over the current slot after a second press
   (the current state is kept as a restore point first). No game RNG, no G changes. */
const RP_CFG='danjang-rp-cfg', RP_LIST='danjang-rp-list', RP_KEEP=3;
const RP_MODES=[['key','주요 시점'],['week','매주'],['off','끄기']];
const RpDB=(()=>{ let DB=null;
  const idb=()=>{ if(DB)return DB; DB=new Promise((res,rej)=>{ try{ const r=indexedDB.open('danjang-restore',1); r.onupgradeneeded=()=>{ try{ r.result.createObjectStore('pts'); }catch(e){} }; r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); r.onblocked=()=>rej(new Error('blocked')); }catch(e){ rej(e); } }); DB.catch(()=>{ DB=null; }); return DB; };
  const tx=(mode,fn)=>idb().then(db=>new Promise((res,rej)=>{ let out; const t=db.transaction('pts',mode); const rq=fn(t.objectStore('pts')); if(rq)rq.onsuccess=()=>{ out=rq.result; }; t.oncomplete=()=>res(out); t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error||new Error('abort')); }));
  const ok=()=>{ try{ return typeof indexedDB==='object'&&!!indexedDB&&typeof indexedDB.open==='function'; }catch(e){ return false; } };
  return { ok, put:(k,v)=>tx('readwrite',st=>st.put(v,k)), read:k=>tx('readonly',st=>st.get(k)), drop:k=>tx('readwrite',st=>st.delete(k)) }; })();
function rpMode(){ try{ const v=localStorage.getItem(RP_CFG); return RP_MODES.some(x=>x[0]===v)?v:'key'; }catch(e){ return 'key'; } }
function rpList(){ try{ const a=JSON.parse(localStorage.getItem(RP_LIST)||'[]'); return Array.isArray(a)?a.filter(x=>x&&x.k&&SLOT_IDS.includes(x.n)):[]; }catch(e){ return []; } }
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
let _rpBusy=false;
function rpPut(n,body,g,why){ if(!RpDB.ok()||!body||!g)return Promise.resolve(false); const o=dobj(g.day), at=Date.now(), k=n+':'+at;
  const row={k,n,at,day:g.day,date:dstr(g.day),name:tname(g.user),why,wid:g.wid||null,mon:o.y*12+o.m,wk:Math.floor(g.day/7)};
  return RpDB.put(k,body).then(()=>{ const all=rpList(), mine=all.filter(x=>x.n===n).sort((a,b)=>b.at-a.at), drop=mine.slice(RP_KEEP-1); const next=all.filter(x=>!drop.includes(x)).concat(row);
    if(!rpSetList(next)){ RpDB.drop(k).catch(()=>{}); return false; } for(const x of drop)RpDB.drop(x.k).catch(()=>{}); return true; }).catch(()=>false); }
/* called after a save to slot n succeeded; data is the packed body that was written */
function rpAfterSave(n,data,saved=G){ try{ if(_rpBusy||!G||!data||rpMode()==='off'||UI.title)return; const last=rpOf(n)[0]||null, why=rpReason(saved,last); if(!why)return; _rpBusy=true; rpPut(n,data,saved,why).finally(()=>{ _rpBusy=false; }); }catch(e){ _rpBusy=false; } }
function rpWhen(x){ try{ return new Date(x.at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}); }catch(e){ return ''; } }
function rpCard(){ const mode=rpMode(), list=rpList().sort((a,b)=>b.at-a.at), cur=G?curSlot():null, ask=UI.rpAsk;
  const rows=list.map(x=>`<div class="slot rp-row"><div><b>슬롯 ${x.n} · ${esc(x.date)}</b><div class="small muted">${esc(x.name||'')} · ${esc(x.why||'')} · ${rpWhen(x)}</div></div><div class="row"><button class="btn small" data-a="rpLoad" data-v="${esc(x.k)}" title="이 시점을 빈 슬롯에 되살립니다. 지금 진행은 그대로 남습니다">빈 슬롯에 복원</button>${G&&x.n===cur?`<button class="btn small${ask===x.k?' danger':''}" data-a="rpOver" data-v="${esc(x.k)}" title="지금 슬롯을 이 시점으로 되돌립니다. 지금 상태는 복원 지점으로 먼저 남깁니다">${ask===x.k?'한 번 더 눌러 되돌리기':'지금 슬롯 되돌리기'}</button>`:''}</div></div>`).join('');
  return `<section class="card rp-card"><div class="row between"><h2 class="sec">자동 복원 지점</h2><span class="small muted">슬롯마다 최근 ${RP_KEEP}개</span></div>
  <div class="row">${RP_MODES.map(([k,t])=>`<button class="btn small${mode===k?' primary':''}" data-a="rpMode" data-v="${k}" aria-pressed="${mode===k}">${t}</button>`).join('')}${G?`<button class="btn small" data-a="rpNow">지금 남기기</button>`:''}</div>
  <p class="small muted">${mode==='off'?'자동 복원 지점을 만들지 않습니다.':mode==='week'?'매주, 매달 첫 저장, 드래프트 전날, FA 개장일에 지금 슬롯의 저장을 따로 남깁니다.':'매달 첫 저장, 드래프트 전날, FA 개장일에 지금 슬롯의 저장을 따로 남깁니다.'} 실수로 진행했을 때 그 시점으로 돌아갈 수 있습니다. 이 기기·브라우저에만 남습니다.</p>
  ${rows?`<div class="slots">${rows}</div>`:'<p class="small muted">아직 남긴 복원 지점이 없습니다.</p>'}${UI.rpMsg?`<div class="note">${esc(UI.rpMsg)}</div>`:''}</section>`; }
async function rpGame(k){ const x=rpList().find(r=>r.k===k); if(!x)return {err:'복원 지점을 찾지 못했습니다.'}; let body=null; try{ body=await RpDB.read(k); }catch(e){} const g=body?unpack(body):null; if(!g)return {err:'복원 지점 본문을 읽지 못했습니다. 브라우저 데이터가 지워졌을 수 있습니다.'}; return {x,g}; }
Object.assign(A,{
  rpMode(v){ if(!RP_MODES.some(x=>x[0]===v))return; try{ localStorage.setItem(RP_CFG,v); UI.rpMsg=''; }catch(e){ UI.rpMsg='저장 공간이 가득 차 설정을 바꾸지 못했습니다.'; } render(); },
  async rpNow(){ if(!G)return; if(!saveNow()){ UI.rpMsg=`지금 게임을 저장하지 못해 복원 지점을 남기지 않았습니다. ${SAVE_ERR||''}`.trim(); render(); return; } const n=curSlot(); try{ await sbSettle(n); }catch(e){} const ok=await rpPut(n,sbGet(n),G,'직접'); UI.rpMsg=ok?`${dstr(G.day)} 시점을 복원 지점으로 남겼습니다.`:'복원 지점을 남기지 못했습니다. 저장 공간을 확인해 주세요.'; render(); },
  async rpLoad(k){ UI.rpAsk=null; const r=await rpGame(k); if(r.err){ UI.rpMsg=r.err; render(); return false; } UI.rpMsg=''; const ok=await importText(JSON.stringify(r.g),undefined,{empty:true}); if(ok)UI.impMsg=''; UI.rpMsg=ok?`${r.x.date} 시점을 새 슬롯(${curSlot()})에 복원했습니다.`:(UI.impMsg||'복원하지 못했습니다.'); render(); return ok; },
  async rpOver(k){ if(!G)return false; const x=rpList().find(r=>r.k===k); if(!x||x.n!==curSlot())return false; if(UI.rpAsk!==k){ UI.rpAsk=k; UI.rpMsg=`슬롯 ${x.n}을(를) ${x.date} 시점으로 되돌리려면 한 번 더 누르세요. 지금 상태는 복원 지점으로 먼저 남깁니다.`; render(); return false; } UI.rpAsk=null;
    const r=await rpGame(k); if(r.err){ UI.rpMsg=r.err; render(); return false; } const n=curSlot(); if(saveNow()){ try{ await sbSettle(n); }catch(e){} await rpPut(n,sbGet(n),G,'되돌리기 전'); }
    const ok=await importText(JSON.stringify(r.g)); if(ok)UI.impMsg=''; UI.rpMsg=ok?`${r.x.date} 시점으로 되돌렸습니다. 되돌리기 전 상태도 복원 지점에 남아 있습니다.`:(UI.impMsg||'되돌리지 못했습니다.'); render(); return ok; } });
