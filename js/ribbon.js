const ASSET_BASE='/Nadine-Lopez-Portafolio/img/';
const projects=[
{image:ASSET_BASE+'latas-pom.jpeg?v=2',category:'PACKAGING',title:'POM · Bebida de granada'},
{image:ASSET_BASE+'Lata%20de%20te.png?v=2',category:'PACKAGING',title:'Botánico · Té herbal'},
{image:ASSET_BASE+'jabon-verde-natural.jpeg?v=2',category:'PACKAGING',title:'Verde Natural · Rosa mosqueta'},
{image:ASSET_BASE+'logo%20rutamaya-04.png?v=2',category:'IDENTIDAD VISUAL',title:'Ruta Maya · Honduras'},
{image:ASSET_BASE+'pintar-con-luz.jpeg?v=2',category:'FOTOGRAFÍA',title:'Pintar con luz'},
{image:ASSET_BASE+'chica-verano.jpeg?v=2',category:'FOTOGRAFÍA',title:'Retrato · Verano'}];
const stage=document.querySelector('#ribbon-stage');
const track=document.querySelector('#ribbon-track');
const currentLabel=document.querySelector('#current-index');
const categoryLabel=document.querySelector('#project-category');
const titleLabel=document.querySelector('#project-name');
let active=0,dragging=false,startX=0,lastX=0;
const cards=projects.map((project,index)=>{
 const card=document.createElement('button');
 card.type='button';card.className='ribbon-card';card.setAttribute('aria-label',project.title);
 card.innerHTML='<img src="'+project.image+'" alt="'+project.title.replace(/"/g,'&quot;')+'" loading="eager" decoding="async"><span class="ribbon-card-shade"></span><span class="ribbon-card-number">'+String(index+1).padStart(2,'0')+' / 06</span>';
 card.addEventListener('click',()=>goTo(index));
 track.appendChild(card);return card;
});
function update(){cards.forEach((card,i)=>{let d=i-active;while(d>3)d-=6;while(d< -3)d+=6;card.style.setProperty('--offset',d);card.classList.toggle('is-active',i===active);card.setAttribute('aria-pressed',String(i===active));});currentLabel.textContent=String(active+1).padStart(2,'0');categoryLabel.textContent=projects[active].category;titleLabel.textContent=projects[active].title;document.querySelectorAll('[data-project]').forEach((button,i)=>button.setAttribute('aria-current',i===active?'true':'false'));}
function goTo(index){active=(index%6+6)%6;update();}
document.querySelector('#prev-project').addEventListener('click',()=>goTo(active-1));
document.querySelector('#next-project').addEventListener('click',()=>goTo(active+1));
document.querySelectorAll('[data-project]').forEach(button=>button.addEventListener('click',()=>goTo(Number(button.dataset.project))));
stage.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;dragging=true;startX=e.clientX;lastX=e.clientX;stage.setPointerCapture(e.pointerId);stage.classList.add('is-dragging');});
stage.addEventListener('pointerup',e=>{if(!dragging)return;const dx=e.clientX-startX;dragging=false;stage.classList.remove('is-dragging');if(Math.abs(dx)>35)goTo(active+(dx<0?1:-1));});
stage.addEventListener('pointercancel',()=>{dragging=false;stage.classList.remove('is-dragging');});
stage.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();goTo(active+(e.deltaY>0?1:-1));}},{passive:false});
window.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA'].includes(document.activeElement.tagName))return;if(e.key==='ArrowLeft')goTo(active-1);if(e.key==='ArrowRight')goTo(active+1);if(e.key==='Home')goTo(0);});
update();
