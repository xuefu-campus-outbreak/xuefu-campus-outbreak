import * as THREE from 'three';

export const northFlight={south:63,north:69,low:3.6,high:7.2,steps:20}

export const westStair={x:-30.1,lo:7.2,mid:9,hi:10.8,start:86.95,door:84.4,turn:83.35,end:80.8,count:10}
export function addNorthCourt({worldBox,mats,LOW,scene,sign,labels,renderer,colliders,player,toast,washDoors,washMirrors}){
// 北庭东侧。局部坐标以卫生间西南角为原点，向北为正。
{
const T=THREE, box=(x,y,...p)=>worldBox(11.38+x,82.6+y,...p), wall=(x,y,z,w,d,k,c)=>box(x,y,z,w,d,k,c,true),
 V=(x,y,z)=>new T.Vector3(11.38+x,z,-82.6-y),steel=0xa6a9a4,dark=0x423632,frame=0x513b30,brick='nBrick',stone='nStone',tile='nTile'
let seed=3743;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
function surfaceMat(name,c,cols,rows,joint,contrast){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 let g=canvas.getContext('2d');g.fillStyle=c;g.fillRect(0,0,512,512)
 let w=512/cols,d=512/rows
 for(let j=0;j<rows;j++)for(let i=-1;i<cols;i++){
 const x=(i+(name===brick&&j%2?.5:0))*w
 g.fillStyle='rgba(25,16,14,'+rand()*contrast+')';g.fillRect(x,j*d,w,d)
 g.strokeStyle=joint;g.lineWidth=name===brick?1.9:1.1;g.strokeRect(x,j*d,w,d)
 }
 for(let i=0;i<(name.startsWith("wash")?2400:name===stone?80000:24000);i++){g.fillStyle=rand()<.56?'#fff8e631':'#150f0d37';g.fillRect(rand()*512,rand()*512,rand()*2.7,rand()*2.7)}
 let map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mat=mats[name]=new T.MeshStandardMaterial({map,roughness:.88});mat.onBeforeCompile=mats.brick.onBeforeCompile
}
surfaceMat(brick,'#946757',9,31,'#c9aca085',.21);surfaceMat(stone,'#a6a6a3',4,6,'#49423d99',.12);surfaceMat(tile,'#eadcca',4,4,'#a4958266',.05)
mats.nRoof=new T.MeshBasicMaterial({color:0x00aa8e,transparent:true,opacity:.72,depthWrite:false})
const bins=new Map()
function face(key,col,a,b,c,d,uv=[0,0,1,1]){
 if(!bins.has(key))bins.set(key,{p:[],c:[],t:[]})
 const group=bins.get(key),cc=new T.Color(col),[l,v,r,w]=uv
 for(let i of [0,1,2,0,2,3]){let p=[a,b,c,d][i];group.p.push(p.x,p.y,p.z);group.c.push(cc.r,cc.g,cc.b);group.t.push(i===1||i===2?r:l,i>1?w:v)}
}
function finish(){
 for(const [name,data] of bins){
  let geo=new T.BufferGeometry()
  for(let [key,list,n] of [['position',data.p,3],['color',data.c,3],['uv',data.t,2]])geo.setAttribute(key,new T.Float32BufferAttribute(list,n))
  geo.computeVertexNormals()
  let mat=new T.MeshStandardMaterial({map:mats[name]?.map||null,vertexColors:true,side:T.DoubleSide,roughness:.89})
  let mesh=new T.Mesh(geo,mat);mesh.name='北庭东侧 · '+name;mesh.castShadow=!LOW&&name!=="trim"&&name!==brick;mesh.receiveShadow=!LOW;scene.add(mesh)
 }
}
const poleList=[]
function rod(a,b,r,c,rt=r){poleList.push([a,b,r,c,rt])}
function poles(){
 let m=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,7),new T.MeshStandardMaterial(),poleList.length),o=new T.Object3D(),up=new T.Vector3(0,1,0)
 poleList.forEach(([a,b,r,c],i)=>{o.position.lerpVectors(a,b,.5);o.scale.set(r,a.distanceTo(b),r);o.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(c))})
 m.name='北庭东侧 · 管线与枝蔓';m.castShadow=!LOW;scene.add(m)
}
function plaque(x,y,z,a,b,t,w,k,color='#17645c',ink='#fffdf3',symbol=''){
 sign(11.38+x,82.6+y,z,a,b,t,w,k)
 let cv=yLabels[t].map.image;cv.width=512;cv.height=Math.round(512*k/w);let g=cv.getContext('2d'),hh=cv.height
 g.fillStyle=color;g.fillRect(0,0,512,hh);g.fillStyle=ink;g.textBaseline='middle';g.textAlign='center'
 if(symbol){g.save();g.translate(256,hh*.12);g.scale(hh/100,hh/100);g.beginPath();g.arc(0,5,5,0,Math.PI*2);g.fill();g.beginPath();g.roundRect(-7,12,14,23,3);g.fill();for(let side of [-1,1]){g.fillRect(4*side-2,34,4,20);g.save();g.translate(6*side,13);g.rotate(-side*.18);g.fillRect(-1,0,3.4,20);g.restore()}if(symbol==='♀'){g.beginPath();g.moveTo(-5,14);g.lineTo(5,14);g.lineTo(11,38);g.lineTo(-11,38);g.closePath();g.fill()}g.restore()}
 g.font='bold '+Math.floor(hh*(symbol?.17:.52))+'px Microsoft YaHei';g.fillText(t,256,hh*(symbol?.83:.53),448);yLabels[t].map.needsUpdate=true
}
const yLabels=labels

// 盥洗区材质、洁具曲面与镜面
surfaceMat('washTile','#e3dccf',4,3,'#b4a99b7d',.026)
surfaceMat('washFloor','#e3dcd4',3,3,'#968c8077',.044)
surfaceMat('washLedge','#b9ada0',4,4,'#796c616e',.052)

// 盥洗区局部暖光及墙根、台阶的接触阴影
function indoorFinish(m,kind){
 const base=m.onBeforeCompile
 m.customProgramCacheKey=()=> 'northBath'+kind
 m.onBeforeCompile=function(shader,renderer){
  base.call(this,shader,renderer)
  shader.vertexShader='varying vec3 bathPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bathPoint=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader='varying vec3 bathPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float up=step(3.88,bathPoint.y);
   vec3 bp=vec3(bathPoint.x-11.38,-bathPoint.z-82.6,bathPoint.y-.54-3.46*up);
   vec2 dlight=mod(bp.xy-vec2(1.48,1.15)+vec2(1.11,.8265),vec2(2.22,1.653))-vec2(1.11,.8265);
   float halo=exp(-2.3*dot(dlight,dlight));
   float edge=min(min(bp.x-.24,7.14-bp.x),min(bp.y-.26,10.33-bp.y));
   float height=clamp(bp.z/2.96,0.,1.);
   float shadowLine=bp.y>3.12?min(abs(bp.x-5.14),abs(bp.x-mix(.95,2.26,up))):abs(bp.x-6.42);
   float occl=1.-.28*exp(-5.2*max(.0,min(edge,shadowLine)))-.18*exp(-19.*max(.0,edge));
   float rim=1.-.25*exp(-6.*max(.0,min(bp.z,2.96-bp.z)));
   `+(kind==='floor'||kind==='step'?`
    outgoingLight*=vec3(.975,.842,.694)*(.92+halo*.075)*occl;
    vec3 e=vec3(cameraPosition.x-11.38,-cameraPosition.z-82.6,cameraPosition.y-.54-3.46*up);
    vec2 shine=bp.xy+(bp.xy-e.xy)*2.96/max(.5,e.z);
    vec2 dots=mod(shine-vec2(1.48,1.15)+vec2(1.11,.8265),vec2(2.22,1.653))-vec2(1.11,.8265);
    if(shine.x>.4&&shine.y>.4&&shine.x<7.1&&shine.y<10.33)outgoingLight+=vec3(1.,.86,.65)*(.28*exp(-32.*dot(dots,dots))+.06*exp(-4.*dot(dots,dots)));
   `:kind==='ceiling'?`
    outgoingLight=outgoingLight*vec3(1.,1.065,1.24)+vec3(.12,.102,.083);
    outgoingLight*=.94-.17*exp(-3.*max(edge,.0));
    outgoingLight+=vec3(1.,.84,.57)*(.28*halo+1.45*exp(-100.*dot(dlight,dlight)));
   `:kind==='leaf'?`
    outgoingLight=outgoingLight*vec3(1.04,.95,.91)*(.88+.11*height)+vec3(.19,.107,.048)*smoothstep(.1,1.,height)*(.3+.7*halo);
    outgoingLight*=1.-.16*exp(-6.*max(.0,bp.z-.2));
   `:`
    outgoingLight*=vec3(.99,.94,.87)*rim;
    outgoingLight+=vec3(.14,.113,.075)*halo*smoothstep(.4,1.,height);
   `)+'\n#include <opaque_fragment>')
 }
 return m
}
indoorFinish(mats.washTile,'wall');indoorFinish(mats.washFloor,'floor');indoorFinish(mats.washLedge,'step')
mats.washCeiling=indoorFinish(new T.MeshStandardMaterial({color:0xfaf5ec,roughness:.83}),'ceiling')
const doorMat=indoorFinish(new T.MeshStandardMaterial({roughness:.6}),'leaf')


mats.washFloor.roughness=.33;mats.washTile.roughness=.62
mats.opalPane=new T.MeshBasicMaterial({color:0xa6c0d3})
mats.warmLamp=new T.MeshBasicMaterial({color:0xffefcf})
const ivory=0xf7f3ea,wood=0xcaa784,cream=0xe2d8c8,graphite=0x433f3b,chrome=0xb8bbb8
function washSign(up,door,z){
 const x=door-.8,c=up?'#c9196c':'#007fc4'
 box(x,-.16,z+1.96,.264,.275,.48,0x373736)
 box(x,-.032,z+1.952,.299,.08,.496,0x33302f)
 let cv=document.createElement('canvas');cv.width=336;cv.height=588
 let g=cv.getContext('2d');g.fillStyle=c;g.fillRect(0,0,336,588)
 g.strokeStyle='white';g.lineWidth=7;g.beginPath();g.roundRect(11,11,314,566,21);g.stroke()
 g.fillStyle='white';g.beginPath();g.arc(168,82,41,0,Math.PI*2);g.fill()
 g.lineWidth=29;g.lineJoin='round';g.lineCap='round'
 for(let a of [-1,1]){
  g.beginPath();g.moveTo(168+27*a,254);g.lineTo(168+27*a,381);g.stroke()
  g.beginPath();g.moveTo(168+20*a,151);g.lineTo(168+56*a,159);g.lineTo(168+(up?90:64)*a,266);g.stroke()
 }
 g.beginPath();g.roundRect(128,135,80,153,18);g.fill()
 if(up){g.beginPath();g.moveTo(168,142);g.lineTo(232,307);g.lineTo(104,307);g.fill()}
 g.textAlign='center';g.font='bold 34px Arial';g.fillText(up?'WOMEN':'MEN',168,443)
 g.fillRect(32,461,272,4);g.font='bold 75px Microsoft YaHei';g.fillText(up?'女厕所':'男厕所',168,546)
 let tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8
 let mat=new T.MeshBasicMaterial({map:tx})
 for(let [dx,dy,a] of [[-.134,0,-Math.PI/2],[.134,0,Math.PI/2],[0,-.14,0]]){
  let m=new T.Mesh(new T.PlaneGeometry(.259,.467),mat)
  m.position.copy(V(x+dx,-.16+dy,z+2.2));m.rotation.y=a;scene.add(m)
 }
}
// 以矩形外沿向下收成弧形陶瓷内腔
function basin(x,y,z,w,d,depth,squat=false){
 const ring=(s,dz,offset=0)=>Array.from({length:36},(_,j)=>{
  let a=j*Math.PI/18,f=v=>Math.sign(v)*Math.pow(Math.abs(v),s===1?.045:squat?.55:.78)
  return V(x+offset+s*w*.5*f(Math.cos(a)),y+s*d*.5*f(Math.sin(a)),z+dz)
 })
 let outer=ring(1,0)
 for(let [s,dz,col,offset] of [[.89,.007,0xf5f3ed,0],[.794,.004,0xffffff,0],[.746,-.012,0xdadcd8,0],[.65,-depth*.64,0xc6c8c4,.045*depth],[.43,-depth*.925,0xe2e0d7,.19*depth],[.15,-depth,0xe5e3dd,.34*depth],[0,-depth,0x53504b,.34*depth]]){
  let inner=ring(s,dz,offset)
  for(let j=0;j<36;j++){let k=(j+1)%36;face('釉面',col,outer[j],outer[k],inner[k],inner[j])}
  outer=inner
 }
}
function mirrorGlass(x,y,z,w,d){
 let plane=new T.PlaneGeometry(w,d),mat=new T.MeshBasicMaterial({color:0xbac8cc}),glass=new T.Mesh(plane,mat)
 glass.position.copy(V(x,y,z));glass.rotation.y=-Math.PI/2;glass.name='盥洗镜 · 东墙朝西';scene.add(glass)
 const cam=new T.PerspectiveCamera(),cx=glass.position.x,cy=glass.position.y,cz=glass.position.z
 cam.rotation.y=Math.PI/2
 let rt,last=-500,prev=new T.Vector3(-1,-1,-1)
 washMirrors.push((p,t)=>{
  let n=cx-p.x
  if(n<.16||Math.abs(p.y-cy)>1.69||Math.abs(p.z-cz)>2.45)return
  if(rt&&(prev.distanceToSquared(p)<.04&&t-last<(LOW?92:40)||prev.distanceToSquared(p)<.00002&&t-last<310))return
  if(!rt){
   rt=new T.WebGLRenderTarget(LOW?384:768,LOW?144:288)
   rt.texture.wrapS=T.RepeatWrapping;rt.texture.repeat.x=-1;rt.texture.offset.x=1
   mat.map=rt.texture;mat.color.setHex(0xeeeae4);mat.needsUpdate=true
  }
  cam.position.set(2*cx-p.x,p.y,p.z);cam.near=n+.012;cam.far=n+12
  cam.projectionMatrix.makePerspective(p.z-cz-w/2,p.z-cz+w/2,cy-p.y+d/2,cy-p.y-d/2,cam.near,cam.far)
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  const old=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate
  glass.visible=false;renderer.shadowMap.needsUpdate=false
  try{renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam)}
  finally{renderer.setRenderTarget(old);renderer.shadowMap.needsUpdate=shadow;glass.visible=true}
  prev.copy(p);last=t
 })
}


function stallLeaf(x,y,z,side,startOpen){
 const width=.904,hinge=y-width/2,X=x+11.38,Y=y+82.6,Z=z
 const items=[]
 function part(dx,dy,dz,w,d,k,c){items.push([dx,dy,dz,w,d,k,c])}
 part(0,width/2,1.39,.051,width,2.331,0xd4b18f)
 part(0,width/2,2.555,.055,width,.028,0xebcfb2)
 part(0,width/2,.227,.055,width,.026,0x93806d)
 for(let s of [-1,1]){
  part(.028*s,width/2,1.41,.009,width-.021,2.28,s===-side?0xd8b693:0xdac0a3)
  part(.042*s,width-.102,1.286,.021,.067,.02,0x715c49)
 }
 const leafMesh=new T.InstancedMesh(new T.BoxGeometry(),doorMat,items.length)
 const knob=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,16),new T.MeshStandardMaterial({metalness:.46,roughness:.38}),5)
 const shaft=new T.Object3D()
 ;[[0,.051,.086,0x604c37],[-.056,.036,.037,0x423830],[.056,.036,.037,0x423830],[-.077,.031,.009,0xa59070],[.077,.031,.009,0xa59070]].forEach(([x,r,d,col],i)=>{
  shaft.rotation.z=Math.PI/2;shaft.scale.set(r,d,r);shaft.position.set(x,1.184,-width+.102);shaft.updateMatrix()
  knob.setMatrixAt(i,shaft.matrix);knob.setColorAt(i,new T.Color(col))
 });leafMesh.add(knob)
 const o=new T.Object3D()
 items.forEach(([a,b,c,w,d,h,col],idx)=>{
  o.position.set(a,c,-b);o.scale.set(w,h,d);o.updateMatrix()
  leafMesh.setMatrixAt(idx,o.matrix);leafMesh.setColorAt(idx,new T.Color(col))
 })
 leafMesh.position.copy(V(x,hinge,z));leafMesh.receiveShadow=!LOW;leafMesh.name='可开合的隔间门';scene.add(leafMesh)
 let shut={x0:X-.026,x1:X+.026,y0:Y-width/2,y1:Y+width/2,b:z+.22,h:z+2.57}
 let fold={x0:Math.min(X,X+side*width),x1:Math.max(X,X+side*width),y0:Y-.48,y1:Y-.426,b:z+.22,h:z+2.57}
 colliders.push(shut,fold)
 const d={X,Y,Z,side,open:startOpen,q:startOpen?1:0,draw(){leafMesh.rotation.y=-side*1.571*d.q*d.q*(3-2*d.q)},
 apply(){shut.h=d.open?-20:z+2.57;fold.h=d.open?z+2.57:-20},
 toggle(){
  let a=(player().x-X)*side,b=player().y-Y
  if(d.open&&a>-.32&&a<1.21&&Math.abs(b)<.73){toast('请退开一步再关门');return}
  if(!d.open&&a>0&&a<1.2&&b<-.134){toast('请离开门扇旁边');return}
  d.open=!d.open;d.apply()
 }}
 washDoors.push(d);d.apply();d.draw()
}
function cubicles(z,side){
 let x=side>0?5.14:2.26,end=side>0?7.12:.28,mid=(x+end)*.5
 let base=3.16,span=7.15/6
 
 for(let [q,w] of [[.357,.716],[1.764,.421]])box(x+side*q,6.735,z,w,7.168,.136,'washLedge')
 
 box(x,6.738,z+.102,.045,7.135,.035,0x908575)
 box(x,6.738,z+2.68,.083,7.15,.05,0xad9681)
 for(let j=0;j<=6;j++){
  let p=base+j*span
  wall(mid,p,z+.143,1.978,.048,2.55,0xd0ae91)
  box(mid,p,z+.141,1.979,.058,.075,0x887666)
  wall(x,p,z+.136,.063,j===0||j===6?.22:.263,2.539,0xd8b593)
  box(x,p,z+.138,.074,.246,.074,0x897669)
  for(let k of [.36,1.43,2.44])box(x-side*.043,p+.131,z+k,.036,.043,.094,chrome)
  if(j===6)break
  let y=p+span/2
  stallLeaf(x,y,z,side,j===0||j===4)
  // 带防滑踏纹的蹲厕，背后为冲水阀
  let a=x+side*1.135,f=z+.154
  for(let t of [-1,1])box(a,y+t*.453,z,.842,.287,.136,'washLedge')
  box(a,y,z,.84,.622,.015,0x615c55)
  for(let k of [-1,1]){box(a+k*.338,y,z+.015,.163,.621,.139,ivory);box(a,y+k*.238,z+.015,.55,.143,.139,ivory)}
  for(let k of [-1,1]){
   box(a,y+k*.241,f,.808,.147,.02,ivory)
   for(let j=0;j<14;j++)box(a-.357+.055*j,y+k*.241,f+.02,.014,.125,.006,0xd6d5d0)
   box(a+k*.334,y,f,.151,.348,.019,ivory)
  }
  basin(a,y,f+.02,.524,.35,.127,true)
  box(end-side*.031,y,z+.69,.07,.169,.253,0x797774)
  box(end-side*.077,y,z+.702,.034,.14,.227,chrome)
  box(end-side*.097,y,z+.739,.015,.092,.14,0x545a5f)
  rod(V(end-side*.101,y,z+.55),V(end-side*.101,y,z+.75),.021,chrome)
  rod(V(end-side*.101,y,z+.55),V(end-side*.283,y,z+.51),.024,chrome)
  box(end-side*.245,y,z+.49,.121,.138,.029,0x87817b)
  const bx=end-side*.252,by=y-.37
  for(let k=0;k<14;k++){
   let a=k*Math.PI/7,b=(k+1)*Math.PI/7
   let p=(t,r,h)=>V(bx+r*Math.sin(t),by+r*Math.cos(t),z+h)
   face('杂物桶',k%2?0xad493a:0xb44839,p(a,.108,.143),p(b,.108,.143),p(b,.155,.462),p(a,.155,.462))
   face('杂物桶',0x7c302b,p(a,.155,.459),p(b,.155,.459),p(b,0,.404),p(a,0,.404))
   rod(p(a,.156,.46),p(b,.156,.46),.009,0xbc5944)
  }
 }
}


// 两层外墙及盥洗区
box(3.7,5.3,-.02,7.4,10.6,.53,stone)
for(let i=0;i<2;i++){
 const z=.54+i*3.46,xDoor=i?5.43:1.77
 box(3.7,5.3,z-.205,7.22,10.36,.205,"washFloor")
 wall(.115,5.3,z,.23,10.6,3.46,brick);wall(3.7,10.48,z,7.4,.24,3.46,brick)
 for(let [lo,hi] of [[0,xDoor-.8],[xDoor+.8,7.4]]){
  wall((lo+hi)/2,.125,z,hi-lo,.25,3.46,brick)
  box((lo+hi)/2,.26,z,hi-lo,.04,2.94,"washTile")
 }
 box(xDoor,.125,z+2.39,1.6,.25,1.07,brick)
 for(let dx of [-.79,.79])box(xDoor+dx,.11,z,.046,.36,2.41,dark)
 box(xDoor,.11,z+2.36,1.62,.36,.055,dark)
 washSign(i,xDoor,z)
 box(xDoor-.67,-.16,z+2.73,.18,.17,.23,0xefe0bc)
 for(let a of [2.69,2.96])box(xDoor-.67,-.16,z+a,.24,.22,.039,dark)
 for(let a of [-.087,.087])box(xDoor-.67+a,-.25,z+2.7,.019,.019,.27,dark)
 wall(7.28,5.3,z,.24,10.6,1.88,brick);box(7.28,5.3,z+2.79,.24,10.6,.67,brick)
 for(let j=0;j<3;j++){
  let cy=1.82+j*3.4
  wall(7.28,cy,z+1.88,.1,2.56,.91,0x809599)
  for(let k of [-1.29,0,1.29])box(7.34,cy+k,z+1.87,.11,.062,.94,dark)
  for(let k of [1.86,2.77])box(7.32,cy,z+k,.19,2.67,.053,dark)
 }
 for(let [a,b] of [[0,.54],[3.1,3.94],[6.5,7.34],[9.9,10.6]])box(7.28,(a+b)/2,z+1.88,.24,b-a,.91,brick)

 const sg=i?-1:1
 box(.245,5.3,z,.04,10.1,2.97,'washTile');box(3.7,10.34,z,7.15,.04,2.97,'washTile')
 box(7.14,5.3,z,.04,10.05,2.97,'washTile');box(3.7,5.3,z+2.96,7.1,10.16,.07,"washCeiling")
 box(xDoor,.248,z+2.38,1.63,.093,.61,'washTile')
 box(xDoor,.12,z-.013,1.59,.39,.033,'washFloor')
 // 浅色大砖、细踢脚及地面检修口
 for(let a of [.28,7.12]){
  box(a,5.3,z,.027,10.064,.105,0xb9ab9d)
 }
 box(3.7,10.309,z,6.86,.04,.114,0xad9d8f)
 for(let [a,b] of [[xDoor+.54*sg,1.26],[3.58,6.47],[3.56,8.94]]){
  for(let d of [-.342,.342]){
    box(a+d,b,z+.003,.009,.69,.005,0x776f63)
    box(a,b+d,z+.003,.689,.009,.005,0x776f63)
    for(let t of [-1,1])box(a+.307*t,b+d*.895,z+.003,.023,.023,.006,0x8b8378)
  }
 }
 // 东侧高窗，南端一扇与镜柜对齐
 for(let j=1;j<3;j++){
  let cy=1.82+3.4*j
  box(7.096,cy,z+2.05,.052,2.64,.812,graphite)
  for(let s of [-1,1]){
   box(7.059,cy+s*.632,z+2.105,.025,1.197,.7,'opalPane')
   box(7.039,cy+s*.632,z+2.13,.017,1.188,.045,0xb1c4c8)
  }
  box(7.022,cy,z+2.025,.19,2.68,.068,0xada696)
 }

 // 进门右手为贴东墙的盥洗台。镜前站位在西侧，台面沿南北方向铺设。
 wall(i?6.08:5.805,3.074,z,i?2.08:2.63,.155,2.954,'washTile')
 box(7.073,1.638,z,.102,2.722,2.959,'washTile')
 box(6.996,1.638,z+1.018,.054,2.69,1.021,0x514d44)
 mirrorGlass(6.964,1.638,z+1.527,2.652,.974)
 for(let v of [.319,2.957])box(6.958,v,z+1.027,.033,.024,1.01,chrome)
 box(6.961,1.638,z+1.014,.045,2.676,.03,chrome)
 box(6.998,1.638,z+2.041,.056,2.695,.916,0x2d3134)
 for(let k=0;k<4;k++){
  let a=.653+k*.657
  box(6.955,a,z+2.096,.04,.602,.825,'opalPane')
  box(6.918,a+(k%2?-.27:.27),z+2.38,.043,.029,.122,0x343a3c)
 }
 box(6.963,1.638,z+2.014,.138,2.699,.057,0x544f47)
 wall(6.774,1.638,z+.065,.508,2.65,.646,0x74614b)
 box(6.778,1.638,z,.404,2.59,.114,0x483a30)
 for(let j=0;j<6;j++){
  let a=.543+j*.438
  box(6.497,a,z+.105,.045,.431,.578,0xc5a27e)
  box(6.468,a,z+.652,.025,.409,.021,0xe7c9a8)
 }
 box(6.455,1.638,z+.697,.126,2.681,.149,0xefe1cc)
 box(6.917,1.638,z+.697,.207,2.681,.149,0xefe1cc)
 box(6.793,1.638,z+.677,.55,2.678,.023,0xc7ac96)
 box(6.986,1.638,z+.843,.064,2.678,.169,0xe9d8bf)
 for(let j=-1;j<=1;j++){
  let a=1.638+j*.892
  for(let side of [-1,1])box(6.666,a+side*.371,z+.697,.299,.155,.149,0xefe1cc)
  basin(6.666,a,z+.846,.302,.588,.126)
  let p=(q,v)=>V(q,a,z+v)
  rod(p(6.904,.845),p(6.904,.908),.049,chrome)
  rod(p(6.904,.908),p(6.895,1.028),.037,chrome)
  rod(p(6.898,1.02),p(6.721,1.001),.027,chrome)
  rod(p(6.721,1.001),p(6.72,.973),.026,0x969895)
  rod(p(6.894,1.036),p(6.806,1.079),.015,0xdcdedc)
  box(6.692,a,z+.722,.037,.041,.008,graphite)
 }
 box(5.986,1.64,z+.002,.79,2.63,.007,0x928375)
 for(let a of [-1,1]){
  box(5.986,1.64+a*1.279,z+.009,.779,.031,.004,0xe5d7c1)
  box(5.986+a*.362,1.64,z+.009,.032,2.557,.004,0xe5d7c1)
 }


 // 嵌入式筒灯和吊顶拼缝
 for(let a of [1.48,3.7,5.92])for(let j=0;j<6;j++){
  let y=1.15+j*1.653
  rod(V(a,y,z+2.943),V(a,y,z+2.963),.077,0x9c9180)
  rod(V(a,y,z+2.938),V(a,y,z+2.95),.058,0xfff5d3)
  box(a,y,z+2.935,.072,.072,.006,'warmLamp')
 }

 cubicles(z,1)
 if(i){
  cubicles(z,-1)
 }else{
  wall(.786,3.083,z,1.08,.169,2.963,'washTile')
  box(.318,6.755,z+1.484,.139,6.84,.105,0xd0c9ba)
  for(let j=0;j<6;j++){
   let cy=3.83+j*1.147
   wall(.498,cy,z+.331,.311,.463,.883,0xf8f6f0)
   box(.66,cy,z+.475,.012,.346,.622,0xc3c4c1)
   for(let a of [-1,1])box(.681,cy+a*.198,z+.439,.068,.055,.696,ivory)
   box(.63,cy,z+.312,.51,.489,.079,ivory)
   for(let a of [-1,1])box(.696,cy+a*.224,z+.383,.415,.037,.096,ivory)
   box(.895,cy,z+.383,.034,.469,.094,ivory)
   basin(.715,cy,z+.476,.356,.426,.086)
   box(.666,cy,z+1.13,.023,.112,.061,0x495052)
   box(.677,cy,z+1.149,.014,.058,.024,0x211d1d)
   if(j<5){
    wall(.738,cy+.571,z+.113,.915,.056,1.319,0xd6b893)
    box(.738,cy+.571,z+1.431,.937,.066,.023,0xe8d0b6)
    for(let a of [.462,1.113])rod(V(a,cy+.571,z),V(a,cy+.571,z+.155),.022,chrome)
   }
  }
 }


}
box(3.7,5.3,7.26,7.27,10.39,.19,brick);box(3.7,5.3,7.45,7.26,10.44,.064,0x8e8678)
for(let x of [.068,7.33])box(x,5.3,7.43,.14,10.6,.34,brick)
for(let yy of [.064,10.53])box(3.7,yy,7.43,7.4,.14,.34,brick)
for(let yy of [.31,1.96,6.3,10.34])box(-.078,yy,0,.29,.56,7.76,brick)
box(1.88,-.009,5.89,2.15,.03,1.06,0x697471)
for(let x of [.8,1.88,2.96])box(x,-.036,5.88,.063,.056,1.09,dark)


// 室外弧梯与连续砖墙。每个踏步的角度和人物脚下的高度使用同一圆心。
const P=(a,r,z)=>V(1.95+r*Math.sin(a),-1.25-r*Math.cos(a),z)
function arcSide(a,b,r,z1,z2,h1,h2,mat,col){
 face(mat,col,P(a,r,z1),P(b,r,z2),P(b,r,h2),P(a,r,h1),[a*r/2.4,z1/2.4,b*r/2.4,h2/2.4]);let uv=bins.get(mat).t;uv[uv.length-9]=z2/2.4;uv[uv.length-1]=h1/2.4
}
function arcCap(a,b,l,r,z1,z2,mat,col){if(!l)return;face(mat,col,P(a,l,z1),P(a,r,z1),P(b,r,z2),P(b,l,z2),[a*1.45,0,b*1.45,(r-l)/2.4])}
function hit(x1,x2,y1,y2,z=0,k=8){colliders.push({x0:11.38+x1,x1:11.38+x2,y0:82.6+y1,y1:82.6+y2,b:z,h:k})}
for(let j=0;j<22;j++){
 let a=j*Math.PI/44,b=(j+1)*Math.PI/44,l=.54+j*3.46/22,k=l+3.46/22
 arcCap(a,b,2.68,4.32,k,k,stone,0xffffff)
 face(stone,0xb4b2ae,P(a,2.68,l),P(a,4.32,l),P(a,4.32,k),P(a,2.68,k),[0,0,.66,.07])
 arcCap(a,a+.012,2.68,4.32,k+.004,k+.004,'trim',0x565151)
 for(let r of [2.59,2.75]){
  arcSide(a,b,r,0,0,l,k,brick,0xe9d9d1)
  arcSide(a,b,r,l,k,l+.94,k+.94,'trim',0x94665c)
 }
 arcCap(a,b,2.56,2.78,l+.94,k+.94,'trim',0xc2bbb1)
 for(let r of [4.28,4.51])arcSide(a,b,r,0,0,7.12,7.12,brick,0xffffff)
 arcCap(a,b,4.28,4.51,7.12,7.12,'trim',0x7d685b)
 for(let r of [2.67,4.395]){
  let x=1.95+r*Math.sin((a+b)/2),y=-1.25-r*Math.cos((a+b)/2)
  hit(x-.115,x+.115,y-.115,y+.115,0,r<3?k+1:7.12)
 }
 if(j%3===0){let m=P(a+.02,4.255,k+.13);box(m.x-11.38,-m.z-82.6,k+.085,.09,.13,.083,0x4b423a)}
}
box(1.945,-5.645,0,.035,.24,7.12,brick);box(1.945,-3.92,0,.035,.18,1.5,0x986c61)
wall(6.346,-.625,0,.235,1.255,7.12,brick);wall(4.62,-.625,0,.16,1.25,4,brick);box(4.62,-.625,4,.16,1.25,.95,0x94665c)
box(5.46,-.624,3.79,1.59,1.26,.21,stone)
box(4.62,-.62,4.95,.20,1.26,.038,0xc6c3b7)
plaque(1.915,-5.645,1.87,-1,0,'女卫生间',.23,.47,'#f7f5eb','#a32038','♀')
box(.485,-2.79,-.03,2.93,5.58,.57,stone)
box(3.31,-.62,-.02,2.72,1.24,.56,stone)
for(let i=0;i<22;i++){
 let a=i*Math.PI/44,b=(i+1)*Math.PI/44;const mid=P(a,0,.54),p=P(a,2.65,.54),q=P(b,2.65,.54);face(stone,0xffffff,mid,p,q,mid,[0,0,1,1]);bins.get(stone).t.splice(-12,12,...[mid,p,q,mid,q,mid].flatMap(v=>[v.x/2.4,v.z/2.4]))
}
for(let i=0;i<3;i++){
 let top=.1+.44*(i+1)/3
 box(-1.78+i*.32,-3.28,0,.32,4.58,top,stone)
 box(-1.92+i*.32,-3.28,top,.03,4.58,.005,0x56595a)
}
face(stone,0xffffff,V(-1.94,-.95,.1),V(-.98,-.95,.54),V(-.98,0,.54),V(-1.94,0,.1))
wall(-.66,-.956,0,2.58,.126,.86,stone)
wall(.05,-5.56,0,3.8,.125,.63,stone)
for(let i=0;i<=29;i++)box(-1.69+i*.122,-5.56,.63,.024,.026,.93,steel)
for(let z of [.68,1.52])box(.08,-5.56,z,3.68,.055,.052,steel)
hit(-1.84,1.95,-5.64,-5.5)
box(-1.67,-1.06,.1,.48,.15,.75,stone)
// 棕色方管绿透光板，纵向贴跑道，南端折向东楼后巷
box(-2.82,3.7,-.042,2.01,23,.142,stone)
for(let x of [-3.77,-1.875]){
 box(x,3.7,2.798,.096,23,.135,frame)
 for(let y of [-7.78,-5.78,-.68,2.51,5.7,8.89,12.93,15.08])wall(x,y,.08,.098,.095,2.76,frame)
}
for(let j=0;j<40;j++){
 let yy=-7.8+j*.575
 box(-2.82,yy,2.81,1.96,.06,.103,frame);box(-2.82,yy+.285,2.916,1.985,.574,.019,'nRoof')
}
box(-2.82,15.2,2.81,2,.08,.108,frame)
for(let j=0;j<7;j++){box(-1.83+j*.51,-6.88,2.81,.058,1.79,.105,frame);box(-1.58+j*.51,-6.88,2.92,.51,1.79,.02,'nRoof')}
for(let yy of [-7.78,-5.98]){box(-.05,yy,2.795,3.58,.086,.135,frame);if(yy>-7)wall(1.7,yy,0,.107,.11,2.81,frame)}
// 北面分类点
box(1.45,12.81,-.064,6.84,4.46,.16,stone);box(4.39,12.84,.091,5.92,4.47,.094,stone)
wall(7.28,12.83,0,.22,4.45,3.64,0x9ecdc1)
wall(4.42,14.97,0,5.97,.2,3.62,0x94b8b2)
box(4.4,10.64,.09,5.97,.095,2.19,0x98c8bc)
for(let j=0;j<10;j++){box(1.46+.59*j,12.8,3.31,.05,4.54,.092,0x425e57);box(1.74+.59*j,12.8,3.408,.592,4.53,.033,'nRoof')}
for(let y of [10.71,14.91])box(4.4,y,3.25,6.04,.102,.13,frame)
plaque(7.155,12.77,1.85,-1,0,'垃圾分类   从我做起',2.7,.68,'#d8eddc','#245a52')
plaque(4.54,10.704,1.94,0,1,'生活垃圾分类投放指引',3.82,.45,'#bfe4db','#186566')
for(let i=0;i<4;i++){let n=2.15+i*.74;box(n,10.698,1.13,.59,.048,.52,[0x9c393e,0x3385ae,0x398967,0x66665e][i])}
for(let j=0;j<4;j++){
 let x=2.23+j*.809,c=[0xcf3434,0x306ca0,0x2d8860,0x565a5a][j]
 wall(x,14.32,.28,.69,.77,.91,c);box(x,14.32,1.19,.765,.825,.088,c);box(x,13.896,1.186,.3,.055,.048,0x292e2b)
 for(let dx of [-.242,.242])box(x+dx,14.54,.18,.085,.17,.18,0x343538)
 plaque(x,13.925,.84,0,-1,['有害垃圾','可回收物','厨余垃圾','其他垃圾'][j],.51,.235,'#f6f5ed','#215052')
}
wall(2.15,13.45,.18,.47,.49,.55,0xd6d8d4);box(2.15,13.45,.71,.52,.54,.09,0x2a3031)
for(let j=0;j<4;j++){
 let y=11.3+j*.46
 rod(V(6.54,y,.26),V(7.08,y+.16,1.57),.023,0x6c6557);box(6.55,y,.19,.17,.39,.119,[0xe94a74,0x77a597,0x677777,0x35555e][j])
}
let prev=V(6.04,11.08,1.13)
rod(V(6.04,10.71,1.13),prev,.029,steel);for(let j=0;j<=46;j++){let a=j/46*6.28,p=V(5.44-4.4*j/46+.61*Math.cos(a*1.6),11.51+.38*Math.sin(a*2),.21-.084*Math.max(0,(j-38)/8)+Math.max(0,1-j/6)*.87);rod(prev,p,.021,0xa2d6c9);prev=p}
// 东南通道、挡墙和花池
box(14.4,-7.54,-.13,26,4,.18,'pave')
for(let j=0;j<34;j++){let x=1.31+j*.77;wall(x,-9.51,.015,.038,.038,1.1,steel);for(let i=1;i<6;i++)box(x+i*.128,-9.51,.142,.019,.02,.87,steel)}
for(let z of [.113,1.015,1.123])box(14.25,-9.51,z,26.34,.049,.043,steel)
wall(17.93,-4.94,-.03,17.94,1.16,1.12,'sandbrick')
box(17.93,-4.95,1.06,18.06,1.2,.126,stone)
wall(17.93,-4.47,1.185,17.92,.11,2.15,0x543939)
for(let i=0;i<17;i++)box(9.08+i*1.064,-4.565,1.17,.058,.09,2.19,0x362729)
wall(9.19,4.73,0,.109,18.3,3.29,0x583b3c)
for(let i=0;i<16;i++)box(9.115,-4.35+i*1.17,0,.055,.07,3.33,0x402f30)
rod(V(7.54,1.55,0),V(7.54,1.55,7.72),.067,0xcbc9c0)
for(let z=1;z<8;z+=1.5)box(7.5,1.55,z,.215,.18,.045,steel)


// 花池、棕榈、墙面攀藤
function clipLeaf(p,q){if(p.x<11.46&&p.x>6&&p.z<=-82.6&&p.z>=-93.2)q.x=Math.min(q.x,11.445);return q}
function leaf(p,a,len,rise,w,c,droop=0){
 const dx=Math.cos(a),dy=Math.sin(a),from=(s,k)=>clipLeaf(p,p.clone().add(new T.Vector3(dx*len*s-dy*k*w,rise*s-droop*s*s,-dy*len*s-dx*k*w)))
 let l=p,r=p
 for(let j=1;j<=3;j++){let t=j/3,f=j===3?0:1-t*.36,n=from(t,-f),m=from(t,f)
  face('叶片',c,l,r,m,n);l=n;r=m}
}
function bush(x,y,z,r,n=40){
 for(let j=0;j<n;j++){
  let a=rand()*6.28,t=rand(),d=r*t*.68
  leaf(V(x+d*Math.cos(a),y+d*Math.sin(a),z+r*(1-t)*rand()*.82),a+rand()-.5,r*(.32+.41*rand()),r*(.46+rand()*.48),r*.124,[0x39742f,0x406c28,0x648b3b,0x29582e,0x6d943c][j%5],.5*r)
 }
}
function palm(x,y,z,r){
 rod(V(x,y,.26),V(x,y,z),r>.9?.12:.054,0x624c38)
 for(let i=0;i<13;i++){
 let a=i*2.4,tilt=.12+rand()*1.21,p=V(x,y,z),q=V(x+Math.cos(a)*r*.53,y+Math.sin(a)*r*.53,z+tilt*r*.41)
 rod(p,q,.018,0x57753a)
 for(let j=-8;j<=8;j++){let m=j*.102;leaf(q,a+m,r*(.89-.34*m*m),r*(tilt-.16*m*m),r*.063,[0x225c3c,0x327141,0x427f3c,0x396a2d][(j+8)%4],r*(.41+.26*Math.abs(m)))}
 }
}
wall(-.91,5.34,.065,1.67,10.58,.38,stone)
box(-.91,5.34,.444,1.57,10.48,.044,0x473927)
for(let j=0;j<23;j++)bush(-1.04,.37+j*.447,.48,.53+rand()*.31)
for(let j=0;j<8;j++)palm(-.79,.82+j*1.235,.91+rand()*.68,.8+rand()*.24)
palm(-.87,3.57,4.67,1.29);palm(-.91,7.67,5.06,1.4)
wall(.15,13.87,.025,2.98,1.99,.36,0x917566)
for(let j=0;j<21;j++)bush(-.98+rand()*2.36,13.23+rand()*1.36,.39,.54)
palm(.49,14.37,2.43,1.1)
rod(V(-.98,13.45,.38),V(-.98,13.45,1.24),.099,0xb3272a)
rod(V(-1.16,13.45,1.07),V(-.8,13.45,1.07),.068,0xbb2426);box(-.98,13.45,1.2,.26,.25,.069,0xc42e30)
for(let i=0;i<17;i++)bush(9.43+i*1.05,-4.93,1.2,.46)
function pot(x,y,z,r,tall=false){
 const mesh=new T.Mesh(new T.CylinderGeometry(r,r*.72,r*1.43,14),new T.MeshStandardMaterial({color:0x463631}));mesh.position.copy(V(x,y,z+r*.72));scene.add(mesh);hit(x-r,x+r,y-r,y+r,z,z+r*1.43)
 if(!tall){bush(x,y,z+r*1.36,r*2.45);return}
 for(let i=0;i<4;i++){
 let a=i*2.4,p=V(x+Math.sin(a)*.23,y+Math.cos(a)*.23,z+1.16+i*.31)
 rod(V(x,y,z+.32),p,.026,0x5e4430)
 for(let j=0;j<23;j++)leaf(p,j*2.4,.29+rand()*.31,.45+rand()*.71,.048,j%2?0x37632e:0x264f29,rand()*1.45)
 }
}
pot(3.68,-.78,.54,.34,true)
for(let j=0;j<5;j++)pot(9.42+j*.66,-5.93-rand()*.19,.05,.18+rand()*.12)
for(let j=0;j<18;j++){let a=j*Math.PI/36;let p=P(a,4.81,0);bush(p.x-11.38,-p.z-82.6,.26,.55+rand()*.4)
 arcCap(a,a+Math.PI/36,4.5,5.16,.39,.39,'trim',0x705042);arcSide(a,a+Math.PI/36,5.16,0,0,.39,.39,brick,0xe4dece)
 hit(p.x-11.61,p.x-11.15,-p.z-82.84,-p.z-82.36,0,.42)
}
function ivy(get,n,top,k){
 for(let i=0;i<n;i++){
 let t=(i+.45)/n,p=get(t,top),steps=7+Math.floor(rand()*k),a=rand()*6.28
 for(let j=0;j<steps;j++){
 let z=top-j*.175;if(z<.22)break
 let q=get(Math.max(.003,Math.min(.997,t+Math.sin(a+j*.36)*.032)),z);rod(p,q,.009,j%3?0x4c3927:0x604328);p=q
 if(j<6||rand()<.72)for(let l=0;l<(j<5?4:2);l++)leaf(p,rand()*6.28,.07+rand()*.15,.1+rand()*.08,.042+rand()*.04,[0x34511e,0x608137,0x435925,0x849039][(i+l)%4],rand()*.29)
 }
 }
}
ivy((t,z)=>P(t*1.57,4.557,z),41,7.24,36);ivy((t,z)=>P(t*1.57,4.21,z),33,7.24,28)
ivy((t,z)=>V(7.463,t*10.6,z),42,7.86,37);ivy((t,z)=>V(-.23,t*10.6,z),29,7.8,35)
ivy((t,z)=>V(.03+t*4.5,-.105,z),17,7.85,13)

// 北楼门廊和分类站之间留有检修通道
wall(1.52,16.65,-.01,4.34,1.55,3.37,brick)
box(1.52,16.55,3.33,4.71,2.65,.24,0xe4e3df)
for(let x of [.43,1.47]){
  box(x,15.83,.066,1.05,.1,2.35,0x283837)
  box(x,15.767,.21,.94,.05,2.13,0x435859)
  box(x,15.73,1.055,1,.044,.163,0xbd8257)
  rod(V(x,15.687,.84),V(x,15.687,1.25),.026,steel)
}
plaque(.96,15.715,2.77,0,-1,'以爱为源  育人为本',2.23,.59,'#d6dbd6','#914849')
for(let yy of [12.65,14.9])bush(-.52,yy+.32,.44,.63)
for(let j=0;j<10;j++)bush(-1.22,.32+j*.98,.53,.77)
for(let y of [1.6,5.75,8.5])for(let j=0;j<4;j++)leaf(V(-.5,y,.65),1.7+j*.9,1.17,3.38,.28,j%2?0x355f29:0x3b713b,rand()*.8)
for(let i=0;i<6;i++){let x=-1.4+i*.49;bush(x,-6.47,.45,.49)}
wall(-.19,-6.52,.02,2.9,.84,.45,stone)
for(let j=0;j<22;j++){let a=(j+.25)*Math.PI/44;bush(1.95+4.85*Math.sin(a),-1.25-4.85*Math.cos(a),.37,.54+rand()*.53)}
// 背面墙上的图解牌
function board(){
 let ca=document.createElement('canvas');ca.width=768;ca.height=470
 let g=ca.getContext('2d');g.fillStyle='#bd8951';g.fillRect(0,0,768,470);g.fillStyle='#faf4e6';g.fillRect(9,9,750,452)
 g.textAlign='center';g.fillStyle='#89613a';g.font='bold 39px Microsoft YaHei';g.fillText('洗手七步法',384,65)
 for(let j=0;j<7;j++){
  let x=117+178*(j%4)+(j>3?89:0),y=151+183*(j>>2)
  g.fillStyle=['#97c7d1','#d9b178','#d8b8a7','#8ebfad'][j%4];g.beginPath();g.arc(x,y,62,0,Math.PI*2);g.fill()
  g.save();g.translate(x,y);g.rotate(.17*j-.6);g.fillStyle='#fff0d3'
  g.beginPath();g.ellipse(0,11,25,24,0,0,7);g.fill();for(let f=0;f<4;f++){g.beginPath();g.roundRect(-23+f*12,-35+Math.abs(f-1)*5,10,46,5);g.fill()}
  g.rotate(-.8);g.fillRect(-31,-14,12,33);g.restore()
  g.fillStyle='#564938';g.font='bold 22px Microsoft YaHei';g.fillText(['掌心相对','手背交替','清洁指缝','弯曲指节','旋转拇指','揉搓指尖','清洗手腕'][j],x,y+89)
 }
 const map=new T.CanvasTexture(ca);map.colorSpace=T.SRGBColorSpace
 let o=new T.Mesh(new T.PlaneGeometry(1.64,1),new T.MeshBasicMaterial({map}))
 o.position.copy(P(.26,4.602,1.77));o.rotation.y=.26;scene.add(o)
}
board()
// 二层南端一侧为玻璃护栏



// 砖墙收边、地漏、屋面排水
for(let i=0;i<2;i++){
 const z=.54+i*3.46
 box(3.7,5.3,z+3.312,7.38,10.58,.11,brick)

 
 for(let j=0;j<9;j++)box(3.7,.9+j*1.12,z+2.957,7.1,.006,.004,0xaa9984)
}
for(let yy of [1.3,6.8,10.3]){box(-3.45,yy,.103,.46,.62,.007,0x505353);for(let j=0;j<11;j++)box(-3.45,yy-.28+j*.056,.11,.44,.023,.006,0x878983)}
for(let y of [1.7,4.9,8.4]){box(7.408,y,1.796,.16,2.57,.07,stone)}
for(let i=0;i<3;i++){let a=.44+.23*i;for(let j=0;j<10;j++)leaf(P(a+.023*j,4.51,.89+.12*j),rand()*6.28,.38,.48,.12,j%2?0x3a7740:0x285d28,.39)}
// 北庭西桥。由 N4 三楼经蓝棚平台进入 N1 四楼
{
 const {x,lo,mid,hi,start,door,turn,end,count}=westStair
 const W=(x,y,z)=>new T.Vector3(x,z,-y),metal=0xb5bdc1,cold=0x848c8e,base=0x3c464c,white=0xe4e1d9
 const pipe=(x,y,z,a,b,c,r=.023,m=metal)=>rod(W(x,y,z),W(a,b,c),r,m)
 const solid=(x,y,z,w,d,k,m)=>worldBox(x,y,z,w,d,k,m,true)
 const wall='westBrick'
 surfaceMat(wall,'#81574b',9,32,'#cca99572',.20)
 mats.westBlue=new T.MeshStandardMaterial({color:0x008ed3,transparent:true,opacity:.78,roughness:.32,metalness:.1,side:T.DoubleSide,depthWrite:false})
 mats.westGlass=new T.MeshStandardMaterial({color:0x73b0b1,transparent:true,opacity:.4,roughness:.21,metalness:.15,depthWrite:false})
 function stairs(y0,y1,z0,outside){
  let run=y0-y1,delta=mid-lo,n=count,angle=-Math.atan2(delta,run),d=run/n,k=delta/n
  function beam(a,lift,width,depth,c){worldBox(a,(y0+y1)/2,z0+delta/2+lift-depth/2,Math.hypot(run,delta),width,depth,c,false,angle,Math.PI/2)}
  beam(x,-.126,1.97,.114,base)
  for(let i=0;i<n;i++){
    let y=y0-(i+.5)*d,z=z0+(i+1)*k
    worldBox(x,y,z-k-.086,1.92,d+.002,k+.06,0x777f81)
    worldBox(x,y,z-.047,1.94,d+.002,.055,'nStone')
    for(let e of [.026,.055])worldBox(x,y+d/2-e,z+.011,1.84,.014,.008,base)
    worldBox(x,y,z-k-.149,1.87,.047,.092,0x32383e)
  }
  for(let side of [-1,1]){
    let a=x+side*.95
    beam(a,-.105,.118,.36,outside?white:0x979da0)
    beam(a,.094,.144,.054,cold)
    beam(a,-.289,.13,.036,0x444c50)
    for(let dz of [.23,.89,1.105])pipe(a,y0,z0+dz,a,y1,z0+delta+dz,dz>1?.039:.021)
    for(let j=0;j<=2*n;j++){
     let y=y0-j*d/2,z=z0+k*j/2,heavy=j%5===0
     pipe(a,y,z+(heavy?.018:.219),a,y,z+(heavy?1.11:.89),heavy?.031:.015,heavy?metal:0x969e9c)
     if(heavy)worldBox(a,y,z+.068,.105,.118,.102,cold)
    }
    colliders.push({x0:a-.055,x1:a+.055,y0:y1,y1:y0,b:z0-.15,h:z0+delta+1.14,name:'西桥栏杆'})
  }
 }
 stairs(start,door,lo,true)
 stairs(turn,end,mid,false)
 worldBox(x,(door+turn)/2,8.77,2.05,door-turn,.234,'tile')
 for(let a of [x-.95,x+.95])pipe(a,door,mid+1.105,a,turn,mid+1.105,.039)
 // 红砖梯间与过道，向球场的一面留竖窗
 solid(-34.35,82.60,0,10.7,3.6,6.88,wall)
 solid(-35.41,82.6,6.86,8.58,3.6,7.59,wall)
 solid(-31.16,82.53,6.84,.16,3.74,7.61,wall)
 solid(-29.02,82.6,6.86,.16,3.6,3.35,wall)
 solid(-29.02,82.6,12.65,.16,3.6,1.80,wall)
 for(let [a,d] of [[81.07,.54],[82.89,1.31],[84.19,.42]])solid(-29.02,a,10.21,.16,d,2.44,wall)
 for(let a of [81.79,83.76]){
  solid(-29.015,a,10.21,.045,.88,2.44,'westGlass')
  for(let y of [a-.423,a+.423])worldBox(-29.01,y,10.21,.18,.056,2.44,metal)
  for(let z of [10.19,12.03,12.61])worldBox(-29.01,a,z,.18,.87,.068,metal)
 }
 worldBox(-30.06,82.64,14.22,2.24,3.6,.235,wall)
 solid(x,84.31,6.85,2.04,.18,2.13,wall)
 solid(x,84.31,11.61,2.04,.18,2.79,wall)
 worldBox(-34.36,84.39,14.33,10.79,.19,.21,wall)
 worldBox(-28.936,82.56,14.33,.165,3.83,.21,wall)
 for(let a of [-29.04,-31.12,-35.38,-39.5])worldBox(a,84.43,0,.26,.19,14.38,wall)
 for(let a of [-31.12,-29.05])worldBox(a,84.37,8.94,.145,.16,2.72,0x4e514d)
 worldBox(x,84.422,11.53,2.14,.128,.118,0x414a4e)
 for(let z of [4.36,6.09])worldBox(-28.992,82.24,z,.08,1.77,.09,0x8f8479)
 worldBox(-28.974,82.24,4.43,.081,1.66,1.67,0x394d52)
 for(let a of [81.4,82.23,83.06])worldBox(-28.906,a,4.4,.068,.062,1.74,metal)
 // 两侧固定的曲面蓝棚，细钢檩和压条
 function crown(t){return 11.76-.34*t+.158*Math.sin(t*Math.PI)}
 for(let j=0;j<9;j++){
   let t=j/9,y=84.28+2.74*t,dy=2.74/9,z=crown(t),v=crown(t+1/9)
   worldBox(x,y+dy/2,(z+v)/2-.018,Math.hypot(dy,v-z)+.006,2.49,.04,'westBlue',false,Math.atan2(v-z,dy),Math.PI/2)
   for(let a of [-1.22,-.59,0,.59,1.22])pipe(x+a,y,z-.046,x+a,y+dy,v-.046,.025,base)
 }
 for(let j=0;j<=4;j++){
  let t=j/4,y=84.28+2.74*t,z=crown(t)
  worldBox(x,y,z-.103,2.51,.045,.072,base)
 }
 for(let a of [x-1.15,x+1.15]){
  pipe(a,84.4,11.11,a,85.26,11.68,.027,base)
  pipe(a,start,10.86,a,86.37,11.48,.027,base)
 }
 // 西翼外廊，绿色玻璃分隔及不锈钢边框
 for(let fl=1;fl<5;fl++){
  let z=3.6*fl
  worldBox(-29.107,91.97,z-.377,.132,10.04,.39,0xd1d9dc)
  for(let j=0;j<8;j++){
   let a=86.96+j*1.254
   worldBox(-29.143,a+.621,z+.08,.016,1.212,.87,'westGlass')
   worldBox(-29.104,a,z+.006,.081,.068,1.12,metal)
   for(let v of [.11,.91])worldBox(-29.093,a,z+v,.062,.214,.052,metal)
  }
  pipe(-29.10,86.95,z+1.12,-29.10,97,z+1.12,.037,0xd6d9d6)
  worldBox(-29.117,86.979,z,.112,.094,1.13,metal)
  if(fl===2) continue
  worldBox(-29.89,86.924,z-.33,1.66,.092,.332,0xd7dcdc)
 }
 // 砖墙边窗、百叶和落水管
 for(let a of [-36.8,-33.35,-30.22]){
   let z=a===-30.22?4.12:4.38
   worldBox(a,84.409,z,1.61,.044,1.57,0x344449)
   for(let i of [-.78,0,.78])worldBox(a+i,84.45,z,.067,.075,1.57,0xb9b7ae)
   for(let i of [0,1.49])worldBox(a,84.46,z+i,1.67,.1,.084,metal)
   worldBox(a,84.43,z+1.59,1.65,.07,.62,0x657578)
 }
 for(let a of [-36.31,-33.47]){
  worldBox(a,86.916,1.79,2.67,.104,.81,0x241f20)
  for(let j=0;j<10;j++)worldBox(a,86.844,1.79+.079*j,2.63,.093,.029,0x686964)
  for(let j of [-1.31,-.44,.44,1.31])worldBox(a+j,86.835,1.77,.055,.095,.86,cold)
 }
 pipe(-31.68,86.806,.14,-39.56,86.806,.14,.047,0x9f8170)
 for(let a of [-31.67,-39.57]){
  pipe(a,86.805,.14,a,86.805,8.68,.047,0x907769)
  for(let z of [.26,2.16,4.55,7.08])worldBox(a,86.851,z,.15,.19,.055,0x745952)
 }
 for(let a of [-29.4,-32.6,-38.81])worldBox(a,85.68,.024,.09,2.51,.024,0x787777)
 worldBox(-35.372,86.932,.005,8.64,.056,6.87,wall)
 worldBox(-35.38,86.904,.024,8.63,.044,.096,0x51423e)
 worldBox(-34.87,85.68,.016,9.77,2.53,.019,'nStone')
 // 路旁长盆和树池
 for(let a of [-31.78,-34.65,-37.86]){
  solid(a,84.86,.026,1.72,.555,.438,0x5c493e)
  worldBox(a,84.86,.464,1.76,.59,.056,0x756352)
  worldBox(a,84.86,.519,1.67,.52,.019,0x3a3024)
  for(let j=0;j<5;j++)bush(a+.312*j-.624-11.38,2.26,.54,.33+rand()*.15,21)
 }
 for(let [a,b,w,d] of [[-41.95,83.55,4.38,2.54],[-42.38,92.55,5.12,10.95],[-23.46,81.64,9.52,1.15]]){
  solid(a,b,0,w,d,.31,'nStone')
  worldBox(a,b,.309,w-.176,d-.15,.038,0x413821)
  for(let j=0;j<Math.floor(w*d*1.85);j++)bush(a-11.38+(rand()-.5)*(w-.53),b-82.6+(rand()-.5)*(d-.53),.34,.46+.37*rand(),22)
 }

// 支承、顶灯和出口石槛
worldBox(x,80.62,10.823,1.9,.49,.026,'tile')
worldBox(x,82.21,14.196,.32,.75,.036,'light')
worldBox(x,84.02,11.485,.65,.08,.051,'light')
for(let z of [0,3.6,7.2,10.8]){
 for(let a of [87.595,89.755])pipe(-31.1,a,z+1.096,-37.71,a,z+4.696,.048,0x657172)
}
for(let z of [7.2,10.8,14.4]){
 worldBox(-29.114,89.62,z-.384,.16,5.35,.405,0xcfd7da)
 for(let a of [87.35,88.78,90.42,92.11,93.68,95.36])worldBox(-29.149,a,z+.91,.115,.142,.09,metal)
}
// 南楼靠球场的银灰立面和竖向遮阳条
for(let k=0;k<3;k++){
 let a=-28.745+(k+.5)*38.8/11
 for(let j=1;j<=4;j++){
  let z=3.6*j
  worldBox(a,80.91,z-.395,3.525,.28,.564,0xa3b0b7)
  worldBox(a,80.929,z+.089,3.525,.156,.848,0x91a0a8)
  worldBox(a,80.901,z+.938,3.41,.054,2.24,'westGlass')
  for(let u of [-.76,0,.76])worldBox(a+u,80.976,z+.887,.068,.11,2.23,white)
  for(let v of [.9,2.62,3.135])worldBox(a,80.98,z+v,3.52,.092,.064,white)
  if(j===4)for(let u of [-1.08,-.36,.36,1.08])worldBox(a+u,81.109,z+.849,.157,.397,2.47,0xa9b5bb)
  if(j<4&&k!==1){
   worldBox(a+.39,81.218,z+.131,.91,.443,.593,0xc9cac1)
   for(let i=0;i<9;i++)worldBox(a+.38,81.443,z+.187+i*.054,.744,.027,.025,0x56626a)
  }
 }
 worldBox(a,80.962,17.59,3.526,.458,.635,0xbcc6cb)
 for(let v of [-1.765,1.765])worldBox(a+v,81.035,3.23,.45,.348,14.74,0x9daab2)
}
for(let a of [-25.22,-21.7,-18.19]){
 for(let hgt of [6.8,10.4,14,17.6])worldBox(a,81.213,hgt,.451,.023,.029,0x646f7a)
}
colliders.push({x0:-28.71,x1:-18.18,y0:80.87,y1:80.97,b:3.6,h:17.9,name:'银灰外窗'})
// 靠跑道的一段护栏向南留出下场口
for(let a of [-44.81,-44.78]){
 for(let z of [.11,1.03,1.13])pipe(a,85.54,z,a,95.87,z,z>1?.03:.019)
}
for(let j=0;j<=70;j++)pipe(-44.79,85.54+.147*j,j%7?.105:0,-44.79,85.54+.147*j,1.058,j%7?.014:.032)
solid(-44.8,90.708,.05,.178,10.36,.115,0xbab9b0)
colliders.push({x0:-44.9,x1:-44.7,y0:85.54,y1:95.87,b:0,h:1.13,name:'北庭西侧护栏'})
// 爬山虎，沿窗框和墙角生长
let ivy=document.createElement('canvas');ivy.width=512;ivy.height=1024
let pen=ivy.getContext('2d')
function trail(px,py,len,r,dx){
 let n=Math.round(len/8),cur=px
 for(let j=0;j<n;j++){
  let x1=cur+rand()*17-8.5+dx,y=py+j*8
  pen.lineWidth=r;pen.strokeStyle='#51462c';pen.beginPath();pen.moveTo(cur,y);pen.lineTo(x1,y+9);pen.stroke()
  if(j%12===0&&r>2)trail(x1,y,rand()*172+77,1.5,rand()*6-3)
  pen.save();pen.translate(x1,y);pen.rotate((j%2?1:-1)*(.37+rand()*.86))
  let q=.24+rand()*.52;pen.scale(q,q)
  pen.beginPath();pen.moveTo(0,0);pen.quadraticCurveTo(8,-7,17,6);pen.lineTo(12,8);pen.lineTo(16,18);pen.lineTo(8,16);pen.lineTo(0,30);pen.lineTo(-8,18);pen.lineTo(-16,20);pen.lineTo(-12,10);pen.lineTo(-16,5);pen.quadraticCurveTo(-8,-6,0,0)
  pen.fillStyle=['#3b5927','#608034','#729b4d','#557833','#809b43','#5f8738','#304e24','#a6b959'][Math.floor(rand()*8)];pen.fill()
  pen.restore();cur=x1
 }
}
for(let k=0;k<12;k++)trail(86+rand()*328,-12,70+rand()*880,2.3+rand()*1.7,rand()*1.12-.56)
const mt=new T.CanvasTexture(ivy);mt.colorSpace=T.SRGBColorSpace;mt.anisotropy=4
let fronds=[]
function fall(a,b,c,w,len,rot=0){fronds.push([a,b,c,w,len,rot])}

for(let i=0;i<8;i++){
 let t=i/7
 fall(-28.805+.05*rand(),80.9+3.39*t,14.45,.92+rand()*.93,2.15+rand()*4.5,Math.PI/2)
 fall(-31.65-t*5.6,84.58,14.46,1.62,2.1+rand()*3.5)
}
for(let a of [81.21,82.82,84.29]){
 fall(-28.81,a,11.32,1.13,4.52+rand()*2.28,Math.PI/2)
 fall(-28.82,a,6.61,.99,2.38+rand()*2.48,Math.PI/2)
}
for(let a of [-31.79,-32.2,-35.32,-38.77,-39.3]){
 fall(a,84.584,11.75,1.26,5.11+rand()*4.41)
 fall(a,84.586,6.14,.61,.76+rand()*4)
}
for(let a of [-28.6,-26.1,-25.4,-21.62,-18.61]){
 fall(a,81.337,18.2,1.57,2.19+rand()*3.1)
 fall(a+.33,81.353,14.56,1.87,.46+rand()*1.2)
}
for(let a of [87.16,87.94,88.3,89.11,90.13]){
 fall(-28.984,a,14.19,.92,1.23+rand()*.91,Math.PI/2)
 fall(-28.963,a,10.65,.81,.33+rand()*.68,Math.PI/2)
}
fall(-31.84,86.79,12.13,1.22,6.4)
fall(-31.73,86.78,7.92,1.01,3.74)
let vines=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshLambertMaterial({map:mt,alphaTest:.32,side:T.DoubleSide}),fronds.length),obj=new T.Object3D()
fronds.forEach(([a,b,c,w,d,ang],k)=>{
 obj.position.set(a,c-d/2,-b)
 obj.scale.set(w,d,1)
 obj.rotation.set(0,ang,(rand()-.5)*.146)
 obj.updateMatrix();vines.setMatrixAt(k,obj.matrix)
})
vines.name='北庭西侧 · 砖墙爬山虎';vines.receiveShadow=!LOW;scene.add(vines)


}
poles();finish()
}



// N5 与 N1 的二层走廊，南端横跨跑道至 E1
{
const deck=(x,y,w,d)=>{
  worldBox(x,y,3.32,w,d,.29,0x59636a); worldBox(x,y,3.602,w-.01,d-.01,.018,'tile')
  const side=w>d, n=Math.ceil(Math.max(w,d)/1.16)
  for(let j=0;j<n;j++)worldBox(x+(side?w:0)*((j+.5)/n-.5),y+(side?0:d)*((j+.5)/n-.5),3.17,side?.115:w,side?d:.115,.16,0x465259)
}
function fence(x,y,w,d,glass=false){
 const a=w>d, n=Math.ceil(Math.max(w,d)/(glass?1.22:.145))
 if(glass)worldBox(x,y,3.58,w,d,1.1,'glass',true)
 else {colliders.push({x0:x-w/2,x1:x+w/2,y0:y-d/2,y1:y+d/2,b:3.58,h:4.68})}
 for(const [z,c,k] of [[3.13,0x68737a,.42],[3.55,0x9ca2a1,.09],[3.68,0x889296,.05],[4.64,0xb5babb,.075]])worldBox(x,y,z,a?w:.115,a?.115:d,k,c)
 for(let i=0;i<=n;i++){const s=i%8&&i<n?.032:.072;worldBox(x+(a?w:0)*(i/n-.5),y+(a?0:d)*(i/n-.5),3.59,s,.051,1.06,0x98a3a5)}
}

deck(2.43,84.05,2.24,6.5)
fence(1.34,84.05,.063,6.5);fence(3.52,84.05,.063,6.5)

// 北庭二层外廊南端上行一层，接三层横桥及东侧露台。
const {south,north,steps,low,high}=northFlight
const run=north-south, rise=high-low, step=run/steps, riser=rise/steps
const angle=-Math.atan2(rise,run),length=Math.hypot(run,rise)
const steel=0x727d82, cap=0xc4c7c4, shadow=0x495359
function slope(x,lift,w,d,col){
 worldBox(x,(south+north)/2,(low+high)/2+lift-d/2,length,w,d,col,false,angle,Math.PI/2)
}
function barrier(x0,x1,y0,y1,z0,z1){
 colliders.push({x0,x1,y0,y1,b:z0,h:z1,name:'北庭连桥护栏'})
}
// 二层玻璃栏杆在梯前收口，最后一段改为竖杆
deck(3.27,(north+80.8)/2,.54,80.8-north)
fence(3.505,76.51,.065,8.58,true)
worldBox(3.54,76.51,3.135,.16,8.58,.49,0xe1dfd7)
fence(3.505,(72.22+north)/2,.065,72.22-north)
worldBox(1.95,70.25,3.34,3.18,.12,.27,"tile")
worldBox(1.15,70.25,6.96,1.48,.13,.25,0xd7d3cd)
worldBox(3.22,77.41,6.98,.51,6.8,.22,0xd7d3cd)
worldBox(3.22,77.41,7.2,.51,6.8,3.24,'brick',true)
worldBox(3.22,77.41,10.44,.52,6.8,.18,0xdbd8ce)
for(let cy of [76.24,78.18,80.16])worldBox(3.24,cy,6.952,.18,.18,.034,"light")
for(let x of [1.51,3.35])for(let y of [87.03,81.07]){
 worldBox(x,y,0,.22,.29,3.33,0x7e898e,true);for(let dx of [-.115,.115])worldBox(x+dx,y,0,.042,.34,3.31,0xa5afb2);worldBox(x,y,3,.41,.42,.18,0x657178)
}
// 灰石踏步，踏步前缘防滑条，钢底板和两侧连续斜梁
slope(2.695,-.147,1.77,.175,shadow)
for(let j=0;j<steps;j++){
 const yc=north-(j+.5)*step,top=low+(j+1)*riser
 worldBox(2.695,yc,top-riser-.088,1.72,step+.001,riser+.087,'nStone')
 worldBox(2.695,yc,top-.044,1.736,step+.004,.047,0xc1bfb5)
 for(let o of [.031,.063])worldBox(2.695,yc+step/2-o,top+.004,1.66,.018,.006,0x4b5152)
 for(let x of [1.855,3.55]){
   for(let v of [-.25,.25]){
    let yy=yc+v*step,z=low+(north-yy)*rise/run
    worldBox(x,yy,z+.035,.039,.04,1.055,0x899296)
   }
   if(j%4===0)worldBox(x,yc,top-.15,.074,.066,1.105,steel)
 }
}
for(let x of [1.855,3.55]){
 slope(x,-.106,.135,.397,steel)
 slope(x,-.32,.175,.045,cap)
 slope(x,.116,.135,.065,cap)
 slope(x,.264,.065,.06,0x959fa2)
 slope(x,1.083,.105,.077,cap)
 for(let y of [south,north])worldBox(x,y,(y===south?high:low)-.28,.115,.122,1.43,0x9da6a8)
 barrier(x-.052,x+.052,south,north,low-.15,high+1.12)
}
// 梯侧与原教学楼内楼梯分隔，顶部接原三层走廊
worldBox(1.755,66.59,3.6,.14,7.18,6.98,'nBrick',true)
worldBox(1.743,61.94,6.99,.23,2.06,.22,'tile')
worldBox(1.76,65.465,10.49,3.43,9.37,.19,0xdddcd3)
worldBox(3.27,65.44,10.67,.54,9.38,3.69,'brick',true)
worldBox(3.28,65.44,14.36,.55,9.38,.14,0xe5e0d3)
worldBox(3.27,65.44,14.5,.54,9.38,3.49,'brick',true)
worldBox(3.28,65.44,17.99,.55,9.38,.14,0xdedccf)
worldBox(1.62,75.46,3.6,.14,6.62,3.55,"tile",true)
for(const y of [71.32,79.74,76])worldBox(2.56,y,6.86,.21,.42,.055,"light")
for(const y of [62.2,65.1,68.18])worldBox(2.46,y,10.46,.23,.32,.038,"light")
// 横桥在高平台一侧留出口
function railing(x,y,w,d,base=high){
 const along=w>d,sz=Math.max(w,d),n=Math.ceil(sz/.139)
 barrier(x-w/2,x+w/2,y-d/2,y+d/2,base,base+1.1)
 for(let [z,k,c] of [[.035,.102,steel],[.185,.04,steel],[1.055,.07,cap]])worldBox(x,y,base+z,along?w:.092,along?.092:d,k,c)
 for(let j=0;j<=n;j++){
  let v=j/n-.5,t=j===0||j===n||j%8===0?.066:.032
  worldBox(x+(along?v*w:0),y+(along?0:v*d),base+.045,t,t,1.03,j%8?0x848b8c:0x6f797c)
 }
}
worldBox(4.715,61.985,6.935,6.01,2.03,.265,0x677274)
worldBox(4.715,61.985,7.194,6.01,2.03,.024,'tile')
for(let y of [61.02,62.95]){
 worldBox(4.74,y,6.675,6,.121,.466,steel)
 for(let z of [6.65,7.126])worldBox(4.74,y,z,6.05,.19,.047,0x949da1)
 for(let j=0;j<7;j++)worldBox(1.83+j*.967,y,6.697,.047,.157,.428,0x858c90)
}
for(let j=0;j<9;j++)worldBox(2.03+.68*j,61.99,6.76,.097,1.91,.184,shadow)
railing(4.82,61.021,5.9,.061)
railing(5.644,62.958,4.18,.065)
for(let i=0;i<18;i++){
 let x=3.69+i*.231
 worldBox(x,63.03,7.515,.232,.219,.405,0xc4bba0)
 worldBox(x,63.03,7.92,.233,.234,.063,0xb5ad90)
 for(let j=0;j<4;j++){
  const v=Math.sin(34*i+2.7*j)
  worldBox(x+.053*j-.08,63.045+.071*v,8.02+.05*v,.108,.172,.21+.14*v,j%2?0x416633:0x638142,false,v*.44)
 }
}
// 东楼向西挑出的红砖平台，北侧包边、白色托梁与开放栏杆
worldBox(8.923,66.574,6.84,2.43,11.46,.369,0xdcd9cf)
worldBox(8.923,66.574,7.201,2.43,11.46,.023,'tile')
worldBox(7.767,67.69,6.575,.246,9.48,.63,'nBrick')
worldBox(8.918,72.424,6.405,2.536,.279,.837,'nBrick')
worldBox(8.92,72.396,6.204,2.336,.209,.205,0xe9e5dc)
worldBox(7.9,72.432,3.26,.431,.271,3.39,'nBrick')
worldBox(7.746,72.267,6.42,.177,.514,.818,'nBrick')
worldBox(8.93,72.263,7.145,2.441,.388,.086,'tile')
worldBox(8.92,72.422,7.233,2.582,.327,.075,0xcac5ba)
worldBox(8.92,72.06,6.17,2.36,.24,.46,0xdddcd5)
worldBox(8.9,60.876,6.6,2.37,.16,.636,'nBrick')
railing(7.766,67.703,.064,9.51,7.218)
railing(8.938,72.443,2.414,.063,7.248)
railing(8.952,60.895,2.396,.055,7.22)
for(let j=0;j<4;j++){
 const y=63.29+2.9*j
 worldBox(8.98,y,6.51,2.08,.272,.33,0xdddcd5)
 worldBox(7.88,y,0,.377,.388,6.82,'nBrick')
}
for(let i=0;i<15;i++){
 let y=63.28+i*.61,z=7.35-.08*Math.cos(i)
 worldBox(7.66,y,z-.157,.173,.65,.205,0x536536)
 for(let j=0;j<3;j++)worldBox(7.562,y+.148*j,z-.121,.14,.208,.27+.095*Math.sin(7*i+j),j===1?0x6d893e:0x3c6529,false,.255)
}

// 南侧教学楼白色窗间墙和红砖竖肋
for(let bay=0;bay<5;bay++){
 const w=22.88/7,x=8.3+(bay+.5)*w
 for(let k=0;k<6;k++){
  let z=k*3.6;if(k>=2){const width=21.97/6,xx=10.12+(bay+.5)*width;worldBox(xx,72.321,z+.012,width-.41,.055,.809,0xdad8d0);worldBox(xx,72.327,z+2.755,width-.41,.068,.82,0xdeddd5);worldBox(xx-width/2+.19,72.353,z,.38,.143,3.61,"nBrick");continue}
  worldBox(x,72.321,z+.012,w-.41,.055,.809,0xdad8d0)
  worldBox(x,72.327,z+2.755,w-.41,.068,.82,0xdeddd5)
  worldBox(x-w/2+.19,72.353,z,.38,.143,3.61,'nBrick')
 }
}
for(let k=0;k<4;k++){
 const y=63.84+2.55*k
 worldBox(8.14,y,0,.46,.45,6.96,'umber',true)
 worldBox(7.95,y,0,.064,.57,.3,0x9b8b7c)
 if(k>0){worldBox(8.05,y-1.27,3.21,.45,2.55,.37,'umber')
 worldBox(7.59,y,2.64,.93,.03,.038,0xaaa799,false,-.48)
 for(let j=0;j<8;j++)worldBox(7.21+j*.076,y+.087*Math.sin(j*.71),2.47-j*.038,.087,.045,.41,j<2?0xeee9dd:k===2?0x852f38:0xc3272a,false,-.32)}
}
}

}
