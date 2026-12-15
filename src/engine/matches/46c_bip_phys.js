/* ===== Batted-ball physics (11-24, docs/plans/2026-11-24-bip-physics.md) =====
 Behind CAL.phys (06_game). Each ball in play gets exit velocity (EV), launch angle (LA) and spray; the flight/roll decides where and when it
 lands; the nine fielders (default depth, optional fs.align for the manager mode) race it with their own reaction, speed and range; the glove,
 arm and runner speed decide infield hits, double plays, tag-ups and extra bases. Type (GB/LD/FB/PU) is read from LA.
 RNG: bipResolve still runs the old draw sequence on the main stream (same number of R() calls as before) and seeds this model's own stream
 from it, so main R() call counts never change. Off during buildWorld (WORLD_BUILD), so a new-game world is identical to the old engine.
 Units: metres, seconds, m/s. x: toward 1B side, y: toward CF. Spray a: degrees, -45 = LF line, +45 = RF line (same as pbp r[19]). */
let BPH=0; /* physics on for the game being simulated (set by simGame0) */
const BP={la0:18,laPow:16,laBgb:4,laGb:3.4,laSd:22.6,laSdL:30,laCon:7,laCtl:150,
  ev0:39.15,evLa:18,evMisL:.006,evPow:4.2,evBab:32,pcCtl:1.6,ctl0:.512,ctlQ:.045,evGap:16,evSd:7,evSdH:4.6,evMis:.004,evMin:13,
  sp0:3,spPow:22,spH:5,spSd:23,spGB:6,spFB:-5,
  drag:.62,dragLa:.003,hang:.93,gbK:.85,gbF:6,chop:120,ldH:2.9,ofD:.775,bncL:.75,bncF:.7,pick:.55,cut:.5,gbO:.75,rly:.7,carom:5,
  reIF:.46,reIFf:.5,vIFf:7.4,reOF:.55,rRng:.002,vIF:5.0,vOF:7,vSpd:.02,vRng:.01,dvIF:1.6,dvOF:2.1,glIF:.75,glOF:1.0,
  run1:4.35,runB:3.75,runSpd:.006,lhb:.08,armIF:37,armOF:27,armK:.22,xfer:.5,piv:.5,relay:55,
  xb2:1.25,xb3:-.2,xbN:.22,advB:.25,advS:.42,tagB:-1.2,ifhS:.07,dpS:.12,hrK:.92,eNorm:{GB:1.25,LD:1,FB:.83,PU:.75},
  rRngI:.0004,vRngI:.002,vSpdI:.004,glI:.2,armKI:.044,gbA:2.5,dirt:29,vCh:6,vChPC:-.8,reCh:.42,reChPC:.7,cMax:8,chopL:-20,chopE:.35,chopV:.7,reP:.78,dvP:.9,ifHold:.25,reBat:.42};
/* 12-12 league offense calibration (docs/claude/calib-offense-1212.md): vIF 4.55 -> 5.0, hrK .97 -> .92.
   BIP hit share had drifted above the BABIP target by ~.012-.017 since 12-07: 8f5a47b97 cut the infield per-point gains to a fifth and moved reIF .42 -> .46 assuming
   a below-norm average infielder (league starters are ~+2 over norm, so they lost first step, arm and glove), and 73c1e4219 added situational alignments for every club.
   Raising the infield base speed restores ground-ball conversion (GB hit rate .285 -> ~.255) without touching the per-rating sensitivities; hrK trims HR/G to ~.93 (KBO 2024-26). */
const BASE_XY=[[0,0],[19.4,19.4],[0,38.8],[-19.4,19.4],[0,0]]; /* home, 1B, 2B, 3B, home */
const BP_POS={P:[18.4,0],C:[1.2,180],'1B':[33,34],'2B':[45,13],SS:[45,-13],'3B':[34,-33],LF:[0,-28],CF:[0,0],RF:[0,28]}; /* [r, a]; see bpOrigin for live outfield depths */
const BP_IDX={P:1,C:2,'1B':3,'2B':4,'3B':5,SS:6,LF:7,CF:8,RF:9};
const BP_OF={LF:1,CF:1,RF:1};
/* 12-07 infield sensitivities (cafe: SS OAA 52.9; replay showed the sim really converted ~5 extra outs per range point, about 3x real): for 1B/2B/3B/SS
   each rating point moves first step by rRngI s, top speed by vRngI m/s, foot speed point by vSpdI m/s, glove by glI of the old glove effect and arm by armKI m/s
   (all one fifth of the full-field values). reIF .42 -> .46: with the smaller per-point gaps the average (below-norm) infielder no longer loses .014 s and
   .2 m/s to his ratings, so his base first step is set back so league ground-ball conversion stays where it was. Outfield, pitcher and catcher unchanged. */
const BP_IF={'1B':1,'2B':1,'3B':1,SS:1};
const BCT={HIT:0,ROUTINE:1,RUNNING:2,DIVING:3,WALL:4,ROBBED:5,FIELDED:6,STOP:7,HR:8,OFFWALL:9}; /* catch / play type in the per-PA record */
const xyA=(r,a)=>{ const t=a*Math.PI/180; return [r*Math.sin(t),r*Math.cos(t)]; };
const dist2=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
function bpDim(park=PARK){ return park!=null&&G&&G.teams?stadDim(park):{lf:99,cf:122,rf:99,wl:3,wc:3,wr:3}; }
function fenceAt(D,a){ const t=Math.min(1,Math.abs(a)/45), ln=a<0?D.lf:D.rf; return D.cf+(ln-D.cf)*Math.pow(t,1.3); }
function wallAt(D,a){ const t=Math.min(1,Math.abs(a)/45), w=a<0?D.wl:D.wr; return (D.wc??3)+((w??3)-(D.wc??3))*t; }
/* fielder abilities, once per game side and fielder (WeakMap on the side object, never saved) */
const _bpAb=new WeakMap();
function bpArmRel(q,pos){ if(!q||pos==='P'||pos==='C')return 0; return (DEF_SPLIT?defBase(q,pos)+dsubRel(q,pos,'arm'):defAt(q,pos)+trt(q,'arm'))-(ERRN[pos]||DEF0); }
function bpAb(fs,pos){ let M=_bpAb.get(fs); if(!M){ M=new Map(); _bpAb.set(fs,M); } const q=fielderAt(fs,pos), key=pos+':'+(q?q.id:0)+':'+(playStylesOn()?1:0); let a=M.get(key); if(a)return a;
  const norm=pos==='P'?DEF0:(ERRN[pos]||DEF0); const dR=q?clamp(rngV(q,pos)-norm+(playStyleHas(q,'dive')?2.5:0),-30,30):0;
  a={q,pos,of:!!BP_OF[pos],dR,spd:q&&q.r&&q.r.spd!=null&&!q.isP?q.r.spd:45,arm:(BP_OF[pos]?BP.armOF:pos==='P'?30:BP.armIF)+(bpArmRel(q,pos)+(BP_OF[pos]&&playStyleHas(q,'arm')?3:0))*BP.armK,
    dRe:clamp((q?rngV(q,pos)-norm+(playStyleHas(q,'dive')?2.5:0):0)+(q&&pos!=='P'?reaOff(q):0),-30,30),gl:q?clamp(errV(q,pos,false)-norm-(playStyleHas(q,'dive')?1.5:0),-30,30):0,dp:q&&(pos==='SS'||pos==='2B')?clamp(dpV(q,pos)-norm,-30,30):0};
  const I=BP_IF[pos]; a.kR=I?BP.rRngI:BP.rRng; a.kV=I?BP.vRngI:BP.vRng; a.kS=I?BP.vSpdI:BP.vSpd; a.kG=I?BP.glI:1; if(I)a.arm=BP.armIF+(bpArmRel(q,pos)+(BP_OF[pos]&&playStyleHas(q,'arm')?3:0))*BP.armKI;
  M.set(key,a); return a; }
/* where each fielder starts: default depth, plus the manager-mode alignment hook fs.align={ifIn, dp, cin, ln, hrun, shift:-1..1 (toward pull side), of:+-m} (06m_mgr_mode mgAlign) */
// Fielders in the corners start a little closer to the alleys and the
// center fielder starts deeper. Distances are fractions of that park's
// fence. Use the same origin for the play, tactics preview and scorebook.
const BP_OUTFIELD={angle:26,corner:.75,center:.81,turn:1.75,line:30,recovery:.75,scatter:.45};
function bpOrigin(pos,D,priorClock=false){
  if(!BP_OF[pos])return BP_POS[pos];
  const current=!priorClock&&peOn(), cf=pos==='CF';
  const a=current&&!cf?(pos==='LF'?-1:1)*BP_OUTFIELD.angle:BP_POS[pos][1];
  const ratio=current?(cf?BP_OUTFIELD.center:BP_OUTFIELD.corner):BP.ofD;
  return [ratio*fenceAt(D,a),a];
}
function bpStart(fs,pos,D,side,priorClock=false){
  let [r,a]=bpOrigin(pos,D,priorClock); const A=fs&&fs.align;
  if(BP_OF[pos])r+=A&&A.of||0;
  if(A&&!BP_OF[pos]&&pos!=='P'&&pos!=='C'){ if(A.ifIn&&pos!=='1B'&&pos!=='3B')r-=8; else if(A.ifIn)r-=5; if(A.shift)a+=(side==='R'?-1:1)*A.shift*12; if(A.dp&&(pos==='SS'||pos==='2B')){ r-=2.5; a+=pos==='SS'?3:-3; } if(A.cin&&(pos==='1B'||pos==='3B'))r-=7; if(A.ln&&(pos==='1B'||pos==='3B'))a+=pos==='1B'?7:-7; if(A.hrun&&pos===(side==='R'?'2B':'SS')){ r-=6; a+=pos==='2B'?-9:9; } } /* manager mode (06m mgAlign): dp = double-play depth, cin = corners in, ln = guard the lines, hrun = a middle infielder breaks to cover 2B on the hit-and-run */
  if(pos==='C')return [0,-1.2];
  const F=fs?.gpPosition;
  if(!F||!BP_IF[pos]&&!BP_OF[pos])return xyA(r,a);
  const q=fielderAt(fs,pos);
  return bpTacticsStart(pos,r,a,F.active?F.axes:F.pick,q&&F.players?.[q.id],side);
}
function bpLegacyStart(pos,r,a,pick,x,side){
  if(pick==='in'&&BP_IF[pos])r-=pos==='SS'||pos==='2B'?10:7;
  if(pick==='dp'&&(pos==='SS'||pos==='2B')){ r-=3; a+=pos==='SS'?4:-4; }
  if(pick==='deep'&&BP_OF[pos])r+=7;
  if(pick==='left'||pick==='right'){
    const dir=pick==='left'?1:-1;
    if(BP_IF[pos])a+=dir*(pos==='SS'||pos==='2B'?10:5);
    else a+=dir*3;
  }
  if(x){ r+=x.d*(BP_OF[pos]?7:4); a+=x.a*(side==='R'?1:-1)*(BP_OF[pos]?5:7); }
  return xyA(r,clamp(a,-44,44));
}

function bpTacticsStart(pos,r,a,axes,x,side){
  if(typeof axes==='string')return bpLegacyStart(pos,r,a,axes,x,side);
  const middle=pos==='SS'||pos==='2B', corner=pos==='1B'||pos==='3B';
  const dir=side==='R'?-1:1, fifth=pos==='CF'&&axes.ia==='five';
  if(fifth){ r=42; a=0; }
  if(BP_IF[pos]||fifth){
    if(axes.id==='in')r-=middle||fifth?11:8;
    if(axes.id==='corners'&&corner)r-=8;
    if(axes.id==='back')r+=5;
    if(axes.id==='dp'&&middle){ r-=3; a+=pos==='SS'?4:-4; }
    if(axes.ia==='left'||axes.ia==='right')a+=(axes.ia==='left'?1:-1)*(middle?12:6);
    if(axes.ia==='partial')a+=dir*(middle?6:3);
    if(axes.ia==='five'&&middle)a+=pos==='SS'?-5:5;
    if(axes.sp==='line'&&corner)a+=pos==='1B'?8:-8;
    if(axes.sp==='bunt'&&corner)r-=8;
    if(axes.sp==='hold'&&(pos==='1B'||middle)){ r-=pos==='1B'?3:1; a+=pos==='1B'?3:pos==='SS'?2:-2; }
  }else if(BP_OF[pos]){
    if(axes.od==='deep')r+=8;
    if(axes.od==='in')r-=8;
    if(axes.oa==='left'||axes.oa==='right')a+=axes.oa==='left'?-7:7;
    if(axes.sp==='line'&&pos!=='CF')a+=pos==='LF'?-5:5;
    if(axes.ia==='five')a+=pos==='LF'?7:-7;
  }
  if(x){ r+=x.d*(BP_OF[pos]&&!fifth?7:4); a-=x.a*dir*(BP_OF[pos]&&!fifth?5:7); }
  return xyA(r,clamp(a,-44,44));
}
function bpFieldIn(fs){ return !!(fs.align?.ifIn||fs.gpPosition?.guardHome); }
/* distance a fielder covers in t seconds after contact (reaction, ~1 s to top speed) */
function bpReach(ab,t,fly){ const re=(ab.of?BP.reOF:fly?BP.reIFf:ab.pos==="P"?BP.reP:ab.pos==="C"?BP.reBat:BP.reIF)-ab.dRe*ab.kR; /* the pitcher reacts to a ground ball off his follow-through */ const tt=t-re; if(tt<=0)return 0; const v=(ab.of?BP.vOF:fly?BP.vIFf:BP.vIF)+(ab.spd-(ab.pos==="C"?42:55))*ab.kS+ab.dR*ab.kV; return tt<1?v*tt*tt/2:v*(tt-.5); }
function bpRunT(ab,d){ const re=(ab.of?BP.reOF:ab.pos==="P"||ab.pos==="C"?BP.reBat:BP.reIF)-ab.dRe*ab.kR, /* reIF .46 is the infielders' (12-07); the battery keeps .42 */  v=(ab.of?BP.vOF:BP.vIF)+(ab.spd-(ab.pos==="C"?42:55))*ab.kS+ab.dR*ab.kV; return re+(d<v/2?Math.sqrt(2*d/v):d/v+.5); }
function bpCatchP(m,ab,wall){ const dv=ab.of?BP.dvOF:ab.pos==='P'?BP.dvP:BP.dvIF; if(m>=1.5)return 1; if(m>=0)return clamp(.975+ab.gl*ab.kG*.0008,.95,.995)*(wall?.85:1); if(m<-dv)return 0; const k=1+m/dv; return clamp((.08+.72*k*k)*(1+ab.gl*ab.kG*.012),0,.92)*(wall?.6:1); }
/* flight: carry distance and hang time (simple drag factor), ground-ball travel time */
function bpCarry(v,la){ const t=la*Math.PI/180; return v*v*Math.sin(2*t)/9.8*(BP.drag+.0015*v+(30-la)*BP.dragLa)+1.2*Math.cos(t); } /* drag keeps ~2/3 of the vacuum carry; backspin lifts hard-hit balls a little more */
function bpHang(v,la){ return Math.max(.3,2*v*Math.sin(la*Math.PI/180)/9.8*BP.hang+.12); }
function bpGbV(v,la){ return v*Math.cos(la*Math.PI/180)*BP.gbK*(la<0?clamp(1+la/BP.chop,.5,1):1); }
function bpGbT(vg,s){ return s/vg*(1+s/(vg*BP.gbF)); }
/* 11-26 dribblers (cafe: a ball that died in front of the plate was a hit picked up by the left fielder): a roller also loses speed to the grass at about gbA m/s2,
   so a slow ball stops; near the stop that, not the bounce model, sets the time. sStop = where it dies; bpGbTs = time to reach s on the way there */
function bpGbStop(vg){ return vg*vg/(2*BP.gbA); }
function bpGbTs(vg,s){ const S=bpGbStop(vg), x=Math.min(s,S); return Math.max(bpGbT(vg,x),(vg-Math.sqrt(Math.max(0,vg*vg-2*BP.gbA*x)))/BP.gbA); }
const bpInDirt=pt=>Math.hypot(pt[0],pt[1]-BP_POS.P[0])<BP.dirt; /* the infield dirt circle around the mound (also the broadcast check's line) */
/* running in on a slow roller: a full charge (faster than the lateral first step); pitcher off the follow-through and catcher out of the crouch start later */
function bpChargeT(ab,d){ const pc=ab.pos==='P'||ab.pos==='C', re=(pc?BP.reChPC:BP.reCh)-ab.dRe*ab.kR, v=BP.vCh+(pc?BP.vChPC:0)+(ab.spd-(ab.pos==="C"?42:55))*ab.kS+ab.dR*ab.kV; return re+(d<v/2?Math.sqrt(2*d/v):d/v+.5); }
function bpRunner(p){ return clamp(((p&&p.r&&p.r.spd)||45),15,95); }
function bpBat1(b){ return BP.run1-(bpRunner(b)-50)*BP.runSpd-(b&&b.bt==='좌'?BP.lhb:0); }
const bpSig=x=>1/(1+Math.exp(-x));
/* EV / LA / spray from batter, pitcher and the matchup's in-play quality (babip already holds batter, pitcher, coaches, analysts, momentum) */
/* pitcher control = weak contact (check-sens '맞춰 잡기'): the old path turned the control part of the matchup BABIP into fewer hits almost 1:1, but EV alone
   carries only ~1/6 of a BABIP change. dq is that control part (BABIP units, ~0 for a league-average control pitcher): a fine-control pitcher (dq<0) gets more topped
   balls and pop-ups (wider LA spread), a wild one (dq>0) more balls just out of reach (lower catch chance). Only control: stuff keeps its K/HR role. */
function bpCtlQ(p){ return -(cc(p.r.ctl,0)-BP.ctl0)*BP.ctlQ; }
// Mix the actual contact point with the existing variation, before
// determining trajectory, carry or fielding. Pitch x,y use catcher view.
// A uniform 0..1 coordinate has SD 1/sqrt(12). Cap chased pitches at the
// edge and retain 96% of the random variance to keep the existing spread.
const BP_LOCATION=.2, BP_SCATTER=Math.sqrt(1-BP_LOCATION*BP_LOCATION);
function bpLocation(z,offset){
  return z*BP_SCATTER+BP_LOCATION*Math.sqrt(12)*clamp(offset,-.5,.5);
}
function bpDraw(b,p,babip,qb,qp,side,u,n,pitch){ const pw=cc(b.r.pow,0), cn=cc(b.r.con,0);
  const la=BP.la0+playStyleLa(b,p)+(pw-.5)*BP.laPow-hn('bgb',b.id)*BP.laBgb-gbT(p)*BP.laGb+(z=>z*((z<0?BP.laSdL:BP.laSd)-(cn-.5)*BP.laCon-Math.min(0,bpCtlQ(p))*BP.laCtl))(pitch?bpLocation(n(),.5-pitch.y):n()); /* split normal: a long tail of topped balls, a shorter one of pop-ups */
  const gap=((qb.d2||.2)+(qb.d3||.015))*((qp&&qp.x2)||1)-.215;
  let ev=BP.ev0+(pw-.5)*BP.evPow+(babip-LGP.babip)*BP.evBab+gap*BP.evGap; { const z=n(); ev+=z*(z>0?BP.evSdH:BP.evSd); } /* left-skewed: a long tail of weak contact, a short tail of barrels */ ev-=(la<BP.evLa?BP.evMisL:BP.evMis)*(la-BP.evLa)*(la-BP.evLa); /* squared-up contact peaks near 18 deg: topped grounders and pop-ups come off softer */ ev=Math.max(BP.evMin,ev);
  const pull=pullOf(b), preference=batterSprayPreference(pull)*6;
  const swing=pitch?bpLocation(n(),side==='R' ? .5-pitch.x : pitch.x-.5):n();
  const s=bpSpray(bpType(la),bpPhi(swing+((pw-.5)*BP.spPow+pull*BP.spH+preference)/BP.spSd)); /* 12-06 bip-dir: the same single draw, mapped through the type's real spray shape (pull>0); power and the player's pull trait shift it */
  return {ev,la:clamp(la,-75,85),a:side==='R'?-s:s}; }
/* 12-06 bip-dir (owner "실제 타구방향처럼", docs/claude/BIP-DIR-1206.md): spray share per 5-degree bin in the batter's frame, from the opposite-field line (-45) to the pull line (+45).
   Pull >15 / center / oppo <-15 at a neutral hitter: GB 58/28/13 (grounders pulled to the 3B-SS or 1B-2B side), LD 40/36/24, FB 32/38/30, PU 30/45/25
   (pull:oppo about 4.5 / 1.7 / 1.1 for GB / LD / FB, FanGraphs 2014 qualifiers 4.5 / 2.2 / 1.2).
   Inside each third the bins are tilted (hit and extra-base rate per bin, tools/measure-bip-dir-1206.cjs MICRO + BINS) so league BABIP and 2B/3B stay where they were with the
   unshifted default fielders: grounders lean to where the infielders stand, liners and flies to the alleys. */
const SPRAY_W={GB:[.4,2.1,3.3,2.5,2.1,2.6, 4.9,4.3,4.4,4.2,4.7,5.5, 9,8.3,11.5,15.4,10.7,3],LD:[1.2,2.4,3.8,4.4,4.8,7.4, 7.2,5.7,5.1,5,5.9,7, 10,7.3,7.7,6.8,5,3.2],
  FB:[1.8,3.2,4.7,5.7,6.8,7.7, 7.3,6.1,5.9,5.9,6,6.9, 7.5,7,6.2,5.2,3.8,2.3],PU:[2,3,4,5,5.5,5.5, 7,7.5,8,8,7.5,7, 6,6,5.5,5,4.5,3]};
const _bpSpC={}; function bpSpray(t,u){ let C=_bpSpC[t]; if(!C){ const w=SPRAY_W[t]||SPRAY_W.FB, T=w.reduce((a,x)=>a+x,0); C=[0]; for(const x of w)C.push(C[C.length-1]+x/T); _bpSpC[t]=C; }
  u=clamp(u,0,1); let i=0; while(i<C.length-2&&u>C[i+1])i++; const f=(u-C[i])/Math.max(1e-9,C[i+1]-C[i]); return clamp(-45+(i+clamp(f,0,1))*5,-44,44); } /* inverse CDF, linear inside a bin */
function bpPhi(z){ const t=1/(1+.2316419*Math.abs(z)), d=.3989423*Math.exp(-z*z/2), p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274)))); return z>0?1-p:p; } /* standard normal CDF */
/* home-run / wall-ball direction (12-06): the zone (pull/mid/oppo) comes from the main-stream pick; inside it the angle leans to the pull side so HRs split ~65/25/10 (real: mostly pulled). The fielder follows the angle */
// Use the same pitch and hitter terms as a normal ball in play. Bound
// the adjustment so the map is increasing and reaches both foul lines.
function bpDriveOffset(b,side,pitch){
  const pull=pullOf(b), inside=side==='R'? .5-pitch.x:pitch.x-.5;
  return clamp(bpLocation(0,inside)*BP.spSd+pull*BP.spH+batterSprayPreference(pull)*6,-18,18);
}
function bpZoneA(pos,side,u,offset=0){
  // Opposite and middle must meet. Ending the former at -12 made -11
  // unreachable for both homers and wall balls on either batting side.
  const seam=-10, z=pos==='CF'?'mid':(pos==='LF')===(side==='R')?'pull':'oppo';
  const r=z==='pull'?[16,44]:z==='mid'?[seam,26]:[-44,WORLD_WINTER>0?-12:seam];
  const a=r[0]+u*(r[1]-r[0]),s=a+offset*(1-(a/44)**2);
  return side==='R'?-s:s;
}
const bpOFAt=a=>Math.abs(a)<16?'CF':a<0?'LF':'RF';
const bpType=la=>la<10?'GB':la<25?'LD':la<50?'FB':'PU';
/* the whole play for one ball in play. Returns '1B'|'2B'|'3B'|'OUT' and fills LBIP (t,pos,side,fid,a,d,k,ph) */
function bpPlay(b,p,babip,qb,qp,fs,seed,priorClock=false,pitch){ return withRng(seed,()=>{ const u=()=>R(), n=()=>{ let s=0; for(let i=0;i<4;i++)s+=R(); return (s-2)*1.732; };
  const side=bipSide(b,p), D=bpDim(); let B=bpDraw(b,p,babip,qb,qp,side,u,n,pitch), t=bpType(B.la); let fd=fenceAt(D,B.a);
  if(t!=='GB'){ let k=0; while(bpCarry(B.ev,B.la)>fd-.5&&k++<5){ B=bpDraw(b,p,babip,qb,qp,side,u,n,pitch); t=bpType(B.la); fd=fenceAt(D,B.a); if(t==='GB')break; } } /* home runs are decided before (outcome): a ball in play stays in the park */
  const out=bpResolveBall(B,t,b,fs,D,fd,side,u,n,clamp(1-Math.max(0,bpCtlQ(p))*BP.pcCtl,.9,1),priorClock,t==='PU'&&!priorClock&&peOn()?seed:null); return out; }); }
/* Conditional on a playable ball. Uncaught fouls were sampled by pePA and
   repeat the count at two strikes. Here only a reachable catch can complete
   the PA in foul ground. Keep the same speed, launch angle, carry and hang
   time. A rejected candidate leaves the entire fair path's RNG untouched. */
function bpFoulPop(st,B,d,T,D,cq,seed){
  const sign=B.a<0?-1:1, pole=sign<0?D.lf:D.rf;
  if(d<1.6||d>pole-4)return null;
  const u=FrontOfficeCore.createSeededRandom(rngHash('foulPop',seed));
  // Near the plate a pop can go behind the catcher. Up either line the
  // available strip narrows towards the pole. Heights and angles are not
  // available in box scores. Calibrate only the catch rates by position
  // (2010–19, 11,140 foul outs / 497,556 PA, measure-contact-reference-1214).
  const near=clamp((22-d)/9,0,1), deep=clamp((d-49)/15,0,1);
  const rate=.36+.47*near-.11*deep;
  if(u()>=rate*(.68+.67*Math.abs(B.a)/45))return null;
  const strip=Math.min(10,d*.84,(pole-d)*.62);
  const width=1.35+u()*(strip-1.35);
  const a=sign*(d<14?54+122*u():45+Math.asin(width/d)*180/Math.PI);
  const point=xyA(d,a);
  if(Math.abs(Math.round(point[0]))<=Math.round(point[1]))return null;
  let best=null;
  for(const pos of sign<0?['C','3B','SS','LF','P']:['C','1B','2B','RF','P']){
    const f=st[pos];
    if(!f.ab.q||pos==='C'&&d>22)continue;
    const m=bpReach(f.ab,T,1)+(f.ab.of?BP.glOF:BP.glIF)-dist2(f.xy,point);
    if(m<0)continue;
    // The pitcher yields. A shorter route helps, with extra priority
    // for a middle infielder calling off a corner on a high pop.
    const priority=pos==='SS'||pos==='2B'?1.85:1;
    const score=pos==='P'?-1:(m+1)*priority*Math.sqrt(u());
    if(!best||score>best.score)best={pos,m,score};
  }
  if(!best||u()>=bpCatchP(best.m,st[best.pos].ab,false)*cq)return null;
  return {a,point,pos:best.pos,ct:best.m<1.5?BCT.RUNNING:BCT.ROUTINE};
}
function bpResolveBall(B,t,b,fs,D,fd,side,u,n,cq,priorClock=false,popSeed=null){ /* cq: catch-chance factor from the pitcher's control (bpCtlQ) */ const v=B.ev, a=B.a, la=B.la, dir=xyA(1,a); const POS=['P','C','1B','2B','3B','SS','LF','CF','RF'];
  const fifth=fs.gpPosition?.axes?.ia==='five';
  const liveOF=!priorClock&&peOn();
  const st={}; for(const q of POS)st[q]={ab:bpAb(fs,q),xy:bpStart(fs,q,D,side,priorClock)};
  if(fifth){
    const cf=st.CF.ab;
    st.CF.ab={...cf,of:false,arm:BP.armIF+bpArmRel(cf.q,'CF')*BP.armKI,kR:BP.rRngI,kV:BP.vRngI,kS:BP.vSpdI,kG:BP.glI};
  }
  const infield=fifth?['P','3B','1B','SS','2B','CF']:['P','3B','1B','SS','2B'];
  const shallow=fifth?['C','P','1B','3B','SS','2B','CF']:['C','P','1B','3B','SS','2B'];
  const outfield=fifth?['LF','RF']:['LF','CF','RF'];
  const rec={t,ev:B.ev,la,a,ct:BCT.HIT,pos:null,fx:0,fy:0,lx:0,ly:0,T:0,tp:0,rp:null,arm:30,tg:0,tm:0,ifh:0,eM:1,out:false};
  const fin=(pos,o)=>{ const f=st[pos]; rec.pos=pos; rec.fx=f.xy[0]; rec.fy=f.xy[1]; rec.arm=f.ab.arm; rec.res=o; return rec; };
  if(t==='GB'){ const vg=bpGbV(v,la), th=la<BP.chopL?2*BP.chopE*v*Math.sin(-la*Math.PI/180)/9.8:0, dh=th*v*Math.cos(la*Math.PI/180)*BP.chopV, sS=dh+bpGbStop(vg), Sp=[sS*dir[0],sS*dir[1]];
    /* a ball topped into the ground takes one high hop first (th s in the air, dh m out: the 'Baltimore chop'), then rolls at vg; sS = where it dies */ /* infielders in the order the ball reaches them */
    const b1=BASE_XY[1], tOutAt=(q,f,pt,tf,save=false)=>{
      const dB=dist2(pt,b1),transfer=BP.xfer-f.ab.gl*f.ab.kG*.004;
      if(priorClock||WORLD_BUILD>0)return q==='1B'&&dB<14?tf+.25+dB/7.2:tf+transfer+dB/f.ab.arm;
      const first=fdFirstRoute({pos:q,tp:tf,rp:pt,arm:f.ab.arm,la},b,fs?.cur,transfer);
      if(save)rec.first={...first,look:bpFieldIn(fs)?BP.ifHold:0};
      return tf+first.delay;
    };
    const tR=bpBat1(b)+(la<-15?.1:0);
    const field=(q,pt,tf,m)=>{ const f=st[q]; rec.lx=pt[0]; rec.ly=pt[1]; rec.T=tf; rec.ct=m<0?BCT.STOP:BCT.FIELDED; /* throw to first: the first baseman takes it himself near the bag (or flips to the pitcher) */
      const dB=dist2(pt,b1), tOut=tOutAt(q,f,pt,tf+(bpFieldIn(fs)?BP.ifHold:0),true); /* infield in (runner on third): he looks the runner back before the throw to first (rec.tp, the time he has the ball, is unchanged) */ rec.tg=1; rec.tm=tR-tOut; rec.tp=tf; rec.rp=pt; rec.eM=(m<0?1.9:m<1?1.25:.85)*(1+Math.max(0,dB-28)/45);
      if(u()<bpSig(rec.tm/BP.ifhS)){ rec.out=true; return fin(q,'OUT'); } rec.ifh=1; return fin(q,'1B'); };
    if(bpInDirt(Sp)){ /* a slow roller that dies on the infield (dribbler, swinging bunt, topped ball): whoever gets to it first (catcher, pitcher or a charging infielder) picks it up;
       on the way he takes it rolling where he can, else he waits for it or picks it up where it stopped. Never an outfielder */
      const tAt=s=>th+bpGbTs(vg,Math.max(0,s-dh)), tS=tAt(sS); let bq=null,bt=1e9,bpt=null,bm=0;
      for(const q of shallow){ const f=st[q]; let tq=1e9,pq=null,mq=0; /* the catcher takes only what he meets within cMax of the plate */
        for(let s=Math.max(1,Math.floor(dh*.8));s<Math.min(sS,q==='C'?BP.cMax:99);s+=1){ const pt=[s*dir[0],s*dir[1]], tb=s<dh?th:tAt(s), /* coming down off the hop, or rolling */ d=Math.max(0,dist2(f.xy,pt)-BP.glIF), tr=q==='C'||Math.hypot(pt[0],pt[1])<Math.hypot(f.xy[0],f.xy[1])-2?bpChargeT(f.ab,d):bpRunT(f.ab,d); /* charging in, or moving across */ if(tr<=tb){ tq=tb; pq=pt; mq=Math.min(1.5,(tb-tr)*3); break; } }
        if(!pq){ if(q==='C'&&sS>BP.cMax)continue; const tr=bpChargeT(f.ab,Math.max(0,dist2(f.xy,Sp)-BP.glIF*.5)); tq=Math.max(tS,tr)+.15; pq=Sp; mq=1.5; } /* bare-hand pickup of a dead ball */
        if(tq<bt){ bt=tq; bq=q; bpt=pq; bm=mq; } }
      let tf=bt; if(u()>=Math.min(1,bpCatchP(bm,st[bq].ab,false)*cq)){ tf+=.8; bm=-1; } /* bobbled: he still has it, but the throw is late */
      return field(bq,bpt,tf,bm); }
    const IF=infield.map(q=>{ const f=st[q], proj=f.xy[0]*dir[0]+f.xy[1]*dir[1]; return {q,f,proj}; }).filter(x=>x.proj>-2).sort((x,y)=>x.proj-y.proj);
    for(const {q,f,proj} of IF){ const sMax=q==='P'?24:52; let best=-99,bs=0,bt=1e9; /* earliest feasible intercept that gives the quickest out; else the closest dive */
      for(let s=3;s<=Math.min(sMax,proj+9);s+=2.5){ const pt=[s*dir[0],s*dir[1]], tb=bpGbT(vg,s), m=bpReach(f.ab,tb)+BP.glIF-dist2(f.xy,pt);
        if(m>=0){ const to=tOutAt(q,f,pt,tb+(m<1?.2:0)); if(bt>1e8||to<bt){ bt=to; best=Math.max(m,best<0?m:best); bs=s; best=m; } } else if(bt>1e8&&m>best){ best=m; bs=s; } }
      if(best<-(q==='P'?BP.dvP:BP.dvIF))continue; const pc=Math.min(1,bpCatchP(best,f.ab,false)*cq); if(u()>=pc)continue; /* got a glove on it, or dove and missed: the ball goes on */
      const pt=[bs*dir[0],bs*dir[1]], tf=bpGbT(vg,bs)+(best<0?.85:best<1?.2:0); return field(q,pt,tf,best); }
    /* through the infield: the outfielder who can get to its path first cuts it off (or picks it up where it stops on the grass) */
    const s0=Math.min(40,sS), c=bpChase(st,outfield,dir,s0,s0<40?bpGbTs(vg,s0):bpGbT(vg,40),vg*BP.gbO,fd,u,sS,false,liveOF); rec.lx=c.pt[0]; rec.ly=c.pt[1]; rec.T=c.tb; rec.tp=c.tp; rec.rp=c.pt; if(c.wall)rec.ct=BCT.OFFWALL; fin(c.q,null); rec.res=bpExtra(rec,st[c.q].ab,b,u,n,priorClock); return rec; }
  /* in the air */
  const carry=bpCarry(v,la), T=bpHang(v,la), land=Math.min(carry,fd-.4), Lp=[land*dir[0],land*dir[1]], wall=carry>=fd-4; rec.T=T; rec.lx=Lp[0]; rec.ly=Lp[1];
  if(popSeed!=null){
    const foul=bpFoulPop(st,B,land,T,D,cq,popSeed);
    if(foul){
      rec.foul=true;rec.a=foul.a;rec.rp=foul.point;
      [rec.lx,rec.ly]=foul.point;rec.tp=T;rec.ct=foul.ct;rec.out=true;
      return fin(foul.pos,'OUT');
    }
  }
  if(t==='LD'){ /* infielders snag liners they can reach before the ball gets over them */
    const th=la*Math.PI/180, vx=v*Math.cos(th);
    for(const q of infield){ const f=st[q], proj=f.xy[0]*dir[0]+f.xy[1]*dir[1]; if(proj<3||proj>carry)continue; const tc=proj/vx*(1+proj/400), h=1+proj*Math.tan(th)-9.8*tc*tc/2;
      if(h>BP.ldH)continue; const lat=Math.abs(f.xy[0]*dir[1]-f.xy[1]*dir[0]), m=bpReach(f.ab,tc)+BP.glIF+.3-lat; if(m<-BP.dvIF)continue;
      if(u()<Math.min(1,bpCatchP(m,f.ab,false)*cq)*.97){ rec.ct=m<0?BCT.DIVING:BCT.ROUTINE; rec.T=tc; rec.lx=proj*dir[0]; rec.ly=proj*dir[1]; rec.tp=tc; rec.rp=[rec.lx,rec.ly]; rec.eM=m<0?1.6:.6; rec.out=true; return fin(q,'OUT'); } } }
  let bq=null,bm=-99; for(const q of ['P','C','1B','2B','3B','SS','LF','CF','RF']){ const f=st[q]; if(q==='C'&&(t!=='PU'||land>30))continue; /* the catcher takes pop-ups only (the broadcast draws catcher plays behind the plate) */ if(q==='P'&&t!=='PU')continue; const m=bpReach(f.ab,T,1)+(f.ab.of?BP.glOF:BP.glIF)-dist2(f.xy,Lp)+(f.ab.of&&land>50?.4:0)+(q==='CF'&&!fifth?.25:0); if(m>bm){ bm=m; bq=q; } }
  const f=st[bq], pc=Math.min(1,bpCatchP(bm,f.ab,wall)*cq); rec.tp=T; rec.rp=Lp;
  if(u()<pc){ rec.ct=wall&&bm<1.5?BCT.WALL:bm>=1.5?BCT.ROUTINE:bm>=0?BCT.RUNNING:BCT.DIVING; rec.eM=rec.ct===BCT.ROUTINE?.75:rec.ct===BCT.RUNNING?1.3:2.1; rec.out=true; return fin(bq,'OUT'); }
  /* falls in: it skips on along its line and the fielder who can get to its path first picks it up (or it reaches the wall) */
  const vh=v*Math.cos(la*Math.PI/180), v0=Math.max(3,vh*(t==='LD'?BP.bncL:t==='PU'?.15:BP.bncF)), sB=land+bpGbStop(v0);
  if(bpInDirt(Lp)){ /* dropped on the infield (11-26): the infielders, pitcher and catcher race it along the dirt; picked up there it is an infield single */
    const ci=bpChase(st,shallow,dir,land,T,v0,fd,u,sB,1);
    if(!ci.wall&&bpInDirt(ci.pt)){ rec.rp=ci.pt; rec.tp=ci.tp; rec.tg=1; rec.tm=bpBat1(b)-(ci.tp+BP.xfer+dist2(ci.pt,BASE_XY[1])/st[ci.q].ab.arm); rec.ifh=1; fin(ci.q,'1B'); return rec; } }
  const dy=dir[1]*BP_POS.P[0], sx=dy+Math.sqrt(dy*dy-BP_POS.P[0]*BP_POS.P[0]+BP.dirt*BP.dirt), s0=bpInDirt(Lp)?Math.max(land,sx):land; /* outfielders take it only once it is on the grass */
  const c=bpChase(st,outfield,dir,s0,T+(s0>land?bpGbT(v0,s0-land):0),v0,fd,u,sB,false,liveOF);
  if(carry>=fd-1.5||c.wall)rec.ct=BCT.OFFWALL; rec.rp=c.pt; rec.tp=c.tp; fin(c.q,null); rec.res=bpExtra(rec,st[c.q].ab,b,u,n,priorClock); return rec; }
/* chase a rolling ball from s0 (time t0, speed v0) along dir: earliest point a fielder reaches before the ball; else the wall (carom) */
// Time to turn after a running pickup. A player coming toward the
// infield can throw in stride. For a player running away, time already
// spent waiting for the ball counts toward the turn.
function bpGather(f,pt,tb,arrival){
  const from=f.xy, aim=BASE_XY[2], len=dist2(from,pt)*dist2(aim,pt);
  if(!len)return 0;
  const away=((pt[0]-from[0])*(pt[0]-aim[0])+(pt[1]-from[1])*(pt[1]-aim[1]))/len;
  return clamp((1+away)*.5,0,1)*Math.max(0,BP_OUTFIELD.turn-Math.max(0,tb-arrival));
}
function bpChase(st,qs,dir,s0,t0,v0,fd,u,sS,fast,liveOF=false){
  const sE=sS!=null?Math.min(fd-1,sS):fd-1;
  for(let s=s0;s<sE;s+=3){ const pt=[s*dir[0],s*dir[1]], tb=t0+bpGbT(v0,s-s0); let bq=null,br=1e9; for(const q of qs){ const x=bpRunT(st[q].ab,dist2(st[q].xy,pt)); if(x<=tb-BP.cut&&x<br){ bq=q; br=x; if(!fast&&!liveOF)break; } }
    if(bq)return {q:bq,pt,tb,tp:tb+BP.pick+(liveOF?bpGather(st[bq],pt,tb,br):0)};
  }
  if(sE<fd-1){ const pt=[sE*dir[0],sE*dir[1]], tb=sE>s0?t0+bpGbT(v0,sE-s0):t0; let bq=qs[0], bt=1e9; for(const q of qs){ const x=bpRunT(st[q].ab,dist2(st[q].xy,pt)); if(x<bt){ bt=x; bq=q; } } return {q:bq,pt,tb,tp:Math.max(tb,bt)+BP.pick+(liveOF?bpGather(st[bq],pt,tb,bt):0)}; } /* it died on the grass */
  // The ball reaches the fence first. The fielders race to the rebound
  // point. The first to get there must still wait for the carom.
  const wall=fd-1, back=[(wall-BP.carom)*dir[0],(wall-BP.carom)*dir[1]];
  const pt=liveOF?back:[wall*dir[0],wall*dir[1]], tb=t0+bpGbT(v0,Math.max(0,wall-s0));
  let bq=qs[0], bt=1e9;
  for(const q of qs){
    const x=bpRunT(st[q].ab,dist2(st[q].xy,pt));
    if(x<bt){bt=x;bq=q;}
  }
  // Less room to turn next to the foul line. Reuse the single carom
  // draw for uncertainty in the pickup, including difficult corners.
  const roll=u(), gap=(back[1]-Math.abs(back[0]))*Math.SQRT1_2;
  const corner=clamp(1-gap/BP_OUTFIELD.line,0,1);
  const delay=liveOF ? .5*roll+BP_OUTFIELD.recovery*corner*(.25+1.5*roll):.3*roll;
  return {q:bq,pt:back,tb,tp:Math.max(tb+.5,bt)+BP.pick+delay,wall:true};
}
/* A hit's length is measured against the ordinary return to the infield.
   Only bpAdv evaluates a contested tag, where the fielder may bypass the cutoff. */
function bpExtra(rec,ab,b,u,n,priorClock=false){ const t1=bpBat1(b), bt=BP.runB-(bpRunner(b)-50)*BP.runSpd; const thr=k=>{ const d=dist2(rec.rp,BASE_XY[k]); return rec.tp+d/ab.arm+fdThrowDelay(rec,k,d,priorClock?null:ab.q,false,'return')+.12; };
  const scatter=!priorClock&&peOn()?BP_OUTFIELD.scatter:BP.xbN;
  const m3=thr(3)-(t1+2*bt+.25), m2=thr(2)-(t1+bt+.1); if(m3>BP.xb3+n()*scatter){ rec.tg=3; rec.tm=-m3; return '3B'; } if(m2>BP.xb2+n()*scatter){ rec.tg=2; rec.tm=-m2; return '2B'; } return '1B'; }
/* runner decisions the engine asks about (06_game advanceRunner): the chance the send is favourable, from runner time vs throw time */
function bpAdv(L,r,from,to,outs,thrower=null,withoutArm=false){ const K=L&&L.k; if(!K||!K.rp)return null; const bt=BP.runB-(bpRunner(r)-50)*BP.runSpd, tgt=BASE_XY[to], d=dist2(K.rp,tgt);
  let tRun, tThr;
  if(K.out){ if(K.t==='GB'){ tRun=.3+(to-from)*bt*.98-(from===3?.35:.2); /* runner goes on contact */
      if(from===2&&!(L.pos==='3B'||L.pos==='SS'||L.pos==='P')){ const d1=dist2(K.rp,BASE_XY[1]); tThr=K.tp+BP.xfer+d1/K.arm+.25+38.8/BP.armIF+.15; } /* ball to the right side: the out is taken at first, then the throw across */
      else tThr=K.tp+BP.xfer+d/K.arm+.15; }
    else { tRun=K.T+(to-from)*bt*.97; tThr=K.T+(K.ct===BCT.DIVING?1.0:K.ct===BCT.RUNNING?.4:K.ct===BCT.WALL?.6:.15)+d/K.arm+fdThrowDelay(K,to,d,thrower,withoutArm)+.15; } } /* tag-up */
  else { const delay=outs===2?.1:K.t==='GB'?.15:K.t==='LD'?.45:Math.min(1.6,K.T*.4); tRun=delay+(to-from)*bt+(to-from-1)*.15-(from===1?.25:from===2?.45:.3); tThr=K.tp+d/K.arm+fdThrowDelay(K,to,d,thrower,withoutArm)+.15; }
  const m=tThr-tRun; (L.rn||(L.rn=[])).push([from,to,Math.round(m*10)]); return clamp(bpSig((m-(K.out&&K.t!=='GB'?BP.tagB:BP.advB))/BP.advS),.01,.99); }
/* double play on a ground ball fielded cleanly by an infielder: feed to second, pivot, relay to first vs the batter */
function bpDP(L,r1,b,fs){ const K=L&&L.k; if(!K||K.t!=='GB'||!K.rp||K.ifh)return 0; if(K.ct===BCT.STOP)return .04; const pos=L.pos; const b2=BASE_XY[2], d2=dist2(K.rp,b2);
  const piv=pos==='SS'||pos==='3B'||pos==='P'||pos==='C'?'2B':'SS'; const pa=bpAb(fs,piv), fa=bpAb(fs,pos);
  const self=(pos==='SS'||pos==='2B')&&d2<7; const tFeed=K.tp+(self?d2/6.5:BP.xfer-fa.dp*.004+d2/(pos==='CF'&&fs.gpPosition?.axes?.ia==='five'?K.arm:fa.arm)); const tPiv=self?.4:BP.piv-pa.dp*.006; const tOut=tFeed+tPiv+27.4/(self?fa.arm:pa.arm);
  const m=bpBat1(b)-tOut; return clamp(bpSig(m/BP.dpS)*.96,0,.96); }
/* fielder's choice share among non-DP force grounders: lead-runner out when the feed to second is quick */
function bpFC(L,fs){ const K=L&&L.k; if(!K||!K.rp)return FC_GB; const d2=dist2(K.rp,BASE_XY[2]); return clamp(.55-d2/80+(K.ct===BCT.STOP?-.15:0),.05,.6); }
/* home run trajectory (the HR itself is decided in outcome); a ball just over a low wall can be robbed by a rangy outfielder */
/* the outfielder who plays a ball over/off the wall at spray a: with 5인 내야 the center fielder is in the infield, so the nearer corner outfielder takes center */
function bpOFFor(fs,a){ const zone=bpOFAt(a); return fs?.gpPosition?.axes?.ia==='five'&&zone==='CF'?(a<0?'LF':'RF'):zone; }
function bpHRBall(L,fs,seed,priorClock=false,offset=0){ return withRng(seed,()=>{ const D=bpDim(), side=L.side; const a=clamp(bpZoneA(L.pos,side,R(),offset),-44,44), pos=bpOFFor(fs,a), fd=fenceAt(D,a), over=-Math.log(1-R()*.999)*11, d=fd+over;
  const la=22+R()*14; let v=40; for(let i=0;i<4;i++){ const c=bpCarry(v,la); v*=Math.sqrt(d/c); } const rec={t:'FB',ev:v,la,a,ct:BCT.HR,pos,T:bpHang(v,la),lx:0,ly:0,fx:0,fy:0,tg:0,tm:0,ifh:0,rp:null,arm:30};
  const P=xyA(d,a); rec.lx=P[0]; rec.ly=P[1]; if(fs&&BP_OF[pos]){ const ab=bpAb(fs,pos), st=bpStart(fs,pos,D,side,priorClock); rec.fx=st[0]; rec.fy=st[1]; const W=xyA(fd-.5,a);
    const m=bpReach(ab,rec.T)+BP.glOF-dist2(st,W); if(over<1.2&&wallAt(D,a)<=3.6&&m>0&&R()<clamp(.3+ab.dR*.012,.05,.6)){ rec.ct=BCT.ROBBED; rec.lx=W[0]; rec.ly=W[1]; rec.rp=W; rec.tp=rec.T; rec.arm=ab.arm; rec.out=true; rec.eM=.5; } }
  return rec; }); }
/* wall double in a deep park (outcome's park check): the ball hits the wall */
function bpWallBall(L,fs,seed,priorClock=false,offset=0){ return withRng(seed,()=>{ const D=bpDim(); const a=clamp(bpZoneA(L.pos,L.side,R(),offset),-44,44), fd=fenceAt(D,a), la=20+R()*12; let v=40; for(let i=0;i<4;i++)v*=Math.sqrt((fd+2)/bpCarry(v,la)); const P=xyA(fd-.5,a);
  const pos=bpOFFor(fs,a),start=fs&&WORLD_BUILD<=0?bpStart(fs,pos,D,L.side,priorClock):[0,0];
  return {t:'FB',ev:v,la,a,ct:BCT.OFFWALL,pos,T:bpHang(v,la)*.9,lx:P[0],ly:P[1],fx:start[0],fy:start[1],tg:2,tm:0,ifh:0,rp:xyA(fd-6,a),arm:BP.armOF,tp:bpHang(v,la)*.9+1.0}; }); }
/* LBIP from a physics record. ph = compact per-PA record kept in pbp r[20]:
   [EV km/h, LA deg, spray deg, hang/ball time x10, land-or-fielded x, y (m), fielder 1-9, play type CT, fielder start x, y, throw target base, throw margin x10 (runner - ball, + = out), infield hit 1/0] (+ runner margins appended at r[20][13]) */
function bpLBIP(rec,side,fs,b){ const D=bpDim(), fd=fenceAt(D,rec.a), dd=Math.hypot(rec.lx,rec.ly); const R1=x=>Math.round(x);
  const ph=[R1(rec.ev*3.6),Math.floor(rec.la) /* floor keeps the GB/LD/FB/PU bucket of bpType */,R1(rec.a),R1((rec.T||0)*10),R1(rec.lx),R1(rec.ly),BP_IDX[rec.pos]||0,rec.ct,R1(rec.fx),R1(rec.fy),rec.tg||0,R1((rec.tm||0)*10),rec.ifh?1:0];
  return {t:rec.t,pos:rec.pos,side,fid:(fielderAt(fs,rec.pos)||{}).id??null,a:R1(rec.a),d:R1(dd/fd*100),k:rec,ph}; }
