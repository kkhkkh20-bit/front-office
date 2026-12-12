/* limits-ui-1212: remove only what the deadline alerts add (G.limAl and mails with a 'dl:' id) before hashing both engines */
module.exports=G=>{ if(!G||typeof G!=='object')return; delete G.limAl; if(Array.isArray(G.mail))G.mail=G.mail.filter(m=>!(m&&typeof m.id==='string'&&m.id.startsWith('dl:'))); };
