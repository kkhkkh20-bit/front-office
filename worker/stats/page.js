/* /stats: standalone stats dashboard (owner 12-18). Light page served by the worker itself, without the game bundle.
   The page and its script hold no key and no data: the script asks the admin key once, keeps it in this browser's localStorage
   and sends it only as an Authorization header to /api/v1/admin/insight(/export), which answer 403 without it.
   Every response here is noindex (header + meta) and /robots.txt disallows /stats. */
import { CLIENT_JS } from './client.js';
import { UTM_SRC, UTM_MED } from '../v1/insight3.js';

const CSS = `
:root{color-scheme:dark;--bg:#0e131c;--pn:#161d29;--pn2:#1c2433;--ln:#2a3446;--tx:#e6ebf3;--mu:#93a0b4;--ac:#4f8cff;--up:#3ecf8e;--dn:#ff6b6b;--c2:#f2b84b;--c3:#ff6b6b;--c4:#b48cff;--c5:#4fd1c5;--c6:#9aa5b8}
*{box-sizing:border-box}#app{height:100%}html,body{margin:0;height:100%;background:var(--bg);color:var(--tx);font:14px/1.45 system-ui,-apple-system,"Segoe UI","Malgun Gothic","Apple SD Gothic Neo",sans-serif}
body{overflow:hidden}h1{font-size:1.15rem;margin:0}h2{font-size:1.2rem;margin:.2rem 0 .8rem}h3{font-size:.95rem;margin:0}h4{font-size:.85rem;margin:.8rem 0 .3rem;color:var(--mu)}
button,select,input,textarea{font:inherit;color:inherit}.muted{color:var(--mu)}.bad{color:var(--dn)}.ok{color:var(--up);font-size:.8rem}
.btn{background:var(--pn2);border:1px solid var(--ln);border-radius:6px;padding:.35rem .7rem;cursor:pointer;white-space:nowrap}.btn:hover{border-color:var(--ac)}.btn.pri{background:var(--ac);border-color:var(--ac);color:#fff}.btn[disabled]{opacity:.5}
.lnk{background:none;border:0;color:var(--ac);cursor:pointer;padding:0 .2rem;font-size:.85rem;white-space:nowrap}
select,input,textarea{background:var(--pn2);border:1px solid var(--ln);border-radius:6px;padding:.35rem .5rem}
.chips{display:inline-flex;gap:2px;background:var(--pn2);border-radius:7px;padding:2px;flex-wrap:wrap}.chips button{background:none;border:0;border-radius:5px;padding:.3rem .7rem;cursor:pointer;color:var(--mu)}.chips button.on{background:var(--ac);color:#fff}
.app{display:grid;grid-template-columns:190px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);height:100vh;height:100dvh}
.top{grid-column:1/3;display:flex;align-items:center;gap:1rem;padding:.6rem 1rem;border-bottom:1px solid var(--ln);background:var(--pn);flex-wrap:wrap}.top .ctl{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;margin-left:auto}.top .st{font-size:.8rem}
.menu{display:flex;flex-direction:column;padding:.6rem;gap:2px;border-right:1px solid var(--ln);background:var(--pn);overflow:auto}.menu a{color:var(--mu);text-decoration:none;padding:.5rem .7rem;border-radius:6px}.menu a:hover{color:var(--tx);background:var(--pn2)}.menu a.on{background:var(--pn2);color:var(--tx);box-shadow:inset 3px 0 0 var(--ac)}
main{overflow:auto;padding:1rem 1.2rem 2rem;min-width:0}
.card{background:var(--pn);border:1px solid var(--ln);border-radius:10px;padding:.8rem .9rem;min-width:0;margin-bottom:1rem}.card>header{display:flex;align-items:center;gap:.5rem;margin-bottom:.6rem;flex-wrap:wrap}.card>header>:nth-child(2){margin-left:auto}
.g2,.g3{display:grid;gap:0 1rem;grid-template-columns:repeat(2,minmax(0,1fr))}.g3{grid-template-columns:repeat(3,minmax(0,1fr))}.g3 .span2{grid-column:span 2}
.kpi{display:grid;gap:.6rem;margin-bottom:1rem}.kw{background:var(--pn);border:1px solid var(--ln);border-radius:10px;padding:.5rem .8rem}.kh{display:flex;gap:.6rem;align-items:baseline;flex-wrap:wrap;font-size:.85rem;margin-bottom:.3rem}
.kr{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:.6rem}.kc{display:flex;flex-direction:column;min-width:0}.kl{font-size:.75rem;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kv{font-size:1.25rem;font-weight:700}
.dl{font-size:.75rem;color:var(--mu)}.dl.up{color:var(--up)}.dl.dn{color:var(--dn)}
.ins{margin:0;padding-left:1.3rem}.ins li{margin:.25rem 0}.ins .lv-alert{color:#ffb4a8}.ins .sm{font-style:normal;font-size:.72rem;background:var(--pn2);border:1px solid var(--ln);border-radius:4px;padding:0 .3rem;color:var(--mu)}
.bars{display:grid;gap:.3rem}.bar{display:grid;grid-template-columns:minmax(5rem,9rem) minmax(0,1fr) auto;gap:.5rem;align-items:center;font-size:.85rem}.bar .bl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bar svg{width:100%;height:.7rem;display:block}.bar .bg{fill:var(--pn2)}.bar .fg{fill:var(--ac)}.bar .bv{color:var(--mu);font-variant-numeric:tabular-nums;white-space:nowrap}
.chart{width:100%;height:auto;max-height:15rem;display:block}.chart .grid{stroke:var(--ln);stroke-width:1}.chart .ax{fill:var(--mu);font-size:11px}.chart .ln{fill:none;stroke:var(--ac);stroke-width:2}.chart .pt{fill:var(--ac)}
.chart .c2{stroke:var(--c2)}.chart .pt.c2{fill:var(--c2)}.chart .c3{stroke:var(--c3)}.chart .pt.c3{fill:var(--c3)}.chart .c4{stroke:var(--c4)}.chart .pt.c4{fill:var(--c4)}.chart .c5{stroke:var(--c5)}.chart .pt.c5{fill:var(--c5)}.chart .c6{stroke:var(--c6)}.chart .pt.c6{fill:var(--c6)}.chart .pt.c1,.chart .c1{}
.lg{display:flex;gap:.8rem;flex-wrap:wrap;font-size:.78rem;color:var(--mu);margin-top:.3rem}.lg .k:before{content:"";display:inline-block;width:.8rem;height:.2rem;margin-right:.3rem;vertical-align:middle;background:var(--ac)}.lg .c2:before{background:var(--c2)}.lg .c3:before{background:var(--c3)}.lg .c4:before{background:var(--c4)}.lg .c5:before{background:var(--c5)}.lg .c6:before{background:var(--c6)}
.tw{overflow:auto;max-height:60vh;border:1px solid var(--ln);border-radius:6px}table{border-collapse:collapse;width:100%;font-size:.82rem}th,td{padding:.3rem .5rem;border-bottom:1px solid var(--ln);text-align:left;white-space:nowrap}td.n{text-align:right;font-variant-numeric:tabular-nums}
thead th{position:sticky;top:0;background:var(--pn2);z-index:1}th button{background:none;border:0;padding:0;cursor:pointer;color:var(--mu);font-weight:600}th button.on{color:var(--tx)}
.el{margin:0;padding-left:1.2rem;font-size:.85rem}.el li{margin:.2rem 0}.row{display:flex;gap:.5rem;align-items:center;margin:.5rem 0;flex-wrap:wrap}.row input{flex:1;min-width:0}
.form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem}.form label{display:flex;flex-direction:column;gap:.2rem;font-size:.8rem;color:var(--mu)}
textarea.ask{width:100%;height:14rem;font-size:.75rem;font-family:ui-monospace,Consolas,monospace}.ex{margin:0;padding-left:1.2rem}
.login{display:grid;place-items:center;height:100%;padding:1rem}.login .card{width:min(420px,100%)}.login label{display:block;margin:.8rem 0 .3rem;font-size:.85rem;color:var(--mu)}.login input{width:100%}
@media (max-width:1100px){.kr{grid-template-columns:repeat(3,minmax(0,1fr))}.g3{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:820px){body{overflow:auto}.app{display:block;height:auto}.top{position:sticky;top:0;z-index:3}.top .ctl{margin-left:0}
 .menu{flex-direction:row;overflow-x:auto;border-right:0;border-bottom:1px solid var(--ln);position:sticky;top:0;z-index:2}.menu a{white-space:nowrap;padding:.4rem .6rem}.menu a.on{box-shadow:inset 0 -3px 0 var(--ac)}
 main{overflow:visible;padding:.8rem}.g2,.g3,.form{grid-template-columns:minmax(0,1fr)}.g3 .span2{grid-column:auto}.kr{grid-template-columns:repeat(2,minmax(0,1fr))}.tw{max-height:none}}
`;

const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#0e131c"/><rect x="96" y="276" width="64" height="140" rx="10" fill="#4f8cff"/><rect x="192" y="196" width="64" height="220" rx="10" fill="#4f8cff"/><rect x="288" y="236" width="64" height="180" rx="10" fill="#4f8cff"/><rect x="384" y="116" width="64" height="300" rx="10" fill="#3ecf8e"/><path d="M112 220 L224 140 L320 180 L416 76" fill="none" stroke="#f2b84b" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const STATS_MANIFEST = {
  id: '/stats/', name: '프런트야구 통계', short_name: '프런트 통계', description: '프런트야구 익명 플레이 통계(관리자용)', lang: 'ko', dir: 'ltr',
  start_url: '/stats/', scope: '/stats/', display: 'standalone', orientation: 'any', background_color: '#0e131c', theme_color: '#0e131c',
  icons: [{ src: '/stats/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }, { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }],
};

const HTML = '<!doctype html>\n<html lang="ko"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
  + '<meta name="robots" content="noindex,nofollow,noarchive">\n<meta name="referrer" content="no-referrer">\n<meta name="theme-color" content="#0e131c">\n'
  + '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="프런트 통계">\n'
  + '<title>프런트야구 통계</title>\n<link rel="manifest" href="/stats/manifest.webmanifest">\n<link rel="icon" href="/stats/icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/icons/icon-192.png">\n'
  + '<link rel="stylesheet" href="/stats/app.css">\n<script src="/stats/app.js" defer></script>\n</head><body><div id="app"><p style="padding:1rem">불러오는 중입니다.</p></div>'
  + '<noscript><p style="padding:1rem">이 페이지는 자바스크립트가 필요합니다.</p></noscript></body></html>\n';

const APP_JS = 'var UTM_SRC=' + JSON.stringify(UTM_SRC) + ',UTM_MED=' + JSON.stringify(UTM_MED) + ';\n' + CLIENT_JS;

const BASE = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};
const FILES = {
  '/stats/': [HTML, 'text/html; charset=utf-8', 'no-store'],
  '/stats/app.js': [APP_JS, 'text/javascript; charset=utf-8', 'no-cache'],
  '/stats/app.css': [CSS, 'text/css; charset=utf-8', 'no-cache'],
  '/stats/manifest.webmanifest': [JSON.stringify(STATS_MANIFEST), 'application/manifest+json; charset=utf-8', 'no-cache'],
  '/stats/icon.svg': [ICON, 'image/svg+xml', 'public, max-age=86400'],
};
export const STATS_PATHS = Object.freeze(Object.keys(FILES));

/* /stats and /stats/* (GET/HEAD only). Unknown paths under /stats are 404 with the same noindex headers. */
export function statsPage(req, url) {
  const p = url.pathname === '/stats' || url.pathname === '/stats/index.html' ? '/stats/' : url.pathname;
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: Object.assign({ Allow: 'GET, HEAD' }, BASE) });
  const f = FILES[p];
  if (!f) return new Response('Not found', { status: 404, headers: Object.assign({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, BASE) });
  return new Response(req.method === 'HEAD' ? null : f[0], { status: 200, headers: Object.assign({ 'Content-Type': f[1], 'Cache-Control': f[2] }, BASE) });
}
