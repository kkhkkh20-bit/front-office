/* 12-18 league parity stage 1: the club-page staff row is a shared component (clubStaffRow) and clubDeptView draws any club from clubDepts.
   1) prints a hash of clubProfileStaff() for every domestic club (run in a main checkout too: the hashes must match, a pure refactor),
   2) draws clubDeptView for an overseas, a Japanese and a school club in the main panel at 1366x768 and 390x844: no page errors,
      no horizontal overflow at 390, renders do not change the save. Screenshots in $LP1218_OUT (default: os tmp).
   HASH_ONLY=1 skips part 2 (for the main checkout, which has no clubDeptView). */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const OUT=process.env.LP1218_OUT||path.join(os.tmpdir(),'league-parity-1218');
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const built=build({write:false}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'lp1218-')),file=path.join(dir,'source.html');fs.writeFileSync(file,built.html);
 const srv=await startHtmlServer(file);let browser,fails=0;
 try{browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
  for(const [width,height,touch] of process.env.HASH_ONLY?[[1366,768,0]]:[[1366,768,0],[390,844,1]]){
   const ctx=await browser.newContext({viewport:{width,height},isMobile:!!touch,hasTouch:!!touch}),page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);await page.route('https://**/*',r=>r.abort());await page.goto(srv.url);
   await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
   const html=await page.evaluate(()=>{DEMO.on=false;withRng(121801,()=>{buildWorld({lite:true});claimTeam(6);});ovsWorldStart();wpsMigrate();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;G.day=KD(5,10);render();
     return G.teams.map(t=>clubProfileStaff(t.id)).join('\n');});
   if(width===1366)console.log('clubProfileStaff hash '+crypto.createHash('sha256').update(html).digest('hex').slice(0,16)+' ('+html.length+' chars)');
   if(process.env.HASH_ONLY){await ctx.close();continue;}
   for(const [lg,id] of [['MLB',0],['NPB',3],['hs',null],['kr',6]]){
    const r=await page.evaluate(([lg,id])=>{const before=JSON.stringify(G);if(lg==='hs'){id=Object.keys(schList())[0];hsoState(G.schools[id]);}
      const d=clubDepts(lg,id),h=clubDeptView(d),m=document.querySelector('main.content')||document.body;
      const keep=JSON.stringify(G);m.innerHTML='<div class="club-page">'+h+'</div>';m.scrollTop=0;
      return {same:keep===JSON.stringify(G)||lg==='hs',n:(h.match(/club-profile-person/g)||[]).length,sw:document.documentElement.scrollWidth,usd:h.includes('만 달러'),name:d.name};},[lg,id]);
    const ok=r.same&&r.n>0&&r.sw<=width+1&&(lg==='MLB'||lg==='NPB'?r.usd:true);
    if(!ok)fails++;
    console.log((ok?'PASS ':'FAIL ')+width+' '+lg+' '+r.name+' · people '+r.n+' · scrollWidth '+r.sw+(r.same?'':' · save changed'));
    await page.screenshot({path:path.join(OUT,lg+'-'+width+'.png')});
   }
   /* stage 2a: the real overseas club page with its 운영진·스태프 tab, and the rules box with the comparison table */
   for(const [lg,c] of [['MLB',0],['NPB',3]]){
    const r=await page.evaluate(([lg,c])=>{const before=JSON.stringify(G);UI.tab='club';UI.clubInspect=null;UI.clubExt='ovs:'+lg+':'+c;UI.clubExtTab='staff';render();
      const tabs=[...document.querySelectorAll('nav.club-page-tabs button')].map(b=>b.textContent.trim()),body=document.querySelector('[data-ov-club-tab="staff"]');
      return {tabs,people:body?body.querySelectorAll('.club-profile-person').length:0,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,same:before===JSON.stringify(G)};},[lg,c]);
    const ok=r.tabs.includes('운영진·스태프')&&r.people>20&&r.sw<=width+1&&(width<1100||r.sh<=height+1)&&r.same;
    if(!ok)fails++;
    console.log((ok?'PASS ':'FAIL ')+width+' club page staff tab '+lg+' · people '+r.people+' · scroll '+r.sw+'x'+r.sh+(r.same?'':' · save changed'));
    await page.screenshot({path:path.join(OUT,'page-'+lg+'-'+width+'.png')});
   }
   const rt=await page.evaluate(()=>{if(!G.ovl)ovlInit();const m=document.querySelector('main.content')||document.body;m.innerHTML='<section class="card">'+ovgmRules('NPB').replace('<details','<details open')+'</section>';
     const t=m.querySelector('table'),w=m.querySelector('.ui-scroll');return {rows:t?t.querySelectorAll('tbody tr').length:0,sw:document.documentElement.scrollWidth,inner:w?w.scrollWidth>w.clientWidth:false};});
   {const ok=rt.rows>=20&&rt.sw<=width+1;if(!ok)fails++;console.log((ok?'PASS ':'FAIL ')+width+' rules table rows '+rt.rows+' · page width '+rt.sw+(rt.inner?' · table scrolls inside its wrapper':''));}
   await page.screenshot({path:path.join(OUT,'rules-'+width+'.png')});
   /* stage 2b-1: the overseas GM desk's 감독·코치 tab also shows the other departments in the domestic structure */
   const dk=await page.evaluate(()=>{G.gmP=G.gmP||{name:'김해외',age:40,ay0:G.year};if(G.startY==null)G.startY=G.year;ovgDaily();const why=ovgmTake('NPB',3);
     UI.tab='club';UI.clubInspect=null;UI.clubExt='ovs:NPB:3';UI.clubExtTab='gm';UI.ovgmTab='staff';render();
     const box=document.querySelector('.ovgm-depts');return {why,people:box?box.querySelectorAll('.club-profile-person').length:0,crew:document.querySelectorAll('.ovgm-crew .ovgm-dir').length,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight};});
   {const ok=!dk.why&&dk.people>=8&&dk.crew>=10&&dk.sw<=width+1&&(width<1100||dk.sh<=height+1);if(!ok)fails++;console.log((ok?'PASS ':'FAIL ')+width+' desk staff tab · departments people '+dk.people+' · crew rows '+dk.crew+' · scroll '+dk.sw+'x'+dk.sh+(dk.why?' · '+dk.why:''));}
   await page.evaluate(()=>{const b=document.querySelector('.ovgm-depts');b&&b.scrollIntoView({block:'start'});});
   await page.screenshot({path:path.join(OUT,'desk-'+width+'.png')});
   /* stage 3 (12-19): department hiring on the desk staff tab: seat picker, current person, candidates; hire one and the department view shows him */
   const dh=await page.evaluate(()=>{UI.ovgmDept='front:ops';render();const box=document.querySelector('.ovgm-dept-hire');box&&box.scrollIntoView({block:'start'});
     const btn=[...(box?.querySelectorAll('[data-a="ovgmDeptContract"]')||[])].find(b=>b.textContent==='선임'),v=btn?.getAttribute('data-v')||'',[lg,c,k,id,len,exp]=v.split('|');
     const err=btn?ovdSign(lg,+c,k,id,+len,false,exp):'no button';render();
     return {cands:box?box.querySelectorAll('.ovgm-dir').length:0,tip:!!box?.querySelector('.hi-i'),err,shown:!!document.querySelector('.ovgm-depts')?.textContent.includes(ovdPerson('NPB',3,'front:ops').name),sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight};});
   {const ok=dh.cands>=3&&dh.tip&&!dh.err&&dh.shown&&dh.sw<=width+1&&(width<1100||dh.sh<=height+1);if(!ok)fails++;console.log((ok?'PASS ':'FAIL ')+width+' desk department hiring · candidates '+dh.cands+' · hired shown '+dh.shown+' · scroll '+dh.sw+'x'+dh.sh+(dh.err?' · '+dh.err:''));}
   await page.evaluate(()=>{const b=document.querySelector('.ovgm-dept-hire');b&&b.scrollIntoView({block:'start'});});
   await page.screenshot({path:path.join(OUT,'desk-dept-'+width+'.png')});
   /* stage 5 (12-19): the desk's 재정 tab, three sub-tabs like the domestic 재정 screen */
   for(const sub of ['bud','fut','lim']){
    const fm=await page.evaluate(sub=>{UI.ovgmTab='money';UI.it=UI.it||{};UI.it.ovfin=sub;render();document.querySelector('.ovgm-nav')?.scrollIntoView({block:'start'});const tabs=[...document.querySelectorAll('.itabs button')].map(b=>b.textContent);
      return {tabs,cards:document.querySelectorAll('.ovgm .card, .ovgm section').length,side:!!document.querySelector('[data-a="ovgmTask"][data-v="money"]'),pay:document.body.textContent.includes(ovgmDollars(ovgmFinance('NPB',3).pay)),sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight};},sub);
    const ok=fm.tabs.join(',').includes('올해 예산,향후 연봉,한도·세금')&&fm.cards>0&&(width<1100||fm.side)&&(sub!=='bud'||fm.pay)&&fm.sw<=width+1&&(width<1100||fm.sh<=height+1);if(!ok)fails++;
    console.log((ok?'PASS ':'FAIL ')+width+' desk finance '+sub+' · cards '+fm.cards+' · scroll '+fm.sw+'x'+fm.sh);
    await page.screenshot({path:path.join(OUT,'desk-fin-'+sub+'-'+width+'.png')});
   }
   /* desk menu merge (12-19): on the home desk the side menu holds the domestic entries; a desk tab lights its entry and the desk shows that entry's pages */
   const mm=await page.evaluate(()=>{const out=[];A.tab('home');
     for(const [entry,tab,sub] of [['roster','players',['players']],['lineup','tactics',['lineup','tactics']],['trade','trade',[]],['transfer','extend',[]],['draft','draft',[]],['staff','staff',[]],['money','money',[]],['home','main',[]]]){
       UI.ovgmTab=tab;render();const lit=[...document.querySelectorAll('.fmside [aria-current=page]')].map(b=>b.dataset.v);
       const nav=[...document.querySelectorAll('.ovgm-nav [data-a=ovgmTab]')].map(b=>b.dataset.v);
       out.push({entry,tab,lit,nav,ok:lit.length===1&&lit[0]===entry&&JSON.stringify(nav)===JSON.stringify(sub.length>1?sub:[])||lit.length===0&&innerWidth<1100});}
     const labels=[...document.querySelectorAll('.fmside button span')].map(x=>x.textContent);
     return {out,labels,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight};});
   {const want=['선수단','경기 운영','트레이드','영입·계약','스카우트','스태프','재정'],bad=mm.out.filter(x=>!x.ok),ok=!bad.length&&(width<1100||want.every(l=>mm.labels.includes(l))&&!mm.labels.includes('타순·투수진')&&!mm.labels.includes('계약 연장'))&&mm.sw<=width+1;
    if(!ok)fails++;console.log((ok?'PASS ':'FAIL ')+width+' desk menu merge · side '+(width<1100?'(phone)':mm.labels.filter(l=>want.includes(l)).join('/'))+(bad.length?' · '+JSON.stringify(bad[0]):''));}
   await page.evaluate(()=>{UI.ovgmTab='lineup';render();});await page.screenshot({path:path.join(OUT,'desk-menu-'+width+'.png')});
   await page.evaluate(()=>{UI.tab='club';UI.clubInspect=null;UI.clubExt='ovs:NPB:3';UI.clubExtTab='gm';render();});
   /* stage 2b-2: the players tab's roster count carries the league roster rules with domestic values in the shared ? help */
   const pl=await page.evaluate(()=>{UI.ovgmTab='players';render();const h=[...document.querySelectorAll('.ovgm-detail')].map(d=>d.querySelector('.hi-i')).find(Boolean);
     return {tip:h?h.getAttribute('data-tip'):'',sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight};});
   {const ok=pl.tip.includes('(국내 ')&&pl.tip.includes('외국인 등록 5명')&&pl.sw<=width+1&&(width<1100||pl.sh<=height+1);if(!ok)fails++;console.log((ok?'PASS ':'FAIL ')+width+' desk players tab rule help · '+pl.tip.slice(0,60)+'… · scroll '+pl.sw+'x'+pl.sh);}
   await page.evaluate(()=>{const h=[...document.querySelectorAll('.ovgm-detail .hi-i')].pop();h&&h.click();});
   await page.screenshot({path:path.join(OUT,'desk-players-'+width+'.png')});
   /* 4b (12-19): the Double-A section under the Triple-A club page's roster tab, once the US season has started */
   const aa=await page.evaluate(()=>{DEMO.on=false;withRng(121901,()=>{buildWorld({lite:true});claimTeam(6);});ovlInit();wpsMigrate();ovsWorldStart();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;
     G.gmP={name:'김해외',age:40,ay0:G.year};G.startY=G.year;G.day=ovgWin()[0]-1;ovgDaily();G.day=ovusStart(G.year)-1;ovgDaily();G.day=ovgmBounds('MLB')[0];ovgDaily();render(); /* a new G resets the page state on its first render */
     UI.tab='club';UI.clubInspect=null;UI.clubExt='ovs:AAA:2';UI.clubExtTab='roster';render();
     const s=document.querySelector('.ov-aa-roster');s&&s.scrollIntoView({block:'start'});
     return {want:ovusAAClub(2).length,n:s?s.querySelectorAll('tbody tr').length:0,tip:s?.querySelector('.hi-i')?.getAttribute('data-tip')||'',sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,tw:s?s.querySelector('.tw').scrollWidth-s.querySelector('.tw').clientWidth:-1};});
   {const ok=aa.n>=20&&aa.n===aa.want&&aa.tip.includes('더블A')&&aa.sw<=width+1&&(width<1100||aa.sh<=height+1);if(!ok)fails++;console.log((ok?'PASS ':'FAIL ')+width+' Triple-A page Double-A section · rows '+aa.n+' · scroll '+aa.sw+'x'+aa.sh+' · table overflow '+aa.tw+' · Double-A people '+aa.want);}
   await page.screenshot({path:path.join(OUT,'aa-'+width+'.png')});
   /* 12-19 league bodies: league › 협회 › 해외 기구 opened from the overseas league row (MLB, Triple-A -> US office, NPB, CPBL) and 고교 기구, same shape as the domestic pages */
   for(const lg of ['MLB','AAA','NPB','CPBL','hs']){
    const lb=await page.evaluate(lg=>{const before=JSON.stringify(G);UI.it=UI.it||{};
      let link=true;
      if(lg==='hs'){UI.tab='league';UI.lseg='assoc';UI.it.mg_league_assoc='hsb';render();}
      else{UI.tab='overseas';UI.it.ovlv='stand';UI.it.ovls=lg;UI.it.ovlh='stand';render();const btn=document.querySelector('[data-a=lgbGo],[data-a=secgo][data-v*="|lgbGo|"]');link=!!btn||innerWidth<1100;if(btn)btn.click();else A.lgbGo();}const v=document.querySelector('.lgb-view'),tabs=[...document.querySelectorAll('button')].map(b=>b.textContent.trim());
      const chain=[];for(let e=v;e&&chain.length<5;e=e.parentElement)chain.push((e.className||e.tagName)+':'+e.clientWidth);return {chain:chain.join(' < '),cards:v?v.querySelectorAll('.card,section').length:0,tab:lg==='hs'?MERGE.league.assoc.includes('hsb')&&secLabel('league','hsb')==='고교 기구':link&&MERGE.league.assoc.includes('ovb')&&secLabel('league','ovb')==='해외 기구'&&UI.it.lgbLg===(lg==='AAA'?'MLB':lg),txt:v?v.textContent:'',kbo:!!v&&v.innerHTML.includes('KBO'),
        sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,same:before===JSON.stringify(G)};},lg);
    const want=lg==='hs'?['회장','임기','주최 대회','프로 관여']:['커미셔너','임기','최근 결정',lg==='NPB'?'국내 FA':lg==='CPBL'?'규정 협상':'최저 연봉'];
    const ok=lb.cards>=(lg==='hs'?3:4)&&lb.tab&&want.every(w=>lb.txt.includes(w))&&!lb.kbo&&lb.same&&lb.sw<=width+1&&(width<1100||lb.sh<=height+1);if(!ok)fails++;
    console.log((ok?'PASS ':'FAIL ')+width+' league bodies '+lg+' · tab '+lb.tab+' · kbo '+lb.kbo+' · '+lb.chain+' · cards '+lb.cards+' · scroll '+lb.sw+'x'+lb.sh+(lb.same?'':' · save changed')+(want.every(w=>lb.txt.includes(w))?'':' · missing '+want.filter(w=>!lb.txt.includes(w)).join('/')));
    await page.screenshot({path:path.join(OUT,'bodies-'+lg+'-'+width+'.png')});
   }
   /* 12-19 overseas managers: the agency card button + condition, and the overseas line on the manager candidate card */
   {const om=await page.evaluate(()=>{G.cfg=G.cfg||{};delete G.cfg.staffOff;const st=agcState('ns',G.user);st.rel=40;delete st.ovmY;team(G.user).cash=Math.max(team(G.user).cash||0,5000);
     UI.it=UI.it||{};UI.it.scoutpg='agc';A.go('staff:scouts');render();const btn=document.querySelector('[data-a="ovmAsk"][data-v="ns"]'),note=document.body.textContent.includes('감독 후보 소개 가능');
     const a={btn:!!btn&&!btn.disabled,note,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight};
     if(btn)btn.click();const got=(G.mmarket||[]).filter(m=>m.ovm);G.mmarket=got.concat(G.mmarket.filter(m=>!m.ovm));UI.it.mgrv='cand';A.go('staff:mgr');UI.it.mgrv='cand';render();
     const line=document.querySelector('.ovm-line');line&&line.scrollIntoView({block:'center'});
     return {a,got:got.length,line:line?line.textContent:'',sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,pct:!!line&&/%/.test(line.textContent)};});
    const ok=om.a.btn&&om.a.note&&om.got===2&&om.line.includes('함께 올 코치')&&!om.pct&&om.a.sw<=width+1&&om.sw<=width+1&&(width<1100||(om.sh<=height+1&&om.a.sh<=height+1));if(!ok)fails++;
    console.log((ok?'PASS ':'FAIL ')+width+' overseas managers · agency btn '+om.a.btn+' note '+om.a.note+' · candidates '+om.got+' · line '+JSON.stringify(om.line.slice(0,80))+' · scroll '+om.a.sw+'x'+om.a.sh+' / '+om.sw+'x'+om.sh);
    await page.screenshot({path:path.join(OUT,'ovs-mgr-'+width+'.png')});
    await page.evaluate(()=>{UI.it.scoutpg='agc';A.go('staff:scouts');render();});await page.screenshot({path:path.join(OUT,'ovs-mgr-agc-'+width+'.png')});}
   /* 12-19 overseas box scores and in-game injuries: the own club's schedule page keeps its last 25 games, a result opens the shared box sheet */
   {const bx=await page.evaluate(()=>{DEMO.on=false;withRng(121902,()=>{buildWorld({lite:true});claimTeam(6);});ovlInit();wpsMigrate();ovsWorldStart();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;
     G.gmP={name:'김해외',age:40,ay0:G.year};G.startY=G.year;G.day=ovgWin()[0]-1;ovgDaily();G.day=ovusStart(G.year)-1;ovgDaily();const why=ovgmTake('MLB',4);const a=ovgmBounds('MLB')[0];for(let d=a;d<a+30;d++){G.day=d;ovgDaily();}render();
     UI.tab='club';UI.clubInspect=null;UI.clubExt='ovs:MLB:4';UI.clubExtTab='sched';render();
     const list=document.querySelector('.ovzq-list'),rows=list?list.querySelectorAll('[data-a="ovzqBoxOpen"]').length:0;list&&list.scrollIntoView({block:'start'});
     const p0={sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight};
     const btn=list&&list.querySelector('[data-a="ovzqBoxOpen"]');if(btn)btn.click();
     const sh=document.querySelector('.ovzq-sheet'),r=sh?sh.getBoundingClientRect():null;
     return {why,rows,p0,sheet:!!sh,tables:sh?sh.querySelectorAll('table.box').length:0,txt:sh?sh.textContent:'',fit:r?r.bottom<=innerHeight+1&&r.right<=innerWidth+1:false,sw:document.documentElement.scrollWidth};});
    const ok=!bx.why&&bx.rows>=20&&bx.rows<=25&&bx.sheet&&bx.tables===4&&bx.txt.includes('부상:')&&!bx.txt.includes('KBO')&&(width<1100||bx.fit)&&bx.p0.sw<=width+1&&bx.sw<=width+1&&(width<1100||bx.p0.sh<=height+1);if(!ok)fails++;
    console.log((ok?'PASS ':'FAIL ')+width+' overseas box scores · own club games '+bx.rows+' · sheet '+bx.sheet+' tables '+bx.tables+' fit '+bx.fit+' · scroll '+bx.p0.sw+'x'+bx.p0.sh+(bx.why?' · '+bx.why:''));
    await page.screenshot({path:path.join(OUT,'ovs-box-'+width+'.png')});
    await page.evaluate(()=>{UI.ovBox=null;render();const l=document.querySelector('.ovzq-list');l&&l.scrollIntoView({block:'start'});});await page.screenshot({path:path.join(OUT,'ovs-box-list-'+width+'.png')});}
   /* 12-19 retired-player careers: club OB screen shows each path and its years; away people get no hire button; the person card says why */
   {const oc=await page.evaluate(()=>{DEMO.on=false;withRng(121903,()=>{buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;obInit();
     const mk=(i,o,cr)=>{const ob=obMake(Object.assign({fid:'uiobc'+i,name:['한가람','박다온','이새봄','최누리'][i]+'(긴 이름 확인용 은퇴 선수)',isP:false,pos:'포수',team:G.user,ys:11,war:22,seasons:11,age:38,retY:G.year-3,awards:1,pers:{pro:10,amb:10,loy:10,temp:10}},o));ob.readyY=ob.retY;ob.cr=cr;return ob;};
     const L=[mk(0,{path:'media'},{v:1,k:'yt',b:G.year+3}),mk(1,{path:'coach'},{v:1,k:'out'}),mk(2,{path:'coach'},{v:1,k:'acad',t:'야구 아카데미 운영'}),mk(3,{path:'coach'},{v:1,k:'tv'})];L[0].my=3;
     A.go('club:ob');render();const cards=[...document.querySelectorAll('.obc')],c=id=>cards.find(x=>x.getAttribute('data-v')==='ob:'+id);
     const t=L.map(o=>{const e=c(o.id);return e?e.querySelector('.obc-w').textContent:'';}),btn=L.map(o=>{const e=c(o.id);return e?!!e.querySelector('.obc-a button'):null;});
     const p0={sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight};const e1=c(L[1].id);e1&&e1.scrollIntoView({block:'start'});
     return {ids:L.map(o=>o.id),t,btn,p0};});
    await page.screenshot({path:path.join(OUT,'ob-careers-'+width+'.png')});
    const pc=await page.evaluate(id=>{const e=[...document.querySelectorAll('.obc')].find(x=>x.getAttribute('data-v')==='ob:'+id);e&&e.click();const sh=document.querySelector('.sheet');return {txt:sh?sh.textContent:'',sw:document.documentElement.scrollWidth};},oc.ids[1]);
    const ok=oc.t[0]==='야구 유튜버 · 3년째'&&oc.t[1]==='야구 외 제2의 직업'&&oc.t[2]==='야구 아카데미 운영 · 3년째'&&oc.t[3].startsWith('해설위원 · 3년째')&&oc.btn[0]===false&&oc.btn[1]===false&&oc.btn[2]===false&&oc.btn[3]===true&&pc.txt.includes('코치 시장 후보가 아닙니다')&&pc.txt.includes('야구를 떠남')&&!pc.txt.includes('KBO')&&oc.p0.sw<=width+1&&pc.sw<=width+1&&(width<1100||oc.p0.sh<=height+1);if(!ok)fails++;
    console.log((ok?'PASS ':'FAIL ')+width+' OB careers · '+oc.t.join(' / ')+' · buttons '+oc.btn.join(',')+' · card '+(pc.txt.includes('코치 시장 후보가 아닙니다'))+' · scroll '+oc.p0.sw+'x'+oc.p0.sh);
    await page.screenshot({path:path.join(OUT,'ob-careers-card-'+width+'.png')});}
   /* 12-19 overseas league news: the overseas screen's 리그 뉴스 button opens the 해외 뉴스 page filtered to that league (league chips + category chips) */
   {await page.evaluate(()=>{DEMO.on=false;withRng(121904,()=>{buildWorld({lite:true});claimTeam(6);});ovlInit();wpsMigrate();ovsWorldStart();G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;
     G.day=ovgWin()[0]-1;ovgDaily();G.day=ovusStart(G.year)-1;ovgDaily();const a=ovgmBounds('MLB')[0];for(let d=a;d<a+40;d++){G.day=d;ovgDaily();ovlnDaily();}
     UI.tab='overseas';UI.it=UI.it||{};UI.it.ovlv='stand';UI.it.ovls='NPB';UI.it.ovlh='stand';render();});
    await page.screenshot({path:path.join(OUT,'ovs-news-from-'+width+'.png')});
    const nw=await page.evaluate(()=>{const btn=document.querySelector('[data-a=ovlnGo],[data-a=secgo][data-v*="|ovlnGo|"]');if(btn)btn.click();else A.ovlnGo();
     const rows=[...document.querySelectorAll('.kbn-l > *')],lgc=document.querySelector('.kbn-lgc'),on=lgc?lgc.querySelector('button.on'):null;
     return {lbl:OVL_LBL.NPB,btn:!!btn||innerWidth<1100,kwl:UI.kwl,on:on?on.textContent.trim():'',rows:rows.length,txt:rows.slice(0,3).map(r=>r.textContent.trim().slice(0,40)),all:document.body.innerText,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,n:(G.ovln&&G.ovln.n||[]).length};});
    const ok=nw.btn&&nw.kwl==='NPB'&&nw.on.startsWith(nw.lbl)&&nw.rows>=3&&!nw.all.includes('KBO')&&nw.sw<=width+1&&(width<1100||nw.sh<=height+1);if(!ok)fails++;
    console.log((ok?'PASS ':'FAIL ')+width+' overseas league news · btn '+nw.btn+' · filter '+nw.kwl+' chip '+JSON.stringify(nw.on)+' · rows '+nw.rows+' of '+nw.n+' · '+nw.txt.join(' | ')+' · scroll '+nw.sw+'x'+nw.sh+' · kbo '+nw.all.includes('KBO')+(nw.all.includes('KBO')?' '+nw.all.slice(Math.max(0,nw.all.indexOf('KBO')-60),nw.all.indexOf('KBO')+20):''));
    await page.screenshot({path:path.join(OUT,'ovs-news-'+width+'.png')});}
   /* 12-19 club posting offer: player sheet card (multi-year player without a clause), acceptance level + one offer per winter */
   {const po=await page.evaluate(()=>{DEMO.on=false;withRng(121905,()=>{buildWorld({lite:true});claimTeam(6);});G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];UI.title=false;UI.trimHidden=true;
     G.rolled=G.year;G.day=KD(11,10);const p=Object.values(G.players).filter(x=>x.team===G.user&&!x.foreign&&!milServing(x)).sort((a,b)=>ovr(b)-ovr(a))[0];Object.assign(p,{svc:8,age:27,faC:1,yrs:3,cyrs:4,mor:60,mlb:45});delete p.postC;delete p.pgo;
     A.player(p.id);UI.ptab='mgmt';renderSheet();const b=document.querySelector('[data-a="pgoAsk"]');b&&b.scrollIntoView({block:'center'});const card=b?b.closest('section'):null;
     return {id:p.id,prot:postProt(p),btn:!!b&&!b.disabled&&b.offsetParent!==null,txt:card?card.innerText:'',sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight};});
    await page.screenshot({path:path.join(OUT,'post-offer-'+width+'.png')});
    const p2=await page.evaluate(id=>{const b=document.querySelector('[data-a="pgoAsk"]');if(b)b.click();UI.ptab='mgmt';renderSheet();const p=G.players[id];const b2=document.querySelector('[data-a="pgoAsk"]');b2&&b2.scrollIntoView({block:'center'});const card=b2?b2.closest('section'):null;
     return {pgo:p.pgo,posted:(G.posting||[]).some(x=>x.pid===id),btn2:b2?b2.disabled:null,txt:card?card.innerText:'',sw:document.documentElement.scrollWidth};},po.id);
    await page.screenshot({path:path.join(OUT,'post-offer-after-'+width+'.png')});
    const ok=po.prot&&po.btn&&po.txt.includes('선수 수락 가능성')&&po.txt.includes('포스팅 제안')&&!!p2.pgo&&(p2.pgo.ok?p2.posted:(p2.btn2===true&&p2.txt.includes('거절')))&&!po.txt.includes('KBO')&&po.sw<=width+1&&p2.sw<=width+1;if(!ok)fails++;
    console.log((ok?'PASS ':'FAIL ')+width+' posting offer · protected '+po.prot+' · btn '+po.btn+' · '+JSON.stringify(po.txt.slice(0,140))+' · answer '+JSON.stringify(p2.pgo)+' posted '+p2.posted+' · after btn '+p2.btn2+' · scroll '+po.sw+'x'+po.sh);}
   if(errors.length){fails++;console.error('FAIL '+width+' page errors: '+errors.slice(0,3).join(' | '));}
   await ctx.close();
  }
 }finally{if(browser)await browser.close();await srv.close?.();}
 console.log(fails?'FAIL '+fails:'PASS league parity UI');process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
