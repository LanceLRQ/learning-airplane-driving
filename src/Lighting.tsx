import { Environment } from '@react-three/drei'
import { useMemo } from 'react'
import { Object3D } from 'three'
import { readings, type Panel } from './panel'

export function Lighting({ night, p }: { night:boolean; p:Panel }) {
  const target = useMemo(() => {
    const aim = new Object3D()
    aim.position.set(.16,-.21,-.24)
    return aim
  }, [])
  const r = readings(p,night)
  const c = p.controls

  return <>
    <Environment files="/scenery/airfield.hdr" background
      backgroundIntensity={night ? .015 : .86}
      environmentIntensity={night ? .065 : .35}
      backgroundRotation={[0, 2.45, 0]} environmentRotation={[0, 2.45, 0]} />
    <primitive object={target}/>
    <hemisphereLight args={['#dbeaff','#806550',night ? .21 : .38]}/>
    <directionalLight castShadow target={target}
      color={night ? '#95b7ff' : '#ffe5bd'} intensity={night ? .36 : 3.05}
      position={[-1.18, .65, .52]}
      shadow-mapSize={[2048,2048]} shadow-radius={3}
      shadow-bias={-.00009} shadow-normalBias={.00046}
      shadow-camera-near={.05} shadow-camera-far={4}
      shadow-camera-left={-1.32} shadow-camera-right={1.32}
      shadow-camera-top={.99} shadow-camera-bottom={-.99}/>
    <directionalLight color="#bedaff" target={target}
      position={[.94,.25,.72]} intensity={night ? .21 : .38}/>
    {/* 双屏散射、遮光罩下沿、驾驶盘和座舱阅读灯使用各自的电路。 */}
    <pointLight position={[0,-.1,-.47]} intensity={r.pfd === 'off' ? 0 : r.avionics*.012} distance={.45} color="#80c3ff"/>
    <pointLight position={[.346,-.1,-.47]} intensity={r.mfd === 'off' ? 0 : r.avionics*.009} distance={.45} color="#b5dfff"/>
    <pointLight position={[-.155,-.1,-.45]} intensity={night ? r.flood*.054 : 0} distance={.46} color="#ff9651"/>
    <pointLight position={[.18,-.219,-.49]} intensity={night ? r.standby*.028 : 0} distance={.37} color="#ffb572"/>
    <pointLight position={[.19,-.55,-.39]} intensity={night ? r.pedestal*.034 : 0} distance={.44} color="#ffac66"/>
    <pointLight position={[.062,.225,-.09]} intensity={c.Bat*c.FloodLeft*.31} distance={1.19} color="#ffd59d"/>
    <pointLight position={[.29,.225,-.09]} intensity={c.Bat*c.FloodRight*.31} distance={1.19} color="#ffd59d"/>
    <pointLight position={[.173,.20,.7]} intensity={c.Bat*c.DomeSwitch*.43} distance={1.55} color="#ffddab"/>
  </>
}
