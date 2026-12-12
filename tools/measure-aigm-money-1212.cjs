/* Uses the real delegated daily runner, serial seeds and real season boundaries. */
const cp=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const r=cp.spawnSync(process.execPath,[path.join(__dirname,'measure-longrun-1212.cjs'),'--seeds','11,22,33','--seasons','5','--extension','tools/lib/aigm-money-1212-measure.js','--out','docs/claude/aigm-money-1212-data.json',...process.argv.slice(2)],{cwd:root,stdio:'inherit',env:process.env});process.exit(r.status??1);
