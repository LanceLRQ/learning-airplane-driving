"""独立 C172S 展示模型。运行方式见 SOURCES.md。单位米，(向右，向尾，向上)。"""
from collections import defaultdict
from math import sin, cos, pi, copysign, sqrt, radians
from pathlib import Path
from runpy import run_path

import bmesh
import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'

# 色号为 sRGB，尾数依次为粗糙度、金属度。
paints = {
    'Ivory': ('f8f7f1', .26, .12), 'Navy': ('193051', .24, .28), 'Gold': ('c69038', .26, .54),
    'Rubber': ('252931', .74, 0), 'Gap': ('44484e', .58, 0), 'Alloy': ('a7abb3', .32, .75),
    'Chrome': ('ecedee', .16, .94), 'Red': ('ff332e', .16, .25), 'Green': ('10b685', .2, .21),
    'WhiteLight': ('f6f7ea', .13, .24), 'Glass': ('384859', .10, .08), 'Black': ('10141b', .54, .05),
    'Grey': ('676d76', .36, .2), 'Hide': ('a58a71', .62, 0), 'Piping': ('645649', .65, .04),
    'Screen': ('172b39', .21, .3), 'Seal': ('929189', .48, .27), 'Tyre': ('161a20', .82, 0),
}
for name, (hexcode, rough, metal) in paints.items():
    material = bpy.data.materials.new(name)
    bsdf = material.node_tree.nodes.get('Principled BSDF')
    rgb = [((v/255 + .055)/1.055)**2.4 for v in bytes.fromhex(hexcode)]
    material.diffuse_color = (*rgb, .56 if name == 'Glass' else 1)
    for key, value in [('Base Color', material.diffuse_color), ('Alpha', material.diffuse_color[3]),
                       ('Metallic', metal), ('Roughness', rough)]:
        bsdf.inputs[key].default_value = value
    if name in ('Ivory','Gold','Navy'):
        bsdf.inputs['Coat Weight'].default_value = .32
        bsdf.inputs['Coat Roughness'].default_value = .18
    if name == 'Glass':
        material.surface_render_method = 'BLENDED'
    if name in ('WhiteLight','Red','Green'):
        bsdf.inputs['Emission Color'].default_value = (*rgb, 1)
        bsdf.inputs['Emission Strength'].default_value = .35

# 同一零件的材料分槽，移动件有独立原点，细小的缝线与铆钉合并到所属零件。
parts = defaultdict(lambda: ([], [], [], []))


def emit(group, material, vertices, faces, smooth=True):
    points, polygons, surfaces, normals = parts[group]
    start = len(points)
    points.extend((x, -s, h) for x, s, h in vertices)
    for face in faces:
        polygons.append(tuple(start+i for i in face))
        surfaces.append(material)
        normals.append(smooth)


def steps(a, b, count):
    return [a+(b-a)*i/count for i in range(count+1)]


def loft(group, mat, rows, loop=True, caps=True, smooth=True, close=False):
    n = len(rows[0])
    faces = []
    for k in range(len(rows) if close else len(rows)-1):
        a, b = k*n, ((k+1)%len(rows))*n
        for i in range(n if loop else n-1):
            j = (i+1) % n
            faces.append((a+i, a+j, b+j, b+i))
    if caps and loop and not close:
        faces.extend([tuple(range(n-1,-1,-1)), tuple(range(n*(len(rows)-1),n*len(rows)))])
    emit(group, mat, [v for row in rows for v in row], faces, smooth)


def band(group, mat, rows):
    loft(group, mat, rows, loop=False, caps=False)


def signed(v, power):
    return copysign(abs(v)**power,v)


def oval(n=24, power=1):
    return [(signed(cos(i*2*pi/n), power), signed(sin(i*2*pi/n), power)) for i in range(n)]


def fairing(group, mat, sections, power=.78, count=32):
    # 每站依次给出纵向位置、中心横向位置、中心高、半宽和半高。
    loft(group, mat, [[(x+w*u,s,h+d*v) for u,v in oval(count,power)] for s,x,h,w,d in sections])


def pod(group, mat, center, dims, n=16, power=1):
    x,s,h = center
    a,b,c = dims
    fairing(group, mat, [(s+b*signed(sin(t),power),x,h,a*cos(t)**power,c*cos(t)**power)
                         for t in steps(-1.565,1.565, max(6,n//2))], power, n)


def pipe(group, mat, coords, r, n=10, closed=False):
    points = [Vector(p) for p in coords]
    rows = []
    for i,p in enumerate(points):
        d = (points[(i+1)%len(points) if closed else min(i+1,len(points)-1)]-
             points[i-1 if closed or i else 0]).normalized()
        if i == 0:
            u = d.orthogonal().normalized()
        v = d.cross(u).normalized()
        u = v.cross(d).normalized()
        rows.append([p+r*(a*u+b*v) for a,b in oval(n)])
    loft(group, mat, rows, close=closed)


def circle(group, mat, center, radius, tube, axis=0, n=36):
    coords = []
    for a,b in oval(n):
        point = list(center)
        point[(axis+1)%3] += a*radius
        point[(axis+2)%3] += b*radius
        coords.append(point)
    pipe(group,mat,coords,tube,8,True)


def rectangle(x1,y1,x2,y2,r,n=6):
    return [(x+r*cos(t),y+r*sin(t)) for i,(x,y) in enumerate((
        (x2-r,y2-r),(x1+r,y2-r),(x1+r,y1+r),(x2-r,y1+r)))
        for t in steps(i*pi/2,(i+1)*pi/2,n)]


def interp(table, s):
    # 保形三次插值。变化反向时切线取零，避免机鼻和尾锥的圆角过冲。
    i = max(0,next((j-1 for j,row in enumerate(table) if row[0]>=s),len(table)-2))
    a,b = table[i:i+2]
    t = (s-a[0])/(b[0]-a[0])
    def slope(k,j):
        def secant(n):
            return (table[n+1][j]-table[n][j])/(table[n+1][0]-table[n][0])
        if k==0 or k==len(table)-1:
            return secant(min(k,len(table)-2))
        left,right = secant(k-1),secant(k)
        return 2*left*right/(left+right) if left*right>0 else 0
    return tuple((1-t*t*(3-2*t))*a[j]+t*t*(3-2*t)*b[j]+
                 t*(1-t)*(b[0]-a[0])*((1-t)*slope(i,j)-t*slope(i+1,j))
                 for j in range(1,len(a)))


# 沿机身中心线布置截面，形状由三视图和照片估算。
# 纵向站位、半宽、底部、窗下缘、顶部。
stations = [
    (.38,.208,1.04,1.25,1.417),(.415,.305,.981,1.267,1.457),
    (.48,.389,.897,1.321,1.496),(.61,.443,.804,1.363,1.545),
    (.85,.472,.703,1.397,1.59),(1.15,.491,.644,1.420,1.627),
    (1.48,.522,.601,1.446,1.632),(1.57,.53,.592,1.430,1.649),
    (1.85,.548,.548,1.37,1.913),(2.08,.558,.523,1.345,2.11),
    (2.27,.563,.511,1.338,2.156),(2.87,.56,.502,1.322,2.119),
    (3.32,.54,.508,1.31,2.061),(3.62,.511,.52,1.298,1.992),
    (3.85,.486,.533,1.292,1.84),(4.20,.449,.55,1.283,1.567),
    (4.37,.431,.561,1.28,1.501),(5.2,.343,.607,1.175,1.407),
    (6.45,.204,.683,1.03,1.235),(7.18,.126,.728,.945,1.103),
    (7.63,.078,.763,.862,.948),(7.73,.057,.78,.851,.921),(7.765,.019,.809,.845,.882)
]


def upper(s,u):
    w,_,belt,top = interp(stations,s)
    angle = abs(u)*pi/2
    square = max(0,min(1,(s-1.4)*2,(4.6-s)*1.35))
    return (copysign(w*sin(angle)*(1+square*.065*cos(angle)**2),u),s,
            top-(top-belt)*(1-cos(angle))**(1+square*.72))


def lower(sign,s,h,offset=0):
    w,floor,belt,_ = interp(stations,s)
    ratio = max(0,min(1,(belt-h)/(belt-floor)))
    power = 2.25+1.4*max(0,min(1,(s-1.1)*1.3,(5.3-s)*.73))
    return (sign*(w*(1-ratio**power)**(1/power)+offset),s,h)


def side(sign,s,h,offset=0):
    w,_,belt,top = interp(stations,s)
    if h<=belt:
        return lower(sign,s,h,offset)
    square = max(0,min(1,(s-1.4)*2,(4.6-s)*1.35))
    c = 1-max(0,(top-h)/(top-belt))**(1/(1+square*.72))
    return (sign*(w*sqrt(max(0,1-c*c))*(1+square*.065*c*c)+offset),s,h)


def station_range(a,b):
    stops = [a]+[r[0] for r in stations if a<r[0]<b]+[b]
    return [s for start,end in zip(stops,stops[1:]) for s in steps(start,end,8)[:-1]]+[b]


def bottom(s):
    _,floor,belt,_ = interp(stations,s)
    ts = [sin(t) for t in steps(0,pi/2,24)]
    return [lower(1,s,belt-t*(belt-floor)) for t in ts]+[
        lower(-1,s,belt-t*(belt-floor)) for t in reversed(ts[:-1])]


for name,a,b in [('Engine',.38,1.48),('Body',1.48,7.765)]:
    band(name,'Ivory',[bottom(s) for s in station_range(a,b)])
    s = .38 if name=='Engine' else 7.765
    points = bottom(s) + [upper(s,u) for u in steps(-1,1,42)[1:-1]]
    emit(name,'Ivory',points,[tuple(range(len(points)))],False)

# 每片窗都在放样曲面上单独开口。窗框与玻璃共用边界曲线。
def top_section(a,b,opening=None):
    if not opening:
        band('Engine' if b<=1.48 else 'Body','Ivory',
             [[upper(s,u) for u in steps(-1,1,52)] for s in station_range(a,b)])
        return
    left,right,radius = opening
    size = .052 if left<0 else .061
    ss = steps(a,a+size,8)[:-1]+steps(a+size,b-size,36)[:-1]+steps(b-size,b,8)
    def arc(s):
        return radius*(1-sqrt(max(0,1-max(0,1-min(s-a,b-s)/size)**2)))
    for sign in ([1,-1] if left>0 else [1]):
        def point(s,u):
            return upper(s,sign*u)
        rows = [[point(s,u) for u in steps(left+arc(s),right-arc(s),32)] for s in ss]
        band('Windows','Glass',rows)
        band('Body','Ivory',[[point(s,u) for u in steps(0 if left>0 else -1,
             left+arc(s),20 if left>0 else 6)] for s in ss])
        band('Body','Ivory',[[point(s,u) for u in steps(right-arc(s),1,5)] for s in ss])
        seal = [row[0] for row in rows]+rows[-1][1:]+[row[-1] for row in reversed(rows[:-1])]+rows[0][-2:0:-1]
        pipe('Body','Rubber',seal,.011 if left<0 else .009,10,True)


top_section(.38,1.48)
top_section(1.48,1.548)
top_section(1.548,2.032,(-.925,.925,.087))
top_section(2.032,2.116)
top_section(2.116,3.005,(.617,.974,.040))
top_section(3.005,3.085)
top_section(3.085,3.746,(.622,.969,.043))
top_section(3.746,3.82)
top_section(3.82,4.193,(-.922,.922,.106))
top_section(4.193,7.765)

# 顶部中央翼身整流罩、通信天线、卫星定位天线与机腹刀片。
fairing('Body','Ivory',[(2.001,0,2.094,.426,.008),(2.026,0,2.096,.494,.053),
    (2.125,0,2.092,.504,.092),(2.38,0,2.091,.506,.108),(2.91,0,2.074,.505,.087),
    (3.32,0,2.041,.502,.066),(3.605,0,2.017,.467,.030)],.48,52)
for sign in [-1,1]:
    x = .252*sign
    pod('Body','Ivory',(x,3.036,2.147),(.054,.102,.025))
    pipe('Body','Chrome',[(x,3.017,2.15),(x+sign*.032,3.354,2.46)],.007)
    pod('Body','Alloy',(x+sign*.032,3.354,2.46),(.009,.01,.009),10)
for s,h in [(2.43,2.20),(3.415,2.088)]:
    pod('Body','Ivory',(0,s,h),(.081,.102,.023),24,.78)
for s,h in [(4.51,.58),(5.38,.635),(6.065,.664)]:
    pod('Body','Ivory',(0,s,h),(.032,.096,.023))
    pipe('Body','Alloy',[(0,s,h),(0,s+.051,h-.118)],.009)

# 侧面涂装沿机身包覆，前后收尖。门框和把手略凸出漆面。
stripe = [(.7,.978,.003),(1.2,1.087,.034),(1.96,1.127,.055),(2.94,1.067,.06),
          (3.67,1.025,.056),(4.25,1.043,.045),(5.53,1.197,.021),(6.08,1.174,.002)]
gold = [(.84,.895,.002),(1.4,.99,.021),(2.06,1.043,.034),(2.88,.982,.051),
        (3.66,.939,.052),(4.46,.995,.032),(5.28,1.119,.002)]
for sign in [-1,1]:
    for mat,profile in [('Navy',stripe),('Gold',gold)]:
        rows = []
        for s in steps(profile[0][0],profile[-1][0],148):
            h,width = interp(profile,s)
            rows.append([side(sign,s,h+d,.0017) for d in [-width/2,0,width/2]])
        band('Body',mat,rows)

    def seam(coords,r=.0028,mat='Seal',closed=True):
        path = []
        for i in range(len(coords) if closed else len(coords)-1):
            a,b=coords[i],coords[(i+1)%len(coords)]
            steps_n = 1+int(Vector((b[0]-a[0],b[1]-a[1])).length/.035)
            path.extend(side(sign,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.002)
                        for t in steps(0,1,steps_n)[:-1])
        if not closed:
            path.append(side(sign,*coords[-1],.002))
        pipe('Body',mat,path,r,6,closed)

    seam([(s+.061*(h-1.3),h) for s,h in rectangle(2.057,.692,3.049,1.93,.084)])
    if sign<0:
        seam([(3.942,1.227),(4.36,1.199),(4.36,.72),(3.925,.72),(3.925,1.193)])
    seam([(3.81,.667),(3.81,1.501)],.0017,closed=False)
    for h in [.805,1.218]:
        x,s,z = side(sign,2.057+.061*(h-1.3),h,.009)
        pipe('Body','Alloy',[(x,s,z-.036),(x,s,z+.036)],.009)
        pod('Body','Ivory',(x,s-.016,z),(.01,.023,.037),12,.47)
    for s,h in ([(2.926,1.21),(4.024,1.11)] if sign<0 else [(2.926,1.21)]):
        x,_,_ = side(sign,s,h,.01)
        pipe('Body','Chrome',[(x,s,h),(x+.034*sign,s,h)],.019)
        pod('Body','Chrome',(x+.036*sign,s-.052,h),(.012,.071,.013),20,.62)
        pod('Body','Gap',(x+.05*sign,s+.005,h),(.003,.006,.006),12)
    for s,h in [(2.1,.769),(2.14,1.28),(2.874,1.281),(3.176,1.236),(3.716,1.227)]:
        pod('Body','Alloy',side(sign,s,h,.001),(.002,.004,.004),10)
    # 蒙皮铆钉随窗下缘和尾锥收分。分片接缝沿截面走向。
    for a,b in [(2.14,2.995),(3.102,3.73),(4.45,6.18)]:
        for s in steps(a,b,round((b-a)/.053)):
            _,_,belt,_=interp(stations,s)
            pod('Body','Seal',side(sign,s,belt-.025,.0007),(.0016,.0028,.0028),8)
    for s in [4.865,5.592,6.812]:
        _,floor,belt,top=interp(stations,s)
        seam([(s,floor+.03),(s,top-.018)],.0012,closed=False)
        for h in steps(floor+.08,top-.08,8):
            pod('Body','Seal',side(sign,s+.016,h,.0008),(.0015,.0028,.0028),8)
    # 可开启侧窗的上铰链与内侧锁扣。
    for s in [2.316,2.806]:
        pipe('Body','Ivory',[upper(t,sign*.618) for t in steps(s-.064,s+.064,5)],.012,10)
        pipe('Body','Alloy',[upper(t,sign*.618) for t in steps(s-.029,s+.029,4)],.0125,10)
    pod('Seats','Rubber',(sign*.515,2.596,1.359),(.028,.038,.024),14,.58)
    pipe('Seats','Chrome',[(sign*.492,2.596,1.359),(sign*.488,2.518,1.354)],.007,8)
    # 登机踏板、脚蹬和翼撑底座。
    pod('Body','Ivory',(sign*.481,1.962,.676),(.075,.134,.045),24)
    pipe('Body','Alloy',[(sign*.412,2.356,.604),(sign*.618,2.356,.497)],.016)
    pod('Body','Ivory',(sign*.621,2.366,.496),(.063,.126,.013),18,.5)
    pod('Body','Rubber',(sign*.622,2.368,.509),(.052,.109,.003),16,.38)
    # 教学机虚构侧号。折线字沿各站位法向贴合曲面。
    letters = {
        'L': [[(0,1),(0,0),(.56,0)]],
        'S': [[(.56,.94),(.45,1),(.1,1),(0,.9),(0,.62),(.1,.53),(.48,.47),(.58,.37),
               (.58,.1),(.48,0),(.09,0),(0,.08)]],
        '1': [[(.095,.8),(.31,1),(.31,0)],[(.066,0),(.54,0)]],
        '7': [[(0,1),(.598,1),(.187,0)]],
        '2': [[(0,.86),(.11,1),(.48,1),(.58,.9),(.58,.64),(0,.05),(0,0),(.58,0)]],
    }
    for i,char in enumerate('LS172'):
        for stroke in letters[char]:
            seam([(5.69-sign*(i*.204+.222*x-.474+.03*y),.813+.216*y) for x,y in stroke],
                 .012,'Navy',False)

# 四个座位、头枕、椅背缝边、侧板、仪表遮光罩与挡风玻璃内的机械件。
pod('Seats','Rubber',(0,2.834,.679),(.425,1.151,.084),24,.48)
for sign in [-1,1]:
    x=sign*.226
    for s,h in [(2.496,1.024),(3.345,.996)]:
        pod('Seats','Hide',(x,s,h),(.213,.255,.083),20,.57)
        pod('Seats','Piping',(x,s+.216,h+.272),(.205,.088,.327),24,.52)
        pod('Seats','Hide',(x,s+.158,h+.296),(.192,.062,.274),24,.55)
        pipe('Seats','Hide',[(x+dx,s+.118,h+dh) for dx,dh in rectangle(-.177,.045,.177,.538,.053)],.009,8,True)
        for dx in [-.081,.081]:
            pipe('Seats','Chrome',[(x+dx,s+.215,h+.525),(x+dx,s+.214,h+.71)],.011)
        pod('Seats','Hide',(x,s+.216,h+.716),(.149,.067,.099),20,.55)
        for dx in [-.108,.108]:
            pipe('Seats','Piping',[(x+dx,s+.097,h+.092),(x+dx,s+.095,h+.487)],.005)
        belt=[(x+sign*.177,s+.112,h+.52),(x+sign*.08,s+.085,h+.405),
              (x-sign*.088,s+.08,h+.178),(x-sign*.15,s+.073,h+.04)]
        band('Seats','Piping',[[(u-.022,v,z+.014),(u+.022,v,z-.014)] for u,v,z in belt])
        pod('Seats','Alloy',belt[2],(.027,.006,.023),12,.52)
    pod('Seats','Piping',(sign*.473,2.60,1.184),(.043,.37,.052),18,.5)
    # 驾驶盘和 G1000 显示器仅作为从外部观察的远景。
    x=.185*sign
    pod('Seats','Screen',(x,1.995,1.395),(.132,.019,.092),20,.32)
    for dx in [-.146,.146]:
        for h in [1.332,1.464]:
            pipe('Seats','Alloy',[(x+dx,1.987,h),(x+dx,2.021,h)],.013,12)
    for dx in steps(-.113,.113,11):
        pod('Seats','Grey',(x+dx,2.004,1.283),(.007,.008,.005),8,.44)
    pipe('Seats','Alloy',[(x,1.97,1.238),(x,2.237,1.238)],.019)
    pipe('Seats','Black',[(x-.134,2.24,1.31),(x-.115,2.24,1.19),(x,2.24,1.229),
                          (x+.115,2.24,1.19),(x+.134,2.24,1.31)],.016,12)
    pod('Seats','Rubber',(x,2.241,1.228),(.044,.036,.043),16,.49)
    pod('Seats','Red',(x-.127,2.24,1.314),(.008,.01,.008),10)
for x,mat in [(-.039,'Black'),(.039,'Red')]:
    pipe('Seats','Chrome',[(x,1.955,1.121),(x,2.12,1.121)],.008)
    pipe('Seats',mat,[(x,2.111,1.121),(x,2.157,1.121)],.019,18)
pod('Seats','Rubber',(0,1.881,1.296),(.494,.107,.217),24,.45)
pod('Seats','Black',(0,1.796,1.549),(.471,.269,.049),28,.52)
pod('Seats','Black',(0,1.943,1.788),(.046,.064,.043),14,.53)
pipe('Seats','Black',[(0,1.964,1.79),(0,1.998,1.985)],.011)


# 整流罩的进气口沿头部曲面包覆，内侧为深色格栅。
def nose(x,h,offset=0):
    lo,hi=.38,1.34
    for _ in range(15):
        s = (lo+hi)/2
        if side(1,s,h)[0] < abs(x):
            lo = s
        else:
            hi = s
    return (x,lo-offset,h)


def intake(x,h,w,d,r):
    shape = rectangle(-w,-d,w,d,r,9)
    lip = [[nose(x+u*k,h+v*k,t) for u,v in shape] for k,t in
           [(1.16,.0005),(1.09,.010),(1.02,.011),(.984,.005),(.964,.002)]]
    loft('Engine','Ivory',lip,caps=False)
    # 沿曲面填充暗部，避免进气口外沿在斜视角浮起。
    loft('Engine','Black',[[nose(x+u*k,h+v*k,.003) for u,v in shape]
         for k in steps(.97,.01,14)],caps=False)
    for y in steps(h-d*.62,h+d*.62,5):
        pipe('Engine','Gap',[nose(j,y,.0042) for j in steps(x-w*.884,x+w*.884,13)],.0018,6)


for sign in [-1,1]:
    intake(.265*sign,1.276,.087,.073,.041)
    # 整流罩分片与四分之一转快拆件。
    pipe('Engine','Seal',[lower(sign,s,.988+s*.174,.001) for s in steps(.481,1.48,54)],.0021,7)
    for s in [.516,.62,.845,1.046,1.221,1.411]:
        x,_,h = lower(sign,s,.988+s*.174,.002)
        pod('Engine','Alloy',(x,s,h),(.003,.006,.006),12)
    # 排气短管。
    if sign<0:
        exit_pts=[(-.216,1.048,.756),(-.232,1.07,.631),(-.265,1.122,.544)]
        pipe('Engine','Alloy',exit_pts,.039,22)
        pipe('Engine','Black',[exit_pts[-1],(-.266,1.124,.541)],.032,22)
intake(0,1.021,.105,.039,.021)
for s in [1.48,4.401,6.318]:
    ring = bottom(s) + [upper(s,u) for u in steps(-1,1,40)[1:-1]]
    pipe('Engine' if s==1.48 else 'Body','Seal',ring,.002,6,True)
    for x,y,z in ring[::4]:
        pod('Engine' if s==1.48 else 'Body','Alloy',(x,y,z),(.004,.003,.004),10)
pipe('Engine','Seal',[upper(s,u) for s,u in rectangle(1.178,.208,1.408,.424,.04)],.0028,7,True)
pod('Engine','Alloy',upper(1.326,.404),(.011,.023,.011),12)

# 两叶定距桨。弦长、桨叶厚度和扭角随站位变化，桨距不参与性能计算。
hub = 1.251
fairing('Propeller','Chrome',[(s,0,hub,r,r) for s,r in [(0,.003),(.023,.036),(.061,.071),
       (.113,.104),(.169,.127),(.226,.143),(.305,.152),(.37,.151),(.38,.149)]],1,64)
for s in [.26,.368]:
    circle('Propeller','Alloy',(0,s,hub),.151,.0027,1,56)
for x,y in oval(10):
    pod('Propeller','Alloy',(x*.151,.352,hub+y*.151),(.005,.005,.005),10)
pitch_profile=[(.105,.036,.04,36),(.218,.045,.031,32),(.35,.064,.017,24),(.50,.076,.014,19),
               (.69,.072,.011,15),(.84,.057,.008,12),(.923,.038,.006,10),(.953,.022,.004,10),(.965,.003,.001,10)]
for sign in [-1,1]:
    for a,b,mat in [(.105,.844,'Rubber'),(.844,.866,'Ivory'),(.866,.889,'Rubber'),
                    (.889,.927,'Ivory'),(.927,.965,'Gold')]:
        polished=[]
        blade=[]
        for r in steps(a,b,round(40*(b-a))+3):
            w,d,tilt = interp(pitch_profile,r)
            angle=radians(tilt)
            phi=radians(16)
            contour=[]
            for u,v in oval(28):
                chord=u*w*cos(angle)-d*v*sin(angle)+.021*(r-.35)
                contour.append((sign*(r*sin(phi)+chord*cos(phi)),.291+u*w*sin(angle)+d*v*cos(angle),
                                hub+sign*(r*cos(phi)-chord*sin(phi))))
            blade.append(contour)
            polished.append(contour[0])
        loft('Propeller',mat,blade,caps=False)
        pipe('Propeller','Alloy',polished,.0016,6)
        if b==.965:
            emit('Propeller',mat,blade[-1],[tuple(range(28))])

# 固定前三点，轮胎、轮辋和整流罩分开成形。轮距和支柱外形按图估算。
for sign in [0,-1,1]:
    main = sign!=0
    group = {0:'GearFront',-1:'GearL',1:'GearR'}[sign]
    x=1.255*sign
    s=2.821 if main else 1.17
    r=.209 if main else .177
    w=.082 if main else .069
    axle=(x,s,r)
    # 轮胎环向沟槽和轮毂螺栓。
    tread=[(-1,.49),(-1.02,.71),(-.94,.85),(-.76,.934),(-.54,.985),(-.376,1),
           (-.34,.97),(-.306,1),(-.032,1),(0,.97),(.032,1),(.306,1),(.34,.97),(.376,1),
           (.54,.985),(.76,.934),(.94,.85),(1.02,.71),(1,.49)]
    loft(group,'Tyre',[[(x+tx*w,s+r*ty*u,r+r*ty*v) for u,v in oval(64)] for tx,ty in tread],close=True)
    pipe(group,'Alloy',[(x-w,s,r),(x+w,s,r)],r*.497,48)
    for d in [-1,1]:
        circle(group,'Chrome',(x+d*w,s,r),r*.438,.006)
        pipe(group,'Grey',[(x+d*w,s,r),(x+d*(w+.015),s,r)],r*.16,24)
        for u,v in oval(6):
            pod(group,'Chrome',(x+d*w,s+.061*u,r+.061*v),(.009,.008,.008),10)
    # 泪滴形轮罩的下侧留出轮胎，接缝沿壳体走向。
    length=.451 if main else .386
    width=.157 if main else .134
    pant=[(-.914,.082,.101,.130),(-.884,.090,.364,.306),(-.79,.109,.654,.528),
          (-.604,.118,.879,.756),(-.391,.129,.967,.914),(-.06,.13,1,1),
          (.234,.121,.966,.925),(.54,.101,.842,.793),(.829,.083,.72,.613),
          (1.016,.067,.611,.481),(1.073,.066,.493,.39),(1.09,.072,.132,.13)]
    fairing(group,'Ivory',[(s+t*length,x,r+h*length*1.13,a*width,b*r*.815) for t,h,a,b in pant],.79,36)
    for d in [-1,1]:
        path=[(x+d*a*width,s+t*length,r+h*length*1.13) for t,h,a,b in pant]
        pipe(group,'Seal',path,.0021,6)
        for pos in path[3:-2:2]:
            pod(group,'Alloy',pos,(.003,.005,.005),10)
    if main:
        # 弹簧主起落架腿带流线外壳，顶部有翼身过渡整流片。
        sections=[]
        for k,rad in [(0,.073),(.092,.059),(.182,.033),(.77,.028),(.907,.033),(1,.057)]:
            sections.append([(sign*(.378+.816*k+rad*.445*u),2.738+.083*k+.092*v,
                              .632-.327*k+rad*u) for u,v in oval(24)])
        loft(group,'Ivory',sections)
        pipe(group,'Grey',[(sign*.493,2.82,.576),(sign*1.112,2.899,.329)],.006)
        pod(group,'Ivory',(sign*.462,2.752,.6),(.125,.156,.082),20)
    else:
        for a,b,rad,mat in [(.352,.522,.038,'Ivory'),(.508,.61,.022,'Chrome'),(.581,.736,.047,'Ivory')]:
            pipe(group,mat,[(0,1.173+.17*(a-.45),a),(0,1.173+.17*(b-.45),b)],rad,24)
        for d in [-1,1]:
            pipe(group,'Alloy',[(d*.092,1.148,.288),(d*.092,1.151,.432),(d*.028,1.166,.474)],.02,12)
            pipe(group,'Grey',[(d*.026,1.179,.445),(d*.031,1.281,.509),(d*.029,1.195,.59)],.011,10)
        pipe(group,'Alloy',[(0,1.173,.497),(0,1.173,.516)],.045,24)
circle('Body','Alloy',(0,7.386,.731),.041,.007,0,32)


shell_parts=set(parts)
wings = run_path(str(HERE/'wings.py'))
wings['build'](emit)
hinges = {**wings['HINGES'], 'Propeller': ((0,.291,hub),(0,1.291,hub))}
objects = []
for name,(vertices,faces,mats,smooth) in parts.items():
    origin=Vector((0,0,0))
    if name in hinges:
        a,b=hinges[name]
        x,s,h=(Vector(a)+Vector(b))*.5 if name!='Propeller' else a
        origin=Vector((x,-s,h))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([Vector(v)-origin for v in vertices],[],faces)
    slots=list(dict.fromkeys(mats))
    for material in slots:
        mesh.materials.append(bpy.data.materials[material])
    for face,mat,shade in zip(mesh.polygons,mats,smooth):
        face.material_index=slots.index(mat)
        face.use_smooth=shade
    bm=bmesh.new()
    bm.from_mesh(mesh)
    if name in shell_parts:
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000002)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.normal_update()
    for edge in bm.edges:
        if edge.is_manifold:
            edge.smooth = edge.calc_face_angle()<radians(47)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    objects.append(obj)
    obj.location=origin
    if name in hinges:
        # extras 供 GLB 使用。方向向量转换为 glTF 的 Y 朝上的坐标。
        x,s,h=(Vector(b)-Vector(a)).normalized()
        obj['axis']=[x,h,s]

# 右升降舵后缘的配平片随舵面运动，再绕自己的斜轴偏转。
tab = bpy.data.objects['TrimTab']
tab.parent = bpy.data.objects['ElevatorR']
tab.location -= tab.parent.location

# 沿翼根后缘抽样，顶盖上表面应接入机翼下表面。
for sign,wing in [(-1,'WingL'),(1,'WingR')]:
    for s in steps(3.55,3.5998,50):
        x=sign*.4205
        hit,top,_,_=bpy.data.objects['Body'].ray_cast((x,-s,2.25),(0,0,-1))
        under,bottom_edge,_,_=bpy.data.objects[wing].ray_cast((x,-s,1.87),(0,0,1))
        assert hit and under and top.z>=bottom_edge.z, (wing,s,'翼根整流罩存在间隙')

# Blender 使用独立的摄影棚预览，仅导出飞机。
env=bpy.data.worlds.new('Studio')
scene.world=env
env.node_tree.nodes.get('Background').inputs['Color'].default_value=(.27,.31,.39,1)
for name,pos,size,power,color in [
        ('Key',(-3.6,1.4,7.4),5.2,900,(1,.91,.81)),
        ('Fill',(3,-2,5),4.2,520,(.7,.84,1)),
        ('Edge',(-1,-10,4),3.6,980,(1,.94,.79))]:
    light=bpy.data.lights.new(name,'AREA')
    light.energy=power
    light.color=color
    light.shape='RECTANGLE'
    light.size=size
    light.size_y=2
    obj=bpy.data.objects.new(name,light)
    scene.collection.objects.link(obj)
    obj.location=pos
    obj.rotation_euler=(Vector((0,-3,1))-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=180,location=(0,-4,-.001))
ground=bpy.context.object
ground.name='Studio floor'
ground.data.materials.append(bpy.data.materials['Grey'])
bpy.ops.object.camera_add(location=(-13.8,7.5,3.48))
scene.camera=cam=bpy.context.object
cam.data.lens=51
cam.rotation_euler=(Vector((0,-3.42,1.30))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.cycles.use_denoising=True
scene.render.resolution_x=1800
scene.render.resolution_y=1080
scene.render.resolution_percentage=100
scene.render.filepath='//render/'
bpy.ops.object.select_all(action='DESELECT')
for screen in bpy.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type=='FILE_BROWSER' and space.params:
                # 清空整个定长缓冲区，避免残留本机目录。
                space.params.directory=b'/'*(space.params.bl_rna.properties['directory'].length_max-1)
                space.params.directory=b'//'
            if space.type=='VIEW_3D':
                space.region_3d.view_location=(0,-3.6,1.3)
                space.region_3d.view_distance=13
                space.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
                space.region_3d.view_perspective='CAMERA'
                space.overlay.show_overlays=False
                space.shading.type='MATERIAL'

bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'skyhawk.blend'),compress=True)
for obj in objects:
    obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(HERE.parents[1]/'public/c172/skyhawk.glb'),
    use_selection=True,export_format='GLB',export_yup=True,export_apply=True,
    export_cameras=False,export_lights=False,export_animations=False,export_extras=True,
    export_copyright='learning-airplane-driving | GPL-3.0-only')
print('整机对象',len(objects),'活动件',len(hinges))
