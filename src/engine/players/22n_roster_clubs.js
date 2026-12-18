/* Combine team contributions from pre-game workbooks. All books use the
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
// Keep an exported club usable as an ordinary partial workbook in older
// builds. Never put the whole-league deletion key on a one-club file.
const RS_PART_ID='담당 구단 번호', RS_PART_BASE='구단 기준 목록';
function rsTeamExtract(book,id,{pictures=false,staff=true}={}){
  const set=rsSettings(book), teams=rsTeamRows(book), target=teams.get(id);
  if(!target?.name||set.errors.length)throw Error('시즌과 담당 구단을 확인해 주세요.');
  const key=new Map();
  for(const t of teams.values())for(const name of [t.name,t.abbr]){
    if(!name)continue;
    if(key.has(name)&&key.get(name)!==t.id)throw Error('같은 구단명이나 약칭이 있습니다. 구단 탭에서 확인하세요.');
    key.set(name,t.id);
  }
  const title=target.name+' · '+set.y+'시즌';
  const out={[RS_SHEET]:[['항목','값'],[RS_KEYS.title,title],[RS_KEYS.author,set.author],[RS_KEYS.y,set.y],
    [RS_KEYS.ver,set.ver],[RS_KEYS.made,set.made],[RS_PART_ID,id],[RS_PART_BASE,set.base]]};
  if(set.origin)rsMarkOrigin(out);
  const h=book.구단[0], skip=new Set(RS_CLUB_HIST.map(c=>c[1]));
  if(!pictures)for(const h of ['로고','구단주 사진','구장 전경',...LOGO_PARTS.map(x=>x[1])])skip.add(h);
  out.구단=[h.slice(),h.map((k,j)=>skip.has(k)?'':target.row[j]??'')];
  for(const sheet of ['선수','기록','스태프']){
    const [head,...rows]=book[sheet], club=head.indexOf('구단'), past=head.indexOf('그해 구단');
    out[sheet]=[head.slice()];
    if(!staff&&sheet==='스태프')continue;
    for(const row of rows){
      if(key.get(exlText(row[club]))!==id)continue;
      const r=row.slice();
      r[club]=target.name;
      // Other teams may have different nicknames in each contributor's file.
      // The original slot name is sufficient to carry a past team across files.
      const other=key.get(exlText(row[past]));
      if(other!=null&&other!==id&&TEAM_DEF[other])r[past]=TEAM_DEF[other].city+' '+TEAM_DEF[other].nick;
      if(!pictures)for(const label of ['사진',RS_PICTURE_KEY])if(head.includes(label))r[head.indexOf(label)]='';
      out[sheet].push(r);
    }
  }
  for(const [k,header] of Object.entries(RS_HERITAGE))if(book[k]?.length>1)out[k]=[header.slice(),...rsHeritageRows(book,k,tid=>tid===id)];
  if(book.수비기록?.length>1)out.수비기록=[RS_FIELD_HEADERS.slice(),...rsTeamFields(book,out.선수)];
  if(out.선수.length<2)throw Error('선수가 있는 구단을 선택해 주세요.');
  out.설명=[['시트','열','설명'],[RS_SHEET,RS_PART_ID,'이 구단만 담은 파일입니다. 같은 시즌의 편집 표에서 구단 주고받기 → 파일에서 열기로 합치세요.']];
  return out;
}
// A preview expands a partial input to a full world. Retain only the jobs
// present in the source or carrying an actual contributed staff picture.
function rsTeamStaffInput(raw,book,patch){
  const input=raw.스태프||[], h=input[0]?.map(exlText)||[], job=h.indexOf(RS_SLOT), team=h.indexOf('구단');
  const ids=exlClubKeys(book), slots=new Set(), tag=(id,v)=>id+'|'+exlText(v);
  if(job>=0)for(const r of input.slice(1))if(exlText(r?.[job]))slots.add(tag(ids.get(exlNameKey(r[team])),r[job]));
  if(Array.isArray(patch?.staff))for(const o of patch.staff)if(o?.key?.slot!=null)slots.add(tag(o.key.club,o.key.slot));
  const [header,...rows]=book.스태프, name=header.indexOf('구단'), code=header.indexOf(RS_SLOT), image=header.indexOf('사진');
  return [header,...rows.filter(r=>exlText(r[image])||slots.has(tag(ids.get(exlNameKey(r[name])),r[code])))];
}
function rsTeamPlan(book,source,opt){
  return rsTeamBundle(book,[{sheets:source,ids:opt.ids,patch:opt.patch,images:opt.images}],opt);
}
// Remove every selected slot before admitting any new player. This makes a
// two-team transfer independent of upload order and keeps the entire edit atomic.
function rsTeamBundle(book,inputs,opt){
  const dest=rsSettings(book), selected=new Map(), sources=[];
  const result={errors:[],warnings:[],images:{},removed:0,players:0,records:0,staff:0,photos:0,teams:[]};
  const error=msg=>result.errors.push(msg);
  for(const input of inputs){
    const ids=new Set(input.ids);
    if(!ids.size)continue;
    const src=rsSettings(input.sheets);
    if(dest.errors.length||src.errors.length||src.y!==dest.y){ error('시작 시즌이 같은 로스터를 선택해 주세요.'); continue; }
    const choices=rsTeamChoices(book,input.sheets).filter(c=>ids.has(c.id));
    if(choices.length!==ids.size||choices.some(c=>!c.n||input.choices&&!input.choices.some(r=>r.id===c.id))){
      error('선수 명단이 있는 구단을 고르세요.'); continue;
    }
    const part={...input,ids,teams:rsTeamRows(input.sheets),after:new Map(),sameBase:src.base&&dest.base===src.base,patch:input.patch||src.origin};
    for(const c of choices){
      if(selected.has(c.id)){error(c.old+' 구단을 두 파일에서 선택했습니다. 사용할 파일을 하나 고르세요.'); continue;}
      selected.set(c.id,part);
      result.teams.push({...c,file:input.file||''});
    }
    sources.push(part);
  }
  if(!selected.size&&!result.errors.length)error('선수 명단이 있는 구단을 고르세요.');
  if(result.errors.length)return result;
  const out={...book};
  for(const key of ['구단','선수','기록','스태프',RS_SHEET])out[key]=book[key].map(r=>r.slice());
  const a=rsTeamRows(out), before=new Map(), finalNames=new Map();
  const occupied=new Set(Object.keys(opt.used||{}).map(exlImageKey));
  const copies=new Map();
  let seq=0;
  function photo(v,part){
    if(!v||!opt.pictures||EXL_IMAGE_OFF.includes(v))return '';
    const src=exlImageGet(v,part.images);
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
    const part=selected.get(id), other=part?.teams.get(id), use=opt.identity&&!!part, final=use?other:t;
    mapNames(before,t,final.name);
    for(const src of sources){
      const club=src.teams.get(id);
      if(club)mapNames(src.after,club,final.name);
    }
    if(!final.name)error('구단명이 비어 있습니다. 구단 정보를 확인해 주세요.');
    for(const name of [final.name,final.abbr])if(name){
      const key=exlNameKey(name);
      if(finalNames.has(key)&&finalNames.get(key)!==id)error('구단명 또는 약칭 ‘'+name+'’이 겹칩니다.');
      finalNames.set(key,id);
    }
    if(!use)continue;
    const h=out.구단[0], old=part.sheets.구단[0];
    for(const label of ['구단명','약칭','구장명','주색','보조색',...RS_CLUB_EXTRAS.map(c=>c[1])]){
      if(!h.includes(label)||!old.includes(label))continue;
      const value=other.row[old.indexOf(label)]??'';
      if(label==='구장 전경'||label==='구단주 사진'||LOGO_PARTS.some(x=>x[1]===label)){
        if(opt.pictures)t.row[h.indexOf(label)]=photo(value,part);
      }else t.row[h.indexOf(label)]=value;
    }
    const logo=exlText(other.row[old.indexOf('로고')]);
    if(opt.pictures&&logo)t.row[h.indexOf('로고')]=photo(logo,part);
  }
  if(result.errors.length)return result;
  const remap=(map,v)=>map.get(exlText(v))?.name??v;
  for(const r of out[RS_SHEET].slice(1))if([RS_KEYS.champ,RS_KEYS.runner].includes(r[0])||/^지명 \d+순위$/.test(r[0]))r[1]=remap(before,r[1]);
  // Sharing restrictions follow any team included from a .fopatch.
  if(sources.some(src=>src.patch)&&!dest.origin)rsMarkOrigin(out);
  const replaced=new Set(), incoming=[];
  const nos=new Set(), ids=new Set(), people=new Map();
  let next=0;
  for(const sheet of ['선수','기록','스태프']){
    const rows=out[sheet], h=rows[0];
    const team=h.indexOf('구단'), past=h.indexOf('그해 구단'), img=h.indexOf('사진'), num=h.indexOf('번호'), id=h.indexOf('id');
    const replace=sheet!=='스태프'||opt.staff;
    const jobs=new Set(), slot=h.indexOf(RS_SLOT);
    if(sheet==='스태프'&&opt.staff)for(const part of sources){
      const [head,...staff]=part.sheets.스태프, c=head.indexOf('구단'), j=head.indexOf(RS_SLOT);
      for(const r of staff){
        const club=part.after.get(exlText(r[c]));
        if(club&&part.ids.has(club.id))jobs.add(club.id+'|'+exlText(r[j]));
      }
    }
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
      if(replace&&old&&selected.has(old.id)&&(sheet!=='스태프'||jobs.has(old.id+'|'+exlText(row[slot])))){
        if(sheet==='선수')result.removed++;
        continue;
      }
      if(old)row[team]=old.name;
      if(past>=0)row[past]=remap(before,row[past]);
      track(row,false); keep.push(row);
    }
    if(replace)for(const part of sources){
      const sourceRows=part.sheets[sheet], sh=sourceRows[0], {after,sameBase}=part;
      const cols=h.map(k=>sh.indexOf(k)), teamCol=sh.indexOf('구단');
      for(const r of sourceRows.slice(1)){
        const t=after.get(exlText(r[teamCol]));
        if(!t||!part.ids.has(t.id))continue;
        const row=cols.map(j=>j<0?'':(r[j]??''));
        row[team]=t.name;
        if(past>=0)row[past]=remap(after,row[past]);
        if(img>=0)row[img]=photo(row[img],part);
        if(id>=0&&!sameBase)row[id]='';
        track(row,true); keep.push(row);
        if(sheet==='선수'){result.players++;replaced.add(row[team]);}
        else if(sheet==='기록')result.records++;
        else result.staff++;
      }
    }
    out[sheet]=keep;
  }
  if(result.players!==result.teams.reduce((n,r)=>n+r.n,0))error('구단과 선수 수가 맞지 않습니다. 구단 이름을 확인해 주세요.');
  if(book.수비기록?.length||sources.some(s=>s.sheets.수비기록?.length>1)){
    const [head,...players]=out.선수, i=head.indexOf('구단');
    const kept=[head,...players.filter(row=>!replaced.has(row[i]))];
    for(const part of sources){
      const [h,...rows]=part.sheets.선수, club=h.indexOf('구단');
      const picked=[h,...rows.filter(row=>part.ids.has(part.after.get(exlText(row[club]))?.id))];
      incoming.push(...rsTeamFields(part.sheets,picked));
    }
    out.수비기록=[RS_FIELD_HEADERS.slice(),...rsTeamFields(book,kept),...incoming];
    result.fieldN=incoming.length;
  }
  if(opt.identity)rsHeritageJoin(out,book,selected);
  if(!result.errors.length)result.sheets=out;
  return result;
}

// Attach the selected players' fielding history without rewriting historical club names.
function rsTeamFields(src,players){
  if(!src.수비기록?.length)return [];
  const [h,...rows]=src.수비기록;
  const key=(r,cols)=>rsInKey(exlText(r[cols.indexOf('이름')]),'',rsInDate(r[cols.indexOf('생년월일')]));
  const who=new Set(players.slice(1).map(r=>key(r,players[0])));
  return rows.filter(r=>who.has(key(r,h))).map(r=>RS_FIELD_HEADERS.map(k=>r[h.indexOf(k)]??''));
}
