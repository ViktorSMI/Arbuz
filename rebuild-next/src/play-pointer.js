// Desktop uses the browser's cursor capture. A browser that declines capture
// can still look with a mouse over the canvas; touch uses a drag. A drag is
// not a click-to-attack.
export function bindPlayPointer(doc,canvas,{active,look,press,release,tap}){
  let drag=null, mouse=null, released=false, rejected=false, requesting=false, wasLocked=false;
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
  function start(desktop){
    drag=mouse=null;released=false;
    if(desktop)request();
  }
  function leave(){
    drag=mouse=null;released=true;release('KeyJ');release('KeyK');
    if(LOCKED())doc.exitPointerLock?.();
  }
  doc.addEventListener('pointerlockchange',()=>{
    const now=LOCKED();
    if(wasLocked&&!now){released=true;release('KeyJ');release('KeyK');}
    if(now)released=false;
    wasLocked=now;requesting=false;mouse=null;
  });
  doc.addEventListener('pointerlockerror',()=>{requesting=false;rejected=true;mouse=null;});
  doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&active())leave();});
  doc.addEventListener('mousemove',e=>{
    if(active()&&LOCKED()&&!released)look(e.movementX||0,e.movementY||0);
  });
  canvas.addEventListener('pointerdown',e=>{
    if(!active())return;
    if(e.button===1){e.preventDefault();tap('KeyQ');return;}
    if(e.button===2){e.preventDefault();press('KeyK');return;}
    if(e.button!==0&&e.pointerType!=='touch')return;
    if(LOCKED()){press('KeyJ');return;}
    const isMouse=e.pointerType==='mouse';
    // A recapture click only returns the viewpoint to the game.
    if(isMouse&&(released||(!rejected&&canvas.requestPointerLock))){
      released=false;request();return;
    }
    released=false;
    drag={id:e.pointerId,type:e.pointerType,x:e.clientX,y:e.clientY,total:0};
    try{canvas.setPointerCapture(e.pointerId);}catch{}
  });
  canvas.addEventListener('pointermove',e=>{
    if(!active()||LOCKED()||released)return;
    if(drag&&drag.id===e.pointerId){
      const x=e.clientX-drag.x,y=e.clientY-drag.y;
      drag.x=e.clientX;drag.y=e.clientY;drag.total+=Math.hypot(x,y);
      if(drag.total>6)look(x,y);
    }else if(e.pointerType==='mouse'&&rejected&&mouse){
      look(e.clientX-mouse.x,e.clientY-mouse.y);
    }
    if(e.pointerType==='mouse')mouse={x:e.clientX,y:e.clientY};
  });
  const stop=e=>{
    if(e.button===1&&e.type!=='pointercancel')return;
    if(e.button===2||e.type==='pointercancel')release('KeyK');
    if(e.button===2&&e.type!=='pointercancel')return;
    if(drag&&drag.id===e.pointerId){
      if(e.type==='pointerup'&&drag.total<=6&&active())tap('KeyJ');
      drag=null;
    }
    release('KeyJ');
  };
  canvas.addEventListener('pointerup',stop);
  canvas.addEventListener('pointercancel',stop);
  canvas.addEventListener('lostpointercapture',stop);
  canvas.addEventListener('pointerleave',()=>{mouse=null;});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  return {start,leave,clear(){drag=mouse=null;release('KeyJ');release('KeyK');}};
}
