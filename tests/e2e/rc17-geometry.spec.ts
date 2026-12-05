import {test,expect} from '@playwright/test'
import {wallLayers,wallVolume} from '../../src/render3d/wallMesh'
import {buildModel} from '../../src/render3d/scene'
import * as T from 'three'
import type {Wall,Opening} from '../../src/models/project'
test('相交墙体形成唯一外轮廓，无重复顶面',()=>{
 const a:Wall={id:'a',start:{x:0,y:0},end:{x:400,y:0},thickness:20},b:Wall={id:'b',start:{x:0,y:0},end:{x:0,y:300},thickness:20}
 const l=wallLayers([wallVolume(a,-.1,4.1,0,1.35),wallVolume(b,-.1,3.1,0,1.35)])
 expect(l).toHaveLength(1);expect(l[0].area).toHaveLength(1);expect(l[0].area[0]).toHaveLength(1)
})
test('双开门镜像转轴、墙体旋转不改变几何',()=>{
 const w:Wall={id:'a',start:{x:0,y:0},end:{x:400,y:0},thickness:20}
 const o:Opening={id:'d',wallId:'a',kind:'double',offset:200,width:160,open:.5,side:1}
 const b=buildModel({walls:[w],openings:[o],furniture:[]},'high',false)
 const pivots:T.Object3D[]=[];b.model.traverse(x=>{if(x.name==='door:d')pivots.push(x)})
 expect(pivots).toHaveLength(2);expect(pivots[0].rotation.y).toBeCloseTo(-Math.PI/4);expect(pivots[1].rotation.y).toBeCloseTo(Math.PI/4)
 const shell=b.model.getObjectByName('unified-wall-shell')!;expect(shell.children.length).toBeGreaterThan(1)
 const before=new T.Box3().setFromObject(shell);b.model.updateMatrixWorld(true);expect(new T.Box3().setFromObject(shell).equals(before)).toBeTruthy();b.dispose()
})
