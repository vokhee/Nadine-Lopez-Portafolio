import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const projects = [
 {image:'img/latas-pom.jpeg',category:'PACKAGING',title:'POM · Bebida de granada'},
 {image:'img/Lata de te.png',category:'PACKAGING',title:'Botánico · Té herbal'},
 {image:'img/jabon-verde-natural.jpeg',category:'PACKAGING',title:'Verde Natural · Rosa mosqueta'},
 {image:'img/logo rutamaya-04.png',category:'IDENTIDAD VISUAL',title:'Ruta Maya · Honduras'},
 {image:'img/pintar-con-luz.jpeg',category:'FOTOGRAFÍA',title:'Pintar con luz'},
 {image:'img/chica-verano.jpeg',category:'FOTOGRAFÍA',title:'Retrato · Verano'}
];
const stage=document.querySelector('#ribbon-stage'),canvas=document.querySelector('#ribbon-canvas');
const fallback=document.querySelector('#webgl-fallback'),currentLabel=document.querySelector('#current-index');
const categoryLabel=document.querySelector('#project-category'),titleLabel=document.querySelector('#project-name');
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer,scene,camera,cards=[],frame=0,active=0,target=0,position=0,dragging=false,pointerX=0,dragStart=0,lastX=0,velocity=0;
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),geometry=new THREE.PlaneGeometry(3.05,3.82);

function updateLabels(index){
 active=(index%projects.length+projects.length)%projects.length;
 currentLabel.textContent=String(active+1).padStart(2,'0');
 categoryLabel.textContent=projects[active].category;titleLabel.textContent=projects[active].title;
 document.querySelectorAll('[data-project]').forEach((button,i)=>button.setAttribute('aria-current',i===active?'true':'false'));
}
function goTo(index){target=index;updateLabels(index);}
function wrapText(ctx,text,x,y,maxWidth,lineHeight){
 const words=text.split(' ');let line='';
 for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>maxWidth&&line){ctx.fillText(line,x,y);line=word;y+=lineHeight;}else line=test;}
 ctx.fillText(line,x,y);
}
function makeTexture(project,image){
 const c=document.createElement('canvas');c.width=720;c.height=900;const ctx=c.getContext('2d');
 const ratio=Math.max(720/image.width,690/image.height),iw=image.width*ratio,ih=image.height*ratio;
 ctx.fillStyle='#171a1f';ctx.fillRect(0,0,720,900);ctx.drawImage(image,(720-iw)/2,(690-ih)/2,iw,ih);
 const gradient=ctx.createLinearGradient(0,540,0,900);gradient.addColorStop(0,'rgba(8,9,11,0)');gradient.addColorStop(.45,'rgba(8,9,11,.78)');gradient.addColorStop(1,'rgba(8,9,11,.98)');
 ctx.fillStyle=gradient;ctx.fillRect(0,520,720,380);ctx.fillStyle='#d8ff72';ctx.font='500 20px monospace';ctx.fillText(project.category,42,770);
 ctx.fillStyle='#f5f3ed';ctx.font='600 34px Arial';wrapText(ctx,project.title,42,820,630,42);
 ctx.fillStyle='rgba(255,255,255,.55)';ctx.font='16px monospace';ctx.fillText(String(projects.indexOf(project)+1).padStart(2,'0')+' / 06',42,875);
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
function init(){
 try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x000000,0);
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(0,0,10.8);
  scene.add(new THREE.AmbientLight(0xffffff,2.2));const key=new THREE.DirectionalLight(0xffffff,2.3);key.position.set(-3,5,8);scene.add(key);
  projects.forEach((project,i)=>{const image=new Image();image.onload=()=>{const material=new THREE.MeshStandardMaterial({map:makeTexture(project,image),roughness:.78,metalness:.02,side:THREE.DoubleSide,transparent:true});const mesh=new THREE.Mesh(geometry,material);mesh.userData.index=i;scene.add(mesh);cards[i]=mesh;};image.onerror=()=>{fallback.hidden=false;};image.src=project.image;});
  resize();window.addEventListener('resize',resize,{passive:true});animate();
 }catch(error){fallback.hidden=false;console.warn('No se pudo iniciar WebGL:',error);}
}
function resize(){if(!renderer||!camera)return;const width=stage.clientWidth,height=stage.clientHeight;renderer.setSize(width,height,false);camera.aspect=width/height;camera.position.z=width<600?12.2:10.8;camera.updateProjectionMatrix();}
function animate(){
 frame=requestAnimationFrame(animate);
 if(!reducedMotion&&!dragging){position+=(target-position)*.075;if(Math.abs(velocity)>.0005){target+=velocity;velocity*=.91;}else velocity=0;}else if(reducedMotion)position=target;
 cards.forEach((card,i)=>{if(!card)return;const offset=i-position;const wrapped=((offset+projects.length/2)%projects.length+projects.length)%projects.length-projects.length/2;
 card.position.set(wrapped*2.55,Math.sin(wrapped*.58)*.22,-Math.abs(wrapped)*.8);card.rotation.y=-wrapped*.19;
 const scale=Math.max(.72,1-Math.abs(wrapped)*.105);card.scale.setScalar(scale);card.material.opacity=Math.max(.3,1-Math.abs(wrapped)*.15);});
 if(renderer&&scene&&camera)renderer.render(scene,camera);
}
function pick(event){if(!renderer||!camera)return;const rect=canvas.getBoundingClientRect();pointer.x=((event.clientX-rect.left)/rect.width)*2-1;pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(cards.filter(Boolean));if(hits.length)goTo(hits[0].object.userData.index);}
stage.addEventListener('pointerdown',event=>{if(event.target.closest('button'))return;dragging=true;pointerX=event.clientX;lastX=event.clientX;dragStart=target;velocity=0;stage.classList.add('is-dragging');stage.setPointerCapture?.(event.pointerId);});
stage.addEventListener('pointermove',event=>{if(!dragging)return;const dx=event.clientX-pointerX;target=dragStart-dx/Math.max(120,stage.clientWidth)*3.8;velocity=-(event.clientX-lastX)/Math.max(120,stage.clientWidth)*.11;lastX=event.clientX;updateLabels(Math.round(target));});
stage.addEventListener('pointerup',event=>{if(!dragging)return;const moved=Math.abs(event.clientX-pointerX);dragging=false;stage.classList.remove('is-dragging');if(moved<7)pick(event);else{target=Math.round(target+velocity*5);updateLabels(target);}});
stage.addEventListener('pointercancel',()=>{dragging=false;stage.classList.remove('is-dragging');});
stage.addEventListener('wheel',event=>{event.preventDefault();target+=Math.sign(event.deltaY||event.deltaX)*.55;updateLabels(Math.round(target));},{passive:false});
document.querySelector('#prev-project').addEventListener('click',()=>goTo(Math.round(target)-1));
document.querySelector('#next-project').addEventListener('click',()=>goTo(Math.round(target)+1));
document.querySelectorAll('[data-project]').forEach(button=>button.addEventListener('click',()=>goTo(Number(button.dataset.project))));
window.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home'].includes(event.key)&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)){if(event.key==='ArrowLeft')goTo(Math.round(target)-1);if(event.key==='ArrowRight')goTo(Math.round(target)+1);if(event.key==='Home')goTo(0);}});
updateLabels(0);init();
window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);if(renderer)renderer.dispose();geometry.dispose();cards.forEach(card=>{if(card){card.material.map?.dispose();card.material.dispose();}});});
