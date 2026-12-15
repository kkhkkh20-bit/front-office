// Local checks against the built game. Never load or overwrite a real save.
const assert=require('node:assert/strict');
const {reviewBrowser,pageEdge}=require('./ui-review-1213.cjs');

// Run the geometry checks inside the page to keep the route-specific fixtures
// and measurements on the same frame. Return actionable failures, not a total.
function inspectFrame([route,variant]){
  const errors=[], check=(ok,msg)=>{if(!ok)errors.push(msg);};
  const box=e=>e.getBoundingClientRect();
  const shown=e=>e?.checkVisibility()&&box(e).width&&box(e).height;
  const all=(s,e=document)=>Array.from(e.querySelectorAll(s)).filter(shown);
  const one=(s,e=document)=>{const n=all(s,e)[0];if(!n)throw Error('no visible '+s);return n;};
  const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.6&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.6;
  const separate=(els,note)=>els.forEach((e,i)=>els.slice(i+1).forEach(b=>check(!overlaps(box(e),box(b)),note+' '+e.className+' vs '+b.className)));
  const transparent=e=>getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(e).backgroundImage==='none';
  const clickReady=e=>{const r=box(e);return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));};
  const doc=document.scrollingElement,pc=innerWidth>=1100,ctl=innerWidth<700?28:24;
  check(doc.scrollWidth<=innerWidth+1&&doc.scrollHeight<=innerHeight+1,'page overflow');
  for(const badge of all('nav.bnav button>:is(.bcnt,.dot)')){
    const parent=badge.parentElement,caption=one('span:not(.bcnt,.dot)',parent);
    const validate=()=>{
      const container=box(parent),r=box(badge);
      check(!overlaps(box(caption),r),'alert on top of '+caption.textContent);
      check(r.left>=container.left-1&&r.right<=container.right+1&&r.top>=container.top-1&&r.bottom<=container.bottom+1,'alert outside '+caption.textContent);
    };
    validate();
    if(route==='roster:status'&&badge.matches('.bcnt')){
      const normal=badge.textContent;
      try{badge.textContent='99+';validate();}finally{badge.textContent=normal;}
    }
  }
  const main=document.querySelector('#sheet .detail-page, #sheet .dcontent')||document.querySelector('main.content');
  check(!/NaN|undefined|Infinity/.test(main?.innerText||''),'invalid public value');
  const color=v=>{
    const el=document.createElement('span');el.style.color=v;document.body.appendChild(el);
    const c=getComputedStyle(el).color;el.remove();return c;
  };
  const inks=Object.fromEntries(FO_GRADES.map(([k,,ink])=>[k,color(ink)]));
  /* 12-14 old→new: the site defaults to eight display colours while
     data-grade still has five values. Check both against the public score. */
  const palette=ratingUsePrevious?FO_PREVIOUS_INKS.map(([normal,small,ink])=>[dv20()?small:normal,color(ink)]):null;
  const expectedInk=(n,k)=>palette?palette.find(([min])=>n>=min)?.[1]:inks[k];
  for(const e of all('.rc[data-grade],.ui-metric .pf-score[data-grade]')){
    const k=e.dataset.grade,n=ratingMid(e.textContent.trim());
    if(palette)check(n!=null&&+k===ratingBand(n)[0],'grade '+e.className+' '+e.textContent+' / '+k);
    check(transparent(e)&&getComputedStyle(e).color===expectedInk(n,k),'ink '+e.className+' '+e.textContent+' / '+k);
  }
  if(route==='roster:mil'){
    const scroller=one('.mil-roster-scroll');
    check(scroller.scrollHeight<=scroller.clientHeight+1,'nested military vertical scrollbar');
  }
  if(route==='trade:market'&&!pc){
    const buttons=all('.trade-workspace>nav.subtabs button');
    check(buttons.length>=4&&buttons.every(button=>box(button).top===box(buttons[0]).top),'trade navigation wraps');
    const bar=buttons[0].parentElement;
    check(bar.scrollWidth<=bar.clientWidth+1,'four trade tabs must fit the phone');
    const near=(a,b)=>Math.abs(a-b)<=1;
    check(buttons.length===4&&buttons.every(b=>near(box(b).width,box(buttons[0]).width)),'four equal trade tabs');
    const tools=all('.trade-task-tools:has(.trade-mode-select) :is(select,.btn)');
    if(tools.length){
      const [a,b]=tools.map(box);
      check(tools.length===2&&near(a.width,b.width)&&near(a.top,b.top)&&near(a.height,ctl)&&near(b.height,ctl),'trade method row');
      separate(tools,'trade tools overlap');
    }
    const fields=all('.trade-finder .trade-fbar select');
    const compact=innerHeight<500&&innerWidth>innerHeight;
    const mainView=variant==='base'||variant==='more'||variant==='collapsed';
    if(mainView){
      check(fields.length===(compact?0:variant==='more'?8:4),'visible filters '+fields.length+' at '+variant);
      check(tools.length===2,'missing method or negotiation action');
      if(compact){
        const filter=one('.trade-finder .fbar-b');
        check(clickReady(filter)&&box(one('.trade-result')).top<box(one('.trade-finder .pgr')).top-34,'short viewport lacks results');
      }
    }
    if(fields.length||mainView){
      if(tools.length===2)fields.forEach((f,i)=>{
        const r=box(f),target=box(tools[i%2]);
        check(near(r.width,target.width)&&near(r.x,target.x)&&near(r.height,ctl),'trade grid '+i+': '+r.x+'/'+r.width+' vs '+target.x+'/'+target.width);
      });
      separate(fields,'filter overlap');
      const rows=all('.trade-result');
      check(rows.length>0,'trade search empty');
      for(const row of rows){
        const head=one('.pm-heading',row),name=one('b',head),club=one('.trade-result-club',head),score=one('.pm-o',row);
        const mark=one('img,svg',club);
        check(box(mark).width>=12&&club.textContent.trim().length>0,'missing club label');
        check(!overlaps(box(name),box(club))&&box(club).right<=box(score).left+1,'name, club and rating overlap');
        if(box(name).width+box(club).width+8<=box(head).width)check(near(box(name).top+box(name).height/2,box(club).top+box(club).height/2),'club below short name');
        check(name.scrollWidth<=name.clientWidth+1&&box(score).right>=box(row).right-40,'trade name cut or empty rating column');
      }
    }
    const range=document.createRange();
    for(const b of buttons){
      range.selectNodeContents(b);
      const text=range.getBoundingClientRect(), r=box(b);
      check(text.left>=r.left+4&&text.right<=r.right-4,'trade tab text needs clearance '+b.textContent);
    }
  }
  if(!pc&&route==='roster:status'){
    const next=one('#app .top .continue .cl');
    const label=box(one('b',next));
    check(label.right<=box(next).right+1,'advance label clipped');
  }
  if(!pc&&(route.startsWith('player:')||/^staff:(manager|coach|scout|analyst)Card$/.test(route))){
    const bar=one('#sheet .detail-navigation'), head=one('#sheet .pf-masthead');
    const face=one('.pf-name .av',head), name=one('.pf-name h2',head);
    const facts=one('.pf-contract-head',head), cells=all(':scope>span',facts);
    const tabs=one('#sheet .ptabs'),state=all('#sheet .player-state-strip')[0];
    const layers=[bar,head,...all('#sheet .pf-toolbar'),tabs,...(state?[state]:[])];
    check(layers.every((n,i)=>!i||box(n).top>=box(layers[i-1]).bottom-1),'person section order');
    check(all('#sheet .pf-masthead').length===1&&all('#sheet .detail-navigation').length===1,'duplicate heading');
    check(cells.length===3,'three person facts');
    separate([face,name],'name covers face');
    separate([face,facts],'photo over facts');
    separate(cells,'person facts');
    if(state)separate(all(':scope>*',state),'status row');
    const size=innerWidth<360?72:innerWidth<380||innerWidth>=700?96:112;
    check(box(face).width===size&&box(face).height===size,'portrait '+box(face).width+' / '+size);
    check(Math.abs(box(face).left-box(head).left-8)<1&&Math.abs(box(face).top-box(head).top-8)<1,'portrait inset');
    check(Math.abs(box(name).left-box(face).right-8)<1,'identity inset');
    for(const e of cells){
      check(e.scrollWidth<=e.clientWidth+2,'wide fact '+e.textContent.trim().slice(0,25));
      for(const child of all('.pst,.rc',e)){
        check(box(child).right<=box(e).right+1&&box(child).left>=box(e).left-1,'rating outside its cell');
      }
    }
    if(route==='player:bat'){
      check(all('#sheet .pf-topnav [data-a="jump"][data-v="ext"]').length<=1,'duplicate extension action');
    }
    if(route.startsWith('staff:')&&innerWidth<700){
      check(one('header.top .clubbtn b').textContent.trim()===one('.ps-profile .ps-name').textContent.trim(),'tag in phone heading');
    }
    if(route==='staff:coachCard'){
      check(all('.ps-state .staff-preference').length===1&&all('.ps-state .ps-rel').length===1,'staff state row');
      check(all('.ps-profile [data-a=staffTalk]').length===2,'coach actions');
    }
  }
  if(route==='player:story'){
    const lines=all('.ch-sum-i'), labels=all('.pt-play>span>.badge');
    check(lines.length===5&&lines.every(e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1),'career totals clipped');
    separate(lines,'career totals');
    const ids=personTimeline('pl:'+reviewSeed.bat).filter(x=>x.k==='play'&&x.ref?.tid!=null&&G.teams[x.ref.tid]).map(x=>x.ref.tid);
    check(ids.length&&labels.length===ids.length&&labels.every((e,i)=>e.complete&&e.naturalWidth>0&&+e.dataset.bt===ids[i]),'timeline team badges');
  }else if(route.startsWith('player:')){
    const grid=one('.pf-board'),chart=one('svg.radar.rd-big');
    if(pc)check(getComputedStyle(grid).gridTemplateColumns.split(' ').length===4,'expected four columns');
    check(all('.rd-axis',chart).length===6&&all('.rd-v',chart).length===6,'six visible axes and scores');
    check(chart.querySelectorAll('.rd-ring').length===5&&!!chart.querySelector('.rd-area')&&!!chart.querySelector('.rd-ref'),'chart layers');
    const b=box(chart);
    check(b.width>=(innerWidth>=1366?165:130),'chart width '+b.width);
    for(const e of all('.rd-axis text',chart)){
      const r=box(e);
      check(r.x>=b.x-1&&r.y>=b.y-1&&r.right<=b.right+1&&r.bottom<=b.bottom+1,'cut label '+e.textContent);
    }
    const axes=v=>Array.from({length:6},(_,i)=>['분야'+i,v+i,v+i,'54~64']);
    check(profileRadar(axes(1))===profileRadar(axes(90)),'chart discloses estimate beyond visible range');
    check(all('.pf-attributes .ui-metric').length>=10,'missing attribute rows');
    for(const e of all('.pf-board .pf-attributes .ui-metric>span:first-child')){
      const css=getComputedStyle(e),height=e.getBoundingClientRect().height;
      check(parseFloat(css.fontSize)>=14,'small attribute label '+e.textContent+' '+css.fontSize);
      check(e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=height+1,'attribute name clipped '+e.textContent+' '+[e.scrollWidth,e.clientWidth,e.scrollHeight,height]);
    }
    for(const e of all('.pf-attributes .ui-metric:not(.text) .pf-score')){
      check(parseFloat(getComputedStyle(e).fontSize)>=16,'small grade '+e.textContent);
    }
    const flag=one('.pf-screen .ui-flag');
    check(flag.dataset.iso===(route==='player:foreign'?'us':'kr')&&getComputedStyle(flag).backgroundImage!=='none','profile flag');
    if(route!=='player:foreign'&&pc){
      const crest=one('.pf-season-table .ui-club-season img');
      check(crest.complete&&crest.naturalWidth>0&&+crest.dataset.bt===G.user,'career team image');
    }
    if(route==='player:foreign'&&pc){
      const watch=one('.detail-navigation [data-a=fwatch]'),open=one('.detail-navigation [data-a=negOpen]');
      check(clickReady(watch)&&clickReady(open),'foreign actions unavailable');
      separate([watch,open,one('.detail-navigation .ps-nav')],'foreign navigation');
    }
    const overall=one('.pf-current-score,.pf-contract-head>span:first-child>b');
    check(transparent(overall),'overall background');
    for(const e of all('.pf-attributes .pf-score[data-grade]')){
      const n=ratingMid(e.textContent.trim());
      if(n!=null)check(+e.dataset.grade===ratingBand(n)[0],'unshown grade '+e.textContent);
    }
    for(const el of all('.pf-board .pf-attribute-row.text .pf-score')){
      check(el.scrollWidth<=el.clientWidth+1||getComputedStyle(el).overflowX==='visible','missing text '+el.textContent);
    }
    if(pc&&innerHeight>=720&&route==='player:bat'){
      const a=one('.pf-board .pf-attributes');
      check(a.scrollHeight<=a.clientHeight+2,'short attribute panel '+(a.scrollHeight-a.clientHeight));
    }
  }
  if(route==='staff:coachCard'||route==='staff:managerCard'){
    const hero=one('.pc-hero .pf-fm-face'),photo=one('.av',hero);
    check(Math.abs(box(hero).width-box(photo).width)<2&&Math.abs(box(hero).height-box(photo).height)<2,'empty bands beside portrait');
    if(route==='staff:coachCard'){
      // The 21 base abilities and the head coach's seven additional
      // ratings now share data-cab. Count each key once in its own panel.
      const base=all('.pc-attrs [data-cab-group] [data-cab]').map(e=>e.dataset.cab);
      const ratings=all('.pc-attrs [data-srt="coach"] [data-cab]').map(e=>e.dataset.cab);
      check(base.length===21&&[...Object.keys(CAB),'str'].every(k=>base.includes(k)),'21 coaching abilities visible: '+base.join(','));
      check(ratings.length===7&&['com','yng','teach','pro','pat','adapt','ana'].every(k=>ratings.includes('srt-'+k)),'head coach ratings: '+ratings.join(','));
      check(all('.pc-attrs [data-cab-group]').length===4,'four coaching groups');
    }else check(all('.pc-attrs .ui-metric [data-grade]').length>=4,'manager ability scores');
    check(!all('.pcx .radar').length,'staff display has no player radar');
  }
  if(route==='staff:coachMarket'){
    const rows=all('.st-r:not(.st-h)'), toolbar=one('.staff-market-toolbar');
    check(rows.length>1,'market rows');
    if(innerWidth>=1366){
      check(toolbar.offsetHeight<=ctl+2,'toolbar height '+toolbar.offsetHeight);
      check(box(rows[0]).top<170,'market starts too low');
    }
    const deltas=all('.st-r:not(.st-h) .ui-delta');
    check(deltas.length>5,'comparison examples');
    const baseline=e=>{const t=document.createRange();t.selectNodeContents(e);return t.getBoundingClientRect().bottom;};
    for(const e of deltas){
      const score=e.previousElementSibling;
      check(Math.abs(baseline(e)-baseline(score))<1,'offset '+score.textContent+' '+e.textContent);
      check(!transparent(e)&&transparent(score),'delta only has a background');
      check(/^[+-]\d+$/.test(e.textContent),'missing sign');
    }
  }
  if(route==='staff:train'){
    const list=one('.tc-list'),rows=all('.tc-item:not(.tc-labels)');
    check(rows.length===12,'12 training assignments, got '+rows.length);
    if(pc&&innerHeight>=680){
      check(list.scrollHeight<=list.clientHeight+1,'list scroll '+(list.scrollHeight-list.clientHeight));
      check(box(rows[11]).bottom<=innerHeight,'inaccessible last area');
    }
    if(!pc)check(!all('.tc-detail').length,'phone list shows an unrelated detail');
  }
  if(route==='staff:trainDefense'){
    const detail=one('.tc-detail:not([hidden])');
    check(all('.tc-detail').length===1&&all('.tc-section',detail).length===3,'defense hierarchy');
    check(all('.tc-specialty',detail).length===2,'infield and outfield coaches');
    check(one('h3',detail).textContent==='수비 훈련','selected heading');
    if(pc)check(!overlaps(box(one('.tc-list')),box(detail)),'training panels overlap');
    else check(!all('.tc-list').length&&clickReady(one('[data-a=tcBack]',detail)),'mobile list must give way to details');
  }
  if(route==='roster:status'){
    const row=one('table.rt-slot tr[data-v="'+reviewSeed.pit+'"]'), name=one('.rt-player-name',row);
    const labels=all('.stc',row), state=one('.rtc-st',row);
    check(labels.length>=3&&labels.some(e=>e.textContent.includes('36일')),'injury and multiple states');
    separate(labels,'badges overlap');
    check(labels.every(e=>box(e).right<=box(state).right+.5&&box(e).left>=box(state).left-.5),'status clipped');
    check(name.textContent.includes('라이넬 마르티네스')&&name.scrollWidth<=name.clientWidth+1,'cut name');
    check(getComputedStyle(one('.rtc-name',row)).position==='sticky','name lost on horizontal scroll');
    // 12-13 review: replace 22px rows with a 32px minimum. Allow wrapped
    // names on very small screens. Long rows must never compress the portrait.
    for(const tr of all('table.rt-slot tbody tr.click')){
      // 32px single line → phone default combines identity and age in a 44px row.
      if(tr.closest('.rt-phone')){
        check(!pc&&tr.offsetHeight>=44,'phone roster target '+tr.offsetHeight);
        const bio=one('.rt-bio',tr),meta=one('.rt-info',tr);
        check(meta.innerText.includes('세')&&meta.children.length===2&&box(meta).top>=box(one('.rt-player-name',tr)).bottom-1,'two-line identity');
        check(bio.scrollWidth<=bio.clientWidth+1&&box(meta).bottom<=box(tr).bottom,'identity clipped');
        check(all('.stc',tr).every(el=>box(el).bottom<=box(tr).bottom&&box(el).top>=box(tr).top),'status overflow');
      }else check(tr.offsetHeight===32||(!pc&&tr.offsetHeight>32&&one('.rt-player-name',tr).offsetHeight>18),'roster row '+tr.offsetHeight);
      const portrait=box(one('.rtc-name .av',tr)), rowBox=box(tr);
      check(portrait.height===24&&portrait.top>=rowBox.top+3&&portrait.bottom<=rowBox.bottom-3,'portrait clearance');
      const fatigue=all('.p-state-fat',tr)[0];
      if(fatigue)check(box(one('b',fatigue)).bottom+1<=box(one('svg',fatigue)).top,'fatigue label touches bar');
    }
  }
  if(['staff:anl9','staff:uneven','staff:single'].includes(route)){
    const groups=all('.an-group'),keys=['opp','trk','vid'];
    const expect=route==='staff:anl9'?[3,3,3]:route==='staff:uneven'?[4,2,3]:[9,0,0];
    check(groups.map(e=>e.dataset.role).join()===keys.join(),'department order');
    check(groups.map(e=>all('.an-person',e).length).join()===expect.join(),'assignment counts');
    const workers=all('.an-person');
    check(new Set(workers.map(e=>e.dataset.staffId)).size===9,'staff unique');
    separate(workers,'analyst cards');
    for(const node of workers){
      const role=node.closest('.an-group').dataset.role,active=one('.an-field.assigned',node);
      const a=anaList().find(x=>String(x.id)===node.dataset.staffId);
      const scores=keys.map(k=>dv(staffOfficeV(a,'analyst',k))),assigned=scores[keys.indexOf(role)];
      check(a.role===role&&active.dataset.field===role&&all('.an-field.assigned',node).length===1,'wrong assigned marker');
      check(!!node.querySelector('.an-best')===(assigned===Math.max(...scores)),'wrong best skill');
      check(+one('b',active).textContent===assigned&&getComputedStyle(one('b',active)).color===expectedInk(assigned,ratingBand(assigned)[0]),'wrong skill score or grade');
      separate(all('.an-actions button',node),'analyst actions');
      for(const btn of all('.an-actions button',node)){
        check(btn.offsetHeight===ctl,'control height '+btn.offsetHeight);
        if(pc&&innerHeight>=680)check(clickReady(btn),'inaccessible action '+btn.textContent);
      }
    }
    if(pc&&innerHeight>=680)for(const el of all('.an-people,.an-columns'))check(el.scrollHeight<=el.clientHeight+1,'nested analyst scroll');
  }
  if(route==='gp:prep'){
    const board=one('.gpb-root');
    check(board.scrollWidth<=board.clientWidth+1,'preparation width');
    check(all('.gpb-advice').length===4,'one opinion per staff role');
    if(innerWidth>900)check(all('.gpb-slot').length===9,'starting nine');
    else check(!!one('.gpb-switch [data-v="line"]'),'lineup switch');
    if(innerHeight>540){
      check(board.scrollHeight<=board.clientHeight+2,'preparation height');
      for(const button of all('.gpb-switch button,.gpb-actions button'))check(clickReady(button),'unreachable '+button.textContent);
    }
  }
  if(route==='gp:def'){
    const wrap=box(one('.fmp-box')),cards=all('.fmp-at .fmc');
    check(cards.length>=8,'defense field missing cards');
    separate(cards,'defense '+variant);
    for(const card of cards){const r=box(card);check(r.x>=wrap.x-1&&r.y>=wrap.y-1&&r.right<=wrap.right+1&&r.bottom<=wrap.bottom+1,'field card outside board');}
  }
  if(route==='inbox'){
    const a=one('.ibx-og .ibx-q-all'),b=one('.ibx-og .ibx-opt');
    check(a.offsetHeight===ctl&&b.offsetHeight===ctl&&Math.abs(box(a).y-box(b).y)<1,'inbox action alignment');
    separate([a,b],'inbox');
  }
  if(route==='staff:data'&&pc){
    const t=one('.dh-trend');
    check(t.scrollHeight<=t.clientHeight+1||/auto|scroll/.test(getComputedStyle(t).overflowY),'unreachable chart legend');
  }
  if(route==='club:inv'&&pc){
    const tiles=all('.fvx-t');
    check(tiles.length>=10,'missing facility tiles');
    for(const tile of tiles){
      separate(all(':scope>.fvx-n,:scope>.fvx-lv,:scope>em,:scope>.fvx-g',tile),'facility tile');
      check(tile.scrollHeight<=tile.clientHeight+1,'cut facility '+tile.dataset.v);
    }
    const cells=all('.fvx-kv>div');
    separate(cells,'stadium facts');
    for(const cell of cells)check(cell.scrollWidth<=cell.clientWidth+1,'cut stadium metric '+cell.textContent);
  }
  if(route==='transfer:net'||route==='transfer:signed'){
    const regions=all('.intl-region');
    check(regions.length>0,'missing overseas network');
    for(const el of regions){
      const btns=all('.tf-lv button',el);
      check(btns.length===4&&btns.every(e=>e.offsetHeight===ctl),'network level buttons');
      separate([one('select',el),...btns],'region controls');
      check(el.scrollWidth<=el.clientWidth+1,'overflowing region');
    }
    if(route==='transfer:signed'){
      check(all('.fr-short .ui-country .ui-flag').length===8,'contract and watch flags');
      check(all('.tf-our .fr-short li').length===3&&all('.tf-watch .fr-short li').length===5,'contracts and watch list');
      for(const li of all('.fr-short li'))separate(all(':scope>.fr-estimate,:scope>.fr-pg,:scope>.tc-i,:scope>.fr-meta',li),'foreign row');
    }
  }
  return [...new Set(errors)].slice(0,7);
}

function checkBounds(edge,label){
  if(!edge)return;
  assert.deepEqual([edge.y,edge.left,edge.right],[8,12,12],label+' first panel '+JSON.stringify(edge));
  if(edge.next!=null)assert.equal(edge.next,8,label+' after tabs '+JSON.stringify(edge));
  if(edge.toolbar!=null){
    assert.ok(edge.toolbar>=32&&edge.toolbar<=72,label+' toolbar '+JSON.stringify(edge));
    assert.equal(edge.below,8,label+' gap under toolbar '+JSON.stringify(edge));
  }
}
async function run(){
  const app=await reviewBrowser(process.argv[2]||'index.html');
  const issues=[];
  const widths=(process.env.WIDTHS||'1366,390,320,360,568,844,1100,1280,1600,1920').split(',').map(Number);
  const heights={1366:768,390:844,320:667,360:780,568:320,700:840,768:1024,844:390,1024:768,1099:760,1100:680,1280:720,1600:900,1920:1080};
  const routes=new RegExp(process.env.ROUTES||'.*');
  try{
    for(const phone of [false,true]){
      const group=widths.filter(w=>phone===(w<1100));
      if(!group.length)continue;
      const {page,go,errors,settle}=await app.prepare(group[0],heights[group[0]]);
      // Exercise the five-grade option here. check-rating-colors-1214 covers the
      // eight-colour default, switching back, and all cutoffs on both scales.
      await page.evaluate(()=>foApplyRating('current'));
      await page.emulateMedia({reducedMotion:'reduce'});
      for(const width of group){
        const height=heights[width], testActions=width===1366||width===390;
        await page.setViewportSize({width,height});await settle(230);
        let batterShape;
        for(const route of ['player:bat','player:pit','player:foreign','player:story','staff:coachCard','staff:managerCard','staff:scoutCard','staff:analystCard','staff:coachMarket','staff:train','staff:trainDefense','roster:status','roster:mil','trade:market','staff:anl9','staff:uneven','staff:single','gp:prep','gp:def','inbox',...(!phone?['staff:data','club:inv']:[]),!phone?'transfer:signed':'transfer:net']){
          if(!routes.test(route))continue;
          const tag=width+' '+route, measure=async variant=>{
            checkBounds(await page.evaluate(pageEdge),tag);
            const faults=await page.evaluate(inspectFrame,[route,variant]);
            if(faults.length)throw Error(faults.join(' / '));
          };
          try{
            await go(route);
            if(route==='gp:def'){
              for(const preset of ['base','in','dp','deep','left','right','pull','auto']){
                await page.evaluate(k=>A.gpFieldPreset(k,document.querySelector('[data-a="gpFieldPreset"][data-v="'+k+'"]')),preset);
                await settle(65);await measure(preset);
              }
            }else await measure('base');
            if(testActions&&route==='player:bat'){
              const flags=await page.evaluate(async()=>{
                const missing=[...Object.keys(EDR_NAT_ORIG),...Object.values(NTN).map(t=>t.n)].filter(n=>!FO_NATIONS.has(n));
                const entries=new Set(FO_NATIONS.values()), positions=new Set();
                const sample=document.createElement('div');document.body.append(sample);
                for(const n of FO_NATIONS.keys()){
                  sample.innerHTML=uiCountry(n);
                  const f=sample.querySelector('.ui-flag');
                  if(!f||!sample.textContent.includes(n))missing.push(n);
                  else positions.add(getComputedStyle(f).backgroundPosition);
                }
                const url=getComputedStyle(sample.querySelector('.ui-flag')).backgroundImage;
                const img=new Image();img.src=url.slice(5,-2);await img.decode();
                const untrusted='<i>한국</i>';
                sample.innerHTML=uiCountry(untrusted);
                const escaped=sample.textContent===untrusted&&!sample.childElementCount;
                sample.remove();
                return [missing,entries.size,positions.size,escaped];
              });
              assert.deepEqual(flags,[[],32,32,true]);
              const guide=page.locator('.rating-guide:visible').first();
              await guide.click({timeout:5000});
              const panel=page.locator('#tipb.on .grade-panel');
              assert.equal(await panel.locator('b').count(),5,'grade tooltip');
              const r=await panel.boundingBox();
              assert.ok(r.y>=0&&r.y+r.height<=height&&r.x>=0&&r.x+r.width<=width,'tooltip clipped');
              await guide.click();assert.equal(await panel.count(),0);
              const bands=await page.evaluate(()=>{
                const a=[0,39,40,54,55,69,70,79,80,100],b=[20,40,41,49,50,59,60,67,68,80];
                const select=(list,small)=>list.map(n=>ratingBand(n,small)[0]);
                return [select(a,false),select(b,true),new Set(FO_GRADES.map(g=>getComputedStyle(document.documentElement).getPropertyValue(g[2].slice(4,-1)))).size];
              });
              assert.deepEqual(bands,[[0,0,40,40,55,55,70,70,80,80],[0,0,40,40,55,55,70,70,80,80],5]);
              const old=await page.evaluate(()=>{const old=G.cfg||null;G.cfg={...G.cfg,scale:'2080'};render();return old;});
              try{
                await settle();await measure();
                await page.locator('.rating-guide:visible').first().click({timeout:5000});
                assert.match(await panel.innerText({timeout:2000}),/20–80/);
              }finally{await page.evaluate(v=>{tipHide();if(v)G.cfg=v;else delete G.cfg;},old);}
            }
            if((width===390||width===320)&&route==='player:bat'){
              const row=page.locator('#sheet .pf-toolbar .qacts-all:visible');
              await row.waitFor({timeout:4000});
              assert.ok(await row.evaluate(e=>e.scrollWidth>e.clientWidth&&e.classList.contains('more-r')),'missing right action hint');
              await row.evaluate(e=>e.scrollTo({left:e.scrollWidth,behavior:'instant'}));await settle(120);
              assert.ok(await row.evaluate(e=>{
                const last=e.lastElementChild.getBoundingClientRect(),r=e.getBoundingClientRect();
                return last.right<=r.right+1&&last.left>=r.left&&e.classList.contains('more-l')&&!e.classList.contains('more-r');
              }),'last player command must be fully visible');
              await row.evaluate(e=>e.scrollTo({left:0,behavior:'instant'}));await settle(120);
              assert.ok(await row.evaluate(e=>e.classList.contains('more-r')&&!e.classList.contains('more-l')),'return to first command');
            }
            if(width===390&&['player:bat','staff:coachCard','staff:managerCard'].includes(route)){
              const shape=await page.evaluate(()=>['.detail-navigation','.pf-masthead','.pf-name .av','.pf-name h2','.pf-contract-head','.pf-toolbar','.ptabs','.player-state-strip','.pf-attributes,.pc-attrs'].map(s=>{
                const r=document.querySelector('#sheet').querySelector(s).getBoundingClientRect();
                return [s,Math.round(r.left),Math.round(r.top)];
              }));
              if(route==='player:bat')batterShape=shape;
              else if(batterShape)assert.deepEqual(shape,batterShape,'profile landmarks must match');
            }
            if(testActions&&route==='staff:coachCard'){
              const menu=page.locator('#sheet .ps-tabs [data-a=psTab]');
              const values=await menu.evaluateAll(ns=>ns.map(n=>n.dataset.v));
              assert.ok(['main','rel','study'].every(x=>values.includes(x)),'missing staff tabs');
              for(const key of ['rel','study','main']){
                await page.locator('#sheet .ps-tabs [data-v="'+key+'"]').click({timeout:4500});
                await settle(140);
                assert.equal(await page.evaluate(()=>UI.psTab),key);
                checkBounds(await page.evaluate(pageEdge),tag+' '+key);
                assert.equal(await page.locator('#sheet .ps-body.pst-'+key+':visible').count(),1);
                if(key==='study')assert.ok(await page.locator('#sheet .coach-study:visible').count(),'training options');
                if(key==='rel')assert.ok(await page.locator('#sheet .staff-mental:visible').count(),'person relationship');
                if(phone)assert.equal(await page.locator('#sheet .pf-masthead:visible').count(),1,'identity stays');
              }
              if(phone){
                const talk=page.locator('.ps-profile [data-a=staffTalk][data-v$=":listen"]');
                await talk.tap({timeout:5000});await settle();
                assert.ok(await talk.isDisabled(),'cooldown after a real talk');
                const response=page.locator('.ps-profile .ps-feedback');
                assert.match(await response.innerText({timeout:2500}),/다음 면담/);
                assert.ok(await response.evaluate(el=>{
                  const before=el.previousElementSibling.getBoundingClientRect();
                  const after=el.nextElementSibling.getBoundingClientRect();
                  const r=el.getBoundingClientRect();
                  const buttons=Array.from(document.querySelectorAll('.ps-actions button')).map(b=>b.getBoundingClientRect());
                  return before.bottom<=r.top&&after.top>=r.bottom&&el.scrollWidth<=el.clientWidth+1&&
                    buttons.every(b=>b.bottom<=r.top&&b.top>=before.top)&&!!el.querySelector('.note');
                }),'feedback must clear the actions, wrap and stay above tabs');
                if(process.env.SHOT_DIR)await page.screenshot({path:require('node:path').join(process.env.SHOT_DIR,'coach-talk-390.png')});
              }
            }
            if(width===1366&&route==='player:bat'){
              const tabs=page.locator('.fm2 [data-a=ptab]');
              const values=await tabs.evaluateAll(ns=>ns.map(n=>n.dataset.v));
              assert.ok(values.includes('inj')&&values.includes('story')&&values.length>=11,'player tabs');
              for(const value of values){
                const item=page.locator('.fm2 [data-a=ptab][data-v="'+value+'"]');
                await item.click();await settle(125);
                assert.equal(await page.evaluate(()=>UI.ptab),value,'tab not opened');
                const edge=await page.evaluate(pageEdge);checkBounds(edge,tag+' '+value);
                assert.equal(edge.toolbar,32,'toolbar height '+value);
                if(value==='report'){
                  await page.locator('#sheet .pf-screen').evaluate(x=>x.scrollTo(0,120));
                  await settle(100);
                  assert.equal((await page.evaluate(pageEdge)).y,8,'pinned toolbar moves on scroll');
                }
              }
            }
            if(testActions&&route==='player:foreign'){
              const sign=page.locator('#sheet .pf-screen [data-a=negOpen][data-v^="fm:"]:visible').first();
              await sign.click({timeout:6000});await settle();
              await page.locator('.negw:visible').first().waitFor({timeout:5000});
              await page.keyboard.press('Escape');await settle();
            }
            if((width===568||width===844)&&route==='trade:market'){
              const filter=page.locator('.trade-finder .fbar-b');
              if(process.env.SHOT_DIR)await page.screenshot({path:require('node:path').join(process.env.SHOT_DIR,'trade-'+width+'.png')});
              await filter.tap({timeout:4000});await settle(450);
              const menu=page.locator('.trade-finder .fbar-p');
              assert.equal(await menu.locator('select:visible').count(),8,'short landscape keeps eight filter controls');
              await menu.locator('[data-list-action=findAge]').selectOption('29',{timeout:4000});await settle(450);
              assert.ok(await page.evaluate(()=>UI._findPool.length>0&&UI._findPool.every(p=>p.age<=29)));
              await menu.locator('.fbar-clr').tap({timeout:4000});await settle(450);
              if(await menu.isVisible())await menu.locator('.fbar-x').tap({timeout:4000});
              await settle(450);
              await measure('base');
            }
            if((width===320||width===390)&&route==='trade:market'){
              const more=page.locator('.trade-find-meta [data-a=findMore]');
              const size=()=>page.evaluate(()=>UI._findPool.length);
              const count=await size();
              if(process.env.SHOT_DIR)await page.screenshot({path:require('node:path').join(process.env.SHOT_DIR,'trade-'+width+'.png')});
              await more.tap({timeout:5000});await settle(450);await measure('more');
              assert.ok(await page.locator('.trade-finder .ws-scroll').evaluate(e=>e.scrollTop<1),'opening advanced filters moved the first row off screen');
              await page.locator('[data-list-action=findAge]').selectOption('29');await settle(450);
              const narrowed=await size();assert.ok(narrowed>0&&narrowed<count,'age filter');
              await more.tap({timeout:5000});await settle(450);await measure('collapsed');
              assert.equal(await size(),narrowed,'collapsed condition stays active');
              await page.locator('[data-a=fbarReset][data-v=tfind]').tap({timeout:5000});await settle(450);
              assert.equal(await size(),count,'reset folded conditions');
              const original=await page.evaluate(()=>{
                const p=UI._findPool[0],old=p.name;p.name='라이넬 마르티네스';render();return old;
              });
              await settle();await measure('long name');
              assert.equal(await page.locator('.trade-result .pm-heading b').first().evaluate(n=>n.firstChild.textContent.trim()),'라이넬 마르티네스');
              await page.evaluate(name=>{UI._findPool[0].name=name;render();},original);await settle();
              for(const key of ['sell','block','hist','market']){
                const item=page.locator('.trade-workspace>nav.subtabs [data-a=secgo][data-v^="trade|'+key+'|"]');
                await item.tap({timeout:5000});await settle();
                assert.equal(await page.evaluate(()=>curSub('trade')),key,'trade tab '+key);
                assert.equal(await item.evaluate(b=>b.classList.contains('on')),true);
                await measure();
              }
            }
            if(testActions&&route==='staff:coachMarket'){
              await page.locator('.st-r [data-a=cmkOpen]:visible').first().click({timeout:4500});
              await settle();assert.ok(await page.evaluate(()=>UI.cmkOpen!=null),'coach detail');
            }
            if(phone&&route==='staff:trainDefense'){
              await page.locator('[data-a=tcBack]:visible').click({timeout:4500});await settle();
              const board=page.locator('.tc-board');
              const y=await board.evaluate(e=>{e.scrollTop=120;return e.scrollTop;});
              await page.locator('[data-a=tcFocus][data-v=def]').click({timeout:4500});await settle();
              const expected=await page.evaluate(()=>UI.tcListY);
              await measure();
              await page.keyboard.press('Escape');await settle();
              assert.equal(await page.locator('.tc-detail:visible').count(),0,'Escape returns to list');
              const back=await board.evaluate(e=>e.scrollTop);
              assert.ok(Math.abs(back-expected)<=1,'return to '+expected+' actual '+back+' (start '+y+')');
            }
            if(testActions&&route==='staff:anl9'){
              const btn=page.locator('.an-group[data-role=opp] button[data-k=anaRole][data-v=trk]').first();
              const id=await btn.getAttribute('data-x');
              await btn.click({timeout:5000});await settle();
              assert.equal(await page.locator('.an-group[data-role=trk] [data-staff-id="'+id+'"] .an-adapt').count(),1,'role reassigned and adapting');
              assert.equal(await page.locator('.an-person').count(),9);
            }
            console.log('PASS '+tag);
          }catch(e){issues.push(tag+' '+e.message.slice(0,250));console.error('FAIL',issues.at(-1));}
        }
      }
      issues.push(...errors);await page.close();
    }
  }finally{await app.close();}
  assert.deepEqual(issues,[]);
}
module.exports={inspectFrame,checkBounds};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
