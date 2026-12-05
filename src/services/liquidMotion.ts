export const liquidDuration=220
export const liquidEasing='cubic-bezier(.22,.61,.36,1)'
// A single interpolation of position with a short stretch envelope; no overshoot or pause.
export function liquidFrames(from:{x:number;y:number;width:number;height:number},to:{x:number;y:number;width:number;height:number}):Keyframe[]{
 const travel=Math.abs(to.x-from.x),stretch=Math.min(18,travel*.12)
 return Array.from({length:13},(_,i)=>{
  const p=i/12,s=Math.sin(Math.PI*p),w=from.width+(to.width-from.width)*p+stretch*s
  const center=from.x+from.width/2+(to.x+to.width/2-from.x-from.width/2)*p
  return {offset:p,left:(center-w/2)+'px',top:(from.y+(to.y-from.y)*p)+'px',width:w+'px',height:(from.height+(to.height-from.height)*p)+'px',transform:'scaleY('+(1-.08*s)+')'}
 })
}
