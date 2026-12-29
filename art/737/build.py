"""737 MAX 8 机长位。Blender 后台独立生成，脚本间按安装平面聚合静件。"""
from pathlib import Path
from runpy import run_path

HERE=Path(__file__).resolve().parent
globals().update(run_path(str(HERE/'geometry.py')))
for args in [
    ('Panel','5d6976',.66,.09), ('PanelFace','505b66',.68,.1), ('Lining','777f89',.78),
    ('Rail','38424d',.62,.28), ('Seal','1c2025',.83), ('Gap','090b0d',.88),
    ('Fastener','b3b4b1',.27,.82), ('Oxide','505864',.36,.63), ('Trim','93999d',.39,.38),
    ('Lens','161c22',.24,.06), ('Cap','26292b',.49), ('Red','ad2319',.34,.04),
    ('Knob','c4c0b5',.48,.07), ('Pointer','17191c',.61), ('Legend','ffffff',.56),
    ('GlarePad','24262b',.76), ('Glass','91a4ad',.18,.22,.05),
    ('Display','141821',.145,.16), ('Contact','000000',.91), ('Handle','ded8c9',.36),
    ('Leather','2b2e33',.64), ('SeatCover','62656b',.93), ('Seam','a3a7a9',.8),
    ('Harness','222931',.76), ('Roof','858787',.81), ('Gaiter','484e53',.75),
    ('Chrome','a9b3b8',.22,.87), ('Table','545e67',.69), ('Fabric','333942',.9),
    ('ScreenCase','333943',.62,.08), ('Bone','c1baa5',.57), ('Guard','242325',.46),
    ('TrimBand','167b54',.58), ('RedGlass','521e19',.21), ('Tint','473929',.22,.1,.55),
    ('Ink','1d1f23',.58), ('Warning','be8b2b',.4), ('Backplate','24282b',.65)
]:
    finish(*args)
mounts={
    'Overhead':((0,430,-300),63,0),
    'Visor':((0,0,0),0,0),
    'RearTop':((0,568,182),90,0),
    'Forward':((0,-532,-621),-65,0),
    'Stand':((0,-621,-300),-90,0),
    'Aft':((0,-576,181),-90,0),
    'Sides':((0,-334,-167),-90,0)
}
for mount,parts in [('Overhead',['electrical','overhead']), ('RearTop',['aft']), ('Visor',['visor']),
                    ('Forward',['cdu']), ('Stand',['stand']), ('Aft',['radios']),
                    ('Sides',['sides']), (None,['front','shell','cabin'])]:
    before=set(geometry)
    for part in parts:
        run_path(str(HERE/(part+'.py')),init_globals=globals())
    if mount:
        for node in list(geometry):
            if node in before:
                continue
            if node not in coating:
                new=('Top' if mount=='Overhead' else mount)+node
                rename(node,new)
                node=new
            parents.setdefault(node,mount)

# 同一字形岛可作透光印字或独立灯字。面层和高频纹理使用独立 UV。
a,b=np.mgrid[-1:1:128j,-1:1:128j]
shadow=.83*np.exp(-np.maximum(0,np.hypot(a,b)-.42)**1.45*12)
map_texture('Contact',texture('Contact shadows',shadow,True),'Base Color')
engraving=texture('Engraving',mask,True)
for mat in ['Legend','Ink']:
    map_texture(mat,engraving,'Base Color')
rng=np.random.default_rng(737)
u,v=np.mgrid[:256,:256]*2*pi/256
noise=rng.normal(size=u.shape)
normal_maps={}
for name,mats,height,depth in [
    ('Baked enamel',['Panel','PanelFace','Lining','Bone','ScreenCase'],noise,.094),
    ('Cast rubber',['Seal','Cap','Guard','Gaiter'],noise,.138),
    ('Satin moulding',['Handle','Red','Roof','Table'],noise,.068),
    ('Vinyl',['Leather','GlarePad'],(noise+np.roll(noise,1,0)+np.roll(noise,1,1))*.38,.29),
    ('Woven',['Fabric','SeatCover','Harness'],np.cos(u*64)*.67+np.cos(v*32+np.sin(u*32))*.61,.31)
]:
    img=relief(name,height,depth)
    for mat in mats:
        normal_maps[mat]=img
        map_texture(mat,img,'Normal')

# 握持处细密擦痕只改变高光，基色保持干净。
polish=np.clip(.62+noise*.044,.4,.82)
for _ in range(46):
    x,y=rng.integers(0,256,2)
    t=np.arange(rng.integers(5,38))
    polish[(y+(t*rng.uniform(-.5,.5)).astype(int))%256,(x+t)%256]-=.15*np.sin(pi*t/len(t))
map_texture('Leather',texture('Leather sheen',np.repeat(polish[:,:,None],3,axis=2)),'Roughness')

# 防污织物的短纤维方向、色差与经纬纹使用同一套 UV。
fibres=noise*.072+np.roll(noise,1,0)*.042+np.roll(noise,1,1)*.028
nap=texture('Sheepskin',np.clip(fibres[:,:,None]+[.145,.149,.153],.025,.36),True)
map_texture('SeatCover',nap,'Base Color')

def xyz(v):
    return Vector((v[0]/1000,-v[2]/1000,v[1]/1000))

nodes={}
for name,(origin,rx,ry) in mounts.items():
    item=nodes[name]=bpy.data.objects.new(name,None)
    scene.collection.objects.link(item)
    item.location=xyz(origin)
    item.rotation_euler=(rx*pi/180,0,ry*pi/180)

for node,(verts,faces,uv) in geometry.items():
    origin=Vector(origins.get(node,(0,0,0)))
    mesh=bpy.data.meshes.new(node)
    mesh.from_pydata([xyz(Vector(p)-origin) for p in verts],[],faces,shade_flat=False)
    mesh.update()
    assert not mesh.validate(),node
    mat=coating.get(node,node)
    if not uv and mat in normal_maps:
        uv=[((x+z*.61)/55,(y-z*.39)/55) for x,y,z in verts]
    if uv:
        assert len(verts)==len(uv),node
        mesh.uv_layers.new().data.foreach_set('uv',[c for loop in mesh.loops for c in uv[loop.vertex_index]])
    normals=np.zeros((len(verts),3),np.float64)
    for f in mesh.polygons:
        n=np.array(f.normal)*f.area**.85
        for i in f.vertices:
            normals[i]+=n
    normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-14)
    mesh.normals_split_custom_set_from_vertices(normals.tolist())
    obj=nodes[node]=bpy.data.objects.new(node,mesh)
    scene.collection.objects.link(obj)
    obj.location=xyz(origin)
    mesh.materials.append(materials[mat])
for child,parent in parents.items():
    nodes[child].parent=nodes[parent]
    nodes[child].location-=xyz(origins.get(parent,(0,0,0)))

run_path(str(HERE/'occlusion.py'),init_globals=globals())

# 预览使用左座眼点，模型导出时不含预览相机和灯。
scene.world=bpy.data.worlds.new('Daylight')
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.87
cam=bpy.data.cameras.new('左座')
cam.sensor_fit='VERTICAL'
cam.angle_y=58*pi/180
cam.clip_start=.005
eye=bpy.data.objects.new('左座',cam)
scene.collection.objects.link(eye)
eye.location=xyz((-568,0,0))
eye.rotation_euler=Vector((.34,1,-.29)).to_track_quat('-Z','Y').to_euler()
scene.camera=eye
for name,position,power in [('机长窗',(-800,-40,-150),16),('副驾窗',(930,140,-130),13)]:
    light=bpy.data.lights.new(name,'AREA')
    light.shape='DISK'
    light.energy=power
    light.size=.66
    obj=bpy.data.objects.new(name,light)
    scene.collection.objects.link(obj)
    obj.location=xyz(position)
    obj.rotation_euler=(xyz((0,120,-600))-obj.location).to_track_quat('-Z','Y').to_euler()
scene.render.filepath='//render/'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view=area.spaces.active
        view.clip_start=.002
        view.region_3d.view_perspective='CAMERA'
        view.overlay.show_overlays=False
        view.shading.type='MATERIAL'
        view.shading.use_scene_world=True
        view.shading.use_scene_lights=True
for screen in bpy.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type=='FILE_BROWSER' and space.params:
                space.params.directory=b'/'*(space.params.bl_rna.properties['directory'].length_max-1)
                space.params.directory=b'//'
# 源文件展示冷舱，GLB 导出铰链中立位置，由机型按情景设置初态。
nodes['bat-guard'].rotation_euler.x=-1.76
nodes['bat'].rotation_euler.x=-.39
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'cockpit.blend'),compress=True)
nodes['bat-guard'].rotation_euler.x=nodes['bat'].rotation_euler.x=0
for obj in nodes.values():
    if obj.data and obj.data.uv_layers:
        tri=obj.modifiers.new('Export','TRIANGULATE')
        tri.keep_custom_normals=True
bpy.ops.export_scene.gltf(export_apply=True,filepath=str(HERE.parents[1]/'public/737/cockpit.glb'),
    export_format='GLB',export_yup=True,export_cameras=False,export_lights=False,
    export_animations=False,export_tangents=True,
    export_copyright='learning-airplane-driving | GPL-3.0-only')
