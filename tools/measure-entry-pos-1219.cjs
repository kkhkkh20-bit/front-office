/* Lineup fit and walk streaks over a season (cafe 1165, 12-19). Plays SEEDS headless worlds from the 2026 setup to the end of the
   regular season with the real daily flow, and for every game reads the starting lineups (after the agreed game plan is applied)
   and the play-by-play:
   - out of group: a starter at C/1B/2B/3B/SS whose main position is an outfield one and whose experience there is under 50
     (or a non-catcher at C), with the path (manager lineup / rest replacement / agreed plan) and whether a fit player sat on the
     bench or waited on the farm.
   - walks: half innings with 4+ walks (BB, intentional included), per game, and the pitchers' control/fatigue in them.
   Use: bash build.sh --engine-out dist/engine.js; SEEDS=11,22,33 node tools/measure-entry-pos-1219.cjs
        PLAN=1 gives our club an agreed game plan (the manager's own plan) on opening day, as most players have one.
        DAYS=n stops after n days from opening. OUT=<file.json> writes the raw cases. */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const ENGINE = path.resolve(process.env.ENGINE || path.join(ROOT, 'dist/engine.js'));
const H = require('./lib/headless-season.cjs');
const seeds = String(process.env.SEEDS || '11').split(',').map(Number);
const body = H.measure + String.raw`
const IF=['C','1B','2B','3B','SS'], OF=['LF','CF','RF'];
const out={games:0,starts:0,bad:[],halves:0,bb4:[],bbHalf:{},walks:0,pa:0,teamGames:{}};
let pre=null;
const bad=(p,pos)=>{ if(!p||p.isP||!IF.includes(pos))return false; if(pos==='C')return p.pos!=='C'; return OF.includes(p.pos)&&((pexpOf(p)[pos]||0)<50); };
const fit=(p,pos)=>p&&!p.isP&&(p.pos===pos||subsOf(p).includes(pos));
const g0=gpApSet; gpApSet=function(S){ try{ pre={}; for(const k of ['h','a']){ const s=S[k]; if(!s)continue; let base=null; try{ base=depth(s.tid).ln; }catch(e){} pre[k]={base:base?Object.fromEntries(Object.entries(base).map(([q,p])=>[q,p.id])):null}; } }catch(e){} return g0.apply(this,arguments); };
const s0=simGame; simGame=function(day,hid,aid,ps,options){ const r=s0.apply(this,arguments); try{ if(r&&r.S&&!(options&&(options.sides||options.farm))&&!ps){ out.games++;
  for(const k of ['h','a']){ const s=r.S[k]; out.teamGames[s.tid]=(out.teamGames[s.tid]||0)+1; const used=new Set(s.start.map(x=>x.id));
    for(const x of s.start){ out.starts++; const p=G.players[x.id]; if(!bad(p,x.pos))continue;
      const benchFit=(s.bench||[]).filter(q=>q&&!used.has(q.id)&&healthy(q)&&fit(q,x.pos)).map(q=>q.name+'('+q.pos+')');
      const act=actOf(s.tid).filter(q=>!q.isP), farm=playersOf(s.tid).filter(q=>!q.isP&&!q.e1&&healthy(q)&&fit(q,x.pos)&&!q.ys);
      const b=pre&&pre[k]&&pre[k].base, path=s.gpLn?(b&&b[x.pos]===p.id?'plan=mgr':'plan'):(b&&b[x.pos]===p.id?'mgr':'rest/sub');
      out.bad.push({day:dmd(day),tid:s.tid,user:s.tid===G.user,pos:x.pos,name:p.name,ppos:p.pos,exp:pexpOf(p)[x.pos]||0,path,benchFit,farmFit:farm.length,
        dbg:'base '+JSON.stringify(b&&Object.fromEntries(Object.entries(b).map(([k,v])=>[k,(G.players[v]||{}).name])))+' start '+JSON.stringify(s.start.map(y=>y.pos+':'+y.n))+' twB '+(s.twB?s.twB.name:'-')+' DHof '+(b&&b.DH?(G.players[b.DH]||{}).name:''),sc:[p,...(s.bench||[])].filter(q=>q&&!q.isP).map(q=>q.name+'('+q.pos+') ps'+posScore(q,x.pos).toFixed(1)+' def'+defAt(q,x.pos).toFixed(1)+' off'+offV(q).toFixed(1)+' fp'+posFitPen(q,x.pos).toFixed(1)+' fm'+mgrForm(s.tid,q).toFixed(1)+' fwr'+(fatigueWeekRest(q,day)?1:0)+' h'+(healthy(q)?1:0)).join(' | '),actIF:act.filter(q=>['1B','2B','3B','SS'].includes(q.pos)).length,actC:act.filter(q=>q.pos==='C').length,actOF:act.filter(q=>OF.includes(q.pos)).length,act:act.length}); } }
  const half={}; for(const row of r.pbp||[]){ if(!Array.isArray(row))continue; if(typeof row[1]==='number'&&typeof row[3]==='string'){ out.pa++; if(row[3]==='BB'||row[3]==='IBB'){ out.walks++; (half[row[0]]=half[row[0]]||[]).push(row[2]); } } }
  const nh=Math.max(...(r.pbp||[]).map(x=>Array.isArray(x)?x[0]:0),0)+1; out.halves+=nh;
  for(const h in half){ const n=half[h].length; out.bbHalf[n]=(out.bbHalf[n]||0)+1; if(n>=4){ const pit=[...new Set(half[h])].map(id=>{ const q=G.players[id]; return q?{n:q.name,ctl:q.r.ctl,fat:Math.round(q.fat||0),role:q.role,ovr:Math.round(ovr(q))}:null; });
      const def=r.S[(+h)%2===0?'h':'a']; out.bb4.push({day:dmd(day),half:+h,n,tid:def.tid,user:def.tid===G.user,pit,offPos:def.start.filter(x=>bad(G.players[x.id],x.pos)).length}); } } } }catch(e){ out.err=String(e&&e.stack||e).slice(0,400); } return r; };
let n=0; const until=c=>{ while(!c()&&n++<2400){ if(!step())throw new Error('stuck '+dmd(G.day)); } };
until(()=>period()==='season'&&G.day>=G.cal.open);
if(PLAN){ try{ const L=gpNat(G.user); G.gplan={tid:G.user,mid:G.mgr[G.user].id,y:G.year,d:G.day,L,subV:1}; }catch(e){ out.planErr=String(e); } out.plan=!!G.gplan; }
const end=DAYS?G.day+DAYS:Infinity; until(()=>(G.ps&&G.ps.started)||period()!=='season'||G.day>=end);
out.user=G.user; return out;`;
const src = fs.readFileSync(ENGINE, 'utf8');
for (const seed of seeds) {
  const t0 = Date.now();
  const out = new Function('SEED', 'PLAN', 'DAYS', src + body)(seed, !!+process.env.PLAN, +process.env.DAYS || 0);
  const byPath = {}, byTeam = {};
  for (const b of out.bad) { byPath[b.path] = (byPath[b.path] || 0) + 1; const k = b.user ? 'user' : 'ai'; byTeam[k] = (byTeam[k] || 0) + 1; }
  const withBench = out.bad.filter(b => b.benchFit.length).length, withFarm = out.bad.filter(b => !b.benchFit.length && b.farmFit).length;
  const tg = Object.values(out.teamGames).reduce((a, b) => a + b, 0);
  console.log(`seed ${seed}: games ${out.games}, out-of-group IF starts ${out.bad.length} (${(out.bad.length / tg * 100).toFixed(2)}% of team-games) by path ${JSON.stringify(byPath)} by club ${JSON.stringify(byTeam)}; fit player on bench ${withBench}, only on farm ${withFarm}`);
  console.log(`  walks: ${out.walks}/${out.pa} PA (${(out.walks / out.pa * 100).toFixed(2)}%), half-innings with 4+ BB: ${out.bb4.length} of ${out.halves} (${(out.bb4.length / out.halves * 1000).toFixed(2)} per 1000), per team-game ${(out.bb4.length / tg * 100).toFixed(2)}%; dist ${JSON.stringify(out.bbHalf)} ${out.err ? 'ERR ' + out.err : ''} plan=${out.plan} (${((Date.now() - t0) / 1000) | 0}s)`);
  const ex = out.bad.slice(0, 6).map(b => `${b.day} ${b.user ? '우리' : 'AI' + b.tid} ${b.pos}<-${b.name}(${b.ppos},exp${b.exp}) ${b.path} bench[${b.benchFit.join(',')}] farm${b.farmFit} 1군 IF${b.actIF}/C${b.actC}/OF${b.actOF}/${b.act}`);
  if (ex.length) console.log('  e.g. ' + ex.join('\n       '));
  if (process.env.SC) for (const b of out.bad.slice(0, 3)) console.log('   ' + b.dbg);
  if (process.env.OUT) fs.writeFileSync(process.env.OUT.replace('.json', `_${seed}.json`), JSON.stringify(out));
}
