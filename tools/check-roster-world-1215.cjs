/* Synthetic league. Local static files and the production browser workbook codec only. */
'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs');
const {openSiteGame}=require('./lib/open-site-game.cjs');
(async()=>{
  const server=await startSiteServer(process.env.ROSTER_SITE||path.resolve(__dirname,'../site'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
  const shot=process.env.SHOT,errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1366,height:800},acceptDownloads:true});
    page.setDefaultTimeout(180000);
    page.on('pageerror',e=>{console.error('page',e.message);errors.push(e.message);});
    page.on('dialog',d=>d.accept());
    await page.route('https://**/*',r=>r.abort());
    await page.route('**/api/**',r=>r.abort());
    await openSiteGame(page,server.url);
    await page.evaluate(()=>{DEMO.on=false;A.tsGo('mode');A.rsOpen();rsWorld(2027);});
    await page.waitForFunction(()=>!!RS_WORLDS[2027]?.j);
    const info=await page.evaluate(async()=>{
      const codec=await exlLoad(),book=rosterSetSimpleTemplate(2027);
      const w=JSON.parse(RS_WORLDS[2027].j),team=tfull(w.teams[0]);
      book.선수=[['이름','생년월일','구단','포지션','투타','겸업 진로','겸업 수비 위치','겸업 컨택','겸업 잠재력'],
        ['예하늘','2008-01-05',team,'SP','좌투좌타','이도류','1B',42.5,70]];
      book.기록=[];
      const hdr=book.구단[0];
      for(const k of ['구단주','구단주 사진'])if(!hdr.includes(k))hdr.push(k);
      book.구단[1][hdr.indexOf('구단주')]='예구름';book.구단[1][hdr.indexOf('구단주 사진')]='face.png';
      book.스태프=[['구단','보직','보직 코드','이름','사진'],['무소속','감독 후보','candidate','예여름','face.png']];
      book.해외구단=[['리그','구단 번호','구단명'],['MLB',2,'하늘 종달새'],['AAA',2,'바다 파도'],['NPB',1,'호수 백조']];
      // Implicit posting → explicit departure route. The same rights must survive optional photo removal.
      book.해외선수=[['이름','생년월일','리그','구단 번호','시작 등급','포지션','투타','이전 구단','진출 구분','현재 능력','사진'],
        ['예가람','2001-12-05','MLB',2,'AAA','SS','우투우타',team,'해외 FA',53,'face.png']];
      book.해외기록=[['이름','생년월일','시즌','등급','구단 번호','경기','타석','타수','안타'],['예가람','2001-12-05',2026,'MLB',1,20,84,78,27]];
      const c=document.createElement('canvas');c.width=c.height=64;
      const cx=c.getContext('2d');cx.fillStyle='#e56a97';cx.fillRect(0,0,64,64);
      const png=Uint8Array.from(atob(c.toDataURL().split(',')[1]),x=>x.charCodeAt(0));
      const file=new File([fflate.zipSync({'data.xlsx':codec.write(book),'photos/face.png':png})],'fiction.zip',{type:'application/zip'});
      const data=await rsReadFile(file),p=rsApplyData(data,RS_WORLDS[2027]);
      if(p.errors.length)throw Error('파일 검사 '+p.errors.slice(0,3).join());
      const snap=p=>{
        const g=JSON.parse(p.j),a=g.abroad.find(x=>x.name==='예가람'),b=Object.values(g.players).find(x=>x.name==='예하늘');
        return [p.aliasN,p.abroadN,p.abroadStats,p.twoWay,b.tw?.r?.con,a.club,a.lines[0].h,!!patchImage('p:'+a.id,g),g.previewTake[0].rsPower.ranks.length,
          !!patchImage(patchPhotoPath(g.mmarket.find(m=>m.rsCandidate).id),g),!!patchImage(patchPhotoPath('own0'),g),a.how];
      };
      const source=snap(p);
      const st=rsSt();st.preview=p;st.data=data;st.tab='lib';
      const out=[];
      for(const include of [true,false]){
        const bytes=(await hubPack({source:p,title:'가상 경력 연습',nick:'',include,cover:'none',local:true})).bytes;
        const named=Object.keys(fflate.unzipSync(bytes)).filter(n=>n.startsWith('photos/'));
        if(named.length!==(include?1:0))throw Error('사진 중복 또는 제외 '+named);
        const file=new File([bytes],'round.fopatch',{type:'application/zip'}), loaded=await rsReadFile(file);
        const result=rsApplyData(loaded,RS_WORLDS[2027]);
        if(result.errors.length)throw Error('공유 '+result.errors.slice(0,4).join());
        out.push(snap(result));
        if(include)globalThis.__rsTestFile=file;
      }
      return [source,...out];
    });
    console.log('round trip',info);
    const exp=[3,1,1,1,42.5,'하늘 종달새',27,true,5,true,true,'해외 FA'];
    assert.deepEqual(info,[exp,exp,exp.map((x,i)=>[7,9,10].includes(i)?false:x)]);
    await page.evaluate(async()=>{await rsAddFile(globalThis.__rsTestFile);});
    await page.waitForFunction(()=>!!UI.rs?.sel&&!!UI.rs?.preview);
    const capture=async label=>{
      for(const width of [1366,390,320]){
        await page.setViewportSize({width,height:824});
        const excess=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        assert.ok(excess<3,label+' '+width+' '+excess);
        const outside=await page.evaluate(()=>[...document.querySelectorAll('.rs-pick-intro p,.rs-pick-intro details,.rs-pick-intro summary,.rs-power .tw')].some(e=>e.getBoundingClientRect().right>innerWidth+1));
        assert.equal(outside,false,'comparison clipped at '+width);
        if(shot){fs.mkdirSync(shot,{recursive:true});await page.screenshot({path:path.join(shot,label+'-'+width+'.png')});}
      }
      await page.setViewportSize({width:1366,height:824});
    };
    await page.locator('[data-a="rseLib"]:not([data-rse-assist])').first().click();
    await page.waitForFunction(()=>UI.sstep==='rsedit'&&!!UI.rse?.sheets);
    await page.click('[data-a=rseTab][data-v=w]');
    await capture('clubs');
    await page.click('[data-a=rseTab][data-v=x]');
    await capture('players');
    await page.click('[data-a=rseTab][data-v=z]');
    await capture('records');
    await page.click('[data-a=rseTab][data-v=p]');
    await page.click('[data-a=rseGroup][data-v=dual]');
    await page.selectOption('[data-rse-f=pos]','TW');
    await page.waitForFunction(()=>!!document.querySelector('select[aria-label*="예하늘 겸업 진로"]'));
    await capture('two-way');
    await page.evaluate(()=>{UI.sstep='roster';UI.rse=null;A.rsGo();});
    await page.click('.rs-pick-intro details summary');
    await capture('ranks');
    await page.click('.tp-club[data-v="0"]');
    await page.click('[data-cpick=choose][data-v="0"]');
    await page.fill('#gp-name','단장');
    await page.click('[data-a=gpStart]');
    await page.waitForFunction(()=>!UI.title&&G?.players&&!document.querySelector('[data-a=gpStart]'));
    const got=await page.evaluate(()=>{
      // The two-way daily routine is enabled by the first simulated day.
      processDay();
      const a=G.abroad.find(x=>x.name==='예가람'),p=Object.values(G.players).find(x=>x.name==='예하늘');
      return [twIs(p),twOn(),p.tw.r.con,G.twIds.includes(p.id),ovlNm('NPB',0),ovClubPlayers('AAA',1,G.year).some(x=>x.id===a.id),
        ovClubPlayers('MLB',1,G.year).some(x=>x.id===a.id),ovClubPlayers('MLB',0,2026).some(x=>x.id===a.id),
        !!patchImage('p:'+a.id),!!a.cur,a.club,G.abroad.filter(x=>x.name===a.name).length];
    });
    console.log('start',got);
    assert.deepEqual(got,[true,true,42.5,true,'호수 백조',true,false,true,true,true,'하늘 종달새',1]);
    assert.deepEqual(errors,[]);
    console.log('PASS roster two-way, overseas, club labels and private photo round trip');
  }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
