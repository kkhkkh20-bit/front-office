/* Desktop and mobile school office exercise. SHOT saves each view. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const {startSiteServer}=require('./lib/site-server.cjs'),{openSiteGame}=require('./lib/open-site-game.cjs');
(async()=>{
  const root=path.join(__dirname,'..'),site=process.env.SITE_DIR;
  let server,browser;
  try{
    server=site?await startSiteServer(path.resolve(site)):await startHtmlServer(path.join(root,'index.html'));
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[1366,768],[390,844],[320,700]]){
      if(process.env.WIDTH&&width!==+process.env.WIDTH)continue;
      const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700});
      const page=await context.newPage(),failures=[];
      page.setDefaultTimeout(35000);
      if(process.env.UI_NAV_MS)page.setDefaultNavigationTimeout(Number(process.env.UI_NAV_MS));
      page.on('pageerror',e=>{failures.push(e.stack);console.error('PAGE',e.stack);});
      page.on('console',m=>{if(m.type()==='error'&&!/net::ERR|Failed to load resource/.test(m.text())){failures.push(m.text());console.error(m.text());}});
      await page.route('https://**/*',r=>r.abort());
      if(site)await openSiteGame(page,server.url);
      else{
        await page.goto(server.url);
        await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
      }
      const shot=async name=>{
        const m=await page.evaluate(()=>({w:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight,
          // Help icons extend their hit area with a pseudo-element. Only report actual text clipping.
          clipped:[...document.querySelectorAll('.hso button:not(.hi-i),.hso h2,.hso b,.hso-note,.hso small')].filter(e=>{
            if(!e.clientWidth||!['clip','hidden'].includes(getComputedStyle(e).overflowX))return false;
            const limit=e.getBoundingClientRect(), range=document.createRange();
            for(const child of e.childNodes){
              if(child.nodeType!==Node.TEXT_NODE||!child.textContent.trim())continue;
              range.selectNodeContents(child);
              if([...range.getClientRects()].some(r=>r.left<limit.left-2||r.right>limit.right+2))return true;
            }
            return false;
          }).map(e=>e.innerText).slice(0,5)}));
        if(process.env.SHOT){
          fs.mkdirSync(process.env.SHOT,{recursive:true});
          await page.evaluate(()=>{const t=document.getElementById('toast');if(t)t.style.display='none';});
          await page.screenshot({path:path.join(process.env.SHOT,`${name}-${width}.png`)});
        }
        assert.ok(m.w<=m.cw+1,`${width} ${name} overflow ${m.w} > ${m.cw}`);
        if(width>=1000)assert.ok(m.h<=m.ch+1,`${width} ${name} document scroll ${m.h} > ${m.ch}`);
        assert.deepEqual(failures,[],name);
        assert.deepEqual(m.clipped,[],`${width} ${name} clipped labels: ${m.clipped.join(' / ')}`);
        console.log(width,name,'OK');
      };
      const click=async sel=>{
        // Let the app's protection against accidental double taps expire.
        await page.waitForFunction(()=>!UI._clk||performance.now()-UI._clk.t>=405);
        const e=page.locator(sel+':visible').first();
        if(width<700)await e.tap();else await e.click();
      };
      const openMail=async (a,v)=>{
        const id=await page.evaluate(({a,v})=>{
          const match=b=>b.a===a&&b.v===v;
          const m=G.mail.find(x=>x.acts?.some(match));
          if(!m)throw Error('missing inbox link '+a+' '+v);
          A.go('inbox');A.mailJump(m.id);
          return m.id+':'+m.acts.findIndex(match);
        },{a,v});
        await click('button[data-a="mailAct"][data-v="'+id+'"]');
      };
      const tab=async k=>click(`.hso-bar [data-a="hsoGo"][data-v="${k}"]`);
      const ask=async (k,id)=>click(`[data-a="hsoAsk"][data-v="${k}"]${id?'[data-id="'+id+'"]':''}:not(:disabled)`);
      const confirm=async()=>click('[data-a="hsoConfirm"]');
      await page.evaluate(()=>{
        FO_RNG=seededRand('hs-office-1215');DEMO.on=false;
        newGame(6);fdStart();fdAdvance(false);let guard=0;while(G.fd&&!G.fd.done&&guard++<500)fdAdvance(true);
        hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;UI.title=false;
        schList();if(!G.amU?.yr)amBoot(G.year);
        amFillOpen(G.year-2);
        G.day=dnum(G.year,3,1);G.amL=amNewSeason(G.year,true);amCollegeOpen(G.year);
      });
      // A GM receives recommendations only in the club's own inbox. Work
      // on a copy so this year's office decisions can start on March 1.
      const rec=await page.evaluate(()=>{
        window.__office=G;
        G=JSON.parse(JSON.stringify(G));worldReset();uiSaveSync();
        const y=G.year, tid=G.user;
        const s=Object.values(G.schools).find(s=>amHomeClub(s)?.id===tid);
        if(!s)throw Error('no partner school');
        const sc={id:93200,name:'추천담당',role:'am',region:areaDef(s.area).reg,skill:4};
        G.scouts=[sc];
        G.day=dnum(y,3,15);
        hsoStart(G.day);
        window.__recordFor=s=>{
          const T=amRosters(G.year)[s.n];
          for(const u of T.B.concat(T.P)){
            const b=u.isP?{outs:18,bf:21,r:1,bb:1,so:8}:{pa:4,ab:3,h:2,d:1,bb:1,sb:1};
            if(u.kind==='f')amFillAdd(G.amL,u,b);else amAdd(u,G.year,b,u.isP);
          }
          return hsrPeople(s).filter(p=>!p.why);
        };
        const p=window.__recordFor(s)[0];
        const w=hsrSubmit(s,p.id,tid,'letter',p.strengths[0].k,sc.id);if(w)throw Error(w);
        const r=hsrRows(s)[0];hsrDay(dobj(G.day));
        return {name:r.n,school:s.n};
      });
      await openMail('amDesk','refs');
      await page.locator('.hsr-inbox').waitFor();
      await shot('pro-inbox');
      const received=await page.locator('.hsr-inbox').innerText();
      assert.ok(received.includes(rec.name)&&received.includes(rec.school));
      const split=await page.evaluate(()=>{
        const members=[{pos:'C',injOut:8},{pos:'C',ys:true},{pos:'C',ys:true,mil:{from:G.day,until:G.day+100}},
          {pos:'C',mil:{from:G.day-200,until:G.day}},{pos:'C',foreign:1},{pos:'C',prospect:true},
          {pos:'C',joinY:G.year+1},{pos:'C',retired:true},{pos:'SS'}, {isP:true,pos:'SP'},{isP:true,pos:'RP',ys:true}];
        const r=hsrInbox().find(r=>r.state==='sent');
        const expected=domPayOf(ME()).filter(p=>!p.ys&&!p.retired&&!p.prospect&&(r.isP?p.isP:!p.isP&&p.pos===r.pos)).length;
        return {expected,c:hsrPositionCounts({pos:'C'},members),p:hsrPositionCounts({isP:true},members),unknown:hsrPositionCounts({},members)};
      });
      assert.deepEqual(split.c,{label:'포수',regular:2,development:1,service:1});
      assert.deepEqual(split.p,{label:'투수',regular:1,development:1,service:0});
      assert.equal(split.unknown,null);
      assert.ok((await page.locator('.hsr-letter .hsr-count').first().innerText()).includes('정식 '+split.expected+'명'));
      await click('[data-a="hsrReply"][data-v="pass"]');await click('[data-a="hsrCancel"]');
      assert.equal(await page.evaluate(()=>hsrInbox()[0].state),'sent');
      await click('[data-a="hsrReply"][data-v="watch"]');await click('[data-a="hsrConfirm"]');
      assert.equal(await page.evaluate(()=>hsrInbox()[0].state),'watch');
      await shot('pro-priority');
      await click('.aml-bar [data-a="amDesk"][data-v="cycle"]');
      await shot('pipeline');
      assert.ok((await page.locator('[data-am-desk="cycle"]').innerText()).includes('신인 드래프트 후보'));
      const demand=page.locator('.aml-demand'), range=page.locator('.aml-capacity');
      assert.match(await range.innerText(),/102곳[\s\S]*102곳[\s\S]*92곳/);
      assert.match(await page.locator('.aml-positions').innerText(),/투수 \d+명 · 포수 \d+명 · 내야수 \d+명 · 외야수 \d+명/);
      await page.selectOption('select[data-a="amTrendArea"]','서울');
      assert.match(await range.innerText(),/21곳[\s\S]*21곳[\s\S]*19곳/);
      await click('.aml-demand summary');
      assert.ok((await demand.innerText()).includes('감소율의 30%'));
      await shot('demand');
      await page.selectOption('select[data-a="amTrendArea"]','');
      const sample=await page.evaluate(()=>{
        const y=G.year;
        G.day=dnum(y,9,20);
        const cls=G.draftClass, people=cls.map(id=>G.players[id]);
        const u=people.find(p=>p.college&&colProg(p.school)), h=people.find(p=>!p.college&&G.schools[p.school]);
        people.find(p=>p!==u&&p.college&&colProg(p.school)).hs4Campus=1;
        for(const p of Object.values(G.players))if(p.draft?.y===y)delete p.draft;
        const picks=G.teams.flatMap(t=>Array.from({length:11},()=>({tid:t.id,pid:-1})));
        [u,h].forEach((p,i)=>{
          p.team=G.user;p.prospect=false;p.draft={y,tid:G.user,bonus:i?35:102};
          picks[i]={pid:p.id,tid:G.user};
        });
        G.draft={y,done:true,cls,picks};G.schLsY=null;
        schDraftLs();amRecordPool(y);
        const r=amCurrentPool();
        // The chart uses observed seasons. Exercise both an old sparse save
        // and sixty years from the annual samples kept with new draft records.
        G.amFill=y-60;
        G.amLife={hist:[{y,off:[],safe:[],open:[],total:102}],sleep:{},moves:[]};
        for(const x of G.amNew)if(x.f)x.y=G.amFill;
        G.pop=popDefault();
        for(const [city,c] of Object.entries(G.pop.c)){
          c.h=Array.from({length:11},(_,i)=>[y-11+i,Math.round(c.pop*(.93+.007*i)*10)/10,c.fan]);
          (G.pop.dec[y-61]||(G.pop.dec[y-61]={}))[city]=c.pop*.70;
        }
        const old=amTrendSeries(amRegions(),'');
        if(old.length!==12||old[0].y!==y-60)throw Error('sparse historical years '+old.length);
        G.amPools=Array.from({length:61},(_,i)=>({...r,y:y-i,pop:r.pop.map(x=>Math.round(x*(1-i*.005)))}));
        // The year with the fewest names need not have the fewest per turn.
        Object.assign(G.amPools[3],{total:1200,varsity:275,slots:220,picked:220,teams:20});
        Object.assign(G.amPools[5],{total:180,varsity:165,slots:110,picked:110});
        delete G.amPools[7].varsity;
        const state=JSON.stringify(G);render();
        if(JSON.stringify(G)!==state)throw Error('reading the pipeline mutated the save');
        const amount=v=>Math.round(mvAdj(v)*100).toLocaleString('ko-KR');
        return {name:u.school,low:y-3,v:r.varsity,un:amount(7.14),ms:amount(4.11),hs:amount(2.45)};
      });
      const panel=await page.locator('.aml-intake').innerText();
      assert.ok(panel.includes(sample.v+'명')&&panel.includes('일반 진학'));
      await click('.aml-contract summary');
      const book=await page.locator('.aml-contract').innerText();
      assert.ok([sample.un,sample.ms,sample.hs].every(s=>book.includes(s)),book);
      await page.locator('.aml-contract').evaluate(el=>el.scrollIntoView({block:'center'}));
      // Numeric columns must keep whole amounts on one line, including on a phone.
      const checkValues=async sel=>{
        const bad=await page.locator(sel+' tr .num').evaluateAll(list=>list.filter(el=>{
          const r=document.createRange();r.selectNodeContents(el);
          const lines=new Set([...r.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.top)));
          return lines.size>(el.querySelector('br')?2:1)||el.scrollWidth>el.clientWidth+1;
        }).map(el=>el.textContent.trim()).slice(0,4));
        assert.deepEqual(bad,[],sel+' numeric cells');
      };
      await checkValues('.aml-contract');
      assert.equal(await page.locator('.aml-positions span').count(),4);
      assert.ok(await page.locator('.aml-positions span').evaluateAll(list=>list.every(el=>el.getClientRects().length===1)));
      await shot('contracts');
      await click('.aml-contract summary');
      await click('.aml-drafts summary');
      assert.equal(await page.locator('.aml-drafts tbody tr').count(),60);
      const thin=await page.locator('.aml-low').innerText();
      assert.ok(thin.includes(sample.low+'년')&&thin.includes('1.25명')&&thin.includes('275명')&&thin.includes('220개'),thin);
      assert.equal(await page.locator('.aml-drafts tr.aml-sel td:first-child').innerText(),String(sample.low));
      await page.locator('.aml-drafts summary').evaluate(el=>el.scrollIntoView({block:'start'}));
      await checkValues('.aml-drafts');
      await shot('draft-history');await click('.aml-drafts summary');
      assert.equal(await page.locator('.aml-trend .aml-popline circle').count(),61);
      await click('[data-a="amTrendSpan"][data-v="recent"]');
      assert.equal(await page.locator('.aml-trend .aml-popline circle').count(),11);
      await click('[data-a="amTrendSpan"][data-v="long"]');
      await page.selectOption('select[data-a="amTrendArea"]','서울');
      assert.equal(await page.locator('.aml-trend .aml-teamline circle').count(),61);
      await page.locator('.aml-trend').evaluate(el=>el.scrollIntoView({block:'center'}));
      await shot('long-trend');
      await page.evaluate(n=>A.amPartner(n),sample.name);
      assert.match(await page.locator('.aml').innerText(),/신인 계약 용품/);
      await shot('college-gear');
      const intro=await page.evaluate(()=>{
        G=JSON.parse(JSON.stringify(window.__office));worldReset();uiSaveSync();
        const refused=resignGM();if(refused)throw Error(refused);
        const n=hsDirOpenings().find(n=>amHomeClub(G.schools[n])), e=hsDirTake(n);if(e)throw Error(e);
        const s=hsDirSchool(), region=areaDef(s.area).reg, tid=G.teams.find(t=>t.id!==G.user&&t.id!==amHomeClub(s).id).id;
        const sc={id:93400,name:'강현수',role:'am',region,skill:4};
        G.lgStaff=G.lgStaff||{};G.lgStaff[tid]={...G.lgStaff[tid],sc:[sc]};
        G.day=dnum(G.year,3,8);hsoStart(G.day);
        const choices=window.__recordFor(s);
        for(let i=0;i<9;i++,G.day++)for(const p of choices.slice(1)){
          const key=String(rngHash('hs-ref',s.n,G.year,p.id,tid,G.day));
          if(hsqU('refMeet',key)>.8||hsqU('refAsk',key)>.4||hsqU('refReply',key)>.4)continue;
          hsrRemember(s,tid,sc,G.day,'고교 주말리그');
          const before=JSON.stringify(G);
          hsrSchoolView(s);hsrSchoolView(s);
          if(JSON.stringify(G)!==before)throw Error('reading a referral mutated the save');
          A.hsoGo('ref');
          return {p:p.id,n:p.n,tid,k:p.strengths[1].k,sc:sc.name,home:amHomeClub(s).id};
        }
        throw Error('no two-consent interview case');
      });
      assert.equal(await page.locator('.aml-bar [data-a="amDesk"][data-v="refs"]').count(),0);
      const catcher=await page.evaluate(tid=>{
        const s=hsDirSchool(), p=hsrPeople(s).find(x=>x.pos==='C');
        if(!p)throw Error('missing school catcher');
        const contacts=hsrClubs(s).map(x=>x.tid);
        const n=domPayOf(tid).filter(p=>!p.retired&&!p.prospect&&dplanG(p)==='C');
        const regular=n.filter(x=>!x.ys).length, development=n.filter(x=>x.ys).length;
        const service=Object.values(G.players).filter(x=>x.team===tid&&!x.foreign&&!x.retired&&!x.prospect&&!(x.joinY>G.year)&&milServing(x)&&dplanG(x)==='C').length;
        return {id:p.id,contacts,regular,development,service};
      },intro.tid);
      await page.selectOption('select[data-a="hsrPlayer"]',String(catcher.id));
      await page.selectOption('select[data-a="hsrClub"]',String(intro.tid));
      assert.deepEqual(await page.locator('select[data-a="hsrClub"] option').evaluateAll(L=>L.map(e=>+e.value)),catcher.contacts);
      assert.ok((await page.locator('select[data-a="hsrClub"] option:checked').innerText()).includes('정식 포수 '+catcher.regular+'명'));
      const counts=page.locator('[data-office="ref"] .hsr-count').first();
      assert.ok((await counts.innerText()).includes('국내 포수 · 정식 '+catcher.regular+'명 · 육성 '+catcher.development+'명 · 군 복무 '+catcher.service+'명'));
      await counts.evaluate(e=>e.scrollIntoView({block:'center'}));
      await shot('catchers');
      await page.selectOption('select[data-a="hsrPlayer"]',String(intro.p));
      await page.selectOption('select[data-a="hsrClub"]',String(intro.tid));
      await click('[data-a="hsrSkill"][data-v="'+intro.k+'"]');
      await shot('recommend');
      assert.ok((await page.locator('[data-office="ref"]').innerText()).includes(intro.sc));
      await click('[data-a="hsoAsk"][data-v="refer"][data-y*="|letter|"]');
      await shot('letter-review');await click('[data-a="hsoCancel"]');
      assert.equal(await page.evaluate(()=>hsrRows(hsDirSchool()).length),0);
      await click('[data-a="hsoAsk"][data-v="refer"][data-y*="|field|"]');await confirm();
      await shot('recommended');
      const notice=await page.evaluate(()=>{
        const s=hsDirSchool(), r=hsrRows(s)[0];
        G.day=r.reply;hsrDay(dobj(G.day));
        if(r.state!=='watch')throw Error('review '+r.state);
        const sc=G.lgStaff[r.tid].sc[0];
        for(;G.day<r.until;G.day++)if(dobj(G.day).w===3&&!hsqOffDay(G.day)&&!G.amL.lgD?.includes(G.day))break;
        G.obsVis={[r.tid]:Object.fromEntries(obsSchoolsOf(sc.region).filter(x=>x!==s.n).map(x=>[x,G.day-1]))};
        obsVisitWeek(G.day);
        render();return [r.id,r.k,r.tid,r.state,r.ob?.sid,amHomeClub(s).id];
      });
      assert.deepEqual(notice,[intro.p,intro.k,intro.tid,'ask',93400,intro.home]);
      await openMail('hsoGo','ref');
      await page.locator('[data-office="ref"]').waitFor();
      await shot('meeting-request');
      await click('[data-a="hsrTopic"][data-v="work"]');
      await click('[data-a="hsoAsk"][data-v="meet"][data-x="work"]');await confirm();
      assert.equal(await page.evaluate(()=>hsrRows(hsDirSchool())[0].state),'book');
      await shot('meeting-booked');
      const meeting=await page.evaluate(async checkSave=>{
        const key=hsrRows(hsDirSchool())[0].key;
        if(checkSave){
          if(!saveNow())throw Error(SAVE_ERR||'failed to write slot');
          await sbSettle(curSlot());const next=load();if(!next)throw Error('failed to load meeting');
          G=next;worldReset();uiSaveSync();
        }
        const s=hsDirSchool(), r=hsrRows(s)[0];
        if(r.key!==key||r.state!=='book')throw Error('missing meeting');
        G.day=r.at;hsrDay(dobj(G.day));A.hsoGo('ref');
        return [r.state,hsrTalk(r)[1],!!G.amDesk?.find(v=>v.k==='ref')];
      },width===1366);
      assert.equal(meeting[0],'met');assert.ok(!meeting[2]);await shot('meeting-answer');
      assert.ok((await page.locator('.hsr-letter').innerText()).includes(meeting[1]));
      await page.evaluate(()=>{
        const s=hsDirSchool(), r=hsrRows(s)[0];
        s.hso.press={d:G.day,due:G.day+14,state:'open',game:'주말리그 취재',pid:r.id,name:r.n,box:r.isP?'6이닝 8탈삼진':'3타수 2안타',agree:true};
        A.hsoGo('press');
      });
      await click('[data-a="hsrPressTopic"][data-v="team"]');
      await ask('press','interview');await confirm();
      const quote=await page.evaluate(()=>{
        const s=hsDirSchool(), p=s.hso.press;G.day=p.shoot;hsoPressDaily();render();
        return [p.mode,p.topic,p.interview?.a];
      });
      assert.equal(quote[0],'interview');assert.equal(quote[1],'team');
      await shot('broadcast-interview');
      assert.ok((await page.locator('[data-office="press"]').innerText()).includes(quote[2]));
      const init=await page.evaluate(()=>{
        G=window.__office;delete window.__office;delete window.__recordFor;
        worldReset();uiSaveSync();
        const refused=resignGM();if(refused)throw Error(refused);
        const n=hsDirOpenings().find(n=>amHomeClub(G.schools[n])), e=hsDirTake(n);if(e)throw Error(e);
        A.hsdGo('fin');return {n,bud:hsDir().bud};
      });
      await shot('account');
      await click('[data-a="hsdAst"][data-v="3"]');
      await shot('count-review');
      assert.equal(await page.evaluate(()=>hsDir().ast),2);
      await click('[data-a="hsdAstCancel"]');
      assert.equal(await page.evaluate(()=>hsDir().ast),2);
      await click('.hsj-h [data-a="hsoGo"][data-v="man"]');
      await shot('students');
      // Old -> new: the standalone file embeds WebPs, the release build
      // extracts them. Verify the exact sheet URL and crop, and all three
      // decoded files, including byte identity of the split release.
      const pics=await page.evaluate(async split=>{
        const images=await Promise.all(HS_OFFICE_SHEETS.map(async src=>{
          const img=new Image();img.src=src;await img.decode();
          return {w:img.naturalWidth,h:img.naturalHeight,url:img.src,src};
        }));
        const sheets=images.map(x=>[x.w,x.h,split?x.src:x.src.startsWith('data:image/webp;base64,')]);
        const tags=[...document.querySelectorAll('.hso .hso-face')].map(e=>{
          const s=getComputedStyle(e), k=images.findIndex(x=>s.backgroundImage==='url("'+x.url+'")');
          return [k,e.clientWidth,e.clientHeight,s.backgroundPosition];
        });
        return {sheets,tags};
      },!!site);
      assert.ok(pics.sheets.length===3&&pics.sheets.every(([w,h,v])=>w>900&&h>900&&v),JSON.stringify(pics.sheets));
      assert.ok(pics.tags.length===6&&pics.tags.every(([k,w,h])=>(k===0||k===1)&&w>60&&h>60),JSON.stringify(pics.tags));
      assert.equal(new Set(pics.tags.map(([k,,,at])=>k+' '+at)).size,6,'repeated applicant portrait');
      if(site){
        const original=fs.readFileSync(path.join(root,'src/ui/assets/00x_hs_office_data.js'),'utf8');
        const bytes=[...original.matchAll(/data:image\/webp;base64,([a-z0-9+/=]+)/gi)].map(m=>Buffer.from(m[1],'base64'));
        assert.equal(bytes.length,3);
        pics.sheets.forEach(([,,src],i)=>{
          assert.match(src,/^\.\/assets\/images\/[a-f0-9]+\.webp$/);
          assert.ok(fs.readFileSync(path.join(site,src)).equals(bytes[i]),'wrong release image '+src);
        });
      }
      await ask('admit');await shot('confirm');await click('[data-a="hsoCancel"]');
      assert.equal(await page.evaluate(()=>hsDir().bud),init.bud);
      await ask('admit');await confirm();await ask('admit');await confirm();
      assert.equal(await page.evaluate(()=>hsDir().bud),Math.round((init.bud-1.2)*100)/100);
      assert.equal(await page.locator('.hso-profile').count(),2);await shot('admitted');
      await tab('coach');await shot('coaches');
      const name=await page.evaluate(()=>hsoCandidates(hsDirSchool()).find(c=>c.r==='d').id);
      await ask('hire',name);await confirm();await ask('study');await confirm();
      const crew=await page.evaluate(()=>[hsDir().ast,hsDirSchool().hso.training?.cost]);
      assert.deepEqual(crew,[3,.8]);await shot('study');
      await tab('aid');await shot('parents');
      await ask('family','meal');await confirm();
      await ask('gift','supplier');await confirm();
      await ask('gift','alumni');await confirm();
      assert.ok(await page.evaluate(()=>hsDirSchool().hso.meals>0&&!!amSupportOf(hsDirSchool())?.alumni));await shot('gifts');
      const gift=await page.evaluate(()=>{
        const s=hsDirSchool(), y=G.year;
        let id=86661111;
        while(hsqU('personalGift',id,y,s.n)>=.45)id++;
        const r={id,y,how:'포스팅',name:'후원동문',from:5,lg:'MLB',club:'검사',amt:230,yrs:2,fee:1000,pj:JSON.stringify({school:s.n})};
        G.schDonK=G.schDonK||{};schDonScan();
        const cash=team(5).cash, other=hsDir().bud;
        (G.abroad||(G.abroad=[])).unshift(r);
        schDonScan();schDonScan();
        const gifts=s.don.filter(v=>v.pid===id);
        if(gifts.length!==1||team(5).cash!==cash||Math.abs(hsDir().bud-other-gifts[0].amt)>.001)throw Error('personal alumni donation');
        G.abroad=G.abroad.filter(x=>x!==r);A.hsoGo('aid');
        return hsqWon(gifts[0].amt);
      });
      const donations=page.locator('[data-hso-gifts]');
      await donations.evaluate(el=>el.scrollIntoView({block:'center'}));
      assert.ok((await donations.innerText()).includes(gift));
      assert.match(await donations.innerText(),/원소속 구단.*후원동문.*포스팅 계약 기념 개인 기부/s);
      await shot('alumni');
      await tab('games');await shot('invite');
      await ask('league','area');await confirm();await shot('calendar');
      const dates=await page.evaluate(()=>hsoLeague(hsDir().n).days);
      assert.ok(dates.length===3&&dates[2]-dates[0]>=12);
      const league=await page.evaluate(()=>{
        const s=hsDirSchool(), l=hsoLeague(s.n);
        hsoStart(G.day);hsoMonthAll(dobj(G.day));hsqDaily(dobj(G.day));
        for(const d of l.days){G.day=d;hsoCalendar(dobj(d));}
        render();return {g:l.games.length,off:l.games.filter(x=>x.off).length,done:s.hso.training?.done,official:G.amL.tot.hs.g};
      });
      assert.deepEqual(league,{g:6,off:0,done:1,official:0});
      await click('.hso-game summary');await shot('played');
      const press=await page.evaluate(()=>{
        const s=hsDirSchool();
        for(;G.day<dnum(G.year,8,31);G.day++){
          amPlayDay(G.amL,G.day);hsoCalendar(dobj(G.day));
          if(s.hso.press?.state==='open'&&!hsoPressWhy(s,'team'))break;
        }
        render();return s.hso.press;
      });
      assert.equal(press?.state,'open');
      await tab('press');await shot('press');
      await ask('press','team');await confirm();
      const air=await page.evaluate(()=>{
        const s=hsDirSchool(), p=s.hso.press;
        G.day=p.shoot;hsoCalendar(dobj(G.day));render();return {d:p.shoot,news:G.amDesk[0],n:p.name,good:amSupportOf(s).film};
      });
      assert.equal(air.d,air.good);assert.ok(!air.news.body.includes(air.n));await shot('aired');
      await click('.hso [data-a="amDesk"][data-v="desk"]');await shot('paper');
      await click('.aml-bar [data-a="amDesk"][data-v="plans"]');
      await shot('plans');
      assert.match(await page.locator('[data-hso-plans]').innerText(),/면담/);
      const area=await page.evaluate(()=>AREA.find(a=>a.k!==hsDirSchool().area&&a.hs.length>5).k);
      await page.selectOption('[data-hso-plans] select[data-a="amArea"]',area);
      assert.ok(await page.locator('[data-hso-plans] .hso-school').count()>5);
      await click('.hso-school [data-a="amPartner"]');
      assert.equal(await page.evaluate(()=>UI.amArea),area);await shot('linked-school');
      await page.evaluate(()=>{A.hsdGo('sq');});
      await shot('squad');
      assert.ok(await page.locator('.hso-fill tbody tr').count()>5);
      assert.ok(await page.locator('.hso-fill td:nth-child(3) .hsq-v').first().isVisible());
      // Guarantee that the test covers both dates, using the real offer and decision handlers.
      const us=await page.evaluate(()=>{
        G.day=KD(7,10);
        const p=usHsPool().find(x=>!x.college&&!x.hs4School&&!x.ovsRet);
        if(!p)throw Error('expected high school prospect');
        const old=US_HS.p;
        p.school=hsDir().n; p.pot=99;
        try{US_HS.p=1;hsUsDaily();}finally{US_HS.p=old;}
        A.hsoGo('press');return G.hsoUS.find(x=>x.id===p.id);
      });
      assert.ok(us?.bonus>0);
      assert.ok((await page.locator('[data-hso-us]').innerText()).includes(us.club));
      await shot('offer');
      await page.evaluate(()=>{G.day=KD(8,20);hsUsDaily();A.amDesk('path');});
      assert.ok(await page.evaluate(()=>G.hsoUS.every(x=>x.state!=='offer')));
      assert.ok((await page.locator('[data-hso-us]').innerText()).includes(us.club));
      assert.match(await page.locator('[data-hso-us]').innerText(),/고교 직행에는 포스팅비가 없습니다/);
      await shot('decision');
      await page.evaluate(()=>{G.day=dnum(G.year,9,3);A.hsdGo('office');});
      await tab('lesson');await shot('lesson');
      const lesson=await page.evaluate(()=>{
        const s=hsDirSchool(), el=document.querySelector('.hso [data-am-home]');
        const tid=amHomeClub(s)?.id;
        if(!el||el.dataset.amHome!==String(tid)||amAskWhy(s.n,'mentor',tid))throw Error('missing home lesson');
        return {tid,cash:team(tid).cash};
      });
      assert.ok(lesson.tid!=null);
      assert.equal(await page.locator('[data-a="hsoTid"]').count(),0);
      const option=await page.locator('select[data-a="hsoStudent"] option').last().getAttribute('value');
      await page.selectOption('[data-a="hsoStudent"]',option);
      await ask('lesson');await confirm();await shot('lesson-result');
      const after=await page.evaluate(t=>({m:amSupportOf(hsDirSchool()).mentor,c:team(t).cash}),lesson.tid);
      assert.equal(after.c,lesson.cash-(after.m?5:0));
      if(after.m)assert.equal(String(after.m.lesson.id),option);
      if(width===1366){
        const check=await page.evaluate(async()=>{
          const data=()=>JSON.stringify([hsDirSchool().hso,hsDirSchool().drills,hsDir().lg,G.hsoL,G.amDesk,G.hsoUS,hsDir().desk,amSupportOf(hsDirSchool())]);
          const before=data(),bad=saveCheck(G);if(bad)throw Error(bad);
          if(!saveNow())throw Error(SAVE_ERR||'failed to write slot');
          await sbSettle(curSlot());UI.hsoAsk={n:hsDir().n,d:G.day,k:'admit'};
          const next=load();if(!next)throw Error('failed to load slot');
          G=next;worldReset();uiSaveSync();const ok=before===data()&&!UI.hsoAsk;
          A.hsdGo('staff');return ok;
        });
        assert.ok(check,'slot round trip');await shot('staff');
        await click('.hsj-h [data-a="hsoGo"][data-v="man"]');
      }
      await tab('coach');
      await ask('release',name);await shot('release-review');await confirm();
      assert.equal(await page.evaluate(()=>hsDir().ast),2);
      await page.evaluate(()=>A.hsdGo('fin'));
      await click('[data-a="hsdAst"][data-v="1"]');
      await click('[data-a="hsdAstConfirm"]');
      assert.equal(await page.evaluate(()=>hsDir().ast),1);
      await page.evaluate(()=>A.hsdGo('pg'));await shot('neighbour');
      await context.close();
    }
    console.log('PASS high school office recruitment, support, practice, coverage and visits');
  }finally{await browser?.close();await server?.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
