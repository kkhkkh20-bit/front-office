// Use a disposable in-season game. Test the OB invitation, then the separate contract confirmation.
const assert=require('node:assert/strict');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const widths=(process.env.WIDTHS||'1366,390').split(',').map(Number);
const heights={320:667,390:844,568:320,844:390,1100:680,1366:768};
async function exercise(app,w){
  const {page,errors,settle}=await app.prepare(w,heights[w]||768);
  page.setDefaultTimeout(12000);
  const act=async selector=>{
    const el=page.locator(selector);
    await el.scrollIntoViewIfNeeded();
    if(w<1100)await el.tap();else await el.click();
    await settle(200);
  };
  const invite=id=>'[data-a=obAct][data-v="'+id+':front"]';
  try{
    const ids=await page.evaluate(()=>{
      obInit();
      const base=G.ob.find(obMine)||G.ob[0],other=G.teams.find(t=>t.id!==G.user).id;
      // A former club member at either end of the age range. The existing appointment belongs to a real department.
      const add=(id,age,away=false)=>{
        const o={...JSON.parse(JSON.stringify(base)),id,fid:'test-'+id,team:G.user,tys:{[G.user]:{ys:12,war:35}},name:'이후보',
          path:'front',age,retY:G.year-3,readyY:G.year,alt:away?{k:'front',tid:other,t:'다른 구단 프런트'}:null,bond:5,log:[]};
        G.ob.push(o);return o;
      };
      add('qYoung',27);add('qOld',66);add('qFree',28);add('qOther',65,true);
      const busy=add('qBusy',43,true);
      add('qWait',39).readyY=G.year+1;
      for(let i=0;i<20;i++)add('qMany'+i,35+i);
      A.go('club:ob');
      const legacy=!frtOn()&&document.querySelector('[data-a=obAct][data-v="qFree:front"]')?.textContent;
      G.day=dnum(G.year,11,1);frtInit();UI.foSel=null;
      frtPut(other,'ops','h',frtObPerson(busy),2,'영입');
      A.go('club:ob');workspaceReveal('.obg');
      return {other,me:G.user,legacy};
    });
    assert.equal(ids.legacy,'프런트로 채용');
    await settle();
    for(const id of ['qYoung','qOld','qBusy'])assert(await page.locator(invite(id)).isDisabled(),id+' must be unavailable');
    for(const id of ['qFree','qOther'])assert(await page.locator(invite(id)).isEnabled(),id+' must be available');
    const snapshot=()=>page.evaluate(()=>JSON.stringify([G.ob,G.frt,G.pr?.fan,G.news?.length,G.log?.length]));
    const before=await snapshot();
    for(const id of ['qYoung','qOld','qBusy','qWait'])await page.evaluate(id=>A.obAct(id+':front'),id);
    assert.equal(await snapshot(),before,'replayed invitation changed an ineligible player, an existing seat or fans');
    assert.equal(await page.evaluate(()=>frtWhere('fobqBusy')?.tid),ids.other);
    await page.evaluate(()=>workspaceReveal('.obg'));await settle(420);
    await act(invite('qOther'));
    const status=()=>page.evaluate(()=>[obWhere(obOf('qOther')).tid,frtWhere('fobqOther'),obOf('qOther').bond,obOf('qOther').log.length]);
    assert.deepEqual(await status(),[ids.me,null,10,1]);
    assert(await page.locator('.fdp').isVisible(),'invitation should open front office');
    const once=await snapshot();
    await page.evaluate(()=>A.obAct('qOther:front'));
    assert.equal(await snapshot(),once,'repeated invitation granted another bonus');
    await act('.fdp-seat[data-v="ops:h"]');
    for(const order of ['ability','cost']){
      await act('[data-a=foOrder][data-v="'+order+'"]');
      const list=await page.evaluate(order=>{
        const pool=frtCands(G.user,'ops','h',true);
        pool.sort((a,b)=>order==='cost'?a.sal-b.sal||b.ab-a.ab:b.ab-a.ab||a.sal-b.sal);
        const rendered=[...document.querySelectorAll('[data-a=frtHire]')].map(x=>x.dataset.v);
        return {expected:pool.map(x=>x.c.id),rendered,overflow:document.documentElement.scrollWidth-innerWidth};
      },order);
      assert(list.expected.length>24,'long candidate pool');
      assert.deepEqual(list.rendered,list.expected,'missing candidate in '+order+' order');
      assert(list.rendered.includes('fobqFree')&&list.rendered.includes('fobqOther')&&!list.rendered.includes('fobqBusy'));
      assert(list.overflow<=1,'candidate overflow');
    }
    await act('[data-a=foYrs][data-v="1"]');
    const hire='[data-a=frtHire][data-v="fobqOther"]';
    await act(hire);
    assert.match(await page.locator('#cfm').innerText(),/이후보/);
    await act('#cfm [data-a=cfmNo]');
    assert.deepEqual(await status(),[ids.me,null,10,1]);
    await act(hire);await act('#cfm [data-a=cfmOk]');
    assert.deepEqual(await page.evaluate(()=>[frtWhere('fobqOther'),frtSeat(G.user,'ops','h')?.yrs,frtAll().filter(c=>c.ob==='qOther').length]),
      [{tid:ids.me,d:'ops',r:'h'},1,1]);
    assert.deepEqual(errors,[]);
    console.log('PASS',w,'OB eligibility, valid transfer, repeated request, all candidates in both orders, cancelled and confirmed job');
  }finally{await page.close();}
}
(async()=>{
  const app=await reviewBrowser('index.html');
  try{for(const w of widths)await exercise(app,w);}finally{await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
