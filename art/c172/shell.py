"""172S NAV III 舱壳。以防火墙为站位零点，坐标和单位沿用 build.py。"""
from contextlib import contextmanager

finish('CabinIvory', 'e3d7c1', .71)
finish('CabinVinyl', 'c9b598', .58)
finish('CabinFelt', '534e48', .92)
finish('CabinGlass', '94bfd0', .12, .04, .057)
finish('CabinSmoke', '344342', .23, .05, .71)
finish('CabinLens', 'd5d2b9', .26)
finish('AirframePaint', 'f0efe7', .34, .14)
finish('AirframeTrim', '758081', .49, .39)
grain_materials.update(('CabinIvory', 'CabinVinyl', 'CabinFelt'))

# 分区局部坐标的 +Z 总是朝向乘员。镜像同时翻转面序，文字另按阅读方向排。
@contextmanager
def mount(transform, mirror=False):
    before = {n:(len(v),len(f)) for n,(v,f,_) in geometry.items()}
    yield
    for n,(v,f,_) in geometry.items():
        i,j = before.get(n,(0,0))
        if len(v)>i:
            v[i:] = [transform(*p) for p in v[i:]]
            if mirror:
                f[j:] = [tuple(reversed(face)) for face in f[j:]]

# 凸轮廓的圆角与两边相切。平行偏移保持各密封层共用圆心。
def contour(corners, offset=0, steps=6):
    path = []
    for i,(x,y,r) in enumerate(corners):
        p,q = corners[i-1],corners[(i+1)%len(corners)]
        a,b = atan2(y-p[1],x-p[0])-pi/2,atan2(q[1]-y,q[0]-x)-pi/2
        turn = (b-a)%(2*pi)
        k = r/cos(turn/2)
        cx,cy = x-k*cos(a+turn/2),y-k*sin(a+turn/2)
        path.extend((cx+(r+offset)*cos(a+turn*j/steps),cy+(r+offset)*sin(a+turn*j/steps))
                    for j in range(steps+1))
    return path

def molding(node, corners, profile):
    loft(node,[[(x,y,z) for x,y in contour(corners,d)] for d,z in profile])

def surface(node, rows, closed=False):
    n = len(rows[0])
    faces = []
    for j in range(len(rows) if closed else len(rows)-1):
        a,b = n*j,n*((j+1)%len(rows))
        for i in range(n if closed else n-1):
            k = (i+1)%n
            face = (a+i,a+k,b+k,b+i)
            faces.append(face)
    add(node,[p for row in rows for p in row],faces)

def rim(node, corners, profile):
    surface(node,[[(x,y,z) for x,y in contour(corners,d)] for d,z in profile],closed=True)

def legend_on_side(text,x,y,w,height,side):
    uv = glyph(text)
    plane('Legend',x,y,w,len(text)*height*.68,height,
          uv if side>0 else [uv[1],uv[0],uv[3],uv[2]])

# 与内衬同色的嵌盖和外露十字槽铆钉分别控制，远处避免多层垫片。
def fixing(x,y,z,r=3,cap=False):
    lathe('CabinVinyl' if cap else 'Screw',x,y,[(z-.7,r),(z+.4,r),(z+1.2,r*.67)],12)
    if not cap:
        a = sin(x*3+y)
        for angle in (a,a+pi/2):
            plane('Well',x,y,z+1.26,1.13*r,.22*r,uv=(),angle=angle)

# 图 6-6。窗线和地板各自取半宽，英寸转毫米。前后端沿站位趋势延伸。
stations = [(-1060,18,17.4),(14*25.4-1020,18.5,17.5),(34*25.4-1020,19.5,18),
            (42*25.4-1020,19.75,18),(65.3*25.4-1020,19,18),
            (94*25.4-1020,17,16.5),(1700,15.8,15.5)]
tub,carpet = [],[]
for z,w,f in stations:
    w,f = w*25.4,f*25.4
    sidewall = [(f+38,-891),(w+46,-125),(w+44,-102),(w+37,-95),(w+4,-95),
                (w,-99),(w-2,-139),(w-3,-430),(f+7,-780),(f,-840),(f-6,-861)]
    tub.append([(173+x,y,z) for x,y in sidewall]+[(173-x,y,z) for x,y in reversed(sidewall)])
    carpet.append([(173+x,y,z) for x,y in [(-f-6,-872),(f+6,-872),(f+5,-855),(-f-5,-855)]])
loft('CabinIvory',tub)
loft('Carpet',carpet)
box('CabinFelt',173,-491,-1020,1020,816,49,23,7)
box('Carpet',173,-814,-996,900,110,36,21,8)
for x in (-86,432):
    with mount(lambda a,b,c:(x+a,-855+c,-b)):
        box('CabinFelt',0,644,3.5,307,410,5,28,1.4)
        box('Gasket',0,625,4.6,267,284,2,18,.7)
        for i in range(-9,10):
            box('Boot',i*13,625,5.8,6,257,1.9,2.8,.8)
        for dx in (-121,121):
            fixing(dx,463,3.5,5)
    # 图 7-8，防火墙温风歧管与两组出口。
    box('Boot',x,-528,-980,363,92,53,23,11)
    box('BlackOxide',x,-526,-965,172,50,20,12,4)
    box('Well',x,-526,-963,151,38,5,8,2)
    for i in range(-5,6):
        box('Trim',x+13*i,-526,-959,3.4,38,8,1.5,1)
    for dx in (-80,80):
        fixing(x+dx,-526,-965)
box('Grip',173,-532,-990,223,65,44,16,6)

# 弧顶内衬。顶棚中段水平，前座肩带可在 (146/200,360,290) 固定到顶棚。
roof_edge = [(102,360),(267,356),(356,348),(397,336),(431,319),(455,297),
             (468,275),(472,254),(480,244),(538,245),(545,365),(505,393),(318,402),(120,406)]
roof = [(x,y) for x,y in roof_edge]+[(-x,y) for x,y in reversed(roof_edge)]
loft('CabinIvory',[[(173+x*scale,y+dy,z) for x,y in roof] for z,scale,dy in
                   [(-378,.992,-7),(-365,1,-3),(-330,1,0),(320,1,0),(840,.99,0),(1045,.981,-7)]])
for z in (-282,391,928):
    for d,mat,r in [(0,'Pillar',3.4),(4,'CabinIvory',3.5)]:
        seam = [(-x,y) for x,y in reversed(roof_edge[:8])] + roof_edge[:8]
        pipe(mat,[(173+x*(.986 if z>800 else 1),y-(3 if z>800 else 0),z+d,r) for x,y in seam],8)

# 双侧门、可开窗与固定后侧窗。局部横向是机身站位 Z，深度从半宽 500 向内计。
front = [(-602,-62,30),(254,-62,40),(254,235,42),(-336,235,45),(-602,9,33)]
rear = [(410,-64,51),(929,-64,58),(913,219,56),(410,231,39)]
front_out = [(-663,-131,7),(337,-131,7),(337,295,7),(-357,295,9),(-663,31,9)]
rear_out = [(317,-131,6),(1050,-131,6),(1042,293,7),(317,295,7)]
door = [(-605,-812,39),(222,-812,39),(301,-548,37),(301,-112,16),(-605,-112,15)]
pad = [(-566,-458,38),(235,-458,36),(266,-159,21),(-567,-159,19)]
arm = [(-468,-392,27),(173,-398,22),(191,-339,21),(-288,-324,26),(-468,-344,20)]
for s in (-1,1):
    # 地板处比下窗线更窄，软包下缘跟随舱壁内弯。
    with mount(lambda u,v,w:(173+s*(500-w-max(0,-v-112)*.034),v,u),s<0):
        for opening,outer in ((front,front_out),(rear,rear_out)):
            # 窗台向内收边。先完整包住空腔，再缝合有厚度的胶条、活动框与内框。
            loops = [(outer,0,-32),(outer,0,8),(outer,-5,16),(opening,33,20),
                     (opening,23,17),(opening,18,8),(opening,15,-30)]
            surface('CabinIvory',[[(x,y,z) for x,y in contour(c,d)] for c,d,z in loops],closed=True)
            rim('Gasket',opening,[(19,-24),(19,9),(12,11),(2,6),(0,2),(0,-13)])
            rim('Pillar',opening,[(31,7),(30,18),(27,21),(25,21),(21,17),(16,5)])
            if opening is front:
                rim('Grip',opening,[(16,2),(14,13),(11,14),(6,13),(4,9),(4,2)])
                rim('BlackOxide',opening,[(11,12),(10,14.3),(7,14.5),(6,11)])
                rim('Pillar',opening,[(54,12),(54,20),(53,21),(51,21),(51,16)])
            panes = [(x,y,-3) for x,y in contour(opening,4)]
            add('CabinGlass',panes,[tuple(range(len(panes)))])

        # A 柱到防火墙，B 柱跨前后侧窗，后排安全带卷收器的支承面在深度 40。
        pillar = [(-646,-234,97,36),(-646,-121,97,40),(-648,-40,90,43),(-650,22,83,44),
                  (-644,42,80,44),(-627,62,78,43),(-404,260,80,36),(-347,311,91,41)]
        loft('CabinVinyl',[[(z+x,y,w-42-b) for x,b in rect(span,84,16,5)]
                            for z,y,span,w in pillar])
        pipe('Gasket',[(z+span/2-8,y,w-5,5.6) for z,y,span,w in pillar],10)
        pipe('Boot',[(z-span/2+9,y,w-3,4.1) for z,y,span,w in pillar],10)
        box('Pillar',333,54,22,82,458,47,21,7)
        box('CabinIvory',335,55,32,71,465,19,20,9)
        box('CabinIvory',984,78,40,122,413,42,31,14)
        for z in (312,353):
            box('Lining',z,50,32,2.1,394,4,1,.6)
        for z in (334,986):
            for y in (-55,234):
                fixing(z,y,32 if z==334 else 40,4.2,True)
        for z in (-290,176):
            box('Grip',z,245,19.3,99,16,10,5,2)
            pipe('BlackOxide',[(z-42,237,14,5),(z+42,237,14,5)],10)
            for dx in (-34,34):
                fixing(z+dx,245,19.3,2.3)
        # 后缘可伸缩支撑杆与底边翻扣。
        for z,y in ((247,144),(228,-56)):
            box('Grip',z,y,26,27,32,20,6,2)
            fixing(z,y,26,4.3)
        pipe('Metal',[(246,145,22,4.3),(229,-55,22,4.3)],12)
        pipe('BlackOxide',[(239,74,22,6),(228,-55,22,6)],12)
        box('Gasket',-149,-78,24,102,33,24,7,2)
        box('BlackOxide',-149,-83,29,98,23,9,5,2)
        for z in (-188,-110):
            fixing(z,-84,29)
        pipe('Screw',[(-179,-70,30,5),(-119,-70,30,5)],12)
        box('Grip',-149,-91,43,52,49,19,9,4)
        for y in (-97,-102,-107):
            box('Button',-149,y,44,38,2,3,.9,.4)
        for z in (-474,-194,24,206,489,690,872):
            fixing(z,-81,18,3,True)

        # 门板有独立下沿、软包和隆起扶手，锁柄向前与扶手齐平。
        molding('Pillar',door,[(0,-16),(0,21),(-3,25)])
        molding('CabinVinyl',door,[(-5,19),(-5,26),(-8,30)])
        molding('Lining',pad,[(0,29),(0,32),(-4,34)])
        molding('CabinIvory',pad,[(-6,31),(-6,35),(-10,39)])
        rim('Pillar',pad,[(-15,38),(-15,39.6),(-16.8,40.1),(-18,39.6),(-18,38)])
        molding('Pillar',arm,[(1,34),(1,53),(-1,59)])
        molding('CabinVinyl',arm,[(0,41),(-2,73),(-6,82),(-13,86)])
        rim('Pillar',arm,[(-5,78),(-5,81),(-6,82.6),(-7,83.2),(-8,82)])
        box('Lining',-240,-348,87,327,21,8,9,3)
        box('Pillar',-240,-347,88,310,11,3,5,1)
        for z in (-545,248):
            for y in (-175,-435):
                fixing(z,y,39,4,True)
        box('Pillar',72,-276,42,250,91,8,20,3)
        box('Boot',72,-277,45,242,83,6,17,2)
        for x,title in ((-4,'LOCK'),(70,'CLOSE'),(149,'OPEN')):
            legend_on_side(title,x,-256,45.25,9,s)
            pipe('White',[(x,-268,45.5,1),(70+(x-70)*.67,-290,45.5,1)],6)
        for x in (-35,179):
            fixing(x,-280,45)
        disk('Gasket',70,-333,70,32,33,32,1.8)
        disk('BlackOxide',70,-333,83,29,21,32,2)
        pipe('Grip',[(73,-333,75,19,14),(52,-333,73,17,14),(22,-329,67,14,11),
                     (-28,-327,65,16,12),(-63,-328,67,17,11),(-72,-330,68,14,9)],18)
        disk('Button',70,-333,87,18,6,24,2)
        fixing(70,-333,87,4.8)
        for z in (-44,-34,-24,-14,-4,6):
            box('Trim',z,-327,79,2.5,10,6,1,.4)
        # 下部地毯防踢面和可见开口的航图袋。
        kick = [(-562,-783,29),(200,-783,27),(254,-504,25),(-562,-504,24)]
        molding('CabinFelt',kick,[(0,28),(0,36),(-3,39)])
        box('Well',-358,-611,42,367,163,10,28,3)
        pocket = [(-538,-735,30),(-174,-735,29),(-153,-555,12),(-557,-555,14)]
        molding('CabinVinyl',pocket,[(0,35),(-2,57),(-7,65)])
        box('Lining',-355,-561,67,390,14,13,6,2)
        box('Grip',-355,-553,60,340,6,17,2.5,1)
        for x in (-522,-188):
            fixing(x,-575,65,3.5,True)
        for y in (-128,-334,-614,-755):
            fixing(-588,y,30,3.2,True)
        # 后排侧围、收纳槽和各座耳机插座。
        box('Lining',646,-409,30,586,611,41,42,9)
        box('CabinIvory',647,-404,39,561,578,21,33,9)
        box('Pillar',693,-265,42,351,169,11,19,4)
        box('CabinVinyl',693,-265,48,338,154,11,16,4)
        box('Lining',693,-329,54,351,45,14,15,6)
        for z in (-539,439):
            box('Pillar',z,-220,44,67,49,9,10,3)
            box('BlackOxide',z,-220,47,62,44,7,8,2)
            for dx,t in ((-14,'MIC'),(14,'PHONES')):
                disk('Metal',z+dx,-225,49.5,7,4,6)
                disk('Well',z+dx,-225,50,4,4,14)
                legend_on_side(t,z+dx,-208,47.2,5,s)
        # 门槛和内弯立边。
        box('Pillar',-155,-823,52,889,46,30,14,5)
        box('BlackOxide',-155,-815,55,862,17,6,7,2)
        for z in (-550,-270,0,246):
            fixing(z,-815,55,3)
        # 比门板更靠前的侧壁送风口和脚舱内衬。
        box('CabinFelt',-838,-486,58,403,784,83,29,10)
        box('Boot',-762,-591,65,144,66,19,16,4)
        box('Well',-762,-591,67,124,48,7,10,2)
        for i in range(-4,5):
            box('Trim',-762+i*13,-591,70,4,48,8,1.8,.8)
        for y in (-356,-740):
            fixing(-677,y,58,4)
    with mount(lambda x,y,z:(173+s*(424+x),-350+z,488-s*y)):
        # 后排侧壁弧形杯托，下沉的内圈露出侧壁厚度。
        box('CabinVinyl',56,0,12,36,85,53,16,6)
        surface('CabinVinyl',[[(r*cos(i*pi/18),r*sin(i*pi/18),h) for i in range(36)]
                              for r,h in ((38,-44),(43,-41),(48,13),(46,17),(39,17),(36,13),(33,-42))],closed=True)
        surface('Grip',[[(r*cos(i*pi/18),r*sin(i*pi/18),h) for i in range(36)]
                        for r,h in ((37,-37),(38,15),(36,16),(34,14),(31,-37))],closed=True)
        disk('Well',0,0,-35,36,7,36)
        for a in range(3):
            disk('Button',35*cos(a*2*pi/3),35*sin(a*2*pi/3),14,5,17,12)

# 风挡为双曲面。中部底边跟随遮光罩，侧边与 A 柱共站位。
glass = []
for y,z,side_y,side_z in [(24,-941,-110,-656),(39,-938,-70,-655),(63,-920,0,-652),
                          (106,-872,54,-636),(159,-791,111,-568),(228,-672,177,-495),
                          (283,-566,231,-438),(329,-448,271,-396),(356,-365,306,-355)]:
    glass.append([(173+490*t,y-(y-side_y)*abs(t)**4,z+(side_z-z)*abs(t)**3)
                  for t in [i/24 for i in range(-24,25)]])
surface('CabinGlass',glass)
for edge in (glass[0],glass[-1]):
    pipe('Gasket',[(x,y,z,9) for x,y,z in edge],12)
    pipe('Boot',[(x,y+3,z+6,6) for x,y,z in edge],10)
for s in (0,-1):
    pipe('Gasket',[(*row[s],6.5) for row in glass],10)
# 下缘与防火墙之间为实心的仪表台肩部，顶部留出两个除雾出风口。
deck = []
for x,y,z in glass[0]:
    deck.append([(x,v,w) for v,w in [(-439,-1036),(y-36,-1036),(y-6,z-7),(y,z+4),
                                     (y-6,min(z+35,-651)),(-192,-650),(-439,-650)]])
loft('Leather',deck)
for x in (-10,356):
    with mount(lambda a,b,c:(x+a,22+c,-b)):
        box('Grip',0,843,3.3,165,32,10,13,2)
        box('Well',0,843,3.85,149,24,3,10,1)
        for i in range(-8,9):
            box('Button',i*8.4,843,5,2.6,23,4,1.2,.4)
        disk('BlackOxide',0,818,6,8,7,20,1)
        disk('Grip',0,818,12,7.2,7,20,1)

# 后排上方的弧形后风挡向行李舱收拢，左右两块透明板共用中间压条。
aft_half = [(0,347),(116,347),(219,342),(314,331),(364,317),(401,296),(428,264),
            (448,224),(460,168),(469,110),(473,32),(474,-107)]
aft = [(-x,y) for x,y in reversed(aft_half[1:])] + aft_half
rear_glass = []
for t in (0,.08,.22,.42,.65,.83,.93,1):
    rear_glass.append([(173+x*(1-.15*t),y-(y+101)*t+18*sin(pi*t)*(1-abs(x/474)),
                        1017+650*t) for x,y in aft])
surface('CabinGlass',rear_glass)
for edge,mat,r in ((rear_glass[0],'CabinVinyl',23),(rear_glass[-1],'CabinIvory',19)):
    pipe('Gasket',[(*p,r+4) for p in edge],12)
    pipe(mat,[(x,y-10,z-6,r) for x,y,z in edge],12)
for k in (0,-1):
    strip = [row[k] for row in rear_glass]
    pipe('Gasket',[(173+.977*(x-173),y+8,z-5,20) for x,y,z in strip],12)
    pipe('CabinIvory',[(173+.963*(x-173),y-7,z-8,19) for x,y,z in strip],12)
middle = [row[len(aft_half)-1] for row in rear_glass]
pipe('Gasket',[(*p,18) for p in middle],10)
pipe('CabinIvory',[(x,y-8,z-3,16) for x,y,z in middle],12)

# 行李区平板、横隔框、装载门和锚环。
box('Carpet',173,-779,1698,924,178,668,8,3)
box('Pillar',173,-695,1052,898,13,23,4,2)
with mount(lambda a,b,c:(173-a,b,1667-c)):
    box('CabinFelt',0,-408,5,857,632,46,28,7)
    box('Lining',0,-144,18,838,91,21,28,6)
    box('Carpet',0,-439,12,760,429,30,39,9)
    box('Boot',0,-274,15,189,78,12,5,1.5)
    for i,t in enumerate(('BAGGAGE LIMITS','AREA 1   120 LBS','AREA 2    50 LBS','COMBINED 120 LBS')):
        label(t,0,-250-16*i,15,10,164)
    for dx in (-361,361):
        for y in (-160,-276,-588):
            fixing(dx,y,18 if y==-160 else 12,4,True)
with mount(lambda a,b,c:(-263+(1340-a)*.098+c,b,-a+2680)):
    box('Pillar',1340,-429,19,436,460,47,28,7)
    box('CabinFelt',1340,-429,24,416,435,35,19,4)
    for x in (1169,1511):
        for y in (-258,-600):
            fixing(x,y,24,4)
for x in (-141,487):
    for z in (1122,1540):
        with mount(lambda a,b,c:(x+a,-690+c,z-b)):
            box('BlackOxide',0,0,4,63,33,5,9,2)
            for dx in (-23,23):
                fixing(dx,0,4,3)
            loft('Metal',[[((18+3.1*cos(b))*cos(a),3.1*sin(b),5+(18+3.1*cos(b))*sin(a))
                           for b in [j*pi/4 for j in range(8)]] for a in [i*pi/12 for i in range(13)]])

# 顶棚附件按从下往上观察时的方向建模。灯片和按钮保留独立节点。
with mount(lambda x,y,z:(x,360-z,y)):
    for x in (-197,543):
        for y in (-217,656):
            box('Pillar',x,y,45,138,159,65,33,12)
            box('CabinVinyl',x,y,56,125,147,23,30,10)
            # 通风球座、球头与内孔分层，遮住风管背面。
            lathe('Boot',x,y,[(54,44),(57,46),(62,45),(64,41)],36)
            disk('Well',x,y,65,36,5,36)
            lathe('Button',x,y,[(63,32),(69,31),(75,27),(79,22)],32)
            lathe('Grip',x,y,[(77,23),(80,23),(81,21)],44,.7)
            disk('Well',x,y,81.3,16.2,5,32)
            for v in (-9,-3,3,9):
                box('Trim',x,y+v,82,2*(249-v*v)**.5,1.4,3,.6,.25)
            for dy in (-60,60):
                fixing(x,y+dy,56)
    # 前排顶灯与扬声器。前排卷收器安装区 Z 220..356 保持空白。
    box('Lining',173,-10,28,239,419,38,52,11)
    box('CabinVinyl',173,-10,37,225,411,21,46,8)
    box('CabinIvory',173,-90,41,207,203,12,31,6)
    for x,tag in ((124,'Left'),(222,'Right')):
        disk('Pillar',x,-145,43,13,6,24,1)
        disk(moving('Flood'+tag,'Ivory',x,312,-145),x,-145,48,9.8,7,24,1.4)
        box('Pillar',x,-168,42,67,12,3,3,1)
        label('FLOOD LIGHT',x,-168,42,6,61)
        lathe('Grip',x,-90,[(40,39),(43,39),(46,37),(47,33)],40)
        disk('Well',x,-90,48,30,6,36)
        lathe('BlackOxide',x,-90,[(47,28),(51,27),(53,23)],32)
        lens = moving('Flood'+tag+'Lens','CabinLens',x,306,-90)
        lathe(lens,x,-90,[(52,20),(54,19),(55,16),(56,4)],32)
        for k in range(-2,3):
            box(lens,x,-90+k*4,56.3,29-3*abs(k),1,1.9,.45,.2)
    disk('Pillar',173,93,39,85,6,48,1.5)
    disk('CabinIvory',173,93,42,82,6,48,2)
    for k in range(-9,10):
        box('Lining',173,93+k*7,42.7,2*(68**2-(k*7)**2)**.5,3.7,2,1.8,.4)
        box('CabinFelt',173,93+k*7,43,2*(67**2-(k*7)**2)**.5,2.2,1,1,.3)
    for dx in (-69,69):
        fixing(173+dx,93,42)
    for x in (80,266):
        for z in (-178,150):
            fixing(x,z,37,3.3,True)
    box('Lining',173,680,32,188,209,41,41,11)
    box('CabinVinyl',173,680,41,173,197,23,38,9)
    disk('Pillar',173,630,44,14,5,24)
    disk(moving('DomeSwitch','Ivory',173,310,630),173,630,50,10.5,8,24,1.5)
    box('Lining',173,704,47,126,86,12,26,4)
    box(moving('DomeLens','CabinLens',173,306,704),173,704,54,119,78,12,24,6)
    for i in range(-7,8):
        box('DomeLens',173+i*6,704,54.8,1.6,66-max(abs(i)-4,0)*3,3,.7,.4)
    for dx in (-67,67):
        fixing(173+dx,664,41)

# 透明遮阳板的转轴沿上缘布置，折臂与顶棚固定座衔接。
for s in (-1,1):
    x = 173+s*193
    with mount(lambda a,b,c:(x+a,274+.8*b-.6*c,-397+.6*b+.8*c)):
        plate = [(-165,-61,23),(165,-61,23),(165,58,9),(-165,58,9)]
        molding('CabinSmoke',plate,[(0,-2),(0,1),(-1,2)])
        rim('BlackOxide',plate,[(0,-3),(0,2),(-.7,3),(-2,3),(-2,-3)])
        box('Grip',0,51,6,317,19,11,6,2)
        pipe('BlackOxide',[(-163,57,3,5.5),(163,57,3,5.5)],12)
        for dx in (-137,-55,55,137):
            fixing(dx,50,6)
        disk('BlackOxide',s*149,56,16,16,19,24,1)
        disk('Metal',s*149,56,19,9,6,6)
        fixing(s*149,56,19,4)
    box('Grip',x+s*149,335,-332,51,38,47,11,5)
    pipe('Metal',[(x+s*149,311,-357,7),(x+s*149,326,-347,7),
                  (x+s*149,347,-340,7)],12)

# 磁罗盘夹座、筒体、弧面刻度卡及独立航向指示线。只示意静止机头指北。
box('Grip',173,26,-710,97,11,119,5,2)
box('Boot',173,38,-722,68,28,94,9,3)
for x in (132,214):
    fixing(x,26,-710,3.5)
lathe('Boot',173,72,[(-817,23),(-811,33),(-802,38),(-748,39),(-742,38)],48)
box('Grip',173,72,-736,81,76,22,18,5)
box('Button',173,72,-731,75,69,9,14,3)
box('Well',173,72,-730,65,38,8,9,2)
moving('CompassInk','Legend',173,72,-724)
with mount(lambda a,b,c:(173+(56+c)*sin(a/56),72+b,-780+(56+c)*cos(a/56))):
    surface('Gasket',[[(i*2,y,0) for i in range(-17,18)] for y in (-13,13)])
    for i in range(-9,10):
        u = i*39*pi/36
        h = 7 if i%6==0 else 4.5 if i%2==0 else 2.6
        plane('CompassInk',u,10-h/2,.2,.73,h,SOLID)
        if i%6==0:
            plane('CompassInk',u,-4,.5,9.2,8.4,glyph({-6:'3',0:'N',6:'33'}[i]))
    surface('CabinGlass',[[(i*2,y,2) for i in range(-17,18)] for y in (-14,14)])
box('Red',173,72,-721,1.25,25,1.7,.6,.3)
for dx in (-32,32):
    for dy in (-24,24):
        fixing(173+dx,72+dy,-731,2.7)
box('BlackOxide',173,43,-719,49,19,13,4,1.5)
for x,t in ((160,'N-S'),(186,'E-W')):
    disk('Screw',x,46,-718,3.7,2,12)
    plane('Well',x,46,-717.9,5.9,1,uv=(),angle=.1)
    label(t,x,38,-719,3.7)

# 窗外给视线提供参照。机翼按展向变弦长，上反角与根部整流罩分开。
wing = [(492,-490,1640,412),(588,-486,1639,419),(2470,-474,1630,470),
        (4340,-424,1421,521),(5340,-398,1315,547),(5470,-389,1298,552),
        (5499.1,-372,1263,555)]
lower = [(0,0),(.004,-.013),(.014,-.021),(.032,-.027),(.068,-.03),
         (.13,-.031),(.22,-.0315),(.35,-.031),(.53,-.028),(.7,-.024),(.83,-.017),(.98,-.006),(1,-.005)]
foil = lower+[(1,-.001),(.95,.005),(.8,.031),(.6,.063),(.4,.08),(.31,.084),
              (.23,.082),(.13,.072),(.066,.053),(.028,.035),(.008,.019)]
moving('CourtesyLens','CabinLens',173,374,-208)
for s in (-1,1):
    loft('AirframePaint',[[(173+s*x,y+v*c,z+u*c) for u,v in foil[::(-s)]] for x,z,c,y in wing])
    # 分段压缝、检修口及襟翼滑轨。
    for station in (633,1006,1572,2418,3210,4160,5310):
        z,c,y = [np.interp(station,[row[0] for row in wing],[row[k] for row in wing]) for k in (1,2,3)]
        pipe('AirframeTrim',[(173+s*station,y+v*c-.6,z+u*c,1.6) for u,v in lower],6)
        if station<3200:
            with mount(lambda a,b,h:(173+s*station+a,y-.031*c-h,z+.34*c+b)):
                disk('AirframeTrim',0,0,3,81,7,28,1)
                disk('AirframePaint',0,0,4,78,4,28,1)
                for i in range(6):
                    disk('AirframeTrim',68*cos(i*pi/3),68*sin(i*pi/3),5,3,3,8)
                box('AirframePaint',0,612,35,24,198,48,11,5)
                box('AirframeTrim',0,613,36,12,157,19,5,2)
    for f,d in ((.221,-.0315),(.7,-.024),(.83,-.017)):
        pipe('AirframeTrim',[(173+s*x,y+d*c-.4,z+f*c,2.5 if f==.7 else 1.1) for x,z,c,y in wing[1:]],8)
    # 翼撑两端加宽，沿气流方向的弦长大于横截面厚度。
    brace = [(513,-768,-639,51,110),(584,-707,-615,46,95),(675,-649,-592,26,72),
             (2275,319,-214,25,71),(2380,387,-190,28,76),(2440,427,-177,49,91),
             (2495,459,-164,64,116)]
    pipe('AirframePaint',[(173+s*x,y,z,a,b) for x,y,z,a,b in brace],24)
    pipe('AirframeTrim',[(173+s*x,y,z,28,76) for x,y,z in ((2300,335,-208),(2311,342,-205))],20)
    with mount(lambda a,b,c:(173+s*831+a,379-c,-208+b)):
        disk('AirframeTrim',0,0,12,49,24,28,2)
        disk('CourtesyLens',0,0,17,40,9,28,3)
# 左翼下方的空速管和安装整流片。
pipe('AirframePaint',[(-1665,441,-235,36,48),(-1665,405,-235,32,45),(-1665,371,-235,16,25)],16)
pipe('AirframeTrim',[(-1665,391,-235,10),(-1665,248,-235,10),(-1665,236,-242,10),
                      (-1665,233,-258,10),(-1665,233,-430,10),(-1665,233,-480,6)],12)

# 收尖的发动机上罩与后风挡外的机背，避免从舱内直接看到悬空的窗底。
hood = [(-2130,263,-93),(-2110,334,-64),(-2057,397,-36),(-1960,429,-22),
        (-1650,451,-7),(-1220,468,1),(-1110,470,6),(-1032,466,6)]
loft('AirframePaint',[[(173+w*cos(a),top-309+309*sin(a),z)
                        for a in [i*pi/24 for i in range(48)]] for z,w,top in hood])
for z,w,y in (hood[2],hood[-3]):
    pipe('AirframeTrim',[(173+w*cos(a),y-308+309*sin(a),z,2.3)
                         for a in [i*pi/24 for i in range(25)]],8)
loft('AirframePaint',[[(173+w*cos(a),top-202+202*sin(a),z)
                        for a in [i*pi/16 for i in range(32)]] for z,w,top in
                       [(1684,406,-106),(1854,370,-119),(2944,253,-147),(4185,129,-164)]])
