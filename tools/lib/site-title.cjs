const vm = require('node:vm');

// Render the same main menu as the game, without evaluating any game script.
function titleMarkup(ui, engine) {
  const first = ui.indexOf('function startScreen0(){');
  const next = ui.indexOf("  if(st==='cuphof')", first);
  const cafe = ui.match(/function cafeMark\(sz\)\{[^\r\n]+/);
  const version = engine.match(/const GAME_VER='([^']+)'/);
  const feedback = ui.match(/const FEEDBACK_URL='([^']+)'/);
  const ladder = engine.match(/\bLADDER_ON=(true|false)\b/);
  if (first < 0 || next < 0 || !cafe || !version || !feedback || !ladder) {
    throw new Error('Website title source is missing');
  }
  const context = {
    UI: {}, G: null, meta: () => ({slots: {1: {name: '저장된 게임'}}}),
    NOT_AFFIL: '', LADDER_ON: ladder[1] === 'true', GAME_VER: version[1],
    FEEDBACK_URL: feedback[1], contSlot: () => 1, worldEarly() {},
    cupEventOn: () => false, inFrame: () => false, esc: value => value,
  };
  const source = cafe[0] + '\n' + ui.slice(first, next) + '}\nstartScreen0()';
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

function titleNotices(ui) {
  const from = ui.indexOf('function saveEmbedded(');
  const to = ui.indexOf('let SAVE_PERSIST=', from);
  if (from < 0 || to < 0) throw new Error('Website title browser notices are missing');
  return `(()=>{
    const UI={}, teleEv=()=>{};
    const esc=value=>String(value).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
    ${ui.slice(from,to)}
    const title=document.getElementById('site-title');
    title.insertAdjacentHTML('afterbegin',saveEmbedBanner()+inappBanner());
    const banner=title.querySelector('.inapp');
    if(banner)banner.addEventListener('click',event=>{
      const button=event.target.closest('button[data-v]');
      if(!button)return;
      event.stopPropagation();
      if(button.dataset.v==='close'){
        try{sessionStorage.setItem('fo_inapp_x','1');}catch(error){}
        banner.remove();
      }else{
        inappCopy(location.href).then(ok=>{
          const message=banner.querySelector('[role="status"]')||document.createElement('p');
          message.setAttribute('role','status');
          message.textContent=ok?'주소를 복사했습니다.':'이 브라우저에서 주소를 복사하지 못했습니다.';
          banner.append(message);
        });
      }
    });
  })();`;
}


// Lazy title (12-11) shows the update popup only after the game bundle loads, so returning players saw nothing on the title.
// Show a small "new updates" button from the newest patch ids; it opens the patch notes (owner 12-12).
function titlePatchNew(ui) {
  const key = ui.match(/const PATCH_KEY='([^']+)'/);
  const from = ui.indexOf('const PATCH=[');
  if (!key || from < 0) throw new Error('Website title patch ids are missing');
  const ids = [...ui.slice(from, from + 400000).matchAll(/\{id:'([^']+)',d:'[^']*',t:'([^']*)'/g)].slice(0, 15).map(m => [m[1], m[2]]);
  if (!ids.length) throw new Error('Website title patch ids are missing');
  return `(()=>{
    const L=${JSON.stringify(ids)};
    let s='';try{s=localStorage.getItem(${JSON.stringify(key[1])})||'';}catch(e){}
    if(!s||s[0]!=='[')return;
    let seen;try{seen=new Set(JSON.parse(s));}catch(e){return;}
    const n=L.filter(x=>!seen.has(x[0]));
    if(!n.length)return;
    const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
    const title=document.getElementById('site-title');
    const box=title&&title.querySelector('.ts-menu,.ts-main,main,section')||title;
    if(!box)return;
    box.insertAdjacentHTML('afterbegin','<div class="pn-title-new" style="margin:0 auto 12px;max-width:420px;padding:10px 12px;border:1px solid #e0b84a;border-radius:8px;background:#e0b84a1a;text-align:left"><b style="color:#e0b84a">새 업데이트 '+n.length+'개</b><div style="font-size:13px;margin:4px 0 8px;opacity:.85">'+n.slice(0,3).map(x=>esc(x[1])).join(' · ')+(n.length>3?' 외':'')+'</div><button class="btn small" data-a="tsGo" data-v="patch">업데이트 소식 보기</button></div>');
  })();`;
}

// Runs before the title buttons accept input.
function prepareTitle(scripts, fontURL) {
  const shell = document.getElementById('site-title');
  const box = document.getElementById('boot-status');
  const message = document.getElementById('boot-message');
  const retry = document.getElementById('boot-retry');
  const progress = box.querySelector('progress');
  const continueButton = shell.querySelector('[data-a="tsCont"]');
  const newButton = shell.querySelector('[data-v="mode"]');
  try {
    const meta = JSON.parse(localStorage.getItem('danjang-meta') || 'null');
    const slots = meta?.slots || {};
    const slot = slots[meta?.active] || Object.values(slots).find(Boolean);
    const saved = slot ||
      Object.keys(localStorage).some(key => /^danjang-v4(?:-s(?:[1-9]|10))?$/.test(key));
    if (saved) {
      const label = [slot?.name, slot?.date].filter(x => typeof x === 'string' && x).join(' · ');
      if (label) continueButton.querySelector('span').textContent = label;
      continueButton.hidden = false;
    }
  } catch (error) { /* Save access is checked again by the game. */ }
  if (continueButton.hidden) {
    newButton.classList.add('primary');
    const description = document.createElement('span');
    description.textContent = '단장 취임 또는 창단 드래프트로 시작합니다';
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
    else if (action.a === 'tsCont') A.tsCont();
    else if (action.v === 'cuphof') A.tsGo('cuphof');
  }
  function open() {
    if (flight) return flight;
    box.hidden = false;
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
        }
        await ready();
        shell.remove();
        document.getElementById('app').hidden = false;
        box.remove();
        const notice = document.querySelector('#app .pn-w [data-a="patchOk"]');
        if (notice) notice.addEventListener('click', () => setTimeout(replay, 0), {once: true});
        else replay();
      } catch (error) {
        message.textContent = '게임을 불러오지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.';
        retry.hidden = false;
        window.fronttimeBoot?.fail(executed ? error.message : error.message + ' 파일 받기 실패', executed ? 1 : 0);
        flight = null;
      } finally {
        clearTimeout(slow);
        links.forEach(link => link.remove());
      }
    })();
    return flight;
  }
  retry.addEventListener('click', () => {
    if (flight || executed || retryToken) location.reload();
    else {
      retryToken = '?retry=' + Date.now();
      open();
    }
  });
  shell.addEventListener('click', event => {
    const button = event.target.closest('button[data-a]');
    if (!button || flight) return;
    action = {...button.dataset};
    open();
  });
  window.fronttimeOpen = open;
  shell.querySelectorAll('button[data-a]').forEach(button => { button.disabled = false; });
}

module.exports = { titlePatchNew,titleMarkup, titleCupProbe, titleNotices, prepareTitle};
