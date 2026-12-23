// Site axes follow the local satellite tracing. Coordinates are in metres east, north, up.
export function addCampusDetails({THREE,scene,box,sign,labels,mats,white,steel,LOW}){
 let seed=9741
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const porcelain=0xe1e5e2,silver=0xb8c7cd,pane=0x4a626b,shadow=0x34434d
 // World geometry with Z up converted to Three's X,Y,-Z convention.
 const B=box
 function row(x,y,z,w,n,h,ns=false){
  let b=(a,v,t,l,d,k,c)=>ns?B(x+v,y+a,z+t,d,l,k,c):B(x+a,y+v,z+t,l,d,k,c)
  for(let i=0;i<n;i++){
   let span=w/n,u=span*(i+.5)-w/2
   b(u,0,0,span,.16,h-.05,0xd9dcd6)
   b(u,-.098,.86,span*.79,.07,h-1.51,i%4==1?pane:shadow)
   for(let j=-2;j<=2;j++)b(u+j*span*.198,-.15,.86,.052,.08,h-1.48,white)
   b(u,-.15,h-1.17,span*.8,.09,.065,white)
   b(u,-.16,.77,span*.85,.29,.09,porcelain)
   if(i%3===0)b(u+span*.26,-.27,.14,.83,.4,.55,0x9da8a7)
  }
 }
 function frontage(x,y,z,w,h,n,ns){
  for(let i=0;i<n;i++)row(x,y,z+i*h,w,Math.ceil(w/3.75),h,ns)
 }
 // Twin tiled pavilions and the open terrace over the deep passage.
 for(let s of [-1,1]){
  let y=45+s*9.97
  B(8.09,y,7.18,.91,10.34,14.55,'umber')
  B(7.57,y-s*2.58,7.17,.18,1.97,14.54,porcelain)
  for(let k=2;k<6;k++){
   B(7.46,y-s*2.58,k*3.6+.75,.12,1.61,1.47,shadow)
   for(let m=-2;m<=2;m++)B(7.38,y-s*2.58+m*.38,k*3.6+.75,.055,.05,1.47,white)
  }
  let end=45+s*4.44
  B(13.9,end,7.2,11.54,.2,12.4,'umber',true)
  for(let k=2;k<5;k++){
   B(13.55,end-s*.2,k*3.6+1.61,11.1,.22,.55,porcelain,false,(s*(k%2?1:-1))*.33)
   B(13.55,end-s*.19,k*3.6+1.9,11,.24,.07,silver,false,(s*(k%2?1:-1))*.33)
  }
  B(14.3,y,21.65,12.54,10.69,2.28,porcelain)
  B(14.3,y,23.82,13.07,10.85,.22,white)
  B(7.86,y,21.86,.6,10.71,2.17,porcelain)
  for(let z of [22,23])B(7.54,y,z,.034,10.7,.024,0xa8aa9f)
  B(7.5,y+s*2,22,.05,1.65,1.12,shadow)
  for(let i=0;i<4;i++)B(7.46,y+s*2-.65+i*.43,22,.06,.05,1.12,white)
  let roof=new THREE.ConeGeometry(1,2.94,4,1,false,Math.PI/4)
  let clay=new THREE.Mesh(roof,new THREE.MeshStandardMaterial({color:0xb88788,roughness:.82,flatShading:true}))
  clay.position.set(14.25,25.47,-y);clay.scale.set(9.07,1,7.6);clay.castShadow=true;scene.add(clay)
  for(let k=1;k<19;k++){
   let f=k/19
   for(let a of [-1,1]){
    B(14.25+a*6.42*f,y,26.94-f*2.94,.064,10.73*f,.046,0xeecfcb)
    B(14.25,y+a*5.38*f,26.94-f*2.94,12.79*f,.064,.046,0xe0b9a1)
   }
  }
 }
 B(13.36,45,7.03,11.14,9.6,.17,'tile')
 B(8.04,45,7.17,.46,9.72,.51,'umber',true)
 B(8.04,45,7.68,.51,9.72,.09,porcelain)

 for(let i=0;i<110;i++)B(7.56+rand()*.61,40.4+rand()*9.2,7.82,.23,.19,.19+rand()*.41,[0x506130,0x6f8d44,0x3d662b][i%3])
 B(11.58,45,19.48,7.91,10.8,2.39,porcelain)
 B(11.58,45,21.84,8.2,10.85,.2,white)
 for(let z of [20.05,21.47])B(7.56,45,z,.14,13.44,.11,shadow)
 for(let y of [38.33,51.67])B(7.56,y,20.05,.14,.1,1.52,shadow)
 for(let y of [41.12,45,48.88]){
  B(7.53,y,20.45,.12,1.05,.68,shadow);B(7.44,y,20.54,.11,.84,.49,porcelain)
 }
 B(7.62,45,6.04,.29,9.55,.96,'umber')

 // Brushed metal letters on the brick lintel facing Shide Road.
 const title='厚  德  楼'
 sign(7.45,45,6.53,-1,0,title,4.77,.97)
 const name=labels[title],face=name.map.image
 face.width=1024;face.height=212
 let pen=face.getContext('2d');pen.textAlign='center';pen.textBaseline='middle'
 for(let i=0;i<2;i++){
  pen.fillStyle=i?'#fff6e1':'#1d1714';pen.font='bold 129px KaiTi,STKaiti,serif'
  for(let j=0;j<3;j++)pen.fillText('厚德楼'[j],179+j*333+(1-i)*6,70+(1-i)*7)
  pen.font='500 63px Arial';pen.fillText('H O U D E   B U I L D I N G',512+(1-i)*6,174+(1-i)*7)
 }
 name.transparent=true;name.depthWrite=false
 // Slim white balusters on the outer face of the cross galleries.
 for(let j=3;j<6;j++){
  let z=j*3.6
  B(18.92,45,z-.66,.21,9.65,.76,porcelain)
  B(18.85,45,z+1.03,.25,9.56,.111,porcelain)
  B(18.86,45,z+.13,.15,9.56,.2,porcelain)
  for(let i=0;i<=58;i++)B(18.84,40.4+i*.158,z+.16,.06,.043,.91,white)
 }
 B(8.02,45,7.16,.39,9.6,.21,0x847e75)
 // Open landing: edge railing below the trailing vines.
 B(7.87,45,8.24,.055,9.55,.067,steel)
 for(let i=0;i<48;i++)B(7.87,40.32+i*.199,7.22,.049,.048,1.03,steel)
 
 // Upper gallery copings and mullions; white structural piers on the court.
 for(let i=1;i<=6;i++){
  const z=i*3.6
  for(let x of [21.05,47.26]){
   if(x>30||i>=2)B(x,45,z-.58,.32,30.3,.54,0xafb9c1)
   for(let j=0;j<22;j++){
    const y=30.35+j*1.386
    if((x<30&&Math.abs(y-45)<5&&i<2)||i===6)continue
    B(x,y,z,.066,.049,1.07,silver)
   }
  }
  for(let y of [29.73,60.76]){
   B(34.15,y,z-.58,26.42,.36,.55,0xb2bcc2)
   if(i<6)for(let x=21.4;x<47;x+=1.31)B(x,y,z,.05,.08,1.06,silver)
  }
 }
 for(let y of [29.98,60.48])for(let x of [21.43,29.55,37.72,46.61]){
  B(x,y,0,.59,.59,22.42,0xf1efe4,true)
  B(x+.32,y,0,.08,.14,21.71,silver)
 }
 for(let y of [33.5,41.4,49.45,57.4])B(47.12,y,0,.54,.54,22.4,white,true)
 // Layered grey roof, seams and parapet around the courtyard.
 for(let [x,y,w,d] of [[33.3,66.5,49.99,11.5],[29,24,40,11.4],[22,13.6,26,9.2],[51.8,45.25,8.96,30.5]]){
  B(x,y,21.72,w,d,.18,'roofStone')
  for(let u=-w/2+4;u<w/2;u+=6.4)B(x+u,y,21.90,.084,d,.092,steel)
  for(let v=-d/2+3.5;v<d/2;v+=5.8)B(x,y+v,21.90,w,.084,.092,steel)
  for(let s of [-1,1]){B(x,y+d/2*s,21.83,w,.12,.41,white);B(x+w/2*s,y,21.83,.12,d,.41,white)}
 }
 // West-facing building ends. White spandrels break up former empty gables.
 for(let [x,y,w] of [[8.19,66.6,11.48],[8.88,24,11.1],[8.88,13.6,9.1]]){
  for(let i=2;i<6;i++){
    let z=i*3.6
    if(i===5)row(x,y,z,w,3,3.58,true)
    else{
     B(x,y,z,.25,w,3.6,'umber')
     for(let a=-1;a<=1;a++){
      let Y=y+a*w/3
      B(x-.164,Y,z+.73,.14,w*.274,1.83,porcelain)
      B(x-.247,Y,z+.89,.063,w*.24,1.59,0x40535c)
      for(let u=-1;u<=1;u++)B(x-.297,Y+w*u*.06,z+.88,.052,.043,1.61,silver)
      B(x-.30,Y,z+2.13,.047,w*.245,.046,white)
      for(let j=-4;j<=4;j++)B(x-.15,Y+j*.126,z+2.87,.07,.068,.41,white)
     }
    }
   }
  B(x-.1,y,7.15,.39,w,.21,porcelain)
 }
 // Covered running arcade, open grilles and exhibition board.
 for(let [a,b] of [[9,40.2],[49.8,72.2]]){
  let n=Math.round((b-a)/3.55),d=(b-a)/n
  for(let i=0;i<n;i++){
   let y=a+d*(i+.5)
   B(7.96,y-d/2,0,.57,.38,6.89,'umber')
   B(7.89,y,3.04,.32,d-.31,.77,white)
   B(7.94,y,6.75,.54,d,.51,'umber')
   B(7.91,y,3.83,.067,d-.34,2.91,0x374143)
   for(let j=-2;j<=2;j++)B(7.8,y+j*(d-.45)/5,3.81,.07,.045,2.94,silver)
   if(Math.abs(y-35)<1.8||Math.abs(y-55)<1.8) continue
   for(let z of [.21,.52,.84])B(7.76,y,z,.045,d-.35,.045,silver)
   for(let j=-2;j<=2;j++)B(7.75,y+j*.57,.06,.04,.035,.78,steel)
  }
 }
 const panel='校园风采'
 sign(7.73,32.53,1.33,-1,0,panel,14.27,2.44)
 let cv=labels[panel].map.image;cv.width=1536;cv.height=256
 let ctx=cv.getContext('2d');ctx.fillStyle='#f9f7f1';ctx.fillRect(0,0,1536,256)
 for(let j=0;j<6;j++){
  ctx.fillStyle='#8c2136';ctx.font='bold 19px Microsoft YaHei';ctx.fillText(['校园风采','社团时光','运动剪影','阅读分享','艺术长廊','青春印记'][j],j*256+18,39)
  for(let k=0;k<8;k++){
   let u=j*256+18+k%4*55,v=57+Math.floor(k/4)*71
   ctx.fillStyle=['#a5bfc6','#dbbe97','#b4c7c0','#c9c19d'][k%4];ctx.fillRect(u,v,51,42)
   for(let p=0;p<22;p++){ctx.fillStyle=['#657a4e','#eceae3','#586479','#af7263','#504e47'][p%5];ctx.fillRect(u+rand()*43,v+14+rand()*16,5+rand()*4,5+rand()*8)}
   ctx.fillStyle='#918781';ctx.fillRect(u,v+47,45,2);ctx.fillRect(u,v+53,36,2)
  }
 }
 ctx.fillStyle='#952b51';ctx.fillRect(0,231,1536,25);ctx.fillStyle='#d1ac71';ctx.fillRect(0,224,1536,5)
 for(let j=0;j<3;j++){
  ctx.fillStyle=['#c1934f','#942955','#681742'][j];ctx.beginPath();ctx.moveTo(0,95+j*22);ctx.quadraticCurveTo(33,252,450,231+j*7);ctx.lineTo(450,256);ctx.lineTo(0,256);ctx.fill()
 }
 ctx.fillStyle='#962554';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(46,0);ctx.lineTo(0,85);ctx.fill()
 
 B(7.79,32.53,.1,.09,14.29,2.46,white,true)
 // Small secondary sign and stone coping along the green track.
 B(3.48,50.1,0,.27,.54,2.69,0x17292a)
 for(let i=0;i<3;i++){
    let t='师德路'[i];sign(3.63,50.1,2.05-i*.45,1,0,t,.39,.401)
    const l=labels[t].map.image;l.width=l.height=128;let g=l.getContext('2d')
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#dadfd7';g.font='bold 102px Microsoft YaHei';g.fillText(t,64,66);labels[t].transparent=true
    sign(3.48,49.81,2.05-i*.45,0,-1,t,.242,.359)
 }
 B(3.48,50.1,2.37,.28,.547,.24,0x394b44)
 for(let [a,b] of [[10.2,12.1],[15.9,43.1],[46.9,54.9]]){
   B(3.225,(a+b)/2,.195,.016,b-a,.41,0x94948c)
   for(let y=a;y<b;y+=1.1)B(3.24,y,.16,.018,.012,.58,0x797e7c)
 }
 // Evergreen leaves draped over the gallery. Alpha-cut cards are batched in world space.
 const ivyCanvas=document.createElement('canvas');ivyCanvas.width=256;ivyCanvas.height=256
 const vctx=ivyCanvas.getContext('2d')
 for(let j=0;j<13;j++){
  let x=rand()*256,y=0,n=4+rand()*13
  vctx.strokeStyle='#463f27';vctx.lineWidth=3;vctx.beginPath();vctx.moveTo(x,y)
  for(let a=0;a<n;a++){
   x+=rand()*12-6;y+=13;vctx.lineTo(x,y)
  }
  vctx.stroke()
  for(let a=0;a<n;a++){
   vctx.fillStyle=['#397526','#577f31','#719845','#2b5117','#9fab4d'][Math.floor(rand()*5)]
   vctx.beginPath();vctx.ellipse(x+(a%2?10:-10)+rand()*8,a*13+11,8+rand()*6,10+rand()*6,a%2?-.85:.85,0,2*Math.PI);vctx.fill()
  }
 }
 let ivyMap=new THREE.CanvasTexture(ivyCanvas);ivyMap.colorSpace=THREE.SRGBColorSpace
 let vineData=[]
 const drape=(x,y,z,h,w,a)=>vineData.push([x,y,z,h,w,a])
 for(let i=0;i<45;i++){
  const y=19+i*1.13
  if(y>40&&y<50)continue
  drape(7.46,y,7.42,.74+rand()*1.75,1.74,Math.PI/2)
  B(7.69,y,7.04,.44,1.14,.22,0x3c5b2e)
 }
 for(let i=0;i<7;i++)drape(3.45+.78*i,60.98,4.72,.69+rand()*.88,1.46,0)
 for(let i=0;i<11;i++)drape(7.42,40.4+i*.92,8.35,.52+rand()*.84,1.64,Math.PI/2)
 let ivy=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshLambertMaterial({map:ivyMap,alphaTest:.31,side:THREE.DoubleSide}),vineData.length)
 let tr=new THREE.Object3D()
 vineData.forEach(([x,y,z,h,w,a],i)=>{tr.position.set(x,z-h/2,-y);tr.scale.set(w,h,1);tr.rotation.set(0,a+(rand()-.5)*.49,.105-rand()*.21);tr.updateMatrix();ivy.setMatrixAt(i,tr.matrix)})
 ivy.name='厚德楼垂藤';ivy.receiveShadow=!LOW;scene.add(ivy)
 // Steel frame and fine diamond-mesh ball stops at both baselines.
 let fenceCanvas=document.createElement('canvas');fenceCanvas.width=fenceCanvas.height=128
 let meshCtx=fenceCanvas.getContext('2d');meshCtx.lineWidth=6;meshCtx.strokeStyle='#286844'
 for(let j of [-128,0,128]){
   meshCtx.beginPath();meshCtx.moveTo(j,0);meshCtx.lineTo(j+128,128);meshCtx.moveTo(j,128);meshCtx.lineTo(j+128,0);meshCtx.stroke()
 }
 let meshTile=new THREE.CanvasTexture(fenceCanvas);meshTile.colorSpace=THREE.SRGBColorSpace;meshTile.wrapS=meshTile.wrapT=THREE.RepeatWrapping;meshTile.repeat.set(92,24)
 const meshMat=new THREE.MeshBasicMaterial({map:meshTile,transparent:true,depthWrite:false,side:THREE.DoubleSide,opacity:.77})
 for(let y of [30.65,59.85]){
   const net=new THREE.Mesh(new THREE.PlaneGeometry(22.48,4.91),meshMat)
   net.position.set(34,2.58,-y);net.name='球场菱形围网';scene.add(net)
   for(let j=0;j<=10;j++)B(22.76+2.248*j,y,.113,.082,.079,4.98,0x278461)
   for(let z of [.19,2.64,5.02])B(34,y,z,22.53,.08,.08,0x287554)
 }
 // Elevated and covered walkway to the northern buildings.
 for(let y of [82.72,85.28]){
   B(4.86,y,6.64,17.33,.13,.14,steel)
   for(let x of [-3.44,1.58,6.72,10.86,13.36])B(x,y,3.57,.093,.13,3.16,steel)
 }
 B(4.86,84,6.72,17.5,2.67,.1,0x498d80)
 for(let y=72.35;y<=82.8;y+=2.62)for(let x of [10.92,13.48])B(x,y,3.6,.12,.13,3.17,steel)
 B(12.2,77.5,6.72,2.68,10.55,.11,0x498d80)
 
 // New wings on the west and northeast fitted around the green circuit.
 function annex(x,y,w,d,base,h,n,open=false){
  let top=base+n*h
  if(!open)B(x,y,base-1.4,w,d,1.4,'umber',true)
  for(let i=0;i<n;i++){
   let z=base+i*h
   B(x,y,z+h-.27,w+.42,d+.44,.31,porcelain)
   if(open&&i===0)continue
   B(x,y,z,w-.25,d-.23,h-.25,'umber',true)
   row(x,y-d/2,z,w,Math.round(w/3.45),h)
   row(x-w/2,y,z,d,Math.round(d/3.45),h,true)
   for(let s of [1]){
    for(let u=-w/2+1.65;u<w/2-.85;u+=3.25){
     B(x+u,y+d/2,z+.88,2.35,.12,1.8,pane)
     for(let j=-1;j<=1;j++)B(x+u+j*1.13,y+d/2+.09,z+.84,.073,.09,1.91,white)
    }
    for(let v=-d/2+1.65;v<d/2-.75;v+=3.2){
     B(x+w/2,y+v,z+.8,.12,2.37,1.98,pane)
     B(x+w/2+.1,y+v,z+2.27,.12,2.37,.055,white)
     for(let j=-1;j<=1;j++)B(x+w/2+.1,y+v+j*1.15,z+.8,.09,.07,1.98,white)
    }
   }
  }
  B(x,y,top,w,d,.14,'roofStone')
  for(let s of [-1,1]){B(x,y+d*s/2,top,w,.16,.58,porcelain);B(x+w*s/2,y,top,.16,d,.58,porcelain)}
 }
 annex(-84.3,-1.43,10.45,22.20,-3.6,3.6,4)
 annex(-70.4,17.4,29.65,11.68,-3.6,4.38,4,true)
 annex(-63.7,50.72,18.48,9.95,-3.6,3.6,4)
 annex(20.83,113,8.61,26.23,0,3.42,5)
 annex(10.48,123.61,11.9,8.74,0,3.42,5)
 for(let y of [11.79,22.84])for(let x of [-84,-79,-74,-69,-62,-54.18])B(x,y,-3.67,.5,.5,4.29,'umber',true)
 // West clock and arcade: green roof, masonry beams and interrupted bays.
 for(let [a,b] of [[11,26],[26,44.8],[44.8,55.4]]){
  B(-55.16,(a+b)/2,.21,3.31,b-a,.27,0x337774)
  for(let x of [-53.92,-56.72])B(x,(a+b)/2,-.19,.24,b-a,.56,'umber')
  for(let y=a;y<=b;y+=3.65){
   B(-54.02,y===11?12.32:y,-3.64,.72,.72,4.12,'umber',true)
   B(-55.14,y,.46,3.26,.085,.055,porcelain)
  }
 }
 for(let y of [15,23.9,27.7,35,38.7,42.4,46.1,49.8,53.5]){
  B(-53.90,y,-1.15,.14,3.51,.38,porcelain);for(let j=0;j<3;j++)B(-53.92,y,-3.25+j*.3,.05,3.52,.046,silver)
 }
 for(let y of [12,15,18,21,24,27,30,33])B(-47.91,y,-3.55,.42,.52,1.07,porcelain)
 // Linear garden along the shaded east side of the pitch.
 for(let [a,b] of [[16.5,42.55],[47.42,54.2]]){
  B(1.77,(a+b)/2,-3.55,2.4,b-a,.39,'pave')
  B(1.77,(a+b)/2,-3.16,2.2,b-a-.16,.075,0x495b31)
  for(let i=0;i<(b-a)*8;i++)B(.79+rand()*1.91,a+rand()*(b-a),-3.1,.38,.43,.16+rand()*.42,[0x617b3d,0x3f662f,0x546927][i%3])
 }
 // Additional banks of sports floodlights.
 for(let [x,y] of [[-49,10.7],[-49,51],[1.45,10.7],[1.45,51],[57,-76],[96,-82]]){
  let z=x<5?9.51:13.4
  if(x>5)B(x,y,0,.19,.19,z,steel)
  for(let i=0;i<20;i++){
   let a=i*Math.PI/10
   B(x+1.21*Math.cos(a),y+1.21*Math.sin(a),z,.29,.24,.32,steel)
   B(x+1.21*Math.cos(a),y+1.21*Math.sin(a),z-.02,.24,.19,.05,white)
  }
 }
}


