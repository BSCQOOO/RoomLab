import * as T from 'three'
export type ViewAngle='iso'|'top'
export const orbitLimits={min:Math.PI/9,max:Math.PI/4,initial:Math.PI/6}
export const topPolar=.0001
// Locked, north-up orthographic view. Fit in world space without stretching.
export function viewExtent(bounds:T.Box3,aspect:number){
 const size=bounds.getSize(new T.Vector3())
 return Math.max(.25,size.x*.5/Math.max(.01,aspect),size.z*.5+size.y*.5*topPolar)*1.13
}
export function setFrustum(camera:T.OrthographicCamera,bounds:T.Box3,aspect:number){
 const h=viewExtent(bounds,aspect)
 camera.left=-h*aspect;camera.right=h*aspect;camera.top=h;camera.bottom=-h;camera.updateProjectionMatrix()
}
export function positionCamera(camera:T.OrthographicCamera,target:T.Vector3,span:number){
 camera.position.copy(target).add(new T.Vector3().setFromSphericalCoords(span*3.5,topPolar,0))
 camera.lookAt(target);camera.updateMatrixWorld(true)
}

// The free-view camera is separate from the locked top camera.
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

/** Follow the current orbit target, not the original model centre. Preserve
 * intentional zoom when returning from portrait, including after panning. */
export function resizePerspective(camera:T.PerspectiveCamera,bounds:T.Box3,aspect:number,target:T.Vector3){
 const offset=camera.position.clone().sub(target)
 const scale=perspectiveDistance(bounds,aspect)/perspectiveDistance(bounds,camera.aspect)
 camera.position.copy(target).addScaledVector(offset,scale)
 camera.aspect=aspect
 camera.far=Math.max(100,perspectiveDistance(bounds,aspect)*12,camera.position.distanceTo(target)*3)
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
}
