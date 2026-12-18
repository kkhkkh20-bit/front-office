/* 선수 분석: 관측 기록으로 계산한다. 경기에서 기록하지 않는 기대값과 코스별 분포는 생성하지 않는다.
   Fielding runs come from the tracked season line (46d dzSeason: calibrated outs vs the same season league conversion by bucket, arm, catcher steals). */
function analysisSpr(p,y){ return [p.spr,p.sprP].find(s=>s&&s.y===y)||null; }
/* stat-source 12-12: baserunning runs use the same season league values as WAR (02_records warLeague: runs per base, caught-stealing cost, league steal mean),
   not fixed .2/.4 weights. Zero for a player who never ran; league average is 0. */
function analysisRunRuns(h,y){ const sb=h&&h.sb||0, cs=h&&h.cs||0; if(!sb&&!cs)return 0; const L=warLeague(y,'1군'); return sb*L.sbValue-cs*L.csCost-(sb+cs)*L.stealMean; }
function playerAnalysis(p,y,h=seasonTotal(p,y,'1군')){
  const s=analysisSpr(p,y), runs={bat:null,run:null,field:null};
  if(estSeasonY(y))return {y,h,s:null,expected:null,zones:[],observed:null,runs,est:1}; /* review 7: a pre-start season is a rating estimate: no observed rates or run values */
  if(!p.isP&&h&&h.pa){ if(wobaOf(h)!=null)runs.bat=warBatRuns(h,warLeague(y,'1군')); /* 12-18: the WAR batting runs (same season wOBA run scale) */ runs.run=analysisRunRuns(h,y); }
  if(!p.isP&&h){ const d=dzSeason(h); if(d&&(d.ch||d.sb+d.cs))runs.field=warDrsReady(h.y,h.lvl)?d.drs:d.runs; } /* 12-12: the same DRS that WAR uses; seasons without the DRS counters keep FRV */ /* defensive subs can have chances without a plate appearance */
  const observed=!p.isP&&h&&h.pa?{...bRate(h),woba:wobaOf(h)}:null;
  return {y,h,s,expected:null,zones:[],observed,runs};
}
