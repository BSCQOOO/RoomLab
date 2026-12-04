import type { Furniture } from '../models/project'
export async function loadFurniture(signal?: AbortSignal): Promise<Furniture[]> {
  const response = await fetch(import.meta.env.BASE_URL + 'data/furniture.json', { signal })
  if (!response.ok) throw new Error('资源加载失败：HTTP ' + response.status)
  const raw: unknown = await response.json()
  if (!Array.isArray(raw)) throw new Error('家具数据格式错误')
  const shapes = ['sofa','bed','table','plant','cabinet','chair','desk','rug','toilet','bath','sink']
  if (!raw.every(x => x && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.category === 'string' && Number.isFinite(x.width) && x.width > 0 && Number.isFinite(x.depth) && x.depth > 0 && /^#[0-9a-f]{6}$/i.test(x.color) && shapes.includes(x.shape))) throw new Error('家具数据字段无效')
  if (new Set(raw.map(x=>x.id)).size !== raw.length) throw new Error('家具资源编号重复')
  return raw as Furniture[]
}
