/* Korean IME check (cafe 12-12: editor 이름/출신 학교 came out as reversed jamo on a Samsung Android keyboard).
   Types Hangul through CDP Input.imeSetComposition (the composition events a phone keyboard sends) into the editor's text
   fields while the window keeps resizing (keyboard/suggestion strip), and asserts the committed value. Run after `bash build.sh`.
   CHROMIUM_EXECUTABLE_PATH=... node tools/check-ime-input.cjs   (exit 1 on failure) */
const path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const ROOT=process.env.ROOT||path.resolve(__dirname,'..');
/* composing text per keystroke, syllable by syllable (2-set keyboard). A syllable is committed when the next one starts */
const SYL={'서울고':[['ㅅ','서'],['ㅇ','우','울'],['ㄱ','고']],'최원준':[['ㅊ','초','최'],['ㅇ','우','워','원'],['ㅈ','주','준']]};
const VP={pc:{width:1366,height:768},m:{width:390,height:844,isMobile:true,hasTouch:true}};
async function imeType(p,cdp,word){ for(const steps of SYL[word]){ for(const s of steps){ await cdp.send('Input.imeSetComposition',{text:s,selectionStart:s.length,selectionEnd:s.length}); await p.waitForTimeout(40); }
    await cdp.send('Input.insertText',{text:steps[steps.length-1]}); await p.waitForTimeout(40); } }
(async()=>{const server=await startHtmlServer(path.join(ROOT,'index.html'));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});let bad=0;
try{for(const [vk,vp] of Object.entries(VP)){const {width,height,...rest}=vp;const ctx=await browser.newContext({viewport:{width,height},...rest});const p=await ctx.newPage();p.on('pageerror',e=>{console.log('pageerror',vk,e.message);bad++;});
await p.route('https://**',r=>r.abort());
await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
await p.evaluate(()=>{DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};UI.title=false;UI.trimHidden=true;G.cfg=G.cfg||{};G.cfg.edrAck=true;UI.tab='home';render();});
const cdp=await ctx.newCDPSession(p);
const pid=await p.evaluate(()=>{const x=Object.values(G.players).find(q=>q&&q.team===G.user&&!q.foreign&&!q.prospect);A.edrOpen('p:'+x.id);return x.id;});
for(const [sel,word] of [['[data-edr="name"]','최원준'],['[data-edr="school"]','서울고']]){
  await p.waitForSelector('#sheet '+sel);
  await p.evaluate(s=>{const el=document.querySelector('#sheet '+s);el.focus();el.value='';},sel);
  /* a phone keyboard resizes the window while typing (suggestion strip, keyboard height); keep firing resize during composition */
  await p.evaluate(()=>{window.__rzT=setInterval(()=>dispatchEvent(new Event('resize')),35);});
  await imeType(p,cdp,word); await p.evaluate(()=>clearInterval(window.__rzT)); await p.waitForTimeout(400);
  const got=await p.evaluate(s=>{const el=document.querySelector('#sheet '+s);return el&&el.value;},sel);
  const ok=got===word; if(!ok)bad++; console.log(`${ok?'PASS':'FAIL'} ${vk} ${sel} typed ${word} -> ${JSON.stringify(got)}`);
}
/* leaving the field (tap on 바꾼 값 적용) runs the held resize work; it must not rebuild the form and drop the typed values */
await p.evaluate(()=>{document.querySelector('#sheet [data-a="edrApply"]').focus();}); await p.waitForTimeout(400);
const kept=await p.evaluate(()=>[document.querySelector('#sheet [data-edr="name"]')?.value,document.querySelector('#sheet [data-edr="school"]')?.value]);
const kk=kept[0]==='최원준'&&kept[1]==='서울고'; if(!kk)bad++; console.log(`${kk?'PASS':'FAIL'} ${vk} values kept after blur -> ${JSON.stringify(kept)}`);
await p.evaluate(()=>A.edrApply()); const saved=await p.evaluate(id=>({n:G.players[id].name,s:G.players[id].school}),pid);
const sv=saved.n==='최원준'&&saved.s==='서울고'; if(!sv)bad++; console.log(`${sv?'PASS':'FAIL'} ${vk} applied -> ${JSON.stringify(saved)}`);
await ctx.close();}
}finally{await browser.close();await server.close();}
console.log(bad?`IME check: ${bad} failed`:'IME check: all passed');process.exit(bad?1:0);})().catch(e=>{console.error(e);process.exit(1);});
