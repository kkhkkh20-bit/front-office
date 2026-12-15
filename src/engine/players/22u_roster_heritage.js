/* Optional pre-career club events and people. A maker supplies the history for
   a slot as a unit. No simulated careers, staff, achievements or GM retirements
   are created. Only explicit retired numbers constrain the jersey allocator. */
const RS_STORY_H=['구단 번호','연도','내용','우승 구분','당시 구단'];
const RS_ICON_H=['구단 번호','이름','포지션','활동 기간','소개','등번호','영구결번','결번 연도','구분','교류'];
const RS_HERITAGE={구단연혁:RS_STORY_H,구단인물:RS_ICON_H};
const RS_STORY_TITLES={ks:'한국시리즈',league:'전·후기 통합'};
const RS_ICON_TIERS={leg:'레전드',sym:'상징',fav:'인기 선수'};
function rsHeritageBook(g,empty=false){
  const z=g?.rosterSet?.heritage, out={};
  if(empty||z?.events?.length)out.구단연혁=[RS_STORY_H.slice(),...(z?.events||[]).map(e=>
    [e.tid??'',e.y,e.text,RS_STORY_TITLES[e.kind]||'',e.club])];
  if(empty||z?.people?.length)out.구단인물=[RS_ICON_H.slice(),...(z?.people||[]).map(p=>
    [p.tid,p.name,p.pos,p.career,p.summary,p.no??'',p.retiredNo?'예':'',p.ry??'',RS_ICON_TIERS[p.tier],p.meet?'예':''])];
  return out;
}
const rsHeritageId=(v,names)=>/^\d+$/.test(v)?+v:names.get(v);
function rsHeritageRead(book,names,set,res,part=null,live=false){
  if(!(book?.구단연혁?.length>1||book?.구단인물?.length>1))return;
  const start=G.rosterSet?.y||G.year, events=[],people=[], seen=new Set(), crowns=new Map(), reserved=new Set();
  const valid=t=>Number.isInteger(t)&&!!G.teams[t]&&(part==null||+part===t);
  const year=y=>/^\d{4}$/.test(y)&&+y>=1800&&+y<start;
  const text=(v,n)=>[...v].length<=n&&!/[<>\u0000-\u001f]/.test(v);
  const yes=s=>['예','Y','1','O','TRUE'].includes(s.toUpperCase());
  const yn=s=>yes(s)||['','아니오','아니요','N','0','X','FALSE'].includes(s.toUpperCase());
  const titles=set.season.titles;
  for(const [k,list] of Object.entries(titles))for(const y of list)crowns.set(y,+k);
  if(set.champ!=null)crowns.set(start-1,set.champ);
  rsExtraRows(book,'구단연혁',3000,['구단 번호','연도','내용'],res,(get,fail)=>{
    const v=get('구단 번호'),tid=v?rsHeritageId(v,names):null, y=get('연도'), club=get('당시 구단'), desc=get('내용'), label=get('우승 구분');
    if(v?!valid(tid):!club||!label||part!=null)return fail('구단 번호를 확인하세요. 계승 구단이 없는 과거 우승은 번호를 비우고 당시 구단과 우승 구분을 입력하세요.');
    if(!year(y))return fail('시작 시즌 전의 연도를 입력하세요.');
    if(!text(desc,180)||!text(club,40)||(!desc&&!label))return fail('내용은 180자, 당시 구단은 40자 이내로 입력하세요.');
    const kind=label==='한국시리즈'?'ks':label==='전·후기 통합'?'league':'';
    if(label&&!kind)return fail('우승 구분은 한국시리즈 또는 전·후기 통합입니다. 우승 기록이 아니면 비워 두세요.');
    const key=JSON.stringify([tid,y,desc,kind]);
    if(seen.has(key))return fail('같은 연혁이 이미 있습니다.');
    seen.add(key);
    if(kind){
      if(crowns.has(+y)&&crowns.get(+y)!==tid||seen.has('c'+y))return fail(y+'년 우승 기록이 겹칩니다. 구단과 로스터 시트도 확인하세요.');
      if(tid==null&&+y===start-1)return fail('지난 시즌 우승은 현재 리그 구단으로 선택해 주세요.');
      seen.add('c'+y);crowns.set(+y,tid);
      if(tid!=null&&!live){
        const list=titles[tid]??=[];
        if(!list.includes(+y))list.push(+y);
        list.sort((a,b)=>a-b);
      }
    }
    events.push({tid,y:+y,text:desc||RS_STORY_TITLES[kind]+' 우승',kind,club});
  });
  rsExtraRows(book,'구단인물',1000,['구단 번호','이름'],res,(get,fail)=>{
    const tid=rsHeritageId(get('구단 번호'),names), name=get('이름'), pos=get('포지션'), career=get('활동 기간'), summary=get('소개');
    const no=get('등번호'),flag=get('영구결번'),ry=get('결번 연도'), tag=get('구분'), allow=get('교류'), tier=Object.keys(RS_ICON_TIERS).find(k=>RS_ICON_TIERS[k]===(tag||'레전드'));
    if(!valid(tid))return fail('구단 번호를 확인하세요.');
    if(!name||!text(name,24)||!text(pos,20)||!text(career,80)||!text(summary,180))return fail('이름 24자, 포지션 20자, 활동 기간 80자, 소개 180자 이내로 입력하세요.');
    if(!tier||!yn(flag)||!yn(allow))return fail('구분은 레전드·상징·인기 선수, 영구결번과 교류는 예·아니오 중 선택하세요.');
    if(no&&!/^(?:0|[1-9]\d?)$/.test(no)||yes(flag)&&!no)return fail('영구결번은 등번호가 필요합니다. 0~99 중 선택하세요.');
    if(ry&&(!yes(flag)||!year(ry)))return fail('결번 연도는 시작 전 영구결번에만 입력하세요.');
    const key=JSON.stringify([tid,name,pos,career]), num=tid+'-'+no;
    if(seen.has(key))return fail('같은 구단에 같은 이름·포지션·활동 기간이 있습니다.');
    if(yes(flag)&&reserved.has(num))return fail('한 구단에서 같은 번호를 두 번 결번으로 지정할 수 없습니다.');
    seen.add(key);if(yes(flag))reserved.add(num);
    people.push({tid,id:'lore:rs:'+tid+':'+rngHash('rsLore',key),name,pos,career,summary,no:no?+no:null,retiredNo:yes(flag),ry:ry?+ry:null,tier,meet:yes(allow)});
  });
  if(res.errors.length||!people.length&&!events.length)return;
  if(live){
    const known=G.rosterSet.heritage;
    const used=new Set([...(known?.events||[]),...(known?.people||[])].map(v=>v.tid));
    const active=new Set([...events,...people].map(v=>v.tid));
    const blocked=new Set([...active].filter(t=>used.has(t)));
    for(const e of events)if(e.kind&&!blocked.has(e.tid)){
      const h=(G.history||[]).find(h=>h.y===e.y);
      if(h&&histChamp(h)!==e.tid){res.errors.push(e.y+'년 저장된 우승 기록과 다릅니다.');return;}
    }
    for(const tid of blocked)res.skip.push((tid==null?'해체 구단':tfull(tid))+' · 기존 로스터 연혁 유지');
    const ev=events.filter(e=>!blocked.has(e.tid)), pp=people.filter(p=>!blocked.has(p.tid));
    if(!ev.length&&!pp.length)return;
    // On older roster starts the first generated ex-player could receive a
    // placeholder number. Never release a number earned or edited by the GM.
    for(const tid of new Set([...ev,...pp].map(x=>x.tid)))if(tid!=null){
      const list=retNosOf(tid);
      for(let i=list.length-1;i>=0;i--){
        const r=list[i];
        if(!r.ob||r.pid!=null||r.ed||r.disc||!(r.y<start))continue;
        const ob=(G.ob||[]).find(o=>o.id===r.ob&&o.team===tid&&/^obs\d+_[01]$/.test(o.fid)&&o.name===r.name&&o.no===r.no&&r.y===o.retY);
        if(!ob)continue;
        list.splice(i,1);delete ob.retNo;delete ob.no;
      }
    }
    // No in-season number changes, even when the new reservation replaces a fictional one.
    for(const p of pp)if(p.retiredNo){
      if(retNosOf(p.tid).some(r=>r.no===p.no)){
        res.errors.push(tfull(p.tid)+' '+p.no+'번은 이미 직접 지정한 영구결번입니다.');return;
      }
      for(const a of Object.values(G.players))if(a.team===p.tid&&a.no===p.no){
        a.noLoreKeep={tid:p.tid,no:p.no};
        res.skip.push(a.name+' · '+p.no+'번은 다음 시즌 등번호 정리 때 변경');
      }
    }
    G.rosterSet.heritage={events:[...(known?.events||[]),...ev],people:[...(known?.people||[]),...pp]};
    for(const e of ev)if(e.kind&&e.tid!=null&&!(G.history||[]).some(h=>h.y===e.y)){
      const list=((G.rosterSet.titles??={})[e.tid]??=[]);
      if(!list.includes(e.y))list.push(e.y);
      list.sort((a,b)=>a-b);
    }
    res.storyN=ev.length;res.iconN=pp.length;res.retiredN=pp.filter(p=>p.retiredNo).length;
  }else{
    G.rosterSet.heritage={events,people};
    res.storyN=events.length;res.iconN=people.length;res.retiredN=reserved.size;
  }
}

function rsHasHeritage(g,tid){
  const h=g?.rosterSet?.heritage;
  return !!h&&(h.events.some(e=>e.tid===tid)||h.people.some(p=>p.tid===tid));
}
function rsLoreFor(g,tid){
  const h=g?.rosterSet?.heritage, team=g?.teams?.[tid];
  if(!h||!team||!Number.isInteger(tid))return null;
  const events=h.events.filter(e=>e.tid===tid).sort((a,b)=>a.y-b.y), icons=h.people.filter(p=>p.tid===tid);
  if(!events.length&&!icons.length)return null;
  const start=g.rosterSet.y, titles=new Map(), kind=new Map(events.filter(e=>e.kind).map(e=>[e.y,e.kind]));
  for(const y of g.rosterSet.titles?.[tid]||[])if(y<start)titles.set(y,kind.get(y)||'ks');
  for(const x of g.history||[])if(x.y<start&&x.champ===tid)titles.set(x.y,kind.get(x.y)||'ks');
  const records=[...titles].sort((a,b)=>a[0]-b[0]).map(([y,kind])=>({y,kind,der:1}));
  const legends=icons.map(p=>({...p,role:'선수',events:p.ry?[{y:p.ry,text:p.no+'번 영구결번 지정',der:1}]:[]}));
  const first=events[0], since=Math.min(first?.y??start,records[0]?.y??start,...icons.map(p=>p.ry||start));
  return {custom:true,tid,cutoff:start-1,since,root:first?.club||team.disp||team.nick||'',region:team.city||'',
    identity:first?.text||'제작자가 기록한 구단 인물과 영구결번입니다.',fans:'',
    titles:records,events:events.map(e=>({...e,der:1})),legends};
}
function rsHeritageRows(book,k,keep){
  const [head,...rows]=book[k]||[]; if(!head)return [];
  const h=head.map(exlText), names=new Map(), header=RS_HERITAGE[k];
  for(const t of rsTeamRows(book).values())for(const v of [t.name,t.abbr])if(v)names.set(v,t.id);
  return rows.flatMap(r=>{
    const id=exlText(r[h.indexOf('구단 번호')]), tid=id?rsHeritageId(id,names):null;
    return keep(tid)?[header.map((c,i)=>i?r[h.indexOf(c)]??'':tid??'')]:[];
  });
}
function rsHeritageJoin(out,book,selected){
  for(const [k,header] of Object.entries(RS_HERITAGE)){
    const lookup=new Map();
    for(const [tid,part] of selected){
      const rows=rsHeritageRows(part.sheets,k,id=>id===tid);
      if(rows.length)lookup.set(tid,rows);
    }
    if(lookup.size)out[k]=[header.slice(),...rsHeritageRows(book,k,id=>!lookup.has(id)),...[...lookup.values()].flat()];
  }
}
