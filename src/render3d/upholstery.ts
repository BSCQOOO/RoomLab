import * as T from 'three'

/** Two joined fabric panels. The seam sits below the crown, leaving the corners
 * pinched and the middle full. Width, height and depth are the finished size. */
export function sewnCushion(width: number, height: number, depth: number) {
 const nx=20, nz=16, stride=nx+1, layer=stride*(nz+1)
 const positions:number[]=[], uv:number[]=[], indices:number[]=[]
 for (const side of [1,-1]) {
  const start=positions.length/3
  for (let j=0;j<=nz;j++) for (let i=0;i<=nx;i++) {
   const u=2*i/nx-1, v=2*j/nz-1
   const x=u*width*.5*(1-.075*v**6), z=v*depth*.5*(1-.09*u**6)
   const fullness=Math.sqrt(Math.max(0,(1-u**4)*(1-v**4)))
   const tuck=.06*Math.cos(13*u+5*v)*v**6
   const y=side*height*(.045+.455*fullness*(1+tuck))
   positions.push(x,y,z);uv.push(x/.45,z/.45)
   if (i===nx || j===nz) continue
   const a=start+j*stride+i,b=a+1,c=a+stride,d=c+1
   if(side===1)indices.push(a,c,b,b,c,d)
   else indices.push(a,b,c,b,d,c)
  }
 }
 const edge:number[]=[]
 for(let i=0;i<nx;i++)edge.push(i)
 for(let j=0;j<nz;j++)edge.push(j*stride+nx)
 for(let i=nx;i>0;i--)edge.push(nz*stride+i)
 for(let j=nz;j>0;j--)edge.push(j*stride)
 for(let k=0;k<edge.length;k++){
  const a=edge[k],b=edge[(k+1)%edge.length]
  indices.push(a,b,b+layer,a,b+layer,a+layer)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
 return g
}

/** The main panel and doubled-back cuff follow the same drape across the
 * mattress. Folds and hanging hems change the silhouette as well as the light. */
export function duvetPanel(width: number, depth: number, cuff=false) {
 const g=new T.PlaneGeometry(2,2,48,cuff?8:40)
 g.rotateX(-Math.PI/2)
 const p=g.getAttribute('position'),uv=g.getAttribute('uv')
 for(let i=0;i<p.count;i++){
  const u=p.getX(i), t=(p.getZ(i)+1)/2
  const head=-depth*.211+.02*Math.cos(2.9*u+.6)
  const length=depth*.696
  const along=cuff?t*Math.min(.235,length*.32):t*length
  const v=along/length,side=Math.abs(u)
  const x=u*width*.496, z=head+along
  const edgeDrop=.15*T.MathUtils.smoothstep(side,.90,1)
  const footDrop=.105*T.MathUtils.smoothstep(v,.90,1)
  const crease=(.007*Math.sin(17*u+3*v)+.011*Math.sin(9*u-5*v+.7))*(.45+.55*side)
  const fold=.025*Math.exp(-((v-.29+.08*u)**2)/.006)*Math.cos(6*u)
  const cuffHeight=cuff?.027+.023*Math.sin(Math.PI*t)+.007*Math.cos(2.5*u)*t:0
  p.setXYZ(i,x,.519+crease+fold-Math.max(edgeDrop,footDrop)+cuffHeight,z)
  uv.setXY(i,x/.45,along/.45)
 }
 g.computeVertexNormals()
 return g
}
