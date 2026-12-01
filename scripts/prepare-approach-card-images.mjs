// Usage: node scripts/prepare-approach-card-images.mjs /path/to/golf-swing-analysis-poc
// Frames use the source data's zero-based indices, including history from frame 0.
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const source=process.argv[2];if(!source)throw new Error('Pass the source golf-swing-analysis-poc directory.');
const root=fileURLToPath(new URL('../',import.meta.url)),out=path.join(root,'materials/data/project-previews/approach-cards');await mkdir(out,{recursive:true});
const theme=JSON.parse(await readFile(path.join(root,'design/theme.json'),'utf8')).effects;
const catalog=JSON.parse(await readFile(path.join(source,'materials/data/catalog.json'),'utf8'));
const snapshots=JSON.parse(await readFile(path.join(root,'materials/data/project-previews/specialties/snapshots.json'),'utf8'));
const cards=[{name:'pose-estimation',clip:'0025-2',frame:180,kind:'body',snapshot:snapshots[4]},{name:'model-integration',clip:'0026-5',frame:131,kind:'both'},{name:'blurry-club',clip:'0026-4',frame:143,kind:'club'},{name:'trajectory-smoothing',clip:'0000',frame:282,kind:'history'}];
const edges=[['nose','atlas'],['atlas','top_head'],['nose','left_ear'],['nose','right_ear'],['left_shoulder','right_shoulder'],['left_shoulder','left_elbow'],['left_elbow','left_wrist'],['right_shoulder','right_elbow'],['right_elbow','right_wrist'],['left_shoulder','left_hip'],['right_shoulder','right_hip'],['left_hip','right_hip'],['left_hip','left_knee'],['left_knee','left_ankle'],['right_hip','right_knee'],['right_knee','right_ankle'],['golf_club_grip','golf_club_shaft'],['golf_club_shaft','golf_club_heel'],['golf_club_heel','golf_club_head']];
const valid=p=>p&&p.slice(0,2).every(Number.isFinite)&&(p[0]!==0||p[1]!==0)&&(p.length<3||p[2]>=0);
const n=v=>Number(v.toFixed(3));
const temporary=await mkdtemp(path.join(tmpdir(),'approach-card-'));
try{for(const card of cards){
 const clip=catalog.clips.find(clip=>clip.id===card.clip&&clip.view==='face-on');if(!clip)throw new Error(`Missing clip ${card.clip}`);
 const pose=card.snapshot?.occlusionPoses.after||JSON.parse(await readFile(path.join(source,clip.poses.after),'utf8'));
 const frames=card.kind==='history'?pose.pred.slice(0,card.frame+1):[card.snapshot?pose.pred[0]:pose.pred[card.frame]];
 const names=pose.joints.filter(name=>card.kind==='both'||(card.kind==='body'?!name.startsWith('golf_club_'):name.startsWith('golf_club_')));
 const indices=names.map(name=>pose.joints.indexOf(name));const points=frames.flatMap(frame=>indices.map(i=>frame[i]).filter(valid));
 const minX=Math.min(...points.map(p=>p[0])),maxX=Math.max(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1])),maxY=Math.max(...points.map(p=>p[1]));
 const cx=(minX+maxX)/2,cy=(minY+maxY)/2,aspect=1.25;
 const height=Math.max((maxY-minY)*1.3,(maxX-minX)*1.3/aspect),width=height*aspect;
 const box={x:cx-width/2,y:cy-height/2,width,height},unit=width/350,radius=theme.projectBannerJointRadius*unit;
 const image=path.join(temporary,`${card.name}.webp`);
 if(card.snapshot)execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',path.join(root,card.snapshot.image.slice(1)),'-quality','86',image]);
 else execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',path.join(source,clip.video),'-vf',`select=eq(n\\,${card.frame})`,'-frames:v','1','-quality','86',image]);
 const photo=`data:image/webp;base64,${(await readFile(image)).toString('base64')}`;
 let shapes='';
 for(const [offset,frame] of frames.entries()){
  const color=card.kind==='history'?`hsl(${n(240*(1-offset/Math.max(1,frames.length-1)))} 90% 62%)`:theme.projectBannerPoseColor;
  let geometry='';
  for(const [a,b] of edges){if(!names.includes(a)||!names.includes(b))continue;const p=frame[pose.joints.indexOf(a)],q=frame[pose.joints.indexOf(b)];if(!valid(p)||!valid(q))continue;const length=Math.hypot(q[0]-p[0],q[1]-p[1]);if(length<=radius*2)continue;const dx=(q[0]-p[0])/length*radius,dy=(q[1]-p[1])/length*radius;geometry+=`<path data-bone="${a}:${b}" d="M${n(p[0]+dx)} ${n(p[1]+dy)}L${n(q[0]-dx)} ${n(q[1]-dy)}" fill="none" stroke="${color}" stroke-width="${n(theme.projectBannerSkeletonWidth*unit)}" stroke-linecap="round"/>`;}
  for(const name of names){if(card.kind==='history'&&!['golf_club_shaft','golf_club_heel'].includes(name))continue;const p=frame[pose.joints.indexOf(name)];if(!valid(p))continue;const fill=card.kind==='history'?color:name.startsWith('left_')?theme.projectBannerLeftColor:name.startsWith('right_')?theme.projectBannerRightColor:color;const inner=Math.max(0,radius-(theme.projectBannerJointRingWidth/2+theme.projectBannerJointCenterGap)*unit);geometry+=`<g data-joint="${name}"><circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(inner)}" fill="${fill}"/><circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(radius)}" fill="none" stroke="${color}" stroke-width="${n(theme.projectBannerJointRingWidth*unit)}"/></g>`;}
  shapes+=`<g data-frame="${card.kind==='history'?offset:card.frame}" opacity="${card.kind==='history'?.65:1}">${geometry}</g>`;
 }
 const cover=Math.max(width/clip.width,height/clip.height),tx=box.x+(width-clip.width*cover)/2,ty=box.y+(height-clip.height*cover)/2;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(box.x)} ${n(box.y)} ${n(width)} ${n(height)}" width="1000" height="800" data-swing="${card.clip}" data-frame="${card.frame}" data-overlay="${card.kind}" data-color-by="${card.kind==='history'?'frame-order':'joint-type'}"><defs><image id="photo" href="${photo}" width="${clip.width}" height="${clip.height}"/><filter id="soft"><feGaussianBlur stdDeviation="12"/></filter></defs><use href="#photo" transform="translate(${n(tx)} ${n(ty)}) scale(${n(cover)})" filter="url(#soft)"/><use href="#photo"/><g data-layer="prediction">${shapes}</g></svg>\n`;
 await writeFile(path.join(out,`${card.name}.svg`),svg);console.log(`${card.name}: swing ${card.clip}, frame ${card.frame}, ${card.kind}, ${frames.length} pose frame(s)`);
}
await writeFile(path.join(out,'SOURCES.md'),'Generated by scripts/prepare-approach-card-images.mjs from the local golf-swing-analysis-poc catalog, videos, and after-model pose data. Frame numbers are zero-based source indices. Pose estimation keeps the existing card frame (0025-2 / 180), body only. Model integration: 0026-5 / 131, body and club. Blurry detection: 0026-4 / 143, club only. Smoothing: 0000 / 282, club history from 0 through 282 inclusive. Skeleton colors and dimensions use design/theme.json; the existing card color filter applies to the entire image and overlay. History color follows frame order from blue to red, with equal history opacity.\n');
}finally{await rm(temporary,{recursive:true,force:true});}
