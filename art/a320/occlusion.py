"""用 Cycles 将舱内静件的接触阴影烘成共用灰度图。由 build.py 在导出前运行。"""

size = 2048
strength = .59
density = {
    'Lining':.6, 'PanelFace':1.35, 'GlarePad':.9, 'Roof':.45, 'Fabric':.8, 'Rail':.58,
    'Leather':.93, 'Table':.8, 'seat':1.1, 'right-seat':1.1, 'TopPanel':2.5, 'TopLining':.42,
    'VisorPanelFace':2.6, 'PedestalPanel':2.5, 'PedestalScreenCase':3, 'AftPanel':2.5,
    'ShelfLeather':1.2, 'ShelfRoof':.9, 'ShelfGaiter':2
}
bpy.context.view_layer.update()

# 只拼接静件副本。按原始面角次序把 UV 写回各自网格，保留法线贴图的 UV。
mesh = bpy.data.meshes.new('Bake')
proxy = bpy.data.objects.new('Bake',mesh)
scene.collection.objects.link(proxy)
positions,scaled,faces = [],[],[]
for name,scale in density.items():
    src = nodes[name].data
    start = len(positions)
    world=nodes[name].matrix_world
    positions.extend(world @ v.co for v in src.vertices)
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
normal=[]
for name in density:
    rotation=nodes[name].matrix_world.to_3x3()
    normal.extend(rotation @ n.vector for n in nodes[name].data.corner_normals)
mesh.normals_split_custom_set(normal)
uv = np.empty(len(mesh.loops)*2,np.float32)
mesh.uv_layers.active.data.foreach_get('uv',uv)

# 烘焙遮挡量，未落在像素中心的极窄倒角默认为零遮挡，避免出现断续黑边。
material = bpy.data.materials.new('Bake')
mesh.materials.append(material)
graph = material.node_tree
ao = graph.nodes.new('ShaderNodeAmbientOcclusion')
ao.inputs['Distance'].default_value = .18
ao.samples = 64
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

# 避免贴花和活动件在静态板上留下实心黑块。固定边框参与遮挡。
for name,obj in nodes.items():
    mat=coating.get(name,name)
    obj.hide_render = name in density or mat in ('Legend','Glass','Contact','Display') or name[:1].islower()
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
    material = src.materials[0].copy()
    src.materials[0] = material
    graph = material.node_tree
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
    mul.inputs[6].default_value = material.diffuse_color
    graph.links.new(coords.outputs[0],tex.inputs['Vector'])
    graph.links.new(tex.outputs['Color'],mul.inputs[7])
    graph.links.new(mul.outputs[2],graph.nodes.get('Principled BSDF').inputs['Base Color'])
