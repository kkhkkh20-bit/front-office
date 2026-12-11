/* Public current top decks and submitted ranked-season performance. Rankings
   are cumulative points, not a claim that the current deck earned every win. */
import {UL_TIERS,ulDeckMeta,ulMetaAgg} from '../../src/core/uladder.mjs';
import {pub,err,cached} from './http.js';
import {currentSeason} from './season.js';
import {cacheGen,RANK_ORDER,deckView} from './ladder.js';
import {ensureRec} from './records.js';
import {publicDeck,ensureSnapshots} from './deck-public.js';
export const TOP_DECKS_N=10;
const parse=s=>{try{return JSON.parse(s);}catch(e){return null;}};
const number=x=>Number.isFinite(+x)?+x:0;
const summary=r=>{const w=number(r?.w),l=number(r?.l),d=number(r?.d);return {leagues:number(r?.leagues),w,l,d,games:w+l+d,winRate:w+l?w/(w+l):null,firsts:number(r?.firsts)};};
const safeSeason=(u,s)=>!u.searchParams.has('season')||u.searchParams.get('season')===String(s.id);
export async function topDecks(url,db,now){const s=await currentSeason(db,now);if(!safeSeason(url,s))return err(400,'bad_json');
 const raw=url.searchParams.get('tier')??'all',tier=raw==='all'?'all':/^\d$/.test(raw)&&+raw<UL_TIERS.length?+raw:null;if(tier===null)return err(400,'bad_json');
 const gen=await cacheGen(db,now);return cached(url,`top-decks/v1/g${gen}/${s.id}/${tier}`,120,async()=>{
  const q=`SELECT e.player_id AS pid,p.nickname,e.tier,e.points,e.leagues,e.wins,d.body,d.at AS deckAt FROM ladder_entries e JOIN players p ON p.id=e.player_id LEFT JOIN decks d ON d.player_id=e.player_id WHERE e.season=? AND p.hidden=0 AND e.leagues>0 ${tier==='all'?'':'AND e.tier=?'} ORDER BY ${tier==='all'?'e.tier DESC, ':''}${RANK_ORDER} LIMIT ?`;
  const R=(await db.prepare(q).bind(s.id,...(tier==='all'?[]:[tier]),TOP_DECKS_N).all()).results||[],ids=R.map(r=>r.pid),stats=new Map();
  if(ids.length){const L=(await db.prepare(`SELECT player_id,COUNT(*) AS leagues,SUM(w) AS w,SUM(l) AS l,SUM(d) AS d,SUM(CASE WHEN rank=1 THEN 1 ELSE 0 END) AS firsts FROM league_results WHERE season=? AND player_id IN (${ids.map(()=>'?').join(',')}) GROUP BY player_id`).bind(s.id,...ids).all()).results||[];for(const r of L)stats.set(r.player_id,summary(r));}
  const rows=R.map((r,i)=>{const e=publicDeck(parse(r.body)),meta=e?ulDeckMeta(e):null;return {rank:i+1,pid:r.pid,nickname:r.nickname,tier:r.tier,points:r.points,leagues:r.leagues,firsts:r.wins,team:e?.name||null,deckAt:r.deckAt||null,available:!!e,meta,resultsAvailable:stats.has(r.pid),stats:stats.get(r.pid)||summary()};});
  const pooled=summary(rows.reduce((a,r)=>{for(const k of ['leagues','w','l','d','firsts'])a[k]=(a[k]||0)+r.stats[k];return a;},{}));
  return pub({ok:true,at:now,season:{id:s.id,starts:s.starts,ends:s.ends},tier,limit:TOP_DECKS_N,sample:rows.length,deckSample:rows.filter(r=>r.available).length,resultSample:rows.filter(r=>r.resultsAvailable).length,rows,composition:ulMetaAgg(rows.map(r=>r.meta).filter(Boolean)),stats:pooled},120);
 },db);
}
export async function deckPerformance(url,db,now,pid){
 /* Reuse the exact public visibility gate; no account or past hidden-deck bypass. */
 const gate=await deckView(url,db,now,pid);if(gate.status!==200)return gate;const visible=await gate.json(),s=await currentSeason(db,now);if(!safeSeason(url,s))return err(400,'bad_json');
 const gen=await cacheGen(db,now);return cached(url,`deck-performance/v1/g${gen}/${s.id}/${pid}`,120,async()=>{
  const total=await db.prepare('SELECT COUNT(*) AS leagues,SUM(w) AS w,SUM(l) AS l,SUM(d) AS d,SUM(CASE WHEN rank=1 THEN 1 ELSE 0 END) AS firsts FROM league_results WHERE player_id=? AND season=?').bind(pid,s.id).first();
  const recent=(await db.prepare('SELECT lkey,season,tier,rank,teams,w,l,d,delta,at FROM league_results WHERE player_id=? AND season=? ORDER BY id DESC LIMIT 3').bind(pid,s.id).all()).results||[];
  const rec=await ensureRec(db),snap=await ensureSnapshots(db),rows=[];
  for(const r of recent){const sn=snap?await db.prepare('SELECT body,edits,at FROM ladder_deck_snapshots WHERE player_id=? AND lkey=?').bind(pid,r.lkey).first():null;
   const e=sn?publicDeck(parse(sn.body)):null;rows.push({season:r.season,tier:r.tier,rank:r.rank,teams:r.teams,w:r.w,l:r.l,d:r.d,points:r.delta,at:r.at,snapshot:e?{e,at:sn.at,edits:sn.edits,source:'submitted-final'}:null});}
  let team=null,players=[];if(rec&&recent.length){const key=recent[0].lkey;team=await db.prepare('SELECT team,rs,ra,hr,ps FROM ladder_teams WHERE player_id=? AND lkey=?').bind(pid,key).first();players=(await db.prepare('SELECT kind,name,g,pa,ab,h,hr,rbi,outs,er,so,sv,w FROM ladder_lines WHERE player_id=? AND lkey=? ORDER BY kind,id LIMIT 22').bind(pid,key).all()).results||[];}
  return pub({ok:true,at:now,season:{id:s.id,starts:s.starts,ends:s.ends},nickname:visible.nickname,team:visible.name,resultsAvailable:number(total?.leagues)>0,stats:summary(total),recent:rows,latestRecords:{at:recent[0]?.at||null,team,players}},120);
 },db);
}
