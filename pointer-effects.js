import { design } from './design-settings.js';

export function installPointerEffects(hero,{backgroundOnly=false,binary}={}) {
  const controller = new AbortController();
  const signal = controller.signal;
  const options = design.effects;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = hero?.querySelector('.hero-dots');
  const ctx = canvas?.getContext('2d');
  const stripe = hero?.parentElement?.querySelector('.landing-stripe');
  const binaryBackground=binary ?? Boolean(hero?.closest('.work-page'));
  const mobileBinary=matchMedia('(max-width: 767px)');
  const binaryCells=new Map();
  const binaryGrid=binaryBackground?document.createElement('canvas'):null;
  let binaryGridKey='';
  let binaryFrame=0,binaryLastTime=0,paintFrame=0;
  const cursor = document.createElement('div');
  cursor.className = 'pointer-diamond';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML = '<span class="cursor-frame"><span class="cursor-rotor"><i></i><i></i><i></i><i></i></span></span>';
  if(!backgroundOnly)document.body.append(cursor);
  let pointer = null;
  let target = null;
  let trackingFrame = 0;
  let cornerColor = null;
  let touchId = null;
  let releaseTimer;
  let touchStrength = 0;
  let touchFrame;
  function fadeTouch(to) {
    cancelAnimationFrame(touchFrame);
    const from = touchStrength;
    const start = performance.now();
    const duration = to ? options.touchFadeInMs : options.touchFadeOutMs;
    function step(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = progress * progress * (3 - 2 * progress);
      touchStrength = from + (to - from) * eased;
      if (progress === 1 && to === 0 && pointer?.touch) pointer = null;
      draw();
      if (progress < 1) touchFrame = requestAnimationFrame(step);
    }
    touchFrame = requestAnimationFrame(step);
  }
  const frame = cursor.firstElementChild;
  const corners = Array.from(frame.querySelectorAll('i'));
  const actionGroup = hero?.querySelector('.landing-actions');
  const magneticButtons = Array.from(actionGroup?.querySelectorAll('.landing-action') || []);
  function resetMagnets() {
    magneticButtons.forEach(button => {
      button.style.setProperty('--magnet-x', '0px');
      button.style.setProperty('--magnet-y', '0px');
    });
  }
  function updateMagnets(x, y) {
    if (!actionGroup) return;
    const base = actionGroup.getBoundingClientRect();
    for (const button of magneticButtons) {
      // Offset geometry is unaffected by the magnetic translation itself.
      const dx = x - (base.left + button.offsetLeft + button.offsetWidth / 2);
      const dy = y - (base.top + button.offsetTop + button.offsetHeight / 2);
      const distance = Math.hypot(dx, dy);
      const radius = Math.max(button.offsetWidth, button.offsetHeight) / 2 + options.buttonMagnetRange;
      const pull = Math.max(0, 1 - distance / radius);
      const amount = options.buttonMagnetStrength * pull;
      button.style.setProperty('--magnet-x', `${distance ? dx / distance * amount : 0}px`);
      button.style.setProperty('--magnet-y', `${distance ? dy / distance * amount : 0}px`);
    }
  }
  let flights = [];
  const stopFlights = () => { flights.forEach(animation => animation.cancel()); flights = []; };
  function targetBounds() {
    if (!target) return null;
    if(target.matches('.experience-recognition-destination')){
      const detail=target.querySelector('.experience-recognition-detail');
      if(detail){const range=document.createRange();range.selectNodeContents(detail);return range.getBoundingClientRect();}
    }
    const bounds=target.getBoundingClientRect();
    if (target.matches('.project-title-link')) {
      const row=target.closest('.project-row-link').getBoundingClientRect();
      // Header corners span both columns, independently of the title control's width.
      return {left:row.left,right:row.right,top:bounds.top,bottom:bounds.bottom,width:row.width,height:bounds.height};
    }
    return bounds;
  }
  function flyToTarget(previous, direct = false) {
    stopFlights();
    if (!pointer || reduced.matches) return;
    const bounds = targetBounds();
    const center = bounds ? {x:bounds.left + bounds.width / 2, y:bounds.top + bounds.height / 2} : {x:pointer.x,y:pointer.y};
    const transform=getComputedStyle(frame.querySelector('.cursor-rotor')).transform;
    const inverse=new DOMMatrix(transform==='none'?undefined:transform).inverse();
    corners.forEach((corner, index) => {
      const end = corner.getBoundingClientRect();
      const x = end.left + end.width / 2, y = end.top + end.height / 2;
      const from = previous[index] || {x:pointer.x, y:pointer.y};
      if (direct && Math.hypot(from.x-x,from.y-y)<.5) return;
      const offset=new DOMPoint(from.x-x,from.y-y).matrixTransform(inverse);
      const keyframes=direct ? [
        {transform:`translate(${offset.x}px, ${offset.y}px)`},
        {transform:'translate(0, 0)'}
      ] : [
        {transform:`translate(${center.x - x}px, ${center.y - y}px) scale(.65)`,opacity:0,offset:0},
        {transform:`translate(${center.x - x}px, ${center.y - y}px) scale(1)`,opacity:1,offset:.08},
        {transform:'translate(0, 0) scale(1)',opacity:1,offset:1}
      ];
      flights.push(corner.animate(keyframes,{duration:options.cursorFlightDuration,delay:direct?0:index*options.cursorFlightStagger,easing:'cubic-bezier(.2,.7,.25,1)',fill:'backwards'}));
    });
  }
  const palette = getComputedStyle(hero || document.documentElement);
  const accent = palette.getPropertyValue('--accent').trim();
  const muted = palette.getPropertyValue('--muted').trim();
  function draw() {
    // Pointer, scroll, resize, and settling can arrive in the same display frame.
    // Paint once rather than rasterizing the complete canvas for each event.
    cancelAnimationFrame(binaryFrame);binaryFrame=0;
    if(!paintFrame)paintFrame=requestAnimationFrame(()=>{paintFrame=0;paint();});
  }
  function paint() {
    if (!ctx) return;
    cancelAnimationFrame(binaryFrame);binaryFrame=0;
    const now=performance.now();
    const blend=1-Math.exp(-Math.min(64,now-(binaryLastTime||now-16.67))/90);
    binaryLastTime=now;
    let binarySettling=false;
    const rect = canvas.getBoundingClientRect();
    // Keep the existing image, but stop painting a landing that is offscreen.
    if(document.hidden||rect.bottom<=0||rect.top>=innerHeight||!rect.width||!rect.height){binaryLastTime=0;return;}
    const ratio = Math.min(devicePixelRatio || 1, hero.closest('.contact-page') ? 1 : 2);
    const width = Math.round(rect.width * ratio), height = Math.round(rect.height * ratio);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    if(binaryGrid){
      const gridKey=`${width}:${height}:${ratio}:${mobileBinary.matches}`;
      if(binaryGridKey!==gridKey){
        binaryGridKey=gridKey;binaryGrid.width=width;binaryGrid.height=height;
        const base=binaryGrid.getContext('2d');base.setTransform(ratio,0,0,ratio,0,0);
        base.font=`${mobileBinary.matches?9:11}px monospace`;base.textAlign='center';base.textBaseline='middle';base.globalAlpha=options.binaryBaseOpacity;base.fillStyle=muted;
        for(let y=options.dotSpacing/2;y<rect.height;y+=options.dotSpacing)for(let x=options.dotSpacing/2;x<rect.width;x+=options.dotSpacing)base.fillText('0',x,y);
      }
      ctx.globalAlpha=1;ctx.drawImage(binaryGrid,0,0,rect.width,rect.height);
    }
    const bounds = hero.getBoundingClientRect();
    const stripeBounds = stripe?.getBoundingClientRect();
    const interactionBottom = Math.max(bounds.bottom, stripeBounds?.bottom ?? bounds.bottom);
    const inside = pointer && (pointer.touch || fine.matches) && !reduced.matches
      && pointer.x >= rect.left && pointer.x < rect.right
      && pointer.y >= bounds.top && pointer.y < interactionBottom;
    const influenceRadius = pointer?.touch ? options.touchDotInfluenceRadius : binaryBackground ? options.binaryInfluenceRadius : options.dotInfluenceRadius;
    for (let y = options.dotSpacing / 2; y < rect.height; y += options.dotSpacing) {
      for (let x = options.dotSpacing / 2; x < rect.width; x += options.dotSpacing) {
        const dx = inside ? x - (pointer.x - rect.left) : 0;
        const dy = inside ? y - (pointer.y - rect.top) : 0;
        const distance = Math.hypot(dx, dy);
        const t = inside ? Math.max(0, 1 - distance / influenceRadius) : 0;
        // Smoothstep gives a soft boundary and avoids a sharp central pinch.
        let influence = t * t * (3 - 2 * t) * (pointer?.touch ? touchStrength : 1);
        let visibility=influence,magnification=influence;
        if(binaryBackground){
          const key=`${x}:${y}`,previous=binaryCells.get(key)||{visibility:0,conversion:0,magnification:0};
          if((!inside||distance>=influenceRadius)&&!previous.visibility&&!previous.conversion&&!previous.magnification)continue;
          const strength=pointer?.touch?touchStrength:1;
          // A broad readable core, with smooth fading confined to the outer rim.
          const visibilityCore=mobileBinary.matches?.15:options.binaryVisibilityCore;
          const visibilityT=inside?Math.max(0,Math.min(1,(1-distance/influenceRadius)/(1-visibilityCore))):0;
          visibility=visibilityT*visibilityT*(3-2*visibilityT)*strength;
          const magnificationRadius=pointer?.touch?Math.min(options.touchDotInfluenceRadius,options.binaryMagnificationRadius):options.binaryMagnificationRadius;
          const magnificationT=inside?Math.max(0,1-distance/magnificationRadius):0;
          magnification=magnificationT*magnificationT*(3-2*magnificationT)*strength;
          const conversionRadius=pointer?.touch?Math.min(options.touchDotInfluenceRadius,options.binaryConversionRadius):options.binaryConversionRadius;
          const conversionT=inside?Math.max(0,1-distance/conversionRadius):0;
          const conversion=conversionT*conversionT*(3-2*conversionT)*(pointer?.touch?touchStrength:1);
          const smooth=(from,to)=>{
            const next=reduced.matches?0:from+(to-from)*blend;
            binarySettling ||= !reduced.matches&&Math.abs(next-to)>.002;
            return reduced.matches?0:Math.abs(next-to)<.002?to:next;
          };
          visibility=smooth(previous.visibility,visibility);
          influence=smooth(previous.conversion,conversion);
          magnification=smooth(previous.magnification||0,magnification);
          binaryCells.set(key,{visibility,conversion:influence,magnification});
        }
        const displacement = pointer?.touch ? options.touchDotDisplacement : options.dotDisplacement;
        const offset = (binaryBackground?magnification:influence) * displacement * Math.min(1, distance / influenceRadius);
        const px = x + (distance ? dx / distance * offset : 0);
        const py = y + (distance ? dy / distance * offset : 0);
        const radius = options.dotRadius * (1 + influence * options.dotEnlargement);
        if(influence>.01&&!binaryBackground){
          const glow=ctx.createRadialGradient(px,py,0,px,py,binaryBackground?8:6);
          glow.addColorStop(0,'rgba(188,255,207,.32)');glow.addColorStop(.25,'rgba(65,255,125,.16)');glow.addColorStop(1,'rgba(65,255,125,0)');
          ctx.globalAlpha=influence*influence;ctx.fillStyle=glow;ctx.fillRect(px-8,py-8,16,16);
        }
        if(binaryBackground){
          // Replace only changing cells; the rest comes from the cached grid.
          ctx.clearRect(x-options.dotSpacing/2,y-options.dotSpacing/2,options.dotSpacing,options.dotSpacing);
          ctx.font=`${(mobileBinary.matches?9:11)*(1+magnification*options.dotEnlargement)}px monospace`;
          ctx.textAlign='center';ctx.textBaseline='middle';
          ctx.shadowColor=mobileBinary.matches?'transparent':accent;
          ctx.shadowBlur=mobileBinary.matches?0:5*Math.max(visibility,influence);
          ctx.globalAlpha=(options.binaryBaseOpacity+(options.binaryHoverZeroOpacity-options.binaryBaseOpacity)*visibility)*Math.pow(1-influence,mobileBinary.matches?2:1);ctx.fillStyle=muted;
          ctx.fillText('0',px,py);
          if(influence>0){ctx.globalAlpha=options.dotHighlightOpacity*influence*(mobileBinary.matches?.65:1);ctx.fillStyle=accent;ctx.fillText('1',px,py);}
          ctx.shadowBlur=0;
          continue;
        }
        // Crossfade dot colors too; switching to accent at first contact would pop.
        ctx.globalAlpha = options.dotBaseOpacity * (1 - influence);
        ctx.fillStyle = muted;
        ctx.beginPath(); ctx.arc(px, py, radius, 0, Math.PI * 2); ctx.fill();
        if (influence > 0) {
          ctx.globalAlpha = options.dotHighlightOpacity * influence;
          ctx.fillStyle = accent;
          ctx.beginPath(); ctx.arc(px, py, radius, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
    canvas.dataset.paintRevision=String((Number(canvas.dataset.paintRevision)||0)+1);
    if(binaryBackground&&binarySettling&&!signal.aborted)binaryFrame=requestAnimationFrame(()=>{binaryFrame=0;paint();});
  }
  function position() {
    if (!pointer) return;
    const rect = targetBounds();
    const padding = target?.matches('.project-heading') ? (options.projectTitleCursorPadding ?? 8) : target?.closest('.breadcrumbs') ? options.breadcrumbCursorPadding : target ? options.cursorButtonPadding : 0;
    // Position is assigned directly: no easing or trailing interpolation.
    cursor.style.transform = `translate3d(${rect ? rect.left + rect.width / 2 : pointer.x}px, ${rect ? rect.top + rect.height / 2 : pointer.y}px, 0)`;
    frame.style.width = rect ? `${rect.width + padding * 2}px` : '';
    frame.style.height = rect ? `${rect.height + padding * 2}px` : '';
    frame.style.transform = 'translate(-50%, -50%)';
    cursor.dataset.link = String(Boolean(rect));
    // Color comes only from the resolved control's state, never the previous target.
    const inactiveNavigation = target?.matches('#section-navigation a:not([aria-current="page"])');
    cursor.dataset.tone = target && !inactiveNavigation ? 'accent' : 'neutral';
    // Give animated borders concrete colors. Inherited currentColor can remain
    // cached on composited corner layers while their transform is animating.
    const nextColor = getComputedStyle(frame).color;
    if (cornerColor !== nextColor) {
      // Color updates must not cancel the independent corner expansion.
      cornerColor = nextColor;
      for (const corner of corners) corner.style.borderColor = nextColor;
    }
  }
  const clickableSelector='a[href],button,[role="button"],summary,input[type="button"],input[type="submit"],input[type="reset"],input[type="checkbox"],input[type="radio"]';
  function clickableAt(node){
    if(!(node instanceof Element))return null;
    const control=node.closest(clickableSelector);
    return control&&!control.matches(':disabled')&&!control.closest('[hidden],[inert],[aria-disabled="true"]')?control:null;
  }
  function resolveTarget(node) {
    if(backgroundOnly)return null;
    if (!(node instanceof Element)) return null;
    const ornament=node.closest('.hero-ornament')||node.closest('.landing-ornament-mover')?.querySelector('.hero-ornament');
    if(ornament)return ornament;
    const marked = node.closest('[data-cursor-target]');
    const control = clickableAt(node) || node.closest('[role="scrollbar"]');
    // Skill headings frame the entire expandable card; links inside it frame themselves.
    const next = control?.matches('.skills-toggle') ? marked || control : control || marked;
    return next?.matches(':disabled') || next?.closest('[hidden], [inert], [aria-disabled="true"]') ? null : next;
  }
  function setTarget(next) {
    if (next === target) return;
    targetObserver.disconnect();
    target = next;
    if (target) targetObserver.observe(target);
  }
  function retarget() {
    if (backgroundOnly || !pointer || pointer.touch || cursor.hidden) return;
    const hit = document.elementFromPoint(pointer.x, pointer.y);
    if (hit instanceof HTMLIFrameElement && !hit.closest('[data-cursor-target]')) { hide(); return; }
    const next = resolveTarget(hit);
    const changed = next !== target;
    const direct = Boolean(target);
    const shouldAnimate = Boolean(next);
    const previous = changed && direct && next ? corners.map(corner => {
      const rect = corner.getBoundingClientRect();
      return {x:rect.left + rect.width / 2, y:rect.top + rect.height / 2};
    }) : [];
    if (changed) stopFlights();
    setTarget(next);
    if(!next){
      if(cursor.dataset.link!=='false')cursor.dataset.link='false';
      // Retain lightweight hit testing for targets moving under a still mouse,
      // without positioning or styling an invisible decorative cursor.
      if(!trackingFrame)trackingFrame=requestAnimationFrame(track);return;
    }
    position();
    if (changed && shouldAnimate) flyToTarget(previous, direct);
    if(!trackingFrame)trackingFrame=requestAnimationFrame(track);
  }
  function track() {
    trackingFrame = 0;
    if (!pointer || pointer.touch || cursor.hidden) return;
    // Layout/hover animations can move controls beneath a stationary pointer.
    // Use the same physical hit test as pointer movement on every visible frame.
    retarget();
  }
  function refreshTarget() {
    if (fine.matches && !reduced.matches) retarget();
    draw();
  }
  function hide() { cancelAnimationFrame(trackingFrame); trackingFrame = 0; cancelAnimationFrame(touchFrame); touchStrength = 0; resetMagnets(); clearTimeout(releaseTimer); touchId = null; stopFlights(); cursor.hidden = true; pointer = null; setTarget(null); draw(); }
  function move(event) {
    if (event.pointerType === 'touch') return;
    if (document.documentElement.dataset.cursorDebugCorners === 'off') { hide(); return; }
    if (!fine.matches || reduced.matches) { hide(); return; }
    pointer = {x:event.clientX, y:event.clientY};
    updateMagnets(event.clientX, event.clientY);
    cursor.hidden = false;
    // event.target may be a captured pointer's old control; never use it for color.
    retarget();
    draw();
  }
  function updateTouch(event) {
    if (reduced.matches) return;
    const beginning = touchId === null;
    const touches = Array.from(event.touches);
    if (touchId === null) touchId = touches[0]?.identifier ?? null;
    const touch = touches.find(item => item.identifier === touchId);
    if (!touch) return;
    clearTimeout(releaseTimer);
    stopFlights();
    cursor.hidden = true;
    setTarget(null);
    pointer = {x:touch.clientX, y:touch.clientY, touch:true};
    if (beginning) fadeTouch(1);
    draw();
  }
  function endTouch(event) {
    if (Array.from(event.touches).some(item => item.identifier === touchId)) return;
    touchId = null;
    clearTimeout(releaseTimer);
    fadeTouch(0);
  }
  window.addEventListener('touchstart', updateTouch, {passive:true, signal});
  window.addEventListener('touchmove', updateTouch, {passive:true, signal});
  window.addEventListener('touchend', endTouch, {passive:true, signal});
  window.addEventListener('touchcancel', () => { touchId = null; fadeTouch(0); }, {passive:true, signal});
  // Capture keeps nested controls from leaving the cursor on its previous target.
  window.addEventListener('pointermove', move, {passive:true, capture:true, signal});
  // Embedded 3D controls own their input; do not leave the parent cursor frozen at their edge.
  window.addEventListener('pointerover', event => { if (event.target instanceof HTMLIFrameElement && !event.target.closest('[data-cursor-target]')) hide(); }, {capture:true, signal});
  // Same-origin preview frames relay pointer coordinates without intercepting 3D gestures.
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.data?.type!=='preview-pointer')return;
    const iframe=[...document.querySelectorAll('.project-interactive-frame')].find(frame=>frame.contentWindow===event.source);
    if(!iframe?.closest('[data-cursor-target]'))return;
    const {x,y,pointerType}=event.data;
    if(!Number.isFinite(x)||!Number.isFinite(y)||pointerType!=='mouse')return;
    const bounds=iframe.getBoundingClientRect();
    move({clientX:bounds.left+x,clientY:bounds.top+y,pointerType});
  },{signal});
  // Momentum can continue after hover begins; keep the expansion alive while
  // repositioning its target. Target changes still cancel their own old flights.
  window.addEventListener('scroll', () => { resetMagnets(); refreshTarget(); }, {passive:true, signal});
  window.addEventListener('resize', refreshTarget, {passive:true, signal});
  window.addEventListener('skills-cooldownchange', refreshTarget, {signal});
  window.addEventListener('blur', hide, {signal});
  document.documentElement.addEventListener('pointerleave', event => { if (event.pointerType !== 'touch') hide(); }, {signal});
  fine.addEventListener('change', hide, {signal});
  reduced.addEventListener('change', hide, {signal});
  const stateObserver = new MutationObserver(refreshTarget);
  const app = document.getElementById('app');
  if (app) stateObserver.observe(app, {subtree:true, attributes:true,
    attributeFilter:['aria-current','aria-pressed','aria-disabled','disabled','hidden','inert','href','data-cursor-target']});
  const targetObserver = new ResizeObserver(() => position());
  const observer = new ResizeObserver(() => { position(); draw(); });
  if (hero) observer.observe(hero);
  hide();
  return () => { cancelAnimationFrame(paintFrame);cancelAnimationFrame(binaryFrame);binaryCells.clear();if(binaryGrid){binaryGrid.width=0;binaryGrid.height=0;} cancelAnimationFrame(trackingFrame); cancelAnimationFrame(touchFrame); resetMagnets(); clearTimeout(releaseTimer); stopFlights(); controller.abort(); stateObserver.disconnect(); observer.disconnect(); targetObserver.disconnect(); cursor.remove(); };
}
