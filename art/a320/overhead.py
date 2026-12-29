"""前顶板局部坐标。右为 +X，机尾为 +Y，朝座位为 +Z，面板正面在 z=0。"""

box('Lining',0,316,-31,735,1360,106,39,15)
box('Seal',0,319,-16,659,1259,40,16,5)
box('Rail',0,320,-8.1,640,1254,12,10,4)
for x in (-322,322):
    box('Trim',x,318,3,12,1240,26,4,2)
    for y in range(-269,940,89):
        screw(x,y,3,3.67)
for x,w in [(-241,151),(241,151),(0,330)]:
    for y,h in [(411,178),(627,233),(847,202)]:
        fascia(x,y,w,h)
    for y in (358,390,422,454):
        for dx in range(-int(w/2)+23,int(w/2)-20,18):
            disk('Gap',x+dx,y,1,6.7,1.8)
            disk('Oxide',x+dx,y,4,5.2,4)

# 两只电瓶密排，外电在 BUS TIE 与 GEN 2 之间。
fascia(0,0,330,104,mat='ElecPlate')
for sign,n in [(-1,'1'),(1,'2')]:
    for j,c in enumerate('ELEC'):
        ink(c,sign*157,11-j*7,0,5.6)
    x=sign*43
    box('Seal',x,27,2,34,19,4,2.2,.74)
    box('Lens',x,27,2.45,31.4,16.3,1.34,1.4,.6)
    node=moving('Voltage'+n,'Legend',x,27,2.7)
    ink('26.5' if sign<0 else '26.4',x-3,27,2.7,10,21,node)
    ink('V',x+10.8,28,2.7,6,5,node)
    x=sign*97
    route(x,11,x,41)
    route(x,-12,x,5)
    route(x,-10,x+sign*11,-10)
    route(x+sign*11,-10,x+sign*11,-24)
    group_label(x,44,'DC '+n+' BUS',27)
    group_label(x,8,'AC '+n+' BUS',22)
    route(x,-31,sign*130,-31)
    route(x,-10,sign*11,-10)
    route(sign*86,8,sign*21,8)
    guard(sign*130,-32,name='idg-'+n)
    mark('idg-'+n,'IDG '+n,sign*130,-17,0,4.15)
    push(x,-32,name='gen-'+n)
    mark('gen-'+n,'GEN '+n,x,-17,0,4.15)
    ink('FAULT',x,-28,4.26,4.35,15,child('gen-'+n,'Fault','Legend'))
group_label(0,8,'AC ESS BUS',42)
for x,y,text in [(-131,31,'COMMERCIAL'),(-131,1,'GALY & CAB'),(74,17,'AC ESS FEED'),(-40,-32,'APU GEN'),(0,-22,'BUS TIE')]:
    name=text.lower().replace(' ','-').replace('&','and')
    push(x,y,name=name)
    mark(name,text,x,y+14.8,0,4.35,23 if x==74 else 32)
for x,name in [(-11,'bat-1'),(11,'bat-2')]:
    push(x,27,0,name)
for x in (-74,89):
    stud(x,25)
stud(-60,-32)
push(40,-32,0,'ext-pwr')
rename('Legend','ElecLegend')

fascia(0,84,330,64)
for x,name in [(-97,'L TK PUMPS'),(-51,'CTR TK'),(97,'R TK PUMPS')]:
    group_label(x,105,name,37)
for x in (-111,-83,83,111):
    route(x,75,x,94)
route(-111,94,111,94)
for x,t in [(-111,'1'),(-83,'2'),(-27,'L XFR'),(0,'MODE SEL'),(27,'R XFR'),(83,'1'),(111,'2')]:
    name={-111:'fuel-l1',-83:'fuel-l2',83:'fuel-r1',111:'fuel-r2',-27:'xfr-l',27:'xfr-r',0:'fuel-mode'}[x]
    push(x,72,name=name)
    mark(name,t,x+4 if abs(x)>80 else x,87,0,4.1,23)
push(0,107,name='fuel-feed',side=16)
mark('fuel-feed','X FEED',22,108,0,4,18)
for sign in (-1,1):
    for j,c in enumerate('FUEL'):
        ink(c,157*sign,93-j*6,0,4.8)

fascia(0,151,330,70)
for x,t in [(-96,'GREEN'),(0,'BLUE'),(96,'YELLOW')]:
    route(x,132,x,171)
    group_label(x,176,t)
route(-96,163,96,163)
for x,y,t in [(-96,132,'ENG 1 PUMP'),(-44,132,'RAT MAN ON'),(0,132,'ELEC PUMP'),(49,152,'PTU'),(96,132,'ENG 2 PUMP'),(130,132,'ELEC PUMP')]:
    name={-96:'hyd-1',96:'hyd-2',-44:'rat',0:'elec-pump-blue',49:'hyd-ptu',130:'elec-pump-yellow'}[x]
    (guard if x==-44 else push)(x,y,name=name)
    mark(name,t,x,y+15,0,4,31)
for sign in (-1,1):
    for j,c in enumerate('HYD'):
        ink(c,157*sign,159-j*6,0,4.8)

fascia(0,253,330,134)
for x,t in [(-97,'ENG 1'),(0,'APU'),(97,'ENG 2')]:
    ink(t,x,286,0,7)
    box('Gap',x,246,4,57,52,5,5,1.4)
    box('Red',x,246,9,52,45,6,4,2)
    box(moving('fire-'+str(x+97),'Burgundy',x,246,16),x,246,16,47,32,10,4,2)
    for dx in (-26,26):
        box('Red',x+dx,245,21,4,45,17)
    box('Red',x,267,20,54,5,14)
    ink('FIRE',x,250,16,7)
    ink('PUSH',x,238,16,4)
    disk('Seal',x,205,2,7,4)
    disk('Cap',x,205,6,5,5)
    ink('TEST',x+16,205,0,4)
for x in (-134,-60,60,134,-26):
    push(x,205 if x==-26 else 278,side=16)
    ink('AGENT',x,217 if x==-26 else 290,0,4)
for sign in (-1,1):
    for j,c in enumerate('FIRE'):
        ink(c,157*sign,267-j*7,0,5.1)

fascia(0,-107,330,110)
for x,t in [(-129,'PACK FLOW'),(-48,'COCKPIT'),(0,'FWD CABIN'),(48,'AFT CABIN')]:
    knob(x,-81,0,11,'air-'+str(x+129))
    ink(t,x,-61,0,4.5)
    arc(x,-81,0,17,.17,2.97)
for x,t in [(-91,'PACK 1'),(91,'PACK 2')]:
    route(x,-138,x,-103)
    group_label(x,-103,t)
route(-91,-112,91,-112)
for x,y,t in [(-133,-115,'PACK 1'),(133,-115,'PACK 2'),(-91,-142,'ENG 1 BLEED'),(91,-142,'ENG 2 BLEED'),(0,-142,'APU BLEED'),(128,-75,'HOT AIR')]:
    name={-133:'pack-1',133:'pack-2',-91:'eng-bleed-1',91:'eng-bleed-2',0:'apu-bleed',128:'air-hot'}[x]
    push(x,y,name=name)
    mark(name,t,x,y+15,0,4.6,36)
guard(-43,-142,name='ram-air')
mark('ram-air','RAM AIR',-43,-127)
knob(43,-142,0,10,'x-bleed')
mark('x-bleed','X BLEED',43,-119)
ink('SHUT   AUTO   OPEN',43,-126,0,3.2,43)
for k in (-48,0,48):
    ink('COLD',k-16,-93,0,3.2)
    ink('HOT',k+16,-93,0,3.2)
for dx,t in [(-17,'LO'),(0,'NORM'),(17,'HI')]:
    ink(t,-129+dx,-71 if dx else -66,0,3.2)
for sign in (-1,1):
    for j,c in enumerate('AIR COND'):
        ink(c,157*sign,-77-j*8,0,5.1)

fascia(0,-184,330,44)
for x,t in [(-132,'WING'),(-89,'ENG 1'),(-63,'ENG 2'),(-27,'PROBE/WINDOW HEAT'),(54,'MODE SEL'),(133,'DITCHING')]:
    (guard if x==133 else push)(x,-189,name='ice-'+str(x+132))
    ink(t,x,-174,0,3.75,33)
ink('ANTI ICE',-92,-167)
ink('CABIN PRESS',78,-167)
for x in (-46,-5):
    line(x,-164,x,-203,0)
toggle(20,-189,0,'ice-vs')
ink('MAN V/S CTL',20,-174)
knob(93,-189,0,9,'ice-elev')
ink('LDG ELEV',93,-174)
for x,w in [(-91,148),(0,34),(91,148)]:
    fascia(x,-258,w,104)
for y,t,name in [(-237,'MASTER SW','apu-master'),(-285,'START','apu-start')]:
    push(0,y,name=name)
    mark(name,t,0,y+15,0,4.2,24)
ink('APU',0,-213,0,4.1,9)
for sign,title in [(-1,'EXT LT'),(1,'INT LT')]:
    ink(title,sign*91,-212,0,4.8)
    for j,(t,name,ends) in enumerate([
        ('STROBE','strobe','ON OFF'),('BEACON','beacon','ON OFF'),('WING','wing-lt','ON OFF'),('NAV & LOGO','nav-logo','2 OFF'),
        ('RWY TURN OFF','rwy','ON OFF'),('LAND L','land-l','ON RETRACT'),('LAND R','land-r','ON RETRACT'),('NOSE','nose','T.O OFF')
    ] if sign<0 else [
        ('OVHD INTEG','integ','BRT OFF'),('ICE IND','ice-lt','ON OFF'),('DOME','dome','BRT OFF'),('ANN LT','ann-lt','TEST DIM'),
        ('SEAT BELTS','seat-belts','ON OFF'),('NO SMOKING','smoking','ON OFF'),('EMER EXIT','emergency','ON OFF'),('EXIT LT','exit','ON OFF')
    ]):
        x=sign*91+((j%4)-1.5)*31
        y=-244-(j//4)*43
        mark(name,t,x,y+19,0,4,27)
        ink(ends.split()[0],x,y+12,0,3.6)
        ink(ends.split()[1],x,y-14,0,3.6)
        if name=='integ':
            knob(x,y,0,8.4,name)
        elif name=='emergency':
            push(x,y,name=name,side=17)
        else:
            toggle(x,y,0,name)
        if name.startswith('land'):
            box(child(name,'Tip','Knob'),x,y-7.5,19,14,6,6,1.6,.5)

# 左列 1、3、2。OFF 和 ATT 分列 NAV 两侧。
fascia(-241,245,151,150)
ink('ADIRS',-241,313,0,5.3)
for j,n in enumerate(['1','3','2']):
    x=-241+(j-1)*42
    for y in (186,279):
        push(x,y,name=('adr-' if y<200 else 'ir-')+n)
        ink(('ADR ' if y<200 else 'IR ')+n,x,y+15)
    knob(x,233,0,11,'adirs-'+n)
    mark('adirs-'+n,'NAV',x,253,0,4.3)
    arc(x,233,0,15,.3,2.85)
    ink('OFF',x-15,246,0,3.6)
    ink('ATT',x+15,246,0,3.6)
fascia(241,241,151,158)
for sign,titles in [(-1,[
    ('FLT CTL',['ELAC 1','SEC 1','FAC 1']),('EVAC',['COMMAND','HORN','CAPT']),
    ('EMER ELEC PWR',['EMER GEN','TEST','GEN 1 LINE','RAT']),
    ('GPWS',['TERR','SYS','G/S MODE','FLAP MODE','LDG FLAP']),
    ('RCDR',['GND CTL','CVR ERASE','CVR TEST']),('OXYGEN',['MASK MAN','CREW SUPPLY','TMR RESET']),
    ('CALLS',['MECH','FWD','AFT','EMER']),('WIPER',['RAIN RPLNT','WIPER'])
]),(1,[
    ('FLT CTL',['SEC 2','SEC 3','FAC 2','ELAC 2']),('',[]),
    ('CARGO SMOKE',['FWD','TEST','AFT']),('VENTILATION',['BLOWER','EXTRACT','CAB FANS']),
    ('ENG MAN START',['ENG 1','ENG 2']),('WIPER',['WIPER','RAIN RPLNT'])
])]:
    x=241*sign
    top=170 if sign<0 else 162
    for j,(title,labels) in enumerate(titles):
        h=(top+304)/len(titles)
        y=top-h*(j+.5)
        fascia(x,y,151,h)
        if not title: continue
        ink(title,x,y+h/2-6,0,5)
        for i,label in enumerate(labels):
            a=x+(i-(len(labels)-1)/2)*min(48,127/len(labels))
            name=('left-' if sign<0 else 'right-')+str(j+1)+'-'+str(i+1)
            if label=='WIPER':
                knob(a,y-7,0,10,name)
                arc(a,y-7,0,14,.4,2.74)
                ink('OFF   SLOW   FAST',a,y+12,0,3.2)
                continue
            if label in ('MASK MAN','EMER','RAT','GEN 1 LINE') or title=='ENG MAN START':
                guard(a,y-7,name=name)
            elif label in ('MECH','FWD','AFT','RAIN RPLNT','CVR ERASE','CVR TEST','HORN','TEST'):
                key(a,y-7,0,13,13,'',name,True)
            elif label=='CAPT':
                toggle(a,y-7,0,name)
            else:
                push(a,y-7,name=name)
            mark(name,label,a,y+9,0,4,26)
# 后顶板断路器组、护栏和标牌均有高度。
for x,w in [(-241,151),(241,151),(0,330)]:
    for y in [546,761]:
        for j in range(5):
            b=y+j*35
            for k in range(int((w-22)/22)):
                a=x-w/2+23+k*22
                disk('Seal',a,b,1.1,6.7,2,12)
                disk('Cap',a,b,6,5.7,6,14)
                disk('Trim',a,b,6.4,3.8,1,12)
            line(x-w/2+18,b-11,x+w/2-18,b-11,0)
for x in (-348,348):
    bar('GlarePad',(x,-219,31),(x,239,31),12,18)
    for y in (-218,238):
        bar('GlarePad',(x,y,-48),(x,y,31),12,18)
rename('Legend','TopLegend')
# 大块顶棚沿同一倾角退至顶板背面，不遮住 FIRE 与 HYD。
box('Lining',0,320,-118,2520,1330,90,45,12)
for sign in (-1,1):
    for x in (452,794,1118):
        box('Lining',x*sign,312,-83,319,1220,42,32,11)
        box('Rail',x*sign,312,-82,4,1211,26)
