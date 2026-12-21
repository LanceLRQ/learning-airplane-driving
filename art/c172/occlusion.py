"""用 Cycles 将舱内静件的接触阴影烘成共用灰度图。由 build.py 在导出前运行。"""

size = 2048
strength = .55  # sRGB 衰减上限，完全遮蔽处仍有约 17% 的线性反射。
# 展 UV 时提高拼皮、座带、中央台的分辨率，给大面积底板和外壳较少的像素。
density = {
    'CabinIvory':.7, 'CabinVinyl':1, 'CabinFelt':.65, 'Carpet':.55,
    'Pillar':1, 'Lining':1, 'SeatHide':1.7, 'SeatInsert':1.7,
    'SeatGusset':1.2, 'SeatWebbing':1.3, 'PedestalShell':1.3,
    'PedestalFace':1.8, 'SelectorPlate':2,
}

# 只拼接静件副本。按原始面角次序把 UV 写回各自网格，保留法线贴图的 UV。
mesh = bpy.data.meshes.new('Bake')
proxy = bpy.data.objects.new('Bake',mesh)
scene.collection.objects.link(proxy)
positions,scaled,faces = [],[],[]
for name,scale in density.items():
    src = nodes[name].data
    start = len(positions)
    positions.extend(v.co for v in src.vertices)
    scaled.extend(v.co*scale for v in src.vertices)
    faces.extend([i+start for i in f.vertices] for f in src.polygons)
mesh.from_pydata(scaled,[],faces,shade_flat=False)
bpy.context.view_layer.objects.active = proxy
proxy.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.18,island_margin=.001)
bpy.ops.object.mode_set(mode='OBJECT')
mesh.vertices.foreach_set('co',np.array(positions,np.float32).ravel())
mesh.update()
mesh.normals_split_custom_set([n.vector for name in density for n in nodes[name].data.corner_normals])
uv = np.empty(len(mesh.loops)*2,np.float32)
mesh.uv_layers.active.data.foreach_get('uv',uv)

# 烘焙遮挡量，未落在像素中心的极窄倒角默认为零遮挡，避免出现断续黑边。
material = bpy.data.materials.new('Bake')
mesh.materials.append(material)
graph = material.node_tree
ao = graph.nodes.new('ShaderNodeAmbientOcclusion')
ao.inputs['Distance'].default_value = .18
ao.samples = 128
invert = graph.nodes.new('ShaderNodeInvert')
emission = graph.nodes.new('ShaderNodeEmission')
graph.links.new(ao.outputs['AO'],invert.inputs['Color'])
graph.links.new(invert.outputs['Color'],emission.inputs['Color'])
graph.links.new(emission.outputs[0],graph.nodes.get('Material Output').inputs['Surface'])
image = bpy.data.images.new('Cabin AO',size,size)
image.colorspace_settings.name = 'Non-Color'
target = graph.nodes.new('ShaderNodeTexImage')
target.image = image
graph.nodes.active = target

# 带支点的活动件不投影。跳过原件、玻璃、文字、机翼和细小针脚。
for name,obj in nodes.items():
    obj.hide_render = (name in origins or name in density or name.startswith('Airframe')
                       or name in ('Legend','CabinGlass','CabinSmoke','Lens','SeatThread'))
engine,samples = scene.render.engine,scene.cycles.samples
scene.render.engine = 'CYCLES'
scene.cycles.samples = 1  # 射线数由 AO 节点控制。
bpy.ops.object.bake(type='EMIT',margin=4,margin_type='EXTEND',use_clear=True)
scene.render.engine,scene.cycles.samples = engine,samples
for obj in nodes.values():
    obj.hide_render = False
bpy.data.objects.remove(proxy,do_unlink=True)
bpy.data.meshes.remove(mesh)
bpy.data.materials.remove(material)

# 岛外已作延展，分两次低通滤除射线噪声。保留原色作 glTF 的 baseColorFactor。
rgba = np.empty((size,size,4),np.float32)
image.pixels.foreach_get(rgba.ravel())
shade = rgba[:,:,0]
for axis in (0,1,0,1):
    shade = (np.roll(shade,1,axis)+shade*2+np.roll(shade,-1,axis))*.25
rgba[:,:,:3] = 1-strength*shade[:,:,None]
image.colorspace_settings.name = 'sRGB'
image.pixels.foreach_set(rgba.ravel())
image.pack()

offset = 0
for name in density:
    src = nodes[name].data
    layer = src.uv_layers.new(name='Cabin AO')
    end = offset+len(src.loops)*2
    layer.data.foreach_set('uv',uv[offset:end])
    src.uv_layers.active_index = 0
    offset = end
    graph = materials[name].node_tree
    coords = graph.nodes.new('ShaderNodeUVMap')
    coords.uv_map = layer.name
    coords.location = (-1140,340)
    tex = graph.nodes.new('ShaderNodeTexImage')
    tex.image = image
    tex.location = (-900,340)
    mul = graph.nodes.new('ShaderNodeMix')
    mul.location = (-490,340)
    mul.data_type = 'RGBA'
    mul.blend_type = 'MULTIPLY'
    mul.inputs[0].default_value = 1
    mul.inputs[6].default_value = materials[name].diffuse_color
    graph.links.new(coords.outputs[0],tex.inputs['Vector'])
    graph.links.new(tex.outputs['Color'],mul.inputs[7])
    graph.links.new(mul.outputs[2],graph.nodes.get('Principled BSDF').inputs['Base Color'])
