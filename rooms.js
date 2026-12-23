// Local axes are east, north and height. The corridor may lie on any of the four sides.
export function furnish(room,box){
 const {L,W,H,X,Y,Z,yaw,cross,dir,two,gap}=room
 const C=Math.cos(yaw),S=Math.sin(yaw)
 const B=(x,y,z,l,w,h,c,solid=false)=>box(X+C*x-S*y,Y+S*x+C*y,Z+z,l,w,h,c,solid,0,yaw)
 const span=(west)=>{
   let a=-W/2+.13,b=W/2-.13
   if(cross){
     let start=dir===3?-1:1
     const entry=west===(dir===3)
     const margin=entry?1.39:gap?(W<3?1.15:1.86):.13
     if(start===1)a+=margin-.13;else b-=margin-.13
     if(entry&&two){if(start===1)b-=1.26;else a+=1.26}
   }
   if(!cross&&W<5.25){
     if(dir===1&&(!west||two))b-=.96
     if(dir===0&&(west||two))a+=.96
   }
   return {mid:(a+b)/2,width:Math.max(.54,b-a)}
 }
 const front=span(true),back=span(false)
 const cap=W/2,short=L<4.1
 const board=Math.min(4.72,front.width*(front.width<3?.91:.76)),rear=Math.min(4.21,back.width*(back.width<3?.9:.72))
 Object.assign(room,{front,back,board,rear,desks:[],bins:[],vents:[],lamps:[],fans:[]})
 B(L/2,0,H-.225,L-.17,W-.17,.027,0xebece8)
 B(L/2,0,.022,L-.18,W-.18,.009,0x958673)
 for(const [x,p] of [[.093,front],[L-.093,back]]){
   B(x,p.mid,.03,.044,p.width,1.21,0xdcd5c4)
   B(x,p.mid,1.2,.038,p.width,H-1.43,0xe9e8df)
 }
 B(.145,front.mid,.935,.077,board+.09,1.497,0x9a7939)
 B(.191,front.mid,.98,.035,board,1.394,0x11463a)
 B(.19,front.mid,.914,.17,board+.14,.044,0xae935f)
 B(L-.139,back.mid,.975,.075,rear+.07,1.315,0x9a8255)
 B(L-.183,back.mid,1.003,.032,rear,1.257,0x204a40)
 const tableX=short?.62:1.33,tableW=Math.min(1.4,front.width*.41)
 let tableY=front.mid
 if(!cross&&W>=5.25&&!short)tableY=.38+tableW/2
 if(cross&&dir===3&&W>=4.5)tableY=Math.min(front.mid+.76,cap-tableW/2-(two?1.4:.28))
 room.lectern=[tableX,tableY,tableW]
 B(tableX,tableY,.04,short?.38:.53,tableW,.94,0xa1a7aa,true)
 B(tableX,tableY,.98,short?.42:.59,tableW+.045,.045,0xd1d6d3)
 B(.54,front.mid,.031,.86,Math.min(5.12,front.width),.092,0x847966)
 let cols=W>=7.3?4:W>=5.6?3:W>=3.72?2:1
 let pairW=Math.min(1.28,(W-1.15-(cols-1)*.54-(cols%2===0?.28:0))/cols)
 if(cols===1)pairW=Math.min(1.13,W-1.32)
 const step=pairW+(cols===1?0:Math.min(.81,(W-1.16-cols*pairW-(cols%2===0?.28:0))/(cols-1)))
 let first=short?1.27:Math.min(2.45,L*.39),last=L-(short?1.13:1.62)
 let rows=short?1:Math.max(1,1+Math.floor((last-first+.09)/.94))

 for(let k=0;k<cols;k++){
   let mid=cols===1?(dir===3?-.35:.35):(k-(cols-1)/2)*step
   if(cols%2===0)mid+=Math.sign(mid)*.14

   for(let j=0;j<rows;j++){
     let x=rows===1?(first+last)/2:first+j*(last-first)/(rows-1)
     for(let sign of [-1,1]){
       let y=mid+sign*pairW/4,w=pairW*.5-.012
       room.desks.push([x,y,w])
       B(x,y,.726,.451,w,.049,0xf4cf8c,true)
       B(x,y,.55,.38,w-.06,.172,0xb4bfc3)
       B(x+.38,y,.422,.283,w*.63,.054,0xd9ad63)
       B(x+.38,y,.034,.125,.073,.39,0x85908e)
       for(let s of [-1,1])B(x,y+s*(w/2-.065),.034,.105,.039,.53,0x8b9392)
     }
   }
 }
 room.rows=rows;room.cols=cols
 function bins(x,y,num,side){
   for(let k=0;k<num;k++){
     let dx=side?.53*k:0,dy=side?0:.53*k
     room.bins.push([x+dx,y+dy,side])
     B(x+dx,y+dy,.035,side?.50:.407,side?.407:.50,.72,0x1287b8)
   }
 }
 let nb=Math.max(1,Math.floor((back.width-.71)/.53))
 bins(L-.397,back.mid-.265*(nb-1),nb,false)
 if(!cross&&L>6&&W>4){
   for(let s of [dir===0?1:-1])bins(2.13,s*(cap-.34),Math.floor((L-3.49)/.53),true)
 }
 // Roller shades above the long windows; preserve openings at either end.
 if(!cross){
   const start=dir===0?1:-1
   for(let side of [-1,1]){
     let left=side===-start?1.49:gap?1.92:.26,right=side===-start&&two?1.49:.26
     if(start<0)[left,right]=[right,left]
     let count=Math.max(1,Math.round((L-left-right)/1.59)),size=(L-left-right)/count
     for(let k=0;k<count;k++){
       let drop=(side===-start?.33:.18)+((k*7+room.floor*3+room.index)%6)*.104
       let x=left+size*(k+.5)
       B(x,side*(cap-.14),2.81-drop,size-.025,.035,drop,0x5884ac)
       B(x,side*(cap-.14),2.81,size,.087,.068,0x305881)
       B(x,side*(cap-.14),2.795-drop,size-.009,.048,.021,0xd5d6cd)
     }
   }
 }
 if(W>=4.4)for(let end of [-1,1]){
   const x=end===-1?.43:L-.43,y=(end===-1?1:-1)*(cap-.52)
   if(cross){if((dir===3)===(end===-1)||gap)continue}
   if(!cross&&end===1&&dir===0||!cross&&end===-1&&dir===1)continue
   room.vents.push([x,y,end])
   B(x,y,.036,.46,.594,1.895,0xe5e6dd,true)
 }
 let lampCols=Math.max(1,Math.round(W/2.55)),lampRows=Math.max(1,Math.round(L/2.83))
 for(let i=0;i<lampRows;i++)for(let j=0;j<lampCols;j++){
   const x=L*(i+.5)/lampRows,y=W*((j+.5)/lampCols-.5)
   room.lamps.push([x,y])
   B(x,y,H-.305,1.35,.227,.089,0x8f958c)
   for(let k of [-1,0,1])B(x,y+k*.068,H-.331,1.29,.035,.032,'light')
 }
 if(cross){
   // Opaque blue roller blinds and transoms over the side partitions.
   for(let side of [-1,1]){
     const length=L-1.64,count=Math.max(2,Math.round(length/1.52)),size=length/count
     for(let j=0;j<count;j++){
       const x=.82+(j+.5)*size,y=side*(cap-.154)
       B(x,y,1.016,size-.04,.055,1.693,0x93acb6)
       for(let t of [0,.5])B(x+t*size,y-side*.035,.986,.051,.105,1.784,0xe5e6dd)
       for(let z of [.98,2.25,2.73])B(x,y-side*.027,z,size,.108,.067,0xe5e6dd)
       const drop=.38+(j%3)*.159
       B(x,y-side*.104,2.8-drop,size-.02,.034,drop,0x5383ab)
       B(x,y-side*.104,2.8,size,.068,.075,0x355678)
       B(x,y-side*.104,2.8-drop,size-.02,.04,.023,0xdddeda)
     }
   }
 }
 for(let i=1;i<lampCols;i++){
   const y=W*(i/lampCols-.5)
   B(L/2,y,H-.46,L-.19,.21,.26,0xe6e6df)
   for(let x of (L>=6?[L*.27,L*.74]:[L*.5])){
     room.fans.push([x,y]);B(x,y,H-.74,.036,.036,.36,0xcfd2cc)
     B(x,y,H-.82,.192,.192,.102,0xe0ddd2)
   }
 }
}



// Keep the decorative pass local to the occupied classroom. Layout, glazing,
// desk colliders and board positions are all defined by furnish().
export function installRoomDetails(T,scene,rooms){
 const cache=new Map(),textures=new Map(),plane=new T.PlaneGeometry(),cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,10)
 const lit=new T.MeshLambertMaterial({emissive:0x151410})
 const pi=Math.PI, tau=2*pi
 function material(key,w,h,draw,alpha=false){
   if(textures.has(key))return textures.get(key)
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
   let c=canvas.getContext('2d'),seed=5435
   const rand=()=>((seed=seed*16807%2147483647)/2147483647)
   const rect=(x,y,l,d,f)=>{c.fillStyle=f;c.fillRect(x,y,l,d)}
   const text=(s,x,y,size,f='#ecead6',font='KaiTi,STKaiti,serif')=>{c.fillStyle=f;c.font=size+'px '+font;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)}
   const line=(x,y,a,b,f='#e7eddc',n=3)=>{c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=f;c.lineWidth=n;c.stroke()}
   draw(c,rect,text,line,rand)
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   let m=new T.MeshBasicMaterial({map,alphaTest:alpha?.25:0,toneMapped:false})
   textures.set(key,m);return m
 }
 function chalk(back){return material(back?'east':'west',1536,448,(c,r,t,l,rnd)=>{
   let g=c.createLinearGradient(0,0,0,448)
   g.addColorStop(0,'#153e36');g.addColorStop(.48,'#275449');g.addColorStop(1,'#12382f');r(0,0,1536,448,g)
   for(let i=0;i<370;i++)r(rnd()*1536,rnd()*448,5+rnd()*151,1+rnd()*38,'#e2edd505')
   if(!back){
     const sections=[['三角函数','一、正弦与余弦','sin² α + cos² α = 1','tan α = sin α / cos α','例 1　已知 α 为锐角','若 sin α = 3/5','求 cos α 与 tan α'],['解　由题意得','cos² α = 1 − sin² α','＝ 1 − 9/25','＝ 16/25','∴ cos α = 4/5','tan α = 3/4'],['单位圆','P (cos α, sin α)'],['课堂练习','1. 画出函数图像','y = 2 sin x','2. 求最小正周期','y = cos 2x','课后作业　P. 68','第 2、4、5 题']]
     sections.forEach((ss,i)=>{c.save();c.translate(i*384+188,54);c.rotate((rnd()-.5)*.027);ss.forEach((s,j)=>t(s,rnd()*8,j*54,j?30:37,j===0?'#f1dd9e':j===5?'#a8e3ed':'#e4e8df'));c.restore()})
     c.beginPath();c.arc(953,263,111,0,tau);c.strokeStyle='#f0dcad';c.lineWidth=3;c.stroke()
     l(800,263,1110,263);l(953,123,953,404);l(953,263,1020,175,'#f0bfac',4);l(1020,175,1020,263);t('P',1039,161,24);t('α',986,246,26)
     for(let j=1;j<4;j++){r(384*j-6,0,13,448,'#192926');r(384*j-3,0,6,448,'#b89c61')}
   }else{
     r(0,0,1536,100,'#ae2921');t('勤 学 善 思　　　笃 行 致 远',768,54,61,'#ffe8a2')
     t('星 辰 大 海',758,217,85,'#fee5b0');t('心 有 热 爱　　眼 有 星 河',765,334,40,'#cfebde')
     for(let j=0;j<90;j++){let x=rnd()*1536,y=104+rnd()*340;if(x>415&&x<1120)continue;t('✧',x,y,11+rnd()*30,'#e8e3a3')}
     c.beginPath();c.arc(212,245,85,0,tau);c.strokeStyle='#90d4e3';c.lineWidth=6;c.stroke()
     c.beginPath();c.ellipse(212,245,160,29,-.33,0,tau);c.strokeStyle='#ffc8a1';c.stroke()
     for(let j=0;j<6;j++){let x=1140+j*65,y=197+rnd()*147;l(x,y,x-15,441,'#bdde8d',5);t('✿',x,y,73,j%2?'#ffb8a7':'#f8e196')}
   }
   for(let i=0;i<36000;i++)r(rnd()*1536,rnd()*448,1+rnd()*2,1+rnd()*2,rnd()>.5?'#16383144':'#f0f8ec12')
 })}
 function make(room){
   const {L,W,H,desks,bins,lamps,fans,front,back,board,rear,vents,lectern}=room
   const group=new T.Group(),boxes=[],cyls=[]
   const B=(...a)=>boxes.push(a),D=(...a)=>cyls.push(a)
   function face(m,x,y,z,w,h,angle=pi/2){
     const o=new T.Mesh(plane,m);o.scale.set(w,h,1);o.position.set(x,z,-y);o.rotation.y=angle;group.add(o);return o
   }
   const a=front.mid,b=back.mid
   for(let [x,p,s] of [[.119,front,1],[L-.119,back,-1]]){
     for(let z=.32;z<1.22;z+=.30)B(x,p.mid,z,.006,p.width,.009,0xbcb7a8)
     for(let j=.3;j<p.width;j+=.3)B(x,p.mid-p.width*.5+j,.031,.006,.008,1.18,0xbcb7a8)
     B(x,p.mid,.035,.03,p.width,.11,0x7c7772)
   }
   // Keep the same four rails in narrow rooms. Crop the writing to the available board.
   function smallBoard(backward){
     const w=backward?rear:board
     let m=chalk(backward)
     if(w>3.3)return m
     let key='crop'+backward+Math.round(w*100)
     if(!textures.has(key)){
       const v=m.clone(),u=Math.max(.24,w/4.45)
       v.map=m.map.clone();v.map.repeat.x=u;v.map.offset.x=backward?(1-u)*.5:0
       v.map.needsUpdate=true;textures.set(key,v)
     }
     return textures.get(key)
   }
   face(smallBoard(false),.213,a,1.677,board,1.394)
   face(smallBoard(true),L-.203,b,1.63,rear,1.255,-pi/2)
   face(material('flag',384,256,(c,r,t,l)=>{
     r(0,0,384,256,'#de251e')
     for(let [x,y,d,angle] of [[5,5,3,0],[10,2,1,.5],[12,4,1,-.17],[12,7,1,.6],[10,9,1,.33]]){
       c.beginPath()
       for(let j=0;j<10;j++){let v=j*pi/5+angle,s=d*(j%2?.382:1);c.lineTo(12.8*(x+s*Math.sin(v)),12.8*(y-s*Math.cos(v)))}
       c.closePath();c.fillStyle='#ffdf23';c.fill()
     }
   }),.153,a,H<3.5?2.644:2.78,Math.min(H<3.5?.685:.81,front.width*.78),Math.min(H<3.5?.457:.54,front.width*.52))
   const clock=material('clock',256,256,(c,r,t,l)=>{
     for(let [d,f] of [[127,'#262823'],[116,'#f9f9f3']]){c.fillStyle=f;c.beginPath();c.arc(128,128,d,0,tau);c.fill()}
     for(let j=1;j<=12;j++)t(j,128+92*Math.sin(j*pi/6),128-92*Math.cos(j*pi/6),31,'#252726','Arial')
     l(128,128,72,97,'#262823',10);l(128,128,184,61,'#242620',6);l(128,128,145,207,'#ad2d1c',3)
   },true)
   if(front.width>1.95)face(clock,.15,a+Math.min(1.12,front.width/2-.21),H<3.5?2.66:2.78,.374,.374)
   face(material('motto',1024,128,(c,r,t)=>t('品　 学　 力　 行',512,65,101,'#bb211d','KaiTi,serif'),true),L-.15,b,2.687,Math.min(3.65,rear),.43,-pi/2)
   for(let s of [-1,1]){
     const y=a+s*(board/2+.43)
     if(front.width>board+1.5){
       face(material('poster'+s,256,384,(c,r,t,l)=>{
         r(0,0,256,384,'#d1dfdf');r(6,6,244,372,'#f3f0df');r(6,6,244,65,'#216e99')
         t(s>0?'班 级 公 约':'课 程 表',128,40,31,'#fff','Microsoft YaHei')
         for(let j=0;j<11;j++){let y=91+j*24;l(20,y,235,y,'#899da4',2);if(j<10)for(let i=0;i<5;i++)t(['数学','语文','英语','物理','体育'][(i+j)%5],42+i*43,y+13,14,'#476470')}
         for(let i=0;i<=5;i++)l(20+i*43,91,20+i*43,331,'#899da4',2)
       }),.146,y,1.7,.555,.856)
       B(.242,y,2.53,.232,.263,.394,0x242626)
       B(.366,y,2.55,.017,.232,.35,0x373b3a)
     }
     if(board>2)for(let u of [-.35,.35])B(.34,a+s*board*.25+u,H-.364,.014,.014,.17,0x909899)
     B(.34,a+s*board*.25,H-.419,.115,board*.46,.085,0xdde0df)
     B(.34,a+s*board*.25,H-.432,.12,board*.44,.019,0xfffef3)
   }
   const [tx,ty,tw]=lectern
   B(tx+.267,ty,.136,.015,tw*.88,.744,0x848e94)
   B(tx+.278,ty,.158,.015,tw*.85,.68,0xa6b0b4)
   for(let k=0;k<5;k++)B(tx+.29,ty,.28+.039*k,.012,tw*.32,.014,0x5a676c)
   D(tx,ty+tw*.31,1.025,.12,.12,.034,0x343738)
   D(tx,ty+tw*.31,1.057,.019,.019,.335,0x212628)
   B(tx-.036,ty+tw*.31,1.38,.092,.033,.035,0x20262a)
   B(tx,ty-.07,1.03,.24,.328,.038,0x2d5860);B(tx,ty-.07,1.07,.224,.316,.005,0xf3ecd4)
   for(let [x,y,s] of vents){
     for(let j=0;j<10;j++)B(x-.235*s,y,1.428+j*.037,.019,.5,.019,0x707b7b)
     B(x-.237*s,y,1.237,.019,.157,.081,0x263637)
     B(x-.249*s,y,1.266,.01,.05,.018,0xabf5bb)
   }
   const floor=material('floor',1024,1024,(c,r,t,l,rnd)=>{
     r(0,0,1024,1024,'#897e6d')
     for(let i=0;i<68000;i++){
       let x=rnd()*1024,y=rnd()*1024,d=rnd()*2.1+.32
       r(x,y,d,d,rnd()>.5?'#c6b9976b':'#342a2247')
     }
     for(let j=0;j<1024;j+=100){l(0,j,1024,j,'#4b403641',1.6);l(j,0,j,1024,'#51463a4a',1.6)}
   })
   let f=face(floor,L/2,0,.033,L-.184,W-.18,0);f.rotation.x=-pi/2
   const shadow=material('shade',128,128,(c,r)=>{
     const g=c.createRadialGradient(64,64,0,64,64,64)
     g.addColorStop(0,'#180e058c');g.addColorStop(.6,'#24181045');g.addColorStop(1,'#32251300');r(0,0,128,128,g)
   });shadow.transparent=true;shadow.depthWrite=false
   const sm=new T.InstancedMesh(plane,shadow,desks.length+bins.length+1),tmp=new T.Object3D()
   tmp.rotation.x=-pi/2;tmp.scale.set(1.35,1.03,1)
   let seed=127,rand=()=>((seed=seed*16807%2147483647)/2147483647)
   let colors=[0xc4d4d6,0x5484a4,0xede7ce,0xf0b784,0x5b9d98,0x9e5561,0x92b9ce]
   desks.forEach(([x,y,w],i)=>{
     tmp.position.set(x+.14,.037,-y);tmp.updateMatrix();sm.setMatrixAt(i,tmp.matrix)
     for(let s of [-1,1]){
       B(x,y+s*(w/2-.065),.038,.41,.052,.042,0x5b6062)
       B(x+.38,y+s*w*.22,.04,.037,.036,.397,0x727e80)
       B(x+.38,y+s*w*.22,.037,.282,.05,.041,0x525c5d)
     }
     B(x+.192,y,.56,.012,w-.09,.14,0x454d4c)
     B(x+.206,y,.56,.033,w-.11,.06+rand()*.054,0xd3cbb9)
     B(x+.213,y,.66,.008,w-.094,.015,colors[i%7])
     for(let j=0;j<4;j++)B(x-.125+j*.085,y,.445,.015,w-.11,.012,0x707d7e)
     for(let s of [-1,1])B(x,y+s*(w/2-.06),.445,.36,.014,.119,0x7a8380)
     const side=rand()>.5?1:-1,by=y+side*(w*.5-.14),n=Math.floor(rand()*6)
     for(let j=0;j<n;j++){
       let a=(rand()-.5)*.31,h=.779+j*.031
       B(x-.064,by,h,.269,.192,.027,0xf3edd9,a)
       B(x-.064,by,h+.027,.275,.201,.005,colors[Math.floor(rand()*7)],a)
     }
     if(rand()>.31){
       const v=y-side*.082
       B(x+.064,v,.779,.199,.28,.009,0xf5f0da)
       B(x+.064,v,.789,.19,.004,.002,0xafa99b)
       for(let k=0;k<5;k++)B(x+.018+.021*k,v+.069,.791,.003,.102,.002,0xa8afb2)
       B(x+.06,v-.083,.792,.135,.009,.009,0x204359,rand()*.8-.4)
     }
     if(rand()<.34){
       let p=y-side*(w*.5-.055)
       D(x-.156,p,.779,.073,.073,.195,colors[i%7]);D(x-.156,p,.974,.061,.061,.033,0x425565)
     }
     if(i%10===6){
       let p=y-(w/2+.036)
       B(x,p,.195,.255,.114,.344,0x24364c);B(x+.115,p,.219,.078,.13,.201,0x435874)
     }
   })
   tmp.position.set(tx,.036,-ty);tmp.scale.set(1.55,tw*1.69,1);tmp.updateMatrix();sm.setMatrixAt(desks.length,tmp.matrix)
   bins.forEach(([x,y],j)=>{tmp.position.set(x,.036,-y);tmp.scale.set(1.15,1.15,1);tmp.updateMatrix();sm.setMatrixAt(desks.length+1+j,tmp.matrix)})
   group.add(sm)
   for(let [x,y,side] of bins){
     for(let z of [.035,.395]){
       const bin=(u,v,h,w,d,k,col)=>B(x+(side?v:u),y+(side?u:v),z+h,side?d:w,side?w:d,k,col)
       bin(0,0,.311,.438,.512,.042,0x63b9e3)
       bin(0,0,.294,.447,.517,.024,0x1a5e95)
       const s=side&&y<0?1:-1
       bin(s*.21,0,.203,.02,.16,.049,0x14537c)
       bin(s*.21,0,.1,.015,.108,.06,0xd0e6ef)
       for(let v of [-.223,-.178,.178,.223])bin(s*.209,v,.026,.015,.018,.246,0x45aadd)
     }
   }
   for(let [x,y] of lamps)for(let s of [-1,1])B(x+s*.48,y,H-.25,.015,.015,.12,0x59666a)
   for(let [x,y] of fans){
     D(x,y,H-.852,.225,.225,.135,0xc2c3b7)
     let base=rand()*pi
     for(let j=0;j<3;j++){
       let a=base+j*tau/3
       B(x+.35*Math.cos(a),y+.35*Math.sin(a),H-.82,.574,.116,.031,0xe5e5df,a)
     }
   }
   for(let [list,geo] of [[boxes,cube],[cyls,cylinder]]){
     const mesh=new T.InstancedMesh(geo,lit,list.length)
     list.forEach(([x,y,z,w,d,h,col,angle=0],i)=>{
       tmp.rotation.set(0,angle,0);tmp.position.set(x,z+h/2,-y);tmp.scale.set(w,h,d);tmp.updateMatrix()
       mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,new T.Color(col))
     })
     group.add(mesh)
   }
   group.name='教室 · 西侧讲台';scene.add(group);return group
 }
 let active=null,current=null
 const prev=scene.onBeforeRender
 scene.onBeforeRender=function(renderer,sc,camera,...args){
   prev?.call(this,renderer,sc,camera,...args)
   let {x,y,z}=camera.position,best=null,dist=2.2
   for(const r of rooms){
     if(y<r.Z||y>=r.Z+r.H)continue
     let dx=x-r.X,dy=-z-r.Y,co=Math.cos(r.yaw),si=Math.sin(r.yaw)
     let u=dx*co+dy*si,v=dy*co-dx*si
     const d=Math.max(-u,u-r.L,Math.abs(v)-r.W/2)
     if(d<dist){dist=d;best=r}
   }
   if(best===active)return
   if(current)current.visible=false
   active=best;if(!best)return
   let key=[best.L.toFixed(3),best.W.toFixed(3),best.H,best.dir,best.gap].join('/')
   if(!cache.has(key))cache.set(key,make(best))
   current=cache.get(key);current.visible=true
   current.position.set(best.X,best.Z,-best.Y);current.rotation.y=best.yaw;current.updateMatrixWorld(true)
 }
}

