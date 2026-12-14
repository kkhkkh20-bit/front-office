import {
 BackSide,BoxGeometry,BufferGeometry,Color,DataTexture,DoubleSide,Float32BufferAttribute,Group,
 InstancedMesh,LinearFilter,Mesh,MeshBasicMaterial,Object3D,PlaneGeometry,RedFormat,
 RepeatWrapping,ShaderMaterial,SphereGeometry
} from 'three';

// Local, deterministic detail. Never consume the saved world's random stream.
const fract=x=>x-Math.floor(x);
const noise=x=>fract(Math.sin(x*137.6752+33.4391)*24713.7518);
function cloudMap(){
 const data=new Uint8Array(128*128);
 for(let i=0;i<data.length;i++)data[i]=Math.floor(noise(i)*256);
 const map=new DataTexture(data,128,128,RedFormat);
 map.magFilter=map.minFilter=LinearFilter;map.wrapS=map.wrapT=RepeatWrapping;
 map.needsUpdate=true;return map;
}
function sky(s,group,owned){
 const map=cloudMap();s.ownedTextures.push(map);
 const material=new ShaderMaterial({
  side:BackSide,depthWrite:false,toneMapped:false,
  uniforms:{
   clouds:{value:map},daylight:{value:s.day?1:0},
   topColor:{value:new Color(s.day?'#286ab2':'#030b1f')},
   edgeColor:{value:new Color(s.day?'#cae4e9':'#4e5682')},
   air:{value:new Color(s.day?'#6ea8d9':'#172652')}
  },
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=p.xyww;
   }
  `,
  fragmentShader:`
   varying vec3 ray;
   uniform sampler2D clouds;
   uniform vec3 topColor,edgeColor,air;
   uniform float daylight;
   float puff(vec2 p){return texture2D(clouds,p).r;}
   void main(){
    vec3 d=normalize(ray);
    float a=max(d.y,0.);
    vec3 sky=mix(edgeColor,air,smoothstep(.02,.32,a));
    sky=mix(sky,topColor,smoothstep(.14,.71,a));
    float sun=clamp(dot(d,normalize(vec3(-.79,.54,.35))),0.,1.);
    vec2 u=(d.xz+vec2(.15,.05))*.052/(a+.115);
    u.x*=.69;
    float haze=.5*puff(u*.38)+.28*puff(u*.92)+.145*puff(u*2.7)+.075*puff(u*6.1);
    float cloud=smoothstep(.49,.76,haze)*(1.-smoothstep(.54,.95,a))*smoothstep(.018,.175,a);
    vec3 milk=mix(vec3(.071,.088,.156),vec3(.97,.985,1.),daylight);
    sky=mix(sky,milk,cloud*mix(.39,.81,daylight));
    sky+=vec3(.59,.44,.237)*pow(sun,13.)*daylight;
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
   }
  `
 });
 const g=new SphereGeometry(1,32,18),mesh=new Mesh(g,material);
 mesh.name='Sky';mesh.frustumCulled=false;mesh.renderOrder=4;
 group.add(mesh);owned.push(g);s.customMaterials.push(material);
}
function ridges(s,group,owned){
 const vertices=[],colors=[],indices=[],N=368;
 for(let layer=0;layer<3;layer++){
  const r=338-48*layer,c=new Color((s.day?['#a2bac9','#89a9be','#789eab']:['#283653','#203050','#16243c'])[layer]);
  let rough=0;
  for(let j=0;j<=N;j++){
   const a=j/N*Math.PI*2,i=vertices.length/3;
   rough=rough*.77+noise(j+21*layer)*3.25-1.5;
   const h=46-9*layer+10*Math.cos(a*4.0+1.6+layer)+4.7*Math.sin(a*13+layer)+2.4*Math.sin(23*a)+rough;
   const x=r*Math.sin(a),z=r*Math.cos(a)+31;
   vertices.push(x,-2,z,x,h,z);colors.push(c.r*.81,c.g*.87,c.b*.9,c.r,c.g,c.b);
   if(j)indices.push(i-2,i,i-1,i-1,i,i+1);
  }
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(vertices,3));g.setAttribute('color',new Float32BufferAttribute(colors,3));
 g.setIndex(indices);
 const m=new MeshBasicMaterial({side:DoubleSide,vertexColors:true,fog:false,toneMapped:false});
 const mesh=new Mesh(g,m);mesh.name='Ridges';s.customMaterials.push(m);owned.push(g);group.add(mesh);
}
function buildings(s,group,owned){
 const material=new ShaderMaterial({
  toneMapped:false,uniforms:{day:{value:s.day?1:0}},
  vertexShader:`
   varying vec2 cell;
   varying float shade;
   varying vec3 tone;
   void main(){
    float depth=length(instanceMatrix[2].xyz),width=length(instanceMatrix[0].xyz);
    float height=length(instanceMatrix[1].xyz);
    vec3 n=normalize(mat3(instanceMatrix)*normal);
    shade=.84+.3*dot(n,vec3(-.68,.64,.32));
    tone=instanceColor;
    float rows=floor(height/2.75);
    float cols=floor((abs(normal.x)<.5?width:depth)/2.38);
    cell=(height<6.||abs(normal.y)>.5)?vec2(0.):uv*vec2(cols,rows);
    gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
   }
  `,
  fragmentShader:`
   varying vec2 cell;
   varying float shade;
   varying vec3 tone;
   uniform float day;
   void main(){
    float h=fract(sin(dot(floor(cell)+98.*tone.xy,vec2(475.17,58.03)))*32766.);
    vec2 xy=abs(fract(cell)-.5);
    float pane=1.-smoothstep(.266,.417,max(xy.x,xy.y*1.45));
    vec3 glazing=mix(vec3(.24,.371,.52),vec3(.112,.184,.27),h);
    vec3 night=mix(vec3(.016,.039,.065),mix(vec3(.85,.59,.265),vec3(.38,.63,.994),h),step(.66,h));
    vec3 col=mix(tone*shade,mix(night,glazing,day),pane*.84);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }
  `
 });
 const g=new BoxGeometry(1,1,1),matrices=[],colors=[],o=new Object3D();
 function block(x,y,z,w,h,d,theta,tone){
  o.position.set(x,y+h/2,z);o.rotation.y=theta;o.scale.set(w,h,d);o.updateMatrix();
  matrices.push(o.matrix.clone());colors.push(tone);
 }
 const tints=(s.day?['#c3caca','#a3b4c0','#a6bdc5','#89a4bf','#adc2cf']:['#172441','#192039','#111e38','#1c2b46','#101c38']).map(x=>new Color(x));
 for(let j=0;j<45;j++){
  const group=Math.floor(j/3),theta=(j-22)*.063;
  if(noise(group+18)<.245)continue;
  const radius=168+noise(group+205)*58;
  const x=Math.sin(theta)*radius,z=Math.cos(theta)*radius+32;
  const w=7+noise(j)*3,d=9+noise(group+7)*5;
  const h=17+Math.floor(noise(group)*7)*3.44+noise(j+42)*4+(j===13||j===28?19:0);
  const yaw=Math.round(theta*3)/3+.085;
  const tone=tints[Math.floor(tints.length*noise(group+87))];
  block(x,0,z,w,h,d,yaw,tone);
  block(x,h,z,w*.64,1.32+noise(j+1)*2.38,d*.68,yaw,tone);
  if(j%6===1)block(x,h+1,z,.26,8,.27,0,tone);
 }
 const mesh=new InstancedMesh(g,material,matrices.length);
 mesh.name='City';matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,colors[i]);});
 group.add(mesh);s.customMaterials.push(material);owned.push(g,mesh);
}

function lampGlow(s,group,owned,pylons){
 const geo=new PlaneGeometry(23,15);
 geo.translate(0,0,.647);
 const m=new ShaderMaterial({
  transparent:true,side:DoubleSide,toneMapped:false,depthWrite:false,
  uniforms:{strength:{value:s.day?.12:.96}},
  vertexShader:`
   varying vec2 pt;
   void main(){
    pt=position.xy;
    gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
   }
  `,
  fragmentShader:`
   uniform float strength;
   varying vec2 pt;
   void main(){
    vec2 a=abs(pt);
    vec2 d=max(a-vec2(4.57,1.78),vec2(0.));
    float r=length(d);
    float core=.66*exp(-r*r*1.04);
    float mist=.315*exp(-r*r*.0674);
    float glint=.16*exp(-a.y*2.75)*max(0.,1.-a.x*.09);
    gl_FragColor=vec4(.85,.95,1.,(core+mist+glint)*strength);
    #include <colorspace_fragment>
   }
  `
 });
 const mesh=new InstancedMesh(geo,m,pylons.length);
 pylons.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
 mesh.name='LightHalos';s.customMaterials.push(m);owned.push(mesh,geo);group.add(mesh);
}
export function skyline(s,group,owned,pylons){
 const town=new Group();
 town.name='BeyondTheWall';group.add(town);
 sky(s,town,owned);ridges(s,town,owned);buildings(s,town,owned);lampGlow(s,town,owned,pylons);
 return town;
}
export {sky,ridges,lampGlow};
