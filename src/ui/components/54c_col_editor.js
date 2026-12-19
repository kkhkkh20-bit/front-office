/* ===== Shared column editor (owner + cafe 12-13): any table can let the player show/hide and reorder its columns.
   Stored per table key in localStorage 'fo-cols' (device setting: not in the save, no RNG). The roster keeps its own older store (rcol*).
   Use: defs=[[key,label,cell(row)=>html,{key:1 (accent), tip:'term help'}]]; colPick(tableKey,defs,defaults) gives the defs to draw;
   colEditBtn(tableKey,title) in the toolbar opens the shared list sheet (▲▼ everywhere, drag on PC, "기본값으로").
   Wide tables: colTableWrap(html) scrolls sideways inside its wrapper with a sticky first column (no column pager: data-tw-scroll). */
const COLS_LS='fo-cols';
function colStore(){ if(UI._colStore)return UI._colStore; let c=null; try{ c=JSON.parse(localStorage.getItem(COLS_LS)||'null'); }catch(e){ c=null; } return UI._colStore=c&&typeof c==='object'&&!Array.isArray(c)?c:{}; }
function colSave(){ try{ localStorage.setItem(COLS_LS,JSON.stringify(colStore())); }catch(e){} }
/* resolved order: stored keys that still exist, else the defaults; never empty */
function colKeys(key,all,defaults){ const ok=new Set(all.map(x=>x[0])), s=colStore()[key]; const clean=L=>Array.isArray(L)?[...new Set(L.filter(x=>ok.has(x)))]:[], k=clean(s), def=clean(defaults); return k.length?k:def.length?def:[...ok]; }
/* pure step: keys after one editor action (null = no change). place = drag drop "k:target" puts k before target */
function colStep(keys,all,action,value){ keys=keys.slice(); const has=k=>all.some(x=>x[0]===k);
  if(action==='toggle'){ if(!has(value))return null; const i=keys.indexOf(value); if(i>=0){ if(keys.length===1)return null; keys.splice(i,1); } else keys.push(value); return keys; }
  if(action==='move'){ const s=value.lastIndexOf(':'), k=value.slice(0,s), d=+value.slice(s+1), i=keys.indexOf(k), j=i+d; if(![-1,1].includes(d)||i<0||j<0||j>=keys.length)return null; [keys[i],keys[j]]=[keys[j],keys[i]]; return keys; }
  if(action==='place'){ const s=value.indexOf('>'), k=value.slice(0,s), t=value.slice(s+1), i=keys.indexOf(k); if(i<0||k===t)return null; keys.splice(i,1); const j=t===''?keys.length:keys.indexOf(t); if(j<0||j===i)return null; keys.splice(j,0,k); return keys; }
  return null; }
function colPick(key,defs,defaults,title){ (UI._colCfg=UI._colCfg||{})[key]={key,all:defs.map(d=>[d[0],d[1]]),defaults,title:title||'열 설정'}; const by=new Map(defs.map(d=>[d[0],d])); return colKeys(key,defs,defaults).map(k=>by.get(k)); }
function colEditBtn(key,label){ return `<button type="button" class="btn ced-b" data-a="colEdit" data-v="${esc(key)}" aria-haspopup="dialog">${esc(label||'열 설정')}</button>`; }
const colTh=d=>`<th${d[3]&&d[3].key?' class="key"':''}${d[3]&&d[3].tip?` title="${esc(d[3].tip)}"`:''}>${esc(d[1])}</th>`;
function colTableWrap(html,cls){ return `<div class="tw colx${cls?' '+cls:''}" data-tw-scroll>${html}</div>`; }
/* cafe 12-19 (기록 표 통일): one record table drawn like the season-stats table (stColTable): fixed lead columns (시즌, 구단, ...) that never hide,
   then the picked columns. rows: [{...}]; lead: [[label,cell(row)]]; o.def default keys, o.title editor title, o.cls table class, o.tr(row) row attributes.
   Put colEditBtn(key) in the section head and the html in colTableWrap (sideways scroll, sticky first column, no pager) */
/* a sub-table head inside a card: the eyebrow title and the column button on one .st-head row (html title) */
/* cafe 12-20: the title row of the record cards (국내·아마·해외 season tables): card title, optional (i) note, 열 설정 at the right end of the same row */
function colCardHead(title,key,tip){ return `<div class="row between rec-h"><h2 class="sec">${title}${tip&&typeof hiI==='function'?hiI(tip):''}</h2>${key&&typeof colEditBtn==='function'?colEditBtn(key):''}</div>`; } /* the card title part (csec): full-width head as a card's first child */
function colHead(title,key){ return `<div class="st-head"><div class="eyebrow">${title}</div>${typeof colEditBtn==='function'?colEditBtn(key):''}</div>`; }
function colTable(key,defs,rows,o){ o=o||{}; const C=typeof colPick==='function'?colPick(key,defs,o.def||null,o.title):defs, lead=o.lead||[], td=d=>`<td${d[3]&&d[3].key?' class="key"':''}>`;
  const lc=l=>l[0]==='구단'?' class="st-club"':''; /* 12-20: the club column reads left to right and only as wide as its content (all record tables) */
  return `<table class="st-colt${o.cls?' '+o.cls:''}"><thead><tr>${lead.map(l=>`<th${lc(l)}>${esc(l[0])}</th>`).join('')}${C.map(colTh).join('')}</tr></thead><tbody>${rows.map(r=>`<tr${o.tr?o.tr(r):''}>${lead.map(l=>`<td${lc(l)}>${l[1](r)}</td>`).join('')}${C.map(d=>`${td(d)}${d[2](r)}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
function colEditBody(C){
  const keys=colKeys(C.key,C.all,C.defaults), labels=new Map(C.all), drag=typeof matchMedia==='function'&&matchMedia('(pointer:fine)').matches;
  const row=(k,on,i)=>`<div class="rcol-choice ced-r"${on&&drag?` draggable="true" data-cdrag="${esc(k)}"`:''}>${on&&drag?'<span class="ced-h" aria-hidden="true">⋮⋮</span>':''}<label><input type="checkbox" data-cpick="toggle" data-v="${esc(k)}" ${on?'checked':''} ${on&&keys.length===1?'disabled':''}><span>${esc(labels.get(k))}</span></label>${on?`<span class="rcol-arrows"><button type="button" class="btn" data-cpick="move" data-v="${esc(k)}:-1" ${i?'':'disabled'} aria-label="${esc(labels.get(k))} 앞으로">▲</button><button type="button" class="btn" data-cpick="move" data-v="${esc(k)}:1" ${i<keys.length-1?'':'disabled'} aria-label="${esc(labels.get(k))} 뒤로">▼</button></span>`:''}</div>`;
  const hid=C.all.filter(([k])=>!keys.includes(k));
  return `<div class="ced"><h3>보이는 열 · ${keys.length}개</h3><div class="rcol-choices" data-cdrop="1">${keys.map((k,i)=>row(k,true,i)).join('')}</div>${hid.length?`<h3>숨긴 열</h3><div class="rcol-choices">${hid.map(([k])=>row(k,false,0)).join('')}</div>`:''}<div class="ced-foot"><button type="button" class="btn" data-cpick="reset">기본값으로</button></div></div>`; }
function colEditOpen(key){
  const C=UI._colCfg&&UI._colCfg[key]; if(!C)return;
  const apply=(action,value)=>{ const cur=(UI._colCfg&&UI._colCfg[key])||C, st=colStore();
    if(action==='reset')delete st[key];
    else { const next=colStep(colKeys(key,cur.all,cur.defaults),cur.all,action,value); if(!next)return; st[key]=next; }
    colSave(); if(typeof renderSheet==='function'&&document.querySelector('#sheet .sheet'))renderSheet(); else render(); listSheetBody(colEditBody((UI._colCfg&&UI._colCfg[key])||cur)); };
  listSheetOpen(C.title,colEditBody(C),apply,()=>document.querySelector(`[data-a="colEdit"][data-v="${CSS.escape(key)}"]`));
  /* PC drag: listeners live on the dialog, so they survive body re-renders */
  const dlg=LIST_SHEET&&LIST_SHEET.dialog; if(!dlg)return; let src=null;
  dlg.addEventListener('dragstart',e=>{ const r=e.target.closest&&e.target.closest('[data-cdrag]'); if(!r)return; src=r.dataset.cdrag; r.classList.add('ced-drag'); e.dataTransfer.effectAllowed='move'; try{ e.dataTransfer.setData('text/plain',src); }catch(x){} });
  dlg.addEventListener('dragover',e=>{ if(src==null)return; const r=e.target.closest&&e.target.closest('[data-cdrag],[data-cdrop]'); if(!r)return; e.preventDefault(); dlg.querySelectorAll('.ced-over').forEach(x=>x.classList.remove('ced-over')); if(r.dataset.cdrag)r.classList.add('ced-over'); });
  dlg.addEventListener('drop',e=>{ if(src==null)return; const r=e.target.closest&&e.target.closest('[data-cdrag],[data-cdrop]'), s=src; src=null; dlg.querySelectorAll('.ced-over,.ced-drag').forEach(x=>x.classList.remove('ced-over','ced-drag')); if(!r)return; e.preventDefault(); apply('place',`${s}>${r.dataset.cdrag??''}`); });
  dlg.addEventListener('dragend',()=>{ src=null; dlg.querySelectorAll('.ced-over,.ced-drag').forEach(x=>x.classList.remove('ced-over','ced-drag')); }); }
/* term help on column headers: hover shows the title; a long press (touch) opens the same bubble. No ? icon beside headers (owner UI sheet 12-13) */
if(typeof document!=='undefined'){ let lp=null, held=false; const stop=()=>{ clearTimeout(lp); lp=null; };
  document.addEventListener('touchstart',e=>{ const th=e.target.closest&&e.target.closest('.colx th[title],.colx th[data-tip]'); held=false; stop(); if(!th||e.touches?.length!==1)return; lp=setTimeout(()=>{ held=true; if(typeof tipShow==='function')tipShow(th); },500); },{passive:true});
  ['touchend','touchmove','touchcancel'].forEach(t=>document.addEventListener(t,stop,{passive:true}));
  document.addEventListener('click',e=>{ if(held&&e.target.closest&&e.target.closest('.colx th')){ held=false; e.preventDefault(); e.stopPropagation(); } },true); }
