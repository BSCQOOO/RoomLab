export interface Point { x: number; y: number }
export interface Wall { id: string; start: Point; end: Point; thickness: number }
export interface Furniture { id: string; name: string; category: string; width: number; depth: number; color: string; shape: 'sofa'|'bed'|'table'|'plant'|'cabinet'|'chair'|'desk'|'rug'|'toilet'|'bath'|'sink'|'sectional'|'dining'|'coffee'|'fridge'|'stove'|'washer'|'shower'|'tv'|'bookshelf'|'counter'|'bench'|'singlebed'|'piano'|'tubcorner'|'ottoman'|'armchair'|'roundrug'|'lamp'|'vase'|'books'|'tray'|'laptop'|'basket'|'petbed'|'robot'|'fan'|'speaker'|'towel'|'mat'|'coffeeMachine'|'microwave'|'wardrobe'|'nightstand'|'dressing'|'bunkbed'|'deskchair'|'stool'|'console'|'monstera'|'palm'|'cactus'|'diningOval'|'mirror'|'hanger' }
export interface FurniturePlacement { id: string; resourceId: string; resource?: Furniture; position: Point; rotation: number; width: number; depth: number }
export type OpeningKind = 'swing'|'double'|'sliding'|'opening'|'window'|'floorWindow'|'bay'
export interface Opening {id:string;wallId:string;kind:OpeningKind;offset:number;width:number;open:number;side:1|-1}
export interface ProjectSnapshot {id:string;name:string;createdAt:string;walls:Wall[];openings:Opening[];furniture:FurniturePlacement[];roomNames?:Record<string,string>}
export interface CanvasBackground {color:string;pattern:'grid'|'dots'|'plain'}
export interface Project { id: string; name: string; updatedAt: string; walls: Wall[]; openings: Opening[]; furniture: FurniturePlacement[]; snapshots:ProjectSnapshot[]; background?:CanvasBackground;roomNames?:Record<string,string> }
export interface ProjectDocument { schemaVersion: 1; projects: Project[] }
