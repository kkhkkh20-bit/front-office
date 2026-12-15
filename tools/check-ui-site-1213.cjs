// Serve the real split website on loopback. Leave the current site/ untouched.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const assert=require('node:assert/strict');
const {buildSite}=require('./build-site.cjs');
const {reviewBrowser,reviewMeasure,pageEdge}=require('./ui-review-1213.cjs');
const {inspectFrame,checkBounds}=require('./check-ui-frame-1213.cjs');
const routes=[
  'roster:status','player:bat','staff:coachCard','staff:managerCard',
  'staff:coachMarket','staff:smkt','league:wire','trade:market',
  'staff:anl9','staff:map','gp:prep','gp:def','inbox',
  'staff:front','staff:frontOffice','staff:frontCandidates','club:indoor','club:seat','club:bus'
];

async function run(){
  const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'fo-ui-site-'));
  let app;
  try{
    const out=path.join(scratch,'web');
    const {release}=buildSite({root:path.resolve(__dirname,'..'),out});
    assert.ok(!release.files.some(f=>f.path.includes('ui-review-1213')),'review gallery in game download');
    assert.ok(release.files.some(f=>f.path.endsWith('/flag-icons.txt')),'flag licence missing');
    console.log('PASS split build',release.files.length,'files, largest',Math.max(...release.files.map(f=>f.bytes)),'bytes');
    app=await reviewBrowser(out,{site:true});
    const issues=[];
    for(const [width,height] of [[390,844],[1366,768]]){
      const {page,go,errors}=await app.prepare(width,height);
      for(const route of routes){
        const tag=width+' '+route;
        await go(route);
        const edge=await page.evaluate(pageEdge);
        assert.ok(edge,tag+' missing page frame');
        checkBounds(edge,tag);
        if(route==='gp:def'){
          // A 200 response with a generic MIME type produces a broken image.
          // Decode the actual field and competition emblems from the split package.
          const drawings=release.files.filter(f=>f.path.endsWith('.svg')).map(f=>f.path);
          const field=await page.evaluate(async paths=>{
            const pic=document.querySelector('.gp-def img.fmp-svg');
            if(!pic)return null;
            await pic.decode();
            for(const path of paths){
              const probe=new Image();
              probe.src='./'+path;
              await probe.decode();
              if(!probe.naturalWidth)throw Error('Empty SVG '+path);
            }
            return {path:pic.getAttribute('src'),width:pic.naturalWidth,shown:pic.getBoundingClientRect().width};
          },drawings);
          assert.ok(field&&field.width>0&&field.shown>0&&drawings.includes(field.path.replace(/^\.\//,'')),tag+' missing packaged field '+JSON.stringify(field));
        }
        if(route.startsWith('club:')){
          const badge=await page.evaluate(async()=>{
            const src=venueMark(G.user);
            const image=[...document.querySelectorAll('svg.venue-art image')].find(n=>n.getBoundingClientRect().width>0&&n.getAttribute('href')===src);
            if(!src||!image)return null;
            const probe=new Image();probe.src=src;await probe.decode();
            return {url:src.slice(0,70),width:probe.naturalWidth};
          });
          assert.ok(badge&&badge.width>0&&/^\.\/assets\/images\/[a-f0-9]{12}\./.test(badge.url),tag+' missing packaged club crest '+JSON.stringify(badge));
        }
        const m=await page.evaluate(reviewMeasure);
        const faults=await page.evaluate(inspectFrame,[route,'base']);
        if(m.x>1||m.y>1)faults.push('document overflow '+m.x+' × '+m.y);
        for(const key of ['hidden','double','tabSpills','touchConflicts']){
          if(m[key].length)faults.push(key+' '+JSON.stringify(m[key].slice(0,3)));
        }
        if(faults.length)issues.push([tag,faults]);
        console.log(faults.length?'FAIL':'PASS',tag,...faults);
      }
      issues.push(...errors);
      await page.close();
    }
    assert.deepEqual(issues,[]);
    await app.close();app=null;
    await require('./check-ui-background-1213.cjs').run(out);
  }finally{
    if(app)await app.close();
    fs.rmSync(scratch,{recursive:true,force:true});
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
