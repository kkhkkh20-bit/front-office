const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {serialize,deserialize}=require('node:v8');
const {gzipSync,gunzipSync}=require('node:zlib');
const {threadId}=require('node:worker_threads');

function freshCache(engine,scenarios,enginePath){
  const key=createHash('sha256').update(process.version).update('\0')
    .update(engine).update('\0').update(scenarios).digest();
  // Keep one version per seed so repeated builds do not accumulate copies.
  const dir=path.join(path.dirname(enginePath),'rule-world-cache');
  const file=seed=>path.join(dir,seed+'.v8.gz');
  let allowed=false;
  return {
    begin(test){
      // A later fresh() might run under stubs, custom settings, or a deliberately modified RNG.
      allowed=/^\(\)\s*=>\s*\{\s*fresh\(\);/.test(Function.prototype.toString.call(test));
    },
    take(){
      const first=allowed;
      allowed=false;
      return first&&globalThis.__rngCalls()===0;
    },
    load(seed){
      try{
        // Deserializing the whole snapshot preserves aliases within it and gives the test a private copy.
        const bytes=fs.readFileSync(file(seed));
        if(!bytes.subarray(0,key.length).equals(key))return null;
        return deserialize(gunzipSync(bytes.subarray(key.length)));
      }catch{ return null; }
    },
    save(seed,snapshot){
      const target=file(seed);
      const temp=target+'.'+process.pid+'.'+threadId+'.tmp';
      try{
        fs.mkdirSync(dir,{recursive:true});
        const bytes=gzipSync(serialize(snapshot()),{level:1});
        fs.writeFileSync(temp,Buffer.concat([key,bytes]));
        fs.renameSync(temp,target);
      }catch{
        try{ fs.unlinkSync(temp); }catch{}
      }
    }
  };
}

module.exports={freshCache};
