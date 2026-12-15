/* Reconstruct only special plays and legacy broadcasts from the outcome.
   Ordinary PAs store pePA's real sequence (simulated:1) in simGame0. */
function gamePitchRecord(day,hid,aid,half,k,bid,pid,outcome,target,profile){
  const seed=(Math.imul(day,613)^Math.imul(hid+1,193)^Math.imul(aid+1,997)^Math.imul(half+1,3191)^Math.imul(k+1,97)^bid^pid)|0;
  return {v:1,pitches:FrontOfficeCore.buildPitchSequence({outcome,target,profile},FrontOfficeCore.createSeededRandom(seed))};
}
function storedPitchSequence(row){
  if(row?.[18]?.ibb)return []; /* 자동 고의4구는 투구 0개인 정상 타석(중계 요약·투구 수가 누락으로 보지 않게) */
  const rec=row?.[15];if(rec?.v!==1||!Array.isArray(rec.pitches)||!rec.pitches.length)return null;
  const valid=q=>q&&typeof q.t==='string'&&Number.isFinite(q.v)&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&(q.res==='몸에 맞는 공'?q.x>=-2&&q.x<=3:q.x>=-.3&&q.x<=1.3)&&q.y>=-.3&&q.y<=1.3&&Number.isInteger(q.b)&&q.b>=0&&q.b<=3&&Number.isInteger(q.s)&&q.s>=0&&q.s<=2&&['볼','볼넷','스트라이크','헛스윙','파울','루킹 삼진','헛스윙 삼진','번트','타격','몸에 맞는 공'].includes(q.res);
  return rec.pitches.every(valid)?rec.pitches:null;
}
function legacyPitchSequence(g,k){const row=g?.pbp?.[k];if(!row||typeof row[1]!=='number'||row[18]?.ibb)return []; /* 고의4구는 투구 없이(자동 고의4구) */const bat=['h','a'].flatMap(s=>g.box?.[s]?.bat||[]).find(p=>p.id===row[1])||G.arch?.[row[1]],pit=['h','a'].flatMap(s=>g.box?.[s]?.pit||[]).find(p=>p.id===row[2])||G.arch?.[row[2]];const hand=bat?.bt==='양'?(pit?.th==='좌'?'우':pit?.th==='우'?'좌':undefined):bat?.bt;
  const seed=(Math.imul(g.day||0,613)^Math.imul((g.home||0)+1,193)^Math.imul((g.away||0)+1,997)^Math.imul(k+1,97)^row[1]^row[2])|0;
  return FrontOfficeCore.buildLegacyPitchSequence({outcome:row[3],batterHand:hand},FrontOfficeCore.createSeededRandom(seed));}
