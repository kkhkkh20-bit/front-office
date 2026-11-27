const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
function fixture(){
 const c=vm.createContext({G:{players:{}},hn:()=>.123456});
 for(const file of ['00i_foreign17_data.js','00n_foreign24_data.js','00o_foreign_cap_mask_data.js','00q_foreign26_data.js'])vm.runInContext(fs.readFileSync(path.join(root,'src/ui/assets',file),'utf8'),c);
 const source=fs.readFileSync(path.join(root,'src/ui/assets/77_assets_ui.js'),'utf8');
 vm.runInContext(source.slice(source.indexOf('const F17N='),source.indexOf('function face17SignedDefault(')),c);
 return {c,run:s=>JSON.parse(vm.runInContext('JSON.stringify('+s+')',c))};
}
test('foreign catalog appends180 unique real portraits without rewriting original180 identities',()=>{
 const {run}=fixture(),m=JSON.parse(fs.readFileSync(path.join(root,'assets/v26/foreign180/manifest.json'),'utf8'));
 assert.deepEqual(run('[FACE17.ids.length,FOREIGN24.small.length,FOREIGN_CAP_MASK_DATA.m.length]'),[360,360,360]);
 assert.equal(new Set(m.files.map(f=>f.sha256)).size,180);assert.equal(m.originals.length,20);
 assert.ok(m.files.every(f=>f.crop[2]>=384&&f.capPixels>2500));
 assert.deepEqual(run('FACE17.ids.slice(180).map(x=>x.c)'),Array.from({length:180},(_,n)=>180+n));
 assert.equal(run('FOREIGN_CAP_MASK_DATA.size'),192);
});
test('legacy save preserves compact, archived, materialized and already-assigned identities idempotently',()=>{
 const {c,run}=fixture();
 c.G={year:2040,nextId:9001,players:{'31':{id:31,foreign:'용병',nat:'미국',team:null},'32':{id:32,foreign:'아시아',nat:'일본',orig:'jp',team:null},'33':{id:33,foreign:'용병',nat:'미국',team:0}},f6:{33:12},f17:{31:7},wps:{L:[{i:2000001,na:'일본',o:'jp'},{i:2000002,na:'미국',o:'us'}]},ovp:{L:[{i:1000001,na:'베네수엘라',o:'la'}]},ovr:{L:[{i:3000001,na:'멕시코',o:'mx'}],A:[{i:3000002,na:'대만',o:'tw'}]},abroad:[{id:3000003,foreign:'용병',fr:{nat:'쿠바',orig:'la'}}]};
 const fields=JSON.stringify({...c.G,f6:undefined,f17:undefined}),expected=run("[face17LegacyChoice({id:32,foreign:'아시아',nat:'일본'}),face17LegacyChoice({id:2000001,foreign:'아시아',nat:'일본'}),face17LegacyChoice({id:3000001,foreign:'용병',nat:'멕시코'})]");
 vm.runInContext('foreign26Prepare(G)',c);
 assert.deepEqual(run('[G.f17[32],G.f17[2000001],G.f17[3000001]]'),expected);
 assert.equal(c.G.f17[31],7);assert.equal(c.G.f6[33],12);assert.equal(c.G.f17[33],undefined);
 for(const id of [1000001,2000002,3000002,3000003])assert.ok(c.G.f17[id]>=0&&c.G.f17[id]<180);
 const after=JSON.stringify(c.G);vm.runInContext('foreign26Prepare(G)',c);assert.equal(JSON.stringify(c.G),after);
 assert.equal(JSON.stringify({...c.G,f6:undefined,f17:undefined,f26:undefined}),fields);
});
test('new games use all360 portraits; nationality, ageing, browsing order and saved IDs remain stable',()=>{
 const {c,run}=fixture();c.G={players:{},year:2026,nextId:100};vm.runInContext('foreign26Prepare(G,true)',c);
 const wanted=['US','DO','VE','MX','JP','TW','AU','PR','CU','NL-CW'],nations=['미국','도미니카공화국','베네수엘라','멕시코','일본','대만','호주','푸에르토리코','쿠바','퀴라소'];
 const used=new Set();nations.forEach((nat,j)=>{c.nat=nat;c.kind=['JP','TW','AU'].includes(wanted[j])?'아시아':'용병';c.expected=wanted[j];
  const rows=run("Array.from({length:900},(_,i)=>{const p={id:9000000+i,foreign:kind,nat,age:22},a=face17Choice(p),b=face17Choice({...p,age:39});return [a,FACE17.ids[a].n,a===b]})");
  rows.forEach(([id,n,same])=>{assert.equal(n,wanted[j]);assert.ok(same);if(id>=180)used.add(id);});
 });
 assert.equal(used.size,180);assert.equal(Object.keys(c.G.f17).length,0);
 const before=JSON.stringify(c.G);assert.equal(run("face17Choice({id:'future-a',foreign:'용병',nat:'미국'})"),run("face17Choice({id:'future-a',foreign:'용병',nat:'미국',age:40})"));assert.equal(JSON.stringify(c.G),before);
 c.G.f17[9]=245;assert.equal(run("face17Choice({id:9,foreign:'용병',nat:'미국'})"),245);
 c.G=JSON.parse(JSON.stringify(c.G));vm.runInContext('foreign26Prepare(G)',c);assert.equal(c.G.f17[9],245);
});
