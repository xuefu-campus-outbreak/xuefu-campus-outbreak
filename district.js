// Street axes traced on the project's level-19 aerial image, transformed into 
// campus coordinates. Occluded boundaries, storeys and shopfronts are estimates.
export function buildDistrict(T,scene,LOW,colliders){
 const group=new T.Group()
 group.name='学府街 · 校外街区'
 scene.add(group)
 let seed=5457
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647),pick=a=>a[Math.floor(rnd()*a.length)]
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=canvas.height=LOW?1024:1536
 const cell=canvas.width/8
 const plasters=['#cbc4b6','#e1dad0','#c9b5a6','#a9644b','#d5d4cd','#d8cabb']
 const shops=['文具书店','小食店','便利商店','图文快印','面线糊','眼镜店','书屋','早餐铺']
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 for(let k=0;k<64;k++){
   ctx.save()
   ctx.translate(k%8*cell,Math.floor(k/8)*cell)
   ctx.scale(cell/160,cell/160)
   let row=k>>3,wall=plasters[row%6],shop=row===6,roof=row===7
   rect(0,0,160,160,wall)
   if(roof){
     let red=pick(['#ba5738','#bc5c3f','#ae553b','#c26847'])
     rect(0,0,160,160,red)
     for(let j=0;j<160;j+=10){
       rect(j,0,3,160,'#64261982')
       rect(j+3,0,2,160,'#efb77db5')
       for(let i=0;i<160;i+=16){
         rect(j,i,10,2,'#76281848')
         rect(j,i,10,16,rnd()<.5?'#46120710':'#fffcd00d')
       }
     }
   }else{
     if(row===3){
       for(let i=0;i<160;i+=5){rect(0,i,160,.7,'#e1b59675')
       for(let j=(i%2)*8;j<160;j+=16)rect(j,i,.6,5,'#e1b59675')}
     }
     let barred=k%3===0||row===4
     let x=shop?7:barred?8:23,y=shop?40:29,w=160-x*2,h=shop?120:82
     rect(x-4,y-4,w+8,h+11,'#605b55')
     rect(x-4,y+h,w+8,6,'#eeeae0')
     for(let j=0;j<4;j++){
       let a=x+j*w/4
       rect(a,y,w/4,h,'#dbdad0')
       rect(a+2,y+3,w/4-3,h-5,pick(['#45545e','#39444c','#586875','#58605e','#27343d','#484a49']))
       rect(a+2,y+3,w/4-3,h*.18,'#adc5ca45')
       rect(a+2,y+h*.22,w/4-3,3,'#dfdfd8')
       if(rnd()<.33&&!shop)rect(a+3,y+h*.27,w*.17,h*.69,'#e3ddd070')
     }
     if(barred&&!shop)for(let i=0;i<h;i+=6)rect(x,y+i,w,1.6,'#c6c9c1')
     if(shop){
       rect(0,4,160,36,pick(['#96372b','#145959','#98382e','#375675','#ae672c']))
       ctx.textAlign='center';ctx.font='bold 23px Microsoft YaHei,sans-serif';ctx.fillStyle='#fff8df';ctx.fillText(shops[k%8],80,31)
       rect(9,110,142,9,'#cc6f40')
     } else {
       rect(0,143,160,13,pick(['#918477','#dad7cc','#a46750','#b7ae9f']))
       if(k%2){
         rect(97,119,54,28,'#4b433882');rect(99,117,52,26,'#dad9cc')
         for(let a=0;a<5;a++)rect(126,120+a*4,21,2,'#6b6d6e')
         ctx.fillStyle='#5f686b';ctx.beginPath();ctx.arc(112,130,10,0,Math.PI*2);ctx.fill()
       }
     }
     let shade=ctx.createLinearGradient(0,0,0,68)
     shade.addColorStop(0,'#1d1b1a88');shade.addColorStop(1,'#28272c00');rect(0,0,160,68,shade)
   }
   for(let j=0;j<240;j++)rect(rnd()*157,rnd()*149,1+rnd()*2,rnd()*9,'#261c1512')
   ctx.restore()
 }
 const atlas=new T.CanvasTexture(canvas)
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
 const detail=new T.MeshLambertMaterial({map:atlas,side:T.DoubleSide})
 const plain=new T.MeshLambertMaterial()
 const sets=new Map()
 let batch
 function section(n){
   if(!sets.has(n))sets.set(n,{boxes:[],leaves:[],xyz:[],uv:[],ix:[]})
   batch=sets.get(n)
 }
 // Coordinates are east, north and elevation.
 function panel(a,b,c,d,id){
   let {xyz,uv,ix}=batch,i=xyz.length/3
   for(let p of [a,b,c,d])xyz.push(p[0],p[2],-p[1])
   let u=id%8,v=7-(id>>3)
   for(let q of [[.015,.015],[.985,.015],[.985,.985],[.015,.985]])uv.push((u+q[0])/8,(v+q[1])/8)
   ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 function block(x,y,z,w,d,h,col,ang=0){
   batch.boxes.push([x,z+h*.5,-y,w,h,d,col,ang])
 }
 function segment(a,b,r,h,col){
   let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
   batch.boxes.push([(a[0]+b[0])/2,(a[2]+b[2])/2,-(a[1]+b[1])/2,Math.hypot(dx,dy,dz)+r*.48,h,r,col,Math.atan2(dy,dx),Math.atan2(dz,Math.hypot(dx,dy))])
 }
 const pale=0xdad5c7,ash=0x696560,steel=0x4d5556,clay=0x8e4430
 function grade(x,y){
   // Within this neighbourhood only the western roads cross a terrace.
   return x< -66?-3.6*Math.max(0,Math.min(1,(y+23)/10,(63-y)/8)):0
 }
 function tree(x,y,r,z=grade(x,y)){
   block(x,y,z-2,.38,.38,2+r*1.8,0x5e5140)
   for(let i=0;i<(LOW?3:6);i++){
     let a=i*2.4,q=(i?rnd()*.48+.25:0)*r
     let rr=r*(i?.58+rnd()*.23:1)
     batch.leaves.push([x+q*Math.sin(a),z+1.85*r+(rnd()-.5)*r*.64,-y+q*Math.cos(a),rr*.96,rr*.94,rr*.96,pick([0x385133,0x435d37,0x57724a,0x516b3d,0x354f3e]),a])
   }
 }
 function house(x,y,w,d,n,ang,style,shops=false,red=true){
   const ca=Math.cos(ang),sa=Math.sin(ang)
   const p=(u,v,h)=>[x+u*ca-v*sa,y+u*sa+v*ca,h]
   const B=(u,v,z,W,D,H,C)=>block(...p(u,v,z),W,D,H,C,ang)
   let a=w*.5,b=d*.5,H=n*3.2,z0=grade(x,y)
   let wall=parseInt(plasters[style].slice(1),16)
   B(0,0,-5,w-.1,d-.1,H+z0+5,wall)
   if(colliders&&x>-125&&x<130&&y>-132&&y<152){
     // Short inset wall runs preserve corner clearance on oblique streets.
     for(let s of [-1,1]){
       for(let i=-a+.4;i<a;i+=.72)post(i,s*(b-.49))
       for(let i=-b+.4;i<b;i+=.72)post(s*(a-.49),i)
     }
     function post(u,v){let [X,Y]=p(u,v,0);colliders.push({x0:X-.36,x1:X+.36,y0:Y-.36,y1:Y+.36,b:-5,h:H+z0})}
   }
   for(let s of [-1,1]){
     let bays=Math.max(2,Math.round(w/3.9)),side=Math.max(2,Math.round(d/4))
     for(let i=0;i<n;i++){
       let z=z0+i*3.2,shop=i===0&&shops&&s===1
       for(let j=0;j<bays;j++){
         let l=s*(a-j*w/bays),r=l-s*w/bays
         panel(p(l,s*b,z),p(r,s*b,z),p(r,s*b,z+3.2),p(l,s*b,z+3.2),(shop?6:style)*8+Math.floor(rnd()*8))
       }
       for(let j=0;j<side;j++){
         let l=s*(-b+j*d/side),r=l+s*d/side
         panel(p(s*a,l,z),p(s*a,r,z),p(s*a,r,z+3.2),p(s*a,l,z+3.2),style*8+Math.floor(rnd()*8))
       }
       let open=i>0&&s===1&&(style===4||style===1||shops)
       if(open){
         B(0,b+.42,z,w+.13,1.08,.16,pale)
         B(0,b+.91,z+.16,w,.13,.42,wall)
         B(0,b+.91,z+1.02,w,.06,.07,steel)
         for(let j=0;j<=bays*2;j++)B(j*w/(2*bays)-a,b+.91,z+.54,.055,.06,.51,steel)
       }
       if(shop){
         B(0,b+.63,z+2.48,w,1.35,.11,pick([0x485b56,0xa95a4c,0x9c784e]))
         for(let j=0;j<=bays;j++)B(j*w/bays-a,b+.67,z,.21,.22,2.49,wall)
       }
     }
   }
   let e=H+z0
   B(0,0,e,w+.38,d+.38,.22,pale)
   if(!red){
     for(let s of [-1,1]){
       B(0,s*b,e+.22,w,.18,.67,wall);B(s*a,0,e+.22,.18,d,.67,wall)
     }
     B(a*.42,-b*.34,e+.22,3.2,3.8,2.1,wall);B(a*.42,-b*.34,e+2.32,3.46,4,.18,pale)
     B(-a*.4,-b*.27,e+.22,1.4,1.4,1.6,0x989995)
     return
   }
   let rise=Math.min(b*.45,2.95),u=a+.49,v=b+.58,top=e+.28+rise
   for(let s of [-1,1]){
     // Stepped brick pediments and white coping on both gable ends.
     for(let j=0;j<10;j++)B(s*(a-.15),0,e+.22+j*rise/10,.27,d*(1-j/10),rise/10+.01,clay)
     const bays=Math.ceil(w/3.6)
     for(let j=0;j<bays;j++){
       let l=s*(u-j*2*u/bays),r=l-s*2*u/bays
       panel(p(l,s*v,e+.27),p(r,s*v,e+.27),p(r,0,top),p(l,0,top),56+Math.floor(rnd()*8))
     }
     B(0,s*v,e+.15,w+1.08,.16,.17,clay)
     for(let side of [-1,1]){
       segment(p(s*u,side*v,e+.3),p(s*u,0,top),.28,.19,pale)
     }
     let pts=[[u-1.45,.13],[u-.48,.26],[u+.09,.53],[u+.45,.99],[u+.6,1.38]]
     for(let j=1;j<pts.length;j++){
       let peak=q=>p(s*q[0],0,top+q[1])
       segment(peak(pts[j-1]),peak(pts[j]),.23,.3-j*.045,ash)
     }
   }
   B(0,0,top-.07,2*u-2.76,.34,.28,ash)
 }
 // Each row specifies the ends of the principal roof line in metres.
 function row(x,y,X,Y,d,n,count,shop=false,flat=false,style=-1){
   let l=Math.hypot(X-x,Y-y),ang=Math.atan2(Y-y,X-x)
   for(let i=0;i<count;i++){
     let f=(i+.5)/count
     house(x+(X-x)*f,y+(Y-y)*f,l/count-.25,d+(rnd()-.5)*1.05,n+(i&&n>2&&rnd()<.42?pick([-1,1]):0),ang,style<0?pick([0,1,2,4,5]):style,shop,!flat)
   }
 }
 section('学府街')
 row(-146,-28,-46,-66,11,5,6,true)
 row(-40,-74,71,-133,11,4,7,true)
 row(-145,-51,58,-146,11,4,10)
 row(-155,-77,-38,-128,13,5,6)
 row(-98,-134,-31,-173,13,5,4)
 row(-21,-139,36,-165,13,4,3)
 for(let i=-103;i<76;i+=8)tree(i,(i<-44?-51.9-(i+44)*.417:i< -30?-58-(i+30)*.436:i<42?-58-(i+30)*.5264:-95.9-(i-42)*.3393)-9.13,2.7+rnd()*.7)
 // The view beyond the southern end line: grille balconies, pale school block
 // and low red gables interspersed with taller trees.
 section('南侧街坊')
 row(86,-133,151,-143,12,4,4,true,false,4)
 row(103,-104,127,-108,9,3,2,false,false,3)
 row(128,-109,164,-112,12,4,2,false,false,4)
 row(48,-158,93,-163,14,5,3,false,false,1)
 row(92,-165,134,-167,16,4,1,false,true,0)
 row(144,-165,172,-165,11,5,2)
 for(let [x,y,r] of [[58,-111,5],[55,-111,4.4],[61,-111.4,3.7],[88,-121,3.8],[94,-123,5.1],[98,-107,5.5],[109,-116,4.1],[121,-115,6]])tree(x,y,r)
 section('东侧')
 row(115,-92,144,-97,12,4,2)
 row(114,-72,160,-80,11,3,3)
 row(115,-56,147,-62,13,4,2)
 row(119,-35,160,-46,10,4,3)
 row(68,-6,95,-3,11,3,2)
 row(66,18,89,21,10,3,2,false,true)
 row(67,37,95,42,10,5,2)
 row(71,60,100,71,10,3,2)
 row(111,71,128,57,12,4,1)
 row(126,3,140,44,17,6,1,false,true,1)
 row(140,-20,184,-6,16,5,2,false,true,2)
 for(let i=-90;i<0;i+=6)tree((i>-75&&i< -33?114:108)+.09*(i+55)+rnd()*3,i,3+rnd()*2.3)
 for(let i=2;i<90;i+=8)tree(65+rnd()*4,i,3+rnd()*2)
 section('北巷')
 row(34,94,73,89,11,4,3)
 row(41,118,75,114,12,3,2,false,true)
 row(82,131,101,99,11,4,2)
 row(-44,157,82,158,14,5,7)
 row(-109,145,-20,137,13,5,5)
 row(-97,118,-52,116,11,3,2)
 row(-88,100,-54,96,11,4,2,false,true)
 row(-145,90,-105,85,11,4,2)
 row(-151,128,-120,116,11,4,2)
 for(let i=-82;i<80;i+=7)tree(i,137+rnd()*5,3+rnd()*1.7)
 section('西巷')
 row(-147,66,-106,57,11,4,2)
 row(-147,37,-107,31,13,3,3,false,true)
 row(-145,14,-108,8,11,4,2)
 row(-188,58,-164,87,11,4,2)
 row(-171,-11,-119,-12,11,4,3)
 for(let i=-3;i<87;i+=7)tree((i<16?-99.45:-96.8)+rnd()*.48,i,2.9+rnd()*1.7)
 // Atmospheric silhouettes, well behind the extent of the reference.
 section('远景')
 block(0,0,-5.7,1080,1080,1.3,0x869387)
 for(let j=0;j<66;j++){
    let a=j*.0952,dist=185+rnd()*48
    let x=Math.cos(a)*dist,y=Math.sin(a)*dist
    if(Math.abs(x)<172&&Math.abs(y)<170)continue
    let h=12+rnd()*9
    block(x,y,-5,22,18,h,0xc2b8a6,a)
    block(x,y,h-5,22.6,18.6,.83,0x986758,a)
 }
 for(let j=0;j<21;j++){
    let a=rnd()*6.283,r=360+rnd()*115
    for(let k=0;k<3;k++){
      let x=Math.cos(a)*r+Math.sin(a)*27*k,y=Math.sin(a)*r-Math.cos(a)*27*k
      let h=31+rnd()*39,w=14+rnd()*9,tone=pick([0x9cabb6,0xbac0c4,0xb6b7b7])
      block(x,y,-5,w,18,h,tone,a)
      block(x,y,h-5,w*.56,14,4,tone,a)
      for(let z=5;z<h-7;z+=4.1)block(x,y,z,w+.5,18.5,1.6,0x7b8c9b,a)
    }
 }
 // Match the original Xuefu Street centreline, including the break at the gate.
 // The west end adjoins the lower terrace, so evaluate all four corners of each slab.
 const rd=[],rc=[],ri=[],tone=new T.Color()
 function quad(a,b,c,d,colour){
   let base=rd.length/3;tone.set(colour)
   for(let p of [a,b,c,d]){rd.push(p[0],p[2],-p[1]);rc.push(tone.r,tone.g,tone.b)}
   ri.push(base,base+1,base+2,base,base+2,base+3)
 }
 // Continue the paving to the horizon and seal the vertical return at the west edge.
 for(let s of [-1,1]){
   block(0,s*274.8,-4.61,760,210,4.54,0x99988d)
   block(275*s,0,-4.62,210,340,4.55,0x99988d)
 }
 function lane(x,y,X,Y,w,alreadyThere=false,avenue=false){
    const L=Math.hypot(X-x,Y-y),ax=(X-x)/L,ay=(Y-y)/L
    function p(t,a,h){let u=x+t*ax-a*ay,v=y+t*ay+a*ax;return [u,v,grade(u,v)+h]}
    function strip(l,r,a,b,h,c){
      quad(p(l,a,h),p(r,a,h),p(r,b,h),p(l,b,h),c)
    }
    const span=1.7
    for(let t=0,j=0;t<L;t+=span,j++){
      let end=Math.min(t+span,L)
      if(!alreadyThere){
        strip(t,end,-w,w,.041,0x676e72)
        for(let s of [-1,1]){
          strip(t,end,s*(w-.55),s*(w-.55)+.09,.062,0xe7e4d8)
          if(avenue){
            strip(t,end,s*.14,s*.14+.103,.065,0xe6cc89)
            if(j%4<2)strip(t,end,s*2.95,s*2.95+.094,.066,0xe7e4d8)
          }
        }
      }
      for(let s of alreadyThere?[-1]:[-1,1]){
        let a=w*s,b=(w+(avenue?2.85:.92))*s
        strip(t,end,a,b,.118,0x9d9991)
        if(end>t+.04)strip(t+.02,end-.02,a,b,.135,j%3?0xc6bfb2:0xbdb5a9)
        for(let v of [a,b])quad(p(t,v,-.14),p(end,v,-.14),p(end,v,.14),p(t,v,.14),0x938d83)
      }
    }
    if(avenue)for(let t=8;t<L-3;t+=24){
       let [a,b,z]=p(t,-w-.46,0)
       block(a,b,z,.27,.27,.56,steel)
       block(a,b,z+.52,.114,.114,5.4,0x818886)
       segment([a,b,z+5.65],p(t,-w+.93,.2+5.85),.08,.074,steel)
       block(a-ay*.97,b+ax*.97,z+5.91,.29,.69,.13,0xd7dbcf,Math.atan2(ay,ax))
    }
 }
 section('沿街人行道')
 const road=[[-163,-2.28],[-100,-28.55],[-44,-51.9],[-30,-58],[42,-95.9],[98,-114.9],[172,-126.6]]
 for(let i=1;i<road.length;i++)lane(...road[i-1],...road[i],6,i>1&&i<road.length-1,true)
 lane(-103,-19,-100.9,81,2.35)
 lane(-146,80,-53.2,86.24,2.48)
 lane(-53.2,86,-50.9,130,2.08)
 lane(-91,129,-31,127,2.5)
 lane(-31,127,67,140,2.5)
 lane(29,145,29,86,2.05)
 lane(29,85,105,78,2.4)
 lane(65,81,59,-14,2.1)
 lane(104,-115,115,-21,1.94)
 // Courtyard walls, alley trees, and shorter terraces behind the principal rows.
 section('东侧里巷')
 row(67,7,91,10,6.8,2,2,false,false,2)
 row(67,48,88,53,7.1,2,2,false,true,1)
 row(99,27,118,23,8.8,4,2,false,false,5)
 row(99,-7,120,0,9.4,3,2,false,false,2)
 row(98,41,117,47,9.8,4,2,false,true,1)
 row(114,-22,148,-30,8.3,3,3,false,false,0)
 lane(63,-13,106,-10,1.92)
 lane(94,-8,106,74,1.8)
 lane(64,27,121,35,1.22)
 for(let i=0;i<36;i++){
   const y=rnd()*88-10,x=(i%3?93:113)+rnd()*4
   tree(x,y,1.72+rnd()*1.68)
 }
 section('北侧里巷')
 row(34,105,60,103,6.8,3,2,false,false,2)
 row(107,122,136,102,10.5,3,2)
 row(85,150,138,144,13.5,4,4)
 row(-88,71,-87,87,7,3,1)
 for(let j=0;j<13;j++)tree(35+j*3.8,83+rnd()*4,2.7+rnd()*1.65)
 section('街对面')
 row(-20,-97,77,-145,8,4,6,false,true)
 row(62,-141,80,-148,8.4,4,2,false,false,3)
 for(let i=0;i<12;i++)tree(82+i*1.3,-118-i*.36,2+rnd()*1.43)
 // A screen of low-rise blocks and distant hills visible through the street gaps.
 section('远景')
 for(let j=0;j<138;j++){
    let a=j*6.283/138,dist=(195+rnd()*71)/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)))
    let x=Math.cos(a)*dist,y=Math.sin(a)*dist,h=9+rnd()*19,w=10+rnd()*13
    block(x,y,-4,w,17,h,pick([0xb7b7b0,0xbcaea2,0xd8c9b6,0xb6b9b6]),a)
    block(x,y,h-4,w+.36,17.49,.68,pick([0xa86b55,0x887765,0x9e7b70]),a)
    for(let z=3;z<h-6.1;z+=3.3)block(x,y,z,w+.05,17.08,.79,0x7e8582,a)
 }
 // Opposite the inscription wall the canopy opens onto white grille balconies
 // and shorter red-roofed houses in the reference photograph.
 section('场南街面')
 house(68.7,-117.55,11,7,3,-.325,4,false,true)
 house(79.82,-121.4,11.35,7.35,4,-.325,1,false,true)

 const g0=new T.BufferGeometry()
 g0.setAttribute('position',new T.Float32BufferAttribute(rd,3))
 g0.setAttribute('color',new T.Float32BufferAttribute(rc,3))
 g0.setIndex(ri);g0.computeVertexNormals()
 const streets=new T.Mesh(g0,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 streets.name='街巷与路缘';streets.receiveShadow=!LOW;group.add(streets)
 const cube=new T.BoxGeometry(),crown=new T.IcosahedronGeometry(1,LOW?0:1)
 const obj=new T.Object3D(),colour=new T.Color()
 // Small patches of sunlit leaves break up silhouettes above the neighbouring roofs.
 const treeTex=document.createElement('canvas')
 treeTex.width=treeTex.height=256
 const tc=treeTex.getContext('2d')
 tc.fillStyle='#ababab';tc.fillRect(0,0,256,256)
 for(let i=0;i<310;i++){
   let a=rnd()*256,b=rnd()*256,l=100+rnd()*135
   for(let j=0;j<34;j++){
     let k=l+rnd()*65-26
     tc.fillStyle='rgb('+k+','+k+','+k+')'
     tc.beginPath();tc.ellipse(a+(rnd()-.5)*25,b+(rnd()-.5)*23,1+rnd()*2,1+rnd()*1.3,rnd()*3,0,7);tc.fill()
   }
 }
 const leavesTex=new T.CanvasTexture(treeTex)
 const fol=new T.MeshLambertMaterial({map:leavesTex})
 const pos=crown.attributes.position
 for(let i=0;i<pos.count;i++){
   let X=pos.getX(i),Y=pos.getY(i),Z=pos.getZ(i),f=.99+.125*Math.sin(37*X+17*Y-31*Z)
   pos.setXYZ(i,X*f,Y*f,Z*f)
 }
 function inst(list,geo,name,shadows){
   if(!list.length)return
   let m=new T.InstancedMesh(geo,geo===crown?fol:plain,list.length)
   list.forEach(([x,y,z,w,h,d,c,a,t=0],i)=>{
     obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,a,t,'YXZ');obj.updateMatrix()
     m.setMatrixAt(i,obj.matrix);m.setColorAt(i,colour.set(c))
   })
   m.name=name;m.castShadow=shadows;m.receiveShadow=shadows;m.computeBoundingSphere();group.add(m)
 }
 for(let [name,b] of sets){
   let shadow=!LOW&&name!=='远景'
   inst(b.boxes,cube,name,shadow);inst(b.leaves,crown,name+' · 树冠',shadow)
   if(!b.ix.length)continue
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(b.xyz,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
   g.setIndex(b.ix);g.computeVertexNormals();g.computeBoundingSphere()
   let m=new T.Mesh(g,detail)
   m.name=name+' · 立面与屋瓦';m.castShadow=shadow;m.receiveShadow=shadow;group.add(m)
 }
 return group
}

