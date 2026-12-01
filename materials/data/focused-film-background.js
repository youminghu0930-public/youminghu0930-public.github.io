import {createBannerPreview} from './banner-preview.js';
// One fixed player spans the title and introduction; foreground sections scroll normally.
export function installFocusedFilmBackground(main,item){
 const view=item.config?.views?.[2];if(!view)return null;
 const root=document.createElement('div');root.className='focused-film-background';root.setAttribute('aria-hidden','true');root.style.setProperty('--film-poster',`url("${view.poster}")`);
 const stage=document.createElement('div');stage.className='focused-film-stage';
 const placeholder=document.createElement('canvas');stage.append(placeholder);root.append(stage);main.parentElement.prepend(root);
 const player=createBannerPreview(placeholder,{...view,poseScale:3,jointScale:1.45,video:view.video.replace('-preview.mp4','.mp4')});player.prepare?.();
 const controller=new AbortController(),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let playing=false,visible=true;
 const clamp=value=>Math.max(0,Math.min(1,value));
 const ease=value=>value*value*(3-2*value);
 function playback(){const wanted=visible&&!document.hidden;if(wanted===playing)return;playing=wanted;if(wanted)player.play();else player.pause();}
 function update(){
  root.style.setProperty('--film-content-width',`${main.getBoundingClientRect().width}px`);
  const intro=item.action.querySelector(':scope > .project-description');if(!intro)return;
  const height=window.visualViewport?.height||innerHeight,rect=intro.getBoundingClientRect();
  const opacity=ease(clamp(rect.bottom/(height*.65)));
  root.style.setProperty('--film-opacity',String(opacity));root.style.setProperty('--film-dim','.8');
  visible=opacity>.005;playback();
 }
 const sizeObserver=new ResizeObserver(update);sizeObserver.observe(main);
 document.addEventListener('visibilitychange',playback,{signal:controller.signal});
 update();
 const entrance=reduced.matches?null:root.animate([{opacity:0},{opacity:1}],{duration:600,easing:'ease-out'});
 return {update,destroy(){sizeObserver.disconnect();controller.abort();entrance?.cancel();player.destroy();root.remove();}};
}
