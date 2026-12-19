/* ===== 12-19 unified ids, stage e: 에디터 > 번호 목록·점검 (engine 96v_uid_tables: uidCatalog, uidAudit) =====
   Read-only, every difficulty (EDR_FREE 'db'). Shows how many numbered things the save holds, what the audit found,
   and downloads the whole catalog as one .xlsx (sheets 인물·구단·구장·도시·국적·리그·대회·점검). Nothing is repaired here. */
const UID_DB_PAGE=50, UID_DB_SEV={err:['오류','bad'],warn:['확인','warn'],info:['참고','muted']};
function uidDbSt(S){ return S.db??={f:'',page:0,msg:'',bad:false}; }
function uidDbView(S){ const D=uidDbSt(S); let R=[], B=null; try{ uidSync(); B=uidCatalog(); R=uidAudit(); }catch(e){ console.error(e); return `<p class="small bad">번호 목록을 만들지 못했습니다. ${esc(e.message||'')}</p>`; }
  const n=k=>(B[k].length-1).toLocaleString('ko-KR'), cnt=s=>R.filter(x=>x.sev===s).length, L=R.filter(x=>!D.f||x.sev===D.f), pages=Math.max(1,Math.ceil(L.length/UID_DB_PAGE)), page=clamp(D.page||0,0,pages-1);
  const kinds=[['인물','P'],['구단','C'],['구장','S'],['도시','Y'],['국적','N'],['리그','L'],['대회','T']];
  return `<div class="uid-db">
    <p class="uid-db-lead">이 저장에 들어 있는 인물·구단·구장·도시·국적·리그·대회의 번호를 한 파일로 내려받고, 번호가 겹치거나 가리키는 대상이 없는 곳을 찾습니다. 여기서는 아무것도 고치지 않습니다.</p>
    <div class="uid-db-kinds" role="list">${kinds.map(([k,p])=>`<span class="pill" role="listitem"><b>${p}</b> ${k} ${n(k)}</span>`).join('')}</div>
    <div class="row"><button class="btn primary" data-a="uidDbDownload">번호 목록 내려받기(.xlsx)</button>${D.msg?`<span class="small ${D.bad?'bad':'good'}" role="status">${esc(D.msg)}</span>`:''}</div>
    <h3 class="edr-h">점검 결과 · 오류 ${cnt('err')}건 · 확인 ${cnt('warn')}건 · 참고 ${cnt('info')}건</h3>
    <div class="seg" role="group" aria-label="점검 결과 구분">${[['','전체'],['err','오류'],['warn','확인'],['info','참고']].map(([k,l])=>`<button type="button" class="${D.f===k?'on':''}" data-a="uidDbF" data-v="${k}" aria-pressed="${D.f===k}">${l}</button>`).join('')}</div>
    <div class="ui-scroll" role="region" aria-label="점검 결과" tabindex="0"><table class="tbl"><thead><tr><th>정도</th><th>종류</th><th>번호</th><th>내용</th></tr></thead><tbody>${L.slice(page*UID_DB_PAGE,(page+1)*UID_DB_PAGE).map(x=>`<tr><td class="${UID_DB_SEV[x.sev][1]}">${UID_DB_SEV[x.sev][0]}</td><td>${esc(x.kind)}</td><td>${esc(x.uid)}</td><td class="uid-db-msg">${esc(x.msg)}</td></tr>`).join('')||`<tr><td colspan="4" class="muted">${R.length?'이 구분에는 없습니다.':'찾은 문제가 없습니다.'}</td></tr>`}</tbody></table></div>
    ${pages>1?`<div class="row"><button class="btn small" data-a="uidDbPage" data-v="${page-1}" ${page?'':'disabled'}>이전</button><span class="small">${page+1} / ${pages}</span><button class="btn small" data-a="uidDbPage" data-v="${page+1}" ${page+1<pages?'':'disabled'}>다음</button></div>`:''}
  </div>`; }
Object.assign(A,{
  uidDbF(v){ const S=UI.edr; if(!S)return; const D=uidDbSt(S); D.f=['err','warn','info'].includes(v)?v:''; D.page=0; renderSheet(); },
  uidDbPage(v){ const S=UI.edr; if(!S)return; uidDbSt(S).page=Math.max(0,+v||0); renderSheet(); },
  async uidDbDownload(){ const S=UI.edr, g=G; if(!S)return; const D=uidDbSt(S);
    try{ uidSync(); const book=uidCatalog(), codec=await exlLoad(); if(G!==g||UI.edr!==S)return;
      if(!codec){ D.msg=EXL_FALLBACK; D.bad=true; }
      else { exlDownload(codec.write(book),'프런트야구-번호목록-'+G.year+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); D.msg='번호 목록을 내려받았습니다.'; D.bad=false; } }
    catch(e){ console.error(e); D.msg=e.message||'파일을 만들지 못했습니다.'; D.bad=true; }
    renderSheet(); }
});
