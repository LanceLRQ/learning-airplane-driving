"""P7 遮光板、双 EFIS 与中部 MCP。"""
z=-599
box('Seal',0,-94,z-15,994,113,156,9,3)
fascia(0,-94,497,102,z,'PanelFace')
for x,name,text,width in [(-214,'course','COURSE',43),(-119,'speed','IAS/MACH',51),
                           (-46,'heading','HEADING',38),(34,'altitude','ALTITUDE',51),
                           (101,'vs','VERT SPEED',59),(216,'right-course','COURSE',44)]:
    window(name+'Window',x,-77,z,width,16)
    mark(name,text,x,-60,z,h=4.58)
    if name=='vs':
        mark('vs-dn','DN',94,-99,z,h=4.52)
        mark('vs-up','UP',94,-123,z,h=4.52)
        box('Gap',110,-111,z+1.6,15,38,4,6,1.4)
        axle(moving(name,'Knob',110,-111,z),110,-111,z,[(-6,16.3),(6,16.3)],42)
        # 背侧也要有防滑齿，滚动后仍露出完整纹路。复用原有随动网格。
        for i in range(-5,21):
            a=i*pi/13
            grip=child('vs','Grip'+str(i),'Cap') if i<=5 else 'vsGrip0'
            axle(grip,110,-111+16.2*sin(a),z+16.2*cos(a),[(-5,.61),(5,.61)],8)
    else:
        if name=='heading':
            lathe(moving('bank','Guard',x,-105,z),x,-105,[(z+.1,13),(z+4.1,13),(z+4.7,12)],48,.65)
        knob(x,-105,z,10.3,name)
for x,y,word,name in [(-198,-128,'F/D','fd'),(-164,-77,'A/T ARM','at-arm'),(200,-128,'F/D','right-fd')]:
    mark(name,word,x,y+13,z,h=4.5)
    lever(name,x,y,z,tilt=.39,short=True)
box('Seal',-179,-77,z+.76,9,6,.92,1,.34)
box(moving('at-armLamp','Lens',-179,-77,z+1),-179,-77,z+1,7,4,.65)
for name,x,y,word in [('n1',-163,-128,'N1'),('speed-mode',-141,-128,'SPEED'),('change',-80,-128,'LVL|CHG'),
    ('hdg-sel',-44,-128,'HDG|SEL'),('vnav',-81,-77,'VNAV'),('lnav',-5,-77,'LNAV'),('loc',-5,-103,'VOR|LOC'),
    ('app',-5,-128,'APP'),('alt-hld',31,-128,'ALT|HLD'),('vs-mode',69,-128,'V/S'),
    ('cmd-a',151,-80,'CMD'),('cmd-b',178,-80,'CMD'),('cws-a',151,-105,'CWS'),('cws-b',178,-105,'CWS')]:
    key(x,y,z,18,17,'',name)
    for i,t in enumerate(word.split('|')):
        ink(t,x,y+(.5*(word.count('|'))-i)*4.32-2,z+3.15,4.28,16,child(name,'Legend'+str(i),'Legend'))
    box(child(name,'Annunciator','Lens'),x,y+4.7,z+3.27,13,2.8,.52)
mark('cmd','A/P ENGAGE',165,-58,z,h=4.48)
mark('cmd-a','A',150,-65,z,h=4.15)
mark('cmd-b','B',178,-65,z,h=4.15)
mark('disengage','DISENGAGE',165,-121,z,h=4.54)
box('Seal',165,-134,z+2,48,16,4,2,.64)
box(moving('disengagePlate','Warning',165,-134,z+2.2),165,-134,z+2.2,40,8,1,.53,.21)
box(moving('disengage','Handle',165,-134,z+5),165,-134,z+8,43,10,8,1.75,.6)
for dy in (-2.5,0,2.5):
    box('disengage',165,-134+dy,z+8.64,38,1.1,1.3,.54,.43)
for x,name,t in [(-138,'co','C/O'),(-84,'spd-intv','SPD INTV'),(65,'alt-intv','ALT INTV')]:
    disk('Seal',x,-100,z+3,6,5)
    disk(moving(name,'Cap',x,-100,z+8),x,-100,z+8,5.64,6)
    mark(name,t,x,-90,z,h=4.1,w=22)
for d,prefix in [(-1,''),(1,'right-')]:
    x=d*313
    fascia(x,-94,126,102,z-1,'PanelFace')
    for dx,dy,word,name in [(-43,-77,'MINS','minimums'),(43,-77,'BARO','baro'),(-22,-108,'MODE','efis'),(22,-108,'RANGE','range')]:
        knob(x+dx,dy,z,9,prefix+name)
        mark(prefix+name,word,x+dx,dy+15,z,h=4.2)
    for dx,word,name in [(-13,'FPV','fpv'),(13,'MTRS','mtrs')]:
        mark(prefix+name,word,x+dx,-65,z,h=4.4)
        key(x+dx,-77,z,11,11,'',prefix+name,True)
    for i,text in enumerate(['WXR','STA','WPT','ARPT','DATA','POS','TERR']):
        key(x-45+i*15,-130,z,13.3,9,text,prefix+text.lower())
    for dx in (-48,48):
        lever(prefix+('vor1' if dx<0 else 'vor2'),x+dx,-108,z,short=True)
    for pos,color,t in [(477,'Red','FIRE|WARN'),(446,'Warning','MASTER|CAUTION')]:
        key(d*pos,-100,z-9,28,28,t,prefix+color,mat=color)
    box('Gap',d*403,-100,z-11,55,26,7,2,.53)
    for i,t in enumerate(['FLT CONT','ELEC','IRS','APU','FUEL','OVHT'] if d<0 else ['ANTI-ICE','ENG','HYD','OVERHEAD','DOORS','AIR COND']):
        ink(t,d*403+(i%2-.5)*26,-93-(i//2)*7,z-11,h=4.45,w=24)
