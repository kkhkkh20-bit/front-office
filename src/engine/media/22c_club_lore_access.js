/* Starting lore is presentation data, separate from simulated seasons, player
   records and GM achievements. Queries must not initialize or mutate the world. */
function clubLoreFor(tid,preview=false){
  if(tid==null||tid==='')return null;
  const id=Number(tid),D=CLUB_LORE[id];
  if(!Number.isInteger(id)||!D)return null;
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
  return {...D,titles:(D.titles||[]).filter(x=>x.y<CLUB_LORE_SIM_FROM),events:(D.events||[]).filter(e=>!simRes(e)),tid:id,cutoff:CLUB_LORE_CUTOFF};
}
function clubLorePerson(id){
  if(typeof id!=='string'||!id.startsWith('lore:'))return null;
  for(const k of Object.keys(CLUB_LORE)){
    const D=clubLoreFor(Number(k));if(!D)continue;
    const p=(D.legends||[]).find(p=>p.id===id);if(p)return {...p,tid:D.tid};
    const f=(CLUB_LORE_FIGS[D.tid]||[]).find(f=>!f.ref&&f.id===id);if(f)return {...f,events:f.events||[],tid:D.tid};
  }
  return null;
}
/* Tiered club figures from the starting lore (CLUB_LORE_FIGS): refs resolve to the legends entries. Read-only copies. */
function clubLoreFigs(tid){
  const D=clubLoreFor(tid);if(!D)return [];
  return (CLUB_LORE_FIGS[D.tid]||[]).map(f=>{ if(!f.ref)return {...f,tid:D.tid}; const p=(D.legends||[]).find(p=>p.id===f.ref); return p?{...p,role:'선수',tier:f.tier,tid:D.tid}:null; }).filter(Boolean);
}
function clubLoreStart(take){
  if(typeof G==='undefined'||!G)return;
  G.clubLore={v:1,cutoff:CLUB_LORE_CUTOFF,excluded:take?[]:[G.user]};
  /* The prepared world may already contain shirt numbers. Normalize only those
     made unavailable by the selected new career, before its first save. */
  for(const p of Object.values(G.players||{}))if(p.team!=null&&p.no!=null&&clubLoreReservedNos(p.team).some(r=>r.no===p.no))jno(p);
}
/* Number reservation is not a player award or a GM retirement ceremony. Keep the
   historical reservations out of G.retNos and all achievement/stat ledgers. */
function clubLoreReservedNos(tid){
  if(WORLD_BUILD>0)return [];
  const D=clubLoreFor(tid);return D?(D.legends||[]).filter(p=>p.retiredNo).map(p=>({name:p.name,no:p.no,pid:p.id,preset:true})):[];
}
/* owner 12-04 ("그 경우에도 시작 전 기록 보이게 해"): 연대기·구단 역사 표시용. 정식 로어가 꺼진 세이브(로어 이전 저장, 역사를 넘겨받지 않고 시작한 우리 구단)도
   시작 전 우승·사건은 보여 준다. 전설·영구결번은 지금 등번호와 어긋날 수 있어 빼고(legends 비움), 세계는 바꾸지 않는다 */
function clubLoreShow(tid){ const L=clubLoreFor(tid); if(L)return L; if(typeof G==='undefined'||!G||!Array.isArray(G.teams))return null; const id=Number(tid), t=G.teams.find(t=>t.id===id); if(!t||t.born>CLUB_LORE_CUTOFF)return null; const P=clubLoreFor(id,true); return P?{...P,legends:[],partial:true}:null; }
