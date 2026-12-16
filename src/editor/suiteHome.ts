import type {OpeningKind, Point} from '../models/project'
import type {HomeTemplate, OpeningSpec, RoomSpec, Use} from './wholeHomeTemplates'

/**
 * A wide-frontage apartment, in cm. First size the two sleeping wings, wet cores
 * and entrance recess. Solve the depth from the remaining area instead of scaling
 * doors, cupboards or circulation strips up with the flat.
 */
export function suiteHomeSpec(area:number, seed:number, variant:number, next:()=>number) {
 const t = (area - 128) / 92
 const study = variant === 1
 const eastBath = variant === 2
 const extraStudy = eastBath && area >= 168
 const mirrored = next() < .5
 const size = (start:number, growth:number, jitter=10) =>
  Math.round((start + growth*t + (next()-.5)*jitter) / 5)*5
 const suite = size(study ? 425 : 405, 85, 18)
 const east = size(eastBath ? 350 : 315, 70, 14)
 const service = size(eastBath ? 188 : 214, 38)
 const foyer = size(186, 57, 20)
 const galley = size(283, 68, 18)
 const width = suite + service + foyer + galley + east
 const diningEnd = width - east
 const kitchenX = diningEnd - galley
 const hall = size(138, 14)
 const recess = size(variant === 0 ? 55 : 78, 14, 20)
 const entryEnd = size(207, 27)
 const kitchenY = size(298, 72)
 const studyW = extraStudy ? size(273, 46) : 0
 const mediaWall = diningEnd - studyW, front = mediaWall - suite
 // At the study recess, align the balcony returns to the two bounding
 // partitions instead of leaving a pair of 1–2 cm slivers in the drawing.
 const nominalBalcony = size(378, 84, 26)
 const balconyW = extraStudy ? front : Math.min(front-120,nominalBalcony)
 const balconyD = size(132, 28)
 const depth = (area*10000 + recess*foyer - balconyW*balconyD) / width
 const rooms:RoomSpec[] = [], openings:OpeningSpec[] = []
 const point = (x:number, y:number):Point => ({x:mirrored ? width-x : x, y})
 function room(name:string, use:Use, outline:number[][], x:number, y:number, privateTo?:string) {
  const polygon = outline.map(([a,b])=>point(a,b))
  const spec:RoomSpec = {name, use, inside:point(x,y), polygon:mirrored ? polygon.reverse() : polygon}
  if (privateTo) spec.privateTo = privateTo
  rooms.push(spec)
  return spec
 }
 function box(name:string, use:Use, x:number, y:number, right:number, bottom:number, owner?:string) {
  if (right <= x || bottom <= y) throw Error('房间尺寸无效：'+name)
  return room(name,use,[[x,y],[right,y],[right,bottom],[x,bottom]],(x+right)/2,(y+bottom)/2,owner)
 }
 function port(from:string|null, to:string, x:number, y:number, width:number, kind:OpeningKind='swing') {
  openings.push({from, to, ...point(x,y), width, kind})
 }
 const windowAt = (name:string,x:number,y:number,w:number)=>port(null,name,x,y,w,'window')
 const entry='玄关', living='客餐厅', kitchen='厨房', bedroom='主卧', westHall='卧室过厅', eastHall='客房过厅'
 const westCore = eastBath ? '洗衣房' : '公卫', eastCore = eastBath ? '公卫' : '洗衣房'
 const eastEnd = study ? '书房' : '第四卧室'

 // Recessed entry connects directly to the dining area. The serving door is
 // either in the entry or on the dining side, never through a private room.
 box(entry,'circulation',suite+service,recess,kitchenX,entryEnd)
 port(null,entry,kitchenX-foyer/2,recess,98)
 port(entry,living,kitchenX-foyer/2,entryEnd,Math.min(foyer-30,150),'opening')
 box(kitchen,'kitchen',kitchenX,0,diningEnd,kitchenY)
 windowAt(kitchen,kitchenX+galley/2,0,Math.min(158,galley*.56))
 if (study) port(entry,kitchen,kitchenX,(recess+entryEnd)/2,90)
 else port(living,kitchen,kitchenX+galley*.38,kitchenY,90)

 // A short passage serves the secondary bedroom, service room and suite.
 // Both dressing room and private bath open ONLY into the primary bedroom.
 const bedroomEnd = Math.max(entryEnd+114, size(323, 93, 27))
 const privateY = bedroomEnd + size(205, 37, 16)
 const wetW = size(214, 36)
 const passageEnd = privateY + 150
 box('次卧','bedroom',0,0,suite,bedroomEnd).bedroomType = 'double'
 windowAt('次卧',suite*.47,0,162)
 box(westCore, eastBath ? 'laundry' : 'bathroom',suite,0,suite+service,entryEnd)
 windowAt(westCore,suite+service*.56,0,84)
 box('主卫','bathroom',0,bedroomEnd,wetW,privateY,bedroom)
 box('衣帽间','closet',wetW,bedroomEnd,suite,privateY,bedroom)
 box(bedroom,'bedroom',0,privateY,suite,depth).bedroomType = 'suite'
 windowAt('主卫',0,(bedroomEnd+privateY)/2,80)
 windowAt(bedroom,suite*.5,depth,Math.min(suite*.61,220))
 port(bedroom,'主卫',wetW*.53,privateY,80)
 port(bedroom,'衣帽间',wetW+(suite-wetW)*.44,privateY,84,'opening')
 box(westHall,'circulation',suite,entryEnd,suite+hall,passageEnd)
 port(living,westHall,suite+hall,bedroomEnd+88,132,'opening')
 port(westHall,westCore,suite+hall/2,entryEnd,78)
 port(westHall,'次卧',suite,bedroomEnd-57,84)
 port(westHall,bedroom,suite,privateY+94,86)

 // The other wing shares a compact landing, freeing both main façades for
 // bedroom windows. The outer wet room has its own exterior window.
 const wetDepth = size(eastBath ? 208 : 156, 38)
 const wetWidth = size(eastBath ? 210 : 165, 30)
 const landingEnd = width-wetWidth
 const upperEnd = Math.max(kitchenY,Math.round((depth-wetDepth)*(.46+next()*.05)/5)*5)
 const lowerStart = upperEnd+wetDepth
 const doorX = (diningEnd+landingEnd)/2
 box('第三卧室','bedroom',diningEnd,0,width,upperEnd).bedroomType = 'compact'
 box(eastHall,'circulation',diningEnd,upperEnd,landingEnd,lowerStart)
 box(eastCore,eastBath ? 'bathroom' : 'laundry',landingEnd,upperEnd,width,lowerStart)
 const eastRoom=box(eastEnd,study ? 'study' : 'bedroom',diningEnd,lowerStart,width,depth)
 if(!study)eastRoom.bedroomType='guest'
 port(living,eastHall,diningEnd,upperEnd+wetDepth/2,110,'opening')
 port(eastHall,'第三卧室',doorX,upperEnd,84)
 port(eastHall,eastEnd,doorX,lowerStart,84)
 port(eastHall,eastCore,landingEnd,upperEnd+wetDepth/2,78)
 windowAt(eastCore,width,upperEnd+wetDepth*.5,78)
 windowAt('第三卧室',width-east*.5,0,155)
 windowAt(eastEnd,width-east*.5,depth,165)

 // In the widest family option the south façade can accommodate a separate
 // daylit study, without reducing the balcony opening or using a bedroom as access.
 const officeY = depth - (extraStudy ? size(308,65) : 0)
 if (extraStudy) {
  box('书房','study',mediaWall,officeY,diningEnd,depth)
  port(living,'书房',mediaWall+studyW*.62,officeY,86)
  windowAt('书房',mediaWall+studyW*.5,depth,152)
 }
 const outline = [[suite+hall,entryEnd],[kitchenX,entryEnd],[kitchenX,kitchenY],[diningEnd,kitchenY]]
 if (extraStudy) outline.push([diningEnd,officeY],[mediaWall,officeY])
 outline.push([mediaWall,depth],[suite,depth],[suite,passageEnd],[suite+hall,passageEnd])
 const common = room(living,'living',outline,kitchenX,kitchenY+95)
 const loungeY = depth - Math.min(224,(depth-lowerStart)*.52)
 common.zones = {
  lounge:point(mediaWall-348,loungeY), media:point(mediaWall,loungeY),
  dining:point(kitchenX+galley*.20,kitchenY+197),
 }
 const balconyX = suite + (front-balconyW)*(study ? .33 : .52)
 box('阳台','balcony',balconyX,depth,balconyX+balconyW,depth+balconyD)
 port(living,'阳台',balconyX+balconyW*.52,depth,224,'sliding')
 port(null,'阳台',balconyX+balconyW*.5,depth+balconyD,Math.min(336,balconyW-32),'floorWindow')
 const label = study ? '三居 · 书房主套' : extraStudy ? '四居 · 独立书房' : eastBath ? '四居 · 双区分卫' : '四居 · 主卧套房'
 const template:HomeTemplate = {id:'suite-'+seed, name:label, rooms, openings, pieces:[]}
 return {template, bedrooms:study ? 3 : 4, label}
}
