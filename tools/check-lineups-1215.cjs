/* Run after node tools/build-site.cjs. Scoped fixtures, no remote services or real saves.
   BOARDS_OUT=/path keeps screenshots. BOARDS_ONLY=pitch|awards isolates a group. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
const out=process.env.BOARDS_OUT,only=process.env.BOARDS_ONLY;
if(out)fs.mkdirSync(out,{recursive:true});
function season(){
  DEMO.on=false;
  withRng(1280,()=>{buildWorld({});claimTeam(6);});
  ovsWorldStart();wpsMigrate();
  G.tut={done:true,step:99};G.medSet=true;G.stops=[];G.evs=[];
  UI.title=false;UI.trimHidden=true;G.entryY=G.year;
  if(!G.mgr[G.user])hireMgr(G.mmarket[0].id,3);
  G.day=G.cal.open+15;
  for(const t of G.teams)setEntry(t.id);
  roleSync(G.user);
  G.sea.y=G.year;G.allStars={};G.awards={};G.live=null;G.day=G.cal.asg-14;
  sceneProbe();
  for(const t of G.teams)G.sea.rec[t.id]={w:38,l:34,t:0};
  let k=0;
  for(const p of Object.values(G.players)){
    if(p.team==null||p.prospect||p.ys||p.joinY>G.year)continue;
    k++;
    Object.assign(p,{injOut:0,susp:0,fLeave:0,ntAway:0,frehab:false,hold:false,boy:0,mil:{done:true}});
    const line=lineFor(p,G.year,p.team,p.e1?'1군':'퓨처스');
    if(p.isP)Object.assign(line,{g:20,gs:p.id%2?15:0,outs:p.id%2?220+k%70:110+k%40,h:53+k%28,er:14+k%23,bb:12,so:63+k%30,w:3+k%7,sv:p.id%2?0:8+k%10});
    else Object.assign(line,{g:60,pa:250,ab:220,h:42+k%40,d:10,hr:3+k%18,rbi:21+k%36,bb:20,so:40,r:40,pos:p.pos,...(p.pos==='DH'||k%11===0?{pp:{DH:250},pos:'DH'}:{})});
  }
  withRng(222,()=>allStarSelect());
  A.go('roster:gplan');A.gpTab('pit');
}
async function run(){
  const server=await startSiteServer(path.resolve(__dirname,'../site'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    const errors=[],ev=(cb,arg)=>page.evaluate(cb,arg),el=q=>page.locator(q);
    page.setDefaultTimeout(20000);
    page.on('pageerror',e=>errors.push(e.message.slice(0,220)));
    page.on('response',r=>{if(r.status()>=400&&r.url().includes('/v16/champ/'))errors.push(r.url());});
    page.on('dialog',async d=>{errors.push(d.message());await d.dismiss();});
    await page.route('https://**/*',r=>r.abort());
    const action=(a,v)=>`[data-a="${a}"]`+(v==null?'':`[data-v="${v}"]`);
    const click=async(a,v)=>el(action(a,v)).first().click();
    const pick=(a,v)=>el(`[data-list-action="${a}"]`).selectOption(String(v));
    const size=async(width,height)=>{
      await page.setViewportSize({width,height});
      await ev(()=>render());
      await page.waitForTimeout(220);
    };
    const shot=async name=>{
      await page.mouse.move(1,1);
      await page.waitForTimeout(300);
      await ev(async()=>{
        await document.fonts.ready;
        await Promise.all([...document.images].filter(i=>i.loading!=='lazy').map(i=>i.decode().catch(()=>null)));
        const photo=document.querySelector('.victory-photo');
        if(photo){
          const im=new Image();
          im.src=getComputedStyle(photo).backgroundImage.match(/url\("([^"]+)"\)/)[1];
          await im.decode();
        }
      });
      const over=await ev(()=>{
        const bad=[...document.querySelectorAll('html,.ggc,.ggc-card,.ggc-person,.award-pitch,.asgh-body,.gp-farm,.gp-farm-row,.gp-scol,.gp-tcol,.victory,.victory-gallery')].filter(n=>n.scrollWidth>n.clientWidth+2&&n.clientWidth>0);
        return bad.map(n=>[n.className,n.clientWidth,n.scrollWidth]).slice(0,5);
      });
      assert.deepEqual(over,[],name+' width mismatch '+JSON.stringify(over));
      if(out)await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
      console.log('ok',name);
    };
    const show=async(q,top=false)=>{
      const loc=el(q).first();
      // Closing a player profile can restore its reading position on the next frame.
      await ev(async()=>{
        await document.fonts.ready;
        await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
      });
      await loc.scrollIntoViewIfNeeded();
      await loc.evaluate((x,atTop)=>x.scrollIntoView({block:atTop?'start':'center',inline:'nearest',behavior:'instant'}),top);
      await page.waitForTimeout(420);
      assert(await loc.evaluate(x=>{
        const r=x.getBoundingClientRect();
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        return hit&&x.contains(hit);
      }),q+' not reachable');
    };
    const openProfile=async selector=>{
      const loc=el(selector).first(),id=Number(await loc.getAttribute('data-v'));
      await loc.locator('b').first().click();
      assert.equal(await ev(()=>+UI.sheet),id,'profile');
      await ev(()=>{closeSheets();render();});
    };
    await openSiteGame(page,server.url);
    await ev(season);
    await page.waitForFunction(()=>typeof SCENE_OK==='boolean',null,{timeout:15000});
    assert(await ev(()=>SCENE_OK));

    if(only!=='awards'){
      // Keep the wide shot and the mobile shot on exactly the same game.
      const balance=async()=>{
        const offsets=await ev(()=>[...document.querySelectorAll('.gpit>.g-sp,.gpit>.fm-prow')].map(row=>{
          const rr=row.getBoundingClientRect(),cards=[...row.querySelectorAll('.fmc')].map(c=>c.getBoundingClientRect());
          return [Math.min(...cards.map(c=>c.left))-rr.left,rr.right-Math.max(...cards.map(c=>c.right)),rr.width];
        }));
        assert.equal(offsets.length,3);
        for(const [l,r,w] of offsets)assert(l>=-1&&r>=-1&&Math.abs(l-r)<w*.1,'uneven board '+JSON.stringify(offsets));
      };
      await balance();await shot('pitch-1366');
      await size(2048,1027);await balance();await shot('pitch-wide');
      await click('gpPitchLayout');
      assert.equal(await el('.gp-spread').count(),0);
      assert.equal(await ev(()=>localStorage.getItem('fo_pitch_board')),'packed');
      await shot('pitch-previous');
      await click('gpPitchLayout');await balance();
      const prepare=await ev(()=>{
        const arms=playersOf(G.user).filter(p=>p.isP&&!p.e1&&canUp(p));
        const a=arms.find(p=>hn('req'+G.day,p.id)>-1.2);
        const b=arms.find(p=>p!==a);
        b.downDay=G.day;
        const injured=arms.find(p=>p!==a&&p!==b);injured.injOut=18;
        const later=arms.find(p=>p!==a&&p!==b&&p!==injured);later.joinY=G.year+1;
        render();
        return {id:a.id,name:a.name,down:b.id,injured:injured.id,later:later.id,full:playersOf(G.user).filter(p=>p.e1).length===entryLimit()};
      });
      assert(prepare.full);
      const {id,name,down,injured,later}=prepare;
      const row=id=>`[data-farm="${id}"]`;
      const pending=()=>ev(()=>({ids:playersOf(G.user).filter(p=>p.e1).map(p=>p.id),rel:G.mgr[G.user].rel,day:G.day,plan:gpDraft(),req:playersOf(G.user).filter(p=>p.reqUp===G.day).map(p=>p.id)}));
      assert.equal(await el(row(later)).count(),0);
      for(const no of [down,injured]){
        assert.equal(await el(row(no)+' button[data-a=gpRequestUp]').count(),0);
        assert.match(await el(row(no)).innerText(),/등록 불가/);
      }
      // A draft can contain edits on more than one tab.
      await ev(()=>{
        A.gpPc(1);gpAct('r:0','r:1');
        const d=gpDraft();[d.lnR[0],d.lnR[2]]=[d.lnR[2],d.lnR[0]];render();
      });
      const original=await pending();
      assert.deepEqual((await ev(()=>[...gpChanged(gpDraft())])).sort(),['lnR','pc','rot']);
      await pick('gpFarmPick','ready');
      assert.equal(await el('.gp-farm-why').count(),0);
      await pick('gpFarmPick',id);
      assert.equal(await el('.gp-farm-row').count(),1);
      assert.equal(await el('.gp-farm select').inputValue(),String(id));
      await openProfile('.gp-farm-player');
      await click('gpRequestUp',id);
      assert((await el('#cfm').innerText()).includes(name));
      assert.match(await el('#cfm').innerText(),/말소/);
      await shot('callup-confirm');
      await click('cfmNo');
      assert.deepEqual(await pending(),original);
      await click('gpPv','sq');
      await page.waitForTimeout(430); // adjacent controls are replaced on a board change
      await click('gpAll','all');
      assert.deepEqual(await ev(()=>[UI.gpPv,UI.gpAll]),['sq','all']);
      const origin=el('tr[data-gpd="up:'+id+'"] td.gt-slot');
      await origin.scrollIntoViewIfNeeded();
      const destination=el('.g-sp [data-gpt="r:1"]').first();
      await origin.dragTo(destination);
      await el('#cfm .cfm').waitFor();
      assert((await el('#cfm').innerText()).includes(name),'dragging a reserve opens a request, never an immediate roster change');
      await click('cfmNo');
      assert.deepEqual(await pending(),original);
      await click('gpPv','av');
      const request=async n=>{
        await click('gpRequestUp',id);
        await ev(n=>{window.__testRng=FO_RNG;FO_RNG=()=>n;},n);
        try{await click('cfmOk');}finally{await ev(()=>{FO_RNG=window.__testRng;delete window.__testRng;});}
        return pending();
      };
      const refused=await request(.999);
      assert.equal(refused.rel,original.rel-2);
      assert.deepEqual(refused.plan,original.plan);
      assert.deepEqual(refused.ids,original.ids);
      assert.match(await el('.gp-call-status').innerText(),/않았습니다/);
      assert((await el('.gp-call-status').innerText()).includes(name));
      assert.equal(await el('.gp-farm select').inputValue(),String(id));
      const ok=await request(.001);
      assert.equal(await el('.gp-farm select').inputValue(),'all');
      assert(ok.req.includes(id)&&ok.ids.includes(id));
      assert.equal(ok.ids.length,original.ids.length);
      const gone=original.ids.filter(a=>!ok.ids.includes(a));
      assert.equal(gone.length,1);
      const demoted=await ev(id=>G.players[id].name,gone[0]);
      const notice=await el('.gp-call-status').innerText();
      assert(notice.includes(`\n${name} 1군 등록 · ${demoted} 말소`),notice);
      assert.equal(await el(row(id)).count(),0);
      const assignments=[...ok.plan.rot,...Object.values(ok.plan.pen).flat()].filter(n=>n!=null);
      assert(assignments.includes(id)&&!assignments.includes(gone[0]));
      assert.equal(new Set(assignments).size,assignments.length);
      assert.deepEqual(ok.plan.rot,original.plan.rot);
      assert.equal(ok.plan.pc,original.plan.pc);
      assert.deepEqual(ok.plan.lnR,original.plan.lnR);
      await shot('callup-complete');
      await size(390,844);
      await shot('pitch-phone');
      await click('gpFarmJump');
      await page.waitForTimeout(320);
      assert(await el('.gp-farm select').evaluate(t=>{const r=t.getBoundingClientRect();return r.top>86&&r.bottom<610;}),'mobile jump must reach the reserves');
      await shot('pitch-reserves-phone');
      await pick('gpFarmPick',down);
      assert.equal(await el('.gp-farm select').inputValue(),String(down));
      await show('.gp-farm-why');await shot('pitch-disabled-phone');
      assert.equal(await el('.gp-farm-row').count(),1);
      assert.match(await el('.gp-farm-explain').innerText(),/10일/);
      await pick('gpFarmPick','all');
      await show('.gp-farm-row:last-child .gp-farm-player');
      await size(360,740);await show('.gp-farm select');await shot('pitch-small');
      const counts=await el('.g-sp .fmc').evaluateAll(nodes=>{
        const rows={},lane=nodes[0].closest('.fm-lane').getBoundingClientRect();
        for(const n of nodes){
          const box=n.getBoundingClientRect();
          (rows[Math.round(box.top)]??=[]).push(box);
        }
        return Object.values(rows).map(R=>({
          n:R.length,centered:Math.abs((R[0].left-lane.left)-(lane.right-R[R.length-1].right))<2
        }));
      });
      assert.deepEqual(counts,[{n:3,centered:true},{n:2,centered:true}]);
      await show('.g-sp .fm-ll');await shot('pitch-small-rotation');
      await size(390,844);await click('gpFarmJump');
      await pick('gpFarmPick','ready');
      await click('gpRequestUp');
      const follow=await ev(()=>Number(document.querySelector('.gp-farm [data-a=gpRequestUp]').dataset.v));
      const relation=await ev(()=>G.mgr[G.user].rel);
      await ev(id=>{G.players[id].injOut=10;},follow);
      await click('cfmOk');
      assert(await ev(id=>!G.players[id].e1,follow),'stale offer was not submitted');
      assert.equal(await ev(()=>G.mgr[G.user].rel),relation);
      await pick('gpFarmPick','ready');
      const lastRequest=el('.gp-farm button[data-a="gpRequestUp"]').last();
      const lastName=await ev(id=>G.players[id].name,await lastRequest.getAttribute('data-v'));
      await lastRequest.click();
      await ev(()=>{window.__testRng=FO_RNG;FO_RNG=()=>.999;});
      try{await click('cfmOk');}finally{await ev(()=>{FO_RNG=window.__testRng;delete window.__testRng;});}
      await page.waitForFunction(name=>{
        const n=document.querySelector('.gp-call-status');
        if(!n||!n.innerText.includes(name))return false;
        const r=n.getBoundingClientRect();
        return n.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
      },lastName);
      assert.equal(await el('.gp-farm select').inputValue(),'ready');
      await shot('callup-last-phone');
      assert(await ev(()=>{
        const entryY=G.entryY;
        try{G.entryY=G.year-1;return !gpReserves().includes('gpRequestUp');}
        finally{G.entryY=entryY;}
      }),'no off-season registration');
      await size(1366,768);
      await ev(()=>{A.gpTab('off');});
      assert.equal(await el('.gp-farm').count(),0);
      await shot('neighbor-offense');
      console.log('PASS balanced lanes, filters, safety, rejection and full-roster acceptance with draft reconciliation');
    }


    if(only!=='pitch'){
      const noOverlaps=async()=>{
        const overlaps=await ev(()=>{
          const clashes=[];
          for(const board of document.querySelectorAll('.award-pitch')){
            const b=board.getBoundingClientRect();
            const rects=[...board.querySelectorAll('.award-caption,.award-portrait')].map(n=>n.getBoundingClientRect());
            for(const [i,r] of rects.entries()){
              if(r.top<b.top-1||r.bottom>b.bottom+1||r.left<b.left-1||r.right>b.right+1)clashes.push([i,'edge']);
              for(const [j,s] of rects.entries())if(j>i&&Math.min(r.right,s.right)-Math.max(r.left,s.left)>2&&Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>2)clashes.push([i,j]);
            }
          }
          return clashes;
        });
        assert.deepEqual(overlaps,[],'players or captions overlap '+JSON.stringify(overlaps));
      };
      const switchBothWays=async(k,old,modern)=>{
        await click('awardStyle',k);
        assert(await el(old).first().isVisible(),'old '+k);
        assert.equal(await ev(k=>localStorage.getItem('fo_award_'+k),k),'classic');
        // Guard against accidentally tapping a new control at the same location within 400 ms.
        await page.waitForTimeout(430);
        await click('awardStyle',k);
        assert(await el(modern).first().isVisible(),'new '+k);
      };
      const latePortrait=async selector=>{
        assert(await ev(q=>{
          const img=document.querySelector(q+' img[data-face-view]');
          const src=img?.getAttribute('src');
          if(!src)return false;
          img.removeAttribute('src');
          faceImageRefresh();
          return img.isConnected&&img.getAttribute('src')===src;
        },selector),'late portrait did not fill in place on '+selector);
      };
      await ev(()=>A.go('league:stat'));
      await click('secmenu','league|stat');
      await click('secgo','league|stat|itab|mg_league_stat:gg');
      assert.equal(await el('.ggc-card').count(),8);
      assert.equal(await el('.ggc-person').count(),24);
      assert.equal(await el('.ggc-person .av').count(),24);
      assert.match(await el('.ggc-status').innerText(),/예상 후보/);
      assert.equal(await el('.ggc-votes').count(),0);
      await shot('gg-candidates');
      await switchBothWays('ggList','[data-a=awardStyle][data-v=ggList]','.ggc-person');
      await openProfile('button.ggc-person');
      await click('ggcPos','P');
      const total=await ev(()=>ggcSeason().groups.find(g=>g.k==='P').rows.length);
      assert(total>3);assert.equal(await el('.ggc-person').count(),total);
      await show('.ggc-person:last-child');
      await click('ggcMine');
      assert.equal(await el(action('ggcMine')).getAttribute('aria-pressed'),'true');
      assert.equal(await el('.ggc-person:not(.ggc-own)').count(),0);
      assert((await el('.ggc-own').count())>0);
      await pick('ggcPos','OF');
      await page.waitForTimeout(430); // app suppresses accidental repeated taps
      await click('ggcMine');
      assert.equal(await el(action('ggcMine')).getAttribute('aria-pressed'),'false');
      assert.equal(await el('.ggc-card').count(),1);
      await shot('gg-outfield');
      await pick('ggcPos','');
      await size(390,844);await shot('gg-candidates-phone');
      await show('.ggc-card:last-child .ggc-person:last-child');
      await click('ggcPos','OF');
      await show('.ggc-person:last-child');
      await pick('ggcPos','');
      await size(1366,768);
      const privateCheck=await ev(()=>{
        // Candidate order and vote totals must not spoil a pending award.
        const z=withRng(211,()=>seasonAwards(G.year));
        z.pend.gg=true;
        const o=ggNomineesView(), copy=JSON.stringify(z.cand.gg);
        for(const group of Object.values(z.cand.gg)){
          group.reverse();
          for(const c of group)c.v=99999;
        }
        const blind=ggNomineesView();
        z.cand.gg=JSON.parse(copy);
        const n=G.games.length;
        G.games.push({day:G.day,season:G.year,line:{a:[1],h:[1]}});
        G.live={i:n,upto:0};
        const playing=ggNomineesView();G.live=null;G.games.pop();
        render();
        return [o===blind,!o.includes('ggc-votes')&&!o.includes('ggc-winner')&&!o.includes('수상 라인업'),playing.includes('결과 확인 전')&&!playing.includes('ggc-person')];
      });
      assert.deepEqual(privateCheck,[true,true,true]);
      await shot('gg-pending');
      await switchBothWays('ggList','.ggb-grid .ggb-r','.ggc-person');
      await ev(()=>{G.awards[G.year].pend.gg=false;G.day=KD(12,10);render();});
      assert.equal(await el('.ggc-winner').count(),10);
      assert.equal(await el('[data-ggc="OF"] .ggc-winner').count(),3);
      await shot('gg-results');
      await click('ggcField');
      assert.equal(await el('.ggf button.award-player').count(),10);
      assert.equal(await el('.ggf .award-count').count(),10);
      await noOverlaps();await shot('gg-winners');
      await openProfile('.ggf .award-player');
      await switchBothWays('gg','.ggf-m','.ggf .award-player');
      await size(390,844);
      await noOverlaps();await shot('gg-winners-phone');
      await size(320,640);
      await noOverlaps();await shot('gg-winners-narrow');
      await size(1366,768);
      await click('ggcField');
      await ev(()=>{A.cerOpen(G.year+':gg');A.cerAll();});
      await el('.cer-end .awb-list').waitFor();
      await shot('gg-ceremony');
      await latePortrait('.cer-end .award-pitch');
      assert.equal(await el('.cer-end .awb-r').count(),10);
      assert(await ev(()=>{
        const b=q=>document.querySelector(q).getBoundingClientRect();
        const votes=b('.cer-end .awb-list');
        return votes.top>=b('.cer .sheet-head').bottom-1&&votes.bottom<=b('.cer-ft').top+1;
      }),'vote table must not cover the title or close control');
      await noOverlaps();await switchBothWays('gg','.cer-end .ggf-m','.cer-end .award-pitch');
      await el('.cer .cer-ft [data-a="closeSheet"]').click();
      await el('.cer:visible').waitFor({state:'hidden'});
      const past=await ev(()=>{
        const y=G.year-1,z=G.awards[G.year];
        const one={...z.gg.C,id:999999991,name:'아주 긴 이름을 가진 은퇴 선수'};
        G.awards[y]={y,cmp:true,cn:{gg:{P:17}},gg:{P:z.gg.P},cand:{gg:{P:z.cand.gg.P.slice(0,3)}},L1:{gg:{C:one}},lgN:['가 리그','나 리그']};render();
        return y;
      });
      await pick('ggcYear',past);
      assert.match(await el('.ggc-status').innerText(),/보관/);
      assert.match(await el('[data-ggc="P"]').innerText(),/17명 중 3명 보관/);
      await pick('ggcLeague',1);
      assert.equal(await el('.ggc-person').count(),1);
      assert.equal(await el('button.ggc-person').count(),0);
      assert.match(await el('.ggc-person').innerText(),/은퇴 선수/);
      await click('ggcField');
      await size(360,740);await noOverlaps();await shot('gg-history');
      await pick('ggcYear',past+1);
      assert.equal(await el('.ggc-winner').count(),10);
      await size(1366,768);
      await ev(()=>{G.day=G.cal.asg-14;A.go('league:asg');});
      await click('itab','asgh:lineup');
      assert.equal(await el('.award-pitch').count(),2);
      for(const k of ['나눔','드림']){
        const players=await el(`.award-pitch[data-side="${k}"] .award-player[data-a="player"]`).evaluateAll(ns=>ns.map(n=>Number(n.dataset.v)).sort((a,b)=>a-b));
        assert.deepEqual(players,await ev(k=>G.allStars[G.year].teams[k].filter(p=>p.starter).map(p=>p.id).sort((a,b)=>a-b),k));
      }
      await noOverlaps();await shot('all-star');
      await openProfile('.award-pen .award-player');
      await switchBothWays('asg','.asf .asf-p','.award-pitch');
      await size(390,844);await noOverlaps();await shot('all-star-phone');
      await show('.award-pitch:last-child .award-pen .award-player');
      await size(320,700);await noOverlaps();await shot('all-star-narrow');
      await size(1366,768);
      await click('itab','asgh:roster');
      assert.equal(await el('.award-pitch').count(),0);
      await shot('neighbor-all-star');
      const waiting=await ev(()=>{
        G.day=KD(11,2);
        G.champScene={y:G.year,day:G.day,op:3,w:4,l:2};G.champWo={[G.year]:true};
        UI.wkres={};champSceneShow();
        const hidden=!document.querySelector('#champScene');
        UI.wkres=null;champSceneShow();return hidden;
      });
      assert(waiting);assert.equal(await el('.victory-stars li').count(),5);
      await shot('champion');
      await latePortrait('#champScene');
      await switchBothWays('champ','.cs-card','.victory');
      assert(!await ev(()=>G.champScene.seen));
      await size(390,844);await shot('champion-phone');
      await click('champSceneClose');
      assert(await ev(()=>G.champScene.seen));
      assert.match(await el('.victory-caption').innerText(),/끝내기/);
      await shot('walk-off-phone');
      await click('champMomPick',2);assert.equal(await ev(()=>UI.cm.i),2);
      await click('champMomPick',1);await size(1366,768);await shot('champion-gallery');
      await switchBothWays('champ','.cm-box','.victory-gallery');
      for(let i=0;i<4;i++){
        await click('champMomPick',i);
        const width=await el('#champMoment img').evaluate(async im=>{await im.decode();return im.naturalWidth;});
        assert(width>0);
      }
      await click('champMomNext');
      assert.equal(await el('#champMoment').count(),0);
      await ev(()=>champSceneShow());assert.equal(await el('#champScene').count(),0);
      console.log('PASS candidates, private ballot, archived year/division, both lineups, champion gallery and legacy layouts');
    }

    assert.deepEqual(errors,[]);
  }finally{
    await browser?.close();
    await server.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
