import * as T from 'three'

export const surfaceKinds = ['floor', 'wood', 'tile', 'fabric', 'paint', 'stone'] as const
export const mapSlots = ['color', 'normal', 'roughness'] as const
type Kind = typeof surfaceKinds[number]
export type Slot = typeof mapSlots[number]
type ImageSource = HTMLImageElement | HTMLCanvasElement
type Overrides = Partial<Record<Kind, Partial<Record<Slot, string>>>>
const images = new Map<string, Partial<Record<Slot, ImageSource>>>()
let pending: Promise<void> | undefined

export function textureCandidates(kind: Kind, slot: Slot, override?: string) {
 const base = 'core-' + kind + '-' + slot + '.webp'
 return typeof override === 'string' && /^[-a-z0-9_]+\.(?:jpg|png|webp)$/.test(override) && override !== base
  ? [override, base] : [base]
}

// The design palette is the final finish, not a second coat of dye over the source.
// Rebase each scan's mean to a neutral albedo reference once per image; preserve
// the local grain, veins and weave and never apply this to normal/roughness data.
const profiles: Record<Kind, readonly [number,number,number,number]> = {
 floor:[226,209,185,.74], wood:[221,204,179,.78], tile:[224,221,215,.59],
 stone:[226,222,214,.87], fabric:[241,239,234,.72], paint:[249,248,245,.055]
}
function projectTint(kind: Kind, image: HTMLImageElement): ImageSource {
 const c=document.createElement('canvas')
 c.width=image.naturalWidth;c.height=image.naturalHeight
 const ctx=c.getContext('2d',{willReadFrequently:true})
 if(!ctx)return image
 ctx.drawImage(image,0,0)
 const pixels=ctx.getImageData(0,0,c.width,c.height),data=pixels.data
 const count=data.length/4, means=[0,0,0]
 for(let i=0;i<data.length;i+=4){means[0]+=data[i];means[1]+=data[i+1];means[2]+=data[i+2]}
 const profile=profiles[kind], lut=means.map((sum,ch)=>Uint8ClampedArray.from({length:256},(_,v)=>
  profile[ch]*Math.pow(v/Math.max(1,sum/count),profile[3])
 ))
 for(let i=0;i<data.length;i+=4){data[i]=lut[0][data[i]];data[i+1]=lut[1][data[i+1]];data[i+2]=lut[2][data[i+2]]}
 ctx.putImageData(pixels,0,0);return c
}

export function prepareTextures(): Promise<void> {
 if (pending) return pending
 pending = (async () => {
  const base = import.meta.env.BASE_URL + 'render-assets/'
  let overrides: Overrides = {}
  const manifest = new AbortController()
  const timer = setTimeout(() => manifest.abort(), 1800)
  try {
   const response = await fetch(base + 'manifest.json', {signal: manifest.signal})
   if (response.ok) overrides = (await response.json()).materials ?? {}
  } catch { /* The bundled pack does not depend on a local override manifest. */ }
  finally { clearTimeout(timer) }
  const jobs = surfaceKinds.flatMap(kind => mapSlots.map(slot => ({kind, slot})))
   .filter(({kind, slot}) => !images.get(kind)?.[slot])
  // Shared loading must not block a new viewer forever on a stalled request.
  // Retry only missing maps on the next open; keep successful decodes.
  const deadline = performance.now() + 10000
  async function worker() {
   for (let job = jobs.shift(); job; job = jobs.shift()) {
    const {kind, slot} = job
    for (const file of textureCandidates(kind, slot, overrides[kind]?.[slot])) {
     try {
      const remaining = deadline - performance.now()
      if (remaining <= 0) return
      const image = new Image(); image.decoding = 'async'; image.src = base + file
      const timeout = setTimeout(() => image.removeAttribute('src'), Math.min(2800, remaining))
      try { await image.decode() } finally { clearTimeout(timeout) }
      const maps = images.get(kind) ?? {}
      maps[slot] = slot === 'color' ? projectTint(kind, image) : image
      images.set(kind, maps); break
     } catch { /* A damaged local override must not mask a valid bundled scan. */ }
    }
   }
  }
  await Promise.all(Array.from({length: 6}, worker))
 })().finally(() => {
  if (surfaceKinds.some(k => mapSlots.some(slot => !images.get(k)?.[slot]))) pending = undefined
 })
 return pending
}

export function assetTexture(kind: string, slot: Slot, anisotropy = 8) {
 const source = images.get(kind)?.[slot]
 if (!source) return undefined
 const t = new T.Texture(source)
 t.colorSpace = slot === 'color' ? T.SRGBColorSpace : T.NoColorSpace
 t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = anisotropy; t.needsUpdate = true
 return t
}
