import { Environment } from '@react-three/drei'
import { useMemo } from 'react'
import { Object3D } from 'three'

export function Lighting({ night, light }: { night: boolean; light: number }) {
  const panel = useMemo(() => {
    const target = new Object3D()
    target.position.set(0, -.14, -.61)
    return target
  }, [])

  return <>
    <Environment files="/scenery/airfield.hdr" background
      backgroundIntensity={night ? .015 : .91}
      environmentIntensity={night ? .075 : .38}
      backgroundRotation={[0, 2.45, 0]} environmentRotation={[0, 2.45, 0]} />
    <primitive object={panel}/>
    <hemisphereLight args={['#dbeaff', '#806550', night ? .24 : .38]}/>
    <directionalLight castShadow target={panel}
      color={night ? '#95b7ff' : '#ffe5ba'} intensity={night ? .48 : 3.4}
      position={[-1.3, 1.25, .87]}
      shadow-mapSize={[2048, 2048]} shadow-radius={3.5}
      shadow-bias={-.00008} shadow-normalBias={.00038}
      shadow-camera-near={.05} shadow-camera-far={4}
      shadow-camera-left={-.65} shadow-camera-right={.65}
      shadow-camera-top={.52} shadow-camera-bottom={-.52}/>
    <directionalLight color="#bedaff" target={panel}
      position={[.9,.25,.52]} intensity={night ? .24 : .32}/>
    {/* 屏幕冷光和遮光罩下的暖色泛光，均随有效亮度衰减。 */}
    <pointLight position={[0, -.12, -.5]} intensity={light * .013}
      distance={.44} color="#82c9ff"/>
    <pointLight position={[-.18, -.06, -.44]} intensity={night ? light * .056 : 0}
      distance={.53} color="#ff9651"/>
    <pointLight position={[.21, -.13, -.49]} intensity={night ? light * .036 : 0}
      distance={.45} color="#ffac60"/>
  </>
}
