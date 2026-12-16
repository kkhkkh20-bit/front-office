/* ===== High-school shared rules (owner 12-02, same for every school and every pro club) =====
   - Facility profile (S.fc{k:{b:builtYear}}): every school gets one once, deterministic from name hash + strength (strong schools have more).
     Winter growth effect is zero-mean across all schools (good facilities above the national mean grow more, poor ones less), so total amateur talent stays the same.
     Expired facilities (age >= life, e.g. turf 8 years) count half. AI schools replace/add facilities on Jan 2 by hashed rule; the director's school is the user's job (13c_hs_dir).
   - League support: 7% of a drafted alum's signing bonus goes to his high school as equipment credit (S.ls / S.eqc).
     Overseas-direct signing (G.abroad how 고교 직행/대졸 직행) bans the school from league support (7% and pro farm support) for 5 years (S.lsb).
   - Pro farm support (S.farm{tid:year}): 5천만/yr, home-area schools only, max 3 per club per year; equipment + coach dispatch.
     Growth +0.2 (instead of the 0.12 gift), relation +12, scouting error x0.94 for that club. User picks in the school screen, AI by rule on Apr 1 (schAiSponsor).
   - Alumni donations: big FA deal, overseas signing, star retirement -> gift to the alma mater with a wire item (S.fund for AI facilities; the director's account).
   All of this is off during world build and RNG-free (hn/u01 only). */
const SCH_FAC={
  turf:{n:'인조잔디 구장',c:500,sh:0,bm:4,life:8,up:8,g:.05,inj:.002,pf:.35,pub:1,p0:.75},
  hall:{n:'실내연습장',c:1200,sh:.3,bm:10,life:30,up:15,g:.12,inj:0,pf:.55,pub:1,p0:.3},
  weight:{n:'웨이트장',c:120,sh:.5,bm:2,life:10,up:4,g:.07,inj:.004,pf:.25,pub:1,p0:.55},
  dorm:{n:'기숙사',c:800,sh:.4,bm:12,life:30,up:24,g:.05,inj:0,pf:.6,pub:1,p0:.4},
  light:{n:'야간 조명',c:250,sh:.2,bm:3,life:15,up:6,g:.04,inj:0,pf:.15,pub:1,p0:.35},
  bus:{n:'선수단 버스',c:200,sh:1,bm:1,life:10,up:10,g:0,inj:0,pf:.25,pub:0,p0:.35}};
const SCH_FAC_K=Object.keys(SCH_FAC);
const SCH_LS_RATE=.07, SCH_LS_BAN=5, SCH_FARM_COST=50, SCH_FARM_MAX=3, SCH_FARM_G=.2;
const schWB=()=>typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0;
/* facility profile: created once per school (deterministic), never during world build */
function schFac(S){ if(!S)return {}; if(S.fc)return S.fc; if(schWB())return {}; const fc={};
  for(const k of SCH_FAC_K){ const F=SCH_FAC[k], p=clamp(F.p0+((S.lv||55)-55)*.012,.05,.95); if(u01('sfc:'+k,S.n)<p)fc[k]={b:G.year-Math.floor(u01('sfcb:'+k,S.n)*F.life)}; }
  S.fc=fc; return fc; }
function schFacInitAll(){ if(schWB()||!G.schools)return 0; let n=0; for(const S of Object.values(G.schools))if(!S.fc){ schFac(S); n++; } G.schFacOn=1; return n; }
const schFacOld=(S,k)=>{ const f=schFac(S)[k]; return !!f&&G.year-f.b>=SCH_FAC[k].life; };
const schFacHas=(S,k)=>!!schFac(S)[k];
/* weight of one facility now: 1, or .5 when past its life */
const schFacW=(S,k)=>schFacHas(S,k)?(schFacOld(S,k)?.5:1):0;
function schFacSum(S,f){ let v=0; for(const k of SCH_FAC_K)v+=schFacW(S,k)*SCH_FAC[k][f]; return v; }
/* zero-mean growth / injury maps for amGrowAll (all schools, same rule) */
function schFacMaps(){ if(schWB()||(typeof HSD_REPLAY!=='undefined'&&HSD_REPLAY>0)||!G.schFacOn||!G.schools)return null; const L=Object.values(G.schools); if(!L.length)return null;
  const g={}, j={}; let mg=0, mj=0; for(const S of L){ g[S.n]=schFacSum(S,'g'); j[S.n]=schFacSum(S,'inj'); mg+=g[S.n]; mj+=j[S.n]; } mg/=L.length; mj/=L.length;
  for(const n in g){ g[n]=Math.round((g[n]-mg)*1000)/1000; j[n]=Math.round((j[n]-mj)*10000)/10000; } return {g,j}; }
function schFacGrow(n){ const M=schFacMaps(); return M&&M.g[n]||0; }
function schFacUp(S){ let v=0; for(const k of SCH_FAC_K)if(schFacHas(S,k))v+=SCH_FAC[k].up; return v; }
function schFacTxt(S){ const fc=schFac(S); return SCH_FAC_K.filter(k=>fc[k]).map(k=>SCH_FAC[k].n+(schFacOld(S,k)?'(노후)':'')); }
/* ---------- school prestige (owner 12-02): separate from facilities. Strength + national titles (5 years, recent weigh more) + pro alumni (count and quality) + recent draft picks.
   Deterministic, no RNG; drives freshman preference (hsdAppeal), alumni giving (hsdAlumN) and sponsor offers. Cached per day. */
let _hsPrC=null;
/* Recent first-team work and major honours. Count each alumnus once per
   category even across trades. The prestige snapshot is read-only. */
const hsLineLabels=['무명고','지역 강호','전국 강호','명문고','전통의 야구 명문'];
function hsLineYears(s){
  if(s.hsLine)return s.hsLine.years;
  let count=0;
  for(const row of Object.values(G.hs5?.years||{}))if(row.prestige?.[s.n]?.[0]>=70)count++;
  return count;
}
function hsLineTier(s,v){
  return v>=80&&hsLineYears(s)>=5?4:v>=70?3:v>=58?2:v>=45?1:0;
}
function hsLineLabel(s,v){return hsLineLabels[hsLineTier(s,v)];}
function hsLinePlayer(p){
  let regular=false, prize=0;
  const seasons={};
  for(const h of p.hist||[]){
    if(h.lvl!=='1군'||h.y<G.year-3||h.y>G.year||h.y2)continue;
    const a=seasons[h.y]||(seasons[h.y]=[0,0,0]);
    a[0]+=h.pa||0; a[1]+=h.outs||0; a[2]+=h.g||0;
    if(p.isP?a[1]>=240||a[2]>=45:a[0]>=300)regular=true;
  }
  for(const award of p.aw||[]){
    const y=parseInt(award,10);
    if(!(y>=G.year-2&&y<=G.year))continue;
    if(/골든글러브/.test(award))prize=Math.max(prize,2);
    if(/^(?:[0-9]{4} )(?:(?:시즌|정규시즌|정규리그|리그) )?MVP/.test(award))prize=4;
  }
  return [regular?1:0,prize];
}
function hsLineForeign(){
  const result=new Set();
  for(const r of G.abroad||[]){
    if(r.foreign||r.lg!=='MLB'||!(r.y>=G.year-4&&r.y<=G.year))continue;
    const n=schAbSchool(r);
    if(n)result.add(n);
  }
  return result;
}
function hsLineParts(s,base,regular,prize,overseas){
  let debuts=0;
  for(let i=0;i<3;i++)debuts+=(amSupportOf(s,G.year-i)?.debuts?.length||0)*(1-i*.25);
  const parts=[Math.min(4,debuts*2),Math.min(5,regular),Math.min(6,prize),overseas?4:0,Math.min(5,hsLineYears(s))];
  const last=s.hsLine;
  const floor=last?last.score-4*Math.max(0,G.year-last.y):0;
  parts.push(Math.max(0,floor-Math.round(base+sum(parts))));
  return parts;
}
/* Called only by the once-per-season settlement. Do not count reputation
   carried over from a declining team as another qualifying season. */
function hsLineClose(y,table){
  for(const s of Object.values(G.schools||{})){
    const bits=table[s.n], old=s.hsLine;
    if(!bits||old?.y>=y)continue;
    const score=bits[0], before=old?hsLineTier(s,old.score):0;
    const years=hsLineYears(s)+Number(score-(bits[HS5_PRESTIGE.length]||0)>=70);
    s.hsLine={y,score,years,best:Math.max(old?.best||0,score)};
    const tier=hsLineTier(s,score);
    if(tier>=3&&tier>before&&(old||hsoUs(s))&&hsoOn()){
      hsoPost(s,'star',s.n+', '+hsLineLabels[tier]+' 반열에 오르다',
        y+'년 학교 명성 '+score+'점 · 명문 성적 '+years+'시즌. 동문들의 활약과 학교의 발자취는 학교 역사에서 볼 수 있습니다.',{mail:hsoUs(s)});
    }
  }
  _hsPrC=null;
}
function hsPrestige(name){ const S=(G.schools||{})[name]; if(!S)return 0; if(!_hsPrC||_hsPrC.g!==G||_hsPrC.d!==G.day||_hsPrC.n!==Object.keys(G.players).length)_hsPrC={g:G,d:G.day,n:Object.keys(G.players).length,m:hsPrestigeAll()}; return _hsPrC.m[name]??0; }
function hsPrestigeAll(details=false){ const out={}, SL=G.schools||{}, pro={}, top={}, dr={}, college=hs4CollegePrestige();
  const live=hs5Live(), regular={}, prize={}, overseas=live?hsLineForeign():null;
  for(const p of Object.values(G.players)){ const n=p.hs4School||(!p.college?p.school:null); if(!n||!SL[n])continue; if(p.team!=null&&!p.prospect&&!p.retired){ if(live&&!p.foreign){
      const [work,award]=hsLinePlayer(p);
      regular[n]=(regular[n]||0)+work; prize[n]=(prize[n]||0)+award;
    }
    pro[n]=(pro[n]||0)+1; const o=typeof ovr==='function'?ovr(p):0; if(o>=60)top[n]=(top[n]||0)+1; }
    if(p.draft&&p.draft.tid!=null&&p.draft.y>G.year-3)dr[n]=(dr[n]||0)+1; }
  const ti={}; for(const h of G.amH||[]){ const age=G.year-h.y; if(age<0||age>5)continue; const w=age<=1?1:age<=3?.7:.4; for(const x of Object.values(h.ch||{})){ if(!x)continue; if(SL[x[0]])ti[x[0]]=(ti[x[0]]||0)+6*w; if(SL[x[1]])ti[x[1]]=(ti[x[1]]||0)+2.5*w; } }
  for(const n in SL){
    const S=SL[n], parts=[((S.lv||55)-55)*.9,Math.min(18,ti[n]||0),Math.min(16,(pro[n]||0)*1.2),
      Math.min(12,(top[n]||0)*3),Math.min(8,(dr[n]||0)*2),Math.min(8,(college[n]||0)*.55),schTieStarPres(n)];
    if(live)parts.push(...hsLineParts(S,32+sum(parts),regular[n]||0,prize[n]||0,overseas.has(n)));
    const value=Math.round(clamp(parts.reduce((score,v)=>score+v,32),0,100));
    out[n]=details?[value,...parts.map(v=>Math.round(v*100)/100)]:value;
  }
  return out; }
const hsPrestigeLbl=v=>v>=75?'명문':v>=60?'강호':v>=45?'중견':v>=30?'보통':'신흥';
/* ---------- league support ban ---------- */
const schLsBan=S=>!!S&&!!S.lsb&&G.year<S.lsb.until;
/* ---------- pro farm support ---------- */
const schFarmOn=(S,tid)=>!!S&&!!S.farm&&S.farm[tid??G.user]===G.year;
const schFarmAny=S=>!!S&&!!S.farm&&Object.values(S.farm).some(y=>y>=G.year-1);
const schFarmCnt=tid=>Object.values(G.schools||{}).filter(S=>schFarmOn(S,tid)).length;
function schFarmWhy(S,tid){ tid=tid??G.user; if(!S)return '학교가 없습니다.'; if(teamArea(tid)!==S.area)return '연고 권역 학교만 팜 지원을 할 수 있습니다.'; if(schLsBan(S))return `해외 직행 선수가 나와 ${S.lsb.until-1}년까지 리그 지원(팜 지원 포함)을 받을 수 없습니다.`;
  if(schFarmOn(S,tid))return '올해 이미 팜 지원 중입니다.'; if(schFarmCnt(tid)>=SCH_FARM_MAX)return `팜 지원은 한 해 ${SCH_FARM_MAX}곳까지입니다.`; return ''; }
function schFarmDo(S,tid){ (S.farm=S.farm&&typeof S.farm==='object'?S.farm:{})[tid]=G.year; schAdd(S,12,tid); S.eqc=(S.eqc||0)+10;
  try{ const J=hsDir(); if(J&&J.n===S.n)hsdEqCredit(10,`${tshort(tid)} 팜 지원 장비`); }catch(e){} }
function schFarm(n){ if(G.unemp)return '구단을 맡고 있지 않습니다.'; const S=schList()[n], w=schFarmWhy(S,G.user); if(w)return w;
  const short=schOpsWhy(G.user,SCH_FARM_COST); if(short)return short;
  ledgerMe('etc',SCH_FARM_COST); schFarmDo(S,G.user); try{ _dcc=null; }catch(e){}
  try{ wire('아마',`${tshort(G.user)}, ${S.n} 팜 지원(장비·코치 파견)`,{tid:G.user}); }catch(e){} return ''; }
/* AI: after the Apr 1 gifts, the 2 strongest home-area schools if cash allows (same limits as the user) */
function schAiFarm(t){ if(schWB())return 0; const A0=areaDef(teamArea(t.id)); if(!A0||!G.schools)return 0; let n=0;
  const L=A0.hs.map(x=>G.schools[x]).filter(S=>S&&!schFarmWhy(S,t.id)).sort((a,b)=>b.lv-a.lv||(a.n<b.n?-1:1));
  for(const S of L){ if(n>=2||(t.cash||0)<150||schOpsWhy(t.id,SCH_FARM_COST))break; ledger(t.id,'etc',SCH_FARM_COST); schFarmDo(S,t.id); n++; } return n; }
/* ---------- donations to the alma mater ---------- */
function schRecordGift(S,amt,who,why,pid){
  const a=S.don||(S.don=[]);
  a.unshift({y:G.year,d:G.day,amt,who,why,...(pid!=null?{pid}:{})});
  if(a.length>6)a.length=6;
}
function schDonate(S,amt,who,why,pid){ if(!S||!(amt>0))return; amt=Math.round(amt); S.fund=(S.fund||0)+amt; schRecordGift(S,amt,who,why,pid);
  try{ wire('아마',`${who}, 모교 ${S.n}에 ${money(amt)} 기부(${why})`); }catch(e){}
  try{ const J=hsDir(); if(J&&J.n===S.n&&G.unemp){ S.fund=Math.max(0,S.fund-amt); hsdBook('in','don',amt); mail(S.n,`${who} 동문, 모교에 ${money(amt)} 기부`,`${why}. 기부금 ${money(amt)}이 야구부 계좌에 들어왔습니다.`,{kind:'경력'}); } }catch(e){} }
const schAbSchool=rec=>{ try{ const p=JSON.parse(rec.pj||'null'); return p&&(p.hs4School||p.school)||null; }catch(e){ return null; } };
function schDonScan(){ if(!hs5Live()||!G.schools)return; const first=!G.schDonK, K=G.schDonK=G.schDonK||{}, SL=G.schools; const give=first?()=>{}:schDonate; /* first scan only marks what already happened (no gifts for pre-existing contracts) */
  for(const p of Object.values(G.players)){ const origin=p.hs4School||p.school; if(p.foreign||p.prospect||!origin||!SL[origin])continue;
    if(p.faC&&p.lastFA!=null&&p.lastFA>=G.year-1&&p.team!=null){ const tot=(p.sal||0)*(p.cyrs||p.yrs||1); const k='fa'+p.id+':'+p.lastFA; if(tot>=4000&&!K[k]){ K[k]=1;
      const s=SL[origin], amt=Math.round(Math.min(300,tot*(tot>=10000?.015:.01)));
      give(s,amt,p.name,`FA 계약 총 ${money(tot)} · 모교 발전기금`,p.id);
      if(!first&&hsoOn()){
        const years=G.year-(p.hs4Grad??p.draft?.y);
        const when=years>0&&years<80?(p.hs4Grad!=null?'졸업':'지명')+' '+years+'년 만에 ':'';
        hsoPost(s,'kit',p.name+', '+when+'모교 '+origin+'에 '+hsqWon(amt)+' 기부',
          '총액 '+hsqWon(tot)+' FA 계약을 맺은 '+p.name+' 선수가 후배들을 위해 발전기금을 전했습니다. “학교에서 받은 도움을 후배들에게 돌려주고 싶었습니다.”',{pid:p.id,quiet:true});
      } } } }
  for(const r of G.abroad||[]){ if(r.foreign||r.y<G.year-1)continue; const k='ab'+r.id+':'+r.y; if(K[k])continue; const sn=schAbSchool(r), S=sn&&SL[sn]; K[k]=1; if(!S||first)continue;
    const tot=typeof usd==='function'?usd((r.amt||0)*(r.yrs||1)):0; const direct=r.how==='고교 직행'||r.how==='대졸 직행';
    if(direct&&r.how==='고교 직행'){ S.lsb={y:r.y,until:r.y+SCH_LS_BAN,who:r.name}; try{ wire('아마',`${S.n}, ${r.name} 해외 직행으로 ${SCH_LS_BAN}년간 리그 지원 중단`); }catch(e){}
      try{ const J=hsDir(); if(J&&J.n===S.n)mail(S.n,`${r.name} 해외 직행 · 리그 지원 중단`,`졸업생 ${r.name}이(가) ${r.lg} 구단과 계약했습니다. 규정에 따라 ${r.y+SCH_LS_BAN-1}년까지 리그 지원금(지명 계약금 7% 장비)과 프로 구단 팜 지원을 받을 수 없습니다.`,{kind:'경력'}); }catch(e){} }
    if(tot>0)hsoPersonalGift(S,r,tot,direct); }
  for(const ob of G.ob||[]){ if(!ob.school||!SL[ob.school]||ob.fame<72||ob.retY==null||ob.retY<G.year-1)continue; const k='ob'+ob.id; if(K[k])continue; K[k]=1; give(SL[ob.school],50,ob.name,'은퇴 기념'); } }
/* Domestic amateur contracts. The draft fixes each rookie's bonus in
   G.sea.bonus. The school equipment schedule is settled once afterwards.
   No cash transfer, posting fee, home-area filter or second bonus. */
const SCH_MS_RATE=.03;
function schDraftBonus(p){
  const d=p.draft;
  if(!d||d.y!==G.year||d.tid==null||!p.school||p.foreign||p.ovsRet)return 0;
  return Math.max(0,d.bonus||0);
}
const schDraftCredit=p=>p.college?0:hsoRound(schDraftBonus(p)*SCH_LS_RATE);
function schDraftLs(){
  if(schWB()||HSD_REPLAY||!G.schools)return 0;
  const D=G.draft;
  if(!D||!D.done||D.y!==G.year||G.schLsY===G.year)return 0;
  G.schLsY=G.year;
  const live=amLocalOn(), kits={y:G.year,club:{}};
  let n=0;
  for(const p of Object.values(G.players)){
    const bonus=schDraftBonus(p);
    if(!bonus)continue;
    const S=p.college?live&&colProg(p.school):G.schools[p.school];
    if(!S)continue;
    const amt=hsoRound(bonus*SCH_LS_RATE), lost=!p.college&&schLsBan(S);
    if(live){
      // Middle school teams are not separate entities in this world.
      const t=p.draft.tid, c=kits.club[t]||(kits.club[t]={ms:0,hs:0,un:0,lost:0,n:0});
      c.n++; c.ms=hsoRound(c.ms+hsoRound(bonus*SCH_MS_RATE));
      const k=lost?'lost':p.college?'un':'hs';
      c[k]=hsoRound(c[k]+amt);
      if(!lost){
        const x=amSupportBook(S), a=x.contract||(x.contract={n:0,amt:0,club:{}});
        a.n++; a.amt=hsoRound(a.amt+amt);
        a.club[t]=hsoRound((a.club[t]||0)+amt);
      }
    }
    if(p.college||!amt)continue;
    if(S.ls?.y!==G.year)S.ls={y:G.year,amt:0,lost:0,n:0};
    const L=S.ls;
    if(lost){ L.lost=hsoRound(L.lost+amt); continue; }
    L.amt=hsoRound(L.amt+amt); L.n++; S.eqc=hsoRound((S.eqc||0)+amt); n++;
    const J=hsDir();
    if(J&&J.n===S.n&&G.unemp)hsdEqCredit(amt,`${p.name} 지명 계약금 7%`);
  }
  if(live)G.amKit=kits;
  return n;
}
/* ---------- AI school facilities (Jan 2): replace worn-out ones, maybe add one missing facility ---------- */
function schFacYear(){ if(schWB()||!G.schools||G.schFacY===G.year)return; G.schFacY=G.year; const J=hsDir();
  for(const S of Object.values(G.schools)){ if(J&&J.n===S.n)continue; const fc=schFac(S);
    for(const k of SCH_FAC_K)if(fc[k]&&schFacOld(S,k)&&u01('sfr:'+k+':'+G.year,S.n)<(k==='turf'?.7:.5))fc[k]={b:G.year};
    const miss=SCH_FAC_K.filter(k=>!fc[k]); if(!miss.length)continue; const k=miss[Math.floor(u01('sfm:'+G.year,S.n)*miss.length)], F=SCH_FAC[k], need=Math.round(F.c*Math.max(F.sh,.2));
    const p=clamp(.05+(S.lv-55)*.003+((S.fund||0)>=need?.4:0),.01,.6); if(u01('sfa:'+G.year,S.n)<p){ fc[k]={b:G.year}; S.fund=Math.max(0,(S.fund||0)-need); } } }
/* daily hook (schDaily) */
function schRulesDaily(o){ if(schWB()||!G.schools)return; if(!G.schFacOn)schFacInitAll(); try{ schDraftLs(); }catch(e){ console.error(e); }
  if(o.d===1)try{ schDonScan(); }catch(e){ console.error(e); } if(o.m===1&&o.d===2)try{ schFacYear(); }catch(e){ console.error(e); } }
