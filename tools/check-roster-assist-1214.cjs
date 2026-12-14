/* Local AI hand-off. Check actual downloads, pasted chat responses, strict
   preview, undo, transfer to a second library and a new game. Synthetic data only. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs');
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
  const download=async action=>{
    const [d]=await Promise.all([page.waitForEvent('download'),action()]);
    return {name:d.suggestedFilename(),mimeType:'application/zip',buffer:fs.readFileSync(await d.path())};
  };
  const q=s=>page.locator(s).first();
  const option=(key,v)=>q('[data-rsa-opt="'+key+'"]').selectOption(v);
  const set=(key,v)=>q('[data-rsa-field="'+key+'"]').fill(v);
  const contents=()=>q('[data-rsa-copy]').inputValue();
  const file=async(name,body)=>{
    await q('[data-rsx-file]').setInputFiles({name,mimeType:'application/octet-stream',buffer:Buffer.from(body)});
    await wait(()=>UI.rse.tool.step===1||UI.rse.tool.error);
    assert.equal(await page.evaluate(()=>UI.rse.tool.error),'');
  };
  const plan=async()=>{
    await click('rsePlan');
    await wait(()=>UI.rse.tool.step===2||UI.rse.tool.error);
    return page.evaluate(()=>{const t=UI.rse.tool,p=t.plan; return p?[p.errors,p.add,p.edit,p.records,p.removed]:[t.error];});
  };
  try{
    await loadTitle(false);
    await page.evaluate(()=>{DEMO.on=false; A.tsGo('mode');});
    assert.equal(await page.locator('[data-a=hubOpenLink]').count(),0);
    await click('rsOpen'); await wait(()=>RS_WORLDS[RS_Y0]?.j);
    await fit('library');
    const template=await download(()=>click('rsSimple'));
    const prompt=await page.evaluate(bytes=>{
      const zip=fflate.unzipSync(Uint8Array.from(bytes));
      return fflate.strFromU8(zip['AI-요청문.txt']);
    },Array.from(template.buffer));
    assert.ok(prompt.includes('2027')&&prompt.includes('2026')&&prompt.includes('이름,구단,생년월일'));
    if(process.env.ROSTER_STRESS){
      // Start with an outside .xlsx, not an editor draft. The champion can be
      // supplied solely by a club's title-year cell. A blank input also matters.
      const sample=await page.evaluate(async bytes=>{
        const codec=await exlLoad(),zip=fflate.unzipSync(Uint8Array.from(bytes)),plain=zip['로스터-양식.xlsx'];
        const b=codec.read(plain),h=b.구단[0],row=b.구단.find((r,i)=>i&&String(r[h.indexOf('id')])==='0');
        row[h.indexOf('우승 연도')]='2026';
        const marked=Array.from(codec.write(b)), files={}, head=b.선수[0];
        head.push('사진','프로의식','평균 구속','직구 비율','구종 1','구종 1 비율');
        for(const [name,color,file] of [['온새결','#7b3294','pitcher.png'],['하별솔','#018571','batter.png']]){
          const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
          canvas.width=canvas.height=200;ctx.fillStyle=color;ctx.fillRect(0,0,200,200);
          files['photos/'+file]=new Uint8Array(await (await new Promise(r=>canvas.toBlob(r))).arrayBuffer());
          const person=b.선수.find(r=>r[head.indexOf('이름')]===name);
          person[head.indexOf('사진')]=file;
          if(name==='온새결')for(const [key,value] of Object.entries({'연봉':180,'프로의식':18,'평균 구속':147,'직구 비율':65,'구종 1':'투심','구종 1 비율':35}))person[head.indexOf(key)]=value;
        }
        files['로스터.xlsx']=codec.write(b);
        return {blank:Array.from(plain),marked,pictures:Array.from(fflate.zipSync(files)),winner:row[h.indexOf('구단명')]};
      },Array.from(template.buffer));
      // Compare images by player. A head count would also pass if the two
      // pictures had been swapped when opening the game as an editable copy.
      const profile=()=>page.evaluate(()=>hubWithPreview(UI.rs.preview,()=>{
        const [p,q]=['온새결','하별솔'].map(n=>rsListed().find(o=>o.name===n&&o.team===0));
        return {images:[p,q].map(o=>exlImageSrc('p:'+o.id)),salary:p.sal,pro:edrPersOf(p).pro,
          speed:veloOf(p),arsenal:p.ars.map(o=>[o.k,o.u]),games:p.hist.filter(o=>o.src==='import'&&o.lvl==='1군').reduce((n,o)=>n+o.g,0)};
      }));
      for(const [key,winner] of [['blank',''],['marked',sample.winner],['pictures',sample.winner]]){
        const old=await page.evaluate(()=>UI.rs.sel);
        const zip=key==='pictures';
        await q('[data-rs-file]').setInputFiles({name:key+(zip?'.zip':'.xlsx'),mimeType:zip?'application/zip':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(sample[key])});
        await page.waitForFunction(id=>UI.rs?.preview&&UI.rs.sel!==id,old,{timeout:90000});
        assert.deepEqual(await page.evaluate(()=>[UI.rs.preview.errors,UI.rs.preview.champ]),[[],winner]);
        const original=zip?await profile():null;
        if(zip){
          const {images,...bio}=original;
          assert.ok(images.length===2&&images.every(Boolean)&&images[0]!==images[1]);
          assert.deepEqual(bio,{salary:180,pro:18,speed:147,arsenal:[['투심',35]],games:96});
        }
        await q('[data-rse-assist]').click();
        await wait(()=>UI.rse?.tool?.ai);
        const copy=await page.evaluate(()=>{
          const s=UI.rse,b=s.sheets,h=b.선수[0],p=b.선수.find(r=>r[h.indexOf('이름')]==='온새결');
          return [rsSettings(b).kv.get(RS_KEYS.champ),s.tool.ai.task,s.raw,s.libId,p[h.indexOf('구단')],p[h.indexOf('생년월일')]];
        });
        assert.deepEqual(copy.slice(0,4),[winner,'records',false,null]);
        await option('missing','careerAll');
        const header='이름,구단,생년월일,구분,리그,경기,이닝', data='온새결,'+copy[4]+','+copy[5]+',통산,1군,110,569.1';
        await file('통산.csv',zip?header+',구종 1,프로의식,연봉\n'+data+',포크,5,900':header+'\n'+data);
        assert.deepEqual(await plan(),[[],0,1,1,0]);
        await click('rsePlanApply');await wait(()=>!UI.rse.tool);
        await click('rseSavePreview');await wait(()=>UI.sstep==='roster'&&UI.rs?.preview||UI.rse?.bad);
        assert.deepEqual(await page.evaluate(()=>[UI.rs.preview.errors,UI.rs.preview.champ,!!UI.rs.preview.set.season.rank]),[[],winner,false]);
        if(zip)assert.deepEqual(await profile(),{...original,games:110});
      }
      console.log('PASS uploaded workbook → career-only copy keeps both a blank result and a title supplied solely by year');
      console.log('PASS ZIP → career-only copy preserves both photo assignments, pitches, salary and personality');
    }
    await click('rsQuick','ai'); await wait(()=>UI.rse?.tool?.ai);
    const before=await page.evaluate(()=>{
      const b=UI.rse.sheets;
      window.__before=JSON.stringify(b);
      return {club:b.구단[1][1],name:b.선수[1][b.선수[0].indexOf('이름')],first:rsTeamChoices(b,b)[0].n};
    });
    assert.equal((await contents()).trim(),prompt.trim());
    assert.ok(!(await contents()).includes(before.name));
    await set('query','예시리그 별빛 구단');await set('date','2026-12-10');
    const text=await contents();
    assert.ok(text.includes('2026-12-10')&&text.includes('예시리그')&&!text.includes(before.name));
    const short=q('[data-rsa-opt="rosterOnly"]');
    await short.check();
    assert.ok((await contents()).includes('선수마다 한 줄')&&!(await contents()).includes('타석'));
    await short.uncheck();
    assert.equal(await contents(),text);
    await fit('request');
    const txt=await download(()=>click('rsTextFile'));
    assert.equal(txt.buffer.toString('utf8').trim(),text);
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    await click('rsCopyText');
    await wait(()=>document.querySelector('[data-rsa-status]').textContent);
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),text);
    // The answer may already have been truncated before it reaches the
    // mapping step. A correction must be available without losing the query.
    const bad='```csv\n이름,구단,생년월일,포지션\n예실,별빛,2000-01-02,SP';
    await q('[data-rsx-text]').fill(bad);
    await click('rseParse');
    const fix=q('.rsa-review [data-a=rsCopyText]');
    assert.equal(await fix.innerText(),'수정 요청 복사');
    await fix.click();
    await wait(()=>document.querySelector('.rsa-review [data-rsa-status]').textContent);
    const fixText=await page.evaluate(()=>navigator.clipboard.readText());
    assert.ok(fixText.includes('코드 블록이 닫히지')&&fixText.includes('UTF-8 CSV')&&!fixText.includes('2000-01-02'));
    assert.deepEqual(await page.evaluate(()=>[UI.rse.tool.step,window.__before===JSON.stringify(UI.rse.sheets)]),[0,true]);
    assert.equal(await contents(),text);
    await context.clearPermissions();
    const parsed=await page.evaluate(()=>{
      const table='이름,구단,생년월일,포지션,연봉(만원)\r\n예가,해안,2000-01-01,SP,"12,000"';
      const blocked=[];
      const examples=[table+'\n```csv\n'+table+'\n```','```\n\n```','|a|b|\n|-|-|\n|x|1|\n```tsv\n1\t2\n3\t4\n```'];
      for(const v of examples)try{rseAiRows(v);}catch(e){blocked.push(e.message);}
      return [rseAiRows('정리한 표입니다.\n'+table+'\n출처: 연습 자료\n기준일: 2026-12-10'),blocked.length,
        rseAiRows('```md\n\n|이름|경기|\n|---|---:|\n|예가|0|\n\n```')[1]];
    });
    assert.deepEqual(parsed,[[['이름','구단','생년월일','포지션','연봉(만원)'],['예가','해안','2000-01-01','SP','12,000']],3,['예가','0']]);
    const reply=[
      '타자와 투수를 따로 정리했습니다.',
      '| 이름 | 팀 | 생년월일 | 포지션 | 투타 | 구분 | 경기 | 타석 | 안타 | 홈런 | 연봉(만원) |',
      '|:---|---|---|---|---|---|---:|---|---|---|---|',
      '| **봄여울** | 별빛 구단 | 2001.04.10 | SS | 우투좌타 | 2026 | 120 | 450 | 117 | 12 | 12000 |',
      '',
      '```tsv',
      'Name\tTeam\tDOB\tPos\tSeason\tG\tIP\tSO\tER\t프로의식\t구종 1',
      '서바다\t별빛 구단\t20000310\tSP\t2026\t24\t135 2/3\t125\t46\t100\t자동',
      '```','출처와 모르는 값은 별도로 확인하세요.'
    ].join('\n');
    const ask=async text=>{
      await q('[data-rsx-text]').fill(text);
      await click('rseParse');
      await wait(()=>UI.rse.tool.step===1||UI.rse.tool.error);
      assert.equal(await page.evaluate(()=>UI.rse.tool.error),'');
      await q('[data-rsx-team="0"]').selectOption(before.club);
      await q('[data-rsa-opt="rename"]').check();
    };
    await ask(reply);
    await fit('map');
    const first=await plan();
    assert.deepEqual(first,[[],2,0,2,before.first]);
    assert.match(await q('.rsa-squads').innerText(),/75명 → 2명/);
    await fit('preview');
    assert.equal(await page.evaluate(()=>window.__before===JSON.stringify(UI.rse.sheets)),true);
    await click('rsePlanApply');
    await wait(()=>!UI.rse.tool);
    const applied=await page.evaluate(()=>{
      const b=UI.rse.sheets,h=b.선수[0], rows=b.선수.slice(-2);
      return [b.구단[1].slice(1,3),rows.map(r=>['이름','구단','생년월일','연봉','프로의식','구종 1'].map(k=>r[h.indexOf(k)])),b.기록.at(-1)[b.기록[0].indexOf('이닝')]];
    });
    assert.deepEqual(applied,[['별빛 구단','구단'],[['봄여울','별빛 구단','2001-04-10','120','',''],['서바다','별빛 구단','2000-03-10','','','']],'135.2']);
    await fit('editor');
    await click('rseUndo');
    assert.equal(await page.evaluate(()=>window.__before===JSON.stringify(UI.rse.sheets)),true);
    console.log('PASS prompt, no implicit disclosure, mixed chat tables, team rename and complete undo');
    const open=async task=>{
      await click('rseAi');
      await option('task',task);
    };
    const apply=async()=>{
      await click('rsePlanApply');
      await wait(()=>!UI.rse?.tool);
    };
    await open('league');
    assert.equal(await q('[data-rsa-field=query]').inputValue(),'');
    const clubs=await page.evaluate(()=>UI.rse.sheets.구단.slice(1).map(r=>r[3]));
    const names=['달마루','별물결','빛바다','푸른섬','하늘숲','초록별','맑은강','은바람','해여울','새언덕'];
    const league=[['구단','약칭','연고지','구장명','시즌','정규시즌 순위','승','무','패','최종 결과'],...clubs.map((city,i)=>[
      city+' '+names[i],names[i],city,names[i]+'구장',2026,i+1,90-i*4,0,54+i*4,i===2?'우승':i===0?'준우승':''
    ])];
    const csv=rows=>'\uFEFF'+rows.map(r=>r.join(',')).join('\r\n');
    assert.ok((await contents()).includes('최종 결과')&&!(await contents()).includes('생년월일'));
    await file('구단.csv',csv(league));
    const links=page.locator('[data-rsx-team]');
    assert.equal(await links.count(),10);
    assert.equal(await links.nth(0).inputValue(),'','two clubs in same city need confirmation');
    assert.equal(await links.nth(1).inputValue(),'');
    assert.equal(await links.nth(2).inputValue(),await page.evaluate(()=>UI.rse.sheets.구단[3][1]));
    await links.nth(0).selectOption({index:1});await links.nth(1).selectOption({index:2});
    await fit('clubs');
    assert.deepEqual((await plan())[0],[]);
    await fit('standings');
    await apply();
    const changed=await page.evaluate(()=>{
      const b=UI.rse.sheets, set=rsSettings(b);
      return [set.kv.get(RS_KEYS.champ),set.kv.get(RS_KEYS.runner),b.구단[1][1],b.선수.length,b.구단[3][10]];
    });
    assert.deepEqual(changed,['인천 빛바다','서울 달마루','서울 달마루',751,'3']);
    await click('rseUndo'); assert.ok(await page.evaluate(()=>window.__before===JSON.stringify(UI.rse.sheets)));
    await open('league');
    await file('구단.csv',csv(league));await links.nth(0).selectOption({index:1});await links.nth(1).selectOption({index:2});
    assert.deepEqual((await plan())[0],[]);await apply();
    console.log('PASS club links, manual ambiguous cities, regular and postseason results, club undo');
    if(process.env.ROSTER_STRESS){
      // A whole league in exactly the format printed by the actual prompt.
      // Each player has a career row and a season with counts exported as floats.
      const prior=await page.evaluate(()=>JSON.stringify(UI.rse.sheets));
      await open('replace');
      const header=(await contents()).split('\n').find(t=>t.startsWith('이름,구단')).split(',');
      const full=[header], syllables='새빛솔별온림예빈들민';
      const fielders=['C','SS','CF','LF','RF','3B','2B','1B','DH'];
      for(let i=0;i<10;i++)for(let j=0;j<75;j++){
        const pit=j<38, player=syllables[i]+syllables[Math.floor(j/10)]+syllables[j%10];
        const who={이름:player,구단:league[i+1][0],생년월일:'2003-10-'+String(j%27+1).padStart(2,'0')+' 00:00:00',
          포지션:pit?(j<9?'SP':'RP'):fielders[j%9],투타:'우투좌타',등록:j>=68?'육성':'정식',병역:j===67?'상무':'군필',
          '전역 연도':j===67?'2027.0':'',리그:'1군','연봉(백만원)':'75.0'};
        for(const career of [false,true]){
          const n=career?5:1;
          const row={...who,구분:career?'통산':'2026.0',경기:20*n+'.0',삼진:10*n,볼넷:6*n,
            ...(pit?{이닝:career?'300.2':'60.1',승:8*n,패:5*n,실점:20*n,자책점:18*n}:{타석:80*n,타수:69*n,안타:20*n,홈런:2*n})};
          full.push(header.map(k=>row[k]??''));
        }
      }
      await file('전체.tsv',full.map(row=>row.join('\t')).join('\r\n'));
      assert.deepEqual(await plan(),[[],750,0,1500,750]);
      assert.equal(await page.locator('[data-rsx-person]').count(),750);
      assert.equal(await page.locator('.rsa-squads p').count(),10);
      await fit('league');
      await apply();
      assert.deepEqual(await page.evaluate(()=>{
        const b=UI.rse.sheets;
        return [b.선수.length,b.기록.length,...['career','last','careerAll','lastAll'].map(missing=>rsAiTargets(b,{task:'records',missing}).length)];
      }),[751,1501,0,0,750,750]);
      await click('rseUndo');
      assert.equal(await page.evaluate(old=>old===JSON.stringify(UI.rse.sheets),prior),true);
      console.log('PASS 10 mapped teams, 750 players and 1,500 stat lines, all visible and undoable');
    }
    const club='인천 빛바다';
    const labels=Array.from({length:50},(_,i)=>'여'+'가나도라미'[Math.floor(i/10)]+'별솔강물빛단해산새온'[i%10]);
    const people=[['이름','구단','생년월일','포지션','투타','등록','병역','전역 연도','연봉(백만원)','구분','경기','이닝','삼진','자책점'],
      ...labels.map((name,i)=>[name,'빛바다','2000-10-'+String(1+i%27).padStart(2,'0'),i<24?i<7?'SP':'RP':['C','SS','1B','2B','3B','CF','RF','LF','DH'][i%9],'우투우타',i===49?'육성':'정식',i===48?'상무':'',i===48?2027:'',80,...(i===0?[2026,24,'135.2',125,46]:['','','','',''])])];
    await open('replace');
    await file('선수단.csv',csv(people));
    assert.equal(await links.nth(0).inputValue(),club);
    assert.deepEqual(await plan(),[[],50,0,1,before.first]);
    const details=await q('.rsa-squads').innerText();
    assert.ok(details.includes('75명 → 50명')&&details.includes('투수 24 · 타자 26 · 육성 1 · 복무 1'));
    await apply();
    await open('records');
    await option('scope',club); await option('missing','career');
    assert.ok(!(await contents()).includes(labels[0]),'no prefilled identities by default');
    await q('[data-rsa-opt="include"]').check();
    const firstChunk=await contents();
    assert.ok(firstChunk.includes(labels[0])&&!firstChunk.includes(labels[20])&&!firstChunk.includes('80\t'));
    await option('chunk','1');
    const secondChunk=await contents();
    assert.ok(!secondChunk.includes(labels[0])&&secondChunk.includes(labels[20])&&!secondChunk.includes(labels[40]));
    await option('chunk','0');await fit('targets');
    const stats=[['이름','구단','생년월일','구분','경기','이닝','삼진','자책점','연봉','프로의식','구종 1'],[labels[0],club,people[1][2],'통산',124,'710.1',620,237,1000,99,'포크']];
    await file('오류.csv',csv([stats[0],[...stats[1].slice(0,3),2026,...stats[1].slice(4)]]));
    assert.ok((await plan())[0].some(m=>m.includes('기록 범위')));
    assert.ok(await act('rsePlanApply').isDisabled());
    await fit('repair');
    // A clipboard can be denied. Offer an ordinary selectable correction message.
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined}));
    await click('rsCopyText');
    assert.ok((await contents()).includes('기록 범위')&&await q('[data-rsa-copy]').isVisible());
    await page.evaluate(()=>delete navigator.clipboard);
    await click('rseAiRetry');
    const xlsx=await page.evaluate(async rows=>Array.from((await exlLoad()).write({'선수':[['이름'],['무시']],'기록':rows})),stats);
    await file('검토.xlsx',xlsx);
    assert.equal(await q('[data-rsx-sheet]').inputValue(),'기록');
    assert.deepEqual(await plan(),[[],0,1,1,0]);
    assert.equal(await page.evaluate(()=>UI.rse.tool.plan.missing.length),19);
    assert.ok((await contents()).includes(labels[1])&&!(await contents()).includes(labels[0]),'only missing players in the follow-up');
    await fit('partial'); await apply();
    await click('rseTable');await click('rseAi');
    assert.equal(await q('[data-rsa-opt="include"]').isChecked(),false);
    assert.ok(!(await contents()).includes(labels[1]),'even a repeated request needs opt-in');
    await option('missing','careerAll');
    await q('[data-rsa-opt="include"]').check();
    assert.ok((await contents()).includes('1군 통산만')&&(await contents()).includes(labels[0]),'review a total even if one already exists');
    await option('missing','last');
    assert.ok(!(await contents()).includes(labels[0]),'skip the existing season');
    await option('missing','lastAll');
    assert.ok((await contents()).includes('2026년 1군 기록만')&&(await contents()).includes(labels[0]),'review the previous season');
    await click('rseToolBack');
    assert.deepEqual(await page.evaluate(()=>{
      const b=UI.rse.sheets, h=b.선수[0], r=b.선수.at(-50);
      return [r[h.indexOf('연봉')],r[h.indexOf('프로의식')],r[h.indexOf('구종 1')],b.기록.at(-1)[3],rsAiTargets(b,{task:'records',scope:'인천 빛바다',missing:'career'}).length];
    }),['80','','','통산',49]);
    console.log('PASS 50-player replacement, group of 20, correction, Excel import, scope and ignored edits');
    await click('rseSavePreview');await wait(()=>UI.rs?.preview||UI.rse?.bad);
    assert.deepEqual(await page.evaluate(()=>[UI.rs.preview.errors,UI.rs.preview.champ,UI.rs.preview.runner]),[[],club,'서울 달마루']);
    await q('.rsa-share summary').click();
    const instruction=await contents();
    assert.ok(['.fopatch','파일 추가','구단 고르기','래더','프런트컵'].every(k=>instruction.includes(k))&&!instruction.includes(labels[0]));
    await fit('share');
    const pack=await download(()=>click('rsShare'));
    assert.ok(pack.name.endsWith('.fopatch')&&pack.buffer.length>1000);
    // The shortcut must work on the selected workbook, default to records
    // and create a distinct draft, even for the author's original.
    const originalId=await page.evaluate(()=>UI.rs.sel);
    await page.evaluate(async()=>{window.__originalRoster=(await rsLibGet(UI.rs.sel)).bytes;});
    await q('[data-rse-assist]').click();
    await wait(()=>UI.rse?.tool?.ai);
    assert.deepEqual(await page.evaluate(()=>[UI.rse.libId,UI.rse.fresh,UI.rse.tool.ai.task,UI.rse.tool.ai.include,
      UI.rse.sheets.선수.length,rsSettings(UI.rse.sheets).kv.get(RS_KEYS.champ)]),[null,false,'records',false,726,club]);
    assert.ok(!(await contents()).includes(labels[0]));
    await click('rseToolBack');await click('rseSave');
    await wait(()=>!UI.rse.saving&&!!UI.rse.libId);
    const copy=await page.evaluate(async id=>{
      const a=await rsLibGet(id),b=await rsLibGet(UI.rse.libId);
      return [a.id!==b.id,b.title.endsWith(' (사본)'),a.bytes.length===window.__originalRoster.length&&a.bytes.every((v,i)=>v===window.__originalRoster[i])];
    },originalId);
    assert.deepEqual(copy,[true,true,true]);
    await click('rseBack');
    await wait(()=>UI.sstep==='roster'&&!UI.rse);
    assert.equal(await page.evaluate(()=>UI.rs.sel),originalId);
    console.log('PASS selected roster opens a records-only copy and saves without changing the original file');
    // Verify the file as a recipient with no creator data in the local library.
    await page.evaluate(async()=>{ for(const r of await rsLibAll())await rsLibDel(r.id); });
    await loadTitle(true);
    await page.evaluate(()=>{DEMO.on=false; A.tsGo('mode');});
    await click('rsOpen');await wait(()=>RS_WORLDS[RS_Y0]?.j&&UI.rs?.lib?.length===0);
    await q('[data-rs-file]').setInputFiles(pack);
    await wait(()=>UI.rs?.preview?.patch||UI.rs?.bad);
    assert.deepEqual(await page.evaluate(()=>UI.rs.preview.errors),[]);
    await click('rsGo');await wait(()=>UI.sstep==='team');await fit('pick');
    await page.evaluate(()=>A.startGo(2));await wait(()=>!UI.title&&G?.players);
    const start=await page.evaluate(name=>{
      const p=rsListed().find(o=>o.name===name&&o.team===2), h=G.history.find(o=>o.y===2026);
      return [G.user,tfull(2),G.rosterSet.champ,h?.champ,h?.runner,h?.order[0]?.tid,h?.order[2]?.w,p?.name,rsListed().filter(o=>o.team===2).length,
        p?.hist?.filter(r=>r.lvl==='1군'&&r.src==='import').map(r=>r.g),rsWasPatch(G)];
    },labels[0]);
    console.log('Recipient',start);
    assert.deepEqual(start.slice(0,9),[2,club,2,2,0,0,82,labels[0],50]);
    assert.equal(start[9].reduce((n,g)=>n+g,0),124);assert.equal(start[10],true);
    console.log('PASS recipient reopens .fopatch, starts selected club, career totals and title remain intact');
    if(!process.env.ROSTER_OFFLINE){
      const id='r112234567890', code='FO-'+id;
      const item={id,author:'연습 제작자',season:2027,clubs:10,players:725,photos:0,downloads:0,created:Date.now(),bytes:pack.buffer.length,tag:'fiction',title:'전달용 예시'};
      const seen=[];
      await page.route('**/api/v1/rosters/**',async route=>{
        const req=route.request(), target=new URL(req.url()).pathname;
        seen.push(req.method()+' '+target);
        if(req.method()!=='GET')return route.abort();
        if(target==='/api/v1/rosters/'+id)return route.fulfill({json:{item}});
        if(target==='/api/v1/rosters/'+id+'/file')return route.fulfill({contentType:'application/zip',body:pack.buffer});
        return route.fulfill({status:404,json:{ok:false}});
      });
      await page.goto(server.url+'?via=cafe#roster='+code);
      const notices=page.locator('.tpn-w .tpn-ok, #app .pn-w [data-a=patchOk]');
      if(await notices.first().isVisible())await notices.first().click();
      const entry=page.locator('[data-a=hubOpenLink]:visible').first();
      await entry.waitFor();
      assert.deepEqual(seen,[],'no hub request on a visit');
      await fit('invite');
      await entry.click();
      await wait(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
      if(await notices.first().isVisible())await notices.first().click();
      await wait(()=>UI.sstep==='roster'&&UI.hub?.items?.length===1&&!UI.hub.busy);
      assert.deepEqual(await page.evaluate(()=>[UI.rs.tab,UI.hub.q,UI.hub.items[0].id]),['hub',code,id]);
      assert.ok(!seen.some(v=>v.endsWith('/file')),'a listing is not a download');
      await fit('linked');
      await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{window.__clip=v;}}}));
      await click('hubLink',id);await wait(()=>window.__clip);
      assert.equal(await page.evaluate(()=>window.__clip),server.url+'#roster='+code);
      await click('hubGet',id);
      await wait(()=>UI.rs?.preview?.patch||UI.rs?.bad);
      assert.deepEqual(await page.evaluate(()=>[UI.rs.preview.errors,UI.rs.preview.champ]),[[],club]);
      assert.deepEqual(seen.filter(v=>v.endsWith('/file')),['GET /api/v1/rosters/'+id+'/file']);
      await click('rsTab','hub');
      await q('[data-hub-q]').fill('FO-r123456712345');await q('[data-hub-q]').press('Enter');
      await wait(()=>UI.hub.bad&&!UI.hub.busy);
      assert.ok((await q('.hub-msg').innerText()).includes('공개된 로스터가 없습니다'));
      assert.equal(await page.locator('.hub-it').count(),0);
      assert.equal(seen.filter(v=>v.endsWith('/file')).length,1);
      console.log('PASS invite link on first visit, no download before click, no private query and no hidden item');
    }
    assert.deepEqual(posts,[]); assert.deepEqual(errors,[]);
  }catch(err){
    console.error('browser status',await page.evaluate(()=>[UI.sstep,UI.rse?.msg,UI.rse?.tool?.error,UI.rs?.msg,UI.rs?.shareMsg,UI.edr?.msg,UI.edr?.localRoster?.msg]).catch(()=>null),errors);
    if(shots)await page.screenshot({path:path.join(shots,'failure.png')}).catch(()=>{});
    throw err;
  }finally{ await browser.close(); await server.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
