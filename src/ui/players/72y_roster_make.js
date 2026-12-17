/* Two ways to make a roster (owner 12-17). The choice shows for a new draft only; an opened file goes straight to the editor.
   rate  (능력치로 만들기): the base league with every rating filled, player tab on 능력·특성. The file row 만드는 방식=능력치 tells
         rosterSetApply not to read stats for blank ratings, so typed numbers are kept as they are.
   stats (성적으로 만들기): the ratings that still equal the base league are cleared, so the game computes them from the last three
         seasons (50/30/20). A typed number wins over the computed one.
   Switching in the editor keeps every edit: rate->stats clears only untouched base values; stats->rate fills blank ratings with the
   computed values (marked as auto) so they can be typed over. One undo step restores both. */
let rseMakeLast='';
const RSE_MAKE=[
  ['rate','능력치로 만들기','이름과 능력치를 직접 고칩니다.','기본 리그의 모든 구단·선수가 채워진 표에서 시작합니다. 선수 이름을 바꾸고 능력치 숫자를 적으면 그 값이 그대로 들어갑니다. 기록으로 능력치를 다시 계산하지 않습니다.'],
  ['stats','성적으로 만들기','최근 3년 성적으로 능력치를 계산합니다.','선수 표와 시즌 기록을 채우면 최근 3시즌 기록으로 능력치를 정합니다(가까운 해부터 50·30·20%). 표 가져오기와 AI로 만들기로 기록을 한꺼번에 넣을 수 있습니다. 능력치 칸에 숫자를 적으면 계산값 대신 그 값을 씁니다.']
];
const RSE_MAKE_ROW={rate:'능력치',stats:'성적'};
function rseMakeCards(act){
  return `<div class="rs-methods rse-make-cards" role="group" aria-label="로스터 만드는 방식">${RSE_MAKE.map(([v,t,d,help])=>`<div class="rse-make-card${rseMakeLast===v?' last':''}">
    <button data-a="${act}" data-v="${v}"><b>${t}</b><span>${d}</span>${v==='rate'?'<em class="rse-make-tag">처음이라면 추천</em>':''}${rseMakeLast===v?'<em class="rse-make-tag">지난번 선택</em>':''}</button>${hiI(help)}</div>`).join('')}</div>`;
}
function rseMakeView(s){
  const busy=!s.sheets&&!s.fail;
  return `<div class="card rse-make-pick"><h2 class="ts-h">새 로스터 만들기</h2>
    <p class="small">어떻게 만들지 고르세요. 에디터 위쪽 ‘만드는 방식’에서 언제든 바꿀 수 있고, 고친 내용은 그대로 남습니다.</p>
    ${rseMakeCards('rseMake')}
    ${busy?`<p class="small" role="status">${s.y}시즌 기본 리그를 준비하는 중입니다 <b data-rspct>${Math.max(1,Math.round(((UI.rs&&UI.rs.pct)||0)*100))}%</b></p>`:''}
    ${s.msg?`<p class="small${s.bad?' bad':''}" role="status">${esc(s.msg)}</p>`:''}</div>`;
}
function rseMakeBar(s){
  const on=s.make;
  const note=on==='stats'?'능력치 빈 칸(자동)은 최근 3년 기록으로 계산합니다. 기록 탭이나 ‘표 가져오기’로 성적을 넣고, 선수 ‘열기’ → ‘최근 3년 성적으로 계산’에서 계산값을 확인하세요. 숫자를 적으면 그 값이 우선합니다.'
    :on==='rate'?'적은 능력치가 그대로 들어갑니다. 기록으로 다시 계산하지 않습니다.':'비운 능력치 칸은 기록으로 계산합니다.';
  return `<div class="row rse-make" role="group" aria-label="만드는 방식"><b class="small">만드는 방식</b>
    <div class="seg">${RSE_MAKE.map(([v])=>`<button class="${on===v?'on':''}" data-a="rseMake" data-v="${v}" aria-pressed="${on===v}">${RSE_MAKE_ROW[v]}</button>`).join('')}</div>${hiI(RSE_MAKE.map(m=>m[1]+': '+m[3]).join(' '))}
    <span class="small">${note}</span></div>`;
}
/* rating cells the stats path leaves to the game, per role (the same columns rseKeepAutoCells treats as automatic) */
function rseMakeCols(h,row){
  const isP=Object.hasOwn(EXL_PIT_POS,exlText(row[h.indexOf('포지션')]).toUpperCase());
  const main=(isP?RS_AUTO_P:RS_AUTO_B).map(k=>EDR_RL[k]);
  const extra=[exlRxLabel('vl'),exlRxLabel('vr'),...(isP?[]:[exlRxLabel('bab','BABIP'),exlRxLabel('avk','삼진 회피')])];
  return {core:EDR_RL[isP?'stf':'con'],main,extra};
}
/* QC 12-17 #4: rows are matched by the locked player id (else the row's 번호), never by name/club/birthday,
   so renaming or moving a base player still lets rate->stats clear his untouched base ratings.
   Added or copied rows get no id and a new 번호, so they have no base values. */
const rseMakeId=(h,row)=>{ const i=h.indexOf('id'), n=h.indexOf('번호'), id=i<0?'':exlText(row[i]), no=n<0?'':exlText(row[n]); return id?'id:'+id:no?'no:'+no:null; };
/* base values of a fresh draft, so rate->stats can tell untouched cells from typed ones */
function rseRateSnap(P){
  const h=rseHead(P), out=new Map();
  for(const row of P.slice(1)){
    if(!Array.isArray(row))continue;
    const key=rseMakeId(h,row); if(key==null)continue;
    if(out.has(key)){ out.set(key,null); continue; }
    const {main,extra}=rseMakeCols(h,row), o={};
    for(const label of [...main,...extra]){ const c=h.indexOf(label); if(c>=0&&exlText(row[c])!=='')o[label]=String(row[c]); }
    out.set(key,o);
  }
  return out;
}
/* QC 12-17 #3: values stats->rate filled in (s.makeAuto) are computed, not typed. While a cell still holds
   the filled value, rate->stats clears it like an untouched base value. */
function rseMakeClear(s){
  const P=s.sheets.선수, h=rseHead(P), base=s.rateBase, filled=s.makeAuto; let n=0;
  if(!base&&!filled)return n;
  for(const row of P.slice(1)){
    if(!Array.isArray(row))continue;
    const id=rseMakeId(h,row), b=id!=null&&base?.get(id), f=id!=null&&filled?.get(id);
    if(!b&&!f)continue;
    const {core,main,extra}=rseMakeCols(h,row), same=label=>{ const c=h.indexOf(label); if(c<0||exlText(row[c])==='')return false; const v=String(row[c]);
      return !!b&&Object.hasOwn(b,label)&&v===b[label]||!!f&&Object.hasOwn(f,label)&&v===f[label]; };
    const hit=main.filter(same);
    if(!hit.length)continue;
    // split grades and platoon values follow the core rating: keep them when the core was typed
    const list=hit.includes(core)?[...hit,...extra.filter(same)]:hit;
    for(const label of list)row[h.indexOf(label)]='';
    n++;
  }
  return n;
}
function rseMakeFill(s){
  const P=s.sheets.선수, h=rseHead(P), y=rsSettings(s.sheets).y||RS_Y0;
  const tmp=P.map(r=>Array.isArray(r)?r.slice():r), res=rsAutoRatings(tmp,s.sheets.기록,y), th=tmp[0].map(exlText);
  let n=0;
  for(let i=1;i<P.length;i++){
    const row=P[i], t=tmp[i]; if(!Array.isArray(row)||!Array.isArray(t))continue;
    let hit=false;
    const id=rseMakeId(h,row), m=id==null?null:(s.makeAuto??=new Map()).get(id)||{};
    h.forEach((label,c)=>{ const j=th.indexOf(label); if(j<0||exlText(row[c])!==''||exlText(t[j])==='')return; row[c]=t[j]; hit=true; if(m)m[label]=String(t[j]); });
    if(m&&hit)s.makeAuto.set(id,m);
    if(hit)n++;
  }
  // QC 12-17 #5: mark only the cells that were computed, not the player's typed ones
  if(res.cells.length)s.auto={...(s.auto||{}),...Object.fromEntries(res.cells.map(k=>[k,1]))};
  return n;
}
function rseMakeApply(s,v,first){
  s.make=v; rseMeta(s,RS_KEYS.make,RSE_MAKE_ROW[v]);
  const n=v==='rate'?(first?0:rseMakeFill(s)):rseMakeClear(s);
  s.tab=v==='rate'||!first?'p':'s'; (s.groups??={}).p='ability'; s.page=0; s.sel={}; s.club=s.tab==='p'?s.club:''; s.q='';
  return n;
}
Object.assign(A,{
  rseMake(v){
    const s=UI.rse; if(!s||!RSE_MAKE_ROW[v])return;
    rseMakeLast=v;
    if(s.pick){
      s.pick=false; s.make=v;
      if(s.sheets){ rseMakeApply(s,v,true); s.msg=rseMakeFirstMsg(v); s.bad=false; }
      else s.makeInit=v;
      render(); window.scrollTo(0,0); return;
    }
    if(!s.sheets||s.make===v||s.saving)return;
    rseSnapMany(s,['선수',RS_SHEET]); s.undo[s.undo.length-1].make=s.make||'';
    const n=rseMakeApply(s,v,false);
    rseTouched(s);
    s.msg=v==='rate'?(n?`비어 있던 능력치를 기록으로 계산해 ${n}명에게 채웠습니다. 이제 적은 숫자가 그대로 들어갑니다.`:'능력치로 만들기로 바꿨습니다. 고친 내용은 그대로입니다.')
      :n?`직접 고친 능력치는 그대로 두고, 기본값 그대로인 ${n}명의 능력치를 비워 기록으로 계산합니다.`:'성적으로 만들기로 바꿨습니다. 비운 능력치 칸만 기록으로 계산합니다.';
    s.bad=false; render();
  },
  rsMakeNew(v){
    if(!RSE_MAKE_ROW[v])return;
    rseMakeLast=v; rseOpen({back:'roster',make:v});
  }
});
const rseMakeFirstMsg=v=>v==='rate'?'기본 리그의 모든 구단·선수로 시작합니다. 이름과 능력치를 바로 고치세요.':'기본 리그 기록으로 시작합니다. 기록을 고치거나 ‘표 가져오기’로 성적을 넣으면 능력치를 그 기록으로 계산합니다.';
