const fs=require('fs'),path=require('path');
function measureGaps(){
 const scope=document.querySelector('#sheet .sheet')||document.querySelector('main.content')||document.querySelector('#app');
 const rect=e=>{const r=e.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}};
 const visualPanel=e=>{if(!e.matches('div,section,article,aside'))return false;const s=getComputedStyle(e);return parseFloat(s.borderTopWidth)>0||s.backgroundColor!=='rgba(0, 0, 0, 0)'&&s.backgroundColor!=='transparent'&&parseFloat(s.paddingTop)>=4;};
 const out=[];
 for(const el of scope.querySelectorAll('div,section')){
  const cs=getComputedStyle(el);if(!['grid','flex'].includes(cs.display)||el.closest('.tw,table'))continue;
  const flatten=e=>[...e.children].flatMap(x=>getComputedStyle(x).display==='contents'?flatten(x):[x]);
  const kids=flatten(el).filter(x=>rect(x).w>120&&rect(x).h>15);
  const legacy=kids.some(x=>x.matches('.card')||x.querySelector(':scope > .card'));
  if(kids.length<2||!legacy&&kids.filter(x=>visualPanel(x)||[...x.children].some(visualPanel)).length<2)continue;
  const R=kids.map(rect);if(!R.some((a,i)=>R.some((b,j)=>j>i&&a.r<=b.l+4&&Math.abs(a.t-b.t)<20)))continue;
  const box=rect(el), end=Math.min(box.b,innerHeight-12), cols=[...new Set(R.map(x=>Math.round(x.l)))].sort((a,b)=>a-b);let worst=0,column=0;
  for(const [ci,left] of cols.entries()){
   const intervals=[];
   for(const [i,r] of R.entries())if(left>=r.l-2&&left<r.r-4){const e=kids[i];const nodes=(e.matches('.card')||!legacy&&visualPanel(e))?[e]:[...e.children];for(const n of nodes.length?nodes:[e]){const b=rect(n);let bottom=b.b;if((n.matches('.card')||visualPanel(n))&&n.children.length){const last=[...n.children].filter(x=>getComputedStyle(x).display!=='none').at(-1);if(last)bottom=Math.min(bottom,rect(last).b+12);}intervals.push([b.t,bottom]);}}
   intervals.sort((a,b)=>a[0]-b[0]);let cursor=Math.max(box.t,0),gap=0;for(const [t,b] of intervals){if(t>end)break;gap=Math.max(gap,Math.min(t,end)-cursor);cursor=Math.max(cursor,b);}gap=Math.max(gap,end-cursor);if(gap>0)out.push({container:el.className,column:ci+1,gap:Math.round(gap),ratio:gap/innerHeight*100});
  }

 }
 return out;
}
async function audit(page,{root,phase='after',capture=true,mobile=false}={}){
 const dir=path.join(root,'docs/claude/ui-gaps-1212',phase+(mobile?'-390':''));if(capture)fs.mkdirSync(dir,{recursive:true});const result=[];const errors=[];const onError=e=>errors.push('browser: '+e.message);page.on('pageerror',onError);
 const shot=async name=>{await page.waitForTimeout(80);const gaps=await page.evaluate(measureGaps);const dimensions=await page.evaluate(()=>{const d=document.documentElement;return [d.scrollWidth,d.clientWidth,d.scrollHeight,d.clientHeight]});result.push({screen:name,gaps,dimensions});if(capture)await page.screenshot({path:path.join(dir,name.replace(/[^a-zA-Z0-9_-]/g,'_')+'.png')});};
 await page.evaluate(()=>{FO_RNG=seededRand('ui-gaps-1212');DEMO.on=false;newGame(1);fdStart();fdAdvance(false);while(G.fd&&!G.fd.done)fdAdvance(true);hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;G.day=G.cal.open+35;UI.title=false;G.stops=[];});
 const routes=await page.evaluate(()=>{const L=['home'];for(const [k] of NAV){L.push(k);for(const [s] of SUBS[k]||[])L.push(k+':'+s);}return [...new Set(L)];});
 for(const route of routes){try{await page.evaluate(r=>{closeSheets();UI.cfm=null;A.go(r);},route);await shot(route);const tabs=await page.evaluate(()=>[...document.querySelectorAll('#app [data-a="itab"]')].map(e=>e.dataset.v));for(const v of [...new Set(tabs)]){await page.evaluate(v=>A.itab(v),v);await shot(route+'--'+v);}}catch(e){errors.push(route+': '+e.message.slice(0,200));}}
 /* The shared navigation index includes pages hidden in the PC tab dropdowns. */
 const indexed=await page.evaluate(()=>[...new Map(screenIndex().map(x=>[x.a+'|'+x.v,x])).values()]);
 for(const x of indexed){if(!['tab','go','secgo','itab'].includes(x.a))continue;try{await page.evaluate(x=>{closeSheets();UI.cfm=null;A[x.a](x.v);},x);await shot('screen--'+x.a+'--'+x.v);}catch(e){errors.push(x.path.join(' > ')+': '+e.message.slice(0,200));}}
 await page.evaluate(()=>{A.go('home');const p=playersOf(G.user).find(p=>!p.isP&&!p.prospect);A.player(p.id);});const tabs=await page.evaluate(()=>[...new Set([...document.querySelectorAll('#sheet [data-a="ptab"]')].map(e=>e.dataset.v))]);
 for(const v of tabs){await page.evaluate(v=>A.ptab(v),v);await shot('player--'+v);if(phase==='after'&&!mobile&&v==='sit'&&await page.evaluate(()=>+(document.querySelector('.sqb')?.dataset.flowColumns||0)<2))throw Error('desktop situation board must retain multiple columns');}
 for(const kind of ['pitcher','foreign']){const opened=await page.evaluate(k=>{closeSheets();const p=playersOf(G.user).find(p=>k==='pitcher'?p.isP:p.foreign);if(!p)return false;A.player(p.id);A.ptab('sit');return true;},kind);if(opened)await shot('player-'+kind+'--sit');}
 await page.evaluate(()=>{closeSheets();A.teamInspect(G.teams.find(t=>t.id!==G.user).id);});const clubtabs=await page.evaluate(()=>CLUB_PROFILE_TABS.map(x=>x[0]));for(const v of clubtabs){await page.evaluate(v=>A.teamInspectTab(v),v);await shot('club-detail--'+v);}

 if(phase==='after'){
  await page.evaluate(()=>{closeSheets();A.go('home');const p=playersOf(G.user).find(p=>!p.isP&&!p.prospect);p.name='아주긴이름으로화면줄바꿈을확인하는선수';A.player(p.id);A.ptab('sit');});
  await shot('stress--long-name-sit');
  const initial=await page.evaluate(()=>[...document.querySelectorAll('.sqb.panel-flow > *')].map(e=>e.textContent));
  await page.evaluate(()=>{const b=document.querySelector('.sqb-menu');if(b)b.open=true;panelFlowMount();});await shot('stress--open-menu');
  const checks=await page.evaluate(()=>{const before=JSON.stringify(G);panelFlowMount();panelFlowMount();return {pure:before===JSON.stringify(G),cols:document.querySelector('.sqb')?.dataset.flowColumns};});
  if(!checks.pure)throw Error('panel layout mutated save');
  const current=await page.evaluate(()=>[...document.querySelectorAll('.sqb.panel-flow > *')].map(e=>e.textContent));if(JSON.stringify(initial)!==JSON.stringify(current))throw Error('panel DOM order changed');
  if(mobile&&checks.cols!=='1')throw Error('mobile must stack in one column');
  const packing=await page.evaluate(()=>{const host=document.createElement('div');host.className='panel-flow';host.style.cssText='position:fixed;left:12px;top:12px;width:calc(100% - 24px)';host.innerHTML='<section class="card" data-flow-join-next><h3>짧은 패널</h3><p>첫째 줄<br>둘째 줄<br>셋째 줄</p></section><section class="card"><h3>함께 배치</h3><p>내용</p></section><section class="card"><h3>세 번째</h3><p>내용</p></section>';document.body.append(host);panelFlowMount();const cards=[...host.children],joined=cards[0].style.gridColumn===cards[1].style.gridColumn;cards[0].querySelector('p').textContent='높이가 달라져도 순서를 보존합니다. '.repeat(80);panelFlowMount();const ordered=cards.every((e,i)=>e===host.children[i]);host.remove();panelFlowMount();return joined&&ordered;});
  if(!packing)throw Error('short-panel option or expansion order failed');
  const visibility=await page.evaluate(()=>{const sheet=document.createElement('style');sheet.textContent='.flow-visibility-test{display:none}.setc.flow-visibility-test{display:none}';document.head.append(sheet);const host=document.createElement('div');host.className='setx panel-flow';host.style.cssText='position:fixed;left:12px;top:12px;width:calc(100% - 24px)';host.innerHTML='<div class="setc flow-visibility-test"><section class="card">숨김</section></div><div class="setc"><section class="card">표시</section></div>';document.body.append(host);const native=document.createElement('div');native.className='panel-flow';native.hidden=true;document.body.append(native);const responsive=document.createElement('div');responsive.className='panel-flow flow-visibility-test';document.body.append(responsive);const before=JSON.stringify(G);panelFlowMount();const ok=getComputedStyle(host.firstElementChild).display==='none'&&getComputedStyle(host.lastElementChild).display==='contents'&&getComputedStyle(native).display==='none'&&getComputedStyle(responsive).display==='none'&&before===JSON.stringify(G);host.remove();native.remove();responsive.remove();sheet.remove();panelFlowMount();return ok;});
  if(!visibility)throw Error('layout changed existing visibility or save');
 }
 page.off('pageerror',onError);if(errors.length)throw Error(errors.join('\n'));return result;
}
module.exports={measureGaps,audit};
async function runStandalone(){const {chromium}=require('playwright'),{startHtmlServer}=require('./ui-server.cjs');const root=path.resolve(__dirname,'../..'),server=await startHtmlServer((process.env.HTML||path.join(root,'index.html')));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});try{const p=await browser.newPage({viewport:{width:+process.env.W||1366,height:process.env.W==='390'?844:768}});await p.route('https://**/*',r=>r.abort());await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);const phase=process.env.PHASE||'before',mobile=+process.env.W<700,rows=await audit(p,{root,phase,mobile,capture:process.env.CAPTURE!=='0'});fs.writeFileSync(path.join(root,'docs/claude/ui-gaps-1212',phase+(mobile?'-390':'')+'.json'),JSON.stringify(rows,null,2));if(process.env.STRICT==='1'){for(const r of rows){if(r.gaps.some(g=>g.ratio>30)||r.dimensions[0]>r.dimensions[1]+1||!mobile&&r.dimensions[2]>r.dimensions[3]+1)throw Error(r.screen+' layout failure '+JSON.stringify(r));}}console.log('Captured',rows.length,'screens');console.log(JSON.stringify(rows.flatMap(r=>r.gaps.filter(g=>g.ratio>30).map(g=>({screen:r.screen,...g}))),null,2));}finally{await browser.close();await server.close();}}
module.exports.runStandalone=runStandalone;
if(require.main===module)runStandalone().catch(e=>{console.error(e);process.exit(1)});
