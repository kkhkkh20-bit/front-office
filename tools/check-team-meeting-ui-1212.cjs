/* Exercise the inbox, the three archived briefs and optional staff decisions at both game widths. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const root=path.resolve(__dirname,'..');
  const server=await startHtmlServer(path.join(root,'index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844]]){
      const context=await browser.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
      const page=await context.newPage(), errors=[];
      page.setDefaultTimeout(90000);
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url);
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      page.setDefaultTimeout(8000);
      const fixture=await page.evaluate(()=>{
        FO_RNG=seededRand('meetings-1212-browser');
        DEMO.on=false; newGame(1); fdStart(); fdAdvance(false);
        while(G.fd&&!G.fd.done)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3); G.tut={done:true,step:99}; G.medSet=true; UI.title=false;
        const y=G.year, tid=G.user, O={};
        for(const t of G.teams){
          const bats=playersOf(t.id).filter(p=>!p.isP&&!p.foreign&&!p.prospect);
          const pitch=playersOf(t.id).find(p=>p.isP&&!p.foreign&&!p.prospect);
          G.sea.rec[t.id]={w:65+(t.id%8)*3,l:78-(t.id%8)*3,t:1};
          for(const [i,p] of bats.slice(0,8).entries()){
            const better=(i+t.id)%3===0;
            p.hist.push({...ZB,y:y-1,t:t.id,lvl:'1군',g:105,pa:400,ab:350,h:105,r:51,bb:41,hr:12,pos:p.pos});
            p.hist.push({...ZB,y,t:t.id,lvl:'1군',g:109,pa:426,ab:375,h:better?125:91,r:better?68:42,bb:42,hr:better?17:8,pos:p.pos,pp:{[p.pos]:850}});
          }
          if(pitch)pitch.hist.push({...ZP,y,t:t.id,lvl:'1군',g:23,gs:22,bf:475,outs:345,er:37+t.id,bb:40,so:114});
          const young=bats.filter(p=>p.age<=24).slice(0,4);
          for(const p of young)p.hist.push({...ZB,y,t:t.id,lvl:'퓨처스',g:18,pa:66,ab:56,h:20,r:9,bb:10,hr:3});
        }
        teamMeetingProjection();
        G.day=G.cal.end+1;
        const injured=playersOf(tid).filter(p=>!p.foreign&&!p.prospect).slice(0,2);
        injured.forEach((p,i)=>{p.injHist=[{d:G.cal.open+30,days:16+i*8,bk:G.cal.open+46+i*8}];p.injOut=0;});
        updateLg(y); teamMeetingReview(y,standingsNow());
        O.review={day:G.day,...teamMeetingFind('review',y)};
        G.day=dnum(y,11,1);
        const pool=G.teams.flatMap(t=>playersOf(t.id).filter(p=>!p.foreign&&!p.prospect).slice(0,t.id===tid?2:1));
        for(const [i,p] of pool.entries()){
          p.faFrom=p.team; p.faGrade='C'; p.faPrevSal=p.sal; p.team=null;
          p.ask={annual:250+i*65,years:i%2+2};
        }
        G.fa={y0:y,pool:pool.map(p=>p.id),closed:false,open:false,openDay:G.day+5,offers:{},outN:{}};
        faMktFix(y); teamMeetingMarket('fa',y);
        O.fa={day:G.day,...teamMeetingFind('fa',y)};
        G.day=G.cal.draft-14; G.fa.closed=true;
        const region=draftBoardPool()[0].region;
        G.scouts.push({id:'ui-mt-a',name:'심해준',role:'am',region,skill:85},{id:'ui-mt-b',name:'유보라',role:'am',region,skill:61});
        teamMeetingDaily(G.day);
        O.draft={day:G.day,...teamMeetingFind('draft',y)};
        G.stops=[]; save();
        return Object.fromEntries(Object.entries(O).map(([k,m])=>[k,{id:m.id,day:m.day,mid:G.teamMinutes.find(x=>x.acts[0].v===m.id).id}]));
      });
      const states={
        review:['정규시즌 성적','리그','부상','다음 시즌 보강 우선순위'],
        fa:['내부 FA 잔류 의견','외부 FA 추천','회의 견적'],
        draft:['포지션 수요','추천 후보 5명','점']
      };
      for(const k of Object.keys(states)){
        const f=fixture[k];
        await page.evaluate(({day,mid,k})=>{
          G.day=day; if(k==='fa')G.fa.closed=false;
          A.go('inbox'); UI.mf='minutes'; render(); A.mailJump(mid); render();
        },{...f,k});
        const mail=page.locator(`[data-a="mailAct"][data-v="${f.mid}:0"]`).first();
        await mail.waitFor();
        await page.evaluate(mid=>A.mailAct(mid+':0'),f.mid);
        assert.equal(await page.evaluate(()=>UI.meet?.k),'team',`inbox action ${width} ${k}`);
        const view=page.locator('.team-meeting');
        await view.waitFor();
        const body=await view.innerText();
        for(const x of states[k])assert.ok(body.includes(x),`${width} ${k} missing ${x}`);
        if(k==='review')assert.match(body,/WAR [1-9]\d*\./);
        const size=await page.evaluate(()=>{const d=document.documentElement;return [d.scrollWidth,d.clientWidth,d.scrollHeight,d.clientHeight];});
        assert.ok(size[0]<=size[1]+1,`${width} ${k} horizontal overflow ${size}`);
        if(width===1366)assert.ok(size[2]<=size[3]+1,`Desktop page scroll ${k} ${size}`);
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.screenshot({path:path.join(process.env.SHOT,`meeting-${k}-${width}.png`)});
        }
        if(k!=='review'){
          const choice=view.locator('.mt-o').first();
          const value=await choice.getAttribute('data-v');
          await page.evaluate(key=>A.teamMeetingPick(key),value);
          assert.equal(await page.evaluate(id=>G.teamMeetings[id].choice,f.id),value,'decision persisted');
        }
        await page.evaluate(()=>A.meetClose());
      }
      const archived=fixture.draft;
      await page.evaluate(({mid,day})=>{
        G.day=day+15;
        G.mail=G.mail.filter(m=>m.id!==mid);
        A.go('inbox'); A.mf('minutes'); A.mailJump(mid);
      },archived);
      const stored=page.locator(`[data-a="mailAct"][data-v="${archived.mid}:0"]`).first();
      await stored.waitFor();
      await page.evaluate(mid=>A.mailAct(mid+':0'),archived.mid);
      const closed=page.locator('.team-meeting');
      assert.match(await closed.innerText(),/추천 후보 5명/);
      assert.equal(await closed.locator('[data-a="teamMeetingPick"]').count(),0);
      assert.deepEqual(errors,[]);
      console.log(`PASS team minutes ${width}×${height}`);
      await context.close();
    }
  }finally{if(browser)await browser.close(); await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
