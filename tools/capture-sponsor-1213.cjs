'use strict';
/* sponsor-1213 screenshots: node tools/capture-sponsor-1213.cjs <index.html> <outdir> <tag>
   Shows 재정 › 스폰서 at 1366x768 and 390x844. If the build has sponsor v2, the save is moved past the first settlement
   (v2 armed, AI books rolled, November offers, a few contracts signed, one rival offer). Reports page overflow and errors. */
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const [file,out,tag]=process.argv.slice(2); if(!file||!out||!tag)throw Error('usage: <index.html> <outdir> <tag>');
(async()=>{ fs.mkdirSync(out,{recursive:true}); const server=await startHtmlServer(file); const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'}); const errors=[];
  try{ for(const [w,h] of [[1366,768],[390,844]]){ const page=await browser.newPage({viewport:{width:w,height:h}}); page.on('pageerror',e=>errors.push(e.message)); await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url); await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      const info=await page.evaluate(()=>{ DEMO.on=false; FO_RNG=FrontOfficeCore.createSeededRandom(1213); newGame(6); fdStart(); fdAdvance(false); let n=0; while(G.fd&&!G.fd.done&&n++<500)fdAdvance(true);
        if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false; G.stops=[]; G.evs=[];
        const v2=typeof sponV2Season==='function';
        if(v2){ G.last=Object.assign({},G.last||{},{y:G.year}); sponV2Season(G.year); G.day=KD(11,10); sponInit(); sponDaily(); const S=G.spon;
          /* sign the best offer of a few slots so the table shows filled and empty rows */
          for(const k of ['chest','sleeve','fence','p_beer','p_bank','cast','cap'])if(sponOpen(k)){ const o=sponOffBest(S.off.filter(x=>x.slot===k&&!x.clash)); if(o)sponAccept(o.id); }
          const pb=S.c.p_beer; if(pb&&!S.off.some(o=>o.clash)){ const x={id:S.nid++,slot:'cheer',co:'',ind:'',amt:0,yrs:1,ps:0,champ:0,img:false,style:null,day:G.day,exp:G.day+21,cnt:0,renew:false};
            if(withRng(7,()=>sponV2Fill(x,G.user,{S,y:sponSeason(),rival:{ind:'beer',co:pb.co,slot:'p_beer'}})))S.off.push(x); }
          G.day=KD(11,12); }
        G.mail=[]; G.stops=[]; A.go('club:spon'); return {v2,keys:typeof sponKeys==='function'?sponKeys().length:6,off:(G.spon.off||[]).length}; });
      await page.waitForTimeout(400);
      const m=await page.evaluate(()=>({x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight,rows:document.querySelectorAll('main .spt tbody tr').length}));
      await page.screenshot({path:path.join(out,`${tag}-${w}.png`)});
      if(info.v2){ await page.evaluate(()=>{ UI.sponG='part'; render(); }); await page.waitForTimeout(200); await page.screenshot({path:path.join(out,`${tag}-${w}-partner.png`)});
        await page.evaluate(()=>{ UI.sponG=null; render(); const b=document.querySelector('main .spt [data-a="person"]'); if(b)b.click(); }); await page.waitForTimeout(300); await page.screenshot({path:path.join(out,`${tag}-${w}-company.png`)}); }
      console.log(tag,w,JSON.stringify(info),JSON.stringify(m)); await page.close(); }
  } finally { await browser.close(); await server.close(); }
  if(errors.length){ console.log('page errors:',errors.slice(0,5)); process.exitCode=1; } })();
