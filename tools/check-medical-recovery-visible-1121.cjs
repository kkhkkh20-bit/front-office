// Source-level rendering regression: PC and phone must retain the same recovery status.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const shell=fs.readFileSync(path.join(root,'src/ui/shell/02_work_tabs.js'),'utf8');
const staff=fs.readFileSync(path.join(root,'src/ui/staff/34b_staff_fm.js'),'utf8');
const injuries=fs.readFileSync(path.join(root,'src/engine/players/45_injuries.js'),'utf8');
const treatment=fs.readFileSync(path.join(root,'src/engine/players/45c_inj_treat.js'),'utf8');
const overview=fs.readFileSync(path.join(root,'src/engine/players/45c_med_overview.js'),'utf8');
const views=fs.readFileSync(path.join(root,'src/ui/players/35d_inj_views.js'),'utf8');
const cut=(src,a,b)=>{
  const start=src.indexOf(a),end=b?src.indexOf(b,start+1):src.length;
  assert.ok(start>=0&&end>start,a);
  return src.slice(start,end);
};
const health=[
  cut(injuries,'function injFxOpen(','function injFxText('),
  cut(injuries,'function injFxText(','return out; }')+'return out; }',
  overview,
  cut(injuries,'function injRecords(','function injSetRemaining('),
  cut(treatment,'function injSquadNow(')
].join('\n');
const table=cut(views,'function injMedTable(','A.injSort=');
const common=shell.slice(shell.indexOf('function injNowList()'),shell.indexOf('function devPage()'));
const desktop=staff.slice(staff.indexOf('function medRisk('),staff.indexOf('/* PC 데이터 허브'));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const player=(id,extra={})=>({id,name:'검증선수'+id,team:1,age:27,isP:false,e1:false,inj:.1,fat:0,injOut:0,injHist:[],injFx:[],...extra});
const injured=player(2,{injOut:18,injK:'elbow'});
const recovery=player(1,{injHist:[{y:2026,d:900,days:40,bk:940,k:'elbow',tid:1}],injFx:[{n:'수술',need:50,got:10}]});
function render(players){
  const G={user:1,year:2026,day:1000,players:Object.fromEntries(players.map(p=>[p.id,structuredClone(p)])),teams:[{id:1},{id:2}],med:{prev:0,hosp:'none'},medSet:true,spend:{med:0,hosp:0},games:[{day:999,hs:3,as:2}]};
  // Presentation helpers are inert; the common recovery collector and both renderers are real source.
  const helpers={esc,playersOf:tid=>Object.values(G.players).filter(p=>p.team===tid),ownedOf:tid=>Object.values(G.players).filter(p=>p.team===tid),milServing:p=>!!p.mil?.unit,consecDays:()=>0,loadMult:()=>1,injMult:()=>1,staI:()=>1,armRatio:()=>0,seasonTotal:()=>null,injTm:(p,x)=>x.tid??p.team,injNow:p=>p.injOut>0?'팔꿈치 부상':'',injName:()=> '팔꿈치 부상',sum:L=>L.reduce((a,b)=>a+b,0),avg:L=>L.reduce((a,b)=>a+b,0)/L.length,clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),dmd:d=>'날짜'+d,posLabel:()=> '외야수',avImg:()=>'',opsPhoto:()=>'',hiI:()=>'',teamDoc:()=>({name:'의무팀장',age:45}),money:n=>String(n),effWord:()=>'',PREV:[{l:'기본',c:0,m:1}],HOSP:{none:{name:'제휴 없음',c:0,d:'',rec:0}},INJ:{elbow:{part:'팔꿈치'}}};
  Object.assign(helpers,{
    INJ_STAT:{con:'정확성'},dv:v=>v,UI:{mdTab:'inj'},actOf:()=>[],injRiskOf:p=>({p,v:.5}),injRiskTier:()=>0,
    INJR_LABEL:'부상 위험',INJR_SCOPE:'',injSquadMap:()=>'',medOvStrip:()=>'',medDeptHtml:()=>'',
    mailAllList:()=>[],injDateS:String,injRoleTxt:()=>'',ibmMini:()=>'',injChip:()=>'',injTrStatus:()=>'',
    injInfoTxt:p=>'치료 중 '+p.injOut+'일'
  });
  // old→new: medFM keeps the old markup as a fallback, but actual PC builds use
  // the injury table. Exercise both with the production recovery predicate.
  const make=live=>new Function('G','h',`const {${Object.keys(helpers).join(',')}}=h;\n${health}\n${common}\n${desktop}\n${live?table:''}
    return {injNowList,medBody,medFM,injFxText,medOverview,phoneTable:()=>injMedTable(G.user),publicList:()=>injMedTable(G.user,true,injNowList())};`)(G,helpers);
  const before=JSON.stringify(G),api=make(false),phone=api.medBody(),pc=api.medFM(),actual=make(true);
  const live=actual.medFM(),phoneTable=actual.phoneTable(),publicList=actual.publicList();
  helpers.UI.mdTab='dept';
  const returns=actual.medFM();
  assert.equal(JSON.stringify(G),before,'medical rendering changed game state or records');
  const section=pc.match(/<section class="card md-in">([\s\S]*?)<\/section>/)?.[1]||'';
  const rows=[...section.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(x=>x[1]);
  return {G,api,phone,pc,live,phoneTable,publicList,returns,section,rows,status:api.injNowList()};
}
let failures=0,passed=0;
function test(name,run){try{run();passed++;console.log('PASS '+name);}catch(e){failures++;console.error('FAIL '+name+'\n'+e.stack);}}
test('PC retains 20% practical recovery after a return 60 days ago',()=>{const r=render([recovery]);assert.ok(!r.pc.includes('최근 부상에서 복귀 <em>1명'),'fixture must be outside recent-30-day history');const row=r.rows.find(x=>x.includes('data-v="1"'));assert.ok(row,'recovering player absent from current medical table');assert.ok(row.includes(esc(r.status[0].t)),'PC must reuse the common current status and progress');assert.doesNotMatch(r.section,/지금 부상자가 없습니다/);});
test('injured player appears once with remaining days; healthy player stays out',()=>{const r=render([recovery,injured,player(3)]);for(const id of [1,2])assert.equal(r.rows.filter(x=>x.includes('data-v="'+id+'"')).length,1,'one current row per player '+id);assert.equal(r.rows.filter(x=>x.includes('data-v="3"')).length,0);assert.match(r.rows.find(x=>x.includes('data-v="2"')),/18일/);});
test('phone retains existing recovery text and 20% progress',()=>{const r=render([recovery,injured]);assert.ok(r.phone.includes(esc(r.status.find(x=>x.p.id===1).t)));assert.match(r.phone,/수술 뒤 실전 회복 중 20%/);assert.match(r.phone,/복귀까지 18일/);});
test('PC preserves current ineligibility and military qualifiers',()=>{for(const extra of [{hold:true},{susp:1001},{frehab:true},{mil:{unit:'상무'}}]){const r=render([{...recovery,...extra}]),row=r.rows.find(x=>x.includes('data-v="1"'));assert.ok(row?.includes(esc(r.status[0].t)),'current status hidden: '+JSON.stringify(extra));}});
test('completed aftereffects stay out of the current recovery rows',()=>{const r=render([{...recovery,injFx:[{n:'수술',need:50,got:50}]},player(3)]);assert.equal(r.rows.filter(x=>x.includes('data-a="player"')).length,0);assert.match(r.section,/지금 부상자가 없습니다/);});
test('foreign-team and future-join recovery stays outside our current medical list',()=>{const r=render([{...recovery,team:2},player(4,{joinY:2027,injFx:recovery.injFx})]);assert.equal(r.status.length,0);assert.equal(r.rows.filter(x=>x.includes('data-a="player"')).length,0);});
test('tabbed PC retains every current recovery and missing-episode absence, with the same progress as the phone',()=>{
  const held=player(4,{injFx:[{n:'수술',need:50,got:50,hold:1}]});
  const military=player(5,{mil:{unit:'상무'},injOut:3});
  const r=render([recovery,injured,player(3),held,military]);
  assert.match(r.live,/부상·신체도 · 4명/);
  for(const {p,t} of r.status){
    assert.equal(r.live.split('data-a="player" data-v="'+p.id+'"').length-1,1,'one PC row for '+p.id);
    assert.ok(r.live.includes(esc(t))&&r.phone.includes(esc(t)),t);
    assert.ok(!r.publicList.includes(esc(t)),'private status on a public list');
  }
  assert.doesNotMatch(r.live,/검증선수3/);
  assert.match(r.live,/실전 회복 중 20%/);
  assert.match(r.live,/한 해 성장 한도/);
});
test('the tab counts unique injured, pain-treatment and recovering players already on this team',()=>{
  const painful=id=>player(id,{pain:{id:'m'+id},injHist:[{id:'m'+id,y:2026,d:995,k:'elbow',days:10,tid:1}]});
  const r=render([recovery,painful(6),{...painful(7),injFx:recovery.injFx},{...painful(8),joinY:2027},{...painful(9),team:2}]);
  assert.match(r.live,/부상·신체도 · 3명/);
  assert.match(r.live,/검증선수6/);
  assert.match(r.live,/검증선수7/);
  assert.doesNotMatch(r.live,/검증선수[89]/);
  const pc=r.live.replace(/<div class="imt-cds">.*?(?=<div class="eyebrow">)/s,'');
  assert.equal((pc.match(/실전 회복 중 20%/g)||[]).length,2,'one progress reading per recovering player in desktop rows');
});
test('a treatment flag with a missing history still has a private status but no invented event',()=>{
  const r=render([player(12,{pain:{id:'lost'}})]);
  assert.match(r.live,/부상·신체도 · 1명/);
  assert.match(r.live,/검증선수12/);
  assert.match(r.live,/진통제 치료 중/);
  assert.match(r.phoneTable,/검증선수12/);
  assert.match(r.phoneTable,/진통제 치료 중/);
  assert.doesNotMatch(r.publicList,/진통제 치료 중/);
  assert.deepEqual(r.G.players[12].injHist,[]);
  const both=render([player(13,{pain:{id:'lost'},injFx:recovery.injFx})]);
  assert.match(both.live,/부상·신체도 · 1명/);
  assert.match(both.live,/진통제 치료 중.*실전 회복 중 20%/);
  assert.equal((both.live.match(/검증선수13/g)||[]).length,1);
  assert.match(both.phoneTable,/진통제 치료 중/);
  assert.match(both.phone,/실전 회복 중 20%/);
  assert.doesNotMatch(both.publicList,/진통제 치료 중|실전 회복 중/);
});
test('playing through pain is not a return and the later completed layoff counts once',()=>{
  const h={id:'pain',y:2026,d:980,bk:980,ret:980,days:9,k:'elbow',tid:1,tr:'pain'};
  const q=player(24,{injHist:[h],pain:{id:'pain',end:1002}});
  const pending=render([q]);
  assert.equal(pending.api.medOverview(1).back.length,0);
  assert.match(pending.returns,/30일 내 0건/);
  const legacy=render([{...q,injHist:[{...h,tr:undefined}]}]);
  assert.equal(legacy.api.medOverview(1).back.length,0);
  assert.match(legacy.returns,/30일 내 0건/);
  const follow={...h,id:'followup',tr:'doc',cont:1,from:h.id,d:984,bk:999,ret:999,days:15};
  const done=render([player(24,{injHist:[h,follow]})]);
  assert.match(done.returns,/30일 내 1건/);
  assert.match(done.returns,/날짜999/);
  assert.doesNotMatch(done.returns,/날짜980/);
  assert.deepEqual(done.api.medOverview(1).back.map(x=>x.d),[1]);
});
test('the 30-day heading counts people, and the list retains all their return records',()=>{
  const returned=(id,d)=>({id:'back'+id,y:2026,d:d-5,bk:d,days:5,k:'elbow',tid:1});
  const L=Array.from({length:10},(_,i)=>player(10+i,{injHist:[returned(i,1000-i)]}));
  L[0].injHist.unshift(returned(11,970),returned(12,969));
  const r=render(L);
  assert.match(r.returns,/최근 부상에서 복귀 <em>10명<\/em>/);
  for(const p of L)assert.ok(r.returns.includes(p.name),p.name);
  assert.equal(r.returns.split('data-a="player" data-v="10"').length-1,2,'an older return inside the 30-day window');
  assert.match(r.returns,/날짜970/);
  assert.doesNotMatch(r.returns,/날짜969/);
});
test('an unfinished 299 of 300 stays below 100 on the list, summary and player card',()=>{
  const fx={n:'수술',need:300,got:299,L:{con:2},P:{}};
  const r=render([player(50,{injFx:[fx]})]),p=r.G.players[50],before=JSON.stringify(r.G);
  for(const s of [r.phone,r.live,r.api.medOverview(1).form[0].t,r.api.injFxText(p)[0].t]){
    assert.match(s,/99%/);
    assert.doesNotMatch(s,/100%/);
  }
  assert.equal(JSON.stringify(r.G),before);
  const again=render([player(50,{injFx:[{...fx,got:300,hold:1},fx]})]);
  assert.match(again.phone,/99%/);
  assert.match(again.live,/99%/);
  const complete=render([player(50,{injFx:[{...fx,got:300}]})]);
  assert.equal(complete.status.length,0);
  assert.equal(complete.api.medOverview(1).form.length,0);
});
test('looking at a pre-ID injury does not create IDs or rewrite the current episode',()=>{
  const hist=[{k:'elbow',y:2026,d:991,days:16,tid:1}];
  const r=render([player(21,{injK:'elbow',injOut:7,injHist:hist})]);
  assert.match(r.live,/검증선수21/);
  assert.equal(r.G.players[21].injHist[0].id,undefined);
  const p=player(22,{injOut:4,injId:'old',injB:7,injHist:[{id:'old',bk:969},{id:'current',d:998}]});
  const s=render([p]);
  assert.equal(s.G.players[22].injId,'old');
  assert.equal(s.G.players[22].injB,7);
});
console.log(`${passed} passed, ${failures} failed`);if(failures)process.exitCode=1;
