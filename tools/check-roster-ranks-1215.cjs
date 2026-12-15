'use strict';
const assert=require('node:assert/strict');
// Run after bash build.sh. The browser helper uses an isolated local game.
// Small screens may paginate the expanded table, even for the selection buttons.
require('./lib/roster-browser-1214.cjs')(async({page,click,wait,fit})=>{
  page.setDefaultTimeout(15000);
  const boot=async (file,custom=false)=>{
    const summary=await page.evaluate(({file,custom})=>{
      const sheets=rosterSetSimpleTemplate(RS_Y0),clubs=sheets.구단;
      const k=clubs[0].indexOf('지난 시즌 순위');
      if(k<0)throw Error('missing rank field: '+clubs[0]);
      for(let i=1;i<clubs.length;i++)clubs[i][k]=file?clubs.length-i:'';
      if(file){
        // Regular season winner finishes second in the final. Optional custom order wins over both.
        const put=(k,v)=>sheets.로스터.find(r=>r[0]===k)[1]=v;
        put(RS_KEYS.champ,clubs.at(-2)[1]); put(RS_KEYS.runner,clubs.at(-1)[1]);
        if(custom)for(let i=1;i<clubs.length;i++)put(rsPick(i),clubs[clubs.length-i][1]);
      }
      const p=rsApplyData({sheets},RS_WORLDS[RS_Y0]);
      if(p.errors.length)throw Error(p.errors.slice(0,4));
      UI.rs.preview=p;
      rsLaunch(p);
      const w=UI.world;
      const list=w.previewTake.map(({tid,prev,proj})=>({tid,prev,proj}));
      return {list,year:w.year,order:w.rosterSet.order,has:rsFileRanks(),start:!!UI.rsStart};
    },{file,custom});
    assert.equal(summary.has,file);
    assert.ok(summary.start&&summary.list.length>1);
    if(file)assert.deepEqual(summary.list.slice().sort((a,b)=>a.tid-b.tid).map(x=>x.prev),
      summary.list.map((_,i)=>summary.list.length-i),'uploaded order');
    await wait(()=>document.querySelectorAll('.rs-comparison tbody tr').length===UI.world.previewTake.length);
    if(file){
      const found=await page.evaluate(()=>{
        const w=UI.world, gm=tid=>{
          const node=document.createElement('div');
          node.innerHTML=gpFirstDraft(tid);
          return node.textContent;
        };
        return w.previewTake.slice().sort((a,b)=>a.tid-b.tid).map(x=>[rsDraftRank(x),gm(x.tid),x.rsPick2]);
      });
      const expected=found.map((_,i)=>i+1);
      if(custom)expected.reverse();
      else expected.splice(-2,2,found.length,found.length-1);
      for(const [i,k] of expected.entries()){
        assert.equal(found[i][0],k,'roster card '+i);
        assert.equal(found[i][2],k,'second round '+i);
        assert.match(found[i][1],new RegExp('드래프트 '+k+'순위'),'GM screen '+i);
        assert.match(found[i][1],custom?/로스터에 지정한 순서/:/최종 순위의 역순/);
      }
    }
    return summary;
  };
  const checkOrder=async (w,k)=>{
    const a=await page.evaluate(()=>{
      const t=document.querySelector('.rs-comparison'),d=document.documentElement;
      const arr=q=>[...document.querySelectorAll(q)].map(item=>+item.dataset.v);
      return {cards:arr('.tpg .tp-take'),rows:arr('.rs-comparison tbody .tp-club'),key:rsRankKey(),
        pressed:document.querySelector('[data-a=rsRankSort][aria-pressed=true]')?.dataset.v,
        stored:localStorage.getItem('fo-roster-rank'),
        label:t.querySelector('th[aria-sort]')?.textContent,
        order:UI.world.rosterSet.order,
        list:UI.world.previewTake.map(({tid,prev,proj})=>({tid,prev,proj})),
        overflow:d.scrollWidth-d.clientWidth};
    });
    const expected=w.list.slice().sort((a,b)=>a[k]-b[k]||a.tid-b.tid).map(x=>x.tid);
    assert.deepEqual(a.cards,expected,'card order');
    assert.deepEqual(a.rows,expected,'row order');
    assert.deepEqual(a.list,w.list,'world changed');
    assert.deepEqual(a.order,w.order,'draft order changed');
    assert.equal(a.key,k);
    assert.equal(a.pressed,w.has?k:undefined);
    assert.equal(a.label,k==='prev'?(w.year-1)+' 정규':w.year+' 예상');
    assert.equal(a.overflow,0);
    return a.stored;
  };
  async function checkPages(compact){
    const sel='.rs-comparison .twpg';
    const bar=page.locator(sel);
    const up=bar.locator('button').first(),dn=bar.locator('button').last();
    const enabled=async b=>await b.isVisible()&&await b.isEnabled();
    await page.waitForTimeout(270);
    for(let i=0;await enabled(up);i++){assert(i<10);await up.click();}
    const wanted=await page.locator('.rs-comparison th').allTextContents();
    assert.ok(wanted.includes('연간 예산')&&wanted.includes('좌석'),'comparison data');
    const shown=new Set(),clubs=new Set();
    for(let i=0;i<12;i++){
      const m=await page.evaluate(()=>{
        const box=document.querySelector('.rs-comparison .tpcmp-w'),table=box.querySelector('table');
        return {headers:[...table.querySelectorAll('th')].map((el,index)=>el.offsetWidth?index:-1).filter(i=>i>=0),
          starts:[...table.querySelectorAll('button[data-a=start]')].filter(el=>el.offsetWidth>0).map(el=>+el.dataset.v),
          over:table.getBoundingClientRect().width-box.clientWidth,doc:document.documentElement.scrollWidth-innerWidth};
      });
      assert(m.doc<=1&&m.over<=2,'comparison width '+JSON.stringify(m));
      for(const tid of m.starts)clubs.add(tid);
      for(const h of m.headers)shown.add(h);
      if(!await enabled(dn))break;
      await dn.click();
    }
    const expected=wanted.map((v,i)=>i).filter(i=>!compact||i<=2||i===wanted.length-1);
    assert.deepEqual([...shown].sort((a,b)=>a-b),expected,'unreachable columns');
    assert.deepEqual(clubs,new Set(file.list.map(x=>x.tid)),'team selection is unreachable');
  }
  const file=await boot(true);
  await fit('file-initial');await checkOrder(file,'prev');
  for(const [width,height] of [[1366,768],[390,844],[320,720],[760,700],[761,700],[768,1024]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(300);
    for(const k of ['proj','prev']){
      await click('rsRankSort',k);
      await page.waitForTimeout(240);
      assert.equal(await checkOrder(file,k),k,'stored presentation preference');
    }
    const toggle=page.locator('[data-a=rsRankMore]');
    assert.equal(await toggle.isVisible(),width<=760,width+' expected responsive columns toggle');
    await checkPages(width<=760);
    if(width<=760){
      await click('rsRankMore');
      await checkPages(false);
      await click('rsRankMore');
      await checkPages(true);
    }
    console.log('PASS',width,'club order, comparison columns and selection');
  }
  await page.setViewportSize({width:1366,height:768});
  await boot(true,true);
  const fallback=await boot(false);
  await checkOrder(fallback,'proj');
  await fit('no-ranks');
  console.log('PASS club ranking, expanded columns, file fallback and draft order');
}).catch(e=>{console.error(e.stack||e);process.exitCode=1;});
