const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),assets=path.join(root,'src/ui/assets');
test('school photos spread across the full catalog without repeat assignments within a school',()=>{
 const {c,run}=fixture();
 c.rngHash=(key,id)=>[...key+id].reduce((hash,char)=>Math.imul(hash^char.charCodeAt(0),16777619),2166136261)>>>0;
 const rosterSize=1512,schools=58;
 c.rosters=Object.fromEntries(Array.from({length:schools},(_,i)=>['School '+i,{
  lvl:'hs',P:[],B:Array.from({length:Math.floor(rosterSize/schools)+(i<rosterSize%schools?1:0)},(_,j)=>({src:{id:i*100+j}}))
 }]));
 c.AREA=[{hs:Object.keys(c.rosters)}];c.amRosters=()=>c.rosters;c.tpal=()=>['#101010','#dddddd','#222222','#bb0000'];
 c.G.teams=[{}];
 // 7500288e7: fixed cap key → include expansion badge version. Team 0 uses the original kit.
 c.expPhotoVersion=tid=>{assert.equal(tid,0);return '';};
 const size=run('SCHOOL_ADULT_PHOTOS.length+PORTRAITS27.pro.small.length+AM_FACES.length');
 const assigned=run('schoolPortraitAssignments(rosters,'+size+')');
 const counts=Array(size).fill(0);
 for(const {B} of Object.values(c.rosters)){
  const choices=B.map(({src})=>assigned[src.id]);
  assert.equal(new Set(choices).size,choices.length);
  for(const slot of choices)counts[slot]++;
 }
 const excluded=new Set(run('[...schoolPortraitConfig().excluded]')),eligible=size-excluded.size;
 // 27 duplicate exclusions -> 59: additionally exclude 32 reviewed mature-looking pro photos.
 assert.equal(excluded.size,59);
 counts.forEach((n,slot)=>assert.ok(excluded.has(slot)?n===0:n===Math.floor(rosterSize/eligible)||n===Math.ceil(rosterSize/eligible)));
 const old=assigned[1];
 c.G.schoolFaces[0]=[...excluded][0];
 // The same cached roster must also repair a newly loaded invalid assignment.
 const repaired=run('schoolPortraitAssignments(rosters,'+size+')');
 assert.equal(repaired[1],old);
 assert.ok(!excluded.has(repaired[0]));
 c.G=JSON.parse(JSON.stringify(c.G));
 const [school,promoted,drafted]=run(`[
  schoolPortraitAddress({id:0,school:'School 0',prospect:true}),
  schoolPortraitAddress({id:99999,amDep:'0',school:'School 0',prospect:true}),
  schoolPortraitAddress({id:99999,amDep:'0',school:'School 0',team:0,amSim:true})
 ]`);
 assert.equal(school.c,repaired[0]);
 assert.equal(school.c,promoted.c);
 assert.equal(school.c,drafted.c);
 assert.notEqual(school.v,drafted.v);
 assert.equal(drafted.l,undefined);
 // Same alumnus, same club and cap colors, different uploaded logo. Keep the face while refreshing the kit.
 const face=()=>run("schoolPortraitAddress({id:99999,amDep:'0',school:'School 0',team:0,amSim:true})");
 const url=color=>'data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1" fill="'+color+'"/></svg>').toString('base64');
 c.G.teams[0].logo={img:url('red')};
 const uploaded=face();assert.match(uploaded.l,/^0~[a-z0-9]+$/);
 assert.equal(uploaded.c,school.c);assert.equal(uploaded.v,drafted.v);assert.deepEqual(face(),uploaded);
 c.patchImage=key=>key==='club:0'?url('tan'):'';
 const patched=face();assert.equal(patched.c,school.c);assert.notEqual(patched.l,uploaded.l);
 delete c.patchImage;assert.deepEqual(face(),uploaded);
 delete c.G.teams[0].logo;assert.deepEqual(face(),drafted);
});
function fixture(){const c=vm.createContext({G:{players:{}},hn:()=>.123456}),files=['00d_faces_data.js','00h_more_faces2_data.js','00j_faces_v18_data.js','00m_faces_v21_data.js','00e_staff_faces_data.js','00p_coach25_data.js','00i_foreign17_data.js','00n_foreign24_data.js','00o_foreign_cap_mask_data.js','00q_foreign26_data.js'];for(const file of files)vm.runInContext(fs.readFileSync(path.join(assets,file),'utf8'),c);const run=s=>JSON.parse(vm.runInContext('JSON.stringify('+s+')',c));const before=run('[FACE6.ids,FACE21.ids,FACE7.coach.ids,FACE17.ids,FOREIGN24.small,FOREIGN_CAP_MASK_DATA.m]');vm.runInContext(fs.readFileSync(path.join(assets,'00r_portraits27_data.js'),'utf8'),c);const src=fs.readFileSync(path.join(assets,'77_assets_ui.js'),'utf8');vm.runInContext(src.slice(src.indexOf('const F17N='),src.indexOf('function face17SignedDefault(')),c);
 // 6104832db: school alumni now use the same uploaded-logo key as the other club portraits.
 vm.runInContext(src.slice(src.indexOf('function clubLogoSrc('),src.indexOf('function clubLogoMark(')),c);
 vm.runInContext(fs.readFileSync(path.join(assets,'78_portraits27.js'),'utf8'),c);return {c,run,before};}
test('264 additions preserve every original catalog identity and photograph in place',()=>{const {run,before}=fixture();assert.deepEqual(run('[FACE6.ids.length,FACE21.ids.length,FACE7.coach.ids.length,FACE17.ids.length]'),[420,260,96,544]);const after=run('[FACE6.ids,FACE21.ids,FACE7.coach.ids,FACE17.ids,FOREIGN24.small,FOREIGN_CAP_MASK_DATA.m]');before.forEach((v,i)=>assert.deepEqual(after[i].slice(0,v.length),v));assert.deepEqual(run("PORTRAITS27.foreign.ids.reduce((o,p)=>(o[p.n]=(o[p.n]||0)+1,o),{})"),{US:40,MX:32,DO:24,VE:12,TW:4,JP:8});});
test('actual pre-v27 main defaults survive all saved compact/materialized/archive stores',()=>{const {c,run}=fixture(),golden=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/portraits27-legacy.json'),'utf8')).rows;c.G={year:2045,nextId:12,f26:{v:1},f6:{77:19},fam:{78:{k:'21',c:12}},f7:{'coach:old':11},f17:{79:231},cimg:{'P:staff:custom':'kept'},players:{77:{id:77,foreign:'용병',nat:'미국',team:0},78:{id:78,foreign:'아시아',nat:'일본'},79:{id:79,foreign:'용병',nat:'미국'}},wps:{L:[]},ovp:{L:[]},ovr:{L:[],A:[]},abroad:[]};const before=JSON.stringify({...c.G,f17:undefined});golden.forEach((p,i)=>{const e={i:p.id,na:p.nat,o:p.orig};if(i%6===0)c.G.players[p.id]={...p,team:null};else if(i%6===1)c.G.wps.L.push(e);else if(i%6===2)c.G.ovp.L.push(e);else if(i%6===3)c.G.ovr.L.push(e);else if(i%6===4)c.G.ovr.A.push(e);else c.G.abroad.push({id:p.id,foreign:p.foreign,fr:{nat:p.nat,orig:p.orig}});});const stable=JSON.stringify({...c.G,f17:undefined});vm.runInContext('foreign26Prepare(G)',c);golden.forEach(p=>assert.equal(c.G.f17[p.id],p.slot,'old main id '+p.id+' '+p.nat));assert.equal(c.G.f17[79],231);assert.equal(c.G.f17[77],undefined);assert.equal(c.G.f17[78],undefined);assert.equal(JSON.stringify({...c.G,f17:undefined,f27:undefined}),stable);const once=JSON.stringify(c.G);vm.runInContext('foreign26Prepare(G)',c);assert.equal(JSON.stringify(c.G),once);assert.notEqual(before,stable);});
test('new and future people use all120 appended foreign identities without RNG or read mutation',()=>{const {c,run}=fixture();c.G={players:{},year:2026};vm.runInContext('foreign26Prepare(G,true)',c);assert.equal(Object.keys(c.G.f17).length,0);const before=JSON.stringify(c.G),used=new Set();for(const [nat,q,n]of [['미국',0,'US'],['멕시코',0,'MX'],['도미니카공화국',0,'DO'],['베네수엘라',0,'VE'],['일본',1,'JP'],['대만',1,'TW']]){c.nat=nat;c.kind=q?'아시아':'용병';const rows=run("Array.from({length:2000},(_,n)=>{const p={id:9000000+n,foreign:kind,nat,age:19},slot=face17Choice(p);return [slot,FACE17.ids[slot].n,slot===face17Choice({...p,age:41})]})");for(const [slot,nation,same]of rows){assert.equal(nation,n);assert.ok(same);if(slot>=360&&slot<480)used.add(slot);}}assert.equal(used.size,120);assert.equal(JSON.stringify(c.G),before);});

test('foreign portrait expansion preserves assigned and derived faces from v27 saves',()=>{
 const {c,run}=fixture();
 c.G={f26:{v:1},f27:{v:1},f17:{99:22},players:{},wps:{L:[{i:11,na:'미국',o:'us'},{i:12,na:'일본',o:'jp'}]}};
 const expected=run("[face17CatalogChoice({id:11,foreign:'용병',nat:'미국'},480),face17CatalogChoice({id:12,foreign:'아시아',nat:'일본'},480)]");
 vm.runInContext('foreign26Prepare(G)',c);
 assert.deepEqual(run('[G.f17[11],G.f17[12]]'),expected);
 assert.equal(c.G.f17[99],22);
 const used=run("Array.from({length:600},(_,id)=>[face17Choice({id,foreign:'용병',nat:'미국'}),face17Choice({id,foreign:'아시아',nat:'일본'})])");
 assert.ok(used.some(([slot])=>slot>=480));
 assert.ok(used.some(([,slot])=>slot>=480));
 assert.equal(run('FOREIGN_ADDED_PORTRAITS.photos.length'),64);
});
