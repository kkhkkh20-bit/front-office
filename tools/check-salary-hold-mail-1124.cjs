/* Actual winter close, hold mail, legacy cached status, slot reload and native inbox actions.
   Builds in memory only; does not overwrite index.html or dist. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {build}=require('./build.cjs'),{chromium}=require('playwright'),{startHtmlServer}=require('./lib/ui-server.cjs');
const root=path.resolve(__dirname,'..'),status=fs.readFileSync(path.join(root,'src/ui/media/18_mail_status.js'),'utf8');
function checkEngine(engine){
 return new Function('assert',engine+'\n'+status+String.raw`
withRng(39801,()=>{DEMO.on=false;buildWorld({lite:true});claimTeam(6);hireMgr(G.mmarket[0].id,3);G.day=KD(12,1);contractStart();G.day=dnum(G.year+1,1,1);newYear();});
G.tut={done:true,step:99};G.medSet=true;G.day=KD(1,31);
const C=G.contract,p=C.ended.map(id=>G.players[id]).find(p=>p&&p.team===G.user&&!milServing(p)&&p.sal<=200),n=p&&C.neg[p.id];assert.ok(n,'ordinary domestic salary negotiation exists');
const off=round5(Math.max(100,p.sal)),ask=round5(off*1.4);Object.assign(n,{st:'open',off,cur:off,ask});withRng(39802,()=>confirmContracts(true));
assert.ok(C.done&&p.hold,'real Jan31 close leaves a holdout after finishing the batch');
const id=p.id,m=G.mail.find(m=>m.acts.some(a=>a.a==='holdPay'&&+a.v===id));assert.ok(m,'actual holdStart mail');
const mid=m.id,fixture=JSON.stringify(G),passed=[];
const fresh=()=>{G=JSON.parse(fixture);worldReset();return {p:G.players[id],m:G.mail.find(m=>m.id===mid)};};
const live=m=>{assert.equal(mailStatus(m),null);for(const a of m.acts)assert.equal(mailButtonStatus(m,a),null);};
const ended=m=>{assert.ok(mailStatus(m));for(const a of m.acts)assert.ok(mailButtonStatus(m,a));};
const test=(name,fn)=>{const s=fresh();fn(s);passed.push(name);};
test('batch done preserves current hold actions',({m})=>{live(m);const before=JSON.stringify(G),r=FO_RNG;FO_RNG=()=>{throw Error('mail validation consumed RNG');};try{live(m);}finally{FO_RNG=r;}assert.equal(JSON.stringify(G),before,'status reads preserve save');});
test('legacy cached completion and missing context survive JSON reload',({m})=>{delete m.ctx;m.closed={label:'처리 완료',text:MAIL_CONTRACT_ENDED,expired:false};G=JSON.parse(JSON.stringify(G));worldReset();live(G.mail.find(m=>m.id===mid));delete G.contract;live(G.mail.find(m=>m.id===mid));});
test('real demand acceptance resolves both alternatives',({p,m})=>{assert.match(holdPay(id),/계약했습니다/);assert.equal(p.sal,ask);assert.ok(!p.hold);ended(m);const sal=p.sal;holdPay(id);assert.equal(p.sal,sal);});
test('real middle rejection, three-day cooldown and acceptance',({p,m})=>{const r=FO_RNG;try{FO_RNG=()=>.999999;assert.match(holdMid(id),/거절/);assert.equal(p.hold.midNo,G.day+3);live(m);FO_RNG=()=>{throw Error('cooldown consumed RNG');};assert.match(holdMid(id),/다시 제시/);G.day=p.hold.midNo;FO_RNG=()=>0;assert.match(holdMid(id),/계약했습니다/);assert.equal(p.sal,round5((off+ask)/2));assert.ok(!p.hold);ended(m);}finally{FO_RNG=r;}});
test('left club, unemployed and wrong club context stay closed',({p,m})=>{const own=G.user;p.team=G.teams.find(t=>t.id!==own).id;ended(m);assert.match(holdPay(id),/아닙니다/);p.team=own;G.unemp=true;ended(m);G.unemp=false;m.ctx.tid=(own+1)%G.teams.length;ended(m);});
test('missing player, invalid ID and no active hold stay closed',({p,m})=>{const saved=p.hold;delete p.hold;ended(m);p.hold=saved;m.acts.forEach(a=>a.v=id+':stale');ended(m);m.acts.forEach(a=>a.v=999999999);ended(m);});
test('new hold cannot revive an old mail',({p,m})=>{G.day++;holdStart(p,off,ask+10);ended(m);const current=G.mail.find(x=>x!==m&&x.acts.some(a=>a.a==='holdPay'&&+a.v===id));live(current);});
test('new winter and explicit completion stay closed',({m})=>{G.contract.y++;ended(m);G.contract.y--;m.done=true;ended(m);delete m.done;m.closed={label:'처리 완료',text:'명시적으로 처리한 소식입니다.'};ended(m);delete m.closed;G.year++;G.day=dnum(G.year,1,31);ended(m);});
test('December hold remains valid across January and bumped mail dates',({p,m})=>{G.day=dnum(G.year-1,12,31);p.hold.d=G.day;m.day=G.day;live(m);mailBump(m);G.day=KD(1,2);mailBump(m);assert.notEqual(m.day,m.day0);live(m);});
test('military refusal does not sign or permanently complete current hold',({p,m})=>{p.mil={unit:'현역',from:G.day-10,until:G.cal.open+30};const before=JSON.stringify(p.hold),sal=p.sal;assert.match(holdPay(id),/군 복무/);assert.match(holdMid(id),/군 복무/);G.day=G.cal.open-2;holdDaily(G.day);assert.equal(JSON.stringify(p.hold),before);assert.equal(p.sal,sal);live(m);});
test('real automatic agreement is midpoint at opening minus two',({p,m})=>{const r=FO_RNG;try{FO_RNG=()=>.999999;G.day=G.cal.open-3;holdDaily(G.day);assert.ok(p.hold,'day before automatic deadline is still a holdout');G.day++;holdDaily(G.day);}finally{FO_RNG=r;}assert.ok(!p.hold);assert.equal(p.sal,round5((off+ask)/2));assert.ok(G.mail.some(x=>x.subj===p.name+' 연봉 계약'&&x.body.includes('개막을 앞두고 중간 금액')));ended(m);});
test('earlier automatic acceptance uses the club offer',({p})=>{const r=FO_RNG;try{FO_RNG=()=>0;G.day=G.cal.open-10;holdDaily(G.day);}finally{FO_RNG=r;}assert.ok(!p.hold);assert.equal(p.sal,off);assert.ok(G.mail.some(x=>x.subj===p.name+' 연봉 계약'&&x.body.includes('구단 제시액을 받아들였습니다')));});
test('ordinary completed salary notices remain completed',()=>{const notice={day:G.day,subj:'연봉 계약 마감일입니다.',acts:[{a:'go',v:'transfer:contract'}],ctx:{tid:G.user,contract:G.contract.y}};assert.ok(mailStatus(notice));});
return {fixture,id,mid,off,ask,passed};
`)(assert);
}
async function checkUI(html,data){
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'salary-hold-1124-')),file=path.join(temp,'source.html');fs.writeFileSync(file,html);const server=await startHtmlServer(file);let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium'});
 for(const [width,height,mode]of [[1366,900,'pay'],[390,844,'mid']]){const context=await browser.newContext({viewport:{width,height},isMobile:width===390,hasTouch:width===390}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());await page.goto(server.url);await page.waitForFunction(()=>performance.getEntriesByName('fronttime-menu-ready').length>0);
 await page.evaluate(({fixture,mid})=>{G=JSON.parse(fixture);worldReset();uiSaveSync();DEMO.on=false;UI.title=false;const m=G.mail.find(m=>m.id===mid);delete m.ctx;m.closed={label:'처리 완료',text:MAIL_CONTRACT_ENDED,expired:false};A.go('inbox');A.mailJump(mid);},{fixture:data.fixture,mid:data.mid});
 const reload=await page.evaluate(async({id,mid})=>{if(!saveNow())throw Error('actual legacy save failed');const slot=curSlot(),committed=await sbCommitted(slot);if(!committed)throw Error('actual save was not committed');const stored=unpack(committed.body),mail=stored.mail.find(m=>m.id===mid);if(mail.closed?.text!==MAIL_CONTRACT_ENDED)throw Error('legacy cached completion missing from stored body');const before=G;if(!await A.slotLoad(slot))throw Error('actual slot reload failed');A.mailJump(mid);return {newObject:G!==before,hold:!!G.players[id].hold,live:mailStatus(G.mail.find(m=>m.id===mid))===null};},{id:data.id,mid:data.mid});assert.deepEqual(reload,{newObject:true,hold:true,live:true},'actual saved legacy mail reopens after slot load');
 const buttons=page.locator('.ibm-act button').filter({hasText:/요구액|중간 금액/});assert.equal(await buttons.count(),2);assert.equal(await buttons.locator('[disabled]').count(),0);for(const button of await buttons.all())assert.ok(await button.isEnabled(),'current hold choice enabled after batch close');
 if(process.env.SALARY_HOLD_OUT){fs.mkdirSync(process.env.SALARY_HOLD_OUT,{recursive:true});await page.screenshot({path:path.join(process.env.SALARY_HOLD_OUT,'before-choice-'+width+'.png')});}
 if(mode==='mid')await page.evaluate(()=>{window.__salaryRng=FO_RNG;FO_RNG=()=>0;});
 await page.locator('[data-a="mailAct"][data-v="'+data.mid+':'+(mode==='pay'?0:1)+'"]').click();
 if(mode==='mid')await page.evaluate(()=>{FO_RNG=window.__salaryRng;});
 const result=await page.evaluate(({id,mid})=>{const p=G.players[id],m=G.mail.find(m=>m.id===mid);return {hold:!!p.hold,sal:p.sal,closed:!!mailStatus(m),statuses:m.acts.map(a=>!!mailButtonStatus(m,a))};},{id:data.id,mid:data.mid});assert.deepEqual(result,{hold:false,sal:mode==='pay'?data.ask:(data.off+data.ask)/2,closed:true,statuses:[true,true]},'native inbox '+mode+' action completes the actual contract');assert.equal(await page.locator('.ibm-act button:disabled').filter({hasText:/요구액|중간 금액/}).count(),2,'resolved alternatives are disabled');assert.deepEqual(errors,[],'no browser errors');console.log('PASS UI '+width+': real legacy slot reload, enabled choices, native '+mode+' acceptance and resolved status');await context.close();}
 }finally{await browser?.close();await server.close();fs.rmSync(temp,{recursive:true,force:true});}
}
(async()=>{const args=process.argv.slice(2);assert.ok(args.every(a=>a==='--engine-only')&&args.length<=1,'optional --engine-only');const b=build({root,write:false}),data=checkEngine(b.engine);for(const name of data.passed)console.log('PASS '+name);if(!args.length)await checkUI(b.html,data);console.log('Salary hold mail checks passed: '+data.passed.length+' engine cases'+(!args.length?' + 2 real UI cases':''));})().catch(e=>{console.error(e);process.exitCode=1;});
