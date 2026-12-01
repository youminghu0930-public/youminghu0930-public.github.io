// Copied from golf-swing-analysis-poc/snapshot-viewer.js:addShade.
// The optional source viewport preserves spotlight geometry while extending the shade.
function spotlightPoints(pose, names) {
  return names.flatMap(name => {
    const index = pose.joints.indexOf(name);
    const point = index < 0 ? null : pose.pred[0]?.[index];
    return point && Number.isFinite(point[0]) && Number.isFinite(point[1]) && (point[2] === undefined || point[2] >= 0) && (point[0] !== 0 || point[1] !== 0) ? [point.slice(0, 2)] : [];
  });
}

function trajectoryPoints(pose, joint) {
  const index = pose.joints.indexOf(joint);
  return pose.pred.map((frame, offset) => {
    const point = frame?.[index];
    const valid = point && point.slice(0, 2).every(Number.isFinite)
      && (point[2] === undefined || point[2] >= 0) && (point[0] !== 0 || point[1] !== 0);
    return valid ? { x: point[0], y: point[1], opacity: pose.pred.length === 1 ? 1 : .1 + .9 * offset / (pose.pred.length - 1) } : null;
  });
}

export function createSourceSnapshotSpotlight(snapshot,state,width=560,height=440,{sourceWidth=width,sourceHeight=height}={}){
 const entry={...snapshot,joints:snapshot.selectedJoints};
 const shade=document.createElement('canvas');
 function paint(){

    const ratio = Math.min(2, window.devicePixelRatio || 1);
    shade.width = Math.round(width*ratio); shade.height = Math.round(height*ratio);
    const context = shade.getContext('2d');
    const fit = Math.min(sourceWidth/entry.width, sourceHeight/entry.height);
    context.scale(ratio, ratio);
    // Cover the entire viewer, including letterboxing and exposed space while panning.
    context.fillStyle = 'rgba(0, 0, 0, 0.4)';
    context.fillRect(0, 0, width, height);
    context.translate((width-sourceWidth)/2,(height-sourceHeight)/2);
    context.translate(((1-state.zoom)/2+state.x)*sourceWidth, ((1-state.zoom)/2+state.y)*sourceHeight);
    context.scale(state.zoom, state.zoom);
    context.translate((sourceWidth-entry.width*fit)/2, (sourceHeight-entry.height*fit)/2);
    context.scale(fit, fit);
    context.globalCompositeOperation = 'destination-out';
    context.fillStyle = '#000';
    if (entry.range && entry.trajectories) {
      // Paint opacity as grayscale and take the pixelwise maximum (union).
      const mask = document.createElement('canvas');
      mask.width = shade.width; mask.height = shade.height;
      const maskContext = mask.getContext('2d');
      maskContext.fillStyle = '#000'; maskContext.fillRect(0, 0, mask.width, mask.height);
      maskContext.setTransform(context.getTransform());
      maskContext.globalCompositeOperation = 'lighten';
      const radius = Math.max(entry.width, entry.height) / 32;
      for (const [i, model] of ['after'].entries()) {
        for (const joint of entry.joints) {
        const points = trajectoryPoints(entry.trajectories[model], joint);
        let previous;
        for (const point of points) {
          if (point && previous) {
            const gradient = maskContext.createLinearGradient(previous.x, previous.y, point.x === previous.x && point.y === previous.y ? point.x + .01 : point.x, point.y);
            gradient.addColorStop(0, `rgb(${previous.opacity*255},${previous.opacity*255},${previous.opacity*255})`);
            gradient.addColorStop(1, `rgb(${point.opacity*255},${point.opacity*255},${point.opacity*255})`);
            maskContext.strokeStyle = gradient; maskContext.lineWidth = radius * 2 * point.opacity; maskContext.lineCap = 'round';
            maskContext.beginPath(); maskContext.moveTo(previous.x, previous.y); maskContext.lineTo(point.x, point.y); maskContext.stroke();
          }
          previous = point;
        }
        const head = points.at(-1);
        if (head) { maskContext.fillStyle = '#fff'; maskContext.beginPath(); maskContext.arc(head.x, head.y, radius, 0, Math.PI*2); maskContext.fill(); }
        }
      }
      const pixels = maskContext.getImageData(0, 0, mask.width, mask.height);
      for (let i = 0; i < pixels.data.length; i += 4) pixels.data[i+3] = pixels.data[i];
      maskContext.putImageData(pixels, 0, 0);
      context.save(); context.resetTransform();
      context.drawImage(mask, 0, 0); context.restore();
      return;
    }
    for (const [x, y] of ['after'].flatMap(model => spotlightPoints(entry[model], entry.joints))) {
      context.beginPath(); context.arc(x, y, Math.max(entry.width, entry.height)/16, 0, Math.PI*2); context.fill();
    }
 }
 paint();return shade;
}
