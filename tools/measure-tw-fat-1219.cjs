/* Two-way batting days vs fatigue (cafe 23152152, 12-19). Plants one 이도류 (rotation #2, a strong bat so he always beats the DH) per club on
   opening day (clubs that already have one are left out), in three groups by club index: hi (회복력 75, 내구성 high), avg (회복력 50, his own 내구성), lo (회복력 30, 내구성 low), and plays the
   regular season with the real daily flow. TW_SD/TW_ND force the plan (등판일 타석 / 다음 날 지명타자) for every club (1 = 출장, 0 = 쉼).
   Per group: share of the club's games (he healthy) where he bats, mean fatigue on game days, injuries, his DH-fatigue line.
   Use: bash build.sh --engine-out dist/engine.js; SEEDS=11,22,33 TW_SD=1 TW_ND=1 node tools/measure-tw-fat-1219.cjs  (ENGINE=<engine.js>) */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const ENGINE = path.resolve(process.env.ENGINE || path.join(ROOT, 'dist/engine.js'));
const H = require('./lib/headless-season.cjs');
const seeds = String(process.env.SEEDS || '11').split(',').map(Number);
const body = H.measure + String.raw`
let n=0; const until=c=>{ while(!c()&&n++<2400){ if(!step())throw new Error('stuck '+dmd(G.day)); } };
until(()=>period()==='season'&&G.day>=G.cal.open);
const plan={sd:SD,nd:ND}; twPlanOf=()=>plan;
const TW={}, grp=['hi','avg','lo'];
const had=new Set((G.twIds||[]).map(id=>G.players[id]).filter(p=>p&&twIs(p)).map(p=>p.team)); /* a club with its own 이도류 already has him at DH: left out */
G.teams.forEach((t,i)=>{ const d=depth(t.id), p=d.sp[1]; if(!p||had.has(t.id))return; const g=grp[i%3];
  p.tw={m:'two',r:{con:80,pow:80,eye:75,spd:55,def:48,vit:55},pot:85,potB:80,pos:'RF',y0:G.year,hist:[],ch:{y:G.year,d:G.day,c:'two',by:'gm'}}; twReg(p);
  p.rx=Object.assign({},p.rx||{}); p.rx.rec=0; const rb=recV(p); p.rx.rec=(g==='hi'?75:g==='avg'?50:30)-rb; if(g==='hi')p.inj=.05; if(g==='lo')p.inj=.3;
  TW[p.id]={tid:t.id,g,games:0,ok:0,bat:0,fat:0,inj0:(p.injHist||[]).length,rec:recV(p),dur:twDurV(p),line:typeof twDHFat==='function'?twDHFat(p):TW_DH_FAT,starts:0,why:{},fats:[]}; }); let ERR=null;
const s0=simGame; simGame=function(day,hid,aid,ps,options){ const pre={}; for(const id in TW){ const p=G.players[id], w=TW[id]; if(p&&p.team===w.tid&&(p.team===hid||p.team===aid))pre[id]={fat:p.fat||0,h:healthy(p),e1:!!p.e1,line:typeof twDHFat==='function'?twDHFat(p):TW_DH_FAT,wk:fatigueWeekRest(p,day),ls:p.lastStart}; }
  const r=s0.apply(this,arguments); try{ if(r&&r.S&&!(options&&(options.sides||options.farm))&&!ps){ for(const id in pre){ const w=TW[id], k=r.S.h.tid===w.tid?'h':'a', s=r.S[k]; w.games++; if(!pre[id].h)continue; w.ok++; w.fat+=pre[id].fat;
      const pr=pre[id], b=s.start.some(x=>x.id===+id), st=s.sp&&s.sp.id===+id; if(b)w.bat++; if(st)w.starts++; w.fats.push(pr.fat);
      if(!b){ const k=!pr.e1?'2군':pr.fat>pr.line?'피로':pr.wk?'주간휴식':st?'등판일':pr.ls!=null&&day-pr.ls===1?'다음날':'기타'; w.why[k]=(w.why[k]||0)+1; } } } }catch(e){ ERR=String(e&&e.stack||e).slice(0,300); } return r; };
until(()=>(G.ps&&G.ps.started)||period()!=='season');
for(const id in TW){ const p=G.players[id]; TW[id].inj=p?(p.injHist||[]).length-TW[id].inj0:0; TW[id].team=p?p.team:null; }
if(ERR)console.error('ERR',ERR); return TW;`;
const src = fs.readFileSync(ENGINE, 'utf8');
const SD = +(process.env.TW_SD ?? 1), ND = +(process.env.TW_ND ?? 1);
const agg = {};
for (const seed of seeds) {
  const t0 = Date.now(); const TW = new Function('SEED', 'SD', 'ND', src + body)(seed, SD, ND);
  for (const w of Object.values(TW)) { const a = agg[w.g] = agg[w.g] || { n: 0, ok: 0, bat: 0, fat: 0, inj: 0, starts: 0, line: 0, rec: 0, dur: 0, why: {}, over45: 0 }; a.n++; for (const k in w.why) a.why[k] = (a.why[k] || 0) + w.why[k]; a.over45 += w.fats.filter(x => x > 45).length; a.ok += w.ok; a.bat += w.bat; a.fat += w.fat; a.inj += w.inj; a.starts += w.starts; a.line += w.line; a.rec += w.rec; a.dur += w.dur; }
  console.error(`seed ${seed} done ${Math.round((Date.now() - t0) / 1000)}s`);
}
console.log(`plan sd=${SD} nd=${ND} engine ${path.basename(ENGINE)} seeds ${seeds}`);
console.log('group  players  rec  dur  line  bat%(healthy games)  meanFat  starts/pl  injuries/pl');
for (const g of ['hi', 'avg', 'lo']) { const a = agg[g]; if (!a) continue;
  console.log(`${g.padEnd(5)} ${String(a.n).padStart(4)}  ${(a.rec / a.n).toFixed(0).padStart(4)} ${(a.dur / a.n).toFixed(0).padStart(4)} ${(a.line / a.n).toFixed(1).padStart(5)}  ${(a.bat / a.ok * 100).toFixed(1).padStart(6)}% (1군 ${(a.bat / (a.ok - (a.why['2군'] || 0)) * 100).toFixed(1)}%)  ${(a.ok / a.n).toFixed(0)} g  ${(a.fat / a.ok).toFixed(1).padStart(6)}  ${(a.starts / a.n).toFixed(1).padStart(5)}  ${(a.inj / a.n).toFixed(2)}  fat>45 ${(a.over45 / a.ok * 100).toFixed(1)}%  missed ${JSON.stringify(a.why)}`); }
