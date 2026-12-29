"""C172S NAV III 中央台、停车刹车与双座脚蹬。单位为毫米，支点均用整舱零位。"""
from contextlib import contextmanager


@contextmanager
def pitched(x, y, z, angle):
    # 铭牌和踏面先在各自的正视面建模，再整体转到安装角，活动支点仍保留世界坐标。
    starts = {k:len(v) for k,(v,_,_) in geometry.items()}
    yield
    c,s = cos(angle),sin(angle)
    for k,(v,_,_) in geometry.items():
        i = starts.get(k,0)
        v[i:] = [(x+a,y+b*c-d*s,z+b*s+d*c) for a,b,d in v[i:]]


def winding(node, x, y, z, radius, wire, turns, pitch, horizontal=False):
    # 固定径向截面，避免弯管在卷线的每圈换向处产生扭结。
    rings = []
    for i in range(14*turns+1):
        a = 2*pi*i/14
        row = []
        for j in range(8):
            r = radius+wire*cos(j*pi/4)
            u,v = r*cos(a),i*pitch/14-wire*sin(j*pi/4)
            dx,dy = (v,u) if horizontal else (u,-v)
            row.append((x+dx,y+dy,z+r*sin(a)))
        rings.append(row)
    loft(node,rings)


finish('PedestalShell','303137',.67)
finish('PedestalFace','414146',.59)
finish('SelectorPlate','393536',.57,.16)
finish('PedalCasting','313236',.57,.36)
grain_materials.update(('PedestalShell','PedestalFace','PedalCasting'))

# 设备罩下的中央台。侧板向地板内收，前端抬高成为选油器平台。
levels = [(-855,139,-521,-941),(-806,142,-506,-923),(-778,145,-482,-913),
          (-770,145,-482,-908),(-737,149,-548,-897),(-734,150,-550,-896),
          (-721,151,-550,-890),(-666,151,-551,-857),
          (-647,152,-554,-848),(-622,157,-572,-835),(-593,160,-578,-819),
          (-443,162,-578,-763),(-418,162,-580,-753),(-411,158,-584,-751)]
loft('PedestalShell',[[(173+a,y,(rear+front)/2-b) for a,b in rect(w,front-rear,12,5)]
                      for y,w,front,rear in levels])
box('Gasket',173,-532,-574,161,233,9,8,2)

# 配平轮开口的内倒角和侧壁。轮缘为连续的带圆齿截面，随转轴整体转动。
loft('PedestalFace',[[(cx+a,cy+b,z) for a,b in rect(w,h,r,6)]
                     for cx,cy,z,w,h,r in [
                         (173,-532,-576,159,232,7),(173,-532,-567,159,232,7),
                         (173,-532,-564.7,158,231,6.5),(173,-532,-564,155,228,5.5),
                         (126,-498,-564,22,144,9),(126,-498,-565,19,141,8),
                         (126,-498,-566.8,18,140,7),(126,-498,-575,18,140,7)]],False)
for x,y in ((149,-425),(243,-441),(103,-635),(243,-635)):
    screw(x,y,-564,2.8)
box('Well',126,-498,-573,20,143,4,8,1)
moving('TrimWheel','Grip',126,-498,-611)
wheel = []
for dx,rise,scale in [(-6.7,70,0),(-6.7,75,0),(-6.1,77,.45),(-4.7,77.9,.9),
                      (-3,78,1),(-.82,78,1),(0,77,1),(.82,78,1),(3,78,1),(4.7,77.9,.9),(6.1,77,.45),(6.7,75,0),(6.7,70,0)]:
    ring = []
    for i in range(28*8):
        a = 2*pi*i/(28*8)
        r = rise+scale*(0,0,.55,2.9,3.55,2.9,.55,0)[i%8]
        ring.append((126+dx,-498+r*cos(a),-611+r*sin(a)))
    wheel.append(ring)
loft('TrimWheel',wheel)
box('Gasket',108,-498,-563.6,8.4,110,3,4,.5)
box('Well',108,-498,-563.4,6.7,107,1,3,.3)
moving('TrimPointer','Ivory',108,-498,-561)
box('TrimPointer',108.9,-498,-560.7,3.7,4,3,1,.6)
loft('TrimPointer',[[(104.9,-498,z),(109,-500,z),(109,-496,z)] for z in (-562.2,-560.3)])
for y,word in [(-431,'DOWN'),(-567,'UP')]:
    label('NOSE',105.7,y+2.4,-564,4.25,15.5)
    label(word,105.7,y-2.4,-564,4.25,15.5)
for i,ch in enumerate('TAKE>OFF'):
    label(ch,101.4,-481.2-i*4.2,-564,3.8)
for i in range(-4,5):
    line(113,-498+i*12,116 if i==0 else 114.9,-498+i*12,-564,1 if i==0 else .65)

# 细长手持话筒，话筒架压住下端，右侧插头接垂挂卷线。
box('Gasket',204,-498,-558.6,35,114,7,9,2)
box('BlackOxide',204,-506,-554,31,75,6,4,1)
for y in (-479,-537):
    screw(204,y,-554,3.4)
moving('HandMic','Grip',204,-497,-542)
loft('HandMic',[[(204+a,y,-539-b) for a,b in rect(w,d,r,5)] for y,w,d,r in [
    (-560,14,17,3),(-557,17,20,4),(-524,22,24,5),(-503,27,28,5),
    (-476,34,31,6),(-456,37,33,7),(-447,36,33,7),(-442,32,30,7),
    (-439,25,24,7),(-438,18,19,6)]])
box('HandMic',204,-463,-521.7,26,31,4,4,1)
box('Well',204,-488,-522.5,18.7,24,6,2,.9)
for i in range(8):
    box('HandMic',204,-480-i*2.4,-521.6,18.6-i*.35,1.17,2,.55,.36)
for dx in (-5,0,5):
    box('HandMic',204+dx,-488,-521.45,1.12,19,2,.35,.28)
label('CESSNA',204,-457,-521.7,3.75,20)
label('HAND MIC',204,-463.1,-521.7,2.65,18)
box('Trim',204,-470,-521.3,15,1.3,1,.58)
loft('Metal',[[(204+a,y,z-b) for a,b in rect(w,2,.6,2)]
              for y,z,w in [(-550,-528.3,5),(-548,-528.2,6),(-505,-525.1,15),(-502,-524.6,14)]])
for side in (-1,1):
    box('BlackOxide',204+side*13.7,-526,-530,3.4,15,27,1.5,1)
    box('Button',204+side*13.3,-526,-529.6,4.8,15,6,1.5,1)
box(moving('HandMicPTT','Button',188,-480,-540),187.9,-480,-534,5,30,14,2,1)
parents['HandMicPTT']='HandMic'
for i in range(5):
    box('HandMicPTT',187.3,-473-i*3.2,-533.6,4.6,1.1,6,.48,.32)
label('MIC JACK',235,-426,-564,3.25,25)
line(228,-430,243,-430,-564,.87)
label('>',242.7,-430,-564,4)
pipe('Metal',[(252,-435,-590,6.2),(258,-435,-590,6.2)],18)
pipe('Grip',[(256,-435,-590,5.3),(265,-435,-590,5.3),(269,-435,-589,5.1),
             (272,-435,-586,4.9),(273,-436,-579,4.5),(273,-437,-573,3.3)],16)
pipe('Gasket',[(273,-437,-574,2.4),(273,-441,-552,2.4),(273,-447,-530,2.4),
               (273,-451,-520,2.4),(273,-455,-514,2.4),(273,-459,-510,2.4),
               (273,-464,-508,2.4),(273,-468,-508,2.4)],12)
box('Ivory',273,-445,-538,6.4,7.6,13,1,.6)
winding('Grip',266,-468,-508,7,2.45,33,5.28)
pipe('Gasket',[(273,-642,-508,2.45),(273,-649,-507,2.4),(271,-655,-506,2.35),
               (268,-659,-506,2.3),(263,-661,-506,2.3),(257,-661,-506,2.3),
               (251,-659,-507,2.3),(237,-649,-509,2.3),(219,-628,-514,2.3),
               (212,-616,-521,2.3),(207,-603,-529,2.3),(204,-580,-539,2.3),
               (204,-562,-539,2.3)],12)
pipe('Grip',[(204,-556,-539,5.1),(204,-563,-539,5.1),(204,-575,-539,3.3)],16)

# AUX 和 12 V 均有独立定位点。插孔、六角螺母和防尘盖采用分层结构。
for i,word in enumerate(('AUX','AUDIO','IN')):
    label(word,143,-592-i*4.5,-564,3.97)
disk('Gasket',143,-611,-563,6.6,2)
disk('Metal',143,-611,-561,5.5,3,6,.62)
disk(moving('AuxAudio','Screw',143,-611,-561),143,-611,-559.9,3.8,2,20,.5)
disk(moving('AuxAudioJack','Well',143,-611,-561),143,-611,-559.7,2.2,.74,20)
parents['AuxAudioJack']='AuxAudio'
disk('Gasket',181,-609,-562,17.5,4,36)
disk('Metal',181,-609,-560,16.2,2.5,40,.74)
disk('Grip',181,-609,-556,14.7,5,40,.83)
disk(moving('PowerOutlet','Button',181,-609,-556),181,-609,-554,13.7,3,40,1)
box('Button',181,-622.6,-552.6,12,5,5.9,1.4,.6)
pipe('BlackOxide',[(173,-595,-557,1.8),(189,-595,-557,1.8)],12)
for i,word in enumerate(('POWER','OUTLET','12V 10A')):
    label(word,181,-603.8-5*i,-554,4.14,21)

# 台座下端过渡面和切断手柄。轴套与红色拉钮分离，拉出后可见内侧金属杆。
box('Gasket',173,-693,-549.8,147,94,9,8,1)
box('PedestalFace',173,-693,-546,145.8,92,6,7,1.6)
box('Gasket',154,-676,-541,72,40,8,6,1.4)
box('PedestalShell',154,-676,-525,67,37,18,5,2)
box('Well',154,-676,-524.5,61,30,1.6,4,.6)
box('Boot',154,-675,-522.2,60,29,4,3,1.5)
box('Grip',154,-688,-520.7,27,3,4,1.3,.7)
for x in (116,192):
    screw(x,-676,-546,2.4)
with pitched(213,-753,-516,atan2(-2,1)):
    for i,word in enumerate(('FUEL SHUTOFF','PULL OFF')):
        label(word,0,3.2-i*6.4,0,5.33,44)
disk('Gasket',213,-686,-544.6,13.6,2.5,32)
disk('Metal',213,-686,-541.3,11.2,4,6,.54)
disk('BlackOxide',213,-686,-538.5,8.7,3.2)
moving('FuelShutoff','Red',213,-686,-546)
moving('FuelShutoffShaft','Chrome',213,-686,-546)
moving('FuelShutoffCap','Metal',213,-686,-546)
parents.update(FuelShutoffShaft='FuelShutoff',FuelShutoffCap='FuelShutoff')
disk('FuelShutoffShaft',213,-686,-530,4.3,55,24)
lathe('FuelShutoff',213,-686,[(-536,6.8),(-534,7.9),(-528,7.9),(-523,9),
                             (-520,13),(-518.6,13.5),(-514.5,13.5),(-513,12.3),(-512.5,10.5)],40)
disk('FuelShutoffCap',213,-686,-512,7.7,2,36,.95)

# 选油器的底座、水平铭牌和阀杆。黑色三角标随手柄指向 LEFT、BOTH 和 RIGHT。
loft('PedestalShell',[[(177+a,y,(fore+aft)/2-b) for a,b in rect(w,aft-fore,11,6)]
                      for y,w,fore,aft in [(-855,142,-565,-308),(-793,146,-556,-320),
                                           (-776,147,-555,-334),(-772,143,-554,-337)]])
with pitched(173,-770,-409,-pi/2):
    box('Gasket',4,1,-1.15,148,150,8,11,2.7)
    box('PedestalFace',4,1,-.43,146,148,2.3,10,1.35)
    box('SelectorPlate',7.1,1.7,0,134,114,1.2,8.3,.86)
    for x,y in [(-24,0),(24,0),(-44,-42),(62,-42)]:
        screw(x,y,0,3.5)
    for side in (-1,1):
        # 三个档位的描边共用相邻顶点，转折处不留断口。
        contour = [(9.6,-14.6,10.1,-11.5),(40.3,-8.4,37.6,-5.9),
                   (41.1,0,38,0),(40.3,7.5,37.6,4.9),(13.1,13.1,10.4,10.6),
                   (7.7,40.5,5.2,37.7),(0,41.1,0,38)]
        ribbon = [(side*x,y,.07) for a,b,c,d in contour for x,y in ((a,b),(c,d))]
        add('Legend',ribbon,[(i,i+2,i+3,i+1)[::side] for i in range(0,len(ribbon)-2,2)],
            SOLID[:2]*len(contour))
        for i,word in enumerate(('LEFT' if side<0 else 'RIGHT','26.5 GAL.','LEVEL','FLIGHT','ONLY')):
            label(word,50.5*side,8.7-i*4.6,0,4.53 if i==0 else 3.96,14.8)
    for x,words in [(-21,('TAKEOFF','LANDING')),(0,('BOTH','53.0 GAL.')),(22,('ALL FLIGHT','ATTITUDES'))]:
        for i,word in enumerate(words):
            label(word,x,53-i*5.05,0,4.56 if x==0 else 3.92,17 if x==0 else 21)
    label('FUEL',47,31.1,0,4.7)
    label('SELECTOR',47,25.3,0,4.7)
    disk('Well',0,0,1.7,10.7,3,28,.5)
    disk('Metal',0,0,3.3,9.2,2.4,28,.5)
    disk('BlackOxide',0,0,9.5,7.2,7,28)
    moving('FuelSelector','Ivory',173,-770,-409)
    moving('FuelSelectorIndex','Grip',173,-770,-409)
    parents['FuelSelectorIndex']='FuelSelector'
    section = [(-10,-3),(-6,-19),(-5,-20),(5,-20),(6,-19),(10,-3),(10,5),
               (3.4,33.1),(2.8,34.1),(-2.8,34.1),(-3.4,33.1),(-10,5)]
    loft('FuelSelector',[[(a*k,b*k,h) for a,b in section]
                         for h,k in [(6,.93),(7.4,1),(18,1),(19.2,.96),(19.7,.91)]])
    lathe('FuelSelectorIndex',0,0,[(18,7.5),(20.1,7.5),(20.7,6.8),
                                   (20.7,5.8),(20.3,5.35)],36)
    for y in (11,14,17,20):
        box('FuelSelector',0,y,20.12,11.5-.27*y,1.36,1.7,.62,.43)
    add('FuelSelectorIndex',[(-2,24.7,19.85),(2,24.7,19.85),(0,29.7,19.85)],[(0,1,2)])

# 左侧面板下的楔形手柄。轴沿 +Z 拉出，随后绕本地 Z 轴转动 90 度锁止。
box('Gasket',-79,-435,-628,50,45,31,5,1.4)
box('BlackOxide',-79,-435,-625,46,39,5,4,.95)
for x in (-97,-61):
    screw(x,-450,-625,2.35)
disk('Metal',-79,-439,-621,12,5,6,.6)
lathe('Screw',-79,-439,[(-623,9.5),(-619,9.5),(-617,7.9),(-613,7.9),(-612,6.8)])
moving('ParkBrake','Grip',-79,-439,-605)
moving('ParkBrakeShaft','Chrome',-79,-439,-605)
parents['ParkBrakeShaft']='ParkBrake'
disk('ParkBrakeShaft',-79,-439,-600,4.7,68)
loft('ParkBrake',[[(x,-439+dy+a,-601+b) for a,b in rect(h,d,r,4)] for x,dy,h,d,r in [
    (-178,-3.2,7,11,2),(-176,-3.2,9,15,2.5),(-165,-3.1,10,16,2.5),(-121,-1.9,15,18,3),
    (-92,-.6,19,19.6,3.3),(-75,0,20,20,3.3),(-73,0,19,19,3),(-72,0,16,16,3)]])

# 横向轴架与扭簧。各座左右脚蹬分别绕下轴摆动，上方刹车踏面再绕脚蹬横销转动。
for x0,x1 in ((-221,82),(264,567)):
    pipe('BlackOxide',[(x0,-833,-782,8.8),(x1,-833,-782,8.8)],20)
    for x in (x0+8,x1-8,(x0+x1)/2):
        box('PedalCasting',x,-851,-751,26,10,61,3,1)
        box('BlackOxide',x,-839,-770,16,25,24,6,1.8)
        pipe('PedalCasting',[(x-9,-833,-782,13),(x+9,-833,-782,13)],20)
        for z in (-758,-806):
            pipe('Screw',[(x,-846,z,4.6),(x,-842,z,4.6)],6)
for prefix,base in (('',-60),('Copilot',406)):
    for side,suffix in ((-1,'L'),(1,'R')):
        x = base+side*83
        arm = moving(prefix+'Pedal'+suffix,'PedalCasting',x,-833,-782)
        toe = moving(prefix+'Brake'+suffix,'Grip',x,-739,-768)
        pin = moving(arm+'Pin','Screw',x,-739,-768)
        parents[toe]=arm
        parents[pin]=arm
        u = x-side*27
        pipe(arm,[(u-17,-833,-782,12),(u+17,-833,-782,12)],20)
        pipe(arm,[(u,-833,-782,10),(u,-815,-787,9.4),(u,-798,-788,9),
                  (u,-780,-785,9.7),(u,-754,-771,10.2),(u,-739,-768,11.3)],16)
        pipe(arm,[(u-9,-739,-768,12.4),(u+9,-739,-768,12.4)],18)
        pipe(pin,[(x-49,-739,-768,5.4),(x+49,-739,-768,5.4)],16)
        winding(pin,x-16,-739,-768,7.45,1.04,9,3.45,True)
        for sign in (-1,1):
            vx = x+sign*43
            pipe(arm,[(vx-4,-739,-768,9),(vx+4,-739,-768,9)],16)
            pipe(pin,[(x+sign*47,-739,-768,6.8),(x+sign*50,-739,-768,6.8)],6)
        # 脚掌下缘横档、趾尖刹车铸件及四列防滑格栅。
        with pitched(x,-739,-768,-.38):
            box(arm,0,-13,19,98,32,14,4,1.8)
            box(arm,0,-3,13,94,20,14,5,1.7)
            for dy in (-25,-19,-13,-7):
                box(arm,0,dy,21.3,93,2.7,4,1.2,.75)
            for sign in (-1,1):
                box(toe,sign*42,14,5,9,37,15,4,1.4)
            loft(toe,[[(a*(1-b*.0018),56+b,z) for a,b in rect(w,h,r,4)]
                      for z,w,h,r in [(0,87,98,5),(1.8,89,101,5.5),(8.4,89,101,5.5),
                                     (10.1,88,100,5),(10.9,85,97,4)]])
            for i in range(5):
                box(toe,0,12+i*22,13.2,89.2-i*3.36,3.5,3,1.4,1)
                box(toe,(i-2)*20.35,56,13.3,3.3,89,3,1.4,.92,(i-2)*.0355)
            for sign in (-1,1):
                box(toe,sign*18,59,1.5,6,76,10,2,1.7)
