/* Editor bulk photos (owner 12-13): many picture files at once -> players by file name. Pure (no G writes, no RNG).
   A file name may be: 선수 이름 (최주진.png), 등번호_이름 (17_최주진.jpg, also 17-최주진 / 17 최주진), or 선수 ID (2481.png, id2481.png).
   A club folder (구단명/최주진.png, from a folder pick or a zip) narrows the name to that club, like the editor zip (exlPhotoMatch).
   scope: 'all' or a club id (only that club's players). pref: the club tried first when a name is shared across the league.
   Never guesses: a name still shared after the club and number filters is 'dup' with its candidates; two files for one player -> the
   later one is 'dup' too. Rows: {f, st:'ok'|'none'|'dup', pid, cands:[pid], how:'id'|'no'|'name'|'club'|'pref'} */
const PB_IMG=/\.(png|jpe?g|webp|gif|bmp|avif|heic|heif)$/i;
function pbPool(scope){
  return Object.values(G.players).filter(p=>p&&!p.retired&&(scope==='all'?(p.team!=null||isFree(p)):p.team===scope));
}
function pbParse(f){
  const {dirs,base}=exlFileParts(f), b=base.trim();
  let m=/^id[_\-\s]?(\d{1,7})$/i.exec(b);
  if(m)return {dirs,id:+m[1]};
  if(/^\d{1,7}$/.test(b))return {dirs,bare:+b};
  const dated=exlPhotoBirth(b);
  if(dated)return {dirs,...dated};
  m=/^(\d{1,3})\s*[_\-\s.]\s*(.+)$/.exec(b);
  if(m)return {dirs,no:+m[1],name:m[2]};
  m=/^(.+?)\s*[_\-\s.]\s*(\d{1,3})$/.exec(b);
  if(m&&/\D/.test(m[1]))return {dirs,no:+m[2],name:m[1]};
  return {dirs,name:b};
}
/* a bare number is the 등번호 inside one club (club scope or club folder), else the 선수 ID */
function pbMatch(files,opt={}){
  const scope=opt.scope==null?'all':opt.scope, pref=opt.pref??null, pool=pbPool(scope), byId=new Map(pool.map(p=>[p.id,p]));
  const key=n=>exlNameKey(n), loose=n=>key(n).replace(/\s+/g,'');
  const byName=new Map(), byLoose=new Map(), push=(m,k,p)=>{ if(!m.has(k))m.set(k,[]); m.get(k).push(p); };
  for(const p of pool){ push(byName,key(p.name),p); push(byLoose,loose(p.name),p); }
  const clubs=exlClubKeys(null), rows=[], took=new Map();
  for(const f of files){
    const q=pbParse(f), row={f,st:'none',pid:null,cands:[],how:''}, tid=q.dirs.map(d=>clubs.get(d)).find(t=>t!=null);
    let c=[];
    if(q.id!=null){ const p=byId.get(q.id); if(p){ c=[p]; row.how='id'; } }
    else if(q.bare!=null){
      const club=tid??(scope==='all'?null:scope);
      if(club!=null){ c=pool.filter(p=>p.team===club&&p.no!=null&&p.no!==''&&Number(p.no)===q.bare); row.how='no'; }
      if(!c.length){ const p=byId.get(q.bare); c=p&&(tid==null||p.team===tid)?[p]:[]; row.how='id'; }
    }else{
      c=byName.get(key(q.name))||byLoose.get(loose(q.name))||[]; row.how='name';
      if(q.birth)c=c.filter(p=>exlBirth(p)===q.birth);
      if(tid!=null){ c=c.filter(p=>p.team===tid); row.how='club'; }
      if(q.no!=null&&c.length>1){ const n=c.filter(p=>p.no!=null&&p.no!==''&&Number(p.no)===q.no); if(n.length){ c=n; row.how='no'; } }
      if(!q.birth&&c.length>1&&pref!=null&&tid==null){ const n=c.filter(p=>p.team===pref); if(n.length===1){ c=n; row.how='pref'; } }
    }
    row.cands=c.map(p=>p.id);
    if(c.length===1){ const id=c[0].id; if(took.has(id)){ row.st='dup'; row.same=took.get(id); } else { row.st='ok'; row.pid=id; took.set(id,f); } }
    else if(c.length>1)row.st='dup';
    rows.push(row);
  }
  return rows;
}
/* name list to help naming files (owner 12-13): one club, number order */
function pbNameRows(tid){
  const nn=p=>p.no!=null&&p.no!==''?+p.no:999, L=exlBulkRoster(tid).sort((a,b)=>nn(a)-nn(b)||String(a.name).localeCompare(String(b.name),'ko'));
  return [['선수ID','등번호','이름','포지션','파일 이름(이름)','파일 이름(등번호_이름)'],
    ...L.map(p=>[p.id,p.no??'',p.name,p.pos||'',p.name+'.png',(p.no!=null&&p.no!==''?p.no+'_':'')+p.name+'.png'])];
}
