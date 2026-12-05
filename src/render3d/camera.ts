import * as T from 'three'
export type ViewAngle='iso'|'top'
export const orbitLimits={min:Math.PI/9,max:Math.PI/4,initial:Math.PI/6}
export const topPolar=.0001
// A fixed, world-space orthographic envelope: no per-azimuth rescaling.
export function viewExtent(bounds:T.Box3,aspect:number,view:ViewAngle){
 const size=bounds.getSize(new T.Vector3()),a=Math.max(.01,aspect)
 const radius=Math.hypot(size.x,size.z)*.5,halfY=size.y*.5
 const x=view==='top'?size.x*.5:radius
 const y=view==='top'?size.z*.5+halfY*topPolar:Math.hypot(radius,halfY)
 return Math.max(.25,x/a,y)*1.13
}
export function setFrustum(camera:T.OrthographicCamera,bounds:T.Box3,aspect:number,view:ViewAngle){
 const h=viewExtent(bounds,aspect,view)
 camera.left=-h*aspect;camera.right=h*aspect;camera.top=h;camera.bottom=-h;camera.updateProjectionMatrix()
}
export function positionCamera(camera:T.OrthographicCamera,target:T.Vector3,span:number,view:ViewAngle){
 const polar=view==='top'?topPolar:orbitLimits.initial,azimuth=view==='top'?0:Math.PI/6
 camera.position.copy(target).add(new T.Vector3().setFromSphericalCoords(span*3.5,polar,azimuth))
 camera.lookAt(target);camera.updateMatrixWorld(true)
}
