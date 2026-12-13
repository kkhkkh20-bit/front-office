/* ===== HS league stage 2: operating policy agreed with the head coach (plan 12-07 §4 stage 2, owner-approved) =====
   The director never runs games. Like the pro 작전 계획, the director proposes a policy and the coach accepts or refuses each item by style.
   Items (every school has them; AI schools use their coach's style default, the director's school uses what its coach accepted):
   - ace: starter pitch target 90 or 105, checked after each plate appearance. In winter, 250+ pitches under the 90 target ease injury proneness.
   - fr:  freshman usage low/mid/high -> lineup and staff order bonus for 1st-years (-4/0/+3 batting, -3/0/+2 pitching).
   - pri: competition priority lg/bal/nat -> lg: the starter is pushed (+8 pitch limit) in weekend-league games too; nat: the ace
          does not start weekend-league games (he stays available in relief), so he is fresh for national tournaments. Knockout games always push.
   - bal: win/mid/dev -> win: upperclassmen first (+1 per grade above 2nd), dev: underclassmen first (-1 per grade) and a winter growth
          bonus (+HSP_DEV) for 1st/2nd-years who really played (30+ PA or 30+ outs under that policy); ordinary members count too (hspRecordF).
   Coach styles (HS_STY): default policy and refused values are fixed (deterministic, no randomness):
     엄격형 {105, low, lg, win} refuses ace 90, fr high, bal dev  · 육성형 {90, high, bal, dev} refuses fr low, bal win
     데이터형 {90, mid, nat, mid} refuses ace 105, pri lg       · 자율형 {105, mid, bal, mid} refuses nothing
   Active only while the user runs a program (like 13i intake) and never in world build or HSD replay; then every school follows it (parity).
   Without a director the simulator keeps its earlier behavior, so new-game worlds and director-less saves are unchanged.
   State: G.hsDir.pol={ace,fr,pri,bal,cid,mk,ask,ref} (lazy, no migration). One proposal a month. A new coach brings his own defaults
   (the stored agreement is tied to the coach id). No main R() calls. */
const HSP_K=['ace','fr','pri','bal'];
const HSP_OPT={ace:[90,105],fr:['low','mid','high'],pri:['lg','bal','nat'],bal:['win','mid','dev']};
const HSP_N={ace:'선발 투수 교체 기준',fr:'1학년 기용',pri:'대회 우선순위',bal:'승리·육성 균형'};
const HSP_V={ace:{90:'90개',105:'105개'},fr:{low:'적게',mid:'보통',high:'많이'},pri:{lg:'주말리그',bal:'균형',nat:'전국대회'},bal:{win:'승리 우선',mid:'균형',dev:'육성 우선'}};
const HSP_STY={
  엄격형:{d:{ace:105,fr:'low',pri:'lg',bal:'win'},no:{ace:[90],fr:['high'],bal:['dev']},why:'에이스는 끝까지 맡겨야 한다는 생각이 강합니다. 1학년을 많이 쓰거나 육성을 앞세우는 것도 받아들이지 않습니다.'},
  육성형:{d:{ace:90,fr:'high',pri:'bal',bal:'dev'},no:{fr:['low'],bal:['win']},why:'어린 선수에게 경기를 줘야 큰다는 생각입니다. 1학년을 덜 쓰거나 승리만 좇는 방침은 받아들이지 않습니다.'},
  데이터형:{d:{ace:90,fr:'mid',pri:'nat',bal:'mid'},no:{ace:[105],pri:['lg']},why:'투구 수 자료를 중시합니다. 에이스를 105개까지 던지게 하거나 주말리그에 에이스를 쏟는 방침은 받아들이지 않습니다.'},
  자율형:{d:{ace:105,fr:'mid',pri:'bal',bal:'mid'},no:{},why:'운영 이사의 방침을 대부분 그대로 따릅니다.'}
};
const HSP_D0={ace:105,fr:'mid',pri:'bal',bal:'mid'};
const HSP_DEV=.3, HSP_ACE_INJ=.004;
function amPolOn(){ return !(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD>0)&&!(typeof HSD_REPLAY!=='undefined'&&HSD_REPLAY>0)&&typeof G!=='undefined'&&!!G&&!!G.hsDir&&!!(G.schools||{})[G.hsDir.n]; }
const hspSty=S=>S&&S.coach&&HSP_STY[S.coach.sty]?S.coach.sty:null;
function hspDef(S){ const s=hspSty(S); return Object.assign({},HSP_D0,s?HSP_STY[s].d:{}); }
function hspRefuses(sty,k,v){ const D=HSP_STY[sty]; return !!(D&&D.no[k]&&D.no[k].includes(v)); }
/* effective policy of a school (director's school: what its current coach accepted) */
function amPol(n){ const S=(G.schools||{})[n]; if(!S)return Object.assign({},HSP_D0); const d=hspDef(S), J=hsDir();
  if(J&&J.n===n&&J.pol&&S.coach&&J.pol.cid===S.coach.id){ const o={}; for(const k of HSP_K)o[k]=HSP_OPT[k].includes(J.pol[k])?J.pol[k]:d[k]; return o; } return d; }
function hspTxt(P){ return HSP_K.map(k=>`${HSP_N[k]} ${HSP_V[k][P[k]]}`).join(' · '); }
function hspWhy(){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return '맡은 학교가 없습니다.'; if(userRole()!=='hs')return '프로 구단을 맡아 학교를 떠납니다.'; if(!S.coach)return '감독이 없습니다.';
  if(J.pol&&J.pol.cid===S.coach.id&&J.pol.mk===hsfMk())return '운영 방침은 한 달에 한 번 협의할 수 있습니다.'; return ''; }
/* propose: each item is accepted unless the coach's style refuses it; refused items keep the current value */
function hspPropose(ask){ const w=hspWhy(); if(w)return {err:w}; const J=hsDir(), S=hsDirSchool(), sty=hspSty(S), cur=amPol(J.n), out={}, ref=[], ok=[];
  for(const k of HSP_K){ let v=ask&&ask[k]; if(k==='ace')v=+v; if(!HSP_OPT[k].includes(v))v=cur[k]; if(v!==cur[k]&&hspRefuses(sty,k,v)){ ref.push(k); out[k]=cur[k]; } else { if(v!==cur[k])ok.push(k); out[k]=v; } }
  J.pol=Object.assign(out,{cid:S.coach.id,mk:hsfMk(),ask:Object.fromEntries(HSP_K.map(k=>[k,ask&&ask[k]!=null?(k==='ace'?+ask[k]:ask[k]):cur[k]])),ref});
  try{ _amRos=null; }catch(e){}
  const c=S.coach, msg=ref.length?`${c.name} 감독(${sty||'-'}): ${ref.map(k=>HSP_N[k]).join('·')}은(는) 받아들이지 않았습니다. ${sty?HSP_STY[sty].why:''}`:`${c.name} 감독이 ${ok.length?'방침에 합의했습니다':'지금 방침을 그대로 가기로 했습니다'}.`;
  (J.log=J.log||[]).push({y:G.year,t:`운영 방침 협의 · ${hspTxt(out)}${ref.length?` (거절 ${ref.map(k=>HSP_N[k]).join('·')})`:''}`}); if(J.log.length>60)J.log.splice(0,J.log.length-60);
  try{ hsfLog(`운영 방침 협의${ref.length?` · 일부 거절`:''}`,ref.length?-1:1); }catch(e){}
  return {ok:true,pol:out,ref,acc:ok,msg}; }
/* lineup/staff order bonus (13 amSide). u.gr: 1..3 */
function hspOrd(u,P,isP){ if(!P||!u)return 0; let v=0; const g=u.gr||2;
  if(g===1)v+=isP?(P.fr==='low'?-3:P.fr==='high'?2:0):(P.fr==='low'?-4:P.fr==='high'?3:0);
  if(P.bal==='win')v+=(g-2)*(isP?.7:1); else if(P.bal==='dev')v-=(g-2)*(isP?.7:1);
  return v; }
/* Track only playing time earned under each qualifying policy in the actual season. */
function hspRecord(u,y,b,P){
  if(!P)return;
  const dev=P.bal==='dev'&&u.gr<=2?(u.isP?b.outs:b.pa):0;
  const np=P.ace===90&&u.isP?b.np:0;
  if(!dev&&!np)return;
  if(u.kind==='f'){ hspRecordF(u.src.id,y,dev,np); return; }
  const e=u.src;
  if(e.hsp?.y!==y)e.hsp={y,dev:0,np:0};
  e.hsp.dev+=dev;
  e.hsp.np+=np;
}
/* Ordinary members (13 amFill) are rebuilt from seeds, so their season totals live by member id in G.amF.hp: [season, dev, np, qualifying
   dev seasons[], qualifying 90-pitch seasons[]]. The same thresholds as tracked players; RNG-free. */
function hspRecordF(id,y,dev,np){ const H=amFS().hp||(amFS().hp={}); let q=H[id]; if(!q)q=H[id]=[y,0,0,[],[]]; if(q[0]!==y){ q[0]=y; q[1]=0; q[2]=0; }
  q[1]+=dev; q[2]+=np; if(q[1]>=30&&!q[3].includes(y))q[3].push(y); if(q[2]>=250&&!q[4].includes(y))q[4].push(y); }
/* applied whenever a member is rebuilt for year y: one HSP_DEV per qualifying season before y, injury relief likewise for pitchers */
function hspFApply(f,y){ const H=typeof G!=='undefined'&&G&&G.amF&&G.amF.hp, q=H&&H[f.id]; if(!q)return f; const g=q[3].filter(s=>s<y).length, j=f.isP?q[4].filter(s=>s<y).length:0;
  if(g)for(const k in f.r)f.r[k]+=g*HSP_DEV; if(j&&f.P0&&f.P0.inj!=null)f.inj=Math.round(Math.max(.01,f.P0.inj-j*HSP_ACE_INJ)*10000)/10000; return f; }
/* Winter uses last season's qualifying appearances, including after a coach or policy change. */
function hspGrow(e,Y){ return !e.c&&e.hsp?.y===Y-1&&e.hsp.dev>=30?HSP_DEV:0; }
function hspInj(e,Y){ if(!e.c&&e.P&&e.inj!=null&&e.hsp?.y===Y-1&&e.hsp.np>=250)e.inj=Math.round(Math.max(.01,e.inj-HSP_ACE_INJ)*10000)/10000; }
/* what other schools of the area chose (director screen) */
function hspArea(){ const J=hsDir(), S=hsDirSchool(); if(!J||!S)return []; return Object.values(G.schools||{}).filter(x=>x.area===S.area&&x.n!==J.n).map(x=>({n:x.n,sty:hspSty(x),P:amPol(x.n)})).sort((a,b)=>a.n<b.n?-1:1); }
