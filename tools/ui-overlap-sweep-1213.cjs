// usage: node ov.cjs desk|mob  — visits every SUBS route on the live site, finds overlapping text and clipped/spilling controls
const {chromium}=require('C:/Users/알랑/Desktop/개발/fo-rh/tools/node_modules/playwright');
const fs=require('fs');const MODE=process.argv[2]||'desk',MOB=MODE==='mob';const OUT='shots-'+MODE+'/';fs.mkdirSync(OUT,{recursive:true});
const DET=()=>{
 const app=document.querySelector('main')||document.getElementById('app');
 const vis=e=>{const r=e.getBoundingClientRect();if(!(r.width>0&&r.height>0))return false;const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.opacity!=='0';};
 const boxes=[];const tw=document.createTreeWalker(app,NodeFilter.SHOW_TEXT);let n;
 while(n=tw.nextNode()){const t=n.textContent.trim();if(t.length<1||!n.parentElement||!vis(n.parentElement))continue;const rg=document.createRange();rg.selectNodeContents(n);for(const r of rg.getClientRects()){if(r.width<3||r.height<3)continue;if(r.bottom<0||r.top>innerHeight)continue;boxes.push({r,t:t.slice(0,18),el:n.parentElement});}}
 // clip regions: ignore text hidden by overflow ancestors
 const clipOK=b=>{for(let a=b.el;a&&a!==document.body;a=a.parentElement){const s=getComputedStyle(a);if(s.overflowX!=='visible'||s.overflowY!=='visible'){const q=a.getBoundingClientRect();const cx=(b.r.left+b.r.right)/2,cy=(b.r.top+b.r.bottom)/2;if(cx<q.left||cx>q.right||cy<q.top||cy>q.bottom)return false;}}return true;};
 const B=boxes.filter(clipOK);const hits=[];
 B.sort((a,b)=>a.r.top-b.r.top);
 for(let i=0;i<B.length&&hits.length<15;i++)for(let j=i+1;j<B.length;j++){const a=B[i].r,b=B[j].r;if(b.top>=a.bottom-1)break;
  const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
  if(ox>3&&oy>4&&B[i].el!==B[j].el&&!B[i].el.contains(B[j].el)&&!B[j].el.contains(B[i].el)){const cx=(Math.max(a.left,b.left)+Math.min(a.right,b.right))/2,cy=(Math.max(a.top,b.top)+Math.min(a.bottom,b.bottom))/2;const top=document.elementFromPoint(cx,cy);const own=x=>top&&(x===top||x.contains(top)||top.contains(x));if(!(own(B[i].el)&&own(B[j].el))&&!(own(B[i].el)||own(B[j].el)))continue;const S=e=>getComputedStyle(e);if(own(B[i].el)&&own(B[j].el)){}else{const other=own(B[i].el)?B[j].el:B[i].el;const st=S(other);if(st.position==='static'&&!other.closest('[style*=absolute]')){} else continue;}hits.push(B[i].t+' ✕ '+B[j].t+' @'+Math.round(a.left)+','+Math.round(a.top));if(hits.length>=15)break;}}
 // controls whose content spills out of a fixed height
 const spill=[...app.querySelectorAll('button,.btn,a,.pill,.chipn,label,li,td,th')].filter(e=>vis(e)&&getComputedStyle(e).overflowY==='visible'&&e.scrollHeight>e.clientHeight+4&&e.clientHeight>0).slice(0,12).map(e=>(e.textContent||'').trim().replace(/\s+/g,' ').slice(0,24)+' h'+e.clientHeight+'/'+e.scrollHeight);
 const de=document.scrollingElement;
 return {hits,spill,pageScroll:de.scrollHeight-innerHeight,xOver:de.scrollWidth-innerWidth};
};
(async()=>{
const ctx=await chromium.launchPersistentContext('C:/Users/알랑/Desktop/개발/front-office/artifacts/ui-audit-1213/profile',{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,viewport:MOB?{width:390,height:844}:{width:1366,height:768},...(MOB?{isMobile:true,hasTouch:true,deviceScaleFactor:1}:{})});
const p=ctx.pages()[0]||await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message.slice(0,120)));
await p.goto('https://fronttime.kkhkkh-20.workers.dev/?v='+Date.now());await p.waitForTimeout(5000);
if(await p.locator('.tpn-w button').count())await p.locator('.tpn-w button').last().click();await p.waitForTimeout(800);
await p.click('text=불러오기');await p.waitForTimeout(2500);await p.click('text=슬롯 1 · 진행 중');
await p.waitForFunction(()=>typeof G!=='undefined'&&G&&G.day,null,{timeout:120000});await p.waitForTimeout(5000);
await p.evaluate(()=>{UI.title=false;UI.tab='home';render();});await p.waitForTimeout(1500);
const routes=await p.evaluate(()=>{const o=[['home','home']];for(const t in SUBS)for(const [k] of SUBS[t])o.push([t+'_'+k,t+':'+k]);return o;});
const res={};
for(const [name,r] of routes){await p.keyboard.press('Escape').catch(()=>{});
 try{await p.evaluate(r=>{ r==='home'?A.tab('home'):A.go(r); },r);}catch(e){res[name]={nav:e.message.slice(0,80)};continue;}
 await p.waitForTimeout(700);let m;try{m=await p.evaluate(DET);}catch(e){m={err:e.message.slice(0,80)};}
 const subs=await p.evaluate(()=>[...document.querySelectorAll('main .itabs>button, main .seg.itabs>button, main nav.sec-row2>button')].filter(b=>b.offsetWidth&&!b.classList.contains('on')).map((b,i)=>i).slice(0,10));for(const i of subs){try{await p.evaluate(i=>{const L=[...document.querySelectorAll('main .itabs>button, main .seg.itabs>button, main nav.sec-row2>button')].filter(b=>b.offsetWidth&&!b.classList.contains('on'));L[i]&&L[i].click();},i);await p.waitForTimeout(500);const m2=await p.evaluate(DET);const nm=name+'~'+i;res[nm]=m2;if(m2.hits.length||m2.spill.length||m2.xOver>2)await p.screenshot({path:OUT+nm+'.png'});console.log(nm,m2.hits.length,m2.spill.length,m2.pageScroll,m2.xOver);}catch(e){}}
 res[name]=m;if(m.hits&&m.hits.length||m.spill&&m.spill.length||m.pageScroll>2&&!MOB||m.xOver>2)await p.screenshot({path:OUT+name+'.png'});
 console.log(name,(m.hits||[]).length,(m.spill||[]).length,m.pageScroll,m.xOver);}
fs.writeFileSync(MODE+'.json',JSON.stringify(res,null,1));await ctx.close();})();
