// Scratch static server: / -> built index.html, /mk/* -> this folder. Not shipped.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),port=+process.env.PORT||8731;
http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);
  const f=u==='/'?path.join(root,'index.html'):u.startsWith('/mk/')?path.join(__dirname,u.slice(4)):path.join(root,u);
  fs.stat(f,(e,s)=>{if(e||!s.isFile()){r.writeHead(404);return r.end();}
    const t={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.wasm':'application/wasm'}[path.extname(f)]||'application/octet-stream';
    r.writeHead(200,{'content-type':t,'cache-control':'no-store'});fs.createReadStream(f).pipe(r);});
}).listen(port,()=>console.log('ready '+port));
