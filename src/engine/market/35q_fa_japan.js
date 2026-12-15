/* Japanese clubs also scout domestic free agents. Evaluate this year's
   regular-season production only. The upcoming list must not generate a
   player's unseen personality, use a main-stream draw or create a contract. */
function ovsNpbScout(p,upcoming=false){
  if(WORLD_BUILD||!p||p.foreign||p.age>35||p.prospect||p.ys||milServing(p)||p.retAsk||!p.hist?.length)return null;
  if((p.svc||0)+(upcoming&&faSvcOk(p)?1:0)<9)return null;
  const h=seasonTotal(p,G.year,'1군'); if(!h)return null;
  const lg=lgOf(G.year);
  let form,reason;
  if(p.isP){
    const sp=(h.gs||0)>=10, outs=h.outs||0;
    if(outs<(sp?270:114)||(!sp&&(h.g||0)<32))return null;
    const {era,whip,k9,bb9}=pRate(h);
    if(![era,whip,k9,bb9].every(Number.isFinite))return null;
    const gap=clamp(lg.era||4.5,3.2,5.7)-era;
    const miss=k9-bb9;
    const strength=(gap-(sp?.65:1.05))*.52+(1.32-whip)*1.15+(miss-4.5)*.055;
    if(gap<(sp?.48:.85)||whip>1.38||strength<0)return null;
    form=clamp(strength+.16*Math.min(1,outs/(sp?465:192)),0,1);
    reason=ipStr(outs)+'이닝 · ERA '+era.toFixed(2)+' · WHIP '+whip.toFixed(2);
  }else{
    if(!(h.pa>=270)||!(h.ab>=190))return null;
    const {ops}=bRate(h), gap=ops-clamp(lg.ops||.72,.63,.83);
    if(!Number.isFinite(gap)||gap<.095)return null;
    form=clamp((gap-.08)/.18,0,1)*(.65+.35*Math.min(1,h.pa/500));
    reason=h.pa+'타석 · OPS '+ops.toFixed(3)+' · '+(h.hr||0)+'홈런';
  }
  // The same scout follows a player throughout the year. As his line
  // improves, more scouts clear their interest threshold. No team bias.
  const rnd=seededRand('fa-japan:'+G.year+':'+p.id);
  const index=Math.floor(rnd()*OVL_C.NPB.length), age=p.age>33?.55:p.age>31?.82:1;
  if(rnd()>age*(.24+.72*form))return null;
  return {club:ovlNm('NPB',index),index,form,reason,y:G.year};
}
function ovsNpbDecision(p,j){
  if(!j||j.y!==G.year||p.faFrom==null||p.team!=null||p.foreign||p.retAsk||p.svc<9||milServing(p))return null;
  const o=ovr(p);if(o<53)return null;
  const annual=Math.round(clamp(85+(o-53)*13+100*j.form,85,420)*ovsAgeT(p.age).n);
  // A domestic star can prefer the local market. Big-league interest
  // and the player's Japanese opportunity are distinct.
  const salary=usd(annual)/Math.max(MIN_SAL,p.faPrevSal||p.sal||MIN_SAL);
  const fit=clamp(salary,.45,1.2)*(p.age>33?.60:1);
  const chance=clamp((.07+.22*j.form)*fit,.025,.36);
  const rnd=seededRand('fa-japan-decision:'+G.year+':'+p.id);
  return {yes:rnd()<chance,years:Math.min(ovsAgeT(p.age).y,1+Math.floor(rnd()*3)),amt:annual};
}
function ovsNpbClose(pool,interested){
  if(WORLD_BUILD||!interested?.size)return;
  for(const [id,j] of interested){
    const p=G.players[id],i=pool.indexOf(id);
    if(!p||i<0)continue; // already took a different international offer
    const bid=ovsNpbDecision(p,j);
    withRng(rngHash('fa-npb',G.year,id),()=>{
      if(bid?.yes){
        ovsLeave(p,'NPB',j.club,bid.years,bid.amt,'해외 FA');
        pool.splice(i,1);
      }else{
        const from=p.faFrom;
        if(from==null||p.team!=null)return;
        wire('해외',`${j.club}, ${p.name}에게 관심 · 국내 FA 협상을 선택 (${j.reason})`,{tid:from,ref:p.id});
      }
    });
  }
}
