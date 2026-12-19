/* Optional pre-career club events and people. A maker supplies the history for
   a slot as a unit. No simulated careers, staff, achievements or GM retirements
   are created. Only explicit retired numbers constrain the jersey allocator. */
const RS_STORY_H=['구단 번호','연도','내용','우승 구분','당시 구단','리그'];
// 인물 id (cafe 12-16) is last so older files keep their layout. It names a preset club figure (CLUB_LORE).
const RS_ICON_ID='인물 id';
const RS_ICON_H=['구단 번호','이름','포지션','활동 기간','소개','등번호','영구결번','결번 연도','구분','교류',RS_ICON_ID];
const RS_HERITAGE={구단연혁:RS_STORY_H,구단인물:RS_ICON_H};
const RS_STORY_TITLES={ks:'한국시리즈',league:'전·후기 통합'};
const RS_ICON_TIERS={leg:'레전드',sym:'상징',fav:'인기 선수'};
/* Preset club figures (CLUB_LORE legends and CLUB_LORE_FIGS) of a club that has no maker-supplied people.
   Read-only copies with the roster file's edits (rosterSet.loreEdit) applied. */
function rsLorePreset(g,tid){
  const D=CLUB_LORE[tid], t=g?.teams?.[tid];
  if(!D||!t||t.born>CLUB_LORE_CUTOFF||rsHasHeritage(g,tid))return [];
  const edit=p=>{ const e=g?.rosterSet?.loreEdit?.[p.id]; return e?{...p,...e}:p; }, out=[], seen=new Set();
  for(const f of CLUB_LORE_FIGS[tid]||[]){
    const p=f.ref?(D.legends||[]).find(x=>x.id===f.ref):f;
    if(!p||seen.has(p.id))continue;
    seen.add(p.id); out.push({...edit(p),tier:f.tier||'leg',legend:!!f.ref});
  }
  for(const p of D.legends||[])if(!seen.has(p.id)){ seen.add(p.id); out.push({...edit(p),tier:'leg',legend:true}); }
  return out;
}
function rsLorePresetOf(id){
  if(typeof id!=='string'||!id.startsWith('lore:')||id.startsWith('lore:rs:'))return null;
  for(const [k,D] of Object.entries(CLUB_LORE)){
    const legend=(D.legends||[]).find(p=>p.id===id);
    if(legend)return {tid:+k,p:legend,legend:true,tier:(CLUB_LORE_FIGS[k]||[]).find(f=>f.ref===id)?.tier||'leg'};
    const fig=(CLUB_LORE_FIGS[k]||[]).find(f=>!f.ref&&f.id===id);
    if(fig)return {tid:+k,p:fig,legend:false,tier:fig.tier||'leg'};
  }
  return null;
}
function rsHeritageBook(g,empty=false){
  const z=g?.rosterSet?.heritage, out={};
  const ov=rsOvBookRows(g,'ev');
  if(empty||z?.events?.length||ov.length)out.구단연혁=[RS_STORY_H.slice(),...(z?.events||[]).map(e=>
    [e.tid??'',e.y,e.text,RS_STORY_TITLES[e.kind]||'',e.club]),...ov];
  const preset=(g?.teams||[]).flatMap(t=>rsLorePreset(g,t.id).map(p=>
    [t.id,p.name,p.pos||'',p.career||'',p.summary||'',p.no??'',p.retiredNo?'예':'',p.ry??'',RS_ICON_TIERS[p.tier]||'',p.meet?'예':'',p.id]));
  if(empty||z?.people?.length||preset.length)out.구단인물=[RS_ICON_H.slice(),...(z?.people||[]).map(p=>
    [p.tid,p.name,p.pos,p.career,p.summary,p.no??'',p.retiredNo?'예':'',p.ry??'',RS_ICON_TIERS[p.tier],p.meet?'예':'','']),...preset];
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
  rsExtraRows(book,'구단연혁',3000,['구단 번호','연도','내용'],res,(get,fail,line)=>{
    /* 12-19: overseas club history (22vo) */
    const side=rsOvSide(book,get,'구단연혁',line,res,x=>{ const t=rsHeritageId(x,names); return Number.isInteger(t)&&!!G.teams[t]; },['구단 번호']);
    if(side===null)return;
    if(side)return part!=null?rsOvNote(res,'구단연혁',line,'담당 구단 파일에서는 해외 구단 연혁을 건너뜁니다.'):rsOvStoryRow(book,side,get,fail,line,res,start);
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
  /* A row whose 인물 id names a preset figure of the same club edits that figure in place. A club keeps its
     preset history only when all of its rows are such edits; any other row makes the file's people the whole set. */
  const iconRows=[];
  rsExtraRows(book,'구단인물',1000,['구단 번호','이름'],res,(get,fail)=>iconRows.push({get,fail}));
  const keyOf=get=>{ const pre=rsLorePresetOf(get(RS_ICON_ID)), tid=rsHeritageId(get('구단 번호'),names); return pre&&pre.tid===tid?pre:null; };
  const custom=new Set([...events.map(e=>e.tid),...iconRows.filter(r=>!keyOf(r.get)).map(r=>rsHeritageId(r.get('구단 번호'),names))]);
  const presetEdits=new Map();
  // Only the four text fields change. Numbers and years also appear in the preset's event lines.
  const editPreset=({tid,p,legend,tier},get,fail)=>{
    if(!valid(tid))return fail('구단 번호를 확인하세요.');
    if(presetEdits.has(p.id))return fail('같은 인물 id가 앞 행에 있습니다.');
    if(live&&rsHasHeritage(G,tid))return res.skip.push(tfull(tid)+' · 기존 로스터 연혁 유지');
    const next={name:get('이름')||p.name,pos:get('포지션')||p.pos||'',career:get('활동 기간')||p.career||'',summary:get('소개')||p.summary||''};
    if(!text(next.name,24)||!text(next.pos,20)||!text(next.career,80)||!text(next.summary,180))return fail('이름 24자, 포지션 20자, 활동 기간 80자, 소개 180자 이내로 입력하세요.');
    const no=get('등번호'), flag=get('영구결번'), ry=get('결번 연도'), tag=get('구분'), allow=get('교류');
    const same=(!no||legend&&no===String(p.no??''))&&(!flag||yn(flag)&&yes(flag)===!!p.retiredNo)&&(!ry||ry===String(p.ry??''))&&
      (!tag||tag===RS_ICON_TIERS[tier])&&(!allow||yn(allow)&&!yes(allow));
    if(!same)return fail('기본 구단 인물은 이름·포지션·활동 기간·소개만 바꿉니다. 등번호·영구결번·구분·교류를 바꾸려면 그 구단 인물 행의 인물 id를 지워 구단 인물 전체를 새로 정하세요.');
    const edit=Object.fromEntries(Object.entries(next).filter(([k,v])=>v!==(p[k]??'')));
    presetEdits.set(p.id,edit);
  };
  for(const {get,fail} of iconRows){
    const pre=keyOf(get);
    if(pre&&!custom.has(pre.tid)){ editPreset(pre,get,fail); continue; }
    const tid=rsHeritageId(get('구단 번호'),names), name=get('이름'), pos=get('포지션'), career=get('활동 기간'), summary=get('소개');
    const no=get('등번호'),flag=get('영구결번'),ry=get('결번 연도'), tag=get('구분'), allow=get('교류'), tier=Object.keys(RS_ICON_TIERS).find(k=>RS_ICON_TIERS[k]===(tag||'레전드'));
    if(!valid(tid)){ fail('구단 번호를 확인하세요.'); continue; }
    if(!name||!text(name,24)||!text(pos,20)||!text(career,80)||!text(summary,180)){ fail('이름 24자, 포지션 20자, 활동 기간 80자, 소개 180자 이내로 입력하세요.'); continue; }
    if(!tier||!yn(flag)||!yn(allow)){ fail('구분은 레전드·상징·인기 선수, 영구결번과 교류는 예·아니오 중 선택하세요.'); continue; }
    if(no&&!/^(?:0|[1-9]\d?)$/.test(no)||yes(flag)&&!no){ fail('영구결번은 등번호가 필요합니다. 0~99 중 선택하세요.'); continue; }
    if(ry&&(!yes(flag)||!year(ry))){ fail('결번 연도는 시작 전 영구결번에만 입력하세요.'); continue; }
    const key=JSON.stringify([tid,name,pos,career]), num=tid+'-'+no;
    if(seen.has(key)){ fail('같은 구단에 같은 이름·포지션·활동 기간이 있습니다.'); continue; }
    if(yes(flag)&&reserved.has(num)){ fail('한 구단에서 같은 번호를 두 번 결번으로 지정할 수 없습니다.'); continue; }
    seen.add(key);if(yes(flag))reserved.add(num);
    people.push({tid,id:'lore:rs:'+tid+':'+rngHash('rsLore',key),name,pos,career,summary,no:no?+no:null,retiredNo:yes(flag),ry:ry?+ry:null,tier,meet:yes(allow)});
  }
  if(res.errors.length)return;
  rsOvCommit(res,live);
  if(presetEdits.size)rsLoreEditApply(presetEdits,res,live);
  if(!people.length&&!events.length)return;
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

/* Preset figure edits from a roster file: text only, keyed by the preset id. Unchanged rows clear an earlier edit. */
function rsLoreEditApply(edits,res,live){
  const cur=G.rosterSet.loreEdit||{}, next=live?{...cur}:{};
  let n=0;
  for(const [id,e] of edits){
    if(Object.keys(e).length)next[id]=e; else delete next[id];
    if(JSON.stringify(next[id]||{})!==JSON.stringify(cur[id]||{}))n++;
  }
  if(Object.keys(next).length)G.rosterSet.loreEdit=next; else delete G.rosterSet.loreEdit;
  res.loreN=n;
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
