import { createSpecialtySlides } from './project-specialty-slides.js';
import { design } from '../../design-settings.js';
// Product media is requested only after entering the focused project view.
export function installDemoGallery(item,navigation,{signal}){
 const product=item.action.closest('.project').id==='golf-2d';
 const total=product?7:1;
 const productSlide=0;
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
 const heading=document.createElement('h3');heading.className='project-demo-heading';
 const titles=(product?['Xview — AI in Practice','AI Tracking Results',...Array(5).fill('Our Tracking Specialties')]:['3D swing reconstruction']).map(text=>{
  const span=document.createElement('span');span.textContent=text;heading.append(span);return span;
 });
 item.wrapper.insertBefore(heading,item.inline);
 const measure=document.createElement('canvas').getContext('2d');
 function fitHeading(){
  const width=heading.clientWidth;if(!width||!measure)return;
  const style=getComputedStyle(heading),preferred=Math.max(40,Math.min(76,innerWidth*.05));
  measure.font=`${style.fontWeight} ${preferred}px ${style.fontFamily}`;
  const natural=Math.max(...titles.map(title=>measure.measureText(title.textContent).width));
  heading.style.setProperty('--demo-heading-size',`${Math.min(preferred,preferred*(width-4)/Math.max(1,natural))}px`);
 }
 const headingObserver=new ResizeObserver(fitHeading);headingObserver.observe(item.wrapper);
 document.fonts?.addEventListener('loadingdone',fitHeading,{signal});

 const specialties=product?createSpecialtySlides(item.media,{signal}):null;
 const explanation=document.createElement('p');explanation.className='project-demo-explanation';explanation.setAttribute('aria-live','polite');item.media.append(explanation);
 const specialtySource=document.createElement('a');specialtySource.textContent='Footage source';specialtySource.target='_blank';specialtySource.rel='noopener noreferrer';
 const overlayAnimations=new Map();
 let subtitleAnimation=null,subtitleRevision=0;
 function setSubtitle(text){
  const revision=++subtitleRevision;
  const opacity=Number(getComputedStyle(explanation).opacity);
  const previous=explanation.textContent;
  subtitleAnimation?.cancel();
  const commit=()=>{
   if(revision!==subtitleRevision)return;
   explanation.textContent=text;explanation.classList.toggle('is-visible',Boolean(text));
   if(text&&!reduced.matches)subtitleAnimation=explanation.animate([
    {opacity:0,transform:'translateY(6px)'},
    {opacity:1,transform:'translateY(0)'}
   ],{duration:520,delay:previous?0:60,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});
  };
  if(previous&&previous!==text&&active&&!reduced.matches){
   const fade=explanation.animate([{opacity,transform:'translateY(0)'},{opacity:0,transform:'translateY(-3px)'}],{duration:160,easing:'ease-out',fill:'both'});
   subtitleAnimation=fade;
   fade.finished.then(()=>{if(revision===subtitleRevision){fade.cancel();commit();}}).catch(()=>{});
  }else commit();
 }

 function setOverlay(element,visible){
  if(!element)return;
  overlayAnimations.get(element)?.cancel();
  if(visible){
   const wasHidden=element.hidden;element.hidden=false;
   if(wasHidden&&!reduced.matches)overlayAnimations.set(element,element.animate([{opacity:0},{opacity:1}],{duration:360,easing:'ease-in-out'}));
  }else if(!element.hidden){
   if(active&&!reduced.matches){const fade=element.animate([{opacity:1},{opacity:0}],{duration:360,easing:'ease-in-out'});overlayAnimations.set(element,fade);fade.finished.then(()=>{if(overlayAnimations.get(element)===fade){element.hidden=true;overlayAnimations.delete(element);}}).catch(()=>{});}else element.hidden=true;
  }
 }
 const slotLabels=['Product overview','Swing analysis demo','Coaching in practice'];

 const mobile=matchMedia(`(max-width: ${design.mobileBreakpoint})`);
 let activeVideo=0;
 if(product){
  for(const name of ['first','second','third']){
   const video=document.createElement('video');video.muted=true;video.loop=false;video.playsInline=true;video.preload='none';video.poster=`/materials/data/project-previews/product-demo/${name}.jpg`;video.dataset.src=`/materials/data/project-previews/product-demo/${name}.mp4`;video.setAttribute('aria-label',`${name} product demonstration`);
   const pane=document.createElement('div');pane.className='project-product-video-pane';pane.setAttribute('data-cursor-target','');pane.setAttribute('aria-label',`${name} product demonstration`);
   const videoIndex=videos.length;
   const caption=document.createElement('span');caption.className='project-product-video-caption';caption.textContent=slotLabels[videoIndex];pane.setAttribute('aria-label',slotLabels[videoIndex]);
   pane.append(video,caption);panel.append(pane);videos.push(video);panes.push(pane);
   let press=null;
   pane.addEventListener('pointerdown',event=>{if(mobile.matches||event.button!==0)return;press={id:event.pointerId,x:event.clientX,y:event.clientY,dragged:false};},{signal});
   pane.addEventListener('pointermove',event=>{if(press&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>5)press.dragged=true;},{signal});
   pane.addEventListener('pointerup',event=>{if(press&&press.id===event.pointerId&&!press.dragged)selectVideo(videoIndex);press=null;},{signal});
   pane.addEventListener('pointercancel',()=>{press=null;},{signal});
   video.addEventListener('ended',()=>{if(active&&index===productSlide&&activeVideo===videoIndex)selectVideo((videoIndex+1)%videos.length);},{signal});
  }
  item.media.append(panel);
 }
 let active=false,index=0;
 item.demoInView=false;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 indicators.replaceChildren();
 const dots=Array.from({length:total},(_,i)=>{
  const dot=document.createElement('button');dot.type='button';dot.className='project-demo-dot';dot.setAttribute('aria-label',`Show demo ${i+1} of ${total}`);dot.addEventListener('click',()=>show(i),{signal});indicators.append(dot);return dot;
 });
 function selectVideo(i){activeVideo=i;playback();}
 function playback(){
  if(active){if(item.demoInView&&!document.hidden&&item.action.dataset.demoSlide==='original')item.player?.play();else item.player?.pause();}
  videos.forEach((video,i)=>{
   panes[i].classList.toggle('is-active',i===activeVideo);
   panes[i].querySelector('.project-product-video-caption').setAttribute('aria-hidden',String(i===activeVideo));
   panes[i].dataset.playing=String(active&&item.demoInView&&index===productSlide&&!document.hidden&&i===activeVideo);
   if(active&&item.demoInView&&index===productSlide&&!document.hidden&&i===activeVideo){
    if(!video.src){video.src=video.dataset.src;video.load();}
    if(video.ended)video.currentTime=0;
    video.play().catch(()=>{});
   }else video.pause();
  });
 }
 function show(i){
  index=i;const productVisible=active&&product&&index===productSlide;
  const snapshotVisible=active&&product&&index>=2;
  if(!snapshotVisible)setSubtitle('');
  if(snapshotVisible){
   specialtySource.removeAttribute('href');
   specialties.show(index-2,entry=>{
    setOverlay(panel,false);setOverlay(specialties.panel,true);
    setSubtitle(entry.explanation);specialtySource.href=entry.creditUrl;
   });
  }else specialties?.hide();
  if(heading.querySelector('.is-current')?.textContent!==titles[i]?.textContent)titles.forEach((title,n)=>{title.classList.toggle('is-current',n===i);title.setAttribute('aria-hidden',String(n!==i));});
  item.media.toggleAttribute('data-lenis-prevent',!mobile.matches&&!productVisible&&!snapshotVisible);
  if(product&&credit){
   credit.classList.remove('is-open');
   const toggle=originalCredit.find(node=>node.matches?.('.project-credit-toggle'));
   toggle?.setAttribute('aria-expanded','false');
   const options=originalCredit.find(node=>node.matches?.('.project-credit-options'));if(options)options.inert=true;
   credit.replaceChildren(...(productVisible?[productSource]:snapshotVisible?[specialtySource]:originalCredit));
  }

  item.inline.hidden=false;
  if(!snapshotVisible){setOverlay(panel,productVisible);setOverlay(specialties?.panel,false);}
  item.action.dataset.demoSlide=productVisible?'product':snapshotVisible?'snapshot':'original';
  if(productVisible||snapshotVisible)item.player?.pause();else if(active&&item.demoInView&&!document.hidden)item.player?.play();
  previous.disabled=total<2;next.disabled=total<2;
  count.textContent=`${index+1} / ${total}`;
  dots.forEach((dot,n)=>{dot.classList.toggle('is-current',n===index);dot.setAttribute('aria-pressed',String(n===index));});
  playback();
 }
 previous.addEventListener('click',()=>show((index-1+total)%total),{signal});
 next.addEventListener('click',()=>show((index+1)%total),{signal});
 const mediaObserver=new IntersectionObserver(entries=>{item.demoInView=entries[0].isIntersecting;playback();});mediaObserver.observe(item.media);
 document.addEventListener('visibilitychange',playback,{signal});
 show(0);
 return {enter(){active=true;item.demoInView=false;activeVideo=0;show(0);fitHeading();},leave(){active=false;show(0);item.action.dataset.demoSlide='original';},destroy(){active=false;mediaObserver.disconnect();subtitleRevision++;subtitleAnimation?.cancel();headingObserver.disconnect();for(const animation of overlayAnimations.values())animation.cancel();specialties?.destroy();explanation.remove();for(const video of videos){video.pause();video.removeAttribute('src');video.load();}panel.remove();heading.remove();}};
}
