/* Local only. Run after build.sh with CHROMIUM_EXECUTABLE_PATH set.
   Pass case names to retry a failing flow without repeating the other flows. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const only=process.argv.slice(2),run=name=>!only.length||only.includes(name);
const shots=process.env.SHOT_DIR;
async function screen(page,label){
  if(!shots)return;
  fs.mkdirSync(shots,{recursive:true});
  await page.screenshot({path:path.join(shots,label+'.png'),animations:'disabled'});
}
function layout(){
  const d=document.scrollingElement;
  return {width:innerWidth,pageX:d.scrollWidth-d.clientWidth,pageY:d.scrollHeight-d.clientHeight,
    offset:[d.scrollLeft,d.scrollTop],scroll:document.querySelector('main')?._wsy||0};
}
async function frame(p,label){
  const m=await p.evaluate(layout);
  assert(m.pageX<=1&&m.pageY<=1&&!m.offset.some(Boolean)&&m.scroll===0,label+' outer scroll '+JSON.stringify(m));
  await screen(p,label);
}
async function swipe(p,x,y,dx,dy,whileHeld){
  const client=await p.context().newCDPSession(p);
  const send=(type,i)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:i==null?[]:[{id:1,x:Math.round(x+dx*i/9),y:Math.round(y+dy*i/9),radiusX:3,radiusY:3}]});
  try{
    await send('touchStart',0);
    for(let i=1;i<=9;i++){await send('touchMove',i);await p.waitForTimeout(36);}
    await p.waitForTimeout(120);
    try{if(whileHeld)await whileHeld();}finally{await send('touchEnd');}
    await p.waitForTimeout(480);
  }finally{await client.detach();}
}
async function resize(p,w,h){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(350);
  await p.evaluate(()=>render());await p.waitForTimeout(400);
}
function tableState(){
  const t=document.querySelector('.roster-list .rt-slot'),s=t.closest('.ws-scroll'),b=e=>e.getBoundingClientRect();
  const first=t.querySelector('tbody td.rtc-slot'),name=t.querySelector('tbody td.rtc-name');
  return {x:s.scrollLeft,y:s.scrollTop,maxX:s.scrollWidth-s.clientWidth,maxY:s.scrollHeight-s.clientHeight,
    bounds:getComputedStyle(s).overscrollBehaviorX,gap:b(t).left-b(s).left,
    slot:b(first).left-b(s).left,seam:b(name).left-b(first).right,top:b(s).top,end:b(s).bottom,
    bottom:b(t.rows[t.rows.length-1]).bottom,edge:b(s).right};
}
async function roster({page:p,settle}){
  await p.evaluate(()=>{
    UI.seg='bat';UI.rscope='all';A.go('roster:list');
    const id=+document.querySelector('.rt-slot tr[data-rowtap]').dataset.v;
    Object.assign(G.players[id],{name:'라이넬 마르티네스',wantOut:true,injOut:388});
    G.shortlist=[id];window.longPlayer=id;render();
  });
  await settle(420);
  for(const [w,h] of [[320,568],[360,640],[412,915],[390,844]]){
    await resize(p,w,h);
    const r=await p.evaluate(()=>{
      const table=document.querySelector('table.rt-phone'),s=table.closest('.ws-scroll'),b=e=>e.getBoundingClientRect();
      const row=table.querySelector('tr[data-v="'+window.longPlayer+'"]');
      const bar=document.querySelector('.roster-actions'),help=bar.querySelector('.sec .hi-i'),scope=bar.querySelector('select[data-list-action="rscope"]');
      const status=[...row.querySelectorAll('.stc')];
      const leaks=[...table.querySelectorAll('.rt-bio,.pn,.stc,.rt-sorts')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1||b(e).bottom>b(e.closest('tr')).bottom+1);
      const name=row.querySelector('.rt-player-name'),lines=document.createRange();
      lines.selectNodeContents(name);
      return {state:status.map(e=>e.textContent),count:table.rows.length,
        helpGap:b(scope).left-b(help).right,nameLines:lines.getClientRects().length,
        name:row.querySelector('.rt-player-name').textContent,side:row.querySelector('.rt-info').textContent,
        right:b(s).right,potential:b(row.querySelector('td.rtc-fut')).right,fatigue:b(row.querySelector('td.rtc-fat')).right,
        leaks:leaks.map(e=>[e.className,e.textContent,e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]).slice(0,5),
        heights:Math.min(...[...table.tBodies[0].rows].map(e=>e.offsetHeight))};
    });
    await frame(p,'roster-'+w);
    assert(r.count>16&&r.heights>=44&&r.name==='라이넬 마르티네스'&&r.side.includes('세'));
    assert(r.state.length>=3&&r.state.includes('부상 388일'));
    assert(r.helpGap>=0&&r.nameLines<=2,JSON.stringify(r));
    assert(!r.leaks.length&&r.potential<=r.right+1&&(w<390||r.fatigue<=r.right+1),JSON.stringify(r));
  }
  const read=()=>p.evaluate(tableState),initial=await read();
  assert.equal(initial.bounds,'none');assert(initial.maxX>50&&initial.maxY>70);
  const held=async end=>{
    const a=await read(),target=end?a.maxX:0;
    assert(Math.abs(a.x-target)<2&&Math.abs(a.gap+target)<2&&Math.abs(a.slot)<2&&Math.abs(a.seam)<2,JSON.stringify(a));
    await screen(p,end?'roster-held-end':'roster-held-start');
  };
  await swipe(p,152,420,186,0,()=>held(false));
  for(const [x,dx,count] of [[320,-265,5],[52,271,5]]){
    for(let i=0;i<count;i++){
      const a=await read();
      if(dx>0?a.x<=1:a.x>=a.maxX-1)break;
      await swipe(p,x,422,dx,0);
    }
    const a=await read();
    assert(Math.abs(a.slot)<2&&Math.abs(a.seam)<2&&Math.abs(a.y-initial.y)<3,JSON.stringify(a));
    if(dx<0){
      assert(a.x>0&&a.x>=a.maxX-1,JSON.stringify(a));
      await swipe(p,x,422,dx,0,()=>held(true));
    }
    else assert(Math.abs(a.x)<1&&Math.abs(a.gap)<2,JSON.stringify(a));
  }
  await swipe(p,158,624,0,-265);
  const down=await read();
  assert(down.y>initial.y+100&&Math.abs(initial.top-down.top)<2,JSON.stringify(down));
  await p.locator('.rt-slot').evaluate(t=>{const s=t.closest('.ws-scroll');s.scrollTop=s.scrollHeight;});
  await settle(180);const last=await read();
  assert(last.y>=last.maxY-1&&last.bottom<=last.end+1,JSON.stringify(last));
  await frame(p,'roster-bottom');
  await swipe(p,145,273,0,208);assert((await read()).y<last.y-60);
  await p.locator('.rt-slot').evaluate(t=>{t.closest('.ws-scroll').scrollTop=0;});
  await settle();
  const rating=p.locator('.rt-phone th.rtc-cur');
  for(const dir of ['descending','ascending']){
    await rating.tap();await settle(230);
    assert.equal(await rating.getAttribute('aria-sort'),dir);
    const drift=await p.locator('.rt-phone').evaluate(t=>t.querySelector('th.rtc-fat').getBoundingClientRect().right-t.closest('.ws-scroll').getBoundingClientRect().right);
    assert(drift<=1,'sorted rating pushed fatigue off screen by '+drift);
  }
  for(const key of ['name','pos','age','no']){
    await p.locator('.rt-key[data-v="'+key+'"]').tap();await settle(180);
    assert.equal(await p.evaluate(()=>UI.rs.bat.k),key);
  }
  await p.locator('.rseg [data-v="pit"]').first().tap();await settle();
  assert(await p.locator('.rt-phone .rt-info').count()>0);
  await p.evaluate(()=>A.rcolTg('mor'));await settle();
  assert.equal(await p.locator('table.rt-phone').count(),1,'keep compact identity when editing columns');
  assert.equal(await p.locator('.rt-slot th.rtc-mor').count(),0);
  await p.evaluate(()=>A.rcolReset());await settle();
  assert.equal(await p.locator('.rt-phone th.rtc-mor').count(),1);
  await frame(p,'pitchers-390');
}
function headerState(){
  const q=s=>document.querySelector(s),b=e=>e.getBoundingClientRect(),top=q('.shell .top'),nav=q('.shell .bnav'),main=q('.shell main');
  const budget=top.querySelector('.hbud'),controls=[...top.querySelectorAll('.club,.hbud,.gsearch-toggle,.calbtn,.continue,.advdrop')].filter(e=>e.offsetWidth);
  const visible=e=>{
    const r=b(e),x=r.x+r.width/2,y=r.y+r.height/2;
    return r.left>=-1&&r.right<=innerWidth+1&&r.top>=b(top).top-1&&r.bottom<=b(top).bottom+1&&e.contains(document.elementFromPoint(x,y));
  };
  return {top:b(top).top,first:b(main).top-b(top).bottom,last:b(nav).top-b(main).bottom,
    body:document.body.scrollHeight-innerHeight,bottom:innerHeight-b(nav).bottom,
    controls:controls.length,missing:controls.filter(e=>!visible(e)).map(e=>e.className),budget:budget?.innerText||'',
    cut:budget?[...budget.querySelectorAll('.bud-s i')].some(e=>b(e).top<b(budget).top-1||b(e).bottom>b(budget).bottom+1||b(e).right>b(budget).right+1):false};
}
async function insets({page:p,settle}){
  const c=await p.context().newCDPSession(p);
  const safe=(top,bottom)=>c.send('Emulation.setSafeAreaInsetsOverride',{insets:{top,bottom,left:0,right:0,topMax:top,bottomMax:bottom}});
  const check=async(label,top,offset,gap,full)=>{
    const m=await p.evaluate(headerState);
    assert(Math.abs(m.top-top-offset)<1.1&&Math.abs(m.bottom-gap)<1.1&&m.first>=-1&&m.last>=-1&&m.body<2,label+' '+JSON.stringify(m));
    assert(!m.missing.length&&!m.cut&&m.controls>=3,label+' '+JSON.stringify(m));
    if(full)assert(/영입/.test(m.budget)&&/운영/.test(m.budget)&&/현금/.test(m.budget),label+' '+JSON.stringify(m));
    await frame(p,label);
  };
  try{
    for(const [w,h,top,bottom] of [[320,640,0,0],[370,683,14,35],[390,844,47,34],[412,915,24,16],[844,390,0,21]]){
      await safe(top,bottom);
      await p.setViewportSize({width:w,height:h});
      await p.evaluate(()=>{A.go('home');wsViewport();});await settle(460);
      await check('home-budget-'+w,top,0,0,w<700);
      if(w===370){
        const before=await p.evaluate(()=>{
          const t=team(G.user),snapshot=[G.day,t.cash];
          G.day=KD(11,1);t.cash=-17844;render();wsViewport();
          return snapshot;
        });
        await settle(420);
        await check('home-november-negative',top,0,0,true);
        assert.match(await p.locator('.top .hbud').innerText(),/현금\s*-/);
        await p.locator('.top .hbud').tap();await settle(430);
        assert.deepEqual(await p.evaluate(()=>[UI.tab,curSub('club')]),['club','fin']);
        await check('finance-after-budget',top,0,0,true);
        await p.evaluate(([day,cash])=>{G.day=day;team(G.user).cash=cash;},before);
      }
      if(w===390){
        for(const route of ['roster:list','inbox','trade','home']){
          await p.evaluate(r=>A.go(r),route);await settle(400);
          await check('inset-'+route.replace(':','-'),top,0,0,route==='trade'||route==='home');
        }
        // Simulate a toolbar that moves the visual viewport inside the layout
        // viewport. Restore the native values before testing the next size.
        await p.evaluate(()=>{
          Object.defineProperties(visualViewport,{
            offsetTop:{value:35,configurable:true},height:{value:innerHeight-57,configurable:true}
          });
          visualViewport.dispatchEvent(new Event('resize'));
        });
        await settle(360);await check('home-toolbar',top,35,22,true);
        await p.evaluate(()=>{delete visualViewport.offsetTop;delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'));});
        await settle(360);await check('home-toolbar-back',top,0,0,true);
      }
    }
    // The original report was on the first home page after game 6 of the final.
    await safe(14,35);
    await p.setViewportSize({width:370,height:683});
    await p.evaluate(()=>{
      G.day=KD(11,1);
      const ids=G.teams.map(t=>t.id),[a,b,c,d,e]=ids;
      const order=ids.map((tid,i)=>({tid,w:87-4*i,l:55+4*i,t:2}));
      G.ps={y:G.year,done:true,champ:a,runner:b,seeds:ids.slice(0,5),order,finDay:G.day-1,
        res:{wc:[d,e,2,0],spo:[c,d,3,2],po:[b,c,3,1],ks:[a,b,4,2]},resD:{ks:G.day-1},
        days:{ks:{d:[9,8,6,5,3,1].map(n=>G.day-n),h:[a,a,b,b,b,a],p:[[4,3],[2,3],[2,1],[1,3],[1,6],[9,2]]}}};
      A.go('home');wsViewport();
    });
    await settle(460);
    await check('home-after-final',14,0,0,true);
    assert.match(await p.locator('.ps-main-match').innerText(),/한국시리즈 6차전/);
    assert.match(await p.locator('.ps-main-match').innerText(),/2:9/);
    const hero=p.locator('.ps-main-match');
    assert(await hero.evaluate(el=>el.getBoundingClientRect().top>=document.querySelector('.top').getBoundingClientRect().bottom));
    await p.locator('.ps-main [data-a=psOpen]').first().tap();await settle(460);
    assert(await p.locator('.bk').count()>0);
  }finally{
    await p.evaluate(()=>{delete visualViewport.offsetTop;delete visualViewport.height;wsViewport();});
    await safe(0,0);await c.detach();
  }
}
function satisfactionState(){
  const table=document.querySelector('.sats-t'),s=table.closest('.sat-tw'),b=e=>e.getBoundingClientRect();
  const groups=[...table.tBodies].map(body=>{
    const header=body.querySelector('.sat-g th'),label=header.querySelector('.sat-group-label')||header;
    const range=document.createRange();range.selectNodeContents(label);
    const name=body.querySelector('.sat-nm'),n=body.querySelectorAll('tr.sat-r').length;
    return {label:label.textContent,count:label.querySelector('span').textContent,n,
      left:b(range).left-b(s).left,right:b(range).right-b(s).right,name:b(name).left-b(s).left};
  });
  return {groups,head:b(table.tHead.rows[0].cells[0]).left-b(s).left,x:s.scrollLeft,
    max:s.scrollWidth-s.clientWidth,detail:b(table.tHead.rows[0].cells[1]).left-b(s).left,
    bounds:getComputedStyle(s).overscrollBehaviorX};
}
async function satisfaction({page:p,settle}){
  const phone=p.viewportSize().width<800;
  await p.evaluate(()=>A.go('roster:sat'));await settle(440);
  for(const [w,h] of phone?[[320,640],[390,844]]:[[1366,768]]){
    await resize(p,w,h);
    const pan=async x=>{
      await p.locator('.sats-t').evaluate((el,x)=>{el.closest('.sat-tw').scrollLeft=x;},x);
      await settle(180);
      return p.evaluate(satisfactionState);
    };
    const start=await pan(0);
    assert(start.groups.length>=2);
    if(phone){assert(start.max>100);assert.equal(start.bounds,'none');}
    for(const x of phone?[72,start.max,0]:[0]){
      const a=await pan(x);
      assert(Math.abs(a.x-x)<2&&Math.abs(a.head)<2&&Math.abs(a.detail+x-start.detail)<2,JSON.stringify(a));
      a.groups.forEach((g,i)=>{
        assert.equal(g.count,g.n+'명');
        assert.equal(g.label,start.groups[i].label);
        assert(g.left>=0&&g.right<=1&&Math.abs(g.left-start.groups[i].left)<2&&Math.abs(g.name)<2,JSON.stringify(g));
      });
      await frame(p,'satisfaction-'+w+'-'+Math.round(x));
    }
  }
  if(phone){
    const anchor=p.locator('.sats-t .sat-nm').first();
    await anchor.scrollIntoViewIfNeeded();
    const b=await anchor.boundingBox();
    await swipe(p,283,b.y+b.height/2,-210,0);
    const moved=await p.evaluate(satisfactionState);
    assert(moved.x>70&&moved.groups.every(g=>g.left>=0&&g.right<=1),JSON.stringify(moved));
  }
  const first=p.locator('.sats-t tr.sat-r').first(),id=await first.getAttribute('data-v');
  if(phone)await first.locator('.sat-nm').tap();else await first.locator('.sat-nm').click();
  await settle(430);
  assert.equal(await p.evaluate(()=>String(UI.sheet)),id);
  await p.evaluate(()=>closeSheets());await settle();
}
function pollMailFixture(){
  const list=playersOf(G.user).filter(p=>!p.foreign&&!p.prospect&&p.isP);
  const [other,subject]=list;
  subject.name=other.name='이영광';subject.age=32;
  const aid=G.nextId+991214;
  G.arch=G.arch||{};G.arch[aid]={id:aid,name:subject.name,retY:G.year-3,rows:[]};
  const mark=pidName(G.arch[aid]),name=subject.name;
  let poll;
  for(let b=0;b<150;b++){
    const x={b,k:'fa',d:G.day,y:G.year,pid:subject.id,yes:52,pop:65,rk:3};
    const t=fpThread(x);
    if(t.title.includes('우리 팀 이영광')&&t.cm.filter(c=>c.t.includes(name)).length>=2){poll=x;break;}
  }
  if(!poll)throw Error('FA poll fixture unavailable');
  G.fanPoll={v:1,L:[poll,{b:fpBlock(G.day),k:null}]};
  const thread=fpThread(poll),S=fpState();
  S.last=G.day-10;S.kd={};S.seen={};
  for(const t of fanThreads())if(t.id!==thread.id)S.seen[t.id]=G.day;
  fanPulseDaily();
  const m=G.mail.find(m=>m.fth===thread.id);
  if(!m)throw Error('expected fanPulseDaily inbox article '+thread.id);
  A.openMail(m.id);
  const link=typeof fanThreadLink==='function'?fanThreadLink(thread):lk;
  const playerId=html=>{const el=document.createElement('div');el.innerHTML=html;return el.querySelector('[data-a=player]')?.dataset.v||null;};
  return {id:String(subject.id),mid:m.id,name,thread:thread.id,aid:String(aid),
    ambiguous:playerId(lk(name)),role:playerId(link(name+' 감독')),
    person:playerId(link('감독 '+name)),marker:playerId(link(mark+' 선수')),
    unknown:playerId(link(pidName({name,id:aid+1}))),regular:playerId(link(pidName(other))),other:String(other.id),
    escaped:!link('<b>'+name+'</b>').includes('<b>'),
    reactions:thread.cm.filter(c=>c.t.includes(name)).length,
    mixed:typeof fanThreadLink==='function'?playerId(fanThreadLink({id:'tr1',ref:subject.id})(name)):null,
    stale:typeof fanThreadLink==='function'?playerId(fanThreadLink({...thread,ref:aid+1})(name)):null};
}
async function inboxNames({page:p,settle}){
  const w=p.viewportSize().width,phone=w<800,info=await p.evaluate(pollMailFixture);await settle(420);
  const mail=p.locator('#m-'+info.mid);
  assert.equal(info.ambiguous,null);assert.equal(info.mixed,null);assert.equal(info.stale,null);
  assert.equal(info.role,null);assert.equal(info.person,null);assert.equal(info.marker,info.aid);
  assert.equal(info.unknown,null);assert.equal(info.regular,info.other);assert(info.escaped);
  await frame(p,'inbox-fan-'+w);
  for(const [selector,count] of [['.ibm-s',1],['.mailbody',1],['.fcm p',info.reactions]]){
    const links=mail.locator(selector+' [data-a=player]').filter({hasText:info.name});
    const ids=await links.evaluateAll(els=>els.map(e=>e.dataset.v));
    assert.deepEqual(ids,Array(count).fill(info.id),selector+' '+JSON.stringify(info));
    const l=links.first();
    if(phone)await l.tap();else await l.click();await settle(450);
    assert.equal(await p.evaluate(()=>String(UI.sheet)),info.id,selector);
    await p.evaluate(()=>closeSheets());await settle(410);
    assert(await mail.isVisible());
  }
  const original=mail.locator('button').filter({hasText:'게시판에서 보기'});
  if(phone)await original.tap();else await original.click();await settle(420);
  const ids=await p.locator('.gal-post :is(.gal-ph h3,.fbody,.fcm p) [data-a=player]').filter({hasText:info.name}).evaluateAll(els=>els.map(e=>e.dataset.v));
  assert.deepEqual(ids,Array(info.reactions+2).fill(info.id));
  const extra=await p.locator('.gal-post :is(.gal-bcm,.fpoll) [data-a=player]').filter({hasText:info.name}).evaluateAll(els=>els.map(e=>e.dataset.v));
  assert(extra.length>0&&extra.every(id=>id===info.id),JSON.stringify(extra));
  await frame(p,'fan-board-'+w);
  // Keep the saved mail, then roll the original post out of the four-poll window.
  const action=await p.evaluate(({mid,thread})=>{
    const i=G.mail.findIndex(m=>m.id===mid),m=G.mail[i]=JSON.parse(JSON.stringify(G.mail[i]));
    for(let j=0;j<FP_KEEP;j++){G.day+=FP_BLK;fanPolls();}
    if(fanThreads().some(t=>t.id===thread))throw Error('old poll still on the board');
    A.openMail(mid);
    return mid+':'+m.acts.findIndex(a=>a.a==='fbOpen');
  },info);await settle(430);
  assert(await original.isDisabled());
  assert(await mail.locator('.ibm-act-state').filter({hasText:'원문 없음'}).isVisible());
  assert(await mail.locator('button').filter({hasText:'여론 현황'}).isEnabled());
  assert.equal(await mail.locator('.fcm').count(),0);
  const links=mail.locator(':is(.ibm-s,.mailbody) [data-a=player]').filter({hasText:info.name});
  assert.deepEqual(await links.evaluateAll(els=>els.map(e=>e.dataset.v)),[info.id,info.id]);
  if(phone)await links.first().tap();else await links.first().click();await settle(420);
  assert.equal(await p.evaluate(()=>String(UI.sheet)),info.id);
  await p.evaluate(()=>closeSheets());await settle(410);
  await p.evaluate(v=>A.mailAct(v),action);await settle(410);
  assert(await mail.isVisible());
  assert.equal(await p.locator('.gal-post').count(),0);
  await frame(p,'inbox-fan-expired-'+w);
  // A legacy message without an identity marker must not guess between namesakes.
  await p.evaluate(mid=>{const m=G.mail.find(v=>v.id===mid);m.body=m.body.replace(/\u2063[\u200b\u200c]+\u2064/g,'');render();},info.mid);
  await settle(350);assert.equal(await links.count(),0);assert(await original.isDisabled());
}

async function menu({page:p,settle}){
  await p.evaluate(()=>A.menu());await settle(400);
  const items='.menu-sheet :is(.menu-q,.menu-subs>button,.menu-h)';
  const total=await p.locator(items).count();
  assert(total>30,'no navigation items');
  for(const [w,h] of [[320,568],[390,844]]){
    await resize(p,w,h);
    const dims=await p.locator(items).evaluateAll(nodes=>{
      const r=n=>n.getBoundingClientRect(),small=nodes.filter(n=>n.offsetHeight<44||n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1);
      const row=nodes.find(n=>n.parentElement.matches('.menu-subs')&&n.nextElementSibling);
      return {total:nodes.length,short:small.map(e=>[e.innerText,e.clientWidth,e.scrollWidth,e.offsetHeight]),
        pair:r(row).top===r(row.nextElementSibling).top&&r(row).right<=r(row.nextElementSibling).left+1};
    });
    assert(dims.total===total&&dims.pair&&!dims.short.length,JSON.stringify(dims));
    await frame(p,'menu-'+w);
  }
  const target=p.locator('.menu-subs [data-a=go][data-v="transfer:fa"]').first();
  await target.tap();await settle(300);
  assert.equal(await p.evaluate(()=>UI.tab+':'+curSub('transfer')),'transfer:fa');
}
async function trade({page:p,settle}){
  await p.evaluate(()=>{UI.trade={tid:null,give:[],get:[],msg:'',seg:'bat',side:'get',sort:'cur'};A.go('trade:table');});
  await settle();
  await p.locator('main .tp-card').first().tap();await settle(500);
  const read=()=>p.evaluate(()=>{
    const pool=document.querySelector('.trade-phone-desk .trws'),host=pool.closest('.ws-scroll');
    const b=e=>e.getBoundingClientRect(),basket=b(document.querySelector('.trade-basket'));
    const head=b(document.querySelector('.tpool-head')),rows=pool.querySelectorAll('.trw');
    const more=[...pool.closest('.trade-pick-set').querySelectorAll('.pgr button')].at(-1);
    const top=Math.max(b(host).top,head.bottom);
    return {y:host.scrollTop,max:host.scrollHeight-host.clientHeight,height:host.clientHeight,
      rows:rows.length,first:b(rows[0]).top,last:b(rows[rows.length-1]).bottom,
      shown:[...rows].find(e=>b(e).bottom>top+12)?.querySelector('b').innerText,
      top,head:head.height,bottom:b(host).bottom,pager:more?b(more).bottom:0,bar:basket.top,
      overflow:host.scrollWidth-host.clientWidth,outer:!!host.parentElement.closest('.ws-scroll'),
      inner:[...pool.querySelectorAll('*'),pool].some(n=>n.clientHeight&&n.scrollHeight>n.clientHeight+1&&/auto|scroll/.test(getComputedStyle(n).overflowY))};
  });
  for(const [w,h] of [[320,568],[360,625],[844,390],[390,844]]){
    await resize(p,w,h);await settle(250);
    const a=await read();await frame(p,'trade-'+w);
    assert(a.rows>1&&!a.outer&&!a.inner&&a.overflow<=1&&a.height>150,JSON.stringify(a));
    assert.equal(await p.locator('.trade-pool-options select').count(),3);
    const host=p.locator('.trade-pick-set');
    if(w===390)continue;
    await host.evaluate(e=>{const x=e.closest('.ws-scroll');x.scrollTop=x.scrollHeight;});
    await settle(250);const end=await read();
    assert(end.y>=end.max-1&&end.last<=end.bottom+1&&end.pager<=end.bottom+1,JSON.stringify(end));
    await host.evaluate(e=>e.closest('.ws-scroll').scrollTop=0);await settle();
  }
  const before=await read();
  await swipe(p,150,711,0,-260);
  const mid=await read();
  assert(mid.y>before.y+100&&before.shown!==mid.shown&&Math.abs(mid.bar-before.bar)<2,JSON.stringify([before,mid]));
  await swipe(p,145,691,0,-340);const end=await read();
  assert(end.y>=end.max-3&&end.last<=end.bottom+1&&end.pager<=end.bottom+1,JSON.stringify(end));
  await frame(p,'trade-end');
  await swipe(p,160,330,0,160);
  const back=await read();assert(back.y<end.y-60&&back.shown!==end.shown,JSON.stringify([end,back]));
  const next=p.locator('.trade-pick-set .pgr [data-a=pgGo]').last();
  assert(await next.isEnabled());
  await next.tap();await settle(420);
  const page2=await read();
  assert(page2.first>=page2.top-2&&page2.first<page2.bottom-40&&page2.shown!==before.shown,JSON.stringify(page2));
  await frame(p,'trade-page2');
  const choose=p.locator('.trws .trw-b:not(:disabled)').first();
  await choose.tap();await settle(250);
  assert.equal(await p.evaluate(()=>UI.trade.get.length),1);
  const selected=await read();
  await p.locator('.trade-basket [data-a=tradeReview]').tap();await settle(350);
  assert.equal(await p.locator('.trade-phone-desk .tboard').count(),1);
  assert.equal(await p.locator('.trade-phone-flow').evaluate(e=>e.closest('.ws-scroll').scrollTop),0);
  await frame(p,'trade-review');
  await p.locator('.trade-basket [data-a=tradePick]').tap();await settle(350);
  const again=await read();
  assert(Math.abs(again.y-selected.y)<2,JSON.stringify([selected,again]));
  await p.locator('.trade-pool-options select[data-list-action=tsort]').selectOption('fut');await settle();
  assert.equal(await p.evaluate(()=>tsortOf('get')),'fut');
  await p.locator('#tpick [data-v="give:pit"]').tap();await settle();
  assert.deepEqual(await p.evaluate(()=>[UI.trade.side,UI.trade.seg,UI.trade.get.length]),['give','pit',1]);
  assert.equal(await p.locator('.trade-pool-options select').count(),1);
  await frame(p,'trade-give');
}
function setupFa(n=25){
 G.day=KD(11,20);G.rolled=G.year;G.last={y:G.year,order:[]};for(const t of G.teams)t.cash=100000;legTrack();UI.faSel=null;UI.faPos='all';UI.faPP='all';UI.it=UI.it||{};UI.it.fview='market';
 G.fa={pool:[],offers:{},ai:{},results:[],outN:{},cap:3,y0:G.year,open:true,closed:false,openDay:G.day-14,neg:{},mk:{}};
 withRng(46982,()=>{
  for(let i=0;i<n;i++){
   const p=newPlayer({age:27+i%9,isP:i%3===0,base:74-i%34,pot:80-i%33});p.team=null;p.foreign=null;p.faFrom=G.teams.filter(t=>t.id!==G.user)[i%5].id;
   p.faGrade=['A','B','C'][i%3];p.faPrevSal=1200-i;p.ask={annual:i===0?2750:Math.max(45,1490-i*51),years:4-i%4};p.ask0=p.ask.annual;p.mil={done:true};p.svc=9;p.agId=agInit().find(a=>a.act!==false).id;
   // A brand new free agent may have neither a first-team record nor
   // scouting coverage. Give this comparison set both, like a veteran FA.
   const h=lineFor(p,G.year,p.faFrom,'1군');
   Object.assign(h,p.isP?{g:16,outs:129,er:16,h:39}:{g:35,pa:113,ab:104,h:30,bb:9});
   p.proObs={[G.user]:3};
   if(i===2)p.name='라이넬 마르티네스';if(i===3)p.name='아주아주 긴 이름의 선수';
   const ag=agentOf(p);agRels(ag)[G.user]=30;G.fa.pool.push(p.id);
   G.fa.ai[p.id]=i%2?{[p.faFrom]:{annual:1100,years:4}}:{};if(i===1||i===4)G.fa.offers[p.id]={annual:600,years:4,rej:i===4};
   G.fa.neg[p.id]={mood:50,log:[],closed:false};G.fa.mk[p.id]={round:0,need:1,next:G.day,done:false};
  }
 });
 A.go('transfer:fa');
}
async function checkFaName(p,settle,scope,phone){
  const row=scope.locator('tbody tr[data-rowtap][data-a=faSel]').first();
  const player=row.locator('.m4-nm button[data-a=player]');
  const id=await row.getAttribute('data-v');
  assert.equal(await player.getAttribute('data-v'),id);
  if(phone)await player.tap();else await player.click();
  await settle(380);
  assert.deepEqual(await p.evaluate(()=>[String(UI.sheet),UI.faSel==null]),[id,true]);
  await p.evaluate(()=>{closeSheets();});await settle(360);
  assert.equal(await row.getAttribute('data-v'),id);
}
async function fa({page:p,settle}){
  await p.evaluate(setupFa,46);await settle(540);
  assert.deepEqual(await p.locator('.fab-h .pc-ov').evaluateAll(nodes=>[
    nodes.length>0,nodes.every(e=>getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)')
  ]),[true,true]);
  for(const [w,h] of [[320,568],[568,320],[360,625],[412,900],[390,844]]){
    await resize(p,w,h);await settle(180);
    await frame(p,'fa-'+w);
    if(w===320){
      const bar=p.locator('.fa-phone-market .market-tools');
      const checkBar=async()=>{
        const fit=await bar.evaluate(n=>{
          const b=e=>e.getBoundingClientRect();
          // The closed filter sheet also owns form fields outside the toolbar.
          const controls=[...n.querySelectorAll('.fbar-row select[data-list-action=faPos],.fbar-row .fbar-b,[data-a=faPhoneView]')].map(b);
          return controls.length===3&&controls.every(c=>c.width>=44&&c.left>=b(n).left-1&&c.right<=b(n).right+1&&
            Math.abs(c.top+c.height/2-b(n).top-b(n).height/2)<2);
        });
        assert(fit,'compact FA controls share one row');
      };
      await checkBar();
      const grade=bar.locator('select[data-list-action=faPos]'),toggle=bar.locator('[data-a=faPhoneView]');
      await grade.selectOption('gA');await settle(260);
      await toggle.tap();await settle(300);
      await checkBar();await frame(p,'fa-filtered-detail-'+w);
      await toggle.tap();await settle(300);
      await grade.selectOption('all');await settle(280);
    }
    const report=await p.evaluate(()=>{
      const panel=document.querySelector('.fa-phone-market'),deck=panel.closest('.ws-scroll'),list=panel.querySelector('.fa-phone-list');
      const rows=[...list.querySelectorAll('tbody [data-rowtap]')],b=e=>e.getBoundingClientRect(),bad=[];
      for(const row of rows){
        const player=G.players[row.dataset.v],label=row.querySelector('.fa-person'),cost=row.querySelector('.fa-ask');
        const rank=row.querySelector('.fa-grade'),btn=row.querySelector('[data-a=faSel]');
        const nodes=[label,label.querySelector('b'),cost,rank,btn,...row.querySelectorAll('td,.fa-skill,.fa-flags')];
        if(nodes.some(e=>e.scrollWidth>e.clientWidth+1||b(e).right>b(deck).right+1||b(e).left<b(deck).left-1||b(e).bottom>b(row).bottom+1)||
           !label.textContent.includes(player.name)||!label.textContent.includes(posLabel(player))||
           !label.textContent.includes(player.age+'세')||!cost.textContent.includes(player.ask.years+'년 연 '+money(player.ask.annual))||
           !rank.textContent.includes(player.faGrade)||!rank.getAttribute('data-tip')||!row.querySelector('.fa-skill .rc')||
           !row.querySelector('.fa-skill .pst')||row.querySelector('.fa-skill .rc.q')){
          bad.push([player.name,label.innerText,cost.innerText,row.querySelector('.fa-skill').innerText,
            nodes.map(e=>[e.className,e.clientWidth,e.scrollWidth,b(e).bottom-b(row).bottom])]);
        }
      }
      return {n:rows.length,max:deck.scrollWidth-deck.clientWidth,list:list.scrollWidth-list.clientWidth,bad:bad.slice(0,1),
        height:deck.clientHeight,inner:panel.scrollHeight-panel.clientHeight,
        status:[...list.querySelectorAll('.fa-flag')].map(e=>e.textContent),own:list.scrollHeight-list.clientHeight};
    });
    assert.equal(report.n,46);assert(report.status.includes('제시함')&&report.status.includes('거절됨'));
    assert(report.height>=135&&report.inner<=1,JSON.stringify(report));
    assert(report.max<=1&&report.list<=1&&report.own<=1&&!report.bad.length,JSON.stringify(report));
    if(w===568){
      await swipe(p,130,h-68,0,-85);
      assert(await p.locator('.fa-phone-market').evaluate(n=>n.closest('.ws-scroll').scrollTop>35));
      await p.locator('.fa-phone-market').evaluate(n=>{n.closest('.ws-scroll').scrollTop=0;});
    }
  }
  const snap=()=>p.evaluate(()=>{
    const market=document.querySelector('.fa-phone-market'),s=market.closest('.ws-scroll');
    return [s.scrollTop,s.scrollHeight-s.clientHeight,s.getBoundingClientRect().top];
  });
  const first=await snap();await swipe(p,107,689,0,-238);
  const down=await snap();assert(down[0]>first[0]+100&&down[2]===first[2],JSON.stringify([first,down]));
  const head=await p.locator('.fa-phone-list thead th').first().evaluate(th=>th.getBoundingClientRect().top-th.closest('.ws-scroll').getBoundingClientRect().top);
  assert(Math.abs(head)<2,'FA table lost its heading at '+head);
  await swipe(p,128,342,0,158);const back=await snap();assert(back[0]<down[0]-70);
  const panel=p.locator('.fa-phone-market'),rows=panel.locator('tbody [data-rowtap]');
  const jump=p.locator('.stk-jump button').filter({hasText:'전체 FA'}).first();
  if(await jump.count()){await jump.tap();await settle(720);}
  await panel.locator('[data-a=faPhoneView]').tap();await settle(320);
  assert.equal(await panel.locator('.fa-phone-list').count(),0);
  assert.equal(await rows.count(),46);
  assert((await panel.locator('thead th').count())>4);
  await frame(p,'fa-detail');
  const wide=panel.locator('.m4-w');
  const snapWide=()=>wide.evaluate(s=>{
    const b=e=>e.getBoundingClientRect(),row=s.querySelector('tbody tr');
    const [number,status,name]=[...row.cells].map(b);
    const btn=b(row.querySelector('button[data-a=faSel]'));
    return {x:s.scrollLeft,max:s.scrollWidth-s.clientWidth,pin:number.left-b(s).left,
      seams:[status.left-number.right,name.left-status.right],action:[btn.left-name.right,b(s).right-btn.right],
      page:s.closest('.ws-scroll').scrollTop,pan:getComputedStyle(s).overscrollBehaviorX};
  });
  const start=await snapWide();
  assert(start.max>0&&start.pan==='none',JSON.stringify(start));
  await swipe(p,322,441,-210,0);
  const mid=await snapWide();assert(mid.x>100&&mid.page===start.page,JSON.stringify(mid));
  await wide.evaluate(s=>{s.scrollLeft=s.scrollWidth;});await settle(100);
  const end=await snapWide();
  assert(end.action.every(n=>n>=-1)&&Math.abs(end.x-end.max)<=1,JSON.stringify(end));
  for(const at of [start,mid,end])assert([at.pin,...at.seams].every(n=>Math.abs(n)<=1),JSON.stringify(at));
  await frame(p,'fa-detail-end');
  await checkFaName(p,settle,wide,true);
  await panel.locator('[data-a=faPhoneView]').tap();await settle(330);
  await panel.locator('select[data-list-action=faPos]').selectOption('P');await settle(240);
  assert(await rows.count()>0&&await rows.count()<46);
  assert(await rows.evaluateAll(nodes=>nodes.every(e=>G.players[e.dataset.v].isP)));
  await panel.locator('select[data-list-action=faPos]').selectOption('all');await settle(280);
  const last=rows.last(),id=await last.getAttribute('data-v');
  await last.locator('[data-a=faSel]').tap();await settle(570);
  const room=p.locator('.faroom');
  assert.equal(await p.evaluate(()=>String(UI.faSel)),id);
  const top=await room.evaluate(e=>e.getBoundingClientRect().top-e.closest('.ws-scroll').getBoundingClientRect().top);
  assert(Math.abs(top)<4,'room outside scroll owner '+top);
  await frame(p,'fa-negotiation');
  await room.locator('header [data-a=faSel]').tap();await settle(450);
  assert.equal(await p.evaluate(()=>UI.faSel),null);
  const visible=await last.evaluate(e=>{
    const s=e.closest('.ws-scroll'),b=n=>n.getBoundingClientRect();
    const th=b(e.closest('table').querySelector('th'));
    return [b(e).top-Math.max(b(s).top,th.bottom),b(s).bottom-b(e).bottom];
  });
  assert(visible.every(n=>n>=-2),'lost selected player on return '+JSON.stringify(visible));
  await frame(p,'fa-return');
  await last.locator('.fa-person').tap();await settle(400);
  assert.equal(await p.evaluate(()=>String(UI.sheet)),id);
  // Also exercise the opposite case without unmasking any unknown rating.
  await p.evaluate(id=>{
    closeSheets();
    G.scouts=G.scouts.filter(s=>s.role!=='pro');
    const player=G.players[id];
    player.hist=[];player.proObs={};
    render();
  },id);
  await settle(380);
  const unknown=panel.locator('tbody [data-rowtap][data-v="'+id+'"]');
  const hidden=await unknown.evaluate(row=>{
    const report=scoutReport(G.players[row.dataset.v]);
    return [report.cur,report.ofp,row.querySelector('.fa-skill .rc.q')?.textContent,
      row.querySelector('.fa-skill .muted')?.textContent,!!row.querySelector('.pst')];
  });
  assert.deepEqual(hidden,[null,null,'-','?',false]);
}
async function filters({page:p,settle}){
  await p.evaluate(()=>{UI.seg='bat';A.go('roster:list');A.rsort('cur');});await settle(420);
  for(const [w,h] of [[1100,720],[1280,768],[1366,768],[1920,1080]]){
    await resize(p,w,h);
    const fields=await p.locator('.roster-fbar .fbar-row select').evaluateAll(nodes=>nodes.map(e=>{
      const c=getComputedStyle(e),r=document.createElement('span');
      document.body.append(r);r.style.cssText='position:fixed;left:-1500px;visibility:hidden;white-space:pre;width:max-content';
      for(const k of ['fontFamily','fontSize','fontWeight','fontKerning','letterSpacing','wordSpacing','fontStretch'])r.style[k]=c[k];
      const longest=Math.max(...[...e.options].map(o=>{r.innerText=o.text;return r.offsetWidth;}));
      r.remove();return {action:e.dataset.listAction,selected:e.selectedOptions[0].text,
        free:e.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)-longest};
    }));
    assert(fields.some(f=>f.selected==='포지션 전체')&&fields.length===3,JSON.stringify(fields));
    assert(fields.every(f=>f.free>=20),'native arrow room '+w+' '+JSON.stringify(fields));
    await frame(p,'filters-'+w);
  }
  await p.locator('.roster-fbar select[data-list-action=rpos]').selectOption('IF');await settle();
  assert.equal(await p.evaluate(()=>UI.rpos.bat),'IF');
  await p.locator('.roster-fbar select[data-list-action=rpos]').selectOption('all');await settle();
  assert.equal(await p.evaluate(()=>UI.rpos.bat),'all');
}

function colors(){
  const root=getComputedStyle(document.documentElement),css=k=>root.getPropertyValue('--'+k).trim();
  const nav=[...document.querySelectorAll('#app :is(.fmtop,.top,.fm2,.fm-sub,nav.subtabs,.fmside,nav.bnav)')].filter(n=>n.offsetWidth&&n.offsetHeight);
  const c=document.createElement('span');c.style.color=css('fr-head');document.body.append(c);
  const head=getComputedStyle(c).color;c.remove();
  const expected=e=>{
    if(foSkin()!=='team')return head;
    if(e.matches('.fm2,.fm-sub,nav.subtabs'))return 'rgb(26, 35, 44)';
    if(e.matches('.fmside'))return 'rgb(11, 17, 22)';
    if(e.matches('.bnav'))return 'rgb(10, 15, 19)';
    return head;
  };
  return {key:foSkin(),club:foSkinClub,main:css('go'),bg:css('fr-head'),ink:css('go-ink'),
    fields:[...document.querySelectorAll('.fo-custom-fields input')].map(e=>e.value),
    nav:nav.map(e=>e.className),mismatch:nav.filter(e=>getComputedStyle(e).backgroundColor!==expected(e)).map(e=>[e.className,getComputedStyle(e).backgroundColor,expected(e)]),
    stored:localStorage.getItem(FO_SKIN_KEY),saved:foSkinReadColors(localStorage.getItem(FO_SKIN_COLORS))};
}
async function palette({page:p,settle}){
  const w=p.viewportSize().width;
  const active=await p.evaluate(()=>{
    const sample=document.createElement('span');sample.style.color='var(--fr-open)';document.body.append(sample);
    const expected=getComputedStyle(sample).color;sample.remove();
    const nodes=[...document.querySelectorAll('#app :is(.fmside,.subtabs,.bnav) button.on')].filter(n=>n.offsetWidth&&n.offsetHeight);
    return {expected,selected:nodes.map(n=>[n.textContent.trim(),getComputedStyle(n).backgroundColor])};
  });
  assert(active.selected.length>=2&&active.selected.every(([,value])=>value===active.expected),JSON.stringify(active));
  await p.evaluate(()=>{A.go('cfg:set');if(innerWidth<1100)A.itab('setg:view');});
  await settle(370);
  const read=()=>p.evaluate(colors), choose=key=>p.locator('.fo-skin[data-v="'+key+'"]').click();
  const field=k=>p.locator('input[type=text][data-skin-color="'+k+'"]');
  const first=await read();
  assert(first.key==='team'&&first.stored===null&&first.main===first.club.main,JSON.stringify(first));
  assert(first.nav.some(n=>n.includes(w===390?'bnav':'fmside'))&&first.nav.length>=3,JSON.stringify(first));
  assert.deepEqual(first.mismatch,[]);
  await frame(p,'team-'+w);
  const standalone=await p.evaluate(()=>{
    const before=JSON.stringify(G);
    const main=()=>getComputedStyle(document.documentElement).getPropertyValue('--go').trim();
    setTeamVars(null);const fallback=main();
    setTeamVars({...team(G.user),logo:{c1:'#fefefe',c3:'#151525'}});
    const changed=main();
    setTeamVars(team(G.user));
    return [fallback,changed,main(),JSON.stringify(G)===before];
  });
  assert.deepEqual(standalone,['#255fcc','#fefefe',first.main,true]);
  await choose('custom');await settle();
  for(const [k,value] of [['main','#FFE033'],['bg','#101820']]){
    await field(k).fill(value);await field(k).press('Tab');await settle();
  }
  const custom=await read();
  assert.equal(custom.key,'custom');assert.equal(custom.stored,'custom');
  assert.equal(custom.main,'#ffe033');assert.equal(custom.ink,'#000000');assert.equal(custom.bg,'#101820');
  assert.deepEqual(custom.saved,{main:custom.main,bg:custom.bg});
  assert.deepEqual(custom.fields,[custom.main,custom.main,custom.bg,custom.bg]);
  assert.deepEqual(custom.mismatch,[]);
  await frame(p,'custom-'+w);
  await field('bg').fill('#12x');await field('bg').press('Tab');await settle();
  assert.deepEqual((await read()).fields,custom.fields);
  await p.locator('input[type=color][data-skin-color=main]').evaluate(e=>{
    e.value='#061020';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));
  });
  await settle();
  const dark=await read();
  assert.equal(dark.ink,'#ffffff');assert.equal(dark.saved.main,'#061020');
  await p.evaluate(()=>setTeamVars(null));
  assert.equal((await read()).main,dark.main);
  await p.evaluate(()=>setTeamVars(team(G.user)));
  await choose('team');assert.equal((await read()).main,first.main);
  await choose('custom');assert.deepEqual((await read()).fields,dark.fields);
  await p.locator('[data-a=foSkinFromTeam]').click();
  assert.deepEqual((await read()).saved,first.club);
  await p.evaluate(()=>{
    const update=(key,newValue)=>dispatchEvent(new StorageEvent('storage',{key,newValue}));
    update(FO_SKIN_COLORS,JSON.stringify({main:'#002288',bg:'#ccccee'}));
    update(FO_SKIN_KEY,'custom');
  });
  const synced=await read();
  assert.equal(synced.main,'#002288');assert.notEqual(synced.bg,'#ccccee');
  assert.deepEqual(synced.mismatch,[]);
  await p.evaluate(()=>dispatchEvent(new StorageEvent('storage',{key:FO_SKIN_COLORS,newValue:'{"main":"url(X)","bg":"#000000"}'})));
  assert.equal((await read()).key,'team');
  await choose('team');
}


// Exercise the same team logo, list thumbnail, profile crop and cache used in a game.
async function portrait({page:p,settle}){
  await p.evaluate(()=>{
    const q=domestic(8).find(q=>!q.foreign&&!q.persona&&!G.fam?.[q.id]&&!face17SignedDefault(q));
    window.picked1214=q.id;q.age=39;
    face6Idx(q);(G.f6u??={})[q.id]=true;G.f6[q.id]=285;G.f6r['8:285']=q.id;
    if(face6Idx(q)!==285)throw Error('unexpected template');
    A.player(q.id);
  });
  await settle(720);
  const w=p.viewportSize().width;
  await screen(p,'portrait-original-'+w);
  let previous='';
  for(const shade of ['#00ff84','#ff00fc',null]){
    await p.evaluate(shade=>{
      const c=document.createElement('canvas');c.width=c.height=64;
      const g=c.getContext('2d');g.fillStyle=shade||'#000000';
      for(let i=0;i<10;i++){
        const a=.2*Math.PI*i-Math.PI/2,r=i%2?15:31;
        g.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r);
      }
      g.fill();
      const err=setTeamLogo(8,shade?{c1:'#1a3053',img:c.toDataURL()}:{img:null});
      if(err)throw Error(err);
      render();face6Src(G.players[window.picked1214]);
    },shade);
    await settle(510);
    await p.waitForFunction(()=>{
      const small=face6Src(G.players[window.picked1214]);
      const a=F6B.get(small);if(!a||a.c!==285)return false;
      const large=faceBust(small);
      return large&&large!==small&&F6C.get('B'+faceKeyOf(a))?.done;
    },null,{timeout:60000});
    await settle(300);
    const state=await p.evaluate(async shade=>{
      const player=G.players[window.picked1214],thumb=face6Src(player),bust=faceBust(thumb);
      const a=F6B.get(thumb),key=faceKeyOf(a);
      const measure=async src=>{
        const im=new Image();im.src=src;await im.decode();
        const c=document.createElement('canvas'),n=im.naturalWidth;c.width=c.height=n;
        const g=c.getContext('2d');g.drawImage(im,0,0);
        const px=g.getImageData(0,0,n,n).data;
        let green=0,violet=0,low=0;
        for(let k=0;k<px.length;k+=4){
          if(px[k]<25&&px[k+1]>230&&px[k+2]>85&&px[k+2]<180)green++;
          else if(px[k]>230&&px[k+1]<25&&px[k+2]>230)violet++;
          else continue;
          low=Math.max(low,Math.floor(k/(n*4))/n);
        }
        return {n,green,violet,low};
      };
      const displayed=[...document.images].some(img=>img.offsetWidth&&[thumb,bust].includes(img.src));
      return {key,displayed,tag:a.l||'',expected:clubLogoTag(8),small:await measure(thumb),big:await measure(bust)};
    },shade);
    assert.equal(state.tag,state.expected);
    assert.notEqual(state.key,previous);previous=state.key;
    assert(state.displayed&&state.big.n>=464,'photo not shown '+JSON.stringify(state));
    for(const m of [state.small,state.big]){
      assert(m.low<=.24&&((m.green>5)===(shade==='#00ff84'))&&((m.violet>5)===(shade==='#ff00fc')),JSON.stringify(state));
    }
    await screen(p,'portrait-'+(shade||'clear')+'-'+w);
  }
}

function readRoster(){
  const t=document.querySelector('.roster-list .rt-slot'),s=t.closest('.ws-scroll')||t.parentElement;
  const r=t.querySelector('tbody tr.click'),b=e=>e.getBoundingClientRect();
  const q=e=>e?getComputedStyle(e):null,first=sel=>r?.querySelector(sel);
  const player=first('.rt-player-name'),mark=first('.rtc-cur .rc')||first('.rtc-cur b')||first('.rtc-cur');
  const groups=[...t.querySelectorAll('.rt-section th')].map(h=>{
    const label=h.querySelector('span');
    return [h.textContent,Number(h.querySelector('small').textContent.replace(/\D/g,'')),
      h.closest('tbody').querySelectorAll('tr.click').length,h.colSpan,b(label).left-b(s).left,b(label).right-b(s).right];
  });
  const rows=[...t.querySelectorAll('tbody tr.click')];
  return {classic:t.classList.contains('rt-classic'),group:groups,count:t.tHead.rows[0].cells.length,
    height:r?b(r).height:0,rows:rows.map(e=>e.dataset.v),name:parseFloat(q(player)?.fontSize),score:parseFloat(q(mark)?.fontSize),
    head:b(t.tHead.rows[0].cells[0]).top-b(s).top,pin:r?b(r.cells[0]).left-b(s).left:null,
    slot:r?b(r.cells[1]).left-b(r.cells[0]).right:null,
    x:s.scrollLeft,maxX:s.scrollWidth-s.clientWidth,y:s.scrollTop,maxY:s.scrollHeight-s.clientHeight,
    last:rows.length?b(rows.at(-1)).bottom-b(s).bottom:null,over:rows.filter(e=>e.cells.length!==t.tHead.rows[0].cells.length).length,
    view:document.querySelector('.roster-fbar select[data-list-action=rviewMode]')?.value,
    keys:[...t.tHead.rows[0].cells].map(c=>c.dataset.v||c.className),rcols:localStorage.getItem('danjang-rcols')};
}
async function phoneClassic({page:p,settle}){
  const read=()=>p.evaluate(readRoster);
  const filters=p.locator('.roster-fbar .fbar-b[data-a=fbarTog]:visible').first();
  const mode=p.locator('.roster-fbar select[data-list-action=rviewMode]:visible').first();
  const scope=p.locator('.roster-fbar select[data-list-action=rscope]:visible').first();
  const choose=async v=>{
    if(!await mode.count()){await filters.tap();await settle(360);}
    if(v==='classic')await frame(p,'phone-classic-filter');
    await mode.selectOption(v);await settle(380);
    if(await mode.count()&&await filters.getAttribute('aria-expanded')==='true'){await filters.tap();await settle();}
  };
  const scroll=async (left,top=0)=>{
    await p.locator('table.rt-slot').evaluate((t,[x,y])=>{
      const s=t.closest('.ws-scroll')||t.parentElement;
      const heading=[...t.querySelectorAll('.rt-section th')].find(h=>h.textContent.startsWith('2군'));
      s.scrollLeft=x;
      s.scrollTop=y==='second'&&heading?s.scrollTop+heading.getBoundingClientRect().top-s.getBoundingClientRect().top-s.clientHeight*.38:y;
    },[left,top]);await settle(280);return read();
  };
  const check=s=>{
    assert(s.classic&&s.height>=48&&s.name>=15&&!s.over,JSON.stringify(s));
    assert(s.group.length&&s.group.every(([name,n,actual,span,x,end])=>n>0&&n===actual&&span===s.count&&x>=0&&end<=1),JSON.stringify(s.group));
    assert.equal(s.rows.length,new Set(s.rows).size);
    assert(Math.abs(s.pin)<2&&Math.abs(s.slot)<2&&Math.abs(s.head)<2,JSON.stringify(s));
  };
  await p.evaluate(()=>{UI.rlayout='table';UI.rscope='one';UI.rs={};UI.seg='bat';rosterClassic(false);A.go('roster:list');});await settle();
  await scope.selectOption('all');await settle(380);
  const simple=await read();assert(!simple.classic&&simple.group.length===1&&simple.group[0][0].startsWith('2군')&&simple.height===44);
  assert(await p.locator('.rt-phone .rt-break').count()>=2);
  assert(await p.locator('.rt-phone [data-status=second]').count()>0);
  await p.locator('table.rt-phone').evaluate(t=>{
    const first=t.querySelector('[data-status=second]'),s=t.closest('.ws-scroll')||t.parentElement;
    s.scrollTop=first.getBoundingClientRect().top-s.getBoundingClientRect().top-s.clientHeight*.41;
  });await settle(300);await frame(p,'phone-compact-second');
  await choose('classic');
  const initial=await scroll(0);check(initial);
  assert.deepEqual(initial.rows,simple.rows);assert.deepEqual(initial.keys,simple.keys);
  assert(initial.group.some(([g])=>g.includes('1군 주전'))&&initial.group.some(([g])=>g.includes('1군 백업')));
  await frame(p,'phone-classic-bat');
  const mainKey=await p.evaluate(()=>localStorage.getItem('fronttime-roster-classic'));
  assert.equal(await p.evaluate(()=>localStorage.getItem('fronttime-roster-classic-mobile')),'1');
  for(const type of ['bat','pit']){
    if(type==='pit'){await p.locator('.rseg [data-a=seg][data-v=pit]:visible').first().tap();await settle();}
    const first=await scroll(0,'second');check(first);
    assert(first.group.some(([name])=>name.startsWith('2군')));
    if(type==='pit')assert(first.group.some(([g])=>g.includes('선발'))&&first.group.some(([g])=>g.includes('불펜')));
    await frame(p,'phone-classic-'+type+'-second');
    const end=await scroll(9999,'second');check(end);
    assert(end.maxX>10&&Math.abs(end.x-end.maxX)<2);
    assert(first.group.every((g,i)=>Math.abs(g[4]-end.group[i][4])<2));
    await frame(p,'phone-classic-'+type+'-side');
    const bottom=await scroll(9999,9999);check(bottom);assert(bottom.last<2);
    await scroll(0);
    await p.locator('.rt-phone thead .rtc-cur').tap();await settle(400);
    const sorted=await read();assert(sorted.classic&&!sorted.group.length);
    assert.deepEqual([...sorted.rows].sort(),[...first.rows].sort());
    assert(await p.locator('table.rt-phone [data-status=second]').count()>0);
    await p.locator('.rt-sort [data-a=rsort]').tap();await settle();
    assert.deepEqual((await read()).rows,first.rows);
  }
  await p.evaluate(()=>{
    const list=(G.teams[G.user]&&playersOf(G.user)||[]).filter(p=>p.isP&&!p.foreign&&!isAway(p)&&!p.injOut);
    const [a,b]=list.slice(-2);a.mil={from:G.day-5,until:G.day+140,unit:'현역'};b.joinY=G.year+1;render();
  });await settle(330);
  for(const [w,h] of [[320,568],[412,915],[390,844]]){
    await resize(p,w,h);
    const g=await scroll(0,'second');check(g);
    for(const key of ['군 복무','입단 예정','2군'])assert(g.group.some(([name])=>name.includes(key)),JSON.stringify(g.group));
    await frame(p,'phone-classic-special-'+w);
  }
  await p.evaluate(()=>{delete UI._rosterClassicMobile;render();});await settle();check(await read());
  await choose('table');
  assert.equal(await p.evaluate(()=>localStorage.getItem('fronttime-roster-classic-mobile')),null);
  assert.equal(await p.evaluate(()=>localStorage.getItem('fronttime-roster-classic')),mainKey);
  assert(!(await read()).classic);
  await frame(p,'phone-compact-restored');
}


async function classic({page:p,settle}){
  const read=()=>p.evaluate(readRoster);
  const pick=async key=>{
    await p.locator('.roster-fbar select[data-list-action=rviewMode]:visible').first().selectOption(key);
    await settle(450);
  };
  const check=g=>{
    assert(g.classic&&g.view==='classic'&&!g.over&&g.name>=14&&g.score>=13&&g.height>=38&&g.height<=50,JSON.stringify(g));
    assert(g.group.length&&g.group.every(([name,n,actual,span,x,end])=>n===actual&&n>0&&span===g.count&&x>=0&&end<=1),JSON.stringify(g.group));
    assert.equal(g.rows.length,new Set(g.rows).size);
  };
  await p.evaluate(()=>{localStorage.removeItem('fronttime-roster-classic');delete UI._rosterClassic;UI.rlayout='table';A.go('roster:list');});await settle(450);
  const before=await read();assert(!before.classic&&!before.group.length);
  await pick('classic');
  const first=await read();check(first);
  assert.deepEqual(first.keys,before.keys);assert.deepEqual(first.rows,before.rows);
  assert.equal(first.rcols,before.rcols);assert(first.group.some(([g])=>g.includes('주전')));
  assert(first.height>before.height&&first.name>before.name&&first.score>before.score);
  assert.equal(await p.locator('.roster-fbar .fbar-n').count(),0);
  await frame(p,'classic-default');
  await p.locator('table.rt-classic thead [data-a=rsort][data-v=cur]').click();await settle(420);
  const sorted=await read();assert(sorted.classic&&!sorted.group.length);
  assert.deepEqual([...sorted.rows].sort(),[...first.rows].sort());
  await p.locator('.rt-sort [data-a=rsort]').click();await settle(420);
  check(await read());assert.deepEqual((await read()).rows,first.rows);
  const row=p.locator('table.rt-classic tr[data-rowtap]').first();
  await row.locator('.rt-player-name').click();await settle(440);
  assert.equal(await p.evaluate(()=>String(UI.sheet)),first.rows[0]);
  await p.evaluate(()=>closeSheets());await settle(400);
  await p.locator('.roster-actions .rseg [data-v=pit]').click();await settle(420);
  // An injury changes rotation order. Compare the same pitching staff before
  // and after clearing filters, with the test injury already applied.
  const injured=await p.evaluate(()=>{
    const id=document.querySelector('.rt-classic tbody tr[data-rowtap]').dataset.v;
    Object.assign(G.players[id],{name:'라이넬 마르티네스',injOut:388});
    delete UI._rosterClassic;render();return id;
  });await settle(460);
  const pit=await read();check(pit);assert(pit.group.some(([g])=>g.includes('선발')));
  const injuryRow=p.locator('table.rt-classic tr[data-v="'+injured+'"]');
  assert.match(await injuryRow.innerText(),/라이넬 마르티네스/);
  assert.match(await injuryRow.innerText(),/부상 388일/);
  await p.locator('.roster-fbar select[data-list-action=rscope]:visible').first().selectOption('all');await settle(420);
  for(const [w,h] of [[1100,680],[1366,768],[1920,1080]]){
    await resize(p,w,h);
    const edge=async(left,top)=>{
      await p.locator('table.rt-classic').evaluate((el,[x,y])=>{
        const s=el.closest('.ws-scroll')||el.parentElement;s.scrollLeft=x;s.scrollTop=y;
      },[left,top]);await settle(250);
      const m=await read();check(m);
      assert(Math.abs(m.pin)<2&&Math.abs(m.slot)<2&&Math.abs(m.head)<2,JSON.stringify(m));
      return m;
    };
    const start=await edge(0,0);assert(start.group.some(([g])=>g.includes('2군')));
    await frame(p,'classic-pitchers-'+w);
    const end=await edge(10000,10000);
    assert(end.last<2&&Math.abs(end.x-end.maxX)<2&&Math.abs(end.y-end.maxY)<2);
    assert(start.group.every((g,i)=>Math.abs(g[4]-end.group[i][4])<2));
    await frame(p,'classic-end-'+w);
  }
  await resize(p,390,844);
  assert.equal(await p.locator('.rt-classic').count(),0,'desktop choice must not switch the phone view');
  assert(await p.locator('.roster-list .rt-phone').isVisible());
  await frame(p,'classic-phone-unchanged');
  await resize(p,1366,768);check(await read());
  await pick('rate');assert.equal(await p.locator('.rt-classic').count(),0);
  await p.locator('.roster-fbar .fbar-b[data-a=fbarTog]').click();await settle(420);
  await p.locator('[data-a=fbarReset][data-v=roster]:visible').click();await settle(420);
  const reset=await read();check(reset);
  assert.deepEqual(reset.rows,pit.rows);
  assert.equal(await p.locator('.roster-fbar .fbar-n').count(),0);
  const toggle=p.locator('.roster-fbar [data-a=fbarTog][aria-expanded=true]');
  if(await toggle.count()){await toggle.click();await settle(420);}
  await pick('table');
  await p.evaluate(()=>{delete UI._rosterClassic;render();});await settle();
  const after=await read();assert(!after.classic&&!after.group.length&&after.height===before.height);
  assert.equal(after.rcols,before.rcols);
  assert.equal(await p.evaluate(()=>localStorage.getItem('fronttime-roster-classic')),null);
}
async function desktop({page:p,settle}){
  await p.evaluate(setupFa,46);await settle(520);
  assert.equal(await p.locator('.fa-phone-list').count(),0);
  assert(await p.locator('[data-a=faSel]').count()>=20);
  await frame(p,'fa-pc');
  await checkFaName(p,settle,p.locator('.tf-fa'),false);
  await p.evaluate(()=>{
    UI.trade={tid:G.teams.find(t=>t.id!==G.user).id,give:[],get:[],msg:'',seg:'bat',side:'get',sort:'cur'};
    A.go('trade:table');
  });
  await settle(540);
  assert.equal(await p.locator('.trade-phone-desk').count(),0);
  await frame(p,'trade-pc');
}
async function suite(ctx,w,h,tests){
  const {page:p,settle,errors}=ctx;
  p.setDefaultTimeout(16000);
  await p.evaluate(()=>{window.clean1214=JSON.stringify(G);});
  for(const [name,test] of Object.entries(tests)){
    if(!run(name))continue;
    console.log('checking',w,name);
    try{
      await p.setViewportSize({width:w,height:h});
      await p.evaluate(()=>{
        closeSheets();G=JSON.parse(window.clean1214);worldReset();UI.title=false;
        UI.trade=null;UI.faSel=null;UI.workspaceScroll={};UI.rs={};UI.seg='bat';
        UI.rscope='one';UI.faPhoneDetail=false;A.go('roster:list');
      });
      await settle(350);
      await test(ctx);
      assert.deepEqual(errors,[]);
      console.log('PASS',w,name);
    }catch(e){
      process.exitCode=1;
      console.error('FAIL',w,name,e.stack,errors.splice(0));
      await screen(p,'error-'+w+'-'+name).catch(()=>{});
    }
  }
}
async function depthFlow({page:p,settle}){
  await p.evaluate(()=>{UI.rlayout='table';UI.seg='bat';UI.rscope='one';depthCards('list');A.go('roster:list');});await settle();
  const click=async sel=>{await p.locator(sel).first().click();await settle(420);};
  await click('[data-a=rShowFarm]');
  const s=await p.evaluate(readRoster);
  assert(s.group.some(([g,n,count])=>g.startsWith('2군')&&n===count&&n>0));
  assert.equal(s.rows.length,new Set(s.rows).size);
  await p.evaluate(()=>A.rscope('one'));await settle();
  await click('[data-a=rosterCard]');
  assert.equal(await p.locator('[data-milp],.stk-jump:visible').count(),0);
  assert(await p.evaluate(()=>{
    const cards=['1군 야수·투수진','2군 야수','2군 투수'].map(v=>document.querySelector('[data-wsl="'+v+'"]'));
    const sc=cards[0].closest('.ws-scroll');
    return sc&&cards.every((c,i)=>c.closest('.ws-scroll')===sc&&(!i||c.getBoundingClientRect().top>cards[i-1].getBoundingClientRect().top));
  }));
  for(const v of ['2군 투수','1군 야수·투수진']){
    await click('.depth-nav [data-v="'+v+'"]');
    assert(await p.locator('[data-wsl="'+v+'"] h2').first().evaluate(e=>e.getBoundingClientRect().top>=0&&e.getBoundingClientRect().bottom<innerHeight));
  }
  await click('[data-a=depthCards]');assert(await p.locator('[data-milp]').count());
  await click('[data-a=depthCards]');assert.equal(await p.locator('[data-milp]').count(),0);
}
async function customWatch({page:p,settle}){
  await p.evaluate(()=>{UI.rlayout='table';UI.seg='bat';UI.rscope='all';A.go('roster:list');});await settle();
  if(p.viewportSize().width<700){
    for(const seg of ['bat','pit']){
      await p.evaluate(seg=>{UI.seg=seg;render();A.rcolReset();A.rcolTg('org');},seg);await settle();
      const t=p.locator('table.rt-phone');
      assert(await t.locator('td.rtc-org').count());
      assert.equal(await t.locator('td:is(.rtc-pos,.rtc-age,.rtc-no)').count(),0);
      assert(await t.locator('.rt-info').count());
      await t.locator('td.rtc-org').first().scrollIntoViewIfNeeded();await settle();
      await screen(p,'org-'+seg);
      await p.evaluate(()=>A.rcolTg('age'));await settle();
      assert.equal(await t.locator('.rt-info').first().innerText().then(x=>x.includes('세')),false);
      await p.evaluate(()=>A.rcolReset());await settle();
    }
  }
  await p.evaluate(()=>{
    const a=trimPool();
    a[0].draft={y:2023,rd:3};a[1].draft={y:2021,rd:0,terr:true};a[2].draft={y:2020,rd:0,pri:true};
    A.trimOn();
  });await settle();
  const tags=await p.locator('.trim-draft').allTextContents();
  for(const k of ['2023 3라운드','2021 1차 지명','2020 우선지명'])assert(tags.includes(k),tags.join(','));
  await p.locator('.tgrid .trim-draft').first().scrollIntoViewIfNeeded();await settle();
  await screen(p,'trim-'+p.viewportSize().width);
  const ids=await p.evaluate(()=>{
    A.trimClose();
    const ps=G.wps.L.filter(e=>e.lg!=='MLB'&&!e.ret&&!e.out);
    const players=[ps.find(e=>e.P),ps.find(e=>!e.P&&e.ps==='SS')];
    G.ovw=players.map(e=>({id:e.i,nm:e.n,since:G.day,h:[]}));
    A.obsOpen('ow');
    return players.map(e=>String(e.i));
  });await settle();
  const select=p.locator('select[data-a=obsPos]');
  for(const [k,i] of [['P',0],['IF',1],['SS',1]]){
    await select.selectOption(k);await settle();
    const name=p.locator('.obs-list .candidate-name:visible');
    assert.equal(await name.count(),1);
    assert.equal(await name.getAttribute('data-v'),ids[i]);
  }
  await select.selectOption('all');await settle();
  await p.locator('.obs-list [data-a=obsSel][data-v="'+ids[1]+'"]:visible').click();await settle();
  assert.equal(await p.evaluate(()=>String(UI.obsSel)),ids[1]);
  await screen(p,'watch-'+p.viewportSize().width);
  await p.locator('.obs-list .candidate-name[data-v="'+ids[0]+'"]:visible').click();await settle();
  assert.equal(await p.evaluate(()=>UI.person),'ovp:'+ids[0]);
}
const devices=[[390,844,{depthFlow,palette,roster,phoneClassic,satisfaction,inboxNames,insets,menu,trade,fa,portrait,customWatch}],[1366,768,{depthFlow,nav:palette,filters,satisfaction,inboxNames,classic,desktop,profile:portrait,customWatch}]];
async function main(){
  assert(only.every(name=>devices.some(([, ,tests])=>Object.hasOwn(tests,name))),'unknown case');
  const app=await reviewBrowser('index.html');
  try{
    for(const [w,h,tests] of devices){
      if(!Object.keys(tests).some(run))continue;
      const ctx=await app.prepare(w,h);
      try{await suite(ctx,w,h,tests);}finally{await ctx.page.close();}
    }
  }finally{await app.close();}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
