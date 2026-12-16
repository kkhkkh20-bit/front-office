/* Build a proposal without touching the save. All commitments are made by
   the engine after revalidating the selected clubs, contracts and players. */
function ovgmTradeDraft(lg,c){
  const draft=UI.ovgmTradeDraft;
  if(draft?.lg===lg&&draft.c===c)return draft;
  return {lg,c,other:c?0:1,give:[],get:[]};
}
function ovgmIncomingPanel(lg,c){
  const p=ovgmSlot(lg,c).incoming;
  if(!p||G.day>p.end)return '';
  const q=ovgmTradeQuote(lg,c,p.other,[p.give],[p.get]);
  if(q.why)return '';
  const key=[lg,c,p.give,p.get].join(':');
  return ovgmPanel(ovlNm(lg,p.other)+'의 제안 · '+dmd(p.end)+'까지',`<div class="ovgm-pair">
    <div><small>보내는 선수</small>${ovgmPerson(q.give[0])}</div>
    <div><small>받는 선수</small>${ovgmPerson(q.get[0])}</div>
    <div><small>연봉 변동 ${ovgmDollars(q.delta)}</small>
      <div class="ui-tools">${ovgmLink('ovgmReplyTrade',key+':yes','수락','btn primary')}${ovgmLink('ovgmReplyTrade',key+':no','거절')}</div></div>
    </div>`,ovgmLink('ovgmAdjustTrade',key,'조건 조정'));
}
function ovgmPackagePanel(lg,c,players){
  const d=ovgmTradeDraft(lg,c),other=d.other,key=ovgmClubKey(lg,c),o=ovgmSlot(lg,other);
  const clubs=OVL_C[lg].flatMap((_,i)=>{
    if(i===c)return [];
    const wait=ovgmTradeWait(ovgmSlot(lg,i),c);
    return [[i,ovlNm(lg,i)+(wait?' · '+wait+'일 뒤':'')]];
  });
  const choose=ovgmChoice('상대 구단','ovgmTradeOther',clubs,other,key+':');
  const q=ovgmTradeQuote(lg,c,other,d.give,d.get,players);
  const side=(k,team,title)=>{
    const group=players.filter(e=>e.lg===lg&&e.c===team&&ovgmTradeReady(e,lg))
      .sort((a,b)=>ovrRole(a).localeCompare(ovrRole(b))||a.n.localeCompare(b.n,'ko'));
    const fin=ovgmFinance(lg,team,players);
    return ovgmPanel(title+' · '+esc(OVL_C[lg][team][1]),`<p>남은 예산 ${ovgmDollars(fin.left)} · 거래 가능 ${group.length}명</p>
      ${ovgmSeq(3).map(i=>{
        const id=d[k][i]||0,player=group.find(e=>e.i===id);
        const available=group.filter(e=>e.i===id||!d[k].includes(e.i));
        const items=[[0,'선수 선택'],...available.map(e=>[e.i,ovrRole(e)+' · '+e.n+' · '+e.a+'세 · '+ovgmDollars(e.ct.amt)+(ovlegTag(e)?' · '+ovlegTag(e).l:'')])];
        return `<div class="ovgm-package">
          ${ovgmChoice(title+' '+(i+1),'ovgmTradeSelect',items,id,key+':'+other+':'+k+':'+i+':')}
          ${player?ovgmPerson(player):id?'<small class="warn">신분이 바뀌었습니다. 다시 선택하세요.</small>':''}
        </div>`;
      }).join('')}`);
  };
  const submit=ovgmLink('ovgmTradeSubmit',[lg,c,other,d.give.join(','),d.get.join(',')].join(':'),'교환 제안','btn primary');
  const summary=ovgmPanel('교환 조건',`<div class="ovgm-detail">
    <b>${esc(o.n)} 단장</b><span>${OVGM_POLICY[o.policy]}</span>
    <span>${d.give.length}명 이적 · ${d.get.length}명 영입</span>
    ${q.delta!=null?`<span>우리 연봉 ${q.delta>0?'+':''}${ovgmDollars(q.delta)}</span>`:''}</div>
    <p>계약을 그대로 승계합니다. 부상, 협상, 28일 이내에 이동한 선수는 거래 대상에서 제외합니다.${lg==='AAA'?' 40인 명단 밖 마이너 계약 선수만 가능합니다.':''}</p>
    <div class="ovgm-urgent"><b>${esc(q.why||'양 구단이 동의할 수 있는 조건입니다.')}</b>
      ${q.why?'':submit}${ovgmLink('ovgmTradeReset',key,'비우기')}</div>`,`<label>상대 구단 ${choose}</label>`);
  return summary+`<div class="ovgm-grid">${side('give',c,'보내는 선수')}${side('get',other,'받는 선수')}</div>`;
}
function ovgmTradePanel(lg,c){
  const custom=UI.ovgmTrading==='custom',office=ovgmSlot(lg,c);
  const nav=`<nav class="ovgm-nav" aria-label="거래 방식"><div class="seg">
    ${[['quick','추천 교환안'],['custom','직접 제안']].map(([k,l])=>
      `<button type="button" data-a="ovgmTrading" data-v="${k}" class="${k===(custom?'custom':'quick')?'on':''}">${l}</button>`).join('')}
    </div></nav>`;
  const body=custom?ovgmPackagePanel(lg,c,ovgmCompact()):ovgmTradeSuggestions(lg,c);
  return (office.incoming?ovgmIncomingPanel(lg,c):'')+nav+body;
}
Object.assign(A,{
  ovgmTrading(v){UI.ovgmTrading=v;render();},
  ovgmTradeOther(v){
    const [lg,c,other]=ovgmParseKey(v);
    if(!ovgmOwn(lg,c)||!ovgmValid(lg,+other)||c===+other)return;
    UI.ovgmTradeDraft={...ovgmTradeDraft(lg,c),other:+other,get:[]};render();
  },
  ovgmTradeSelect(v){
    const [lg,c,other,k,i,id]=ovgmParseKey(v),d=ovgmTradeDraft(lg,c);
    if(!ovgmOwn(lg,c)||d.other!==+other||!['give','get'].includes(k)||![0,1,2].includes(+i))return;
    const next=d[k].slice();next[+i]=+id;
    UI.ovgmTradeDraft={...d,[k]:next.filter(Boolean)};render();
  },
  ovgmTradeReset(v){
    const [lg,c]=ovgmParseKey(v);
    if(!ovgmOwn(lg,c))return;
    UI.ovgmTradeDraft={...ovgmTradeDraft(lg,c),give:[],get:[]};render();
  },
  ovgmAdjustTrade(v){
    const [lg,c,outId,inId]=ovgmParseKey(v),a=wpsGet(+outId),b=wpsGet(+inId);
    if(!ovgmOwn(lg,c)||!a||!b||a.c!==c||b.c===c||b.lg!==lg||a.lg!==lg)return;
    UI.ovgmTradeDraft={lg,c,other:b.c,give:[a.i],get:[b.i]};
    UI.ovgmTrading='custom';render();
  },
  ovgmTradeSubmit(v){
    const [lg,c,other,send,receive]=ovgmParseKey(v);
    if(!ovgmOwn(lg,c)||!send||!receive)return;
    const left=send.split(',').map(Number),right=receive.split(',').map(Number),draft=ovgmTradeDraft(lg,c);
    if(+other!==draft.other||send!==draft.give.join(',')||receive!==draft.get.join(','))return toast('선수를 다시 확인해 주세요.');
    const quote=ovgmTradeQuote(lg,c,+other,left,right);
    if(quote.why)return toast(quote.why,{error:true});
    const desc=players=>players.map(p=>p.n+' ('+ovrRole(p)+')').join(', ');
    ovgmConfirm(ovlNm(lg,+other)+' 트레이드',[
      '보내는 선수 · '+desc(quote.give),'받는 선수 · '+desc(quote.get),
      '연봉 총액 변동 '+(quote.delta>0?'+':'')+ovgmDollars(quote.delta)
    ],'남은 계약을 승계합니다. 같은 구단과의 다음 거래는 28일 뒤부터 가능합니다.','교환 확정',()=>{
      const err=ovgmTradePackage(lg,c,+other,left,right);
      if(!err){UI.ovgmTradeDraft=null;UI.ovgmTrading='quick';}
      ovgmChange(err,'트레이드를 체결했습니다.');
    });
  },
  ovgmReplyTrade(v){
    const [lg,c,a,b,kind]=ovgmParseKey(v);
    if(!ovgmOwn(lg,c)||!['yes','no'].includes(kind))return;
    const p=ovgmSlot(lg,c).incoming,accept=kind==='yes';
    if(!p||p.give!==+a||p.get!==+b)return toast('제안이 달라졌습니다.');
    ovgmConfirm('트레이드 제안 '+(accept?'수락':'거절'),[
      ovlNm(lg,p.other)+'의 제안',wpsGet(+a).n+' 이적 · '+wpsGet(+b).n+' 영입'
    ],accept?'남은 계약을 승계합니다. 같은 구단과는 28일 뒤부터 다시 거래할 수 있습니다.':'이 제안은 종료됩니다.',accept?'수락하기':'거절하기',
      ()=>ovgmChange(ovgmTradeAnswer(lg,c,+a,+b,accept),accept?'트레이드를 체결했습니다.':'제안을 거절했습니다.'));
  }
});

function ovgmCardControls(j,d,active,back,edit){
  const {lg,c}=j,e=d.e,staff=ovgmCoach(lg,c,'sc');
  const report=d.v?.model?esc(staff.n)+' 스카우트 · 파악도 '+d.v.K+'%':'공개 기록만 확인할 수 있습니다.';
  const own=d.lg===lg&&d.c===c,affiliate=ovgmDraftLeague(lg)===ovgmDraftLeague(d.lg)&&d.c===c;
  const key=ovgmClubKey(lg,c)+':'+e.i+':';
  const btn=(mode,title)=>ovgmLink('ovgmCardTask',key+mode,title);
  let actions='';
  if(active&&own)actions=btn('lineup','타순·투수진')+btn('players','기용 명단');
  if(active&&affiliate&&d.lg!==lg)actions+=btn('call','승격·강등');
  if(active&&d.t.k==='wps'&&d.lg===lg&&ovgmValid(lg,d.c)&&ovgmTradeReady(e,lg)&&ovgmWindow(lg))
    actions+=btn('trade',own?'트레이드에 포함':'트레이드 제안');
  if(active&&own&&d.t.k==='wps'&&ovgmExtendOffer(lg,c,e))actions+=btn('extend','계약 연장');
  return `<section class="card pr-readout pf-state ov-scout">
    <h3>${esc(ovlNm(lg,c))} 스카우트 보고</h3>
    <div class="ov-card-report">${d.v?wpsEstH(d.v):''}<span>${report}</span></div>
    ${d.t.k==='wps'?`<div class="pf-status ov-card-flags">${wpsFlagH(e)}</div>`:''}
    <p class="small muted keep">평가는 스카우트 추정 범위입니다. 우리 구단 선수와 연계 구단의 자료를 함께 활용합니다.</p>
    <div class="ov-card-actions">${edit}${back}${actions}</div></section>`;
}
A.ovgmCardTask=function(v){
  const [lg,c,id,mode]=ovgmParseKey(v);
  if(!ovgmOwn(lg,c)||!['players','lineup','call','extend','trade'].includes(mode))return;
  if(mode==='trade'){
    const e=wpsGet(+id);
    if(!e||!ovgmTradeReady(e,lg)||!ovgmWindow(lg))return toast('선수 소속이나 거래 기한을 확인해 주세요.');
    const own=e.c===c,prev=ovgmTradeDraft(lg,c),other=own?prev.other:e.c;
    UI.ovgmTrading='custom';
    UI.ovgmTradeDraft={lg,c,other,give:own?[e.i]:prev.give,get:own?prev.get:[e.i]};
  }
  closeSheets();A.ovgmTask(mode);
};
