import { type Mesh, type ShaderMaterial, Vector2 } from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Display } from './CockpitDisplay'
import type { readings } from './panel'

// 两片玻璃共面。共用一次座椅、驾驶盘和侧窗的镜像渲染，每片按自己的通电状态混合。
export function g1000Glass(left:Mesh,right:Mesh) {
  const panes=[left,right].map(pane=>{
    pane.visible=false
    return pane.geometry.clone().translate(pane.position.x,pane.position.y,0)
  })
  const reflection=new Reflector(mergeGeometries(panes),{
    textureWidth:640,textureHeight:384,multisample:0,clipBias:.00025,color:0xe1ebfa,
    shader:{
      name:'G1000Glass',
      uniforms:{
        tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},
        split:{value:(left.position.x+right.position.x)/2},strength:{value:new Vector2()}
      },
      vertexShader:`
        uniform mat4 textureMatrix;
        uniform float split;
        uniform vec2 strength;
        varying vec4 projected;
        varying float opacity;
        void main() {
          projected = textureMatrix * vec4(position,1.);
          vec4 eye = modelViewMatrix * vec4(position,1.);
          float grazing = 1. - max(dot(normalize(normalMatrix * normal), -normalize(eye.xyz)), 0.);
          opacity = mix(strength.x, strength.y, step(split,position.x)) + .16 * grazing * grazing;
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader:`
        uniform sampler2D tDiffuse;
        uniform vec3 color;
        varying vec4 projected;
        varying float opacity;
        void main() {
          gl_FragColor = vec4(texture2DProj(tDiffuse, projected).rgb * color, opacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }
  })
  reflection.position.z=left.position.z
  reflection.renderOrder=1
  reflection.raycast=()=>{}
  const material=reflection.material as ShaderMaterial
  material.transparent=true
  material.depthWrite=false
  function update(r:ReturnType<typeof readings>,quality:Display['quality']) {
    const width=quality==='performance'?400:quality==='high'?960:640
    reflection.getRenderTarget().setSize(width,width*.6)
    const lit=.037+.052*(1-r.avionics)
    material.uniforms.strength.value.set(r.pfd==='off'?.21:lit,r.mfd==='off'?.21:lit)
  }
  return {reflection,update}
}
