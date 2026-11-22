const {test}=require('node:test');
const assert=require('node:assert/strict');
const {classify,terminalPass,parseChanges,engineAtRef}=require('../check-ui-ci-scope.cjs');
const ui='src/ui/contracts/06_fa.js';
const options={event:'pull_request',requiredPresent:true};
const entry=(path,status='M')=>({path,status});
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
 for(const command of ['check-remove-list-search-1122.cjs','check-fa-grade-reason-1122.cjs','check-fa-former-uniform-1122.cjs','check-experience.cjs','check-touch.cjs','check-face-cooldown.cjs','W=1366 node tools/check-ui.js','W=390 node tools/check-ui.js'])assert.ok(checks.includes(command),command);
 assert.match(checks,/set -euo pipefail/);assert.ok(!checks.includes('|| true'));
});
