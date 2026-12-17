/* Cafe 12-17: template photos matched to a player's race.
   FACE_RACE (00y_face_race_data.js, tools/gen-face-race-1217.py) tags every
   foreign photo (FACE17). Domestic sheets (FACE6) keep their authored tags
   through portraitPreset; the amateur sheets (FACE21) are all Korean.
   Identity rules: a saved photo never moves. Only people created after this
   version arrived (or every person of a new game) get a race-matched default.
   The marks are counter values recorded once per save; no RNG anywhere. */
const FACE_RACE_KEYS={a:'asian',w:'white',b:'brown',k:'black'};
// Person ID spaces: league players, overseas-created people (OVS_NID0),
// world players (WPS.nid0), overseas rosters (OVR.nid0), then school IDs.
const FACE_RACE_SPACES=[800001,2000001,3000001,30000000];
function faceRaceTag(family,c){
  if(family==='17'||family==='f17'){
    const ch=typeof FACE_RACE!=='undefined'&&FACE_RACE.f17[c];
    return ch?FACE_RACE_KEYS[ch.toLowerCase()]||'':'';
  }
  if(family==='6'||family==='p')return typeof portraitPreset==='function'&&FACE6.ids[c]?portraitPreset(c):'';
  if(family==='21'||family==='am')return typeof FACE21!=='undefined'&&FACE21.ids[c]?'asian':'';
  return '';
}
// Upper case in the table marks a weak measurement.
function faceRaceSure(family,c){
  if(family!=='17'&&family!=='f17')return true;
  const ch=typeof FACE_RACE!=='undefined'&&FACE_RACE.f17[c];
  return !!ch&&ch===ch.toLowerCase();
}
// The look the game shows for this person: an explicit edit first, then the
// base appearance (the same order as the broadcast's cAppearance).
function faceRaceWant(p){
  if(!p)return '';
  return cRaceKey(p.race)||cBaseRace(p);
}
function faceRaceMarks(g){
  return [g.nextId,g.ovsNid,g.wps?.nid,g.ovr?.nid].map(n=>Number.isSafeInteger(+n)&&+n>0?+n:0);
}
// Called at the save lifecycle boundary (foreign26Prepare), never on a read.
function faceRacePrepare(g,fresh=false){
  if(!g||g.raceFace)return;
  g.raceFace={v:1,from:fresh?[0,0,0,0]:faceRaceMarks(g)};
}
function faceRaceNew(id,g=G){
  if(typeof WORLD_BUILD!=='undefined'&&WORLD_BUILD)return false;
  const from=g?.raceFace?.from,n=+id;
  if(!Array.isArray(from)||!Number.isSafeInteger(n)||n<0)return false;
  const s=FACE_RACE_SPACES.findIndex(x=>n<x);
  return s>=0&&n>=from[s];
}
// tiers: candidate lists from the narrowest (nationality) to the whole
// catalogue. Returns the race-matching part of the first tier that has one,
// preferring confident tags when there are enough of them. null: no match.
function faceRacePool(p,tiers){
  const race=faceRaceWant(p);
  if(!race)return null;
  for(const tier of tiers){
    const match=tier.filter(c=>faceRaceTag('17',c)===race);
    if(!match.length)continue;
    const sure=match.filter(c=>faceRaceSure('17',c));
    return sure.length>=4?sure:match;
  }
  return null;
}
// The template a person shows right now, with its family, or null.
function faceRaceShown(p){
  try{
    const a=typeof portraitPlayerAddress==='function'?portraitPlayerAddress({...p,portraitReadOnly:true},true):null;
    if(!a)return null;
    const family=a.s==='f17'?'17':a.s==='p'?'6':a.s==='am'?'21':null;
    return family?{family,c:a.c,race:faceRaceTag(family,a.c)}:null;
  }catch(e){ return null; }
}
// Editor and the explicit re-pick button: the best race-matching template in
// the player's own template set F (cosmFace). Unused by teammates first,
// then the closest photo age, then a stable hash. Pure: no RNG, no writes.
function faceRaceBest(p,F,used){
  const race=faceRaceWant(p);
  if(!F||!race)return null;
  const ids=F.k==='6'?FACE6.ids:F.k==='17'?FACE17.ids:FACE21.ids,age=p.age||25;
  const L=F.L.filter(c=>faceRaceTag(F.k,c)===race);
  if(!L.length)return null;
  const score=c=>(used&&used[c]!=null?1000:0)+(faceRaceSure(F.k,c)?0:100)+Math.abs((ids[c].a||age)-age);
  return L.slice().sort((a,b)=>score(a)-score(b)||rngHash('face-race',p.id,a)-rngHash('face-race',p.id,b)||a-b)[0];
}
