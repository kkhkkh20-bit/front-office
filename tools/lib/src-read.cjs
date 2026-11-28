/* Read a source file by its path, also after it was split into parts (tools/data/split-map.json, owner 11-28 refactor).
   readSrc(root, rel) returns the file text, or the parts joined exactly as build.cjs joins them (no separator).
   readAbs(absPath, enc) does the same for an absolute path inside this repo (drop-in for fs.readFileSync(p,'utf8')). */
const fs=require('node:fs'),path=require('node:path');
const REPO=path.resolve(__dirname,'..','..');
let MAP=null;
const slash=s=>s.split(path.sep).join('/');
function splitMap(root){ if(!MAP){ const f=path.join(root||REPO,'tools/data/split-map.json'); MAP=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):{}; } return MAP; }
function readSrc(root,rel){ const f=path.join(root,rel); if(fs.existsSync(f))return fs.readFileSync(f,'utf8'); const parts=splitMap(root)[slash(rel)]; if(!parts)throw new Error('source not found: '+rel); return parts.map(p=>fs.readFileSync(path.join(root,p),'utf8')).join(''); }
function readAbs(abs,enc){ if(fs.existsSync(abs))return fs.readFileSync(abs,enc||'utf8'); return readSrc(REPO,slash(path.relative(REPO,abs))); }
module.exports={readSrc,readAbs,splitMap};
