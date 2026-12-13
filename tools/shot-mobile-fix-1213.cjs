/* mobile-fix 12-13 checks (owner): staff mail faces, roster 편집 toggle (no pencils), 특성 도감 / 경기 운영 out of the 선수단 row, opaque sticky cell on a
   tapped row, select focus on touch, box score pages show every column with the name, home leader cards, no page/horizontal overflow.
   OUT=dir writes screenshots (kept local). Prints PASS/FAIL. */
const path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.OUT||'';
const SEASON=()=>{const days=Object.keys(G.cal.sched).map(Number).filter(d=>G.cal.sched[d]&&G.cal.sched[d].length).sort((a,b)=>a-b).slice(0,25);withRng(7,()=>{for(const d of days){G.day=d;try{playDay(d);}catch(e){break;}G.live=null;G.res=null;G.castHold=null;G.stops=[];}});closeSheets();UI.cast=null;};
(async()=>{const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
let bad=0;const fail=(m)=>{bad++;console.log('FAIL',m);};
try{for(const [vk,width,height] of [['m',390,844],['pc',1366,768]]){const mob=width<700;const p=await browser.newPage({viewport:{width,height},isMobile:mob,hasTouch:mob});p.on('pageerror',e=>fail(vk+' pageerror '+e.message));
await p.route('https://**',r=>r.abort());await p.goto(server.url,{timeout:120000});await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(`(${()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.trimHidden=true;}})()`);
await p.evaluate(`(${SEASON})()`);
const shot=async n=>{if(OUT)await p.screenshot({path:path.join(OUT,`mf-${vk}-${n}.png`)});};
const page=()=>p.evaluate(()=>({sy:document.scrollingElement.scrollTop,ox:document.scrollingElement.scrollWidth-innerWidth}));
// 1 inbox faces
const ib=await p.evaluate(()=>{const C=coachesOf(G.user);const m=Object.values(G.mgr).find(Boolean);G.mgr[G.user]=G.mgr[G.user]||m;const L=['2군 감독','감독',`${(C.pc||C.hc).name} 코치`,`${G.mgr[G.user].name} 감독`,'구단주실','재무팀','스카우트팀'];L.forEach((f,i)=>G.mail.unshift({id:'mf'+i,day:G.day,from:f,subj:'점검 '+i,body:'x',read:false}));A.tab('inbox');render();
  const o={};document.querySelectorAll('.ibr').forEach(b=>{const f=b.querySelector('.ibr-from')?.textContent;if(!L.includes(f)||o[f])return;const av=b.querySelector('.av');o[f]=av&&av.tagName==='IMG'?'img':'ini';});return o;});
console.log(vk,'inbox',JSON.stringify(ib)); for(const k in ib)if(ib[k]!=='img')fail(vk+' letter tile for '+k); await shot('inbox');
// Simulate a late portrait and hold the original scrolling surface and row.
const stable=await p.evaluate(()=>{
  const list=document.querySelector('.ibx-list'),img=list?.querySelector('.ibr img[data-face-view]');
  if(!img)return false;
  const before=list.scrollTop;
  img.removeAttribute('src');faceImageRefresh();
  return list.isConnected&&img.isConnected&&!!img.getAttribute('src')&&list.scrollTop===before;
});
if(!stable)fail(vk+' late mail portrait replaced the scroll surface or failed to load');
else console.log(vk,'late mail portrait updated in place');
// 4/8/9 roster row + edit toggle
const ro=await p.evaluate(()=>{A.tab('roster');A.itab('roster:list');render();const row=[...document.querySelectorAll('nav.sec-row button')].map(b=>b.textContent.trim());const pens=[...document.querySelectorAll('button')].filter(b=>/✎/.test(b.textContent)).length;const ed=document.querySelector('.r-edit');return {row,pens,ed:!!ed,edM:!!document.querySelector('.sec-row .r-edit-m')};});
console.log(vk,'roster',JSON.stringify(ro)); if(ro.pens)fail(vk+' pencil left'); if(!ro.ed)fail(vk+' no 편집 toggle'); if(ro.row.some(x=>/특성 도감|경기 운영/.test(x)))fail(vk+' 특성 도감/경기 운영 still in 선수단 row'); if(mob&&!ro.edM)fail('m toggle not in tab row');
// Sheet editor -> main's per-save floating player window. Check first-use
// consent, activation, a real row interaction, the exact player and toggle-off.
const edit=p.locator('#app .r-edit');
const hit=async el=>{if(mob)await el.tap();else await el.click();await p.waitForTimeout(470);};
if(await p.locator('#app .r-edit,#app .rcnt-ed').count()!==1)fail(vk+' duplicate edit toggle');
if(!await p.evaluate(()=>!!G.cfg?.edrAck)){
  await hit(edit);
  if(await p.evaluate(()=>!!G.cfg?.edrRos||!!UI.edrPP))fail(vk+' opened before consent');
  await hit(p.locator('#edr-menu [data-a="edrMenuAck"]'));
  await p.evaluate(()=>A.edrMenuClose());
}
const limits=await p.evaluate(()=>{
  const was=UI.rosterTeam,hard=G.cfg.hard;
  UI.rosterTeam=G.user+1; const other=!!rEditBtn(); UI.rosterTeam=was;
  G.cfg.hard=true;const locked=!!rEditBtn(); if(hard==null)delete G.cfg.hard;else G.cfg.hard=hard;
  return {other,locked};
});
if(limits.other||limits.locked)fail(vk+' edit available in a restricted roster');
await hit(edit);
const rp=p.locator('.roster-list table.rt tbody tr[data-a="player"]').first(),pid=+(await rp.getAttribute('data-v'));
await hit(rp.locator('.rtc-name'));
const ed=await p.evaluate(pid=>({on:!!G.cfg.edrRos&&!!document.querySelector('.r-edit.on[aria-pressed="true"]'),pid,
  open:+UI.edrPP?.id===pid&&!!document.querySelector('#edr-pp .pp-body')&&!UI.sheet}),pid);
console.log(vk,'edit',JSON.stringify(ed)); if(!ed.on||!ed.open)fail(vk+' edit mode did not open the player window'); await shot('edit');
await hit(p.locator('#edr-pp [data-a="ppClose"]').first());
await hit(edit);
if(await p.evaluate(()=>!!G.cfg.edrRos||!!UI.edrPP||!document.querySelector('.r-edit[aria-pressed="false"]')))fail(vk+' edit toggle did not switch off');
await p.evaluate(()=>{closeSheets();render();});
// 6 sticky cell opaque on a tapped/hovered row
const st=await p.evaluate(()=>{const t=document.querySelector('.roster-list table.rt');if(!t)return {none:1};const tr=t.tBodies[0].querySelector('tr:not(.grp)');tr.classList.add('sel');const td=tr.cells[0];const out={pos:getComputedStyle(td).position,see:[]};for(const c of ['sel','on','me','cur','hl','picked']){tr.classList.add(c);const cs=getComputedStyle(td);const a=(cs.backgroundColor.match(/[\d.]+/g)||[]).map(Number);const solid=a.length===3||a[3]===1;if(!solid&&!/gradient/.test(cs.backgroundImage))out.see.push(c);tr.classList.remove(c);}tr.classList.remove('sel');const nm=[...document.querySelectorAll('.roster-list .rt-player-name')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent);out.trunc=nm;return out;});
console.log(vk,'sticky',JSON.stringify(st)); if(st.pos==='sticky'&&st.see&&st.see.length)fail(vk+' see-through sticky cell: '+st.see); if(!mob&&st.trunc&&st.trunc.length)fail('pc names cut: '+st.trunc);
// 8 trait book link
const tb=await p.evaluate(()=>{const pl=playersOf(G.user).find(x=>(x.sty||[]).length)||playersOf(G.user)[0];return {has:typeof A.traitBookGo==='function'};});
await p.evaluate(()=>{A.traitBookGo('');}); await p.waitForTimeout(200); const tb2=await p.evaluate(()=>({book:!!document.querySelector('.trait-book'),it:UI.it&&UI.it.roster}));
console.log(vk,'traitbook',JSON.stringify(tb2)); if(!tb2.book)fail(vk+' trait book route broken');
if(mob){
  const reachable=await p.evaluate(()=>{
    const list=document.querySelector('.trait-book-body'),last=list?.lastElementChild;
    if(!last||!list.clientHeight||list.getBoundingClientRect().bottom>innerHeight+1)return false;
    const start=list.scrollTop;
    list.scrollTop=list.scrollHeight;
    const ok=/auto|scroll/.test(getComputedStyle(list).overflowY)&&last.getBoundingClientRect().bottom<=list.getBoundingClientRect().bottom+1;
    list.scrollTop=start;return ok;
  });
  if(!reachable)fail(vk+' final trait clipped');
}
// 10 select focus on touch
if(mob){ const sf=await p.evaluate(()=>{A.tab('roster');A.itab('roster:list');render();const s=document.querySelector('select[data-a],select[data-list-action]');if(!s)return {none:1};s.focus();const opts=[...s.options];s.value=opts[(s.selectedIndex+1)%opts.length].value;s.dispatchEvent(new Event('change',{bubbles:true}));return new Promise(r=>setTimeout(()=>r({tag:document.activeElement&&document.activeElement.tagName}),200));});
  console.log(vk,'select',JSON.stringify(sf)); if(sf.tag==='SELECT')fail('m select keeps focus after change'); }
// 12 box score
const bx=await p.evaluate(async()=>{const gid=Object.keys(G.games).map(Number).filter(k=>G.games[k]&&(G.games[k].home===G.user||G.games[k].away===G.user)).pop();A.openGame(gid);await new Promise(r=>setTimeout(r,300));const res=[];for(let k=0;k<3;k++){[...document.querySelectorAll('#sheet table.box')].forEach((t,i)=>{const tw=t.closest('.tw'),R=tw.getBoundingClientRect();const cells=[...t.tHead.rows[0].cells].filter(c=>getComputedStyle(c).display!=='none');const cut=cells.filter(c=>{const q=c.getBoundingClientRect();return q.right>R.right+1}).map(c=>c.textContent.trim());res.push({i,k,first:cells[0]&&cells[0].textContent.trim(),cut:cut.join(','),cols:cells.map(c=>c.textContent.trim()).join(',')});});document.querySelectorAll('#sheet .twpg button:last-child:not([disabled])').forEach(b=>b.click());await new Promise(r=>setTimeout(r,200));}return res;});
const seen=new Set(bx.map(x=>x.cols).join(',').split(','));if(!seen.has('현재 시즌 ERA'))fail(vk+' box ERA never shown');bx.forEach(x=>{if(x.cut)fail(vk+' box cut '+x.cut);if(!/(^|,)(타자|투수)(,|$)/.test(x.cols))fail(vk+' box page without name: '+x.cols);});
await shot('box'); await p.evaluate(()=>{closeSheets();render();});
// 2/3 home
const hm=await p.evaluate(()=>{A.tab('home');render();const lt=document.querySelector('.hw-lt');const r=lt&&lt.getBoundingClientRect();const items=[...(lt?lt.querySelectorAll('.hw-lr'):[])].map(x=>{const b=x.querySelector('b');return b&&b.scrollWidth>b.clientWidth+1;});return {cols:lt&&getComputedStyle(lt).gridTemplateColumns,trunc:items.filter(Boolean).length,n:items.length};});
console.log(vk,'home',JSON.stringify(hm)); await p.evaluate(()=>document.querySelector('.hw-leaders')?.scrollIntoView()); await shot('home1'); await p.evaluate(()=>document.querySelector('.hw-ltop')?.scrollIntoView()); await shot('home2');
const pg=await page(); if(pg.ox>0)fail(vk+' horizontal overflow'); if(!mob&&pg.sy>0)fail('pc page scroll');
await p.close();}
}finally{await browser.close();await server.close();}
console.log(bad?'FAIL':'PASS');process.exit(bad?1:0);})().catch(e=>{console.error(e);process.exit(1);});
