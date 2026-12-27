"""后顶板。由前板向后看时，机头方向仍在画面下边。"""
box('Rail',0,0,-8,722,383,56,10,3)
box('Gap',0,0,-5,697,378,9,4,1)
for d in (-1,1):
    box('Roof',d*368,0,-18,33,397,56,14,3)
    box('Rail',d*352,0,4,9,372,26,4,1)
fascia(0,172,692,33)
for x,rows in [(-270,[155,22,-42,-116]),(-116,[155,111,-12,-116]),
               (116,[155,35,-33,-116]),(270,[155,98,35,-33,-81,-116])]:
    for y0,y1 in zip(rows,rows[1:]): fascia(x,(y0+y1)/2,154,y0-y1)
fascia(0,-153,692,73)
fascia(0,18,78,274)
lever('service',0,-33,short=True)
ink('SERVICE',0,-14)
ink('INTERPHONE',0,-19)
ink('ON',13,-33)
ink('DOME WHITE',0,-136,h=4.9)
lever('dome',0,-156)
ink('DIM',0,-144)
ink('OFF',17,-156)
ink('BRIGHT',0,-171)
cover('elt',-237,-9)
lamp('elt-light',-295,-9,'ELT')
ink('ELT',-270,12,h=4.6)
ink('ARM',-256,0)
ink('ON',-256,-17)
ink('LE DEVICES',-270,-52,h=4.75)
for d in (-1,1):
    for j in range(5):
        for i in range(2):
            xx=-270+d*(9+j*11)
            yy=-80+5*j-11*i
            box('Seal',xx,yy,1,10,10,2)
            box('Lens',xx,yy,1.4,8,8,1)
        ink(str(j+1 if d<0 else j+6),xx,yy-10,0,3.75)
ink('TRANSIT',-315,-104)
ink('FULL EXT',-225,-104)
cover('elevator-jam',-243,-153)
lamp('elevator-jam-light',-291,-157,'ON')
ink('ELEVATOR JAM',-291,-139)
ink('LANDING ASSIST',-291,-144)
lamp('maint',-177,-158,'MAINT')
# IRS 显示、数字键和两组独立四挡方式选择器。
ink('IRS DISPLAY',-116,101,h=4.55)
window('irs-display',-116,88,0,109,14)
for i,t in enumerate(['1','2','3','4','5','6','7','8','9','CLR','0','ENT']):
    key(-103+i%3*15,60-i//3*15,0,12,12,t,'irs-key-'+str(i))
rotary('irs-data',-154,50,[(75,'TEST'),(38,'TK/GS'),(0,'PPOS'),(-38,'WIND'),(-75,'HDG')],r=7)
ink('SYS DSPL',-154,24)
lever('irs-source',-154,10,short=True)
for i,t in enumerate(['ISDU','GPS','IRS']):
    lamp('irs-source-'+str(i),-162+i*34,-26,t)
for i,x in enumerate((-150,-82)):
    n=str(i+1)
    for j,t in enumerate(['ALIGN','ON DC','FAULT','DC FAIL']):
        lamp('irs-'+n+'-'+str(j),x-14+28*(j%2),-47-14*(j//2),t)
    rotary('irs-mode-'+n,x,-92,[(46,'OFF'),(0,'ALIGN'),(-44,'NAV'),(-89,'ATT')],46,r=8)
ink('L    IRS    R',-116,-108,h=4.23)
# 观察员音频板、发动机电子控制与氧气压力表。
for j,t in enumerate(['VHF 1','VHF 2','VHF 3','HF 1','HF 2','FLT','SVC','PA']):
    x=63+j*15
    ink(t,x,142,h=3.51,w=13)
    key(x,130,0,11,13,'-',mat='Guard')
    for y in (110,88):
        disk('Gap',x,y,1,6.5,2,16)
        disk('Knob',x,y,8,5.5,8,16)
        disk('Lens',x,y,8.5,2,.7,12)
for x in (63,78,115,155,170): knob(x,55,0,5)
ink('SPKR',115,69)
for i,d in enumerate([-1,1]):
    x=116+21*d
    lamp('reverser-'+str(i),x,22,'REVERSER')
    lever('eec-'+str(i),x,-9,short=True)
    ink('EEC',x,6)
    for j,t in enumerate(['ENGINE|CONTROL','ALTN']):
        lamp('eec-'+str(i)+'-'+str(j),116+54*d,2-15*j,t)
ink('ENGINE',116,13,h=4.4)
ink('CREW',81,-44)
ink('OXYGEN',81,-49)
disk('Seal',81,-79,3,25,5,40)
disk('Gap',81,-79,4,22,2,40)
for i in range(36):
    a=(i*8-53)*pi/180
    line(81+21*cos(a),-79+21*sin(a),81+16*cos(a),-79+16*sin(a),4.1,.54)
box('Handle',86,-74,4.9,17,1.4,.5,angle=.81)
disk('Glass',81,-79,5.5,22,.4,40)
cover('pass-oxygen',166,-75)
ink('PASS OXYGEN',147,-43)
lamp('oxygen-light',132,-100,'PASS OXY|ON')
for i,t in enumerate(['LEFT GEAR','RIGHT GEAR','NOSE GEAR']):
    lamp('aft-gear-'+str(i),80+32*i if i<2 else 96,-135 if i<2 else -151,t,w=29)
box('Cap',270,0,.6,135,54,1,3,.83)
ink('FLIGHT RECORDER',239,18,.63)
cover('recorder',235,-7,1,horizontal=True)
ink('MACH',298,18,.63)
ink('AIRSPEED WARN',298,13,.63)
ink('STALL WARNING TEST',270,-43,h=4.7)
for j in range(2):
    for y,x in [(-10,285),(-64,248)]:
        key(x+33*j,y,1,10,10,str(j+1),'warning-'+str(y)+'-'+str(j),True)
