/* Measurement for agc-pool-1212 (overseas agency clients + Asia-quota level).
   One seeded game (same auto setup as measure-carry-foreign-1212) through YEARS winters; writes JSON:
     agc[]:  every Dec 1 (and Jan 1 / Feb 1 intro rounds), per agency: every client row (true ovr, shown estimate for the user, age, pos,
             KBO will, signable now, kind) and who has been introduced to the user / to AI clubs
     med[]:  rostered 용병 / 아시아 median ovr at that moment
     amkt[]: Asia-quota market candidates at Dec 1 / Jan 20 (ovr, age, pos, origin league, ask, type label if any)
     aRos[]: rostered Asia / 용병 at season end: ovr, role usage (PA / outs / GS), WAR, salary, years left
     intro[]: every agency introduction (user + AI) with the row's true ovr / will / kind at that moment
   Usage: SEED=11 YEARS=3 ENGINE=dist/engine.js OUT=out.json node tools/measure-agc-pool-1212.cjs */
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),ENGINE=process.env.ENGINE||path.join(ROOT,'dist/engine.js');
const SEED=+(process.env.SEED||11),YEARS=+(process.env.YEARS||3),OUT=process.env.OUT||`measure-agc-${SEED}.json`;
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
const o1=x=>x==null?null:Math.round(x*10)/10;
const out={seed:SEED,agc:[],med:[],amkt:[],aRos:[],intro:[],asiaN:[]};
const mzF=()=>Object.values(G.players).filter(p=>p.team!=null&&p.foreign&&!p.ret);
const mzMed=k=>{ const a=mzF().filter(p=>p.foreign===k).map(p=>ovr(p)).sort((x,y)=>x-y); return a.length?a[Math.floor(a.length/2)]:null; };
const mzPos=e=>{ try{ return wpsPos(e); }catch(x){ return e.P?'P':'?'; } };
const mzWill=e=>{ try{ return kboWillOf(e).v; }catch(x){ return null; } };
const mzAgc=tag=>{ out.med.push({tag,y:G.year,d:G.day,Y:o1(mzMed('용병')),A:o1(mzMed('아시아'))});
  const by={}; for(const e of rfRowsAll()){ const k=agcOf(e); (by[k]=by[k]||[]).push(e); }
  for(const a of AGC){ const L=(by[a.k]||[]).map(e=>{ let sh=null; try{ const v=wkView(G.user,e); if(v&&v.m!=null)sh=o1(v.m); }catch(x){}
      let why='x'; try{ why=e.pool?ovqWhy(G.user,e.i):ovqRosterWhy(e); }catch(x){}
      const introU=agcIntroduced(e.i,G.user)===a.k?1:0; let introAI=0; for(const t of G.teams)if(t.id!==G.user&&agcIntroduced(e.i,t.id))introAI++;
      return {i:e.i,why:why?String(why).slice(0,14):'',o:o1(wpsOvr(e)),sh,a:e.a,P:e.P?1:0,pos:mzPos(e),lg:e.lg,w:mzWill(e),ok:why?0:1,k:rfKind(e)==='아시아'?'A':'Y',pool:e.pool?1:0,iu:introU,ia:introAI,found:rfFound(e)?1:0}; });
    out.agc.push({tag,y:G.year,d:G.day,k:a.k,tier:a.tier,L}); } };
const mzAm=tag=>{ const L=(G.fmarket||[]).map(id=>G.players[id]).filter(p=>p&&p.team==null&&p.foreign==='아시아').map(p=>({o:o1(ovr(p)),a:p.age,P:p.isP?1:0,pos:p.pos,role:p.role,lv:p.prevLvl||'',ask:p.ask||0,ty:p.aqTy||'',pot:p.pot||null,src:p.fsrc||''})); out.amkt.push({tag,y:G.year,d:G.day,L}); };
const mzRos=y=>{ for(const p of mzF()){ let w=0,pa=0,outs=0,gs=0,gp=0; for(const h of p.hist||[]){ if(h.y!==y||h.lvl!=='1군'||h.y2)continue; try{ w+=warOf(h,p); }catch(e){} pa+=h.pa||0; outs+=h.outs||0; gs+=h.gs||0; gp+=h.g||0; }
    out.aRos.push({y,t:p.team,me:p.team===G.user?1:0,k:p.foreign==='아시아'?'A':'Y',P:p.isP?1:0,pos:p.pos,role:p.role,o:o1(ovr(p)),a:p.age,w:Math.round(w*100)/100,pa,outs,gs,gp,sal:p.sal||0,ty:p.aqTy||'',lv:p.prevLvl||''}); }
  { const D=[]; for(const p of Object.values(G.players)){ if(p.team==null||p.foreign||p.ret)continue; let pa=0,outs=0,gs=0; for(const h of p.hist||[]){ if(h.y!==y||h.lvl!=='1군'||h.y2)continue; pa+=h.pa||0; outs+=h.outs||0; gs+=h.gs||0; } if(p.isP?(gs>=15||outs>=150):pa>=350)D.push({P:p.isP?1:0,o:o1(ovr(p))}); } out.dom=(out.dom||[]).concat([{y,L:D}]); }
  out.asiaN.push({y,per:G.teams.map(t=>mzF().filter(p=>p.team===t.id&&p.foreign==='아시아').length)}); };
/* every introduction, user and AI */
if(typeof agcIntro==='function'){ const f0=agcIntro; agcIntro=function(k,n,tid,...r){ const L=f0(k,n,tid,...r); for(const e of L)out.intro.push({y:G.year,d:G.day,k,tier:agcDef(k).tier,u:tid===G.user?1:0,o:o1(wpsOvr(e)),w:mzWill(e),kind:rfKind(e)==='아시아'?'A':'Y',a:e.a,lg:e.lg,mY:o1(mzMed('용병')),mA:o1(mzMed('아시아')),i:e.i}); return L; }; }
const done={}; const once=(k,f)=>{ if(done[k])return; done[k]=1; try{ f(); }catch(e){ out.err=(out.err||[]).concat(k+': '+String(e&&e.message||e).slice(0,160)); } };
const y0=G.year; let n=0;
while(G.year<y0+YEARS||!(period()==='season'&&G.day>=G.cal.open)){ if(n++>3000)break;
  const D=dobj(G.day), y=G.year;
  if(G.ps&&G.ps.done)once('ps'+y,()=>mzRos(y));
  if(D.m===12&&D.d>=2)once('m1'+y,()=>{ mzAgc('dec'); mzAm('dec1'); });
  if(D.m===1&&D.d>=20)once('m3'+y,()=>mzAm('jan20'));
  if(D.m===3&&D.d>=2)once('m4'+y,()=>mzAgc('mar'));
  if(!step()&&!(()=>{ try{ trimRoster(G.user,ROSTER_MAX-2); }catch(x){} return step(); })()){ out.stuck=G.year+' '+dmd(G.day)+' · '+String(typeof blocker==='function'?blocker():'').slice(0,160); break; }
}
return out;`;
const src=fs.readFileSync(ENGINE,'utf8'); const t=Date.now();
const res=new Function('SEED','YEARS',src+RUNNER)(SEED,YEARS);
fs.writeFileSync(OUT,JSON.stringify(res)); console.log(`seed ${SEED} done in ${((Date.now()-t)/1000).toFixed(0)}s -> ${OUT}${res.err?' ERR '+res.err.join(' | '):''}${res.stuck?' STUCK '+res.stuck:''}`);
