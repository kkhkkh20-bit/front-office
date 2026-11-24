const {test}=require('node:test');
const assert=require('node:assert/strict');
const {classify,terminalPass,parseChanges,engineAtRef,ensureBase,exactPlayerDefaultChange,playerDefaultProofAtRefs}=require('../check-ui-ci-scope.cjs');
const ui='src/ui/contracts/06_fa.js';
const options={event:'pull_request',requiredPresent:true};
const entry=(path,status='M')=>({path,status});
test('only reviewed FA/roster styles and roster controls can use the narrow UI route',()=>{
 assert.equal(classify([entry('src/css/contracts/10_fa_and_patches.css')],options).mode,'ui');
 for(const p of ['src/css/players/04_squad.css','src/ui/components/51_table_pager.js','src/ui/shell/01_layout.js','src/ui/media/75_patch_notes.js'])assert.equal(classify([entry(p)],options).mode,'ui',p);
 assert.equal(classify([entry('src/css/contracts/unreviewed.css')],options).mode,'full');
 for(const p of ['src/css/players/unreviewed.css','src/ui/components/unreviewed.js','src/engine/players/01_players.js'])assert.equal(classify([entry('src/css/players/04_squad.css'),entry(p)],options).mode,'full',p);
});
test('a shallow checkout fetches only an absent validated exact PR base, and errors remain fatal',()=>{
 const sha='1'.repeat(40),calls=[];
 ensureBase('/repo',sha,args=>{calls.push(args);});assert.deepEqual(calls,[['cat-file','-e',sha+'^{commit}']]);
 calls.length=0;let n=0;ensureBase('/repo',sha,args=>{calls.push(args);if(n++===0)throw Error('not local');});
 assert.deepEqual(calls,[['cat-file','-e',sha+'^{commit}'],['fetch','--no-tags','--depth=1','origin',sha],['cat-file','-e',sha+'^{commit}']]);
 assert.throws(()=>ensureBase('/repo','refs/heads/main',()=>assert.fail('invalid SHA must not run git')));
 assert.throws(()=>ensureBase('/repo',sha,()=>{throw Error('fetch failed');}),/fetch failed/);
});
test('only an explicitly recognized UI edit can choose the UI route',()=>{
 assert.equal(classify([entry(ui)],options).mode,'ui');
 for(const p of ['src/engine/contracts/09_stoveleague.js','src/core/math.mjs','src/modules.json','build.sh','tools/build.cjs','tools/package-lock.json','src/ui/unknown.js','src/css/unknown.css','server/index.js','.github/workflows/other.yml','../src/ui/contracts/06_fa.js','/src/ui/contracts/06_fa.js','src/ui/contracts/../contracts/06_fa.js','src\\ui\\contracts\\06_fa.js'])assert.equal(classify([entry(ui),entry(p)],options).mode,'full',p);
});
test('main push, unsupported event, missing scripts, docs-only and empty diffs keep the full route',()=>{
 for(const event of ['push','workflow_dispatch','',undefined])assert.equal(classify([entry(ui)],{...options,event}).mode,'full');
 assert.equal(classify([entry(ui)],{...options,requiredPresent:false}).mode,'full');
 assert.equal(classify([entry('docs/claude/STATUS.md')],options).mode,'full');
 assert.equal(classify([],options).mode,'full');
});
test('deletion, rename, copy, unexpected status and malformed path cannot accelerate',()=>{
 for(const status of ['D','R100','C100','T','U','??'])assert.equal(classify([entry(ui,status)],options).mode,'full',status);
 for(const path of ['',ui+'\n','src/ui/contracts/./06_fa.js'])assert.equal(classify([entry(ui),entry(path)],options).mode,'full',JSON.stringify(path));
});
test('name-status parser retains renames as forbidden changes and rejects malformed output',()=>{
 assert.deepEqual(parseChanges(Buffer.from('M\0'+ui+'\0')),[entry(ui)]);
 assert.equal(parseChanges(Buffer.from('R100\0src/ui/a.js\0'+ui+'\0'))[0].status,'R100');
 assert.throws(()=>parseChanges(Buffer.from('M\0')));
});
test('the final gate rejects failed/missing scope, checks, and wrong route results',()=>{
 assert.equal(terminalPass({scope:'success',mode:'ui',rules:'skipped',browser:'success'}),true);
 assert.equal(terminalPass({scope:'success',mode:'full',rules:'success',browser:'success'}),true);
 for(const row of [{scope:'failure',mode:'ui',rules:'skipped',browser:'success'},{scope:'success',mode:'ui',rules:'skipped',browser:'failure'},{scope:'success',mode:'full',rules:'skipped',browser:'success'},{scope:'success',mode:'unknown',rules:'success',browser:'success'},{scope:'success',mode:'ui',rules:'failure',browser:'success'}])assert.equal(terminalPass(row),false,JSON.stringify(row));
});
test('baseline proof reproduces actual build engine bytes',()=>{
 const path=require('node:path'),cp=require('node:child_process'),root=path.resolve(__dirname,'../..');
 const ref=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 const actual=require('../build.cjs').build({root,write:false}).engine;
 assert.equal(engineAtRef(root,ref),actual);
});
test('workflow retains full checks and only accelerates a proven UI route',()=>{
 const fs=require('node:fs'),path=require('node:path'),s=fs.readFileSync(path.join(__dirname,'../../.github/workflows/check.yml'),'utf8');
 assert.match(s,/cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}/);
 assert.match(s,/rules:\n\s+needs: scope\n\s+if: needs\.scope\.outputs\.mode == 'full'/);
 assert.match(s,/run: bash tools\/check\.sh/);
 assert.match(s,/run: bash tools\/check-ui-release-1122\.sh/);
 assert.match(s,/needs: \[scope, rules, browser-and-sim\]/);
 assert.match(s,/run: node tools\/check-ui-ci-scope\.cjs --final/);
 const checks=fs.readFileSync(path.join(__dirname,'../check-ui-release-1122.sh'),'utf8');
 for(const command of ['check-remove-list-search-1122.cjs','check-fa-grade-reason-1122.cjs','check-fa-former-uniform-1122.cjs','check-roster-dropdown-search-1123.cjs','check-roster-count-ui-1120.cjs','check-roster-ux-1123.cjs','check-experience.cjs','check-touch.cjs','check-face-cooldown.cjs','W=1366 node tools/check-ui.js','W=390 node tools/check-ui.js'])assert.ok(checks.includes(command),command);
 assert.match(checks,/set -euo pipefail/);assert.ok(!checks.includes('|| true'));
});
test('UI checkout is shallow while full browser history and exact-base verification remain available',()=>{
 const fs=require('node:fs'),path=require('node:path'),s=fs.readFileSync(path.join(__dirname,'../../.github/workflows/check.yml'),'utf8');
 assert.match(s,/scope:[\s\S]*?fetch-depth: 2/);
 assert.match(s,/fetch-depth: \$\{\{ needs\.scope\.outputs\.mode == 'ui' && 2 \|\| 0 \}\}/);
 for(const name of ['fa-grade-reason-1122.yml','remove-list-search-1122.yml']){const y=fs.readFileSync(path.join(__dirname,'../../.github/workflows',name),'utf8');assert.match(y,/fetch-depth: 2/);assert.match(y,/node tools\/check-ui-ci-scope\.cjs --ensure-base/);assert.match(y,/BASE_SHA: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/);}
});

test('related UI workflows retain strict UI proofs and require full CI for mixed engine changes',()=>{
 const fs=require('node:fs'),path=require('node:path');
 for(const name of ['management-dropdown-search-1123.yml','remove-list-search-1122.yml']){
  const text=fs.readFileSync(path.join(__dirname,'../../.github/workflows',name),'utf8');
  assert.match(text,/if git diff --quiet "\$BASE_SHA" HEAD -- src\/engine src\/core src\/modules\.json; then/);
  assert.match(text,/r.mode!=="full"/);assert.match(text,/Mixed engine changes require the full rules and simulation route/);
  assert.ok(!text.includes('|| true'));
 }
 const m=fs.readFileSync(path.join(__dirname,'../../.github/workflows/management-dropdown-search-1123.yml'),'utf8');
 assert.match(m,/if\(base!==fs.readFileSync\("dist\/engine\.js","utf8"\)\)throw Error/);
 for(const p of ['src/engine/staff/24_coaches.js','src/engine/matches/06_game.js','src/modules.json'])assert.equal(classify([entry('src/ui/staff/34_staff.js'),entry(p)],options).mode,'full');
});

test('only the exact one-time A.player default assignment may admit40 outside the UI allowlist',()=>{
 const old=Buffer.from("if(UI.sheet!==+v)UI.ptab=(UI.tab==='staff'&&curSub('staff')==='train'&&(UI.it||{}).mg_staff_train==='dev'&&G.players[+v]&&G.players[+v].team===G.user)?'dev':(G.fa&&G.fa.open&&!G.fa.closed&&G.fa.pool.includes(+v)&&G.players[+v]&&G.players[+v].team==null)?'sum':G.players[+v]&&!G.players[+v].prospect&&!G.players[+v].fdPool?'abil':'sum';"),next=Buffer.from("if(UI.sheet!==+v)UI.ptab=(UI.tab==='staff'&&curSub('staff')==='train'&&(UI.it||{}).mg_staff_train==='dev'&&G.players[+v]&&G.players[+v].team===G.user)?'dev':'abil';");
 const before=Buffer.concat([Buffer.from('otherHandler();\n'),old,Buffer.from('\nafterHandler();\n')]);
 const after=Buffer.concat([Buffer.from('otherHandler();\n'),next,Buffer.from('\nafterHandler();\n')]);
 assert.equal(exactPlayerDefaultChange(before,after),true);
 const exact=exactPlayerDefaultChange(before,after),action=entry('src/ui/actions/40_actions.js');
 assert.equal(classify([action],{...options,playerDefaultExact:exact}).mode,'ui');
 for(const flag of [false,undefined,'true'])assert.equal(classify([entry(ui),action],{...options,playerDefaultExact:flag}).mode,'full');
 for(const status of ['A','D','R100','T'])assert.equal(classify([entry(ui),{...action,status}],{...options,playerDefaultExact:true}).mode,'full');
 assert.equal(classify([action,entry('src/engine/players/01_players.js')],{...options,playerDefaultExact:true}).mode,'full');
 for(const candidate of [before,Buffer.from(before.toString().replace("G.players[+v].team==null)?'sum':","G.players[+v].team==null)?'abil':")),Buffer.from(before.toString().replaceAll("'sum'","'abil'")),Buffer.concat([after,Buffer.from(' ')]),Buffer.from(after.toString().replace('otherHandler();','otherHandler(1);')),Buffer.from(after.toString().replace("?'dev':","?'abil':")),Buffer.concat([after,next])])assert.equal(exactPlayerDefaultChange(before,candidate),false);
 for(const wrongBase of [after,Buffer.concat([before,old]),Buffer.concat([before,next]),Buffer.from(before.toString().replace('afterHandler();','changedHandler();'))])assert.equal(exactPlayerDefaultChange(wrongBase,after),false);
 assert.equal(exactPlayerDefaultChange(before.toString(),after),false);
});
test('the one-time profile default proof reads validated exact base and head Git blobs only',()=>{
 const old=Buffer.from("if(UI.sheet!==+v)UI.ptab=(UI.tab==='staff'&&curSub('staff')==='train'&&(UI.it||{}).mg_staff_train==='dev'&&G.players[+v]&&G.players[+v].team===G.user)?'dev':(G.fa&&G.fa.open&&!G.fa.closed&&G.fa.pool.includes(+v)&&G.players[+v]&&G.players[+v].team==null)?'sum':G.players[+v]&&!G.players[+v].prospect&&!G.players[+v].fdPool?'abil':'sum';"),next=Buffer.from("if(UI.sheet!==+v)UI.ptab=(UI.tab==='staff'&&curSub('staff')==='train'&&(UI.it||{}).mg_staff_train==='dev'&&G.players[+v]&&G.players[+v].team===G.user)?'dev':'abil';"),base='1'.repeat(40),head='2'.repeat(40),calls=[];
 const git=args=>{calls.push(args);return args[1].startsWith(base+':')?old:next;};
 assert.equal(playerDefaultProofAtRefs('/repo',base,head,git),true);
 assert.deepEqual(calls,[['show',base+':src/ui/actions/40_actions.js'],['show',head+':src/ui/actions/40_actions.js']]);
 calls.length=0;assert.equal(playerDefaultProofAtRefs('/repo','main',head,git),false);assert.equal(calls.length,0);
 assert.equal(playerDefaultProofAtRefs('/repo',base,head,()=>{throw Error('missing exact blob');}),false);
 assert.equal(playerDefaultProofAtRefs('/repo',base,head,args=>args[1].startsWith(base+':')?Buffer.concat([old,Buffer.from('different G handler')]):next),false);
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../check-ui-ci-scope.cjs'),'utf8');
 assert.ok(source.includes('playerDefaultProofAtRefs(root,base,head)'));
 assert.ok(!source.slice(source.indexOf('const PRODUCTION='),source.indexOf('function safePath')).includes('src/ui/actions/40_actions.js'));
});

test('reviewed unified profile and entry scrolling paths retain exact UI-only routing',()=>{
 const production=['src/ui/players/35_full_player_profile.js','src/ui/players/39_player_sheet.js','src/css/players/76_roster_management.css'];
 const native=['tools/check-public-rosters-1124.cjs','tools/check-player-status-assets-1123.cjs'];
 for(const path of production){
  assert.equal(classify([entry(path)],options).mode,'ui',path);
  for(const checker of native)assert.equal(classify([entry(path),entry(checker)],options).mode,'ui',checker);
  for(const protectedPath of ['src/engine/matches/06_game.js','src/core/math.mjs','src/modules.json','tools/build.cjs'])assert.equal(classify([entry(path),entry(protectedPath)],options).mode,'full',protectedPath);
  assert.equal(classify([entry(path),entry('src/ui/actions/40_actions.js')],options).mode,'full','40 has no broad file approval');
  assert.equal(classify([entry(path),entry('tools/check-unreviewed-profile.cjs')],options).mode,'full','unknown tests retain full CI');
 }
});
test('reviewed profile and entry native gates remain executed by existing UI workflows',()=>{
 const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'../..');
 const release=fs.readFileSync(path.join(root,'tools/check-ui-release-1122.sh'),'utf8');
 assert.ok(release.includes('node tools/check-fa-grade-reason-1122.cjs'),'all eligible UI routes keep the persistent own/FA/foreign/amateur/founding guard cases');
 const profiles=fs.readFileSync(path.join(root,'.github/workflows/management-dropdown-search-1123.yml'),'utf8');
 assert.ok(profiles.includes("'src/ui/players/39_player_sheet.js'"));assert.ok(profiles.includes('node tools/check-player-status-assets-1123.cjs'));
 const roster=fs.readFileSync(path.join(root,'.github/workflows/public-rosters-1124.yml'),'utf8');
 for(const file of ['src/ui/players/36_roster_tab.js','src/css/players/76_roster_management.css','tools/check-public-rosters-1124.cjs'])assert.ok(roster.includes("'"+file+"'"),file);
 assert.ok(roster.includes('run: node tools/check-public-rosters-1124.cjs'),'real entry selection/scroll/request checks remain an independent gate');
});

// Photo recolor may change these exact UI data/generator paths, never sibling inputs.
test('FACE21 photo route requires exact paths and keeps mixed or unknown inputs full',()=>{
 const prod='src/ui/assets/00m_faces_v21_data.js';
 const support=['tools/check.sh','tools/test/check-command-shard.test.cjs','tools/gen-faces-v21.py','tools/data/face21-neutral-photo-1124.json','tools/check-face21-photo-recolor-1124.cjs','tools/check-face21-photo-resolver-1124.cjs','tools/check-face21-photo-ui-1124.cjs','docs/design/expansion-uniform-asset-request-1124.md','docs/updates/2026-11-24-expansion-photo.md','docs/updates/2026-11-24-expansion-photo-pc.png','docs/updates/2026-11-24-expansion-photo-320.png'];
 assert.equal(classify([entry(prod),...support.map(p=>entry(p,'A'))],options).mode,'ui');
 for(const p of ['tools/gen-faces-v23.py','tools/data/other.json','tools/data/face21-neutral-photo-1124.json.bak','src/ui/assets/00other_data.js','docs/updates/other.md','docs/updates/other.png','src/engine/players/01_players.js','src/core/math.mjs','src/modules.json','src/worker/other.js','assets/v21/anything.webp','tools/build.cjs','tools/lib/sources.cjs','tools/package.json'])assert.equal(classify([entry(prod),entry(p)],options).mode,'full',p);
 for(const event of ['push','workflow_dispatch'])assert.equal(classify([entry(prod),...support.map(p=>entry(p))],{...options,event}).mode,'full');
 for(const status of ['D','R100','C100','T'])assert.equal(classify([entry(prod),entry(support[0],status)],options).mode,'full');
 assert.equal(classify([entry(prod)],{...options,requiredPresent:false}).mode,'full');
 const fs=require('node:fs'),path=require('node:path'),release=fs.readFileSync(path.join(__dirname,'../check-ui-release-1122.sh'),'utf8');
 for(const c of ['python3 tools/gen-faces-v21.py','git diff --exit-code -- src/ui/assets/00m_faces_v21_data.js','check-face21-photo-recolor-1124.cjs','check-face21-photo-resolver-1124.cjs','check-face21-photo-ui-1124.cjs'])assert.ok(release.includes(c),c);
 assert.ok(release.indexOf('check-fa-former-uniform-1122.cjs')<release.indexOf('check-face21-photo-recolor-1124.cjs'));
});
