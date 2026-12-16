export const liquidDuration=220
export const liquidEasing='cubic-bezier(.22,.61,.36,1)'
type Box={x:number;y:number;width:number;height:number}

// The link's final box is already laid out. Animate just the inverse transform,
// including interrupted moves, so stretching a pill does not reflow the header.
export function liquidFrames(from:Box,to:Box):Keyframe[]{
 const stretch=Math.min(18,Math.abs(to.x-from.x)*.12)
 const dx=from.x+from.width/2-to.x-to.width/2
 const dy=from.y+from.height/2-to.y-to.height/2
 return Array.from({length:13},(_,i)=>{
  const p=i/12,s=Math.sin(Math.PI*p)
  const sx=(from.width+(to.width-from.width)*p+stretch*s)/Math.max(1,to.width)
  const sy=(from.height+(to.height-from.height)*p)*(1-.08*s)/Math.max(1,to.height)
  return {offset:p,transform:`translate3d(${dx*(1-p)}px,${dy*(1-p)}px,0) scale(${sx},${sy})`}
 })
}
