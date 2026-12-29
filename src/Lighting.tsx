import { Environment, useEnvironment } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo } from 'react'
import { renderScale, useCockpitDisplay } from './CockpitDisplay'
import { DataTexture, DataUtils, HalfFloatType, Object3D, RGBAFormat } from 'three'
import { readings, type Panel } from './panel'

export function Airfield({night,airliner=false}:{night:boolean;airliner?:boolean}) {
  const {light,quality}=useCockpitDisplay()
  const dusk=light==='dusk'
  const field=useEnvironment({files:'/scenery/airfield.hdr'}) as DataTexture
  const map=useMemo(()=>{
    if(!dusk) return field
    // 低空沿太阳方向偏暖，天顶保留冷光。舷窗和材质反射共用同一份 HDR，不改加载器缓存。
    const {width,height,data}=field.image
    const pixels=new Uint16Array(data as Uint16Array)
    const sun=Array.from({length:width},(_,x)=>.78+.22*Math.cos((x/width-.30)*Math.PI*2))
    for(let y=0;y<height;y++) {
      const horizon=Math.exp(-Math.abs(y/height-.47)*11)
      for(let x=0;x<width;x++) {
        const warm=horizon*sun[x]
        const i=(y*width+x)*4
        pixels[i]=DataUtils.toHalfFloat(DataUtils.fromHalfFloat(pixels[i])*(.25+warm*1.32))
        pixels[i+1]=DataUtils.toHalfFloat(DataUtils.fromHalfFloat(pixels[i+1])*(.32+warm*.21))
        pixels[i+2]=DataUtils.toHalfFloat(DataUtils.fromHalfFloat(pixels[i+2])*(.65-warm*.5))
      }
    }
    const sky=new DataTexture(pixels,width,height,RGBAFormat,HalfFloatType)
    sky.mapping=field.mapping
    sky.colorSpace=field.colorSpace
    sky.flipY=field.flipY
    sky.minFilter=field.minFilter
    sky.magFilter=field.magFilter
    sky.needsUpdate=true
    return sky
  },[dusk,field])
  useEffect(()=>()=>map.dispose(),[map])
  const gl=useThree(s=>s.gl)
  const invalidate=useThree(s=>s.invalidate)
  // 座舱使用静态阴影，切换太阳方向或贴图尺寸时需要重新绘制。
  useLayoutEffect(()=>{
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[gl,invalidate,light,quality])
  return <Environment map={map} background
    backgroundIntensity={night ? .016 : dusk ? .125 : .79}
    environmentIntensity={night ? .075 : dusk ? .26 : airliner ? .42 : .32}
    backgroundRotation={[0,2.45,0]} environmentRotation={[0,2.45,0]}/>
}

export function Lighting({ night, p }: { night:boolean; p:Panel }) {
  const target = useMemo(() => {
    const aim = new Object3D()
    aim.position.set(.16,-.21,-.24)
    return aim
  }, [])
  const r = readings(p,night)
  const {light,quality} = useCockpitDisplay()
  const dusk = light==='dusk'
  const {shadow} = renderScale[quality]
  const backlight = night ? 1 : dusk ? .6 : 0

  return <>
    <Airfield night={night}/>
    <primitive object={target}/>
    <hemisphereLight args={['#dbeaff',dusk ? '#b87350' : '#806550',night ? .21 : dusk ? .31 : .38]}/>
    <directionalLight castShadow target={target}
      color={night ? '#95b7ff' : dusk ? '#ff9b52' : '#ffe6c7'} intensity={night ? .36 : dusk ? 2.56 : 3.18}
      position={dusk ? [-1.18,-.07,.62] : [-1.18,.65,.52]}
      shadow-mapSize={[shadow,shadow]} shadow-radius={shadow/768}
      shadow-bias={-.00009} shadow-normalBias={.00046}
      shadow-camera-near={.05} shadow-camera-far={4}
      shadow-camera-left={-1.32} shadow-camera-right={1.32}
      shadow-camera-top={.99} shadow-camera-bottom={-.99}/>
    <directionalLight color="#bedaff" target={target}
      position={[.94,.25,.72]} intensity={night ? .21 : dusk ? .25 : .38}/>
    {/* 双屏散射、遮光罩下沿、驾驶盘和座舱阅读灯使用各自的电路。 */}
    <pointLight position={[0,-.1,-.47]} intensity={r.pfd === 'off' ? 0 : r.avionics*.012} distance={.45} color="#80c3ff"/>
    <pointLight position={[.346,-.1,-.47]} intensity={r.mfd === 'off' ? 0 : r.avionics*.009} distance={.45} color="#b5dfff"/>
    <pointLight position={[-.155,-.1,-.45]} intensity={r.flood*.054*backlight} distance={.46} color="#ff9651"/>
    <pointLight position={[.18,-.219,-.49]} intensity={r.standby*.028*backlight} distance={.37} color="#ffb572"/>
    <pointLight position={[.19,-.55,-.39]} intensity={r.pedestal*.034*backlight} distance={.44} color="#ffac66"/>
    <pointLight position={[.062,.225,-.09]} intensity={r.lights.FloodLeft*.31} distance={1.19} color="#ffd59d"/>
    <pointLight position={[.29,.225,-.09]} intensity={r.lights.FloodRight*.31} distance={1.19} color="#ffd59d"/>
    <pointLight position={[.173,.20,.7]} intensity={r.lights.DomeSwitch*.43} distance={1.55} color="#ffddab"/>
  </>
}
