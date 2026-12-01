// Three scrolling approach sections, with the previous details retained below.
export function installProjectDetailDraft(item){
 const content=item.focusedDetails;if(!content)return null;
 const make=(tag,text,className)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(className)node.className=className;return node;};
 const draft=make('div',null,'project-detail-draft');draft.setAttribute('role','region');
 const heading=make('h3',content.title);heading.id=`${item.slug}-approach-heading`;draft.setAttribute('aria-labelledby',heading.id);
 const flow=make('div',null,'project-approach-flow');
 for(const [index,section] of content.subsections.entries()){
  const row=make('div',null,'project-approach-section');
  const body=make('div',null,'project-approach-content');
  const number=make('span',String(index+1).padStart(2,'0'),'project-approach-number');number.setAttribute('aria-hidden','true');
  body.append(number,make('h4',section.title),make('p',section.text));
  if(section.cards){
   const grid=make('div',null,'project-approach-cards');
   for(const [cardIndex,card] of section.cards.entries()){
    const link=make('a',null,'project-approach-card');link.href=card.url;link.target='_blank';link.rel='noopener noreferrer';
    const image=make('img');image.src=card.image;image.alt='';image.loading='lazy';image.decoding='async';
    const text=make('div',null,'project-approach-card-copy');
    const arrow=make('span','↗','project-approach-card-arrow');arrow.setAttribute('aria-hidden','true');
    const serial=make('span',String(cardIndex+1).padStart(2,'0'),'project-approach-card-number');serial.setAttribute('aria-hidden','true');
    const title=make('h5',card.title);
    text.append(make('span',card.target,'project-approach-card-target'),title,make('p',card.text));
    link.append(image,serial,arrow,text);grid.append(link);
   }
   body.append(grid);
  }
  row.append(body);flow.append(row);
 }
 draft.append(heading,flow);
 const backup=make('details',null,'project-detail-backup');backup.append(make('summary','Previous details — preserved for comparison'));
 let copy=null;
 return {enter(){copy=item.action.querySelector('.project-copy');backup.open=false;backup.append(copy,item.writeup);item.action.append(draft,backup);},leave(){if(copy&&backup.isConnected)item.action.append(copy,item.writeup);draft.remove();backup.remove();},destroy(){this.leave();}};
}
