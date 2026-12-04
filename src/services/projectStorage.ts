import type { ProjectDocument } from '../models/project'
import {validateProject} from './projectValidation'
const KEY='roomlab.projects.v1'
export function readProjects():ProjectDocument{
 const value=localStorage.getItem(KEY);if(!value)return {schemaVersion:1,projects:[]}
 const data:unknown=JSON.parse(value)
 if(!data||typeof data!=='object'||!('schemaVersion' in data)||data.schemaVersion!==1||!('projects' in data)||!Array.isArray(data.projects))throw new Error('方案存储版本或格式不兼容')
 const projects=data.projects.map(validateProject)
 if(new Set(projects.map(p=>p.id)).size!==projects.length)throw new Error('方案编号重复')
 return {schemaVersion:1,projects}
}
export function writeProjects(data:ProjectDocument){localStorage.setItem(KEY,JSON.stringify(data))}
