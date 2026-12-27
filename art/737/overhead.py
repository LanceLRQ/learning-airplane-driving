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
        ink('BOTH',xx+d*17,yy+3)
        ink('ON '+('L' if d==-1 else 'R'),xx+d*17,yy-1)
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
    for j in range(ticks+1):
        a=(228-j*276/ticks)*pi/180
        d=(r-7 if j%5==0 else r-4)
        line(x+d*cos(a),y+d*sin(a),x+(r-1)*cos(a),y+(r-1)*sin(a),4,.53)
    ink(legend,x,y+r*.43,4,h=4.44)
    box(moving(name,'Handle',x,y,5),x+.22*r,y+.22*r,5.1,r*.82,2,1,.8,.36,pi/4)
    disk('Cap',x,y,5.7,3.8,2)
    disk('Glass',x,y,6.5,r-.4,.44,52)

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
            ink(key.upper(),xx,y+12,1.73)
    for y,t in [(-232,'OFF'),(-254,'ON'),(-266,str(side))]:
        box('Backplate',-270+d*43,y,1.43,12,5,.53)
        ink(t,-270+d*43,y,1.5)
rotary('crossfeed',-270,-138,[],z=1.7)
for dx,text in [(-24,'CROSS'),(24,'FEED')]:
    box('Backplate',-270+dx,-124,1.44,20,5,.51)
    ink(text,-270+dx,-124,1.54)
box('Backplate',-270,-154,1.57,37,5,.52)
ink('FUEL PUMPS',-270,-154,1.62,h=4.5)
box('Backplate',-270,-201,1.51,15,5,.47)
ink('CTR',-270,-201,1.58)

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
ink('FASTEN BELTS',16,-72)
for xx,name,text in [(-17,'no-smoking','ATTEND'),(17,'seat-belts','GRD CALL')]:
    lever(name,xx,-90,tilt=-.36)
    ink(text,xx,-114)
    disk('Oxide',xx,-128,1,6,2)
    disk('Cap',xx,-128,9,5.4,8)
lamp('call',0,-147,'CALL')
ink('CABIN READY',0,-159)
disk('Cap',0,-168,4,5.3,5)

# 加温、液压与右侧气源。相邻件在供电课堂均只作实物参照。
ink('WINDOW HEAT',116,283,h=4.68)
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
ink('PROBE HEAT',116,224)
ink('WING ANTI-ICE',71,109)
ink('ENGINE ANTI-ICE',147,109)
for i,xx in enumerate((71,129,164)):
    lever('anti-ice-'+str(i),xx,92,tilt=-.36)
    lamp('ice-'+str(i),xx,123,'VALVE|OPEN')
    if i: lamp('ice-flag-'+str(i),xx,138,'COWL|ANTI-ICE')
ink('HYD PUMPS',116,29,h=4.62)
for i,xx in enumerate((65,99,133,167)):
    lamp('hyd-low-'+str(i),xx,55,'LOW|PRESSURE')
    ink(['ENG 1','ELEC 2','ELEC 1','ENG 2'][i],xx,38)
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
rotary('temp-source',300,244,[(60,'CONT CAB'),(0,'FWD'),(-60,'AFT')])
for i,xx in enumerate((223,270,317)):
    lamp('heat-'+str(i),xx,187,'ZONE|TEMP')
    rotary('temp-'+str(i),xx,137,[(65,'COLD'),(0,'AUTO'),(-65,'HOT')])
    ink(['CONT CAB','FWD CAB','AFT CAB'][i],xx,164)
dial('duct-press',270,64,25,'DUCT PRESS')
for i,d in [(1,-1),(2,1)]:
    xx=270+d*51
    for j,t in enumerate(['PACK','WING-BODY|OVERHEAT','BLEED']):
        lamp('bleed-flag-'+str(i)+'-'+str(j),xx,23-14*j,t)
    for name,yy in [('pack',-27),('bleed',-65)]:
        lever(name+'-'+str(i),xx,yy,tilt=.36)
        box('Backplate',xx+13,yy+8,.41,11,5,.8)
        ink('OFF',xx+13,yy+8,.46)
for name,yy in [('isolation',-27),('apu-bleed',-65)]:
    lever(name,270,yy,tilt=-.36)
    box('Backplate',270,yy+14,.4,52,5,.7)
    ink('ISOLATION VALVE' if yy==-27 else 'APU BLEED',270,yy+14,.53)
for i,text in enumerate(['AUTO FAIL','OFF SCHED|DESCENT','ALTN','MANUAL']):
    lamp('pressure-flag-'+str(i),222+i*32,-103,text)
for yy,word in [(-140,'FLT ALT'),(-215,'LAND ALT')]:
    window('alt-'+str(-yy),247,yy,0,50,15)
    ink(word,247,yy+13)
    knob(247,yy-20,0,9,'pressure-'+word[:3])
rotary('pressure-mode',305,-231,[(45,'AUTO'),(0,'ALTN'),(-45,'MAN')])
dial('outflow',305,-144,14,'VALVE')

outline=[(-344,-309),(-188,-370),(188,-370),(344,-309),(344,-277),(-344,-277)]
loft('Panel',[[(x,y,z) for x,y in outline] for z in (-34,0)])
for xx in (-328,-293,-181,-121,0,121,181,293,328): stud(xx,-290)
for xx,name in [(-49,'1'),(57,'2')]:
    rotary('eng-start-'+name,xx,-319,[(45,'GRD'),(0,'OFF'),(-45,'CONT'),(-90,'FLT')])
    ink(name,xx,-346,h=5.3)
ink('ENGINE START',4,-287,h=4.95)
lever('ign',4,-316)
ink('IGN L',-12,-315)
ink('IGN R',19,-315)
ink('BOTH',4,-303)
for i,(xx,text,name) in enumerate([(-250,'L','landing-l'),(-220,'R','landing-r'),(-174,'L','turnoff-l'),(-147,'R','turnoff-r'),
    (-117,'TAXI','taxi'),(-89,'APU','apu'),(117,'LOGO','logo'),(153,'POSITION','position'),(188,'ANTI COLL','beacon'),(223,'WING','wing'),(255,'WHEEL','wheel-light')]):
    lever(name,xx,-310,tilt=-.37)
    ink(text,xx,-297)
    ink('ON',xx,-324)
ink('LANDING',-235,-288,h=4.66)
ink('RUNWAY TURNOFF',-160,-287,h=4.25)
ink('START',-89,-332)
for xx in (-103,-73,89):
    line(xx,-289,xx,-355,.05,.7)
