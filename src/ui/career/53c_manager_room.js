
/* An optional working conversation inside the existing manager's office.
   Keep only IDs and the discussion path in the open meeting. All decisions
   still go through the game's existing, explicit use/uz proposal actions. */
const managerRoom=(()=>{
  function preview(){
    const m=savantStaff.manager();
    return m&&{...m,ego:m.ego??50,rel:m.rel??60,fame:m.fame??50};
  }
  const own=p=>p&&p.team===G.user;
  const held=()=>{const h=meetHeld('mgr');return !!h&&h.mid===G.mgr?.[G.user]?.id;};
  const publicPlayer=p=>p&&!hideOvr(p)&&!p.arch;
  const available=M=>{
    const m=savantStaff.manager();
    return M?.k==='mgr'&&m&&M.mid===m.id&&!M.sc&&!spoilG()&&(!M.room||M.room.tid===G.user&&M.room.day===G.day);
  };
  const says=(M,w,t)=>M.log.push({w,t});
  const ask=(M,t)=>says(M,'me',t),answer=(M,t)=>says(M,'them',t);
  const tag=(s,k='은(는)')=>s+(josaPick(s,k)||'');
  const reserve=p=>p.isP?'짧은 이닝':'대타 한 타석';
  const liveYear=()=>Math.min(statY(),G.year);
  const lineup=(p,d)=>Object.keys(d.ln).find(k=>d.ln[k]?.id===p.id);
  const slot=(p,d)=>p.isP?(d.sp.some(q=>q.id===p.id)?'SP':d.pen.some(q=>q.id===p.id)?'RP':isSPr(p)?'SP':'RP'):lineup(p,d)||p.pos;
  const slotName=k=>k==='SP'?'선발':k==='RP'?'불펜':POSK[k]||k;
  const denied=p=>{
    const no=G.useNo?.[p.id];
    return no?.mid===G.mgr[G.user]?.id&&no.u>G.day?no.u:null;
  };
  const useUnavailableForClub=p=>own(p)?useUnavailable(p):'';
  const tired=p=>period()==='season'&&p.fat>=60;
  function role(p,d){
    if(!own(p))return p.team==null?'소속 없음':tshort(p.team)+' '+posLabel(p);
    if(p.injOut>0)return `부상 회복 중 · ${p.injOut}일`;
    if(isAway(p))return milServing(p)?'군 복무 중':'차출 중';
    if(p.joinY>G.year)return '입단 예정';
    if(p.ys)return '육성선수';
    if(p.hold)return '미계약';
    const pos=lineup(p,d);
    if(pos)return '주전 '+slotName(pos);
    const r=roleNowTxt(p,d);
    return r==='벤치·2군'?(d.bench.some(q=>q.id===p.id)?'백업':'2군')+' '+posLabel(p):r;
  }
  // Use the same club, year and counters as playPromKept. Avoid repeating a
  // previous employer's agreement after a trade or a change of manager.
  function follow(p,d){
    if(!own(p))return [];
    const lines=[],prom=p.promise,last=p.playPromLast,prior=denied(p);
    if(prom&&(prom.tid??p.team)===G.user){
      const end=dmd(prom.until);
      if(playPromKept(p))lines.push(`${end}까지 드리기로 한 출전 기회는 이미 기준을 채웠습니다.`);
      else if(prom.b){
        const b=playPromBase(p,prom),n={pa:0,outs:0,g:0};
        for(const h of p.hist||[])if(h.y>=b.y&&h.y<=G.year&&!h.y2&&h.lvl==='1군'&&h.t===b.tid)
          for(const k of Object.keys(n))n[k]+=h[k]||0;
        const add=k=>Math.max(0,n[k]-(b[k]||0));
        const work=p.isP?`${ipStr(add('outs'))}이닝, ${add('g')}경기`:`${add('pa')}타석`;
        const extend=period()==='season'?'':' 정규시즌 밖에서 기한이 오면 30일 연장됩니다.';
        lines.push(`약속 뒤 우리 팀 1군 정규시즌에서 ${tag(work,'을(를)')} 기록했습니다. ${end}까지 ${p.isP?'5이닝을 던지거나 4경기에 등판해야':'25타석을 채워야'} 약속을 지킵니다.${extend}`);
      }else lines.push(`${end}까지 출전 기회를 주기로 한 약속이 남아 있습니다.`);
    }else if(last?.tid===G.user&&G.day-last.d>=0&&G.day-last.d<=60){
      lines.push(`${dmd(last.d)}에 확인한 지난 출전 약속은 ${last.kept?'지켰습니다.':'기한 안에 채우지 못했습니다.'}`);
    }
    const r=rpLive(p);
    if(r)lines.push(`계약서의 ‘${r.l}’ 조항은 지금 ${promKept(p,r,d)?'지키고 있습니다.':rpromK(G.user,p)?'제가 맡기기로 했지만 아직 자리를 잡지 못했습니다.':'지키지 못하고 있습니다.'}`);
    const pos=posAskOf(G.user,p);
    if(pos)lines.push(`${slotName(pos)} 기용 건의는 받았습니다. ${lineup(p,d)===pos?'현재 그 자리에 두고 있습니다.':'그쪽을 우선 검토하되 매 경기 선발을 보장한 건 아닙니다.'}`);
    if(prior)lines.push(`지난 기용 건의는 받아들이기 어려웠습니다. ${dmd(prior)}부터 다시 얘기하시죠.`);
    return lines;
  }
  function list(){
    return playersOf(G.user).filter(publicPlayer).sort((a,b)=>a.name.localeCompare(b.name,'ko')||a.id-b.id);
  }
  function issue(p,d){
    if(p.promise||denied(p)||posAskOf(G.user,p)||rpromK(G.user,p))return '지난 건의';
    if(rpLive(p)&&!promKept(p,p.roleProm,d))return '계약상 역할';
    if(p.playPromLast?.tid===G.user&&G.day-p.playPromLast.d<=60)return '출전 약속 결과';
    if(tired(p))return '휴식 검토';
    return '';
  }
  // A starter's alternative comes from the bench, not an unrelated starter.
  // A reserve or a recruitment target competes with the actual incumbent.
  function rival(p,d){
    const k=slot(p,d),first=k==='SP'?d.sp:k==='RP'?d.pen.slice(0,4):[d.ln[k]].filter(Boolean);
    const active=first.some(q=>q.id===p.id);
    const choices=!active?first.slice().reverse():p.isP?
      (k==='SP'?[...d.pen.slice(4),...d.futP].filter(isSPr):[...d.pen.slice(4),...d.futP].filter(q=>!isSPr(q))):
      [...d.bench,...d.futB].filter(q=>k==='DH'||q.pos===k||subsOf(q).includes(k));
    return choices.find(q=>publicPlayer(q)&&own(q)&&q.id!==p.id&&!useUnavailable(q))||null;
  }
  function entry(M){
    if(!available(M))return [];
    const q=G.players[M.roomNext];
    const next=own(q)&&publicPlayer(q)?[[`room:pick:${q.id}`,`${q.name} 이야기를 더 해 보죠`,'방금 언급한 선수 · 기록과 대안']]:[];
    return [...next,['room:choose','선수 기용 논의','선수 선택 · 경쟁자 비교 · 지난 건의 확인']];
  }
  function mentioned(M,v,text){
    M.roomNext=null;
    if(!available(M)||!['scene','now','pitch','bat','defense','run','workload','clubhouse','young','need','plan'].includes(v))return;
    const candidates=list().filter(p=>p.name&&text.includes(p.name));
    const first=candidates.filter(p=>!candidates.some(q=>q!==p&&q.name.includes(p.name))).sort((a,b)=>text.indexOf(a.name)-text.indexOf(b.name))[0];
    if(first){M.roomNext=first.id;M.optsY=0;}
  }
  function shortlist(d){
    const players=list(),priority=players.filter(p=>issue(p,d));
    const picks=[...priority,...useCands(),d.sp[0],d.start[0],d.bench[0],d.pen[0]];
    return [...new Set(picks)].filter(p=>publicPlayer(p)&&own(p)).slice(0,4);
  }
  function selector(){
    const P=list();
    const groups=[false,true].map(pit=>`<optgroup label="${pit?'투수':'야수'}">${P.filter(p=>!!p.isP===pit).map(p=>`<option value="${p.id}">${esc(p.name)} · ${esc(posLabel(p))} · ${p.age}세${p.no!=null?' · #'+p.no:''}</option>`).join('')}</optgroup>`);
    return `<select class="ui-ctl mt-players" data-a="roomPlayer" aria-label="기용을 논의할 선수 선택"><option value="">우리 선수 전체에서 선택</option>${groups.join('')}</select>`;
  }

  // Read current and archived seasons through the exact same gates as the
  // report. Never compare two partial lines as if they were qualified.
  function example(p,y){
    const h=seasonTotal(p,y,'1군');
    if(!h||h.pre||estSeasonY(y)||!(p.isP?h.outs:h.pa))return '';
    const count=p.isP?ipStr(h.outs)+'이닝':h.pa+'타석';
    const rate=p.isP?'ERA '+pRate(h).era.toFixed(2):'OPS '+fmt3(bRate(h).ops);
    return count+(pctQual(!!p.isP,h)?' '+rate:' · 표본 부족');
  }
  function numbers(p,y){
    const x=savantReport.forReview(p,y);
    if(!x){
      const h=!estSeasonY(y)&&seasonTotal(p,y,'퓨처스');
      const sample=h&&!h.pre&&(p.isP?h.outs:h.pa);
      const farm=sample?`2군에서 ${p.isP?ipStr(h.outs)+'이닝':h.pa+'타석'}${pctQual(!!p.isP,h)?(p.isP?', ERA '+pRate(h).era.toFixed(2):', OPS '+fmt3(bRate(h).ops)):''}입니다. 상대 수준이 달라 따로 봐야 합니다.`:'아직 수치로 판단하긴 이릅니다.';
      return `${y}년 1군 정규시즌 기록은 없습니다. ${farm}`;
    }
    const reading=savantStaff.analyst(x,true);
    if(!reading)return `${y}년 ${x.sample}입니다. 리그와 견줄 만큼 쌓인 지표가 아직 없어요.`;
    const facts=reading.rows.map(savantStaff.fact).join(', ');
    return `${y}년 ${x.sample} · ${facts}입니다. ${reading.more||savantStaff.usage(x,G.mgr[G.user])?.text||'표본이 더 쌓일 때까지 지켜보겠습니다.'}`;
  }
  function challenge(p,y){
    const x=savantReport.forReview(p,y);
    if(!x)return `1군에서 어떤 내용이 나올지는 미지수입니다. ${reserve(p)}부터 보되 상대 수준이 바뀐다는 점은 감안해야죠.`;
    const clues=x.pit?[
      ['bbpp','주자가 쌓인 상황에서도 볼넷을 줄일 수 있는지 보겠습니다.'],
      ['hh','실점이 적어도 강한 타구가 계속 나오면 수비 부담이 큽니다.'],
      ['whiff','불리한 상황에서 상대 방망이를 피할 공이 필요합니다.'],
      ['kpp','삼진이 필요한 상황에 어떤 공으로 아웃을 만들지 짚어 보겠습니다.'],
      ['whip','주자가 나간 뒤 더 버틸 수 있을지 확인하고 싶습니다.']
    ]:[
      ['drs','타석에서 얻는 만큼 수비에서도 지킬 수 있을지 생각해야 합니다.'],
      ['obp','장타가 나오지 않는 날에도 출루할 방법이 있는지 봐야겠습니다.'],
      ['chaseR','유인구에 방망이가 따라가는 상황을 더 살펴보죠.'],
      ['zc','존 안에서 승부해 올 때 놓치는 공을 살펴보겠습니다.'],
      ['iso','장타가 필요한 자리에 바로 넣기에는 걸리는 대목입니다.'],
      ['kp','삼진으로 주자를 묶어 두는 타석을 줄여야 합니다.']
    ];
    const [k,why]=clues.filter(([k])=>Number.isFinite(x.m[k].pc)).sort(([a],[b])=>x.m[a].pc-x.m[b].pc)[0]||[];
    if(!k)return `${y}년 ${x.sample}입니다. 지금 기록으로 단점까지 짐작하면 선수를 잘못 볼 수 있어요.`;
    const v=x.m[k];
    return `${y}년 ${savantStaff.fact(v)}입니다. ${v.pc<40?why:v.pc<60?'이 부분은 리그 중간에 가깝습니다. 뚜렷한 약점이라고 단정할 수는 없어요.':'비교한 항목은 모두 리그 중간을 웃돕니다. 기록에서 억지로 단점을 잡고 싶진 않네요.'}`;
  }
  function reason(m,p,d,short=false){
    const pos=slotName(slot(p,d)),us=own(p);
    const style=mgrTalkSty(preview());
    const line=us?`현재 ${tag(p.name)} ${role(p,d)}입니다.`:`${tag(p.name,'을(를)')} 데려온다면 우리 ${pos} 자리부터 보겠습니다.`;
    const why=us&&useUnavailable(p);
    if(why)return line+' '+why+' 지금은 출전 계획을 확정하지 않겠습니다.';
    if(us&&tired(p))return line+` 피로가 ${Math.round(p.fat)}까지 올라와 있어요. 기회를 늘리는 얘기는 회복한 뒤에 하죠.`;
    if(us&&p.promise)return line+' 이미 출전 기회를 주기로 했습니다. 얼마나 기회를 줬는지부터 같이 확인하시죠.';
    if(us&&rpLive(p)&&!promKept(p,p.roleProm,d))return line+` 계약 때 약속한 ‘${p.roleProm.l}’에 못 미칩니다. 그 자리를 비울 수 있는지부터 짚어 보죠.`;
    if(us&&denied(p))return line+` 지난번 말씀은 기억합니다. ${dmd(denied(p))}에 다시 건의하실 수 있어요.`;
    if(short)return line;
    const facts=example(p,liveYear()),k=slot(p,d),young=p.age<=24&&m.youth>=60;
    const opinion={
      old:p.isP?'먼저 제 이닝을 책임질 수 있는지 보겠습니다.':'제 자리를 안정적으로 지켜 줘야 타순도 맡기죠.',
      data:facts?`${liveYear()}년 ${facts}. 세부 기록까지 같이 보시죠.`:'아직 1군에서 쌓은 자료가 모자랍니다.',
      warm:'기회를 주려면 본인한테 언제, 어떤 역할을 기대하는지부터 말해 줘야죠.',
      fire:p.isP?'한 점 차에 올릴 수 있느냐, 저는 그걸 봅니다.':'승부처에 보낼 수 있느냐가 제 기준입니다.',
      fun:p.isP?'좋은 팔은 늘 모자라죠. 문제는 어느 이닝에 올리느냐입니다.':'라인업에 열 칸이 있으면 좋겠네요. 한 명을 넣으면 누가 빠질지부터 봅시다.',
      media:'기자들도 기용 이유를 물을 겁니다. 선수에게 먼저 설명할 수 있는 기준을 정하고 싶네요.',
      calm:'역할을 정하기 전에 같은 자리를 맡을 선수와 한 번 더 비교하겠습니다.'
    }[style];
    if(young&&us&&!isRegular(p))return line+` ${p.age}세니까 당장 ${pos} 한 자리를 다 주지 않아도 경험을 쌓을 방법은 있습니다.`;
    if(us&&k==='RP'&&m.pen>=65&&isRegular(p))return line+' 저는 불펜을 자주 쓰니까 이 선수의 부담을 나눌 투수까지 생각해 둡니다.';
    return line+' '+opinion;
  }
  // Follow a comparison with the decision that matters on this play.
  // Save the available questions only. Recheck both reports on answering.
  function situations(a,b){
    if(!a||!b||a.p.id===b.p.id||a.y!==b.y||a.pit!==b.pit)return [];
    const prompts=a.pit?[
      ['kpp','1사 3루, 삼진이 꼭 필요하면요?','희생플라이도 피해야 하니 삼진을 잡아낼 쪽을 봅니다.'],
      ['bbpp','만루에서 밀어내기를 피하려면요?','여기서는 볼넷을 적게 내준 쪽을 믿겠습니다.']
    ]:[
      ['obp','9회 말 한 점 차, 선두 타자라면요?','일단 동점 주자가 나가야 하니 출루부터 보겠습니다.'],
      ['iso','2사 1루, 한 번에 홈으로 불러들이려면요?','안타 한 개로는 모자랄 수 있으니 장타 쪽을 봅니다.']
    ];
    return prompts.filter(([k])=>Number.isFinite(a.m[k].pc)&&Number.isFinite(b.m[k].pc));
  }
  function matchup(r,a,b){
    r.options=situations(a,b).map(([key,title])=>({key,title}));
    r.against=r.options.length?b.p.id:null;
  }
  function situationalReply(p,q,y,k){
    const a=savantReport.forReview(p,y),b=savantReport.forReview(q,y);
    const prompt=situations(a,b).find(([key])=>key===k);
    if(!prompt)return '지금은 두 선수를 같은 기준으로 비교할 수 없습니다.';
    const gap=a.m[k].pc-b.m[k].pc;
    const who=x=>p.name!==q.name?x.name:x===p?'첫 번째 선수':'두 번째 선수';
    const proof=`${y}년 ${a.m[k].label}은 ${who(p)} ${a.m[k].value}, ${who(q)} ${b.m[k].value}입니다.`;
    if(Math.abs(gap)<5||a.m[k].value===b.m[k].value)return `${proof} 이 정도 차이면 한쪽을 고집하진 않겠습니다. ${p.isP?'오늘 던진 공 수와 다음 타자':'상대 투수와의 궁합'}까지 확인하죠.`;
    const pick=gap>0?p:q,concern=own(pick)&&(useUnavailable(pick)||tired(pick));
    const qualifier=concern?' 다만 지금은 몸 상태와 등록 여부부터 살펴야 합니다.':
      !own(pick)?' 우리 팀에 합류한다고 가정했을 때 얘깁니다.':'';
    return `${prompt[2]} ${proof} 두 선수 중 제 선택은 ${who(pick)} 쪽입니다.${qualifier}`;
  }
  function comparePlayers(p,q,d,r){
    const y=r.y;
    const k=slot(p,d);
    const first=`지금 우리 ${slotName(k)} 자리에서 비교할 선수는 ${q.name}(${role(q,d)})입니다.`;
    const a=savantReport.forReview(p,y),b=savantReport.forReview(q,y);
    const keys=p.isP?['bbpp','kpp','whip','era']:k==='DH'?['ops','obp','iso','kp']:['ops','obp','iso','drs'];
    matchup(r,a,b);
    const result=a&&b&&savantStaff.compare(a,b,keys,'mgr',true);
    if(result)return first+`\n${y}년 ${result.rows.map(row=>row.label+' '+row.value).join(', ')}. ${result.text}${result.more?' '+result.more:''}`;
    return first+`\n${y}년 ${p.name} ${example(p,y)||'1군 기록 없음'}, ${q.name} ${example(q,y)||'1군 기록 없음'}. 둘 다 기준을 채운 지표가 없어 기록만으로 순서를 바꾸진 않겠습니다.`;
  }
  function onReport(v,lines,m,d){
    const a=lines[0],x=lines.at(-1),pair=x.p.id!==a.p.id,p=pair?a.p:x.p;
    const start=reason(m,p,d,true);
    if(own(p)&&(useUnavailable(p)||tired(p)||p.promise||denied(p)||rpLive(p)&&!promKept(p,p.roleProm,d)))return start;
    const current=start;
    const style=mgrTalkSty(preview());
    const different=lines.length>1;
    const used=k=>v.reading.rows.some(row=>row.label.includes(x.m[k]?.label));
    const order=x.pit?(m.pen>=65?['kpp','whiff','bbpp','hh']:['bbpp','hh','kpp','whip']):
      m.dfn>=65?['drs','obp','iso','kp']:m.small>=60?['obp','kp','iso','drs']:['iso','obp','drs','kp'];
    const valid=order.filter(k=>Number.isFinite(x.m[k]?.pc)&&(!different||Number.isFinite(a.m[k]?.pc)));
    const spread=k=>Math.abs(x.m[k].pc-(different?a.m[k].pc:50));
    const k=valid.find(k=>!used(k)&&spread(k)>=20)||valid.find(k=>!used(k))||valid[0];
    const judgement={
      kpp:['수비에 맡기기 어려운 한 점 차에서 삼진을 노려 볼 만합니다.','한 점 차에선 타구가 나올 때의 수비까지 준비해야 합니다.'],
      whiff:['삼진이 필요할 때 쓸 공이 있다는 건 반갑네요.','삼진을 노리기보다 타구를 처리할 수비도 챙겨야 합니다.'],
      bbpp:['불필요한 주자를 잘 내주지 않는 점에 무게를 두겠습니다.','주자가 쌓인 상황에 바로 올리기엔 볼넷이 걱정됩니다.'],
      hh:['강한 타구를 잘 막아냈으니 수비를 믿고 승부할 만해요.','맞았을 때 타구가 강한 편이라 한 점 차라면 신중하게 보겠습니다.'],
      whip:['주자를 적게 내보낸 점은 믿음이 가네요.','이닝마다 주자를 얼마나 쌓는지 보니 긴 이닝을 맡기기가 망설여집니다.'],
      drs:['수비로도 점수를 지켜 주니 리드할 때 끝까지 맡길 만합니다.','앞선 경기 후반엔 수비를 대신할 자원도 필요하겠어요.'],
      obp:['득점 기회를 만들 상위 타순에 어울립니다.','첫 타석부터 출루를 맡길지는 고민이 되네요.'],
      iso:['주자가 나갔을 때 장타 한 방을 기대해 볼 만합니다.','장타를 맡기기엔 조금 아쉽습니다.'],
      kp:['주자 3루라면 공을 맞혀 줄 타자로 생각할 만합니다.','희생플라이 하나가 급할 때 선뜻 내보내기는 어렵네요.']
    };
    if(different){
      if(!k)return current+' 두 기록에는 제가 같이 확인하고 싶은 항목이 부족하네요. 지금은 한쪽에 기울지 않겠습니다.';
      const l=x.m[k].label,older=a.m[k],newer=x.m[k];
      const side=z=>pair?z.p.name:z.y+'년';
      const lead=`${l}도 보시죠. ${side(a)} ${older.value}, ${side(x)} ${newer.value}입니다.`;
      const gap=newer.pc-older.pc;
      if(Math.abs(gap)<8)return lead+' 이 부분에선 리그 내 위치가 비슷합니다. 어느 역할을 우선할지가 더 중요하겠네요.';
      const high=gap>0?x:a;
      const purpose={kpp:'삼진',whiff:'헛스윙',bbpp:'볼넷 억제',hh:'강한 타구 억제',whip:'주자 억제',drs:'수비',obp:'출루',iso:'장타',kp:'삼진을 피하는 능력'}[k];
      return lead+(pair?` ${tag(purpose,'을(를)')} 우선하면 ${high.p.name} 쪽입니다.`:
        ` ${tag(purpose)} ${high.y}년에 리그에서 더 돋보였습니다. ${newer.pc>=65?judgement[k][0]:newer.pc<=35?judgement[k][1]:'현재 역할은 조금 더 지켜보죠.'}`);
    }
    if(!k)return current+' 한 가지 지표만 믿고 바로 자리를 정하긴 어렵습니다.';
    const stat=x.m[k],reading=stat.pc>=65?judgement[k][0]:stat.pc<=35?judgement[k][1]:
      '이 기록은 리그 중간에 가깝습니다. 경쟁자 쪽도 봐야겠네요.';
    const voice={data:'저는 이 수치도 함께 봅니다.',warm:'선수와 얘기할 때 이 부분도 짚고 싶어요.',old:'제 기준은 이겁니다.',
      fire:'승부처를 생각하면 여기가 눈에 들어옵니다.',fun:'단장님, 제 눈엔 이 숫자도 꽤 크게 보이는데요.',
      media:'기용 이유를 묻는다면 이 숫자를 들겠습니다.',calm:'제가 한 가지 더 확인한 건 이겁니다.'}[style];
    return `${current} ${voice}\n${x.y}년 ${savantStaff.fact(stat)}. ${reading}`;
  }
  function gameUse(p,d,y){
    if(own(p)&&useUnavailable(p))return useUnavailable(p)+' 복귀해서 맡을 자리는 그 뒤 다시 보죠.';
    const x=savantReport.forReview(p,y),k=slot(p,d);
    if(!own(p)){
      const plan=x&&x.pit?[['bbpp','투수가 스스로 흔들릴 수 있어요. 초반 볼에 따라가지 말고 긴 승부를 해 보겠습니다.'],
        ['whiff','삼진을 피하려고 무리하게 배트를 짧게 잡기보다 칠 수 있는 공을 기다리겠습니다.'],
        ['hh','맞았을 때 큰 타구가 나오는 편입니다. 노리는 공이 오면 적극적으로 돌리라고 하죠.']]:
        [['chaseR','두 스트라이크 뒤에는 존 밖으로 유인해 보겠습니다.'],['zc','존 안에서 놓치는 공이 많습니다. 볼넷보다 정면 승부를 택하죠.'],
         ['iso','장타 위험이 상대적으로 작습니다. 불필요한 볼넷을 피하면서 승부하겠습니다.']];
      const match=plan.find(([key])=>Number.isFinite(x?.m[key]?.pc)&&x.m[key].pc<=35);
      if(match)return `${y}년 ${savantStaff.fact(x.m[match[0]])}입니다. ${match[1]}`;
      if(x?.pit&&x.m.whiff.pc>=70)return `헛스윙 유도율이 ${x.m.whiff.value}입니다. 두 스트라이크까지 몰리기 전에 노리는 공을 잡아 치는 쪽입니다.`;
      if(x&&!x.pit&&x.m.iso.pc>=70)return `순수 장타율이 ${x.m.iso.value}입니다. 주자가 있을 땐 장타를 경계해서 외야를 조금 더 깊게 두고 싶네요.`;
      return '뚜렷한 빈틈을 기록에서 찾기는 어렵습니다. 상대 전력분석팀 자료와 경기 영상을 더 보고 얘기하죠.';
    }
    if(tired(p))return `피로 ${Math.round(p.fat)}입니다. 한 경기를 더 맡기는 것보다 다음 경기까지 쓸 수 있게 쉬게 해 주고 싶네요.`;
    if(p.isP){
      const request=rpClubRequest(G.user,p),natural=rpMgrView(p);
      const plan=request?`단장님이 요청하신 보직은 ${PROLE[request.k]}입니다. `:'';
      const view=natural.k==='sp2'?'2군에서 선발 등판을 이어 가는 쪽':natural.k==='sp'?'선발 경쟁에 두는 쪽':'계투로 짧게 쓰는 쪽';
      return `${plan}제 생각은 ${view}입니다. ${rpWhy(p,G.user)}.`;
    }
    const alt=[p.pos,...subsOf(p)].filter(pos=>pos!==k).map(slotName).slice(0,2);
    const first=`현재 ${slotName(k)} 자리부터 봅니다. `+(alt.length?`${alt.join('·')} 수비도 가능하니 그쪽 주전이 쉴 때 기회를 만들 수 있습니다. `:'');
    return first+(x&&savantStaff.usage(x,G.mgr[G.user])?.text||'타순은 1군 타석이 더 쌓이면 정하고 싶습니다.');
  }
  function decision(p,q,d,m,trial){
    const why=own(p)&&useUnavailable(p);
    if(why)return why+' 지금은 자리를 바꾸기 어렵습니다.';
    const risk=own(p)&&tired(p),starter=own(p)&&isRegular(p);
    const slotLabel=slotName(slot(p,d)),small=reserve(p);
    const other=q?q.name+' 선수':'다른 후보';
    if(risk)return q?`피로가 걱정입니다. ${other}에게 부담을 나눌 수 있을지부터 보죠.`:'지금은 출전 횟수보다 회복이 우선입니다.';
    if(!own(p))return trial?
      `데려온다면 ${small}부터 살펴보고 싶습니다. ${q?other+'의 기회도 줄어들 수 있겠죠.':'우선 자리가 겹치지 않는지 살펴보죠.'} 계약 조건은 단장님 판단에 맡기겠습니다.`:
      `${q?other+'에게 맡기는 선택지도 있습니다.':'당장 한 자리를 비워 두긴 어렵습니다.'} ${slotLabel} 보강에 드는 비용까지 생각하면 기록 하나로 영입을 서두를 이유는 없습니다.`;
    if(denied(p))return `${dmd(denied(p))}까지는 지금대로 가겠습니다. 그때 두고 다시 판단하시죠.`;
    if(starter)return trial&&q?
      `${other}에게 ${small}을 맡겨 보는 건 검토할 만합니다. 그만큼 ${p.name} 선수의 기회가 줄어드는 건 감안해 주십시오.`:
      `지금은 ${p.name} 선수의 ${role(p,d)} 자리를 지키는 쪽입니다. ${q?other+'에게는 '+small+'부터 생각하겠습니다.':'바로 대신할 후보가 마땅치 않아요.'}`;
    if(p.promise)return `약속한 출전 기회가 남아 있습니다. 그 약속을 얼마나 채웠는지부터 보시죠.`;
    if(!trial)return `${q?other+'에게 우선 맡기겠습니다.':'현재 배치를 유지하겠습니다.'} ${tag(p.name)} ${small}이 필요할 때 먼저 생각해 볼게요.`;
    const rigid=m.rel<35||m.disc>=65&&p.age<=24&&m.youth<45;
    if(rigid)return `${tag(p.name)} 아직 ${slotLabel}을 통째로 맡기기 어렵습니다. ${small} 정도라면 건의를 듣고 판단하죠.`;
    return `${q?other+'의 부담을 나눠서 ':''}${small}부터 보는 건 어떻습니까? ${p.age<=24&&m.youth>=60?'젊을 때 이런 경험을 쌓아 둘 필요가 있어요.':''} 정식으로 건의하시면 여건을 따져 보겠습니다.`;
  }

  function proposal(p,d){
    if(!own(p))return '';
    const stop=useUnavailable(p);
    if(stop)return stop;
    if(denied(p))return dmd(denied(p))+'부터 다시 건의할 수 있습니다.';
    if(p.promise)return '이미 약속한 출전 기회를 먼저 확인합니다.';
    if(rpromK(G.user,p))return '이미 계약상 역할을 맡기기로 했습니다.';
    if(isRegular(p)&&!(rpLive(p)&&!promKept(p,p.roleProm,d)))return '이미 주전·선발 또는 필승조로 기용 중입니다.';
    return null;
  }
  function choices(M){
    const r=M.room,back=['room:exit','다른 이야기를 하죠'];
    if(!available(M))return [back];
    const d=depth(G.user);
    if(r.choose)return [...shortlist(d).map(p=>['room:pick:'+p.id,p.name,[role(p,d),issue(p,d)].filter(Boolean).join(' · ')]),back];
    const p=G.players[r.id];
    if(!publicPlayer(p))return [back];
    const q=rival(p,d),out=[],status=follow(p,d);
    const other=G.players[r.against];
    if(publicPlayer(other))for(const {key,title} of r.options)out.push(['room:spot:'+key,title,`${p.name} · ${other.name}`]);
    if(status.length&&!r.reviewed)out.push(['room:follow','지난 약속과 건의는요?',status.length+'건 · 출전과 보직 확인']);
    if(!r.used&&(own(p)?!useUnavailable(p):p.team!=null))out.push(['room:role',own(p)?p.isP?'선발과 계투, 어느 쪽입니까?':'어떤 자리에 쓰시겠습니까?':'상대로 만나면 어떻게 할까요?']);
    if(!r.stats)out.push(['room:stats','어떤 기록을 보고 계십니까?',r.y+'년 1군 정규시즌']);
    if(r.colleague&&!r.consulted)out.push(['room:staff',`${r.colleague.role} 의견은요?`,r.colleague.name]);
    if(q&&!r.compared)out.push(['room:rival',`${q.name} 선수와 비교하면요?`,role(q,d)]);
    if(!r.doubt)out.push(['room:doubt','가장 걸리는 점은 뭡니까?']);
    if(!r.keep)out.push(['room:keep',r.trial?'지금 배치를 유지하면요?':'지금 전력을 우선한다면요?']);
    if(!r.trial&&(!own(p)||q||!isRegular(p)))out.push(['room:try',own(p)&&isRegular(p)&&q?`${q.name} 선수에게 기회를 나눠 주면요?`:'조금씩 기회를 준다면요?']);
    if(own(p)&&!r.sent){
      const why=proposal(p,d);
      if(!why)out.push(['room:offer','기용 건의안 보기','내용을 고른 뒤 감독에게 전달합니다']);
    }
    if(q&&(r.compared||r.approach))out.push(['room:pick:'+q.id,`${q.name} 선수 쪽도 얘기해 보죠`,role(q,d)]);
    if(r.peer&&publicPlayer(G.players[r.peer])&&r.peer!==q?.id){
      const other=G.players[r.peer];
      out.push(['room:other',`비교한 ${other.name} 선수는요?`,role(other,d)]);
    }
    out.push(['room:choose','다른 선수 고르기'],back);
    return out;
  }
  function header(M){
    const r=M.room;
    if(!r||!available(M))return '';
    if(r.choose)return selector();
    const p=G.players[r.id];
    if(!publicPlayer(p))return '';
    const d=depth(G.user),empty=!rival(p,d)&&!useUnavailableForClub(p)?'지금은 같은 자리를 맡을 비교 후보가 없습니다.':'';
    const warning=period()==='season'?'':' 비시즌에 기한이 오면 출전 약속은 30일 연장됩니다.';
    const cost=M.use!=null&&G.mgr[G.user].ego>=65&&!mplOn('listen')?' 수락해도 관계가 나빠질 수 있습니다.':'';
    const help=M.use!=null?'고른 건의는 바로 전달됩니다. 거절되면 관계가 나빠지고 7일 뒤 다시 건의할 수 있습니다.'+cost+warning:
      useUnavailableForClub(p)||empty||(own(p)&&!r.sent?proposal(p,d):'');
    return `<div class="mt-brief"><b>${esc(p.name)}</b> · ${esc(posLabel(p))} · ${r.y}년 기록${help?`<span>${esc(help)}</span>`:''}</div>`;
  }
  function focus(M,p,y,peer,source){
    M.room={tid:G.user,day:G.day,id:p.id,y,peer:peer?.id};
    const x=savantReport.forReview(p,y);
    const voices=x?savantStaff.views([x]):[];
    const staff=voices.find(v=>v.k==='coach'&&v.k!==source)||voices.find(v=>v.k!==source&&v.k!=='mgr');
    if(staff)M.room.colleague={k:staff.k,id:staff.s.id,name:staff.s.name,role:staff.role};
    M.roomNext=null;M.optsY=0;
  }
  function openReport(M,parts,m,d){
    const [, ,key,id,y,other,year]=parts;
    const p=G.players[+id],q=other?G.players[+other]:null;
    if(!publicPlayer(p)||other&&(!publicPlayer(q)||!!p.isP!==!!q.isP))return false;
    if(q&&(p.id===q.id?+y>=+year:+y!==+year))return false;
    const lines=[savantReport.forReview(p,+y)];
    if(q)lines.push(savantReport.forReview(q,+year));
    if(!lines.every(Boolean))return false;
    const v=savantStaff.views(lines).find(x=>x.k===key);
    if(!v)return false;
    const period=q&&q.id===p.id?`${y}년과 ${year}년`:y+'년';
    const name=q&&q.id!==p.id?`${tag(p.name,'와(과)')} ${q.name}`:p.name;
    const source=key==='mgr'?'감독님이 짚으신 기록입니다. 기용할 때도 이걸 먼저 보십니까?':
      `${v.s.name} ${tag(v.role,'이(가)')} 짚어 준 기록입니다. 감독님 생각은 어떠세요?`;
    focus(M,p,q&&p.id===q.id?+year:+y,q&&p.id!==q.id?q:null,key);
    if(q&&q.id!==p.id)matchup(M.room,...lines);
    const proof=v.reading.rows.map(savantStaff.fact).join(' · ');
    ask(M,`${period} ${name} 이야기입니다. ${source}\n${proof}`);
    answer(M,onReport(v,lines,m,d));
    return true;
  }
  function act(M,value){
    M.optsY=0;
    if(value==='room:exit'){
      M.room=null;M.roomNext=null;
      ask(M,'이 얘기는 여기까지 하죠.');
      return;
    }
    if(!available(M)||M.use!=null){
      if(!M.sc)says(M,'sys','현재 이 기용 논의를 이어갈 수 없습니다.');
      return;
    }
    const parts=String(value).split(':'),k=parts[1],d=depth(G.user),m=G.mgr[G.user];
    if(k==='report'){
      if(!openReport(M,parts,m,d))says(M,'sys','지금 열 수 있는 리포트에서 다시 의견을 골라 주세요.');
      return;
    }
    if(k==='choose'){
      M.room={choose:true,day:G.day,tid:G.user};M.roomNext=null;
      ask(M,'선수 한 명을 놓고 기용 얘기를 해 보죠.');
      const first=shortlist(d)[0];
      answer(M,first?`${first.name} 선수부터 볼까요? ${issue(first,d)?tag(issue(first,d),'을(를)')+' 같이 짚어 보죠.':'지금은 '+role(first,d)+'입니다.'} 다른 선수를 고르셔도 좋습니다.`:'지금은 논의할 수 있는 선수가 없습니다.');
      return;
    }
    if(k==='pick'){
      const p=G.players[+parts[2]];
      if(!publicPlayer(p)||!own(p))return;
      focus(M,p,liveYear());
      ask(M,`${p.name} 선수, 지금 어떻게 보고 계십니까?`);
      answer(M,reason(m,p,d));return;
    }
    const r=M.room,p=G.players[r?.id];
    if(!r||!publicPlayer(p))return;
    const choice=choices(M).find(t=>t[0]===value);
    if(!choice)return;
    const q=rival(p,d);
    if(k==='offer'){
      if(!own(p)||proposal(p,d)!==null)return;
      M.use=p.id;
      ask(M,`${p.name} 기용을 정식으로 건의하기 전에 가능한 자리부터 짚어 보죠.`);
      answer(M,mgrUseView(p));return;
    }
    ask(M,choice[1]);
    if(k==='other'){
      const peer=G.players[r.peer];
      focus(M,peer,r.y,p);
      answer(M,reason(m,peer,d));
    }else if(k==='staff'){
      r.consulted=true;
      const x=savantReport.forReview(p,r.y);
      const v=x&&savantStaff.views([x]).find(v=>v.k===r.colleague.k&&v.s.id===r.colleague.id);
      if(v){
        const a=v.reading;
        answer(M,`${v.s.name} ${tag(v.role,'이(가)')} 짚은 건 ${a.rows.map(savantStaff.fact).join(', ')}입니다.\n“${a.text}${a.more?' '+a.more:''}”`);
      }else answer(M,'지금은 해당 담당자의 의견을 확인하기 어렵습니다.');
    }else if(k==='role'){
      r.used=true;answer(M,gameUse(p,d,r.y));
    }else if(k==='follow'){
      r.reviewed=true;answer(M,follow(p,d).join('\n'));
    }else if(k==='rival'){
      r.compared=true;answer(M,comparePlayers(p,q,d,r));
    }else if(k==='spot'){
      r.options=r.options.filter(o=>o.key!==parts[2]);
      answer(M,situationalReply(p,G.players[r.against],r.y,parts[2]));
    }else if(k==='doubt'){
      r.doubt=true;answer(M,challenge(p,r.y));
    }else if(k==='stats'){
      r.stats=true;answer(M,numbers(p,r.y));
    }else if(k==='try'||k==='keep'){
      r.approach=k;if(k==='try')r.trial=true;else r.keep=true;
      answer(M,decision(p,q,d,m,k==='try'));
    }
  }
  function fromReport(v){
    if(!savantStaff.manager()||spoilG()||UI.meet?.sc||held()||!String(v).startsWith('room:report:'))return;
    if(UI.meet){
      if(UI.meet.k!=='mgr'||UI.meet.use!=null)return;
      UI.sheet=null;UI.person=null;A.meetDo(v);
    }else{
      const old={ptab:UI.ptab,analysisY:UI.analysisY,_svCompare:{...UI._svCompare}};
      meetOpen('mgr',null,{ask:v});
      if(UI.meet?.k==='mgr')UI.meet.reportReturn=old;
    }
  }
  function canSend(M,id){
    const p=G.players[id];
    return available(M)&&M.room?.id===id&&publicPlayer(p)&&own(p)&&proposal(p,depth(G.user))===null;
  }
  return {entry,choices,mentioned,header,act,fromReport,canSend,preview,held};
})();
