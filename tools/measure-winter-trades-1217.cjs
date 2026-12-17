'use strict';
/* 12-17 winter AI-AI trade measurement (cafe: a rebuilding AI club traded the star FA it had just signed, and old fan favourites, on one January day).
   Plays a seeded game from its start to opening day with the headless daily step (tools/lib/headless-season.cjs) and lists every AI-AI trade.
   Modes: jan    plain new game (January start, like a roster-file start: the start world's own FA contracts carry no trade lock)
          win    단장 취임 winter start (late October): in-game FA signings get the FA lock
          roster win, but on 1월 1일 every FA lock is removed as a roster file would leave it; an engine with rsFaLockMark (22i) then marks the file's FA moves
   Usage: node tools/measure-winter-trades-1217.cjs <engine.js> <mode> <seed>   -> one JSON line
          node tools/measure-winter-trades-1217.cjs --table <file.jsonl>...      -> summary table per engine label */
const fs=require('node:fs'),H=require('./lib/headless-season.cjs');
if(process.argv[2]==='--table'){
  const rows=process.argv.slice(3).flatMap(f=>fs.readFileSync(f,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l)));
  const key=r=>r.label+' | '+r.mode; const G={};
  for(const r of rows)(G[key(r)]=G[key(r)]||[]).push(r);
  const out=[];
  for(const [k,L] of Object.entries(G)){ const s=f=>L.reduce((a,r)=>a+f(r),0);
    out.push({run:k,seeds:L.map(r=>r.seed).join(','),trades:s(r=>r.n),'ovr65+':s(r=>r.top65),top30:s(r=>r.top30),'30s 8억+ 다년':s(r=>r.vet),'새 대형FA':s(r=>r.newBig),'인기72+':s(r=>r.pop),
      '11-12월':s(r=>r.mo.w1),'1월':s(r=>r.mo.jan),'2-3월':s(r=>r.mo.late),'하루 최다':Math.max(...L.map(r=>r.maxDay)),locked:s(r=>r.marked||0)}); }
  console.table(out); process.exit(0);
}
const [eng,mode='jan',seedS='11',label]=process.argv.slice(2), seed=+seedS;
const start=mode==='jan'?"newGame(6);":"newGame(6,{real:true});";
const play=H.play.replace("newGame(6); mark('newGame');",start+" mark('newGame');").replace(/fdStart\(\);[^\n]*\n/,"G.tut={done:true,step:99};\n");
const body=String.raw`${H.rng}
const mark=()=>{}, finish=()=>null, NEW_GAME_ONLY=false;
${play}
const top30=new Set(Object.values(G.players).filter(p=>p.team!=null&&!p.foreign&&!p.ys).sort((a,b)=>ovr(b)-ovr(a)).slice(0,30).map(p=>p.id));
const big=p=>!!p.faC&&p.lastFA!=null&&stoveY()-p.lastFA<=1&&stoveY()>=p.lastFA&&(p.sal||0)*Math.max(1,p.cyrs||p.yrs||1)>=3000;
const reg=p=>[G.year,G.year-1].some(y=>{ const h=seasonTotal(p,y,'1군',true); return h&&((h.pa||0)>=250||(h.outs||0)>=240); });
const out={n:0,top65:0,top30:0,vet:0,newBig:0,pop:0,mo:{w1:0,jan:0,late:0},days:{},list:[]};
const seen=new Set((G.lgTrades||[]).map(t=>t.y+':'+t.d+':'+(t.ag||[]).join(',')));
let stripped=false;
const look=()=>{ for(const t of (G.lgTrades||[])){ const k=t.y+':'+t.d+':'+(t.ag||[]).join(','); if(seen.has(k))continue; seen.add(k); if(t.a===G.user||t.b===G.user)continue;
  out.n++; const m=dobj(t.d).m; if(m>=10)out.mo.w1++; else if(m===1)out.mo.jan++; else out.mo.late++; out.days[t.d]=(out.days[t.d]||0)+1;
  const ids=[...(t.ag||[]),...(t.bg||[])], ps=ids.map(id=>G.players[id]).filter(Boolean);
  for(const p of ps){ const o=ovr(p); if(o>=65)out.top65++; if(top30.has(p.id))out.top30++; if(p.age>=30&&(p.sal||0)>=800&&(p.yrs||0)>=2)out.vet++; if(big(p))out.newBig++; if(plPop(p)>=72&&reg(p))out.pop++; }
  out.list.push(dmd(t.d)+' '+tshort(t.b)+'→'+tshort(t.a)+': '+(t.an||[]).join('/')+' ⇄ '+(t.bn||[]).join('/')+' ['+ps.filter(p=>(t.ag||[]).includes(p.id)).map(p=>p.age+'세 '+ovr(p).toFixed(0)+' '+money(p.sal)+(big(p)?' 새FA':'')+(plPop(p)>=72?' 인기':'')).join(', ')+']'); } };
let n=0; while(!(period()==='season'&&G.day>=G.cal.open)&&n++<420){
  if(MODE==='roster'&&!stripped&&dobj(G.day).m===1){ stripped=true; let k=0; for(const p of Object.values(G.players))if(p.faTrY!=null||p.faT){ delete p.faTrY; delete p.faT; k++; } out.stripped=k; if(typeof rsFaLockMark==='function')out.marked=rsFaLockMark(); }
  if(!step())break; look(); }
out.maxDay=Math.max(0,...Object.values(out.days)); delete out.days; out.year=G.year;
return out;`;
const r=new Function('SEED','MODE',fs.readFileSync(eng,'utf8')+body)(seed,mode);
console.log(JSON.stringify({label:label||eng,mode,seed,...r}));
