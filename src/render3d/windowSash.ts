import * as T from 'three'

// All dimensions are in metres. One local frame carries glazing, stiles and rails
// together when a casement swings or two leaves pass on parallel tracks.
export function windowSash(width: number, height: number, frame: T.Material, glass: T.Material, id: string, lights = 1) {
 const sash = new T.Group()
 const stile = Math.min(.032, width*.16, height*.16)
 const depth = .042
 function part(x: number, y: number, w: number, h: number, d: number, material: T.Material, kind: string) {
  const mesh = new T.Mesh(new T.BoxGeometry(w,h,d),material)
  mesh.position.set(x,y,0)
  mesh.castShadow = material !== glass
  mesh.receiveShadow = true
  mesh.userData = {kind,id}
  sash.add(mesh)
 }
 part(stile/2,height/2,stile,height,depth,frame,'window-leaf')
 part(width-stile/2,height/2,stile,height,depth,frame,'window-leaf')
 const clear = width-2*stile
 for (const y of [stile/2,height-stile/2]) part(width/2,y,clear,stile,depth,frame,'window-leaf')
 for (let i=1;i<lights;i++) part(stile+clear*i/lights,height/2,.026,height-2*stile,depth,frame,'window-mullion')
 part(width/2,height/2,clear,height-2*stile,.008,glass,'glass')
 return sash
}
