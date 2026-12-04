export interface Point { x: number; y: number }
export interface Wall { id: string; start: Point; end: Point; thickness: number }
export interface Furniture { id: string; name: string; category: string; width: number; depth: number; color: string; shape: 'sofa'|'bed'|'table'|'plant'|'cabinet' }
export interface FurniturePlacement { id: string; resourceId: string; position: Point; rotation: number; width: number; depth: number }
export type OpeningKind = 'swing'|'double'|'sliding'|'opening'|'window'|'floorWindow'|'bay'
export interface Opening {id:string;wallId:string;kind:OpeningKind;offset:number;width:number;open:number;side:1|-1}
export interface Project { id: string; name: string; updatedAt: string; walls: Wall[]; openings: Opening[]; furniture: FurniturePlacement[] }
export interface ProjectDocument { schemaVersion: 1; projects: Project[] }
