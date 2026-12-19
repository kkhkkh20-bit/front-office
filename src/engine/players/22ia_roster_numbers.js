/* Person and club numbers in roster files (owner 12-19, cafe 1168; docs/claude/UNIFIED-ID-PLAN.md stage a).
   Optional columns. A file without them reads exactly as before.
   - 인물번호: any token that is unique in the 선수 sheet (a number is the usual choice). A row of 기록 / 수상 / 수비기록 /
     지명이력 that carries the number of a listed player takes that player's name, birthday (and current club in 기록)
     before the sheets are read, so a typo, a changed name or a missing birthday no longer breaks the link. Rows without a
     number, and numbers no listed player holds, keep the name + birthday rule.
   - 구단번호: the club id of the 구단 sheet. It fills an empty club cell next to it.
   The numbers are file-local. G.rosterSet.pmap keeps number -> player id so a later export writes the same numbers;
   players without one export as P<id>. No RNG, no player ids, no stored state besides pmap. */
const RS_NO='인물번호', RS_CNO='구단번호';
const RS_NO_HELP='선택. 파일 안에서 사람마다 다른 번호를 적으면 기록·수상·수비기록·지명이력 시트의 같은 번호 줄이 이름·생년월일 대신 번호로 이 선수에게 연결됩니다. 비우면 지금처럼 이름과 생년월일로 연결합니다.';
const RS_CNO_HELP='선택. 구단 시트의 id입니다. 옆의 구단 칸이 비어 있으면 이 번호의 구단으로 읽습니다.';
/* child sheet, name column, birthday column, the listed player's club column (기록 only), club-number target column */
const RS_NO_KIDS=[['기록','이름','생년월일','구단','그해 구단'],['수상','이름','생년월일',null,'수상 구단'],['수비기록','이름','생년월일',null,'당시 구단'],['지명이력','이름','생년월일',null,'지명 구단']];
const rsNoText=v=>exlText(v).replace(/\s+/g,'').slice(0,24);
const rsNoKey=v=>rsNoText(v).toUpperCase();
let RS_NO_LAST=null; /* {sheets, notes} of the latest prepared workbook (read by rosterSetApply right after exlStyJoin) */
function rsNoPrep(sheets){
  RS_NO_LAST=null;
  if(!sheets||typeof sheets!=='object')return sheets;
  const head=n=>Array.isArray(sheets[n])&&Array.isArray(sheets[n][0])?sheets[n][0].map(v=>exlText(v).replace(/^﻿/,'')):null;
  const kids=RS_NO_KIDS.filter(([n])=>{ const h=head(n); return h&&(h.includes(RS_NO)||h.includes(RS_CNO)); });
  if(!kids.length)return sheets;
  const notes=[], out={...sheets}, ph=head('선수'), master=new Map();
  if(ph&&ph.includes(RS_NO)){
    const ni=ph.indexOf(RS_NO), at=k=>ph.indexOf(k), dup=new Set();
    for(const r of sheets.선수.slice(1)){
      if(!Array.isArray(r))continue;
      const no=rsNoKey(r[ni]), name=exlText(r[at('이름')]); if(!no||!name)continue;
      if(master.has(no)){ master.set(no,null); dup.add(rsNoText(r[ni])); continue; }
      master.set(no,{name,birth:at('생년월일')>=0?r[at('생년월일')]??'':'',club:at('구단')>=0?exlText(r[at('구단')]):''});
    }
    if(dup.size)notes.push('선수 시트에 같은 인물번호가 두 번 나옵니다('+[...dup].slice(0,5).join(', ')+(dup.size>5?' 등 '+dup.size+'개':'')+'). 이 번호는 쓰지 않고 이름과 생년월일로 연결합니다.');
  }
  /* club ids -> the name this file gives the club (구단 sheet), else the current name */
  const clubName=new Map();
  { const ch=head('구단');
    if(ch){ const id=ch.indexOf('id'), nm=ch.indexOf('구단명');
      if(id>=0)for(const r of sheets.구단.slice(1)){ const t=exlText(r?.[id]); if(/^\d+$/.test(t)&&nm>=0&&exlText(r[nm]))clubName.set(+t,exlText(r[nm])); } }
    if(typeof G!=='undefined'&&G&&Array.isArray(G.teams))for(const t of G.teams)if(!clubName.has(t.id))clubName.set(t.id,tfull(t)); }
  for(const [n,nameCol,birthCol,clubCol,targetCol] of kids){
    const h=head(n).slice(), rows=sheets[n].map(r=>Array.isArray(r)?r.slice():r);
    const ni=h.indexOf(RS_NO), ci=h.indexOf(RS_CNO), nm=h.indexOf(nameCol), cc=clubCol?h.indexOf(clubCol):-1;
    let bi=h.indexOf(birthCol), ti=h.indexOf(targetCol), miss=0, badClub=0;
    const need=i=>{ for(const r of rows)if(Array.isArray(r))while(r.length<=i)r.push(''); };
    if(ni>=0&&master.size&&nm>=0){
      if(bi<0){ bi=h.length; h.push(birthCol); rows[0]=h.slice(); need(bi); }
      for(let i=1;i<rows.length;i++){
        const r=rows[i]; if(!Array.isArray(r))continue;
        const no=rsNoKey(r[ni]); if(!no)continue;
        const m=master.get(no);
        if(!m){ if(m===undefined&&(n==='기록'||n==='수비기록'))miss++; continue; }
        need(Math.max(nm,bi,cc));
        r[nm]=m.name; r[bi]=m.birth; if(cc>=0)r[cc]=m.club;
      }
      if(miss)notes.push(n+' 시트의 인물번호 '+miss+'줄은 선수 시트에 같은 번호가 없어 이름과 생년월일로 연결합니다.');
    }
    if(ci>=0){
      if(ti<0){ ti=h.length; h.push(targetCol); rows[0]=h.slice(); need(ti); }
      for(let i=1;i<rows.length;i++){
        const r=rows[i]; if(!Array.isArray(r))continue;
        const t=exlText(r[ci]); if(!t)continue;
        if(exlText(r[ti]))continue; /* a typed club name wins: it may be the name of that season */
        if(/^\d+$/.test(t)&&clubName.has(+t)){ need(ti); r[ti]=clubName.get(+t); } else badClub++;
      }
      if(badClub)notes.push(n+' 시트의 구단번호 '+badClub+'줄은 구단 시트에 없는 번호입니다.');
    }
    /* the readers below reject unknown or repeated headers in some sheets: drop the two helper columns */
    const drop=new Set([ni,ci].filter(i=>i>=0));
    rows[0]=h;
    out[n]=rows.map(r=>Array.isArray(r)?r.filter((_,i)=>!drop.has(i)):r);
  }
  RS_NO_LAST={sheets:out,notes};
  return out;
}
/* number -> player id after a roster file has registered its players (rows: [{no,name,club,birth,id}], find from rosterSetApply) */
function rsNoStore(rows,find){
  const map={}, seen=new Set();
  for(const o of rows){
    const k=rsNoKey(o.no); if(!k)continue;
    if(seen.has(k)){ delete map[rsNoText(o.no)]; continue; }
    seen.add(k);
    const p=find(o); if(p)map[rsNoText(o.no)]=p.id;
  }
  return Object.keys(map).length?map:null;
}
/* the number a player exports with: the file's own number when one came in, else P<id> */
function rsNoOfAll(g=G){
  const back=new Map(); for(const [no,id] of Object.entries(g?.rosterSet?.pmap||{}))if(!back.has(id))back.set(id,no);
  const used=new Set(Object.keys(g?.rosterSet?.pmap||{}).map(rsNoKey));
  return p=>{ if(!p||p.id==null)return ''; const no=back.get(p.id); if(no)return no; const own='P'+p.id; return used.has(own)?'':own; };
}
