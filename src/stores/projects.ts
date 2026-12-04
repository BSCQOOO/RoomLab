import { readonly, ref } from 'vue'
import type { Project, ProjectDocument } from '../models/project'
import type {PlanState} from '../editor/history'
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
  const project: Project = {id:crypto.randomUUID(),name:clean,updatedAt:new Date().toISOString(),walls:[],openings:[],furniture:[]}
  commit([...projects.value,project])
  return project
}
function remove(id:string) { commit(projects.value.filter(p=>p.id!==id)) }
function rename(id:string,name:string) {
  const clean=name.trim()
  if(!clean || clean.length>60) throw new Error('方案名称须为 1–60 个字符')
  if(!projects.value.some(p=>p.id===id)) throw new Error('方案不存在')
  commit(projects.value.map(p=>p.id===id?{...p,name:clean,updatedAt:new Date().toISOString()}:p))
}
function updatePlan(id:string,state:PlanState){
 const {walls,openings,furniture}=state
 if(!projects.value.some(p=>p.id===id))throw new Error('方案不存在')
 if(walls.some(w=>!Number.isFinite(w.thickness)||w.thickness<=0||![w.start.x,w.start.y,w.end.x,w.end.y].every(Number.isFinite)))throw new Error('墙体数据无效')
 for(const o of openings)validOpening(o,walls,openings)
 for(const item of furniture)validFurniture(item)
 commit(projects.value.map(p=>p.id===id?{...p,walls,openings,furniture,updatedAt:new Date().toISOString()}:p))
}
export function useProjects(){return {projects:readonly(projects),error:readonly(error),reload,create,remove,rename,updatePlan}}
