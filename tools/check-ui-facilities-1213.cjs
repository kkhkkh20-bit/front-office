// Play the investment screen in an ephemeral game. All changes are local to
// a disposable context. Verify that previewing your options never buys them.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const widths=(process.env.WIDTHS||'1366,390,320,844,1100,1920').split(',').map(Number);
const heights={320:667,360:740,390:844,568:320,844:390,1100:680,1280:720,1366:768,1600:900,1920:1080};
const out=process.env.SHOT_DIR;
function geometry(){
  const faults=[],doc=document.scrollingElement;
  if(doc.scrollHeight>innerHeight+1||doc.scrollWidth>innerWidth+1)faults.push('page scroll');
  const names=new Set();
  for(const x of document.querySelectorAll('.venue-art [id]')){
    if(names.has(x.id))faults.push('duplicate paint server '+x.id);
    names.add(x.id);
  }
  const all='.stadx-o>.row,.stadx-o button,figure.venue,.venue-tools,.venue button,.venue figcaption,.venue-scene,.fvx-db,.fvx-kv>div,.fvx-t,.fvx-pic,.fvx-stad,.venue-card,#fci-bus,.fvx-btn,.venue-card .tc-ft,.fvx-nx>div';
  for(const x of document.querySelectorAll(all)){
    if(!x.offsetWidth)continue;
    if(x.scrollWidth>x.clientWidth+1)faults.push('cut x '+x.className+' '+(x.scrollWidth-x.clientWidth));
    if(x.matches('button')&&x.scrollHeight>x.clientHeight+1)faults.push('cut y '+x.className+' '+x.textContent.trim().slice(0,32));
    if(!x.matches('button'))continue;
    const r=x.getBoundingClientRect();
    if(r.left<-1||r.right>innerWidth+1)faults.push('outside '+x.className);
  }
  for(const pic of document.querySelectorAll('svg.venue-art')){
    if(!pic.getBoundingClientRect().width)continue;
    if(/NaN|Infinity|undefined/.test(pic.outerHTML))faults.push('malformed SVG');
    for(const n of pic.querySelectorAll('[fill^="url(#"],[stroke^="url(#"]')){
      for(const a of ['fill','stroke']){
        const id=n.getAttribute(a)?.match(/^url\(#(.+)\)$/)?.[1];
        if(id&&!pic.querySelector('#'+CSS.escape(id)))faults.push('broken reference '+id);
      }
    }
  }
  return [...new Set(faults)];
}
async function exercise(app,w){
  const {page,errors,settle,go}=await app.prepare(w,heights[w]||768),phone=w<1100;
  // Allow the same time for map input and capture as for a facility link.
  // Short CPU stalls can otherwise cancel a tap already sent to Chromium.
  page.setDefaultTimeout(30000);
  const faults=[];
  const capture=async name=>{
    if(out)await page.screenshot({path:path.join(out,`facility-${name}-${w}.png`),animations:'disabled'});
  };
  const check=async name=>{
    const issues=await page.evaluate(geometry);
    for(const s of issues)faults.push(name+' '+s);
  };
  const act=async (loc,options)=>{
    await loc.scrollIntoViewIfNeeded();if(phone)await loc.tap(options);else await loc.click(options);
    await settle(110);
  };
  const balance=()=>page.evaluate(()=>JSON.stringify([team(G.user).cash,G.fac,stadOf(G.user),busLv()]));
  const figure=key=>page.locator(`figure[data-venue="${key}"]`).first();
  const select=async key=>{
    if(phone){
      const card=figure(key);
      if(w>=700){
        const view=key==='bus'?'1':key.startsWith('stad:')?'2':'0';
        const picker=page.locator('.ws-panel .ws-sel:visible');
        if(await picker.inputValue()!==view){
          await picker.selectOption(view);await settle(180);
          assert.equal(await picker.inputValue(),view,'wrong facilities page');
        }
      }else if(key==='bus'||key==='fac:indoor'||key==='stad:seat'){
        const title=key==='bus'?'구단 버스':key==='stad:seat'?'구장 시설':'훈련 시설';
        const jump=page.locator('nav.stk-jump').getByRole('button',{name:title,exact:true});
        assert(await jump.evaluate(el=>{
          const r=el.getBoundingClientRect(),h=document.querySelector('header.top');
          return r.top>=(h?.getBoundingClientRect().bottom||0)-1&&r.bottom<=innerHeight;
        }),'jump navigation slid under header '+title);
        await act(jump);
        await settle(190);
        assert(await card.evaluate(el=>{
          const deck=el.closest('.ws-stack'),panel=el.closest('.ws-panel');
          return Math.abs(panel.getBoundingClientRect().top-deck.getBoundingClientRect().top)<6;
        }),'jump chip missed '+title);
        assert.equal(await jump.getAttribute('aria-current'),'location','active jump '+title);
      }
      if(await card.locator('.venue-mini-desc').count())await act(card.locator('.venue-expand'));
    }else{
      const tile=page.locator(`.fvx-t[data-v="${key}"]`);
      if(await tile.getAttribute('aria-pressed')!=='true')await act(tile);
      assert.equal(await tile.getAttribute('aria-pressed'),'true',key+' not selected');
      assert.equal(await page.locator('.fvx-db').evaluate(n=>n.scrollTop),0,'new item detail starts at top');
    }
    assert(await figure(key).isVisible(),'no figure '+key);
    assert.equal(await figure(key).locator('svg.venue-art').count(),1);
    return figure(key);
  };
  try{
    await go('club:inv');
    await capture('entry');
    const stamp=await page.evaluate(site=>({
      all:G.teams.every(t=>venueMark(t.id).startsWith(site?'./assets/images/':'data:image/')),
      fallback:['https://example.invalid/crest.png','../assets/images/abcdef123456.svg','./assets/images/other.svg','data:image/png;base64,abc"'].every(src=>!ISO_VENUE.mark(src))
    }),!!process.env.SITE);
    assert(stamp.all&&stamp.fallback,'local crest sources only');
    await check('entry');
    if(phone){
      assert.equal(await page.locator('details.ws-panel:not(:has(>summary))').count(),0,'workspace lost the detail heading');
      assert.equal(await page.locator('.venue-attendance').count(),1,'league comparison');
    }
    const keys=await page.evaluate(()=>[...FACKA.map(k=>'fac:'+k),...STAD_ITEMS.map(x=>'stad:'+x.k),'bus']);
    if(!phone)assert.equal(await page.locator('.fvx-t').count(),keys.length);
    if(w===1366){
      assert.deepEqual(await page.locator('.fvx-tiles').evaluateAll(L=>L.map(n=>n.scrollHeight<=n.clientHeight+1)),[true,true],'all 16 reachable together');
      assert(await page.locator('.fvx-stad .fvx-pic svg').isVisible(),'home park drawing');
      assert.equal(await page.locator('.venue-crowd .sf-r').count(),0,'ranked a forecast before a home game');
      assert.match(await page.locator('.fvx-cmp').innerText(),/첫 홈경기/);
      const crowd=await page.evaluate(()=>{
        const ids=G.teams.map(t=>t.id),mine=G.user,[a,b]=ids.filter(i=>i!==mine);
        const data={[mine]:{n:2,sum:30000,cap:50000},[a]:{n:0,sum:0}};
        const solo=venueCrowdChart(mine,ids,data);
        data[b]={n:1,sum:17000,cap:34000};
        const sample=document.createElement('div');
        sample.innerHTML=venueCrowdChart(mine,ids,data);
        return {solo,group:sample.querySelector('h3').textContent,rows:[...sample.querySelectorAll('.sf-r')].map(r=>[r.querySelector('b').textContent,r.querySelector('em').textContent])};
      });
      assert.match(crowd.solo,/다른 구단/);
      assert.match(crowd.group,/2개 구단/);
      assert.deepEqual(crowd.rows,[['15,000','2위'],['60.0%','1위']]);
      const nav=page.locator('.fvx-t');
      await nav.first().focus();
      for(const [press,expected] of [['ArrowDown',keys[2]],['ArrowRight',keys[3]],['End','bus'],['Home',keys[0]]]){
        await page.keyboard.press(press);await settle(105);
        assert.equal(await page.evaluate(()=>document.activeElement.dataset.v),expected,'selection focus after '+press);
        assert.equal(await page.locator('.fvx-t.on').getAttribute('data-v'),expected);
      }
    }
    for(const key of keys){
      const id=key.replace(':','-'), card=await select(key),old=await balance();
      const state=await card.evaluate(el=>({level:el.dataset.level,preview:el.dataset.preview,width:el.querySelector('svg').getBoundingClientRect().width}));
      assert.equal(state.preview,'false');assert(state.width>=190,`tiny ${key} ${state.width}`);
      if(key==='stad:seat'&&phone){
        const league=page.locator('.venue-attendance');
        assert(await league.isVisible(),'empty attendance panel');
        assert(await league.locator('tbody tr').count()>=1,'no teams');
        if(w>=700&&heights[w]<500)assert(await league.evaluate(t=>t.getBoundingClientRect().top<innerHeight-40),'attendance outside workspace');
      }
      if(key==='bus'&&await page.evaluate(()=>!!venueMark(G.user))){
        assert.equal(await card.locator('svg.venue-art image').count(),1,'team emblem on bus');
      }
      if(['fac:indoor','fac:lab','fac:weight','stad:seat','bus'].includes(key))await capture(id);
      await check(id);
      const compared=key==='bus'?['0','1','2']:await card.locator('.seg button[aria-pressed=false]').evaluateAll(L=>L.map(x=>x.dataset.v));
      for(const value of compared){
        if(value===state.level)continue;
        await act(card.locator(`button[data-v="${value}"][aria-pressed]`));
        assert.equal(await card.getAttribute('data-level'),value,'wrong preview '+key);
        assert.equal(await card.getAttribute('data-preview'),'true');
        assert(await card.evaluate(el=>{
          faceImageRefresh();
          return el.isConnected&&el.dataset.preview==='true';
        }),'late photo cleared preview '+key);
        assert.equal(await balance(),old,'preview mutated team '+key);
        await check(id+'-'+value);
        if(key==='bus'){
          const expected=await page.evaluate(v=>[venueTravel(BUS[v]),money(BUS[v].up)],value);
          const facts=await card.locator('.venue-bus-rows [aria-pressed=true]').innerText();
          assert(expected.every(e=>facts.includes(e)),facts+' must include '+expected.join(' '));
          if(value==='2')await capture('limousine');
        }
        if(key==='fac:indoor')await capture('indoor-next');
      }
      if(w===1366&&key==='bus'){
        await page.keyboard.press('ArrowUp');await settle(110);
        assert.equal(await page.evaluate(()=>document.activeElement.dataset.v),'1');
        assert.equal(await balance(),old);
      }
      if(compared.length)await act(card.locator(`button[data-v="${state.level}"][aria-pressed]`));
      assert.equal(await balance(),old);
      if(phone&&key!=='bus')await act(card.locator('.venue-expand'));
      if(w===1366&&key===keys[0])await page.locator('.fvx-db').evaluate(n=>n.scrollTop=n.scrollHeight);
    }
    if(w<700){
      await act(page.locator('nav.stk-jump').getByRole('button',{name:'관중 비교',exact:true}));
      await settle(190);
      assert(await page.locator('.venue-attendance').evaluate(t=>{
        const r=t.getBoundingClientRect(),d=t.closest('.ws-stack').getBoundingClientRect();
        return r.top<d.bottom&&r.bottom>d.top;
      }),'attendance jump missed the table');
      assert.equal(await page.locator('nav.stk-jump [aria-current=location]').innerText(),'관중 비교');
      const row=await page.locator('nav.stk-jump').evaluate(n=>({
        overflow:n.scrollWidth-n.clientWidth,widths:[...n.children].map(b=>b.getBoundingClientRect().width),
        textFits:[...n.children].every(b=>b.scrollWidth<=b.clientWidth+1)
      }));
      if(w>=390)assert(row.overflow<=1,'facility jump strip cut');
      assert(row.textFits&&Math.max(...row.widths)-Math.min(...row.widths)<=1,'facility button sizes '+JSON.stringify(row));
      await capture('attendance');
    }
    await page.evaluate(()=>{
      const s=stadOf(G.user);s.dome=true;s.giga=true;s.lv.vis=STAD_MAX;
      s.build=[{k:'turf',lv:s.lv.turf+1,done:G.day+18}];
      G.fac.it.indoor=1;G.fac.it.ana=facMax('ana');
      G.fac.bld.indoor={pm:G.day+5,done:G.day+160,lv:2};
      G.bus=0;team(G.user).cash=100000;render();
    });
    await settle();
    const permit=await select('fac:indoor');
    assert.match(await permit.innerText(),/인허가/);await capture('permit');
    await act(permit.locator('[aria-pressed=false]'));assert.match(await permit.innerText(),/완공/);
    for(const key of ['fac:ana','stad:vis']){
      const max=await select(key);assert.equal(await max.locator('[aria-pressed]').count(),0,'no preview after max');
      assert.match(await max.innerText(),key==='fac:ana'?/3\/3/:/12\/12/);
    }
    const turf=await select('stad:turf');
    assert.match(await turf.innerText(),/공사 .*%/);await capture('dome');
    assert((await turf.locator('progress').evaluate(p=>p.value))>0,'construction percent');
    await check('construction');
    const bus=await select('bus');
    await act(bus.locator('[data-v="2"]'));
    const buy=page.locator(phone?'#fci-bus button[data-a=buyBus]':'.fvx-db button[data-a=buyBus]');
    assert.equal(await buy.getAttribute('data-v'),'1','preview cannot skip upgrade');
    assert.match(await buy.innerText(),/우등/);
    const cost=()=>page.evaluate(()=>[team(G.user).cash,G.spend?.etc||0,BUS[1].c]);
    const [before,held,price]=await cost();
    await act(buy);
    const approval=page.locator('#cfm [data-a=cfmOk]:visible');
    assert(await approval.isVisible(),'purchase skipped approval');
    assert.deepEqual(await cost(),[before,held,price],'charged before approval');
    // Confirming signs and serializes the whole test save. Never retry the tap.
    await act(approval,{timeout:30000});
    assert.equal(await page.evaluate(()=>busLv()),1,'bought a different grade');
    const [after,deferred]=await cost();
    assert.equal(before-after+(deferred-held),price,'wrong price or duplicate charge');
    if(w===844){
      await settle(420);
      await act(page.locator('nav.bnav [data-a=tab][data-v=inbox]'));
      assert.equal(await page.evaluate(()=>UI.tab),'inbox','inbox unread counter blocked navigation');
    }
    if(w===1366||w===390||w===844||w===568||w===1920){
      await page.evaluate(()=>{
        for(const k of FACK)G.fac.it[k]=facMax(k);
        G.fac.bld={};G.bus=2;UI.cz=null;UI.cpSel=null;UI.it.cmap='home';
        const s=stadOf(G.user);s.build=[];s.name='광주 & 홈';s.lv.seat=STAD_MAX;
      });
      const map=page.locator('#campst svg.campus');
      const checkStage=async()=>assert(await map.evaluate(m=>{
        const stage=m.closest('.cp-stage'),rect=e=>e.getBoundingClientRect();
        const end=Math.max(...[...stage.children].map(e=>rect(e).bottom));
        // old→new: the legend follows the inspector in its column. It must clear the map and controls at every zoom.
        const key=stage.querySelector('.cpleg'),panel=stage.querySelector('#cppanel');
        const counts=stage.querySelector('.cpchips');
        if(!key||!panel||!counts||stage.closest('.campc').querySelectorAll('.cpchips').length!==1)return false;
        const k=rect(key),map=rect(m),c=rect(counts),rows=[...counts.querySelectorAll('.chip:not(.cp-build)')];
        if(rows.length!==6||rows.some(n=>!rect(n).width||!rect(n).height||n.scrollWidth>n.clientWidth+1))return false;
        if(c.left<rect(stage).left-1||c.right>rect(stage).right+1)return false;
        if(innerWidth>=1500){
          if(c.left<map.right-1||c.top<k.bottom-1||rect(rows[0]).right>rect(rows[1]).left+1)return false;
        }else if(c.bottom>map.top+1&&c.top<Math.max(k.bottom,map.bottom)-1)return false;
        return k.width>0&&k.height>0&&k.top>=rect(panel).bottom-1&&
          (k.left>=map.right-1||k.top>=map.bottom-1)&&k.right<=rect(stage).right+1&&
          rect(stage).bottom>=Math.max(k.bottom,end)-1;
      }),'missing counts or overlapping map, legend or controls');
      const openMap=async key=>{
        assert(await map.evaluate(m=>{faceImageRefresh();return m.isConnected;}),'late portrait interrupted map input');
        await checkStage();
        const position=await map.evaluate((m,key)=>{
          const g=m.querySelector('g.plot[data-k="'+key+'"]');
          const [x,y,w,h]=g.dataset.b.split(',').map(Number),p=m.createSVGPoint();
          p.x=x+w/2;p.y=key==='weight'?y+12:y+h/2;
          const t=p.matrixTransform(m.getScreenCTM()),r=m.getBoundingClientRect();
          return {x:t.x-r.x,y:t.y-r.y};
        },key);
        await actAt(map,position);
        await page.waitForFunction(key=>UI.cpSel?.k===key&&document.querySelector('#cppanel [data-a=cpFacGo]'),key);
        await settle(490);
        const box=await map.evaluate(m=>{
          const map=m.getBoundingClientRect(),viewport=m.closest('.ws-scroll').getBoundingClientRect();
          const panel=document.querySelector('#cppanel').getBoundingClientRect();
          const view=m.viewBox.baseVal,side=innerWidth>=700||innerWidth>=520&&innerHeight<500;
          return {top:map.top-viewport.top,bottom:viewport.bottom-map.bottom,
            surplus:Math.abs(map.width-map.height*view.width/view.height),
            sideBySide:!side||panel.left>=map.right-1&&Math.abs(panel.top-map.top)<=2,
            inside:panel.top>=viewport.top-1&&panel.top<viewport.bottom-22,width:map.width,height:map.height};
        });
        assert(box.width>0&&box.height>0&&box.top>=-1&&box.bottom>=-1&&box.inside,'clipped map or caption '+key+' '+JSON.stringify(box));
        assert(box.sideBySide&&box.surplus<2,'extra map content or displaced panel '+key+' '+JSON.stringify(box));
        await checkStage();
        await capture('map-'+key);
      };
      const checkLink=async (key,target)=>{
        // Replacing the entire workspace includes rebuilding the stadium
        // and training reports. Perform one navigation, even on a slow CPU.
        await act(page.locator('#cppanel [data-a=cpFacGo][data-v="'+key+'"]'),{timeout:30000});
        await settle(375);
        const selected=page.locator(phone?key==='main'?'.isostad':'#fci-'+key:'.fvx-t[aria-pressed=true]');
        if(!phone)assert.equal(await selected.getAttribute('data-v'),target,'wrong desktop investment');
        assert(await selected.evaluate(el=>{
          const r=el.getBoundingClientRect(),deck=el.closest('.ws-scroll,.fvx-tiles')?.getBoundingClientRect();
          return r.width>0&&r.height>0&&r.top<Math.min(innerHeight,deck?.bottom??innerHeight)&&r.bottom>Math.max(0,deck?.top??0);
        }),'missed investment '+key+' '+await selected.evaluate(el=>{
          const d=el.closest('.ws-scroll,.fvx-tiles'),r=el.getBoundingClientRect();
          return JSON.stringify([r.top,r.height,d?.scrollTop,d?.clientHeight,d?.scrollHeight,d?.getBoundingClientRect().top,el.className,UI.facFocus]);
        }));
        if(phone)assert(await selected.evaluate((el,key)=>{
          const scroll=el.closest('.ws-scroll');
          if(!scroll)return false;
          const y=scroll.getBoundingClientRect().top;
          if(key!=='weight'&&!scroll.classList.contains('ws-stack'))return scroll.scrollTop<=1;
          return Math.abs((key==='weight'?el:el.closest('.ws-panel')).getBoundingClientRect().top-y)<6;
        },key),'investment starts part-way through '+key);
        if(w===844&&key==='weight'){
          // Even a late workspace fit must keep the destination in a usable scrollport.
          const retained=await selected.evaluate(el=>{
            workspaceRefit();
            const scroll=el.closest('.ws-scroll'),panel=el.closest('.ws-panel');
            return scroll.clientHeight>panel.clientHeight/2&&Math.abs(el.getBoundingClientRect().top-scroll.getBoundingClientRect().top)<6;
          });
          assert(retained,'landscape picker displaced the selected weight room');
        }
        await capture('map-link-'+key);
      };
      const actAt=async(loc,position)=>{
        if(phone)await loc.tap({position});else await loc.click({position});
      };
      await go('train:camp');
      assert.equal(await map.locator('.cp-metric').count(),8);
      assert.equal(await map.locator('.cp-level').count(),2);
      assert.equal(await map.locator('.cp-bus .venue-art image').count(),1);
      assert.match(await map.textContent(),/12\/12/);
      assert(await map.evaluate(m=>[...m.querySelectorAll('.cp-metric')].every(g=>{
        const [label,number]=g.querySelectorAll('text'),bars=g.querySelectorAll('rect');
        return label.getBoundingClientRect().right<bars[0].getBoundingClientRect().left&&
          number.getBoundingClientRect().left>bars[bars.length-1].getBoundingClientRect().right;
      })),'campus levels and labels overlap');
      assert.equal(await page.locator('#cppanel [data-a=cpLocate]').count(),4);
      await capture('map-home');
      if(w===1366){
        await page.locator('#cppanel [data-a=cpLocate][data-v=club]').focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(()=>document.activeElement?.matches('#cppanel .cpx'),null,{timeout:17000});
        await settle(460);
        assert.equal(await page.evaluate(()=>UI.cpSel?.k),'club');
        assert(await page.locator('#cppanel .cpx:focus').count(),'keyboard focus missing on close');
        await page.keyboard.press('Enter');
        await page.waitForFunction(()=>document.querySelector('#cppanel [data-a=cpLocate]'),null,{timeout:17000});
        await settle(490);
        assert(await page.evaluate(()=>!UI.cz&&!UI.cpSel),'close did not restore overview');
        const d=await page.evaluate(()=>G.day);
        for(const key of ['Enter','Space']){
          const athlete=map.locator('.cpp').first(),id=+(await athlete.getAttribute('data-pid'));
          await athlete.focus();await page.keyboard.press(key);await settle(320);
          assert.deepEqual(await page.evaluate(()=>[UI.cpSel?.id,G.day]),[id,d],'athlete keyboard input');
          assert.equal(await page.locator('#cppanel [data-state-kind=cond]').count(),1,'shared player state');
          await act(page.locator('#cppanel .cpx'));
        }
      }
      await openMap('bus');
      await checkLink('bus','bus');
      await go('train:camp');
      if(await page.locator('[data-a=campZoom]:visible').count()){
        await act(page.locator('[data-a=campZoom]:visible').first());await settle(490);
      }
      await openMap('stadfac');
      assert.match(await page.locator('#cppanel').innerText(),/12\/12/);
      await checkLink('main','stad:seat');
      await go('train:camp');
      await act(page.locator('[data-a=itab][data-v="cmap:farm"]:visible').first());
      await settle(440);
      assert.equal(await map.locator('.cp-level').count(),36);
      assert.equal(await page.locator('#cppanel [data-a=cpLocate]').count(),6);
      assert.equal(await map.locator('.cp-room').count(),24);
      assert.equal(await map.locator('.cp-rack').count(),14);
      assert(await map.evaluate(m=>['dorm','weight'].every((key,i)=>{
        const [x,y]=m.querySelector('g.plot[data-k="'+key+'"]').dataset.b.split(',').map(Number);
        const boxes=m.querySelectorAll(i?'.cp-rack':'.cp-room');
        return [...boxes].every(el=>{
          const r=el.getBBox(),u=el.transform.baseVal.getItem(0).matrix;
          const right=r.x+r.width+u.e-x,bottom=r.y+r.height+u.f-y;
          return right<(i?166:220)&&bottom<(i?197:118);
        });
      })),'equipment overlaps the track, caption or dining room');
      assert(await map.evaluate(m=>{
        const scroll=m.closest('.ws-scroll');
        return !scroll||scroll.scrollTop<=1;
      }),'new training map retained the previous scroll offset');
      await capture('map-campus');
      assert.doesNotMatch(await map.textContent(),/undefined|NaN/);
      assert.match(await map.textContent(),/선도 연구센터/);
      await openMap('weight');
      assert.match(await page.locator('#cppanel').innerText(),/6\/6/);
      await checkLink('weight','fac:weight');
      await check('campus links');
    }
    assert.deepEqual(errors,[]);assert.deepEqual(faults,[]);
    console.log('PASS',w,'16 facilities, illustration sizing, preview isolation, construction, dome, max levels and bus purchase, campus navigation on 390/568/844/1366/1920');
  }catch(e){
    console.error('FAIL',w,String(e.stack||e).slice(0,610),errors.slice(0,3),faults.slice(0,10));
    await capture('failed');process.exitCode=1;
  }finally{await page.close();}
}
(async()=>{
 if(out)fs.mkdirSync(out,{recursive:true});
 const app=await reviewBrowser(process.argv[2]||'index.html',{site:!!process.env.SITE});
 try{for(const w of widths)await exercise(app,w);}finally{await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
