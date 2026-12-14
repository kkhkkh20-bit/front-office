/* Compile the two SHOT_DIR runs to a self-contained, local review. All the
   frames are real game renders. The gallery and PNGs stay outside commits. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const src=process.env.SHOT_DIR||process.argv[2],out=process.argv[3]||path.join(__dirname,'../docs/claude/ui-review-1213');
if(!src)throw new Error('Set SHOT_DIR as for check-ui-skins-1213.cjs and check-ui-background-1213.cjs.');
const skins=['base','charcoal','classic','burgundy','gold'];
const labels=['블루','차콜','클래식','버건디','골드'];
const bg=[['park','야구장 · 블루'],['gate','경기 전 · 차콜'],['dugout','더그아웃 · 클래식'],['office','단장실 · 버건디'],['glove','글러브 · 골드']];
const tabs=[['roster-list','선수 명단'],['player-bat','선수 정보'],['staff-coachCard','코치 정보'],['trade-market','트레이드'],['gp-def','경기 운영'],['settings','설정'],['bg','사진 배경']];
const read=(key,w)=>'data:image/png;base64,'+fs.readFileSync(path.join(src,key+'-'+w+'.png')).toString('base64');
const shots=tabs.map(([key])=>[390,1366].map(w=>skins.map((id,i)=>read(key+'-'+(key==='bg'?bg[i][0]:id),w))));
const originals=bg.map(([key])=>'data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,'../assets/backgrounds',key+'.webp')).toString('base64'));
const title='프런트야구 · 스킨과 배경';
const html=`<!doctype html><html lang="ko">
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
*{box-sizing:border-box}
:root{color-scheme:dark}
body,h1,p{margin:0}body{background:#0b111a;color:#edf4fb;font:14px/1.52 "Noto Sans CJK KR",system-ui,sans-serif;word-break:keep-all}
header{background:#151f2c;border-bottom:1px solid #324154}
.wrap{margin:auto;padding:12px 18px;max-width:2070px}
h1{font-size:20px;letter-spacing:-.04em}h1 span{color:#92b7da;font-weight:600;margin-right:12px}
.row,nav,.controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.row{justify-content:space-between;gap:12px}nav{margin-top:8px;gap:2px}
.toggle{display:flex;gap:2px;align-items:center;background:#0d1622;padding:3px;border-radius:5px;flex-wrap:wrap}
button{cursor:pointer;border:none;background:none;padding:6px 10px;border-radius:3px;font:inherit;line-height:1.4;color:#b7c8d9}
button[aria-pressed=true]{color:#fff;background:#30557d;font-weight:bold}
button:focus-visible{outline:2px solid #a0d9ff;outline-offset:2px}
button:hover{color:#fff;background:#233955}
p{color:#b0c1d4;margin-top:10px;font-size:13px}
#grid{display:grid;gap:14px;grid-template-columns:repeat(5,minmax(0,390px));justify-content:center}
#grid.solo{grid-template-columns:minmax(0,390px)}#grid.wide{grid-template-columns:minmax(0,1366px)}
#grid.photos{grid-template-columns:repeat(2,minmax(0,1fr))}
#grid.original{grid-template-columns:minmax(0,1672px)}
#grid button{display:block;padding:0;font-size:15px;font-weight:600;color:white;text-align:left;background:none}
#grid img{width:100%;display:block;outline:1px solid #374553;border-radius:3px}
#grid span{display:flex;align-items:center;margin:0 0 7px;gap:8px}
#grid span::before{content:"";display:block;width:9px;height:9px;border-radius:2px;background:var(--sw)}
#grid button:hover img{outline-color:#91afcd}
[hidden]{display:none!important}
@media(max-width:800px){.wrap{padding:10px 12px}h1{font-size:17px}button{font-size:13px;padding:6px 9px}.controls{gap:6px}.toggle{gap:0}.row{gap:8px}p{font-size:12px}}
@media(max-width:360px){button{padding:6px 7px}}
</style>
<header><div class="wrap">
<div class="row"><h1><span>프런트야구</span><b>스킨과 배경</b></h1>
<div class="controls">
<div class="toggle" role="group" aria-label="사진 보기" id="photoMode" hidden><button>적용 모습</button><button>사진 원본</button></div>
<div class="toggle" role="group" aria-label="화면 크기" id="device"><button>모바일</button><button>PC</button></div>
<div class="toggle" role="group" aria-label="스킨" id="choose"><button id="all">모아 보기</button>${labels.map(v=>'<button>'+v+'</button>').join('')}</div>
</div></div>
<nav aria-label="메뉴">${tabs.map(t=>'<button>'+t[1]+'</button>').join('')}</nav>
</div></header>
<main class="wrap"><div id="grid"></div>
<p id="hint"></p></main>
<script>
const photosFull=${JSON.stringify(originals)},shots=${JSON.stringify(shots)},labels=${JSON.stringify(labels)},bg=${JSON.stringify(bg)},tabs=${JSON.stringify(tabs)};
const $=s=>document.querySelector(s),each=s=>Array.from(document.querySelectorAll(s));
const small=matchMedia('(max-width:1099px)');
let tab=0,wide=0,skin=0,all=true,original=false;
const select=(sel,i)=>each(sel+' button').forEach((el,n)=>el.setAttribute('aria-pressed',String(n===i)));
const sw=['#5d9cf9','#909eac','#4cb57a','#e75c47','#e1b65e'];
for(let i=0;i<labels.length;i++){
 const el=document.createElement('button');
 el.style.setProperty('--sw',sw[i]);el.append(document.createElement('span'),new Image());
 el.onclick=()=>{
   if(original){
     if(small.matches)original=false;
     else{skin=i;all=!all;}
   }else if(!wide&&!small.matches){if(all)skin=i;all=!all;}
   else if(wide){wide=0;all=false;}else wide=1;
   draw();
 };
 $('#grid').appendChild(el);
}
function draw(){
 const photos=tabs[tab][0]==='bg';
 if(!photos)original=false;
 const multi=all&&!small.matches&&(original||!wide);
 $('#all').hidden=small.matches||(!original&&!!wide);
 $('#photoMode').hidden=!photos;$('#device').hidden=original;select('#photoMode',+original);
 $('#choose').setAttribute('aria-label',photos?'사진 배경':'스킨');
 each('#choose button').slice(1).forEach((el,i)=>el.textContent=photos?bg[i][1].split(' · ')[0]:labels[i]);
 select('#device',wide);select('#choose',multi?0:skin+1);select('nav',tab);
 $('#grid').className=original?(multi?'photos':'original'):wide?'wide':multi?'':'solo';
 each('#grid button').forEach((el,i)=>{
   el.hidden=!multi&&skin!==i;
   if(el.hidden)return;
   const a=original?bg[i][1].split(' · ')[0]:photos?bg[i][1]:labels[i];
   el.querySelector('span').textContent=a;
   const img=el.querySelector('img');
   img.alt=original?a+' 원본':tabs[tab][1]+' · '+a+' · '+(wide?'PC':'모바일');
   img.src=original?photosFull[i]:shots[tab][wide][i];
 });
 $('#hint').textContent=original?'게임에 포함된 기본 사진입니다. 화면 배경 설정에서 사진 밝기와 흐림 정도를 바꿀 수 있습니다.':photos?'같은 명단에 기본 사진 다섯 장을 적용했습니다. 게임에서는 스킨과 배경을 따로 선택하고 내 사진의 밝기와 흐림도 조절할 수 있습니다.':'모든 스킨에서 능력치 색과 배치는 같습니다. 게임 설정의 표시 메뉴에서 스킨을 고를 수 있습니다.';
}
each('nav button').forEach((b,i)=>b.onclick=()=>{tab=i;draw()});
each('#photoMode button').forEach((b,i)=>b.onclick=()=>{original=!!i;draw()});
each('#device button').forEach((b,i)=>b.onclick=()=>{wide=i;draw()});
each('#choose button').forEach((b,i)=>b.onclick=()=>{all=!i;if(i)skin=i-1;draw()});
small.addEventListener('change',draw);draw();
</script></html>`;
fs.mkdirSync(out,{recursive:true});
const file=path.resolve(out,'skins.html');fs.writeFileSync(file,html);
(async()=>{
  const server=await startHtmlServer(file);
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    const p=await browser.newPage({viewport:{width:2042,height:940}}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(6000);
    await p.goto(server.url);
    const inspect=()=>p.evaluate(async()=>{
      const images=[...document.querySelectorAll('#grid button:not([hidden]) img')];
      await Promise.all(images.map(img=>img.decode()));
      return {widths:images.map(img=>img.naturalWidth),overflow:document.documentElement.scrollWidth-innerWidth};
    });
    const click=(sel,n)=>p.locator(sel+' button').nth(n).click();
    for(const [n,key] of [[0,'skins'],[6,'backgrounds']]){
      await click('nav',n);
      assert.deepEqual(await inspect(),{widths:Array(5).fill(390),overflow:0});
      await p.evaluate(t=>{document.querySelector('h1 b').textContent=t;document.querySelector('.controls').style.display='none';},n===0?'선수 명단 · 스킨 5종':'선수 명단 · 사진 배경 5종');
      await p.locator('nav').evaluate(el=>el.style.display='none');
      await p.screenshot({path:path.resolve(out,key+'.png'),fullPage:true});
      await p.reload();
    }
    let tested=0;
    for(const width of [1440,390,320]){
      await p.setViewportSize({width,height:960});
      for(let v=0;v<tabs.length;v++){
        await click('nav',v);
        await click('#device',v%2);
        if(!((width>=1100)&&v%2===0))await click('#choose',v%5+1);else await click('#choose',0);
        const a=await inspect();
        assert.equal(a.overflow,0);
        assert.deepEqual(a.widths,Array(width>=1100&&v%2===0?5:1).fill(v%2?1366:390));
        tested++;
        if(tabs[v][0]==='bg'){
          await click('#photoMode',1);
          const full=await inspect();
          assert.equal(full.overflow,0);assert.equal(full.widths.length,width>=1100?5:1);
          assert(full.widths.every(n=>n>=1600));
          await click('#choose',4);
          assert.equal((await inspect()).widths.length,1);
          await click('#photoMode',0);
          assert.deepEqual(await inspect(),{widths:[390],overflow:0});
          tested+=3;
        }
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',shots.length*10,'screenshots,',originals.length,'originals,',tested,'offline switches');
  }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
