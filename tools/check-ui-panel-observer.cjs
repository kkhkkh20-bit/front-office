/* The shared layout must settle when idle, react to size changes and preserve visibility. */
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  await page.setContent('<style>body{margin:0;font:14px/20px sans-serif}.card{padding:12px;border:1px solid #333}.setx .setc{display:grid}.setc.off{display:none}.off{display:none}</style><div id="test" class="setx panel-flow" style="width:1000px"><section class="card"><p>첫째</p></section><section class="card"><p>둘째</p></section><section class="card"><p>셋째</p></section></div>');
  await page.addStyleTag({content:fs.readFileSync(path.join(__dirname,'../src/css/components/80_panel_flow.css'),'utf8')});
  await page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'../src/ui/components/52_panel_flow.js'),'utf8')});
  await page.evaluate(()=>{const original=panelFlowMount;window.mounts=0;panelFlowMount=()=>{window.mounts++;original();};panelFlowSchedule();});
  await page.waitForTimeout(200);const first=await page.evaluate(()=>window.mounts);
  await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>window.mounts),first,'idle observer must settle');
  await page.evaluate(()=>document.querySelector('#test p').innerHTML='내용<br>'.repeat(30));
  await page.waitForTimeout(200);const expanded=await page.evaluate(()=>{const [a,b]=document.querySelector('#test').children;return {calls:window.mounts,ordered:b.getBoundingClientRect().top>=a.getBoundingClientRect().bottom};});
  assert.ok(expanded.calls>first&&expanded.ordered,'height change repacks actual boxes');
  await page.waitForTimeout(160);assert.equal(await page.evaluate(()=>window.mounts),expanded.calls,'expanded layout settles');
  await page.evaluate(()=>document.querySelector('#test').classList.add('off'));
  assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#test')).display),'none','existing CSS visibility');
  await page.waitForTimeout(60);await page.evaluate(()=>document.querySelector('#test').classList.remove('off'));await page.waitForTimeout(100);
  assert.ok(await page.evaluate(()=>document.querySelector('#test').getBoundingClientRect().height>0),'hidden root becomes active');
  const visible=await page.evaluate(()=>{const host=document.querySelector('#test');host.insertAdjacentHTML('beforeend','<div class="setc off"><section class="card">숨김</section></div><div class="setc"><section class="card">표시</section></div>');panelFlowMount();const [a,b]=[...host.children].slice(-2);return getComputedStyle(a).display==='none'&&getComputedStyle(b).display==='contents';});
  assert.ok(visible,'column flattening keeps hidden content hidden');
  await page.evaluate(()=>document.querySelector('#test').hidden=true);
  assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#test')).display),'none','native hidden attribute');
  console.log('PASS observer idle, expansion, visibility and transparent columns');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
