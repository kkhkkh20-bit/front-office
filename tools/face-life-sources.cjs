/* Geometry is extracted from the same portrait cells the game displays. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const manifest=JSON.parse(read('src/modules.json'));
const context=vm.createContext({});
for(const file of Object.values(manifest.bundles).flatMap(v=>Array.isArray(v)?v:[])){
  if(/^src\/ui\/assets\/00(?:d_|e_staff|g_more|h_more|i_foreign|j_faces|l_faces|m_faces|n_foreign|o_foreign|p_coach|q_foreign|r_portraits)/.test(file))
    vm.runInContext(read(file),context);
}
const sources=vm.runInContext(`(()=>{
  const groups=[],sheet=(keys,src,size,pitch,off,count)=>{if(src)groups.push({keys,src,size,pitch,off,count});};
  const one=(keys,src,size)=>sheet(keys,src,size,size,0,1);
  const id=n=>String(n).padStart(3,'0');
  for(const key of Object.keys(FACE21.h)){
    if(!key.includes('384/'))continue;
    const [sh,variant]=key.split('384/'),keys=[128,256,384].map(s=>'am21'+sh+s+variant);
    sheet(keys,FACE21.base+sh+'/384/'+variant+'.webp',384,FACE21.pitch[384],8,100);
  }
  for(const t of Object.keys(FACE6.sheet)){
    sheet(['b'+t,t],FACE6.big[t],256,FACE6.pitch[256],FACE6.off,100);
    sheet(['a'+t],FACE6.away?.[t],128,FACE6.pitch[128],FACE6.off,100);
    sheet(['2b'+t,'2'+t],'assets/v13/face256/'+t+'.webp',256,FACE6.pitch[256],FACE6.off,60);
    for(const sh of ['A','B']){
      const v=FACE6.v18;
      sheet([128,256,384].map(s=>'18'+sh+s+':'+t),v.base+sh+'/384/'+v.teams[t]+'.webp',384,v.pitch[384],8,100);
    }
    sheet(['c7'+t],FACE7.coach.sheet[t],128,128,0,60);
  }
  for(const kit of Object.values(FACE23.teams)){
    for(const [set,count] of [['v6c',100],['v13',60],['v18A',100],['v18B',100],['staff',60]]){
      sheet([128,256].map(s=>'23'+set+s+':'+kit),FACE23.base+set+'/256/'+kit+'.webp',256,FACE23.pitch[256],8,count);
    }
  }
  for(const [family,p] of Object.entries(PORTRAITS27)){
    if(!p.ids||family==='foreign')continue;
    for(let n=0;n<p.ids.length;n++){
      const keys=['portrait27-small:'+family+':'+n,'portrait27-large:'+family+':'+n];
      if(family==='pro')keys.push('school-photo:'+(SCHOOL_ADULT_PHOTOS.length+n));
      one(keys,PORTRAITS27.base+family+'/'+id(n)+'.webp',384);
    }
  }
  for(let n=0;n<SCHOOL_ADULT_PHOTOS.length;n++)one(['school-photo:'+n],SCHOOL_ADULT_PHOTOS[n],256);
  for(let n=0;n<AM_FACES.length;n++)one(['school-photo:'+(SCHOOL_ADULT_PHOTOS.length+PORTRAITS27.pro.ids.length+n)],AM_FACES[n],256);
  for(let n=0;n<FOREIGN24.small.length;n++){
    const src=n<FOREIGN26.offset?FOREIGN24.base+id(n):n<PORTRAITS27.foreign.offset?FOREIGN26.base+id(n-FOREIGN26.offset):PORTRAITS27.base+'foreign/'+id(n-PORTRAITS27.foreign.offset);
    one(['f24-small:'+n,'f24-large:'+n],src+'.webp',384);
  }
  for(const [n,src] of FOREIGN_ADDED_PORTRAITS.photos.entries())one(['foreign-added:'+n],src,256);
  for(const n of COACH25.ids.keys())one(['coach25-small:'+n,'coach25-large:'+n],COACH25.base+String(n).padStart(2,'0')+'.webp',384);
  return groups;
})()`,context);
for(let team=0;team<10;team++)for(let n=0;n<60;n++){
  const src='assets/staff-photo-hd/v1/coach/'+team+'/'+n+'.webp';
  sources.push({keys:['staff-hd:'+src],src,size:256,pitch:256,off:0,count:1});
}
process.stdout.write(JSON.stringify(sources));
