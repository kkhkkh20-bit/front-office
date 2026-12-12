/* Fail before a long rule run when a merge drops a shared fixture or repeats a deployed note. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {createRequire}=require('node:module'),acorn=require('acorn'),walk=require('acorn-walk');
function check(root=path.resolve(__dirname,'..')){
 const source=fs.readFileSync(path.join(root,'tools/check-logic.js'),'utf8'),ast=acorn.parse(source,{ecmaVersion:'latest'});
 const env=ast.body.flatMap(n=>n.type==='VariableDeclaration'?n.declarations:[]).find(d=>d.id.name==='env');
 assert(env?.init?.type==='NewExpression','rule environment missing');
 const template=env.init.arguments[1].right;assert(template?.type==='TemplateLiteral'&&template.quasis.length===1,'rule template shape');
 const rules=acorn.parse(template.quasis[0].value.cooked,{ecmaVersion:'latest',allowReturnOutsideFunction:true});
 for(const name of ['ovsPlateFixture','fob1212Pl','stx1212Fixture','tie1212World','tie1212Equal','tie1212Win'])assert.equal(rules.body.filter(n=>n.type==='FunctionDeclaration'&&n.id.name===name).length,1,name+' must be defined once at rule-template scope');
 for(const name of ['EXP1212','ownerRealFixture']){const defs=rules.body.flatMap(n=>n.type==='VariableDeclaration'?n.declarations:[]).filter(d=>d.id.name===name);assert.equal(defs.length,1,name+' must be defined once at rule-template scope');assert.equal(defs[0].init.type,'ArrowFunctionExpression',name+' must be a callable fixture');}
 walk.simple(rules,{CallExpression(n){assert(n.callee.type!=='Identifier'||n.callee.name!=='playStylesVisible','obsolete trait API in a rule scenario');}});
 const bridge=ast.body.map(n=>n.type==='ExpressionStatement'?n.expression:null).find(n=>n?.type==='AssignmentExpression'&&n.left.object?.name==='globalThis'&&n.left.property?.name==='__siteTitle1212');
 assert(bridge,'title-patch host bridge missing');
 const factory=vm.runInNewContext('('+source.slice(bridge.right.start,bridge.right.end)+')',{require:createRequire(path.join(root,'tools/check-logic.js'))});assert.equal(typeof factory().titlePatchNew,'function','title patch renderer bridge');
 const patch=acorn.parse(fs.readFileSync(path.join(root,'src/ui/media/75_patch_notes.js'),'utf8'),{ecmaVersion:'latest'});
 const entries=patch.body.flatMap(n=>n.type==='VariableDeclaration'?n.declarations:[]).find(d=>d.id.name==='PATCH').init.elements;
 const ids=entries.map(e=>e.properties.find(p=>p.key.name==='id')?.value.value),seen=new Map();
 for(const id of ids){assert.equal(typeof id,'string');seen.set(id,(seen.get(id)||0)+1);}
 for(const[id,n]of seen)assert(n===1||id==='2026-11-17-photo'&&n===2,'duplicate patch id: '+id); // Two different old photo notices intentionally retain their deployed id.
 for(const id of ['2026-12-12-roster-origin','2026-12-12-roster-easy'])assert.equal(seen.get(id),1,id+' must remain unique');
 return {fixtures:8,patchEntries:ids.length};
}
module.exports=check;
if(require.main===module){try{console.log('PASS rule harness',check());}catch(e){console.error(e.message);process.exitCode=1;}}
