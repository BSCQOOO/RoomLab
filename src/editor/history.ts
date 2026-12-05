import {computed,shallowRef} from 'vue'
import type {Wall,Opening,FurniturePlacement} from '../models/project'
import {remapRoomNames,type RoomNames} from './roomNames'
import {remapOpenings} from './openings'
export interface PlanState {walls:Wall[];openings:Opening[];furniture:FurniturePlacement[];roomNames?:RoomNames}
const clone=<T>(v:T):T=>JSON.parse(JSON.stringify(v)) as T
export function usePlanHistory(initial:PlanState,save:(state:PlanState)=>void){
 const state=shallowRef(clone(initial)),past=shallowRef<PlanState[]>([]),future=shallowRef<PlanState[]>([])
 const current=computed(()=>state.value.walls),openings=computed(()=>state.value.openings),furniture=computed(()=>state.value.furniture)
 const roomNames=computed(()=>state.value.roomNames??{})
 const canUndo=computed(()=>past.value.length>0),canRedo=computed(()=>future.value.length>0)
 function change(next:PlanState){const copy=clone(next);if(JSON.stringify(copy)===JSON.stringify(state.value))return;save(copy);past.value=[...past.value.slice(-99),state.value];future.value=[];state.value=copy}
 function apply(walls:Wall[]){change({...state.value,walls,openings:remapOpenings(state.value.walls,walls,state.value.openings),roomNames:state.value.roomNames?remapRoomNames(state.value.walls,walls,state.value.roomNames):undefined})}
 function applyOpenings(openings:Opening[]){change({...state.value,openings})}
 function applyFurniture(furniture:FurniturePlacement[]){change({...state.value,furniture})}
 function applyRoomNames(roomNames:RoomNames){change({...state.value,roomNames})}
 function undo(){if(!canUndo.value)return;const next=past.value.at(-1)!;save(next);future.value=[state.value,...future.value];past.value=past.value.slice(0,-1);state.value=next}
 function redo(){if(!canRedo.value)return;const next=future.value[0];save(next);past.value=[...past.value,state.value];future.value=future.value.slice(1);state.value=next}
 return {current,openings,furniture,roomNames,applyState:change,applyRoomNames,canUndo,canRedo,apply,applyOpenings,applyFurniture,undo,redo}
}
