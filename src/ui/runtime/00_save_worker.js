/* Each automatic save is still a complete, independently readable slot. Reuse
   the verified column bytes of unchanged sections across adjacent saves. Text
   equality catches edits in place, including equal-length changes. Recheck the
   prefix and packing mode too. Never treat a hash or an object as proof. */
function saveWorkerRuntime(){
  const enc=new TextEncoder(), jobs=new Map(), photos=new Map(), pieces=new Map();
  // Keep less text on lower-memory devices and when the hint is absent.
  const ram=self.navigator?.deviceMemory;
  const budget=(ram>=8?56:ram<=4?16:32)*1024*1024;
  let idle, used=0;
  function clear(){ pieces.clear(); used=0; }
  function piece(job,t,img){
    const i=job.i++, k=job.keys[i], prev=pieces.get(k);
    if(prev&&prev.first===(i===0)&&prev.pack===job.pack&&prev.text===t){
      svcHAdd(job.H,(i?',':'')+JSON.stringify(k)+':');
      svcHAdd(job.H,t);
      job.reused+=t.length;
      return prev.bytes;
    }
    if(prev){ used-=prev.size; pieces.delete(k); }
    const s=svcPiece(job.H,i,k,t,job.pack);
    if(s==null)throw Error('piece');
    const bytes=enc.encode(s);
    // A bounded single-generation cache. The photo protocol already stores
    // its texts separately, and a large section must never evict the rest.
    const size=2*t.length+bytes.byteLength;
    if(!img&&t.length>=2048&&used+size<=budget){
      pieces.set(k,{first:i===0,pack:job.pack,text:t,bytes,size});
      used+=size;
    }
    return bytes;
  }
  async function finish(id,job){
    try{
      await job.q;
      if(job.error||job.i!==job.keys.length)throw Error(job.error||'count');
      svcHAdd(job.H,'}');
      await job.writer.write(enc.encode(svcEnd(job.pack)));
      await job.writer.close();
      postMessage({id,s:z15(new Uint8Array(await job.reader)),h:svcHEnd(job.H),reused:job.reused});
    }catch(e){
      try{ await job.writer.abort(); }catch(x){}
      postMessage({id,err:String(e.message||e)});
    }
  }
  self.onmessage=e=>{
    const d=e.data, id=d.id;
    if(d.head){
      clearTimeout(idle);
      const keys=new Set(d.keys);
      for(const [k,p] of pieces)if(!keys.has(k)){ used-=p.size; pieces.delete(k); }
      const stream=new CompressionStream('deflate-raw');
      const job={keys:d.keys,pack:svcTop(d.keys,d.first),i:0,H:svcH(),reused:0,
        writer:stream.writable.getWriter(),reader:new Response(stream.readable).arrayBuffer()};
      job.reader.catch(()=>{});
      svcHAdd(job.H,'{');
      job.q=job.writer.write(enc.encode(svcPre(job.pack)));
      jobs.set(id,job);
      return;
    }
    const job=jobs.get(id);
    if(!job)return;
    if(d.end||d.cancel){
      jobs.delete(id);
      if(d.cancel)job.error='cancel';
      finish(id,job);
      idle=setTimeout(clear,60000);
      return;
    }
    if(job.error)return;
    try{
      let t=d.t;
      if(d.img){
        if(t!=null)photos.set(d.k,{v:d.iv,t});
        else if(photos.get(d.k)?.v===d.iv)t=photos.get(d.k).t;
      }
      if(typeof t!=='string')throw Error('text');
      const b=piece(job,t,d.img);
      job.q=job.q.then(()=>job.writer.write(b));
    }catch(err){ job.error=String(err.message||err); }
  };
}

let _zW=null, _zN=0, _zIV=-1;
const _zP=new Map();
function zWorker(){
  if(_zW!==null)return _zW;
  _zW=false;
  let url;
  try{
    if(typeof Worker==='undefined'||typeof CompressionStream==='undefined'||typeof URL==='undefined'||!URL.createObjectURL||typeof svcPiece!=='function'||typeof TextEncoder==='undefined'||typeof TextDecoder==='undefined')return false;
    const codec=[z15,svcBad,svcPO,svcTab,svcCol,svcEnc,svcUn,svcDec,svcH,svcHAdd,svcHEnd,svcTop,svcPre,svcEnd,svcPiece];
    const src='const ZMK='+JSON.stringify(ZMK)+';\n'+codec.join('\n')+'\n('+saveWorkerRuntime.toString()+')();';
    url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
    const w=new Worker(url);
    w.onmessage=e=>{
      const d=e.data,r=_zP.get(d?.id);
      if(!r)return;
      _zP.delete(d.id);
      if(d.err!=null)r.rej(new Error(d.err));
      else r.res({s:d.s,h:d.h,reused:d.reused});
    };
    w.onerror=w.onmessageerror=()=>{
      _zW=false;
      _zIV=-1;
      for(const r of _zP.values())r.rej(new Error('worker'));
      _zP.clear();
      w.terminate();
    };
    _zIV=-1;
    _zW=w;
  }catch(e){ _zW=false; }
  finally{ if(url)URL.revokeObjectURL(url); }
  return _zW;
}

// All pieces belong to the same turn. No second copy of a long career stays
// in the page, and a failure hands off to the synchronous save path.
function packPartsWorker(){
  const w=zWorker();
  if(!w)return null;
  const P=gKeys(), id=++_zN, ik=P.img?.keys||[], iv=P.img?.iv??-1;
  return new Promise((res,rej)=>{
    _zP.set(id,{res,rej});
    try{
      w.postMessage({id,head:1,keys:P.keys,first:P.first});
      for(let i=0;i<P.keys.length;i++){
        const k=P.keys[i];
        if(ik.includes(k))w.postMessage({id,img:1,k,iv,t:iv===_zIV?undefined:gText(P,i)});
        else w.postMessage({id,t:gText(P,i)});
      }
      w.postMessage({id,end:1});
      if(ik.length)_zIV=iv;
    }catch(e){
      try{ w.postMessage({id,cancel:1}); }catch(x){}
      _zP.delete(id);
      _zIV=-1;
      rej(e);
    }
  });
}
