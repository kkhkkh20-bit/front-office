/* Website-only packaging. The standalone downloadable HTML keeps all its embedded assets. */
const crypto=require('node:crypto'),esbuild=require('esbuild');
const {titlePatchNew,titleMarkup,titleCupProbe,titleNotices,prepareTitle}=require('./site-title.cjs');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex').slice(0,12);
// This runs inline, even if the title script itself has disappeared during a release.
// Count slow reloads as one chain. A fresh navigation can start over after a minute.
function titleLoadFailed(){
  const box=document.getElementById('boot-status'),message=document.getElementById('boot-message');
  document.getElementById('site-title').inert=true;
  box.hidden=false;
  try{
    const now=Date.now();
    let state;
    try{state=JSON.parse(sessionStorage.getItem('fbBootAuto'));}catch{}
    const age=now-state?.t;
    const chain=Number.isSafeInteger(state?.n)&&state.n>0&&
      ((age>=0&&age<60000)||performance.getEntriesByType('navigation')[0]?.type==='reload');
    const n=chain?state.n+1:1;
    if(n<=3){
      const data=JSON.stringify({n,t:now});
      sessionStorage.setItem('fbBootAuto',data);
      if(sessionStorage.getItem('fbBootAuto')===data){
        message.textContent='새 버전을 받는 중…';
        setTimeout(()=>location.reload(),1200*n);
        return;
      }
    }
  }catch{ /* Without a persistent counter, offer an explicit retry. */ }
  box.dataset.failed='1';
  message.textContent='시작 화면 파일을 받지 못했습니다.';
  const button=document.getElementById('boot-retry');
  button.hidden=false;
  button.onclick=()=>location.reload();
}
function splitWebsite(html,titleCSS){
 const files=[],seen=new Set(),add=(filename,data)=>{data=Buffer.from(data);if(!seen.has(filename)){files.push({filename,data});seen.add(filename);}return './'+filename;};
 const separateImages=text=>text.replace(/data:image\/(png|jpeg|webp|svg\+xml);base64,([A-Za-z0-9+/=]+)/g,(_,type,base64)=>{const data=Buffer.from(base64,'base64');return add(`assets/images/${hash(data)}.${type==='jpeg'?'jpg':type==='svg+xml'?'svg':type}`,data);});
 html=separateImages(html);
 // CSS는 assets/app 아래에 있으므로 이미지 주소도 문서가 아닌 CSS 위치를 기준으로 쓴다.
 const cssSource=html.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1].replace(/url\(\s*(["']?)\.\/assets\/images\//g,'url($1../images/');
 const css=esbuild.transformSync(cssSource,{loader:'css',minify:true}).code,cssURL=add(`assets/app/style.${hash(css)}.css`,css);
 const titleSource=separateImages(titleCSS).replace(/\.\/assets\/images\//g,'../images/');
 const titleStyle=esbuild.transformSync(titleSource,{loader:'css',minify:true}).code;
 const titleURL=add(`assets/app/title.${hash(titleStyle)}.css`,titleStyle);
 const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)],onMenu=[{id:'style',url:cssURL}];let matchURL;
 const uiSource=scripts.at(-1)[2],engineSource=scripts.find(x=>x[1].includes('id="engine"'))[2];
 const title=titleMarkup(uiSource,engineSource);
 const titleExtras=esbuild.transformSync(titleCupProbe(uiSource,engineSource)+titleNotices(uiSource,engineSource)+titlePatchNew(uiSource),{target:'es2020',minify:true,charset:'utf8'}).code;
 const compile=(id,source)=>{
   const vendor=['faces','lz','match3d'].includes(id);
   const notices=vendor?[...source.matchAll(/\/\*[\s\S]*?\*\//g)].map(m=>m[0]).filter(c=>/copyright|license|\(c\)|ZenGM|pieroxy|fflate/i.test(c)).join('\n')+'\n':'';
   const code=notices+esbuild.transformSync(source,{target:'es2020',minifyWhitespace:true,minifySyntax:true,minifyIdentifiers:false,charset:'utf8',legalComments:vendor?'none':'eof'}).code;
   return add(`assets/app/${id}.${hash(code)}.js`,code);
 };
 for(const [_,attrs,body]of scripts){
   const id=attrs.match(/id="([^"]+)"/)?.[1]||'ui';
   if(id==='fo-ios-vp')continue;
   if(id==='match3d'){matchURL=compile(id,body);continue;}
   let source=body;
   if(id==='ui'){
     const from=source.indexOf('const PATCH=['),to=source.indexOf('const PATCH_KEY=',from);
     if(from<0||to<0)throw Error('Patch notes data is missing');
     onMenu.push({id:'patch-data',url:compile('patch-data',source.slice(from,to))});
     source=source.slice(0,from)+source.slice(to);
   }
   onMenu.push({id,url:compile(id,source)});
 }
 if(!matchURL)throw Error('3D 번들을 찾지 못했습니다.');
 const lazy=`(()=>{let pending=null,flight=null;const stub={ready:()=>false,info:()=>null,sync:data=>{pending=data;},dispose:()=>{pending=null;},mount:async(host,options)=>{const label=host.querySelector('.cs-3d-status');if(window.Match3D===stub&&options&&options.background&&host.dataset.state==='fallback'){host.dataset.bg='1';delete host.dataset.fail;delete host.dataset.reload;if(label)label.textContent='3D 경기장을 다시 불러오고 있습니다 · 그동안 기본 중계로 봅니다';}try{const real=await load();if(!host.isConnected)return false;if(pending)real.sync(pending);return await real.mount(host,options);}catch(error){if(!host.isConnected)return false;const f=await why(error);if(!host.isConnected)return false;host.dataset.state='fallback';delete host.dataset.bg;host.parentElement.dataset.renderer='fallback';host.parentElement.classList.remove('has-3d');host.dataset.fail=f.kind;if(f.reload)host.dataset.reload='1';else delete host.dataset.reload;if(label)label.textContent=reason(f)+' 지금은 기본 중계로 표시 중입니다.';try{globalThis.__fo3d=Object.assign({},globalThis.__fo3d,{t:'기본 중계: '+f.kind,fail:Object.assign(f,{at:Math.round(performance.now()/1000)})});}catch(e){}return false;}},prefetch:async()=>false,audioData:async()=>{const real=await load();return real.audioData();}};for(const key of ['move','slide','tag','hide','hitByPitch','windup','swing','flight','hideBall','cancelMotion','scoreboard','focus','receive','caught','throwing','viewBoard','batted','landed','trackRunner','confirmLanding','batFlip','benchClear','benchGather','benchReturn','umpireCall','leave','cheer','brace','celebrate','celebrateCheer','pitcherBeat','hero','defenseView','endDefenseView'])stub[key]=()=>false;window.Match3D=stub;/* 3D 프로그램 파일(지연 로드)을 못 받은 이유: 다시 물어 응답 코드를 얻고, 404면 배포가 바뀌었는지 release.json으로 본다(사용자 11-17) */window.fo3dStale=async()=>{try{const b=document.querySelector('meta[name="fronttime-build"]');if(!b||!b.content)return false;const r=await fetch('release.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return false;const j=await r.json();return !!j.build&&j.build!==b.content;}catch(e){return false;}};async function why(error){const f={kind:'unknown',stage:'bundle',msg:String(error&&error.message||error).slice(0,100)};if(!error||!error.net)return f;try{const r=await fetch(${JSON.stringify(matchURL)}+'?r='+Date.now(),{method:'HEAD',cache:'no-store'});f.kind=r.ok?'network':'http';if(!r.ok)f.status=r.status;}catch(e){f.kind=navigator.onLine===false?'offline':'network';}if(f.status===404){f.reload=true;if(await window.fo3dStale())f.kind='stale';}return f;}function reason(f){const st=f.status?' · 응답 '+f.status:'';return f.kind==='stale'?'게임이 새 버전으로 업데이트되어 이 화면이 찾는 3D 파일이 없습니다'+st+'. 새로고침하면 3D로 볼 수 있습니다.':f.kind==='offline'?'3D 파일을 받지 못했습니다(인터넷 연결 끊김).':f.kind==='unknown'?'3D 프로그램을 시작하지 못했습니다('+f.msg.slice(0,60)+').':'3D 파일을 받지 못했습니다(연결 끊김 또는 업데이트 직후 — 새로고침 권장)'+st+'.';}function load(){if(window.Match3D!==stub)return Promise.resolve(window.Match3D);if(flight)return flight;try{globalThis.__fo3d=Object.assign({},globalThis.__fo3d,{stage:'bundle'});}catch(e){}flight=new Promise((resolve,reject)=>{const put=(src,again)=>{const script=document.createElement('script');script.src=src;script.onload=()=>{if(window.Match3D===stub){flight=null;script.remove();reject(Error('3D 준비 실패'));return;}if(pending)window.Match3D.sync(pending);resolve(window.Match3D);};script.onerror=()=>{script.remove();if(again){fresh().then(u=>put(u,false));return;}flight=null;reject(Object.assign(Error('3D 파일 응답 실패'),{net:1}));};document.head.append(script);};put(${JSON.stringify(matchURL)},true);});return flight;}/* 3D 프로그램 파일을 못 받으면 한 번만 다시 받는다(카페 11-19): 배포 직후 옛 화면이 찾는 해시 파일이 없을 수 있어 release.json에서 지금 배포의 파일 이름을 새로 읽고, 같으면 캐시를 피해 받는다. 그래도 안 되면 기본 중계와 이유 안내 */async function fresh(){const base=${JSON.stringify(matchURL)};let u=base;try{const r=await fetch('release.json?t='+Date.now(),{cache:'no-store'});if(r.ok){const j=await r.json();if(j&&typeof j.lazy3d==='string'&&j.lazy3d.startsWith('assets/app/match3d.')&&j.lazy3d.endsWith('.js')&&!j.lazy3d.includes('..')&&!j.lazy3d.includes('?'))u='./'+j.lazy3d;}}catch(e){}try{globalThis.__fo3d=Object.assign({},globalThis.__fo3d,{bundleRetry:u===base?'same':'new'});}catch(e){}return u===base?u+'?r='+Date.now():u;}})();`;
 const critical=`html,body{margin:0;background:#0d1217;color:#e2e8ed;font-family:system-ui,sans-serif}[hidden]{display:none!important}#site-title{--ui-caption:13px;--ui-micro:11px;font-family:system-ui,sans-serif}:where(#site-title) button.lnk{border:0;background:none;font:inherit;cursor:pointer}#site-title .fb-footer a{text-decoration:none}:where(#site-title) .fb-title{padding:24px;box-sizing:border-box}:where(#site-title) .fb-menu{display:grid;gap:10px;max-width:390px}:where(#site-title) .fb-button{min-height:44px;text-align:left}:where(#site-title) .fb-button span{display:block}#site-title>.note{padding:12px;background:#33291b;font-size:13px;line-height:1.5}#site-title>.note .row{display:flex;gap:6px}#site-title>.note .btn{padding:4px 8px}.note.warn.inapp{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:0 0 12px;padding:10px 12px;background:#4a3009;border:1px solid #e89a2c;border-radius:6px;color:#fff4de;font-size:14px;line-height:1.4}.note.warn.inapp .inapp-t{flex:1 1 170px;min-width:0;font-weight:700;word-break:keep-all}.note.warn.inapp .inapp-b{display:flex;gap:6px;flex:none;margin-left:auto}.note.warn.inapp .btn{box-sizing:border-box;min-height:38px;padding:0 12px;border-radius:5px;border:1px solid #ffffff45;background:#ffffff14;color:#fff;font:inherit;font-size:14px;font-weight:600;display:inline-flex;align-items:center;text-decoration:none;cursor:pointer;white-space:nowrap}.note.warn.inapp .btn.primary{background:#f2a23a;border-color:#f2a23a;color:#1d1304;font-weight:800}.note.warn.inapp .inapp-s{flex-basis:100%;margin:0;font-size:13px;color:#ffe2b0}#site-title>.note.warn.inapp{margin:0;background:#4a3009;border-radius:0;border-width:0 0 1px;padding:10px max(14px,env(safe-area-inset-right)) 10px max(14px,env(safe-area-inset-left))}#site-title.has-inapp:not([hidden]){display:flex;flex-direction:column;min-height:100dvh}#site-title.has-inapp>.note{flex:none}#site-title.has-inapp>.fb-title{flex:1 0 auto;min-height:0}:where(#site-title) .fb-legal{margin:8px 0 0;font-size:11px;color:#8f99a4}@media(min-width:701px){#site-title:not([hidden]){height:100dvh;display:flex;flex-direction:column;overflow:hidden}#site-title>.note{flex:none}#site-title>.fb-title{flex:1 1 auto;height:auto;min-height:0;overflow:auto}}:where(#boot-status){position:fixed;inset:0;z-index:100000;display:grid;place-content:center;text-align:center;padding:24px;background:#0d1217;overflow:auto}:where(#boot-status button){padding:10px 20px}:where(#boot-status progress){max-width:80vw}:where(.fb-loading-mark){font-size:28px;font-weight:700}`;
 /* 로딩 기록(사이트판만): 게임 스크립트(72_telemetry.js)는 다 받은 뒤에야 GA를 불러, 받다가 실패하거나 떠난 사람이 숫자에 없었다(11-17 대시보드).
    첫 페이지에서 gtag를 먼저 부르고 boot_start·boot_fail·boot_error·boot_slow·boot_leave를 보낸다. 성공은 게임이 보내는 title_view(load_s).
    끄는 조건은 teleOn과 같다: 자동 점검·로컬·file://, 설정에서 끔(danjang-meta.tele=false). 페이지뷰는 게임 쪽 config가 한 번 보낸다.
    실패·떠남(boot_fail/error/slow/leave)은 게임 서버 /api/v1/tele에도 beacon 한 번(플레이 분석 12-18, 같은 익명 기기 번호, 저장하지 않고 하루 해시만) */
 const ga=(html.match(/var TELE=\{[^}]*\bga:'(G-[A-Z0-9]+)'/)||[])[1]||'';
 const gameVer=(html.match(/const GAME_VER='([^']+)'/)||[])[1]||''; /* play insight (12-18): boot results also go to the game server, same ver as teleVer() */
 const bootTele=ga?`(()=>{try{if(navigator.webdriver||/^(127\\.|localhost$|0\\.0\\.0\\.0$|\\[::1\\]$)/.test(location.hostname)||location.protocol==='file:')return;try{const m=JSON.parse(localStorage.getItem('danjang-meta')||'null');if(m&&m.tele===false)return;}catch(e){}let u='anon';try{u=localStorage.getItem('dsj_uid');if(!u){u='u'+Math.random().toString(36).slice(2,10)+Date.now().toString(36);localStorage.setItem('dsj_uid',u);}}catch(e){u='anon';}window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments);};gtag('js',new Date());gtag('config','${ga}',{user_id:u,send_page_view:false,page_title:'프런트타임',cookie_flags:'SameSite=None;Secure'});const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${ga}';document.head.appendChild(s);window._gaBoot=1;const B=window.fronttimeBoot={t0:Date.now(),seen:{}},sec=()=>Math.round((Date.now()-B.t0)/100)/10,srv=k=>{try{if(!/^https?:$/.test(location.protocol)||!navigator.sendBeacon)return;const q=n=>document.querySelector('meta[name="fronttime-'+n+'"]')?.content||'',c=q('commit'),b=q('build');navigator.sendBeacon('/api/v1/tele',new Blob([JSON.stringify({v:1,d:u,ver:${JSON.stringify(gameVer)}+(c||b?'-'+(c?c.slice(0,7):b.slice(0,8)):''),ev:[{n:'boot',k}]})],{type:'application/json'}));}catch(e){}};gtag('event','boot_start',{});B.fail=(why,code)=>{const n=code?(String(why).indexOf('20초')>=0?'boot_slow':'boot_error'):'boot_fail';if(B.seen[n])return;B.seen[n]=1;gtag('event',n,{msg:String(why||'').slice(0,100),load_s:sec()});srv(n.slice(5));};addEventListener('pagehide',()=>{if(B.left||document.getElementById('boot-status')?.hidden!==false)return;B.left=1;gtag('event','boot_leave',{load_s:sec(),transport_type:'beacon'});srv('leave');});}catch(e){}})();`:'';
 const loaderURL=compile('match3d-loader',lazy);
 onMenu.splice(-1,0,{id:'match3d-loader',url:loaderURL});
 const headSource=html.slice(0,html.indexOf('<style'));
 const fontURL=headSource.match(/<link rel="stylesheet" href="(https:\/\/fonts\.googleapis\.com[^"]+)"/)?.[1]||'';
 const head=headSource.replace(/<link[^>]+href="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>\s*/g,'');
 const titleScript=compile('title',`(${prepareTitle})(${JSON.stringify(onMenu)},${JSON.stringify(fontURL)});${titleExtras}`);
 const fallback=esbuild.transformSync('('+titleLoadFailed+')()',{target:'es2020',minify:true,charset:'utf8'}).code.trim()
   .replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
 const document=head+`<style>${critical}</style><link rel="stylesheet" href="${titleURL}" media="print" onload="this.media='all'"><script>${bootTele}</script>
</head><body><div id="site-title">${title}</div><noscript><p>게임을 시작하려면 자바스크립트를 켜 주세요.</p></noscript><div id="app" hidden></div><div id="sheet"></div>
<div id="boot-status" class="fb-loading" hidden>
  <div class="fb-loading-inner">
    <div class="fb-loading-mark"><span class="fb-sr">프런트야구</span></div>
    <div class="fb-loading-row"><p id="boot-message" role="status">불러오는 중…</p><span id="boot-percent" aria-hidden="true">0%</span></div>
    <div class="fb-track">
      <progress aria-label="게임 파일 다운로드" max="${onMenu.length}" value="0"></progress>
      <div class="fb-diamond" aria-hidden="true"></div>
      <div class="fb-flight" aria-hidden="true"><i class="fb-ball"></i></div>
    </div>
    <button id="boot-retry" type="button" hidden>다시 시도</button>
  </div>
</div>
<script defer src="${titleScript}" onerror="${fallback}"></script></body></html>\n`;
 return {document,files,lazy3d:matchURL.slice(2),eager:[titleURL.slice(2),titleScript.slice(2)],onMenu:onMenu.map(x=>x.url.slice(2))};
}
module.exports={splitWebsite};
