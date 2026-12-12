function nameSeed(name){
  let hash=2166136261;
  for(let i=0;i<name.length;i++)hash=Math.imul(hash^name.charCodeAt(i),16777619);
  return hash|0;
}

function runRules(tests,{buffer=false,world=null}={}){
  const report=[];
  const write=process.stdout.write;
  for(const test of tests){
    let output='';
    let failed=false;
    if(buffer)process.stdout.write=(chunk,encoding,callback)=>{
      output+=Buffer.isBuffer(chunk)?chunk.toString():chunk;
      if(typeof encoding==='function')encoding();
      if(typeof callback==='function')callback();
      return true;
    };
    try{
      globalThis.__seed(nameSeed(test.name));
      if(world)world.begin(test.fn);
      test.fn();
      console.log('통과  '+test.name);
    }catch(e){
      failed=true;
      console.log('실패  '+test.name+'\n      → '+(process.env.STK?String(e.stack).slice(0,600):'')+String(e.message).slice(0,300));
    }finally{
      if(buffer)process.stdout.write=write;
    }
    report.push({index:test.index,failed,output});
  }
  return report;
}

module.exports={runRules};
