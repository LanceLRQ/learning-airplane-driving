"""项目自有基础几何与单线刻字。面板局部 X 向右、Y 向上，Z 朝操作者，单位毫米。"""
from math import pi, sin, cos, atan2, hypot
from pathlib import Path
from collections import defaultdict
import bpy
import numpy as np
from mathutils import Vector

HERE = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'

# 颜色为 sRGB。外壳、玻璃和金属件分别控制粗糙度与金属度。
materials = {}
def finish(name, hex_color, rough, metal=0, alpha=1):
    m = materials[name] = bpy.data.materials.new(name)
    color = [((v / 255 + .055) / 1.055)**2.4 for v in bytes.fromhex(hex_color)]
    m.diffuse_color = (*color, alpha)
    shader = m.node_tree.nodes.get('Principled BSDF')
    for param, val in [('Base Color', m.diffuse_color), ('Roughness', rough),
                       ('Metallic', metal), ('Alpha', alpha)]:
        shader.inputs[param].default_value = val
    m.use_backface_culling = True
    if alpha < 1 or name in ('Legend','Ink','Contact'):
        m.surface_render_method = 'BLENDED'

parents = {}

# 按节点合并静件，单独指定活动件的材质及旋转中心。
geometry = defaultdict(lambda: ([], [], []))
origins = {}
coating = {}
def moving(node, material, x, y, z):
    coating[node] = material
    origins[node] = (x, y, z)
    return node

def add(node, points, faces, tex=()):
    vertices, polygons, uv = geometry[node]
    start = len(vertices)
    vertices.extend(points)
    polygons.extend([tuple(i + start for i in face) for face in faces])
    uv.extend(tex)

def loft(node, sections, caps=True):
    n = len(sections[0])
    faces = [(j+i, j+(i+1)%n, j+(i+1)%n+n, j+i+n)
             for j in range(0, n*(len(sections)-1), n) for i in range(n)]
    if caps:
        faces.extend([list(reversed(range(n))), list(range(n*(len(sections)-1), n*len(sections)))])
    add(node, [p for row in sections for p in row], faces)

def rect(w, h, r, steps=3):
    return [(sx*(w/2-r) + r*cos(a), sy*(h/2-r) + r*sin(a))
            for i, (sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1)))
            for a in [(i+j/steps)*pi/2 for j in range(steps+1)]]

# z 是正面的位置。背面、外沿及倒角均有实体几何。
def box(node, x, y, z, w, h, d, r=.8, bevel=.3, angle=0):
    r = min(w*.49,h*.49,r)
    b = min(d*.45,r*.89,bevel)
    steps = 7 if r>=8 else 4 if r>2 else 2
    shell = []
    for offset, inset in [(-d,0), (-b,0),(-b*.293,b*.293), (0,b)]:
        shell.append([(x+a*cos(angle)-c*sin(angle), y+c*cos(angle)+a*sin(angle), z+offset)
                      for a,c in rect(w-inset*2,h-inset*2,r-inset,steps)])
    loft(node,shell)

def lathe(node, x, y, profile, n=28, teeth=0, tilt=0):
    sections = []
    base = profile[0][0]
    for z,r in profile:
        ring = []
        for i in range(n):
            a = 2*pi*i/n
            radius = r - (teeth if i%2 else 0)
            dy = radius*sin(a)
            ring.append((x+radius*cos(a), y+dy*cos(tilt)-(z-base)*sin(tilt),
                         base+(z-base)*cos(tilt)+dy*sin(tilt)))
        sections.append(ring)
    loft(node, sections)

def disk(node,x,y,z,r,d,n=24,bevel=.3):
    b = min(bevel,d*.45,r*.4)
    lathe(node,x,y,[(z-d,r),(z-b,r),(z,r-b)],n)

def plane(node,x,y,z,w,h,uv=((0,0),(1,0),(1,1),(0,1)),angle=0):
    add(node,[(x+a*w*cos(angle)-b*h*sin(angle),y+a*w*sin(angle)+b*h*cos(angle),z)
              for a,b in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))],[(0,1,2,3)],uv)

def screw(x,y,z,r=2.7):
    plane('Contact',x+.28,y-.3,z+.05,r*4,r*4)
    disk('Seal',x,y,z+.29,r*1.26,.55,18)
    lathe('Fastener',x,y,[(z+.1,r),(z+.42,r),(z+.86,r*.82),(z+1,r*.66)],20)
    a = sin(x*14+y)
    for t in (a,a+pi/2):
        box('Gap',x,y,z+1.05,r*1.19,r*.27,.18,.17,.04,t)

# 自绘单线工业字，逐笔光栅化为 RGBA 遮罩。每个字串共用一个 UV 岛。
alphabet = {
    '&':'681211204151520507185864',
    'A':'080420406468 0565','B':'08005061635404 5465675808',
    'C':'6150100107185867','D':'08004061674808','E':'60000868 0454',
    'F':'080060 0454','G':'61501001071858676434','H':'0008 6068 0464',
    'I':'1050 3038 1858','J':'20606758180705','K':'0008 6006 2368',
    'L':'000868','M':'0800346068','N':'08006860','O':'105061675818070110',
    'P':'08005061635404','Q':'105061675818070110 4568','R':'08005061635404 3468',
    'S':'615010010314546567581807','T':'0060 3038','U':'000718586760',
    'V':'0003386360','W':'00071834586760','X':'0068 6008','Y':'003460 3438',
    'Z':'00600868','0':'105061675818070110 1761','1':'123038 1858',
    '2':'0201105061630868','3':'006034546567581807','4':'6068 500565',
    '5':'600004546567581807','6':'6150100107185867655404','7':'00606328',
    '8':'105061635414030110 1405071858676554','9':'0718586761501001031464',
    '-':'1464','+':'0464 3137','/':'0860','.':'3738',':':'3233 3637',
    '>':'116417','<':'510457','=':'0262 0666',' ':'','*':'0464 3038 1167 1761',
    '^':'3830 133053','_':'3038 153855','~':'0464 210427 416447','!':'3035 3738'
}
SIZE = 3072
mask = np.zeros((SIZE,SIZE),np.float32)
mask[:28,:28] = 1
glyphs = {}
pen_x, pen_y = 38, 6
def glyph(text):
    global pen_x,pen_y
    if text in glyphs:
        return glyphs[text]
    w = 30*len(text)
    if pen_x+w+8>=SIZE:
        pen_x,pen_y = 6,pen_y+54
    assert pen_y+48<SIZE
    for i,char in enumerate(text):
        for segment in alphabet[char].split():
            points = [(pen_x+5+i*30+int(a)*3.3,pen_y+5+int(b)*4)
                      for a,b in zip(segment[::2],segment[1::2])]
            for (a,b),(c,d) in zip(points,points[1:]):
                y,x = np.mgrid[pen_y:pen_y+42,pen_x+i*30:pen_x+(i+1)*30]
                t = np.clip(((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2),0,1)
                alpha = np.clip(3.05-np.hypot(x-a-t*(c-a),y-b-t*(d-b)),0,1)
                mask[y,x] = np.maximum(mask[y,x],alpha)
    uv = [(u/SIZE,1-v/SIZE) for u,v in [(pen_x,pen_y+42),(pen_x+w,pen_y+42),(pen_x+w,pen_y),(pen_x,pen_y)]]
    pen_x += w+12
    glyphs[text] = uv
    return uv

SOLID = [(u/SIZE,1-v/SIZE) for u,v in ((10,18),(18,18),(18,10),(10,10))]
def line(x,y,x2,y2,z,t=.54):
    plane('Legend',(x+x2)/2,(y+y2)/2,z+.07,hypot(x2-x,y2-y),t,SOLID,atan2(y2-y,x2-x))

def arc(x,y,z,r,a,b,t=.65,material='Legend',n=24):
    points = [(x+s*cos(a+(b-a)*i/n),y+s*sin(a+(b-a)*i/n),z+.07)
              for i in range(n+1) for s in (r+t/2,r-t/2)]
    add(material,points,[(i,i+2,i+3,i+1) for i in range(0,n*2,2)],SOLID[:2]*(n+1) if material=='Legend' else [])

# 每块铭牌复用字形图集，单独受相应的调光器控制。
def texture(name, data, color=False):
    h,w = data.shape[:2]
    im = bpy.data.images.new(name,w,h,alpha=True)
    if not color:
        im.colorspace_settings.name = 'Non-Color'
    rgba = np.ones((h,w,4),np.float32)
    if data.ndim==2:
        rgba[:,:,3] = data
    else:
        rgba[:,:,:3] = data
    im.pixels.foreach_set(np.ascontiguousarray(rgba[::-1]).ravel())
    im.pack()
    return im

def map_texture(mat,img,channel):
    m = materials[mat]
    graph = m.node_tree
    p = graph.nodes.get('Principled BSDF')
    tex = graph.nodes.new('ShaderNodeTexImage')
    tex.image = img
    tex.location = (-900,200 - len(graph.nodes)*165)
    output = tex.outputs['Color']
    if channel=='Normal':
        normal = graph.nodes.new('ShaderNodeNormalMap')
        normal.location = (-505,-490)
        graph.links.new(output,normal.inputs['Color'])
        output = normal.outputs['Normal']
    graph.links.new(output,p.inputs[channel])
    if mat in ('Legend','Ink','Contact'):
        graph.links.new(tex.outputs['Alpha'],p.inputs['Alpha'])

def relief(name, height, scale):
    gy,gx = np.gradient(height)
    normal = np.stack([-gx*scale,gy*scale,np.ones_like(gx)],axis=-1)
    normal /= np.linalg.norm(normal,axis=2,keepdims=True)
    return texture(name,normal*.5+.5)

def rename(node, new):
    geometry[new]=geometry.pop(node)
    moving(new,node,0,0,0)

def ink(text,x,y,z=0,h=4,w=60,node='Legend'):
    plane(node,x,y,z+.11,min(w,len(text)*h*.67),h,glyph(text))

def stud(x,y,z=0):
    plane('Contact',x+.32,y-.35,z+.05,15,15)
    disk('Gap',x,y,z+.1,4.4,.45)
    lathe('Fastener',x,y,[(z,4),(z+.44,4),(z+.76,3.66)],20)
    lathe('Oxide',x,y,[(z+.68,3.33),(z+1.14,3.17),(z+1.28,2.82)],20)
    box('Gap',x,y,z+1.31,5.52,.81,.32,.29,.15,sin(x+y))

def fascia(x,y,w,h,z=0,mat='Panel'):
    box(mat,x,y,z,w-1.1,h-1.1,8,2.7,.82)
    for xx in (x-w/2+6 if w<50 else x-w/2+8,x+w/2-6 if w<50 else x+w/2-8):
        for yy in (y-h/2+8,y+h/2-8):
            stud(xx,yy,z)

def knob(x,y,z,r,name=None,angle=0):
    plane('Contact',x+1,y-2,z+.05,r*4,r*4)
    disk('Gap',x,y,z+.7,r*1.23,2)
    disk('Fastener',x,y,z+1.6,r*1.08,1.2)
    lathe('Seal',x,y,[(z+1.5,r),(z+3,r),(z+4,r*.88)])
    cap=moving(name,'Knob',x,y,z) if name else 'Knob'
    # 齿面收在光滑端圈下，保留指示线和原转轴。
    lathe(cap,x,y,[(z+3,r*.87),(z+r*.71,r),(z+r*1.47,r*.96),(z+r*1.58,r*.86)],48,r*.092)
    lathe(cap,x,y,[(z+r*1.5,r*.83),(z+r*1.59,r*.89),(z+r*1.69,r*.78)],32)
    box(cap,x,y,z+r*1.86,r*.68,r*1.72,r*.39,r*.31,r*.095,angle)
    bar=moving(name+'Line','Pointer',x,y,z) if name else 'Pointer'
    if name:
        parents[bar]=cap
    box(bar,x-r*.4*sin(angle),y+r*.4*cos(angle),z+r*1.87,r*.14,r*.74,.45,.35,angle=angle)

def group_label(x,y,text,w=34):
    for dy in (-3,3):
        line(x-w/2,y+dy,x+w/2,y+dy,.13,.34)
    for dx in (-w/2,w/2):
        line(x+dx,y-3,x+dx,y+3,.13,.34)
    ink(text,x,y,.13,4.1,w-4)

# 旋转轴和随动细节都在所在面板的局部坐标系内定义。
def child(parent,suffix,material):
    name=moving(parent+suffix,material,*origins[parent])
    parents[name]=parent
    return name

def axle(node,x,y,z,profile,n=24):
    loft(node,[[(x+dx,y+r*cos(i*2*pi/n),z+r*sin(i*2*pi/n)) for i in range(n)] for dx,r in profile])

def bar(node,start,end,r,n=12):
    axis=Vector(end)-Vector(start)
    side=axis.cross((0,1,0))
    if side.length<.01:
        side=axis.cross((1,0,0))
    side.normalize()
    up=axis.normalized().cross(side)
    loft(node,[[tuple(Vector(center)+r*(side*cos(i*2*pi/n)+up*sin(i*2*pi/n))) for i in range(n)]
               for center in [start,end]])

def window(name,x,y,z,w,h):
    box('Seal',x,y,z+.32,w+3,h+3,1.3,2,.44)
    box('Lens',x,y,z+.72,w+1,h+1,.7,1.2,.25)
    plane(moving(name,'Display',x,y,z+.8),x,y,z+.8,w,h)

def key(x,y,z,w,h,text,name=None,round_key=False,mat='Cap'):
    plane('Contact',x+.45,y-.65,z+.05,w*2,h*2)
    cap=moving(name,mat,x,y,z+3) if name else mat
    if round_key:
        disk('Gap',x,y,z+.53,w/2+.6,1.3,16)
        lathe(cap,x,y,[(z-.4,w/2),(z+2.16,w/2),(z+2.82,w/2-.42),(z+3,w/2-.82)],20)
    else:
        box('Gap',x,y,z+.57,w+1.4,h+1.4,1.3,1.55,.41)
        # 键裙遮住底座，斜肩向上收至印字面。
        loft(cap,[[(x+dx,y+dy,z+t) for dx,dy in rect(w-inset,h-inset,1.06,2)]
                  for t,inset in [(-.6,0),(1.54,0),(2.78,.86),(3,1.4)]])
    if text:
        legend=child(name,'Legend','Legend') if name else 'Legend'
        rows=text.split('|')
        size=min(5.1,h/(len(rows)+.15))
        for i,row in enumerate(rows):
            ink(row,x,y+(.5*(len(rows)-1)-i)*size*.93,z+3,size,w-1.7,legend)

def mark(name,text,x,y,z=0,h=4,w=60):
    ink(text,x,y,z,h,w,moving(name+'Label','Legend',x,y,z))

# MAX 面板上的乳白杆帽、独立拨杆及有倒角的长方形指示窗。
def lever(name,x,y,z=0,tilt=0,short=False):
    plane('Contact',x+.6,y-.75,z+.06,24,24)
    disk('Gap',x,y,z+.41,7,.8)
    disk('Chrome',x,y,z+.86,6.25,.8,24)
    disk('Oxide',x,y,z+2.16,5.9,1.5,6)
    disk('Gap',x,y,z+2.36,4.8,1.4,20)
    lathe('Chrome',x,y,[(z+2.2,4.3),(z+2.72,4.45),(z+3.2,3.9)],36,.27)
    base=z+2.5
    length=16 if short else 22
    lathe(moving(name,'Fastener',x,y,base),x,y,
          [(base,3.9),(base+2,3.6),(base+3.65,2.1),(base+length-12,1.74),
           (base+length-11.55,2.45),(base+length-10.4,2.46)],20,tilt=tilt)
    # 帽的截面与杆统一倾角，起点也从枢轴偏转。
    offset=length-11
    lathe(child(name,'Cap','Handle'),x,y-offset*sin(tilt),
          [(base+offset*cos(tilt)+s,r) for s,r in [(0,2.2),(2,2.84),(8.3,4.1),(10.1,3.92),
            (11.5,3.37),(12.2,2.5),(12.6,1.45),(12.8,.56)]],24,tilt=tilt)

def cover(name,x,y,z=0,color='Guard',horizontal=False):
    # 铰链置于上沿，横向安装的保护件改用侧铰。
    plane('Contact',x,y-1,z+.06,42,54)
    box('Gap',x,y,z+1,40 if horizontal else 21,20 if horizontal else 41,2,2.2,.6)
    if horizontal:
        body=moving(name,color,x-16,y,z+8)
        bar('Oxide',(x-16,y-10,z+8),(x-16,y+10,z+8),2)
        box(body,x,y,z+22,37,18,8,3.5,1.7)
        box(body,x+5,y,z+25,25,18,6,2,1.25)
        for dy in (-8,8):
            box(body,x,y+dy,z+19,36,2,16,.8,.48)
        return
    body=moving(name,color,x,y+17,z+9)
    for dx in (-8.5,8.5):
        box('Oxide',x+dx,y+17,z+9,3.3,6,9,1.2,.56)
        box(body,x+dx,y,z+23,2.1,35,20,.96,.51)
    axle('Fastener',x,y+17,z+9,[(-11,1.38),(11,1.38)])
    axle(body,x,y+17,z+9,[(-6.5,3.2),(6.5,3.2)])
    box(body,x,y-.5,z+25.3,18,34,6,2.7,1.36)
    box(body,x,y-15,z+26.6,19,5,22,1.6,.84)
    for dy in (-12,-10,-8):
        box(body,x,y+dy,z+26.15,15,.97,2,.48,.29)

def lamp(name,x,y,lines,z=0,w=25,h=12):
    box('Gap',x,y,z+2.1,w+1.6,h+1.15,3,1.22,.42)
    box('Rail',x,y,z+2.64,w+.3,h+.25,.86,1,.27)
    box(moving(name,'Lens',x,y,z+3.35),x,y,z+3.35,w,h,1.25,.95,.34)
    rows=lines.split('|')
    text=child(name,'Text','Legend')
    size=min(4.6,h/(len(rows)+.48))
    for i,row in enumerate(rows):
        ink(row,x,y+(.5*(len(rows)-1)-i)*size*.95,z+3.39,size,w-1.4,text)

def rotary(name,x,y,labels,selected=0,z=0,r=11,mark_positions=False):
    # 正上方为零度，右旋为负。独立刻度条始终与旋钮同轴。
    for angle,label in labels:
        a=angle*pi/180
        dx,dy=-sin(a),cos(a)
        line(x+dx*(r+2),y+dy*(r+2),x+dx*(r+6),y+dy*(r+6),z+.05,.64)
        if not label:
            continue
        xx,yy=x+dx*(r+13),y+dy*(r+11)
        if mark_positions:
            mark(name+'-'+label.lower(),label,xx,yy,z,3.85,16)
        else:
            rows=label.split('|')
            for i,row in enumerate(rows):
                ink(row,xx,yy+(len(rows)-1-2*i)*1.75,z,3.85,16)
    plane('Contact',x+.74,y-1.2,z+.04,r*4,r*4)
    disk('Gap',x,y,z+.45,r*1.14,1)
    disk('Fastener',x,y,z+1.32,r*1.06,1.12)
    a=selected*pi/180
    base=moving(name,'Knob',x,y,z+1.3)
    lathe(base,x,y,[(z+1,r*.92),(z+2,r),(z+8,r),(z+9,r*.88)],44,.83)
    lathe(base,x,y,[(z+8,r*.82),(z+9.1,r*.92),(z+10,r*.8)],32)
    box(base,x,y,z+16,r*1.06,r*2.46,9,3,1.28,a)
    box(child(name,'Line','Pointer'),x-r*.45*sin(a),y+r*.45*cos(a),z+16.16,1.64,r*1.48,.52,.51,.21,a)
