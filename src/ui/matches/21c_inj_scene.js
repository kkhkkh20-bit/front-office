/* 12-12 in-game contact injuries on the broadcast (engine 06i_inj_scene): after the PA row the injury happened on, the trainer scene
   is one caption (it also goes to the running log); the substitution itself shows through the lineup changes the engine recorded. */
function injSceneAt(g,k){ return (g&&g.injS||[]).filter(e=>e.at===k); }
async function cInjScene(g,k){ const L=injSceneAt(g,k); if(!L.length)return; for(const e of L){ cCap(`부상 · ${e.t}`,'bad',{tid:e.tid}); try{ sfx('ooh',.4); }catch(x){} await cSleep(2400); } cCap(''); }
function pbpInjHtml(g,k){ return injSceneAt(g,k).map(e=>`<div class="pbp-inj"><b>부상</b> ${esc(e.t)}</div>`).join(''); }
