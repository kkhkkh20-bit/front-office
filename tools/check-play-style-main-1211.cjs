/* The deployed four styles are an ownership boundary, not recalibrated here. */
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict'),acorn=require('acorn'),walk=require('acorn-walk');
const base=process.env.TRAITS_MAIN||'origin/main';
const files=['src/engine/matches/46b_bip.js','src/engine/matches/46d_bip_stats.js','src/engine/matches/46f_pitch_stats.js','src/engine/matches/46e_pitch_engine.js','src/engine/players/48_sim_traits.js','src/engine/staff/47d_game_plan.js'];
for(const file of files)assert.equal(fs.readFileSync(file,'utf8'),cp.execFileSync('git',['show',base+':'+file],{encoding:'utf8',maxBuffer:10e6}),file+' must remain main');
function declaration(s,name){let found;walk.simple(acorn.parse(s,{ecmaVersion:'latest'}),{FunctionDeclaration(n){if(n.id.name===name)found=s.slice(n.start,n.end);}});assert.ok(found,name);return found;}
for(const [file,name] of [['src/engine/matches/06_game.js','outcome'],['src/engine/matches/06_game.js','injure0'],['src/engine/matches/46c_bip_phys.js','bpDraw']])assert.equal(declaration(fs.readFileSync(file,'utf8'),name),declaration(cp.execFileSync('git',['show',base+':'+file],{encoding:'utf8',maxBuffer:10e6}),name),name+' must remain main');
console.log('PASS deployed main batting/spray predicates, PA, pitch engine, approach and physical spray remain exact');
