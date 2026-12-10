import * as T from 'three'

// The directional shadow camera has a linear depth range. Estimate the distance
// to nearby blockers and filter the edge with a fixed angular source radius.
const shadowKernel=(search:number,filter:number)=> /* glsl */ `
  vec2 diskTap(int index, float count, float rotation) {
    float i = float(index) + 0.5;
    float angle = i * 2.39996323 + rotation;
    return sqrt(i / count) * vec2(cos(angle), sin(angle));
  }

  float windowVisibility(sampler2D depths, vec3 receiver, vec2 resolution) {
    vec2 uv = receiver.xy;
    vec3 dx = dFdx(receiver), dy = dFdy(receiver);
    float det = dx.x * dy.y - dy.x * dx.y;
    vec2 slope = abs(det) < 1e-10 ? vec2(0.0)
      : vec2(dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z) / det;
    float rotation = 6.2831853 * fract(52.9829189 * fract(dot(floor(uv * resolution), vec2(0.06711056, 0.00583715))));
    vec2 search = 0.46 / shadowWorldSize.xy;
    float separation = 0.0, blockers = 0.0;
    for (int i = 0; i < ${search}; i++) {
      vec2 offset = diskTap(i, ${search}.0, rotation) * search;
      float depth = unpackRGBAToDepth(texture2D(depths, uv + offset));
      float gap = (receiver.z + dot(slope, offset) - depth) * shadowWorldSize.z;
      if (gap > 0.012) {
        separation += gap;
        blockers += 1.0;
      }
    }

    float spread = min(0.44, 0.22 * separation / max(blockers, 1.0));
    vec2 radius = max(1.25 / resolution, spread / shadowWorldSize.xy);
    float visibility = 0.0;
    for (int i = 0; i < ${filter}; i++) {
      vec2 offset = radius * diskTap(i, ${filter}.0, rotation);
      float z = receiver.z + dot(slope, offset);
      visibility += texture2DCompare(depths, uv + offset, min(0.99999, z - 0.002 / shadowWorldSize.z));
    }
    return visibility / ${filter}.0;
  }
`

export function softDaylight(scene: T.Scene, camera: T.OrthographicCamera, ao?: {map:T.Texture;resolution:T.Vector2},software=false) {
 const size = new T.Vector3(camera.right-camera.left, camera.top-camera.bottom, camera.far-camera.near)
 const chunk = T.ShaderChunk.shadowmap_pars_fragment
 const filter = /#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)[\s\S]*?(?=#elif defined\( SHADOWMAP_TYPE_VSM \))/
 const custom = chunk.replace('float getShadow(', 'uniform vec3 shadowWorldSize;\n' + shadowKernel(software?8:16,software?16:32) + '\nfloat getShadow(')
   .replace(filter, '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )\n shadow = windowVisibility(shadowMap, shadowCoord.xyz, shadowMapSize);\n')
 const materials = new Set<T.Material>()
 scene.traverse(object => {
  if (object instanceof T.Mesh && object.receiveShadow) {
   const list = Array.isArray(object.material) ? object.material : [object.material]
   for (const material of list) materials.add(material)
  }
 })
 for (const material of materials) {
  material.onBeforeCompile = shader => {
   shader.uniforms.shadowWorldSize = {value:size}
   if (ao && (material instanceof T.MeshStandardMaterial && !material.transparent || material instanceof T.ShadowMaterial)) {
    shader.uniforms.contactMap={value:ao.map}
    shader.uniforms.contactResolution={value:ao.resolution}
    shader.fragmentShader='uniform sampler2D contactMap;\nuniform vec2 contactResolution;\n'+shader.fragmentShader
    const sample='texture2D(contactMap, gl_FragCoord.xy / contactResolution).r'
    if (material instanceof T.ShadowMaterial) {
     shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>',
      'gl_FragColor.a = max(gl_FragColor.a, (1.0 - '+sample+') * 0.24);\n#include <tonemapping_fragment>')
    } else {
     shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',
      '#include <aomap_fragment>\nfloat contact = mix(1.0, '+sample+', 0.82);\nreflectedLight.indirectDiffuse *= contact;\nreflectedLight.indirectSpecular *= mix(1.0, contact, material.roughness);')
    }
   }
   shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', custom)
  }
  material.customProgramCacheKey = () => 'roomlab-window-shadow-v2-'+Number(!!ao)+'-'+Number(software)
 }
}
