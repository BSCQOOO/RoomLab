// Kept independent of the generator so the form doesn't pull the worker's geometry into the main chunk.
export const homeAreaLimits = {min: 38, max: 220} as const
export type AreaRange = {min: number; max: number}
export function validHomeRange({min, max}: AreaRange) {
 const bounds = homeAreaLimits
 if (!Number.isFinite(min) || !Number.isFinite(max) || min > max || min < bounds.min || max > bounds.max)
  throw Error('请输入 ' + bounds.min + '–' + bounds.max + ' m² 内从小到大的面积区间')
}
