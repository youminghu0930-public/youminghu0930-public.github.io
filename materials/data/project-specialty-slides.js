import {installSnapshotPointInteraction} from './snapshot-point-interaction.js';
import {createSourceSnapshotSpotlight} from './source-snapshot-spotlight.js';
import {design} from '../../design-settings.js';
const ns='http://www.w3.org/2000/svg';
const edges=[['nose','atlas'],['atlas','top_head'],['nose','left_ear'],['nose','right_ear'],['left_shoulder','right_shoulder'],['left_shoulder','left_elbow'],['left_elbow','left_wrist'],['right_shoulder','right_elbow'],['right_elbow','right_wrist'],['left_shoulder','left_hip'],['right_shoulder','right_hip'],['left_hip','right_hip'],['left_hip','left_knee'],['left_knee','left_ankle'],['right_hip','right_knee'],['right_knee','right_ankle'],['golf_club_grip','golf_club_shaft'],['golf_club_shaft','golf_club_heel'],['golf_club_heel','golf_club_head']];
const svg=(tag,attrs={})=>{const node=document.createElementNS(ns,tag);for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);return node;};
const valid=p=>p&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&(p[0]!==0||p[1]!==0)&&(p.length<3||p[2]>=0);
function render(entry,signal){
 const root=document.createElement('div');root.className='project-specialty-art';
 const background=document.createElement('img');background.className='project-specialty-background';background.src=entry.image;background.alt='';background.decoding='async';root.append(background);
 const width=560,height=440,fit=Math.min(width/entry.width,height/entry.height);
 const trajectory=entry.trajectories.after;
 const points=trajectory.pred.flatMap(frame=>frame.filter(valid));
 const cx=(Math.min(...points.map(p=>p[0]))+Math.max(...points.map(p=>p[0])))/2;
 const cy=(Math.min(...points.map(p=>p[1]))+Math.max(...points.map(p=>p[1])))/2;
 const dx=Math.max(1,...points.map(p=>Math.abs(p[0]-cx))),dy=Math.max(1,...points.map(p=>Math.abs(p[1]-cy)));
 const zoom=Math.max(1,Math.min(6,(width-48)/(2*dx*fit),(height-48)/(2*dy*fit))*.8);
 const limit=(zoom-1)/2,clamp=v=>Math.max(-limit,Math.min(limit,v));
 const x=clamp(-(cx-entry.width/2)*fit*zoom/width),y=clamp(-(cy-entry.height/2)*fit*zoom/height);
 const surface=svg('svg',{viewBox:`0 0 ${width} ${height}`,preserveAspectRatio:'xMidYMid meet',role:'img','aria-label':entry.label});surface.classList.add('project-specialty-foreground');
 const group=svg('g',{'data-layer':'geometry',transform:`translate(${width/2+x*width} ${height/2+y*height}) scale(${zoom*fit}) translate(${-entry.width/2} ${-entry.height/2})`});
 group.append(svg('image',{href:entry.image,width:entry.width,height:entry.height}));
 const settings=design.effects,unit=1/(zoom*fit),radius=settings.projectBannerJointRadius*unit;
 const pose=entry.occlusionPoses.after,sample=pose.pred[0];
 const get=name=>sample[pose.joints.indexOf(name)];
 for(const [a,b] of edges){const p=get(a),q=get(b);if(!valid(p)||!valid(q))continue;const length=Math.hypot(q[0]-p[0],q[1]-p[1]);if(length<=radius*2)continue;const ux=(q[0]-p[0])/length,uy=(q[1]-p[1])/length;group.append(svg('line',{x1:p[0]+ux*radius,y1:p[1]+uy*radius,x2:q[0]-ux*radius,y2:q[1]-uy*radius,stroke:settings.projectBannerPoseColor,'stroke-width':settings.projectBannerSkeletonWidth*unit,'stroke-linecap':'round'}));}
 pose.joints.forEach((name,i)=>{const p=sample[i];if(!valid(p))return;const color=name.startsWith('left_')?settings.projectBannerLeftColor:name.startsWith('right_')?settings.projectBannerRightColor:settings.projectBannerPoseColor;group.append(svg('circle',{cx:p[0],cy:p[1],r:Math.max(0,radius-(settings.projectBannerJointRingWidth/2+settings.projectBannerJointCenterGap)*unit),fill:color}),svg('circle',{cx:p[0],cy:p[1],r:radius,'data-point-label':name.replaceAll('_',' '),fill:'none',stroke:settings.projectBannerPoseColor,'stroke-width':settings.projectBannerJointRingWidth*unit}));});
 for(let joint=0;joint<trajectory.joints.length;joint++){
  let previous;
  trajectory.pred.forEach((frame,i)=>{const p=frame[joint];if(!valid(p)){previous=null;return;}const color=`hsl(${240*(1-i/Math.max(1,trajectory.pred.length-1))} 90% 62%)`;
   if(previous)group.append(svg('line',{x1:previous[0],y1:previous[1],x2:p[0],y2:p[1],stroke:color,'stroke-width':settings.projectBannerTrailWidth*unit,'stroke-linecap':'round',opacity:1}));
   group.append(svg('circle',{cx:p[0],cy:p[1],r:settings.projectBannerTrailDotRadius*unit,'data-point-label':`${trajectory.joints[joint].replaceAll('_',' ')} · frame ${entry.range[0]+i+1}`,fill:color,opacity:1}));previous=p;
  });
 }
 const spotlight=createSourceSnapshotSpotlight(entry,{zoom,x,y},height*16/9,height,{sourceWidth:width,sourceHeight:height});
 const shade=document.createElement('img');shade.className='project-specialty-shade';shade.src=spotlight.toDataURL();shade.alt='';
 surface.append(group);root.append(surface,shade);root.resetPointHover=installSnapshotPointInteraction(root,group,{signal});return root;
}
export function createSpecialtySlides(media,{signal}){
 const panel=document.createElement('div');panel.className='project-specialty-panel';panel.hidden=true;media.append(panel);
 const status=document.createElement('p');status.className='project-specialty-status';status.setAttribute('role','status');panel.append(status);
 let dataPromise,request=0,disposed=false;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const animations=new Set();
 const cache=new Map();
 return {panel,async show(index,onReady){
  const id=++request;status.textContent='Loading tracking highlight…';
  try{
   dataPromise??=fetch('/materials/data/project-previews/specialties/snapshots.json',{signal}).then(response=>{if(!response.ok)throw new Error('Snapshot request failed');return response.json();}).catch(error=>{dataPromise=null;throw error;});
   const entries=await dataPromise,entry=entries[index];if(!entry)throw new Error('Snapshot not found');
   let art=cache.get(index);if(!art){art=render(entry,signal);await Promise.all([...art.querySelectorAll('img')].map(image=>image.decode()));cache.set(index,art);}
   if(disposed||id!==request)return;
   const previous=panel.querySelector('.project-specialty-art.is-current');
   for(const animation of animations)animation.cancel();animations.clear();
   for(const old of panel.querySelectorAll('.project-specialty-art'))if(old!==previous&&old!==art)old.remove();
   previous?.resetPointHover?.();art.resetPointHover?.();
   previous?.classList.remove('is-current');art.classList.add('is-current');panel.append(art);status.textContent='';
   if(previous&&previous!==art&&!panel.hidden&&!reduced.matches){
    const incoming=art.animate([{opacity:0},{opacity:1}],{duration:360,easing:'ease-in-out'});
    animations.add(incoming);
    incoming.finished.then(()=>{if(!previous.classList.contains('is-current'))previous.remove();animations.delete(incoming);}).catch(()=>{});
   }else if(previous&&previous!==art)previous.remove();
   onReady(entry);
  }catch(error){if(!disposed&&id===request&&error.name!=='AbortError')status.textContent='This highlight could not be loaded. Try another slide.';}
 },hide(){request++;for(const art of cache.values())art.resetPointHover?.();},destroy(){disposed=true;request++;for(const animation of animations)animation.cancel();animations.clear();panel.remove();cache.clear();}};
}
