/* Exercise the same crop, repair and upload path as the game. No network or
   player data. The cases below are real sheet cells where the brim, hair or
   background used to win. Coordinates are in the 128px source frame. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..'),read=id=>fs.readFileSync(path.join(root,'src/ui/assets',id+'.js'),'utf8');
const face=new Function(read('00d_faces_data')+read('00h_more_faces2_data')+read('00j_faces_v18_data')+';return FACE6;')();
const ui=read('77_assets_ui');
const colors=JSON.parse(ui.match(/const FOREIGN_CAP_PHOTO=(.*);/)[1]);
const slice=(a,b)=>ui.slice(ui.indexOf(a),ui.indexOf(b,ui.indexOf(a)+1));
const code=[slice('const CAP_REF_T=','function face8Src('),ui.match(/function drawContain\(.*$/m)[0],
  slice('function expPortraitHeal(','function expPortraitCanvas(')].join('\n');
const cases=[
  ['B',8,25,59,15],['B',8,22,58,18],['B',8,79,63,17],['A',8,70,54,13],
  ['B',5,15,61,12],['B',5,82,66,19],['B',7,50,67,14],['B',9,81,73,18],
  ['v13',0,15,61,26],['v13',2,51,60,21],['v13',5,34,59,25],['v6',3,1,64,28]
];
function source(set,team,n){
  const src=set==='v6'?(n===128?face.sheet:face.big)[team]:set==='v13'?
    (n===128?face.sheet2[team]:'assets/v13/face256/'+team+'.webp'):
    face.v18.base+set+'/'+n+'/'+face.v18.teams[team]+'.webp';
  return src.startsWith('data:')?src:'data:image/webp;base64,'+fs.readFileSync(path.join(root,src)).toString('base64');
}
async function inspect({family,n,base,ref,color,checks,full}){
  const load=async url=>{const im=new Image();im.src=url;await im.decode();im.pitch=n+16;im.off=8;return im;};
  const im=await load(base),blue=ref?await load(ref):null;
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
  let placed=0,kept=0;
  for(const id of ids){
    const img=capCell(im,n,id),raw=img.d.data;
    const m=blue?capRefMask(capCell(blue,n,id).d.data,n):capSelfMask(raw,n,color);
    const box=m&&capCrestBox(raw,n,m,blue ? .22 : .35);
    const sample=checks.find(c=>c[2]===id);
    if(sample){
      check(box,'missing crest at '+id);
      const [x,y,w,h]=box;
      check(Math.abs((x+w/2)*128/n-sample[3])<=5&&Math.abs((y+h/2)*128/n-sample[4])<=5,
        'crest off crown at '+id+' '+box);
      check(context.canvas.width>=n,'preview width');
      context.drawImage(img.c,0,0,128,128);
    }
    if(!box)kept++;else placed++;
    if(!sample)continue;
    // Paint both a solid square and extreme aspect ratios. Both the erasure
    // and the overlaid image must be local to the crown, including corners.
    for(const [i,logo] of marks.entries()){
      const painted=capRecolorCanvas(im,n,id,blue?{ref:blue,rcell:id,rcs:n,logo}:{src:color,logo});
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
  return {placed,kept};
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
  const full=process.argv.includes('--all'),out=process.env.SHOT_DIR;
  if(out)fs.mkdirSync(out,{recursive:true});
  const stats={placed:0,kept:0,examples:0};
  try{
    const p=await browser.newPage({viewport:{width:512,height:128}});
    await p.setContent('<body style="margin:0"><canvas width="512" height="128"></canvas></body>');
    await p.addScriptTag({content:code});
    for(const family of ['B','A','v13','v6'])for(const n of family.startsWith('v')?[128,256]:[128,256,384]){
      for(let tid=0;tid<10;tid++){
        const checks=cases.filter(x=>x[0]===family&&x[1]===tid);
        if(!full&&!checks.length)continue;
        const args={family,n,base:source(family,tid,n),ref:family.startsWith('v')?source(family,7,n):null,
          color:colors[face.v18.teams[tid]],checks,full};
        const key=[family,n,tid].join('-');
        const r=await p.evaluate(inspect,args).catch(e=>{throw new Error(key+' '+e.message);});
        assert.equal(r.kept+r.placed,full?(family==='v13'?60:100):checks.length);
        stats.kept+=r.kept;stats.placed+=r.placed;stats.examples+=checks.length;
        if(out&&checks.length)await p.screenshot({path:path.join(out,key+'.png')});
      }
      console.log('PASS',family,n,JSON.stringify(stats));
    }
    assert.equal(stats.examples,2*cases.length+cases.filter(x=>!x[0].startsWith("v")).length);
    if(full)assert.equal(stats.placed+stats.kept,9200);
    console.log('PASS uploaded cap marks',stats);
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
