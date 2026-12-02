/* ===== OOTP2 12-02 내 선수 내놓기 조건 (what we want back for a listed player) =====
 p.lw  : return kind - any(상관없음) / prospect(유망주) / now(즉시 전력) / pick(지명권) / cash(현금) / sal(연봉 절감).
         Old saves may hold 'p'/'b' (투수/야수): read as kind any + position P/B, and passed to pickPackage unchanged (same offers as before).
 p.lpos: optional position need for players coming back - P, SP, RP, B, C, IF, OF.
 blockDaily (21_block_agents) asks blkAsk for the club's answer: players through pickPackage (same value budget, filtered by kind/position),
 a draft pick the club holds worth 45%~100% of the budget (pkVal, the club's own view), or cash the club can spare whose cost to it stays
 inside the budget (cashCost formula). Every offer still passes offerBlockMsg/blkRejSkip. No R() here; only user-listed players use it,
 so AI-to-AI trading is untouched. Offers record lw/lpos only when a preference is set (the plain offer object stays as before). */
const BLK_KIND=[['any','상관없음'],['prospect','유망주'],['now','즉시 전력'],['pick','지명권'],['cash','현금'],['sal','연봉 절감']];
const BLK_POS=[['','포지션 무관'],['P','투수'],['SP','선발'],['RP','불펜'],['B','야수'],['C','포수'],['IF','내야'],['OF','외야']];
const BLK_IF=['1B','2B','3B','SS'], BLK_OF=['LF','CF','RF'];
function blkPosFit(p,k){ if(!p||!k)return true; if(k==='P')return !!p.isP; if(k==='B')return !p.isP; if(k==='SP'||k==='RP')return !!p.isP&&pSlot(p)===k;
  if(p.isP)return false; if(k==='C')return p.pos==='C'; if(k==='IF')return BLK_IF.includes(p.pos); if(k==='OF')return BLK_OF.includes(p.pos); return true; }
function blkWantOf(p){ const lw=p&&p.lw||'any'; const legacy=lw==='p'||lw==='b'?lw:null; const pos=p&&p.lpos&&BLK_POS.some(x=>x[0]===p.lpos)?p.lpos:legacy==='p'?'P':legacy==='b'?'B':'';
  const k=legacy?'any':BLK_KIND.some(x=>x[0]===lw)?lw:'any'; return {k,pos,legacy}; }
function setBlkWant(id,k,pos){ const p=G.players[id]; if(!p||p.team!==G.user||!p.listed)return '매물로 내놓은 우리 선수만 정할 수 있습니다.'; const W=blkWantOf(p);
  const nk=k!=null&&BLK_KIND.some(x=>x[0]===k)?k:W.k, np=pos!=null&&BLK_POS.some(x=>x[0]===pos)?pos:W.pos;
  p.lw=nk; if(np)p.lpos=np; else delete p.lpos; return ''; }
/* 즉시 전력 bar: our 3rd weakest regular (9 starters + rotation), so a return player would at least push for a 1st-team job */
function blkNowBar(){ try{ const d=depth(G.user); const v=[...d.start,...d.sp].map(ovr).sort((a,b)=>a-b); return v.length?v[Math.min(2,v.length-1)]:40; }catch(e){ return 40; } }
function blkPickFor(t,budget){ if(G.draft&&!G.draft.done)return null; let best=null,bv=-1;
  for(const k of pkHeldF(t.id)){ let v; try{ v=pkVal(t,k)*pkKeep(t,k); }catch(e){ continue; } if(!(v<=budget)||v<budget*.45)continue; if(v>bv||(v===bv&&k<best)){ bv=v; best=k; } }
  return best; }
function blkCashFor(t,budget){ const per=teamCtx(t).money*.9/100; if(!(per>0))return 0; const room=(t.cash||0)-AI_CASH_BUF; let c=Math.floor(Math.min(budget/per,CASH_MID,room)/10)*10; return c>=50?c:0; }
/* the club's answer for one listed player: {give, ex} (ex = extra offer fields) or null */
function blkAsk(t,budget,W){
  if(W.k==='pick'){ const k=blkPickFor(t,budget); return k?{give:[],ex:{pk:{give:[],get:[k],y:pkYear()},lw:'pick'}}:null; }
  if(W.k==='cash'){ const c=blkCashFor(t,budget); return c?{give:[],ex:{cash:-c,lw:'cash'}}:null; }
  const give=pickPackage(t.id,budget,W.legacy||W.k,null,W.legacy?'':W.pos); if(!give)return null;
  const ex={}; if(W.k!=='any'&&!W.legacy)ex.lw=W.k; if(W.pos&&!W.legacy)ex.lpos=W.pos; return {give,ex}; }
/* does an incoming offer meet the preference of the listed player it asks for? null = no preference set */
function blkMatch(o){ const P=(o.get||[]).map(id=>G.players[id]).filter(p=>p&&p.listed&&p.team===G.user); if(!P.length)return null;
  const W=blkWantOf(P[0]); if(W.k==='any'&&!W.pos)return null;
  const inP=(o.give||[]).map(id=>G.players[id]).filter(Boolean), pk=pkNorm(o.pk);
  const kind=W.k==='any'?true:W.k==='pick'?pk.get.length>0:W.k==='cash'?(o.cash||0)<0:W.k==='sal'?sum(inP.map(p=>p.sal||0))<sum(P.map(p=>p.sal||0)):
    o.lw===W.k?true:W.k==='prospect'?inP.some(p=>p.age<=24):W.k==='now'?inP.some(p=>{ let c=null; try{ c=scoutReport(p).cur; }catch(e){} return p.age>=23&&(c??ovr(p))>=blkNowBar()-1; }):true;
  const pos=!W.pos||W.k==='pick'||W.k==='cash'?true:inP.some(p=>blkPosFit(p,W.pos));
  return kind&&pos; }
