"""C172 左座样件。以显示区中心横坐标和左座眼高为基准，构造尺寸使用毫米。"""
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
    if alpha < 1 or name == 'Legend':
        m.surface_render_method = 'BLENDED'

finish('Plate', '787a78', .73, .13)
finish('SwitchPanel', '636865', .65, .08)
finish('Case', '353942', .53, .10)
finish('Screen', '101720', .24)
finish('Glass', '819ebb', .12, .31, .09)
finish('Legend', 'ffffff', .58)
finish('Well', '101217', .86)
finish('Gasket', '1b1c21', .83)
finish('Button', '363940', .48)
finish('Trim', '4a4e54', .46, .22)
finish('Metal', 'c5c5ba', .31, .83)
finish('Chrome', 'cbced2', .17, .91)
finish('Screw', '82858a', .36, .76)
finish('BlackOxide', '4d5055', .31, .66)
finish('Red', 'ce241e', .38)
finish('Ivory', 'ece5d3', .4)
finish('Green', '13754d', .25)
finish('White', 'ded9cc', .55)
finish('Grip', '25272c', .45)
finish('Leather', '292a2f', .79)
finish('Boot', '3a3b3e', .72)
finish('Lining', 'a89d87', .73)
finish('Pillar', '968b76', .77)
finish('Carpet', '312f2f', .87)
finish('Sky', '32769c', .54)
finish('Earth', '805241', .69)
finish('Amber', 'ffb34b', .5)
finish('Blue', '466594', .57)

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

def pipe(node, path, sides=16):
    sections = []
    pts = [Vector(p[:3]) for p in path]
    for i, (p,item) in enumerate(zip(pts,path)):
        t = (pts[min(i+1,len(pts)-1)] - pts[max(i-1,0)]).normalized()
        u = t.cross(Vector((0,0,1)) if abs(t.z)<.93 else Vector((0,1,0))).normalized()
        v = t.cross(u)
        sections.append([tuple(p+u*(item[3]*cos(a))+v*(item[-1]*sin(a)))
                         for a in [j*2*pi/sides for j in range(sides)]])
    loft(node,sections)

def plane(node,x,y,z,w,h,uv=((0,0),(1,0),(1,1),(0,1)),angle=0):
    add(node,[(x+a*w*cos(angle)-b*h*sin(angle),y+a*w*sin(angle)+b*h*cos(angle),z)
              for a,b in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))],[(0,1,2,3)],uv)

def screw(x,y,z,r=2.7):
    disk('Gasket',x,y,z+.29,r*1.26,.55,18)
    lathe('Screw',x,y,[(z+.1,r),(z+.42,r),(z+.86,r*.82),(z+1,r*.66)],20)
    a = sin(x*14+y)
    for t in (a,a+pi/2):
        box('Well',x,y,z+1.05,r*1.19,r*.27,.18,.17,.04,t)

# 自绘单线工业字，逐笔光栅化为 RGBA 遮罩。每个字串共用一个 UV 岛。
alphabet = {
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
    '~':'0464 210427 416447','!':'3035 3738'
}
SIZE = 2048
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

def label(text,x,y,z,h=2.7,limit=100,angle=0):
    plane('Legend',x,y,z+.08,min(h*.69*len(text),limit),h,glyph(text),angle)

SOLID = [(u/SIZE,1-v/SIZE) for u,v in ((10,18),(18,18),(18,10),(10,10))]
def line(x,y,x2,y2,z,t=.54):
    plane('Legend',(x+x2)/2,(y+y2)/2,z+.07,hypot(x2-x,y2-y),t,SOLID,atan2(y2-y,x2-x))

def arc(x,y,z,r,a,b,t=.65,material='Legend',n=24):
    points = [(x+s*cos(a+(b-a)*i/n),y+s*sin(a+(b-a)*i/n),z+.07)
              for i in range(n+1) for s in (r+t/2,r-t/2)]
    add(material,points,[(i,i+2,i+3,i+1) for i in range(0,n*2,2)],SOLID[:2]*(n+1) if material=='Legend' else [])

# 漆面带压纹和遮挡。每个分区按毫米位置投影，旋钮和外框在座圈外留下柔边暗部。
shadows = defaultdict(list)
def shade(panel,x,y,w,h,radius,blur=2):
    shadows[panel].append((x,y,w,h,radius,blur))

# 弧形面板和包边，左右外侧收窄，前罩深至挡风玻璃底部。
outline = [(-264,-411), (610,-411), (610,-128),(607,-89),(592,-55),(570,-28),
           (543,-8),(507,5),(459,13),(388,16),(-47,16),(-113,14),(-160,10),
           (-194,3),(-226,-14),(-248,-39),(-261,-72),(-264,-107)]
loft('Plate', [[(170+(x-170)*sx, -200+(y+200)*sy, z) for x,y in outline]
               for z,sx,sy in [(-778,1,1),(-636,1,1),(-633,.997,.995),(-632,.991,.981)]])
edge = outline[2:]+[(-264,-285),(-264,-411)]
edge = [(610,-411)]+edge
for mat,z,r,d in [('Gasket',-631,9,12),('Leather',-581,9,16),('Boot',-573,6,12)]:
    pipe(mat,[(x,y,z,r,d) for x,y in edge])
# 沿弧顶挤出遮光罩，包皮卷口与底层接缝相接。
canopy = []
for i,(x,y) in enumerate(edge[1:-1],1):
    vx,vy = edge[i+1][0]-edge[i-1][0],edge[i+1][1]-edge[i-1][1]
    m = hypot(vx,vy)
    canopy.append([(x+vy*offset/m,y-vx*offset/m,z)
                   for z,offset in [(-574,-5),(-580,5),(-915,6),(-915,-11),(-586,-10)]])
loft('Leather',canopy)
for x,y in [(-226,-32),(-165,-4),(-97,3),(-6,4),(86,4),(177,4),(268,4),(359,4),(450,3),(536,-19)]:
    screw(x,y,-632,3.6)
    shade('Plate',x,y,8,8,4)

# 左窗框、门内饰、下沿封板与脚舱。
box('Carpet',144,-635,-730,1000,503,105,25,6)
box('Carpet',144,-883,40,1100,100,900,25,7)
box('Lining',-325,-438,180,100,674,1000,28,7)
box('Leather',-304,-124,170,72,40,940,12,6)
# 窗柱的圆角截面一直伸入窗台，密封条共用同一组站位，避免在柱脚断开。
pillar = [(-292,-173,-610,51,72),(-292,-112,-615,51,75),(-291,-94,-617,49,76),
          (-289,-73,-622,47,75),(-287,-47,-635,45,73),(-286,-16,-646,41,70),
          (-286,16,-651,39,65),(-286,34,-650,38,62),(-287,46,-645,38,64),
          (-288,58,-638,38,66),(-303,410,-343,38,66),(-304,430,-325,39,66),
          (-308,502,-222,41,70)]
loft('Pillar',[[(x+a,y,z-b) for a,b in rect(w,d,13,6)] for x,y,z,w,d in pillar])
pipe('Gasket',[(x-w/2+12,y,z+d/2-1,4.2) for x,y,z,w,d in pillar])
pipe('Boot',[(x+w/2-2,y,z-d/2+12,4.8) for x,y,z,w,d in pillar])
box('Lining',-338,467,178,135,90,620,22,9)

# 以门板表面为局部正视面。最后绕 Y 轴转到左舷，局部 X 沿飞行方向。
door = {name:len(v) for name,(v,_,_) in geometry.items()}
box('Gasket',334,-320,-271,537,346,8,28,2)
box('Pillar',334,-320,-269,532,341,7,25,2)
box('Lining',334,-310,-266,523,314,7,22,3)
box('Leather',343,-404,-253,464,101,16,28,9)
box('Gasket',317,-366,-243,382,47,20,19,5)
box('Lining',317,-359,-207,369,47,52,21,10)
box('Leather',317,-343,-203,371,23,62,11,6)
box('Trim',317,-355,-205,353,3,8,1,.5)
box('Gasket',432,-211,-265,204,59,4,17,1.1)
box('Boot',432,-211,-261,201,55,7,15,3)
box('Well',432,-211,-259,163,42,6,13,2)
box('BlackOxide',433,-210,-257,158,37,4,12,1.7)
for x in (345,519):
    screw(x,-211,-261,3.5)
for x in (95,575):
    for y in (-171,-448):
        screw(x,y,-266,3.8)
# 内门把手由根部转轴、铝质弯杆和深色握片组成。
disk('BlackOxide',489,-211,-244,17,17,32,1)
disk('Metal',489,-211,-242,14,9,36,2)
screw(489,-211,-242,4)
pipe('Metal',[(481,-211,-250,7,7),(470,-211,-241,8,8),(461,-212,-237,8,9),
              (450,-213,-236,8,9),(392,-219,-236,8,10),(375,-222,-238,7,9),(369,-222,-240,5,6)])
box('Grip',421,-216,-226,78,12,8,5,2,.10)
for i in range(7):
    box('Trim',396+5*i,-218.5+.5*i,-225.3,1,8,1,.38,.2,.10)
box('Boot',435,-174,-265,57,13,2,2,.8)
label('< OPEN',435,-174,-265,5.5)
for x in (77,568):
    box('Gasket',x,-124,-265,51,29,6,6,1)
    box('Grip',x,-124,-262.5,45,23,4,5,1.8)
    for offset in (-14,14):
        screw(x+offset,-124,-262.5,2.75)
box('Gasket',279,-103,-274,824,7,12,3,1.5)
box('BlackOxide',279,-98,-279,824,5,12,2,.8)
for y in (-278,-285,-292):
    box('Pillar',334,y,-264.6,478,1.8,2,.87,.38)
box('Gasket',587,-231,-264.5,4,124,3,1.9,1)
for node,(v,_,_) in geometry.items():
    i = door.get(node,0)
    v[i:] = [(z,y,-x) for x,y,z in v[i:]]
box('Carpet',642,-492,127,116,841,1000,30,10)
box('Leather',158,-406,-583,873,22,166,8,6)
box('Trim',159,-402,-582,857,3,10,1,.5)
box('Gasket',164,-456,-653,842,102,91,12,2)

# PFD
before_pfd = {name:(len(v),len(f)) for name,(v,f,_) in geometry.items()}
box('Gasket',0,-100,-623,293,190,11,5,1)
box('Case',0,-100,-620.6,290,187,10,4,1.3)
shade('Plate',0,-100,293,190,5,4)
for x in (-126.8,126.8):
    box('Case',x,-100,-612,36.3,187,12,4,1.3)
    for y in (-17,-184):
        screw(x+(-13 if x<0 else 13),y,-612,2)
box('Case',0,-11,-612,220,9,12,2,1)
box('Case',0,-187,-612,220,13.5,12,2,1.1)
# 内框斜面围合，不遮盖屏幕。
loft('Gasket',[[(x,y-100,z) for x,y in rect(w,h,.9)] for z,w,h in
                [(-612,218,170),(-617,212,159),(-621,212,159)]],False)
for name,z in [('Screen',-620),('Glass',-619)]:
    moving(name,name,0,-100,z)
    plane(name,0,-100,z,211,158)
label('G1000',0,-11,-612,3.3)
def button(x,y,text,w=12,h=6.4,z=-612):
    box('Well',x,y,z+.4,w+1.5,h+1.5,1.1,1.6,.28)
    box('Button',x,y,z+2.25,w,h,2.8,1.35,.75)
    if text:
        label(text,x,y,z+2.25,2.55,w-1.4)
    else:
        add('Legend',[(x-2,y-.8,z+2.34),(x+2,y-.8,z+2.34),(x,y+1.05,z+2.34)],[(0,1,2)],SOLID[:3])
    shade('Case',x,y,w+1.4,h+1.4,1.6,1.1)

def dial(name,x,y,r,dual=False,z=-612):
    disk('Gasket',x,y,z+.8,r+1.7,1.4)
    shade('Case',x,y,r*2+3,r*2+3,r+1.5)
    moving(name,'Grip',x,y,z)
    lathe(name,x,y,[(z+.7,r-.7),(z+1,r),(z+7,r),(z+7.6,r-.5)],48,.57)
    disk(name,x,y,z+7.72,r-.85,1)
    if dual:
        small = moving(name+'Inner','Button',x,y,z+7.6)
        lathe(small,x,y,[(z+7.6,r*.64),(z+8,r*.7),(z+14,r*.7),(z+14.6,r*.6)],40,.5)
        disk(small,x,y,z+14.68,r*.54,1)

for i in range(12):
    x = (i-5.5)*16.85
    button(x,-186.7,'',10.8,5.9)
    line(x,-182.6,x,-181.36,-612,.46)
for side,tag in [(-1,'NAV'),(1,'COM')]:
    x = side*126
    dial(tag+'Volume',x,-18,5.4)
    label('VOL',x+side*9.7,-23,-612,2.2)
    label('PUSH',x+side*9.7,-26,-612,2)
    button(x-side*7,-30,'~',10.5)
    label(tag,x,-37,-612,3.45)
    dial(tag,x,-48,8.3,True)
    label('PUSH',x,-59.7,-612,2.26)
    label('1-2',x,-62.4,-612,2.8)
    label('HDG' if side<0 else 'CRS / BARO',x,-69,-612,3.3)
    dial('Heading' if side<0 else 'Course',x,-81,8.4,side>0)
    label('PUSH',x,-92.7,-612,2.15)
    label('HDG SYNC' if side<0 else 'CRS CTR',x,-95.2,-612,2.35)
    dial('Altitude' if side<0 else 'FMS',x,-180,8.35,True)
    label('ALT' if side<0 else 'FMS',x,-168,-612,3.2)
for y in (-58,-90):
    box('Well',112,y,-611.6,3,24,1)
    box('Blue' if y==-90 else 'Trim',112,y,-611,1.7,20,1.2)
for i,pair in enumerate([('AP','FD'),('HDG','ALT'),('NAV','VNV'),('APR','BC'),('VS','FLC'),('NOSE +','NOSE -')]):
    for j,title in enumerate(pair):
        button(-134+15*j,-104-10.9*i,title,12.5,6.9)
label('RANGE',126,-101,-612,3.1)
arc(126,-114,-612,9.3,.45,pi-.45)
label('-',114,-111,-612,3.1)
label('+',138,-111,-612,3.1)
dial('Range',126,-114,6.4)
label('PUSH PAN',126,-125,-612,2.45)
for i,pair in enumerate([('D>','MENU'),('FPL','PROC'),('CLR','ENT')]):
    for j,title in enumerate(pair):
        button(119+j*14,-134-i*11,title,11.7)
label('PUSH CRSR',126,-191.1,-612,2.08)
# 右侧熄屏只保留静态外观，已生成的同型外框、按键和印字按材质归并。
pfd_copy = []
for node,(verts,faces,uv) in geometry.items():
    if node in ('Screen','Glass'):
        continue
    i,j = before_pfd.get(node,(0,0))
    if len(verts)>i:
        pfd_copy.append((coating.get(node,node),[(x+346,y,z) for x,y,z in verts[i:]],
                         [tuple(k-i for k in face) for face in faces[j:]],uv[i:]))
for batch in pfd_copy:
    add(*batch)
box(moving('DarkDisplay','Screen',346,-100,-620),346,-100,-620,211.8,158.9,2,1,.2)
shade('Plate',346,-100,293,190,5,4)

# 左侧顶板、备用电源、主电源和航电双联开关。
for x,y,w,h in [(-199,-146.5,93,109),(-148,-249,194,95)]:
    box('Gasket',x,y,-628,w+2,h+2,7,5,1)
    box('SwitchPanel',x,y,-621,w,h,10,4,1)
    shade('Plate',x,y,w+2,h+2,4,3.6)
for x,y in [(-239,-100),(-159,-100),(-238,-140),(-159,-140),(-238,-188),(-159,-188),
            (-238,-207),(-58,-207),(-238,-291),(-58,-291),(-88,-270),(-60,-220)]:
    screw(x,y,-621,2.45)
    shade('SwitchPanel',x,y,6,6,3)
for y,text,h in [(-34,'WARNING',4),(-40,'FUEL SYSTEM',2.86),(-44,'CONTAMINATION',2.86),
                 (-50,'INCLUDING WATER',2.75),(-54,'CHECK BEFORE FLIGHT',2.75)]:
    label(text,-181,y,-632,h,54)
for i,text in enumerate(['WARNING','VERIFY THAT SEAT IS LOCKED IN POSITION','PRIOR TO TAXI TAKEOFF AND LANDING.']):
    label(text,-193,-72-i*4.4,-632,3.4 if i==0 else 2.55,75)

box('Gasket',-199,-102,-620.5,55,12,1,1,.22)
label('C172  -  SP',-199,-102,-620.5,4.4)
label('STBY BATT',-201,-115,-621,3.2)
for sign in (-1,1):
    line(-201+sign*12,-115,-201+sign*25,-115,-621,.91)
    line(-201+sign*25,-115,-201+sign*25,-121,-621,.91)
label('ARM',-215,-123,-621,2.94)
label('OFF',-228,-133,-621,2.94)
label('TEST',-215,-144,-621,2.94)
label('TEST',-183,-133,-621,2.94)
disk('BlackOxide',-194,-133,-619,5,3)
disk('Metal',-194,-133,-617.8,4,1.5)
disk('Green',-194,-133,-617.15,2.8,.95)

def toggle(name,x,y,mat,tilt=.325):
    shade('SwitchPanel',x,y,13,13,6.5,2.2)
    disk('Gasket',x,y,-620.4,6.8,1)
    disk('Metal',x,y,-618.6,6.15,2.1,6)
    disk('Chrome',x,y,-617.3,5.45,1.8)
    disk('Well',x,y,-616.9,4.25,.9)
    lathe('BlackOxide',x,y,[(-617.1,3.8),(-616,3.45),(-615,2.8)],18)
    moving(name,mat,x,y,-616)
    lathe(name,x,y,[(-617,2.34),(-609.8,2.05),(-609.4,3.24),(-608.4,3.34),
                    (-600,3.56),(-599,3.2),(-598.5,2.65)],18,tilt=tilt)
toggle('Standby',-215,-133,'Red',0)
for x,title,halves,labels,mat in [
        (-213.5,'MASTER',['Alt','Bat'],['ALT','BAT'],'Red'),
        (-177.5,'AVIONICS',['Bus1','Bus2'],['BUS 1','BUS 2'],'Ivory')]:
    label(title,x,-152,-621,3.8,28)
    shade('SwitchPanel',x,-180,26.6,37.6,3)
    box('Metal',x,-180,-620.4,26.5,37,1.1,3,.44)
    box('Gasket',x,-180,-618.7,25.1,35.9,2.4,2.7,1)
    box('Well',x,-180,-618,21.9,32.9,1.4,2.2,.32)
    for i,name in enumerate(halves):
        cx = x + (i-.5)*9
        label(labels[i],x+(i-.5)*14,-157,-621,3.35,12.8)
        # 侧面轮廓对称，外表面压出斜坡，机械两档以中点对称。
        moving(name,mat,cx,-180,-616)
        ang = .15
        section = [(-13,-3),(-13,3.4),(-12.4,4.3),(-4,4.5),(3.9,7.1),
                   (5,7.2),(12.6,5.4),(13,4.9),(13,-3)]
        loft(name,[[(cx+dx,-180+(a*cos(ang)-b*sin(ang))*scale,
                     -616+(a*sin(ang)+b*cos(ang))*scale) for a,b in reversed(section)]
                   for dx,scale in [(-4.34,.967),(-4,1),(4,1),(4.34,.967)]])
        # 下半片防滑筋与半片共用网格，避免拾取落在另一物体上。
        for j in range(7):
            a = -11+j
            b = 4.36+j*.025
            box(name,cx,-180+a*cos(ang)-b*sin(ang),-616+a*sin(ang)+b*cos(ang)+.21,7.8,.44,.49,.16,.08)
for x in (-231.5,-195.5,-159.5):
    label('ON',x,-173,-621,2.81,6)

# 双排调光旋钮。指示线直接绘制在旋钮的独立 UV 上。
for x in (-231,-161):
    line(x,-205.65,x,-291.35,-620.98,.83)
    line(x,-206,-196+(x+196)*.33,-206,-621,.83)
line(-231,-291,-161,-291,-621,.83)
label('DIMMING',-196,-206,-621,3.12)
for x,y,name,group in [(-215,-239,'Dim',['SW / CB','PANELS']),
                       (-179,-239,'DimStandby',['STBY','IND']),
                       (-215,-276,'DimPedestal',['PEDESTAL']),
                       (-179,-276,'DimAvionics',['AVIONICS'])]:
    for i,title in enumerate(reversed(group)):
        label(title,x,y+19+i*4,-621,3.3)
    arc(x,y,-621,14,1.6,pi-.58,.84)
    arc(x,y,-621,14,.58,1.6,1.82)
    for i in range(9):
        a = .58+(pi-1.16)*i/8
        line(x+13.4*cos(a),y+13.4*sin(a),x+15.9*cos(a),y+15.9*sin(a),-620.97,.38)
    shade('SwitchPanel',x,y,23,23,11.5,3)
    disk('Gasket',x,y,-620,11,1.5)
    disk('BlackOxide',x,y,-617.5,8.6,3,6)
    lathe('Grip',x,y,[(-618,10.6),(-616,11),(-613,11),(-611.4,9.9)],32)
    moving(name,'DimCap',x,y,-611)
    lathe(name,x,y,[(-612,9.1),(-610.3,9.9),(-601,9.4),(-600,8.7),(-599.3,8)],48,.63)
    disk(name,x,y,-599.1,7.58,1.1,36,.44)
    geometry[name][2].extend([(.5+(a-x)/22,.5+(b-y)/22) for a,b,_ in geometry[name][0]])

label('LIGHTS',-112,-206,-621,3.35)
for x in (-154,-70):
    line(x,-206,x,-211,-621,.87)
    line(x,-206,-112+(x+112)*.27,-206,-621,.87)
for i,(name,title) in enumerate([('Beacon','BCN'),('Landing','LAND'),('Taxi','TAXI'),
                                 ('NavLight','NAV'),('Strobe','STROBE')]):
    x = -148+i*18
    toggle(name,x,-227,'Ivory')
    label(title,x,-215,-621,3.36,15.4)
    label('OFF',x,-240,-621,2.57)
for i,(name,title) in enumerate([('FuelPump','FUEL PUMP'),('Pitot','PITOT HEAT')]):
    x = -148+i*21
    toggle(name,x,-269,'Green' if i else 'Ivory')
    for j,word in enumerate(title.split()):
        label(word,x,-254-j*4,-621,3.31)
    label('OFF',x,-281,-621,2.65)

# 断路器、磁电机锁筒和钥匙。
box('Gasket',-70,-354,-627,369,96,6,7,1)
box('Boot',-70,-354,-623,366,93,6,5,1)
for x in (-244,-184,-77,104):
    for y in (-313,-394):
        screw(x,y,-623)
x,y = -211,-351
label('MAGNETOS',x,-322,-623,3.03)
step = .52
off = pi/2 + 2*step
for i,title in enumerate(['OFF','R','L','BOTH','START']):
    ang = off - i*step
    a,b = cos(ang),sin(ang)
    line(x+a*14,y+b*14,x+a*19,y+b*19,-623,.74)
    label(title,x+a*23,y+b*23,-623,2.81)
disk('Gasket',x,y,-621,14,3)
disk('Metal',x,y,-619.4,13,2)
disk('BlackOxide',x,y,-618.3,10.1,2)
disk('Chrome',x,y,-617.4,9,1.5)
# 以 OFF 为零位，锁孔、钥匙和指示凸点共用转轴。
moving('Key','Metal',x,y,-617)
moving('KeySlot','Well',x,y,-617)
box('KeySlot',x,y,-617,14,3.4,1,.4,.2,off)
box('Key',x,y,-608,9.3,2.35,14,.7,.4,off)
box('Key',x,y,-601,20,4,8,1.7,1,off)
disk('Key',x+7.6*cos(off),y+7.6*sin(off),-600.5,1.1,.8,16)
# 只为参照机近照能读清的断路器标数值，其余使用无刻字端盖。
for i,(group,ratings) in enumerate([
        (['ALT FLD','WARN',None,None,None,None,None,None,'ADC','NAV 1','COM 1','STBY IND',None,None],
         {0:'5',1:'5',9:'15',10:'5',11:'5'}),
        (['FUEL PUMP','BCN LT','LAND LT','CABIN','FLAPS',None,None,None,'COM 2','NAV 2','RS','ADF',None,None],
         {0:'5',1:'5',2:'10',3:'5',4:'10',10:'5'}),
        (['PITOT HEAT','NAV LTS','TAXI LT','STROBE','PANEL LTS','AVN 2',None,None,None,None,None,None,None,None],
         {0:'5',1:'5',2:'10',3:'5',4:'5',5:'15'})]):
    y = -330-i*25.6
    for j,title in enumerate(group):
        x = -166+j*19.4
        disk('Well',x,y,-622.2,6.35,1,16)
        if title:
            for k,word in enumerate(reversed(title.split())):
                label(word,x,y+9.2+k*3.45,-623,2.87,16.3)
            disk('Grip',x,y,-616,5.32,7,16,.72)
            disk('Trim',x,y,-615.8,4.1,1,16)
            if j in ratings:
                label(ratings[j],x,y,-615.8,3.45,7)
        else:
            disk('BlackOxide',x,y,-621.3,5.6,1.3,16,.64)
    for x in (-179,100):
        line(x,y+10,x,y-8,-623,.67)
        line(x,y+10,x+(-4 if x>0 else 4),y+10,-623,.67)
        line(x,y-8,x+(-4 if x>0 else 4),y-8,-623,.67)

# 驾驶盘。两臂按不同站位的椭圆截面过渡，握把向驾驶员方向弯曲。
cx,cy = -34,-267
moving('YokeInk','Legend',cx,cy,-394)
moving('YokeTrim','Button',cx,cy,-403)
moving('YokePad','Leather',cx,cy,-400)
moving('YokeRing','Metal',cx,cy,-404)
moving('Yoke','Grip',cx,cy,-426)
disk('Gasket',cx,cy,-618,18,15,36,2)
lathe('Boot',cx,cy,[(-619,17),(-614,18),(-605,15),(-602,11.5)],32)
disk(moving('YokeShaft','Chrome',cx,cy,-602),cx,cy,-430,10,185,36)
lathe('Yoke',cx,cy,[(-458,14),(-452,19),(-438,24),(-417,27),(-406,25),(-401,20)],40)
for side in (-1,1):
    path = [(1,-10,-420,24,22),(32,-19,-421,22,17),(65,-30,-422,18,14),
            (86,-35,-421,15,13),(98,-35,-419,14,13),(104,-32,-417,14,13),
            (108,-26,-415,14,13),(110,-12,-413,14,14),(111,-3,-411,14,16),
            (111,3,-410,13.7,15.7),(111,11,-409,14,16),(111,15,-408,14.5,16.5),
            (111,21,-407,13.4,15.6),(110,25,-406,13.5,15.5),(109,30,-402,14,16.1),
            (107,35,-400,15,17),(106,42,-397,14.8,17.9),(105,50,-395,15.5,18),
            (104,56,-393,15.2,17),(103,62,-391,14.8,16),(101,67,-390,12,14)]
    # 使握把肘部转弯连续，保留上端拇指凹位。
    smoothed = [path[0]]
    for a,b in zip(path,path[1:]):
        smoothed.extend([tuple(u*t+v*(1-t) for u,v in zip(a,b)) for t in (.75,.25)])
    smoothed.append(path[-1])
    pipe('Yoke',[(cx+side*x,cy+y,z,a,b) for x,y,z,a,b in smoothed],24)
    # 靠拇指的内侧凸台和发话按钮。
    x,y = cx+side*99,cy+71
    box('Yoke',x,y,-371,36,36,33,10,4.75)
    box('YokeTrim',x,y,-370,31,31,5,7,1.25)
    # 背部话筒扳机和侧缘防滑条。
    box('YokePad',x,y-3,-403,22,21,5,6,2)
    box('YokeTrim',x,y-4,-406,16,14,6,4,1.7)
    for j in range(5):
        box('YokePad',x+side*17.65,y+4-j*3,-383,1.7,1.2,8,.54,.34)
    box('YokePad',x,y,-369.2,29,29,5,6.3,2.3)
    if side<0:
        for j in range(2):
            box('YokeTrim',x-6+j*8,y,-365.2,7.4,20,6,2,1)
            for k in range(-2,3):
                box('YokeTrim',x-6+j*8,y+k*2.7,-364.8,6,.8,1,.33,.2)
        disk('YokeRing',x+9.4,y,-367.3,4.4,3)
        disk(moving('YokeAP','Red',cx,cy,-404),x+9.4,y,-364.7,3.45,4)
        plane('YokeInk',x+9.4,y+8,-369.07,6.6,2.9,glyph('AP'))
        plane('YokeInk',x+9.4,y-8,-369.07,7.8,2.7,glyph('DISC'))
    else:
        box('YokeTrim',x,y,-367,24,24,4,5,1.8)
        for j in (-1,1):
            box('YokePad',x+6*j,y,-366.3,10.9,20,3,2,1)
        plane('YokeInk',x-6,y,-366.14,7,3.3,glyph('PTT'))
        plane('YokeInk',x+6,y,-366.14,7,3.3,glyph('MIC'))
box('Yoke',cx,cy+8,-398,66,94,42,17,8)
box('YokePad',cx,cy+8,-394,58,86,7,13,3)
box('Yoke',cx,cy+47,-387,35,15,39,6,3)
box('YokeTrim',cx,cy+47,-386.5,30,10,3,2,1)
box('YokeRing',cx,cy+47,-385,27,7,2,1.8,.8)
box('YokePad',cx,cy+47,-384.7,18,3,2,1,.44)
for i in range(5):
    box('YokeRing',cx-6+i*3,cy+47,-384.33,1,2.5,.53,.35,.12)
for sign in (-1,1):
    box('Yoke',cx+sign*24,cy+7,-393.6,1.6,52,1.2,.79,.35)
    for y in (cy+38,cy-22):
        disk('YokeTrim',cx+sign*20,y,-393.4,2.8,1.65,16,.43)
        box('YokePad',cx+sign*20,y,-393.1,2.9,.67,.65,.28,.14,.2*sign)
box('YokeTrim',cx,cy+24,-393.2,34,13,2,2,.7)
plane('YokeInk',cx,cy+25,-393.1,24,5.1,glyph('C 1 7 2'))
plane('YokeInk',cx,cy+20.8,-393.1,24,1.85,glyph('S K Y H A W K'))
disk('YokeRing',cx,cy-7,-392,21,5,48,.9)
disk('Yoke',cx,cy-7,-390,19.2,3,48,1)
disk('YokePad',cx,cy-7,-389.7,16.2,2,48)
# 自绘简化机翼标志。
for side in (-1,1):
    for i in range(3):
        box('YokeRing',cx+side*(7-i),cy-5-i*2.2,-389.35,11-i*2,1.24,.6,.56,.2,side*.15)
disk('YokeRing',cx,cy-7,-389,2.2,1)
# 中间音频面板。右座只保留静态轮廓和暗屏作为空间参照。
box('Gasket',173,-100,-621,37,190,12,4,2)
box('Case',173,-100,-613,34,187,13,3,1.4)
shade('Plate',173,-100,36,188,3,4)
for i,pair in enumerate([('MIC 1','COM 1'),('MIC 2','COM 2'),('MIC 3','COM 3'),
                         ('COM','TEL'),('PA','SPKR'),('MKR','SENS'),('DME','NAV 1'),
                         ('ADF','NAV 2'),('AUX','MUSIC'),('PILOT','COPLT'),('MAN','SQ')]):
    for j,word in enumerate(pair):
        x,y = 165.5+j*15,-17-i*12.25
        button(x,y,word,10.9,6.5,-613)
        box('Well',x,y+4.5,-612.5,5,.87,1,.39,.19)
label('PASS / PILOT',173,-147,-613,2.53)
dial('Intercom',173,-160,7.35,True,-613)
disk('Gasket',173,-181,-612,6.4,2)
disk('Red',173,-181,-609,5.12,3.5,28,1.12)
label('DISPLAY BACKUP',173,-190,-613,2.43)
box('Boot',546,-134,-621,94,104,12,6,1)
box('Trim',546,-134,-619,88,97,4,6,1)
label('PUSH',546,-99,-619,3.15)
box('BlackOxide',546,-110,-612,29,15,10,4,2)
box('Well',521,-38,-621,25,45,12,2)
label('ELT',521,-22,-621,3)
box('Red',521,-40,-614,14,22,9,2,1)
box('Well',560,-38,-624,37,19,9,2)
label('HOURS',560,-32,-624,2.6)

# 备用表保持静态。表圈、刻度、表针和固定螺丝分层建模。
box('Gasket',175,-249,-629,289,98,5,4)
box('SwitchPanel',175,-249,-626,286,95,5,4)
shade('Plate',175,-249,289,98,4)
for x in (39,310):
    for y in (-207,-290):
        screw(x,y,-626)
for i,title in enumerate(['WARNING','SIMULATION','USE ONLY']):
    label(title,-1,-216-i*4.3,-632,3 if i==0 else 2.57)
for x in (89,175,261):
    y = -249
    shade('SwitchPanel',x,y,75,75,37.5,3.5)
    for dx in (-29,29):
        for dy in (-29,29):
            screw(x+dx,y+dy,-626,2.17)
    disk('Gasket',x,y,-620,37.6,9,56,2)
    disk('Trim',x,y,-619.6,34.8,2,56,.63)
    disk('Well',x,y,-619.2,33.9,3,64)
    disk('Grip',x-25,y-28,-612,5.9,11,24)
    if x == 175:
        for half,mat in enumerate(['Sky','Earth']):
            pts = [(x+30*cos(a),y+30*sin(a),-619) for a in [j*pi/32+half*pi for j in range(33)]]
            add(mat,pts,[tuple(range(33))])
        for j in range(-4,5):
            size = 25 if j==0 else 10 if j%2 else 16
            line(x-size,y+j*4,x+size,y+j*4,-618.8,.53)
        for j in range(10,180,10):
            a = j*pi/180
            line(x+26*cos(a),y+26*sin(a),x+30*cos(a),y+30*sin(a),-618.8,.92)
        for sign in (-1,1):
            box('Amber',x+12*sign,y,-617,16,1.7,1,.6,.28)
            box('Amber',x+5*sign,y-2,-617,1.75,5,1,.58,.2)
        disk('Amber',x,y,-616,1.5,3)
        continue
    for j in range(50):
        a = pi/2-j*pi/25
        r = 24.4 if j%5==0 else 27
        line(x+r*cos(a),y+r*sin(a),x+30*cos(a),y+30*sin(a),-619.2,1.1 if j%5==0 else .55)
        if j%5==0:
            v = int(j*(.2 if x==261 else 4))
            label(str(v),x+20.7*cos(a),y+20.7*sin(a),-619.2,5.3)
    if x==89:
        for a,b,m in [(-2.66,.21,'Green'),(-3.08,-2.67,'Amber'),(-3.2,-3.09,'Red')]:
            arc(x,y,-619.1,31.5,a,b,1.9,m)
    label('KNOTS' if x==89 else 'ALT',x,y-11,-619.2,2.9)
    box('White',x,y+10,-617,1.85,33,2,1,.41)
    disk('White',x,y,-616.8,2.86,2.6)

# 油门、混合比和襟翼手柄，封住右下方的视线。
box('Boot',358,-355,-624,484,101,12,7,1.4)
for x in (125,304,461,590):
    for y in (-315,-395):
        screw(x,y,-624,2.68)
for x,mat,title in [(173,'Grip','THROTTLE'),(225,'Red','MIXTURE')]:
    label(title,x,-323,-624,3.45)
    disk('Gasket',x,-354,-621,21,4,36,1)
    disk('Metal',x,-354,-617.4,15.2,6,6,1.1)
    disk('BlackOxide',x,-354,-610,12,9,28,.8)
    disk('Chrome',x,-354,-568,7.3,43)
    lathe(mat,x,-354,[(-572,10),(-561,13),(-557,18),(-546,18),(-543,15)],44,1.4 if x==225 else .47)
    disk('Metal',x,-354,-542.5,11,3,32,.88)
    disk('Chrome',x,-354,-541.2,9.3,2,32,.74)
label('ALT STATIC',139,-337,-624,2.94)
disk('Metal',139,-353,-621,11,5)
disk('Gasket',139,-353,-616,8.6,6)
disk('Red',139,-353,-603,6.85,14,24,1.2)
label('WING FLAPS',318,-319,-624,3.5)
box('Well',318,-354,-623.1,31,55,1.7,3)
for j,title in enumerate(['UP','10','20','30']):
    label(title,310,-334-j*13,-623.1,3.92)
    line(314,-334-j*13,317,-334-j*13,-623.1,.7)
box('Metal',323,-335,-594,6,10,31,1.8,.78)
box('Ivory',323,-335,-580,24,9,21,3,2)
box('Trim',442,-274,-622,182,45,15,4,1)
box('Well',442,-269,-621,171,23,3,2,.58)
for i,word in enumerate(['FREQ','SET','OBS','MODE','ALERT','UP','DN','ENT']):
    button(374+i*19,-289,word,15,6.84,-622)
box('Carpet',232,-570,-500,189,345,331,35,4)
box('Boot',232,-452,-451,173,99,98,13,3)
box('Gasket',205,-483,-438,34,163,28,7,2)

# 内嵌纹理。三种板材使用各自的投影，避免活动件阴影跟随旋钮转动。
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
    if mat=='Legend':
        graph.links.new(tex.outputs['Alpha'],p.inputs['Alpha'])

map_texture('Legend',texture('Etching',mask,True),'Base Color')
finish('DimCap','303238',.52)
dy,dx = np.mgrid[128:-128:-1,-128:128]
cap = np.full((256,256,3),.041,np.float32)
cap[(dy>23)&(np.abs(dx)<9)] = .81
map_texture('DimCap',texture('Dial index',cap,True),'Base Color')

rng = np.random.default_rng(172)
# 白噪声微法线用于压铸漆和皮革。金属轴与玻璃保持光滑。
noise = rng.normal(0,1,(256,256)).astype(np.float32)
gy,gx = np.gradient(noise)
normal = np.stack([gx*.16,gy*.16,np.ones_like(gx)],axis=-1)
normal /= np.linalg.norm(normal,axis=2,keepdims=True)
grain = texture('Emboss',normal*.5+.5)
normal[:,:,:2] *= .42
normal /= np.linalg.norm(normal,axis=2,keepdims=True)
paint_grain = texture('Satin',normal*.5+.5)
for mat in ('Leather','Grip','Boot','Pillar','Lining','Plate','SwitchPanel','Case'):
    map_texture(mat,grain if mat not in shadows else paint_grain,'Normal')
    if mat in shadows:
        graph = materials[mat].node_tree
        tex = next(n for n in graph.nodes if n.type=='TEX_IMAGE')
        mapping = graph.nodes.new('ShaderNodeMapping')
        coords = graph.nodes.new('ShaderNodeTexCoord')
        mapping.inputs['Scale'].default_value = {'Case':(5,3,1),'Plate':(14,7,1),'SwitchPanel':(9,4,1)}[mat]
        mapping.location = (-1190,-350)
        coords.location = (-1450,-350)
        graph.links.new(coords.outputs['UV'],mapping.inputs['Vector'])
        graph.links.new(mapping.outputs['Vector'],tex.inputs['Vector'])
    if mat not in shadows:
        continue
    x0,y0,width,height = {'Plate':(-270,22,896,448),'Case':(-150,0,300,200),
                          'SwitchPanel':(-250,-90,576,216)}[mat]
    resolution = 1536 if mat=='SwitchPanel' else 1024
    h = round(height*resolution/width)
    row,col = np.mgrid[:h,:resolution]
    x,y = x0+width*col/resolution,y0-height*row/h
    alpha = np.ones_like(x)
    for cx,cy,w,hh,r,blur in shadows[mat]:
        y1,y2 = max(0,int((y0-cy-hh/2-blur*5)*h/height)),int((y0-cy+hh/2+blur*5)*h/height)+1
        x1,x2 = max(0,int((cx-x0-w/2-blur*5)*resolution/width)),int((cx-x0+w/2+blur*5)*resolution/width)+1
        region = np.s_[y1:y2,x1:x2]
        dx,dy = np.abs(x[region]-cx)-w/2+r, np.abs(y[region]-cy+blur*.82)-hh/2+r
        dist = np.hypot(np.maximum(0,dx),np.maximum(0,dy))+np.minimum(0,np.maximum(dx,dy))-r
        alpha[region] *= 1-.64*np.exp(-np.maximum(0,dist)/blur)
    rgb = np.array(materials[mat].diffuse_color[:3])
    rgb = rgb*(alpha[:,:,None]+rng.normal(0,.046,(h,resolution,1)))
    map_texture(mat,texture(mat+' paint',np.clip(rgb,0,1),True),'Base Color')
    for node,(verts,faces,uv) in geometry.items():
        if coating.get(node,node) == mat:
            uv.extend([((a-x0-(346 if a>196 and mat=='Case' else 0))/width,1-(y0-b)/height) for a,b,_ in verts])

# Blender 的 -Y 导出到 glTF 的 +Z，直接烘焙顶点方向以保留零位旋转。
def xyz(v):
    return (v[0]/1000,-v[2]/1000,v[1]/1000)

nodes = {}
for node,(verts,faces,uv) in geometry.items():
    origin = Vector(origins.get(node,(0,0,0)))
    mesh = bpy.data.meshes.new(node)
    mesh.from_pydata([xyz(Vector(p)-origin) for p in verts],[],faces,shade_flat=False)
    mesh.update()
    assert not mesh.validate(),node
    mat = coating.get(node,node)
    if not uv and mat in ('Leather','Boot','Grip','Pillar','Lining'):
        uv = [((x+z*.61)/63,(y-z*.39)/63) for x,y,z in verts]
    if uv:
        assert len(verts)==len(uv),node
        layer = mesh.uv_layers.new()
        layer.data.foreach_set('uv',[c for loop in mesh.loops for c in uv[loop.vertex_index]])
    # 面积加权使窄倒角平顺过渡，平面保有平直的反光。
    normals = np.zeros((len(verts),3),np.float64)
    for f in mesh.polygons:
        n = np.array(f.normal)*f.area**.85
        for i in f.vertices:
            normals[i] += n
    normals /= np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-14)
    mesh.normals_split_custom_set_from_vertices(normals.tolist())
    obj = nodes[node] = bpy.data.objects.new(node,mesh)
    scene.collection.objects.link(obj)
    obj.location = xyz(origin)
    mesh.materials.append(materials[mat])

for name,obj in nodes.items():
    if name.startswith('Yoke') and name!='Yoke':
        obj.parent = nodes['Yoke']
        obj.location -= obj.parent.location

nodes['KeySlot'].parent = nodes['Key']
nodes['KeySlot'].location -= nodes['Key'].location

scene.world = bpy.data.worlds.new('Cabin daylight')
scene.world.color = (.48,.52,.59)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        view = area.spaces.active
        view.clip_start = .002
        view.region_3d.view_location = (0,.62,-.15)
        view.region_3d.view_distance = .74
        view.region_3d.view_rotation = Vector((0,1,-.28)).to_track_quat('-Z','Y')
        view.shading.color_type = 'MATERIAL'

bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'left-seat.blend'),compress=True)
for obj in nodes.values():
    if obj.data.uv_layers:
        tri = obj.modifiers.new('Export', 'TRIANGULATE')
        tri.keep_custom_normals = True
bpy.ops.export_scene.gltf(export_apply=True,filepath=str(HERE.parents[1]/'public/c172/left-seat.glb'),
    export_format='GLB',export_yup=True,export_animations=False,export_tangents=True,
    export_copyright='learning-airplane-driving | GPL-3.0-only')
print('节点',len(nodes),'三角面',sum(len(obj.data.loop_triangles) for obj in nodes.values()))
