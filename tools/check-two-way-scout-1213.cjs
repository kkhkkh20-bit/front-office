/* The alternate role is a real player-card route. Exercise it with and without an observation. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const width of [1366,390]){
      const height=width===390?844:768;
      const page=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      page.setDefaultTimeout(12000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length);
      const ids=await page.evaluate(()=>{
        DEMO.on=false;
        withRng(1213,()=>{buildWorld({lite:true});claimTeam(6);});
        G.tut={done:true,step:99};G.medSet=true;G.aiTruth=1;
        G.scouts=[];UI.title=false;UI.patchClosed=true;
        const own=playersOf(G.user).find(p=>p.isP&&!p.foreign), rival=playersOf(0).find(p=>p.isP&&!p.foreign);
        const am=G.draftClass.map(id=>G.players[id]).find(p=>p?.prospect&&!p.isP&&p.pos!=='C'&&!p.foreign);
        if(!own||!rival||!am)throw Error('missing two-way fixture');
        for(const p of [rival,own,am]){
          p.tw={m:p.prospect?'am':'two',r:p.isP?{con:64,pow:66,eye:55,spd:57,def:46,vit:58}:{stf:60,ctl:66,sta:58},
            pot:79,potB:55,pos:p.isP?'RF':null,hist:[],y0:G.year};
          twReg(p);
        }
        rival.hist=[];delete rival.scProHold;delete rival.proScoutPast;
        A.go('squad');
        return {own:own.id,rival:rival.id,am:am.id};
      });
      const show=async(id,side)=>{
        const info=await page.evaluate(id=>{
          closeSheets();UI.twSide=null;A.player(String(id));A.ptab('abil');
          const p=G.players[id],f=twFlat(p),report=scoutReport(f),shown=scoutShow(f,report);
          return {id,seen:shown.cur?.mid??null,pot:report.reveal?String(dv(f.pot)):potTierP(report,f)?.s||'?',
            tools:shown.tools.map(t=>String(t.mid)),ownCur:dvo(f),exact:!!report.exact};
        },id);
        await page.locator('#sheet .tw-bar [data-v="'+id+':'+side+'"]').first().click();
        const card=page.locator('#sheet .tw-card');
        await card.waitFor({state:'visible'});
        const text=await card.locator('h3').first().innerText(), tools=await card.locator('.tw-core strong').allTextContents();
        const fit=await page.evaluate(()=>[document.documentElement.scrollWidth,document.scrollingElement.scrollHeight]);
        assert(fit[0]<=width+1&&(width===390||fit[1]<=height+1),JSON.stringify(fit));
        if(process.env.SHOT_DIR){
          fs.mkdirSync(process.env.SHOT_DIR,{recursive:true});
          await page.screenshot({path:path.join(process.env.SHOT_DIR,'tw-'+width+'-'+id+'-'+(info.seen??'hidden')+'.png')});
        }
        return {...info,text,toolsShown:tools};
      };
      const hidden=await show(ids.rival,'B');
      assert.equal(hidden.seen,null,'unobserved opponent fixture');
      assert.deepEqual(hidden.toolsShown,[],hidden.text);
      assert.match(hidden.text,/평가 없음/);
      assert.equal(await page.locator('.tw-card .tw-groups,.tw-card [data-a="twSw"]').count(),0);
      const purity=await page.evaluate(id=>{
        const p=G.players[id],before=JSON.stringify(G),old=FO_RNG,oldMode=p.tw.m;
        let calls=0,canInfer;
        FO_RNG=()=>{calls++;throw Error('two-way UI used simulation RNG');};
        try{
          twAbilCard(p);twBar(p);p.tw.m='one';canInfer=twShowable(p);
        }finally{FO_RNG=old;p.tw.m=oldMode;}
        return [JSON.stringify(G)===before,calls,canInfer];
      },ids.rival);
      assert.deepEqual(purity,[true,0,false],'unobserved one-way threshold, RNG and gameplay state');
      await page.evaluate(id=>{
        G.players[id].tw.hist=[{y:G.year,t:0,lvl:'1군',g:10,pa:40,ab:36,h:11,d:2,tr:0,hr:3,bb:4,hbp:0,so:9,r:6,rbi:8,sb:1,cs:0,e:0,sf:0}];
      },ids.rival);
      const seen=await show(ids.rival,'B');
      assert.ok(seen.seen!=null&&seen.exact&&seen.tools.length===6,'public pro fixture');
      assert.deepEqual(seen.toolsShown,seen.tools,seen.text);
      assert.ok(seen.text.includes('종합 '+seen.seen)&&seen.text.endsWith(' '+seen.pot),seen.text);
      const am=await show(ids.am,'P');
      assert.ok(am.seen!=null&&!am.exact&&am.pot==='?'&&am.tools.length===3,'unobserved amateur fixture');
      assert.deepEqual(am.toolsShown,am.tools,am.text);
      assert.ok(am.text.includes('종합(추정) '+am.seen)&&am.text.endsWith(' ?'),am.text);
      const history=await page.evaluate(id=>{
        const p=G.players[id],old=JSON.stringify(G);
        const copy={...p,proScoutPast:{[G.user]:{d:G.day,r:scoutReport(p)}}};
        const held={...p,scProHold:{[G.user]:scoutReport(p)}};
        const card=q=>new DOMParser().parseFromString(twAbilCard(q),'text/html');
        return [!!scoutReport(twFlat(copy)).historical,card(copy).querySelectorAll('.tw-core strong').length,card(held).querySelectorAll('.tw-core strong').length,old===JSON.stringify(G)];
      },ids.rival);
      assert.deepEqual(history,[true,0,0,true],'a frozen primary report cannot evaluate the other role');
      const own=await show(ids.own,'B');
      assert.equal(own.toolsShown.length,6);
      assert.ok(own.text.includes('종합 '+own.ownCur),own.text);
      const partial=await page.evaluate(id=>{
        const p=G.players[id],q={...p,tw:{...p.tw,r:{...p.tw.r}}};delete q.tw.r.def;
        const text=twAbilCard(q);
        return text.includes('평가 없음')&&!text.includes('NaN')&&!text.includes('tw-core');
      },ids.own);
      assert(partial,'a partial alternate role in an old save never breaks the card');
      const editor=await page.evaluate(id=>{
        const p=G.players[id];
        if(!edrRevealSet(true).ok)throw Error('could not enable editor on normal difficulty');
        const html=twAbilCard(p),ok=html.includes('잠재력 '+dv(p.tw.pot));
        G.cfg.hard=true;
        return [ok,!edrRevealOn(),!twAbilCard(p).includes('잠재력 '+dv(p.tw.pot))];
      },ids.am);
      assert.deepEqual(editor,[true,true,true],'only explicit editor reveal on an allowed difficulty shows hidden potential');
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(width+'×'+height+' PASS alternate role, hidden/public pro, prospect, own, RNG and layout');
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
