import { computed, shallowRef } from 'vue'
import type { Wall } from '../models/project'
export function copyWalls(walls:readonly Wall[]):Wall[]{return walls.map(w=>({...w,start:{...w.start},end:{...w.end}}))}
export function useWallHistory(initial:readonly Wall[],save:(walls:Wall[])=>void){
 const current=shallowRef(copyWalls(initial)),past=shallowRef<Wall[][]>([]),future=shallowRef<Wall[][]>([])
 const canUndo=computed(()=>past.value.length>0),canRedo=computed(()=>future.value.length>0)
 function apply(next:Wall[]){
  const copy=copyWalls(next)
  if(JSON.stringify(copy)===JSON.stringify(current.value))return
  save(copy);past.value=[...past.value.slice(-99),current.value];future.value=[];current.value=copy
 }
 function undo(){if(!canUndo.value)return;const next=past.value.at(-1)!;save(next);future.value=[current.value,...future.value];past.value=past.value.slice(0,-1);current.value=next}
 function redo(){if(!canRedo.value)return;const next=future.value[0];save(next);past.value=[...past.value,current.value];future.value=future.value.slice(1);current.value=next}
 return {current,canUndo,canRedo,apply,undo,redo}
}
