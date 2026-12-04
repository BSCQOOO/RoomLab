// 使用真实 SVG 渲染结果生成 1600×1200 PNG，名称由 Canvas 文本 API 绘制。
export async function createPoster(svg:SVGSVGElement,title:string,subtitle:string):Promise<Blob>{
 const clone=svg.cloneNode(true) as SVGSVGElement
 clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width','1440');clone.setAttribute('height','840');clone.removeAttribute('class')
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'}))
 try{
  const img=new Image();await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error('户型预览渲染失败'));img.src=url})
  const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1200;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('设备不支持海报绘制')
  ctx.fillStyle='#f5f5f7';ctx.fillRect(0,0,1600,1200);ctx.fillStyle='#515154';ctx.font='bold 28px sans-serif';ctx.fillText('ROOMLAB  ·  筑间',80,90);ctx.fillStyle='#1d1d1f';ctx.font='bold 52px sans-serif';ctx.fillText(title,80,165,1440);ctx.fillStyle='#6e6e73';ctx.font='25px sans-serif';ctx.fillText(subtitle,80,218,1440)
  ctx.drawImage(img,80,270,1440,840);ctx.fillStyle='#515154';ctx.font='22px sans-serif';ctx.fillText('空间设计方案  /  DESIGN STUDY',80,1160)
  return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG 编码失败')),'image/png'))
 }finally{URL.revokeObjectURL(url)}
}
export function downloadBlob(blob:Blob,name:string){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
