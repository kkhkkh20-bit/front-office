/* bash build.sh && node tools/check-fan-history-1216.cjs <expanded-career.json>
   Accept a checkpoint before regional shares existed, or one after the first fan update.
   Add --first-expansion for the first January with 11 clubs, including a
   winter addition. Use the local test slot only. The source is read-only. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {gzipSync}=require('node:zlib'),{chromium}=require('playwright');
const {startHtmlServer}=require('./lib/ui-server.cjs');
const first=process.argv[3]==='--first-expansion';
if(!process.argv[2]||process.argv[3]&&!first)throw Error('Supply a January save with 20 clubs or add --first-expansion for 11 clubs');
const input=fs.readFileSync(process.argv[2]);
const body=input[0]===31&&input[1]===139?input:gzipSync(input,{level:1});
(async()=>{
  const server=await startHtmlServer(path.resolve(__dirname,'../index.html'));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
    for(const [width,height] of [[390,844],[1366,768]]){
      const phone=width<700,errors=[];
      const ctx=await browser.newContext({viewport:{width,height},hasTouch:phone,isMobile:phone});
      try{
        const p=await ctx.newPage();
        p.setDefaultTimeout(45000);
        p.on('pageerror',e=>errors.push(e.message));
        await p.route('https://**/*',r=>r.abort());
        await p.route('**/history-fan.gz',r=>r.fulfill({body,contentType:'application/gzip'}));
        const ready=()=>p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
        await p.goto(server.url);await ready();
        const info=await p.evaluate(async()=>{
          DEMO.on=false;
          const source=await fetch('/history-fan.gz');
          G=await new Response(source.body.pipeThrough(new DecompressionStream('gzip'))).json();
          const old=G.fmap==null;
          migrateDraft();CUR_SLOT=1;slotRevSync(1);SLOT_NEW=true;
          UI.title=false;UI.patchClosed=true;UI.trimHidden=true;
          A.go('league:fanrank');
          const archive=G.history.filter(h=>h.fanSeason).map(h=>[h.y,Object.keys(h.fanSeason).length]);
          window.fanSnapshot=()=>JSON.stringify([G.fmap,G.pop,G.teams.map(t=>[t.id,t.market,t.city]),G.history.map(h=>h.fanSeason)]);
          window.before=fanSnapshot();window.reads=0;
          const next=window.R;window.R=(...args)=>{reads++;return next(...args);};
          return {old,archive,year:G.year,day:G.day,user:G.user,clubs:G.teams.map(t=>t.id)};
        });
        const root=p.locator('main.content .fan-league');
        const pick=root.locator('select[data-a="fanMapT"]'),year=root.locator('select[data-a="fanLeagueYear"]');
        const press=b=>phone?b.tap():b.click();
        const mode=v=>press(root.locator('button[data-a="fanLeague"][data-v="'+v+'"]').first());
        if(first){
          assert.equal(info.clubs.length,11,'use a save after the first expansion');
          assert.deepEqual(info.archive.at(-1),[info.year-1,10],'the previous season closed with ten clubs');
          assert.ok(!info.old,'the first set of city comparisons should be available');
        }else{
          assert.equal(info.clubs.length,20,'use the 20-club expansion save');
          assert.ok(info.archive.length>=2,'requires retained season counts');
        }
        console.log('BEGIN',width,info.year,info.archive.length,info.old?'legacy':'mapped');
        await mode('fans');
        const years=await year.evaluate(s=>[...s.options].map(o=>+o.value));
        const yearsWithData=info.archive.map(a=>a[0]);
        assert.ok(yearsWithData.every(y=>years.includes(y)),'all years with data are selectable');
        const sample=new Set([yearsWithData[0],yearsWithData.at(-1),info.year]);
        for(const [i,[y,n]] of info.archive.entries())if(i&&n!==info.archive[i-1][1]){
          sample.add(info.archive[i-1][0]);sample.add(y);
        }
        for(const y of sample){
          await year.selectOption(String(y));
          const issues=await root.evaluate((e,y)=>{
            const data=G.history.find(h=>h.y===y)?.fanSeason??(y===G.year?fanSeasonRows():null);
            const rows=[...e.querySelectorAll('.fan-rank tbody tr')];
            const ordered=Object.entries(data).sort(([i,a],[j,b])=>(b.fans??-1)-(a.fans??-1)||+i-j);
            const bad=[];
            if(rows.length!==ordered.length||+e.querySelector('[data-a=fanLeagueYear]').value!==y)bad.push('year or size');
            const n=x=>Number.isFinite(x)?Math.round(x).toLocaleString('ko-KR'):'기록 없음';
            for(const [i,[id,r]] of ordered.entries()){
              const row=rows[i];
              if(row?.cells[1]?.textContent!==tshort(+id)||row?.cells[2]?.textContent!==n(r.fans))bad.push({id,fans:r.fans,found:row?.textContent});
            }
            return bad;
          },y);
          assert.deepEqual(issues,[],'archived fans in '+y+' at '+width);
        }
        await mode('map');
        assert.deepEqual(await pick.evaluate(e=>[...e.options].map(o=>+o.value)),info.clubs);
        const checkMap=async(tid,region,after)=>{
          const issues=await root.evaluate((e,{tid,region,after})=>{
            const bad=[],one=s=>e.querySelector(s),all=s=>[...e.querySelectorAll(s)];
            const V=fmView(tid),home=fmSido(team(tid).city),sel=region||home;
            const n=x=>Math.round(x).toLocaleString('ko-KR');
            const base=fan30Base(team(tid));
            const total=fanSeasonRows()[tid].fans;
            if(!Number.isFinite(base)||Math.abs(V.tot-base)>1e-4||Math.round(V.tot)!==total||one('.fm-sum b')?.textContent!==n(total)+'명')bad.push({total,base,map:V.tot});
            if(+one('[data-a="fanMapT"]').value!==tid||one('button.fm-tile[aria-pressed="true"]')?.dataset.v!==sel||one('.fm-rank tr.on')?.dataset.v!==sel)bad.push('selection '+sel);
            const archived=G.history.find(h=>h.y===G.fmap?.qy)?.fanSeason;
            const previous=after&&!!archived?.[tid];
            if((V.prev!=null)!==previous||one('.fm-rank thead tr').cells.length!==(previous?5:4))bad.push('prior season');
            const delta=(v,p)=>{
              const d=Math.round(v)-Math.round(p);
              return (d>0?'+':d<0?'−':'')+n(Math.abs(d));
            };
            if(!previous&&one('.fm-sum span:last-child b').textContent!=='–')bad.push('unexpected prior total');
            if(previous){
              const past=archived[tid].fans;
              if(V.prev!==past||one('.fm-sum span:last-child b').textContent!==delta(total,past)+'명')bad.push('total change');
              const zones=all('.fm-rank tbody tr');
              if(V.sido.some((x,i)=>zones[i].cells[4].textContent!==delta(x.v,x.p)))bad.push('region change');
            }
            if(all('.fm-rank tbody tr').length!==17||V.sido.length!==17||all('button.fm-tile').length!==17)bad.push('provinces');
            const rows=all('.fm-city tbody tr'),cities=Object.entries(V.city).filter(([,x])=>x.sido===sel);
            if(!cities.length||cities.length!==rows.length||cities.some(([c,x])=>!rows.some(r=>r.cells[1].textContent===c&&r.cells[2].textContent===n(x.v))))bad.push('cities '+sel);
            if(previous&&rows.some(row=>{
              const x=V.city[row.cells[1].textContent];
              return !x||row.cells[5].textContent!==delta(x.v,x.p);
            }))bad.push('city change');
            if(document.scrollingElement.scrollWidth>innerWidth+1||document.scrollingElement.scrollHeight>innerHeight+1)bad.push('page overflow');
            return bad;
          },{tid,region,after});
          assert.deepEqual(issues,[],width+' club '+tid+' '+(region||'home'));
        };
        const hasPrevious=await p.evaluate(()=>G.fmap?.q!=null);
        for(const tid of info.clubs){
          await pick.selectOption(String(tid));await checkMap(tid,null,hasPrevious);
        }
        const regions=await root.locator('button.fm-tile').evaluateAll(a=>a.map(x=>x.dataset.v));
        for(const k of regions){
          const tile=root.locator('button.fm-tile[data-v="'+k+'"]');
          await press(tile);await checkMap(info.clubs.at(-1),k,hasPrevious);
        }
        const last=root.locator('.fm-rank tbody tr').last(),k=await last.getAttribute('data-v');
        await press(last);await checkMap(info.clubs.at(-1),k,hasPrevious);
        assert.deepEqual(await p.evaluate(()=>[reads,fanSnapshot()===before]),[0,true],'read-only reports');
        console.log('PASS',width,'history',Array.from(sample),info.clubs.length,'teams, 17 regions and last row');
        // Use the latest real results on an isolated copy for a legacy save.
        // On an already mapped career keep the genuine shares.
        const save=await p.evaluate(async old=>{
          if(old)fmYear(G.history.filter(h=>h.fanSeason).at(-1).y);
          const state=JSON.stringify(G.fmap);
          if(!G.fmap?.q)throw Error('missing prior-year split');
          fmYear(G.fmap.y);
          if(JSON.stringify(G.fmap)!==state)throw Error('same year moved twice');
          if(!await saveCurrentConfirmed())throw Error(SAVE_ERR||'save failed');
          return {slot:curSlot(),state};
        },info.old);
        await p.reload();await ready();
        await press(p.locator('[data-a="tsCont"][data-v="'+save.slot+'"]:visible').first());
        await p.waitForFunction(()=>G&&!UI.title);
        assert.deepEqual(await p.evaluate(()=>[curSlot(),G.year,G.day,G.user,JSON.stringify(G.fmap)]),
          [save.slot,info.year,info.day,info.user,save.state],'reopened same career and map');
        await p.evaluate(()=>{UI.patchClosed=true;UI.trimHidden=true;A.go('league:fanrank');});
        await mode('map');
        for(const tid of info.clubs){
          await pick.selectOption(String(tid));await checkMap(tid,null,true);
        }
        assert.deepEqual(errors,[]);
        console.log('PASS',width,'prior season, repeat year, save and reopen');
      }finally{await ctx.close();}
    }
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
