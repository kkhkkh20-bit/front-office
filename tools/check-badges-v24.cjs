/* Regression: late mark loading, all school portrait families, promotion and club transfer. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{startSiteServer}=require('./lib/site-server.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'artifacts/logos-v24');fs.mkdirSync(out,{recursive:true});
const checks=[];function check(s,v){assert.ok(v,s);checks.push(s);console.log('PASS '+s);}
(async()=>{let browser,server;try{
 server=await startSiteServer(root);browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',args:['--no-sandbox','--disable-gpu']});
 const page=await browser.newPage({viewport:{width:1366,height:768}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://**/*',r=>r.abort());
 await page.goto(server.url,{timeout:120000});await page.waitForFunction(()=>typeof schoolCapCrest==='function',null,{timeout:120000});
 await page.evaluate(()=>{DEMO.on=false;withRng(120224,()=>{buildWorld({lite:true});UI.world=G;UI.worldJ=true;G=null;UI.smode='take';A.startGo('0');hireMgr(G.mmarket[0].id,3);ovsWorldStart();wpsMigrate();ovlInit();ovlNewYear();});G.tut={done:true,step:99};G.medSet=true;UI.title=false;A.go('roster:list');});
 check('98 overseas clubs and 83 schools have distinct source images',await page.evaluate(()=>Object.keys(BADGE_OV).length===98&&Object.keys(BADGE_SCH).length===83&&new Set(Object.values(BADGE_OV).map(b=>b.l)).size===98&&new Set(Object.values(BADGE_SCH).map(b=>b.l)).size===83));
 check('unknown affiliations use empty badge and no palette fallback',await page.evaluate(()=>ovBadge('bad',0)===''&&ovColors('bad',0)===null&&schBadge('unknown')===''));
 check('all badge exports decode as 64/128px WebP with valid palettes',await page.evaluate(async()=>{const badges=[...Object.values(BADGE_OV),...Object.values(BADGE_SCH)];if(!badges.every(b=>b.col.length===3&&b.col.every(c=>/^#[0-9a-f]{6}$/i.test(c))))return false;return (await Promise.all(badges.flatMap(b=>[['s',64],['l',128]].map(async([key,size])=>{if(!b[key].startsWith('data:image/webp;base64,'))return false;const i=new Image();i.src=b[key];await i.decode();return i.naturalWidth===size&&i.naturalHeight===size;})))).every(Boolean);}));
 check('10 expansion kits and 160 new/legacy nickname variants decode at 64/128/256px',await page.evaluate(async()=>{
  if(Object.keys(BADGE_EXP).length!==10||Object.keys(BADGE_EXP_NICK).length!==8)return false;
  const legacy=['다이노스','위즈','히어로즈','레인저스','썬더스','팰컨스','마린스','블루윙스','스타즈','유니콘스'];
  const nicknames=[...EXP_NICK,...legacy];
  for(let i=0;i<EXP_KIT.length;i++){
   const tid=TEAM_DEF.length+i;
   const list=i<2?[BADGE_EXP[tid]]:nicknames.map(nick=>expBadge(tid,nick));
   if(i>=2){
    if(Object.keys(BADGE_EXP_NICK[tid]).length!==nicknames.length)return false;
    if(list.some((item,index)=>!item||item.n!==nicknames[index]||item!==BADGE_EXP_NICK[tid][nicknames[index]]))return false;
    if(expBadge(tid,EXP_NICK_FALLBACK)!==expBadge(tid,'오비츠')||expBadge(tid,'뉴스타즈')!==expBadge(tid,'스타즈'))return false;
    if(new Set(list.slice(0,EXP_NICK.length).map(item=>item.s)).size!==EXP_NICK.length)return false;
   }
   if(list.some(item=>item.k!==EXP_KIT[i].key||item.m!==40))return false;
   for(const item of list)for(const [key,size] of [['s',64],['l',128],['c',256]]){
    if(!item[key].startsWith('data:image/webp;base64,'))return false;
    const im=new Image();im.src=item[key];await im.decode();
    if(im.naturalWidth!==size||im.naturalHeight!==size)return false;
   }
  }
  return true;
 }));
 await page.evaluate(()=>{window._originalTeams=G.teams;G.teams=[...G.teams,{id:10,name:'확장11',hue:155},{id:11,name:'확장12',hue:265}];window._capFixture={id:'logo-test',school:'덕수고',amDep:true,prospect:true};G.schoolFaces={...(G.schoolFaces||{}),'logo-test':0};window._capSlots=[0,6,66,165,365];for(const c of _capSlots)for(let t=0;t<12;t++){const a={s:'hsPortrait',c,t,v:JSON.stringify([tpal(G.teams[t])[0],tpal(G.teams[t])[3],true,'cap24'])};faceCut(a);}});
 await page.waitForFunction(()=>_capSlots.every(c=>Array.from({length:12},(_,t)=>{const a={s:'hsPortrait',c,t,v:JSON.stringify([tpal(G.teams[t])[0],tpal(G.teams[t])[3],true,'cap24'])},u=faceCut(a);return u&&u!==F6WAIT;}).every(Boolean)),null,{timeout:90000});
 const pixels=await page.evaluate(()=>{
  const report=[];for(const c of _capSlots){const n=c-SCHOOL_ADULT_PHOTOS.length,generated=c<6||c>=66,im=F6IMG['school-photo:'+c],cs=generated?256:128;
   const a={s:'hsPortrait',c,t:10,v:JSON.stringify([tpal(G.teams[10])[0],tpal(G.teams[10])[3],true,'cap24'])},photo={school:a,n,generated},blank=paintSchoolPortrait(im,cs,photo),withMark=paintSchoolPortrait(im,cs,{...photo,mark:schoolPortraitMark(a)}),d=blank.getContext('2d').getImageData(0,0,cs,cs).data,e=withMark.getContext('2d').getImageData(0,0,cs,cs).data;
   let cap=0,outside=0;for(let y=0;y<cs;y++)for(let x=0;x<cs;x++){const j=(y*cs+x)*4;if(d[j]!==e[j]||d[j+1]!==e[j+1]||d[j+2]!==e[j+2]){if(y<cs*.36)cap++;else outside++;}}report.push({c,cap,outside});
  }return report;
 });fs.writeFileSync(path.join(out,'cap-pixels.json'),JSON.stringify(pixels,null,2));console.log(pixels);check('all three source families receive a visible cap mark',pixels.every(x=>x.cap>8));check('mark never changes face or jersey pixels',pixels.every(x=>x.outside===0));
 check('drafting transfers and ageing retain saved face slot',await page.evaluate(()=>{const p=_capFixture;const before=schoolPortraitAddress(p).c;for(let team=0;team<12;team++){p.team=team;p.prospect=false;p.age=25+team;if(schoolPortraitAddress(p).c!==before)return false;}return true;}));
 const gallery=await page.evaluate(()=>Array.from({length:12},(_,t)=>({name:t<10?tshort(t):G.teams[t].name,src:faceCut({s:'hsPortrait',c:0,t,v:JSON.stringify([tpal(G.teams[t])[0],tpal(G.teams[t])[3],true,'cap24'])})})));
 const contact=await browser.newPage({viewport:{width:1200,height:620}});await contact.setContent('<style>body{font:16px sans-serif;background:#ece9e0}main{display:grid;grid-template-columns:repeat(6,1fr);gap:14px}article{background:white;text-align:center;padding:12px}img{width:150px;height:150px}</style><h2>동일 선수 · 국내 12구단 모자 비교</h2><main>'+gallery.map(x=>`<article><img src="${x.src}"><p>${x.name}</p></article>`).join('')+'</main>');await contact.screenshot({path:path.join(out,'drafted-caps-12.png')});await contact.close();
 await page.evaluate(()=>{G.teams=_originalTeams;});
 check('overseas club changes preserve portrait family and slot',await page.evaluate(()=>{const a={s:'f17',c:200},first=ovPortraitKitAddress({lg:'MLB',c:0},a),second=ovPortraitKitAddress({lg:'NPB',c:0},a);return first.c===a.c&&second.c===a.c&&first.s===a.s&&first.t==='MLB:0'&&second.t==='NPB:0'&&ovPortraitKitAddress({lg:'NPB',c:0,ret:2030},a)===a&&ovPortraitKitAddress({lg:'bad',c:0},a)===a;}));
 await page.evaluate(()=>{window._ovCapAddresses=[200,FOREIGN_ADDED_PORTRAITS.offset].flatMap(c=>['MLB','NPB','CPBL'].map(lg=>ovPortraitKitAddress({lg,c:0},{s:'f17',c})));_ovCapAddresses.forEach(a=>faceCut(a));});
 await page.waitForFunction(()=>_ovCapAddresses.every(a=>{const u=faceCut(a);return u&&u!==F6WAIT;}),null,{timeout:90000});
 check('legacy and added overseas photographs render all three kits',await page.evaluate(()=>new Set(_ovCapAddresses.map(a=>faceCut(a))).size===6));
 check('failed school mark still renders the player photograph',await page.evaluate(()=>{const key='school-cap24:0',mark=F6IMG[key],saved={ok:mark.ok,bad:mark.bad};try{mark.ok=false;mark.bad=true;const a={s:'hsPortrait',c:0,t:0,v:JSON.stringify([tpal(G.teams[0])[0],tpal(G.teams[0])[3],true,'failed-mark-test'])},u=faceCut(a);return !!u&&u!==F6WAIT;}finally{mark.ok=saved.ok;mark.bad=saved.bad;}}));
 check('school uniforms retain their established colors',await page.evaluate(()=>{const p={..._capFixture,team:null,prospect:true,school:'충암고'},a=schoolPortraitAddress(p),v=JSON.parse(a.v);return v[0]===SCHOOL_PORTRAIT_KITS[p.school][0]&&v[1]===SCHOOL_PORTRAIT_KITS[p.school][1];}));
 check('overseas news badges match full names without changing records',await page.evaluate(()=>{const n={t:ovlNm('NPB',0)+' 영입',b:ovlNm('NPB',1)+'에서 이적'},before=JSON.stringify(n),html=ovNewsBadges(n);return (html.match(/club-identity/g)||[]).length===2&&JSON.stringify(n)===before&&ovNewsBadges({t:'도쿄'})==='';}));
 for(const width of [1366,390]){await page.setViewportSize({width,height:width===1366?768:844});for(const scene of ['overseas','club','club-roster','school','player']){
  await page.evaluate(scene=>{closeSheets();if(scene==='overseas'){A.go('overseas');}if(scene==='club')A.ovlClub('NPB:0');if(scene==='club-roster'){A.ovlClub('NPB:0');A.ovClubTab('roster');}if(scene==='school')A.amSch('덕수고');if(scene==='player'){const p=Object.values(G.players).find(p=>p.school&&p.draft);if(p)A.player(p.id);}},scene);const identity=page.locator('.club-identity:visible').first();await identity.waitFor({state:'visible',timeout:15000});check(width+' '+scene+' contains visible identity',await identity.isVisible());check(width+' '+scene+' no horizontal overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));if(width===1366)check(width+' '+scene+' no page scroll',await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+2));await page.screenshot({path:path.join(out,scene+'-'+width+'.png')});
 }}
 check('browser has no uncaught errors',errors.length===0);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,pixels,errors},null,2));
 }finally{await browser?.close();await server?.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
