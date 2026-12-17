// Mouse Events report each button edge even when buttons overlap. Pointer
// Events are separate here: they provide contact capture for touch and pen.
export function bindPlayPointer(doc,canvas,{active,look,press,release,tap,clearPresses}){
  let drag=null,mouseDrag=null,mouse=null,penGuard=null,mouseGuard=false,released=false,rejected=false,requesting=false,wasLocked=false;
  const LOCKED=()=>doc.pointerLockElement===canvas;
  function request(){
    if(LOCKED()||requesting)return;
    requesting=true;rejected=false;
    if(!canvas.requestPointerLock){requesting=false;rejected=true;return;}
    try{
      const p=canvas.requestPointerLock();
      p?.catch?.(()=>{requesting=false;rejected=true;});
    }catch{requesting=false;rejected=true;}
  }
  function clear(){
    drag=mouseDrag=mouse=null;
    penGuard=null;mouseGuard=false;release('KeyJ');release('KeyK');clearPresses();
  }
  function start(desktop){
    clear();released=false;
    if(desktop)request();
  }
  function leave(){
    clear();released=true;
    if(LOCKED())doc.exitPointerLock?.();
  }
  doc.addEventListener('pointerlockchange',()=>{
    const now=LOCKED();
    if(wasLocked!==now)clear();
    if(wasLocked&&!now)released=true;
    if(now)released=false;
    wasLocked=now;requesting=false;mouse=null;
  });
  doc.addEventListener('pointerlockerror',()=>{requesting=false;rejected=true;mouse=null;});
  doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&active())leave();});
  function point(e){return {x:e.clientX,y:e.clientY};}
  function moveDrag(d,e){
    const x=e.clientX-d.x,y=e.clientY-d.y;
    d.x=e.clientX;d.y=e.clientY;d.total+=Math.hypot(x,y);
    if(d.total>6)look(x,y);
  }
  function onCanvas(e){return e.target===canvas;}
  // Touch may produce compatibility Mouse Events after pointerup. Suppress
  // them in the non-mouse pointerdown handler, rather than double-fire.
  function isLegacyTouch(e){return e.sourceCapabilities?.firesTouchEvents;}
  doc.addEventListener('mousedown',e=>{
    if(isLegacyTouch(e)||!active()||(!LOCKED()&&!onCanvas(e)))return;
    if(e.button===0&&!LOCKED()&&(released||(!rejected&&canvas.requestPointerLock))){
      released=false;request();return;
    }
    if(released)return;
    if(e.button===1){e.preventDefault();tap('KeyQ');return;}
    if(e.button===2){e.preventDefault();mouseGuard=true;press('KeyK');return;}
    if(e.button!==0)return;
    if(LOCKED())press('KeyJ');
    else mouseDrag={...point(e),total:0};
  });
  doc.addEventListener('mousemove',e=>{
    if(isLegacyTouch(e)||!active()||released)return;
    if(LOCKED()){look(e.movementX||0,e.movementY||0);return;}
    if(mouseDrag)moveDrag(mouseDrag,e);
    else if(onCanvas(e)&&rejected&&mouse)look(e.clientX-mouse.x,e.clientY-mouse.y);
    mouse=onCanvas(e)?point(e):null;
  });
  doc.addEventListener('mouseup',e=>{
    if(isLegacyTouch(e))return;
    if(e.button===2){mouseGuard=false;if(penGuard===null)release('KeyK');return;}
    if(e.button!==0)return;
    const d=mouseDrag;mouseDrag=null;
    if(d&&d.total+Math.hypot(e.clientX-d.x,e.clientY-d.y)<=6
      &&active()&&!released&&!LOCKED())tap('KeyJ');
    release('KeyJ');
  },true);
  canvas.addEventListener('pointerdown',e=>{
    if(!active()||e.pointerType==='mouse')return;
    e.preventDefault();
    if(e.button===1){tap('KeyQ');return;}
    if(e.button===2){penGuard=e.pointerId;press('KeyK');return;}
    if(drag||(e.button!==0&&e.pointerType!=='touch'))return;
    released=false;
    drag={id:e.pointerId,...point(e),total:0};
    try{canvas.setPointerCapture(e.pointerId);}catch{}
  });
  canvas.addEventListener('pointermove',e=>{
    if(active()&&!LOCKED()&&!released&&drag?.id===e.pointerId)moveDrag(drag,e);
  });
  const stop=e=>{
    if(e.pointerType==='mouse')return;
    if(penGuard===e.pointerId){penGuard=null;if(!mouseGuard)release('KeyK');}
    if(drag?.id!==e.pointerId)return;
    if(e.type==='pointerup'&&drag.total+Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<=6
      &&active()&&!released&&!LOCKED())tap('KeyJ');
    drag=null;
  };
  canvas.addEventListener('pointerup',stop);
  canvas.addEventListener('pointercancel',stop);
  canvas.addEventListener('lostpointercapture',stop);
  canvas.addEventListener('pointerleave',()=>{mouse=null;});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  return {start,leave,clear};
}
