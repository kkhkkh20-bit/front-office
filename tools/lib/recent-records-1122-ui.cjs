const fs=require('node:fs'),path=require('node:path'),acorn=require('acorn');
module.exports=root=>{
  const pick=(file,names)=>{const s=fs.readFileSync(path.join(root,file),'utf8');return acorn.parse(s,{ecmaVersion:'latest'}).body.filter(n=>n.type==='FunctionDeclaration'&&names.includes(n.id.name)).map(n=>s.slice(n.start,n.end)).join('\n');};
  return '(()=>{const UI={rsea:"w1"},esc=x=>String(x??""),statY=()=>G.year,flBox=()=>"",rseaRecent=()=>({w1:["w1",7],w2:["w2",14],m1:["m1",30]})[UI.rsea]||null;\n'
    +pick('src/ui/players/36_roster_tab.js',['glLine','rline','rSeaY','carLine','rstat'])+'\n'
    +pick('src/ui/league/16_league.js',['flGameRow'])+'\n'
    +'return {UI,glLine,rline,rstat,flGameRow};})()';
};
