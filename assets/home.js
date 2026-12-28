(()=>{
'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const canvas=$('#product'), ctx=canvas.getContext('2d',{alpha:false}), surface=document.createElement('canvas'),sctx=surface.getContext('2d');
const PI=Math.PI,cos=Math.cos,sin=Math.sin,clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
let seed=80847;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function felt(){
 const c=document.createElement('canvas');c.width=c.height=768;
 const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,768,768);
 for(let i=0;i<46000;i++){
  const x=rnd()*768,y=rnd()*768,a=rnd()*PI,l=2+rnd()**3*36;
  let u=x+cos(a)*l,v=y+sin(a)*l;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+u)/2+rnd()*3-1.5,(y+v)/2+rnd()*3-1.5,u,v);
  g.lineWidth=.25+rnd()*1.05;g.strokeStyle=rnd()>.48?'#ffffff':'#000';g.globalAlpha=.05+rnd()**2*.41;g.stroke()
 }
 const pix=g.getImageData(0,0,768,768).data,noise=new Float32Array(768*768);
 for(let i=0;i<noise.length;i++)noise[i]=(pix[i*4]-128)*.67+(rnd()+rnd()-1)*18;
 for(let sz of [3,8,24,64]){
   const n=768/sz,p=new Float32Array(n*n);
   for(let i=0;i<p.length;i++)p[i]=(rnd()-.5)*(sz>9?9:18);
   for(let y=0;y<768;y++)for(let x=0;x<768;x++){
     let a=x/sz|0,b=y/sz|0,fu=x/sz-a,fv=y/sz-b;
     let top=b*n,bot=((b+1)%n)*n,aa=(a+1)%n;
     noise[y*768+x]+=((1-fu)*p[top+a]+fu*p[top+aa])*(1-fv)+((1-fu)*p[bot+a]+fu*p[bot+aa])*fv
   }
 }
 return noise
}
const fibers=felt();
const tag=document.createElement('canvas');tag.width=540;tag.height=220;
const tg=tag.getContext('2d');tg.fillStyle='#c45d3e';tg.fillRect(0,0,540,220);tg.fillStyle='#fff5e0';tg.font='bold 171px Arial';tg.textAlign='center';tg.fillText('47',270,171);
tg.strokeStyle='#853924';tg.lineWidth=4;tg.setLineDash([12,10]);tg.strokeRect(10,9,520,202);
const rag=tg.getImageData(0,0,540,220).data;
const paints=[[218,214,203],[48,77,69],[174,96,71]];
const colorKeys=['chalk','pine','clay'];
let hue=1,W,H,pixels,depth,zoom=1,cx,cy,rtl=0;
const start=[-.49,.335,0,0,0], pose=start.slice(),aim=start.slice();
let ca,sa,ce,se,focus=1900;
function view(x,y,z){
 z-=146;y-=230;
 let t=x*sa+z*ca,r=focus/(focus-t*ce-y*se);
 return [(x*ca-z*sa)*r,(t*se-y*ce)*r,r]
}
function pt(x,y,z,u=0,v=0){
 const p=view(x,y,z);return [cx+p[0]*zoom,cy+p[1]*zoom,p[2],u*p[2],v*p[2]]
}
function tri(A,B,C,light,face){
 let ax=A[0],ay=A[1],bx=B[0]-ax,by=B[1]-ay,dx=C[0]-ax,dy=C[1]-ay;
 const det=bx*dy-by*dx;if(Math.abs(det)<.01)return;
 let low=Math.max(0,Math.ceil(Math.min(ay,B[1],C[1]))),high=Math.min(H-1,Math.floor(Math.max(ay,B[1],C[1])));
 const xx=Math.max(0,Math.ceil(Math.min(ax,B[0],C[0]))),end=Math.min(W-1,Math.floor(Math.max(ax,B[0],C[0])));
 const ix=dy/det,jx=-by/det,iy=-dx/det,jy=bx/det;
 let col=paints[hue];
 for(let y=low;y<=high;y++){
  let a=(xx-ax)*ix+(y-ay)*iy,b=(xx-ax)*jx+(y-ay)*jy;
  for(let x=xx;x<=end;x++,a+=ix,b+=jx){
    let c=1-a-b;if(a<-.00001||b<-.00001||c<-.00001)continue;
    let k=y*W+x,z=A[2]*c+B[2]*a+C[2]*b;
    if(z<depth[k])continue;
    let u=(c*A[3]+a*B[3]+b*C[3])/z,v=(c*A[4]+a*B[4]+b*C[4])/z;
    const mw=face===0?900:340,ex=Math.min(u,mw-u),ey=Math.min(v,460-v);
    let border=Math.min(ex,ey);
    if(face<3&&ey<24&&ex<24&&(face===0||u>316)){
      border=24-Math.hypot(24-ex,24-ey);if(border<0)continue;
    }
    depth[k]=z;
    let gx=(u*3.7+face*47)|0,gy=(v*3.7+face*11)|0;
    let f=fibers[(gy%768)*768+gx%768],m=light,amb=0,r,g,bl;
    if(face<3){
      m*=.84+.25*(v/460);
      const hinge=face===0?Math.max(0,ex-12):u;
      m*=1-.39/(1+hinge*.027)-.16/(1+v*.024);
      if(face===0){
        m*=1.11-.19*(u/900);
        for(let side=0;side<2;side++){
          let fold=pose[2+side],d=(side===0?u:900-u)-340*sin(fold*PI/2);
          if(d>0&&d<160)m*=1-.36*fold*fold/(1+d/18)
        }
      }else m*=.89+.19*u/340;
      if(border<2.1)amb+=(v<2?-14:15)*(1-border/2.1);
      if(hinge<8){
        const edge=8-hinge,thread=edge>2.52&&edge<3.48&&(v%5)<3.45;
        m=thread?2.45:.90+.18*edge/8;
        amb+=sin(v*10)*3+sin(hinge*13)*2+(edge<.9?-13:0);
        r=32;g=34;bl=33;f*=.32;
      }
    }
    if(face===2&&u>=270&&u<=324&&v>=18&&v<=40){
      const ti=(Math.min(219,((40-v)*10)|0)*540+Math.min(539,((u-270)*10)|0))*4;
      r=rag[ti];g=rag[ti+1];bl=rag[ti+2];m=1;amb=cos(u*8)*4+sin(v*9)*6;f*=.32
    }
    if(r===undefined){r=col[0];g=col[1];bl=col[2];if(face>=3){m*=.96;f*=.7}}
    let add=f*(hue===0?.55:.64+pose[4]*.42)+amb+3;
    k*=4;pixels[k]=r*m+add;pixels[k+1]=g*m+add;pixels[k+2]=bl*m+add;pixels[k+3]=255;
  }
 }
}
function quad(p,q,r,s,shade,face){tri(p,q,r,shade,face);tri(r,s,p,shade,face)}
function panel(side){
 const fold=side?pose[side<0?2:3]:0,phi=fold*PI/2,sz=side?340:900;
 let ox=side?side*(444+6*sin(phi)):-450,oz=side?12+8*sin(phi):6,
 ux=side?-side*sin(phi):1,uz=side?cos(phi):0,
 nx=side?-side*cos(phi):0,nz=side?-sin(phi):1;
 const dist=u=>side?u-12*cos(phi)*Math.min(u/24,1):u;const P=(u,y,t)=>pt(ox+dist(u)*ux+t*nx,y,oz+dist(u)*uz+t*nz,u,y);
 let path=[];
 for(let [x,y,a] of [[sz-24,24,-PI/2],[sz-24,436,0],[24,436,PI/2],[24,24,PI]]){
   if(side&&x===24){path.push([0,y>230?460:0]);continue}
   for(let i=0;i<=12;i++)path.push([x+24*cos(a+i*PI/24),y+24*sin(a+i*PI/24)])
 }
 let normal=nx*sa*ce+nz*ca*ce;
 let sign=normal>0?1:-1;
 let light=.93+(-nx*.24+nz*.075)*sign;if(side===-1&&sign<0)light*=.68;
 if(!side)light=1.02;
 for(let i=0;i<path.length;i++){
    let [u,y]=path[i],[v,h]=path[(i+1)%path.length],len=Math.hypot(v-u,h-y);
    let a=(h-y)/len,b=(u-v)/len;
    let shine=1.11+.33*b+a*(-.25*ux+.12*uz);if(hue===0)shine=.98+(shine-1)*.18;
    const R=(x,z,t)=>pt(ox+dist(x)*ux+t*nx,z,oz+dist(x)*uz+t*nz,x+z,6+t);
    quad(R(u,y,-6),R(v,h,-6),R(v,h,6),R(u,y,6),shine,4)
 }
 for(let dir of [-1,1]){
    let A=P(0,0,dir*6),B=P(sz,0,dir*6),C=P(sz,460,dir*6),D=P(0,460,dir*6);
    let face=side?side<0?1:2:0;
    if(dir===-1&&face===2)face=1;
    quad(A,B,C,D,light,face)
 }
}

function footprint(){
 let out=[[-450,0],[450,0]];
 for(let side of [-1,1]){
  const angle=pose[side<0?2:3]*PI/2;
  out.push([side*(444-334*sin(angle)),6+8*sin(angle)+(340-12*cos(angle))*cos(angle)])
 }
 return [out[2],out[0],out[1],out[3]]
}
function draw(fast=false){
 const scale=fast?Math.min(1.35,640/canvas.clientWidth):Math.min(3,1650/canvas.clientWidth);
 W=Math.max(2,Math.round(canvas.clientWidth*scale));H=Math.round(canvas.clientHeight*scale);
 if(!H)return;
 if(W!==canvas.width||H!==canvas.height){
  canvas.width=surface.width=W;canvas.height=surface.height=H;
  depth=new Float32Array(W*H);
 }
 depth.fill(0);const im=sctx.createImageData(W,H);pixels=im.data;
 ca=cos(pose[0]);sa=sin(pose[0]);ce=cos(pose[1]);se=sin(pose[1]);
 const top=clamp((pose[1]-.65)/.92,0,1);focus=1950+top**4*400000;
 let c=footprint(),pts=c.flatMap(([x,z])=>[view(x,0,z),view(x,460,z)]);
 let xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),l=Math.min(...xs),r=Math.max(...xs),b=Math.max(...ys),t=Math.min(...ys);
 // Plan view uses a fixed physical scale and origin as the hinges move.
 if(top>.97){
    const box=[view(-450,0,-6),view(450,460,334)];
    l=box[0][0];r=box[1][0];t=box[0][1];b=box[1][1]
 }
 const detail=pose[4];
 zoom=Math.min(W*(.935-.19*top)/(r-l),H*(.84-.20*top)/(b-t))*(1+detail*12);
 let center=view(438,240,12);
 cx=W*.5-zoom*((l+r)/2*(1-detail)+detail*center[0]);
 cy=H*.49-zoom*((t+b)/2*(1-detail)+detail*center[1]);
 ctx.fillStyle='#f8f7f2';ctx.fillRect(0,0,W,H);
 const shadow=(width,blur,color,offX,offZ)=>{
   ctx.save();ctx.beginPath();
   for(let [x,z] of c){const p=pt(x+offX,0,z+offZ);ctx.lineTo(p[0],p[1])}
   ctx.strokeStyle=color;ctx.lineWidth=width*zoom;ctx.lineJoin='round';ctx.lineCap='round';
   ctx.filter='blur('+Math.max(.5,blur*zoom)+'px)';ctx.stroke();ctx.restore()
 };
 if(!fast)shadow(80-60*top,48-35*top,'rgba(61,46,26,.17)',36,13);
 shadow(32-18*top,18-10*top,'rgba(41,32,14,.28)',9,0);
 shadow(10,4,'rgba(23,21,6,.45)',0,0);
 panel(0);panel(1);panel(-1);
 sctx.putImageData(im,0,0);ctx.drawImage(surface,0,0);
 if(top>.97){
   const line=(x,y,x2,y2,txt)=>{
    const fs=clamp(W*.023,13*scale,19*scale);
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(y2-y,x2-x));
    let len=Math.hypot(x2-x,y2-y);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(len,0);
    for(let i of [0,len]){ctx.moveTo(i,-fs*.32);ctx.lineTo(i,fs*.32)}
    ctx.strokeStyle='#756f62';ctx.lineWidth=scale;ctx.stroke();ctx.font='500 '+fs+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
    let ww=ctx.measureText(txt).width+14*scale;ctx.fillStyle='#f8f7f2';ctx.fillRect((len-ww)/2,-fs*.65,ww,fs*1.3);
    ctx.fillStyle='#302f27';ctx.fillText(txt,len/2,0);ctx.restore()
   }
   let p=pt(-450,0,-6),q=pt(450,0,-6);
   const angle=Math.min(pose[2],pose[3])*PI/2;
   const span=Math.round(12+14*sin(angle)+(340-12*cos(angle))*cos(angle));
   const e=pt(450,0,span-6);
   const left=pose[2]<pose[3], dx=left?p[0]-W*.068:q[0]+W*.068;
   ctx.save();ctx.setLineDash([5*scale,5*scale]);ctx.strokeStyle='#a5a393';ctx.lineWidth=scale;
   ctx.strokeRect(p[0],p[1],q[0]-p[0],pt(450,0,334)[1]-p[1]);ctx.restore();
   line(p[0],p[1]-H*.11,q[0],q[1]-H*.11,'900 мм');
   if(span>210)line(dx,p[1],dx,e[1],span+' мм');
   else {ctx.font='500 '+Math.max(12*scale,W*.022)+'px Arial';ctx.textAlign='center';ctx.fillStyle='#304d45';ctx.fillText(span+' мм',W/2,e[1]+24*scale)}
 }
}
let animation=0,frame=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function sync(){
 const msg=(id,text,on)=>{let b=$(id);b.setAttribute('aria-label',text);b.setAttribute('aria-pressed',String(!!on));if(b.querySelector('span'))b.querySelector('span').textContent=text};
 msg('#left',(aim[2]?'Раскрыть':'Сложить')+' левую боковину',aim[2]);
 msg('#right',(aim[3]?'Раскрыть':'Сложить')+' правую боковину',aim[3]);
 msg('#detail',aim[4]?'Показать экран целиком':'Рассмотреть волокна и шов',aim[4]);
 msg('#plan',aim[1]>1?'Вернуться к виду со стула':'Посмотреть сверху',aim[1]>1);
 $('#dim').textContent=aim[4]?'ПЭТ-войлок 12 мм · Лента 16 мм':aim[2]&&aim[3]?(aim[1]>1?'900 × 26 мм':'900 × 460 × 26 мм'):aim[2]||aim[3]?'900 × 340 мм · 1 сложена':'900 × 340 мм';
}
function run(target){
 cancelAnimationFrame(frame);cancelAnimationFrame(animation);let old=pose.slice(),t0=performance.now();
 aim.splice(0,5,...target);sync();
 function tick(now){
  let dt=reduce.matches?1:clamp((now-t0)/550,0,1);
  let u=dt*dt*(3-2*dt);
  for(let i=0;i<5;i++)pose[i]=old[i]+(aim[i]-old[i])*u;
  draw(dt<1);
  if(dt<1)animation=requestAnimationFrame(tick)
 }
 if(reduce.matches)tick(t0+600);else animation=requestAnimationFrame(tick)
}

// A view change is independent of panel state. A close-up temporarily
// opens the product, and restoring the overview restores the prior folds.
let savedView=start.slice(), seated=start.slice();
function toggleWing(index){
 const next=(aim[4]?savedView:aim).slice();
 next[index]=1-next[index]; run(next);
}
$('#left').onclick=()=>toggleWing(2);
$('#right').onclick=()=>toggleWing(3);
$('#plan').onclick=()=>{
 const next=(aim[4]?savedView:aim).slice();
 if(next[1]>1)run([seated[0],seated[1],next[2],next[3],0]);
 else {seated=next;run([0,PI/2,next[2],next[3],0])}
};
$('#detail').onclick=()=>{
 if(aim[4])run(savedView);
 else {savedView=aim.slice();run([-.45,.11,0,0,1])}
};
$('#reset').onclick=()=>run(start);
function rotate(delta){
 const prev=aim[4]?savedView:aim;
 run([prev[0]+delta,start[1],prev[2],prev[3],0])
}
$('#rotate').onclick=()=>rotate(PI/6);
const swatches=all('[data-hue]');
function changeColor(idx){
 hue=idx;document.documentElement.dataset.felt=colorKeys[idx];
 swatches.forEach((b,n)=>b.setAttribute('aria-pressed',String(idx===n)));
 $('#swatch').textContent=swatches[idx].dataset.hue;
 draw();
}
swatches.forEach((btn,idx)=>{btn.onclick=()=>changeColor(idx)});
const hint=$('#viewhint');
for(const btn of all('.tools button')){
 btn.removeAttribute('title');
 const show=()=>{hint.textContent=btn.getAttribute('aria-label')};
 const hide=()=>{hint.textContent=''};
 btn.addEventListener('focus',show);
 btn.addEventListener('blur',hide);
 btn.addEventListener('pointerenter',show);
 btn.addEventListener('pointerleave',hide);
 btn.addEventListener('click',hide)
}
let drag;
canvas.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary)return;
 drag={x:e.clientX,a:aim[4]||aim[1]>1?start[0]:aim[0]};
 canvas.setPointerCapture(e.pointerId)
};
canvas.onpointermove=e=>{
 if(!drag||Math.abs(e.clientX-drag.x)<2)return;
 cancelAnimationFrame(animation);
 const x=drag.a+(e.clientX-drag.x)*.006;
 aim.splice(0,5,x,start[1],aim[2],aim[3],0);pose.splice(0,5,...aim);sync();
 cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>draw(true))
};
canvas.onlostpointercapture=()=>{drag=null;cancelAnimationFrame(frame);cancelAnimationFrame(animation);pose.splice(0,5,...aim);draw()};
canvas.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();rotate(e.key==='ArrowLeft'?-.21:.21)
 }
 if(e.key==='Home'){e.preventDefault();run(start)}
};
const refreshColor=()=>{
 const idx=colorKeys.indexOf(document.documentElement.dataset.felt);
 changeColor(idx>=0?idx:1)
};
new ResizeObserver(()=>draw()).observe(canvas);sync();refreshColor();
window.addEventListener('pageshow',e=>{if(e.persisted)refreshColor()});

})();

// Cabinet projections. Dimensions are millimetres. Positive Y is up, Z points toward the seated user.
(()=>{
'use strict';
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const bench=document.querySelector('#workbench'), shelf=document.querySelector('#shelf');
const PI=Math.PI,cos=Math.cos,sin=Math.sin;
function camera(canvas,yaw,elevation,scale,ox,oy){
 const g=canvas.getContext('2d'),a=cos(yaw),b=sin(yaw),c=cos(elevation),s=sin(elevation);
 const point=([x,y,z])=>[ox+scale*(a*x+b*z),oy+scale*(s*(a*z-b*x)-c*y)];
 function face(coords,fill,edge,width=1){
  g.beginPath();
  coords.forEach(v=>g.lineTo(...point(v)));
  g.closePath();
  if(fill){g.fillStyle=fill;g.fill()}
  if(edge){g.lineJoin='round';g.lineWidth=width;g.strokeStyle=edge;g.stroke()}
 }
 function shade(from,to,hi,lo){
  let gradient=g.createLinearGradient(...point(from),...point(to));
  gradient.addColorStop(0,hi);gradient.addColorStop(1,lo);return gradient
 }
 function plane(x,y,z,w,d,color,line){
  face([[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]],color,line)
 }
 function block(x,y,z,w,h,d,front,top,left){
  face([[x,y,z],[x,y+h,z],[x,y+h,z+d],[x,y,z+d]],left);
  face([[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]],front);
  plane(x,y+h,z,w,d,top)
 }
 function shadow(x,y,z,w,d,intensity,blur){
  g.save();g.filter='blur('+blur+'px)';plane(x,y,z,w,d,'rgba(39,31,20,'+intensity+')');g.restore()
 }
 return {g,point,face,shade,plane,block,shadow}
}
const sizes={70:[700,420,280],90:[900,460,340],110:[1100,500,400]};
function drawDesk([width,h,d]){
 const {g,face,shade,plane,block,shadow,point}=camera(bench,.37,.45,.536,469,395);
 const r=width/2,t=r+164;
 g.fillStyle='#edeee7';g.fillRect(0,0,1040,680);
 const gradient=g.createLinearGradient(235,0,750,640);gradient.addColorStop(0,'#e1dccd');gradient.addColorStop(1,'#faf7ed');
 shadow(-t+14,-74,-90,t*2,720,.16,27);
 block(-t,-30,-90,t*2,30,720,'#c7ba9f',gradient,'#ad9e83');
 for(let i=1;i<=4;i++)face([[-t,-i*6,630],[t,-i*6,630]],null,'#9b8a683e',1);
 shadow(-r+28,0,2,width,d,.21,18);
 shadow(-r,0,0,width,42,.35,10);
 shadow(-r,0,0,25,d,.35,10);shadow(r-10,0,0,25,d,.35,10);
 // Central face and both hinged wings, with a radius on the two free corners.
 block(-r,0,0,width,h,12,shade([-r,0,0],[r,h,0],'#203d34','#517064'),'#6a8276','#162f28');
 for(let x of [-r+12,r-20])block(x,0,12,8,h,2,'#242c28','#353932','#131816');
 function wing(x){
  const outline=[[0,0],[d-24,0]];
  for(let i=0;i<=8;i++)outline.push([d-24+24*sin(i*PI/16),24-24*cos(i*PI/16)]);
  for(let i=0;i<=8;i++)outline.push([d-24+24*cos(i*PI/16),h-24+24*sin(i*PI/16)]);
  outline.push([0,h]);
  for(let i=1;i<outline.length;i++){
   let [z1,y1]=outline[i-1],[z2,y2]=outline[i];
   face([[x,y1,z1],[x+12,y1,z1],[x+12,y2,z2],[x,y2,z2]],y1>h-24?'#78897e':'#425e52','#526f60',.45)
  }
  face(outline.map(([z,y])=>[x,y,z]),shade([x,0,12],[x,h,d],x>0?'#142d27':'#2e4a42',x>0?'#406051':'#526c61'));
  block(x-1,0,10,1,h,9,'#292e28','#202925','#272b26');
  if(x>0)face([[x,18,d-70],[x,40,d-70],[x,40,d-16],[x,18,d-16]],'#be5d3c')
 }
 wing(r-12);
 // Stationery stays in true scale. The notebook computer never resizes.
 const x=Math.min(r-155,260);
 shadow(x-50,1,285,126,180,.2,5);
 plane(x-59,2,271,127,185,'#a75337');
 plane(x-53,4,272,124,180,'#f9f6ec','#b7b4a3');
 for(let i=0;i<8;i++)plane(x-41,5,300+i*12,i===5?43:91,1.3,'#cccabd');
 block(x+21,6,286,9,7,143,'#492d21','#b4674a','#784832');
 block(x+21,6,292,9,7,14,'#635542','#cec7af','#aca28e');
 shadow(-162,0,175,355,252,.29,10);
 block(-169,0,162,338,11,245,'#91978f','#d3d5cf','#aeb6af');
 block(-30,5,407,60,6,1,'#60665d','#97988e','#8b8b82');
 for(let row=0;row<6;row++){
  for(let k=0;k<15;k++)plane(-148+k*20.1,12,196+row*19,17.4,16,'#424b48')
 }
 plane(-57,12,291,117,16,'#424b48');
 plane(-61,12,320,122,75,'#c6ccc7','#a6aaa2');
 const P=(u,v,z=0)=>[u,11+v*.974,166-v*.224+z];
 const lid=(x1,y1,x2,y2,fill)=>face([P(x1,y1),P(x2,y1),P(x2,y2),P(x1,y2)],fill);
 face([P(-169,0),P(-169,218),P(-169,218,-7),P(-169,0,-7)],'#a5afa4');
 face([P(-169,218),P(169,218),P(169,218,-7),P(-169,218,-7)],'#e5e9dd');
 lid(-169,0,169,218,'#303a37');
 lid(-158,12,158,208,shade(P(-158,12),P(150,205),'#afbfb7','#e8e9df'));
 lid(-84,33,83,187,'#faf8f1');lid(-67,158,15,168,'#a75942');
 for(let i=0;i<7;i++)lid(-67,138-12*i,i===6?27:69,141-12*i,'#c1c6bd');
 wing(-r);
 // A dimension line follows the panel in world space.
 const a=point([-r,h+58,0]),b=point([r,h+58,0]);
 g.save();g.translate(...a);g.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
 const len=Math.hypot(b[1]-a[1],b[0]-a[0]);
 g.strokeStyle='#6b756a';g.lineWidth=1.6;g.beginPath();g.moveTo(0,-10);g.lineTo(0,10);g.moveTo(0,0);g.lineTo(len,0);g.moveTo(len,-10);g.lineTo(len,10);g.stroke();
 g.fillStyle='#edeee7';g.fillRect(len/2-79,-19,158,38);g.fillStyle='#304d45';g.font='500 30px Arial';g.textAlign='center';g.fillText(Math.round(width)+' мм',len/2,10);g.restore()
}
let actual=sizes[90],raf=0;
const options=[...document.querySelectorAll('[data-show]')];
function compare(btn){
 const id=btn.dataset.show,finish=sizes[id],from=actual.slice(),start=performance.now();
 cancelAnimationFrame(raf);
 options.forEach(item=>item.setAttribute('aria-pressed',String(item.dataset.show===id)));
 bench.setAttribute('aria-label','Створ '+id+', основная панель '+finish[0]+' мм, боковины по '+finish[2]+' мм');
 function tick(t){
  const u=motion.matches?1:Math.min(1,(t-start)/510);
  actual=finish.map((x,i)=>from[i]+(x-from[i])*(u*u*(3-2*u)));
  drawDesk(actual);
  if(u<1)raf=requestAnimationFrame(tick)
 }
 tick(start);
 const rect=bench.getBoundingClientRect();
 if(!btn.closest('.mobile-scale')&&(rect.bottom<innerHeight*.28||rect.top< -rect.height*.25))bench.scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'})
}
options.forEach(btn=>btn.addEventListener('click',()=>compare(btn)));
drawDesk(actual);
function storage(t){
 const {g,block,shadow,shade}=camera(shelf,.32+.075*t,.185+.09*t,.72,430,185);
 g.clearRect(0,0,900,410);
 shadow(-510,-48,-276,1040,588,.14,18);
 block(-529,-35,-286,1058,35,572,'#b8ab94','#e0d9ca','#a3947b');
 shadow(-446,0,-225,905,460,.27,10);
 block(-450,0,-230,900,12,460,'#273b35','#45675c','#1d332e');
 for(const x of [-450,110]){
  block(x,12,-230,340,2,460,'#182621','#141b17','#162522');
  block(x,14,-230,340,12,460,'#2b453e',shade([x,20,-230],[x+310,20,230],'#4b685c','#36554b'),'#24332d')
 }
 for(const x of [-450,442])block(x,0,-230,8,26,460,'#202620','#343933','#282a25')
}
storage(motion.matches?1:0);
const enter=new IntersectionObserver(([entry])=>{
 if(!entry.isIntersecting)return;
 enter.disconnect();
 const t0=performance.now();
 function step(t){
  const u=motion.matches?1:Math.max(0,Math.min(1,(t-t0)/1450));
  storage(u*u*(3-2*u));if(u<1)requestAnimationFrame(step)
 }
 requestAnimationFrame(step)
},{threshold:.35});
enter.observe(shelf);
})();
