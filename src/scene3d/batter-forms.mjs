// Batters share a contact frame. Everything before the plant and after the
// release of the top hand is free to vary. Values use the unmirrored rig:
// +X toward the pitcher, +Z toward the plate, distances in metres.
export const battingForms=[
 {key:'classic',swing:0,front:.392,open:.013,toe:.16,sink:0,coil:.008,
  hands:[.008,.007,0],barrel:[-.42,.84,-.36],wag:.095,tempo:7.1,kick:.207,draw:.19,finish:.07},
 {key:'upright',swing:1,front:.274,open:-.035,toe:.08,sink:.029,coil:-.058,
  hands:[-.048,.107,-.052],barrel:[-.10,.989,-.10],wag:.049,tempo:5.1,kick:.391,draw:.237,finish:.18},
 {key:'spread',swing:2,front:.527,open:.023,toe:.114,sink:-.101,coil:-.091,
  hands:[-.027,-.093,.026],barrel:[-.693,.536,-.53],wag:.057,tempo:8.3,kick:.051,draw:.067,finish:-.17},
 {key:'open',swing:1,front:.394,open:-.239,toe:.477,sink:-.048,coil:.18,
  hands:[-.096,.04,-.016],barrel:[-.308,.56,-.773],wag:.117,tempo:6.8,kick:.313,draw:.281,finish:.135},
 {key:'closed',swing:0,front:.338,open:.149,toe:-.07,sink:-.022,coil:-.13,
  hands:[-.062,-.048,-.015],barrel:[-.8,.562,-.217],wag:.116,tempo:5.7,kick:.152,draw:.098,finish:-.052},
 {key:'pendulum',swing:2,front:.43,open:-.119,toe:.34,sink:-.059,coil:.078,
  hands:[.058,.018,.042],barrel:[-.045,.946,-.329],wag:.243,tempo:8.1,kick:.114,draw:.133,finish:-.10}
];
// A transfer, a different pitcher and a seek must all keep the same form.
// Some school and exhibition rosters also use non-numeric identifiers.
export function battingForm(id,motion){
 let h=2166136261;
 for(const ch of String(id??0))h=Math.imul(h^ch.charCodeAt(0),16777619);
 h=Math.imul(h^(h>>>16),0x7feb352d);
 const base=battingForms[((h^(h>>>15))>>>0)%battingForms.length];
 if(!motion)return base;
 const speed=motion.tempo||0,bat=motion.bat||0;
 return {...base,tempo:base.tempo*(1+.16*speed),wag:base.wag*(1+.29*speed),
   hands:[base.hands[0],base.hands[1]+bat*.031,base.hands[2]],
   kick:base.kick*(1+.13*bat),finish:base.finish+.117*bat,
   draw:base.draw*(1+.10*bat),coil:base.coil+.034*bat};
}
