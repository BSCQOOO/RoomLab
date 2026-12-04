import type { ProjectDocument } from '../models/project'
const KEY = 'roomlab.projects.v1'
const empty = (): ProjectDocument => ({schemaVersion:1,projects:[]})
export function readProjects(): ProjectDocument {
  const value = localStorage.getItem(KEY)
  if (!value) return empty()
  const data: unknown = JSON.parse(value)
  if (!data || typeof data !== 'object' || !('schemaVersion' in data) || data.schemaVersion !== 1 || !('projects' in data) || !Array.isArray(data.projects)) throw new Error('方案存储版本或格式不兼容')
  if (!data.projects.every(p => p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.updatedAt === 'string' && Array.isArray(p.walls) && Array.isArray(p.furniture))) throw new Error('方案记录损坏')
  return data as ProjectDocument
}
export function writeProjects(data: ProjectDocument) { localStorage.setItem(KEY, JSON.stringify(data)) }
