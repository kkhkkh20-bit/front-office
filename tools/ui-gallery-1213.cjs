// Build a standalone review page from two ui-review-1213 runs.
// Optional GALLERY_CACHE points outside the repository. Use --cache on one
// input directory to encode its screenshots while the other is being captured.
const path=require('node:path');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const [before,after,out]=process.argv.slice(2);
const widths=[1366,390];
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const cache=process.env.GALLERY_CACHE;
if(cache)fs.mkdirSync(cache,{recursive:true});
const seen=new Map();
function pack(file){
  const png=fs.readFileSync(file);
  const hash=createHash('sha256').update(png).digest('hex');
  if(seen.has(hash))return seen.get(hash);
  const dest=cache&&path.join(cache,hash+'.webp');
  let data;
  if(dest&&fs.existsSync(dest))data=fs.readFileSync(dest);
  else{
    data=execFileSync('magick',['-limit','thread','1',file,'-define','webp:lossless=true','-define','webp:method=2','-quality','65','webp:-'],{maxBuffer:20*1024*1024});
    assert.equal(data.toString('ascii',8,16),'WEBPVP8L','lossless WebP required');
    if(dest){const tmp=dest+'.'+process.pid;fs.writeFileSync(tmp,data);fs.renameSync(tmp,dest);}
  }
  const result={id:seen.size,width:png.readUInt32BE(16),height:png.readUInt32BE(20),image:'data:image/webp;base64,'+data.toString('base64')};
  seen.set(hash,result);
  if(seen.size%25===0)console.log('Encoded',seen.size);
  return result;
}
if(before==='--cache'){
  assert.ok(cache&&after,'GALLERY_CACHE and a directory are required');
  for(const file of fs.readdirSync(after).filter(f=>/^\d+-.*\.png$/.test(f)))pack(path.join(after,file));
  console.log('Cached',seen.size);
}else{
  assert.ok(before&&after&&out,'Usage: node tools/ui-gallery-1213.cjs BEFORE AFTER OUTPUT.html');
  const routes=read(path.join(after,'routes.json'));
  assert.deepEqual(read(path.join(before,'routes.json')),routes,'routes differ');
  const captions=routes.map(([id,title])=>({id,title,pics:{}}));
  for(const w of widths){
    const a=read(path.join(before,w+'.json')),b=read(path.join(after,w+'.json'));
    assert.deepEqual(a.state,b.state,'seed or selected player differs');
    assert.deepEqual([...a.errors,...b.errors],[],'page error');
    for(const row of captions){
      const name=w+'-'+row.id.replace(':','-')+'.png';
      assert.ok(a.metrics[row.id]&&b.metrics[row.id],'measurement missing '+name);
      const m=b.metrics[row.id];
      assert.ok(m.x<=1&&m.y<=1,'document overflow '+name);
      const e=m.edge;
      assert.deepEqual([e.y,e.left,e.right],[8,12,12],'different page inset '+name);
      if(e.next!=null)assert.equal(e.next,8,'gap after tabs '+name);
      if(e.below!=null)assert.equal(e.below,8,'gap after person toolbar '+name);
      assert.deepEqual(m.hidden,[],'hidden content '+name);
      assert.deepEqual(m.double,[],'nested vertical scrollers '+name);
      // Fractional stars crop only their filled foreground. The compact
      // calendar opens the full event when the two-line summary is selected.
      const cut=m.lostText.filter(([el,,label])=>el!=='.pst-fill'||label!=='★★★★★');
      const spills=m.spills.filter(([el])=>w!==390||row.id!=='cal'||el!=='.cal-e');
      assert.deepEqual(cut,[],'clipped text '+name);
      assert.deepEqual(spills,[],'unexpected overflow '+name);
      assert.deepEqual(m.tabSpills,[],'tab text without clearance '+name);
      if(process.env.WALL_AUDIT==='1')assert.deepEqual(m.wallpaper,[],'bare text on a custom background '+name);
      assert.deepEqual(m.touchConflicts,[],'neighbouring control intercepts touch '+name);
      row.pics[w]=[before,after].map(folder=>{
        const shot=pack(path.join(folder,name));
        assert.deepEqual([shot.width,shot.height],[w,w===390?844:768],name+' unexpected size');
        return shot.id;
      });
    }
  }
  const template=fs.readFileSync(path.join(__dirname,'lib/ui-gallery-1213.html'),'utf8');
  const data=JSON.stringify({routes:captions,images:[...seen.values()].map(x=>x.image)}).replaceAll('<','\\u003c');
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,template.replace('/*REVIEW_DATA*/',()=>data));
  console.log('Wrote',out,fs.statSync(out).size,'bytes,',captions.length*4,'captures,',seen.size,'unique images');
}
