/* Read a source file by its path, also after it was split into parts (tools/data/split-map.json, owner 11-28 refactor).
   readSrc(root, rel) returns the file text, or the parts joined exactly as build.cjs joins them (no separator). */
const fs=require('node:fs'),path=require('node:path');
let MAP=null;
function splitMap(root){ if(!MAP){ const f=path.join(root,'tools/data/split-map.json'); MAP=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):{}; } return MAP; }
function readSrc(root,rel){ const f=path.join(root,rel); if(fs.existsSync(f))return fs.readFileSync(f,'utf8'); const parts=splitMap(root)[rel]; if(!parts)throw new Error('source not found: '+rel); return parts.map(p=>fs.readFileSync(path.join(root,p),'utf8')).join(''); }
module.exports={readSrc,splitMap};
