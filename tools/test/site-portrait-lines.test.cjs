const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {v21Faces,v23Faces}=require('../build-site.cjs');

for(const [version,filename,count,base,read] of [
  ['21','00m_faces_v21_data.js',72,'assets/v21/',v21Faces],
  ['23','00l_faces_v23_data.js',14,'assets/v23b/expansion_kits/sheets/',v23Faces],
])test('portrait '+version+' packaging preserves identical LF and CRLF asset lists',()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'portrait-lines-'));
  try{
    const file=path.join(root,'src/ui/assets',filename),h={},expected=[];
    fs.mkdirSync(path.dirname(file),{recursive:true});
    for(let i=0;i<count;i++){
      const key=version==='21'?'A128/'+i:'sheet'+i;
      h[key]='fixture-hash';
      const name=base+(version==='21'?'A/128/'+i:key)+'.webp',data=Buffer.from('asset-'+i);
      fs.mkdirSync(path.dirname(path.join(root,name)),{recursive:true});
      fs.writeFileSync(path.join(root,name),data);expected.push({filename:name,data});
    }
    for(const newline of ['\n','\r\n']){
      fs.writeFileSync(file,'const FACE'+version+'='+JSON.stringify({base,h})+';'+newline+'const NEXT={};'+newline);
      assert.deepEqual(read(root),expected);
    }
  }finally{fs.rmSync(root,{recursive:true,force:true});}
});
