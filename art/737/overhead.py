"""P5 前板。电源面板两侧的导航、燃油、防冰及增压件用作实物定位参照。"""
box('Rail',0,8,-9,719,681,76,19,4)
box('Gap',0,7,-6,698,667,9,11,2)
for dx in (-1,1):
    box('Roof',dx*369,60,-29,38,825,74,17,5)
    box('Rail',dx*352,6,4,9,662,25,4,2)
for x in (-270,0,116,270):
    width=78 if x==0 else 154
    for low,high in {
        -270:[(98,320),(-48,98),(-276,-48)],0:[(213,320),(95,213),(11,95),(-60,11),(-178,-60),(-276,-178)],
        116:[(160,320),(76,160),(-5,76),(-86,-5),(-138,-86),(-276,-138)],
        270:[(280,320),(97,280),(-86,97),(-276,-86)]
    }[x]:
        fascia(x,(low+high)/2,width,high-low,mat='Bone' if x==270 and low==-86 else 'Panel')

# 左侧的操纵系统、显示选择与燃油。
ink('FLT CONTROL',-300,310,h=4.54)
for i,xx in enumerate((-318,-285)):
    cover('flight-'+str(i+1),xx,279)
    cover('spoiler-'+str(i+1),xx,189)
    lamp('control-low-'+str(i+1),xx,241,'LOW|PRESSURE')
    ink(['A','B'][i],xx,302,h=4.4)
    ink(['A','B'][i],xx,211,h=4.4)
cover('alternate-flaps',-255,235,color='Red')
lever('flaps-standby',-220,235)
ink('ALTERNATE FLAPS',-238,260,h=4.45)
for i,text in enumerate(['LOW|QUANTITY','LOW|PRESSURE','STBY RUD|ON','FEEL DIFF|PRESS','SPEED TRIM|FAIL','MACH TRIM|FAIL','AUTO SLAT|FAIL','YAW|DAMPER']):
    lamp('control-flag-'+str(i),-230,303-i*14 if i<3 else 186-(i-3)*14,text)
ink('SPOILER',-301,219,h=4.54)
lamp('yaw-damper-flag',-301,143,'YAW|DAMPER')
ink('YAW DAMPER',-301,131)
lever('yaw-damper',-301,114,tilt=.34)
ink('NAVIGATION',-270,87,h=4.78)
for xx,yy,name,text in [(-306,67,'vhf-nav','VHF NAV'),(-235,67,'irs','IRS'),(-235,31,'fmc','FMC'),(-235,-21,'display-control','CONTROL PANEL')]:
    ink(text,xx,yy+12)
    lever(name,xx,yy,short=True)
    for d in (-1,1):
        ink('BOTH',xx+d*21,yy+3)
        ink('ON '+('L' if d==-1 else 'R'),xx+d*21,yy-1)
    ink('NORMAL',xx,yy-12)
ink('DISPLAYS',-270,4,h=4.7)
for xx in (-330,-251): line(xx,4,xx+38,4,.04,.79)
rotary('display-source',-306,-23,[(45,'ALL|ON 1'),(0,'AUTO'),(-45,'ALL|ON 2')])
ink('SOURCE',-327,12)

# 圆表表圈和短刻度采用实体几何，指针不与玻璃合批。
def dial(name,x,y,r,legend,ticks=44):
    disk('Seal',x,y,2.3,r+3,4)
    disk('Oxide',x,y,3.5,r+2,3)
    disk('Gap',x,y,4,r,2)
    if name=='duct-press':
        # 零压时左右指针叠合在右下角，顺时针读数增加，两轴各自保留。
        for j in range(17):
            a=(-52-j*15)*pi/180
            d=r-6 if j%4==0 else r-4
            line(x+d*cos(a),y+d*sin(a),x+(r-1)*cos(a),y+(r-1)*sin(a),5.08,.58)
            if j%4==0: ink(str(j*5),x+13*cos(a),y+13*sin(a),5.14,h=4.34)
        for j,word in enumerate(['DUCT','PRESS','PSI']): ink(word,x+14,y+5-j*4.7,5.13,4.23,13)
        for i,label in enumerate(['left','right']):
            a=(-52*pi/180)
            zz=5.48+(1-i)*.45
            arm=moving('duct-'+label,'Handle',x,y,zz)
            box(arm,x+9*cos(a),y+9*sin(a),zz,19-i*3,1.8+i*.68,.32,.47,.08,a)
            # 两枚字牌分别位于各自针杆外缘，双针叠合时仍能读到 L 与 R。
            offset=3.1 if i==0 else -3.1
            px=x+8.4*cos(a)+offset*sin(a)
            py=y+8.4*sin(a)-offset*cos(a)
            disk(arm,px,py,zz,3.12,.36,20,.07)
            plane(child(arm,'Line','Ink'),px,py,zz+.24,3.15,4.32,glyph(label[0].upper()),pi/3.3)
    elif name=='air-temp':
        for j in range(21):
            a=(220-j*13)*pi/180
            d=r-(5 if j%4==0 else 3.2)
            line(x+d*cos(a),y+d*sin(a),x+(r-1)*cos(a),y+(r-1)*sin(a),5.08,.52)
            if j%4==0: ink(str(j*5),x+13*cos(a),y+13*sin(a),5.14,h=4.02)
        ink('TEMP',x,y-7,5.14,4.06,12)
        ink('C',x+.6,y-12,5.14,4.3)
        arc(x-1.9,y-10.4,5.14,.67,0,2*pi,.39)
        a=220*pi/180
        arm=moving('air-temp-needle','Handle',x,y,5.74)
        box(arm,x+9.3*cos(a),y+9.3*sin(a),5.74,18.6,1.34,.45,.45,.12,a)
    else:
        for j in range(ticks+1):
            a=(228-j*276/ticks)*pi/180
            d=(r-7 if j%5==0 else r-4)
            line(x+d*cos(a),y+d*sin(a),x+(r-1)*cos(a),y+(r-1)*sin(a),5.08,.53)
        ink(legend,x,y+r*.43,5.08,h=4.44)
        box(moving(name,'Handle',x,y,5),x+.22*r,y+.22*r,5.3,r*.82,2,1,.8,.36,pi/4)
    disk('Cap',x,y,5.7,3.8,2)
    disk(moving(name,'Glass',x,y,7.1) if name in ('duct-press','air-temp') else 'Glass',x,y,7.1,r-.4,.44,52)

dial('fuel-temp',-270,-83,25,'FUEL TEMP')
for sign,n in [(-1,'1'),(1,'2')]:
    for i,word in enumerate(['ENG VALVE','SPAR VALVE']):
        lamp('valve-'+n+'-'+str(i),-270+sign*46,-65-i*14,word+'|CLOSED')
box('Bone',-270,-195,1,152,160,1.5,2.2,.52)
lamp('feed-open',-270,-113,'VALVE|OPEN',1)
for side,d in [(1,-1),(2,1)]:
    lamp('filter-'+str(side),-270+d*48,-113,'FILTER|BYPASS',1)
    for (a,b,c,e) in [(8,-138,52,-138),(52,-139,52,-209),(28,-209,59,-209),(19,-207,19,-188)]:
        box('Backplate',-270+d*(a+c)/2,(b+e)/2,1.41,hypot(c-a,e-b)+2,4,.32,.32,.11,atan2(e-b,c-a))
        line(-270+d*a,b,-270+d*c,e,1.46,.93)
    for dx,y,key in [(16,-188,'ctr'),(30,-243,'fwd'),(57,-243,'aft')]:
        xx=-270+d*dx
        name='fuel-'+key+'-'+str(side)
        lamp(name+'Low',xx,y+23,'LOW|PRESSURE',1.58)
        lever(name,xx,y,1.56,tilt=-.36)
        if key!='ctr':
            box('Backplate',xx,y+12,1.67,15,4.5,.47)
            mark(name,key.upper(),xx,y+12,1.73)
    for y,t in [(-232,'OFF'),(-254,'ON'),(-266,str(side))]:
        box('Backplate',-270+d*43,y,1.43,12,5,.53)
        ink(t,-270+d*43,y,1.5)
rotary('crossfeed',-270,-138,[],z=1.7)
for dx,text in [(-24,'CROSS'),(24,'FEED')]:
    box('Backplate',-270+dx,-124,1.44,20,5,.51)
    ink(text,-270+dx,-124,1.54)
# 交输旋钮在电源近景向左下投影，泵组铭牌留在右管路与旋钮之间。
box('Backplate',-243,-153,1.57,34,5.4,.52)
mark('fuel','FUEL PUMPS',-243,-153,1.62,h=4.5)
box('Backplate',-270,-201,1.51,15,5,.47)
mark('center-fuel','CTR',-270,-201,1.58)

# 窄中栏、刮水器和风挡前的启动与灯光横排。
fascia(-116,-239,154,74)
for i,text in enumerate(['MAINT','LOW OIL|PRESSURE','FAULT','OVERSPEED']):
    lamp('apu-flag-'+str(i),-164+i*32,-213,text)
for xx,side in [(-78,'L'),(0,'R')]:
    rotary('wiper-'+side.lower(),xx,-252,[(0,'PARK'),(-45,'INT'),(-90,'LOW'),(-135,'HIGH')])
    ink(side+' WIPER',xx,-224,h=4.32)
for yy,word in [(184,'CIRCUIT BREAKER'),(125,'PANEL')]:
    ink(word,0,yy+23)
    knob(0,yy,0,10,'illum-'+str(yy))
    ink('OFF',-17,yy)
    ink('BRIGHT',22,yy)
ink('EQUIP COOLING',0,68,h=4.4)
for sign in (-1,1):
    xx=sign*18
    lamp('equip-'+str(sign),xx,81,'OFF')
    ink('SUPPLY' if sign<0 else 'EXHAUST',xx,55)
    lever('supply-'+str(sign),xx,37,tilt=-.37)
    ink('ALTN',xx,22)
ink('EMER EXIT LIGHTS',0,-2,h=4.38)
cover('exit-guard',0,-29)
for i,t in enumerate(['OFF','ARMED','ON']): ink(t,21,-17-12*i)
mark('seat-belts','FASTEN BELTS',16,-72)
for xx,name,text in [(-17,'no-smoking','ATTEND'),(17,'seat-belts','GRD CALL')]:
    lever(name,xx,-90,tilt=-.36)
    ink(text,xx,-114)
    disk('Oxide',xx,-128,1,6,2)
    disk('Cap',xx,-128,9,5.4,8)
lamp('call',0,-147,'CALL')
ink('CABIN READY',0,-159)
disk('Cap',0,-168,4,5.3,5)

# 加温、液压与右侧气源。相邻件在供电课堂均只作实物参照。
mark('window-heat','WINDOW HEAT',116,283,h=4.68)
for i,xx in enumerate((60,88,144,172)):
    lamp('window-hot-'+str(i),xx,307,'OVERHEAT')
    lamp('window-on-'+str(i),xx,293,'ON')
    lever('window-heat-'+str(i),xx,258,tilt=-.31)
    ink(['SIDE','FWD','FWD','SIDE'][i],xx,273)
    ink('ON',xx,244)
lever('window-test',116,260)
for d in [-1,1]:
    for i,t in enumerate(['CAPT PITOT' if d<0 else 'F/O PITOT','L ELEV PITOT' if d<0 else 'R ELEV PITOT','L ALPHA VANE' if d<0 else 'R ALPHA VANE','TEMP PROBE' if d<0 else 'AUX PITOT']):
        lamp('probe-'+str(d)+'-'+str(i),116+43*d,226-i*15,t,w=32)
    lever('probe-heat-'+str(d),116+12*d,208,tilt=-.37)
mark('probe-heat','PROBE HEAT',116,181)
mark('anti-ice-wing','WING ANTI-ICE',71,109)
mark('anti-ice-engine','ENGINE ANTI-ICE',147,109)
for i,xx in enumerate((71,129,164)):
    lever('anti-ice-'+str(i),xx,92,tilt=-.36)
    lamp('ice-'+str(i),xx,123,'VALVE|OPEN')
    if i: lamp('ice-flag-'+str(i),xx,138,'COWL|ANTI-ICE')
box('Panel',116,29,.4,31,5,.44)
mark('hyd','HYD PUMPS',116,29,.45,h=4.62)
for xx,t in [(81,'A'),(151,'B')]:
    ink(t,xx,29,h=4.67)
    for d in (-1,1):
        line(xx+d*4,29,xx+d*28,29,.1,.58)
        line(xx+d*28,29,xx+d*28,19,.1,.58)
    ink('OFF',xx+4,23.5)
    ink('ON',xx+4,3)
for i,xx in enumerate((65,99,133,167)):
    lamp('hyd-low-'+str(i),xx,55,'LOW|PRESSURE')
    mark('hyd-'+str(i),['ENG 1','ELEC 2','ELEC 1','ENG 2'][i],xx,38)
    lever('hyd-'+str(i),xx,14,tilt=-.36)
for i,t in enumerate(['FWD ENTRY','AFT ENTRY','FWD SERVICE','AFT SERVICE','FWD CARGO','AFT CARGO','LEFT FWD','RIGHT FWD']):
    lamp('door-'+str(i),65+34*(i%4),-30-15*(i//4),t)
ink('COCKPIT VOICE RECORDER',116,-96,h=4.56)
for xx in (68,115,165):
    disk('Seal',xx,-114,3,8,3)
    disk('Cap',xx,-114,6,7,3)
dial('cabin-alt',116,-182,39,'CABIN ALT')
dial('cabin-vsi',116,-249,21,'CABIN CLIMB')
dial('air-temp',229,248,22,'AIR TEMP')
mark('air-temp','AIR TEMP',300,276,h=4.85)
rotary('temp-source',300,244,[(132,'L PACK'),(60,'CONT CAB'),(0,'FWD'),(-60,'AFT'),(-132,'R PACK')])
for i,xx in enumerate((223,270,317)):
    lamp('heat-'+str(i),xx,187,'ZONE|TEMP')
    rotary('temp-'+str(i),xx,137,[(65,'COLD'),(0,'AUTO'),(-65,'HOT')])
    ink(['CONT CAB','FWD CAB','AFT CAB'][i],xx,164)
# 双针管压表下依次为组件、两组指示和引气选择。横向连接线标记隔离阀。
def badge(text,x,y,w,h=4.3,name=None):
    box('Backplate',x,y,.55,w,h+.61,.63)
    if name: mark(name,text,x,y,.58,h,w-.51)
    else: ink(text,x,y,.58,h,w-.51)

def pipe(x,y,u,v):
    box('Backplate',(x+u)/2,(y+v)/2,.29,hypot(u-x,v-y)+2.8,3.4,.62,.44,.09,atan2(v-y,u-x))
    line(x,y,u,v,.35,.88)

box('Panel',270,87,.26,151,18,.68)
dial('duct-press',270,53,22,'DUCT PRESS')
lamp('dual-bleed',242,87,'DUAL|BLEED',.35,w=28)
for i,d in [(1,-1),(2,1)]:
    xx=270+d*51
    side='L' if i==1 else 'R'
    lever('recirc-'+str(i-1),xx,56,tilt=.33,short=True)
    badge(side+' RECIRC FAN',xx,71,34)
    for y,text in [(62,'OFF'),(50,'AUTO')]: badge(text,xx-d*15,y,12,3.7)
    pipe(xx,11,xx,-65)
    pipe(xx,5,270,5)
    pipe(xx,-65,xx,-80)
    pipe(xx,-80,270,-80)
    for j,t in enumerate(['PACK','WING-BODY|OVERHEAT','BLEED']):
        lamp('bleed-flag-'+str(i)+'-'+str(j),270+32*d,-9-13*j,t,.51,w=26,h=11)
    for name,yy in [('pack',11),('bleed',-65)]:
        lever(name+'-'+str(i),xx,yy,.68,tilt=.36)
        for j,t in enumerate(['OFF','AUTO','HIGH'] if name=='pack' else ['OFF','','ON']):
            if t: badge(t,xx-d*16,yy+7-7*j,12,3.67)
    badge(side+' PACK',xx,26,26,name='pack-'+str(i))
    badge(str(i),xx,-51,8,4.68,'bleed-'+str(i))
for name,yy in [('isolation',11),('apu-bleed',-65)]:
    lever(name,270,yy,.62,tilt=-.36)
    for j,t in enumerate(['CLOSE','AUTO','OPEN'] if yy==11 else ['OFF','','ON']):
        if t: badge(t,286,yy+7-7*j,14,3.59)
badge('ISOLATION VALVE',270,25,42,4.03,'isolation')
badge('APU',270,-51,13,name='apu-bleed')
badge('BLEED',270,-80,19)
pipe(270,-65,270,-76)
disk('Chrome',270,-25,2.2,7,3)
disk(moving('trip-reset','Cap',270,-25,5),270,-25,5,5.4,3.4)
badge('TRIP RESET',270,-36,27,4.1)
disk('Chrome',329,39,2.2,6,3)
disk(moving('ovht-test','Cap',329,39,5),329,39,5,4.8,3.4)
badge('OVHT',338,44,11,3.6)
badge('TEST',338,35,11,3.6)
for i,text in enumerate(['AUTO FAIL','OFF SCHED|DESCENT','ALTN','MANUAL']):
    lamp('pressure-flag-'+str(i),222+i*32,-103,text)
for yy,word in [(-140,'FLT ALT'),(-215,'LAND ALT')]:
    window('alt-'+str(-yy),247,yy,0,50,15)
    mark('alt-'+str(-yy),word,247,yy+13)
    knob(247,yy-20,0,9,'pressure-'+word[:3])
rotary('pressure-mode',305,-231,[(45,'AUTO'),(0,'ALTN'),(-45,'MAN')])
dial('outflow',305,-144,14,'VALVE')

outline=[(-344,-309),(-188,-370),(188,-370),(344,-309),(344,-277),(-344,-277)]
loft('Panel',[[(x,y,z) for x,y in outline] for z in (-34,0)])
for xx in (-328,-293,-192,-115,-64,68,115,175,293,328): stud(xx,-286)
for xx,name in [(-49,'1'),(57,'2')]:
    rotary('eng-start-'+name,xx,-319,[(45,'GRD'),(0,'OFF'),(-45,'CONT'),(-90,'FLT')],mark_positions=True)
    mark('eng-start-'+name,name,xx,-346,h=5.3)
mark('engine-start','ENGINE START',4,-287,h=4.95)
lever('ign',4,-316)
mark('ign-l','IGN L',-10,-326)
mark('ign-r','IGN R',20,-326)
mark('ign-both','BOTH',4,-303)
for i,(xx,text,name) in enumerate([(-250,'L','landing-l'),(-220,'R','landing-r'),(-174,'L','turnoff-l'),(-147,'R','turnoff-r'),
    (-117,'TAXI','taxi'),(-89,'APU','apu'),(117,'LOGO','logo'),(153,'POSITION','position'),(188,'ANTI COLL','beacon'),(223,'WING','wing'),(255,'WHEEL','wheel-light')]):
    lever(name,xx,-310,tilt=-.37)
    mark(name,text,xx,-297)
    if name=='apu':
        mark('apu-off','OFF',xx-9.5,-302,h=4.17,w=7.4)
        mark('apu-on','ON',xx-9.5,-311,h=4.17)
    else: ink('ON',xx,-324)
mark('landing','LANDING',-235,-288,h=4.66)
mark('turnoff','RUNWAY TURNOFF',-160,-287,h=4.25)
mark('apu-start','START',-89,-325)
for xx in (-103,-73,89):
    line(xx,-289,xx,-355,.05,.7)
