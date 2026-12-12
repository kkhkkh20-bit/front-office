/* Winter start (단장 취임): last season's champion shows that title once in the pre-start history card, chronicle count and trophy room. */
const path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
try{const p=await browser.newPage({viewport:{width:1366,height:768}});p.on('pageerror',e=>console.log('pageerror',e.message));
await p.route('https://**',r=>r.abort());await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
const r=await p.evaluate(()=>{DEMO.on=false;newGame(0,{real:true});clubLoreStart(true);const Y1=G.winS.y-1,c=G.history.find(h=>h.y===Y1).champ;const T=s=>{const d=document.createElement('div');d.innerHTML=s;return d.textContent;};
 const out={user:G.user,champ:c,Y1}; for(const tid of [...new Set([c,G.user])]){ const ch=T(chronView(tid,true)), lv=T(clubLoreView(tid)||''), tr=T(trophyCase(tid,true)||'');
  out['t'+tid]={chronHead:(ch.match(/한국시리즈 우승 [0-9]+회( \(시작 전 [0-9]+회\))?/)||[''])[0], preRowY1:(ch.match(new RegExp('시작 전 기록'+Y1+'년'))||[]).length, playedRowY1:(ch.match(new RegExp(Y1+' 한국시리즈 우승 · 상대'))||[]).length, loreHead:(lv.match(/[0-9]{4}년부터 · [^<]{0,40}/)||[''])[0], loreY1:lv.includes(Y1+' 한국시리즈 우승'), trophy:tr.slice(0,160)}; }
 return out;});
console.log(JSON.stringify(r,null,1));
}finally{await browser.close();await server.close();}})().catch(e=>{console.error(e);process.exit(1);});
