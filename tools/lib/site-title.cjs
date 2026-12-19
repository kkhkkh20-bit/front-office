const vm = require('node:vm');

// Render the same main menu as the game, without evaluating any game script.
function titleMarkup(ui, engine) {
  const first = ui.indexOf('function startScreen0(){');
  const next = ui.indexOf("  if(st==='cuphof')", first);
  const version = engine.match(/const GAME_VER='([^']+)'/);
  const feedback = ui.match(/const FEEDBACK_URL='([^']+)'/);
  const ladder = engine.match(/\bLADDER_ON=(true|false)\b/);
  const abroad = engine.match(/\bABROAD_START_ON=(true|false)\b/);
  if (first < 0 || next < 0 || !version || !feedback || !ladder || !abroad) {
    throw new Error('Website title source is missing');
  }
  const context = {
    UI: {}, G: null, meta: () => ({slots: {1: {name: '저장된 게임'}}}),
    NOT_AFFIL: '', LADDER_ON: ladder[1] === 'true', ABROAD_START_ON: abroad[1] === 'true', GAME_VER: version[1],
    FEEDBACK_URL: feedback[1], titleResumeSlot: () => 1, slotIsLive: () => false, worldEarly() {},
    cupEventOn: () => false, inFrame: () => false, esc: value => value,
  };
  const source = ui.slice(first, next) + '}\nstartScreen0()';
  return vm.runInNewContext(source, context).replace(/<button(?=[^>]*data-a=")/g, '<button disabled')
    .replace('data-a="tsCont"', 'data-a="tsCont" hidden');
}

// Pull the small tournament availability check out of the game bundle for the title.
function titleCupProbe(ui, engine) {
  const api = ui.indexOf('async function cupJson(');
  const say = ui.indexOf('function cupSay(', api);
  const stage = ui.indexOf('const cupDl=');
  const entries = ui.indexOf('function cupEntsLoad(', stage);
  const deadline = engine.match(/function cupKstMs\(s\) \{[\s\S]*?\n  \}/);
  if (api < 0 || say < 0 || stage < 0 || entries < 0 || !deadline) {
    throw new Error('Website title tournament probe is missing');
  }
  return `(()=>{${deadline[0]}
const FrontOfficeCore={cupKstMs},CUP={cfg:null,pub:null};
${ui.slice(api, say)}
${ui.slice(stage, entries)}
cupTitleProbe();})();`;
}

function titleNotices(ui, engine = '') {
  const from = ui.indexOf('function saveEmbedded(');
  const to = ui.indexOf('let SAVE_PERSIST=', from);
  if (from < 0 || to < 0) throw new Error('Website title browser notices are missing');
  const version = (engine.match(/const GAME_VER='([^']+)'/) || [])[1] || '';
  // The in-app notice keeps the game's GA events (inapp_notice_shown/click, same params).
  // The light title never sent them, so clicks vanished from the dashboard after 12-08.
  return `(()=>{
    const UI={};
    const teleEv=(name,p)=>{try{if(!window._gaBoot||typeof gtag!=='function')return;const c=document.querySelector('meta[name="fronttime-commit"]')?.content||'',b=document.querySelector('meta[name="fronttime-build"]')?.content||'';gtag('event',name,Object.assign({ver:${JSON.stringify(version)}+(c||b?'-'+(c?c.slice(0,7):b.slice(0,8)):''),tab:'',sub:''},p));}catch(e){}};
    const esc=value=>String(value).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
    ${ui.slice(from,to)}
    const title=document.getElementById('site-title');
    title.insertAdjacentHTML('afterbegin',saveEmbedBanner()+inappBanner());
    const banner=title.querySelector('.inapp');
    if(banner){
      title.classList.add('has-inapp');
      banner.addEventListener('click',event=>{
        const button=event.target.closest('[data-v]');
        if(!button)return;
        event.stopPropagation();
        const v=button.dataset.v;
        teleEv('inapp_notice_click',{app:inappKind(),act:v,os:inappOs(),transport_type:'beacon'});
        if(v==='close'){
          try{sessionStorage.setItem('fo_inapp_x','1');}catch(error){}
          banner.remove();
          title.classList.remove('has-inapp');
        }else if(v==='copy'){
          inappCopy(location.href.split('#')[0]).then(ok=>{
            const message=banner.querySelector('[role="status"]')||document.createElement('p');
            message.setAttribute('role','status');
            message.className='inapp-s';
            message.textContent=ok?(inappOs()==='ios'?INAPP_COPIED:'주소를 복사했습니다. Chrome 주소창에 붙여 넣으세요.'):'이 브라우저에서 주소를 복사하지 못했습니다.';
            banner.append(message);
          });
        }
        // Links (Chrome intent, KakaoTalk external open) follow their href.
      });
    }
  })();`;
}


// Show unseen notes directly on the light title without fetching the game (owner 12-12).
function titlePatchNew(ui) {
  const key = ui.match(/const PATCH_KEY='([^']+)'/);
  const cafe = ui.match(/const FEEDBACK_URL='([^']+)'/); /* owner 12-19: the title update popup keeps the cafe button the in-game popup has */
  const from = ui.indexOf('const PATCH=[');
  if (!key || from < 0) throw new Error('Website title patch ids are missing');
  const src = ui.slice(from, from + 400000);
  const heads = [...src.matchAll(/\{id:'([^']+)',d:'((?:[^'\\]|\\.)*)',t:'((?:[^'\\]|\\.)*)',items:\[/g)].slice(0, 15); /* 12-19: a title with an escaped quote (2026-12-19-editor-nofire) was skipped, so the title popup lost that entry */
  if (!heads.length) throw new Error('Website title patch ids are missing');
  /* every game patch id, so closing the title popup marks the whole list seen (the in-game popup compares all ids) */
  const end0 = ui.indexOf('\n];', from); const list0 = ui.slice(from, end0 > from ? end0 : undefined); const all = [...list0.matchAll(/\{\s*id:\s*(['"])(.+?)\1\s*,\s*d:/g)].map(m => m[2]);
  /* an id the title cannot read stays unseen forever and the game re-opens the update popup after every title action (12-16) */
  if (all.length !== (list0.match(/\{\s*id:\s*['"]/g) || []).length) throw new Error('Website title cannot read every patch id');
  /* owner 12-12: the update popup shows on the title itself (no game bundle download first); entries keep the game's id/date/title/items */
  const L = heads.map((m, k) => { const end = k + 1 < heads.length ? heads[k + 1].index : src.indexOf(']}', m.index) + 2; const body = src.slice(m.index + m[0].length, end); const un = v => v.replace(/\\'/g, "'"); const items = [...body.matchAll(/\{(?:[^{}']|'(?:[^'\\]|\\.)*')*\}|'((?:[^'\\]|\\.)*)'/g)].map(x => { if (x[0][0] !== '{') return un(x[1]); const f = k => { const v = x[0].match(new RegExp('\\b' + k + ":(?:'((?:[^'\\\\]|\\\\.)*)'|(\\d+))")); return v ? un(v[1] ?? v[2]) : ''; }; return f('img') ? { img: f('img'), t: f('t'), w: +f('w') || 0, h: +f('h') || 0 } : null; }).filter(Boolean).slice(0, 8); return [m[1], un(m[2]), un(m[3]), items]; }); /* picture items {img,t,w,h} (owner 12-12) become figures; the <img> is lazy and exists only while the popup is open */
  return `(()=>{
    const L=${JSON.stringify(L)}, ALL=${JSON.stringify(all)}, K=${JSON.stringify(key[1])}, CAFE=${JSON.stringify(cafe ? cafe[1] : '')};
    let s='';try{s=localStorage.getItem(K)||'';}catch(e){}
    /* same rules as the game's patchSeenSet: no record -> newest 2 (only with a save; see below); old single-id record -> that id and every older-dated id count as seen */
    const day=i=>/^\\d{4}-\\d{2}-\\d{2}/.test(i||'')?i.slice(0,10):'';
    let seen=null;
    if(s&&s[0]==='['){try{seen=new Set(JSON.parse(s));}catch(e){seen=null;}}
    else if(s){const d=day(s);seen=new Set(ALL.filter(i=>i===s||(d&&day(i)&&day(i)<d)));}
    /* first visit (no record, no save in this browser): no popup, every id is recorded as seen (GA4 12-16: first-visit club picks fell after the title popup shipped) */
    const saved=()=>{try{if(localStorage.getItem('danjang-v4')!=null)return true;for(let i=1;i<=10;i++)if(localStorage.getItem('danjang-v4-s'+i)!=null)return true;return /"slots"\\s*:\\s*\\{\\s*"/.test(localStorage.getItem('danjang-meta')||'');}catch(e){return false;}};
    let n=seen?L.filter(x=>!seen.has(x[0])).slice(0,6):L.slice(0,2);
    if(!seen&&!saved()){n=[];try{localStorage.setItem(K,JSON.stringify(ALL));}catch(e){}}
    if(!seen)seen=new Set();
    const show=(n,more)=>{
    const e=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const shell=document.getElementById?.('site-title');
    const w=document.createElement('div'); w.className=shell?.querySelector('.fb-park')?'tpn-w tpn-park':'tpn-w';
    w.innerHTML='<div class="tpn" role="dialog" aria-modal="true" aria-labelledby="tpn-label"><div class="tpn-h" id="tpn-label">'+(more?'패치 노트':'업데이트 소식')+'</div><div class="tpn-b" tabindex="0" role="region" aria-label="업데이트 내용">'+n.map(x=>'<div class="tpn-e"><div class="tpn-d">'+e(x[1])+'</div><div class="tpn-t">'+e(x[2])+'</div><ul>'+x[3].map(i=>typeof i==='string'?'<li>'+e(i)+'</li>':'<li class="tpn-fl"><figure class="tpn-f"><img src="'+e(i.img)+'" alt=""'+(i.w&&i.h?' width="'+i.w+'" height="'+i.h+'"':'')+' loading="lazy" decoding="async" onerror="this.remove()">'+(i.t?'<figcaption>'+e(i.t)+'</figcaption>':'')+'</figure></li>').join('')+'</ul></div>').join('')+'</div>'+(CAFE?'<a class="tpn-cafe" href="'+e(CAFE)+'" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="12" fill="#03C75A"/><path d="M6.3 8.6h9.4v4.1a4.2 4.2 0 0 1-4.2 4.2h-1a4.2 4.2 0 0 1-4.2-4.2z" fill="#fff"/><path d="M15.6 9.8h.9a2 2 0 0 1 0 4h-1.1" fill="none" stroke="#fff" stroke-width="1.5"/></svg><b>공식 카페 · 프런트야구</b><span>육성 공략·운영 노하우, 내 구단 자랑, 건의와 버그 제보까지. 다른 단장님들과 함께 나눠 보세요.</span><i>카페 둘러보기 ›</i></a>':'')+(more?'<div class="tpn-row"><button type="button" class="tpn-all">전체 패치노트</button><button type="button" class="tpn-ok">닫기</button></div>':'<button type="button" class="tpn-ok">확인</button>')+'</div>';
    const st=document.createElement('style'); st.textContent='.tpn-w{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box}.tpn{background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:12px;width:min(560px,100%);max-height:86vh;display:flex;flex-direction:column;box-sizing:border-box}.tpn-h{font-weight:700;font-size:17px;padding:14px 16px;border-bottom:1px solid #30363d}.tpn-b{overflow:auto;padding:8px 16px}.tpn-e{padding:10px 0;border-bottom:1px solid #21262d}.tpn-d{font-size:12px;color:#8b949e}.tpn-t{font-weight:700;margin:2px 0 6px;word-break:keep-all}.tpn ul{margin:0;padding-left:18px;font-size:13px;line-height:1.55;color:#c9d1d9}.tpn li{margin:3px 0;word-break:keep-all;overflow-wrap:anywhere}.tpn li.tpn-fl{list-style:none;margin:8px 0 8px -18px}.tpn-f{margin:0;display:grid;gap:5px;min-width:0}.tpn-f img{width:100%;max-width:720px;height:auto;border-radius:8px;border:1px solid #30363d;display:block}.tpn-f figcaption{font-size:12.5px;line-height:1.5;color:#8b949e}.tpn-row{display:flex;gap:8px;margin:12px 16px 14px}.tpn-row .tpn-ok,.tpn-row .tpn-all{margin:0;flex:1}.tpn-all{padding:10px;border-radius:8px;border:1px solid #30363d;background:#21262d;color:#e6edf3;font-weight:700;font-size:15px;cursor:pointer}.tpn-cafe{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:2px 10px;align-items:center;margin:10px 16px 0;padding:10px 12px;border-radius:8px;text-decoration:none;color:inherit;border:1px solid #1f6f43;background:#12261b}.tpn-cafe svg{grid-row:1/3;grid-column:1;display:block}.tpn-cafe b{grid-column:2;font-size:13px}.tpn-cafe span{grid-column:2;font-size:12px;color:#8b949e;line-height:1.45;word-break:keep-all}.tpn-cafe i{grid-row:1/3;grid-column:3;font-style:normal;font-weight:800;font-size:13px;color:#fff;background:#03c75a;border-radius:6px;padding:8px 12px;white-space:nowrap}.tpn-cafe:hover i{background:#02b350}.tpn-ok{margin:12px 16px 14px;padding:10px;border-radius:8px;border:0;background:#2f81f7;color:#fff;font-weight:700;font-size:15px;cursor:pointer}';
    const body=w.querySelector('.tpn-b'),ok=w.querySelector('.tpn-ok');
    const close=()=>{
      for(const i of ALL)seen.add(i);
      try{localStorage.setItem(K,JSON.stringify([...seen]));}catch(e){}
      w.remove();st.remove();
      if(shell){
        shell.inert=false;
        shell.querySelector('.fb-button.primary:not([hidden])')?.focus({preventScroll:true});
      }
    };
    ok.onclick=close; const all=w.querySelector('.tpn-all'); if(all)all.onclick=()=>{close();globalThis.fronttimeGo?.('tsGo','patch');}; w.onclick=ev=>{ if(ev.target===w)close(); };
    w.onkeydown=ev=>{
      if(ev.key==='Escape'){ev.preventDefault();close();}
      else if(ev.key==='Tab'){ev.preventDefault();(document.activeElement===ok?body:ok).focus();}
    };
    const add=()=>{
      document.head.appendChild(st);document.body.appendChild(w);
      if(shell)shell.inert=true;
      body.focus?.({preventScroll:true});
    };
    if(document.body)add(); else document.addEventListener('DOMContentLoaded',add);
    };
    /* owner 12-16: the title's 패치 노트 button opens this popup at once; the full board loads the game only on request */
    globalThis.fronttimeTitleNotes=()=>show(L,1);
    if(n.length)show(n,0);
  })();`;
}

// Runs before the title buttons accept input.
function prepareTitle(scripts, fontURL) {
  // The title arrived. A later deploy needs its own retry allowance.
  try { sessionStorage.removeItem('fbBootAuto'); } catch {}
  const shell = document.getElementById('site-title');
  const box = document.getElementById('boot-status');
  const message = document.getElementById('boot-message');
  const retry = document.getElementById('boot-retry');
  const progress = box.querySelector('progress');
  const percent = document.getElementById('boot-percent');
  const continueButton = shell.querySelector('[data-a="tsCont"]');
  const newButton = shell.querySelector('[data-v="mode"]');
  // Mirror the game's one optional entry. Don't load the game or request a
  // public listing until the recipient actually opens the shared roster.
  const showRosterInvite = () => {
    if (!shell.isConnected) return;
    const current = shell.querySelector('[data-a="hubOpenLink"]');
    if (!/^#roster=FO-r[0-9a-f]{12}$/i.test(location.hash)) { current?.remove(); return; }
    if (current) return;
    const button = document.createElement('button');
    button.className = 'fb-button';
    button.dataset.a = 'hubOpenLink';
    button.appendChild(document.createElement('b')).textContent = '공유 로스터 보기';
    continueButton.before(button);
  };
  showRosterInvite();
  window.addEventListener('hashchange', showRosterInvite);
  try {
    const raw = localStorage.getItem('danjang-meta');
    let meta;
    try { meta = JSON.parse(raw); } catch { /* Numbered local saves can still be recovered by the game. */ }
    const slots = meta?.slots && !Array.isArray(meta.slots) ? meta.slots : {};
    // Bind the displayed save before the game bundle loads. Reading storage keys
    // avoids loading large slot bodies into the lightweight title page.
    const keys = new Set(Object.keys(localStorage));
    const ids = Array.from({length: 10}, (_, i) => i + 1);
    const order = ids.includes(meta?.active) ? [meta.active, ...ids] : ids;
    const id = order.find(n => keys.has('danjang-v4-s' + n) || (slots[n]?.idb && !slots[n].lost));
    if (id || keys.has('danjang-v4')) {
      const slot = slots[id];
      const label = [slot?.name, slot?.date].filter(x => typeof x === 'string' && x).join(' · ');
      if (id) continueButton.dataset.v = String(id);
      else delete continueButton.dataset.v; // A legacy unnumbered save is assigned a slot at boot.
      continueButton.querySelector('span').textContent = label || (id ? '슬롯 ' + id : '저장된 게임');
      continueButton.hidden = false;
    }
  } catch (error) { /* Save access is checked again by the game. */ }
  if (continueButton.hidden) {
    newButton.classList.add('primary');
    const description = document.createElement('span');
    description.textContent = '단장 취임 · 창단 드래프트';
    newButton.append(description);
  }
  let flight;
  let action;
  let index = 0;
  let executed = false;
  let retryToken = '';
  const assetURL = url => url + retryToken;
  function download({id, url}) {
    return new Promise((resolve, reject) => {
      const script = document.createElement(id === 'style' ? 'link' : 'script');
      script.id = id;
      if (id === 'style') {
        script.rel = 'stylesheet';
        script.href = assetURL(url);
      } else {
        script.src = assetURL(url);
      }
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        reject(new Error(id));
      };
      document.head.append(script);
    });
  }
  function ready() {
    return new Promise((resolve, reject) => {
      const timer = setInterval(() => {
        if (performance.getEntriesByName('fronttime-menu-ready').length && document.querySelector('#app .fb-menu')) {
          clearInterval(timer);
          clearTimeout(limit);
          resolve();
        }
      }, 25);
      const limit = setTimeout(() => {
        clearInterval(timer);
        reject(new Error('menu'));
      }, 10000);
    });
  }
  function replay() {
    if (!action) return;
    const target = Array.from(document.querySelectorAll('#app [data-a]')).find(el =>
      el.dataset.a === action.a && el.dataset.v === action.v);
    if (target) target.click();
    else if (action.a === 'tsCont') A.tsCont(action.v);
    else if (action.v === 'cuphof') A.tsGo('cuphof');
  }
  function open() {
    if (flight) return flight;
    shell.inert = true;
    box.hidden = false;
    box.removeAttribute('data-failed');
    retry.hidden = true;
    message.textContent = '불러오는 중…';
    if (fontURL) {
      const fonts = document.createElement('link');
      fonts.rel = 'stylesheet';
      fonts.media = 'print';
      fonts.href = fontURL;
      fonts.onload = () => { fonts.media = 'all'; };
      document.head.append(fonts);
      fontURL = '';
    }
    const links = scripts.slice(index).map(({id, url}) => {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = id === 'style' ? 'style' : 'script';
      link.href = assetURL(url);
      document.head.append(link);
      return link;
    });
    const slow = setTimeout(() => {
      message.textContent = '게임 파일을 불러오는 중입니다. 연결이 느리면 시간이 더 걸릴 수 있습니다.';
      retry.hidden = false;
      window.fronttimeBoot?.fail('불러오기가 20초 넘게 걸립니다.', 1);
    }, 20000);
    flight = (async () => {
      try {
        for (; index < scripts.length; index++) {
          await download(scripts[index]);
          if (index === scripts.length - 1) executed = true;
          progress.value = index + 1;
          const share = progress.value / progress.max;
          percent.textContent = Math.floor(share * 100) + '%';
          box.style.setProperty('--fb-progress', String(share));
          box.dataset.bases = String(Math.min(3, Math.floor(share * 4)));
          if (share >= .75) box.dataset.finishing = '1';
        }
        await ready();
        try { sessionStorage.removeItem('fbBootAct'); } catch {}
        window.removeEventListener('hashchange', showRosterInvite);
        shell.remove();
        document.getElementById('app').hidden = false;
        box.remove();
        const notice = document.querySelector('#app .pn-w [data-a="patchOk"]');
        if (notice) notice.addEventListener('click', () => setTimeout(replay, 0), {once: true});
        else replay();
      } catch (error) {
        box.dataset.failed = '1';
        message.textContent = '게임을 불러오지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.';
        retry.hidden = false;
        window.fronttimeBoot?.fail(executed ? error.message : error.message + ' 파일 받기 실패', executed ? 1 : 0);
        flight = null;
        if (!executed && !retryToken) reloadIfReplaced();
      } finally {
        clearTimeout(slow);
        links.forEach(link => link.remove());
      }
    })();
    return flight;
  }
  // Check the manifest once per attempt. An unavailable or stalled manifest
  // must not prevent a retry of the failed file on the current build.
  async function stale() {
    const build = document.querySelector('meta[name="fronttime-build"]')?.content;
    if (!build || typeof AbortController !== 'function') return false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch('release.json?t=' + Date.now(), {cache: 'no-store', signal: controller.signal});
      const next = response.ok ? await response.json() : null;
      return !!next?.build && next.build !== build;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }
  // A deploy between opening the title and pressing a button removes the old
  // hashed files (GA4 12-16: boot_fail doubled once main deployed many times a day).
  // Reload once by itself and repeat the pressed button on the new build.
  async function reloadIfReplaced() {
    let previous;
    try { previous = JSON.parse(sessionStorage.getItem('fbBootAct')); } catch {}
    if (Date.now() - (previous?.t || 0) < 120000) return;
    if (!(await stale()) || flight || executed || !shell.isConnected) return;
    try {
      const data = JSON.stringify({a: action?.a, v: action?.v, t: Date.now()});
      sessionStorage.setItem('fbBootAct', data);
      if (sessionStorage.getItem('fbBootAct') !== data) return;
    } catch { return; }
    message.textContent = '새 버전을 받는 중…';
    retry.hidden = true;
    location.reload();
  }
  // A title kept open in a background tab can outlive several deploys.
  let hiddenAt = 0;
  const recheck = () => stale().then(changed => { if (changed && !flight && !executed && shell.isConnected) location.reload(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 300000 && !flight) recheck();
    hiddenAt = 0;
  });
  window.addEventListener('pageshow', event => { if (event.persisted && !flight) recheck(); });
  retry.addEventListener('click', async () => {
    if (retry.disabled || retry.hidden) return;
    if (flight || executed || retryToken) return location.reload();
    retry.disabled = true;
    try {
      const changed = await stale();
      if (flight || executed || !shell.isConnected) return;
      if (changed) return location.reload();
      retryToken = '?retry=' + Date.now();
      open();
    } finally {
      retry.disabled = false;
    }
  });
  shell.addEventListener('click', event => {
    const button = event.target.closest('button[data-a]');
    if (!button || flight) return;
    if (button.dataset.a === 'tsGo' && button.dataset.v === 'patch' && window.fronttimeTitleNotes) { window.fronttimeTitleNotes(); return; }
    action = {...button.dataset};
    open();
  });
  window.fronttimeOpen = open;
  window.fronttimeGo = (a, v) => { if (flight) return; action = {a, v}; open(); };
  shell.querySelectorAll('button[data-a]').forEach(button => { button.disabled = false; });
  let resume;
  try { resume = JSON.parse(sessionStorage.getItem('fbBootAct')); } catch {}
  if (resume && Date.now() - resume.t < 120000) {
    // Wait for the update popup, which the title extras add right after this function.
    const go = () => {
      if (document.querySelector('.tpn-w')) return setTimeout(go, 300);
      if (flight || !shell.isConnected) return;
      action = resume.a ? {a: resume.a, v: resume.v} : undefined;
      open();
    };
    setTimeout(go, 0);
  }
}

module.exports = { titlePatchNew,titleMarkup, titleCupProbe, titleNotices, prepareTitle};
