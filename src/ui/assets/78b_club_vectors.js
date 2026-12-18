/* Screen art only. A permutation of consecutive IDs keeps expansion slots distinct. */
function clubVectorTeam(t,id){
  return !!t&&(!TEAM_DEF[id]||t.nick!==TEAM_DEF[id].nick||t.disp||t.abbr||t.patchIdentity||t.logo?.c1||t.logo?.c2||t.logo?.code||t.logo?.emb==='글자');
}
const CLUB_KIT_ART=new Map(); /* home/away kits with an uploaded logo: the encoded image is large, so build each once */
function clubUniformPattern(id){ return (Math.imul(Number.isInteger(+id)?+id:shash(id),5)+3)&7; }
function clubVectorArt(t,id,kind,kit){
  const i=kit?.pattern??clubUniformPattern(id);
  const hex=(v,f)=>/^#[a-f0-9]{6}$/i.test(v)?v:f, P=kit?[kit.cap,kit.accent]:tpal(t);
  const p=hex(P[0],'#184564'), dark='#101c30', white='#fffdfa';
  const ink=c=>cLum(c)>.62?dark:white;
  const a=hex(t.logo?.c2||P[1],'#ffc264'), edge=Math.abs(cLum(a)-cLum(p))<.24?ink(p):a;
  const name=Array.from(String(tnick(t)||t.code||'BC').replace(/[\x00-\x1f]/g,'')).slice(0,8).join('').replace(/[\ud800-\udfff]/gu,'�');
  const path=(d,c,attr='')=>`<path d="${d}" fill="${c}" ${attr}/>`;
  const label=(s,x,y,size,width,c,attr='')=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="${size}" textLength="${width}" lengthAdjust="spacingAndGlyphs" ${attr}>${esc(s)}</text>`;
  let body, logo='';
  if(kind==='crest'||kind==='mini'){
    const mini=kind==='mini', shield=[
      'M50 4 89 17V47Q89 78 50 96Q11 78 11 47V17Z',
      'M12 12H88V57L79 75 50 95 21 75 12 57Z',
      'M50 4 91 28 83 73 50 96 17 73 9 28Z',
      'M50 5Q75 5 90 23L86 66Q74 86 50 95Q26 86 14 66L10 23Q25 5 50 5',
      'M8 12 30 17 50 5 70 17 92 12 85 64Q80 83 50 96Q20 83 15 64Z',
      'M50 6A42 44 0 1 1 49.9 6Z',
      'M50 4 90 19 84 61 50 96 16 61 10 19Z',
      'M26 7H74L91 24V58L69 86 50 96 31 86 9 58V24Z'
    ][i];
    const motif=[
      'M50 14 57 31 76 32 61 44 66 63 50 52 34 63 39 44 24 32 43 31Z',
      'M23 20 50 33 77 20 71 32 50 42 29 32ZM30 38 50 48 70 38 64 50 50 60 36 50Z',
      'M51 17H70L55 35H71L35 66 45 44H29Z',
      'M18 55 46 19 56 32 63 24 83 55 60 43 67 43 62 35 54 46 45 32 36 45 46 41 59 56 43 50Z',
      'M23 26 40 36 50 18 60 36 77 26 69 49H31ZM32 53H68L66 59H34Z',
      'M21 53Q32 22 55 23 73 23 78 41Q59 30 52 46 42 62 21 53ZM33 60Q48 61 57 49 64 39 78 47Q67 47 60 57 50 68 33 60Z',
      'M50 16 76 39 50 62 24 39ZM50 27 36 39 50 51 64 39ZM50 34 56 39 50 44 44 39Z',
      'M50 13 56 34 77 40 56 46 50 64 44 46 23 40 44 34ZM50 33 43 40 50 47 57 40Z'
    ][i];
    const mark=t.logo?.code||(t.logo?.emb==='글자'?Array.from(name).slice(0,2).join(''):'');
    body=path(shield,p,`stroke="${white}" stroke-width="6"`)+path(shield,p,`stroke="${dark}" stroke-width="4"`)
      +path(shield,'none',`transform="translate(5 5) scale(.9)" stroke="${edge}" stroke-width="${mini?5:2}"`)
      +`<g transform="translate(50 ${mini?50:35}) scale(${mini?1.06:.72}) translate(-50 -40)">`
      +(mark?label(mark,50,51,32,54,ink(p)):path(motif,edge,'fill-rule="evenodd"'))+'</g>';
    if(!mini){
      const year=/^\d{4}$/.test(t.born)?t.born:'★';
      body+=path('M2 60H98L93 71 98 81 76 77H24L2 81 7 71Z',dark)
        +path('M11 57Q50 51 89 57V76Q50 71 11 76Z',a,`stroke="${dark}" stroke-width="2"`)
        +label(t.logo?.code||name,50,69,14,Math.min(68,16*(t.logo?.code||name).length),ink(a))
        +label(year,50,83,9,year==='★'?10:19,ink(p));
    }
  }else{
    // cafe 12-18: a wordmark takes the chest band (wide box, contain); otherwise the uploaded logo, otherwise the club name.
    const word=typeof id==='number'&&typeof clubWordSrc==='function'?clubWordSrc(id):'';
    logo=word||(typeof id==='number'&&typeof clubLogoSrc==='function'?clubLogoSrc(id):'');
    const away=kind==='away', base=kit?(away?kit.away:kit.home):hex(t.patchIdentity?.[away?'awayColor':'homeColor'],away?p:cLum(p)>.84?dark:'#f7f8fc');
    const trim=Math.abs(cLum(base)-cLum(p))>.26?p:edge, print=ink(base);
    const cut='M39 6Q50 10 61 6L78 12Q82 13 85 18L98 37 82 48 74 38 75 89Q50 97 25 89L26 38 18 48 2 37 15 18Q18 13 22 12Z';
    const sleeves='M38 6 25 43 17 49 1 37 16 12ZM62 6 75 43 83 49 99 37 84 12Z';
    const pins=Array.from({length:15},(_,j)=>`M${j*7+1} 5v90`).join('');
    const lines=path(pins,'none',`stroke="${trim}" stroke-width=".75" opacity=".54"`);
    const panel=path('M20 8Q41 33 30 94H20ZM80 8Q59 33 70 94H80Z',trim);
    const raglan=path(sleeves,trim);
    const style=[lines,raglan,panel,lines+raglan,
      path('M0 5H100V27H0ZM0 29H100V31H0Z',trim),
      path('M0 5H100L50 32ZM0 10 50 36 100 10 50 40Z',trim),
      panel+path('M6 26 24 39 26 35 8 22ZM94 26 76 39 74 35 92 22Z',trim),
      path('M23 5H35L30 94H26ZM77 5H65L70 94H74Z',trim)+lines][i];
    body=`<defs><clipPath id="fit">${path(cut,white)}</clipPath>
      <linearGradient id="fold"><stop stop-opacity=".25"/><stop offset=".16" stop-color="white" stop-opacity=".11"/><stop offset=".26" stop-opacity=".23"/><stop offset=".36" stop-color="white" stop-opacity=".09"/><stop offset=".62" stop-opacity="0"/><stop offset=".73" stop-opacity=".24"/><stop offset=".84" stop-color="white" stop-opacity=".12"/><stop offset="1" stop-opacity=".3"/></linearGradient></defs>`
      +path(cut,base,`stroke="${dark}" stroke-width="1.6"`)+'<g clip-path="url(#fit)">'+style
      +path('M1 35 19 47M81 47 99 35','none',`stroke="${p}" stroke-width="10"`)
      +path('M1 34 20 47M80 47 99 34','none',`stroke="${a}" stroke-width="2.5"`)
      +path('M25 36 37 63 28 53 34 71 26 64ZM75 36 66 62 73 54 68 76 75 66ZM27 87 46 83 32 88ZM73 85 56 80 72 88Z',dark,'opacity=".14"')
      +path('M24 86Q50 93 76 86M49 23V94M52 23V94','none','stroke="#101c30" stroke-opacity=".35" stroke-width=".6"')
      +path(cut,'url(#fold)')+'</g>'
      +path('M38 6Q50 10 62 6Q60 16 50 25Q40 16 38 6',dark,`stroke="${trim}" stroke-width="3"`)
      +path('M39 7Q42 15 50 22Q58 15 61 7','none',`stroke="${ink(trim)}" stroke-width="1.3"`)
      +[31,56,68,80].map(y=>`<circle cx="50.5" cy="${y}" r="1.2" fill="${white}" stroke="#45536a" stroke-width=".5"/>`).join('')
      +(word?'<image href="@LOGO@" x="28" y="31" width="44" height="22" transform="rotate(-7 50 42)" preserveAspectRatio="xMidYMid meet"/>'
        :logo?'<image href="@LOGO@" x="37" y="28" width="26" height="24" preserveAspectRatio="xMidYMid meet"/>' /* uploaded logo in place of the wordmark (cafe 12-13) */
        :label(name,50,48,11,Math.min(42,11*name.length),print,`transform="rotate(-7 50 44)" paint-order="stroke" stroke="${base}" stroke-width="2.5"`))
      +label('12',62,66,14,15,print,`paint-order="stroke" stroke="${base}" stroke-width="2"`)
      +path('M32 80h10v5H32Z',white,'stroke="#495369" stroke-width=".5"')+path('M33 81h3v3h-3ZM37 81h4v1h-4Z',p);
  }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100">${body}</svg>`;
  if(!logo)return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  const key=svg+'|'+clubLogoTok(logo); let u=CLUB_KIT_ART.get(key);
  if(!u){ u='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('@LOGO@',logo)); if(CLUB_KIT_ART.size>24)CLUB_KIT_ART.clear(); CLUB_KIT_ART.set(key,u); }
  return u;
}
