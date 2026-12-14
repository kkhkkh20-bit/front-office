/* Combine team contributions from two pre-game workbooks. Both books use the
   destination season's studio schema. Only a club slot can be selected: a label
   in a contributed file must never decide which other team gets replaced. */
function rsTeamRows(book){
  const rows=book['구단']||[], h=rows[0]||[], teams=new Map();
  for(const row of rows.slice(1)){
    const get=k=>exlText(row[h.indexOf(k)]), id=get('id');
    if(/^\d+$/.test(id))teams.set(+id,{id:+id,name:get('구단명'),abbr:get('약칭'),row});
  }
  return teams;
}
function rsTeamChoices(book,source){
  const current=rsTeamRows(book), incoming=rsTeamRows(source);
  const count=(b,name)=>{
    const p=b['선수'], ci=p[0].indexOf('구단');
    return p.slice(1).filter(r=>exlText(r[ci])===name).length;
  };
  const list=[];
  for(const [id,r] of incoming)if(current.has(id)){
    const old=current.get(id).name;
    list.push({id,name:r.name,old,n:count(source,r.name),before:count(book,old)});
  }
  return list;
}
function rsTeamPlan(book,source,opt){
  const dest=rsSettings(book), src=rsSettings(source);
  const result={errors:[],warnings:[],images:{},removed:0,players:0,records:0,staff:0,photos:0,teams:[]};
  const error=msg=>result.errors.push(msg);
  if(dest.errors.length||src.errors.length||src.y!==dest.y)error('시작 시즌이 같은 로스터를 선택해 주세요.');
  const chosen=new Set(opt.ids), possible=rsTeamChoices(book,source);
  result.teams=possible.filter(r=>chosen.has(r.id));
  if(!chosen.size||chosen.size!==result.teams.length||result.teams.some(r=>!r.n))error('선수 명단이 있는 구단을 고르세요.');
  if(result.errors.length)return result;
  const out={...book};
  for(const key of ['구단','선수','기록','스태프',RS_SHEET])out[key]=book[key].map(r=>r.slice());
  const a=rsTeamRows(out), b=rsTeamRows(source), before=new Map(), after=new Map(), finalNames=new Map();
  const occupied=new Set(Object.keys(opt.used||{}).map(exlImageKey));
  const incoming=opt.images||{}, copies=new Map();
  let seq=0;
  function photo(v){
    if(!v||!opt.pictures||EXL_IMAGE_OFF.includes(v))return '';
    const src=exlImageGet(v,incoming);
    if(!src){ error('그림 파일 ‘'+v+'’을 찾지 못했습니다.'); return ''; }
    result.photos++;
    if(copies.has(src))return copies.get(src);
    let key;
    do{ key='club-import-'+(++seq); }while(occupied.has(key));
    occupied.add(key);
    const path=key+(/^data:image\/png/.test(src)?'.png':'.webp');
    result.images[path]=src; copies.set(src,path);
    return path;
  }
  const mapNames=(map,team,final)=>{
    for(const v of [team.name,team.abbr])if(v)map.set(v,{id:team.id,name:final});
  };
  for(const [id,t] of a){
    const other=b.get(id), use=opt.identity&&chosen.has(id), final=use?other:t;
    mapNames(before,t,final.name); if(other)mapNames(after,other,final.name);
    if(!final.name)error('구단명이 비어 있습니다. 구단 정보를 확인해 주세요.');
    for(const name of [final.name,final.abbr])if(name){
      const key=exlNameKey(name);
      if(finalNames.has(key)&&finalNames.get(key)!==id)error('구단명 또는 약칭 ‘'+name+'’이 겹칩니다.');
      finalNames.set(key,id);
    }
    if(!use)continue;
    const h=out.구단[0], old=source.구단[0];
    for(const label of ['구단명','약칭','구장명','주색','보조색',...RS_KIT.map(c=>c[1])]){
      if(h.includes(label)&&old.includes(label))t.row[h.indexOf(label)]=other.row[old.indexOf(label)]??'';
    }
    if(opt.pictures)t.row[h.indexOf('로고')]=photo(other.row[old.indexOf('로고')]);
  }
  if(result.errors.length)return result;
  const remap=(map,v)=>map.get(exlText(v))?.name??v;
  for(const r of out[RS_SHEET].slice(1))if([RS_KEYS.champ,RS_KEYS.runner].includes(r[0])||/^지명 \d+순위$/.test(r[0]))r[1]=remap(before,r[1]);
  // Sharing restrictions follow any team included from a .fopatch.
  if((src.origin||opt.patch)&&!dest.origin)rsMarkOrigin(out);
  const nos=new Set(), ids=new Set(), people=new Map(), sameBase=src.base&&dest.base===src.base;
  let next=0;
  for(const sheet of ['선수','기록','스태프']){
    const rows=out[sheet], h=rows[0], sourceRows=source[sheet], sh=sourceRows[0];
    const team=h.indexOf('구단'), past=h.indexOf('그해 구단'), img=h.indexOf('사진'), num=h.indexOf('번호'), id=h.indexOf('id');
    const replace=sheet!=='스태프'||opt.staff;
    const keep=[h];
    const track=(r,isNew)=>{
      if(sheet!=='선수')return;
      const name=exlText(r[h.indexOf('이름')]), birth=exlText(r[h.indexOf('생년월일')]), key=rsInKey(name,'',birth);
      const pid=exlText(r[id]);
      if(isNew&&pid&&ids.has(pid))error(name+' · 같은 기본 선수가 다른 구단에 있습니다. 소속을 먼저 확인해 주세요.');
      else if(isNew&&people.has(key)&&people.get(key)!==r[team])error(name+' · '+birth+' 선수가 '+people.get(key)+'에도 있습니다.');
      if(pid)ids.add(pid);
      people.set(key,r[team]);
      if(isNew&&(!/^\d+$/.test(exlText(r[num]))||nos.has(+r[num])))r[num]=++next;
      if(/^\d{1,8}$/.test(exlText(r[num]))){ nos.add(+r[num]); next=Math.max(next,+r[num]); }
    };
    for(const row of rows.slice(1)){
      const old=before.get(exlText(row[team]));
      if(replace&&old&&chosen.has(old.id)){
        if(sheet==='선수')result.removed++;
        continue;
      }
      if(old)row[team]=old.name;
      if(past>=0)row[past]=remap(before,row[past]);
      track(row,false); keep.push(row);
    }
    if(replace){
      const cols=h.map(k=>sh.indexOf(k)), teamCol=sh.indexOf('구단');
      for(const r of sourceRows.slice(1)){
        const t=after.get(exlText(r[teamCol]));
        if(!t||!chosen.has(t.id))continue;
        const row=cols.map(j=>j<0?'':(r[j]??''));
        row[team]=t.name;
        if(past>=0)row[past]=remap(after,row[past]);
        if(img>=0)row[img]=photo(row[img]);
        if(id>=0&&!sameBase)row[id]='';
        track(row,true); keep.push(row);
        if(sheet==='선수')result.players++;
        else if(sheet==='기록')result.records++;
        else result.staff++;
      }
    }
    out[sheet]=keep;
  }
  if(result.players!==result.teams.reduce((n,r)=>n+r.n,0))error('구단과 선수 수가 맞지 않습니다. 구단 이름을 확인해 주세요.');
  if(!result.errors.length)result.sheets=out;
  return result;
}
