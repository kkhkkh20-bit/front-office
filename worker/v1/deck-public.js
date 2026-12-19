/* Public game entities only. Never copy arbitrary properties from uploads or
   old stored bodies: a deck is not a career save or an account profile. */
const num=v=>typeof v==='number'&&Number.isFinite(v)?v:undefined;
const nums=(v,keys)=>{const o={};for(const k of keys){const n=num(v?.[k]);if(n!==undefined)o[k]=n;}return o;};
const scalar=(v,keys)=>{const o={};for(const k of keys){const n=v?.[k];if(typeof n==='number'&&Number.isFinite(n)||typeof n==='boolean')o[k]=n;else if(typeof n==='string')o[k]=n.slice(0,48);}return o;};
const POS=['C','1B','2B','3B','SS','LF','CF','RF','DH','P'];
export function publicDeck(e){
 if(!e||typeof e!=='object'||!Array.isArray(e.P)||e.P.length>40)return null;
 const x=scalar(e,['v','kind','name','year','seasons']);
 x.club=scalar(e.club,['city','nick','code','hue']);if(num(e.club?.tid)!==undefined)x.club.tid=e.club.tid;if(Array.isArray(e.club?.pal))x.club.pal=e.club.pal.slice(0,4).filter(c=>typeof c==='string'&&c.length<=64&&(/^#[0-9a-f]{3,8}$/i.test(c)||/^(?:rgb|hsl)a?\([\d.,%+\-\s/deg]+\)$/i.test(c)));
 x.mgr=scalar(e.mgr,['name','small','pen','youth','disc','tac','ego','rest','arm','dfn','eye','sty','voice']);
 if(num(e.mgr?.id)!==undefined)x.mgr.id=e.mgr.id;
 x.P=e.P.filter(p=>p&&typeof p==='object').map(p=>{const q=scalar(p,['id','name','age','isP','pos','th','bt','pot','inj','injOut','role','velo','delivery','vers','foreign','nat','addP','dt','fat','no','sal']);q.id=num(p.id);q.r=nums(p.r,['con','pow','eye','spd','def','vit','stf','ctl','sta']);if(p.pexp)q.pexp=nums(p.pexp,POS);if(p.pers)q.pers=nums(p.pers,['pro','amb','loy','temp','lead','ego','adapt','team']);if(p.st)q.st=nums(p.st,['y','f','g','gs','pa','avg','ops','hr','rbi','sb','wrc','outs','era','fip','w','l','sv','hld','so','war']);return q;}); /* 12-19 st: the player's career season line at registration (numbers only), shown in the ladder player window and roster */
 const ids=new Set(x.P.map(p=>p.id));
 x.ln=(Array.isArray(e.ln)?e.ln:[]).slice(0,9).filter(a=>Array.isArray(a)&&ids.has(a[0])&&POS.includes(a[1])).map(a=>[a[0],a[1]]);
 for(const k of ['bn','rot','pen'])x[k]=(Array.isArray(e[k])?e[k]:[]).slice(0,40).filter(id=>ids.has(id));
 x.bp={};for(const [k,v]of Object.entries(e.bp||{}))if(ids.has(+k)||ids.has(k))if(['cl','su','mr','lr'].includes(v))x.bp[k]=v;
 if(e.ovr)x.ovr=nums(e.ovr,['t','p','b']);return x;
}
export const SNAP_SQL=`CREATE TABLE IF NOT EXISTS ladder_deck_snapshots (
 player_id TEXT NOT NULL, lkey TEXT NOT NULL, body TEXT NOT NULL,
 edits INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL,
 PRIMARY KEY (player_id,lkey)
) WITHOUT ROWID`;
let ready=false;
export function resetSnapshots(){ready=false;}
export async function ensureSnapshots(db){if(ready)return true;try{await db.prepare(SNAP_SQL).run();ready=true;}catch(e){ready=false;}return ready;}
export function snapshotStmts(db,pid,key,e,edits,now){if(!e)return [];return [
 db.prepare('INSERT INTO ladder_deck_snapshots (player_id,lkey,body,edits,at) SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM players WHERE id=?)').bind(pid,key,JSON.stringify(e),Math.max(0,Math.min(999,edits|0)),now,pid),
 db.prepare('DELETE FROM ladder_deck_snapshots WHERE player_id=? AND lkey NOT IN (SELECT s.lkey FROM ladder_deck_snapshots s JOIN league_results r ON r.player_id=s.player_id AND r.lkey=s.lkey WHERE s.player_id=? ORDER BY r.id DESC LIMIT 3)').bind(pid,pid)
];}
