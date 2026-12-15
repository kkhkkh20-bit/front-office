/* Built-game round trip. No production API, no real data. Test the actual file inputs,
   downloads, IndexedDB drafts, appointment and the independent live-save editor.
   ROSTER_OFFLINE=1 allows only the single HTML file over HTTP.
   ROSTER_SEASONS=1 builds both alternative seasons and re-imports each template.
   ROSTER_STRESS=1 adds every player's and staff member's picture and all club logos.
   SHOT=<dir> captures desktop, phone and extra-narrow layouts along the path. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs');
const svg=color=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="${color}"/><path fill="white" d="M28 25H72L43 75H29L53 36H28Z"/></svg>`);
const mark=(name,color='#2244CC')=>({name,mimeType:'image/svg+xml',buffer:svg(color)});
const root=path.resolve(__dirname,'..'), shots=process.env.SHOT;
(async()=>{
  const server=await startSiteServer(process.env.ROSTER_SITE||root);
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  const context=await browser.newContext({viewport:{width:1366,height:768},hasTouch:true,acceptDownloads:true});
  if(process.env.ROSTER_OFFLINE)await context.route(/^https?:/,r=>r.request().url()===server.url?r.continue():r.abort());
  const page=await context.newPage(), errors=[],posts=[];
  page.setDefaultTimeout(90000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('dialog',d=>d.accept());
  await page.route('https://**/*',r=>r.abort());
  await page.route('**/api/**',r=>{ if(r.request().method()==='POST'&&/\/rosters/.test(r.request().url()))posts.push(r.request().url()); return r.abort(); });
  const act=(a,v)=>page.locator('[data-a="'+a+'"]'+(v==null?'':'[data-v="'+v+'"]')).first();
  const click=async(a,v)=>{
    const el=act(a,v);
    /* The shell ignores a different action in the same spot for 400 ms after a redraw. */
    const ms=await el.evaluate(b=>{const r=b.getBoundingClientRect(),last=UI._clk;
      return last&&Math.hypot(r.x+r.width/2-last.x,r.y+r.height/2-last.y)<35?last.t+420-performance.now():0;
    });
    if(ms>0)await page.waitForTimeout(ms);
    await el.click();
  };
  const wait=async fn=>page.waitForFunction(fn,null,{timeout:300000});
  const loadTitle=async reload=>{
    // The split site serves a light title first. Both visits must open the actual game.
    if(process.env.ROSTER_SITE)return require('./lib/open-site-game.cjs').openSiteGame(page,server.url);
    if(reload)await page.reload();else await page.goto(server.url);
    await wait(()=>performance.getEntriesByName('fronttime-menu-ready').length);
  };
  const fit=async label=>{
    for(const [width,height] of [[1366,768],[390,844],[320,720]]){
      await page.setViewportSize({width,height});
      await page.waitForTimeout(180);
      const b=await page.evaluate(()=>{const d=document.documentElement;return [d.clientWidth,d.scrollWidth,d.clientHeight,d.scrollHeight];});
      assert.ok(b[1]<=b[0]+1,label+' at '+width+' horizontal overflow '+b);
      if(width>1000)assert.ok(b[3]<=b[2]+1,label+' desktop page scroll '+b);
      if(shots){ fs.mkdirSync(shots,{recursive:true}); await page.screenshot({path:path.join(shots,label+'-'+width+'.png')}); }
    }
    await page.setViewportSize({width:1366,height:768});
  };
  const edit=async (sel,v)=>{
    const el=page.locator(sel).first(); await el.fill(v); await el.blur();
  };
  const field=async (i,name,v)=>{
    const c=await page.evaluate(name=>rseSheet(UI.rse)[0].indexOf(name),name);
    assert.ok(c>=0,'known field '+name);
    await edit('[data-rse="'+i+':'+c+'"]',v);
  };
  const download=async action=>{
    const [d]=await Promise.all([page.waitForEvent('download'),action()]);
    return {name:d.suggestedFilename(),mimeType:'application/zip',buffer:fs.readFileSync(await d.path())};
  };
  try{
    await loadTitle(false);
    await page.evaluate(()=>{DEMO.on=false; A.tsGo('mode');});
    await click('rsOpen'); await wait(()=>UI.rs?.tab==='hub'); await click('rsTab','make'); await wait(()=>RS_WORLDS[RS_Y0]?.j);
    await fit('library');
    const template=await download(()=>click('rsSimple'));
    const contents=await page.evaluate(bytes=>{
      const zip=fflate.unzipSync(Uint8Array.from(bytes));
      return {paths:Object.keys(zip),size:zip['로스터-양식.xlsx']?.length};
    },Array.from(template.buffer));
    assert.ok(contents.size>1000&&contents.paths.includes('사용법.txt')&&contents.paths.includes('로고/'));
    assert.ok(contents.paths.some(p=>p.startsWith('스태프사진/'))&&contents.paths.some(p=>p.startsWith('사진/')));
    assert.ok(contents.paths.includes('연습용-선수표.csv'));
    if(shots)fs.writeFileSync(path.join(shots,template.name),template.buffer);
    if(process.env.ROSTER_SEASONS){
      for(const year of [2026,2028]){
        await page.locator('[data-rs-year]').selectOption(String(year));
        const sample=await download(()=>click('rsSimple'));
        const csv=await page.evaluate(async bytes=>{
          const z=fflate.unzipSync(Uint8Array.from(bytes)), codec=await exlLoad();
          const book=codec.read(z['로스터-양식.xlsx']);
          return {year:rsSettings(book).y,bytes:Array.from(z['연습용-선수표.csv'])};
        },Array.from(sample.buffer));
        assert.equal(csv.year,year);
        await page.locator('[data-rs-file]').setInputFiles({name:'sample.csv',mimeType:'text/csv',buffer:Buffer.from(csv.bytes)});
        await wait(()=>UI.rse?.tool?.step===1);
        assert.equal(await page.evaluate(()=>rsSettings(UI.rse.sheets).y),year);
        await click('rsePlan');
        assert.deepEqual(await page.evaluate(()=>{const p=UI.rse.tool.plan;return [p.errors,p.add,p.records];}),[[],2,2]);
        await click('rsePlanApply');
        await click('rseTab','m');
        await page.locator('[data-rse-season]').selectOption('2027');
        assert.deepEqual(await page.evaluate(()=>[rsSettings(UI.rse.sheets).y,UI.rse.dirty,UI.rse.msg.includes('저장')]),[year,true,true]);
        await click('rseBack');
        const base=await download(()=>click('rsBase'));
        assert.equal(base.name,'기본-선수-목록-'+year+'.xlsx');
        const checked=await page.evaluate(async bytes=>{
          const codec=await exlLoad(), book=codec.read(Uint8Array.from(bytes)), year=rsSettings(book).y;
          const r=rsApplyData({sheets:book},RS_WORLDS[year]);
          return [year,r.errors,r.edit,r.players,r.removed,!!r.ids];
        },Array.from(base.buffer));
        assert.deepEqual(checked,[year,[],0,0,0,true],'the right base IDs are kept');
        console.log('PASS season and example CSV',year);
      }
      await click('rseNew'); await wait(()=>UI.rse?.sheets);
      await click('rseTab','m'); await page.locator('[data-rse-season]').selectOption('2027');
      await wait(()=>UI.rse?.sheets&&UI.rse.y===2027);
      await click('rseBack');
      assert.equal(await page.locator('[data-rs-year]').inputValue(),'2027');
    }
    await page.locator('[data-rs-file]').setInputFiles({name:'players.csv',mimeType:'text/csv',
      buffer:Buffer.from('Player Name;Position;Birth Date;Team;Jersey\r\n예시별;SS;20030110;샘플;14')});
    await wait(()=>UI.rse?.tool?.step===1);
    assert.deepEqual(await page.evaluate(()=>UI.rse.tool.map),['이름','포지션','생년월일','구단','등번호']);
    await click('rseBack');await click('rseBack');
    assert.equal(await page.evaluate(()=>UI.rs.lib?.length),0,'unconfirmed input is not an installed roster');
    await click('rseNew'); await wait(()=>UI.rse?.sheets);
    const baseline=await page.evaluate(()=>{const P=UI.rse.sheets.선수;return {n:P.length-1,club:P[1][4],person:P[1][2],staff:UI.rse.sheets.스태프.length-1};});
    assert.ok(baseline.n>500&&baseline.staff>100,'full starting league');
    if(process.env.ROSTER_STRESS){
      // High-entropy synthetic textures exercise the complete 8 MB path without
      // relying on real photos. Import via the file input and export/reload it.
      await click('rsePictures');
      const before=await page.evaluate(()=>{
        const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
        canvas.width=160; canvas.height=190;
        const frame=ctx.createImageData(160,190), dt=new DataTransfer(), rows=UI.rse.sheets.선수;
        const input=document.querySelector('[data-rsp-file="files"]');
        let state=5, size=0;
        for(const row of rows.slice(1)){
          for(let j=0;j<frame.data.length;j+=4){
            state=(Math.imul(state,1664525)+1013904223)>>>0;
            frame.data[j]=state>>>24; frame.data[j+1]=(state>>>16)&255; frame.data[j+2]=(state>>>8)&255; frame.data[j+3]=255;
          }
          ctx.putImageData(frame,0,0);
          const data=exlDataBytes(canvas.toDataURL('image/jpeg',.88));
          dt.items.add(new File([data],row[0]+'.jpg',{type:'image/jpeg'})); size+=data.length;
        }
        input.files=dt.files; input.dispatchEvent(new Event('change',{bubbles:true}));
        return size;
      });
      assert.ok(before>8000000,'the input must exceed the storage limit');
      assert.equal(await page.evaluate(()=>rsPictureStatus(UI.rse.tool.plan).counts.ok),baseline.n);
      await click('rsePicApply');
      await wait(()=>!UI.rse.tool||UI.rse.tool?.error);
      const result=await page.evaluate(()=>{
        const s=UI.rse, files=Object.values(rseUsedImages(s));
        return {error:s.tool?.error,applied:files.length,encoded:files.reduce((n,x)=>n+x.length,0),message:s.msg};
      });
      console.log('picture stress',before,result);
      assert.ok(!result.error&&result.applied===baseline.n&&result.encoded<=8000000&&result.message.includes('8MB'));
      // A creator may add staff and team badges after filling all player cells.
      await page.evaluate(()=>{
        const s=UI.rse;
        rseSnapMany(s,['스태프']);
        s.sheets.스태프.slice(1).forEach((row,i)=>{ row[0]='검수'+String.fromCharCode(0xac00+i); });
      });
      await click('rsePictures');
      await page.evaluate(()=>{
        const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
        canvas.width=160; canvas.height=180;
        const frame=ctx.createImageData(160,180), files={}, sheet=UI.rse.sheets;
        let state=78112;
        for(const row of sheet.스태프.slice(1)){
          for(let j=0;j<frame.data.length;j+=4){
            state=(Math.imul(state,1664525)+1013904223)>>>0;
            frame.data[j]=state>>>24; frame.data[j+1]=(state>>>16)&255; frame.data[j+2]=(state>>>8)&255; frame.data[j+3]=255;
          }
          ctx.putImageData(frame,0,0);
          files['스태프사진/'+row[2]+'/'+row[0]+'.jpg']=exlDataBytes(canvas.toDataURL('image/jpeg',.88));
        }
        for(const row of sheet.구단.slice(1)){
          ctx.fillStyle='hsl('+(row[0]*27)+',80%,45%)';ctx.fillRect(0,0,160,180);
          files['로고/'+row[1]+'.png']=exlDataBytes(canvas.toDataURL());
        }
        const dt=new DataTransfer(), input=document.querySelector('[data-rsp-file="zip"]');
        dt.items.add(new File([fflate.zipSync(files,{level:0})],'team.zip',{type:'application/zip'}));
        input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));
      });
      await wait(()=>UI.rse.tool.step===1||UI.rse.tool.error);
      assert.equal(await page.evaluate(()=>rsPictureStatus(UI.rse.tool.plan).counts.ok),baseline.staff+10);
      await click('rsePicApply');
      await wait(()=>!UI.rse.tool||UI.rse.tool?.error);
      const more=await page.evaluate(()=>({error:UI.rse.tool?.error,applied:Object.keys(rseUsedImages(UI.rse)).length,message:UI.rse.msg}));
      console.log('staff/club stress',more);
      assert.equal(more.applied,baseline.n+baseline.staff+10,JSON.stringify(more));
      const round=await page.evaluate(async()=>{
        const s=UI.rse, w=RS_WORLDS[2027], data=await rseFileBytes(s,await exlLoad());
        const preview=rsApplyData(await rsReadFile(new File([data.bytes],'test.zip')),w);
        const old=UI.rs.preview; UI.rs.preview=preview;
        try{
          const pack=await hubPack({source:preview,title:'사진 검수',nick:'예시',desc:'',cover:'none',include:true,local:true});
          const parsed=await rsReadFile(new File([pack.bytes],'test.fopatch'));
          const again=rsApplyData(parsed,w);
          return [preview,again].map(p=>[p.summary.photos,p.summary.staff,p.summary.logos,p.errors.slice(0,3)]);
        }finally{UI.rs.preview=old;}
      });
      assert.deepEqual(round,Array(2).fill([baseline.n,baseline.staff,10,[]]),'all photos survive a full package');
      await click('rseUndo');await click('rseUndo');
      await click('rseUndo');
      assert.equal(await page.evaluate(()=>Object.keys(rseUsedImages(UI.rse)).length),0);
      console.log('PASS full-league photo stress and undo');
    }
    await fit('editor');
    await page.setViewportSize({width:390,height:844});
    await act('rseDetail','1').tap();
    await field(1,'이름','예문별'); await field(1,'생년월일','2003-08-12');
    assert.equal(await page.locator('[data-rse-title]').innerText(),'예문별');
    await fit('person');
    await click('rseDetail','0');
    await click('rseTab','c');await field(1,'구단명','연안 파도');await field(1,'약칭','파도');await field(1,'표시 연고지','연안');
    await click('rseGroup','look');await field(1,'홈 유니폼','#EE2244');await field(1,'원정 유니폼','#353BBA');
    await fit('uniform');
    const linked=await page.evaluate(()=>{const b=UI.rse.sheets;return [b.선수[1][4],b.스태프[1][2],b.기록[1].slice(0,3)];});
    assert.deepEqual(linked,['연안 파도','연안 파도',['예문별','연안 파도','2003-08-12']]);
    await click('rseTab','f');await field(1,'이름','마새별');await field(1,'스태프 나이','43');
    await click('rseGroup','mgr');await field(1,'전술','71');
    await fit('staff');
    await click('rseTab','m');
    for(const [label,value] of [['이름','해안선 명단'],['제작자','가상 제작자'],['버전','2.4'],['설명','공유 검증용 가상 명단'],['리그명','해안선 야구']]){
      const n=await page.evaluate(l=>UI.rse.sheets.로스터.findIndex(r=>r[0]===l),label); await field(n,'값',value);
    }
    const champion=await page.evaluate(()=>{
      const order=JSON.parse(RS_WORLDS[2027].j).history.find(x=>x.y===2026).order;
      return [order[1].tid,order[0].tid];
    });
    for(const [label,tid] of [['지난 시즌 우승',champion[0]],['지난 시즌 준우승',champion[1]]]){
      const option=await page.evaluate(([l,id])=>[UI.rse.sheets.로스터.findIndex(r=>r[0]===l),UI.rse.sheets.구단.find(r=>r[0]===id)[1]],[label,tid]);
      await page.locator('[data-rse="'+option[0]+':1"]').selectOption(option[1]);
    }
    await page.locator('[data-rse-img]').first().setInputFiles(mark('league.svg','#339966'));
    await page.locator('#phdlg [data-a="phCropOk"]').click();
    await wait(()=>!!rsLeagueLogo(UI.rse.sheets)[1]);
    await fit('league');
    await click('rseTab','p');await click('rseTable');
    await page.locator('[data-rsx-text]').fill('이름,생년월일,포지션,구단\n예가을,2001-02-29,CF,파도');
    await click('rseParse');await click('rsePlan');
    assert.ok(await act('rsePlanApply').isDisabled(),'invalid date blocked');
    await click('rseToolBack');await click('rseToolBack');
    await click('rseExample');await fit('table-input');await click('rseParse');await fit('mapping');await click('rsePlan');
    assert.equal(await page.evaluate(()=>UI.rse.tool.plan.add),2);
    assert.deepEqual(await page.evaluate(()=>UI.rse.tool.plan.errors),[]);
    await fit('plan');await click('rsePlanApply');await click('rseUndo');
    assert.equal(await page.evaluate(()=>UI.rse.sheets.선수.length-1),baseline.n,'undo player and stat changes');
    await click('rseTable');
    const xml=await page.evaluate(async()=>Array.from((await exlLoad()).write({'Export 2026':[
      ['ID','Player Name','DOB','Team','POS','Season','G','PA','H','HR','Salary','Contact','WAR'],
      [1,'예가을','2001-02-28','WAV','CF',2026,60,206,57,8,8200,75,1.8],
      [1,'예가을','2001-02-28','WAV','CF',2025,30,102,27,3,8200,75,0.9]
    ]})));
    await page.locator('[data-rsx-file]').setInputFiles({name:'other.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(xml)});
    await page.locator('[data-rsx-team]').selectOption('연안 파도');
    await page.locator('[data-rsx-opt="salary"]').selectOption('man');await page.locator('[data-rsx-opt="scale"]').selectOption('100');
    await click('rsePlan');
    assert.deepEqual(await page.evaluate(()=>{const a=UI.rse.tool.plan;return [a.errors,a.add,a.records,a.edit];}),[[],1,2,0]);
    await click('rsePlanApply');
    // The creator workbook is an overlay. Enter a new pitcher, a development
    // player and two historical lines across sheets. Blank rows are untouched.
    await click('rseTable');
    const work=await download(()=>click('rseWorkBook'));
    if(shots)fs.writeFileSync(path.join(shots,work.name),work.buffer);
    const built=await page.evaluate(async bytes=>{
      const codec=await exlLoad(), names=codec.read(Uint8Array.from(bytes),{table:true,names:true});
      const sheets=codec.read(Uint8Array.from(bytes),{table:true,sheets:names});
      const plus=(name,obj)=>sheets[name].push(sheets[name][0].map(h=>obj[h]??''));
      const sp={이름:'예시나루',구단:'연안 파도',생년월일:'2000-04-06',포지션:'SP',연봉:180,'출신 학교':'가상고'};
      const dev={이름:'예꽃별',구단:'연안 파도',생년월일:'2008-03-08',포지션:'CF',연봉:35};
      plus('선수 추가',sp);plus('선수 추가',dev);
      sheets['사진 연결'][1][3]='735001.jpg';
      plus('투수 기록',{...sp,경기:26,이닝:'145.1',자책점:52,WAR:3.4,구분:2026});
      plus('투수 기록',{...sp,경기:213,이닝:'1197.2',자책점:500,WAR:30.2});
      plus('등록·병역',{...sp,병역:'상무','전역 연도':2027});plus('등록·병역',{...dev,등록:'육성'});
      plus('구종·성격',{...sp,프로의식:14,'평균 구속':145,'직구 비율':65,'구종 1':'투심','구종 1 비율':35});
      return {n:sheets['등록·병역'].length-3,names,bytes:Array.from(codec.write(sheets,{roster:true}))};
    },Array.from(work.buffer));
    assert.ok(built.n>=60&&!built.names.includes('목록')&&built.names.length===7,'only editable visible sheets listed');
    const prepared={...work,buffer:Buffer.from(built.bytes)};
    await page.locator('[data-rsx-file]').setInputFiles(prepared);
    await wait(()=>UI.rse.tool.step===1);
    assert.equal(await page.evaluate(()=>UI.rse.tool.mode),'work');
    await page.locator('[data-rsx-sheet]').selectOption('투수 기록');
    assert.equal(await page.locator('[data-rsx-opt="mode"]').inputValue(),'records');
    await fit('career-fields');
    await page.locator('[data-rsx-sheet]').selectOption('*');
    await fit('worksheets');await click('rsePlan');
    assert.deepEqual(await page.evaluate(()=>{const p=UI.rse.tool.plan;return [p.errors,p.add,p.edit,p.records,p.parts.length];}),[[],2,1,2,5]);
    await click('rsePlanApply');
    await click('rseTable');
    await page.locator('[data-rsx-text]').fill('이름\t경기\t이닝\t연봉\n예시나루\t214\t1198.2\t1');
    await click('rseParse');await click('rsePlan');
    assert.deepEqual(await page.evaluate(()=>UI.rse.tool.plan.errors),[]);
    await click('rsePlanApply');
    assert.deepEqual(await page.evaluate(()=>{
      const b=UI.rse.sheets, row=b.기록.find(r=>r[0]==='예시나루'&&r[3]==='통산');
      return [UI.rse.tab,+row[b.기록[0].indexOf('WAR')],+row[b.기록[0].indexOf('경기')],+b.선수.find(r=>r[2]==='예시나루')[b.선수[0].indexOf('연봉')]];
    }),['s',30.2,214,180]);
    await click('rseUndo');await click('rseTab','p');
    await edit('[data-rse-f="q"]','예시나루');
    const sp=await page.evaluate(()=>UI.rse.sheets.선수.findIndex(r=>r[2]==='예시나루'));
    const statJSON=await page.evaluate(()=>JSON.stringify(UI.rse.sheets.기록));
    await click('rseDetail',sp);await click('rsePasteHistory');
    await page.locator('[data-rsx-text]').fill('이름\t경기\t이닝\n다른선수\t20\t50');
    await click('rseParse');await click('rsePlan');
    assert.ok((await page.evaluate(()=>UI.rse.tool.error)).includes('선수와 다릅니다'));
    await click('rseToolBack');
    await page.locator('[data-rsx-text]').fill('시즌\t팀명\tG\tIP\tER\tWAR\n2026\t파도\t26\t145 1/3\t52\t3.4\n통산\t\t214\t1,198.2\t500\t30.2');
    assert.ok(await page.locator('[data-rsx-text]').evaluate(el=>{
      const text=el.value;faceImageRefresh();return el.isConnected&&el.value===text;
    }),'late portrait keeps the paste field');
    await fit('paste-one');await click('rseParse');
    assert.deepEqual(await page.evaluate(()=>UI.rse.tool.map),['구분','그해 구단','경기','이닝','자책점','WAR']);
    await click('rsePlan');
    assert.deepEqual(await page.evaluate(()=>UI.rse.tool.plan?.errors.slice(0,4)||UI.rse.tool.error),[]);
    assert.ok((await page.locator('.rsx-history th').allTextContents()).includes('자책점'));
    assert.ok((await page.locator('.rsx-history td').allTextContents()).includes('213 → 214'));
    assert.ok((await page.locator('[data-rsx-totals]').innerText()).includes('기존 기록 2행'));
    await fit('paste-preview');await click('rsePlanApply');
    assert.deepEqual(await page.evaluate(()=>{
      const s=UI.rse, S=s.sheets.기록,H=S[0], r=S.find(r=>r[0]==='예시나루'&&r[3]==='통산');
      return [s.detail,s.tab,+r[H.indexOf('경기')],r[H.indexOf('이닝')],+r[H.indexOf('WAR')]];
    }),[sp,'p',214,'1198.2',30.2]);
    await click('rseDetail','0');await click('rseUndo');
    assert.ok(await page.evaluate(json=>JSON.stringify(UI.rse.sheets.기록)===json,statJSON),'single-player history undo');
    console.log('PASS paste seasons without name, guard wrong player, career and undo');
    await click('rseGroup','pitch');
    await field(sp,'구위','50');await field(sp,'구종 1 완성도','66');
    const slot=await page.evaluate(()=>UI.rse.sheets.선수[0].indexOf('구종 2'));
    await page.locator('[data-rse="'+sp+':'+slot+'"]').selectOption('포크');
    await field(sp,'구종 2 비율','15');await field(sp,'직구 비율','50');
    await fit('pitch-fields');await click('rseGroup','mind');
    await field(sp,'야망','11');await field(sp,'충성심','8');await field(sp,'다혈질','6');
    await fit('personality');await click('rseGroup','extra');await field(sp,'세부 무브먼트','67');
    await click('rseGroup','base');await edit('[data-rse-f="q"]','');
    await click('rseGroup','pitch');
    await page.locator('[data-rse-f="pos"]').selectOption('B');
    assert.ok(await page.evaluate(()=>rseGroup(UI.rse)==='base'&&rseRows(UI.rse).idx.length>0),'hitter filter exits pitch columns');
    await page.locator('[data-rse-f="pos"]').selectOption('');
    console.log('PASS creator workbook, one-click multi-sheet import, career overlay, direct editing');
    await click('rsePictures');
    await page.locator('[data-rsp-file="files"]').setInputFiles([mark('735001.svg'),mark('마새별.svg','#337799'),mark('파도.svg','#9F2020'),mark('duplicate.svg'),mark('3.svg'),mark('3.svg')]);
    await wait(()=>UI.rse.tool.step===1);
    assert.equal(await page.evaluate(()=>rsPictureStatus(UI.rse.tool.plan).counts.choose),2);
    assert.deepEqual(await page.evaluate(()=>UI.rse.tool.plan.items.slice(0,3).map(i=>i.key)),['p1','f1','c1']);
    await fit('matches');
    for(const [index,kind] of [[1,'f1'],[2,'c1']]){
      await click('rsePicFind',index);
      await page.locator('[data-rsp-q]').fill(index===1?'마새별':'파도');
      await click('rsePicSet',kind);
    }
    await click('rsePicApply');await wait(()=>!UI.rse.tool);
    assert.equal(await page.evaluate(()=>Object.keys(rseUsedImages(UI.rse)).length),4);
    await click('rseUndo');assert.equal(await page.evaluate(()=>Object.keys(rseUsedImages(UI.rse)).length),1);
    await click('rsePictures');
    const zip=await page.evaluate(b=>Array.from(fflate.zipSync(Object.fromEntries(['사진/파도/예문별.svg','스태프사진/파도/마새별.svg','로고/파도.svg'].map((k,i)=>[k,Uint8Array.from(b[i])])))),['#9DD322','#33AA89','#335599'].map(c=>Array.from(svg(c))));
    await page.locator('[data-rsp-file="zip"]').setInputFiles({name:'photos.zip',mimeType:'application/zip',buffer:Buffer.from(zip)});
    await wait(()=>UI.rse.tool.step===1);await click('rsePicApply');await wait(()=>!UI.rse.tool);
    await click('rseSavePreview');await wait(()=>UI.rs?.preview||UI.rse?.bad);
    assert.deepEqual(await page.evaluate(()=>UI.rs?.preview?.errors||UI.rse?.check?.errors),[],'clean preview');
    const preview=await page.evaluate(()=>{ const p=UI.rs.preview;return [p.title,p.summary.players,p.summary.photos,p.summary.logos,p.summary.staff,p.summary.league]; });
    assert.deepEqual(preview,['해안선 명단',baseline.n+3,1,1,1,'해안선 야구']);
    await fit('preview'); await page.locator('.rs-squads summary').click();await click('rsInspect','0');await fit('team');await click('rsInspect','back');
    const full=await download(()=>click('rsShare'));
    await page.locator('[data-rs-include]').uncheck();
    const stripped=await download(()=>click('rsShare'));
    assert.ok(/\.fopatch$/.test(full.name)&&full.buffer.length>0);
    const archive=await page.evaluate(async bytes=>{
      const z=fflate.unzipSync(Uint8Array.from(bytes)),book=(await exlLoad()).read(z['data.xlsx']),refs=[];
      rsVisitImages(book,(r,c)=>{if(r[c])refs.push(r[c]);});
      return [Object.keys(z).filter(f=>/^(photos|logos)\//.test(f)),refs,book.스태프.length-1,JSON.parse(fflate.strFromU8(z['manifest.json'])).roster];
    },Array.from(stripped.buffer));
    assert.deepEqual(archive,[[],[],baseline.staff,true],'opt-out clears files, referenced cells and cover');
    await page.locator('.rs-lib [data-a=rseLib]').first().click();await wait(()=>UI.rse?.raw&&UI.rse.sheets);
    assert.equal(await page.evaluate(()=>Object.keys(rseUsedImages(UI.rse)).length),4,'editable saved zip');
    const originalId=await page.evaluate(()=>UI.rse.libId);
    await click('rseSave','copy');
    await page.waitForFunction(id=>!UI.rse.saving&&UI.rse.libId!==id,originalId);
    const copyId=await page.evaluate(()=>UI.rse.libId);
    await click('rseBack');
    await wait(()=>UI.rs?.lib?.length===2);
    assert.deepEqual(await page.evaluate(()=>UI.rs.lib.map(r=>r.title)),['해안선 명단 (사본)','해안선 명단']);
    await click('rsPick',copyId);await wait(()=>UI.rs?.preview);
    await click('rsDel',copyId);await wait(()=>UI.rs?.lib?.length===1);
    assert.equal(await page.evaluate(()=>UI.rs.lib[0].id),originalId);
    await page.locator('[data-rs-file]').setInputFiles(full);
    await wait(()=>UI.rs?.preview?.patch||UI.rs?.bad);
    const saved=await page.evaluate(()=>{
      const p=UI.rs.preview,w=JSON.parse(p.j),player=Object.values(w.players).find(x=>x.name==='예가을');
      return {errors:p.errors.slice(0,8),staff:p.summary.staff,photos:p.summary.photos,logos:p.summary.logos,title:p.title,ver:p.ver,desc:p.desc,author:p.author,
        added:player&&[player.sal,player.r.con,player.hist.filter(h=>h.src==='import'&&h.y&&!h.y2).length],original:w.players[1].name};
    });
    assert.deepEqual(saved,{errors:[],staff:1,photos:1,logos:1,title:'해안선 명단',ver:'2.4',desc:'공유 검증용 가상 명단',author:'가상 제작자',added:[82,65,2],original:'예문별'});
    const sourceId=await page.evaluate(()=>UI.rs.sel);
    await click('rsTab','make');
    await click('rseNew');await wait(()=>UI.rse?.sheets);
    await click('rseTeams');await wait(()=>UI.rse.tool.lib?.length===2);await fit('from-library');
    await page.locator('[data-rsc-id]').selectOption(sourceId);
    await wait(()=>UI.rse.tool.step===1||UI.rse.tool.error);
    assert.equal(await page.evaluate(()=>UI.rse.tool.error),'');
    await page.locator('[data-rsc-team="0"]').check();await fit('select-team');
    await click('rseTeamsPlan');await fit('confirm-team');
    assert.deepEqual(await page.evaluate(()=>UI.rse.tool.plan.errors),[]);
    await click('rseTeamsApply');
    assert.deepEqual(await page.evaluate(()=>{
      const d=UI.rse,b=d.sheets;
      return [b.구단[1][1],b.선수.length-1,b.스태프.some(r=>r[0]==='마새별'),rsSettings(b).origin,
        Object.keys(rseUsedImages(d)).length,rsSettings(b).league];
    }),['연안 파도',baseline.n+3,true,true,3,''],'merge only the chosen team, keep league settings');
    await click('rseUndo');
    assert.deepEqual(await page.evaluate(()=>[UI.rse.sheets.선수.length-1,UI.rse.sheets.구단[1][1],rsSettings(UI.rse.sheets).origin,Object.keys(rseUsedImages(UI.rse)).length]),[baseline.n,baseline.club,false,0]);
    await click('rseBack');await click('rsTab','lib');await click('rsPick',sourceId);
    await wait(()=>UI.rs?.preview?.patch);await click('rsGo');await wait(()=>UI.sstep==='team');await fit('pick');
    await page.evaluate(()=>{ A.startGo(0); });await wait(()=>!UI.title&&G?.players);
    assert.deepEqual(await page.evaluate(()=>{const mgr=patchStaffRows().find(r=>r.club===0&&r.kind==='mgr');return [tfull(0),G.teams[0].patchIdentity.homeColor,G.patchLeagueName,mgr.p.name,mgr.p.age,mgr.p.tac,!!patchImage(patchPhotoPath(mgr.p.id)),G.edited.k.includes('patch')];}),['연안 파도','#EE2244','해안선 야구','마새별',43,71,true,true]);
    await page.evaluate(()=>{
      closeSheets(); G.tut={done:true,step:99}; G.medSet=true;
      patchImageSet('p:1',null);(G.cfg??={}).hard=true;render();A.edrOpen('patch');
    });
    await click('edrHubTab','lib'); await wait(()=>UI.edr?.localRoster?.files?.length===2);await fit('live');
    const restore=await page.evaluate(()=>[JSON.stringify(G.players[1]),G.edited.n,!!patchImage('p:1')]);
    await page.locator('[data-rsl-id]').selectOption({index:1});await wait(()=>UI.edr.localRoster.preview);
    assert.deepEqual(await page.evaluate(()=>[UI.edr.localRoster.preview.report.players,!!patchImage('p:1')]),[1,false]);
    await fit('live-confirm'); await click('rslApply');
    assert.deepEqual(await page.evaluate(()=>[JSON.stringify(G.players[1]),G.edited.n,!!patchImage('p:1')]),[restore[0],restore[1],true]);
    await click('rslUndo');assert.deepEqual(await page.evaluate(()=>[JSON.stringify(G.players[1]),G.edited.n,!!patchImage('p:1')]),restore);
    await click('edrHubTab','file'); await page.locator('[data-patch-file]').setInputFiles(full);
    await wait(()=>UI.edr.hubTab==='lib'&&UI.edr.localRoster.preview);
    assert.ok(!await page.locator('[data-a=patchApplyUI]').count(),'shared roster bypasses unsafe sparse ID application');
    // Edit the imported pitcher in the in-game popup, then exercise both
    // restart paths. The original slot and all existing library entries survive.
    await click('rslApply');
    const pid=await page.evaluate(()=>{
      closeSheets(); G.cfg.hard=false;G.cfg.edrAck=true;render();
      const p=rsListed().find(q=>q.name==='예시나루');
      A.edrPP(p.id);return p.id;
    });
    await click('ppTab','pers');
    await edit('[data-tc="'+pid+'|pers.pro"]','18');
    await click('ppTab','pit');
    await edit('[data-ars="velo"]','147');await edit('[data-ars="fbU"]','42');
    await edit('[data-ars="0|u"]','26');await edit('[data-ars="1|u"]','15');
    await page.locator('[data-ars="add"]').selectOption('체인지업');await click('ppArsAdd');
    await edit('[data-ars="2|u"]','17');
    await click('ppApply');
    assert.equal(await page.evaluate(()=>UI.edrPP.bad),false);
    await page.keyboard.press('Escape');await wait(()=>!UI.edrPP);
    const profile=()=>{
      const p=rsListed().find(q=>q.name==='예시나루'), dev=rsListed().find(q=>q.name==='예꽃별');
      const r=p.hist.filter(h=>h.src==='import');
      return {team:tfull(p.team),year:G.year,role:p.role,school:p.school,sal:p.sal,dob:exlBirth(p),
        mil:rsMilCells(p),dev:dev.ys,pro:edrPersOf(p),stuff:p.r.stf,mv:edrR1(rt2Val(p,'mv')),velocity:veloOf(p),
        pitches:p.ars,fastball:p.fbU,g:r.reduce((n,h)=>n+h.g,0),outs:r.reduce((n,h)=>n+h.outs,0),war:Math.round(10*r.reduce((n,h)=>n+h.impWar,0))/10,
        champ:G.rosterSet.champ,runner:G.rosterSet.runner,titles:clubPreTitles(G.rosterSet.champ).filter(t=>t.y===2026).length,
        author:G.rosterSet.author,photo:!!patchImage('p:1'),logo:!!patchImage('league'),staff:!!patchImage(patchPhotoPath(patchStaffRows().find(r=>r.club===0&&r.kind==='mgr').p.id))};
    };
    const expected=await page.evaluate(profile);
    console.log('active editor result',expected);
    assert.deepEqual(expected.pitches.map(x=>x.q),[16,0,0],'changing usage preserves the raw grades');
    assert.deepEqual({...expected,pitches:expected.pitches.map(x=>[x.k,x.u])},{
      team:'연안 파도',year:2027,role:'SP',school:'가상고',sal:180,dob:'2000-04-06',
      // Year only → year and June (the legacy discharge month for a blank cell).
      mil:{mil:'상무 복무 중',milY:2027,milM:6},dev:true,pro:{pro:18,amb:11,loy:8,temp:6},stuff:50,mv:67,velocity:147,
      pitches:[['투심',26],['포크',15],['체인지업',17]],fastball:42,g:213,outs:3593,war:30.2,
      champ:champion[0],runner:champion[1],titles:1,author:'가상 제작자',photo:true,logo:true,staff:true
    });
    // Enter through the same finder and Tools action a creator sees.
    await page.keyboard.press('Shift+F2');
    await click('efTools');
    assert.equal(await act('edrMenuPick','rs').locator('b').textContent(),'새 게임용 로스터 저장');
    await click('edrMenuPick','rs');
    await fit('restart');
    // One randomly generated assistant's name can match the nickname filter.
    // A failed rename must never make the entire snapshot unusable.
    const autoJob=await page.evaluate(()=>{
      const r=patchStaffRows().find(r=>r.kind==='coach'&&r.club!==G.user&&!G.patchEdits?.staff?.[r.p.id]);
      r.p.name='한남훈';
      const key=r.key.slot, club=tfull(r.club);
      const rows=rsStaffSheet(), head=rows[0], x=rows.find(a=>a[head.indexOf('구단')]===club&&a[head.indexOf(RS_SLOT)]===key);
      return [!!cosmNameErr(r.p.name),x[head.indexOf('이름')],r.p.name];
    });
    assert.deepEqual(autoJob,[true,'','한남훈']);
    const beforeSave=await page.evaluate(()=>[G.edited.n,JSON.stringify(G.rosterSet),JSON.stringify(G.players[1])]);
    await edit('[data-rs-title]','새 시즌 확인');await click('rsSaveLocal');
    await wait(()=>!UI.edr.rsWriting);
    const copy=await page.evaluate(async()=>{const all=await rsLibAll(); return [UI.edr.bad,UI.edr.msg,all.length,all.find(r=>r.title==='새 시즌 확인')?.id];});
    assert.ok(!copy[0]&&copy[2]===3&&copy[3],JSON.stringify(copy));
    const archive2=await download(()=>click('rsExport'));
    assert.equal(archive2.name,'새 시즌 확인.zip');
    if(shots)fs.writeFileSync(path.join(shots,archive2.name),archive2.buffer);
    assert.deepEqual(await page.evaluate(()=>[G.edited.n,JSON.stringify(G.rosterSet),JSON.stringify(G.players[1])]),beforeSave);
    const checked=await page.evaluate(async bytes=>{
      const data=await rsReadFile(new File([Uint8Array.from(bytes)],'copy.zip'));
      const v=rsApplyData(data,RS_WORLDS[2027]), original=G;
      try{
        G=JSON.parse(v.j);worldReset();
        const p=rsListed().find(q=>q.name==='예시나루');
        return {errors:v.errors.slice(0,8),year:v.y,champ:G.rosterSet.champ,photo:v.summary.photos,staff:v.summary.staff,logo:v.summary.logos,
          speed:veloOf(p),ars:p.ars,pers:edrPersOf(p),dob:exlBirth(p),sal:p.sal,g:p.hist.filter(h=>h.src==='import').reduce((n,h)=>n+h.g,0)};
      }finally{G=original;worldReset();}
    },Array.from(archive2.buffer));
    assert.deepEqual(checked,{errors:[],year:2027,champ:champion[0],photo:1,staff:1,logo:1,speed:147,ars:expected.pitches,pers:expected.pro,dob:expected.dob,sal:180,g:213});
    const cached=await page.evaluate(()=>RS_WORLDS[2027]);
    await loadTitle(true);
    await page.evaluate(w=>{DEMO.on=false;RS_WORLDS[2027]=w;A.tsGo('mode');},cached);
    await click('rsOpen');await wait(()=>UI.rs?.lib?.length===3);
    await click('rsTab','lib');await click('rsPick',originalId);await wait(()=>UI.rs?.preview);
    // The workbook may have been edited further while a second copy was
    // customized in a game. Overlay only details, directly from the library.
    await click('rseLib',originalId);await wait(()=>UI.rse?.raw&&UI.rse.sheets);
    await page.evaluate(()=>{
      const s=UI.rse,P=s.sheets.선수, n=P.findIndex(r=>r[2]==='예시나루');
      rseSetCell(s,n,P[0].indexOf('연봉'),'210');
      rseSetCell(s,n,P[0].indexOf('사기'),'27');
    });
    const separated=await page.evaluate(()=>JSON.stringify(UI.rse.sheets));
    await click('rseTable');
    await page.locator('[data-rsx-lib]').selectOption(copy[3]);await wait(()=>UI.rse.tool.step===1||UI.rse.tool.error);
    assert.deepEqual(await page.evaluate(()=>{const t=UI.rse.tool;return [t.error,t.mode,t.sheet,t.work?.patch];}),['','details','선수',true]);
    const allCols=page.locator('[data-rsx-all]'), nCols=()=>page.locator('[data-rsx-map]').count();
    const relevant=await nCols();
    const morale=page.locator('[data-rsx-morale]');
    assert.ok(!await morale.isChecked());
    await morale.check();assert.equal(await nCols(),relevant+1);
    await morale.uncheck();assert.equal(await nCols(),relevant);
    await allCols.check();assert.ok(await nCols()>relevant);await allCols.uncheck();
    await page.locator('[data-rsx-opt="sourceClub"]').selectOption({label:'연안 파도'});
    await fit('merge-save');await click('rsePlan');
    assert.deepEqual(await page.evaluate(()=>UI.rse.tool.plan?.errors.slice(0,6)||UI.rse.tool.error),[]);
    assert.deepEqual(await page.evaluate(()=>UI.rse.tool.plan.clubs),['연안 파도']);
    assert.ok(await page.evaluate(()=>UI.rse.tool.plan.items.every(o=>!o.changes.some(c=>c.field==='사기'))),'merge ignores incidental morale changes');
    assert.ok((await page.locator('.rsx-diff').allTextContents()).some(x=>x.includes('프로의식 14 → 18')));
    await page.locator('[data-rsx-every]').uncheck();
    assert.ok(await act('rsePlanApply').isDisabled(),'no players selected');
    await page.locator('[data-rsx-player][aria-label*="예시나루"]').check();
    assert.ok((await page.locator('[data-rsx-totals]').innerText()).includes('갱신 1명'));
    const finder=page.locator('[data-rsx-find]'), visible=()=>page.locator('[data-rsx-person]:visible').count();
    await finder.fill('없는선수');
    assert.equal(await visible(),0);
    assert.ok(await act('rsePickFound').isDisabled()&&await act('rsePlanApply').isDisabled());
    await finder.fill('예꽃별, 예시나루');
    assert.equal(await visible(),2);await click('rsePickFound');
    assert.equal(await page.locator('[data-rsx-count]').innerText(),'2');
    await finder.fill('연안 파도 20000406');
    assert.equal(await visible(),1);
    assert.ok((await page.locator('[data-rsx-hint]').innerText()).includes('밖의 1명'));
    await page.locator('[data-rsx-every]').uncheck();
    assert.equal(await page.locator('[data-rsx-count]').innerText(),'1','header only toggles visible players');
    await finder.fill('예시나루 구종');
    assert.equal(await visible(),1);
    await click('rsePickFound');
    assert.equal(await page.locator('[data-rsx-count]').innerText(),'1');
    assert.ok(!(await page.locator('[data-rsx-hint]').innerText()).includes('밖의'));
    assert.ok((await page.locator('[data-rsx-totals]').innerText()).includes('갱신 1명'));
    await fit('merge-diff');
    assert.equal(await visible(),1);
    await click('rsePlanApply');
    assert.deepEqual(await page.evaluate(()=>UI.rse.tool.plan.items.map(o=>o.name)),['예시나루']);
    await click('rsePlanApply');
    assert.ok(await page.evaluate(json=>{
      const byName=b=>b.선수.find(r=>r[2]==='예꽃별');
      return JSON.stringify(byName(UI.rse.sheets))===JSON.stringify(byName(JSON.parse(json)));
    },separated),'unselected development player left unchanged');
    assert.deepEqual(await page.evaluate(()=>{
      const b=UI.rse.sheets, P=b.선수,r=P.find(r=>r[2]==='예시나루'), val=k=>r[P[0].indexOf(k)];
      return [+val('연봉'),+val('프로의식'),+val('평균 구속'),val('구종 3'),+val('구종 1 완성도'),rsSettings(b).origin,Object.keys(rseUsedImages(UI.rse)).length,+val('사기')];
    }),[210,18,147,'체인지업',66,true,4,27]);
    await click('rseUndo');
    assert.ok(await page.evaluate(json=>JSON.stringify(UI.rse.sheets)===json,separated),'undo restores the entire draft including eligibility');
    await click('rseTable');
    await page.locator('[data-rsx-file]').setInputFiles(archive2);
    await wait(()=>UI.rse.tool.step===1||UI.rse.tool.error);
    await page.locator('[data-rsx-opt="mode"]').selectOption('pitch');
    await click('rsePlan');
    assert.deepEqual(await page.evaluate(()=>UI.rse.tool.plan?.errors.slice(0,6)||UI.rse.tool.error),[]);
    await click('rsePlanApply');
    assert.deepEqual(await page.evaluate(()=>{
      const b=UI.rse.sheets, P=b.선수,r=P.find(r=>r[2]==='예시나루'), val=k=>r[P[0].indexOf(k)];
      return [+val('연봉'),+val('프로의식'),+val('평균 구속'),val('구종 3'),rseGroup(UI.rse)];
    }),[210,14,147,'체인지업','pitch']);
    await click('rseUndo');await click('rseBack');await wait(()=>UI.sstep==='roster');
    console.log('PASS separate edited save → details only, ZIP → pitches only, salary and eligibility restored by undo');
    await click('rsPick',copy[3]);await wait(()=>UI.rs?.preview);
    assert.deepEqual(await page.evaluate(()=>[UI.rs.preview.errors.slice(0,5),UI.rs.preview.y,UI.rs.preview.title]),[[],2027,'새 시즌 확인']);
    await click('rsGo');await wait(()=>UI.sstep==='team');
    await page.evaluate(()=>A.startGo(1));await wait(()=>!UI.title&&G?.players);
    assert.equal(await page.evaluate(()=>G.user),1);
    assert.deepEqual(await page.evaluate(profile),expected);
    console.log('PASS editor → copy + ZIP → reload → different new-game club with identical career, contract, pitches, personality and championship');
    assert.deepEqual(posts,[],'local actions must never publish');assert.deepEqual(errors,[],'page errors');
    console.log('PASS roster studio: workbook, mapping, two seasons, photos, sharing, start, reuse, undo, 1366/390/320');
  }catch(err){
    console.error('browser status',await page.evaluate(()=>[UI.sstep,UI.rse?.msg,UI.rse?.tool?.error,UI.rs?.msg,UI.rs?.shareMsg,UI.edr?.msg,UI.edr?.localRoster?.msg]).catch(()=>null),errors);
    if(shots)await page.screenshot({path:path.join(shots,'failure.png')}).catch(()=>{});
    throw err;
  }finally{ await browser.close(); await server.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
