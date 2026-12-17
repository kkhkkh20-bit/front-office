// A ball that stays in the park never rolls or is fielded behind the wall
// (cafe 12-17). `wall` is the fence radius in metres along this bearing from
// home plate. Points inside keep their exact position.
export function insideFence(x,z,wall,margin=1.2){
 const r=Math.hypot(x,z),limit=Math.max(0,wall-margin);
 if(!(r>limit)||!Number.isFinite(wall))return [x,z];
 const k=limit/r;
 return [x*k,z*k];
}
