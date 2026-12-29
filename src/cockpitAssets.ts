import { useEnvironment, useGLTF } from '@react-three/drei'

export const airfield='/scenery/airfield.hdr'

export function prepareCockpit(aircraft:'c172'|'a320'|'737') {
  useGLTF.preload('/'+aircraft+'/cockpit.glb',false,false)
  useEnvironment.preload({files:airfield})
}
