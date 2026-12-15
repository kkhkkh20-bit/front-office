/* A slot switch should release the last career even if the next player
   never revisits the same optional screens. Use the same date and IDs. */
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');

(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{});
    const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(server.url);
    await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
    const report=await page.evaluate(()=>withRng(1215,()=>{
      DEMO.on=false;newGame(6);fdStart();
      let steps=0;while(G.fd&&!G.fd.done&&steps++<500)fdAdvance(true);
      hireMgr(G.mmarket[0].id,3);G.tut={done:true,step:99};G.medSet=true;
      UI.title=false;A.go('home');uiSaveSync();
      const old=G,player=playersOf(G.user)[0];
      const roots=()=>({
        archive:_chronGame,career:UI._atC?.g,season:UI._atS?.g,standings:UI._trk?.g,national:UI._ntP?.g,
        chart:UI.dsCurG,scouts:_covC?.g,fence:_fenceEffC?.g,rates:_lgR?.g,
        mail:_msMemo?.g,aliases:_tnA?.g,images:_imgC?.g,faces:FACE_VIEW_G,
        office:officeBook?.g,college:collegeBook?.g
      });
      const held=()=>Object.entries(roots()).filter(([,g])=>g===old).map(([k])=>k);
      chronArchiveInit();atCareer();atSeason(false,'all');projNow();ntProj('wbc');obsCoverage();
      lgRates(false);tnAliasMap();fenceEffMemo('test',()=>17);
      const was=UI._rendering;
      try{UI._rendering=true;mailStatus(G.mail[0]||{});}finally{UI._rendering=was;}
      officeFaceIndex({pid:123456,age:42});
      const prospect=Object.values(G.players).find(p=>p.college&&amFaceOn(p));
      if(prospect)collegeFaceBook(prospect);
      const view=faceViewAttrs(player,false),photoVersion=imgCache().v;
      G.dsCharts=[{...dsCfg(),v:1,id:'c1',name:'진루',used:1,at:G.day}];G.dsSeq=1;
      UI.dsCurG=G;UI.dsCur='c1';UI.dsSel=player.id;
      const ask=()=>{
        const field=document.createElement('input');
        field.id='dsName';field.value='진루';document.body.append(field);
        try{A.dsSave();}finally{field.remove();}
        return UI.dsOver==='진루'&&dsMine().includes('data-v="over"');
      };
      const pending=ask();
      const ready=held();
      uiSaveSync();
      const stillHere=held(),sameView=faceViewAttrs(player,false)===view;
      G=JSON.parse(JSON.stringify(old));worldReset();uiSaveSync();
      const previous=held(),stalePortrait=[...FACE_VIEWS.values()].some(v=>v.o===player);
      const chart=UI.dsCurG===G?UI.dsCur:null;
      const stalePrompt=dsMine().includes('data-v="over"'),selected=UI.dsSel;
      const before=JSON.stringify(G.dsCharts);
      A.dsSave('over');
      const otherIntact=before===JSON.stringify(G.dsCharts)&&G.dsSeq===1;
      const second=ask();
      G.dsCharts=[{...G.dsCharts[0]}]; // Same name and id, different chart.
      A.dsSave('over');
      const replacementIntact=before===JSON.stringify(G.dsCharts)&&G.dsSeq===1;
      const ownPending=ask();uiSaveSync();A.dsSave('over');
      const ownSaved=G.dsSeq===2&&G.dsCharts.length===1&&G.dsCharts[0].used===2&&UI.dsCurG===G&&!UI.dsOver;
      const next=imgCache();
      const reloaded=next.g===G&&next.v>photoVersion&&faceViewAttrs(G.players[player.id],false)!==view;
      return {ready,stillHere,sameView,previous,stalePortrait,chart,reloaded,pending,stalePrompt,
        selected,otherIntact,second,replacementIntact,ownPending,ownSaved};
    }));
    assert.deepEqual(errors,[]);
    assert.deepEqual(report.ready,['archive','career','season','standings','national','chart',
      'scouts','fence','rates','mail','aliases','images','faces','office','college']);
    assert.deepEqual(report.stillHere,report.ready);
    assert.ok(report.sameView);
    assert.ok(report.pending&&report.second&&report.ownPending);
    assert.ok(report.otherIntact&&!report.stalePrompt,'Stale overwrite across saves '+JSON.stringify(report));
    assert.ok(report.replacementIntact&&report.ownSaved,'Overwrite must use the confirmed chart');
    assert.ok(report.selected==null);
    assert.deepEqual(report.previous,[],'Previous game still held by '+report.previous.join(', '));
    assert.equal(report.stalePortrait,false);
    assert.equal(report.chart,null);
    assert.ok(report.reloaded);
    for(const width of [1366,390]){
      await page.setViewportSize({width,height:width===390?844:768});
      const layout=await page.evaluate(()=>{
        A.go('home');
        return [document.documentElement.scrollWidth<=innerWidth+1,
          innerWidth<700||document.documentElement.scrollHeight<=innerHeight+1];
      });
      assert.deepEqual(layout,[true,true],'After loading, width '+width);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS save switch UI',report.ready.join(', '));
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
