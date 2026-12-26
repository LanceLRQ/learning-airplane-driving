"""172S NAV III 翼面。图 1-1 估算外形，图 7-1、7-3 对照活动件，单位米。"""
from math import cos, dist, hypot, pi, sin


# 每站依次给出前缘、舵面圆鼻轴心、后缘、轴心高度和圆鼻半径。
def _wing(x):
    t = max(0, x-2.55)/2.72
    return 2+.13*t, 3.315-.35*t, 3.60-.35*t, 2.04+.026*(x-.42), .04-.011*t


def _tail(x):
    return 6.32+.16*x, 7.035, 7.59-.12*x, .98, .029


def _trim(x):
    _,pivot,end,h,_ = _tail(x)
    return x,pivot+(end-pivot)*.737,h


def _pivot(part, x):
    _,s,_,h,_ = _tail(abs(x)) if part=='Elevator' else _wing(abs(x))
    # 单缝襟翼用下置支点近似滑轨放下时的后移。
    return (x,s+.022,h-.068) if part=='Flap' else (x,s,h)


def _rudder(h):
    return 0, 7.16+.505*(h-.95), h


HINGES = {
    part+side: (_pivot(part,a), _pivot(part,b))
    for part,start,end in [('Flap',.55,2.539),('Aileron',2.553,5.254),('Elevator',.18,1.517)]
    for side,a,b in [('L',-end,-start),('R',start,end)]
}
HINGES['TrimTab'] = (_trim(.34), _trim(1.12))
HINGES['Rudder'] = (_rudder(1.112), _rudder(2.536))


# 机翼纵剖面按前缘到转轴的比例取样。尾翼沿用厚度分布，去掉中线弯度。
def _fixed(front, pivot, r, thickness, camber=0, end=None):
    profile = [(0,.045,0),(.002,.046,.012),(.008,.048,.025),(.019,.050,.039),
               (.036,.052,.052),(.064,.053,.065),(.105,.053,.077),(.165,.052,.087),
               (.23,.049,.094),(.31,.046,.098),(.4,.043,.099),(.51,.039,.095),
               (.62,.034,.085),(.73,.027,.074),(.83,.017,.062),(.92,.008,.051)]
    # 以翼型自身厚度为主，靠近铰链时渐变至圆鼻厚度。
    skin = [(front+(pivot-front)*u,c*camber,t*(thickness+(r/.04-thickness)*u**8))
            for u,c,t in profile]
    if end is None:
        lip = [(pivot-1.115*r*cos(i*.315),1.115*r*sin(i*.315)) for i in range(4,-5,-1)]
    else:
        lip = [(pivot+(end-pivot)*u, r*t) for u,t in
               [(0,1),(.46,.46),(.91,.09),(.997,.044),(1,0),
                (.997,-.044),(.91,-.09),(.46,-.46),(0,-1)]]
    return ([(s,c+t) for s,c,t in skin] + lip +
            [(s,c-t) for s,c,t in skin[:0:-1]])


def _moving(pivot, end, r, ridge=0, slope=0, stop=1):
    # V 形压筋和上下蒙皮共用顶点，压筋在前后端收平。
    nose = [(pivot-r*cos(i*pi/10),r*sin(i*pi/10)) for i in range(5,-6,-1)]
    skin = [(pivot+(end-pivot)*u,slope*u,r*(1-.94*u)+ridge*k)
            for u,k in [(.07,.1),(.18,1),(.85*stop,.74),(stop,0)]]
    return nose + [(s,c-t) for s,c,t in skin] + [(s,c+t) for s,c,t in reversed(skin)]


def _ribs(a, b, n):
    stations = [(a,0)]
    for j in range(n):
        x = a+(j+.5)*(b-a)/n
        stations.extend([(x-.013,0),(x,.006),(x+.013,0)])
    return stations+[(b,0)]


def build(emit):
    def loft(group, material, rows, smooth=True):
        # 每圈由同一点起排。扭转的跨站四边形先沿对角线拆开，两端封口。
        n = len(rows[0])
        vertices = [v for row in rows for v in row]
        faces = []
        for base in range(0,len(vertices)-n,n):
            for j in range(n):
                a,b = base+j,base+(j+1)%n
                faces.extend([(a,b,b+n),(a,b+n,a+n)])
        for row,base in [(rows[0],0),(rows[-1],n*(len(rows)-1))]:
            center = len(vertices)
            vertices.append(tuple(sum(d)/n for d in zip(*row)))
            for j in range(n):
                a,b = base+j,base+(j+1)%n
                faces.append((center,a,b) if base else (center,b,a))
        emit(group,material,vertices,faces,smooth)

    def oval(group, material, center, radii, n=16):
        x,s,h = center
        a,b,c = radii
        loft(group,material,[[(x+a*cos(t)*cos(j*2*pi/n),s+b*cos(t)*sin(j*2*pi/n),h+c*sin(t))
                              for j in range(n)] for t in (-1.41,-1.05,-.58,0,.58,1.05,1.41)])

    def tube(group, material, start, end, r, n=10):
        length = dist(start,end)
        dx,dy,dz = [(b-a)/length for a,b in zip(start,end)]
        k = hypot(dx,dy)
        u,v = (dy/k,-dx/k) if k else (1,0)
        ring = [(r*cos(j*2*pi/n),r*sin(j*2*pi/n)) for j in range(n)]
        loft(group,material,[[(x+u*a-dz*v*b,s+v*a+dz*u*b,h-k*b) for a,b in ring]
                             for x,s,h in (start,end)])

    for side,d in [('L',-1),('R',1)]:
        wing,strut = 'Wing'+side,'Strut'+side

        def main(x, full=False, sweep=0, drop=0, scale=1):
            front,pivot,end,h,r = _wing(x)
            shape = _fixed(front+sweep,pivot,r*scale,r*scale/.04,r*scale/.04,end-sweep*.34 if full else None)
            return [(d*x,s,h+z-drop) for s,z in shape]

        rows = [main(.42,True),main(.534,True),main(.539),main(2.55)]
        if d<0:
            # 在左翼前缘挖出灯舱，透明罩沿原来的翼型包住灯碗。
            lens = []
            for x in (2.585,2.94):
                section = main(x)
                lens.append([(a,s-.0006,h) for a,s,h in section[-6:]+section[:7]])
            loft(wing,'Glass',lens)
            rows.append(main(2.584))
            for x in (2.588,2.937):
                rows.append([(a,max(s,_wing(x)[0]+.113),h) for a,s,h in main(x)])
            rows.append(main(2.941))
        loft(wing,'Ivory',rows+[main(5.269),main(5.275,True),main(5.31,True,.001,.001,.99)])
        # 翼尖整流罩向外下弯，最外侧为航灯/频闪灯安装座。
        for material,a,b in [('Navy',5.31,5.346),('Ivory',5.346,5.366),('Gold',5.366,5.382)]:
            loft(wing,material,[main(x,True,.001,.001,.99) for x in (a,b)])
        loft(wing,'Ivory',[main(5.382,True,.001,.001,.99),main(5.414,True,.015,.005,.91),
                            main(5.443,True,.047,.017,.67),main(5.456,True,.086,.035,.44),
                            main(5.46,True,.132,.047,.22)])
        oval(wing,'Alloy',(d*5.443,2.343,2.169),(.038,.135,.034))
        oval(wing,'Red' if d<0 else 'Green',(d*5.465,2.295,2.17),(.035,.069,.031))
        oval(wing,'WhiteLight',(d*5.464,2.412,2.166),(.033,.044,.028))

        for part,n in [('Aileron',34),('Flap',25)]:
            name = part+side
            a,b = HINGES[part+'R']
            rows = []
            for x,ridge in _ribs(a[0],b[0],n):
                _,pivot,end,h,r = _wing(x)
                rows.append([(d*x,s,h+z) for s,z in _moving(pivot,end,r,ridge,-.38*r)])
            loft(name,'Ivory',rows)
            for x in ((.735,2.335) if part=='Flap' else (2.73,3.92,5.075)):
                _,s,h = _pivot(part,x)
                tube(name,'Alloy',(d*(x-.03),s,h),(d*(x+.03),s,h),.012)
                if part=='Flap':
                    tube(name,'Ivory',(d*x,s,h),(d*x,s+.066,h+.048),.016)
                    for dx in (-.028,.028):
                        tube(wing,'Grey',(d*(x+dx),s,h),(d*(x+dx),s-.143,h+.049),.009)

        # 翼撑采用水滴截面，装配处扩展为整流罩。
        def brace(t, w, r):
            x,s,h = .5+2.02*t,1.96+.42*t,.66+1.41*t
            return [(d*(x-.572*z*r),s+w*u,h+.82*z*r) for u,z in
                    [(-1,0),(-.96,.4),(-.8,.79),(-.58,.97),(-.35,1),(.1,.81),(.7,.32),
                     (1,.065),(1,-.065),(.7,-.32),(.1,-.81),(-.35,-1),(-.58,-.97),(-.8,-.79),(-.96,-.4)]]

        loft(strut,'Ivory',[brace(t,.075,.024) for t in (0,1)])
        for t,k in [(0,1),(1,-1)]:
            loft(strut,'Ivory',[brace(t+k*u,w,r) for u,w,r in
                                [(-.024,.138,.072),(.003,.135,.063),(.018,.108,.044),(.043,.079,.027)]])
            loft(strut,'Alloy',[brace(t+k*u,.079,.027) for u in (.043,.046)])

        # 油箱盖与检修盖，门上方照明，外翼蒙皮接缝。
        for x,s,top,slope,fuel in [(.88,2.434,2.196,-.017,True),
                                    (1.17,2.744,2.186,-.104,False),(1.47,2.54,2.209,-.047,False)]:
            # 盖板沿上反角及当地翼型切线倾斜。
            def hatch(height, radius):
                row = []
                for j in range(24):
                    a,b = cos(j*pi/12),sin(j*pi/12)
                    if not fuel:
                        k = (a**4+b**4)**-.25
                        a,b = a*k,b*k
                    row.append((d*(x+radius*a),s+radius*b,top+height+radius*(.026*a+slope*b)))
                return row

            loft(wing,'Gap',[hatch(-.009,.079),hatch(.002,.079)])
            loft(wing,'Alloy' if fuel else 'Ivory',[hatch(.001,.075),hatch(.004,.074)])
            if fuel:
                tube(wing,'Chrome',(d*(x-.047),s,top+.008),(d*(x+.047),s,top+.01),.009)
            else:
                for a in (-.051,.051):
                    for b in (-.051,.051):
                        h = top+.026*a+slope*b
                        tube(wing,'Alloy',(d*(x+a),s+b,h),(d*(x+a),s+b,h+.005),.005,8)
        for s in (2.42,3.05):
            oval(wing,'Alloy',(d*.754,s,1.994),(.048,.049,.014),12)
            oval(wing,'WhiteLight',(d*.754,s,1.986),(.037,.037,.012),12)
        for x in (.61,1.82,2.55,3.64,4.54,5.267):
            loft(wing,'Grey',[main(x+dx,scale=1.012) for dx in (-.0015,.0015)])
        for z in (-1,1):
            seam = []
            for x in (.54,2.55,5.268):
                _,pivot,_,h,r = _wing(x)
                seam.append((d*x,pivot-.56*r,h+z*1.105*r))
            for a,b in zip(seam,seam[1:]):
                tube(wing,'Gap',a,b,.003,8)
            tube('Stabilizer','Gap',(d*.18,7.019,.98+z*.031),(d*1.507,7.019,.98+z*.031),.003,8)

        # 平尾和升降舵。外侧配重伸到铰链前方，固定翼尖留出缺口。
        def stabilizer(x, limit=None, sweep=0, scale=1):
            front,pivot,_,h,r = _tail(x)
            shape = _fixed(front+sweep,limit or pivot,r*scale,.53*scale)
            return [(d*x,s,h+z) for s,z in shape]

        loft('Stabilizer','Ivory',[stabilizer(.07),stabilizer(1.508),stabilizer(1.514,6.825),
                                    stabilizer(1.63,6.825),stabilizer(1.69,6.825,.012,.91),
                                    stabilizer(1.72,6.825,.038,.58),stabilizer(1.7275,6.825,.07,.23)])
        elevator = 'Elevator'+side
        rows,tab = [],[]
        for x,ridge in (_ribs(.18,.336,2)+_ribs(.34,1.12,10)+_ribs(1.124,1.517,5)):
            _,pivot,end,h,r = _tail(x)
            cut = d>0 and .34<=x<=1.12
            rows.append([(d*x,s,h+z) for s,z in _moving(pivot,end,r,ridge,stop=.70 if cut else 1)])
            if cut:
                _,axis,_ = _trim(x)
                tab.append([(x,s,h+z) for s,z in _moving(axis,end,.009,ridge*.65)])
        rows.extend([[(d*x,s,.98+z) for s,z in _moving(6.85+offset,7.59-.12*x-offset,.026*k)]
                     for x,offset,k in [(1.52,0,1),(1.68,0,1),(1.71,.012,.8),(1.723,.044,.34)]])
        loft(elevator,'Ivory',rows)
        if tab:
            loft('TrimTab','Ivory',tab)
            tube(elevator,'Alloy',(.49,7.292,.962),(.49,7.428,.95),.008)
            tube('TrimTab','Ivory',(.49,7.428,.95),(.49,7.428,.979),.011)
        for x in (.284,1.405):
            tube(elevator,'Alloy',(d*(x-.027),7.035,.98),(d*(x+.027),7.035,.98),.012)

    # 左翼前缘双灯和翼下空速管。两只反光碗各有独立的外圈和灯芯。
    loft('WingL','Gap',[[(x,_wing(-x)[0]+s,_wing(-x)[3]+h) for s,h in
          [(.119,-.014),(.119,.116),(.092,.116),(.087,.106),(.087,-.004),(.092,-.014)]]
          for x in (-2.938,-2.587)])
    for x in (-2.676,-2.846):
        s,_,_,h,_ = _wing(-x)
        h += .051
        tube('WingL','Chrome',(x,s+.098,h),(x,s+.062,h),.052,24)
        tube('WingL','Black',(x,s+.072,h),(x,s+.06,h),.046,24)
        oval('WingL','WhiteLight',(x,s+.06,h),(.042,.006,.042))
    oval('WingL','Grey',(-1.98,2.218,2.035),(.042,.076,.02))
    tube('WingL','Alloy',(-1.98,2.22,2.04),(-1.98,2.144,1.865),.016)
    tube('WingL','Chrome',(-1.98,2.152,1.87),(-1.98,1.996,1.869),.012)
    tube('WingL','Black',(-1.98,2.0,1.869),(-1.98,1.995,1.869),.008)

    # 垂尾根部绕过尾锥，顶部方向舵的配重向前越过转轴。
    def fin(h, front, scale):
        _,pivot,_ = _rudder(h)
        r = .045-.015*(h-1.1)
        return [(x,s,h) for s,x in _fixed(front,pivot,r,scale)]

    def rudder(h, slope=0):
        _,pivot,_ = _rudder(h)
        end,r = 7.673+.348*(h-1.112), .045-.015*(h-1.1)
        return [(x,s,h+slope*max(0,(s-pivot)/(end-pivot))) for s,x in _moving(pivot,end,r)]

    loft('Fin','Ivory',[fin(h,s,k) for h,s,k in [(1.034,6.31,1.08),(1.189,6.242,1.025),
        (1.246,6.292,.99),(1.28,6.492,.94),(1.342,6.654,.88),(1.432,6.76,.83),
        (1.61,6.891,.76),(2.19,7.352,.58)]])
    loft('Rudder','Ivory',[rudder(1.112,-.161),rudder(1.318),rudder(2.19)])
    for material,a,b in [('Gold',2.19,2.218),('Ivory',2.218,2.249),('Navy',2.249,2.536)]:
        loft('Fin',material,[fin(h,7.352+.8*(h-2.19),.58-.38*(h-2.19)) for h in (a,b)])
        loft('Rudder',material,[rudder(a),rudder(b)])
    loft('Fin','Navy',[[(x,s,h) for s,x in _fixed(front,back,r,k,end=back+.026)]
                       for h,front,back,r,k in [(2.536,7.6288,7.748,.025,.44),
                            (2.601,7.683,7.748,.023,.36),(2.626,7.714,7.745,.018,.29)]])
    loft('Rudder','Navy',[rudder(2.536),rudder(2.546)]+[
        [(x,s,h) for s,x in _moving(front,end,r)] for h,front,end,r in
        [(2.556,7.824,8.213,.032),(2.608,7.832,8.219,.029),(2.62,7.848,8.182,.022)]])
    tube('Fin','Alloy',(0,7.732,2.60),(0,7.732,2.652),.04,16)
    oval('Fin','Red',(0,7.732,2.659),(.041,.041,.052))
    oval('Rudder','Alloy',(0,8.21,2.563),(.032,.05,.036))
    oval('Rudder','WhiteLight',(0,8.249,2.563),(.022,.031,.024))
    for h in (1.245,1.862,2.422):
        tube('Rudder','Alloy',_rudder(h-.03),_rudder(h+.03),.017)
    # 下端固定配平片、垂尾两侧的 VOR 天线。
    loft('Rudder','Alloy',[[(x,s,h) for s,h in [(7.632,1.015),(7.715,1.005),
                           (7.764,1.161),(7.687,1.17)]] for x in (-.004,.004)],False)
    for d in (-1,1):
        tube('Fin','Gap',(d*.049,7.217,1.112),(d*.026,7.948,2.535),.0035,8)
        oval('Fin','Alloy',(d*.057,7.512,2.122),(.024,.078,.024))
        loft('Fin','Ivory',[[(d*x,s+u*w,2.122+z*r) for u,z in
                            [(-1,0),(-.75,.86),(-.25,1),(1,.17),(1,-.17),(-.25,-1),(-.75,-.86)]]
                            for x,s,w,r in [(.04,7.512,.064,.013),(.414,7.905,.036,.007),
                                            (.447,7.931,.018,.005)]])
