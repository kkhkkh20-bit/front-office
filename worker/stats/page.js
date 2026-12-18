/* /stats: standalone stats dashboard (owner 12-18). Light page served by the worker itself, without the game bundle.
   The page and its script hold no key and no data: the script asks the admin key once, keeps it in this browser's localStorage
   and sends it only as an Authorization header to /api/v1/admin/insight(/export), which answer 403 without it.
   Every response here is noindex (header + meta) and /robots.txt disallows /stats.
   12-18 part 2: light/dark theme (GA4 dashboard palette) and the GA4 menu: the browser reads the owner's public frontga4 summary
   (https://kkhkkh20-bit.github.io/frontga4/, GitHub Pages, CORS *) with fetch; connect-src allows exactly that origin, scripts stay same-origin. */
import { CLIENT_JS } from './client.js';
import { LIB_JS } from './lib.js';
import { GA_JS } from './ga4.js';
import { UTM_SRC, UTM_MED, MIN_N, Z_SIG, MIN_DIFF, MIN_RATIO, SMALL_N, SMALL_DIFF, SMALL_RATIO } from '../v1/insight3.js';

const CSS = `
:root{color-scheme:light;--bg:#faf9f6;--pn:#ffffff;--pn2:#f3f1ec;--ln:#e6e3dc;--grid:#ece9e2;--axis:#d6d2c8;--tx:#1f1e1c;--mu:#6b6862;--ac:#2f6fde;--onac:#fff;
 --s1:#2f6fde;--s2:#e07b39;--s3:#8a5cd6;--s4:#2e9e7a;--s5:#d4a017;--pv:#9b978e;--oth:#b9b5ac;--band:rgba(47,111,222,.10);--heat:47,111,222;
 --up:#2e8b57;--dn:#c8452f;--warn:#a87410;--s6:#b8467f;--tipbg:#ffffff;--shadow:0 4px 14px rgba(0,0,0,.12)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){color-scheme:dark;--bg:#1b1a18;--pn:#242320;--pn2:#2c2b28;--ln:#3a3833;--grid:#33312d;--axis:#4a4740;--tx:#ecebe7;--mu:#a8a49c;--ac:#5b8eea;--onac:#fff;
 --s1:#5b8eea;--s2:#d97a3c;--s3:#9c7ae6;--s4:#3aa784;--s5:#b8921c;--pv:#8a867d;--oth:#5e5b55;--band:rgba(91,142,234,.16);--heat:91,142,234;--up:#5cb884;--dn:#e8735e;--warn:#e0b04a;--s6:#d276ad;--tipbg:#2c2b28;--shadow:0 4px 14px rgba(0,0,0,.5)}}
:root[data-theme="dark"]{color-scheme:dark;--bg:#1b1a18;--pn:#242320;--pn2:#2c2b28;--ln:#3a3833;--grid:#33312d;--axis:#4a4740;--tx:#ecebe7;--mu:#a8a49c;--ac:#5b8eea;--onac:#fff;
 --s1:#5b8eea;--s2:#d97a3c;--s3:#9c7ae6;--s4:#3aa784;--s5:#b8921c;--pv:#8a867d;--oth:#5e5b55;--band:rgba(91,142,234,.16);--heat:91,142,234;--up:#5cb884;--dn:#e8735e;--warn:#e0b04a;--s6:#d276ad;--tipbg:#2c2b28;--shadow:0 4px 14px rgba(0,0,0,.5)}
*{box-sizing:border-box}#app{height:100%}html,body{margin:0;height:100%;background:var(--bg);color:var(--tx);font:14px/1.45 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",Pretendard,"Noto Sans KR","Malgun Gothic","Segoe UI",sans-serif}
body{overflow:hidden}h1{font-size:1.1rem;margin:0}h2{font-size:1.15rem;margin:.1rem 0 .8rem}h3{font-size:.95rem;margin:0;font-weight:600}h4{font-size:.82rem;margin:.8rem 0 .3rem;color:var(--mu)}
button,select,input,textarea{font:inherit;color:inherit}.muted{color:var(--mu)}.bad{color:var(--dn)}.ok{color:var(--up);font-size:.8rem}a{color:var(--ac)}
.btn{background:var(--pn);border:1px solid var(--ln);border-radius:8px;padding:.35rem .7rem;cursor:pointer;white-space:nowrap;min-height:32px}.btn:hover{border-color:var(--ac)}.btn.pri{background:var(--ac);border-color:var(--ac);color:var(--onac)}.btn[disabled]{opacity:.5}
.lnk{background:none;border:0;color:var(--ac);cursor:pointer;padding:0 .2rem;font-size:.85rem;white-space:nowrap;text-decoration:none}
select,input,textarea{background:var(--pn);border:1px solid var(--ln);border-radius:8px;padding:.35rem .5rem;max-width:100%}
.chips{display:inline-flex;gap:2px;background:var(--pn2);border-radius:8px;padding:2px;flex-wrap:wrap;margin-bottom:.6rem}.top .chips{margin:0}.chips button{background:none;border:0;border-radius:6px;padding:.3rem .7rem;cursor:pointer;color:var(--mu)}.chips button.on{background:var(--pn);color:var(--tx);box-shadow:0 0 0 1px var(--ln)}
.app{display:grid;grid-template-columns:170px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);height:100vh;height:100dvh}
.top{grid-column:1/3;display:flex;align-items:center;gap:.6rem 1rem;padding:.5rem 1rem;border-bottom:1px solid var(--ln);background:var(--pn);flex-wrap:wrap}.top .ctl{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap;margin-left:auto}.top .st{font-size:.78rem}
.menu{display:flex;flex-direction:column;padding:.6rem;gap:2px;border-right:1px solid var(--ln);background:var(--pn);overflow:auto}.menu a{color:var(--mu);text-decoration:none;padding:.45rem .7rem;border-radius:8px}.menu a:hover{color:var(--tx);background:var(--pn2)}.menu a.on{background:var(--pn2);color:var(--tx);font-weight:600}
main{overflow:auto;padding:1rem 1.2rem 2rem;min-width:0}
.card{background:var(--pn);border:1px solid var(--ln);border-radius:10px;padding:.8rem .9rem;min-width:0;margin-bottom:1rem}.card>header{display:flex;align-items:center;gap:.5rem;margin-bottom:.6rem;flex-wrap:wrap;position:relative}.card>header>:nth-child(2){margin-left:auto}
.g2,.g3{display:grid;gap:0 1rem;grid-template-columns:repeat(2,minmax(0,1fr))}.g3{grid-template-columns:repeat(3,minmax(0,1fr))}.g3 .span2{grid-column:span 2}
.kpi{display:grid;gap:.6rem;margin-bottom:1rem}.kw{background:var(--pn);border:1px solid var(--ln);border-radius:10px;padding:.5rem .8rem}.kh{display:flex;gap:.6rem;align-items:baseline;flex-wrap:wrap;font-size:.85rem;margin-bottom:.3rem}
.kr{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:.6rem}.kc{display:flex;flex-direction:column;min-width:0}.kl{font-size:.75rem;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kv{font-size:1.25rem;font-weight:700;font-variant-numeric:tabular-nums}.kn{font-size:.72rem;color:var(--mu);margin-top:.15rem}
.dl{font-size:.74rem;color:var(--mu)}.dl.up{color:var(--up)}.dl.dn{color:var(--dn)}
.spk{width:100%;max-width:140px;height:22px;display:block;margin-top:.2rem}.spk path{fill:none;stroke:var(--s1);stroke-width:1.5;vector-effect:non-scaling-stroke}.spk circle{fill:var(--s1)}.spk .band{fill:var(--band)}
.vis .vg{gap:.6rem 1rem}.vt{display:flex;flex-direction:column;gap:.1rem;padding:.4rem .7rem;border-left:3px solid var(--s1);background:var(--pn2);border-radius:0 8px 8px 0;min-width:0}.vt:nth-child(2){border-left-color:var(--s3)}.vt .lnk{align-self:flex-start;padding:0}
.ins{margin:0;padding-left:1.3rem}.ins li{margin:.25rem 0}.ins .lv-alert{color:var(--dn)}
.sm{font-style:normal;font-size:.7rem;background:var(--pn);border:1px solid var(--warn);border-radius:4px;padding:0 .3rem;color:var(--warn);margin-left:.3rem;white-space:nowrap}
.tag{font-style:normal;font-size:.7rem;border:1px solid var(--ln);border-radius:4px;padding:0 .3rem;color:var(--warn);white-space:nowrap}.tag.bad{color:var(--dn)}
.empty{display:flex;flex-direction:column;gap:.3rem;align-items:flex-start;padding:1rem;border:1px dashed var(--ln);border-radius:8px;color:var(--mu);font-size:.85rem}.empty b{color:var(--tx);font-weight:600}.empty.bad b{color:var(--dn)}
.note{font-size:.78rem;color:var(--mu);margin:.2rem 0 .4rem}
.bars{display:grid;gap:.35rem}.bar,.fs{display:grid;grid-template-columns:minmax(5rem,10rem) minmax(0,1fr) auto;gap:.5rem;align-items:center;font-size:.84rem}.bar .bl,.fs .bl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bar svg,.fs svg{width:100%;height:.75rem;display:block}.bg{fill:var(--pn2)}.fg{fill:var(--s1)}.bar.oth .fg{fill:var(--oth)}.bar.oth .bl{color:var(--mu)}.bar[data-a]{cursor:pointer;border-radius:6px}.bar[data-a]:hover,.bar.on{background:var(--pn2)}.bar.on .fg{fill:var(--s2)}
.bv{color:var(--mu);font-variant-numeric:tabular-nums;white-space:nowrap;font-size:.8rem}
.fun{list-style:none;margin:0;padding:0;display:grid;gap:.15rem}.fun .drop{font-size:.74rem;color:var(--mu);padding-left:calc(min(10rem,35%) + .5rem)}.fun .drop.big{color:var(--dn)}
.cw{position:relative;touch-action:pan-y}.chart{width:100%;height:auto;max-height:15rem;display:block}.chart .grid{stroke:var(--grid);stroke-width:1}.chart .grid.base{stroke:var(--axis)}.chart .ax{fill:var(--mu);font-size:11px}
.ln{fill:none;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.ln.dash{stroke-dasharray:5 4;stroke-width:1.6}.pt{stroke:var(--pn);stroke-width:2}.hv{stroke:var(--axis);stroke-width:1}.hd{stroke:var(--pn);stroke-width:2}
.s1{stroke:var(--s1);fill:var(--s1)}.s2{stroke:var(--s2);fill:var(--s2)}.s3{stroke:var(--s3);fill:var(--s3)}.s4{stroke:var(--s4);fill:var(--s4)}.s5{stroke:var(--s5);fill:var(--s5)}.pv{stroke:var(--pv);fill:var(--pv)}.ln.s1,.ln.s2,.ln.s3,.ln.s4,.ln.s5,.ln.pv{fill:none}.pt.s1{stroke:var(--pn)}
.lg{display:flex;gap:.3rem .8rem;flex-wrap:wrap;font-size:.76rem;color:var(--mu);margin-top:.3rem}.lg .un{margin-right:.4rem}.lg .k:before,.tip .sw{content:"";display:inline-block;width:.9rem;height:0;border-top:2.5px solid var(--s1);margin-right:.3rem;vertical-align:middle}
.lg .k.s2:before,.tip .sw.s2{border-top-color:var(--s2)}.lg .k.s3:before,.tip .sw.s3{border-top-color:var(--s3)}.lg .k.s4:before,.tip .sw.s4{border-top-color:var(--s4)}.lg .k.s5:before,.tip .sw.s5{border-top-color:var(--s5)}.lg .k.pv:before,.tip .sw.pv{border-top-color:var(--pv)}.lg .k.dash:before,.tip .sw.dash{border-top-style:dashed}
.tip{position:fixed;z-index:20;display:none;pointer-events:none;background:var(--tipbg);color:var(--tx);border:1px solid var(--ln);border-radius:8px;box-shadow:var(--shadow);padding:.4rem .6rem;font-size:.78rem;max-width:min(300px,90vw)}.tip .th{font-weight:600;margin-bottom:.2rem}.tip div{white-space:nowrap}.tip b{margin-left:.6rem;font-variant-numeric:tabular-nums;float:right}
.hlp{position:relative;display:inline-block}.hlp summary{list-style:none;cursor:pointer;width:22px;height:22px;border-radius:50%;border:1px solid var(--ln);display:grid;place-items:center;font-size:.75rem;color:var(--mu)}.hlp summary::-webkit-details-marker{display:none}
.hlpb{position:absolute;right:0;top:26px;z-index:5;width:min(320px,80vw);background:var(--tipbg);border:1px solid var(--ln);border-radius:8px;box-shadow:var(--shadow);padding:.2rem .7rem;font-size:.8rem;font-weight:400}
.tw{overflow:auto;max-height:60vh;border:1px solid var(--ln);border-radius:8px}table{border-collapse:collapse;width:100%;font-size:.82rem}th,td{padding:.3rem .5rem;border-bottom:1px solid var(--ln);text-align:left;white-space:nowrap}td.n{text-align:right;font-variant-numeric:tabular-nums}
thead th{position:sticky;top:0;background:var(--pn2);z-index:1}th button{background:none;border:0;padding:0;cursor:pointer;color:var(--mu);font-weight:600}th button.on{color:var(--tx)}.heat td.n{background:rgba(var(--heat),var(--a))}
.el{margin:0;padding-left:1.2rem;font-size:.85rem}.el li{margin:.2rem 0}.row{display:flex;gap:.5rem;align-items:center;margin:.5rem 0;flex-wrap:wrap}.row input{flex:1;min-width:0}
.erl{list-style:none;margin:0;padding:0;display:grid;gap:.4rem;grid-template-columns:minmax(0,1fr)}.erl>li{min-width:0}.er{border:1px solid var(--ln);border-radius:8px;background:var(--pn)}.er[open]{background:var(--pn2)}.er summary{cursor:pointer;padding:.45rem .6rem;display:flex;gap:.3rem .6rem;align-items:center;flex-wrap:wrap}
.er .em{flex:1 1 16rem;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}.er[open] .em{white-space:normal}.er .ed{display:flex;gap:.6rem;align-items:center;font-size:.78rem;color:var(--mu);flex-wrap:wrap}.er .es .spk{width:90px}.eb{padding:0 .7rem .6rem}.eb .cw{max-width:560px}
.msg{white-space:pre-wrap;word-break:break-word;background:var(--pn);border:1px solid var(--ln);border-radius:6px;padding:.4rem .6rem;margin:.2rem 0 .5rem;font-size:.8rem}
.kvl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:.2rem .8rem;font-size:.82rem;margin:0}.kvl dt{color:var(--mu)}.kvl dd{margin:0;word-break:break-word}code{font-size:.8rem}
.form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem}.form label{display:flex;flex-direction:column;gap:.2rem;font-size:.8rem;color:var(--mu)}
textarea.ask{width:100%;height:14rem;font-size:.75rem;font-family:ui-monospace,Consolas,monospace}.ex{margin:0;padding-left:1.2rem}
.login{display:grid;place-items:center;height:100%;padding:1rem}.login .card{width:min(420px,100%)}.login label{display:block;margin:.8rem 0 .3rem;font-size:.85rem;color:var(--mu)}.login input{width:100%}
.ph{display:flex;align-items:center;gap:.4rem .8rem;flex-wrap:wrap;margin-bottom:.6rem}.ph h2{margin:0}.ph .hlpb{left:0;right:auto}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 1rem;align-items:start}.col{min-width:0}.colh{display:flex;gap:.5rem;align-items:baseline;padding:.25rem .6rem;margin-bottom:.6rem;border-radius:8px;background:var(--pn2);border-left:3px solid var(--s1);font-size:.85rem}.cgm .colh{border-left-color:var(--s3)}.colh span{color:var(--mu);font-size:.78rem}
.col .g2,.col .g3{grid-template-columns:minmax(0,1fr)}.col .g3 .span2{grid-column:auto}.col .kr{grid-template-columns:repeat(3,minmax(0,1fr))}.col .chart{max-height:13rem}
.card.ga{border-top:2px solid var(--s1)}.card.xc{border-top:2px solid var(--s5)}.gafail .bad{margin:0}
.tbar{display:flex;gap:.5rem;align-items:center;margin:0 0 .35rem;flex-wrap:wrap}.tbar input{flex:0 1 12rem;min-width:0;padding:.2rem .45rem;font-size:.8rem}.tbar .tn{font-size:.75rem}.tbar .lnk{margin-left:auto}
.chart .vl{font-size:10px;stroke:none;paint-order:stroke;stroke:var(--pn);stroke-width:3px;font-weight:600}.chart text.vl.s1{fill:var(--s1)}.chart text.vl.s2{fill:var(--s2)}.chart text.vl.s3{fill:var(--s3)}.chart text.vl.s4{fill:var(--s4)}.chart text.vl.s5{fill:var(--s5)}.chart text.vl{fill:var(--tx)}
.bandA{fill:var(--band);stroke:none}.vm{stroke:var(--warn);stroke-width:1;stroke-dasharray:3 3}.vm.hot{stroke:var(--dn)}.vmb{fill:var(--warn);opacity:.5}.vmb.hot{fill:var(--dn)}
.mk{fill:none;stroke-width:2}.mk.good{stroke:var(--up)}.mk.bad{stroke:var(--dn)}.mk.out{stroke:var(--warn)}
.dr{fill:var(--dn);opacity:.45}.lg .k.dr:before{border-top-color:var(--dn)}.fg.bad{fill:var(--dn)}.fg.mute{fill:var(--oth)}.fg.s2{fill:var(--s2)}.fg.s3{fill:var(--s3)}
.s6{stroke:var(--s6);fill:var(--s6)}.ln.s6{fill:none}.lg .k.s6:before,.tip .sw.s6{border-top-color:var(--s6)}
.bub{fill-opacity:.35;stroke-width:1.5}.bub.c1{fill:var(--s1);stroke:var(--s1)}.bub.c2{fill:var(--s2);stroke:var(--s2)}.bub.c3{fill:var(--s3);stroke:var(--s3)}.bub.c4{fill:var(--s4);stroke:var(--s4)}.bub.c5{fill:var(--s5);stroke:var(--s5)}.bub.c6{fill:var(--s6);stroke:var(--s6)}.cw0 .chart .vl{fill:var(--tx)}
.pill{font-size:.72rem;border:1px solid var(--ln);border-radius:999px;padding:0 .5rem;color:var(--mu);white-space:nowrap}.pill.on{border-color:var(--ac);color:var(--ac)}
.kr.k4{grid-template-columns:repeat(4,minmax(0,1fr))}.kr.k5{grid-template-columns:repeat(5,minmax(0,1fr))}.kr.k6{grid-template-columns:repeat(6,minmax(0,1fr))}.kc{padding:.1rem 0}.kc.ops{border-left:3px solid var(--ln);padding-left:.5rem}.kc.ops.good{border-left-color:var(--up)}.kc.ops.bad{border-left-color:var(--dn)}.kc.ops.flat{border-left-color:var(--pv)}
.finds{margin:0;padding-left:1.3rem;font-size:.86rem}.finds li{margin:.25rem 0}.finds summary{cursor:pointer}.finds p{margin:.3rem 0}.lvb{font-style:normal;font-size:.7rem;border-radius:4px;padding:0 .3rem;border:1px solid var(--ln);white-space:nowrap}.lvb.bad{color:var(--dn);border-color:var(--dn)}.lvb.warn{color:var(--warn);border-color:var(--warn)}.lvb.info{color:var(--ac);border-color:var(--ac)}.lvb.ok{color:var(--up);border-color:var(--up)}
.todo{background:var(--pn2);border-radius:6px;padding:.3rem .5rem;font-size:.82rem}.shf.up b{color:var(--up)}.shf.dn b{color:var(--dn)}.ins .lv-bad{color:var(--dn)}
.ins .src{font-style:normal;font-size:.68rem;border-radius:4px;padding:0 .3rem;margin-right:.1rem;border:1px solid var(--s1);color:var(--s1)}.ins .src.gm{border-color:var(--s3);color:var(--s3)}.zt{font-size:.72rem}
.heat td.hi{color:#fff}.heat td.na{background:none;color:var(--mu)}.heat th{position:sticky;left:0;background:var(--pn2)}.heat thead th{z-index:2}
[data-tip]{cursor:default}.bar[data-tip]:hover .fg{opacity:.85}
@media (min-width:1101px){.pg-time .cgm{position:sticky;top:0}}
@media (max-width:1100px){.pair{grid-template-columns:minmax(0,1fr)}.kr.k5,.kr.k6{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:1100px){.kr{grid-template-columns:repeat(3,minmax(0,1fr))}.g3{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:820px){body{overflow:auto}.app{display:block;height:auto}.top{position:sticky;top:0;z-index:3}.top .ctl{margin-left:0}
 .menu{flex-direction:row;overflow-x:auto;border-right:0;border-bottom:1px solid var(--ln);position:sticky;top:0;z-index:2}.menu a{white-space:nowrap;padding:.4rem .6rem}.menu a.on{box-shadow:inset 0 -2px 0 var(--tx)}
 main{overflow:visible;padding:.8rem}.g2,.g3,.form{grid-template-columns:minmax(0,1fr)}.g3 .span2{grid-column:auto}.kr{grid-template-columns:repeat(2,minmax(0,1fr))}.tw{max-height:none}
 .bar,.fs{grid-template-columns:minmax(4rem,7.5rem) minmax(0,1fr) auto}.fun .drop{padding-left:8rem}
 .kr.k4,.kr.k5,.kr.k6,.col .kr{grid-template-columns:repeat(2,minmax(0,1fr))}.tbar input{flex:1 1 8rem}.top h1{width:100%}}
`;

const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#0e131c"/><rect x="96" y="276" width="64" height="140" rx="10" fill="#4f8cff"/><rect x="192" y="196" width="64" height="220" rx="10" fill="#4f8cff"/><rect x="288" y="236" width="64" height="180" rx="10" fill="#4f8cff"/><rect x="384" y="116" width="64" height="300" rx="10" fill="#3ecf8e"/><path d="M112 220 L224 140 L320 180 L416 76" fill="none" stroke="#f2b84b" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const STATS_MANIFEST = {
  id: '/stats/', name: '프런트야구 통계', short_name: '프런트 통계', description: '프런트야구 익명 플레이 통계(관리자용)', lang: 'ko', dir: 'ltr',
  start_url: '/stats/', scope: '/stats/', display: 'standalone', orientation: 'any', background_color: '#0e131c', theme_color: '#0e131c',
  icons: [{ src: '/stats/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }, { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }],
};

const HTML = '<!doctype html>\n<html lang="ko"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
  + '<meta name="robots" content="noindex,nofollow,noarchive">\n<meta name="referrer" content="no-referrer">\n<meta name="color-scheme" content="light dark">\n<meta name="theme-color" content="#faf9f6" media="(prefers-color-scheme: light)">\n<meta name="theme-color" content="#1b1a18" media="(prefers-color-scheme: dark)">\n'
  + '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="프런트 통계">\n'
  + '<title>프런트야구 통계</title>\n<link rel="manifest" href="/stats/manifest.webmanifest">\n<link rel="icon" href="/stats/icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/icons/icon-192.png">\n'
  + '<link rel="stylesheet" href="/stats/app.css">\n<script src="/stats/lib.js" defer></script>\n<script src="/stats/ga4.js" defer></script>\n<script src="/stats/app.js" defer></script>\n</head><body><div id="app"><p style="padding:1rem">불러오는 중입니다.</p></div>'
  + '<noscript><p style="padding:1rem">이 페이지는 자바스크립트가 필요합니다.</p></noscript></body></html>\n';

/* lib.js gets the same comparison thresholds the worker uses (worker/v1/insight3.js), so GA4 lines pass the same test as game lines */
const LIB = 'var IJ=' + JSON.stringify({ MIN_N, Z_SIG, MIN_DIFF, MIN_RATIO, SMALL_N, SMALL_DIFF, SMALL_RATIO }) + ';\n' + LIB_JS;
const APP_JS = 'var UTM_SRC=' + JSON.stringify(UTM_SRC) + ',UTM_MED=' + JSON.stringify(UTM_MED) + ';\n' + CLIENT_JS;

const BASE = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://kkhkkh20-bit.github.io; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};
const FILES = {
  '/stats/': [HTML, 'text/html; charset=utf-8', 'no-store'],
  '/stats/lib.js': [LIB, 'text/javascript; charset=utf-8', 'no-cache'],
  '/stats/ga4.js': [GA_JS, 'text/javascript; charset=utf-8', 'no-cache'],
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
