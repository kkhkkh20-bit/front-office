/* 정적 점검: 실행하지 않고 소스만 읽어서 찾는 오류
 1) 이름 충돌: 같은 최상위 함수·상수 이름이 두 번 이상 선언됨. 엔진과 화면 파일은 한 전역 공간을 쓰므로,
    나중 선언이 앞 선언을 조용히 덮어쓴다(예: originOf가 화면 쪽 같은 이름 함수에 덮여 '내가 꾸린 팀'이 0명으로 나왔던 일).
    일부러 덮어쓰는 경우는 tools/dup-allow.txt에 이름을 적는다.
    상수(const/let)가 두 스크립트에 걸쳐 같은 이름이면 두 번째 스크립트 전체가 실행되지 않으므로 오류.
 1-2) 액션 키 중복: 버튼 액션 A의 같은 키를 두 파일(또는 한 객체)에서 정의하면 오류. 일부러 덮어쓰는 키만 A_DUP_ALLOW에 이유와 함께 적는다.
 2) 초기화 전 사용: 파일 맨 위에서 바로 실행되는 코드가 뒤 번호 파일의 상수(const/let)를 쓰면 'before initialization' 오류.
    (예: 첫 화면이 TELE를 읽어 화면이 비었던 일, 앞 파일에서 Object.assign(A, …)를 부른 일)
 사용: node tools/check-static.js  (acorn, acorn-walk 필요: cd tools && npm i) */
const fs=require('fs'), path=require('path');
let acorn, walk; try{ acorn=require('acorn'); walk=require('acorn-walk'); }catch(e){ console.error('acorn이 없습니다. cd tools && npm i 를 먼저 실행하세요.'); process.exit(2); }
const ROOT=path.join(__dirname,'..');
const {loadManifest,validateManifest}=require('./lib/sources.cjs');
const manifest=validateManifest(ROOT,loadManifest(ROOT));
/* 빌드와 같은 소스 목록. 공용 ESM은 별도 경계 검사 후 하나의 이름 공간으로 앞에 묶는다. */
const GROUPS=[{name:'engine',files:manifest.bundles.engine},{name:'ui',files:[...manifest.bundles.graphics,...manifest.bundles.ui]}];
const allow=new Set((fs.existsSync(path.join(__dirname,'dup-allow.txt'))?fs.readFileSync(path.join(__dirname,'dup-allow.txt'),'utf8'):'').split(/\s+/).map(s=>s.trim()).filter(s=>s&&!s.startsWith('#')));
const errors=[], warns=[];
const decls=[{name:manifest.coreGlobal,kind:'var',g:0,file:manifest.coreEntry,pos:-1}]; /* {name, kind:'function'|'const'|'let'|'var'|'class', g, file, pos} */
const parsed=GROUPS.map((G,gi)=>{ let text='', map=[]; for(const f of G.files){ const t=fs.readFileSync(path.join(ROOT,f),'utf8'); map.push({f,s:text.length,e:text.length+t.length}); text+=t+'\n'; }
  let ast; try{ ast=acorn.parse(text,{ecmaVersion:'latest',sourceType:'script',allowHashBang:true}); }catch(e){ const m=map.find(x=>e.pos>=x.s&&e.pos<x.e); errors.push(`[문법] ${m?m.f:G.name}: ${e.message}`); return null; }
  const fileOf=pos=>{ const m=map.find(x=>pos>=x.s&&pos<x.e); return m?m.f:'?'; };
  for(const n of ast.body){
    if(n.type==='FunctionDeclaration')decls.push({name:n.id.name,kind:'function',g:gi,file:fileOf(n.start),pos:n.start});
    else if(n.type==='ClassDeclaration')decls.push({name:n.id.name,kind:'class',g:gi,file:fileOf(n.start),pos:n.start});
    else if(n.type==='VariableDeclaration')for(const d of n.declarations){ if(d.id.type==='Identifier')decls.push({name:d.id.name,kind:n.kind,g:gi,file:fileOf(n.start),pos:n.start}); } }
  return {ast,fileOf,text}; });
if(parsed.some(p=>!p)){ console.log(errors.join('\n')); process.exit(1); }
/* 1) 이름 충돌 */
const by={}; for(const d of decls)(by[d.name]=by[d.name]||[]).push(d);
for(const [name,L] of Object.entries(by)){ if(L.length<2)continue; const where=L.map(d=>`${d.file}(${d.kind})`).join(', ');
  const lex=L.filter(d=>d.kind!=='function'&&d.kind!=='var');
  if(lex.length&&L.length>1){ errors.push(`[이름 충돌·상수] ${name}: ${where} — 같은 이름의 상수가 있으면 뒤 스크립트가 통째로 실행되지 않거나 덮어쓰기가 됩니다`); continue; }
  if(!allow.has(name))errors.push(`[이름 충돌] ${name}: ${where} — 나중 선언이 앞을 덮어씁니다. 일부러라면 tools/dup-allow.txt에 추가`); }
/* 1-2) 액션 키 중복: 버튼 액션 A는 const A={…}·A.x=…·Object.assign(A,{…})로 여러 파일에 흩어져 있다.
   같은 키를 두 번 정의하면 빌드 순서상 뒤 정의가 조용히 이기고 앞 정의는 죽은 코드가 된다(예: 40_actions의 evDeleg가 67_delegate에 덮였던 일).
   일부러 덮어쓰는 경우만 아래 목록에 '키: 이유'로 적는다(지금은 없음) */
const A_DUP_ALLOW={};
parsed.forEach((P,gi)=>{ const seen={}; const add=(k,node)=>{ if(k==null)return; (seen[k]=seen[k]||[]).push(P.fileOf(node.start)); };
  const objKeys=o=>{ for(const p of o.properties)if(p.type==='Property'&&!p.computed)add(p.key.name??p.key.value,p); };
  const asg=e=>{ if(e.type==='AssignmentExpression'&&e.operator==='='&&e.left.type==='MemberExpression'&&!e.left.computed&&e.left.object.type==='Identifier'&&e.left.object.name==='A')add(e.left.property.name,e); };
  for(const n of P.ast.body){
    if(n.type==='VariableDeclaration'){ for(const d of n.declarations)if(d.id.type==='Identifier'&&d.id.name==='A'&&d.init&&d.init.type==='ObjectExpression')objKeys(d.init); continue; }
    if(n.type!=='ExpressionStatement')continue; const e=n.expression;
    (e.type==='SequenceExpression'?e.expressions:[e]).forEach(x=>{ asg(x);
      if(x.type==='CallExpression'&&x.callee.type==='MemberExpression'&&x.callee.object.name==='Object'&&x.callee.property.name==='assign'&&x.arguments[0]&&x.arguments[0].type==='Identifier'&&x.arguments[0].name==='A')
        for(const o of x.arguments.slice(1))if(o.type==='ObjectExpression')objKeys(o); }); }
  for(const [k,L] of Object.entries(seen))if(L.length>1&&!A_DUP_ALLOW[k])errors.push(`[액션 중복] A.${k}: ${L.join(', ')} — 뒤 정의가 앞을 덮어씁니다. 일부러라면 check-static.js의 A_DUP_ALLOW에 이유와 함께 추가`); });
/* 2) 초기화 전 사용: 맨 위 실행 코드(함수 선언 몸통·나중에 부르는 함수 몸통 제외)가 같은 스크립트의 뒤쪽 상수를 쓰는지 */
parsed.forEach((P,gi)=>{ const lexPos={}; for(const d of decls)if(d.g===gi&&(d.kind==='const'||d.kind==='let'||d.kind==='class'))lexPos[d.name]=d.pos;
  for(const n of P.ast.body){ if(n.type==='FunctionDeclaration')continue;
    const seen=new Set();
    walk.recursive(n,null,{ Function(){ /* 함수 몸통은 나중에 실행되므로 건너뜀 */ },
      Identifier(node){ const p=lexPos[node.name]; if(p!=null&&p>n.start&&!seen.has(node.name)){ seen.add(node.name); errors.push(`[초기화 전 사용] ${P.fileOf(n.start)}의 맨 위 코드가 ${node.name}(뒤 파일 ${P.fileOf(p)}의 상수)을 씁니다`); } } }); } });
/* 2-2) 맨 위에서 바로 부르는 함수가(그 함수가 부르는 함수까지) 뒤쪽 상수를 쓰는지: 첫 화면이 비었던 TELE 오류가 이 경우 */
parsed.forEach((P,gi)=>{ const lexPos={}, fnBody={}; for(const d of decls)if(d.g===gi&&(d.kind==='const'||d.kind==='let'||d.kind==='class'))lexPos[d.name]=d.pos;
  for(const n of P.ast.body)if(n.type==='FunctionDeclaration')fnBody[n.id.name]=n;
  const idsIn=node=>{ const S=new Set(); walk.full(node,x=>{ if(x.type==='Identifier')S.add(x.name); }); return S; };
  const cache={};
  const reach=name=>{ if(cache[name])return cache[name]; const out=new Set(); const q=[name]; const vis=new Set();
    while(q.length){ const f=q.shift(); if(vis.has(f)||!fnBody[f])continue; vis.add(f); for(const id of idsIn(fnBody[f].body)){ out.add(id); if(fnBody[id]&&!vis.has(id))q.push(id); } }
    return cache[name]=out; };
  for(const n of P.ast.body){ if(n.type==='FunctionDeclaration')continue; const calls=new Set();
    walk.recursive(n,null,{ Function(){}, CallExpression(node,st,c){ if(node.callee.type==='Identifier')calls.add(node.callee.name); c(node.callee,st); for(const a of node.arguments)c(a,st); } });
    const hit=new Set(); for(const f of calls)for(const id of reach(f)){ const p=lexPos[id]; if(p!=null&&p>n.start)hit.add(id); }
    if(hit.size)errors.push(`[초기화 전 사용 가능성] ${P.fileOf(n.start)}의 맨 위 코드가 부르는 함수(${[...calls].filter(f=>fnBody[f]).join(', ')})가 뒤 파일의 상수 ${[...hit].slice(0,6).join(', ')}${hit.size>6?' 외':''}를 씁니다. 부팅은 99_boot.js에서 하세요`); } });
/* 3) Real league trademarks in display text (owner 11-24: fictional league, no license). Every string literal and template
   text in the UI/graphics bundles is scanned (engine strings are stored data, converted at render); KBO/MLB/NPB/CPBL/ABL/메이저리그/멕시칸리그 may appear only as
   - an internal key (exact key literal, or a literal compared with ===/!==/switch/includes/test): renderers show lgName/lgTxt,
   - the title-screen disclaimer (LG_DISCLAIMER), or the mapping table itself (01b_league_lv.js LG_* declarations),
   - data: URIs (images). Comments are not scanned. Fix: write the fictional name, or show a key through lgName(key). */
{ const TM=/(?<![A-Za-z0-9+/])(KBO|MLB|NPB|CPBL|ABL|WBC)(?![A-Za-z0-9+/])|메이저리그|메이저리거|멕시칸 ?리그|재팬시리즈|타이완시리즈|월드시리즈|클라이맥스 ?시리즈|센트럴 ?리그|퍼시픽 ?리그|아메리칸 ?리그|내셔널 ?리그|세리에 델 레이|(?<![A-Za-z0-9_])[AN]L (동|중|서)부/;
  /* competition names (owner follow-up 11-24) are checked too; 한국시리즈 is kept by owner decision */
  const KEYS=new Set(['MLB','NPB','CPBL','ABL','KBO','NPB 1군','NPB 2군','KBO 퇴단','KBO 재퇴단','MLB 콜업','NPB 계약']);
  const DISC='가상의 리그를 다룬 게임으로, KBO 및 실제 구단·선수와 관련이 없습니다.';
  const MAP_DECL=new Set(['LG_NM','LG_DISCLAIMER','LG_TM','LG_RX','_lgW','_lgPt']);
  parsed.forEach(P=>{ walk.fullAncestor(P.ast,(n,st,anc)=>{ let v=null; if(n.type==='Literal'&&typeof n.value==='string')v=n.value; else if(n.type==='TemplateElement')v=n.value.cooked; if(v==null||v.startsWith('data:'))return;
    const t=v.split(DISC).join(''); if(!TM.test(t))return; if(/^src\/engine\//.test(P.fileOf(n.start)))return; /* engine text is stored world data (must stay byte-identical to main); screens convert it with lgTxt/lgScrub */ if(KEYS.has(v))return;
    const par=anc[anc.length-2]||{};
    if(par.type==='Property'&&par.key===n)return; if(par.type==='BinaryExpression'&&/^[=!]==?$/.test(par.operator))return; if(par.type==='SwitchCase')return;
    if(par.type==='CallExpression'&&par.callee.property&&/^(includes|indexOf|startsWith|endsWith|test|has)$/.test(par.callee.property.name))return;
    if(anc.some(a=>a.type==='VariableDeclarator'&&a.id.type==='Identifier'&&MAP_DECL.has(a.id.name)))return;
    errors.push(`[실제 리그 명칭] ${P.fileOf(n.start)}: "${t.match(TM)[0]}" in ${JSON.stringify(v.slice(0,80))} — 가상 명칭을 쓰거나 키는 lgName(key)로 보여 주세요`); }); }); }
/* 3) perf 12-08: the engine caches the G.players object list during a day (01_rules apList). Adding, replacing or deleting a G.players entry
   (G.players[x]=..., delete G.players[x]) must call apDirty() right after it, or a team list read later that day could miss or keep a player. */
{ const isGP=n=>n&&n.type==='MemberExpression'&&n.computed&&n.object.type==='MemberExpression'&&!n.object.computed&&n.object.property.name==='players'&&n.object.object.type==='Identifier'&&n.object.object.name==='G';
  parsed.forEach((P,gi)=>{ if(GROUPS[gi].name!=='engine')return; walk.simple(P.ast,{
    AssignmentExpression(n){ if(isGP(n.left)&&!/apDirty\(\)/.test(P.text.slice(n.end,n.end+40)))errors.push(`[선수 목록 캐시] ${P.fileOf(n.start)}: G.players[...] 쓰기 뒤에 apDirty(); 가 없습니다 (01_rules apList)`); },
    UnaryExpression(n){ if(n.operator==='delete'&&isGP(n.argument)&&!/apDirty\(\)/.test(P.text.slice(n.end,n.end+40)))errors.push(`[선수 목록 캐시] ${P.fileOf(n.start)}: delete G.players[...] 뒤에 apDirty(); 가 없습니다 (01_rules apList)`); } }); }); }
/* 패치 노트 id 중복 (12-13): 병합 때 같은 항목이 다시 붙으면 팝업 본 기록이 꼬인다. 2026-11-17-photo는 서로 다른 두 공지라 예외 */
{ const PN_DUP_OK=new Set(['2026-11-17-photo']), t=fs.readFileSync(path.join(ROOT,'src/ui/media/75_patch_notes.js'),'utf8'), a=t.indexOf('const PATCH=['), b=t.indexOf('const PATCH_KEY=',a);
  if(a<0||b<0)errors.push('[패치 노트] PATCH 배열을 찾지 못했습니다.'); else { const n={}; for(const m of t.slice(a,b).matchAll(/\{id:'([^']+)'/g))n[m[1]]=(n[m[1]]||0)+1;
    const d=Object.entries(n).filter(([k,c])=>c>1&&!PN_DUP_OK.has(k)); if(d.length)errors.push('[패치 노트 id 중복] '+d.map(([k,c])=>k+' x'+c).join(', ')+' — 병합 때 다시 붙은 항목입니다. 첫 항목만 남기세요.'); } }
/* 4) UI frame tokens (owner 12-13): CSS files added after 12-13 may not set font-size / height / min-height /
   border-radius to a raw length. Use the tokens in src/css/zz_features/90_ui_frame_1213.css (--h-ctl, --h-bar, --h-tag, --h-icon, --h-touch,
   --fs-ctl, --fs-body, --fs-title, --r, --r-sm) or calc() with them. Files that existed on 12-13 are listed in tools/data/css-raw-allow.txt
   and are cleaned up screen by screen; never add a new file to that list. Custom property definitions (--x:12px) are allowed. */
{ const allowF=path.join(__dirname,'data','css-raw-allow.txt');
  const allowCss=new Set((fs.existsSync(allowF)?fs.readFileSync(allowF,'utf8'):'').split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith('#')));
  const cssFiles=[]; const scan=d=>{ for(const e of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,e.name); if(e.isDirectory())scan(p); else if(e.name.endsWith('.css'))cssFiles.push(path.relative(ROOT,p).split(path.sep).join('/')); } };
  scan(path.join(ROOT,'src','css'));
  const PROP=/(?:^|[;{\s])(font-size|height|min-height|border-radius)\s*:\s*([^;}]+)/g;
  for(const f of cssFiles){ if(allowCss.has(f))continue;
    const t=fs.readFileSync(path.join(ROOT,f),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
    const bad=[]; for(const m of t.matchAll(PROP)){ const v=m[2].replace(/!important/,'').trim(); if(/var\(/.test(v))continue; if(/\d(?:\.\d+)?(px|rem|em|pt)\b/.test(v))bad.push(`${m[1]}:${v}`); }
    if(bad.length)errors.push(`[UI 토큰] ${f}: ${[...new Set(bad)].slice(0,5).join(', ')}${bad.length>5?' …':''} — 높이·글자 크기·모서리는 --h-ctl/--h-bar/--fs-ctl/--fs-body/--fs-title/--r 같은 토큰으로 쓰세요 (90_ui_frame_1213.css)`); } }
/* 결과 */
const nDecl=decls.length;
if(warns.length)console.log(warns.join('\n'));
if(errors.length){ console.log(errors.join('\n')); console.log(`정적 점검: 오류 ${errors.length}건 (최상위 선언 ${nDecl}개)`); process.exit(1); }
console.log(`정적 점검: 문제 없음 (최상위 선언 ${nDecl}개)`);
