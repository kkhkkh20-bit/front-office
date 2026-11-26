/* Refresh tools/data/rule-test-seconds.json from downloaded CI logs of the 32 'rules (n)' jobs.
   Usage: node tools/rule-timings-update.cjs <log files...>
   Each rule line is '<ISO time>Z 통과  <name>' (or 실패); a test's seconds = gap to the previous rule line in the same log
   (the first test also carries the shared setup, measured from 'node tools/check-logic.js'). Keys: FNV-1a of the name, as check-logic.js. */
const fs=require('node:fs'),path=require('node:path');
const fnv=n=>{ let h=2166136261>>>0; for(let i=0;i<n.length;i++){ h^=n.charCodeAt(i); h=Math.imul(h,16777619)>>>0; } return h.toString(16); };
let argv=process.argv.slice(2); const browser=argv[0]==='--browser'; if(browser)argv=argv.slice(1);
const files=argv; if(!files.length){ console.error('usage: node tools/rule-timings-update.cjs [--browser] <job logs...>'); process.exit(1); }
const out={};
if(browser){ /* browser-and-sim (n) logs: seconds from each '[check-shard i/6] SELECT <script>' line to the next shard line, summed per script */
  for(const f of files){ let cur=null;
    for(const line of fs.readFileSync(f,'utf8').split('\n')){ const m=/^(\d{4}-\d\d-\d\dT[\d:.]+)Z (.*)$/.exec(line); if(!m)continue; const t=Date.parse(m[1]+'Z'), s=/^\[check-shard \d\/6\] (SELECT|SKIP) (\S+)/.exec(m[2]);
      if(!s&&!/##\[group\]Run actions\/upload-artifact|Post job cleanup/.test(m[2]))continue; if(cur){ out[cur.k]=(out[cur.k]||0)+(t-cur.t)/1000; } cur=s&&s[1]==='SELECT'&&/^(?:tools|tests\/tools)\/check-/.test(s[2])?{k:s[2],t}:null; } }
  for(const k in out)out[k]=Math.max(1,Math.round(out[k]));
  const n=Object.keys(out).length; if(n<50){ console.error(`only ${n} scripts found; pass all 6 browser-and-sim job logs`); process.exit(1); }
  const file=path.join(__dirname,'data','browser-check-seconds.json'); fs.writeFileSync(file,JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a],[b])=>a<b?-1:a>b?1:0))));
  console.log(`${n} scripts, ${Math.round(Object.values(out).reduce((a,b)=>a+b,0)/60)} min -> ${path.relative(process.cwd(),file)}`); process.exit(0); }
for(const f of files){ let prev=null;
  for(const line of fs.readFileSync(f,'utf8').split('\n')){ const m=/^(\d{4}-\d\d-\d\dT[\d:.]+)Z (.*)$/.exec(line); if(!m)continue; const t=Date.parse(m[1]+'Z'), body=m[2];
    if(prev==null&&body.includes('node tools/check-logic.js')){ prev=t; continue; }
    const r=/^(?:통과|실패) {2}(.*)$/.exec(body); if(!r)continue; if(prev!=null)out[fnv(r[1])]=Math.max(1,Math.round((t-prev)/1000)); prev=t; } }
const n=Object.keys(out).length; if(n<1000){ console.error(`only ${n} tests found; pass all 32 rules job logs`); process.exit(1); }
const file=path.join(__dirname,'data','rule-test-seconds.json');
fs.writeFileSync(file,JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a],[b])=>a<b?-1:a>b?1:0))));
console.log(`${n} tests, ${Math.round(Object.values(out).reduce((a,b)=>a+b,0)/60)} min -> ${path.relative(process.cwd(),file)}`);
