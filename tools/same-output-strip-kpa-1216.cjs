/* 12-16 KPA agenda: the agenda list gains two candidates (post, aq); strip it so the rest of the save must match main */
module.exports=G=>{ if(G&&G.kpa){ delete G.kpa.agenda; } };
