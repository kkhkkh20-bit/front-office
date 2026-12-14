/* Exercise the actual calendar mail, not just the roster page. The test league is disposable. */
const assert=require('node:assert/strict'),path=require('node:path');
const {reviewBrowser}=require('./ui-review-1213.cjs');
function announce(){
  G.day=G.cal.asg-28;
  for(const p of Object.values(G.players)){
    if(p.team==null||!p.e1||!asgCanPlay(p,null,G.day,G.year))continue;
    const r=lineFor(p,G.year,p.team,'1군');
    if(p.isP){r.g=20;r.outs=130;r.er=15;}
    else{r.g=60;r.pa=250;r.ab=220;r.h=70;r.pos=p.pos;}
  }
  const mine=allStarPool(G.year).filter(x=>x.p.team===G.user);
  const a=mine[0].p, b=mine[1].p;
  a.name='민준호'; b.name='알렉스 <포수> & 리';
  const v=asgVoteNews(1);lcalEvents(G.day);
  G.day=G.cal.asg-14;
  const sel=allStarSelect();lcalEvents(G.day);
  const list=Object.values(sel.teams).flat(), team=list.filter(x=>x.t===G.user);
  const alias=playersOf(G.user).find(p=>!list.some(x=>x.id===p.id));
  alias.name=team[0].name;
  const get=(title,ids)=>{
    const m=G.mail.find(x=>x.subj===title);
    if(!m)throw Error('missing '+title);
    return {id:m.id,body:m.body,ids,saved:m.pids};
  };
  return [
    get(G.year+' 올스타 명단 발표',team.map(x=>x.id)),
    get('올스타 선수단 투표·감독 추천 결과',[...list.filter(x=>x.starter),...list.filter(x=>!x.starter)].map(x=>x.id)),
    get('올스타 팬 투표 1차 중간 집계',Object.values(v.top).flat().map(x=>x[1]))
  ];
}
function article(){
  const card=document.querySelector('.ibm .mailbody'), doc=document.documentElement;
  if(!card||card.querySelector('포수')||doc.scrollWidth>innerWidth+1||doc.scrollHeight>innerHeight+1||card.scrollWidth>card.clientWidth+1)throw Error('article or frame');
  return {text:[...card.querySelectorAll('p')].map(n=>n.textContent).join('\n'),
    ids:[...card.querySelectorAll('[data-a=player]')].map(x=>+x.dataset.v),
    table:[...document.querySelectorAll('.ibd-sec .ibd-t [data-a=player]')].map(x=>+x.dataset.v)};
}
async function check(app,width){
  const phone=width<700,{page:p,errors}=await app.prepare(width,phone?844:768);
  const click=async el=>{if(phone)await el.tap();else await el.click();};
  try{
    p.setDefaultTimeout(10000);
    const cases=await p.evaluate(announce);
    assert.ok(cases[0].ids.length>0&&cases[1].ids.length>12);
    for(const [i,m] of cases.entries()){
      assert.deepEqual(m.saved,m.ids);
      for(const old of [false,true]){
        await p.evaluate(({id,old})=>{
          closeSheets();
          if(old)delete ibEntry(id).pids;
          A.mailJump(id);
        },{id:m.id,old});
        const out=await p.evaluate(article);
        assert.equal(out.text,m.body);
        assert.deepEqual(out.ids,m.ids);
        assert.deepEqual(out.table,[...new Set(m.ids)]);
        if(!old||i===2)continue;
        const id=i===0?m.ids[0]:m.ids.at(-1);
        if(i===1)await click(p.locator('.ibd-sec details.mfold>summary'));
        const player=p.locator((i===0?'.mailbody':'.ibd-sec .ibd-t')+' [data-a=player][data-v="'+id+'"]').first();
        await click(player);
        await p.waitForFunction(v=>UI.sheet===v,id);
      }
    }
    const retired=await p.evaluate(m=>{
      closeSheets();
      const id=m.ids[0],player=G.players[id];
      archPlayer(player);
      if(!G.arch?.[id]?.rows?.length)throw Error('test needs a former player');
      delete G.players[id];
      A.mailJump(m.id);
      return {id,name:player.name};
    },cases[0]);
    const archived=await p.evaluate(article);
    assert.deepEqual(archived.ids,cases[0].ids);
    assert.deepEqual(archived.table,cases[0].ids);
    await click(p.locator('.ibd-t [data-a=player][data-v="'+retired.id+'"]').first());
    await p.waitForFunction(q=>UI.sheet===q.id&&document.querySelector('#sheet')?.textContent.includes(q.name),retired);
    const unknown=await p.evaluate(m=>{
      closeSheets();
      const note=ibEntry(m.id);note.pids=m.ids.slice();note.pids[0]=999999999;
      A.mailJump(note.id);
      return document.querySelector('.mailbody .nolink')?.textContent;
    },cases[0]);
    assert.ok(unknown&&cases[0].body.includes(unknown),'missing player resolved to an unrelated namesake');
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'All-Star club, recommendations, poll, old save, table expansion, exact profile, archive, missing ID',cases.map(x=>x.ids.length));
  }finally{await p.close();}
}
(async()=>{
  const app=await reviewBrowser(process.argv[2]||path.resolve(__dirname,'../index.html'),{site:!!process.env.SITE});
  try{for(const w of (process.env.WIDTHS||'1366,390').split(',').map(Number))await check(app,w);}
  finally{await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
