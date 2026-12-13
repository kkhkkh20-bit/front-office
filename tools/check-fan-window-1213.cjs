/* Check the real league tabs and the full-period fan breakdown across a change of club. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const out=process.env.FAN_WINDOW_OUT;
if(out)fs.mkdirSync(out,{recursive:true});

function inspect(){
  const page=document.scrollingElement,card=document.querySelector('#app .fan-league');
  const bar=document.querySelector('#app nav.sec-row2'),on=bar?.querySelector('button.on');
  let tab=true;
  if(bar?.clientWidth){
    const r=bar.getBoundingClientRect(),b=on?.getBoundingClientRect();
    tab=!!b&&b.left>=r.left-1&&b.right<=r.right+1&&on.textContent.includes('관중');
  }
  const buttons=[...card.querySelectorAll('button[data-a="fanLeague"]')];
  const clipped=buttons.filter(el=>{
    const range=document.createRange();range.selectNodeContents(el);
    const text=range.getBoundingClientRect(),b=el.getBoundingClientRect(),s=el.parentElement.getBoundingClientRect();
    return text.top<b.top-1||text.bottom>b.bottom+1||text.left<Math.max(b.left,s.left)-1||text.right>Math.min(b.right,s.right)+1;
  }).map(el=>el.textContent);
  const why=card.querySelector('.fan30-why'),sum=why?.querySelector('b')?.textContent;
  return {tab,secondary:!!bar?.clientWidth,clipped,buttons:buttons.length,dx:page.scrollWidth-innerWidth,dy:page.scrollHeight-innerHeight,
    delta:card.querySelector('.fan30 .fan-own')?.cells[3]?.textContent,total:sum,sub:why?.rows[why.rows.length-1]?.cells[1]?.textContent};
}

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--disable-webgl']});
    for(const width of [390,320,1366]){
      const mobile=width<700,errors=[];
      const page=await browser.newPage({viewport:{width,height:mobile?844:768},isMobile:mobile,hasTouch:mobile});
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      await page.evaluate(()=>{
        DEMO.on=false;withRng(112724,()=>{buildWorld({lite:true});claimTeam(6);});
        G.tut={done:true,step:99};G.medSet=true;UI.title=false;UI.trimHidden=true;closeSheets();
        const days=Array.from({length:32},(_,i)=>G.cal.open+i),other=G.teams.find(t=>t.id!==G.user).id;
        G.day=days.at(-1);
        const v=Object.fromEntries(G.teams.map(t=>[t.id,days.map((d,i)=>100000+i*(t.id===G.user?100:15-t.id*2))]));
        G.fan30={y:G.year,d:days,g:500,v,u:days.map((d,i)=>[i<2?other:G.user,1000,1000+i,1000,1000,150+i*3])};
        A.go('league:fanrank');
      });
      for(const step of ['overview','hired','full','gap']){
        if(step==='hired'){
          const control=page.locator('#app .fan-league [data-a="fanLeague"][data-v="fan30"]');
          if(mobile)await control.tap();else await control.click();
        }
        if(step==='full'||step==='gap')await page.evaluate(s=>{
          if(s==='full')G.fan30.u[1][0]=G.user;else G.fan30.u[10]=null;
          render();
        },step);
        // Allow the horizontal strip to settle, including smooth scrolling on touch screens.
        await page.waitForTimeout(550);
        const v=await page.evaluate(inspect);
        if(out)await page.screenshot({path:path.join(out,width+'-'+step+'.png')});
        const why=width+' '+step+' '+JSON.stringify(v);
        assert.ok(v.tab&&(!mobile||v.secondary),why);
        assert.ok(v.buttons>=3&&!v.clipped.length,why);
        assert.ok(v.dx<=1&&(mobile||v.dy<=1),why);
        if(step!=='overview')assert.equal(v.delta,'+3,000',why);
        if(step==='full'){
          assert.equal(v.total,'+3,000명',why);assert.ok(v.sub.startsWith('+90명'),why);
        }else assert.equal(v.total,undefined,why);
      }
      await page.close();assert.deepEqual(errors,[]);
      console.log('PASS',width,'league subtab, labels, complete and interrupted club history');
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
