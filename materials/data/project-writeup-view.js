import { design } from '../../design-settings.js';
// Switch only the Works project region; preserve live previews and overview state.
export function installWriteupView({main,items,signal,arrangeProject,updateWriteup,setScrollPosition}){
 const cards=main.querySelector('.projects');if(!cards)return()=>{};
 let selected=null,snapshot=null,busy=false,disposed=false,animation=null;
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
  const item=selected;selected=null;
  item.readArticle.setAttribute('aria-expanded','false');
  item.related.querySelector('h3').textContent='Technology';
  main.classList.remove('is-project-focused');
  cards.classList.remove('is-writeup-view');item.action.classList.remove('is-writeup-selected');item.back.hidden=true;
  for(const [article,hidden] of snapshot.hidden)article.hidden=hidden;
  item.writeupExpanded=snapshot.expanded;arrangeProject(item);updateWriteup(item);
 }
 async function switchView(item){
  if(busy||disposed)return;busy=true;cards.inert=true;
  const returning=!item,origin=selected;
  if(item)snapshot={scroll:scrollY,expanded:item.writeupExpanded,hidden:items.map(entry=>[entry.action.closest('.project'),entry.action.closest('.project').hidden])};
  await fade(true);if(disposed)return;
  if(item){
   selected=item;item.readArticle.setAttribute('aria-expanded','true');cards.classList.add('is-writeup-view');main.classList.add('is-project-focused');
   for(const entry of items)entry.action.closest('.project').hidden=entry!==item;
   item.action.classList.add('is-writeup-selected');item.action.classList.remove('has-native-scroll-highlight','is-center-highlighted');
   item.related.querySelector('h3').textContent='Related subprojects';
   const heading=item.action.querySelector('.project-heading'),copy=item.action.querySelector('.project-copy');
   // Restore the original focused-page destinations and title link.
   if(matchMedia(`(max-width: ${design.mobileBreakpoint})`).matches)copy.insertBefore(item.productActions,item.related);else item.related.append(item.productActions);
   const titleLink=heading.querySelector('.project-title-text');titleLink.href=item.open.href;
   titleLink.setAttribute('aria-label',`${item.name} — view project (opens in a new tab)`);
   item.editorial.hidden=true;item.back.hidden=false;
   item.action.append(item.back,heading,item.wrapper,copy,item.writeup,item.editorialActions);
   item.writeupExpanded=true;updateWriteup(item);
   scrollTo(0);
  }else{
   restore();scrollTo(snapshot.scroll);
  }
  // The outgoing state stays fully transparent until the new layout is measured.
  main.dispatchEvent(new Event('project-content-change'));
  await new Promise(resolve=>requestAnimationFrame(resolve));if(disposed)return;
  await fade(false);if(disposed)return;
  animation?.cancel();animation=null;cards.inert=false;busy=false;
  if(returning)origin?.readArticle.focus({preventScroll:true});else item.back.focus({preventScroll:true});
 }
 for(const item of items){
  const back=document.createElement('button');back.type='button';back.className='project-writeup-back';back.textContent='← Back to projects';back.hidden=true;item.back=back;item.action.append(back);
  item.readArticle.addEventListener('click',()=>switchView(item),{signal});
  back.addEventListener('click',()=>switchView(null),{signal});
 }
 main.addEventListener('keydown',event=>{if(event.key==='Escape'&&selected){event.preventDefault();switchView(null);}},{capture:true,signal});
 main.addEventListener('click',event=>{
  if(!event.target.closest('.project-filter-button'))return;
  if(busy){event.preventDefault();event.stopImmediatePropagation();return;}
  if(!selected)return;
  restore();main.dispatchEvent(new Event('project-content-change'));
 },{capture:true,signal});
 return()=>{disposed=true;animation?.cancel();cards.inert=false;main.classList.remove('is-project-focused');};
}
