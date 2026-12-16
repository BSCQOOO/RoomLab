import * as T from 'three'
import {pointInRoom, type Room} from '../editor/geometry'
import type {Opening, Wall} from '../models/project'

const glazing = new Set(['window', 'floorWindow', 'bay'])
// One oblique, low-angle afternoon key and a weaker reflected fill.
export const afternoonLight = {
 exposure:.72, background:'#eee5da', skyIntensity:.465,
 sunColor:'#ffe0bb', sunIntensity:2.90, fillSky:'#f5ebdb',
 fillGround:'#a9866b', fillIntensity:.15, groundShadow:'#594435',
} as const
const sunRise=.66, sunSkew=.31
const defaultSource = new T.Vector3(-.81, sunRise, -.59).normalize()

/** Direction *towards* the light. A design preview, not a solar/time/location model. */
export function daylightSource(walls: readonly Wall[], openings: readonly Opening[], rooms: readonly Room[]) {
 const byId = new Map(walls.map(w => [w.id, w]))
 const candidates: {x: number; z: number; weight: number}[] = []
 for (const o of openings) {
  const w = byId.get(o.wallId)
  if (!w || !glazing.has(o.kind)) continue
  const dx = w.end.x-w.start.x, dz = w.end.y-w.start.y, length = Math.hypot(dx,dz)
  if (length < 1 || o.width <= 0) continue
  const a = Math.max(0, o.offset-o.width/2), b = Math.min(length, o.offset+o.width/2)
  if (b <= a) continue
  const t = (a+b)/(2*length), x = w.start.x+t*dx, z = w.start.y+t*dz
  const nx = -dz/length, nz = dx/length, step = Math.max(1, w.thickness/2+1)
  const inside = (sign: number) => rooms.some(r => pointInRoom({x:x+sign*step*nx, y:z+sign*step*nz},r))
  const plus = inside(1), minus = inside(-1)
  if (plus === minus) continue // interior partition or no closed room on either side
  const sign = plus ? -1 : 1
  candidates.push({x:nx*sign,z:nz*sign,weight:(b-a)*(o.kind === 'floorWindow' ? 2.1 : 1.3)})
 }
 if (!candidates.length) return defaultSource.clone()
 // Do not average opposite facades into a zero vector or produce two competing keys.
 const score = (n: typeof candidates[number]) => candidates.reduce((v,c)=>v+c.weight*Math.max(0,n.x*c.x+n.z*c.z),0)
 const best = candidates.map(n=>({...n,score:score(n)})).sort((a,b)=>b.score-a.score||a.x-b.x||a.z-b.z)[0]
 // An oblique incidence reveals frame thickness and creates a readable shadow direction.
 return new T.Vector3(best.x-sunSkew*best.z, sunRise, best.z+sunSkew*best.x).normalize()
}

export function fitDaylightShadow(light: T.DirectionalLight, bounds: T.Box3, resolution: number) {
 const camera = light.shadow.camera
 const radius = Math.max(.2,bounds.getBoundingSphere(new T.Sphere()).radius)
 // Set the light camera's view before projecting all 8 corners in its actual basis.
 light.updateMatrixWorld(); light.target.updateMatrixWorld()
 light.shadow.updateMatrices(light)
 const lightBox = new T.Box3(), p = new T.Vector3()
 for (const x of [bounds.min.x,bounds.max.x]) for (const y of [bounds.min.y,bounds.max.y]) for (const z of [bounds.min.z,bounds.max.z])
  lightBox.expandByPoint(p.set(x,y,z).applyMatrix4(camera.matrixWorldInverse))
 // Reserve depth for the shadow projected beyond the walls onto the studio floor.
 const pad = Math.max(.22,radius*.08), zPad = Math.max(.6,radius*.25)
 camera.left=lightBox.min.x-pad; camera.right=lightBox.max.x+pad
 camera.bottom=lightBox.min.y-pad; camera.top=lightBox.max.y+pad
 const lightUp=Math.abs(camera.getWorldDirection(new T.Vector3()).y)
 const groundReach=(bounds.max.y-bounds.min.y+.15)/Math.max(.25,lightUp)
 camera.near=Math.max(.025,-lightBox.max.z-zPad); camera.far=Math.max(camera.near+.1,-lightBox.min.z+Math.max(zPad,groundReach))
 camera.updateProjectionMatrix()
 const texel=Math.max(camera.right-camera.left,camera.top-camera.bottom)/Math.max(1,resolution)
 light.shadow.normalBias=T.MathUtils.clamp(texel*.60,.0015,.012)
 light.shadow.bias=-.00008
}

/** A broad sky/window reflection, used by the real-time preview; the DirectionalLight
 * remains the only hard sun source. Values are linear HDR radiance, not display RGB. */
export function createDaylightSky(source: T.Vector3 = defaultSource) {
 const width=256,height=128,data=new Float32Array(width*height*4)
 const key=source.clone().normalize()
 for(let y=0;y<height;y++){
  const lat=((y+.5)/height-.5)*Math.PI, sy=Math.sin(lat), radial=Math.cos(lat)
  for(let x=0;x<width;x++){
   const longitude=((x+.5)/width-.5)*2*Math.PI, sx=radial*Math.cos(longitude),sz=radial*Math.sin(longitude)
   const window=Math.pow(Math.max(0,sx*key.x+sy*key.y+sz*key.z),11)*3.9
   const upper=Math.max(0,sy), ground=Math.max(0,-sy),i=(y*width+x)*4
   data[i]=.31+upper*.45-ground*.10+window
   data[i+1]=.29+upper*.45-ground*.11+window*.92
   data[i+2]=.27+upper*.47-ground*.12+window*.80;data[i+3]=1
  }
 }
 const sky=new T.DataTexture(data,width,height,T.RGBAFormat,T.FloatType)
 sky.mapping=T.EquirectangularReflectionMapping;sky.minFilter=sky.magFilter=T.LinearFilter
 sky.colorSpace=T.LinearSRGBColorSpace;sky.needsUpdate=true
 return sky
}
