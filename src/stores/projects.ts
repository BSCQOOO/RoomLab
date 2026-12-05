import {newId} from '../services/ids'
import {lastWorkspace,forgetWorkspace} from '../services/workspaceSession'
import { readonly, ref } from 'vue'
import type { Project, ProjectDocument, CanvasBackground } from '../models/project'
import type {PlanState} from '../editor/history'
import {copyData,validateProject,validatePlan,validateBackground} from '../services/projectValidation'
import {validFurniture} from '../editor/furniture'
import {validOpening} from '../editor/openings'
import { readProjects, writeProjects } from '../services/projectStorage'
const projects = ref<Project[]>([])
const error = ref('')
function reload() { try { projects.value = readProjects().projects; error.value = '' } catch(e) { error.value = e instanceof Error ? e.message : '无法读取本地方案' } }
reload()
function commit(next: Project[]) {
  if (error.value) throw new Error(error.value)
  const doc: ProjectDocument = {schemaVersion:1,projects:next}
  writeProjects(doc)
  projects.value = next
}
function create(name: string) {
  const clean = name.trim()
  if (!clean || clean.length > 60) throw new Error('方案名称须为 1–60 个字符')
  const project: Project = {id:newId(),name:clean,updatedAt:new Date().toISOString(),walls:[],openings:[],furniture:[],snapshots:[]}
  commit([...projects.value,project])
  return project
}
function remove(id:string) { commit(projects.value.filter(p=>p.id!==id));if(lastWorkspace()===id)forgetWorkspace() }
function rename(id:string,name:string) {
  const clean=name.trim()
  if(!clean || clean.length>60) throw new Error('方案名称须为 1–60 个字符')
  if(!projects.value.some(p=>p.id===id)) throw new Error('方案不存在')
  commit(projects.value.map(p=>p.id===id?{...p,name:clean,updatedAt:new Date().toISOString()}:p))
}
function updatePlan(id:string,state:PlanState){
 const {walls,openings,furniture,roomNames}=validatePlan(state)
 if(!projects.value.some(p=>p.id===id))throw new Error('方案不存在')
 if(walls.some(w=>!Number.isFinite(w.thickness)||w.thickness<=0||![w.start.x,w.start.y,w.end.x,w.end.y].every(Number.isFinite)))throw new Error('墙体数据无效')
 for(const o of openings)validOpening(o,walls,openings)
 for(const item of furniture)validFurniture(item)
 commit(projects.value.map(p=>p.id===id?{...p,walls,openings,furniture,roomNames,updatedAt:new Date().toISOString()}:p))
}
function find(id:string){const p=projects.value.find(p=>p.id===id);if(!p)throw new Error('方案不存在');return p}
function duplicate(id:string){
 const p=find(id),next:Project={...copyData(p),id:newId(),name:p.name.slice(0,57)+' 副本',updatedAt:new Date().toISOString(),snapshots:[]}
 commit([...projects.value,next]);return next
}
function importProject(project:Project){
 const next={...validateProject(project),id:newId(),updatedAt:new Date().toISOString()}
 commit([...projects.value,next]);return next
}
function createSnapshot(id:string,label:string){
 const p=find(id),name=label.trim()
 if(!name||name.length>60)throw new Error('快照名称须为 1–60 个字符')
 if(p.snapshots.length>=20)throw new Error('每个方案最多 20 个快照，请先删除旧快照')
 const s={id:newId(),name,createdAt:new Date().toISOString(),...copyData({walls:p.walls,openings:p.openings,furniture:p.furniture,roomNames:p.roomNames})}
 commit(projects.value.map(x=>x.id===id?{...x,snapshots:[s,...x.snapshots]}:x))
}
function deleteSnapshot(id:string,sid:string){const p=find(id);commit(projects.value.map(x=>x.id===id?{...x,snapshots:p.snapshots.filter(s=>s.id!==sid)}:x))}
function restoreSnapshot(id:string,sid:string){
 const p=find(id),s=p.snapshots.find(s=>s.id===sid);if(!s)throw new Error('快照不存在')
 const plan=validatePlan(s);updatePlan(id,plan)
}
function createWithPlan(name:string,plan:PlanState){
 const clean=name.trim();if(!clean||clean.length>60)throw new Error('方案名称须为 1–60 个字符')
 const next:Project={id:newId(),name:clean,updatedAt:new Date().toISOString(),...validatePlan(plan),snapshots:[]}
 commit([...projects.value,next]);return next
}
function updateBackground(id:string,background:CanvasBackground){
 find(id);const checked=validateBackground(background)
 commit(projects.value.map(p=>p.id===id?{...p,background:checked,updatedAt:new Date().toISOString()}:p))
}
export function useProjects(){return {projects:readonly(projects),error:readonly(error),reload,create,remove,rename,updatePlan,duplicate,importProject,createSnapshot,deleteSnapshot,restoreSnapshot,createWithPlan,updateBackground}}
