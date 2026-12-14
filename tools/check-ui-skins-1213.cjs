/* Skin choice must be visual and local to the device. Exercise the actual
   menu and app controls, including keyboard, blocked storage and a reload. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {reviewBrowser}=require('./ui-review-1213.cjs');

function contrast(fg,bg){
  const light=hex=>.05+(hex.length===4?hex.replace(/[0-9a-f]/gi,c=>c+c):hex).match(/[0-9a-f]{2}/gi).reduce((a,h,i)=>{
    const v=parseInt(h,16)/255;
    return a+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  },0);
  return Math.max(light(fg),light(bg))/Math.min(light(fg),light(bg));
}
// Use the lightest possible backdrop when calculating the minimum contrast
// for a custom colour, a gradient stop or a photograph at full brightness.
function onWhite(hex,pct){
  assert(/^#[a-f0-9]{6}$/i.test(hex));
  const alpha=parseFloat(pct)/100;
  assert(alpha>0&&alpha<=1);
  return '#'+hex.slice(1).match(/../g).map(h=>Math.round(255+(parseInt(h,16)-255)*alpha).toString(16).padStart(2,'0')).join('');
}
function skinSnapshot(){
  const root=document.documentElement,style=getComputedStyle(root);
  const rect=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round);};
  const visible=s=>Array.from(document.querySelectorAll(s)).filter(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.height>0;});
  const marks=visible('.fo-skin').map(e=>({
    v:e.dataset.v,pressed:e.getAttribute('aria-pressed'),box:rect(e),
    check:getComputedStyle(e.querySelector('.fo-skin-go .fo-picked')).visibility,
    overflow:[e,...e.querySelectorAll('.fo-skin-name,.fo-skin-demo')].some(n=>n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1),
    stroke:e.dataset.v==='team'&&e.querySelector('.fo-skin-demo img,.fo-skin-demo .badge')?'club':getComputedStyle(e.querySelector('.fo-skin-demo .state-glyph path')||e).stroke,
    ink:getComputedStyle(e.querySelector('.fo-skin-go')).color,
    action:getComputedStyle(e.querySelector('.fo-skin-go')).backgroundColor
  }));
  const page=document.scrollingElement;
  return {skin:foSkin(),stored:localStorage.getItem(FO_SKIN_KEY),marks,
    goText:style.getPropertyValue('--go-ink').trim(),
    alphas:['--fo-surface-alpha','--fo-stripe-alpha'].map(k=>style.getPropertyValue(k).trim()),
    colors:['--panel','--panel2','--fr-hover','--fr-open','--go','--go-hi'].map(k=>style.getPropertyValue(k).trim()),
    grade:['--grade-low','--grade-40','--grade-55','--grade-70','--grade-80',
      '--prev-red','--prev-orange','--prev-yellow','--prev-lime','--prev-green','--prev-cyan','--prev-blue','--prev-sky']
      .map(k=>style.getPropertyValue(k).trim()),
    ink:getComputedStyle(document.querySelector('.goset .continue b')||root).color,
    action:getComputedStyle(document.querySelector('.goset .continue')||root).backgroundColor,
    panel:style.getPropertyValue('--panel'),w:page.scrollWidth-page.clientWidth,h:page.scrollHeight-page.clientHeight,
    layout:visible('.fo-skin,.fo-skin-card,.fo-rating-choice,.fo-rating-card,nav.subtabs,nav.bnav,.roster-actions,.rname,.rt-slot thead th,.rt-slot tbody tr,.pc2-card,.detail-navigation,.pf-attributes,.staff-identity,.trade-result,.trade-task-tools,.gp-wrap,.p-state,.helpbtn,.goset').map(rect),
    dims:[...visible('.rt-slot .state-glyph,.p-state .state-glyph').slice(0,8)].map(rect)};
}
function controls(s,w,key){
  assert.equal(s.skin,key);
  const surfaces=s.colors.slice(0,4).concat(s.alphas.map((a,i)=>onWhite(s.colors[i],a)));
  for(const bg of surfaces)for(const fg of s.grade){
    assert(contrast(fg,bg)>=4.5,key+' grade '+fg+' contrast on '+bg);
  }
  for(const bg of s.colors.slice(4))assert(contrast(s.goText,bg)>=4.5,key+' action label on '+bg);
  // 5 presets → 2 live choices plus the same 5 presets.
  assert.equal(s.marks.length,7,'each surface has just one set of controls');
  assert.deepEqual(s.marks.filter(n=>n.pressed==='true').map(n=>n.v),[key]);
  assert.deepEqual(s.marks.filter(n=>n.check==='visible').map(n=>n.v),[key]);
  const [team,custom,a,b,c]=s.marks;
  assert.deepEqual(s.marks.map(m=>m.v),['team','custom','base','charcoal','classic','burgundy','gold']);
  assert(team.box[1]+team.box[3]<=a.box[1],'overlapping palette rows');
  assert.notEqual(a.stroke,c.stroke,'the classic glyph should be filled');
  assert.notEqual(a.action,b.action,'blue and green advance buttons should differ');
  assert.equal(b.action,c.action,'both green actions use the same token');
  assert.equal(new Set(s.marks.slice(2).map(m=>m.action)).size,4);
  let edge=0;
  for(const m of s.marks){
    const [x,y,width,height]=m.box;
    assert(!m.overflow,m.v+' option text or artwork outside card at '+w);
    if(m===a)edge=0;
    const ref=m===team||m===custom?team:a;
    assert(Math.abs(width-ref.box[2])<=1&&y===ref.box[1]&&height===ref.box[3]&&height>=44,JSON.stringify(m));
    assert(x>=edge&&x+width<=w+1);
    edge=x+width;
  }
  assert.equal(s.w,0,'page overflow on '+w);
}
function sameSize(a,b,tag){
  assert.notEqual(a.skin,b.skin,tag+' must change preset');
  assert.equal(a.panel,b.panel,tag+' keep panels neutral');
  if(![a.skin,b.skin].every(k=>['classic','charcoal'].includes(k)))assert.notEqual(a.colors[4],b.colors[4],tag+' action must carry the preset colour');
  assert(a.grade.every(Boolean));
  assert.deepEqual(a.grade,b.grade,tag+' ability colors changed');
  assert.deepEqual(a.marks.map(({v,ink,action,stroke})=>[v,ink,action,stroke]),b.marks.map(({v,ink,action,stroke})=>[v,ink,action,stroke]),tag+' another skin leaked into the preview');
  assert.deepEqual(a.layout,b.layout,tag+' layout shifted');
  assert.deepEqual(a.dims,b.dims,tag+' icon layout shifted');
  assert.equal(Math.max(a.w,b.w),0,tag+' page grew in width');
}
async function main(){
  const out=process.env.SHOT_DIR;
  if(out)fs.mkdirSync(out,{recursive:true});
  const app=await reviewBrowser('index.html');
  try{
    for(const dims of [[[390,844],[320,667],[568,320]],[[1366,768],[1100,720],[768,1024]]]){
      const {page:p,go,errors,settle}=await app.prepare(...dims[0]);
      const choose=k=>p.locator('.fo-skin[data-v="'+k+'"]');
      const snap=()=>p.evaluate(skinSnapshot);
      const shot=async name=>{if(out)await p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});};
      p.setDefaultTimeout(12000);
      assert.equal(await p.evaluate(()=>foSkin()),'team');
      for(const [w,h] of dims){
        console.log('checking',w);
        await p.setViewportSize({width:w,height:h});await settle(350);
        await go('cfg:set');
        if(w<1100){await p.evaluate(()=>A.itab('setg:view'));await settle(320);}
        await choose('base').scrollIntoViewIfNeeded();await settle();
        await choose('team').click();await settle();
        controls(await snap(),w,'team');
        const tone=p.locator('[data-a=foSkinTone]:visible');
        assert.equal(await tone.count(),0);
        await shot('settings-team-'+w);
        await choose('custom').click();await settle();
        controls(await snap(),w,'custom');
        await shot('settings-custom-'+w);
        await choose('base').click();await settle();
        const a=await snap();
        await shot('settings-base-'+w);controls(a,w,'base');
        if(w>=1100)assert.equal(a.h,0);
        if(w<700)await choose('classic').tap();
        else{await choose('classic').focus();await p.keyboard.press('Enter');}
        await settle(240);
        const b=await snap();
        await shot('settings-classic-'+w);controls(b,w,'classic');
        assert.equal(b.stored,'classic');sameSize(a,b,'settings '+w);
        if(w>=700)assert(await choose('classic').evaluate(e=>e===document.activeElement),'keyboard focus dropped');
        await choose('charcoal').click();await settle();
        const char=await snap();
        controls(char,w,'charcoal');
        assert.equal(char.stored,'charcoal');
        sameSize(a,char,'settings charcoal '+w);sameSize(b,char,'settings vs classic '+w);
        await shot('settings-charcoal-'+w);
        for(const id of ['burgundy','gold']){
          if(w<700)await choose(id).tap();else await choose(id).click();
          await settle(140);
          const next=await snap();
          assert.equal(next.stored,id);
          controls(next,w,id);sameSize(a,next,'settings '+id+' '+w);
          await shot('settings-'+id+'-'+w);
          if(id==='gold'){
            await tone.click();await settle();
            const original=await snap();
            assert.equal(original.panel.trim(),'#1e1d1a');
            assert.deepEqual(original.grade,next.grade);
            await tone.click();await settle();
            assert.equal((await snap()).panel,next.panel);
          }
        }
        await choose('base').click();await settle();
        assert.equal((await snap()).stored,'base');
        for(const route of ['roster:list','player:bat','staff:coachCard','trade:market','gp:def']){
          await go(route);
          const tag=route.replace(':','-');
          const before=await snap();
          if(w===390||w===1366)await shot(tag+'-base-'+w);
          await p.evaluate(()=>A.foSkinChoose('classic'));await settle(200);
          const after=await snap();
          if(w===390||w===1366)await shot(tag+'-classic-'+w);
          sameSize(before,after,route+' '+w);
          await p.evaluate(()=>A.foSkinChoose('charcoal'));await settle();
          const middle=await snap();
          if(w===390||w===1366)await shot(tag+'-charcoal-'+w);
          sameSize(before,middle,route+' charcoal '+w);
          if(route==='roster:list'){
            assert.equal(before.action,a.marks.find(m=>m.v==='base').action,'blue action diverges from preview');
            assert.equal(middle.action,a.marks.find(m=>m.v==='charcoal').action,'charcoal action diverges from preview');
            assert.equal(after.action,a.marks.find(m=>m.v==='classic').action,'classic action diverges from preview');
          }
          for(const id of ['burgundy','gold']){
            await p.evaluate(id=>A.foSkinChoose(id),id);await settle(120);
            const extra=await snap();
            if(w===390||w===1366)await shot(tag+'-'+id+'-'+w);
            sameSize(before,extra,route+' '+id+' '+w);
            if(w>=1100)assert.equal(extra.h,0,route+' outer scroll '+w+' '+id);
            if(route==='roster:list'){
              const demo=a.marks.find(m=>m.v===id);
              assert.equal(extra.action,demo.action,id+' action diverges from preview');
              assert.equal(extra.ink,demo.ink,id+' label diverges from preview');
            }
          }
          if(w>=1100)assert.equal(Math.max(before.h,after.h),0,route+' outer scroll '+w);
          if(route==='roster:list'){
            assert(before.dims.length>0,'no status glyphs');
            if(w===390){
              const edge=await p.evaluate(()=>{
                const box=s=>document.querySelector('.rt-slot '+s).getBoundingClientRect();
                const host=document.querySelector('.rt-slot').closest('.tw').getBoundingClientRect();
                return {edge:host.right,visible:box('thead .rtc-fat').right,positions:[...document.querySelectorAll('.rt-slot thead th')].slice(0,8).map(t=>[t.className,Math.round(t.getBoundingClientRect().width)])};
              });
              assert(edge.visible<=edge.edge+1,'fatigue column extends beyond initial phone view '+JSON.stringify(edge));
            }
          }
          await p.evaluate(()=>A.foSkinChoose('base'));await settle(150);
        }
        console.log('PASS',w,'settings, keyboard or touch, palette and layout');
      }
      const [w,h]=dims[0];await p.setViewportSize({width:w,height:h});await settle(350);
      await p.evaluate(()=>{closeSheets();UI.title=true;UI.sstep='settings';render();});await settle(350);
      await choose('classic').click();await settle(150);
      controls(await snap(),w,'classic');
      await shot('title-skins-'+w);
      await p.locator('[data-a=foSkinTone]:visible').click();await settle();
      await p.reload({timeout:90000});
      await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
      assert.equal(await p.evaluate(()=>foSkin()),'classic','reload lost selection');
      await p.evaluate(()=>A.tsGo('settings'));await settle(360);
      controls(await snap(),w,'classic');
      assert.equal((await snap()).panel.trim(),'#1a2229','full tone should survive reload');
      await p.locator('[data-a=foSkinTone]:visible').click();await settle();
      // Two manual colours must survive a reload before any club is loaded.
      await choose('custom').click();await settle(160);
      const fields=p.locator('.fo-custom-fields input[type=text]');
      for(const [i,value] of ['#0b7165','#121618'].entries()){
        await fields.nth(i).fill(value);await fields.nth(i).press('Tab');
      }
      await p.reload({timeout:90000});
      await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
      await p.evaluate(()=>A.tsGo('settings'));await settle(360);
      controls(await snap(),w,'custom');
      assert.deepEqual(await fields.evaluateAll(els=>els.map(e=>e.value)),['#0b7165','#121618']);
      await choose('classic').click();await settle(160);
      await p.evaluate(()=>{
        const write=Storage.prototype.setItem;
        Storage.prototype.setItem=function(key,val){
          if(key===FO_SKIN_KEY)throw new DOMException('test only','QuotaExceededError');
          return write.call(this,key,val);
        };
      });
      await choose('base').click();await settle(200);
      controls(await snap(),w,'base');
      assert.equal((await snap()).stored,'classic');
      assert.match(await p.locator('.fo-skin-note').innerText(),/열린 창/);
      await p.evaluate(()=>render());await settle();
      assert.match(await p.locator('.fo-skin-note').innerText(),/열린 창/);
      assert.deepEqual(await p.evaluate(()=>{
        A.foSkinChoose('bogus');const invalid=foSkin();
        window.dispatchEvent(new StorageEvent('storage',{key:FO_SKIN_KEY,newValue:'classic'}));
        const changed=foSkin();
        window.dispatchEvent(new StorageEvent('storage',{key:FO_SKIN_KEY,newValue:'invalid'}));
        return [invalid,changed,foSkin()];
      }),['base','classic','team']);
      assert.deepEqual(errors,[]);
      await p.close();console.log('PASS',w,'title, reload, unavailable storage, external changes');
    }
  }finally{await app.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
