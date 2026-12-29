"""172S NAV III，前排独立座椅、后排长椅及收起的三点式安全带。由 build.py 传入建模环境。"""
from contextlib import contextmanager

finish('SeatHide', 'c8beaf', .59)
finish('SeatGusset', 'a49787', .65)
finish('SeatInsert', '494746', .64)
finish('SeatWelt', '75685a', .65)
finish('SeatThread', 'e5d7c0', .74)
finish('SeatWebbing', '645f56', .83)
grain_materials.update(('SeatHide', 'SeatGusset', 'SeatInsert', 'SeatWebbing'))


@contextmanager
def local(origin, across, up):
    """把扣件、轨道、头枕等的正面转到安装面。"""
    start = {name:len(v) for name,(v,_,_) in geometry.items()}
    yield
    p, u, v = Vector(origin), Vector(across).normalized(), Vector(up).normalized()
    n = u.cross(v).normalized()
    v = n.cross(u)
    for name,(points,_,_) in geometry.items():
        j = start.get(name,0)
        if j < len(points):
            points[j:] = [tuple(p+a*u+b*v+c*n) for a,b,c in points[j:]]


def stitch(path, across, pitch=5.2):
    # 按弧长均匀排针，针脚沿皮面走向抬起，中间留出底色。
    edge = Vector(across).normalized()*.46
    offset = .5
    points = []
    for p,q in zip(path,path[1:]):
        p,q = Vector(p),Vector(q)
        length = (q-p).length
        tangent = (q-p).normalized()
        while offset < length:
            a = p+tangent*offset
            b = p+tangent*min(length,offset+pitch*.68)
            points.extend((a-edge,b-edge,b+edge,a+edge))
            offset += pitch
        offset -= length
    add('SeatThread',points,[(i,i+1,i+2,i+3) for i in range(0,len(points),4)])


def upholstery(x, rows, back=False, bench=False):
    """以同一圈截面包住正面、侧围和背面。后排两个坐位共用中缝和完整底面。"""
    rings, materials_by_row = [], []
    piping, thread, cross_seam = defaultdict(list), defaultdict(list), []
    base = 205 if bench else 0
    for t,front,rear,w,k,a in rows:
        # t 为靠背高度或坐垫前后位置，k 控制侧翼饱满度，a 控制拼皮宽度。
        def pt(dx,rise):
            # 接近缝边的皮革受张力轻微起伏，背板和压平的端部保持平整。
            if rise > -12:
                u = abs(abs(dx)-base)
                rise += k*(.95*sin(t*.063+u*.081)+.70*sin(t*.101-u*.064))*(u/w)**2
            return (x+dx,t,front-rise) if back else (x+dx,front+rise,t)

        h = abs(front-rear)
        dark = 'SeatInsert' if (not back or t < -287) else 'SeatHide'
        hide, edge = 'SeatHide','SeatGusset'
        outer = w*(.54+.11*a) if bench else w*(.60+.09*a)
        inner = w*(.515-.20*a)
        peak = (16 if back else 12)*k
        if bench:
            panel = [(0,0,dark),(outer*.36,-1*k,dark),(outer*.68,-2*k,dark)]
        else:
            panel = [(0,0,hide),(inner*.54,-1*k,hide),(inner-6,0,hide),
                     (inner-2,-1*k,hide),(inner,-3*k,dark),(inner+3,.5*k,dark),
                     ((inner+outer-4)/2,2*k,dark)]
        panel += [(outer-7,2*k,dark),(outer-3,1*k,dark),(outer,-2*k,hide),
                  (outer+3,2*k,hide),(outer+9,5*k,hide),(outer+(w-outer)*.54,peak-.8*k,hide)]
        # 中间压线和两侧隆起均进入实体截面，靠近两端时厚度、幅宽和滚边一起收缩。
        half = [(base+u,d,m) for u,d,m in panel]
        if bench:
            middle = panel + [(179,peak*.8,hide),(194,peak*.44,hide),
                              (202,-3*k,hide),(205,-7*k,hide)]
            half = [(base-middle[i][0],middle[i][1],middle[i-1][2])
                    for i in range(len(middle)-1,0,-1)] + half
        half += [(base+w-20,peak-2*k,hide),(base+w-11,peak-7*k,hide),
                 (base+w-5,peak-15*k,edge),(base+w-1,peak-24*k,edge),
                 (base+w,-h*.48,edge),(base+w-2,-h*.77,edge),
                 (base+w-8,-h*.91,edge),(base+w-18,-h*.97,edge),
                 (base+w-32,-h,edge),(base+w*.43,-h-1.5*k,edge),(0,-h-2*k,edge)]
        top = [pt(u,d) for u,d,_ in half]
        rings.append(top+[pt(-u,d) for u,d,_ in half[-2:0:-1]])
        bands = [m for _,_,m in half[:-1]]
        materials_by_row.append(bands+bands[::-1])
        if t in (rows[0][0],rows[-1][0]):
            # 从纵向滚边连续绕过肩头和坐垫前唇。
            end = half[:-10:3]+half[-10:-8]
            lip = [(*pt(s*u,d),1.65) for s in (-1,1)
                   for u,d,_ in (end[:0:-1] if s < 0 else end)]
            pipe('SeatWelt',lip,5)
        # 肩部横缝两侧顺着实际截面各留一行明线。
        if back and t in (-291,-282):
            stitch([pt(s*u,d+.65) for s in (-1,1)
                    for u,d,_ in (half[-10:0:-1] if s < 0 else half[:-9])],(0,-1,0))
        if back and t == -287:
            cross_seam = [pt(s*u,d+.4) for s in (-1,1)
                          for u,d,_ in (half[-9:0:-1] if s < 0 else half[:-8])]
        for s in (-1,1):
            piping[s].append((*pt(s*(base+w-5),peak-15*k),1.65))
            if bench:
                thread[s,0].append(pt(s*(base-outer+7),2*k+.35))
            else:
                thread[s,0].append(pt(s*(inner-6),.35))
            thread[s,1].append(pt(s*(base+outer-7),2*k+.35))

    # 同一材质内部共享顶点。拼皮边界断开法线，让凹陷接缝在侧光下清楚可见。
    n = len(rings[0])
    points = [p for ring in rings for p in ring]
    batches = defaultdict(list)
    for j,bands in enumerate(materials_by_row[:-1]):
        for i,m in enumerate(bands):
            u,v = j*n+i,j*n+(i+1)%n
            batches[m].append((u,u+n,v+n,v))
    batches['SeatGusset'] += [range(n),range(len(points)-1,len(points)-n-1,-1)]
    for mat,faces in batches.items():
        used = dict.fromkeys(i for face in faces for i in face)
        idx = {i:j for j,i in enumerate(used)}
        add(mat,[points[i] for i in used],[tuple(idx[i] for i in face) for face in faces])
    for path in piping.values():
        pipe('SeatWelt',path,6)
    for path in thread.values():
        stitch(path,(1,0,0))
    if cross_seam:
        pipe('SeatWelt',[(*p,1.65) for p in cross_seam],8)


# 前缘翻卷，后部下陷。前椅背腰托最凸处仍在 Z 130 后，肩部向后倾。
bottom = [(-293.4,-636,-651,154,.08,.02),(-292,-621,-669,167,.19,.06),
          (-285,-608,-682,176,.36,.15),(-274,-599,-689,182,.57,.25),
          (-258,-593,-693,185,.76,.40),(-231,-592,-695,186,.87,.56),
          (-174,-596,-697,186,.96,.85),(-112,-603,-700,185,1,1),
          (-47,-611,-703,184,1,.96),(13,-618,-705,182,.91,.83),
          (72,-620,-704,181,.72,.67),(103,-618,-701,180,.54,.51),
          (121,-622,-696,178,.34,.39),(131,-633,-681,172,.21,.30),
          (133.4,-648,-666,162,.08,.26)]
upright = [(-659,167,195,148,.14,.25),(-651,157,218,162,.33,.31),
           (-634,150,227,175,.56,.38),(-611,145,233,179,.77,.50),
           (-565,146,238,181,.96,.60),(-524,147,242,182,1,.77),
           (-486,153,246,181,1,.87),(-432,167,252,179,.96,1),
           (-378,180,259,177,.91,1),(-330,188,267,175,.84,.93),
           (-299,192,272,172,.74,.86),(-291,194,273,171,.68,.84),
           (-287,197,273,170,.64,.82),(-282,195,274,169,.58,.79),
           (-263,196,276,167,.50,.66),(-244,197,279,164,.39,.52),
           (-224,201,280,158,.30,.31),(-210,207,277,148,.21,.20),
           (-201,218,269,133,.13,.14),(-197,232,255,116,.05,.08)]


def headrest(x,y,z):
    # 两根镀铬导杆、嵌套导套及向前鼓出的头枕。安装面朝向机头。
    for side in (-1,1):
        with local((x+side*53,y,z),(1,0,0),(0,0,-1)):
            disk('Gasket',0,0,4,12,11,14,1)
            disk('Trim',0,0,6.8,9.4,4,14,1)
            disk('Chrome',0,0,40,6,36,14)
            disk('SeatWelt',0,0,24,10,5,14,1)
    with local((x,y+70,z),(1,0,0),(0,1,0)):
        shape = [(-48,139,61,20),(-45,163,80,24),(-37,178,94,26),(-23,187,99,27),
                 (0,190,100,28),(17,187,98,27),(29,179,94,26),(37,161,86,24),
                 (41,137,71,21),(43,97,49,17)]
        loft('SeatHide',[[(a*(1+.04*b/50),b,z+.15*b-.00051*a*a)
                          for a,b in rect(w,h,r,5)] for z,w,h,r in shape])
        for c,w,h,r in [(-37,178,94,26),(29,179,94,26)]:
            welt = [(a*(1+.04*b/50),b,c+.15*b-.00051*a*a,1.24) for a,b in rect(w,h,r,6)]
            pipe('SeatWelt',welt+[welt[0]],8)


def seat_pocket(x):
    # 折裥侧边及斜弧袋口，袋内留空，沿靠背缝接。
    rows = []
    for y,z,w,bulge in [(-595,229,119,6),(-587,230,133,12),(-571,232,141,18),
                        (-521,238,143,21),(-457,245,141,18),(-399,251,139,19),
                        (-380,254,138,22),(-371,255,138,24)]:
        row = [(x+w*s,y+8*s*s,z+bulge*(1-s*s)+4+1.3*sin(17*s))
               for s in [-1,-.96,-.91,-.8,-.62,-.45,-.23,0,.23,.45,.62,.8,.91,.96,1]]
        rows.append(row+[(a,b,c-3) for a,b,c in reversed(row)])
    loft('SeatGusset',rows)
    lip = rows[-1][:15]
    pipe('SeatWelt',[(*p,3.3) for p in lip],8)
    stitch([(a,b-6,.32+(c+2*q[2])/3) for (a,b,c),q in zip(lip,rows[-2])],(0,1,0))
    for s in (-1,1):
        pipe('SeatWelt',[(*row[0 if s<0 else 14],1.7) for row in rows],6)


for sx in (-43,389):
    upholstery(sx,bottom)
    upholstery(sx,upright,back=True)
    headrest(sx,-197,243)
    seat_pocket(sx)
upholstery(173,[(700+(t+80)*.90,y+14,b+12,w+20,k,a)
                for t,y,b,w,k,a in bottom],bench=True)
upholstery(173,[(t, z+736-(t+659)*.045,
                 b+735-(t+659)*.045, w+25,k*.88,a)
                for t,z,b,w,k,a in upright],back=True,bench=True)
for sx in (-32,378):
    headrest(sx,-197,957)


# 导轨帽沿、窄腹板及铆在地板上的双侧底缘。可视段按等距排列止动孔。
rail = [(-13,0),(13,0),(13,3),(11,4),(4,4),(4,13),(8,13),(8,18),
        (7,20),(-7,20),(-8,18),(-8,13),(-4,13),(-4,4),(-11,4),(-13,3)]
for sx in (-43,389):
    for side in (-1,1):
        x = sx+119*side
        loft('Metal',[[(x+u,y-855,z) for u,y in rail] for z in (-425,355)])
        with local((x,-835,0),(1,0,0),(0,0,-1)):
            for i in range(-12,11):
                z = i*31.75
                if abs(z+198)<38 or abs(z-131)<38:
                    continue
                add('Well',[(4.3*cos(j*pi/5),-z+4.3*sin(j*pi/5),.16) for j in range(10)],
                    [tuple(range(10))])
            for z in (-337,409):
                disk('BlackOxide',0,z,4,7,5,10)
                disk('Screw',0,z,8,5,5,6)
        for z in (-198,131):
            # 承重脚套在轨帽两侧，斜撑连接上部座盆。
            with local((x,-835,z),(0,0,-side),(0,1,0)):
                shoe = [(-31,-8),(31,-8),(31,13),(18,30),(10,34),(-10,34),(-30,14)]
                loft('BlackOxide',[[(a,b,d) for a,b in shoe] for d in (-14,14)])
                disk('Screw',0,15,16,9,5,12)
                disk('Metal',0,15,20,5.8,5,6)
            pipe('Trim',[(x,-816,z,11),(x,-798,z+4,11),(x,-734,z+38,12),
                         (x,-715,z+42,12)],10)
            pipe('Screw',[(x,-806,z+5,6),(x,-740,z-47,6),(x,-715,z-54,6)],8)
        # 两片侧铰链把座垫支架和靠背座框联在一起。
        with local((sx+side*166,-671,136),(0,0,-side),(0,1,0)):
            shape = [(-21,-53),(30,-53),(46,-41),(19,4),(4,17),
                     (-12,19),(-58,10),(-64,-8),(-50,-21)]
            if side < 0:
                shape = [(-u,v) for u,v in reversed(shape)]
            loft('Trim',[[(u,v,d) for u,v in shape] for d in (-10,4)])
            disk('BlackOxide',0,0,6,18,6,16,1)
            disk('Screw',0,0,9,12,4,16,1)
            disk('Gasket',0,0,10.3,6,2,6)
    for z in (-198,131):
        pipe('BlackOxide',[(sx-120,-818,z,7),(sx+120,-818,z,7)],10)
    # 卷边座盆和后缘横向皮套盖住靠背底端的铰链轴。
    loft('Trim',[[(sx+a,y,-30-b) for a,b in rect(w,d,30,4)]
                 for y,w,d in [(-730,285,395),(-722,324,440),(-705,343,462),(-686,343,472)]])
    pipe('SeatGusset',[(sx+s,-655,141,r,r*.92) for s,r in
                        [(-166,13),(-156,25),(-137,31),(137,31),(156,25),(166,13)]],14)
    # 前后位置拉柄、靠背释放钮和座框右下方的高度摇柄，见手册 7-24。
    pipe('Screw',[(sx+u,y,z,5) for u,y,z in
                  [(-43,-817,-198),(-43,-797,-277),(-43,-794,-295),(-37,-794,-301),
                   (37,-794,-301),(43,-794,-295),(43,-797,-277),(43,-817,-198)]],10)
    pipe('Grip',[(sx+u,-794,-301,r) for u,r in [(-35,7),(-31,9),(31,9),(35,7)]],12)
    with local((sx,-710,-249),(-1,0,0),(0,1,0)):
        box('BlackOxide',0,0,24,44,21,26,4,1)
        box('Grip',0,2,37,34,15,16,6,2)
        for i in (-1,0,1):
            box('Trim',i*6,2,37.7,1,9,1,.4,.2)
        disk('Screw',-110,-8,23,14,30,14,1)
        pipe('Metal',[(-110,-8,21,6),(-110,-8,32,6),
                      (-130,-42,36,6),(-130,-42,42,6)],10)
        lathe('Grip',-130,-42,[(39,7),(43,10),(67,12),(73,10),(76,6)],14)

# 后排整幅坐垫由管架支承，后方斜梁止于行李台前缘。
loft('Trim',[[(173+a,y,711-b) for a,b in rect(w,d,31,4)]
             for y,w,d in [(-708,745,380),(-699,776,402),(-674,793,407)]])
for z in (566,905):
    pipe('BlackOxide',[(-177,-700,z,10),(523,-700,z,10)],10)
    for x in (-166,512):
        foot = z+(-11 if z==566 else 8)
        pipe('Trim',[(x,-703,z,12),(x,-736,z,12),(x,-846,foot,12)],12)
        pipe('Screw',[(x,-835,foot,7),(x,-702,z+(94 if z==566 else -94),7)],8)
        with local((x,-855,foot),(1,0,0),(0,0,-1)):
            box('BlackOxide',0,0,9,47,61,9,6,2)
            for hole in (-20,20):
                disk('Metal',0,hole,13,5.6,5,6)
pipe('Metal',[(173,-698,562,5),(173,-732,505,5),(173,-730,481,5)],10)
pipe('Grip',[(141,-730,481,6),(146,-730,481,9),(200,-730,481,9),(205,-730,481,6)],12)


def webbing(path, across):
    # 横截面两侧收薄，织带纹理 U 沿带宽、V 沿走向，每 65 mm 重复。
    sections, uv, distance = [],[],0
    path = [Vector(p) for p in path]
    for i,p in enumerate(path):
        if i:
            distance += (p-path[i-1]).length
        t = (path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        v = t.cross(Vector(across)).normalized()
        u = v.cross(t)
        ring = []
        for a,b in [(22,0),(21,1.1),(17,1.35),(-17,1.35),(-21,1.1),(-22,0),
                    (-21,-1.1),(-17,-1.35),(17,-1.35),(21,-1.1)]:
            ring.append(tuple(p+a*u+b*v))
            uv.append((a/65,(distance+b)/65))
        sections.append(ring)
    loft('SeatWebbing',sections)
    geometry['SeatWebbing'][2].extend(uv)


def buckle():
    # 深色外壳、入口窄缝、下凹的解锁键与防滑筋。
    loft('Grip',[[(u,v,d) for u,v in rect(w,h,r,3)] for d,w,h,r in
                 [(-11,44,57,6),(-8,51,63,7),(7,51,63,7),(11,47,59,6)]])
    box('Well',0,9,11.8,39,31,2,4,.7)
    box('Red',0,9,13.3,35,27,3,3.6,1)
    for y in (5,9,13):
        pipe('Red',[(-12,y,13.3,.6),(12,y,13.3,.6)],6)
    with local((0,31.5,0),(1,0,0),(0,0,-1)):
        box('Well',0,0,.22,31,6,1,2,.3)


def tongue(direction):
    # 空心穿带环与锁舌都有内壁，窄倒角在边缘保留金属高光。
    for x,w,h,slot_w,slot_h in [(0,57,33,45,18),(direction*42,32,23,11,12)]:
        sections = [[(x+u,v,d-(.45 if x else 0)) for u,v in rect(a,b,r,3)] for d,a,b,r in
                    [(-2.4,w,h,5),(1.8,w,h,5),(2.5,w-1.5,h-1.5,4.3),
                     (2.5,slot_w,slot_h,2.3),(-2.4,slot_w,slot_h,2.3),(-2.4,w,h,5)]]
        loft('Metal',sections,False)
    for s in (-1,1):
        disk('BlackOxide',s*24,0,3.3,2.2,1.5,8)


# 印刷页 7-25 及图 7-4。前座卷收器在顶棚中线，后座在外侧；空置肩带沿椅侧收紧。
with local((173,360,290),(1,0,0),(0,0,1)):
    box('SeatGusset',0,0,19,104,118,23,15,7)
    for s in (-1,1):
        box('Trim',s*27,0,21,26,67,4,7,1.2)
        box('Well',s*27,0,22,11,51,2,5,.7)
        for end in (-1,1):
            disk('Screw',s*35,end*42,20.5,3.4,3,10)


for s in (-1,1):
    # 前座织带从顶棚斜向座椅内侧，肩部软套包着织带。
    x = 173+s*27
    webbing([(x,343,290),(x,327,287),(x,-476,129),(x,-518,121),
             (x,-613,133),(x,-688,135)],(0,0,1))
    with local((x,-76,208),(0,s*.197,-s),(0,1,.197)):
        loft('SeatGusset',[[(a,y,-b) for a,b in rect(w,d,r,3)]
                           for y,w,d,r in [(-127,52,9,4),(-122,58,14,6),(-113,60,16,7),
                                           (110,60,16,7),(122,58,14,6),(126,52,9,4)]])
        for side in (-1,1):
            pipe('SeatWelt',[(side*23,y,z,1.25) for y,z in
                             [(-126,4.5),(-121,7),(-113,8),(110,8),(122,7),(126,4.5)]],6)
            for face in (-1,1):
                stitch([(side*18,-112,face*8.3),(side*18,109,face*8.3)],(-face,0,0))
    with local((x+s*3,-476,129),(0,s*.197,-s),(0,1,.197)):
        tongue(s)
    with local((x,-697,137),(0,0,-s),(0,1,0)):
        box('Trim',0,0,23,65,49,31,7,3)
        disk('Screw',0,0,-7,13,8,12)
    sx = 173+s*216
    webbing([(sx+s*168,-699,111),(sx+s*193,-661,98),
             (sx+s*201,-615,73),(sx+s*202,-556,36)],(0,0,1))
    with local((sx+s*202,-542,27),(0,s*.63,s),(0,1,-.63)):
        buckle()

    # 后排柱上的导向器、侧边腰带卷收壳及座椅中央的一对锁扣。
    with local((173+s*460,183,957),(0,0,s),(0,1,0)):
        box('SeatGusset',0,0,21,61,66,24,11,5)
        box('Trim',0,-7,31,56,34,14,7,3)
        with local((0,-24,25),(1,0,0),(0,0,1)):
            box('Well',0,0,.5,50,8,2,3,1)
        for side in (-1,1):
            disk('Screw',side*20,16,22,3.5,4,10)
    rx = 173+s*430
    webbing([(rx+s*5,164,957),(rx+s*5,154,956),(rx+s*4,121,945),(rx,-473,774),
             (rx,-514,762),(rx,-619,768),(rx,-695,778)],(0,0,1))
    with local((rx-s*3,-473,774),(0,-s*.29,s),(0,1,.29)):
        tongue(-s)
    with local((rx,-698,778),(0,0,s),(0,1,0)):
        box('Trim',0,0,45,68,46,54,7,3)
        disk('Metal',0,0,47,9,5,12)
    webbing([(173+s*u,y,z) for u,y,z in
             [(28,-647,880),(29,-604,856),(31,-596,836),(36,-594,812),
              (46,-591,778),(54,-586,749),(62,-577,719)]],(1,0,0))
    with local((173+s*30,-597,841),(1,0,s*.17),(s*.17,.07,-1)):
        box('SeatInsert',0,0,1,54,12,16,5,2.5)
    with local((173+s*68,-575,699),(1,0,s*.27),(s*.27,.1,-1)):
        buckle()
