/* Exercise the same crop, repair and upload path as the game. No network or
   player data. The cases below are real sheet cells where the brim, hair or
   background used to win. Coordinates are in the 128px source frame. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..'),read=id=>fs.readFileSync(path.join(root,'src/ui/assets',id+'.js'),'utf8');
const face=new Function(read('00d_faces_data')+read('00h_more_faces2_data')+read('00j_faces_v18_data')+';return FACE6;')();
const expansion=new Function(read('00l_faces_v23_data')+';return FACE23;')();
const ui=read('77_assets_ui');
const colors=JSON.parse(ui.match(/const FOREIGN_CAP_PHOTO=(.*);/)[1]);
const slice=(a,b)=>ui.slice(ui.indexOf(a),ui.indexOf(b,ui.indexOf(a)+1));
const code=[read('00l2_exp_portrait_data'),slice('function f23Key(','function f6A('),slice('const CAP_REF_T=','function face8Src('),ui.match(/function drawContain\(.*$/m)[0],
  slice('function expPortraitHeal(','function expPortraitCanvas('),
  read('00j2_face_centers_data'),slice('function fcAt(','/* Foreign portraits retain'),
  slice('function amPhotoCanvas(','/* ===== v7')].join('\n');
const cases=[
  ['A',3,64,68,14],['A',3,75,68,14],['v13',0,44,61,25],['v13',6,48,56,24],['v6',6,46,64,30],
  ['A',10,0,63,16],['B',11,16,58,14],['v6',11,0,64,27],['v13',10,15,62,25],
  ['B',8,25,59,15],['B',8,22,58,18],['B',8,79,63,17],['A',8,70,54,13],
  ['B',5,15,61,12],['B',5,82,66,19],['B',7,50,67,14],['B',9,81,73,18],
  ['v13',0,15,61,26],['v13',2,51,60,21],['v13',5,34,59,25],['v6',3,1,64,28]
];
function source(set,team,n){
  const kit=expansion.teams[team];
  const key=set==='v6'?'v6c':set==='v13'?'v13':'v18'+set;
  const src=kit?(n===128&&expansion.s128[key]?.[kit]||expansion.base+key+'/'+n+'/'+kit+'.webp'):set==='v6'?(n===128?face.sheet:face.big)[team]:set==='v13'?
    (n===128?face.sheet2[team]:'assets/v13/face256/'+team+'.webp'):
    face.v18.base+set+'/'+n+'/'+face.v18.teams[team]+'.webp';
  return src.startsWith('data:')?src:'data:image/webp;base64,'+fs.readFileSync(path.join(root,src)).toString('base64');
}
async function inspect({family,n,base,ref,color,checks,full,club,kit}){
  const load=async url=>{const im=new Image();im.src=url;await im.decode();im.pitch=n+16;im.off=8;return im;};
  const im=await load(base),blue=ref?await load(ref):null;
  if(kit){
    const set=family==='v6'?'v6c':family==='v13'?'v13':'v18'+family;
    window.faceImg=()=>im;
    window.FACE23={teams:{[club]:kit},s128:{},base:'',h:{[set+'/'+n+'/'+kit]:1},pitch:{[n]:n+16}};
    f23Img(set,n,club);
  }
  const mark=(w,h)=>{
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#00ff84';ctx.fillRect(0,0,w,h);
    canvas.ok=true;return canvas;
  };
  const check=(v,msg)=>{if(!v)throw Error(msg);};
  const count=family==='v13'?60:100;
  const ids=full?Array.from({length:count},(_,i)=>i):checks.map(x=>x[2]);
  const context=document.querySelector('canvas').getContext('2d');
  const marks=[mark(48,48),mark(160,20),mark(20,160)];
  const centres=[],skipped=[];
  let placed=0,kept=0;
  for(const id of ids){
    const img=capCell(im,n,id),raw=img.d.data;
    const m=blue?capRefMask(capCell(blue,n,id).d.data,n):capSelfMask(raw,n,color);
    const guide=capGuide(im,id);
    check(!!guide===!!kit,'incorrect template for cell '+id);
    const box=m&&capCrestBox(raw,n,m,blue ? .22 : .35,guide);
    const sample=checks.find(c=>c[2]===id);
    if(sample){
      check(box,'missing crest at '+id);
      const [x,y,w,h]=box;
      check(Math.abs((x+w/2)*128/n-sample[3])<=5&&Math.abs((y+h/2)*128/n-sample[4])<=5,
        'crest off crown at '+id+' '+box);
      check(context.canvas.width>=n,'preview width');
      context.drawImage(img.c,0,0,128,128);
    }
    if(!box){
      const upload=blue?{ref:blue,rcell:id,rcs:n,logo:marks[0]}:{src:color,logo:marks[0]};
      check(capRecolorCanvas(im,n,id,upload)===null,'ambiguous source was changed at '+id);
      kept++;skipped.push(id);continue;
    }
    placed++;
    // Check every placement against the photographed range for this sheet
    // family, independently of the shape of the inferred cloth mask.
    const [x,y,w,h]=box,k=128/n,legacy=family.startsWith('v');
    const cx=(x+w/2)*k,cy=(y+h/2)*k,bottom=cy+Math.max(h,capCrestSize(w,h))*k/2;
    check(cx>=32&&cx<=88&&cy>0&&cy<=(legacy?33:25)&&bottom<=(legacy?45:36),
      'off crown at '+[id,cx,cy,bottom]);
    centres.push([id,cx,cy]);
    if(!sample)continue;
    // Paint both a solid square and extreme aspect ratios. Both the erasure
    // and the overlaid image must be local to the crown, including corners.
    for(const [i,logo] of marks.entries()){
      const photo=blue?{recap:1,ref:blue,rcell:id,rcs:n,logo}:{recap:1,src:color,logo};
      const painted=capRecolorCanvas(im,n,id,photo);
      check(painted,'no upload at '+id);
      const data=painted.getContext('2d').getImageData(0,0,n,n).data;
      let green=0;
      for(let j=0;j<m.length;j++){
        const k=4*j;
        if(data[k]===raw[k]&&data[k+1]===raw[k+1]&&data[k+2]===raw[k+2]&&data[k+3]===raw[k+3])continue;
        check(m[j]>.9&&Math.abs(j%n*128/n-sample[3])<17&&Math.abs(Math.floor(j/n)*128/n-sample[4])<16,
          'changed a pixel outside the crest at '+[id,i,j%n,Math.floor(j/n)]);
        if(data[k+1]>245&&data[k]<15)green++;
      }
      check(green>6,'logo not visible at '+id);
      context.drawImage(painted,(i+1)*128,0,128,128);
      if(!i&&(legacy||n===128)){
        // Render the final thumbnail. The original legacy crop starts at
        // row 25 and can cut straight through a correctly placed mark.
        const [x,y,w]=legacy?[26/k,25/k,76/k]:[19,9,90];
        const fc=family==='v6'?null:legacy?fcAt('v13',club,id):fcAt('v18',family+club,id);
        const thumb=await load(face6Cut(im,n,id,x,y,w,128,0,false,fc,photo));
        context.drawImage(thumb,512,0);
        const d=context.getImageData(512,0,128,128).data;
        let ink=0,low=0;
        for(let j=0;j<128*128;j++)if(d[4*j]<30&&d[4*j+1]>222&&d[4*j+2]>70){
          ink++;low=Math.max(low,Math.floor(j/128));
        }
        const [,cutY,cutW]=fcWin(n,x,y,w,fc),top=Math.min(cutY,painted.crestTop);
        const area=green*(128/(cutW+cutY-top))**2;
        check(ink>.7*area&&low<46,'cropped crest at '+[id,ink,area,low]);
      }
    }
  }
  // Even a very dark, wide shape on an overfilled mask must not be
  // interpreted as a crest or cause the old mark to be erased.
  const mask=new Float32Array(64*64),d=new Uint8ClampedArray(64*64*4);
  for(let y=4;y<31;y++)for(let x=12;x<=52;x++){
    const j=y*64+x;mask[j]=1;
    d.set(y>=19&&y<25&&x>22&&x<42?[218,161,145,255]:[36,38,60,255],4*j);
  }
  check(!capCrestBox(d,64,mask,.35),'false crest on skin below brim');
  return {placed,kept,centres,skipped};
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
  const full=process.argv.includes('--all'),out=process.env.SHOT_DIR;
  if(out)fs.mkdirSync(out,{recursive:true});
  const stats={placed:0,kept:0,examples:0},prior=new Map();
  try{
    const p=await browser.newPage({viewport:{width:640,height:128}});
    await p.setContent('<body style="margin:0"><canvas width="640" height="128"></canvas></body>');
    await p.addScriptTag({content:code});
    for(const family of ['B','A','v13','v6'])for(const n of family.startsWith('v')?[128,256]:[128,256,384]){
      for(let tid=0;tid<(n===384?10:12);tid++){
        const checks=cases.filter(x=>x[0]===family&&x[1]===tid);
        if(!full&&!checks.length)continue;
        const args={family,n,club:tid,kit:expansion.teams[tid],base:source(family,tid,n),ref:family.startsWith('v')?source(family,7,n):null,
          color:colors[expansion.teams[tid]||face.v18.teams[tid]],checks,full};
        const key=[family,n,tid].join('-');
        const r=await p.evaluate(inspect,args).catch(e=>{throw new Error(key+' '+e.message);});
        assert.equal(r.kept+r.placed,full?(family==='v13'?60:100):checks.length);
        stats.kept+=r.kept;stats.placed+=r.placed;stats.examples+=checks.length;
        for(const [id,x,y] of r.centres){
          const pose=[family,tid,id].join('-'),others=prior.get(pose)||[];
          for(const [ax,ay] of others){
            assert(Math.abs(ax-x)<=6&&Math.abs(ay-y)<=6,'inconsistent cap across sizes '+pose);
          }
          others.push([x,y]);prior.set(pose,others);
        }
        if(r.skipped.length){
          // Border-touching portraits, dark backdrops and cropped tops.
          // New skips elsewhere must be investigated, even at the same total.
          const known={'B-128-8':[72,76],'B-256-8':[72,76],'A-128-2':[23],'A-256-2':[23],
            'A-384-2':[23],'A-384-4':[3],'A-256-8':[85],'A-128-5':[16,17],
            'A-256-5':[16,17],'A-384-5':[12,16,17,18,19]};
          assert(r.skipped.every(id=>known[key]?.includes(id)),'new skipped crest '+key+' '+r.skipped);
          console.log('Original photo kept',key,r.skipped.join(','));
        }
        if(out&&checks.length)await p.screenshot({path:path.join(out,key+'.png')});
      }
      console.log('PASS',family,n,JSON.stringify(stats));
    }
    assert.equal(stats.examples,2*cases.length+cases.filter(x=>!x[0].startsWith('v')&&x[1]<10).length);
    if(full){
      assert.equal(stats.placed+stats.kept,10640);
      assert(stats.placed>=10622,'unexpected loss of crest placements');
    }
    console.log('PASS uploaded cap marks',stats);
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
