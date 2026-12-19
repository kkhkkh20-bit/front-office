/* Face rows (12-20): name-only rows get the roster-list face + name shape.
   Measures per screen at 1366x768 and 390x844: page scroll, horizontal overflow, faces in changed rows, pageerrors.
   INDEX=path to a built index.html (default ../index.html), OUT=dir, TAG=before|after for shot names. */
const path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.OUT||'',TAG=process.env.TAG||'after',INDEX=process.env.INDEX||path.resolve(__dirname,'../index.html');
const VP={pc:{width:1366,height:768},m:{width:390,height:844,isMobile:true,hasTouch:true}};
/* name, route, UI.it presets, selector of changed rows, selector of faces inside them */
const SCREENS=[
 {n:'wish',go:'roster:depth',it:{roster:'depth'},pg:'부상',rows:'.fsq-wish .item',face:'.av'},
 {n:'ptime',go:'roster:ptime',rows:'.sat-nm',face:'.av'},
 {n:'lrep',go:'league:lrep',pg:'유망주 순위',rows:'.lr-pros .lr-row',face:'.av'},
 {n:'findfut',go:'club:fin',it:{fin:'fut'},rows:'td.stk',face:'.av'},
 {n:'finfran',go:'club:fin',it:{fin:'lim'},rows:'.fran-l li',face:'.av'},
 {n:'build',go:'club:build',pg:'지금 선수단은',rows:'.tbt tbody tr',face:'.av'},
 {n:'ovs',pre:"G.day=dnum(G.year,9,10);for(const q of playersOf(G.user).filter(q=>!q.foreign&&!q.prospect&&q.age<=27&&ovsElig(q)).slice(0,3))try{setOvs(q.id,'jp');}catch(e){}",go:'staff:dev',it:{devv:'ovs'},ui:{ovsDetail:true},rows:'.ovs-assigned .item,.ovs-candidates .item',face:'.av'},
];
(async()=>{const server=await startHtmlServer(INDEX);const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--disable-webgl']});
let bad=0;
try{for(const [vk,vp] of Object.entries(VP)){const {width,height,...rest}=vp;const p=await browser.newPage({viewport:{width,height},...rest});p.on('pageerror',e=>{bad++;console.log('pageerror',vk,e.stack.split('\n').slice(0,3).join('|'));});
await p.route('https://**',r=>r.abort());
await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});
 G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.trimHidden=true;
 /* force data a fresh lite world lacks */
 const far=playersOf(G.user).filter(q=>!q.foreign).slice(-4);
 try{callWish=q=>far.includes(q)?{t:'1군 자리가 비면 올라가고 싶다고 합니다',cs:null}:null;}catch(e){} G.entryY=G.year;if(G.cal)G.day=Math.max(G.day,G.cal.open);for(const t of G.teams)setEntry(t.id);
 if(!franCands(G.user).length){const f=playersOf(G.user).filter(q=>!q.foreign).slice(0,3);try{franCands=()=>f;}catch(e){}}
 if(typeof FRAN_Y!=='undefined'&&0){}
 const L=lrProspects(15); if(!L.list.length){const ps=playersOf(G.user).filter(q=>q.age<=24).slice(0,8);try{lrProspects=()=>({hidden:2,list:ps.map((q,i)=>({id:q.id,tid:G.user,age:q.age,cur:50,ofp:60,rank:i+1}))});}catch(e){}}
 const tm=playersOf(G.user).filter(q=>!q.foreign).slice(0,6);
 try{tbMineAll=()=>tm.map(q=>({p:q,o:{k:'draft',y:G.year-1,o0:50},gone:false,away:false,W:{sum:1.5,best:null}}));}catch(e){}
});
for(const S of SCREENS){
 await p.evaluate(S=>{if(S.pre)eval(S.pre);UI.it=Object.assign(UI.it||{},S.it||{});Object.assign(UI,S.ui||{});A.go(S.go);},S);
 await p.waitForTimeout(500);
 if(S.pg){await p.evaluate(t=>{const b=[...document.querySelectorAll('.ws-page')].find(x=>x.textContent.includes(t));b&&b.click();},S.pg);await p.waitForTimeout(300);}
 const m=await p.evaluate(S=>{const se=document.scrollingElement,R=[...document.querySelectorAll(S.rows)].filter(e=>e.getBoundingClientRect().height>0);
  return {rows:R.length,faces:R.reduce((a,e)=>a+e.querySelectorAll(S.face).length,0),h0:R[0]?Math.round(R[0].getBoundingClientRect().height):0,pageScrollY:se.scrollHeight-innerHeight,overflowX:se.scrollWidth-innerWidth};},S);
 console.log(TAG,vk,S.n,JSON.stringify(m));
 if(OUT)await p.evaluate(S=>{const e=document.querySelector(S.rows);e&&e.scrollIntoView({block:'center'});},S),await p.waitForTimeout(150),await p.screenshot({path:path.join(OUT,`${S.n}-${vk}-${TAG}.png`)});
}
await p.close();}
}finally{await browser.close();await server.close();}
console.log('errors',bad);process.exit(0);})().catch(e=>{console.error(e);process.exit(1);});
