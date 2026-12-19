/* 서버 v1(/api/v1) 연결부: 웹·안드로이드(TWA/Capacitor)·스팀(Electron/Tauri 포장)이 같은 코드를 쓴다. 게임 상태(G)·화면을 참조하지 않는다.
   유저 래더 화면이 기본으로 쓴다(사용자 11-17 "화면도 새 서버로 바로 전환해"). 끄기(시험·문제 생겼을 때): localStorage 'fo-net-v1' = '0' 또는 주소 ?net=kv.
   주소 ?net=v1 은 '0'이어도 켠다. 화면 연결 순서: docs/design/server-v1-2026-11-17.md 12절.
   - base: 웹은 ''(같은 출처). 앱 포장은 배포 주소(예 'https://fronttime.example.workers.dev')를 넣는다(서버 V1_ORIGINS에 앱 출처도 넣어야 한다).
   - 재시도: 연결 실패·5xx(503 not_configured 제외)는 2번까지 다시(0.4초, 1.2초). 429는 다시 하지 않는다.
   - 리그 결과(외부 검수 11-17 P1, 결과 줄 하나로): 결과는 먼저 기기 줄에 넣고(key마다 한 번), 늘 가장 오래된 것부터 하나씩 보낸다(승강 순서가 바뀌지 않게).
     서버가 받거나(200) 영구 거절(400·404·409·422: 다시 보내도 같음)이면 그 key만 지금 줄에서 뺀다(읽고-고치고-쓰기: 보내는 사이 들어온 결과를 지우지 않음).
     401은 줄에 두고 authNeeded를 세운다(화면이 플레이어를 다시 만들고 다시 보냄). 429는 Retry-After(없으면 30초·60초…)까지 기다린다. 연결 실패·5xx는 다음 기회에.
     같은 key는 서버가 한 번만 센다(dup).
   - 서버가 v1을 아직 안 켰으면(503 not_configured) status='off' → 화면은 지금의 KV 래더(/api/ladder)를 그대로 쓴다. */
export const NET_V = 1;
export const NET_FLAG = 'fo-net-v1', NET_TOKEN = 'fo-net-v1-token', NET_PLAYER = 'fo-net-v1-player', NET_QUEUE = 'fo-net-v1-queue', NET_QMAX = 60;
export const NET_DEV = 'fo-net-v1-dev'; /* 래더 v4: 이 기기 표식(무작위 32자, 서버는 해시만 둔다. '같은 기기에서 여러 덱' 감지용, docs/privacy.md). 토큰을 버려도 남는다 */
export const NET_PENDING = 'fo-net-v1-pending-owner'; /* 토큰 발급 전 오프라인 결과의 이 기기 영수증. 계정 선택/로그아웃 때 폐기한다. */
/* 결과 보내기 응답 나누기: ok(받음) · drop(영구 거절, 줄에서 뺌) · auth(401, 다시 로그인) · wait(429) · retry(연결 실패·5xx) */
export const netResultKind = r => r.ok ? 'ok' : r.status === 401 ? 'auth' : r.status === 429 ? 'wait' : r.off || r.offline || !r.status || r.status >= 500 || r.status === 408 || r.status === 403 ? 'retry' : 'drop';
const g = () => (typeof globalThis !== 'undefined' ? globalThis : {});
function store(s) {
  s = s || (() => { try { return g().localStorage || null; } catch (e) { return null; } })();
  return { get: k => { try { return s ? s.getItem(k) : null; } catch (e) { return null; } }, set: (k, v) => { try { if (!s) return false; v == null ? s.removeItem(k) : s.setItem(k, v); return true; } catch (e) { return false; } } }; /* 쓰기 성공 여부(외부 검수 11-17 #46) */
}
export function netEnabled(storage, search) {
  try { search = String((search ?? (g().location ? g().location.search : '')) || ''); } catch (e) { search = ''; }
  const q = (search.match(/(?:^|[?&])net=([^&]*)/) || [])[1];
  if (q === 'v1') return true; if (q === 'kv' || q === 'off' || q === '0') return false;
  return store(storage).get(NET_FLAG) !== '0';
}
/* 이 기기에서 서버 v1 끄기/다시 켜기(서버 기록 지우기 뒤 자동으로 다시 만들지 않게) */
export function netSetEnabled(on, storage) { store(storage).set(NET_FLAG, on ? null : '0'); }
/* 플랫폼: 앱 포장이 window.FT_PLATFORM을 정하면 그것, 아니면 흔적으로 추정 */
export function netPlatform(w) {
  w = w || g();
  try {
    const f = String(w.FT_PLATFORM || '').toLowerCase(); if (['web', 'android', 'steam'].includes(f)) return f;
    if (w.Capacitor && typeof w.Capacitor.getPlatform === 'function' && w.Capacitor.getPlatform() === 'android') return 'android';
    if (w.__TAURI__ || w.steamworks || (w.process && w.process.versions && w.process.versions.electron)) return 'steam';
    const ua = String((w.navigator && w.navigator.userAgent) || ''); if (/Electron\//.test(ua)) return 'steam';
    if (w.document && /^android-app:/.test(String(w.document.referrer || ''))) return 'android';
  } catch (e) {}
  return 'web';
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

export function netCreate(o) {
  o = o || {};
  const st = store(o.storage), fetchFn = o.fetch || ((...a) => g().fetch(...a)), base = String(o.base ?? '').replace(/\/+$/, ''), platform = o.platform || netPlatform(), client = `${platform}/${o.version || NET_V}`;
  const retries = o.retries ?? 2, wait = o.sleep || sleep, timeout = o.timeout || 8000;
  const N = { status: 'unknown', platform, base, last: null }, resultOwners=new Set();
  const token = () => st.get(NET_TOKEN);
  N.player = () => { try { return JSON.parse(st.get(NET_PLAYER) || 'null'); } catch (e) { return null; } };
  let pendingFallback=null;
  const pendingOwner=()=>{const saved=st.get(NET_PENDING);if(/^pending:[0-9a-f]{32}$/.test(saved||'')){pendingFallback=null;return saved;}if(pendingFallback){const receipt=pendingFallback;if(st.set(NET_PENDING,receipt))pendingFallback=null;return receipt;}try{const a=new Uint8Array(16);g().crypto.getRandomValues(a);const receipt='pending:'+Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');if(!st.set(NET_PENDING,receipt))pendingFallback=receipt;return receipt;}catch(e){return null;}};
  const pendingForget=()=>{pendingFallback=null;st.set(NET_PENDING,null);};
  let generation=0, authMark=null, lastOwner=N.player()?.id||null;
  N.account=()=>{const t=token(),pid=N.player()?.id||null;if(t||pid)pendingForget();const pending=t||pid?null:pendingOwner(),mark=t+'|'+(pid||'')+'|'+(pending||'');if(mark!==authMark){authMark=mark;generation++;if(pid)lastOwner=pid;N.done={};N.authNeeded=false;N.waitUntil=0;}return {generation,token:t,pid,pending};};
  N.current=a=>{const b=N.account();return !!a&&a.generation===b.generation&&a.token===b.token&&a.pid===b.pid;};
  N.cancelAnonymousCreation=a=>{if(!N.current(a)||a.pid||a.token)return false;generation++;return true;};
  N.hasOwnedResults=a=>{const owner=a?.pid||a?.pending;return N.current(a)&&!!owner&&(resultOwners.has(owner)||N.queue().some(x=>x._owner===owner));};
  N.setAccount=(player,t)=>{if(!player?.id||!t)return false;const oldT=token(),oldP=st.get(NET_PLAYER);if(!st.set(NET_PLAYER,JSON.stringify(player))||!st.set(NET_TOKEN,t)){st.set(NET_PLAYER,oldP);st.set(NET_TOKEN,oldT);N.account();return false;}pendingForget();N.account();return true;};
  if(!o.storage&&typeof g().addEventListener==='function')g().addEventListener('storage',e=>{if(e.key===NET_TOKEN||e.key===NET_PLAYER||e.key===NET_PENDING||e.key===null){generation++;N.account();}});
  N.signedIn = () => !!token();
  N.forget = clearQueue => { generation++;pendingForget();st.set(NET_TOKEN, null); st.set(NET_PLAYER, null); N.account(); if (clearQueue) {st.set(NET_QUEUE, null);memQ=null;} }; /* 토큰만 버리면 못 보낸 결과 줄은 남긴다(외부 검수 11-17 P1) */
  /* → {ok, status, data, offline} (던지지 않는다) */
  N.call = async (method, path, body, c) => {
    c = c || {}; const account=N.account(), bound=c.auth!==false; const h = { 'X-FT-Client': client }; if (body != null) h['Content-Type'] = 'application/json';
    if (c.auth !== false && token()) h.Authorization = 'Bearer ' + token();
    const tries = c.retries ?? retries;
    for (let i = 0; ; i++) {
      if(bound&&!N.current(account))return {ok:false,status:0,stale:true,data:null};
      let r = null, data = null;
      try {
        const ac = typeof AbortController !== 'undefined' ? new AbortController() : null, t = ac ? setTimeout(() => ac.abort(), timeout) : null;
        try { r = await fetchFn(base + '/api/v1' + path, { method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store', credentials: base ? 'omit' : 'same-origin', signal: ac ? ac.signal : undefined }); }
        finally { if (t) clearTimeout(t); }
        try { data = await r.json(); } catch (e) { data = null; }
      } catch (e) { r = null; }
      if(bound&&!N.current(account))return {ok:false,status:0,stale:true,data:null};
      if (r && r.status === 429) { let ra = 0; try { ra = +(r.headers && r.headers.get && r.headers.get('Retry-After')) || 0; } catch (e) {} return N.last = { ok: false, status: 429, data, retryAfter: ra || (data && +data.retry_after) || 0 }; }
      if (r && r.status === 503 && data && data.error === 'not_configured') { N.status = 'off'; return N.last = { ok: false, status: 503, data, off: true }; }
      if (r && r.status < 500) { if (r.ok) N.status = 'ok'; return N.last = { ok: r.ok, status: r.status, data }; }
      if (i >= tries) { if (!r) N.status = 'offline'; return N.last = { ok: false, status: r ? r.status : 0, data, offline: !r }; }
      await wait(400 * Math.pow(3, i));
    }
  };
  N.probe = async () => { const r = await N.call('GET', '/health', null, { auth: false, retries: 0 }); if (r.ok){N.season = r.data.season;N.features=r.data.features||{};} return N.status; };
  /* 처음이면 익명 플레이어를 만든다. 닉네임은 처음 한 번 */
  let ep = null; /* 동시에 불려도 플레이어는 하나만 만든다(외부 검수 11-17 #45) */
  N.ensurePlayer = (nickname, extra) => { if (token()) return Promise.resolve({ ok: true, data: { player: N.player() } }); if (ep) return ep; const p = ep = mkPlayer(nickname, extra); const clr = () => { if (ep === p) ep = null; }; p.then(clr, clr); return p; };
  const mkPlayer = async (nickname, extra) => {
    if (token()) return { ok: true, data: { player: N.player() } };
    const account=N.account(),lastBefore=lastOwner; const r = await N.call('POST', '/player', Object.assign({ nickname, platform }, extra || {}), { auth: false, retries: 1 });
    if(!N.current(account))return {ok:false,status:0,stale:true,data:null};
    if (r.ok && r.data && r.data.token) { if(!N.setAccount(r.data.player,r.data.token))return {ok:false,status:0,storage:true,data:null};if(!lastBefore&&account.pending)qSet(L=>L.map(x=>{if(x._owner!==account.pending)return x;resultOwners.add(r.data.player.id);return Object.assign({},x,{_owner:r.data.player.id});})); }
    return r;
  };
  N.rename = async nickname => { const account=N.account(); const r = await N.call('POST', '/player', { nickname, platform }); if(!N.current(account))return {ok:false,status:0,stale:true,data:null}; if (r.ok) st.set(NET_PLAYER, JSON.stringify(r.data.player)); return r; };
  /* 기기 표식: 처음 한 번 crypto로 만든다(crypto가 없으면 보내지 않는다. 본게임 난수 Math.random은 쓰지 않는다) */
  N.devId = () => { let d = st.get(NET_DEV); if (d && /^[0-9a-f]{32}$/.test(d)) return d; try { const a = new Uint8Array(16); g().crypto.getRandomValues(a); d = [...a].map(x => x.toString(16).padStart(2, '0')).join(''); st.set(NET_DEV, d); return d; } catch (e) { return null; } };
  /* 덱 올리기. x: {auto:1}(자동 등록) · {man:1}(직접 등록, 하루 1회) · 없으면 맞추기. 래더 v4 */
  /* edited: 편집된 저장 표시(o.edited(), 에디터 기획 1단계). 화면이 편집된 저장의 등록을 먼저 막고, 서버도 true면 거절한다 */
  /* rs: roster-file start (owner 12-16). The Worker then checks the shared deck rules (cupElig) and refuses with roster_rule; sent only when true */
  N.putDeck = (e, tier, wid, x) => N.call('PUT', '/ladder/deck', Object.assign({ e, tier, wid, edited: !!(o.edited && o.edited()) }, o.rs && o.rs() ? { rs: 1 } : {}, x || {}, x && (x.auto || x.man) ? { dev: N.devId() } : {}));
  N.autoSet = on => N.call('PUT', '/ladder/auto', { on: !!on }, { retries: 1 }); /* 자동 참가 켜기·끄기(끄면 서버 덱 지움) */
  N.live = body => N.call('POST', '/ladder/live', Object.assign({}, body, o.edited && o.edited() ? { edited: true } : {}), { retries: 0 }); /* 진행 중 리그(관리자 한눈 보기). 실패해도 그만 */
  N.opponents = q => N.call('GET', '/ladder/opponents?' + new URLSearchParams(Object.assign({ n: 9 }, q || {})));
  N.leaderboard = (tier, season) => N.call('GET', `/ladder/leaderboard?tier=${tier === 'all' ? 'all' : tier | 0}${season ? '&season=' + (season | 0) : ''}`, null, { auth: false });
  N.topDecks = tier => N.call('GET','/ladder/top-decks?tier='+encodeURIComponent(tier==='all'?'all':tier|0),null,{auth:false,retries:1});
  N.deckPerformance = pid => N.call('GET','/ladder/performance/'+encodeURIComponent(pid),null,{auth:false,retries:1});
  N.deckOf = pid => N.call('GET', '/ladder/deck/' + encodeURIComponent(pid), null, { auth: false, retries: 1 }); /* 덱 구경(구단주 11-19): 순위표에서 고른 한 팀. 예전 서버는 404·401 */
  N.near = () => N.call('GET', '/ladder/near', null, { retries: 1 }); /* 내 순위 둘레(순위표 밖일 때) */
  N.meta = tier => N.call('GET', `/ladder/meta?tier=${tier === 'all' || tier == null ? 'all' : tier | 0}`, null, { auth: false }); /* 덱 구성 집계(래더 v2, 10분 캐시) */
  N.feed = () => N.call('GET', '/ladder/feed', null, { auth: false });
  N.records = (tier, season, scope) => N.call('GET', `/ladder/records?tier=${tier === 'all' || tier == null ? 'all' : tier | 0}${season ? '&season=' + (season | 0) : ''}${scope === 'league' || scope === 'career' ? '&scope=' + scope : ''}`, null, { auth: false }); /* 래더 기록실(사용자 11-18) · scope 한 리그/통산(래더 기록 세분화 11-18) */
  N.me = () => N.call('GET', '/ladder/me');
  /* ladder v5 (owner 12-19): one open league. Public pages need no login; challenge and result carry the server's one-use ticket */
  N.l5Board = page => N.call('GET', '/l5/board' + (page > 1 ? '?page=' + (page | 0) : ''), null, { auth: false, retries: 1 }); /* 12-19: 50 decks a page */
  N.l5Deck = pub => N.call('GET', '/l5/deck/' + encodeURIComponent(pub), null, { auth: false, retries: 1 });
  N.l5Search = q => N.call('GET', '/l5/search?q=' + encodeURIComponent(q), null, { auth: false, retries: 0 });
  N.l5Hist = w => N.call('GET', '/l5/hist' + (w != null ? '?week=' + (w | 0) : ''), null, { auth: false, retries: 1 });
  N.l5Snap = (w, r) => N.call('GET', `/l5/snap/${w | 0}/${r | 0}`, null, { auth: false, retries: 1 });
  N.l5Me = since => N.call('GET', '/l5/me' + (since ? '?since=' + Math.max(0, +since || 0) : ''), null, { retries: 1 });
  N.l5Match = () => N.call('POST', '/l5/match', {}, { retries: 0 }); /* v6: the server picks the opponent (no direct challenge) */
  N.l5Plan = plan => N.call('POST', '/l5/plan', { plan }, { retries: 0 });
  N.l5Game = id => N.call('GET', '/l5/game/' + (id | 0), null, { retries: 1 });
  N.l5Result = body => N.call('POST', '/l5/result', body, { retries: 1 });
  N.l5Report = (pub, why) => N.call('POST', '/l5/report', { pub, why }, { retries: 0 });
  N.rivals = () => N.call('GET', '/ladder/rivals');
  N.h2h = pid => N.call('GET', '/ladder/h2h/' + encodeURIComponent(pid));
  /* 서버 기록 지우기(DELETE /player): 플레이어·덱·시즌·결과·맞대결·소식 전부. 지우면 이 기기 토큰도 버린다 */
  N.deleteMe = async () => { const account=N.account();if (!token()) return { ok: true, status: 200, data: { ok: true, none: true } }; const r = await N.call('DELETE', '/player', null, { retries: 1 }); if(!N.current(account))return {ok:false,status:0,stale:true,data:null};if (r.ok || r.status === 401) N.forget(true); return r; };
  N.queue = () => { N.account(); if (memQ) return memQ.slice(); try { return JSON.parse(st.get(NET_QUEUE) || '[]'); } catch (e) { return []; } };
  /* 결과 줄: 늘 지금 저장된 줄을 읽고 고쳐 쓴다(오래된 사본으로 덮지 않는다) */
  /* 저장 공간이 모자라 못 쓰면(외부 검수 11-17 #46) 이번 실행 동안 메모리 줄(memQ)에 들고, N.storeFail을 세운다 */
  let memQ = null; N.storeFail = false;
  const qSet = f => { const q = f(N.queue()).slice(-NET_QMAX),unreceipted=!!pendingFallback&&q.some(x=>x._owner===pendingFallback)&&st.get(NET_PENDING)!==pendingFallback; const ok = !unreceipted&&st.set(NET_QUEUE, q.length ? JSON.stringify(q) : null); if (ok) { memQ = null; N.storeFail = false; } else { memQ = q; N.storeFail = true; } return ok; };
  N.enqueue = sum => { if (!sum || !sum.key) return false; const a=N.account(),owner=a.pid||lastOwner||a.pending;if(owner)resultOwners.add(owner);return qSet(q => q.some(x => x.key === sum.key&&x._owner===owner) ? q : q.concat([Object.assign({},sum,{_owner:owner},o.edited&&o.edited()?{edited:true}:{})])); }; /* editor-used save: the server refuses the line (owner 12-06) */
  N.done = {}; N.authNeeded = false; N.waitUntil = 0; let fl = null, backoff = 0;
  const clock = o.now || (() => Date.now());
  /* 줄 보내기(한 번에 하나만 돈다): 맨 앞부터. 막히면(401·429·연결) 멈추고 뒤 결과도 기다린다 → {sent, left, stop} */
  N.flush = () => { if (fl) return fl; const account=N.account(); const p = (async () => { let sent = 0, stop = '';
    try { for (;;) { if(!N.current(account)){stop='account';break;}const q = N.queue(); if (!q.length) break; if (clock() < N.waitUntil) { stop = 'wait'; break; } if (!token()) { stop = 'auth'; N.authNeeded = true; break; }
      const s=q.find(x=>x._owner&&x._owner===account.pid);if(!s){stop='account';break;}const {_owner,...body}=s,r=await N.call('POST','/ladder/result',body,{retries:0});if(!N.current(account)||r.stale){stop='account';break;}const k=netResultKind(r),doneKey=account.pid+':'+s.key;
      if (k === 'ok' || k === 'drop') { qSet(L => L.filter(x => x.key !== s.key||x._owner!==account.pid)); N.done[doneKey] = Object.assign({ kind: k }, r); if (k === 'ok') { sent++; backoff = 0; } continue; }
      if (k === 'auth') { N.authNeeded = true; stop = 'auth'; break; }
      if (k === 'wait') { backoff = Math.min(600, backoff ? backoff * 2 : 30); N.waitUntil = clock() + 1000 * (r.retryAfter || backoff); stop = 'wait'; break; }
      stop = 'retry'; break; } }
    finally {}
    return { sent, left: N.queue().length, stop }; })(); fl = p; const clr = () => { if (fl === p) fl = null; }; p.then(clr, clr); return p; }; /* 줄이 비어 바로 끝나도 다음 flush가 막히지 않게 */
  /* 리그 결과: {key, rank, teams, w, l, d, opps}. 먼저 줄에 넣고, 앞의 결과부터 보낸다. 이 key가 끝났으면 그 응답, 아니면 queued */
  N.result = async sum => { const account=N.account();N.enqueue(sum); if (fl) await fl;if(!N.current(account))return {ok:false,status:0,stale:true,data:null}; const f = await N.flush(); const doneKey=account.pid+':'+sum.key,d = N.done[doneKey];
    if (d) { delete N.done[doneKey]; return d; } return { ok: false, status: 0, queued: true, memOnly: N.storeFail, stop: f.stop, data: null }; };
  return N;
}
