/* Screenshots + browser check for the 12-13 roster-edit views (선수 정보 표, 구단 표).
   node tools/capture-roster-edit-1213.cjs <index.html> <out dir>
   For 1366x768 and 390x844: open 선수 정보 표 on 어려움 (profile only), type a name, Enter moves down, paste a 3-row column,
   apply, undo; then 구단 표. Prints page/sheet overflow numbers and fails on page errors. */
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,outDir]=process.argv.slice(2);
const exe=process.env.CHROMIUM_EXECUTABLE_PATH||'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const VIEW={pc:{width:1366,height:768},m:{width:390,height:844}};
function boot(){
  DEMO.on=false; localStorage.setItem('fo_snd','0');
  withRng(112724,()=>{ buildWorld({lite:true}); claimTeam(6); });
  ovsWorldStart(); wpsMigrate();
  G.tut={done:true,step:99}; G.medSet=true; G.evs=[]; G.stops=[];
  UI.title=false; UI.trimHidden=true; G.day=G.cal.open+5;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.entryY=G.year; for(const t of G.teams)setEntry(t.id); roleSync(G.user);
  G.cfg=G.cfg||{}; G.cfg.hard=true; G.cfg.hardOnY=G.year;
  /* long names: overflow check */
  const L=prfRows(G.user); if(L[0])L[0].name='김가나다라마바사아자차'; if(G.teams[1])G.teams[1].disp='아주긴이름의구단입니다요';
  UI.tab='home'; render();
}
// A failed apply can flag two cells. Editing only one should clear both flags and the obsolete message.
function checkNumberCorrections(){
  const keys=[...document.querySelectorAll('#sheet [data-pc$="|no"]')].slice(0,2).map(el=>el.dataset.pc);
  const players=keys.map(k=>G.players[k.split('|')[0]]),original=players.map(p=>jno(p));
  const used=new Set(Object.values(G.players).filter(p=>p.team===G.user).map(p=>jno(p)));
  const free=Array.from({length:100},(_,i)=>i).filter(n=>!used.has(n)&&players.every(p=>!playerNoValueErr(p,n)));
  if(keys.length!==2||free.length<2)throw Error('need two players and two free numbers');
  const type=(key,value)=>{
    const el=document.querySelector('#sheet [data-pc="'+key+'"]');
    el.value=String(value);
    el.dispatchEvent(new Event('input',{bubbles:true}));
  };
  const read=()=>({
    errors:prfCheck(UI.edr.pf.pend).errors.length,
    cells:document.querySelectorAll('#sheet [data-pc$="|no"][aria-invalid=true]').length,
    summary:document.querySelectorAll('#pft-diff li.bad').length,
    notice:!!document.querySelector('#sheet .edr-msg.bad'),
    untouched:players.every((p,i)=>jno(p)===original[i])
  });
  const results=[];
  for(const mode of ['type','undo']){
    type(keys[0],free[0]); type(keys[1],free[0]); A.prfApply();
    const before=read();
    if(mode==='type')type(keys[0],free[1]); else A.prfUndo(keys[0]);
    results.push({mode,before,after:read()});
    A.prfUndo('');
  }
  return results;
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const over=()=>{ const d=document.documentElement, s=document.querySelector('#sheet .edr-sheet'), tw=document.querySelector('#sheet .pft-tw');
  return {pageX:d.scrollWidth-d.clientWidth,pageY:d.scrollHeight-d.clientHeight,sheetX:s?s.scrollWidth-s.clientWidth:null,sheetBottom:s?Math.round(s.getBoundingClientRect().bottom):null,vh:innerHeight,twX:tw?tw.scrollWidth-tw.clientWidth:null,twY:tw?tw.scrollHeight-tw.clientHeight:null}; };
(async()=>{
  fs.mkdirSync(outDir,{recursive:true});
  const server=await startHtmlServer(path.resolve(file));
  const browser=await chromium.launch({executablePath:exe});
  let bad=0;
  try{
    for(const dev of Object.keys(VIEW)){
      const phone=dev==='m';
      const ctx=await browser.newContext({viewport:VIEW[dev],hasTouch:phone,isMobile:phone,permissions:['clipboard-read','clipboard-write']});
      const page=await ctx.newPage();
      page.on('pageerror',e=>{ bad++; console.error(dev,'pageerror',e.message); });
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(boot);
      await page.evaluate(()=>A.edrOpen('prof')); await wait(400);
      fs.writeFileSync(path.join(outDir,`${dev}-1-prof.png`),await page.screenshot());
      console.log(dev,'open',JSON.stringify(await page.evaluate(over)));
      /* type a name, Enter -> next row same column */
      const first=await page.evaluate(()=>{ const el=document.querySelector('#sheet [data-pc$="|name"]'); return el&&el.dataset.pc; });
      await page.click(`[data-pc="${first}"]`); await page.keyboard.press('Control+A'); await page.keyboard.type('한별');
      await page.keyboard.press('Enter'); await wait(100);
      const nextCell=await page.evaluate(()=>document.activeElement&&document.activeElement.dataset.pc);
      console.log(dev,'enter moved to',nextCell,'from',first);
      if(!nextCell||nextCell===first||!/\|name$/.test(nextCell)){ bad++; console.error(dev,'Enter did not move down'); }
      /* paste a 3-row height column at the first ht cell */
      const ht=await page.evaluate(()=>document.querySelector('#sheet [data-pc$="|ht"]').dataset.pc);
      await page.evaluate(k=>{ const el=document.querySelector(`#sheet [data-pc="${k}"]`); el.focus(); const dt=new DataTransfer(); dt.setData('text/plain','181\n182\n300\n'); el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true})); },ht); await wait(300);
      const st=await page.evaluate(()=>({n:edtCount(UI.edr.pf.pend),bad:document.querySelectorAll('#sheet .pft-c.bad').length,msg:UI.edr.msg}));
      console.log(dev,'after paste',JSON.stringify(st));
      if(st.n!==4||st.bad!==1){ bad++; console.error(dev,'paste result unexpected'); }
      fs.writeFileSync(path.join(outDir,`${dev}-2-pending.png`),await page.screenshot());
      const rej=await page.evaluate(()=>{ A.prfApply(); return {msg:UI.edr.msg,name:G.players[+Object.keys(UI.edr.pf.pend)[0]]?.name}; });
      console.log(dev,'apply with error',JSON.stringify(rej));
      /* fix the wrong cell (300 -> 183) and apply */
      await page.evaluate(()=>{ const el=document.querySelector('#sheet .pft-c.bad'); el.value='183'; el.dispatchEvent(new Event('input',{bubbles:true})); }); await wait(100);
      const ok1=await page.evaluate(()=>{ A.prfApply(); return {msg:UI.edr.msg,pend:edtCount(UI.edr.pf.pend),edited:isEdited(),undo:prfUndoLabel(PRF_UNDO)}; }); await wait(300);
      console.log(dev,'apply',JSON.stringify(ok1)); if(ok1.edited||ok1.pend||!ok1.undo){ bad++; console.error(dev,'apply failed'); }
      fs.writeFileSync(path.join(outDir,`${dev}-3-applied.png`),await page.screenshot());
      const un=await page.evaluate(()=>{ A.prfUndoLast(); return {msg:UI.edr.msg,name:prfRows(G.user)[0].name}; });
      console.log(dev,'undo',JSON.stringify(un));
      await page.evaluate(()=>{ const t=document.querySelector('#sheet .pft-tw'); if(t)t.scrollLeft=9999; }); await wait(100);
      fs.writeFileSync(path.join(outDir,`${dev}-4-right.png`),await page.screenshot());
      for(const {mode,before,after} of await page.evaluate(checkNumberCorrections)){
        console.log(dev,mode,'number correction',JSON.stringify({before,after}));
        if(before.errors!==2||before.cells!==2||before.summary!==2||!before.notice||!before.untouched||
           after.errors||after.cells||after.summary||after.notice||!after.untouched){
          bad++; console.error(dev,mode,'duplicate number warnings did not match current edits');
        }
      }
      /* 구단 표 */
      await page.evaluate(()=>A.edrOpen('clubs')); await wait(300);
      const color=await page.evaluate(()=>{
        const type=v=>{ const el=document.querySelector('#sheet [data-ck$="|c1"]'); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); };
        const warnings=()=>document.querySelectorAll('#sheet .pft [role=status].bad, #sheet .pft [aria-invalid=true], #pft-diff li.bad').length;
        type('#xyz'); A.clbApply(); const before=warnings();
        type('#12ab34'); return [before,warnings()];
      }); await wait(100);
      if(color[0]!==3||color[1]!==0){ bad++; console.error(dev,'club color validation',color); }
      console.log(dev,'clubs',JSON.stringify(await page.evaluate(over)));
      fs.writeFileSync(path.join(outDir,`${dev}-5-clubs.png`),await page.screenshot());
      /* easy mode after the editor confirm: 투타·포지션·소속 are editable */
      await page.evaluate(()=>{ delete G.cfg.hard; G.cfg.edrAck=true; A.edrOpen('prof'); }); await wait(300);
      const ed=await page.evaluate(()=>({hand:document.querySelectorAll('#sheet [data-pc$="|hand"]').length,team:document.querySelectorAll('#sheet select[data-pc$="|team"]').length}));
      console.log(dev,'easy editable',JSON.stringify(ed)); if(!ed.hand||!ed.team){ bad++; console.error(dev,'editor columns locked on easy'); }
      await page.evaluate(()=>{ const t=document.querySelector('#sheet .pft-tw'); if(t)t.scrollLeft=9999; }); await wait(100);
      fs.writeFileSync(path.join(outDir,`${dev}-6-easy.png`),await page.screenshot());
      /* settings entry on hard */
      await page.evaluate(()=>{ A.edrClose(); }); await wait(100);
      const o=await page.evaluate(over); if(o.pageX>0){ bad++; console.error(dev,'page horizontal overflow',o.pageX); }
      await ctx.close();
    }
  } finally { await browser.close(); server.close&&server.close(); }
  console.log(bad?`FAIL ${bad}`:'PASS'); process.exit(bad?1:0);
})();
