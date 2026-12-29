"""P5 前顶板的第二列。量测、备用电源、地面电源和双路转换汇流条。"""
x=-116
fascia(x,302,154,36)
fascia(x,182,154,204)
window('meters',x,239,1,105,54)
for xx,yy,text in [(-146,274,'DC AMPS'),(-89,274,'CPS FREQ'),(-151,206,'DC VOLTS'),
                   (-116,206,'AC AMPS'),(-81,206,'AC VOLTS')]:
    ink(text,xx,yy,0,4.8)
for xx,text,name in [(-154,'BAT|DISCHARGE','discharge'),(-128,'TR UNIT','tr-unit'),(-102,'ELEC','elec-fault')]:
    lamp(name,xx,190,text,0,24,11)
disk('Fastener',-75,190,1.6,7,2)
disk('Guard',-75,190,5,5.6,4)
ink('MAINT',-75,178)
line(-181,173,-51,173,.04,.83)
line(-121,173,-121,86,.04,.78)

rotary('dc-meter',-154,149,[(135,'STBY|PWR'),(90,'BAT|BUS'),(45,'BAT'),(0,'AUX BAT'),
                              (-45,'TR1'),(-90,'TR2'),(-135,'TR3'),(180,'TEST')],45)
rotary('ac-meter',-80,149,[(135,'STBY|PWR'),(90,'GRD|PWR'),(45,'GEN1'),(0,'APU GEN'),
                             (-45,'GEN2'),(-90,'INV'),(-135,'TEST')],90)
lever('bat',-154,108,short=True)
cover('bat-guard',-154,108)
mark('bat','BAT',-135,108,h=5.2)
ink('OFF',-135,120,h=4.7)
ink('ON',-135,96,h=4.7)
for xx,name,text in [(-103,'cab-util','CAB/UTIL'),(-70,'ife','IFE/PASS')]:
    lever(name,xx,108,tilt=.36,short=True)
    arc(xx,108,.03,11,0,2*pi)
    ink('OFF',xx+11,119)
    ink('ON',xx+11,98)
    ink(text,xx,92,h=4.45)
ink('SEAT',-70,88)
for xx,label,width in [(-151,'DC',46),(-83,'AC',58)]:
    ink(label,xx,84,h=4.65)
    for side in (-1,1):
        line(xx+side*6,84,xx+side*width/2,84,.1,.79)

fascia(x,26,154,108)
for side,d in [(1,-1),(2,1)]:
    xx=x+d*43
    lamp('drive-'+str(side),xx,45,'DRIVE')
    ink(str(side),xx,55,h=4.6)
    ink('DISCONNECT',xx,28,h=4.45)
    lever('disconnect-'+str(side),xx,4,tilt=-.31,short=True)
    cover('disconnect-'+str(side)+'Guard',xx,4,color='Red')
lamp('standby-off',x,59,'STANDBY|PWR OFF')
ink('STANDBY POWER',x,36,h=5)
lever('standby-switch',x,20,short=True)
cover('standby-power',x,20,horizontal=True)
for dx,text in [(-17,'BAT'),(0,'OFF'),(17,'AUTO')]:
    ink(text,x+dx,5,h=4.36)

# 蓝色可用灯在中立瞬动拨杆正上方，另设方向铭牌。ON/OFF 都可以独立指向。
box('Panel',x,-38,0,153,19,8)
for dx in (-68,68): stud(x+dx,-38)
fascia(x,-125,154,154)
lamp('ground-available',x,-56,'GRD POWER|AVAILABLE',0,26,12)
box('Backplate',x,-85,1.85,23,46,2,1.8,.36)
mark('grd-pwr','GRD',x,-65.6,1.93,5.08)
ink('PWR',x,-71.1,1.93,5.08,23,'grd-pwrLabel')
for name,label,y in [('grd-off','OFF',-77),('grd-on','ON',-104.35)]:
    plane(moving(name,'Legend',x,y,2.1),x,y,2.1,13,5.08,glyph(label))
lever('grd-pwr',x,-89,1.9)

# 暖色配电面板外缘有两道弧形凹口，实际固定件与铭牌分层。
border=[(-76,-201.5),(76,-201.5),(76,-94)]
for cx in (39,-39):
    for i in range(19):
        dx=30-i*60/18
        border.append((cx+dx,-94-16*(1-(dx/30)**2)**.63))
border.append((-76,-94))
loft('Bone',[[(x+dx,y,z) for dx,y in border] for z in (.15,1.1)])
for dx in (-68,68):
    for y in (-111,-194): screw(x+dx,y,1.1,3.52)
for dx in (-64,64): screw(x+dx,-90,0,2.18)

def printed(text,xx,yy,w,h=4.52):
    box('Backplate',xx,yy,1.32,w,h+.5,.25,.25,.07)
    ink(text,xx,yy,1.35,h,w-.5)
printed('BUS TRANSFER',x,-115,40,5.05)
lever('bus-switch',x,-129,1.1,short=True)
cover('bus-transfer',x,-129,1.1,horizontal=True)
for dx,text in [(-26,'OFF'),(26,'AUTO')]:
    for i,ch in enumerate(text):
        printed(ch,x+dx,-128+(len(text)-1-2*i)*2,4.5,3.95)

for side,d in [(1,-1),(2,1)]:
    xx=x+d*49
    for name,y,label in [('transfer-',-128,'TRANSFER|BUS OFF'),('source-',-141.6,'SOURCE|OFF'),('gen-off-',-155.2,'GEN OFF|BUS')]:
        lamp(name+str(side),xx,y,label,1.1,25,12.3)
    for a,b,c,e in [(x+d*36,-144,x+d*7,-144),(x+d*7,-144,x+d*7,-180),
                    (x+d*7,-180,x+d*21,-180),(xx,-161,xx,-181)]:
        box('Backplate',(a+c)/2,(b+e)/2,1.41,hypot(c-a,e-b)+2,4,.3,.32,.12,atan2(e-b,c-a))
        line(a,b,c,e,1.52,.95)
    lever('gen-'+str(side),xx,-180,1.52)
    lever('apu-gen-'+str(side),x+d*21,-180,1.52)
    # 从原电源近景观察，杆帽向下投影。编号移到对应外侧，避开两杆中立位。
    printed('GEN '+str(side),x+d*65,-180,17)
    printed('OFF',x+d*35,-172,13)
    printed('ON',x+d*35,-188,11)
lamp('apu-off-bus',x,-159,'APU GEN|OFF BUS',1.53)
printed('APU GEN',x,-192,26)
line(x-62,-195,x+62,-195,1.34,1.1)
printed('APU',x,-198.5,14,4.15)
