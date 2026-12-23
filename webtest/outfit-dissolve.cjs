'use strict';
;(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PM2OutfitDissolve=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const BASE_COLORS=Object.freeze(['navy','white','pink']);
 const OUTFIT_BASE_FILE_RE=/^(1[0-7])_(medium|heavy)_base\.png$/;
 const OUTFIT_BASE_COLOR_FILE_RE=/^(navy|white|pink)\/((1[0-7])_(medium|heavy)_base\.png)$/;
 const OUTFIT_EXP_ROUTE_RE=/^([a-z0-9-]+)\/((1[0-7])_(medium|heavy)_base\.png)$/;
 // Canonical 4x4 Bayer ordered-dither threshold matrix (values 0..15).
 const BAYER_4X4=Object.freeze([
   0,  8,  2, 10,
  12,  4, 14,  6,
   3, 11,  1,  9,
  15,  7, 13,  5
 ]);
 const DEFAULT_TIMING=Object.freeze({
  fadeOutMs:360,
  holdMs:100,
  fadeInMs:360,
  fallbackMs:420
 });
 const ROOM_PHASES=Object.freeze(['plan','wardrobe','season-wardrobe']);

 function isValidBaseColor(color){
  return typeof color==='string'&&BASE_COLORS.includes(color);
 }

 function isValidBaseFilename(name){
  return typeof name==='string'&&OUTFIT_BASE_FILE_RE.test(name);
 }

 function isValidBaseRoutePath(relPath){
  if(typeof relPath!=='string')return false;
  return OUTFIT_BASE_FILE_RE.test(relPath)||OUTFIT_BASE_COLOR_FILE_RE.test(relPath);
 }

 function isValidExpansionRoutePath(relPath,allowedIds){
  if(typeof relPath!=='string')return false;
  const m=OUTFIT_EXP_ROUTE_RE.exec(relPath);
  if(!m)return false;
  if(allowedIds&&typeof allowedIds.has==='function')return allowedIds.has(m[1]);
  if(Array.isArray(allowedIds))return allowedIds.includes(m[1]);
  return true;
 }

 function baseSpriteUrl(age,form,color){
  const clampedAge=Math.max(10,Math.min(17,Math.floor(Number.isFinite(Number(age))?Number(age):10)));
  const safeForm=form==='heavy'?'heavy':'medium';
  const fname=clampedAge+'_'+safeForm+'_base.png';
  if(isValidBaseColor(color))return '/local-outfit-base/'+color+'/'+fname;
  return '/local-outfit-base/'+fname;
 }

 function bayerThreshold(x,y,reverse){
  const v=BAYER_4X4[((y&3)<<2)|(x&3)];
  return reverse?(15-v):v;
 }

 function sampleDissolvePhase(elapsedMs,hasBase,timing){
  const cfg=Object.assign({},DEFAULT_TIMING,timing||{});
  const t=Math.max(0,Number(elapsedMs)||0);
  if(hasBase){
   const t1=cfg.fadeOutMs;
   const t2=t1+cfg.holdMs;
   const t3=t2+cfg.fadeInMs;
   if(t<t1){
    const progress=t1>0?Math.min(1,t/t1):1;
    return {phase:'fade-out',from:'old',to:'base',progress,step:Math.min(15,Math.floor(progress*16)),reverse:false,done:false};
   }
   if(t<t2){
    const progress=cfg.holdMs>0?Math.min(1,(t-t1)/cfg.holdMs):1;
    return {phase:'hold',from:'base',to:'base',progress,step:16,reverse:false,done:false};
   }
   if(t<t3){
    const progress=cfg.fadeInMs>0?Math.min(1,(t-t2)/cfg.fadeInMs):1;
    return {phase:'fade-in',from:'base',to:'new',progress,step:Math.min(15,Math.floor(progress*16)),reverse:true,done:false};
   }
   return {phase:'done',from:'new',to:'new',progress:1,step:16,reverse:true,done:true};
  }
  const tf=cfg.fallbackMs;
  if(t<tf){
   const progress=tf>0?Math.min(1,t/tf):1;
   return {phase:'cross-dissolve',from:'old',to:'new',progress,step:Math.min(15,Math.floor(progress*16)),reverse:false,done:false};
  }
  return {phase:'done',from:'new',to:'new',progress:1,step:16,reverse:false,done:true};
 }

 // Direct 420ms cross-dissolve decision for a portrait transition.
 // ruleDirect = Journey.shouldUseDirectDissolve(prevMeta,nextMeta) (data-driven:
 // source/target directDissolve, or either side is the base underwear).
 // Also direct when the base underwear sprite for this slot is unavailable.
 function shouldUseDirectDissolve(prevMeta,nextMeta,opts){
  const o=opts||{};
  if(o.hasBase===false)return true;
  if(o.ruleDirect===true)return true;
  const isBase=m=>!!m&&(m.kind==='base'||(typeof m.outfitKey==='string'&&m.outfitKey.indexOf('base:')===0));
  if(isBase(prevMeta)||isBase(nextMeta))return true;
  if(prevMeta&&prevMeta.directDissolve===true)return true;
  if(nextMeta&&nextMeta.directDissolve===true)return true;
  return false;
 }

 // Integer placement on the shared composite canvas.
 // Horizontal: align sprite centres with floor(w/2), so the offset equals
 // floor((dstW-srcW)/2) whenever dst and src widths share parity (Phase 2
 // std_canvas_per_slot is parity-matched to the base) and never drifts by 1px
 // when parity differs. Vertical: bottom aligned (oy=dstH-srcH); Phase 2 slots
 // share the base height, so the head stays locked at y=0.
 function alignOffsetX(dstW,srcW){
  return Math.floor(dstW/2)-Math.floor(srcW/2);
 }
 function alignOffsetY(dstH,srcH){
  return dstH-srcH;
 }
 // On-stage left edge for a canvas of the given width, consistent with alignOffsetX.
 function stageLeft(centerX,width){
  return Math.round(centerX)-Math.floor(width/2);
 }
 function placementOf(pic,dstW,dstH){
  return {ox:alignOffsetX(dstW,pic.width),oy:alignOffsetY(dstH,pic.height)};
 }
 // Place a sprite RGBA buffer onto target (dstW x dstH): centre-x (parity safe), bottom-y.
 // Copies exact straight-alpha (R,G,B,A) bytes, including semi-transparent 0<A<255.
 function normalizeRgba(pic,dstW,dstH){
  if(!pic||!pic.rgba)return new Uint8ClampedArray(dstW*dstH*4);
  if(pic.width===dstW&&pic.height===dstH)return pic.rgba;
  const out=new Uint8ClampedArray(dstW*dstH*4);
  const ox=alignOffsetX(dstW,pic.width);
  const oy=alignOffsetY(dstH,pic.height);
  const src=pic.rgba;
  for(let y=0;y<pic.height;y++){
   const dy=y+oy;
   if(dy<0||dy>=dstH)continue;
   for(let x=0;x<pic.width;x++){
    const dx=x+ox;
    if(dx<0||dx>=dstW)continue;
    const si=(y*pic.width+x)*4;
    const di=(dy*dstW+dx)*4;
    out[di]=src[si];out[di+1]=src[si+1];out[di+2]=src[si+2];out[di+3]=src[si+3];
   }
  }
  return out;
 }

 // Composite two same-sized RGBA buffers using a 4x4 Bayer threshold step in [0..16].
 // Each output pixel is an exact 4-byte copy of the winning source pixel (straight alpha,
 // no premultiply, no alpha clamp), so sheer pixels 0<A<255 keep their original RGBA.
 // step=0 => 100% fromRgba; step=16 => 100% toRgba; step=k => k/16 pixels from toRgba.
 function compositeBayerRgba(fromRgba,toRgba,width,height,step,outRgba,reverse){
  const clampedStep=Math.max(0,Math.min(16,Math.floor(Number(step)||0)));
  const totalBytes=width*height*4;
  const out=outRgba&&outRgba.length===totalBytes?outRgba:new Uint8ClampedArray(totalBytes);
  if(clampedStep<=0){
   out.set(fromRgba.subarray(0,totalBytes));
   return out;
  }
  if(clampedStep>=16){
   out.set(toRgba.subarray(0,totalBytes));
   return out;
  }
  const rev=!!reverse;
  const canUse32=(fromRgba.byteOffset&3)===0&&(toRgba.byteOffset&3)===0&&(out.byteOffset&3)===0;
  if(canUse32){
   const f32=new Uint32Array(fromRgba.buffer,fromRgba.byteOffset,width*height);
   const t32=new Uint32Array(toRgba.buffer,toRgba.byteOffset,width*height);
   const o32=new Uint32Array(out.buffer,out.byteOffset,width*height);
   for(let y=0;y<height;y++){
    const rowOff=y*width;
    const bRow=(y&3)<<2;
    for(let x=0;x<width;x++){
     const v=BAYER_4X4[bRow|(x&3)];
     const thresh=rev?(15-v):v;
     const idx=rowOff+x;
     o32[idx]=thresh<clampedStep?t32[idx]:f32[idx];
    }
   }
   return out;
  }
  for(let y=0;y<height;y++){
   const rowOff=y*width;
   const bRow=(y&3)<<2;
   for(let x=0;x<width;x++){
    const v=BAYER_4X4[bRow|(x&3)];
    const thresh=rev?(15-v):v;
    const bi=(rowOff+x)*4;
    const src=thresh<clampedStep?toRgba:fromRgba;
    out[bi]=src[bi];out[bi+1]=src[bi+1];out[bi+2]=src[bi+2];out[bi+3]=src[bi+3];
   }
  }
  return out;
 }

 // Build the resting display for a portrait: when any layer of the transition used a
 // different canvas (e.g. Phase 2 std canvas vs narrower base underwear), draw the
 // portrait onto the shared composite canvas with the same integer placement used by
 // the transition frames. Returns the pic itself when it already fills the canvas.
 function composeSettledPic(pic,layers){
  if(!pic||!pic.rgba)return pic;
  let W=pic.width,H=pic.height;
  for(const l of (layers||[])){if(l&&l.width>0&&l.height>0){W=Math.max(W,l.width);H=Math.max(H,l.height);}}
  if(W===pic.width&&H===pic.height)return pic;
  return {width:W,height:H,rgba:normalizeRgba(pic,W,H),sourceWidth:pic.width,sourceHeight:pic.height};
 }
 function shouldTriggerDissolve(prevMeta,nextMeta,opts){
  if(opts&&opts.disabled)return false;
  if(!prevMeta||!nextMeta)return false;
  if(prevMeta.pose!=='standing'||nextMeta.pose!=='standing')return false;
  const prevKey=prevMeta.outfitKey!==undefined?prevMeta.outfitKey:prevMeta.outfitId;
  const nextKey=nextMeta.outfitKey!==undefined?nextMeta.outfitKey:nextMeta.outfitId;
  if(prevKey===nextKey)return false;
  if(prevMeta.age!==nextMeta.age||prevMeta.form!==nextMeta.form)return false;
  const samePhase=prevMeta.phase===nextMeta.phase;
  const bothRoom=ROOM_PHASES.includes(prevMeta.phase)&&ROOM_PHASES.includes(nextMeta.phase);
  return samePhase||bothRoom;
 }

 return {
  BASE_COLORS,
  OUTFIT_BASE_FILE_RE,
  OUTFIT_BASE_COLOR_FILE_RE,
  OUTFIT_EXP_ROUTE_RE,
  BAYER_4X4,
  DEFAULT_TIMING,
  ROOM_PHASES,
  isValidBaseColor,
  isValidBaseFilename,
  isValidBaseRoutePath,
  isValidExpansionRoutePath,
  baseSpriteUrl,
  bayerThreshold,
  shouldUseDirectDissolve,
  alignOffsetX,
  alignOffsetY,
  stageLeft,
  placementOf,
  composeSettledPic,
  sampleDissolvePhase,
  normalizeRgba,
  compositeBayerRgba,
  shouldTriggerDissolve
 };
});
