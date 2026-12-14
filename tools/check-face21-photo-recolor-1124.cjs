/* Actual-source pixel proof, decoded with the already-required Chromium Canvas.
   No Pillow or optional decoder; no new artwork, save mutation or world RNG. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),cp=require('node:child_process');
const {chromium}=require('playwright'),root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const originalData=read('src/ui/assets/00m_faces_v21_data.js');cp.execFileSync('python3',[path.join(root,'tools/gen-faces-v21.py')]);assert.equal(read('src/ui/assets/00m_faces_v21_data.js'),originalData,'FACE21 generator reproduces committed data exactly');
const sourceSHA=Object.fromEntries(['src/ui/assets/77_assets_ui.js','src/ui/assets/00m_faces_v21_data.js','tools/gen-faces-v21.py','tools/data/face21-neutral-photo-1124.json'].map(f=>[f,crypto.createHash('sha256').update(read(f)).digest('hex')]));
const ui=read('src/ui/assets/77_assets_ui.js'),code=ui.slice(ui.indexOf('function kitGold('),ui.indexOf('function faceCapHex('))+
  ui.slice(ui.indexOf('function amPhotoSkin('),ui.indexOf('function amPhotoMark('));
const FACE21=Function(read('src/ui/assets/00m_faces_v21_data.js')+';return FACE21;')(),BADGE=Function(read('src/ui/assets/00a2_badges_exp_data.js')+';return BADGE_EXP;')();
// Exercise the bright custom cap against the same independent face, hair
// and background probes as the two original expansion kits.
FACE21.photo.kits.gold={tid:10,rgb:[239,183,52]};
const sheets=Object.fromEntries(['A','B'].map(s=>[s,'data:image/webp;base64,'+fs.readFileSync(path.join(root,'assets/v21/amateur200/sheets/'+s+'/384/hs_home.webp')).toString('base64')]));
const config={out:!!process.env.PHOTO21_OUT,contact:process.env.PHOTO21_CONTACT==='1',ids:process.env.PHOTO21_IDS||''};
const proof=String.raw`// Independently reviewed interior fringe points, not inferred from the painter's skin/matte rules.
const protectedBackground={152:[[121,27],[125,30],[130,35],[270,30],[273,35],[274,50]]};
const protectedHair={20:[[201,80],[205,80],[221,80]],51:[[183,98],[191,98],[211,98]],184:[[181,100],[185,100],[209,100]]};
const brimStitches={47:[151,92],89:[168,113],184:[208,82]};
const samples=[0,2,16,33,52,74,98,114,152,180,181,184,188,199,20,24,51,64,67],out=config.out;let checked=0,changed=0,skin=0,background=0,hair=0;const rows=[],failures=[];
for(const r of [0,10,40,100])assert.equal(matte(r,r,r,190,180,[100,0,180,140],[130,130,130]),0,'neutral/black face or hair below the cap stays untouched');
for(const r of [0,10])assert.equal(matte(r,r,r,190,65,[100,0,180,140],[130,130,130]),0,'deepblack cap shadows and hair are never tinted');
assert.equal(matte(0,0,5,190,65,[100,0,180,140],[130,130,130]),0,'near-black blue cast must not tint hair');
for(let id=0;id<200;id++){
 if(config.ids&&!config.ids.split(',').map(Number).includes(id))continue;
 const src=id<100?sources.A:sources.B,cell=id%100,sx=(cell%10)*400+8,sy=Math.floor(cell/10)*400+8,original=src.getImageData(sx,sy,384,384).data;
 const anchor=FACE21.photo.anchors[id],cap=anchor.slice(0,4);assert.equal(anchor.length,7);assert.ok(anchor[4]>=cap[0]&&anchor[5]>=cap[1]&&anchor[4]+anchor[6]<=cap[0]+cap[2]&&anchor[5]+anchor[6]<=cap[1]+cap[3],'crest stays on source cap '+id);
 for(const [kit,K] of Object.entries(FACE21.photo.kits)){
  const mark=marks[kit],result=new Uint8ClampedArray(original);paint(result,384,K.rgb,anchor,mark,128,128);
  if(config.contact){const key=(id<100?'A':'B')+'-'+kit;let c=contacts[key];if(!c){c=contacts[key]=document.createElement('canvas');c.width=1600;c.height=1740;c.getContext('2d').fillStyle='#10171f';c.getContext('2d').fillRect(0,0,1600,1740);}const tile=document.createElement('canvas');tile.width=tile.height=384;tile.getContext('2d').putImageData(new ImageData(result,384,384),0,0);const g=c.getContext('2d'),x=(id%10)*160,y=Math.floor((id%100)/10)*174;g.drawImage(tile,x,y,160,160);g.fillStyle='white';g.font='12px sans-serif';g.fillText('c'+id+' '+kit,x+3,y+171);}
  let diff=0,capChanged=0,skinN=0,bgN=0,hairN=0,maxY=0,amber=0;const detail=[];
  for(let y=0;y<384;y++)for(let x=0;x<384;x++){
   const i=(y*384+x)*4,R=original[i],G=original[i+1],B=original[i+2],d=result[i]!==R||result[i+1]!==G||result[i+2]!==B;if(!d)continue;diff++;if(x>=cap[0]&&x<cap[0]+cap[2]&&y>=cap[1]&&y<cap[1]+cap[3]&&!(x>=anchor[4]-2&&x<anchor[4]+anchor[6]+2&&y>=anchor[5]-2&&y<anchor[5]+anchor[6]+2))capChanged++;
   if(y<245&&(x<cap[0]||x>=cap[0]+cap[2]||y<cap[1]||y>=cap[1]+cap[3]))assert.fail('changed outside independently reviewed cap box '+id+' '+kit+' '+x+','+y);
   if(kit==='gold'&&y<245&&result[i]>130&&result[i]-result[i+1]>22&&result[i+1]-result[i+2]>45)amber++;
   const Cb=128-.168736*R-.331264*G+.5*B,Cr=128+.5*R-.418688*G-.081312*B;
   if(R>80&&G>45&&R>G&&R>B&&Cb>=95&&Cb<=145&&Cr>=135&&Cr<=190){skinN++;if(detail.length<8)detail.push({kind:'skin',x,y,rgb:[R,G,B]});}
   if(y<235&&(x<65||x>320))bgN++;
   if(y>=cap[1]+cap[3]*.85&&y<245&&x>=cap[0]&&x<cap[0]+cap[2]&&Math.max(R,G,B)<70&&Math.max(R,G,B)-Math.min(R,G,B)<9){hairN++;if(detail.length<8)detail.push({kind:'neutral-hair',x,y,rgb:[R,G,B]});}
   if(y>=cap[1]+cap[3]*.3&&y<cap[1]+cap[3]&&x>=cap[0]&&x<cap[0]+cap[2]&&R>B+6&&R>G+3&&(.2126*R+.7152*G+.0722*B)<120){hairN++;if(detail.length<8)detail.push({kind:'warm-hair',x,y,rgb:[R,G,B]});}
   if((x<60||x>=325||y>=190)&&y<245)assert.fail('changed non-cloth source region '+id+' '+kit+' '+x+','+y);
   if(y>=245){const before=.2126*R+.7152*G+.0722*B,after=.2126*result[i]+.7152*result[i+1]+.0722*result[i+2];maxY=Math.max(maxY,Math.abs(before-after));}
  }
  for(const [x,y] of protectedBackground[id]||[]){const i=(y*384+x)*4;assert.deepEqual([...result.subarray(i,i+3)],[...original.subarray(i,i+3)],'independent known background '+id+' '+x+','+y+' '+kit);}
  for(const [x,y] of protectedHair[id]||[]){const i=(y*384+x)*4;assert.deepEqual([...result.subarray(i,i+3)],[...original.subarray(i,i+3)],'independent known hair '+id+' '+x+','+y+' '+kit);}
  if([180,184,188].includes(id))for(let yy=140;yy<250;yy++)for(let xx=142;xx<248;xx++){const pi=(yy*384+xx)*4;assert.equal(result[pi],original[pi],'known face ROI R '+id);assert.equal(result[pi+1],original[pi+1],'known face ROI G '+id);assert.equal(result[pi+2],original[pi+2],'known face ROI B '+id);}
  if(kit==='gold')assert.ok(amber>100,'dark navy under custom yellow '+id+' '+amber);
  if(kit==='gold'&&brimStitches[id]){
   const [x,y]=brimStitches[id],i=(y*384+x)*4;
   assert.ok(original[i+2]>original[i]&&result[i]>130&&result[i]-result[i+1]>22&&result[i+1]-result[i+2]>45,'navy fleck on a gold bill '+id);
  }
  if(skinN||bgN||hairN||diff<=100||capChanged<=100||maxY>=1.1)failures.push({id,kit,skinN,bgN,hairN,changed:diff,capChanged,maxY,detail});
  checked++;changed+=diff;skin+=skinN;background+=bgN;hair+=hairN;
  if(samples.includes(id))rows.push({id,kit,changed:diff,capChanged});
  if(out&&samples.includes(id)){const c=document.createElement('canvas');c.width=c.height=384;c.getContext('2d').putImageData(new ImageData(result,384,384),0,0);images.push({name:'c'+id+'-'+kit+'.png',data:c.toDataURL('image/png').split(',')[1]});}
 }
}

for(const [key,c] of Object.entries(contacts))images.push({name:'contact-'+key+'.png',data:c.toDataURL('image/png').split(',')[1]});
return {sourceSHA,checked,changedSourcePixels:changed,skinChanged:skin,backgroundChanged:background,darkNeutralHairChanged:hair,realSamples:rows,sourceSheets:Object.keys(FACE21.h).length,newPortraitAssets:0,failures,images};`;
(async()=>{let browser;try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':chromium.executablePath()),args:['--disable-dev-shm-usage','--no-sandbox','--disable-gpu','--disk-cache-size=0']});
 const page=await browser.newPage();const result=await page.evaluate(async({FACE21,BADGE,sheets,config,sourceSHA,code,proof})=>{
  const decode=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);resolve(g);};im.onerror=()=>reject(Error('Required source image failed to decode'));im.src=src;});
  const sources={A:await decode(sheets.A),B:await decode(sheets.B)},marks={};for(const [key,K] of Object.entries(FACE21.photo.kits)){const g=await decode(BADGE[K.tid].l);if(g.canvas.width!==128||g.canvas.height!==128)throw Error('Unexpected canonical badge dimensions');marks[key]=g.getImageData(0,0,128,128).data;}
  const helpers="const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));const assert={ok(v,m){if(!v)throw Error(m);},equal(a,b,m){if(a!==b)throw Error(m+' '+a+' != '+b);},deepEqual(a,b,m){if(JSON.stringify(a)!==JSON.stringify(b))throw Error(m);},fail(m){throw Error(m);}};const images=[],contacts={};";
  return Function('FACE21','marks','sources','config','sourceSHA',helpers+code+"const matte=amPhotoMatte,paint=amPhotoPaint;"+proof)(FACE21,marks,sources,config,sourceSHA);
 },{FACE21,BADGE,sheets,config,sourceSHA,code,proof});
 if(process.env.PHOTO21_OUT){fs.mkdirSync(process.env.PHOTO21_OUT,{recursive:true});for(const im of result.images)fs.writeFileSync(path.join(process.env.PHOTO21_OUT,im.name),Buffer.from(im.data,'base64'));}delete result.images;
 console.log(JSON.stringify(result));assert.equal(result.sourceSheets,72,'existing sheet completeness unchanged');assert.deepEqual(result.failures,[],'all real-photo protection gates must pass');
}finally{await browser?.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
