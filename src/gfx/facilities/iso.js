/* Small architectural illustrations for Facilities. Pure SVG, no canvas,
   third-party resources, game reads, randomness or save state. Coordinates are
   local to one picture. Scope paint servers by screen and item so that an
   offscreen mobile card cannot change the colours of another one. */
const ISO_VENUE=(()=>{
  const fixed=n=>Math.round(n*10)/10;
  const level=(n,max)=>Math.min(max,Math.max(0,Math.floor(Number(n)||0)));
  const paint=c=>/^#[\da-f]{6}$/i.test(c)?c:'#457fc6';
  const tint=(col,k)=>{
    const a=parseInt(paint(col).slice(1),16);
    return '#'+[16,8,0].map(p=>Math.round(((a>>p)&255)*(1-Math.abs(k))+255*Math.max(0,k)).toString(16).padStart(2,'0')).join('');
  };
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const P=(d,fill,attrs='')=>`<path d="${d}" fill="${fill}" ${attrs}/>`;
  const line=(d,col='#c5d7e3',w=1,attrs='')=>P(d,'none',`stroke="${col}" stroke-width="${w}" ${attrs}`);
  const rect=(x,y,w,h,fill,r=0,attrs='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${attrs}/>`;
  const oval=(x,y,rx,ry,c,attrs='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${attrs}/>`;
  const group=(at,s,attrs='')=>`<g transform="${at}" ${attrs}>${s}</g>`;
  const tr=(x,y,s,k=1)=>group(`translate(${fixed(x)} ${fixed(y)}) scale(${k})`,s);
  const white='#f2f8fa', ice='#b7d7de', black='#122235',steel='#638197',mint='#74e7cc',wood='#c88d57';
  // The downloadable game embeds its badges. splitWebsite writes the
  // same bytes under a content hash. Do not allow URLs supplied by a save.
  function mark(src){
    if(typeof src!=='string'||src.length>96000)return '';
    if(/^\.\/assets\/images\/[0-9a-f]{12}\.(?:png|webp|jpg|svg)$/.test(src))return src;
    return /^data:image\/(?:(?:png|webp|jpeg|gif|svg\+xml);base64,[\w+/=]+|svg\+xml;(?:charset=utf-8|utf8),[\w%.'!()*~-]+)$/i.test(src)?src:'';
  }
  function crest(src,x,y,size,fallback){
    if(!mark(src))return fallback;
    return `<image href="${src}" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  function canvas(key,o){
    const id='fo-site-'+String(o.scope||'main').replace(/[^a-z0-9_-]/gi,'')+'-'+key.replace(/[^a-z0-9_-]/gi,'')+'-';
    const color=paint(o.col),accent=tint(color,.18),lit=tint(color,.52),dark=tint(color,-.45);
    const defs=[];
    function ramp(name,colors,horiz=false,radial=false){
      const tag=radial?'radialGradient':'linearGradient',axis=radial?'':horiz?'x2="100%" y2="0%"':'x2="0%" y2="100%"';
      defs.push(`<${tag} id="${id+name}" ${axis}>${colors.map((c,i)=>`<stop offset="${fixed(100*i/(colors.length-1))}%" stop-color="${c}"/>`).join('')}</${tag}>`);
      return `url(#${id+name})`;
    }
    const under=ramp('base',['#243e52','#0c1726'],false,true);
    const art=(body,cls,title,attrs='')=>{
      const label=String(title||'').replace(/[<>&"']/g,'');
      const grid=seq(16,i=>`M${-340+i*54} 0l686 240M${i*54} 0l-686 240`);
      return `<svg xmlns="http://www.w3.org/2000/svg" class="isosvg venue-art ${String(cls).replace(/[^a-z0-9 _-]/gi,'')}" viewBox="0 0 430 240" focusable="false" ${label?'role="img" aria-label="'+label+'"':'aria-hidden="true"'} ${attrs}>
      <defs>${defs.join('')}</defs>
      ${rect(0,0,430,240,under)}${line(grid,'#6889ad',.7,'opacity=".14"')}
      <g stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
    };
    return {art,ramp,color,accent,lit,dark};
  }
  // Small construction details are outside the furniture footprints.
  function works(x,y,s){
    const cone=(x,y)=>tr(x,y,oval(1,1,8,3,'#0b1421')+P('M-6 0L-1-17H1L6 0Q0 3-6 0','#f58532')+P('M-4-6L-3-10H3L4-6Z',white));
    return tr(x,y,cone(1,5)+cone(61,-1)+line('M10 0v-24M54-4v-24','#9aabb7',2)+P('M6-25L58-30V-18L6-13Z','#f5b946')+P(seq(4,i=>`M${6+i*13} ${-13-1.25*i}l6-12.5 6-.6-6 12.5z`),'#343748'),s);
  }

  function stadium(o={},cls=''){
    const farm=!!o.farm, tier=level(o.tier,2);
    const value=k=>level(o.lv?.[k]??2,12);
    const seats=value('seat'),vis=value('vis'),turf=value('turf'),prem=value('prem'),fnb=value('fnb');
    const {art,ramp,color,accent,lit,dark}=canvas(farm?'farm':'park',o);
    const bank=ramp('wall',['#a7b7c5','#546579','#233345']);
    const glass=ramp('glass',['#83ccd1','#265b79','#19334a']);
    const lawn=ramp('field',turf===0?['#658e6c','#506954']:[tint('#51ad64',turf*.016),tint('#287456',turf*.019)]);
    const active=k=>o.focus===k;
    const rim=active('seat')?lit:'#aabfce';
    const light=(x,y,h,tilt)=>tr(x,y,line(`M-3 1L-2 ${-h}M3 1L2 ${-h}M-2-5L2 ${-h*.55}L-2 ${-h+4}`,'#869ab0',1.7)+
      group(`translate(0 ${-h}) skewY(${tilt})`,rect(-16,-9,32,18,'#2c485c',2)+
      rect(-14,-7,28,14,'#d9f6ff',1.5)+line('M-10-6v12M-5-6v12M0-6v12M5-6v12M10-6v12M-13 0h26','#86b7cb',1.1)+
      oval(0,0,23,15,'white','opacity=".075"')+oval(0,0,31,21,'#c4eaff','opacity=".05"')));
    const roof=ramp('roof',['#e6edf4','#92adc3','#46657f']);
    const boards=(x,y,w,h)=>tr(x,y,
      line(`M${-w*.29} -6V12M${w*.29} -6V12`,'#5e7288',4)+
      rect(-w/2,-h,w,h,active('vis')?lit:'#8ba4bc',2)+rect(-w/2+2,-h+2,w-4,h-4,'#081a2b',1)+
      rect(-w/2+4,-h+4,w*.3,h-8,dark,1)+
      crest(o.crest,fixed(-w*.35-h*.34),fixed(-h*.82),fixed(h*.69),P(`M${-w*.35} ${-h*.8}l${h*.31} ${h*.31}l${-h*.31} ${h*.31}l${-h*.31} ${-h*.31}z`,accent,'stroke="white" stroke-width="1.3"'))+
      line(`M${-w*.09} ${-h*.77}h${w*.53}M${-w*.09} ${-h*.53}h${w*.44}M${-w*.09} ${-h*.29}h${w*.44}`,ice,2,'stroke-linecap="butt" stroke-dasharray="3 3"')+
      oval(w*.4,-h*.52,2,2,mint)+oval(w*.4,-h*.28,2,2,'#ffc371'));
    const cx=215,cy=133;
    const radius=farm?167:183+tier*5;
    // A concrete ring, a shallow seating bowl, field, then the near facade.
    const height=farm?13:24+tier*4+seats*.55,top=cy-height;
    const outer=radius, back=farm?56:66;
    const ring=(rx,ry,y,a=180,b=360)=>{
      const pt=t=>`${fixed(cx+rx*Math.cos(t*Math.PI/180))} ${fixed(y+ry*Math.sin(t*Math.PI/180))}`;
      return `M${pt(a)}A${rx} ${ry} 0 0 1 ${pt(b)}`;
    };
    const row=(offset,y,fg,w,a=180,b=360,dash='')=>line(ring(outer-offset,back-offset*.42,y,a,b),fg,w,dash);
    const shell=`M${cx-outer} ${top}v${height+14}a${outer} ${back} 0 0 0 ${outer*2} 0v${-height-14}z`;
    let pic=oval(215,143,210,89,'#091522','opacity=".85"')+oval(215,140,205,86,'#32485a')+oval(215,139,201,83,'#1c3041');
    pic+=P(shell,bank)+oval(cx,top,outer,back,'#4a637c')+row(0,top,rim,5);
    const chair=active('seat')?lit:accent;
    const count=farm?3+level(seats/1.5,4):6+tier+level(seats/4,3);
    for(let i=0;i<count;i++){
      const t=i/(count-1);
      pic+=row(4+36*t,top+height*t,i%3===0?'#1b374a':i%2?chair:dark,5);
      pic+=row(4+36*t,top+height*t-1,i%3===0?ice:i%2?lit:chair,1.6,180,360,'stroke-linecap="butt" stroke-dasharray="1.2 3"');
    }
    const stair=n=>seq(n+1,i=>{
      const a=i*Math.PI/n,x=Math.cos(a),y=Math.sin(a);
      return `M${fixed(cx-(outer-2)*x)} ${fixed(top-(back-1)*y)}L${fixed(cx-(outer-40)*x)} ${fixed(cy-(back-17)*y)}`;
    });
    pic+=line(stair(farm?10:18),'#ced8db',2.8,'opacity=".82"');
    if(!farm&&seats>=3)pic+=row(17,top+height*.36,'#233e54',3)+row(17,top+height*.36,ice,1.1,180,360,'stroke-linecap="butt" stroke-dasharray="8 3"');
    pic+=row(38,cy-1,'#142c42',6)+row(38,cy-3,'#8dabb2',1);
    // Left and right foul lines converge at home. The dirt cut-out, the bag
    // positions, warning track and infield all share this projection.
    pic+=oval(cx,cy+4,outer-39,back-16,'#b77550')+oval(cx,cy+4,outer-44,back-20,lawn);
    pic+=P('M215 165L105 107Q215 67 325 107Z',tint('#419f65',turf*.01));
    pic+=P('M215 165L113 111Q122 106 131 105ZM215 165L148 100Q156 97 168 95ZM215 165L184 93Q196 91 208 91ZM215 165L222 91Q234 91 246 93ZM215 165L262 95Q274 97 282 100ZM215 165L299 105Q308 106 317 111Z','#a3de93',`opacity="${.19+turf*.045}"`);
    pic+=P('M215 165L158 135Q172 102 215 102Q258 102 272 135Z','#bf7c4e')+
      P('M215 161L172 138L215 115L258 138Z','#6cb26d')+
      line('M98 103L215 165L332 103M164 138L215 111L266 138',white,1.7)+
      line('M98 103V77M332 103V77','#f5cf64',2)+
      oval(cx,138,9,4.6,'#d79967')+oval(cx,165,8,4,'#d79967')+
      line('M212 138h6',white,1.5)+
      P('M163 135l6 3-6 3-6-3zM215 108l6 3-6 3-6-3zM267 135l6 3-6 3-6-3zM212 164h6v2l-3 1-3-1z',white);
    if(active('turf'))pic+=line('M111 102Q215 62 319 102M199 167L114 122M231 167L316 122',mint,2);
    // Roof and spectator amenities differ between the current and planned views.
    if(o.dome){
      pic+=P('M25 112C24-24 406-24 405 112L384 104C326 42 104 42 46 104Z',roof)+
        line('M26 113C27-22 403-22 404 113M36 105C94 23 336 23 394 105M49 91C106 8 324 8 381 91M112 65l26-45M163 54l19-42M215 48V10M267 54l-19-42M318 65l-26-45',white,1.6);
    }else{
      if(!farm||vis>1)pic+=light(70,75,44,-9)+light(360,75,44,9);
      if(!farm&&(tier||seats>3))pic+=light(130,57,35,-7)+light(300,57,35,7);
      if(!farm&&prem>=2)pic+=row(0,top-4,'#dce7eb',8,187,218)+row(0,top-4,'#dce7eb',8,322,353);
    }
    if(!farm||vis>2)pic+=boards(215,o.dome?66:56,68+vis*3.5,26+vis);
    pic+=row(40,cy+5,'#274261',6,0,180)+row(30,cy+1,dark,7,0,180)+row(26,cy+1,chair,4,0,180,'stroke-linecap="butt" stroke-dasharray="5 3"');
    pic+=row(15,cy-1,'#1b344b',14,0,180)+row(15,cy-2,active('prem')?lit:'#6ba4ae',7,0,180,'stroke-linecap="butt" stroke-dasharray="16 4"');
    pic+=line(seq(17,i=>{const a=i*Math.PI/16;
      return `M${fixed(cx+(outer-31)*Math.cos(a))} ${fixed(cy+3+(back-12)*Math.sin(a))}l${fixed(27*Math.cos(a))} ${fixed(10*Math.sin(a)-7)}`;
    }),'#afc5d1',2);
    const fascia=ring(outer,back,cy-5,0,180)+`v19a${outer} ${back} 0 0 0 ${outer*2} 0Z`;
    pic+=P(fascia,bank)+row(0,cy-5,active('prem')?lit:ice,4,0,180)+row(0,cy,glass,5,0,180)+
      row(0,cy+8,'#14293e',7,0,180,'stroke-linecap="butt" stroke-dasharray="8 7"')+row(0,cy+13,color,3,0,180);
    const stand=(x,y,mirror)=>group(`translate(${x} ${y}) scale(${mirror*(.79+fnb*.034)} ${.8+fnb*.028}) skewY(16)`,
      rect(-26,-13,52,21,'#365168')+rect(-24,-10,48,16,'#111f34')+
      rect(-22,-7,44,10,active('fnb')?'#ffdc94':'#d8af78')+line('M-19-2h38','#3b5165',11,'stroke-linecap="butt" stroke-dasharray="2 10"')+
      P('M-26-15h52l6 6h-64z',white)+line('M-28-12h56',active('fnb')?'#f0953a':accent,6,'stroke-linecap="butt" stroke-dasharray="7 7"'));
    if(!farm&&fnb>0)pic+=stand(115,199,1)+stand(315,199,-1);
    if(!farm){
      // Glass rotunda with the home club's coloured fascia.
      const w=28+prem*1.5;
      pic+=tr(215,208,rect(-w,-20,w*2,28,black,3)+rect(3-w,-15,w*2-6,20,glass,2)+
        line(`M${5-w}-5h${2*w-10}`,steel,19,'stroke-linecap="butt" stroke-dasharray="2 9"')+
        rect(-w-4,-22,w*2+8,9,active('prem')?lit:accent,2)+line(`M${-w-1}-22h${2*w+2}`,white,2));
    }
    if(!o.dome&&(!farm||seats>=3))pic+=light(35,157,76,-7)+light(395,157,76,7);
    if(active('fnb')||fnb>=3)pic+=tr(75,195,rect(-5,-5,14,6,'#8d3b29',1)+rect(-7,-9,18,4,'#f9a449',1)+oval(-3,1,2,2,black)+oval(7,1,2,2,black));
    if(o.proj?.stage==='build'||o.build?.length||o.work)pic+=works(36,191,.9);
    return art(pic,cls,farm?'2군 구장':o.dome?'돔구장 단면':'홈구장 전경');
  }

  // Three-quarter view. The side and the front share a wheelbase and
  // perspective, while the length, glazing, roof and livery depend on class.
  function bus(lv,options={}){
    const l=level(lv,2),{art,ramp,color,accent,lit,dark}=canvas('coach'+l,options);
    const side=ramp('panels',l===2?['#5d7387','#203446','#15202f','#3c5068']:['#fafbf8','#c6d7df','#99b3c7','#44708b']);
    const windshield=ramp('wind',['#5a879d','#1b364a','#112331','#254052']);
    const privacy=ramp('privacy',['#39667e','#142736',l===2?'#081624':'#132d3c']);
    const rim=ramp('hub',['#f4fbff','#758da0','#3a4b5b','#dce5ed']);
    const shell=ramp('roof',['#e2f1f5','#8cabbf'],true);
    const road=ramp('road',['#24405a','#182c3f','#14273a']);
    const edge=l===2?'#ebc676':white, length=244+l*25, rear=length-48, height=101+l*6;
    const wheel=(x,y,r)=>tr(x,y,oval(4,0,r-1,r,'#06101b')+oval(0,0,r,r,'#0c1620')+
      oval(.5,.3,r-2,r-2,'#15202b','stroke="#3b4c5a" stroke-width="1"')+
      oval(0,0,r*.65,r*.65,rim)+oval(0,0,r*.5,r*.5,'#445c70')+
      seq(8,i=>{const a=i*Math.PI/4;return oval(fixed(Math.sin(a)*r*.39),fixed(Math.cos(a)*r*.39),1.55,1.55,'#0e1d2c');})+
      oval(0,0,r*.25,r*.25,rim)+oval(0,0,2.1,2.1,'#91a9b7'));
    const windows=7-l;
    const w=(length-61)/windows;
    const flank=
      P(`M0 0Q2-5 9-6H${length-8}Q${length}-6 ${length} 1V${height-5}L${length-6} ${height}H0Z`,side)+
      rect(3,-2,length-7,55,'#091926',5)+
      rect(6,1,23,50,windshield,3)+
      rect(32,1,19,50,windshield,2)+
      seq(windows,i=>tr(fixed(55+w*i),1,
        rect(0,0,fixed(w-2),50,privacy,1.5)+
        (l<2?P(`M1 5H${fixed(w*.36)}L3 32L8 49H1ZM${fixed(w*.68)} 5h${fixed(w*.24)}v44h-5l3-16Z`,l?'#698195':'#8199a8','opacity=".38"'):'')+
        line(`M2 2h${fixed(w-6)}`,'#8abed2',1.2)+
        P(`M4 45l1-11 4-4h6q6 0 6 7v8zM${fixed(w*.58)} 46v-7q0-6 4-6h4q3 0 3 6v7z`,'#597e92','opacity=".4"')+
        rect(3,45,fixed(w-8),3,'#0d1a26')+
        (l===0?line(`M0 15h${fixed(w-3)}`,'#0b2031',2):'')))+
      P('M99 2h25L95 50H70zM131 2h7l-29 48h-7zM187 2h54l-30 48h-54z','#d8f4ff','opacity=".12"')+
      P(`M0 ${height-24}C95 ${height-9} 164 61 ${length} 52V${height-4}H0Z`,color)+
      P(`M0 ${height-18}Q150 ${height+6} ${length} 60V${height-5}H0Z`,dark)+
      P(`M102 ${height-20}Q178 59 ${length} 55L${length} 59Q172 68 102 ${height-20}Z`,edge)+
      line(`M3 ${height-6}H${length-4}`,steel,3)+
      line(`M0 54H${length-2}M16 ${height-13}H${length-10}`,l?edge:lit,1.5)+
      // Storage doors, narrow front entry, side clearance lights and grilles.
      seq(3,i=>tr(89+i*(rear-118)/3,77,
        rect(0,0,fixed((rear-118)/3-2),height-86,'none',2,'stroke="#091627" stroke-width=".9" opacity=".7"')+
        rect(7,2,7,2,'#ced9dd',1)))+
      rect(8,55,35,height-62,black,2)+rect(10,57,14,height-67,windshield,2)+rect(26,57,15,height-67,windshield,2)+
      line(`M26 4V${height-8}M8 48V${height-8}M43 47V${height-8}`,'#0c1724',2)+
      seq(4,i=>line(`M${length-24} ${height-31+4*i}h18`,black,2))+
      seq(4,i=>rect(4+i*(length-12)/3,height-12,4,2,'#ffc66e',1))+
      rect(length-6,66,4,19,'#fa6a4f',1.5)+
      line(`M9-4H${length-6}`,l===2?edge:accent,3)+
      // Club pennant on the high apron.
      tr(64,66,crest(options.crest,-11,-11,22,P('M-9-7H9L8 3L0 10L-8 3Z',dark,`stroke="${edge}" stroke-width="1"`)+
        P('M-6-4H6L4 0H0L-2 5H-6Z',edge)))+
      seq(3,i=>line(`M81 ${61+i*4}h${(3-i)*10+9}`,l===2?lit:color,2))+
      wheel(67,height-5,21)+wheel(rear,height-5,21)+(l===2?wheel(rear-40,height-5,18):'');
    const head=P(`M0 4Q1-4 10-5H74Q82-4 82 2V${height}H6Q0 ${height-1} 0 ${height-8}Z`,side)+
      P('M3 2Q3-3 9-3H78V61Q39 70 2 61Z','#0c1723')+
      P('M6 7Q5 3 12 3H74V55Q48 62 6 56Z',windshield)+
      P('M7 6H34L8 49ZM39 5H51L25 50H16Z',ice,'opacity=".14"')+
      rect(18,4,43,7,'#0d1c2d',2)+line('M24 7H55','#ffe6a0',2,'stroke-dasharray="1 2"')+
      line('M11 55L32 39M38 55L60 37M24 48L16 52M54 44L43 53','#0b1a27',1.9)+
      P(`M0 ${height-18}L30 ${height-10}H53L82 ${height-18}V${height}H3Z`,dark)+
      P(`M3 65L31 71H51L79 65L61 ${height-17}H23Z`,color)+
      P('M4 67L22 77H5ZM78 67L60 77H77Z',white,`stroke="${ice}" stroke-width="2"`)+
      P('M37 70H45L44 75L41 78L38 75Z',edge)+
      rect(12,height-14,57,10,black,2)+rect(30,height-12,22,6,'#e2bc60',1)+
      line(`M7 ${height-17}h11M64 ${height-17}h11`,white,2.7)+
      line('M7 8l-14 1v11M75 8l15 2v9',ice,3)+rect(-10,18,7,16,'#13212b',3)+rect(86,16,7,17,'#13212b',3);
    const x=139-(length-244)/2,y=88+(height<109?4:0);
    const axle=group(`matrix(1 -.132 0 1 ${x-70} ${y-26})`,wheel(59,height-5,21)+wheel(rear,height-5,21));
    const body=axle+group(`matrix(1 -.132 0 1 ${x} ${y})`,flank)+
      group(`matrix(.98 .34 0 1 ${x-80.36} ${y-27.88})`,head)+
      group(`matrix(1 -.132 -.98 -.34 ${x} ${y-6})`,
        rect(4,0,length-10,77,shell,6)+
        line(`M10 7h${length-23}M10 71h${length-22}`,white,1.6)+
        rect(28,13,54,51,'#83a0b2',5)+rect(28,18,54,46,'#eff6f9',4)+
        rect(107,8,85,61,'#5b7785',5)+rect(107,14,85,55,'#dbe6eb',4)+
        line('M114 43h71','#557082',35,'stroke-dasharray="2 4" stroke-linecap="butt"')+
        (l?rect(length-41,22,18,31,'#618394',2):''));
    const ground=P('M0 144L430 85V195L0 240Z',road)+
      line('M0 150L430 92M0 235L430 182','#7593a8',2,'stroke-dasharray="38 29" opacity=".65"')+
      tr(x,y+height,oval(fixed(length*.4),-10,level(length*.61,183),20,'#080f1b','opacity=".46" transform="rotate(-7 100 0)"')+
        oval(66,7,29,5,'#070e16','transform="rotate(-7 66 7)"')+
        oval(rear,fixed(16-rear*.132),l===2?46:29,4,'#070e16')+
        P(`M-90-16L${length-82} ${-length*.132-18}l90 28L5 23Z`,'#020d18','opacity=".8"'));
    return art(ground+body,'venue-bus',['일반 버스','우등 버스','리무진 버스'][l]);
  }

  // Axonometric cutaways. u runs towards the right, v towards the left.
  // A top, two wall transforms and an upright at (u,v) are enough to reuse
  // the same equipment at several scales without mirrored player labels.
  function room(kind,value,o={}){
    const lvl=level(value,6),upgrade=lvl>=2,pro=lvl>=3;
    if(kind==='fut')return stadium({...o,farm:true,lv:{turf:lvl,seat:lvl,vis:lvl,prem:0,fnb:0}});
    const {art,ramp,color,accent,lit,dark}=canvas('room-'+kind,o);
    const X=196,Y=80,S=.36,W=215,D=176,H=65;
    const xy=(u,v,h)=>[fixed(X+u-v),fixed(Y+(u+v)*S-h)];
    const pt=(...p)=>xy(...p).join(' ');
    const at=(u,v,h,s,k=1)=>tr(...xy(u,v,h),s,k);
    const plane=(u,v,h,skew,s)=>group(`matrix(${skew} ${S} 0 1 ${pt(u,v,h)})`,s);
    const top=(u,v,h,s)=>group(`matrix(1 ${S} -1 ${S} ${pt(u,v,h)})`,s);
    const edge=(a,b,c,w=1,attrs='')=>line(`M${pt(...a)}L${pt(...b)}`,c,w,attrs);
    const post=(u,v,h,c=ice,w=2,z=0)=>edge([u,v,z],[u,v,z+h],c,w);
    const box=(u,v,w,d,h,c,z=0)=>{
      const a=pt(u,v+d,z),b=pt(u+w,v+d,z),r=pt(u+w,v,z),t=pt(u+w,v+d,z+h);
      const l=pt(u,v+d,z+h),back=pt(u,v,z+h),right=pt(u+w,v,z+h);
      return P(`M${a}L${b}L${t}L${l}Z`,tint(c,-.12))+P(`M${t}L${b}L${r}L${right}Z`,tint(c,-.37))+
        P(`M${l}L${back}L${right}L${t}Z`,c);
    };
    const metal='#92aabb',rubber='#1e3443',timber='#d8a26c',coal='#253e52';
    const day=ramp('glass',pro?['#a6def3','#315676']:['#6e9bb4','#2b4769']);
    const wall=ramp('panels',['#516a81','#253b52','#1d2c3d']);
    const face=ramp('face',['#334f68','#1a3046']);
    const wallLine=(length,ht,c,gap)=>line(seq(Math.floor(length/gap),i=>`M${5+i*gap} 0v${-ht}`),c,1,'opacity=".33"');
    const windows=(n,w)=>seq(n,i=>tr(i*(w+4),0,rect(0,-20,w,20,black,1)+
      rect(2,-18,w-4,15,day)+P(`M2-18h${w*.5}L2-3Z`,white,'opacity=".32"')+
      line(`M${w/2}-18v15M2-10h${w-4}`,'#315173',1.2)));
    const hall=(dir,len)=>rect(0,-H,len,H,dir===1?wall:face)+
      wallLine(len,H,'#97abb6',22)+rect(0,-H,len,3,'#a3bdcf')+rect(0,-H+5,len,5,'#14324a')+
      rect(0,-23,len,5,color)+rect(0,-18,len,1.6,lit)+
      rect(0,-4,len,4,black)+
      (dir===-1?tr(9,-29,windows(6,22)):tr(8,-29,windows(upgrade?7:5,24)))+
      seq(3,i=>tr(11+i*(len-15)/3,-H+9,
        rect(-2,-2,(len-30)/4+4,5,'#89deff',2,'opacity=".3"')+rect(0,-1,(len-30)/4,2.6,'#ecffff',1)));
    const floor=(c,grid)=>top(1,1,0,rect(0,0,W-2,D-2,c)+(grid?
      line(seq(10,i=>`M${i*22} 0v173`)+seq(8,i=>`M0 ${i*22}h213`),'#a0c5d0',.8,'opacity=".26"'):''));
    const base=oval(215,152,203,61,'#091524','opacity=".55"')+
      box(-3,-3,W+5,D+5,9,'#334f65',-10)+box(-3,-3,W+5,D+5,2,'#99abb6',-2)+
      plane(0,0,0,-1,hall(-1,D))+plane(0,0,0,1,hall(1,W))+
      edge([0,0,H],[W,0,H],ice,2)+edge([0,0,H],[0,D,H],ice,2)+
      post(0,D,H,metal,3)+post(W,0,H,metal,3)+post(0,0,H,'#9ab7c9',2);
    const plate=(u,v,w,d,c)=>top(u,v,.8,rect(0,0,w,d,c,2));
    const shade=(u,v,w,d)=>top(u,v,.1,rect(0,0,w,d,'#071627',4,'opacity=".38"'));
    const screen=(w,h,chart=true)=>rect(-2,-h-2,w+4,h+4,black,2)+
      rect(0,-h,w,h,'#153145',2)+rect(3,3-h,w-6,2,'#5c8196')+
      (chart?seq(7,i=>rect(4+i*(w-6)/7,-4-h*[.2,.35,.18,.45,.31,.25,.55][i],(w-16)/7,h*[.2,.35,.18,.45,.31,.25,.55][i],i%3?'#428eb1':mint))+
        group(`scale(${w/60} ${h/30})`,line('M3-14l9-3 8 5 12-12 8 6 8-5 8 2','#edbf67',1.3)):
      group(`scale(${w/54} ${h/32})`,P('M27-3L5-19Q27-35 49-19Z','#3a9b82')+line('M27-3l-11-8 11-8 11 8z',white,1)+
        oval(27,-11,1.5,1.5,white)+P('M4-23h9v-3H4Z',lit)));
    const desk=(u,v,w,d,h,col,monitor)=>{
      const legs=seq(2,i=>box(u+2+i*(w-7),v+2,3,d-4,h,metal));
      return shade(u+1,v+2,w+3,d+2)+legs+box(u,v,w,d,3,col,h)+
        (monitor?post(u+w*.5,v+5,8,steel,3,h+3)+plane(u+w*.16,v+6,h+10,1,screen(w*.68,17))+
        top(u+w*.26,v+d*.54,h+4,rect(0,0,w*.5,6,rubber,1)+line(`M2 3h${w*.5-4}`,ice,1,'stroke-dasharray="1 2"')):'');
    };
    const chair=(u,v,c)=>shade(u-1,v,14,14)+post(u+5,v+5,10,metal,3)+box(u,v,12,12,3,c,8)+box(u,v+10,12,2,12,c,10);
    const rack=(u,v,n,k)=>seq(n,i=>{
      const a=u+i*23,c=i%3?coal:dark;
      return box(a,v,22,14,46,c)+plane(a+1,v+14,0,1,rect(0,-43,20,41,'#162838')+
        rect(0,-43,20,5,c)+line('M7-40h6',white,1.5)+line('M0-10h19M0-34h19',metal,1.2)+
        (k?P('M6-32l-6 4 2 5 3-2v12h10v-12l3 2 2-5-6-4q-4 5-8 0Z',i%3===1?white:accent)+
          line('M8-26h4M8-24h4',i%3===1?dark:white,1.4):rect(4,-28,11,14,'#364b5c',1))+
        rect(2,-8,6,4,ice)+rect(10,-8,7,4,timber));
    });
    const camera=(u,v,z=31)=>at(u,v,0,
      line(`M-10 2L0 ${-z}L9 4M0 ${-z}V-2`,metal,1.8)+rect(-7,-z-3,12,7,black,1)+
      rect(4,-z-2,5,5,'#4da9b2',1)+oval(-4,-z,1,1,'#fc925b'));
    const mesh=(w,h)=>{
      const bars=seq(Math.floor(w/6),i=>`M${6*i} 0v${-h}`)+seq(Math.floor(h/5),i=>`M0 ${-i*5}h${w}`);
      return rect(0,-h,w,h,'#122a39',0,'opacity=".28"')+line(bars,'#c1dfde',.65,'opacity=".38"')+
        line(`M0 0v${-h}h${w}v${h}`,'#bacece',2);
    };
    const tree=(u,v)=>box(u-4,v-4,8,8,8,'#deb289')+at(u,v,7,
      line('M0 0v-16','#728b66',2)+oval(1,-15,4,9,'#4aaf8e')+
      P('M0-5Q-15-18-10-18Q-3-15 0-5ZM0-4Q2-14 11-14Q11-8 0-4Z','#82cd95'));
    const cones=(u,v,n)=>seq(n,i=>at(u+i*12,v,0,oval(0,0,4,2,'#182b39')+P('M-3 0L0-9L3 0Z','#ff9c58')+line('M-1-4h2',white,1)));
    const rail=(u,v,w,d,h)=>edge([u,v,h],[u+w,v+d,h],metal,2);
    const levelTrim=seq(lvl,i=>edge([W-16-i*9,D+2,-5],[W-10-i*9,D+2,-5],i%2?lit:white,2));
    let s='';

    const bed=(u,v,w,d,c,pillow)=>{
      const base=shade(u,v,w+6,d+6)+box(u,v,w,d,7,metal)+box(u-1,v-1,w+2,d+2,6,white,7);
      return base+box(u-1,v+11,w+2,d-9,3,c,13)+box(u+3,v+1,w-6,9,3,pillow,13)+
        top(u+1,v+d-6,16,rect(0,0,w-1,3,tint(c,.36)));
    };
    const treadmill=(u,v)=>shade(u,v,26,57)+box(u,v,23,52,4,rubber)+plate(u+3,v+4,17,40,black)+
      post(u,v+4,25,ice,2,4)+post(u+23,v+4,25,ice,2,4)+
      top(u+3,v+2,5,rect(0,0,17,48,'#203448')+line('M1 36h15M1 40h15','#b5ced7',1))+
      plane(u-1,v+4,21,1,screen(25,11))+
      rail(u+23,v+4,0,18,20)+rail(u,v+4,0,18,20);
    const bar=(u,v,z,sz)=>plane(u,v,z,1,
      line('M-5 0H61',ice,2.5)+
      [0,49].map(x=>seq(3,i=>oval(x+i*3,0,3.2,sz,i===2?'#10212f':i===0?accent:'#304c65','stroke="#122234" stroke-width=".9"'))+
        oval(x+7,0,1.8,3.2,ice)).join(''));
    const gym=(u,v)=>{
      let g=shade(u-3,v-3,70,49)+box(u,v,60,39,2,'#152a37')+
        top(u+20,v,2,rect(0,0,20,39,timber))+
        post(u+9,v+4,46,metal,3)+post(u+51,v+4,46,metal,3)+
        rail(u+9,v+4,42,0,46)+
        seq(2,i=>rail(u+9+42*i,v+4,0,18,46))+
        post(u+9,v+22,46,ice,3)+post(u+51,v+22,46,ice,3)+
        rail(u+9,v+22,42,0,46)+bar(u+2,v+21,32,10);
      g+=post(u+30,v+16,7,metal,4)+post(u+30,v+38,7,metal,4)+box(u+24,v+13,13,27,3,accent,7);
      return g;
    };
    const track=(v,w,c)=>{
      const marks='M2 2H181V'+(w-2)+'H2ZM17 2V'+(w-2)+'M28 2V'+(w-2);
      return top(16,v,1,rect(0,0,183,w,c)+line(marks,white,1,'opacity=".7"')+
        line(`M28 ${w/2}H143`,white,1.2,'stroke-dasharray="6 7"')+
        tr(152,w/2,rect(-6,-14,13,10,'none',0,'stroke="#d9efe0" stroke-width="1.5"')+
        rect(-6,4,13,10,'none',0,'stroke="#d9efe0" stroke-width="1.5"')+
        P('M-3-2h4l3 2-3 2h-4Z',white)));
    };
    const mound=(u,v)=>top(u,v,2,oval(0,0,18,14,'#b16d45')+oval(0,0,14,12,'#db9a66')+rect(-1,-5,2,10,white));
    const net=(u,v,w,h)=>plane(u,v,1,-1,mesh(w,h))+edge([u,v,1],[u+12,v,1],white,2)+edge([u,v+w,1],[u+12,v+w,1],white,2);
    const balls=(u,v)=>box(u,v,12,13,9,metal)+top(u+1,v+2,10,
      seq(9,i=>oval(i%3*4,Math.floor(i/3)*4,1.9,1.9,white,'stroke="#c5d6d7" stroke-width=".5"')));
    const bucket=(u,v)=>balls(u,v)+edge([u+2,v+3,8],[u-4,v+8,30],timber,2)+edge([u+4,v+3,8],[u+4,v+8,27],white,2);
    const cage=(u,v,w,d,h)=>net(u,v,d,h)+plane(u,v,1,1,mesh(w,h))+
      post(u+w,v+d,h,ice,1.7)+edge([u,v+d,h],[u+w,v+d,h],metal,1.8)+
      edge([u+w,v,h],[u+w,v+d,h],metal,1.8)+
      top(u,v,h,line(seq(6,i=>`M${(i+1)*w/7} 0v${d}`),ice,.7,'opacity=".55"'));
    const thrower=(u,v)=>at(u,v,0,line('M-9 1L0-21L9 1M0-21V6',ice,2.1)+
      oval(0,-20,6,6,steel)+oval(6,-17,5,5,black)+
      oval(6,-17,2,2,accent)+rect(-3,-32,8,8,ice,1)+P('M-4-32h10l3-6H-7Z',steel));
    const laundry=()=>rack(6,6,4,true)+rack(110,6,4,true);
    const split=()=>edge([96,7,50],[96,81,50],ice,2)+plane(96,7,0,-1,rect(0,-49,74,49,'#2e4859')+tr(7,-18,windows(2,26)));
    const carpet=(u,v,w,d)=>top(u,v,.6,rect(0,0,w,d,dark,3)+
      rect(3,3,w-6,d-6,'none',2,`stroke="${lit}" stroke-width="1.5"`));
    const tables=(u,v)=>{
      let p='';
      for(let i=0;i<3;i++)p+=chair(u+7+i*24,v-16,steel);
      p+=desk(u,v,78,27,13,timber,false);
      p+=top(u+7,v+9,17,seq(3,i=>rect(i*24,0,15,10,ice,1)+oval(i*24+19,5,2.5,2.5,white)));
      for(let i=0;i<3;i++)p+=chair(u+7+i*24,v+29,i===1?accent:steel);
      return p;
    };
    const water=(u,v)=>shade(u,v,73,63)+box(u,v,69,61,9,'#bbd9e6')+
      top(u+4,v+4,10,rect(0,0,61,53,'#3798b6',3)+line(seq(5,i=>`M3 ${i*10+6}q8 -4 14 0 t14 0t14 0t14 0`),'#95e8ed',1.6))+
      seq(2,i=>post(u+48+i*9,v+50,11,white,2,9)+post(u+48+i*9,v+60,11,white,2,9)+rail(u+48+i*9,v+50,0,10,20));
    const logo=plane(88,1,24,1,rect(0,-34,45,34,dark,2)+crest(o.crest,7,-32,30,P('M10-30H35V-16Q33-8 22-3Q12-7 10-16Z',accent,'stroke="#effaff" stroke-width="1.8"')+
      P('M14-26H31L28-21H23V-18H27L24-14H22L20-10H17L18-21H14Z',white)));
    const scorewall=(u,v)=>plane(u,v,20,1,screen(70,35));
    const equipment=(u,v,w)=>box(u,v,w,17,15,'#7389a2')+plane(u+2,v+17,2,1,
      seq(Math.floor((w-1)/13),i=>rect(i*13,-10,11,10,'#334e63')+rect(i*13+3,-9,5,1,ice)));
    const office=(meeting=false)=>{
      let g=floor('#435462',true)+carpet(26,36,164,118)+scorewall(26,1)+
        plane(115,1,14,1,screen(72,43,false))+plane(1,21,15,-1,screen(57,37,!meeting))+
        equipment(17,7,75)+equipment(121,7,68);
      if(!meeting)g+=desk(30,53,52,25,18,metal,true)+desk(102,53,52,25,18,metal,upgrade)+
        chair(49,80,coal)+chair(119,80,coal)+desk(90,109,58,23,18,metal,true)+chair(111,137,accent);
      else g+=tables(55,74)+rack(155,30,2,false)+desk(135,113,48,21,16,timber,true)+chair(142,135,coal);
      g+=tree(27,139)+tree(192,79);
      if(upgrade)g+=camera(46,128,34);
      if(pro)g+=equipment(167,113,37)+at(184,120,18,oval(0,-7,8,8,'#5dbabb')+line('M-6-9h12M-6-5h12M0-14V0',ice,1));
      return g;
    };

    // A room's silhouette indicates its purpose even with the meter hidden.
    // Colour, wall fixtures, extra lanes and equipment reflect the current tier.
    if(kind==='indoor'){
      s=floor('#26584b',false)+track(16,58,'#349766')+track(85,59,'#27785e')+
        (upgrade?scorewall(30,0):logo)+cage(12,13,178,62,46)+
        thrower(42,40)+balls(51,50)+bucket(190,48)+
        (upgrade?cage(12,83,178,62,45):net(15,86,56,40))+
        (pro?thrower(45,106)+camera(167,119):cones(30,126,4))+
        top(161,112,3,rect(0,0,6,9,rubber,1))+post(165,116,16,ice,2)+at(165,116,16,oval(0,0,2.5,2.5,white))+
        bucket(186,138)+desk(84,150,52,11,10,timber,false);
    }else if(kind==='pen'){
      s=floor('#224e43',false)+track(18,59,'#408e69')+track(91,58,'#397960')+
        net(12,17,59,38)+net(12,90,59,38)+mound(60,49)+mound(60,119)+
        plate(179,32,13,29,'#cf8e57')+plate(179,105,13,29,'#cf8e57')+
        plane(197,20,1,-1,mesh(129,44))+
        (upgrade?scorewall(126,1):logo)+camera(89,32)+balls(76,76)+
        (pro?camera(90,108)+desk(135,151,41,14,11,metal,true):desk(111,151,61,11,10,timber,false))+balls(74,143);
    }else if(kind==='weight'){
      s=floor('#344857',true)+logo+gym(25,14)+gym(109,14)+
        treadmill(15,75)+treadmill(47,75)+
        (upgrade?treadmill(78,75)+scorewall(127,1):plate(79,73,21,47,'#183044'))+
        plate(111,73,72,58,'#182735')+plate(135,76,22,52,timber)+
        bar(118,102,11,12)+desk(102,142,67,12,9,accent,false)+
        seq(pro?5:3,i=>at(42+i*14,147,3,oval(0,0,5,5,i%2?'#e6b658':accent)+oval(0,-5,3,4,'none','stroke="#9aafbd" stroke-width="2"')))+
        (pro?equipment(169,152,38):cones(179,145,2));
    }else if(kind==='rehab'){
      s=floor('#8babb2',true)+equipment(9,6,80)+
        plane(138,1,20,1,rect(0,-36,36,36,'#278776',2)+P('M13-30h10v7h7v10h-7v7H13v-7H6v-10h7Z',white))+
        bed(21,36,28,63,'#42a49c',white)+bed(62,36,28,63,'#52b7aa',white)+
        (upgrade?water(116,31):bed(119,36,34,63,'#6bc2c7',ice)+tree(184,62))+
        equipment(33,133,46)+tree(90,136)+
        (pro?treadmill(139,109)+treadmill(169,109):desk(132,125,49,22,15,white,upgrade)+chair(144,150,coal));
    }else if(kind==='lab'){
      s=floor('#273e51',true)+scorewall(32,1)+plane(119,1,17,1,screen(65,38,false))+
        track(39,64,'#338a6a')+mound(65,73)+net(198,40,69,49)+camera(110,31,34)+
        (upgrade?camera(60,112)+camera(173,112):balls(160,117))+
        line(`M${pt(62,73,37)}Q${pt(137,73,46)} ${pt(185,73,22)}`,mint,1.8,'stroke-dasharray="4 3"')+
        at(182,73,22,oval(0,0,3,3,white))+
        desk(101,115,49,20,16,metal,true)+chair(117,139,steel)+
        (pro?desk(153,115,49,20,16,metal,true)+chair(167,139,steel):cones(145,157,4));
    }else if(kind==='dorm'){
      s=floor('#a9805a',true)+carpet(21,21,63,132)+bed(9,12,34,57,'#5583a9',ice)+bed(56,12,34,57,accent,white)+
        split()+rack(114,4,3,false)+desk(17,114,51,15,14,timber,true)+chair(30,138,steel)+
        tree(166,48)+(upgrade?tables(109,95):bed(112,52,42,67,'#6b8199',ice))+
        (pro?equipment(165,146,40):tree(194,133));
    }else if(kind==='locker'){
      s=floor('#53677a',true)+laundry()+logo+carpet(36,57,136,94)+
        plane(1,46,19,-1,screen(59,35,false))+
        desk(55,76,110,13,10,timber,false)+desk(55,122,110,13,10,timber,false)+
        top(81,91,1,P('M0 14L24 1L49 14L24 27Z',accent,'stroke="#ffffff" stroke-width="2"'))+
        (upgrade?balls(177,91)+equipment(162,141,41):cones(134,149,3))+
        (pro?equipment(16,128,32):tree(45,142));
    }else s=office(kind==='hq');
    if(lvl>=4)s+=seq(lvl-3,i=>plane(9+18*i,1,31,1,P('M0 0v-21h12V0l-6-4Z',i%2?dark:color)+line('M3-12h6M3-9h6',white,1)));
    const plan=top(5,5,1,rect(0,0,W-11,D-11,'none',0,'stroke="#a3dbff" stroke-width="2" stroke-dasharray="7 5"'));
    const build=o.work||o.progress!=null;
    const content=lvl===0?group('translate(0)',base+s,'opacity=".36"')+plan:base+s+levelTrim;
    const progress=level(100*Number(o.progress||0),100);
    return art(content+(build?works(320,195,.82):''),'isoth venue-room','',build?`data-progress="${progress}"`:'');
  }

  return {stadium,bus,room,mark};
})();

function isoStadiumSvg(o={},cls=''){return ISO_VENUE.stadium(o,cls);}
function isoThumb(kind,lv,col,bld,scope,crest){return ISO_VENUE.room(kind,lv,{col,scope,crest,progress:bld,work:bld!=null});}
function isoBusSvg(lv,o={}){return ISO_VENUE.bus(lv,o);}
