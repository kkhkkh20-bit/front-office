const fs=require('node:fs'),path=require('node:path'),acorn=require('acorn');
module.exports=root=>{
  const pick=(file,names)=>{const s=fs.readFileSync(path.join(root,file),'utf8');return acorn.parse(s,{ecmaVersion:'latest'}).body.filter(n=>n.type==='FunctionDeclaration'&&names.includes(n.id.name)).map(n=>s.slice(n.start,n.end)).join('\n');};
  return '(()=>{const UI={it:{},open:{}},esc=x=>String(x??""),csec=(t,h)=>h,obTag=()=>"",coachStudyEntry=()=>"",avImg=()=>"",hiI=()=>"",opsPhoto=()=>"",OPS_OVS_ART={},tpal=()=>["#111","#222","#333","#444"],POSS={},legMeName=()=>"단장";\n'
    +fs.readFileSync(path.join(root,'src/ui/league/04_league_helpers.js'),'utf8')+'\n'
    +pick('src/ui/staff/34_staff.js',['axSec'])+'\n'
    +pick('src/ui/staff/84_overseas_details.js',['overseasProgramDetails'])+'\n'
    +pick('src/ui/career/66_team_card.js',['tcData'])+'\n'
    +pick('src/ui/media/19b_inbox_att.js',['ibStarMail','ibdPlayersIn'])+'\n'
    +'const ibdTxt=m=>(m.subj||"")+"\\n"+(m.body||"");return {UI,axSec,overseasProgramDetails,tcData,ibStarMail,ibdPlayersIn,stRank};})()';
};
