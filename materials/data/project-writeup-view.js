import { installDemoGallery } from './project-demo-gallery.js';
import { design } from '../../design-settings.js';
// Switch only the Works project region; preserve live previews and overview state.
export function installWriteupView({main,items,signal,arrangeProject,updateWriteup,setScrollPosition}){
 const cards=main.querySelector('.projects');if(!cards)return()=>{};
 const header=main.parentElement.querySelector(':scope > header');
 const navigationControls=[header?.querySelector('nav'),main.parentElement.querySelector(':scope > .navigation-toggle')].filter(Boolean);
 let selected=null,snapshot=null,busy=false,disposed=false,animation=null,backAnimation=null;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const scrollTo=top=>setScrollPosition?setScrollPosition(Math.max(0,top)):window.scrollTo({top:Math.max(0,top),behavior:'instant'});
 async function fade(out){
  if(reduced.matches)return;
  animation?.cancel();
  animation=cards.animate(out?[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(32px)'}]:[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],{duration:out?300:440,easing:out?'cubic-bezier(.4,0,1,1)':'cubic-bezier(.2,.7,.25,1)',fill:'both'});
  await animation.finished.catch(()=>{});
 }
 function restore(){
  if(!selected)return;
  const item=selected;selected=null;item.demoGallery.leave();
  item.readArticle.setAttribute('aria-expanded','false');
  item.related.querySelector('h3').textContent='Technology';
  main.classList.remove('is-project-focused');
  for(const [control,inert] of snapshot.controls)control.inert=inert;
  cards.classList.remove('is-writeup-view');item.action.classList.remove('is-writeup-selected');item.back.hidden=true;item.action.append(item.back);
  for(const [article,hidden] of snapshot.hidden)article.hidden=hidden;
  item.tools.prepend(item.wrapper.querySelector('.project-footage-credit'));
  const copy=item.action.querySelector('.project-copy');
  copy.prepend(item.action.querySelector('.project-description'));
  item.writeupExpanded=snapshot.expanded;arrangeProject(item);updateWriteup(item);
 }
 async function switchView(item){
  if(busy||disposed)return;busy=true;cards.inert=true;
  const returning=!item,origin=selected;
  if(item)snapshot={scroll:scrollY,expanded:item.writeupExpanded,hidden:items.map(entry=>[entry.action.closest('.project'),entry.action.closest('.project').hidden]),controls:navigationControls.map(control=>[control,control.inert])};
  if(returning&&origin&&!reduced.matches)backAnimation=origin.back.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -6px'}],{duration:220,easing:'ease',fill:'both'});
  await fade(true);if(disposed)return;
  if(item){
   selected=item;item.readArticle.setAttribute('aria-expanded','true');cards.classList.add('is-writeup-view');main.classList.add('is-project-focused');
   for(const control of navigationControls)control.inert=true;
   for(const entry of items)entry.action.closest('.project').hidden=entry!==item;
   item.action.classList.add('is-writeup-selected');item.action.classList.remove('has-native-scroll-highlight','is-center-highlighted');
   item.related.querySelector('h3').textContent='Related subprojects';
   const heading=item.action.querySelector('.project-heading'),copy=item.action.querySelector('.project-copy');
   // Restore the focused-page destinations.
   if(matchMedia(`(max-width: ${design.mobileBreakpoint})`).matches)copy.insertBefore(item.productActions,item.related);else item.related.append(item.productActions);
   const titleLink=heading.querySelector('.project-title-text');
   titleLink.removeAttribute('href');titleLink.removeAttribute('aria-label');
   item.editorial.hidden=true;item.back.hidden=false;
   if(header)header.append(item.back);else item.action.prepend(item.back);
   const demoNavigation=item.wrapper.querySelector('.project-demo-navigation');
   demoNavigation.insertBefore(item.tools.querySelector('.project-footage-credit'),demoNavigation.querySelector('.project-demo-count'));
   item.action.append(heading,copy.querySelector('.project-description'),item.wrapper,copy,item.writeup,item.editorialActions);
   item.demoGallery.enter();
   item.writeupExpanded=true;updateWriteup(item);
   scrollTo(0);
  }else{
   restore();backAnimation?.cancel();backAnimation=null;scrollTo(snapshot.scroll);
  }
  // The outgoing state stays fully transparent until the new layout is measured.
  main.dispatchEvent(new Event('project-content-change'));
  await new Promise(resolve=>requestAnimationFrame(resolve));if(disposed)return;
  await fade(false);if(disposed)return;
  animation?.cancel();animation=null;cards.inert=false;busy=false;
  if(returning)origin?.readArticle.focus({preventScroll:true});else item.back.focus({preventScroll:true});
 }
 for(const item of items){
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
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&selected){event.preventDefault();switchView(null);}},{capture:true,signal});
 main.addEventListener('click',event=>{
  if(!event.target.closest('.project-filter-button'))return;
  if(busy){event.preventDefault();event.stopImmediatePropagation();return;}
  if(!selected)return;
  restore();main.dispatchEvent(new Event('project-content-change'));
 },{capture:true,signal});
 return()=>{disposed=true;animation?.cancel();backAnimation?.cancel();cards.inert=false;main.classList.remove('is-project-focused');for(const [control,inert] of snapshot?.controls||[])control.inert=inert;for(const item of items){item.demoGallery.destroy();item.back.remove();}};
}
