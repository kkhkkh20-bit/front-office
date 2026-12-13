/* Exercise the compiled picker, the real file chooser and IndexedDB. No
   fixtures from the owner's device or external asset servers are needed. */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {reviewBrowser}=require('./ui-review-1213.cjs');
const KEY='fronttime-ui-background';
const modes=['park','gate','office','dugout','glove'];
const skins=['base','charcoal','burgundy','classic','gold'];
const root=path.join(__dirname,'..');
function snapshot(key){
  const bg=document.querySelector('#fo-bg'),p=document.scrollingElement,photo=bg?.querySelector('img');
  const box=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round);};
  return {
    mode:document.documentElement.dataset.foBg||'base',stored:localStorage.getItem(key),
    paint:bg?getComputedStyle(bg).background:null,layer:bg?box(bg):null,
    input:bg?getComputedStyle(bg).pointerEvents:null,
    ready:!!photo?.naturalWidth,source:photo?.src?.slice(0,10),
    blur:photo?getComputedStyle(photo).filter:null,alpha:photo?getComputedStyle(photo).opacity:null,
    fit:photo?getComputedStyle(photo).objectFit:null,skin:foSkin(),
    selected:[...document.querySelectorAll('.fo-wall-swatch[aria-pressed=true]')].map(b=>b.dataset.v),
    bad:[...document.querySelectorAll('.fo-wall-swatch,.fo-wall-swatch>span,.fo-wall-actions,.fo-wall-fields label,.fo-skin,.fo-wall-card')].filter(n=>n.offsetWidth&&(n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1)).map(n=>[n.className,n.clientWidth,n.scrollWidth]),
    count:document.querySelectorAll('.fo-wall-swatch').length,
    layout:[...document.querySelectorAll('nav.subtabs,.roster-actions,.rt-slot thead th,.rt-slot tbody tr,.goset,nav.bnav')].map(box),
    width:p.scrollWidth-p.clientWidth,height:p.scrollHeight-p.clientHeight,
    note:document.querySelector('.fo-wall-note')?.innerText,
  };
}
function geometry(s,w,mode){
  assert.equal(s.mode,mode);
  if(s.count){
    assert.equal(s.count,9);
    assert.deepEqual(s.selected,[mode]);
    assert.deepEqual(s.bad,[],w+' '+mode+' overflow '+JSON.stringify(s.bad));
  }
  assert.equal(s.width,0,'horizontal page scroll '+w);
  if(w>=1100)assert.equal(s.height,0,'PC page scroll');
  if(mode==='base')assert.equal(s.layer,null);
  else{
    assert.equal(s.input,'none');
    assert.deepEqual(s.layer.slice(0,3),[0,0,w]);
  }
}
async function run(site=process.env.WALL_SITE){
  const out=site?null:process.env.SHOT_DIR;
  if(out)fs.mkdirSync(out,{recursive:true});
  const app=await reviewBrowser(site||path.join(root,'index.html'),{site:!!site});
  try{
    for(const [w,h] of [[390,844],[1366,768]]){
      const {page:p,go,errors,settle}=await app.prepare(w,h);
      const post=[],fullPaths=[];
      p.on('request',r=>{if(r.method()==='POST')post.push(r.url());});
      p.setDefaultTimeout(15000);
      const snap=()=>p.evaluate(snapshot,KEY);
      const focus=async()=>{await go('cfg:set');if(w<1100)await p.evaluate(()=>A.itab('setg:view'));await settle(280);};
      const shot=async name=>{if(out)await p.screenshot({path:path.join(out,'bg-'+name+'-'+w+'.png'),animations:'disabled'});};
      const action=(name,v)=>p.locator('[data-a="foWall'+name+'"]'+(v?'[data-v="'+v+'"]':''));
      const click=async el=>{if(w===390)await el.tap();else await el.click();await settle(180);};
      const choose=async id=>{await click(action('Choose',id));const s=await snap();geometry(s,w,id);return s;};
      const set=async(k,v)=>{await p.locator('[data-wall-set="'+k+'"]').evaluate((e,v)=>{
        e.value=v;
        for(const ev of ['input','change'])e.dispatchEvent(new Event(ev,{bubbles:true}));
      },String(v));await settle(80);};
      const pick=async(el,name)=>{
        const [fc]=await Promise.all([p.waitForEvent('filechooser'),el.click()]);
        await fc.setFiles(name);
        await p.waitForFunction(()=>!document.querySelector('.fo-wall-note').textContent.includes('불러오는 중'));
        await settle(120);
      };
      if(site){
        const paths=await p.evaluate(()=>Object.values(FO_WALL_ART).map(([full])=>new URL(full,location.href).href));
        assert(paths.every(x=>/images\/[a-f0-9]{12}\.webp$/.test(x)));
        p.on('request',r=>{if(paths.includes(r.url()))fullPaths.push(r.url());});
      }
      await focus();geometry(await snap(),w,'base');
      if(site)assert.equal(fullPaths.length,0,'a full photo was requested before selection');
      const initial=await p.evaluate(()=>JSON.stringify(G));
      await choose('solid');await set('solid','#0f2338');
      assert((await snap()).paint.includes('rgb(15, 35, 56)'));
      await click(action('Reset'));assert((await snap()).paint.includes('rgb(0, 0, 0)'));
      await choose('gradient');await set('top','#272e35');await set('bottom','#070809');
      const gradient=(await snap()).paint;
      assert(gradient.includes('linear-gradient')&&gradient.includes('rgb(7, 8, 9)'));
      await click(action('Reset'));await shot('gradient');
      if(w===390){
        for(const [tw,th] of [[320,645],[568,320],[430,920],[768,1024],[1100,720],[390,844]]){
          await p.setViewportSize({width:tw,height:th});await settle(320);
          await go('cfg:set');if(tw<1100)await p.evaluate(()=>A.itab('setg:view'));await settle();
          const target=action('Choose','office');
          await target.scrollIntoViewIfNeeded();await target.click();await settle();
          const check=await snap();geometry(check,tw,'office');assert(check.ready);
        }
        await focus();
      }
      for(const id of modes){
        const s=await choose(id);assert(s.ready,id+' failed to decode');
        assert.equal(s.blur,'blur(4px)');assert.equal(s.alpha,'0.55');
      }
      if(site)assert.equal(new Set(fullPaths).size,5);
      await set('light',73);await set('blur',2);
      assert.equal((await snap()).alpha,'0.73');assert.equal((await snap()).blur,'blur(2px)');
      await click(action('Fit','contain'));assert.equal((await snap()).fit,'contain');
      await click(action('Reset'));assert.equal((await snap()).fit,'cover');
      await choose('office');await shot('settings');
      const viewer=p.locator('.fo-wall-preview[open]');
      await click(action('Preview'));await viewer.waitFor();
      assert(await viewer.locator('img').evaluate(el=>el.naturalWidth>=1600&&el.offsetWidth===innerWidth));
      await viewer.locator('[data-wall-set="blur"]').focus();
      await p.keyboard.press('ArrowLeft');assert.equal((await snap()).blur,'blur(3px)');
      await shot('preview');
      await click(viewer.locator('[data-compare]'));
      assert.equal(await viewer.locator('img').evaluate(el=>getComputedStyle(el).filter),'none');
      await shot('full');
      await click(viewer.locator('[data-dismiss]'));assert.equal(await viewer.count(),0);
      assert.equal(await action('Preview').evaluate(el=>document.activeElement===el),true);
      await click(action('Preview'));
      await p.keyboard.press('Escape');await viewer.waitFor({state:'detached'});
      await click(action('Preview'));
      assert(await p.evaluate(()=>foAppBack()));
      assert.equal(await viewer.count(),0);
      await click(action('Reset'));assert.equal((await snap()).blur,'blur(4px)');
      assert(await p.evaluate(g=>JSON.stringify(G)===g,initial),'choosing wallpapers changed simulation data');
      await go('roster:list');
      const neutral=await snap();geometry(neutral,w,'office');
      for(const [n,id] of modes.entries()){
        await p.evaluate(({skin,id})=>{A.foSkinChoose(skin);A.foWallChoose(id);},{skin:skins[n],id});
        await settle(200);
        const s=await snap();geometry(s,w,id);
        assert.equal(s.skin,skins[n]);assert(s.ready);assert.deepEqual(s.layout,neutral.layout,id+' moved the roster');
        await shot(id);
      }
      await p.evaluate(()=>A.foSkinChoose('base'));
      await focus();await choose('gate');
      const file=path.join(root,'assets/backgrounds/dugout.webp');
      await pick(action('Choose','photo'),file);
      let s=await snap();geometry(s,w,'photo');
      assert(s.ready&&s.source.startsWith('blob:'));
      assert(!s.stored.includes('blob:')&&!s.stored.includes('dugout')&&s.stored.length<320);
      // Change orientation with a real raster. Keep the scaled photo in the
      // local store and verify that metadata in a game save cannot contain it.
      const portrait=await p.evaluate(()=>{
        const c=document.createElement('canvas');c.width=1024;c.height=2560;
        const g=c.getContext('2d');g.fillStyle='#223350';g.fillRect(0,0,c.width,c.height);
        g.fillStyle='#e2bd65';g.fillRect(192,960,640,640);
        return c.toDataURL('image/png').split(',')[1];
      });
      await pick(action('Pick'),{name:'portrait.png',mimeType:'image/png',buffer:Buffer.from(portrait,'base64')});
      s=await snap();geometry(s,w,'photo');
      assert.deepEqual(await p.locator('#fo-bg img').evaluate(e=>[e.naturalWidth,e.naturalHeight]),[768,1920]);
      await click(action('Fit','contain'));assert.equal((await snap()).fit,'contain');
      await pick(action('Pick'),file);await click(action('Reset'));
      const saved=(await snap()).stored;
      // A readable browser store can still reject writes. Do not overwrite a
      // saved photo when its new metadata fails, or leave an untracked blob.
      const deny=on=>p.evaluate(({on,key})=>{
        if(!on){Storage.prototype.setItem=window.__set;return;}
        window.__set=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){
          if(k===key)throw new DOMException('full','QuotaExceededError');
          return window.__set.call(this,k,v);
        };
      },{on,key:KEY});
      const storedPhoto=()=>p.evaluate(()=>new Promise((resolve,reject)=>{
        const r=indexedDB.open('fronttime-display',1);
        r.onerror=()=>reject(r.error);
        r.onsuccess=()=>{const db=r.result;const c=db.transaction('photos').objectStore('photos').get('background');
          c.onsuccess=()=>resolve(c.result?.id||0);c.onerror=()=>reject(c.error);db.close();};
      }));
      const oldURL=await p.locator('#fo-bg img').getAttribute('src');
      await deny(true);
      await pick(action('Pick'),{name:'different.png',mimeType:'image/png',buffer:Buffer.from(portrait,'base64')});
      assert.equal(await storedPhoto(),JSON.parse(saved).photo,'quota error changed existing photo');
      assert.equal(await p.locator('#fo-bg img').getAttribute('src'),oldURL);
      s=await snap();assert.equal(s.stored,saved);assert(s.note.includes('기존 사진'));
      await deny(false);
      await pick(action('Pick'),{name:'fake.jpg',mimeType:'image/jpeg',buffer:Buffer.from('broken')});
      s=await snap();assert.equal(s.stored,saved);assert.equal(s.mode,'photo');assert(s.ready);
      await pick(action('Pick'),{name:'bad.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg/>')});
      assert.equal((await snap()).stored,saved);
      await choose('photo');await shot('custom');
      assert.deepEqual(post,[],'wallpaper files must stay local');
      if(!site){
        await p.reload({timeout:90000});
        await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:90000});
        await p.evaluate(()=>A.tsGo('settings'));await settle(500);
        await p.waitForFunction(()=>document.querySelector('#fo-bg img')?.naturalWidth>0);
        const reloaded=await snap();geometry(reloaded,w,'photo');
        assert.equal(reloaded.stored,saved);
      }
      p.once('dialog',dialog=>dialog.dismiss());await click(action('Delete'));
      assert.equal((await snap()).mode,'photo');
      p.once('dialog',dialog=>dialog.accept());await click(action('Delete'));
      await p.waitForFunction(()=>!document.querySelector('#fo-bg'));
      s=await snap();geometry(s,w,'base');assert.equal(JSON.parse(s.stored).photo,0);
      assert.equal(await p.evaluate(()=>new Promise((resolve,reject)=>{
        const r=indexedDB.open('fronttime-display',1);
        r.onerror=()=>reject(r.error);
        r.onsuccess=()=>{const db=r.result;const c=db.transaction('photos').objectStore('photos').count();c.onsuccess=()=>resolve(c.result);db.close();};
      })),0,'deleted photo still stored');
      await deny(true);
      await pick(action('Choose','photo'),file);
      s=await snap();geometry(s,w,'photo');assert(s.ready&&s.note.includes('창에서만'));
      assert.equal(await storedPhoto(),0,'a session-only photo leaked into persistent storage');
      await deny(false);
      p.once('dialog',dialog=>dialog.accept());await click(action('Delete'));
      await p.waitForFunction(()=>!document.querySelector('#fo-bg'));
      await p.evaluate(()=>{Object.defineProperty(window,'indexedDB',{configurable:true,get(){throw new Error('unavailable');}});});
      await pick(action('Choose','photo'),file);
      s=await snap();geometry(s,w,'photo');assert(s.ready&&s.note.includes('창에서만'));
      assert.equal(JSON.parse(s.stored).photo,0);
      await p.evaluate(k=>{
        localStorage.setItem(k,JSON.stringify({mode:'bad',solid:'url(junk)',light:400,blur:-8,photo:'not a blob'}));
        dispatchEvent(new StorageEvent('storage',{key:k}));
      },KEY);await settle();
      geometry(await snap(),w,'base');assert.deepEqual(errors,[]);
      console.log('PASS',w,site?'site':'standalone','nine choices, real images, colors, slider, fit, file, reload where standalone, deletion, quota rollback, unavailable storage, stale data, game unchanged');
      await p.close();
    }
  }finally{await app.close();}
}
module.exports={run};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
