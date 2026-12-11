/* Face shape and texture are display-only. An address keeps the same catalog
   slot and outfit at every age and weight. Old saves use the existing body read. */
function faceLifeStage(person,body=person){
  const age=person?.age;
  const a=age>=40?3:age>=34?2:age>=26?1:0;
  const bmi=body?.id!=null&&typeof bodyOf==='function'?bodyOf(body).bmi:0;
  const w=bmi<=0?1:bmi<23?0:bmi<26?1:bmi<29?2:3;
  return a*4+w;
}

let faceLifeTable;
const faceLifeRows=new Map();
function faceLifePoints(key,cell,cs){
  if(key==null||typeof FACE_LIFE_DATA==='undefined'||typeof fflate==='undefined')return null;
  faceLifeTable??=JSON.parse(fflate.strFromU8(fflate.unzlibSync(Uint8Array.from(atob(FACE_LIFE_DATA),c=>c.charCodeAt(0)))));
  const [index,groups]=faceLifeTable,id=Object.prototype.hasOwnProperty.call(index,key)?index[key]:null;
  if(id==null)return null;
  if(!faceLifeRows.has(id))faceLifeRows.set(id,atob(groups[id]));
  const row=faceLifeRows.get(id).slice(cell*32,cell*32+32);
  if(row.length!==32||!row.charCodeAt(0))return null;
  return Array.from({length:16},(_,n)=>[row.charCodeAt(n*2)*cs/255,row.charCodeAt(n*2+1)*cs/255]);
}

function faceLifeWeight(ctx,cs,stage,points){
  const [, , , , lEye,rEye,nose,lMouth,rMouth,lSide,rSide,lJaw,rJaw,chin]=points;
  const width=rSide[0]-lSide[0],eyes=(lEye[1]+rEye[1])/2;
  const mouth=(lMouth[1]+rMouth[1])/2;
  const from=Math.max(0,Math.floor(eyes+.10*(chin[1]-eyes)));
  const to=Math.min(cs,Math.ceil(chin[1]+width*.45));
  const left=Math.max(0,Math.floor(nose[0]-width*.91));
  const right=Math.min(cs,Math.ceil(nose[0]+width*.91));
  const strength=[-.17,0,.14,.26][stage];
  if(!strength||to<=from||right<=left)return;
  const image=ctx.getImageData(left,from,right-left,to-from),src=new Uint8ClampedArray(image.data);
  const jaw=(lJaw[0]+rJaw[0])/2;
  const smooth=t=>clamp(t,0,1)**2*(3-2*clamp(t,0,1));
  for(let y=0;y<image.height;y++){
    const py=y+from, t=(py-eyes)/(chin[1]-eyes);
    const center=nose[0]+(jaw-nose[0])*smooth((py-mouth)/(chin[1]-mouth||1));
    // Keep the nose and mouth still. Peak at the outer cheeks and again at the neck.
    const amp=strength*smooth((t-.13)/.45)*(1-.19*smooth((t-.82)/.20))*(1-smooth((t-1.22)/.5));
    for(let x=1;x<image.width-1;x++){
      const d=(x+left-center)/width, r=Math.abs(d);
      const gain=smooth((r-.12)/.25)*(1-smooth((r-.42)/.43));
      const source=clamp(x-width*d*gain*amp,0,image.width-1);
      const i=Math.min(Math.floor(source),image.width-2),f=source-i,j=(y*image.width+x)*4,k=(y*image.width+i)*4;
      for(let c=0;c<3;c++)image.data[j+c]=src[k+c]+(src[k+4+c]-src[k+c])*f;
    }
  }
  ctx.putImageData(image,left,from);
}

function faceLifeAge(ctx,cs,stage,points){
  if(!stage)return;
  const [top,forehead,lBrow,rBrow,lEye,rEye,nose,lMouth,rMouth,lSide,rSide,, ,chin,lTemple,rTemple]=points;
  const width=rSide[0]-lSide[0],eyes=(lEye[1]+rEye[1])/2;
  const alpha=[0,.22,.50,.71][stage];
  const layer=document.createElement('canvas');layer.width=layer.height=cs;
  const pen=layer.getContext('2d');
  function crease(x,y,dx,dy,bend,strength=1,soft=false){
    pen.lineCap='round';
    for(const [shift,color,opacity,line] of [[.010,'235,196,166',.26,.013],[0,'62,37,30',.53,.009]]){
      pen.lineWidth=Math.max(.50,(soft?line*2.6:line)*width);
      const shade=pen.createLinearGradient(x,y,x+dx,y+dy);
      shade.addColorStop(0,'rgba('+color+',0)');
      shade.addColorStop(.40,'rgba('+color+','+(opacity*alpha*strength)+')');
      shade.addColorStop(1,'rgba('+color+',0)');
      pen.strokeStyle=shade;pen.beginPath();
      pen.moveTo(x,y+shift*width);
      pen.quadraticCurveTo(x+dx*.49,y+dy*.48+bend*width+shift*width,x+dx,y+dy+shift*width);
      pen.stroke();
    }
  }
  const browY=(lBrow[1]+rBrow[1])/2, upper=forehead[1]+(browY-forehead[1])*.24;
  for(let n=0;n<stage;n++)crease(forehead[0]-width*(.26-.026*n),upper-n*width*.045,width*(.52-.052*n),.18*(rBrow[1]-lBrow[1]),-.030,n===0?1:.76);
  for(const [eye,mouth,side,sign] of [[lEye,lMouth,lSide,-1],[rEye,rMouth,rSide,1]]){
    // Short tapered crow's feet stay outside the eye itself.
    for(let n=0;n<stage;n++)crease(eye[0]+sign*width*.012,eye[1]+width*(.037+.022*n),sign*width*(.125-.014*n),width*(-.031+n*.040),.012,.9);
    if(stage>=2){
      crease(eye[0]+sign*width*.065,eye[1]+width*.115,-sign*width*.19,width*.032,.026,.58,true);
      const foldX=mouth[0]+(side[0]-mouth[0])*.17;
      crease(foldX,nose[1]+width*.01,sign*width*.07,(mouth[1]-nose[1])*1.18,.027,.78,true);
      if(stage===3)crease(mouth[0]+sign*width*.042,mouth[1]+width*.035,sign*width*.04,width*.115,.015,.54,true);
    }
  }
  const source=ctx.getImageData(0,0,cs,cs),data=source.data,ink=pen.getImageData(0,0,cs,cs).data;
  const refX=clamp(Math.round(nose[0]),0,cs-1),refY=clamp(Math.round(nose[1]-width*.11),0,cs-1);
  const ref=data.slice((refY*cs+refX)*4,(refY*cs+refX)*4+3);
  const skin=(r,g,b)=>clamp((r-b-5)/16,0,1)*clamp((r-g+1)/12,0,1)*clamp((r-Math.max(32,ref[0]*.42))/31,0,1);
  const hairTone=[0,.22,.47,.72][stage];
  for(let y=Math.max(0,Math.floor(top[1]-width*.24));y<Math.min(cs,chin[1]);y++)for(let x=Math.max(0,Math.floor(lSide[0]-width*.16));x<Math.min(cs,rSide[0]+width*.16);x++){
    const i=(y*cs+x)*4,r=data[i],g=data[i+1],b=data[i+2];
    const shading=ink[i+3]/255*skin(r,g,b);
    for(let k=0;k<3;k++)data[i+k]+=(ink[i+k]-data[i+k])*shading;
    if(y<eyes-width*.105||y>eyes+width*.36)continue;
    const [temple,side]=x<nose[0]?[lTemple,lSide]:[rTemple,rSide];
    const d=Math.abs(x-(temple[0]*.25+side[0]*.75))/width;
    const band=clamp(1-d/.13,0,1)*Math.sin(Math.PI*clamp((y-eyes+width*.105)/(width*.465),0,1));
    // Only dark, near-neutral temple pixels can become greyer. Preserve
    // caps, skin and background; fade the finest strands into the hairline.
    const inner=x+(x<nose[0]?1:-1)*Math.max(1,Math.round(width*.06));
    const j=(y*cs+clamp(inner,0,cs-1))*4;
    const boundary=skin(data[j],data[j+1],data[j+2]);
    const tone=clamp((ref[0]*.69-r)/42,0,1)*clamp(1-Math.max(Math.abs(r-g),Math.abs(g-b))/40,0,1);
    const strand=.60+.40*Math.sin((x*1.16+y*.18)/width*167)**2;
    const silver=hairTone*band*tone*strand;
    const thin=stage>=2&&d<.065?silver*boundary*(stage===3?.65:.22):0;
    for(let k=0;k<3;k++)data[i+k]+=(143-data[i+k])*silver+(ref[k]-143)*thin;
  }
  ctx.putImageData(source,0,0);
}

function faceLifeCanvas(im,painted,cs,i,sx,sy,life){
  if(life==null||life===1)return painted;
  const points=faceLifePoints(im.faceLifeKey,i,cs);
  if(!points)return painted;
  const [,,,,left,right,,,,lSide,rSide,,,chin]=points;
  if(right[0]-left[0]<cs*.065||rSide[0]-lSide[0]<cs*.20||chin[1]-Math.max(left[1],right[1])<cs*.10)return painted;
  const tile=painted||document.createElement('canvas');
  if(!painted)tile.width=tile.height=cs;
  const ctx=tile.getContext('2d',{willReadFrequently:true});
  if(!painted)ctx.drawImage(im,sx,sy,cs,cs,0,0,cs,cs);
  faceLifeAge(ctx,cs,life>>2,points);
  faceLifeWeight(ctx,cs,life&3,points);
  return tile;
}
