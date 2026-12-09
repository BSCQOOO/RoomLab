import * as T from 'three'
export type ViewAngle='iso'|'top'|'section'
export const sectionPolar = T.MathUtils.degToRad(16)
export const orbitLimits={min:Math.PI/9,max:Math.PI/4,initial:Math.PI/6}
export const topPolar=.0001
// A fixed, world-space orthographic envelope: no per-azimuth rescaling.
export function viewExtent(bounds:T.Box3,aspect:number,view:ViewAngle){
 const size=bounds.getSize(new T.Vector3()),a=Math.max(.01,aspect)
 // With north at the top of the sheet, X projects horizontally. The projected
 // height is the sum of the vertical and plan-depth components of the box.
 if (view === 'section') {
  const projectedHeight = size.z * Math.cos(sectionPolar) + size.y * Math.sin(sectionPolar)
  return Math.max(.25, size.x / a / 2, projectedHeight / 2) * 1.10
 }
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
 const polar=view==='top'?topPolar:view==='section'?sectionPolar:orbitLimits.initial,azimuth=view==='iso'?Math.PI/6:0
 camera.position.copy(target).add(new T.Vector3().setFromSphericalCoords(span*3.5,polar,azimuth))
 camera.lookAt(target);camera.updateMatrixWorld(true)
}

// The free-view camera is separate from the locked architectural camera.
// Bounding sphere guarantees a complete initial view at all permitted elevations.
export const perspectiveFov=32
export type ModelCamera=T.OrthographicCamera|T.PerspectiveCamera
export function perspectiveDistance(bounds:T.Box3,aspect:number){
 const radius=Math.max(.25,bounds.getBoundingSphere(new T.Sphere()).radius)
 const vertical=T.MathUtils.degToRad(perspectiveFov*.5),horizontal=Math.atan(Math.tan(vertical)*Math.max(.01,aspect))
 return radius/Math.sin(Math.min(vertical,horizontal))*1.12
}
export function fitPerspective(camera:T.PerspectiveCamera,bounds:T.Box3,aspect:number){
 const center=bounds.getCenter(new T.Vector3()),distance=perspectiveDistance(bounds,aspect),radius=bounds.getBoundingSphere(new T.Sphere()).radius
 camera.fov=perspectiveFov;camera.aspect=aspect;camera.zoom=1;camera.near=Math.max(.01,radius*.015);camera.far=Math.max(100,distance*10+radius*8)
 camera.position.copy(center).add(new T.Vector3().setFromSphericalCoords(distance,orbitLimits.initial,Math.PI/6))
 camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
}
