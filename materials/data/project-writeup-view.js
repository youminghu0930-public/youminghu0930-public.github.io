import { installProjectDetailDraft } from './project-detail-draft.js';
import { installFocusedFilmBackground } from './focused-film-background.js';
import { createOrnament } from '../../landing.js';
import { installOrnamentScene } from './ornament-scene.js';
import { installPointerEffects } from '../../pointer-effects.js';
import { installDemoGallery } from './project-demo-gallery.js';
import { design } from '../../design-settings.js';
// Switch only the Works project region; preserve live previews and overview state.
export function installWriteupView({main,items,signal,arrangeProject,updateWriteup,setScrollPosition}){
 const cards=main.querySelector('.projects');if(!cards)return()=>{};
 const header=main.parentElement.querySelector(':scope > header');
 const navigationControls=[header?.querySelector('nav'),main.parentElement.querySelector(':scope > .navigation-toggle')].filter(Boolean);
 const nav=header?.querySelector('nav');
 const normalNavigation=nav?[...nav.childNodes]:[];
 const normalNavigationLabel=nav?.getAttribute('aria-label');
 let sectionLinks=[];
 function restoreNavigation(){
  if(!nav)return;
  nav.replaceChildren(...normalNavigation);nav.setAttribute('aria-label',normalNavigationLabel||'Navigation');sectionLinks=[];
 }
 function installSectionNavigation(item){
  if(!nav)return;
  const sections=[['Title',item.action.querySelector('.project-heading')],['Introduction',item.action.querySelector(':scope > .project-description')],['Demo',item.wrapper],[item.focusedDetails?'Approach':'Details',item.action.querySelector('.project-detail-draft')||item.action.querySelector('.project-copy')]];
  sectionLinks=sections.map(([label,section],index)=>{
   section.id=`${item.slug}-${label.toLowerCase()}`;
   const link=document.createElement('a');link.href=`#${section.id}`;link.setAttribute('aria-label',label);link.dataset.number=String(index+1).padStart(2,'0');link.style.setProperty('--menu-index',index);
   const word=document.createElement('span');word.className='menu-word';word.setAttribute('aria-hidden','true');
   Array.from(label).forEach((character,i)=>{const letter=document.createElement('span');letter.className='menu-letter';letter.textContent=character;letter.style.setProperty('--letter-index',i);word.append(letter);});link.append(word);
   link.addEventListener('click',event=>{
    event.preventDefault();event.stopPropagation();
    if(matchMedia(`(max-width: ${design.mobileBreakpoint})`).matches&&header.dataset.expanded==='true')navigationControls.find(control=>control!==nav)?.click();
    // This target has custom centering; do not also run Lenis anchor scrolling.
    requestAnimationFrame(()=>{
     if(!selected)return;
     const rect=section.getBoundingClientRect();
     const top=Math.max(0,scrollY+rect.top+(index<3?(rect.height-innerHeight)/2:(section.matches('.project-detail-draft')?0:-96))-(index===0?32:0));
     main.dispatchEvent(new CustomEvent('project-section-navigate',{detail:{top}}));
    });
   },{signal});
   return {link,section};
  });
  nav.replaceChildren(...sectionLinks.map(entry=>entry.link));nav.setAttribute('aria-label','Project sections');
  const mobile=matchMedia(`(max-width: ${design.mobileBreakpoint})`).matches;
  nav.inert=mobile&&header.dataset.expanded!=='true';
  for(const control of navigationControls)if(control!==nav)control.inert=false;
 }

 let stopFocusedBackground=null,focusedOrnaments=null,focusedFilm=null;
 const baseTitle=document.title;
 let pendingURL=false;
 let selected=null,snapshot=null,busy=false,disposed=false,animation=null,backAnimation=null,navAnimation=null,filmAnimation=null;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let scrollFrame=0;
 function drawSectionMotion(){
  scrollFrame=0;if(!selected||disposed)return;
  const height=window.visualViewport?.height||innerHeight;
  const mobileApproach=matchMedia(`(max-width: ${design.mobileBreakpoint})`).matches;
  let activeSection=sectionLinks[0];
  for(const entry of sectionLinks)if(entry.section.getBoundingClientRect().top<=height*.5)activeSection=entry;
  const sections=[
   [selected.action.querySelector('.project-heading'),'.project-title-text'],
   [selected.action.querySelector(':scope > .project-description'),'.project-overview-summary'],
   [selected.wrapper,'.project-demo-heading,.project-inline-preview,.project-demo-navigation'],
   ...[...selected.action.querySelectorAll('.project-approach-section')].map(section=>[section,'.project-approach-content'])
  ];
  const clamp=value=>Math.max(0,Math.min(1,value));
  const ease=value=>value*value*(3-2*value);
  const measurements=sections.filter(([section])=>section).map(([section,selector])=>{
   const nodes=[...section.querySelectorAll(selector)];
   const bounds=nodes.map(node=>{
    const rect=node.getBoundingClientRect();
    const offset=parseFloat(node.style.getPropertyValue('--focus-section-shift'))||0;
    return {top:rect.top-offset,bottom:rect.bottom-offset};
   });
   const top=Math.min(...bounds.map(rect=>rect.top));
   const bottom=Math.max(...bounds.map(rect=>rect.bottom));
   return {selector,nodes,top,bottom};
  });
  focusedFilm?.update();
  for(const entry of sectionLinks){if(entry===activeSection){if(entry.link.getAttribute('aria-current')!=='location')entry.link.setAttribute('aria-current','location');}else if(entry.link.hasAttribute('aria-current'))entry.link.removeAttribute('aria-current');}
  const setMotion=(node,key,value)=>{if(node.style.getPropertyValue(key)!==value)node.style.setProperty(key,value);};
  for(const {selector,nodes,top,bottom} of measurements){
   if(selector==='.project-overview-summary'){
    const distance=Math.abs((top+bottom)/2-height/2);
    const highlight=reduced.matches?1:ease(clamp((height*.22-distance)/(height*.14)));
    nodes.forEach(node=>setMotion(node,'--focus-introduction-white',`${highlight*100}%`));
   }
   const entering=ease(clamp((height*.95-top)/(height*.35)));
   // The mobile sticky heading owns the outgoing fade; avoid a competing block fade.
   const leaving=selector==='.project-approach-content'&&mobileApproach?1:ease(clamp(bottom/(height*.5)));
   const opacity=reduced.matches?1:entering*leaving;
   const shift=reduced.matches?0:(1-entering)*24-(1-leaving)*24;
   for(const node of nodes){
    setMotion(node,'--focus-section-opacity',String(opacity));
    setMotion(node,'--focus-section-shift',`${shift}px`);
   }
  }
 }
 const scheduleSectionMotion=()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(drawSectionMotion);};
 window.addEventListener('scroll',scheduleSectionMotion,{passive:true,signal});
 window.addEventListener('resize',scheduleSectionMotion,{passive:true,signal});
 main.addEventListener('project-content-change',scheduleSectionMotion,{signal});
 reduced.addEventListener('change',scheduleSectionMotion,{signal});

 const scrollTo=top=>setScrollPosition?setScrollPosition(Math.max(0,top)):window.scrollTo({top:Math.max(0,top),behavior:'instant'});
 async function fade(out){
  if(reduced.matches)return;
  animation?.cancel();navAnimation?.cancel();
  const navSurface=matchMedia(`(max-width: ${design.mobileBreakpoint})`).matches?navigationControls.find(control=>control!==nav):nav;
  if(navSurface)navAnimation=navSurface.animate(out?[{opacity:1},{opacity:0}]:[{opacity:0},{opacity:1}],{duration:out?220:440,easing:'ease-in-out',fill:'both'});
  const mobile=matchMedia(`(max-width: ${design.mobileBreakpoint})`).matches;
  // Translating the complete mobile document changes sticky and scroll-timeline
  // geometry while the overview is being restored. Crossfade a stable surface.
  if(mobile&&out){
   const film=main.parentElement.querySelector(':scope > .focused-film-background');
   if(film){filmAnimation?.cancel();filmAnimation=film.animate([{opacity:getComputedStyle(film).opacity},{opacity:0}],{duration:300,easing:'cubic-bezier(.4,0,1,1)',fill:'both'});}
  }
  const frames=mobile?(out?[{opacity:1},{opacity:0}]:[{opacity:0},{opacity:1}]):(out?[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(32px)'}]:[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}]);
  animation=main.animate(frames,{duration:out?300:440,easing:out?'cubic-bezier(.4,0,1,1)':'cubic-bezier(.2,.7,.25,1)',fill:'both'});
  await animation.finished.catch(()=>{});
 }
 function restore(){
  if(!selected)return;
  const item=selected;selected=null;focusedFilm?.destroy();focusedFilm=null;main.classList.remove('has-focused-film');focusedOrnaments?.destroy();focusedOrnaments=null;stopFocusedBackground?.();stopFocusedBackground=null;document.title=baseTitle;item.detailDraft?.leave();item.demoGallery.leave();
  item.action.querySelector('.project-title-text').textContent=item.name;
  if(item.overviewIntroductionNodes)item.action.querySelector('.project-overview-summary').replaceChildren(...item.overviewIntroductionNodes);
  item.readArticle.setAttribute('aria-expanded','false');
  item.related.querySelector('h3').textContent='Technology';
  restoreNavigation();
  main.classList.remove('is-project-focused');
  for(const [control,inert] of snapshot.controls)control.inert=inert;
  cards.classList.remove('is-writeup-view');item.action.classList.remove('is-writeup-selected');item.back.hidden=true;item.action.append(item.back);
  for(const [article,hidden] of snapshot.hidden)article.hidden=hidden;
  item.tools.prepend(item.wrapper.querySelector('.project-footage-credit'));
  const copy=item.action.querySelector('.project-copy');
  copy.prepend(item.action.querySelector('.project-description'));
  item.writeupExpanded=snapshot.expanded;arrangeProject(item);updateWriteup(item);
 }
 async function switchView(item,{updateURL=true}={}){
  if(busy||disposed)return;
  const activeElement=document.activeElement;
  const transferFocus=activeElement?.matches(':focus-visible')&&(activeElement===item?.readArticle||activeElement===selected?.back);
  if(matchMedia(`(max-width: ${design.mobileBreakpoint})`).matches&&header?.dataset.expanded==='true')navigationControls.find(control=>control!==nav)?.click();
  busy=true;cards.inert=true;main.classList.add('is-project-switching');header?.classList.add('is-project-nav-switching');
  const returning=!item,origin=selected;
  if(item)snapshot={scroll:scrollY,expanded:item.writeupExpanded,hidden:items.map(entry=>[entry.action.closest('.project'),entry.action.closest('.project').hidden]),controls:navigationControls.map(control=>[control,control.inert])};
  if(returning&&origin&&!reduced.matches)backAnimation=origin.back.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -6px'}],{duration:220,easing:'ease',fill:'both'});
  await fade(true);if(disposed)return;
  if(item){
   selected=item;item.readArticle.setAttribute('aria-expanded','true');cards.classList.add('is-writeup-view');main.classList.add('is-project-focused');
   for(const entry of items)entry.action.closest('.project').hidden=entry!==item;
   item.action.classList.add('is-writeup-selected');item.action.classList.remove('has-native-scroll-highlight','is-center-highlighted');
   item.related.querySelector('h3').textContent='Related subprojects';
   const heading=item.action.querySelector('.project-heading'),copy=item.action.querySelector('.project-copy');
   // Restore the focused-page destinations.
   if(matchMedia(`(max-width: ${design.mobileBreakpoint})`).matches)copy.insertBefore(item.productActions,item.related);else item.related.append(item.productActions);
   if(item.focusedIntroduction){
    const introduction=copy.querySelector('.project-overview-summary');
    item.overviewIntroductionNodes??=[...introduction.childNodes];
    const paragraph=document.createElement('p');
    item.focusedIntroduction.split('\n').forEach((line,index)=>{if(index)paragraph.append(document.createElement('br'));paragraph.append(document.createTextNode(line));});
    introduction.replaceChildren(paragraph);
   }
   const titleLink=heading.querySelector('.project-title-text');
   titleLink.textContent=item.focusedTitle;
   titleLink.removeAttribute('href');titleLink.removeAttribute('aria-label');
   item.editorial.hidden=true;item.back.hidden=false;
   if(header)header.append(item.back);else item.action.prepend(item.back);
   const demoNavigation=item.wrapper.querySelector('.project-demo-navigation');
   demoNavigation.insertBefore(item.tools.querySelector('.project-footage-credit'),demoNavigation.querySelector('.project-demo-count'));
   item.action.append(heading,copy.querySelector('.project-description'),item.wrapper,copy,item.writeup,item.editorialActions);
   let dots=heading.querySelector('.focused-hero-dots');
   if(!dots){dots=document.createElement('canvas');dots.className='hero-dots focused-hero-dots';dots.setAttribute('aria-hidden','true');heading.prepend(dots);}
   stopFocusedBackground?.();stopFocusedBackground=null;
   focusedFilm?.destroy();focusedFilm=null;
   if(item.slug==='golf-swing-tracking'){
    main.classList.add('has-focused-film');focusedFilm=installFocusedFilmBackground(main,item);
   }else stopFocusedBackground=installPointerEffects(heading,{backgroundOnly:true,binary:false});
   document.title=`${item.focusedTitle} | ${baseTitle}`;
   item.detailDraft?.enter();
   installSectionNavigation(item);
   item.demoGallery.enter();
   item.writeupExpanded=true;updateWriteup(item);
   scrollTo(0);
  }else{
   restore();backAnimation?.cancel();backAnimation=null;scrollTo(snapshot.scroll);
  }
  if(updateURL){
   const pathname=item?`/work/${item.slug}/`:'/work/';
   if(location.pathname!==pathname)history.pushState({scroll:{x:0,y:0}},'',pathname);
  }
  // The outgoing state stays fully transparent until the new layout is measured.
  main.dispatchEvent(new Event('project-content-change'));
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));if(disposed)return;
  if(returning){
   // Row observers and mobile view timelines must see their final layout first.
   scrollTo(snapshot.scroll);
   await new Promise(resolve=>requestAnimationFrame(resolve));if(disposed)return;
  }
  if(item){
   const heading=item.action.querySelector('.project-heading');
   focusedOrnaments?.destroy();focusedOrnaments=installOrnamentScene({hero:heading,createOrnament,kinds:['star','bolt'],design,textAnchor:true});
  }
  filmAnimation?.cancel();filmAnimation=null;
  await fade(false);if(disposed)return;
  animation?.cancel();focusedOrnaments?.resetScrollBaseline();
  animation?.cancel();animation=null;navAnimation?.cancel();navAnimation=null;header?.classList.remove('is-project-nav-switching');main.classList.remove('is-project-switching');cards.inert=false;busy=false;
  if(transferFocus){if(returning)origin?.readArticle.focus({preventScroll:true});else item.back.focus({preventScroll:true});}
  if(pendingURL){pendingURL=false;void syncURL();}
 }
 for(const item of items){
  item.detailDraft=installProjectDetailDraft(item);
  const demoNavigation=document.createElement('div');demoNavigation.className='project-demo-navigation';
  demoNavigation.setAttribute('role','group');demoNavigation.setAttribute('aria-label','Demo slides');
  const arrow=(label,text)=>{const button=document.createElement('button');button.type='button';button.className='project-demo-arrow';button.setAttribute('aria-label',label);button.textContent=text;button.disabled=true;return button;};
  const indicators=document.createElement('div');indicators.className='project-demo-indicators';
  const dot=document.createElement('span');dot.className='project-demo-dot is-current';dot.setAttribute('aria-label','Slide 1 of 1');indicators.append(dot);
  const count=document.createElement('span');count.className='project-demo-count';count.textContent='1 / 1';
  demoNavigation.append(arrow('Previous demo','←'),indicators,count,arrow('Next demo','→'));
  item.wrapper.append(demoNavigation);
  item.demoGallery=installDemoGallery(item,demoNavigation,{signal});
  const back=document.createElement('button');back.type='button';back.className='project-writeup-back';back.textContent='← All work';back.hidden=true;item.back=back;item.action.append(back);
  item.readArticle.addEventListener('click',()=>switchView(item),{signal});
  back.addEventListener('click',()=>switchView(null),{signal});
 }
 async function syncURL(){
  const parts=location.pathname.split('/').filter(Boolean);
  if(parts[0]!=='work')return;
  if(busy){pendingURL=true;return;}
  const desired=items.find(item=>item.slug===parts[1])||null;
  if(desired===selected)return;
  if(selected&&desired)await switchView(null,{updateURL:false});
  await switchView(desired,{updateURL:false});
 }
 window.addEventListener('popstate',syncURL,{signal});
 if(location.pathname.split('/').filter(Boolean)[1])queueMicrotask(()=>void syncURL());
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&selected){event.preventDefault();switchView(null);}},{capture:true,signal});
 main.addEventListener('click',event=>{
  if(!event.target.closest('.project-filter-button'))return;
  if(busy){event.preventDefault();event.stopImmediatePropagation();return;}
  if(!selected)return;
  restore();main.dispatchEvent(new Event('project-content-change'));
 },{capture:true,signal});
 return()=>{disposed=true;filmAnimation?.cancel();focusedFilm?.destroy();focusedOrnaments?.destroy();navAnimation?.cancel();header?.classList.remove('is-project-nav-switching');restoreNavigation();stopFocusedBackground?.();cancelAnimationFrame(scrollFrame);animation?.cancel();backAnimation?.cancel();cards.inert=false;main.classList.remove('is-project-focused','is-project-switching');for(const [control,inert] of snapshot?.controls||[])control.inert=inert;for(const item of items){item.detailDraft?.destroy();item.demoGallery.destroy();item.back.remove();}};
}
