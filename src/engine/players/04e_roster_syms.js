/* OOTP 12-02 roster symbols (로스터 기호): one compact glyph per key status, read from the same data the rest of the game uses.
   fa/fan: faUpcoming (FA list rule; 'fan' = one season of service short and this year's days not yet enough), mil: milState svc (serving or enlistment set),
   ys: development-roster player, inj: injOut days, ntc: no-trade clause in force (hasNtc), nt: our untouchable flag (p.noTrade), lst: on a trade block
   (ours p.listed, other clubs p.aiListed), fgn: foreign, ext: non-FA multi-year deal running or agreed for next season, eo: extension talks open now
   (same rule as the roster's 연장 button: canExtend and the last contract year). Pure read, no RNG. */
const RSYM={fa:['FA','warn','FA 임박'],fan:['F?','acc','FA 연차 근접'],mil:['군','','군 복무·입대 예정'],ys:['육','warn','육성선수'],inj:['부','bad','부상'],ntc:['거','acc','트레이드 거부권'],nt:['불','bad','트레이드 불가 지정'],lst:['매','good','트레이드 매물'],fgn:['외','','외국인'],ext:['다','good','비FA 다년계약'],eo:['연','acc','연장 협상 가능']};
const RSYM_ORDER=Object.keys(RSYM);
function rsymExtOpen(p){ if(!canExtend(p))return false; if(p.extCounter&&p.extCounter.until>=G.day)return true; return p.faC?(p.yrs||0)<=1:faLeft(p)<=1; }
function rosterSyms(p){ if(!p)return []; const S=[], add=(k,tip)=>S.push({k,g:RSYM[k][0],c:RSYM[k][1],l:RSYM[k][2],tip:RSYM[k][2]+(tip?' · '+tip:'')});
  if(p.team!=null){ let U=null; try{ U=faUpcoming(p)[0]||null; }catch(e){ U=null; }
    if(U){ const near=U.why==='svc'&&!U.sure; add(near?'fan':'fa',near?'올해 1군 등록일수를 채우면 이번 겨울 FA 자격':U.why==='end'||U.why==='out'?'계약이 끝나 이번 겨울 FA':'이번 겨울 FA 자격'); } }
  { let m=null; try{ m=milState(p); }catch(e){ m=null; } if(m&&m.k==='svc')add('mil',m.l); }
  if(p.ys)add('ys');
  if(p.injOut>0)add('inj',`${p.injOut}일 뒤 복귀(D-${p.injOut})`);
  { let n=false; try{ n=hasNtc(p); }catch(e){ n=false; } if(n)add('ntc',`${p.ntc}년까지`); }
  if(p.team===G.user&&p.noTrade)add('nt');
  if(p.team===G.user?p.listed:p.aiListed)add('lst',(p.team===G.user?p.urgent:p.aiUrg)?'급매':'');
  if(p.foreign)add('fgn',p.foreign==='아시아'?'아시아 쿼터':'');
  if(p.extNext)add('ext','다음 시즌부터 다년 합의');
  else if(p.faC&&p.ext&&(p.yrs||0)>=1)add('ext',`${p.yrs}년 남음`);
  if(p.team===G.user){ let e=false; try{ e=rsymExtOpen(p); }catch(x){ e=false; } if(e)add('eo'); }
  return S; }
