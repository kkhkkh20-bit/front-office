// Real split-site first click, including the handoff from the lightweight menu.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs');
(async()=>{
  const server=await startSiteServer(process.env.ROSTER_SITE||path.resolve(__dirname,'../site'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  try{
    for(const [width,height] of [[1366,768],[390,844]]){
      const p=await browser.newPage({viewport:{width,height}});
      const errors=[];let hits=0;
      p.on('pageerror',err=>errors.push(err.message));
      await p.route('https://**/*',r=>r.abort());
      await p.route('**/api/**',r=>{
        if(new URL(r.request().url()).pathname==='/api/v1/rosters'){
          hits++;
          const items=['2027 신인 드래프트 로스터','전 구단 이적 반영','개막전 선수단 정리','신인 선수와 코치진 업데이트','2026 시즌 개막판'].map((title,i)=>({
            title,id:'r'+String(i).padStart(12,'0'),author:['하늘구장','야구단장','구름','여울','분석팀'][i],season:i<4?2027:2026,
            comments:i%3,downloads:9+i*12,created:Date.UTC(2026,11,16-i)
          }));
          return r.fulfill({json:{ok:true,items,more:false}});
        }
        return r.abort();
      });
      const shot=async name=>{
        if(process.env.SHOT)await p.screenshot({path:path.join(process.env.SHOT,name+'-'+width+'.png')});
        const d=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
        assert.ok(d[0]<=width+1&&(width<=1000||d[1]<=height+1),name+' '+d);
      };
      await p.goto(server.url);
      const ok=p.locator('.tpn-ok').first();
      if(await ok.isVisible())await ok.click();
      const entry=p.locator('#site-title [data-a=rsMain]');
      await entry.waitFor(); await shot('title');assert.equal(hits,0);
      await entry.click();
      await p.locator('#app .hb-pin').waitFor();
      await p.waitForFunction(()=>Array.isArray(UI.hub?.items));
      assert.ok(hits>0);await shot('board');
      assert.equal(await p.locator('.rbp-row').count(),5);
      assert.equal(await p.locator('[data-rs-file],[data-rs-edit-file],.rbp-row .btn').count(),0);
      const order=await p.evaluate(()=>['.rbp-filter','.rbp-row','.rbp-bottom'].map(k=>document.querySelector(k).getBoundingClientRect().top));
      assert.ok(order[0]<order[1]&&order[1]<order[2]);
      const btn=a=>p.locator('#app [data-a='+a+']').first();
      await btn('rsOptions').click();
      await p.selectOption('[data-rs-pref=sdiff]','hard');
      assert.equal(await p.evaluate(()=>UI.diff),'hard');
      for(const tab of ['lib','make','hub']){
        await p.click('[data-a=rsTab][data-v='+tab+']');
        assert.equal(await p.evaluate(()=>UI.rs.tab),tab);
        await shot(tab);
      }
      await p.click('.rs-home .tsback');
      await p.locator('#app .fb-menu [data-a=rsMain]').waitFor();
      await p.evaluate(()=>localStorage.setItem('danjang-meta',JSON.stringify({active:1,slots:{1:{name:'가상 구단',idb:true}}})));
      await p.reload();
      if(await ok.isVisible())await ok.click();
      await p.locator('#site-title [data-a=tsCont]').waitFor();
      await entry.waitFor();await shot('continue');
      assert.deepEqual(errors,[]); await p.close();console.log('PASS main roster',width);
    }
  }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
