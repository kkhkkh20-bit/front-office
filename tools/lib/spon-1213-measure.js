/* Sponsor measurement (sponsor-1213): read-only, no main RNG. Records the user book and, when present, AI sponsor books at each year boundary. */
function measurementSeason(){const rng=H.calls();const book=S=>S?{c:Object.entries(S.c||{}).map(([k,c])=>({slot:k,co:c.co,ind:c.ind,y0:c.y0,until:c.until,amt:c.amt})),hist:(S.hist||[]).map(h=>({slot:h.slot,co:h.co,ind:h.ind,y0:h.y0,until:h.until}))}:null;
 const ai={};if(typeof sponAiBook==='function')for(const t of G.teams)if(t.id!==G.user)ai[t.id]=sponAiBook(t.id,sponSeason()).map(x=>({slot:x.slot,co:x.co,ind:x.ind,s0:x.s0,until:x.until}));
 const r={user:G.user,unemp:!!G.unemp,book:book(G.spon),ai,v2:!!G.sponV2};if(H.calls()!==rng)throw Error('Sponsor observer consumed main RNG');return r;}
