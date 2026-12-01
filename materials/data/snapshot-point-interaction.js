// Inspect projected SVG points without intercepting scrolling or capturing input.
export function installSnapshotPointInteraction(root,geometry,{signal}){
 const points=[...geometry.querySelectorAll('circle[data-point-label]')].map(node=>({node,x:Number(node.getAttribute('cx')),y:Number(node.getAttribute('cy')),radius:Number(node.getAttribute('r')),label:node.dataset.pointLabel}));
 const marker=document.createElement('span');marker.className='snapshot-point-highlight';marker.setAttribute('aria-hidden','true');
 const label=document.createElement('span');label.className='snapshot-point-label';label.setAttribute('role','tooltip');root.append(marker,label);
 let frame=0,pointer=null,current=null;
 function reset(){cancelAnimationFrame(frame);frame=0;pointer=null;current=null;root.removeAttribute('data-point-active');marker.classList.remove('is-visible');label.classList.remove('is-visible');}
 function draw(){
  frame=0;if(!pointer)return;
  const matrix=geometry.getScreenCTM();if(!matrix)return;
  const viewport=geometry.ownerSVGElement.getBoundingClientRect();
  let nearest=null,distance=14;
  for(const point of points){const p=new DOMPoint(point.x,point.y).matrixTransform(matrix);if(p.x<viewport.left||p.x>viewport.right||p.y<viewport.top||p.y>viewport.bottom)continue;const d=Math.hypot(pointer.x-p.x,pointer.y-p.y);if(d<distance){nearest={...point,screen:p};distance=d;}}
  if(!nearest){current=null;root.removeAttribute('data-point-active');marker.classList.remove('is-visible');label.classList.remove('is-visible');return;}
  const bounds=root.getBoundingClientRect(),x=nearest.screen.x-bounds.left,y=nearest.screen.y-bounds.top;
  marker.style.left=`${x}px`;marker.style.top=`${y}px`;
  const radius=Math.max(5,Math.min(10,nearest.radius*Math.hypot(matrix.a,matrix.b)*1.7));marker.style.width=marker.style.height=`${radius*2}px`;
  if(current!==nearest.node){label.textContent=nearest.label;current=nearest.node;}
  root.dataset.pointActive=nearest.label;marker.classList.add('is-visible');label.classList.add('is-visible');
  const labelWidth=label.offsetWidth,labelHeight=label.offsetHeight;
  label.style.left=`${Math.max(8,Math.min(bounds.width-labelWidth-8,x-labelWidth/2))}px`;
  label.style.top=`${y>labelHeight+18?y-labelHeight-14:Math.min(bounds.height-labelHeight-8,y+16)}px`;
 }
 root.addEventListener('pointermove',event=>{if(event.pointerType==='touch')return;pointer={x:event.clientX,y:event.clientY};if(!frame)frame=requestAnimationFrame(draw);},{passive:true,signal});
 root.addEventListener('pointerleave',reset,{passive:true,signal});
 root.addEventListener('pointercancel',reset,{passive:true,signal});
 window.addEventListener('scroll',reset,{passive:true,signal});
 window.addEventListener('resize',reset,{passive:true,signal});
 signal.addEventListener('abort',reset,{once:true});
 return reset;
}
