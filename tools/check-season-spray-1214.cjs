'use strict';
// Replay a completed season from measure-longrun-1212.cjs --checkpoints.
// CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tools/check-season-spray-1214.cjs <seed-year.json.gz> <screenshot dir>
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const [file,dir]=process.argv.slice(2);
if(!file||!dir)throw Error('Supply a completed season checkpoint and screenshot directory');

// Validate all 250-point cards, without selecting for gap hits. Use the
// nearest hit counts to the two reported examples for the screen captures.
function inspect(save){
  DEMO.on=false;localStorage.setItem('fo_snd','0');
  G=JSON.parse(save);worldReset();
  // The checkpoint is taken on the first day of the next season. Dismiss
  // pending mail and start the same app shell as the in-season UI check.
  G.tut={done:true,step:99};G.medSet=true;G.evs=[];G.stops=[];G.live=null;G.res=null;patchMark();
  UI.title=false;UI.tab='home';UI.trimHidden=true;UI.analysisSpray='hits';
  const notices=(G.fa?.results||[]).filter(r=>r.to===G.user&&r.from!==G.user)
    .map(r=>r.id+':'+r.day).filter(key=>!G.faCel?.includes(key));
  render();
  const y=G.year-1, rows=[], old=FO_RNG;
  const check=(x,s)=>{if(!x)throw Error(s);};
  check(G.bxLg[y]['1군'].hardMin===153&&bxMetricTip('hh',y).includes('153km/h'),'95 mph chart label');
  check(bxMetricTip('brl',y).includes('98마일')&&bxMetricTip('brl',y).includes('24~33도'),'Barrel label');
  const originalLg=G.bxLg;
  try{
    G.bxLg={[y]:{'1군':{}}};
    check(bxMetricTip('hh',y).includes('152km/h')&&bxMetricTip('brl',y).includes('158km/h'),'Legacy labels');
  }finally{G.bxLg=originalLg;}
  const sides=['우','좌','양'];
  const types=['1B','2B','3B','HR'];
  const sum={total:0,hits:0,left:0,right:0,line:0,caught:0,both:0};
  // A new world still carries a previous season with position-only rows.
  // Compare identical windows. Never count these dots among measured hits.
  const historical={players:0,hits:0,of:0,before:[0,0],now:[0,0],bothBefore:0,bothNow:0};
  function previousSeason(p){
    const s=analysisSpr(p,y-1);
    if(s?.points?.length!==250||!s.points.every(pt=>pt.length===2))return;
    const copy=JSON.stringify(s), hits=s.points.filter(pt=>types.includes(pt[1]));
    const panel=document.createElement('section');
    UI.analysisSpray='hits';
    panel.innerHTML=analysisDots(p,{s,y:s.y});
    const rings=panel.querySelectorAll('svg circle');
    check(rings.length===hits.length,'Legacy hit count '+p.id);
    check(!analysisSprayPoints(p,{s,y:s.y},true).length,'Estimated position in tracking data');
    const before=[0,0],now=[0,0];
    historical.players++;historical.hits+=hits.length;
    const base={LF:-34,CF:0,RF:34};
    const mark=(bins,a,d)=>{if(d>=40&&Math.abs(a)>=12&&Math.abs(a)<=24)bins[+(a>0)]++;};
    rings.forEach((dot,i)=>{
      check(dot.hasAttribute('stroke')&&dot.textContent.includes('위치 추정'),'Legacy hit without estimate label');
      const [pos,o]=hits[i];
      if(!(pos in base)||o==='HR')return;
      historical.of++;
      // a077bc36d used the index among hits and a Gaussian offset.
      const jitter=k=>(hn('analysis-dot'+k,p.id+':'+s.y+':'+i)+3)/6;
      mark(before,base[pos]+(jitter('a')-.5)*20,60+jitter('r')*35);
      const x=+dot.getAttribute('cx'),z=-dot.getAttribute('cy'),a=Math.atan2(x,z)*180/Math.PI;
      const depth=Math.hypot(x,z)/(1.22-.23*Math.pow(Math.abs(a)/45,1.3));
      check(Math.abs(a)<45&&depth>0&&depth<=100.01,'Legacy outfield hit outside the fence');
      mark(now,a,depth);
    });
    for(const i of [0,1]){
      historical.before[i]+=before[i];historical.now[i]+=now[i];
    }
    historical.bothBefore+=+before.every(Boolean);historical.bothNow+=+now.every(Boolean);
    check(JSON.stringify(s)===copy,'Legacy hit display wrote estimated coordinates to the save');
  }
  try{
    FO_RNG=()=>{throw Error('Spray display advanced the RNG');};
    for(const p of Object.values(G.players)){
      if(p.isP||p.team==null)continue;
      previousSeason(p);
      const s=analysisSpr(p,y);
      if(s?.points?.length!==250)continue;
      const original=JSON.stringify(s);
      const hits=s.points.filter(t=>types.includes(t[1]));
      const outs=s.points.filter(t=>t[1]==='OUT');
      const expected=outs.concat(hits);
      check(expected.length===250,'Non batted-ball play');
      const counts=types.map(o=>hits.filter(t=>t[1]===o).length);
      const alley=sign=>hits.filter(([,o,a,d])=>o!=='HR'&&d>=40&&sign*a>=12&&sign*a<=24).length;
      const left=alley(-1),right=alley(1),line=hits.filter(r=>r[1]!=='HR'&&Math.abs(r[2])>=42).length;
      const caught=outs.filter(r=>Math.abs(r[2])>45).length;
      const row=batPitchRow(p.id,y);
      check(row&&row.foulOuts>=caught&&row.foulOuts<=row.inplay,'Pitch vs catch ledger '+p.id);
      const panel=document.createElement('section');
      for(const mode of ['hits','all','tracking']){
        UI.analysisSpray=mode==='tracking'?'all':mode;
        const data=mode==='hits'?hits:expected;
        panel.innerHTML=mode==='tracking'?bxSpray(p,y):analysisDots(p,{s,y});
        const svg=panel.querySelector('svg'), dots=svg?.querySelectorAll('circle');
        check(dots?.length===data.length&&!svg.querySelector('circle[stroke]'),'Dot count or estimate '+p.id);
        if(mode!=='tracking'){
          const key=panel.querySelector('.an-legend')?.textContent;
          check(!!key&&key.includes('파울 아웃')===(mode==='all'&&caught>0),'Wrong foul legend '+p.id);
          if(mode==='all'){
            check(key.includes('아웃 등 '+(outs.length-caught)),'Caught foul counted twice '+p.id);
            if(caught)check(key.endsWith('파울 아웃 '+caught),'Rolling foul total '+p.id);
          }
        }
        const [x0,y0,w,h]=svg.getAttribute('viewBox').split(' ').map(Number);
        dots.forEach((dot,i)=>{
          const [,o,a,d]=data[i],r=+dot.getAttribute('r'),x=+dot.getAttribute('cx'),v=+dot.getAttribute('cy');
          const rad=a*Math.PI/180,wall=122-23*Math.pow(Math.min(1,Math.abs(a)/45),1.3);
          const distance=wall*d/100;
          check(Math.abs(x-distance*Math.sin(rad))<.0051&&Math.abs(v+distance*Math.cos(rad))<.0051,'Fielder substituted for recorded position '+p.id);
          check(x-r>=x0&&v-r>=y0&&x+r<=x0+w&&v+r<=y0+h,'Clipped ball '+p.id);
          const foul=Math.abs(a)>45;
          check(foul===dot.textContent.includes('파울 아웃')&&(!foul||o==='OUT'&&Math.abs(x)>-v),'Foul marker '+p.id);
        });
      }
      check(JSON.stringify(s)===original,'Spray mutated save');
      rows.push({id:p.id,hand:p.bt,hits:hits.length,counts,left,right,line,caught,fouls:row.fouls,contacts:row.fouls+row.inplay,seasonCaught:row.foulOuts});
      sum.total+=250;sum.hits+=hits.length;sum.caught+=caught;
      sum.left+=left;sum.right+=right;sum.line+=line;sum.both+=+(left>0&&right>0);
    }
  }finally{FO_RNG=old;}
  if(historical.of>=1000){
    check(historical.now.every((n,i)=>n>historical.before[i]&&n>historical.of*.06),'Missing historical alleys');
    check(historical.bothNow>historical.bothBefore,'Historical dots still clustered');
  }
  check(rows.length>=20&&sum.left&&sum.right&&sum.line&&sum.caught,'Insufficient full-window data');
  const examples=sides.map((hand,i)=>{
    const target=[95,92,95][i];
    return rows.filter(r=>r.hand===hand).sort((a,b)=>Math.abs(a.hits-target)-Math.abs(b.hits-target)||a.id-b.id)[0];
  }).filter(Boolean);
  check(examples.some(x=>x.hand==='좌')&&examples.some(x=>x.hand==='우'),'Missing batting side');
  UI.analysisSpray='hits';
  return {y,players:rows.length,sum,examples,historical,notices};
}

async function run(){
  fs.mkdirSync(dir,{recursive:true});
  const save=zlib.gunzipSync(fs.readFileSync(file)).toString();
  const server=await startHtmlServer(path.join(__dirname,'..','index.html'));
  let browser,base;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    for(const [dev,width,height] of [['pc',1366,768],['mobile',390,844]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:dev==='mobile',isMobile:dev==='mobile'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**/*',r=>r.abort());
      await page.goto(server.url,{timeout:120000});
      await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0,null,{timeout:120000});
      const m=await page.evaluate(inspect,save);
      if(!base)base=m;else assert.deepEqual(m,base);
      for(const row of m.examples){
        await page.evaluate(([id,y])=>{
          closeSheets();UI.analysisSpray='hits';A.player(id);A.ptab('analysis');A.analysisY(y);
        },[row.id,m.y]);
        const card=page.locator('.pf-screen .card:has(.an-spray-head)');
        await card.waitFor({state:'visible',timeout:6000}).catch(async err=>{
          console.error(dev,row,errors,await page.evaluate(()=>({
            tab:UI.ptab,year:UI.analysisY,sheet:UI.sheet,body:document.querySelector('#sheet')?.innerText.slice(0,480)
          })));
          throw err;
        });
        // Each new signing gets its own four-second announcement. Watch each
        // transition, including any already completed while inspecting the save.
        if(row===m.examples[0]){
          for(const key of m.notices)
            await page.waitForFunction(key=>G.faCel?.includes(key),key,{timeout:10000});
          assert.deepEqual(await page.evaluate(keys=>(G.faCel||[]).filter(key=>keys.includes(key)),m.notices),
            m.notices,'each pending signing in order, once');
        }
        await page.locator('.stamp-w:visible').first().waitFor({state:'hidden',timeout:10000});
        assert.ok(await page.evaluate(()=>!UI.stamp),'automatic dismissal after last signing');
        for(const mode of ['hits','all']){
          const btn=card.locator('[data-a="analysisSpray"][data-v="'+mode+'"]');
          if(mode==='all')await btn.click({timeout:5000});
          await card.evaluate(el=>el.scrollIntoView({block:'center'}));
          await page.waitForTimeout(200);
          const info=await card.evaluate(el=>({
            text:el.innerText,dots:el.querySelectorAll('circle').length,
            overflow:[el,el.closest('.pf-screen'),document.documentElement].map(x=>x.scrollWidth-x.clientWidth),
            scroll:document.documentElement.scrollHeight-innerHeight
          }));
          assert.equal(await btn.getAttribute('aria-pressed'),'true');
          assert.ok(info.overflow.every(v=>v<=1)&&(dev!=='pc'||info.scroll<=1),JSON.stringify(info));
          assert.equal(info.dots,mode==='hits'?row.hits:250);
          assert.ok(info.text.includes('최근 250타구 중 안타 '+row.hits+'개'));
          assert.ok(info.text.includes('일반 파울 '+row.fouls+'개 / 컨택 '+row.contacts+'개'));
          assert.ok(info.text.includes((100*row.fouls/row.contacts).toFixed(1)+'%'));
          assert.ok(info.text.includes('페어 타구 '+(row.contacts-row.fouls-row.seasonCaught)+'개 · 파울 아웃 '+row.seasonCaught+'개'));
          // Let the season-opening transaction notice finish fading away.
          // Its mobile position can cover the counts at the bottom of the chart.
          await page.waitForFunction(()=>{
            const notice=document.getElementById('toast');
            return !notice||getComputedStyle(notice).opacity==='0';
          },null,{timeout:10000});
          const visible=await card.locator('svg.an-field').evaluate(svg=>{
            const r=svg.getBoundingClientRect();
            return [.25,.5,.75].every(f=>svg.contains(document.elementFromPoint(r.x+r.width/2,r.y+f*r.height)));
          });
          assert.ok(visible,dev+' spray chart obscured by an overlay');
          await card.screenshot({path:path.join(dir,dev+'-'+row.id+'-'+mode+'.png'),animations:'disabled'});
        }
      }
      assert.deepEqual(errors,[]);
      console.log(dev,JSON.stringify(m));
      await page.close();
    }
    console.log('PASS all full-window spray charts, both viewports and batting sides');
  }finally{await browser?.close();await server.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
