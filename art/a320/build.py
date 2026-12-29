"""原创 A320neo 固定座舱。机长眼高为 Y=0，X 右正、Z 向前为负。"""
from pathlib import Path
from runpy import run_path

HERE=Path(__file__).resolve().parent
globals().update(run_path(str(HERE/'geometry.py')))
for args in [
    ('ElecPlate','657686',.71,.04), ('Panel','556678',.68,.09),
    ('Lining','607084',.82), ('Rail','414b57',.73,.15), ('Seal','222731',.8),
    ('Gap','090d12',.87), ('Fastener','b2b1a9',.29,.81), ('Oxide','555f65',.46,.67),
    ('Trim','a5aaa8',.47,.29), ('Lens','141b21',.25,.04), ('Cap','2d3033',.41,.07),
    ('Red','b0352a',.4,.11), ('Burgundy','80221d',.35,.03), ('Knob','a4a49b',.57),
    ('Pointer','eeeade',.62), ('Bus','58be71',.62), ('Legend','ffffff',.54),
    ('GlarePad','272d35',.77), ('Glass','769bb2',.17,.28,.06), ('Display','161c26',.155,.18), ('Contact','000000',.93),
    ('Leather','536678',.57), ('SeatCover','253b59',.89), ('Seam','7a8b9e',.81),
    ('Harness','1f2732',.71), ('Roof','888f98',.8), ('Gaiter','475467',.73),
    ('Flute','bcb9ad',.47,.1), ('Chrome','adbbca',.27,.83), ('Table','505e71',.58),
    ('PanelFace','485869',.67,.09), ('Fabric','3c4955',.88), ('ScreenCase','333e48',.66,.08)
]:
    finish(*args)
# 按安装面合批固定件。中央台前段有坡度，后段水平，保持各枢轴与命名独立。
mounts={
    'Visor':((0,38,0),0,0),
    'Overhead':((0,470,-315),63,0),
    'Pedestal':((0,-620,-665),-82,0),
    'Aft':((0,-694,-138),-90,0),
    'Shelf':((0,-424,0),-90,0),
    'Tablet':((-1034,-12,-197),-12,64),
    'RightTablet':((1034,-12,-197),-12,-64)
}
for mount,parts in [('Overhead',['overhead']), ('Pedestal',['pedestal','quadrant']),
                    ('Aft',['aft']), ('Shelf',['sides']), ('Tablet',['tablet']),
                    ('RightTablet',['tablet']), ('Visor',['glareshield']), (None,['front','cabin','seats'])]:
    before=set(geometry)
    for part in parts:
        run_path(str(HERE/(part+'.py')),init_globals=globals())
    if mount:
        for node in list(geometry):
            if node in before:
                continue
            if node not in coating and node!='ElecPlate':
                new=('Top' if mount=='Overhead' else mount)+node
                rename(node,new)
                node=new
            parents.setdefault(node,mount)

# 自建的细纹法线和面板接触阴影。独立的字形透明图集供按钮灯窗与夜光铭牌使用。
a,b=np.mgrid[-1:1:128j,-1:1:128j]
shadow=.75*np.exp(-np.maximum(0,np.hypot(a,b)-.49)*9)
map_texture('Contact',texture('Contact shadows',shadow,True),'Base Color')
map_texture('Legend',texture('Engraving',mask,True),'Base Color')
rng=np.random.default_rng(320)
size=256
u,v=np.mgrid[:size,:size]*2*pi/size
noise=rng.normal(size=(size,size))
normal_maps={}
for name,mats,height,depth in [
    ('Powder coat',['Panel','PanelFace','ScreenCase','Lining'],noise,.097),
    ('Cast rubber',['Seal','Knob','Cap','Gaiter','Flute'],noise,.125),
    ('Vinyl',['GlarePad','Leather'],(noise+np.roll(noise,1,0)+np.roll(noise,1,1))*.45,.24),
    ('Woven',['Fabric','SeatCover','Harness'],np.cos(u*64)*.72+np.cos(v*32+np.sin(u*32))*.55+
     .34*np.cos(v*5+u*7)+noise*.24,.38)
]:
    img=relief(name,height,depth)
    for mat in mats:
        normal_maps[mat]=img
        map_texture(mat,img,'Normal')
y,x=np.mgrid[52:-52:416j,-165:165:1320j]
ao=np.ones_like(x)
for cx,cy,w,h in [(-43,27,34,19),(43,27,34,19),(-131,31,23,23),(-131,1,23,23),(74,17,23,23),
                  (-11,27,22,22),(11,27,22,22),(0,-22,23,23)]+[(i,-32,23,23) for i in [-130,-97,-40,40,97,130]]:
    d=np.hypot(np.maximum(0,np.abs(x-cx)-w/2+1.4),np.maximum(0,np.abs(y-cy+.9)-h/2+1.4))
    ao*=1-.77*np.exp(-np.maximum(0,d-1.4)/2.17)
paint=np.asarray([.36,.425,.48])*(ao+rng.normal(0,.031,x.shape))[:,:,None]
map_texture('ElecPlate',texture('Switch occlusion',paint,True),'Base Color')
map_texture('ElecPlate',relief('Satin',rng.normal(size=x.shape),.106),'Normal')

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
    if mat=='ElecPlate':
        uv=[(.5+x/330,.5+y/104) for x,y,z in verts]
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
    # 中央台键帽和侧杆的侧壁收光，倒角保留一圈抛光高光。局部朝外为 Blender -Y。
    if mat=='Cap' and parents.get(node) in ('Pedestal','Shelf','Aft'):
        front=np.maximum(0,-normals[:,1])
        shade=.42+.4*front+.29*np.sin(front*pi)
        colors=np.ones((len(verts),4),np.float32)
        colors[:,:3]=shade[:,None]
        layer=mesh.color_attributes.new(name='Edge',type='BYTE_COLOR',domain='POINT')
        layer.data.foreach_set('color',colors.ravel())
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
eye.location=xyz((-600,0,0))
eye.rotation_euler=Vector((.39,1,-.28)).to_track_quat('-Z','Y').to_euler()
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
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'cockpit.blend'),compress=True)
for obj in nodes.values():
    if obj.data and obj.data.uv_layers:
        tri=obj.modifiers.new('Export','TRIANGULATE')
        tri.keep_custom_normals=True
bpy.ops.export_scene.gltf(export_apply=True,filepath=str(HERE.parents[1]/'public/a320/cockpit.glb'),
    export_format='GLB',export_yup=True,export_cameras=False,export_lights=False,
    export_animations=False,export_tangents=True,export_vertex_color='ACTIVE',
    export_copyright='learning-airplane-driving | GPL-3.0-only')
