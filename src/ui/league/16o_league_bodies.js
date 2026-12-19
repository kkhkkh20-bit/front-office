/* 12-19 league parity: league bodies abroad (league › 협회 › 해외 기구, also opened from the overseas league row) and school bodies
   (league › 협회 › 고교 기구).
   Same shape as the domestic association and players' association pages: body, head, term, recent decisions.
   Data: 68d (lgbBody, lgbSchool), read only. Explanations only in the (?) help. */
const lgbRows=rows=>`<div class="aslist">${rows.filter(Boolean).map(([k,v])=>`<div><span class="muted">${esc(k)}</span>${v}</div>`).join('')}</div>`;
const lgbWho=H=>`<b>${esc(H.name)}</b> · ${H.age}세${H.car?' · '+esc(H.car):''}`;
const lgbTerm2=H=>`${H.since}~${H.until}년${H.n>1?` (${H.n}선)`:''}`;
function lgbDecisions(E,none){
  return E.length?`<div class="list">${E.slice(0,8).map(e=>`<div class="item"><b>${dmd(e.d)}</b> ${esc(e.t)}</div>`).join('')}</div>`:`<p class="muted">${esc(none)}</p>`;
}
function lgbBodyView(lg){
  const b=lgbBody(lg);
  if(!b)return csec('리그 기구','<p>이 리그는 기구 정보를 다루지 않습니다.</p>');
  const H=b.head,U=b.union,S=LGB_STANCE;
  const head=csec(`${esc(b.office)} ${hiI(`${b.headT} 임기는 ${b.term}년이고, ${b.pick}.${b.lg==='MLB'?' 트리플A 구단도 같은 사무국 규정을 따릅니다.':''}`)}`,
    lgbRows([[b.headT,lgbWho(H)],['성향',`<b>${S[H.stance].l}</b> · ${S[H.stance].d}`],['임기',lgbTerm2(H)],['다음 선출',`${H.until}년 말`],b.lg==='MLB'?['트리플A','같은 사무국 소속']:null]));
  const union=csec(`${esc(b.unionName)} ${hiI(b.lg==='MLB'?'선수 권리를 협상하는 노동조합입니다. 노사협약이 끝날 때 합의하지 못하면 구단들이 직장폐쇄를 할 수 있습니다.':b.lg==='NPB'?'해마다 겨울에 구단주 회의와 FA 연수·포스팅·외국인 한도를 협상합니다. 파업은 아주 드뭅니다.':'권한이 약해 리그 규정을 협상하지 않습니다.')}`,
    lgbRows([[U.title,lgbWho(U)],['성향',`<b>${S[U.stance].l}</b> · ${S[U.stance].d}`],['임기',lgbTerm2(U)],['협상력',esc(b.power)],[b.uRep,'구단마다 1명']]));
  const rule=csec(b.lg==='MLB'?'노사협약':'현행 규정',`${b.frozen?`<p class="warn" role="status">${esc(b.frozen)}</p>`:''}
    <div class="tiles">${b.rules.map(([l,v])=>`<div class="tile"><span class="g">${esc(v)}</span><span class="l">${esc(l)}</span></div>`).join('')}</div>
    ${b.cba?`<p>협약 기간 ${b.cba.from}~${b.cba.to}년 · 다음 협상 ${b.cba.to}년 12월</p>`:''}`);
  const hist=csec('최근 결정',lgbDecisions(b.events,'아직 이 게임에서 내려진 결정이 없습니다.'));
  const next=csec('다음 일정',lgbRows(b.upcoming.map(([l,d])=>[l,`<b>${dmd(d)}</b> · ${dobj(d).y}년`])));
  return `<div class="lgb-page"><div class="club-profile-grid panel-flow lgb-view ws-own">${head+union+rule+next+hist}</div></div>`;
}
const LGB_HS_NAT={kr:'한국',jp:'일본',us:'미국'};
function lgbSchoolView(){
  const cards=Object.keys(LGB_HS).map(k=>{
    const s=lgbSchool(k),H=s.head;
    return csec(`${LGB_HS_NAT[k]} · ${esc(s.name)} ${hiI(`${s.headT} 임기는 ${s.term}년이고, ${s.pick}. 학생 신분이라 선수 단체는 없습니다.`)}`,
      lgbRows([[s.headT,lgbWho(H)],['임기',lgbTerm2(H)],['주최 대회',esc(s.runs.join(' · '))],['프로 관여',esc(s.pro)],...s.rules.map(([l,v])=>[l,`<b>${esc(v)}</b>`]),
        s.events.length?['최근 결정',`<b>${dmd(s.events[0].d)}</b> ${esc(s.events[0].t)}`]:null]));
  });
  return `<div class="lgb-page"><div class="club-profile-grid panel-flow lgb-view ws-own">${cards.join('')}</div></div>`;
}
const LGB_LGS=[['MLB',lgName('MLB')],['NPB',lgName('NPB')],['CPBL',lgName('CPBL')]];
function lgbOverseasView(){
  const t=inTabs('lgbLg',LGB_LGS,'MLB');
  return t.bar+lgbBodyView(t.cur);
}
/* from the overseas league screen: open the body of the league shown there (Triple-A -> the US office) */
A.lgbGo=function(v){
  UI.it=UI.it||{};
  const lg=lgbOf(v||UI.it.ovls||'MLB');
  if(lg)UI.it.lgbLg=lg;
  UI.tab='league';UI.lseg='assoc';UI.it.mg_league_assoc='ovb';
  render();
};
