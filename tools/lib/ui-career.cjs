'use strict';
const fs=require('node:fs/promises');
const {gzipSync}=require('node:zlib');

// A single Playwright response is base64 encoded in the DevTools pipe.
// A 40-season JSON exceeds Chromium's 100 MiB message limit. Keep each
// response bounded and intercept it inside this page only.
const PART=16*1024*1024;
async function loadCareer(page,file){
  const input=await fs.readFile(file);
  const data=input[0]===31&&input[1]===139?input:gzipSync(input,{level:1});
  const parts=Math.ceil(data.length/PART);
  const prefix=new URL('/__career_test__/',page.url());
  if(prefix.hostname!=='127.0.0.1')throw Error('Expected the local UI test server');
  const pattern=prefix.href+'*';
  const send=async route=>{
    const i=Number(route.request().url().slice(prefix.href.length));
    if(!Number.isInteger(i)||i<0||i>=parts)return route.abort();
    await route.fulfill({contentType:'application/octet-stream',body:data.subarray(i*PART,(i+1)*PART)});
  };
  await page.route(pattern,send);
  try{
    await page.evaluate(async ({url,parts})=>{
      DEMO.on=false;
      const chunks=[];
      for(let i=0;i<parts;i++){
        const response=await fetch(url+i);
        if(!response.ok)throw Error('Cannot read career part '+i);
        chunks.push(await response.blob());
      }
      const plain=new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'));
      G=await new Response(plain).json();
    },{url:prefix.href,parts});
  }finally{await page.unroute(pattern,send);}
}
module.exports={loadCareer};
