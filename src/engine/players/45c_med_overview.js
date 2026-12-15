/* ===== Medical overview (owner 12-08: summary row of a rival GM game's medical centre, our own fields). Read only, no RNG, user club.
   Thin view over existing fields so the injury overhaul (injury-overhaul-1206) can swap the definitions in one place:
     out   출전 불가      injured (injOut > 0) or suspended (susp > today)
     lim   제한 출전      playing but on the re-injury watch: early return (rush until a day) or the re-injury window (reInj.left days)
     back  복귀 후 관찰   returned from an injury in the last 30 days (same rule as the medical screen's 최근 복귀)
     fat   피로 누적      fatigue 60+ (the medical screen's '높음')
     form  경기력 부족    an open injury after-effect still being won back in games (injFxOpen with got < need)
   Each list is sorted by urgency; ret is the return schedule (injured players by expected return day). Same player scope as the 의무 명단 (injNowList). */
const MEDOV_FAT=60, MEDOV_BACK=30;
/* A pain course closes its initial row to permit play. Only the
   subsequent layoff can produce a return, even after p.pain expires. */
function medReturnRecorded(p,h){ return h.tr!=='pain'&&!(p.pain&&p.pain.id!=null&&p.pain.id===h.id); }
function medOverview(tid){ tid=tid??G.user; const P=Object.values(G.players).filter(p=>p.team===tid&&!(p.joinY>G.year)), D=G.day, bk=x=>x.bk??(x.d+x.days);
  const out=[], lim=[], back=[], fat=[], form=[], ret=[];
  for(const p of P){ const inj=p.injOut>0, sus=(p.susp||0)>D;
    if(inj||sus){ out.push({p,d:inj?p.injOut:p.susp-D,t:inj?`${p.injK&&typeof injName==='function'?injName(p.injK):'부상'} · ${p.injOut}일`:`출장 정지 · ${p.susp-D}일`}); if(inj)ret.push({p,d:D+p.injOut,n:p.injOut}); continue; }
    const re=p.reInj&&p.reInj.left>0?p.reInj.left:0, ru=p.rush&&D<=p.rush?p.rush-D:0;
    if(re||ru)lim.push({p,d:Math.max(re,ru),t:ru?`조기 복귀 · ${ru}일 더 주의`:`재발 주의 · ${re}일`});
    const H=(p.injHist||[]).filter(x=>medReturnRecorded(p,x)&&bk(x)<=D&&D-bk(x)<=MEDOV_BACK).sort((a,b)=>bk(b)-bk(a))[0];
    if(H)back.push({p,d:D-bk(H),t:`복귀 ${D-bk(H)}일째`});
    if((p.fat||0)>=MEDOV_FAT)fat.push({p,d:Math.round(p.fat),t:`피로 ${Math.round(p.fat)}`});
    const fx=(p.injFx||[]).find(x=>typeof injFxOpen==='function'&&injFxOpen(x)&&(x.got||0)<x.need);
    if(fx){ const pc=injFxPct(fx); form.push({p,d:pc,t:`실전 회복 ${pc}%`}); } }
  const top=x=>x.p.e1?0:1; /* 1군 first */
  out.sort((a,b)=>top(a)-top(b)||b.d-a.d); lim.sort((a,b)=>top(a)-top(b)||b.d-a.d); back.sort((a,b)=>a.d-b.d||top(a)-top(b)); fat.sort((a,b)=>b.d-a.d||top(a)-top(b)); form.sort((a,b)=>a.d-b.d||top(a)-top(b)); ret.sort((a,b)=>a.d-b.d);
  return {out,lim,back,fat,form,ret}; }
