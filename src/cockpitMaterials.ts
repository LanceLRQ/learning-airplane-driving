import {
  DataTexture, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter, Mesh,
  type MeshStandardMaterial, type Object3D, type Texture
} from 'three'

type Surface='paint'|'visor'|'dial'|'cap'
type Aircraft='c172'|'a320'|'737'

// R 是边缘遮蔽，G 是漆面粗糙度。遮光罩下缘挡光，指腹反复接触的端面略抛光。
function finishMap(surface:Surface) {
  const panel=surface==='paint'||surface==='visor'
  const width=panel?512:64,height=panel?128:64
  const data=new Uint8Array(width*height*4)
  let seed=172
  for(let i=0;i<width*height;i++) {
    const x=(i%width+.5)/width*2-1,y=(Math.floor(i/width)+.5)/height*2-1
    const radius=surface==='dial'?Math.hypot(x,y):Math.max(Math.abs(x),Math.abs(y))
    const rim=Math.min(1,radius)**5
    const shade=surface==='visor'?.71*((y+1)/2)**3+.25*((1-y)/2)**8:.31*rim
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const grain=seed/4294967296-.5
    data[i*4]=255*(1-shade)
    data[i*4+1]=255*(panel?.82-.09*rim+grain*.06:.68+.17*rim+grain*.13)
    data[i*4+3]=255
  }
  const map=new DataTexture(data,width,height)
  map.channel=2
  map.generateMipmaps=true
  map.minFilter=LinearMipmapLinearFilter
  map.magFilter=LinearFilter
  map.needsUpdate=true
  return map
}

// 只在场景副本上调用。保留 GLB 的法线和烘焙 UV，不向 useGLTF 缓存写入材质或采样设置。
export function cockpitMaterials(root:Object3D,aircraft:Aircraft) {
  const owned:{dispose():void}[]=[]
  const finishes:Partial<Record<Surface,DataTexture>>={}
  const maps=new Map<Texture,Texture>()
  root.traverse(obj=>{
    if(!(obj instanceof Mesh)) return
    const mat:MeshStandardMaterial=obj.material=obj.material.clone()
    owned.push(mat)
    if(mat.map && (aircraft!=='c172'||mat.name==='Legend')) {
      if(!maps.has(mat.map)) {
        const map=mat.map.clone()
        map.anisotropy=8
        maps.set(mat.map,map)
      }
      mat.map=maps.get(mat.map)!
    }
    const name=obj.name
    const visor=obj.parent?.name==='Visor'
    const overhead=obj.parent?.name==='Overhead'
    let surface:Surface|undefined
    if(aircraft==='c172') {
      if(['Plate','Case','SwitchPanel'].includes(name)) surface='paint'
      if(/^(Mfd)?(Altitude|Course|FMS|Heading|COM|NAV|COMVolume|NAVVolume|Range)(Inner)?$/.test(name) || mat.name==='DimCap') surface='dial'
      if(['Alt','Bat','Bus1','Bus2','Standby','Backup'].includes(name)) surface='cap'
      if(name==='Button') mat.roughness=.37
      if(name==='COMInner') mat.color.multiplyScalar(2.8)
      if(name==='Key') {
        // OFF 零位向左，避开中央挂环轴，只涂高出黑色嵌槽的指向圆点。
        const geometry=obj.geometry=obj.geometry.clone()
        owned.push(geometry)
        const {position}=geometry.attributes
        const colors=new Float32BufferAttribute(new Float32Array(position.count*3).fill(1),3)
        for(let i=0;i<position.count;i++)
          if(position.getX(i)<-.004&&position.getZ(i)>.0192) colors.setXYZ(i,2.25,2.2,2.2)
        geometry.setAttribute('color',colors)
        mat.vertexColors=true
      }
    } else if(visor||overhead) {
      if(name==='VisorPanelFace') surface='visor'
      if(['ElecPlate','TopPanel','TopBone'].includes(name)) surface='paint'
      if(mat.name==='Knob') surface='dial'
      if(['Cap','Guard','Red'].includes(mat.name)&&!name.startsWith('Top')) surface='cap'
    }
    if(['Metal','Key','Screw','BlackOxide','Chrome','TopChrome','VisorChrome'].includes(name)
      || ((overhead||visor)&&mat.name==='Fastener')) {
      mat.roughness*=.79
      mat.metalness*=.82
    }
    if(!surface) return
    // 单独投影到零位正面。无 UV 的拨钮也能随机构转动，原顶点、索引和拾取面不变。
    const geometry=obj.geometry=obj.geometry.clone()
    owned.push(geometry)
    geometry.computeBoundingBox()
    const {min,max}=geometry.boundingBox!
    const position=geometry.attributes.position
    const uv=new Float32BufferAttribute(new Float32Array(position.count*2),2)
    for(let i=0;i<position.count;i++)
      uv.setXY(i,(position.getX(i)-min.x)/(max.x-min.x),(position.getY(i)-min.y)/(max.y-min.y))
    geometry.setAttribute('uv2',uv)
    mat.aoMap=mat.roughnessMap=finishes[surface]??=finishMap(surface)
    const panel=surface==='paint'||surface==='visor'
    mat.roughness=panel?.73:surface==='dial'?.56:.58
    mat.normalScale.multiplyScalar(panel?1.33:surface==='dial'?.66:.45)
    // 键帽侧壁和旋钮齿槽比正面少受环境光。用原倒角法线过渡，不覆盖刻字或指示线。
    if(!panel) {
      const guard=aircraft==='737'&&name==='bat-guard'
      if(guard) {
        mat.transparent=true
        mat.color.setHex(0x465367)
        mat.roughness=.42
      }
      const channels=guard?4:3
      const colors=new Float32BufferAttribute(new Float32Array(position.count*channels),channels)
      for(let i=0;i<position.count;i++) {
        const face=Math.max(0,geometry.attributes.normal.getZ(i))
        // 只压暗 MASTER 双片相对的窄倒角，保留原行程和两侧防滑筋。
        const seam=name==='Alt'?uv.getX(i)>.99:name==='Bat'&&uv.getX(i)<.01
        const shade=seam?.12:.52+.48*face
        // BAT 盖正面可见杆帽，厚边和铰链阻光。整块网格仍遮挡鼠标射线。
        if(guard) colors.setXYZW(i,shade,shade,shade,1-.51*face**4)
        else colors.setXYZ(i,shade,shade,shade)
      }
      geometry.setAttribute('color',colors)
      mat.vertexColors=true
    }
  })
  return ()=>{
    for(const resource of owned) resource.dispose()
    for(const map of maps.values()) map.dispose()
    for(const map of Object.values(finishes)) map.dispose()
  }
}
