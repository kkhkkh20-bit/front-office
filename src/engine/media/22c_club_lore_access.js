/* Starting lore is presentation data, separate from simulated seasons, player
   records and GM achievements. Queries must not initialize or mutate the world. */
/* Roster files may rename preset figures (rosterSet.loreEdit, text fields only). */
function clubLoreEdited(p){ const e=typeof G!=='undefined'&&G?.rosterSet?.loreEdit?.[p?.id]; return e?{...p,...e}:p; }
/* cafe 12-17: preset lore text names clubs by their default nicknames; a roster file that renamed a club shows its new name there too. Display only */
function clubLoreNicks(){ if(typeof G==='undefined'||!G||!Array.isArray(G.teams)||typeof TEAM_DEF==='undefined')return null; const P=[]; for(let i=0;i<TEAM_DEF.length;i++){ const d=TEAM_DEF[i], t=G.teams[i]; if(!d||!t)continue; const H=G.tnames&&G.tnames[t.id], s=Array.isArray(H)&&H.length?H[0]:t, cur=s.disp?String(s.disp).trim().split(/\s+/).pop():s.nick; /* QC 12-18 #4: the name at game start (roster file), not an in-game rebrand (G.tnames[0] is the pre-rebrand name) */ if(cur&&d.nick&&cur!==d.nick)P.push([d.nick,cur]); } return P.length?P:null; }
function clubLoreRename(o,P=clubLoreNicks()){ if(!P||o==null)return o; if(typeof o==='string'){ let s=o; for(const [a,b] of P)s=s.split(a).join(b); return s; } if(Array.isArray(o))return o.map(x=>clubLoreRename(x,P)); if(typeof o==='object'){ const r={}; for(const k of Object.keys(o))r[k]=clubLoreRename(o[k],P); return r; } return o; }
function clubLoreFor(tid,preview=false){
  if(tid==null||tid==='')return null;
  const id=Number(tid),D=CLUB_LORE[id];
  if(!Number.isInteger(id))return null;
  if(!preview&&typeof G!=='undefined'){
    const roster=rsLoreFor(G,id);
    if(roster)return roster;
  }
  if(!D)return null;
  if(!preview){
    if(typeof G==='undefined'||!G||!Array.isArray(G.teams))return null;
    const t=G.teams.find(t=>t.id===id);if(!t)return null;
    if(t.born>CLUB_LORE_CUTOFF)return null;
    /* Presets belong to new careers. Existing saves already have their own past;
       displaying an imported dynasty there could contradict played history. */
    if(!G.clubLore||(G.clubLore.excluded||[]).includes(id))return null;
  }
  /* Simulated seasons (>= CLUB_LORE_SIM_FROM) take their results from G.history only: the static titles
     and title/series events for those years are never shown, so lore and standings cannot disagree. */
  const simRes=e=>e&&e.y>=CLUB_LORE_SIM_FROM&&/우승|준우승|한국시리즈|포스트시즌|가을야구|정규시즌/.test(e.text||'');
  const dt=clubPreTitles(id); /* 12-04: the derived 2025 title (histPsDerived); cafe 12-12: every stored season before the first played one (winter start) */
  /* roster files (cafe 12-11): 우승 연도 for seasons before the stored history; a year the file gives to another club drops the static title */
  const RT=typeof G!=='undefined'&&G&&G.rosterSet&&G.rosterSet.titles||null, own=RT&&(RT[id]||[]).map(y=>({y,kind:'ks',der:1})), taken=new Set(RT?Object.values(RT).flat():[]);
  const base=(D.titles||[]).filter(x=>x.y<CLUB_LORE_SIM_FROM&&!(taken.has(x.y)&&!(own||[]).some(o=>o.y===x.y))).concat(dt), titles=own?base.concat(own.filter(o=>!base.some(x=>x.y===o.y))).sort((a,b)=>a.y-b.y):base;
  return clubLoreRename({...D,legends:(D.legends||[]).map(clubLoreEdited),titles,events:(D.events||[]).filter(e=>!simRes(e)&&!(taken.has(e.y)&&!(own||[]).some(o=>o.y===e.y)&&/우승|준우승|한국시리즈/.test(e.text||''))),tid:id,cutoff:CLUB_LORE_CUTOFF});
}
function clubLorePerson(id){
  if(typeof id!=='string'||!id.startsWith('lore:'))return null;
  if(typeof G!=='undefined'&&G?.rosterSet?.heritage&&id.startsWith('lore:rs:')){
    return rsLoreFor(G,+id.split(':')[2])?.legends.find(p=>p.id===id)||null;
  }
  for(const k of Object.keys(CLUB_LORE)){
    const D=clubLoreFor(Number(k));if(!D)continue;
    if(D.custom)continue;
    const p=(D.legends||[]).find(p=>p.id===id);if(p)return {...p,tid:D.tid};
    const f=(CLUB_LORE_FIGS[D.tid]||[]).find(f=>!f.ref&&f.id===id);if(f)return clubLoreRename({...clubLoreEdited(f),events:f.events||[],tid:D.tid});
  }
  return null;
}
/* Tiered club figures from the starting lore (CLUB_LORE_FIGS): refs resolve to the legends entries. Read-only copies. */
function clubLoreFigs(tid){
  const D=clubLoreFor(tid);if(!D)return [];
  if(D.custom)return D.legends;
  return (CLUB_LORE_FIGS[D.tid]||[]).map(f=>{ if(!f.ref)return clubLoreRename({...clubLoreEdited(f),tid:D.tid}); const p=(D.legends||[]).find(p=>p.id===f.ref); return p?{...p,role:'선수',tier:f.tier,tid:D.tid}:null; }).filter(Boolean);
}
function clubLoreStart(take){
  if(typeof G==='undefined'||!G)return;
  G.clubLore={v:1,dv:CLUB_LORE_DATA_V,cutoff:CLUB_LORE_CUTOFF,excluded:take?[]:[G.user]};
  /* The prepared world may already contain shirt numbers. Normalize only those
     made unavailable by the selected new career, before its first save. */
  for(const p of Object.values(G.players||{}))if(p.team!=null&&p.no!=null&&clubLoreReservedNos(p.team).some(r=>r.no===p.no))jno(p);
}
/* Number reservation is not a player award or a GM retirement ceremony. Keep the
   historical reservations out of G.retNos and all achievement/stat ledgers. */
function clubLoreReservedNos(tid){
  if(WORLD_BUILD>0)return [];
  const D=clubLoreFor(tid);return D?(D.legends||[]).filter(p=>p.retiredNo).map(p=>({name:p.name,no:p.no,pid:p.id,preset:true,...(p.ry?{y:p.ry}:{})})):[];
}
/* owner 12-04 ("그 경우에도 시작 전 기록 보이게 해"): 연대기·구단 역사 표시용. 정식 로어가 꺼진 세이브(로어 이전 저장, 역사를 넘겨받지 않고 시작한 우리 구단)도
   시작 전 우승·사건은 보여 준다. 전설·영구결번은 지금 등번호와 어긋날 수 있어 빼고(legends 비움), 세계는 바꾸지 않는다 */
function clubLoreShow(tid){ const L=clubLoreFor(tid); if(L)return L; if(typeof G==='undefined'||!G||!Array.isArray(G.teams))return null; const id=Number(tid), t=G.teams.find(t=>t.id===id); if(!t||t.born>CLUB_LORE_CUTOFF)return null; const P=clubLoreFor(id,true); return P?{...P,legends:[],partial:true}:null; }

/* Lore data version (legal-safety rework 12-04): person-level lore (legends, figures) was re-authored so no entry mirrors a real
   person; ids ('lore:..') stay, names/numbers/years/texts changed. Reserved numbers are read live from CLUB_LORE, so a save needs
   no number rewrite, only this grandfather rule: a current player whose number the new data newly reserves for his club keeps it
   (p.noLoreKeep={tid,no}) until the next season-start renumbering (noPrefSeason drops the flag and jno() moves him, hash-based).
   Runs on every load (migrateDraft); idempotent (G.clubLore.dv gate, same result if re-run) and RNG-free (no jno/R here). */
const CLUB_LORE_DATA_V=2;
function clubLoreKeepOk(p){ const k=p&&p.noLoreKeep; return !!(k&&k.tid===p.team&&k.no===p.no); }
function clubLoreMigrate(){
  if(typeof G==='undefined'||!G||!G.clubLore||(G.clubLore.dv|0)>=CLUB_LORE_DATA_V)return 0;
  let n=0; for(const p of Object.values(G.players||{})){ if(!p||p.team==null||p.no==null||p.noT!==p.team||p.noLoreKeep)continue;
    if(clubLoreReservedNos(p.team).some(r=>r.no===p.no)){ p.noLoreKeep={tid:p.team,no:p.no}; n++; } }
  G.clubLore.dv=CLUB_LORE_DATA_V; return n;
}
/* Season start: grandfathered numbers end. Returns the user's moved players for the renumbering mail. */
function clubLoreKeepEnd(){ const out=[]; for(const p of Object.values(G.players||{})){ if(!p||!p.noLoreKeep)continue; const keep=clubLoreKeepOk(p), from=p.no; delete p.noLoreKeep; if(!keep)continue; const to=jno(p); if(to!==from&&p.team===G.user&&!G.unemp)out.push({p,from,to}); } return out; }

/* cafe 12-04 ("2025년 한국시리즈 우승팀을 알 수 없습니다"): buildWorld plays only the 2025 regular season (G.history 2025 champ:null) and the new-game world
   must stay identical, so the 2025 postseason is derived for display only. Same format as the game's postseason (top 5: 와일드카드 4th vs 5th with the 4th
   one win up, 준플레이오프·플레이오프 best of 5 at 2-2-1 homes, 한국시리즈 best of 7 at 2-3-2), each game decided by a local generator seeded with a pure hash
   of the stored 2025 standings (the world's fingerprint) and the five teams; win chance = log5 of the two clubs' strength (win% blended with run differential)
   plus a small home edge. Pure: no state write, no main RNG, same answer on every call and for every save of the same world.
   Only for a season whose stored champion is null and has no stored postseason (the start season). Records: [winner, loser, winner wins, loser wins] like P.res */
const HIST_PSD_C={k:null,v:null};
function histPsDerived(h){ if(!h||h.y!==CLUB_LORE_SIM_FROM||h.champ!=null||h.ps||!Array.isArray(h.order)||h.order.length<5)return null; return histPsLadder(h); }
/* the same ladder for any stored season with standings (roster files, cafe 12-12: the file's last season had standings but no champion) */
function histPsLadder(h){ if(!h||!Array.isArray(h.order)||h.order.length<5)return null;
  const O=h.order.slice(0,5).map(o=>({tid:o.tid,w:o.w||0,l:o.l||0,t:o.t||0,rs:o.rs,ra:o.ra})); if(O.some(o=>o.tid==null))return null;
  const key=rngHash('ps-derived',h.y,h.order.length,O.map(o=>[o.tid,o.w,o.l,o.t,o.rs??'',o.ra??''].join(':')).join('|')); if(HIST_PSD_C.k===key)return HIST_PSD_C.v;
  const rnd=mulberry(key), str=o=>{ const g=o.w+o.l; let p=g?o.w/g:.5; if(o.rs>0&&o.ra>0){ const py=Math.pow(o.rs,1.83)/(Math.pow(o.rs,1.83)+Math.pow(o.ra,1.83)); p=(p+py)/2; } return Math.min(.75,Math.max(.25,p)); };
  const game=(a,b,home)=>{ const pa=str(a),pb=str(b), p=pa*(1-pb)/(pa*(1-pb)+pb*(1-pa))+(home?.03:-.03); return rnd()<p; };
  const F={wc:{need:[1,2],home:[1,1]},spo:{need:[3,3],home:[1,1,0,0,1]},po:{need:[3,3],home:[1,1,0,0,1]},ks:{need:[4,4],home:[1,1,0,0,0,1,1]}};
  const ser=(hi,lo,k)=>{ const f=F[k]; let a=0,b=0,i=0; while(a<f.need[0]&&b<f.need[1]){ if(game(hi,lo,f.home[i]??1))a++; else b++; i++; } return a>=f.need[0]?{w:hi,r:[hi.tid,lo.tid,a,b]}:{w:lo,r:[lo.tid,hi.tid,b,a]}; };
  const wc=ser(O[3],O[4],'wc'), spo=ser(O[2],wc.w,'spo'), po=ser(O[1],spo.w,'po'), ks=ser(O[0],po.w,'ks');
  const v={y:h.y,champ:ks.r[0],runner:ks.r[1],ps:{wc:wc.r,spo:spo.r,po:po.r,ks:ks.r},der:1}; HIST_PSD_C.k=key; HIST_PSD_C.v=v; return v; }
/* Roster files (cafe 12-11) name last season's champion and runner-up: the same ladder as histPsDerived, but the named clubs win their
   series. Needs the champion in the top 5 and one of the two finalists at seed 1 (the 1st seed goes straight to the 한국시리즈); null otherwise.
   Pure (hash-seeded local generator, no main RNG); the caller stores the result once. */
function histPsFixed(h,champ,runner){ if(!h||!Array.isArray(h.order)||h.order.length<5||champ==null)return null;
  const O=h.order.slice(0,5).map(o=>({tid:o.tid,w:o.w||0,l:o.l||0,t:o.t||0,rs:o.rs,ra:o.ra})), seed=t=>O.findIndex(o=>o.tid===t);
  const c=seed(champ), r=runner==null?-1:seed(runner); if(c<0||(runner!=null&&r<0))return null;
  let L; if(c===0)L=runner==null?null:O[r]; else{ if(runner!=null&&r!==0)return null; L=O[c]; }
  const rnd=mulberry(rngHash('ps-fixed',h.y,champ,runner??'',O.map(o=>[o.tid,o.w,o.l,o.t].join(':')).join('|'))), str=o=>{ const g=o.w+o.l; return Math.min(.75,Math.max(.25,g?o.w/g:.5)); };
  const game=(a,b,home)=>{ const pa=str(a),pb=str(b), p=pa*(1-pb)/(pa*(1-pb)+pb*(1-pa))+(home?.03:-.03); return rnd()<p; };
  const F={wc:{need:[1,2],home:[1,1]},spo:{need:[3,3],home:[1,1,0,0,1]},po:{need:[3,3],home:[1,1,0,0,1]},ks:{need:[4,4],home:[1,1,0,0,0,1,1]}};
  const ser=(hi,lo,k,force)=>{ const f=F[k];
    if(force){ const hw=force===hi, b=Math.floor(rnd()*f.need[hw?1:0]); return hw?{w:hi,r:[hi.tid,lo.tid,f.need[0],b]}:{w:lo,r:[lo.tid,hi.tid,f.need[1],b]}; }
    let a=0,b=0,i=0; while(a<f.need[0]&&b<f.need[1]){ if(game(hi,lo,f.home[i]??1))a++; else b++; i++; } return a>=f.need[0]?{w:hi,r:[hi.tid,lo.tid,a,b]}:{w:lo,r:[lo.tid,hi.tid,b,a]}; };
  const fz=(x,y)=>L&&(L===x||L===y)?L:null;
  const wc=ser(O[3],O[4],'wc',fz(O[3],O[4])), spo=ser(O[2],wc.w,'spo',fz(O[2],wc.w)), po=ser(O[1],spo.w,'po',fz(O[1],spo.w)), ks=ser(O[0],po.w,'ks',O[c]);
  return {wc:wc.r,spo:spo.r,po:po.r,ks:ks.r}; }
/* display copy of a history entry: the start season gets the derived champion/runner/series (marked psD); every other entry is returned as is */
function histDisp(h){ const D=histPsDerived(h); return D?{...h,champ:D.champ,runner:D.runner,ps:D.ps,psD:1}:h; }
function histList(){ return (typeof G!=='undefined'&&G&&G.history||[]).map(histDisp); }
function histChamp(h){ const D=histPsDerived(h); return D?D.champ:h?h.champ:null; }
/* cafe 12-12 (hist2026): the first season the GM plays. A winter start (G.winS) plays the Y1 season (champion stored) before the start, so it is
   pre-start history like the derived 2025 title. Pure read, no RNG; old saves need no migration. */
function clubPreEnd(){
  // A roster start has no winter flag. Its prior champion still belongs to pre-career history.
  const g=typeof G!=='undefined'&&G?G:null;
  return Math.max(CLUB_LORE_SIM_FROM+1,g?.winS?.y||0,Math.min(g?.year||0,g?.rosterSet?.y||0));
}
function clubPreTitles(id){ if(typeof G==='undefined'||!G||!Array.isArray(G.history))return []; const e=clubPreEnd(), ys=new Set(); for(const h of G.history)if(h&&h.y>=CLUB_LORE_SIM_FROM&&h.y<e&&histChamp(h)===id)ys.add(h.y); return [...ys].sort((a,b)=>a-b).map(y=>({y,kind:'ks',der:1})); }
function histDerivedChampOf(y){ if(typeof G==='undefined'||!G||!Array.isArray(G.history))return null; const h=G.history.find(x=>x&&x.y===y); return histPsDerived(h); }
