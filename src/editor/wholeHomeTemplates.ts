import {signedArea} from './geometry'
import type {OpeningKind, Point} from '../models/project'

export type Use = 'bedroom'|'bathroom'|'circulation'|'living'|'kitchen'|'balcony'|'closet'|'laundry'|'study'
export type RoomSpec = {name:string;use:Use;polygon:Point[];inside:Point;privateTo?:string;bedroomType?:'suite'|'double'|'compact'|'guest';zones?:{lounge:Point;dining:Point;media?:Point}}
export type OpeningSpec = Point & {kind:OpeningKind;width:number;from:string|null;to:string}
// Positions describe either a centre or a face against a wall. At every plan size furniture
// keeps its catalogue dimensions; a headboard anchored to the wall does not drift away.
export type PieceSpec = {room:string;resource:string;x:number;y:number;rotation:number;ax:-1|0|1;ay:-1|0|1}
export interface HomeTemplate {
 id:string;name:string;rooms:RoomSpec[];openings:OpeningSpec[];pieces:PieceSpec[]
}
function poly(name:string,use:Use,coords:number[][],x:number,y:number):RoomSpec {
 return {name,use,polygon:coords.map(([x,y])=>({x,y})),inside:{x,y}}
}
function rect(name:string,use:Use,x:number,y:number,w:number,h:number){
 return poly(name,use,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],x+w/2,y+h/2)
}
// Null denotes the exterior. The positive opening normal always faces 'to' (for doors,
// the receiver of the swing); the generator verifies both sides against the planar faces.
const opening=(from:string|null,to:string,x:number,y:number,width:number,kind:OpeningKind='swing'):OpeningSpec=>({from,to,x,y,width,kind})
const windowAt=(to:string,x:number,y:number,width:number)=>opening(null,to,x,y,width,'window')
const piece=(room:string,resource:string,x:number,y:number,rotation=0,ax:-1|0|1=0,ay:-1|0|1=0):PieceSpec=>({room,resource,x,y,rotation,ax,ay})
const hall='玄关',bath='卫浴',kitchen='厨房',living='客餐厅',balcony='阳台'
const bed='卧室',main='主卧',second='次卧',third='第三卧室'

// Three original apartment studies (cm). The entry lands in a hall, bedrooms and the WC
// are never through-rooms. Two larger plans group kitchen and bathroom on a shared wall.
export const homeTemplates:HomeTemplate[]=[
 {id:'one-l',name:'一居 · L 形公寓',rooms:[
  rect(bed,'bedroom',0,0,375,365),rect(bath,'bathroom',375,0,260,220),
  rect(hall,'circulation',375,220,230,205),rect(kitchen,'kitchen',605,425,315,275),
  poly(living,'living',[[0,365],[375,365],[375,425],[605,425],[605,700],[0,700]],265,540),
  rect(balcony,'balcony',75,700,300,135)
 ],openings:[
  opening(null,hall,605,323,96),opening(hall,bed,375,294,88),opening(hall,bath,484,220,82),
  opening(hall,living,473,425,140,'opening'),opening(living,kitchen,605,538,132,'opening'),
  opening(living,balcony,248,700,172,'sliding'),windowAt(bed,0,119,144),windowAt(bath,494,0,70),
  windowAt(kitchen,786,425,130),windowAt(living,485,700,145),windowAt(balcony,220,835,180)
 ],pieces:[
  piece(bed,'bed-oak',180,0,0,0,1),piece(bed,'wardrobe-white',0,257,-90,1),
  piece(bath,'shower-glass',375,0,0,1,1),piece(bath,'toilet-white',537,0,0,0,1),
  piece(bath,'sink-oak',635,156,90,-1),piece(kitchen,'counter-sink',771,425,0,0,1),
  piece(kitchen,'stove-electric',865,425,0,0,1),piece(kitchen,'fridge-white',920,700,180,-1,-1),
  piece(living,'sofa-gray',0,534,-90,1),piece(living,'coffee-oak',180,530,90),
  piece(living,'dining-stone',465,624),piece(living,'chair-oak',362,624,90),piece(living,'chair-oak',465,552),piece(balcony,'plant-olive',75,835,0,1,-1)
 ]},
 {id:'two-angle',name:'两居 · 斜角户型',rooms:[
  rect(main,'bedroom',0,0,390,370),rect(second,'bedroom',390,0,355,370),
  rect(hall,'circulation',185,370,560,150),rect(bath,'bathroom',0,370,185,250),
  rect(kitchen,'kitchen',185,520,285,310),
  poly(living,'living',[[470,520],[1030,520],[1030,720],[900,910],[470,910]],710,723)
 ],openings:[
  opening(null,hall,745,446,96),opening(hall,main,300,370,90),opening(hall,second,492,370,88),
  opening(hall,bath,185,445,82),opening(hall,living,622,520,166,'opening'),
  opening(living,kitchen,470,638,135,'opening'),windowAt(main,0,120,154),windowAt(second,745,135,144),
  windowAt(kitchen,310,830,135),windowAt(bath,0,535,68),windowAt(living,965,815,158),windowAt(living,600,910,148)
 ],pieces:[
  piece(main,'bed-oak',190,0,0,0,1),piece(main,'wardrobe-white',0,275,-90,1),
  piece(second,'bed-single-grey',508,0,0,0,1),piece(second,'desk-work',745,133,90,-1),
  piece(second,'wardrobe-white',745,278,90,-1),piece(bath,'shower-glass',0,620,0,1,-1),
  piece(bath,'toilet-white',122,620,180,0,-1),piece(bath,'sink-oak',0,430,-90,1),
  piece(kitchen,'counter-sink',315,830,180,0,-1),piece(kitchen,'stove-electric',409,830,180,0,-1),
  piece(kitchen,'fridge-white',185,520,0,1,1),
  piece(living,'sofa-linen',878,520,0,0,1),piece(living,'coffee-oak',871,675),
  piece(living,'tv-walnut',807,910,180,0,-1),piece(living,'dining-stone',586,760,90),piece(living,'chair-oak',586,655),piece(living,'chair-oak',586,864,180)
 ]},
 {id:'three-notch',name:'三居 · 凹凸户型',rooms:[
  rect(main,'bedroom',0,0,380,370),rect(second,'bedroom',380,0,350,370),rect(third,'bedroom',0,520,300,340),
  rect(hall,'circulation',110,370,620,150),rect(bath,'bathroom',730,275,275,245),
  rect(kitchen,'kitchen',730,520,305,315),
  poly(living,'living',[[300,520],[730,520],[730,835],[840,835],[840,950],[300,950]],525,735),
  rect(balcony,'balcony',300,950,350,135)
 ],openings:[
  opening(null,hall,110,446,96),opening(hall,main,301,370,90),opening(hall,second,507,370,88),
  opening(hall,third,216,520,88),opening(hall,bath,730,444,82),opening(hall,living,565,520,166,'opening'),
  opening(living,kitchen,730,625,135,'opening'),opening(living,balcony,463,950,176,'sliding'),
  windowAt(main,0,120,154),windowAt(second,730,115,145),windowAt(third,0,678,146),windowAt(bath,865,275,75),
  windowAt(kitchen,1035,669,140),windowAt(living,743,950,128),windowAt(balcony,465,1085,198)
 ],pieces:[
  piece(main,'bed-oak',179,0,0,0,1),piece(main,'wardrobe-white',0,274,-90,1),
  piece(second,'bed-single-grey',489,0,0,0,1),piece(second,'desk-work',730,124,90,-1),
  piece(second,'wardrobe-white',730,273,90,-1),
  piece(third,'bed-single-grey',0,860,180,1,-1),piece(third,'wardrobe-white',300,740,90,-1),
  piece(bath,'shower-glass',1005,275,0,-1,1),piece(bath,'toilet-white',784,275,0,0,1),
  piece(bath,'sink-oak',1005,450,90,-1),piece(kitchen,'counter-sink',1035,664,90,-1),
  piece(kitchen,'stove-electric',1035,760,90,-1),piece(kitchen,'fridge-white',730,835,180,1,-1),
  piece(living,'sofa-gray',300,682,-90,1),piece(living,'coffee-oak',461,678,90),
  piece(living,'dining-stone',625,850),piece(living,'chair-oak',523,850,90),piece(living,'chair-oak',625,777),piece(balcony,'plant-olive',650,1085,0,-1,-1)
 ]}
]

export const exampleTemplate = homeTemplates.find(t => t.id === 'two-angle')!
export function homeArea(t:HomeTemplate){return t.rooms.reduce((s,r)=>s+Math.abs(signedArea(r.polygon))/10000,0)}
