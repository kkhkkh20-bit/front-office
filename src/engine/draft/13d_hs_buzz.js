/* ===== 고교리그 활성화 (owner 12-01 "고교리그 활성화"): 이미 실제로 치르는 고교 경기를 더 잘 보이게 =====
   - 전국 고교 랭킹: 주말리그 승패 + 전국대회 승리·우승으로 매주 월요일 매긴다(G.amRk: 이번 주·지난주 순위, 화살표용).
   - 관심 학교 주간 결과: 아마추어 야구에서 ☆로 둔 학교(G.amFw[우리]의 's:학교')의 지난 7일 경기를 월요일 메일로.
   - 스코어 줄 날짜 목록(화면 32_amateur_view amHsStrip).
   난수 없음. 세계 생성 중에는 저장하지 않는다 */
function amTourWins(S){ const W={}, C={}; for(const k in (S&&S.tour)||{}){ const T=S.tour[k]; if(!T||k==='ct')continue; for(const r of T.rd)for(const x of r){ if(!x[1])continue; const w=x[2]>=x[3]?x[0]:x[1]; /* tied knockout games advance the home side (amGame) */ W[w]=(W[w]||0)+1; } if(T.ch)C[T.ch]=(C[T.ch]||0)+1; } return {W,C}; }
function amRankCalc(S){ S=S||G.amL; if(!S||!S.rec)return []; const SL=G.schools||{}, {W,C}=amTourWins(S), out=[];
  for(const g in S.rec)for(const n in S.rec[g]){ if(!SL[n])continue; const r=S.rec[g][n], tw=W[n]||0, ch=C[n]||0, gp=r[0]+r[1]+r[2];
    const sc=r[0]*1+tw*1.6+ch*4-r[1]*.9+(r[3]-r[4])*.04+(SL[n].lv||50)*.03; out.push({n,sc,w:r[0],l:r[1],d:r[2],tw,ch,gp}); }
  return out.sort((a,b)=>b.sc-a.sc||(a.n<b.n?-1:1)); }
function amRankWeek(o){ if(WORLD_BUILD>0||o.w!==1||o.m<3||o.m>9)return; const S=G.amL; if(!S||S.y!==o.y)return; const L=amRankCalc(S).slice(0,20); if(!L.length||!L.some(x=>x.gp))return;
  const R0=G.amRk&&G.amRk.y===o.y?G.amRk:{y:o.y,cur:{},prev:{}}; if(R0.d===G.day)return; const cur={}; L.forEach((x,i)=>cur[x.n]=i+1); G.amRk={y:o.y,d:G.day,prev:R0.cur||{},cur}; }
function amFavSchools(){ if(G.user==null||G.unemp)return []; return amFollowL(G.user).filter(id=>typeof id==='string'&&id.startsWith('s:')).map(id=>id.slice(2)).filter(n=>(G.schools||{})[n]||amCols()[n]); }
function amFavWeek(o){ if(WORLD_BUILD>0||o.w!==1||o.m<3||o.m>9)return; const S=G.amL; if(!S||S.y!==o.y||!S.res)return; if(G.amFvD===G.day)return; const F=amFavSchools(); if(!F.length)return; G.amFvD=G.day; const d0=G.day-7, lines=[]; /* once a day even if amDaily reruns */
  const tn=k=>((AM_TOURS().concat([AM_COLT]).find(t=>t.k===k)||{}).n)||'';
  for(const n of F){ const L=(S.res[n]||[]).filter(x=>x[0]>=d0&&x[0]<G.day); if(!L.length)continue; const w=L.filter(x=>x[2]>x[3]).length, l=L.filter(x=>x[2]<x[3]).length;
    lines.push(`${n} ${w}승 ${l}패: ${L.map(([d,op,rs,ra,tag])=>`${dsh(d)} ${tag?tn(tag)+' ':''}${op} ${rs}:${ra}`).join(', ')}`); }
  if(!lines.length)return; const rk=G.amRk&&G.amRk.y===o.y?G.amRk.cur:{}; const rkL=F.filter(n=>rk[n]).map(n=>`${n} 전국 ${rk[n]}위`);
  try{ mail('스카우트팀',`관심 학교 주간 결과 (${lines.length}곳)`,lines.join('\n')+(rkL.length?`\n\n랭킹: ${rkL.join(' · ')}`:''),{kind:'스카우트'}); }catch(e){} }
function amBuzzDaily(o){ try{ amRankWeek(o); }catch(e){ console.error(e); } try{ amFavWeek(o); }catch(e){ console.error(e); } }
