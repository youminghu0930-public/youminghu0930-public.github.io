// Shape user input only: no snapping, idle timer, or autonomous displacement.
export function magneticScrollDelta(delta,position,centers,viewportHeight){
 if(!delta||!centers.length)return delta;
 const radius=Math.max(1,viewportHeight*.32);
 const stickyRadius=Math.max(1,viewportHeight*.18);
 const steps=Math.min(100,Math.max(1,Math.ceil(Math.abs(delta)/24)));
 const step=delta/steps;
 let cursor=position;
 for(let i=0;i<steps;i++){
  let attraction=0,stickiness=0;
  for(const center of centers){
   const distance=(center-cursor)*Math.sign(step);
   const x=distance/radius;
   // The incoming section draws scrolling forward well before its center.
   if(distance>0)attraction+=1.5*x*Math.exp(.5-.5*x*x);
   // A narrow, smooth resistance zone makes leaving the reading position slower.
   stickiness+=.78*Math.exp(-Math.pow(distance/stickyRadius,2));
  }
  const gain=Math.max(.22,Math.min(2.5,1+attraction-stickiness));
  cursor+=step*gain;
 }
 return cursor-position;
}
