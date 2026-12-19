import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const projects=[
 {image:'img/latas-pom.jpeg',category:'PACKAGING',title:'POM · Bebida de granada'},
 {image:'img/Lata de te.png',category:'PACKAGING',title:'Botánico · Té herbal'},
 {image:'img/jabon-verde-natural.jpeg',category:'PACKAGING',title:'Verde Natural · Rosa mosqueta'},
 {image:'img/logo rutamaya-04.png',category:'IDENTIDAD VISUAL',title:'Ruta Maya · Honduras'},
 {image:'img/pintar-con-luz.jpeg',category:'FOTOGRAFÍA',title:'Pintar con luz'},
 {image:'img/chica-verano.jpeg',category:'FOTOGRAFÍA',title:'Retrato · Verano'}
];
const stage=document.querySelector('#ribbon-stage'),canvas=document.querySelector('#ribbon-canvas');
const currentLabel=document.querySelector('#current-index'),categoryLabel=document.querySelector('#project-category'),titleLabel=document.querySelector('#project-name');
const prefersReduced=matchMedia('(prefers-reduced-motion: reduce)');
let renderer,scene,camera,raf=0,observer,resizeObserver,meshes=[],textures=[],buttons=[],grid;
let halfW=1,halfH=1,totalWidth=0,target=0,current=0,lastTime=0,drag=null,visible=true,onscreen=true,suppressClickUntil=0;
const FOV=53.4, cameraZ=41.18, gapPx=20, clock=new THREE.Clock();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=(v,w)=>((v+w/2)%w+w)%w-w/2;
const sharedUniforms={uHalfW:{value:1},uD:{value:.2}};
const vertexShader=`
uniform float uHalfW; uniform float uD;
varying vec2 vUv; varying float vDepth; varying float vSlope;
void main(){
 vUv=uv;
 vec3 p=position;
 float worldX=p.x+modelMatrix[3].x;
 float q=(worldX/uHalfW)*1.15-.2;
 float g=exp(-q*q);
 float shape=sin(3.14159265*q)*g;
 float deriv=(3.14159265*cos(3.14159265*q)-2.0*q*sin(3.14159265*q))*g;
 float bank=-.16*deriv/3.14159265;
 float yy=p.y*cos(bank)-p.z*sin(bank);
 float zz=p.y*sin(bank)+p.z*cos(bank);
 float s=clamp(worldX/uHalfW,-1.0,1.0);
 zz+=-uD*shape-.12*uHalfW*s*(1.5-.5*s*s);
 p.y=yy;p.z=zz;
 vDepth=shape;vSlope=deriv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
}`;
const fragmentShader=`
uniform sampler2D map; uniform vec3 lightDir;
varying vec2 vUv; varying float vDepth; varying float vSlope;
void main(){
 vec4 tex=texture2D(map,vUv);
 if(tex.a<.02)discard;
 float shade=1.0-.8*clamp(abs(vDepth)*.8,0.0,.94);
 float diffuse=.12*max(dot(normalize(vec3(-vSlope*.08,.15,1.0)),normalize(lightDir)),0.0);
 float gloss=pow(max(dot(normalize(vec3(-vSlope*.08,.15,1.0)),normalize(lightDir)),0.0),48.0)*.35;
 gl_FragColor=vec4(tex.rgb*(shade+diffuse)+gloss,tex.a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
function makeTexture(project,image,index){
 const c=document.createElement('canvas');c.width=900;c.height=1100;const ctx=c.getContext('2d');
 const radius=42;ctx.clearRect(0,0,c.width,c.height);ctx.save();ctx.beginPath();ctx.roundRect(0,0,900,1100,radius);ctx.clip();
 const scale=Math.max(900/image.width,1100/image.height),w=image.width*scale,h=image.height*scale;ctx.drawImage(image,(900-w)/2,(1100-h)/2,w,h);
 const grad=ctx.createLinearGradient(0,700,0,1100);grad.addColorStop(0,'rgba(25,21,24,0)');grad.addColorStop(1,'rgba(25,21,24,.78)');ctx.fillStyle=grad;ctx.fillRect(0,650,900,450);
 ctx.fillStyle='#EDE3DA';ctx.font='500 27px "DM Mono",monospace';ctx.fillText(project.category,54,1000);
 ctx.font='600 43px Manrope,Arial,sans-serif';ctx.fillText(project.title,54,1055);
 ctx.fillStyle='rgba(237,227,218,.85)';ctx.font='36px Arial';ctx.textAlign='right';ctx.fillText('↗',846,92);ctx.restore();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();textures.push(t);return t;
}
function updateLabels(i){const n=(i%projects.length+projects.length)%projects.length;currentLabel.textContent=String(n+1).padStart(2,'0');categoryLabel.textContent=projects[n].category;titleLabel.textContent=projects[n].title;buttons.forEach((b,k)=>b.tabIndex=k===n?0:-1);}
function build(){
 const loaders=projects.map((p,i)=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve({p,i,img});img.onerror=()=>{console.error('No se pudo cargar el recurso local:',p.image);resolve({p,i,img:null});};img.src=p.image;}));
 Promise.all([Promise.all(loaders),document.fonts.ready]).then(items=>{
  if(!renderer)return;
  const loaded=items[0];let widths=[];
  loaded.forEach(({p,i,img})=>{
   if(!img)return;
   const aspect=img.width/img.height;const h=halfH*.52;const w=Math.min(h*aspect,halfW*.88);
   widths[i]=w;
   const geo=new THREE.PlaneGeometry(w,h,64,40);
   const tex=makeTexture(p,img,i);
   const mat=new THREE.ShaderMaterial({uniforms:{map:{value:tex},lightDir:{value:new THREE.Vector3(-.4,.5,1).normalize()},uHalfW:sharedUniforms.uHalfW,uD:sharedUniforms.uD},vertexShader,fragmentShader,transparent:true,side:THREE.DoubleSide});
   const mesh=new THREE.Mesh(geo,mat);mesh.userData.index=i;scene.add(mesh);meshes[i]=mesh;
  });
  const gap=gapPx*(2*halfW/stage.clientWidth);
  const cardsWidth=projects.map((_,i)=>widths[i]||halfH*.52);
  totalWidth=cardsWidth.reduce((a,b)=>a+b,0)+gap*projects.length;
  let x=-totalWidth/2;
  cardsWidth.forEach((w,i)=>{if(meshes[i])meshes[i].userData.baseX=x+w/2;x+=w+gap;});
  // Start with the second project (Botánico) centered.
  target=meshes[1]?.userData.baseX||0;current=target;updateLabels(1);
  if(grid)scene.remove(grid);
  grid=new THREE.GridHelper(Math.max(halfW*3,100),48,0x332b30,0x211d20);grid.position.set(0,-halfH*.66,-halfW*.22);grid.material.transparent=true;grid.material.opacity=.25;scene.add(grid);
  resize();
 });
}
function resize(){
 if(!renderer||!camera)return;const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
 renderer.setSize(w,h,false);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 camera.aspect=w/h;camera.updateProjectionMatrix();halfH=Math.tan(THREE.MathUtils.degToRad(FOV/2))*cameraZ;halfW=halfH*camera.aspect;
 sharedUniforms.uHalfW.value=halfW;sharedUniforms.uD.value=halfW*.2;
}
function layout(){
 if(!totalWidth)return;
 meshes.forEach(mesh=>{if(!mesh)return;const x=wrap(mesh.userData.baseX-current,totalWidth);mesh.position.set(x,0,0);});
}
function animate(now){
 raf=0;if(!renderer||!visible||!onscreen)return;
 const dt=lastTime?Math.min((now-lastTime)/1000,.05):0;lastTime=now;
 if(!prefersReduced.matches&&!drag)current+=(target-current)*(1-Math.exp(-7*dt));else current=target;
 layout();renderer.render(scene,camera);raf=requestAnimationFrame(animate);
}
function start(){if(!raf&&visible&&onscreen){lastTime=0;raf=requestAnimationFrame(animate);}}
function stop(){if(raf){cancelAnimationFrame(raf);raf=0;}lastTime=0;}
function nearestIndex(x){let best=0,dist=Infinity;meshes.forEach((m,i)=>{if(!m)return;const d=Math.abs(wrap(m.userData.baseX-x,totalWidth));if(d<dist){dist=d;best=i;}});return best;}
function select(i){if(!totalWidth)return;const base=meshes[i]?.userData.baseX;if(base==null)return;target=current+wrap(base-current,totalWidth);updateLabels(i);buttons.forEach((b,k)=>b.tabIndex=k===i?0:-1);}
function projectAt(clientX,clientY){const rect=canvas.getBoundingClientRect();const ndc=new THREE.Vector2((clientX-rect.left)/rect.width*2-1,-((clientY-rect.top)/rect.height*2-1));const ray=new THREE.Raycaster();ray.setFromCamera(ndc,camera);const hits=ray.intersectObjects(meshes.filter(Boolean));return hits[0]?.object?.userData.index;}
function init(){
 try{
  renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setClearColor(0x000000,1);
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(FOV,1,.1,2000);camera.position.set(0,0,cameraZ);camera.lookAt(0,0,0);
  resize();buttons=[...document.querySelectorAll('[data-project]')];buttons.forEach((b,i)=>{b.addEventListener('click',()=>select(i));});
  build();
  resizeObserver=new ResizeObserver(resize);resizeObserver.observe(stage);
  observer=new IntersectionObserver(entries=>{onscreen=entries[0].isIntersecting;if(onscreen)start();else stop();},{threshold:0});observer.observe(stage);
  document.addEventListener('visibilitychange',()=>{visible=!document.hidden;if(visible)start();else stop();});
  prefersReduced.addEventListener?.('change',()=>{if(prefersReduced.matches){current=target;layout();}});
  stage.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();const unit=e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1;const dx=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;target+=dx*unit*(2*halfW/stage.clientWidth)*.8;updateLabels(nearestIndex(target));},{passive:false});
  stage.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,at:performance.now(),axis:null,moved:false,delta:0};});
  stage.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.axis&&Math.max(Math.abs(dx),Math.abs(dy))>6){drag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';drag.moved=true;stage.setPointerCapture(e.pointerId);}if(!drag.axis)return;const delta=drag.axis==='x'?e.clientX-drag.last:e.clientY-drag.last;drag.delta=delta;drag.last=drag.axis==='x'?e.clientX:e.clientY;target-=delta*(2*halfW/stage.clientWidth);updateLabels(nearestIndex(target));});
  stage.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;if(drag.moved){suppressClickUntil=performance.now()+350;if(performance.now()-drag.at<100)target-=drag.delta*(2*halfW/stage.clientWidth)*6;}drag=null;});
  stage.addEventListener('pointercancel',()=>{drag=null;});
  stage.addEventListener('click',e=>{if(performance.now()<suppressClickUntil)return;const i=projectAt(e.clientX,e.clientY);if(i!=null)select(i);});
  stage.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();select((nearestIndex(target)+1)%projects.length);}else if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();select((nearestIndex(target)+projects.length-1)%projects.length);}else if(e.key==='Home'){e.preventDefault();select(1);}else if(e.key==='Escape'&&window.parent!==window)window.parent.postMessage({type:'close-preview'},location.origin);});
  document.querySelector('#prev-project').addEventListener('click',()=>select((nearestIndex(target)+projects.length-1)%projects.length));
  document.querySelector('#next-project').addEventListener('click',()=>select((nearestIndex(target)+1)%projects.length));
  start();
 }catch(err){console.error(err);const fb=document.querySelector('#webgl-fallback');if(fb)fb.hidden=false;}
}
window.addEventListener('pagehide',()=>{stop();observer?.disconnect();resizeObserver?.disconnect();renderer?.dispose();meshes.forEach(m=>{m.geometry.dispose();m.material.dispose();});textures.forEach(t=>t.dispose());grid?.geometry.dispose();if(grid?.material)grid.material.dispose();});
init();
