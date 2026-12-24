// South approach. The two garden shots give the planting and wall finishes,
// not a survey of the paths or a legible inscription. Keep their pattern approximate.
export function addGarden({THREE:T,scene,box:B,mats,white,steel,LOW}){
 const group=new T.Group()
 group.name='南区 · 弧廊与绿篱'
 scene.add(group)
 let seed=706
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647),PI=Math.PI
 const tone=new T.Color(),xyz=[],rgb=[],glazing=[],shrubs=[],pots=[]
 const tri=(a,b,c,color)=>{
  tone.set(color)
  for(const p of [a,b,c]){xyz.push(p[0],p[2],-p[1]);rgb.push(tone.r,tone.g,tone.b)}
 }
 function quad(a,b,c,d,color){tri(a,b,c,color);tri(a,c,d,color)}
 function slab(plan,z,w,color){
  const p=plan.map(([x,y])=>new T.Vector2(x,y)),faces=T.ShapeUtils.triangulateShape(p,[])
  for(let i=0;i<p.length;i++){
   const a=plan[i],b=plan[(i+1)%p.length]
   quad([...a,z],[...b,z],[...b,z+w],[...a,z+w],color)
  }
  for(const f of faces){
   const at=v=>f.map(k=>[...plan[k],v])
   tri(...at(z+w),color);tri(...at(z),color)
  }
 }
 function shrub(x,y,z,w,d,h,c){shrubs.push([x,z,-y,w*.5,h*.5,d*.5,c])}
 function cyl(x,y,z,r,h,c){pots.push([x,z+h*.5,-y,r,h,r,c])}
 // Follow both sides of the inside bend. Track paint remains above this apron.
 const apron=[[-10,-36],[-9,-5],[-8.84,.7],[-8.45,2.95],[-7.5,5.6],[-6.36,7.1],[-5.3,8],[3.7,8],[3.7,4.13],[2,4.1],[1.11,3.85],[-.81,3.25],[-1.43,2.7],[-1.58,1.78],[-1.6,-4.14],[-1.25,-4.62],[4.9,-4.62],[6.04,-5.37],[6.04,-8.15],[-1.5,-8.15],[-2.3,-8.66],[-2.67,-9.4],[-2.67,-23.61],[-2.39,-24.22],[-1.64,-24.77],[5.7,-24.77],[5.7,-27.87],[3.7,-27.87],[1.42,-29],[.3,-31.25],[-2.76,-35.5],[-3.7,-37.2],[-4.9,-38.3],[-7.2,-38.8],[-15.3,-38.33],[-17.48,-38.1],[-17.48,-34.24],[-12,-33.85]]
 slab(apron,.011,.056,0x397d69)
 // Brick side walls and white horizontal stripe insets at the approach.
 for(const [x,a,b] of [[8.49,-5.47,5.8],[8.99,-32.35,-20.09],[2.08,-59.6,-41.15]]){
  const w=b-a,mid=(a+b)/2
  B(x-.13,mid,0,.24,w,17.6,'umber')
  for(let side of [-1,1])B(x-.28,mid+side*(w/2-.42),0,.39,.64,17.6,'umber')
  for(let i=0;i<9;i++)B(x-.29,mid,5.44+i*1.09,.104,w-1.82,.44,0xd9dfdf)
  B(x-.27,mid,16.83,.54,w+.05,.26,white)
  if(x>4){
   B(x-.32,mid,17.7,.64,w+.34,.68,white)
   for(let u=-2;u<=2;u++){
    const y=mid+u*1.74
    B(x-.345,y,1.23,.16,1.57,1.76,0x496166)
    for(let v=-2;v<=2;v++)B(x-.46,y+v*.376,1.21,.05,.056,1.82,0xcbd3d0)
    B(x-.47,y,2.55,.06,1.56,.065,white)
    B(x-.5,y,1.11,.28,1.65,.11,0xbcbdb6)
   }
  }
 }
 // Bowed loggia. Its first storey remains open to the existing hall stairs.
 const mid=-12.75,arc=q=>[3.52+2.84*q*q,mid+6.22*q]
 const border=Array.from({length:25},(_,i)=>arc(i/12-1))
 const plan=[...border,[8.39,mid+6.22],[8.39,mid-6.22]]
 for(let s of [-1,1]){
  const y=mid+s*6.82
  B(6.67,y,0,3.46,.94,18.34,'umber',true)
  B(5.02,y,0,.35,1.14,18.5,'umber')
  for(let k=1;k<=4;k++){
   B(4.78,y,3.66*k+.86,.1,.71,1.69,white)
   B(4.716,y,3.66*k+.97,.058,.53,1.44,0x506877)
   B(4.679,y,3.66*k+1.88,.03,.52,.034,white)
  }
 }
 for(let k=1;k<=5;k++){
  const z=3.66*k
  slab(plan,z-.28,.35,0xd5dbdb)
  if(k===5)break
  for(let j=0;j<24;j++){
   const a=border[j],b=border[j+1]
   const band=(u,v,c)=>quad([...a,z+u],[...b,z+u],[...b,z+v],[...a,z+v],c)
   band(.065,.93,0xdfe3de)
   band(.93,1.01,0x9dabae)
   if(j%3===2)band(1.01,2.71,0xeff0ed)
   else for(let [u,v] of [[1.01,2.14],[2.22,2.71]])for(let [p,z] of [[a,u],[b,u],[b,v],[a,u],[b,v],[a,v]])glazing.push(p[0],z+3.66*k,-p[1])
   band(2.71,3.38,0xe5e7e5)
   if(j%3!==2){
    B(a[0],a[1],z+.9,.138,.083,1.85,white)
    const m=arc((j+.5)/12-1)
    B(m[0],m[1],z+1.01,.081,.057,1.70,0xa3b0b5)
    band(2.14,2.22,0xeff2ea)
   }
  }
 }
 for(let s of [-1,1]){
  B(6.02,mid+s*5.41,.02,.76,.62,3.49,0xe0dfd8,true)
  B(6.02,mid+s*5.41,.02,.93,.78,.49,0x808581)
 }
 B(6.54,mid,18.35,5.36,15.11,.85,white)
 B(6.54,mid,19.16,5.52,15.22,.18,0xe2ded3)
 for(let s of [-1,1])B(5.16,mid+s*7.33,3.4,.52,.47,15.29,white)
 for(let y of [-15.6,-12.75,-9.9])B(6.13,y,3.33,1.51,.19,.07,'light')
 // Angled roof behind masonry flag bays.
 // y=-25.75 的旧旗阵让位给 b692 的教师风采墙 / 日新楼入口（只保留北端 1.1 处砖柱旗阵）。
 for(const y of [1.1]){
  const w=y>0?8.7:10.3
  B(6.51,y,3.45,3.71,w,.16,0x355754)
  B(4.7,y,3.21,.17,w,.38,0x495959)
  B(6.51,y,3.42,3.74,w,.055,0x95aeab)
  for(let k=-2;k<=2;k++){
   const yy=y+k*(w-.2)/4
   B(5.06,yy,0,.45,.44,3.46,'umber',true)
   B(5.06,yy,.06,.53,.55,.32,0x958981)
   B(6.42,yy,3.23,3.47,.09,.2,steel)
   B(4.812,yy,1.97,.053,.3,.41,0x932728)
   const flagsets=[[0xac3029,0xf2e8de,0x2e6c4c],[0x31395e,white,0xb32e29],[0xa53223,0xa53223,0xa53223],[0x345544,white,0xc23c2f],[0x283946,0xab2428,0xe0aa48]]
   const colors=flagsets[k+2],p=(u,h)=>[4.84-u*.95,yy+u*.34+.036*Math.sin(u*14),2.78+u*.64-h]
   quad(p(0,0),p(1,0),p(1,.042),p(0,.042),0xd4d6d7)
   for(let f=0;f<3;f++)for(let n=0;n<6;n++){
    let a=.28+.12*n,b=a+.12
    quad(p(a,f*.162),p(b,f*.162),p(b,f*.162+.162),p(a,f*.162+.162),colors[f])
   }
  }
 }
 // Evergreen borders with a clipped double motif and flower edging.
 function hedge(x,y,w,d,h,c){
  B(x,y,.187,w,d,h*.79,c)
  const n=Math.max(2,Math.ceil(w/.31)),m=Math.max(2,Math.ceil(d/.31))
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   let X=x+w*((i+.5)/n-.5),Y=y+d*((j+.5)/m-.5)
   shrub(X,Y,.15+h*.74,w/n+.17,d/m+.17,.32+.11*rnd(),new T.Color(c).multiplyScalar(.88+.39*rnd()))
  }
 }
 const gx=.07,gy=-13.92
 B(gx,gy,.025,5.27,10.97,.16,0xb9aea0)
 B(gx,gy,.185,4.98,10.72,.029,0x433b2e)
 for(let s of [-1,1]){
  hedge(gx+s*2.1,gy,.6,10.36,.55,0x628032)
  hedge(gx,gy+s*4.88,3.61,.6,.55,0x527428)
 }
 const patterns=[['0001100','0111000','1111111','1000001','1111111','1000001','1111111','1000001','1111111'],['1110010','0010111','1110101','1000111','1110010','0010111','0010010','0010011','0110111']]
 for(let j=0;j<2;j++)patterns[j].forEach((s,k)=>{
  for(let i=0;i<s.length;i++)if(s[i]==='1')hedge(gx+(i-3)*.409,gy+2.23-j*4.46+(4-k)*.456,.413,.459,.67,0x96b639)
 })
 for(let i=0;i<89;i++){
  const x=-2.58+rnd()*.38,y=gy-4.76+rnd()*9.52
  shrub(x,y,.36,.32,.29,.36,0x547334)
  shrub(x,y,.54,.16,.17,.11,[0xc75476,0xedabe3,0xea9578][i%3])
 }
 // Two round chess tables and stone seats on a separate pale strip.
 B(.57,-22.17,.021,6.2,4.55,.091,'tile')
 for(let x of [-.87,1.93]){
  cyl(x,-22.3,.11,.21,.61,0x98978e)
  cyl(x,-22.3,.72,.65,.13,0xd4cdbb)
  for(let j=0;j<5;j++){
   const a=2*PI*j/5,X=x+Math.sin(a)*1.04,Y=-22.3+Math.cos(a)*1.04
   cyl(X,Y,.11,.145,.38,0x888b85)
   cyl(X,Y,.49,.235,.11,0xd4ccba)
  }
 }
 // Feather palms with leaflet gaps, uneven profiles and gently turning crowns.
 function palm(x,y,h,r){
  cyl(x,y,.1,.2,h,0x857962)
  for(let q=.5;q<h;q+=.39)cyl(x,y,q,.215,.047,0x686457)
  for(let i=0;i<15;i++){
   let a=i*2.4,ca=Math.cos(a),sa=Math.sin(a),len=r*(.69+.41*rnd())
   const point=(t,u=0,d=0)=>[x+ca*t*len-sa*u,y+sa*t*len+ca*u,h+t*(3.15+i*.1)-t*t*(5.45-i*.18)-d]
   const N=LOW?10:17
   for(let j=0;j<N;j++){
    let t=j/N,l=(j+1)/N,w=.36*Math.sin(t*PI)**.53
    quad(point(t,-.024),point(l,-.024),point(l,.024),point(t,.024),0x718639)
    for(let sign of [-1,1]){
     let c=[0x436342,0x516f42,0x709351,0x627d42][(i+j)%4]
     quad(point(t),point(t+.79/N),point(l+.08,w*sign*.87,.25),point(t+.12,w*sign,.18),c)
    }
   }
  }
 }
 for(let [x,y,h,r] of [[-.28,.27,6.84,3.29],[1.32,-29.95,6.11,3.2],[-11.16,-9.56,8.74,3.56],[-12.8,-26,7.5,3.76]]){
  cyl(x,y,.018,.93,.31,0xc1b8a2)
  cyl(x,y,.324,.81,.041,0x564637)
  for(let j=0;j<12;j++)shrub(x+.55*Math.sin(j*.53),y+.55*Math.cos(j*.53),.46,.49,.43,.42,0x75843d)
  palm(x,y,h,r)
 }
 for(let [x,y] of [[.41,2.83],[2.29,3.19],[-.08,-3.44],[2.18,-3.13],[1.53,-27.45],[-1.3,-28.65]]){
  cyl(x,y,.045,.75,.18,0xcdbca9)
  for(let j=0;j<13;j++){
   let t=j/13,a=j*2.4,k=.61*(1-t)
   shrub(x+.28*Math.sin(a),y+.28*Math.cos(a),.65+1.47*t,.67+k,.68+k,.9,0x48602a+(j%2?0x0a0f04:0))
  }
 }
 // All fine objects share four draw calls. No bounding-box collider around the garden.
 function batch(list,geometry,name){
   const mesh=new T.InstancedMesh(geometry,new T.MeshLambertMaterial(),list.length),obj=new T.Object3D()
   list.forEach(([x,y,z,a,b,c,v],k)=>{obj.position.set(x,y,z);obj.scale.set(a,b,c);obj.updateMatrix();mesh.setMatrixAt(k,obj.matrix);mesh.setColorAt(k,tone.set(v))})
   mesh.castShadow=!LOW;mesh.receiveShadow=true;mesh.name=name;group.add(mesh)
 }
 batch(shrubs,new T.SphereGeometry(1,LOW?5:7,LOW?4:5),'球灌与花叶')
 batch(pots,new T.CylinderGeometry(1,1,1,LOW?9:16),'树池与石桌')
 if(glazing.length){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(glazing,3));g.computeVertexNormals()
   const pane=new T.Mesh(g,new T.MeshStandardMaterial({color:0x517781,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false,roughness:.34}))
   pane.name='弧廊外窗';group.add(pane)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 mesh.castShadow=!LOW;mesh.receiveShadow=true;mesh.name='弧廊与球场支路';group.add(mesh)
}
