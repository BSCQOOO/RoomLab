import {test,expect} from '@playwright/test'
import {createStudioEnvironment} from '../../src/render3d/photographic'
import {createMaterials} from '../../src/render3d/materials'
import * as T from 'three'
test('HDR柔光环境具有超出显示范围的真实辐射亮度及多方向变化',()=>{
 const hdr=createStudioEnvironment(),data=hdr.image.data as Float32Array
 expect(hdr.mapping).toBe(T.EquirectangularReflectionMapping);expect(hdr.type).toBe(T.FloatType)
 let min=Infinity,max=0;for(let i=0;i<data.length;i+=4){expect(Number.isFinite(data[i])).toBeTruthy();min=Math.min(min,data[i]);max=Math.max(max,data[i])}
 expect(max).toBeGreaterThan(3);expect(min).toBeLessThan(.3);hdr.dispose()
})
test('木材清漆与织物反射采用不同物理参数',()=>{
 const m=createMaterials(false),wood=m.mat('wood','#d1b99a'),cloth=m.mat('fabric','#ddd0c0'),wall=m.mat('wall','#f4f1ec')
 expect(wood.clearcoat).toBeGreaterThan(0);expect(cloth.sheen).toBeGreaterThan(0);expect(cloth.specularIntensity).toBeLessThan(wood.specularIntensity);expect(wall.roughness).toBeGreaterThan(.8);m.dispose()
})
