/* ===== Editor forced trade screen (owner 12-16). Engine: 22v_editor_trade (edtrCheck / edtrExec) =====
 - Editor view 'trade' (UI.edr.v). State UI.edr.trd: {a,b, ga/gb: {id:1} picked players, pa/pb: {pickKey:1}, cash (억, a -> b), fa/fb list filter, conf}.
 - Left club / right club selects -> both player lists (name, position, age, OVR, salary, 1군/2군/육성) -> summary -> [트레이드 실행] -> inline confirm.
 - Lists keep their scroll position across redraws (edtrKeep). */
const EDTR_F=[['all','전체'],['e1','1군'],['e2','2군'],['ys','육성'],['P','투수'],['B','야수']];
function edtrSt(S){ S=S||edrSt(); let T=S.trd; const ok=t=>t!=null&&G.teams[t];
  if(!T||T.g!==G){ const a=ok(G.user)&&!G.unemp?G.user:0; T=S.trd={g:G,a,b:G.teams.find(t=>t.id!==a).id,ga:{},gb:{},pa:{},pb:{},cash:'',fa:'all',fb:'all',conf:false}; }
  if(!ok(T.a))T.a=0; if(!ok(T.b)||T.b===T.a)T.b=G.teams.find(t=>t.id!==T.a).id; return T; }
const edtrGrp=p=>p.ys?'육성':milServing(p)?'군 복무':p.e1?'1군':'2군';
function edtrSpec(T){ const k=o=>Object.keys(o||{}).filter(x=>o[x]); const c=Math.round((parseFloat(String(T.cash).replace(/,/g,''))||0)*100);
  return {a:T.a,b:T.b,ga:k(T.ga).map(Number),gb:k(T.gb).map(Number),pa:k(T.pa),pb:k(T.pb),cash:c}; }
function edtrRows(T,side){ const tid=T[side], sel=T['g'+side], f=T['f'+side]||'all', ord={'1군':0,'2군':1,'군 복무':2,'육성':3};
  const L=playersOf(tid).filter(p=>!p.prospect&&!p.fdPool).filter(p=>f==='all'||(f==='e1'?!p.ys&&p.e1:f==='e2'?!p.ys&&!p.e1:f==='ys'?p.ys:f==='P'?p.isP:!p.isP))
    .sort((x,y)=>ord[edtrGrp(x)]-ord[edtrGrp(y)]||(!!x.isP-!!y.isP)||ovr(y)-ovr(x)||x.id-y.id);
  if(!L.length)return '<p class="small muted edtr-empty">선수가 없습니다.</p>';
  return L.map(p=>{ const why=edtrMoveWhy(p,tid), on=!!sel[p.id]&&!why;
    return `<label class="edtr-row${on?' on':''}${why?' off':''}"${why?` title="${esc(why)}"`:''}><input type="checkbox" data-edtr-p="${side}:${p.id}"${on?' checked':''}${why?' disabled':''}><b class="edtr-n">${esc(p.name)}</b><span class="edtr-pos">${esc(p.isP?(p.role||'투수'):(POSK[p.pos]||p.pos))}</span><span class="num">${p.age}</span><span class="num edtr-ovr">${dv(ovr(p))}</span><span class="num edtr-sal">${esc(money(p.sal||0))}</span><span class="edtr-g">${edtrGrp(p)}</span></label>`; }).join(''); }
function edtrPicks(T,side){ let L=[]; try{ L=pkHeldF(T[side]); }catch(e){} if(!L.length)return ''; const sel=T['p'+side], n=Object.keys(sel).filter(k=>sel[k]).length;
  return `<details class="edtr-pk"${n?' open':''}><summary>지명권${n?` ${n}장`:''}</summary><div class="edtr-pkl">${L.map(k=>`<label class="chip${sel[k]?' on':''}"><input type="checkbox" data-edtr-k="${side}:${esc(k)}"${sel[k]?' checked':''}>${esc(pkName(k))}</label>`).join('')}</div></details>`; }
function edtrClubSel(T,side){ const cur=T[side], other=T[side==='a'?'b':'a'];
  return `<select data-edtr="${side}" aria-label="${side==='a'?'왼쪽':'오른쪽'} 구단">${G.teams.filter(t=>t.id!==other).map(t=>`<option value="${t.id}"${t.id===cur?' selected':''}>${esc(tfull(t))}${t.id===G.user&&!G.unemp?' (우리)':''}</option>`).join('')}</select>`; }
function edtrCol(T,side){ return `<section class="edtr-col"><div class="row edtr-ch">${edtrClubSel(T,side)}<select data-edtr="f${side}" aria-label="목록 거르기">${EDTR_F.map(([v,l])=>`<option value="${v}"${T['f'+side]===v?' selected':''}>${l}</option>`).join('')}</select></div>
  <div class="edtr-hd"><span></span><b>이름</b><span>포지션</span><span class="num">나이</span><span class="num">능력</span><span class="num">연봉</span><span>구분</span></div>
  <div class="edtr-list" data-edtr-list="${side}">${edtrRows(T,side)}</div>${edtrPicks(T,side)}</section>`; }
function edtrSummary(T){ const sp=edtrSpec(T); if(!sp.ga.length&&!sp.gb.length)return {html:'<p class="small muted">양쪽 목록에서 보낼 선수를 체크하세요. 한쪽만 보내도 됩니다.</p>',ok:false};
  const c=edtrCheck(sp); const P=id=>G.players[id], nm=L=>L.map(id=>P(id)?esc(P(id).name):'?').join(', ')||'없음';
  const pk=L=>L.length?` + 지명권 ${L.map(k=>esc(pkName(k))).join(', ')}`:'', cash=v=>v>0?` + 현금 ${esc(money(v))}`:'';
  const line=(from,to,ids,pks,cv)=>`<li><b>${esc(tnick(from))} → ${esc(tnick(to))}</b> ${nm(ids)}${pk(pks)}${cash(cv)}</li>`;
  let h=`<ul class="edtr-sum">${line(T.a,T.b,sp.ga,sp.pa,sp.cash)}${line(T.b,T.a,sp.gb,sp.pb,-sp.cash)}</ul>`;
  if(c.err)return {html:h+`<p class="small bad">${esc(c.err)}</p>`,ok:false};
  const cl=x=>{ const d=x.salIn-x.salOut; return `<span><b>${esc(tnick(x.tid))}</b> 연봉 ${d>=0?'+':'−'}${esc(money(Math.abs(d)))} · 정식 ${x.n0}→${x.n1}명${x.ys1!==x.ys0?` · 육성 ${x.ys0}→${x.ys1}명`:''}</span>`; };
  h+=`<div class="row edtr-cl">${cl(c.clubs[T.a])}${cl(c.clubs[T.b])}</div>`;
  if(c.warn.length)h+=c.warn.map(w=>`<p class="small warn">${esc(w)}</p>`).join('');
  return {html:h,ok:true}; }
function edtrView(S){ const T=edtrSt(S), sm=edtrSummary(T);
  const help='두 구단을 고르고 양쪽에서 보낼 선수를 체크하면 상대 동의·가치 판단·트레이드 마감·재트레이드 제한·거부권 없이 바로 맞바꿉니다. AI 구단끼리도 됩니다. 연봉·계약은 그대로 넘어가고, 받은 선수는 2군으로 합류한 뒤 1군 등록은 구단이 다시 정합니다. 외국인·입단 전 신인은 옮길 수 없고, 정식 선수 정원과 구단마다 야수 12명·투수 10명은 지켜야 합니다. 팬 반발·단장 관계 변화는 없습니다. 실행하면 이 저장에 편집 표시가 붙어 래더·프런트컵·업적에서 빠집니다.';
  const foot=T.conf&&sm.ok?`<div class="card edtr-conf" role="alertdialog" aria-label="트레이드 확인"><b>이대로 강제 트레이드할까요?</b><span class="small">되돌릴 수 없습니다. 거래 기록과 소식에 '에디터 트레이드'로 남습니다.</span><div class="row"><button class="btn primary" data-a="edtrGo">실행</button><button class="btn" data-a="edtrConf" data-v="0">취소</button></div></div>`
    :`<div class="row edtr-foot"><label class="edtr-cash">현금(억) ${hq('왼쪽 구단이 오른쪽 구단에 주는 현금입니다. 반대로 받으려면 음수(예: -5)로 넣습니다.','현금')}<input type="number" step="0.1" data-edtr="cash" value="${esc(String(T.cash??''))}" placeholder="0" inputmode="decimal"></label><button class="btn" data-a="edtrClear">선택 지우기</button><button class="btn primary" data-a="edtrConf" data-v="1"${sm.ok?'':' disabled'}>트레이드 실행</button></div>`;
  return `<div class="edtr"><div class="row edtr-top"><b>강제 트레이드</b>${hq(help,'강제 트레이드')}<button class="btn small" data-a="edtrSwap" aria-label="왼쪽·오른쪽 구단 바꾸기">⇄</button></div>
    <div class="edtr-cols">${edtrCol(T,'a')}${edtrCol(T,'b')}</div><div class="edtr-box">${sm.html}${foot}</div></div>`; }
/* redraw keeping the list and body scroll */
function edtrKeep(fn){ const q=s=>document.querySelector('#sheet '+s), keep={}; for(const s of ['a','b']){ const el=q(`[data-edtr-list="${s}"]`); if(el)keep[s]=el.scrollTop; } const body=q('.edr-body'), top=body?body.scrollTop:0;
  fn(); for(const s in keep){ const el=q(`[data-edtr-list="${s}"]`); if(el)el.scrollTop=keep[s]; } const b2=q('.edr-body'); if(b2)b2.scrollTop=top; }
Object.assign(A,{
  edtrSwap(){ const T=edtrSt(); [T.a,T.b]=[T.b,T.a]; [T.ga,T.gb]=[T.gb,T.ga]; [T.pa,T.pb]=[T.pb,T.pa]; [T.fa,T.fb]=[T.fb,T.fa]; const c=parseFloat(T.cash); if(c)T.cash=String(-c); T.conf=false; edrSt().msg=''; edrRedraw(); },
  edtrClear(){ const T=edtrSt(); T.ga={}; T.gb={}; T.pa={}; T.pb={}; T.cash=''; T.conf=false; edrSt().msg=''; edrRedraw(); },
  edtrConf(v){ const T=edtrSt(); T.conf=v==='1'; edtrKeep(edrRedraw); },
  edtrGo(){ const S=edrSt(), T=edtrSt(S); T.conf=false; const r=edtrExec(edtrSpec(T));
    if(r.err){ S.msg=r.err; S.bad=true; edrRedraw(); return; }
    T.ga={}; T.gb={}; T.pa={}; T.pb={}; T.cash=''; S.msg='트레이드했습니다. '+r.txt+(r.warn&&r.warn.length?'\n주의: '+r.warn.join('\n주의: '):''); S.bad=false; save(); render(); edrRedraw(); } });
if(typeof document!=='undefined')document.addEventListener('change',e=>{ const el=e.target; if(!el||!el.dataset||!UI.edr||UI.edr.v!=='trade')return; const S=UI.edr, T=edtrSt(S);
  if(el.dataset.edtrP){ const [s,id]=el.dataset.edtrP.split(':'); if(el.checked)T['g'+s][id]=1; else delete T['g'+s][id]; }
  else if(el.dataset.edtrK){ const i=el.dataset.edtrK.indexOf(':'), s=el.dataset.edtrK.slice(0,i), k=el.dataset.edtrK.slice(i+1); if(el.checked)T['p'+s][k]=1; else delete T['p'+s][k]; }
  else { const k=el.dataset.edtr; if(!k)return;
    if(k==='a'||k==='b'){ T[k]=+el.value; T['g'+k]={}; T['p'+k]={}; }
    else if(k==='fa'||k==='fb')T[k]=el.value;
    else if(k==='cash')T.cash=el.value;
    else return; }
  T.conf=false; S.msg=''; S.bad=false; edtrKeep(edrRedraw); });
