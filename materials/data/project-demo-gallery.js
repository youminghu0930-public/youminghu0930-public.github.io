import { design } from '../../design-settings.js';
// Product media is requested only after entering the focused project view.
export function installDemoGallery(item,navigation,{signal}){
 const product=item.action.closest('.project').id==='golf-2d';
 const total=product?2:1;
 const credit=item.wrapper.querySelector('.project-footage-credit');
 const originalCredit=credit?[...credit.childNodes]:[];
 const demoLink=product?item.productActions.querySelector('a.project-product-demo'):null;
 const productSource=document.createElement('a');productSource.textContent='Watch full product demo';
 if(demoLink){productSource.href=demoLink.href;productSource.target='_blank';productSource.rel='noopener noreferrer';demoLink.remove();}

 const previous=navigation.querySelector('[aria-label="Previous demo"]');
 const next=navigation.querySelector('[aria-label="Next demo"]');
 const indicators=navigation.querySelector('.project-demo-indicators');
 const count=navigation.querySelector('.project-demo-count');
 const panel=document.createElement('div');panel.className='project-product-videos';panel.hidden=true;
 const videos=[],panes=[];
 const mobile=matchMedia(`(max-width: ${design.mobileBreakpoint})`);
 let activeVideo=0;
 if(product){
  for(const name of ['first','second','third']){
   const video=document.createElement('video');video.muted=true;video.loop=false;video.playsInline=true;video.preload='none';video.poster=`/materials/data/project-previews/product-demo/${name}.jpg`;video.dataset.src=`/materials/data/project-previews/product-demo/${name}.mp4`;video.setAttribute('aria-label',`${name} product demonstration`);
   const pane=document.createElement('div');pane.className='project-product-video-pane';pane.setAttribute('data-cursor-target','');pane.setAttribute('aria-label',`${name} product demonstration`);
   const videoIndex=videos.length;pane.append(video);panel.append(pane);videos.push(video);panes.push(pane);
   let press=null;
   pane.addEventListener('pointerdown',event=>{if(mobile.matches||event.button!==0)return;press={id:event.pointerId,x:event.clientX,y:event.clientY,dragged:false};},{signal});
   pane.addEventListener('pointermove',event=>{if(press&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>5)press.dragged=true;},{signal});
   pane.addEventListener('pointerup',event=>{if(press&&press.id===event.pointerId&&!press.dragged)selectVideo(videoIndex);press=null;},{signal});
   pane.addEventListener('pointercancel',()=>{press=null;},{signal});
   video.addEventListener('ended',()=>{if(active&&index===0&&activeVideo===videoIndex)selectVideo((videoIndex+1)%videos.length);},{signal});
  }
  item.media.append(panel);
 }
 let active=false,index=0,transition=null;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 indicators.replaceChildren();
 const dots=Array.from({length:total},(_,i)=>{
  const dot=document.createElement('button');dot.type='button';dot.className='project-demo-dot';dot.setAttribute('aria-label',`Show demo ${i+1} of ${total}`);dot.addEventListener('click',()=>show(i),{signal});indicators.append(dot);return dot;
 });
 function selectVideo(i){activeVideo=i;playback();}
 function playback(){
  videos.forEach((video,i)=>{
   panes[i].classList.toggle('is-active',i===activeVideo);
   panes[i].dataset.playing=String(active&&index===0&&!document.hidden&&i===activeVideo);
   if(active&&index===0&&!document.hidden&&i===activeVideo){
    if(!video.src){video.src=video.dataset.src;video.load();}
    if(video.ended)video.currentTime=0;
    video.play().catch(()=>{});
   }else video.pause();
  });
 }
 function show(i){
  index=i;const productVisible=active&&product&&index===0;
  if(product&&credit){
   credit.classList.remove('is-open');
   const toggle=originalCredit.find(node=>node.matches?.('.project-credit-toggle'));
   toggle?.setAttribute('aria-expanded','false');
   const options=originalCredit.find(node=>node.matches?.('.project-credit-options'));if(options)options.inert=true;
   credit.replaceChildren(...(productVisible?[productSource]:originalCredit));
  }

  transition?.cancel();transition=null;
  item.inline.hidden=false;
  if(productVisible){
   const wasHidden=panel.hidden;panel.hidden=false;
   if(wasHidden&&!reduced.matches)transition=panel.animate([{opacity:0},{opacity:1}],{duration:360,easing:'ease-in-out'});
  }else if(!panel.hidden){
   if(active&&!reduced.matches){
    const fade=panel.animate([{opacity:1},{opacity:0}],{duration:360,easing:'ease-in-out'});transition=fade;
    fade.finished.then(()=>{if(transition===fade){panel.hidden=true;transition=null;}}).catch(()=>{});
   }else panel.hidden=true;
  }
  item.action.dataset.demoSlide=productVisible?'product':'original';
  if(productVisible)item.player?.pause();else if(active&&!document.hidden)item.player?.play();
  previous.disabled=index===0;next.disabled=index===total-1;
  count.textContent=`${index+1} / ${total}`;
  dots.forEach((dot,n)=>{dot.classList.toggle('is-current',n===index);dot.setAttribute('aria-pressed',String(n===index));});
  playback();
 }
 previous.addEventListener('click',()=>show(Math.max(0,index-1)),{signal});
 next.addEventListener('click',()=>show(Math.min(total-1,index+1)),{signal});
 document.addEventListener('visibilitychange',playback,{signal});
 show(0);
 return {enter(){active=true;activeVideo=0;show(0);},leave(){active=false;show(0);},destroy(){active=false;transition?.cancel();for(const video of videos){video.pause();video.removeAttribute('src');video.load();}panel.remove();}};
}
