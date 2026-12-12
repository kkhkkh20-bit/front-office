/* Measurement for carry-foreign-1212 (budget carryover + foreign/Asia-quota pool quality).
   Runs one seeded game (same auto setup as check-same-output) through N winters and writes JSON:
     settle[]: per club at each settlement: unspent 영입/연봉/운영 (b3last), next year's 영입 base, carry fields
     market[]: foreign market candidates at Dec 1 / Dec 20 / Jan 20 (ovr, kind, bat/pitch, ask, source)
     roster[]: rostered 용병/아시아 ovr at season end (median foreign starter) and at the next opening (winter signings)
     war[]:    league top-10 / top-30 WAR and the foreign share per season
   Usage: SEED=11 YEARS=3 ENGINE=dist/engine.js OUT=out.json node tools/measure-carry-foreign-1212.cjs */
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js');
const SEED=+(process.env.SEED||11),YEARS=+(process.env.YEARS||3),OUT=process.env.OUT||`measure-${SEED}.json`;
const RUNNER=String.raw`
let value=SEED|0;FO_RNG=()=>{value|=0;value=value+0x6D2B79F5|0;let t=Math.imul(value^value>>>15,1|value);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
DEMO.on=false; newGame(6);
fdStart(); fdAdvance(false); let g=0; while(G.fd&&!G.fd.done&&g++<500)fdAdvance(true); G.tut={done:true,step:99};
hireMgr(G.mmarket[0].id,3); G.medSet=true;
for(const id of [...(G.fmarket||[])]){ const p=G.players[id]; try{ if(p&&!foreignCheck(G.user,p))signForeign(G.user,id); }catch(e){} }
G.auto={sal:true,fre:true,mgr:true,tro:true,raid:true}; G.scoutAuto=true; try{ G.deleg=Object.fromEntries(Object.keys(EV_NAME).map(k=>[k,1])); }catch(e){}
const replyFA=()=>{for(let i=0;i<(G.fa?.pool?.length||0)*2+2;i++){const x=faFinalWait();if(x){const turn=x.q.turn||0;faFinalAnswer(x.p.id,'keep');const after=faFinalRecord(x.p.id);if(after&&(after.q.turn||0)===turn)faFinalAnswer(x.p.id,'drop');continue;}const ll=faLastLookWait();if(ll){faLastLookDrop(ll.p.id);continue;}break;}};
const step=()=>{ G.live=null; G.res=null; G.stops=[]; G.matchAwait=null;
  for(const e of (G.evs||[]))if(!e.done)try{ evPick(e.id,e.def??0,true); }catch(x){ e.done=true; }
  if(G.iv&&!G.iv.done){ let k=0; while(!G.iv.done&&k++<9)ivAnswer(0); } if(G.offers&&G.offers.length)try{ answerOffer(G.offers[0].id,false); }catch(x){}
  if(G.draft&&!G.draft.done)try{ advanceDraft(false); }catch(x){}
  (G.comp||[]).forEach(c=>{ try{ if(c.stage!=='done')compAuto(c); }catch(x){} }); try{ if(rosterN(G.user)>ROSTER_MAX)trimRoster(G.user,ROSTER_MAX); }catch(x){}
  if(!G.mgr[G.user]&&(G.mmarket||[]).length){ try{ hireMgr(G.mmarket[0].id,3); }catch(x){} }
  replyFA(); const d0=G.day; advance('day'); return G.day!==d0; };
const out={seed:SEED,settle:[],market:[],roster:[],war:[],b3:[]};
const o1=x=>Math.round(x*10)/10;
const fRows=()=>Object.values(G.players).filter(p=>p.team!=null&&p.foreign&&!p.ret);
const rosterSnap=tag=>{ const L=fRows().map(p=>({t:p.team,k:p.foreign==='아시아'?'A':'Y',P:p.isP?1:0,o:o1(ovr(p)),id:p.id,sal:p.sal||0})); out.roster.push({tag,y:G.year,d:G.day,L}); };
const mktSnap=tag=>{ const L=(G.fmarket||[]).map(id=>G.players[id]).filter(p=>p&&p.team==null).map(p=>({k:p.foreign==='아시아'?'A':'Y',P:p.isP?1:0,o:o1(ovr(p)),ask:p.ask||0,src:p.fsrc||'',fl:p.flaw||'',fpt:p.fpt?1:0})); out.market.push({tag,y:G.year,d:G.day,L}); };
const warSnap=y=>{ const M=[]; for(const p of Object.values(G.players)){ let w=0,n=0; for(const h of p.hist||[]){ if(h.y!==y||h.lvl!=='1군'||h.y2)continue; try{ w+=warOf(h,p); n++; }catch(e){} } if(n)M.push({id:p.id,w:Math.round(w*100)/100,f:p.foreign?(p.foreign==='아시아'?'A':'Y'):''}); } M.sort((a,b)=>b.w-a.w); out.war.push({y,top:M.slice(0,30)}); };
const settleSnap=y=>{ for(const t of G.teams){ const L=t.b3last; if(!L||L.y!==y)continue; out.settle.push({y,tid:t.id,me:t.id===G.user,indie:!!t.indie,owner:t.owner,s:L.s,p:L.p,o:L.o,carry:L.carry,lean:L.lean||0,cutS:L.cutS,cutP:L.cutP}); } };
const b3Snap1=()=>{ for(const t of G.teams){ const r=t.b3; if(!r)continue; out.b3.push({fy:r.fy,tid:t.id,indie:!!t.indie,owner:t.owner,sign:r.sign,fab:r.fab||0,room:r.room,line:r.line,pay0:r.pay0,carry:r.carry,lean:r.lean||0,T:r.T}); } };
const y0=G.year; const done={};
/* top-up candidates (fPoolTop, carry-foreign-1212 engines only): record each one when made and where he went by the next opening */
out.topup=[]; if(typeof fPoolTop==='function'){ const f0=fPoolTop; fPoolTop=function(){ const before=new Set(G.fmarket||[]); const r=f0(); for(const id of G.fmarket||[])if(!before.has(id)){ const p=G.players[id]; if(p&&p.fpt)out.topup.push({id,y:G.year,d:G.day,m:dobj(G.day).m,k:p.foreign==='아시아'?'A':'Y',o:o1(ovr(p)),ask:p.ask||0}); } return r; }; }
const topClose=()=>{ for(const x of out.topup)if(x.to==null){ const p=G.players[x.id]; x.to=p&&p.team!=null?(p.team===G.user?'user':'ai'):'none'; x.days=p&&p.team!=null&&p.fday!=null?null:null; } };
/* winter supply: every agency/scout candidate seen on the market during the offseason with ovr >= rostered median + 2 (same bar as fPoolTop), and where he went */
const msMedOf=k=>{ const a=fRows().filter(p=>p.foreign===k).map(p=>ovr(p)).sort((x,y)=>x-y); return a.length?a[Math.floor(a.length/2)]:null; };
const sup={}; out.supply=[];
const supTrack=()=>{ const per=period(); if(per==='season')return; const wk=dobj(G.day).m>=10?G.year:G.year-1; const W=sup[wk]||(sup[wk]={wk,bar:{'용병':(msMedOf('용병')??99)+2,'아시아':(msMedOf('아시아')??99)+2},seen:{}});
  for(const id of G.fmarket||[]){ const p=G.players[id]; if(!p||p.team!=null||W.seen[id])continue; const o=ovr(p); if(o>=W.bar[p.foreign])W.seen[id]={k:p.foreign==='아시아'?'A':'Y',o:o1(o),ask:p.ask||0,fpt:p.fpt?1:0,d:G.day}; } };
const supClose=wk=>{ const W=sup[wk]; if(!W)return; const L=Object.entries(W.seen).map(([id,x])=>{ const p=G.players[id]; return {...x,to:p&&p.team!=null?(p.team===G.user?'user':'ai'):'none'}; }); out.supply.push({wk,bar:W.bar,L}); delete sup[wk]; };
const once=(k,f)=>{ if(done[k])return; done[k]=1; try{ f(); }catch(e){ out.err=(out.err||[]).concat(k+': '+String(e&&e.message||e).slice(0,120)); } };
let n=0;
while(G.year<y0+YEARS||!(period()==='season'&&G.day>=G.cal.open)){ if(n++>3000)break;
  const D=dobj(G.day), y=G.year;
  if(G.ps&&G.ps.done)once('ps'+y,()=>{ rosterSnap('end'); warSnap(y); });
  if(G.last&&G.last.y===y)once('set'+y,()=>settleSnap(y));
  if(D.m===12&&D.d>=1)once('m1'+y,()=>{ mktSnap('dec1'); b3Snap1(); });
  if(D.m===12&&D.d>=20)once('m2'+y,()=>mktSnap('dec20'));
  if(D.m===1&&D.d>=20)once('m3'+y,()=>mktSnap('jan20'));
  supTrack();
  if(period()==='season'&&G.day>=G.cal.open&&G.year>y0)once('op'+y,()=>{ rosterSnap('open'); supClose(G.year-1); topClose(); });
  if(!step()){ const bl=typeof blocker==='function'?blocker():null; out.stuck=G.year+' '+dmd(G.day)+(bl?' · '+String(bl).slice(0,120):''); break; }
}
return out;`;
const src=fs.readFileSync(ENGINE,'utf8'); const t=Date.now();
const res=new Function('SEED','YEARS',src+RUNNER)(SEED,YEARS);
fs.writeFileSync(OUT,JSON.stringify(res)); console.log(`seed ${SEED} done in ${((Date.now()-t)/1000).toFixed(0)}s -> ${OUT}`);
