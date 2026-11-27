/* Real three-game snapshot + production inbox; missing rates stay missing. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.resolve(__dirname,'..'),out=process.env.TRP_OUT||'/tmp/monthly-report-missing-data-1122';
(async()=>{fs.mkdirSync(out,{recursive:true});const server=await startHtmlServer(process.env.TRP_HTML||path.join(root,'index.html'));let browser;
const results=[],check=(ok,name,data)=>{results.push({name,ok:!!ok,data});console.log((ok?'PASS ':'FAIL ')+name+(ok?'':' '+JSON.stringify(data)));};
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
for(const width of [1366,390]){const c=await browser.newContext({viewport:{width,height:900},isMobile:width<700,hasTouch:width<700}),p=await c.newPage(),errors=[],warnings=[];
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&m.text().includes('소식 자료'))warnings.push(m.text());});
await p.route('https://**/*',r=>r.abort());await p.goto(server.url);await p.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
const setup=await p.evaluate(()=>withRng(112202,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);G.fdWait=false;G.tut={done:true,step:99};G.medSet=true;G.fOkY=G.year;G.f6off=true;G.day=G.cal.open;G.entryY=G.year;G.sea.tl=G.teams.map(()=>[]);G.sea.rec=G.teams.map(()=>({w:0,l:0,t:0}));for(const t of G.teams)setEntry(t.id);
const op=G.teams.find(t=>t.id!==G.user).id;for(let i=0;i<3;i++){const d=G.cal.open+i;G.day=d;const g=simGame(d,G.user,op);applyGame(d,G.user,op,g,false);const rec=gameRecord(d,G.user,op,g,'');G.games.unshift(rec);ulog(rec);}
G.analysts=[Object.assign(mkAnalyst(3,'opp'),{since:G.day-30})];G.res=null;G.live=null;G.castHold=null;G.mail=[];G.stops=[];G.evs=[];
const m=mail('전력분석팀',`${dobj(G.day).m}월 전력 분석 보고`,'세 경기의 실제 기록을 바탕으로 작성한 보고입니다.',{kind:'분석'});m.rep=trpSnap(m.day);window.__trpMail=m.id;window.__trpRep=JSON.stringify(m.rep);UI.title=false;UI.tab='inbox';UI.patchClosed=true;
return {games:m.rep.T.find(x=>x[0]===G.user)[3],records:G.games.length,missing:m.rep.S.filter(x=>x[1]===null&&x[2]===null).length,known:m.rep.S.filter(x=>Number.isFinite(x[1])&&Number.isFinite(x[2])).map(x=>x[0])};}));
check(setup.games===3&&setup.records===3&&setup.missing===8&&setup.known.length===2,width+' actual three games leave eight clubs unplayed',setup);
const variants=await p.evaluate(()=>{const original=JSON.parse(__trpRep),rows=[],own=original.tid;
for(const kind of ['actual','mixed','partial','missing','legacy','zero','numeric','basic','two-games','saved-transfer']){const r=JSON.parse(__trpRep);if(kind==='mixed')r.S.find(x=>x[1]===null&&x[2]===null)[1]=1.1;if(kind==='partial')r.S.forEach(x=>x[2]=null);if(kind==='missing')r.S.forEach(x=>{x[1]=null;delete x[2];});if(kind==='legacy')delete r.S;
if(kind==='zero'){r.S.forEach(x=>{x[1]=null;x[2]=null;});Object.assign(r.S.find(x=>x[0]===own),{1:0,2:0});}
if(kind==='numeric')r.S.forEach((x,i)=>{x[1]=.6+i*.01;x[2]=2+i*.1;});if(kind==='basic'){r.by=null;r.S=null;}if(kind==='two-games'){r.T.find(x=>x[0]===own)[3]=2;r.L=r.L.slice(0,2);}
const oldUser=G.user;if(kind==='saved-transfer')G.user=G.teams.find(t=>t.id!==own).id;
const m={day:G.day,rep:r},before=JSON.stringify(G),snapshot=JSON.stringify(r),source=FO_RNG;let draws=0,html='',error=null;
FO_RNG=()=>{draws++;throw Error('Report consumed gameplay RNG');};try{html=teamReport(m);teamReport(m);}catch(e){error=e.message;}finally{FO_RNG=source;}
const t=document.createElement('template');t.innerHTML=html;const all=[...t.content.querySelectorAll('.trp-c')],chart=all.find(x=>x.querySelector('h4')?.textContent.includes('팀 OPS ×'));
const points=[...(chart?.querySelectorAll('.ds-p')||[])].map(x=>+x.dataset.v),text=t.content.textContent;
const validOps=(r.S||[]).map(x=>x[1]).filter(Number.isFinite),validEra=(r.S||[]).map(x=>x[2]).filter(Number.isFinite),mine=(r.S||[]).find(x=>x[0]===own)||[];
rows.push({kind,error,draws,stateSame:JSON.stringify(G)===before,snapshotSame:JSON.stringify(r)===snapshot,points,crosshair:!!chart?.querySelector('.md'),complete:!!t.content.querySelector('.trp-src')&&!!t.content.querySelector('.trp-mt')&&text.includes('핵심 요약')&&text.includes('확인할 점'),charts:all.length,text,statText:chart?.querySelector('.trp-say')?.textContent,
numeric:(!Number.isFinite(mine[1])||chart?.textContent.includes(fmt3(mine[1])))&&(!Number.isFinite(mine[2])||chart?.textContent.includes(mine[2].toFixed(2))),averages:validOps.length&&validEra.length?chart?.textContent.includes(`리그 평균(OPS ${fmt3(avg(validOps))} · 평균자책점 ${avg(validEra).toFixed(2)})`):true});G.user=oldUser;}
return rows;});
for(const r of variants){check(!r.error&&r.draws===0&&r.stateSame&&r.snapshotSame,width+' '+r.kind+' report is pure and does not throw',{error:r.error,draws:r.draws,state:r.stateSame,snapshot:r.snapshotSame});
if(r.kind==='two-games'){check(r.text.includes('3경기 이상'),width+' two-game threshold retained');continue;}
check(r.complete&&!/NaN|Infinity|undefined|(^|[^0-9])0위/.test(r.text),width+' '+r.kind+' complete report retained',{complete:r.complete,text:r.text});
if(['actual','saved-transfer'].includes(r.kind))check(JSON.stringify(r.points)===JSON.stringify(setup.known)&&r.numeric&&r.averages&&r.crosshair,width+' '+r.kind+' chart and averages exclude unplayed clubs',r);
if(r.kind==='mixed')check(JSON.stringify(r.points)===JSON.stringify(setup.known)&&r.numeric&&r.averages&&!r.crosshair,width+' unequal axis populations do not show a conflicting shared mean',r);
if(['partial','missing','legacy'].includes(r.kind))check(!r.points.length&&r.statText?.includes('기록 없음'),width+' '+r.kind+' rates remain explicitly unavailable',r);
if(r.kind==='zero')check(r.points.length===1&&r.statText?.includes('OPS .000')&&r.statText?.includes('평균자책점 0.00'),width+' genuine zero rates remain numeric',r);
if(r.kind==='numeric')check(r.points.length===10&&r.numeric&&r.averages,width+' normal numeric formatting retained',r);
if(r.kind==='basic')check(!r.statText&&r.charts===4,width+' no-analyst basic report retained',r);}
await p.evaluate(()=>A.openMail(__trpMail));const ui=await p.evaluate(()=>({attachment:!!document.querySelector('.ibd-att'),report:!!document.querySelector('.ibd-att .trp'),charts:document.querySelectorAll('.trp .trp-c').length,tail:!!document.querySelector('.trp-src'),snapshot:JSON.stringify(G.mail.find(m=>m.id===__trpMail).rep)===__trpRep,overflow:document.documentElement.scrollWidth>innerWidth+2}));
check(ui.attachment&&ui.report&&ui.charts===5&&ui.tail&&ui.snapshot&&!ui.overflow,width+' full production attachment visible',ui);await p.screenshot({path:path.join(out,'attachment-'+width+'.png')});
if(ui.report){await p.locator('.trp-c').filter({hasText:'팀 OPS × 평균자책점'}).screenshot({path:path.join(out,'rates-'+width+'.png')});await p.locator('.trp-src').scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,'attachment-tail-'+width+'.png')});}
check(errors.length===0&&warnings.length===0,width+' no browser errors or swallowed attachment errors',{errors,warnings});await c.close();}
fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));assert.equal(results.filter(x=>!x.ok).length,0,'Monthly report regressions');console.log('Monthly report missing-data checks: '+results.length+' passed');
}finally{await browser?.close();await server.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
