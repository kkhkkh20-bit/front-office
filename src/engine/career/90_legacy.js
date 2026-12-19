/* ===== 단장 레거시: 오래 한 단장에게 남는 것 (피드백 11-09p) =====
 실제 KBO에는 단장을 구단 레전드로 기리는 공식 제도가 뚜렷하지 않다. 그래서 과장하지 않고 '구단이 공로를 기리는' 정도로만 둔다.
 - G.gmRec: 리그 역대 단장 재임 요약. 사람·구단마다 한 줄 {k:사람, n:이름, t:구단, y0, y1, s:시즌, w, l, c:우승, u:내 계보}. 시즌 결산 때 그해 단장에게 한 시즌을 더한다.
   AI 단장의 지난 기록은 이 기능 전에는 남지 않았으므로, 옛 저장은 지금 재임 중인 AI 단장(부임 해부터)과 내 경력만 되살린다.
 - G.gmLeg: 구단 공로자 기사(구단별 한 번)·구단주의 사장·고문 제안(게임당 한 번).
 아래 기준값은 게임 기준이다(실제 제도 근거 없음, 보수적으로 잡았다). */
const LEG_MAX=240; /* 역대 단장 줄 상한(한 줄 약 80바이트) */
const LEG_HON={s:10,c:2,c5:5}; /* 구단 공로자: 한 구단 10시즌 이상 + 우승 2회 이상, 또는 그 구단 우승 5회 */
const LEG_PRES={s:15,trust:60}; /* 사장·고문 제안: 한 구단 연속 15시즌 이상 + 구단주 신뢰 60 이상 */
function legMeK(){ return 'u'+(G.gmLine||[]).length; } /* 내 계보의 몇 대 단장인가(세대 교체마다 다른 사람) */
function legMeName(){ return (G.gmP&&G.gmP.name)||'단장'; }
function legPersonName(k,n){ const i=/^u(\d+)$/.exec(String(k)); return i?((G.gmLine||[])[+i[1]]?.name||(+i[1]===(G.gmLine||[]).length?legMeName():n)||'단장'):n||'단장'; }
function legRec(){ if(G.gmRec)return G.gmRec; const D={y:null,L:[]}; try{ legBackfill(D); }catch(e){} return D; }
function legEnsure(){ const D=G.gmRec||(G.gmRec=legRec()); legMigrate(D); return D; }
/* 상세 개인 경력은 구단·재임 구간별로 복원한다. 시즌 중 퇴임은 승패만 있고 완료 시즌·우승은 없다. */
function legBackfillHuman(D,k,n,S,closed,tid){ let cur=null; for(const s of (S||[]).slice().sort((a,b)=>a.y-b.y)){ if(s.tid==null||s.part&&!(s.w||s.l||s.t))continue; if(!cur||cur.t!==s.tid||s.y>cur.y1+1){ cur={k,n,t:s.tid,y0:s.y,y1:s.y,s:0,w:0,l:0,ties:0,c:0,u:1,ys:[]}; D.L.push(cur); } cur.y1=s.y; if(!s.part){cur.s++;cur.ys.push(s.y);} cur.w+=s.w||0; cur.l+=s.l||0; cur.ties+=s.t||0; if(!s.part&&s.ch===1)cur.c++; cur._part=!!s.part; }
  for(const r of D.L.filter(r=>r.k===k)){ if(closed||r!==cur||r.t!==tid||r._part)r.endD=G.day; delete r._part; } }
/* 옛 저장: 단장 계보·내 시즌 기록·지금 AI 단장의 재임 기간으로 되살린다 */
function legBackfill(D){ const H=(G.history||[]).filter(h=>h.order&&h.order[0]&&h.order[0].w!=null); D.y=H.length?Math.max(...H.map(h=>h.y)):null; D.v=2;
  (G.gmLine||[]).forEach((x,i)=>{ if(x.seasL?.length)legBackfillHuman(D,'u'+i,x.name,x.seasL,true,x.tid); else D.L.push({k:'u'+i,n:x.name,t:x.tid,y0:x.from,y1:x.to,s:x.seas||x.n||0,w:x.w||0,l:x.l||0,ties:x.t||0,c:x.champ||0,u:1,endD:G.day}); });
  legBackfillHuman(D,legMeK(),legMeName(),G.myC?.seas,!!G.unemp,G.myC?.tid);
  for(const t of G.teams){ const g=t.gm; if(!g||g.interim||t.id===G.user&&!G.unemp)continue; const Hs=H.filter(h=>h.y>=g.since); if(!Hs.length)continue; const r={k:g.id,n:g.name,t:t.id,y0:Hs[0].y,y1:Hs[Hs.length-1].y,s:0,w:0,l:0,c:0};
    for(const h of Hs){ const o=h.order.find(o=>o.tid===t.id); if(!o)continue; r.s++; r.w+=o.w||0; r.l+=o.l||0; r.ties=(r.ties||0)+(o.t||0); if(h.champ===t.id)r.c++; } if(r.s)D.L.push(r); } }
/* 이미 만들어진 옛 역대 기록도 상세 경력이 전 기간을 덮는 사람만 고친다. 잘린 장기 경력은 버리지 않는다. */
function legMigrate(D=G.gmRec){ if(!D||D.v===2)return 0; const B={L:[]}; legBackfill(B); let n=0; const keys=new Set((G.gmLine||[]).flatMap((x,i)=>x.seasL?.length?['u'+i]:[])); if(G.myC?.seas?.length)keys.add(legMeK()); for(const k of keys){ const old=D.L.filter(r=>r.k===k), fresh=B.L.filter(r=>r.k===k), lo=Math.min(...fresh.map(r=>r.y0)), hi=Math.max(...fresh.map(r=>r.y1));
    if(fresh.length&&(!old.length||lo<=Math.min(...old.map(r=>r.y0))&&hi>=Math.max(...old.map(r=>r.y1))&&sum(fresh.map(r=>r.s))>=sum(old.map(r=>r.s)))){ D.L=D.L.filter(r=>r.k!==k).concat(fresh); n++; } }
  for(const r of D.L)if(r.u)r.n=legPersonName(r.k,r.n); D.v=2; return n; }
const legPct=x=>x.w+x.l?x.w/(x.w+x.l):0;
/* 단장 명예의 전당 점수 = 우승 ×10 + 재임 시즌 + (승률 − .500) ×100 (짧은 재임은 승률 몫을 줄인다) */
function legScore(x){ return x.c*10+x.s+Math.round((legPct(x)-.5)*100*Math.min(1,x.s/5)); }
function legTrim(D){ if(D.L.length<=LEG_MAX)return; const ranked=D.L.slice().sort((a,b)=>(b.y1>=D.y)-(a.y1>=D.y)||Number(!!b.u)-Number(!!a.u)||legScore(b)-legScore(a)||b.y1-a.y1),keep=new Set(ranked.slice(0,LEG_MAX));D.L=D.L.filter(x=>keep.has(x)); }
/* 결산 전에 초기화하고, 개인 경력과 같은 부임 후 승패·시즌 종료 당시 단장에게 귀속한다. */
function legSeason(owners){ const L=G.last; if(!L||!L.order)return; const D=legEnsure(), y=L.y; if(D.y!=null&&y<=D.y)return; D.y=y; const champ=L.ps&&L.ps.champ;
  for(const o of L.order){const tid=o.tid,finished=G.gmLegFinish?.y===y&&G.gmLegFinish.by?.[tid],owner=finished||(owners&&owners[tid]);let k,n,u=0,w=o.w||0,l=o.l||0,ties=o.t||0,c=champ===tid?1:0;
    if(owner?.u&&owner.psDone)continue;if(owner){if(owner.i)continue;({k,n,u=0}=owner);w=Math.max(0,w-(owner.w||0));l=Math.max(0,l-(owner.l||0));ties=Math.max(0,ties-(owner.ties||0));if(u){if(owner.psDone)c=0;}} /* 시즌 도중 맡은 단장은 부임 뒤 승패만(AI 단장도, 검수 131·132). 시즌을 대행으로 마친 구단은 정식 단장 기록이 없다 */
    else if(tid===G.user&&!G.unemp){const J=G.gmJoin;if(J&&J.y===y&&J.tid===tid&&J.psDone)continue;k=legMeK();n=legMeName();u=1;const mine=(G.myC?.seas||[]).find(s=>s.y===y&&s.tid===tid&&!s.part);w=mine?mine.w:Math.max(0,w-(J?.w||0));l=mine?mine.l:Math.max(0,l-(J?.l||0));ties=mine?mine.t||0:Math.max(0,ties-(J?.t||0));}
    else{const g=team(tid).gm;if(!g||g.interim)continue;k=g.id;n=g.name;}
    n=legPersonName(k,n);const credited=D.L.find(x=>x.k===k&&x.t===tid&&x.ys?.includes(y)); if(credited){ credited.n=n; if(owner?.endD)credited.endD=owner.endD; if(u&&owner?.endD)try{withRng(y*1009+tid*37,()=>legHonor(tid,k,n));}catch(e){} continue; } /* 결산 전 퇴임 경력을 복원한 사람은 이미 그해가 들어 있다. 다른 단장의 결산은 계속한다. */
    let r=D.L.find(x=>x.k===k&&x.t===tid&&(!x.endD||owner?.endD===x.endD)&&x.y1>=y-1);if(!r){r={k,n,t:tid,y0:y,y1:y,s:0,w:0,l:0,ties:0,c:0};if(u)r.u=1;if(owner?.endD)r.endD=owner.endD;D.L.push(r);}r.n=n;r.y1=y;r.s++;r.w+=w;r.l+=l;r.ties=(r.ties||0)+ties;r.c+=c;(r.ys=r.ys||[]).push(y);
    if(u&&owner?.endD)try{withRng(y*1009+tid*37,()=>legHonor(tid,k,n));}catch(e){} /* 마지막 결산으로 기준을 채운 퇴임 단장에게도 공로를 남긴다. 후속 기사는 주 난수를 쓰지 않는다. */
  }if(G.gmLegFinish?.y===y)delete G.gmLegFinish;legTrim(D);try{legOwnerOffer();}catch(e){} try{legStadOffer();}catch(e){} }
function legOwners(){legTrack();const O={},St=G.gmSt||{};for(const t of G.teams){if(t.id===G.user&&!G.unemp){const J=G.gmJoin&&G.gmJoin.y===G.year&&G.gmJoin.tid===t.id?G.gmJoin:null;O[t.id]={k:legMeK(),n:legMeName(),u:1,w:J?.w||0,l:J?.l||0,ties:J?.t||0,psDone:!!J?.psDone};}else if(t.gm){const x=St[t.id],y=G.sea&&G.sea.y;const st=x&&x.k===t.gm.id&&x.y===y?x:null;O[t.id]={k:t.gm.id,n:t.gm.name,w:st?st.w0:0,l:st?st.l0:0,ties:st?st.t0||0:0,...(t.gm.interim?{i:1}:{})};}}return O;}
/* 우승 결정 경기의 실제 단장을 저장한다. 결산 전 이직·복귀나 재처리로 덮어쓰지 않는다. */
function legFinishOwners(){ if(!G.ps?.done)return null; const O=legOwners(), F=G.gmLegFinish?.y===G.year?G.gmLegFinish:(G.gmLegFinish={y:G.year,by:{}}); for(const [tid,o] of Object.entries(O))if(!F.by[tid])F.by[tid]={...o}; return F; }
/* 구단별 지금 단장의 재임 시작점(그해 부임 때 팀 승패). 시즌 도중 단장이 바뀌면 떠난 단장에게 그때까지 승패를 남긴다(검수 131·132: 경질 전 정식 단장 몫이 대행·후임에게 넘어가거나 사라짐) */
function legTrack(){ const S=G.sea; if(!S||!S.rec||!G.teams)return; const St=G.gmSt=G.gmSt||{}; const y=S.y??G.year, settled=!!(G.last&&G.last.y>=y)||G.gmRec?.y>=y; const over=G.ps&&G.ps.done&&!settled;
  for(const t of G.teams){ const me=t.id===G.user&&!G.unemp, g=t.gm; const cur=me?{k:legMeK(),n:legMeName(),u:1}:g?{k:g.id,n:g.name,i:!!g.interim}:null; const r=S.rec[t.id]||{w:0,l:0,t:0}; let x=St[t.id];
    if(x&&x.y!==y){ x.y=y; x.w0=0; x.l0=0; x.t0=0; } /* 새 시즌: 승패는 0부터 */
    if(x&&cur&&x.k===cur.k)continue;
    if(x&&!x.i&&x.k!=null&&!settled){ const w=Math.max(0,(r.w||0)-(x.w0||0)), l=Math.max(0,(r.l||0)-(x.l0||0)), ties=Math.max(0,(r.t||0)-(x.t0||0));
      if(over){ const F=G.gmLegFinish?.y===y?G.gmLegFinish:(G.gmLegFinish={y,by:{}}); if(!F.by[t.id])F.by[t.id]={k:x.k,n:legPersonName(x.k,x.n),u:x.u||0,w:x.w0||0,l:x.l0||0,ties:x.t0||0,endD:G.day}; } /* 시즌을 마친 뒤 떠난 단장: 그 시즌은 그의 것 */
      else if(w+l+ties>0){ const D=legEnsure(); let row=D.L.find(z=>z.k===x.k&&z.t===t.id&&!z.endD&&z.y1>=y-1); if(!row){ row={k:x.k,n:legPersonName(x.k,x.n),t:t.id,y0:y,y1:y,s:0,w:0,l:0,ties:0,c:0}; if(x.u)row.u=1; D.L.push(row); } row.y1=y; row.w+=w; row.l+=l; row.ties=(row.ties||0)+ties; row.endD=G.day; } } /* 시즌 중 퇴임은 무승부도 남긴다. 결산된 시즌의 승패는 다시 더하지 않는다. */
    St[t.id]=cur?{...cur,y,w0:x===undefined?0:r.w||0,l0:x===undefined?0:r.l||0,t0:x===undefined?0:r.t||0}:null; } } /* 처음 추적하는 옛 저장: 지금 단장이 시즌 처음부터 맡았다고 본다 */
/* 한 사람이 한 구단에서 쌓은 합(여러 번 맡았으면 더한다) */
function legAt(k,tid){ const A=legRec().L.filter(x=>x.k===k&&x.t===tid); return {s:sum(A.map(x=>x.s)),c:sum(A.map(x=>x.c)),w:sum(A.map(x=>x.w)),l:sum(A.map(x=>x.l)),ties:sum(A.map(x=>x.ties||0)),y0:A.length?Math.min(...A.map(x=>x.y0)):null,y1:A.length?Math.max(...A.map(x=>x.y1)):null}; }
const legHonQ=a=>(a.s>=LEG_HON.s&&a.c>=LEG_HON.c)||a.c>=LEG_HON.c5;
/* 지금 그 구단을 맡고 있는가 */
function legCur(x){if(x.endD)return false;const match=y=>!y.endD&&y.k===x.k&&y.t===x.t;const last=legRec().L.filter(match).reverse().sort((a,b)=>b.y0-a.y0||b.y1-a.y1).at(0);if(last&&last!==x&&(G.gmRec||last.y0!==x.y0||last.y1!==x.y1))return false;if(x.u)return x.k===legMeK()&&x.t===G.user&&!G.unemp;const g=team(x.t)&&team(x.t).gm;return !!(g&&g.id===x.k);}
/* 구단 공로자: 기준을 채운 단장이 그 구단을 떠나거나 물러나면 구단 역사에 이름을 남기고 기사가 난다(내 단장만 기사, 구단마다 한 번) */
function legHonor(tid,k=legMeK(),name){ if(tid==null)return null; const a=legAt(k,tid); if(!legHonQ(a))return null; G.gmLeg=G.gmLeg||{hon:[],pres:null}; if(G.gmLeg.hon.some(h=>h.k===k&&h.t===tid))return null;
  const n=legPersonName(k,name), pct=legPct(a).toFixed(3).replace(/^0/,''), h={k,n,t:tid,y:G.year,y0:a.y0,y1:a.y1,s:a.s,c:a.c}; G.gmLeg.hon.push(h);
  try{ chron('gm',`${n} 단장, 구단 공로자로 이름을 남김 (${a.y0}~${a.y1}, ${a.s}시즌, 우승 ${a.c}회)`,null,tid); }catch(e){}
  try{ news('구단',`${tshort(tid)}, ${n} 전 단장의 공로를 기린다`,`${a.y0}년부터 ${a.s}시즌 동안 ${tname(tid)}을(를) 이끈 ${n} 단장이 물러났습니다. 한국시리즈 우승 ${a.c}회, 정규시즌 승률 ${pct}. 구단은 구단 역사에 그의 이름을 공로자로 남기기로 했습니다.`,2); }catch(e){}
  return h; }
/* 구단주의 사장(대표이사)·고문 제안: 한 번만. 사장 수락은 legPresTake로 실제 취임, 고문 수락은 기록만 */
function legOwnerOffer(){ G.gmLeg=G.gmLeg||{hon:[],pres:null}; if(G.gmLeg.pres||G.unemp||G.user==null||G.gameOver)return null; const t=team(G.user);if(!t||t.indie)return null;{const J=G.gmJoin;if(J&&J.y===G.year&&J.tid===G.user&&J.psDone)return null;} /* 시즌이 끝난 뒤 다시 맡은 구단: 이전 재임 기록으로 제안하지 않는다(PR #4 검수) */const r=legRec().L.find(x=>x.k===legMeK()&&x.t===G.user&&!x.endD&&x.y1===legRec().y);
  if(!r||r.s<LEG_PRES.s||(t.trust??0)<LEG_PRES.trust)return null; const age=typeof meAge==='function'?meAge():null; const adv=age!=null&&age>=65; const role=adv?'구단 고문':'대표이사(사장)';
  G.gmLeg.pres={y:G.year,tid:G.user,k:legMeK(),n:legMeName(),role,ans:null,s:r.s};
  const pm=mail('구단주실',`${role} 자리를 제안합니다`,`${r.y0}년부터 ${r.s}시즌 동안 구단을 맡아 주셨습니다. 구단주는 단장님께 ${adv?'물러나신 뒤에도 구단 고문으로 남아 주실 것':'대표이사(사장)를 겸해 구단 운영 전반을 맡아 주실 것'}을 제안합니다.\n\n${adv?'고문은 명예직입니다. 수락하든 사양하든 구단 운영과 단장 업무는 지금처럼 이어지고, 답은 구단 연대기와 단장 레거시에만 남습니다.':`수락하면 ${bossOf(G.user).ceo.name} 사장이 물러나고 단장님이 사장을 겸합니다. 단장 업무는 그대로이고 사장 지시·동석 초대는 더 없습니다. 구단을 떠나면 새 사장이 옵니다. 사양하면 지금처럼 이어집니다. 답은 구단 연대기와 단장 레거시에 남습니다.`}`,{imp:true,kind:'경력',acts:[{l:'수락합니다',a:'legPres',v:'1'},{l:'정중히 사양합니다',a:'legPres',v:'0'}]}); if(pm&&pm.id)G.gmLeg.pres.mid=pm.id;
  return G.gmLeg.pres; }
/* 답하기 전에 그 구단을 떠나면 제안은 끝난다: 소식함에 미결로 남지 않게(PR #4 검수) */
function legPresVoid(tid,k){ const P=G.gmLeg&&G.gmLeg.pres; if(!P||P.ans!=null||P.tid!==tid||P.k!==k)return; /* 제안 기록은 그대로 두고(답은 legPresAns가 막는다) 소식함 미결 버튼만 닫는다 */ for(const m of (G.mail||[]))if(m.id===P.mid||(m.acts||[]).some(a=>a.a==='legPres')){ m.acts=(m.acts||[]).filter(a=>a.a!=='legPres'); m.read=true; m.imp=false; } }
function legPresAns(v){ const P=G.gmLeg&&G.gmLeg.pres; if(!P||P.ans!=null)return '이미 답했습니다.';if(G.unemp||P.tid!==G.user||P.k!==legMeK())return '이전 구단 또는 전임 단장에게 온 제안이라 답할 수 없습니다.'; P.ans=v?1:0; P.ad=G.year; for(const m of G.mail||[])if(m.id===P.mid||(m.acts||[]).some(a=>a.a==='legPres')){m.acts=(m.acts||[]).filter(a=>a.a!=='legPres');m.imp=false;m.read=true;m.closed={label:'답변 완료',text:v?'제안을 수락했습니다.':'제안을 사양했습니다.'};G.stops=(G.stops||[]).filter(x=>x.id!==m.id);}
  try{ chron('gm',`${legMeName()} 단장, 구단주의 ${P.role} 제안을 ${v?'수락':'사양'}`,null,P.tid); }catch(e){}
  if(v)try{ news('구단',`${tshort(P.tid)} ${legMeName()} 단장, ${P.role}${P.role.startsWith('대표')?' 겸임':''}`,`${P.s}시즌 동안 구단을 이끈 ${legMeName()} 단장이 구단주의 제안을 받아들였습니다.`,1); }catch(e){}
  if(v)try{ legPresTake(); }catch(e){} /* 사장 수락은 실제 취임(고문은 기록만) */
  return ''; }
/* 대표이사(사장) 겸임 수락은 실제 인사다(cafe 12-09 수렵기병: 수락 뒤에도 다른 사장이 그대로 남아 있었다).
   전임 사장은 퇴임하고 bossOf(tid).ceo가 단장 자신(self:true)이 된다. 사장 지시·동석 초대·사장실 메일·친밀도·정년 퇴임·인수 교체는 self 사장에게 일어나지 않는다.
   단장이 구단을 떠나면(경질·사임·이직·세대 교체) 그 구단에 새 사장이 온다. 고문 제안은 기록만. 모두 해시 기반(main R() 없음) */
const LEG_CEO_CAR='단장 겸 대표이사';
function legCeoSelf(tid){ const B=G.boss&&G.boss[tid??G.user]; return !!(B&&B.ceo&&B.ceo.self); }
function legPresTake(quiet){ const P=G.gmLeg&&G.gmLeg.pres; if(!P||P.ans!==1||!String(P.role||'').startsWith('대표')||P.took!=null)return false;
  if(G.unemp||G.user==null||P.tid!==G.user||P.k!==legMeK()||!team(P.tid)||team(P.tid).indie)return false; /* 이미 떠난 구단의 수락(옛 저장): 사람은 바꾸지 않는다 */
  const tid=P.tid, B=bossOf(tid); P.took=G.year; if(B.ceo&&B.ceo.self)return false;
  const old=JSON.parse(JSON.stringify(B)), age=(typeof meAge==='function'&&meAge())||(B.ceo&&B.ceo.age)||55;
  P.prevCeo={id:old.ceo.id,name:old.ceo.name,age:old.ceo.age,y:G.year};
  B.ceo={self:true,k:P.k,id:'ceo'+tid+':gm:'+P.k,name:legMeName(),age,ageY:G.year,bornY:G.year-age,rap:30,rapD:G.day,car:LEG_CEO_CAR};
  try{ if(typeof ownershipPeopleChanged==='function')ownershipPeopleChanged(tid,old,B,{ceoChanged:true}); }catch(e){} /* 전임 사장의 초대·동석 일정·지시는 불이익 없이 닫힌다 */
  const txt=`${old.ceo.name} 사장이 물러나고 ${B.ceo.name} 단장이 대표이사(사장)를 겸합니다. 모기업·구단주·지원 방침은 그대로입니다.`;
  let rec=false; try{ if(G.ownership&&G.ownership.clubs&&G.ownership.clubs[tid]){ const to=ownershipSnapshot(tid); ownershipRecord(tid,'ceo','전임 사장 퇴임·단장 사장 겸임',txt,Object.assign({},to,{ceo:old.ceo.name,ceoId:old.ceo.id}),to); rec=true; } }catch(e){}
  if(!rec)try{ chron('gm',`전임 사장 퇴임: ${old.ceo.name} 사장이 물러나고 ${B.ceo.name} 단장이 대표이사(사장) 겸임`,null,tid); }catch(e){}
  if(!quiet)try{ news('구단',`${tshort(tid)} ${old.ceo.name} 사장 퇴임`,txt,0); }catch(e){}
  return true; }
/* 단장이 떠난 구단(또는 같은 구단의 다음 세대 단장)에는 새 사장이 온다. force: 떠나는 길(myCClose)에서 부른다 */
function legPresEnd(tid,force){ const B=G.boss&&G.boss[tid]; if(!B||!B.ceo||!B.ceo.self)return false; if(!force&&!G.unemp&&G.user===tid&&B.ceo.k===legMeK())return false;
  const me=B.ceo, seed='ceo-gmleave:'+tid+':'+me.k+':'+G.year+':'+G.day, age=46+Math.floor(seededRand(seed+':age')()*12);
  B.ceo={id:'ceo'+tid+':after:'+me.k+':'+G.year,name:nameH(seed),age,ageY:G.year,bornY:G.year-age,rap:30,car:['그룹 전략실 출신','재무 담당 임원 출신','마케팅 임원 출신','계열사 대표 출신'][Math.floor(seededRand(seed+':car')()*4)]};
  const P=G.gmLeg&&G.gmLeg.pres; if(P&&P.tid===tid&&P.endY==null)P.endY=G.year;
  try{ if(typeof ownershipPeopleChanged==='function')ownershipPeopleChanged(tid,{own:B.own,ceo:me},B,{ceoChanged:true}); }catch(e){}
  const txt=`${me.name} 단장이 구단을 떠나며 겸하던 대표이사(사장)에서도 물러났습니다. 새 사장으로 ${B.ceo.name}(${B.ceo.car})이(가) 취임했습니다.`;
  let rec=false; try{ if(G.ownership&&G.ownership.clubs&&G.ownership.clubs[tid]){ const to=ownershipSnapshot(tid); ownershipRecord(tid,'ceo','단장 겸임 사장 퇴임·후임 선임',txt,Object.assign({},to,{ceo:me.name,ceoId:me.id}),to); rec=true; } }catch(e){}
  if(!rec)try{ chron('gm',`${me.name} 단장 겸 사장 퇴임, ${B.ceo.name} 사장 취임`,null,tid); }catch(e){}
  return true; }
/* 매일·불러올 때: 떠난 구단에 남은 self 사장을 정리하고, 수락했지만 아직 바뀌지 않은 옛 저장을 한 번 반영한다(멱등, 난수 없음) */
function legPresSync(quiet){ if(G&&G.boss)for(const k of Object.keys(G.boss))try{ legPresEnd(+k); }catch(e){} try{ legPresTake(quiet); }catch(e){} }
/* 5년 구간: 리그 역대 최고 5년(구단마다 겹치지 않게)과 내 최고 5년 */
function legWins5(){ const H=(G.history||[]).filter(h=>h.order&&h.order[0]&&h.order[0].w!=null); const W=[];
  for(const t of G.teams)for(let i=0;i+5<=H.length;i++){ const S=H.slice(i,i+5); if(S[4].y-S[0].y!==4||finClubEra(t.id,S[0].y)!==finClubEra(t.id,S[4].y))continue; let w=0,l=0,c=0; for(const h of S){ const o=h.order.find(o=>o.tid===t.id); if(!o){ w=-1; break; } w+=o.w||0; l+=o.l||0; if(h.champ===t.id)c++; } if(w>=0)W.push({t:t.id,y0:S[0].y,y1:S[4].y,w,l,c}); }
  const sc=x=>x.c*1000+legPct(x); W.sort((a,b)=>sc(b)-sc(a)); const pick=[]; for(const x of W)if(!pick.some(p=>p.t===x.t&&p.y1>=x.y0&&x.y1>=p.y0))pick.push(x);
  const D=legRec().L;
  const gmOf5=x=>{ const y=x.y0+2, rows=D.filter(r=>r.t===x.t&&r.y0<=y&&r.y1>=y);
    // A part-season stint can cover the same calendar year as its successor.
    const r=rows.find(r=>r.ys?.includes(y))||rows.filter(r=>!Array.isArray(r.ys)&&r.s>0).sort((a,b)=>b.y0-a.y0||b.y1-a.y1)[0];
    return r?legPersonName(r.k,r.n):null;
  };
  for(const x of pick){ x.gm=gmOf5(x); x.sc=sc(x); }
  const S=((G.myC&&G.myC.seas)||[]).filter(s=>!s.part).slice().sort((a,b)=>a.y-b.y); let me=null;
  for(let i=0;i+5<=S.length;i++){ const Q=S.slice(i,i+5); if(Q[4].y-Q[0].y!==4||Q.some((s,j)=>s.tid!==Q[0].tid||s.y!==Q[0].y+j)||finClubEra(Q[0].tid,Q[0].y)!==finClubEra(Q[0].tid,Q[4].y))continue; const x={t:Q[0].tid,y0:Q[0].y,y1:Q[4].y,w:sum(Q.map(s=>s.w)),l:sum(Q.map(s=>s.l)),c:Q.filter(s=>s.ch===1).length}; x.sc=sc(x); if(!me||x.sc>me.sc)me=x; }
  if(me){ me.gm=legMeName(); me.rk=W.filter(p=>sc(p)>me.sc).length+1; }
  return {top:pick,me}; }
/* 사람별 합계(단장 명예의 전당) */
function legPeople(){ const M=new Map(); for(const x of legRec().L){ let p=M.get(x.k); if(!p){ p={k:x.k,n:legPersonName(x.k,x.n),u:!!x.u,ts:[],s:0,w:0,l:0,ties:0,c:0,y0:x.y0,y1:x.y1,cur:false}; M.set(x.k,p); }
    if(!p.ts.includes(x.t))p.ts.push(x.t); p.s+=x.s; p.w+=x.w; p.l+=x.l; p.ties+=x.ties||0; p.c+=x.c; p.y0=Math.min(p.y0,x.y0); if(x.y1>=p.y1){ p.y1=x.y1; p.n=legPersonName(x.k,x.n); } if(legCur(x))p.cur=true; }
  const L=[...M.values()]; L.forEach(p=>p.sc=legScore(p)); return L.sort((a,b)=>b.sc-a.sc||b.c-a.c||b.s-a.s); }
(function(){
  const wrap=(name,after,before)=>{ try{ const f=eval(name); if(typeof f!=='function')return; const g=function(){ let b; if(before)try{ b=before.apply(this,arguments); }catch(e){} const r=f.apply(this,arguments); if(after)try{ after.call(this,r,arguments,b); }catch(e){} return r; }; eval(name+'=g'); }catch(e){} };
  wrap('settlementCore',(r,a,b)=>legSeason(b),()=>{legEnsure();return legOwners();});
  /* 단장이 바뀐 날 경기 전에 재임 구간을 끊는다(사용자 결정은 날 사이에, AI 경질은 그날 일일 처리에서 일어난다) */
  wrap('psDayCore',null,()=>legTrack());
  wrap('switchTeam',()=>legTrack(),function(tid){legEnsure();if(myCOver()){const g=team(tid)?.gm;if(g&&!g.interim){const F=G.gmLegFinish?.y===G.year?G.gmLegFinish:(G.gmLegFinish={y:G.year,by:{}});legTrack();const st=G.gmSt?.[tid],from=st&&st.k===g.id?st:null;if(!F.by[tid])F.by[tid]={k:g.id,n:g.name,endD:G.day,w:from?.w0||0,l:from?.l0||0,ties:from?.t0||0};}}});
  wrap('archPlayer',(r,a)=>{const p=a[0],x=p&&G.arch?.[p.id];if(x&&p.fr){ if(WORLD_BUILD)x.fr={...p.fr}; else x.franchise={...p.fr}; }if(x)meTradeAgeMigrate();});
  /* 맡은 구단을 떠나는 모든 길(이직·사임·경질·계약 만료·세대 교체)이 지나는 곳 */
  wrap('myCClose',(r,a,b)=>{if(b?.tid!=null){const D=legEnsure();for(const x of D.L)if(x.k===b.k&&x.t===b.tid&&!x.endD)x.endD=G.day;legHonor(b.tid,b.k,b.n);legPresVoid(b.tid,b.k);legPresEnd(b.tid,true);}},()=>{legEnsure();const tid=G.myC&&G.myC.tid,J=G.gmJoin;if(tid!=null&&myCOver()&&!(J&&J.y===G.year&&J.tid===tid&&J.psDone)){const F=G.gmLegFinish?.y===G.year?G.gmLegFinish:(G.gmLegFinish={y:G.year,by:{}});if(!F.by[tid])F.by[tid]={k:legMeK(),n:legMeName(),u:1,w:J?.w||0,l:J?.l||0,ties:J?.t||0,endD:G.day};else if(F.by[tid].k===legMeK())F.by[tid].endD=G.day;}return {tid,k:legMeK(),n:legMeName()};});
})();

/* ===== 내 이름의 구장 (장기 기획 11-11) =====
   한 구단에서 12시즌 이상 + 우승 2회 이상(또는 15시즌 이상 + 우승 1회 이상)이면, 구단주와 연고 도시가 단장의 공로를 기려 구장 이름에 단장 이름을 붙이자고 제안한다(게임 기준, 실제 제도 근거 없음).
   한 게임에 한 번. 받아들이면 구장 이름이 바뀌고, 그 뒤 신구장이 열려도 같은 이름을 잇는다. 옛 이름은 구장 이름 이력에 남는다 */
const LEG_STAD={s:12,c:2,s2:15,c2:1};
function legStadQ(tid){ const a=legAt(legMeK(),tid); return (a.s>=LEG_STAD.s&&a.c>=LEG_STAD.c)||(a.s>=LEG_STAD.s2&&a.c>=LEG_STAD.c2); }
function legStadOffer(){ G.gmLeg=G.gmLeg||{hon:[],pres:null}; if(G.gmLeg.stad||G.gmLeg.stadAsk||G.unemp||G.user==null||G.gameOver)return null; const tid=G.user; if(!legStadQ(tid))return null;
  const a=legAt(legMeK(),tid), nm=legMeName(), t=team(tid), k=legMeK(); G.gmLeg.stadAsk={tid,y:G.year,k};
  evNew('stadNm',`${t.city}시와 구단, '${nm} 구장' 명명을 제안합니다`,`구단주 ${bossOf(tid).own.name}: "단장님이 ${a.s}시즌 동안 우승 ${a.c}회를 이끌었습니다. ${t.city}시와 뜻을 모아 구장에 단장님 이름을 붙이고 싶습니다."`,
    [{l:`${nm} 필드`,fx:`구장 이름이 '${nm} 필드'가 됩니다. 팬 여론 호전`},{l:`${nm} 기념구장`,fx:`구장 이름이 '${nm} 기념구장'이 됩니다. 팬 여론 호전`},{l:'사양한다',fx:'지금 이름을 지킵니다. 구단주 신뢰 조금 상승'}],{def:0,exp:21,data:{tid,nm,k},from:'구단주'}); return true; }
function legStadOwn(e){ const d=e.data||{},start=G.gmP?.d0; return !G.unemp&&d.tid===G.user&&(d.k!=null?d.k===legMeK():d.nm===legMeName()&&(start==null||e.day>=start)&&!((G.gmLine||[]).length&&start!=null&&e.day<=start)); }
function legStadVoid(e){e.done=true;e.void=true;e.res='전임 단장에게 온 구장 명명 제안이 종료됐습니다.';const m=(G.mail||[]).find(x=>x.id===e.mid);if(m){m.acts=[];m.read=true;m.imp=false;m.body+='\n\n[종료] '+e.res;}G.stops=(G.stops||[]).filter(x=>x.id!==e.mid);if(G.gmLeg?.stadAsk&&!G.gmLeg.stad)delete G.gmLeg.stadAsk;}
function legStadEnd(){ for(const e of G.evs||[])if(e.k==='stadNm'&&!e.done)legStadVoid(e); }
function legStadMigrate(){let n=0;for(const e of G.evs||[])if(e.k==='stadNm'&&!e.done){if(!legStadOwn(e)){legStadVoid(e);n++;}else if(e.data.k==null){e.data.k=legMeK();if(G.gmLeg?.stadAsk)G.gmLeg.stadAsk.k=e.data.k;n++;}}return n;}
function legStadSet(tid,n){ const S=stadOf(tid); (S.names=S.names||[]).push({until:G.day,n:stadName(tid)}); S.name=n; G.gmLeg.stad={tid,y:G.year,n,k:legMeK()};
  try{ chron('honor',`구장 이름을 '${n}'(으)로 바꿈 · ${legMeName()} 단장 공로 기념`,null,tid,{source:'stadNm:'+tid}); }catch(e){} news('구단',`${tshort(tid)} 홈구장, '${n}'(으)로 새 이름`,`${legMeName()} 단장의 공로를 기려 구단과 ${team(tid).city}시가 구장 이름을 바꿨습니다.`,2,{tid}); }
EVH.stadNm={ pick(e,i){ const {tid,nm}=e.data; if(!legStadOwn(e)){e.void=true;if(G.gmLeg?.stadAsk&&!G.gmLeg.stad)delete G.gmLeg.stadAsk;return '이전 구단 또는 전임 단장에게 온 구장 명명 제안이라 적용하지 않았습니다.';} if(i===2){ if(!team(tid).trust)team(tid).trust=50; trustUp(team(tid),1,'ev'); /* owner 12-03: was +2 (missing trust still defaults to 50 here) */ G.gmLeg.stad={tid,y:G.year,n:null,declined:1,k:legMeK()}; return '정중히 사양했습니다.'; }
  legStadSet(tid,i===0?`${nm} 필드`:`${nm} 기념구장`); if(G.pr)G.pr.fan=clamp(G.pr.fan+3,0,100); return `구장 이름이 '${stadName(tid)}'(으)로 바뀌었습니다.`; } };
