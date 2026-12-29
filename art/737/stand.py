"""操纵座。局部 +Y 指向机头，+Z 指向顶板，轴心在两配平轮圆心连线上。"""
# 双轮外圈与折叠握把有自己的槽，底座上部不穿过轮辐。
box('PanelFace',0,0,12,251,398,346,16,4)
box('Rail',0,0,4,258,408,338,20,5)
box('Rail',0,0,-184,344,408,150,14,5)
for d in [-1,1]:
    box('PanelFace',d*168,0,12,8,398,202,3,1)
    box('Leather',d*168,0,16,10,407,21,4,1.5)
    for y in (-192,192): box('PanelFace',d*145,y,12,40,23,205,7,2)

def ring(node,x,profile,n=64):
    rows=[[(x+dx,r*cos(i*2*pi/n),r*sin(i*2*pi/n)) for i in range(n)] for dx,r in profile]
    loft(node,rows+[rows[0]],False)

def sector(node,x,w,r,start,end,depth=2):
    shape=[(a,r+dz) for dz,angles in [(0,range(19)),(-depth,range(18,-1,-1))]
           for i in angles for a in [start+(end-start)*i/18]]
    # 在 x 截面上依次走外弧和内弧。
    loft(node,[[(x+dx,rad*sin(a),rad*cos(a)) for a,rad in shape[::-1]] for dx in (-w/2,w/2)])

def arm(node,x,width,profile):
    loft(node,[[(x+dx,y,z) for y,z in profile] for dx in [-width/2,width/2]])

# 刻度绕主轴贴合圆柱，避免后端印字陷进弧面。
def scale_text(text,x,y,r,h,w=32):
    width=min(w,len(text)*h*.67)
    add('Legend',[(x+a*width,y+b*h,(r*r-(y+b*h)**2)**.5)
                  for a,b in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))],[(0,1,2,3)],glyph(text))

# 主轴、两组弧面导槽与独立配平轮。轮外圈涂白段与折叠手柄随轮转动。
axle('Rail',0,0,0,[(-125,133),(125,133)],72)
for d,prefix in [(-1,''),(1,'right-')]:
    x=d*144
    wheel=moving(prefix+'trim','Guard',x,0,0)
    ring(wheel,x,[(-14,154),(-14,172),(-12,176),(-9,178),(9,178),(12,176),(14,172),(14,154)])
    axle(wheel,x,0,0,[(-13,37),(-10,44),(10,44),(13,37)],40)
    for i in range(6):
        a=pi*i/3
        bar(wheel,(x,32*cos(a),32*sin(a)),(x,161*cos(a),161*sin(a)),9)
    stripe=child(wheel,'Stripe','Handle')
    for a in (-.89*d,pi-.89*d):
        sector(stripe,x,26,178.4,a-.115,a+.115,5)
    axle(child(wheel,'Hub','Oxide'),x,0,0,[(-16,24),(16,24)])
    box(wheel,x+d*8,84,0,17,130,27,7,3)
    for i in range(11): box(wheel,x+d*17,51+i*8,0,3,4,26)
    box('Rail',d*113,0,56,11,363,64,5,2)
    for dx,w,r,mat in [(24,44,134,'Gap'),(24,28,135,'Trim'),(24,9,136,'Rail'),
                         (53,18,137,'Seal'),(71,10,137,'Gap'),(91,27,135,'Guard')]:
        sector(mat,d*dx,w,r,-1.15,1.26,7)
    sector('TrimBand',d*91,25,135.48,-.41,-.132)
    for i in range(16):
        y=12-i*6
        z=(136**2-y*y)**.5
        box('Handle',d*98,y,z,6 if i%5==0 else 3,1,3)
        if i%5==0: scale_text(str(i),d*88,y,136.17,4.76)
    scale_text('NOSE UP',d*91,-88,136,4.63)
    scale_text('STAB TRIM',d*91,31,136,4.33)
    box(moving(prefix+'trim-pointer','Handle',d*106,-24,137),d*106,-24,137,12,5,5,1)
    for y in (-108,103): screw(85*d,y,82,3.3)
    # 推力手柄独立运动，反推件绕上铰链转，断开键随动但沿横轴按压。
    n='1' if d==-1 else '2'
    x=d*23
    name=moving('thrust-'+n,'Trim',x,0,0)
    arm(name,x,13,[(-91,69),(-33,71),(-37,177),(-63,197),(-111,213),(-126,204),(-123,171),(-83,142)])
    axle(name,x,-50,181,[(-11,12),(11,12)])
    hub=child(name,'Hub','Chrome')
    axle(hub,x,-50,181,[(-13,6),(-12,8),(12,8),(13,6)],32)
    axle(name,x,-50,181,[(-13.3,3.7),(13.3,3.7)])
    box(hub,x+d*13.25,-50,183.9,1.2,1.51,5.8,.35,.19)
    handle=child(name,'Cap','Handle')
    # 双侧翻边、环形止滑槽和外侧断开键的固定套随本侧手柄转动。
    half=[(9,13),(13,13.6),(14.2,13.1),(15,13.1),(16,14.2),(18,15),(19,14.4),
          (20,14.4),(21,16),(23.65,16),(25,13)]
    axle(handle,x*1.12,-119,202,[(-a,r) for a,r in reversed(half)]+half,40)
    axle(hub,d*50,-119,202,[(-1.6,9.6),(-.7,10.1),(.7,10.1),(1.6,9.6)],32)
    disc=moving('at-disc-'+n,'Guard',d*54,-119,202)
    parents[disc]=name
    axle(disc,d*52,-119,202,[(-5,6),(-4.1,7.1),(-3,8),(3,8),(4.1,7.1),(5,6)],32)
    label=child(name,'Legend','Ink')
    ink(n,x,-119,216.4,9,16,label)
    ink('A/T',x,-126,214.8,3.7,19,label)
    small=moving('toga-'+n,'Guard',x,-93,170)
    parents[small]=name
    box(small,x,-93,170,22,9,12,3,1)
    for dz in (-9,-6,-3): box(small,x,-97.6,170+dz,19,1.5,1.56,.65,.52)
    rev=moving('reverse-'+n,'Oxide',x,-50,181)
    parents[rev]=name
    arm(rev,x,11,[(-57,174),(-43,174),(35,197),(35,216),(-4,207),(-57,189)])
    axle(child(rev,'Cap','Knob'),d*15,35,209,[(-14,10),(-13,12),(-8,10),(9,10),(13,12),(14,10)])
    ink(n,d*15,35,219.32,7,12,child(rev,'Legend','Ink'))
    # 左侧减速板和右侧襟翼手柄在不同导槽。
    xx=d*70
    gate=moving('speed-brake' if d<0 else 'flaps','Trim',xx,0,0)
    arm(gate,xx,7,[(31,68),(47,64),(103,167),(99,209),(84,212),(84,179)])
    hx=xx+d*17
    box(child(gate,'Cap','Handle'),hx,94,217,42,26,20,6,2.7)
    ink('SPD BRK' if d<0 else 'FLAP',hx,94,217,6.1,33,child(gate,'Legend','Ink'))
    if d<0:
        for y,t in [(79,'DOWN'),(55,'ARMED'),(-25,'FLIGHT'),(-31,'DETENT'),(-62,'UP')]:
            scale_text(t,-53,y,138,4.1,17)
    else:
        for i,txt in enumerate(['UP','1','2','5','10','15','25','30','40']):
            y=87-i*18
            z=(137**2-y*y)**.5
            box('Chrome',64,y,z+1,7,3,6,1)
            scale_text(txt,53,y,138.12,4.8)

# 斜向后上方的启动手柄面板。面板局部 Z 轴朝操作者，从两根推力杆下方露出。
box('Rail',0,-139,88,211,76,89,8,2)
box('Guard',0,-151,94,121,66,24,6,2)
for i,x in enumerate([-29,29]):
    n=str(i+1)
    for y in (-176,-126): screw(x*1.66,y,94)
    disk('Handle',x,-151,94.35,18,1,40)
    disk('Gap',x,-151,94.67,17,1,40)
    box('Rail',x,-151,95,18,31,2,8,2)
    box('Gap',x,-151,96,12,29,2,5,1)
    mark('start-'+n,n,x*.56,-127,94,5.6)
    lever('start-'+n,x,-151,96,tilt=.58)
    cap='start-'+n+'Cap'
    coating[cap]='Guard'
    lathe(cap,x,-163,[(114,6),(117,8),(123,8),(126,6),(128,3)],24,tilt=.58)
    for i in (-1,1): box(child('start-'+n,'Cross'+str(i),'Red'),x,-169,126,11,1.2,1,.45,angle=i*.85)
mark('idle','IDLE',0,-143,94,h=5)
mark('cutoff','CUTOFF',0,-166,94,h=5)
box('Seal',-88,-150,91,12,45,8,5,2)
brake=moving('parking-brake','Trim',-88,-150,96)
bar(brake,(-88,-150,88),(-88,-128,129),4)
box(brake,-88,-125,132,25,38,8,6,1.9)
for i,t in enumerate(['PARKING','BRAKE','PULL']): ink(t,-88,-117-8*i,132,4.28 if i<2 else 6.1,23,child(brake,'Legend'+str(i),'Ink'))
disk('Chrome',-71,-165,92,7,8)
disk(moving('park-light','RedGlass',-71,-165,97),-71,-165,97,6,8)
mark('park','PARK',-71,-176,88,h=4.1)
box('Cap',90,-149,91,55,53,8,3,1.2)
mark('cutout-name','STAB TRIM',90,-125,91,h=4.61)
mark('cutout-normal','NORMAL',90,-132,91)
mark('cutout','CUTOUT',90,-168,91)
for i,x in enumerate((78,102)):
    lever('cutout-'+str(i),x,-150,91,tilt=-.46,short=True)
    bar('Guard',(x-8,-156,93),(x+8,-156,93),2.1)
