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
    group_label(x,8,'AC '+n+' BUS',26)
    route(x,-31,sign*130,-31)
    route(x,-10,sign*11,-10)
    route(sign*84,8,sign*21,8)
    guard(sign*130,-32)
    ink('IDG '+n,sign*130,-17,0,4.15)
    push(x,-32)
    ink('GEN '+n,x,-17,0,4.15)
    ink('FAULT',x,-28,4.26,4.35,15,'Fault')
group_label(0,8,'AC ESS BUS',42)
for x,y,text in [(-131,31,'COMMERCIAL'),(-131,1,'GALY & CAB'),(74,17,'AC ESS FEED'),(-40,-32,'APU GEN'),(0,-22,'BUS TIE')]:
    push(x,y)
    ink(text,x,y+14.8,0,4.35,23 if x==74 else 32)
for x,name in [(-11,'bat-1'),(11,'bat-2')]:
    push(x,27,0,name)
for x in (-74,89):
    stud(x,25)
stud(-60,-32)
push(40,-32,0,'ext-pwr')
rename('Legend','ElecLegend')
moving('Fault','Legend',0,0,0)

fascia(0,84,330,64)
for x,name in [(-97,'L TK PUMPS'),(-14,'CTR TK'),(97,'R TK PUMPS')]:
    group_label(x,108,name,44)
for x in (-111,-83,83,111):
    route(x,75,x,94)
route(-111,94,111,94)
for x,t in [(-111,'1'),(-83,'2'),(-27,'L XFR'),(0,'MODE SEL'),(27,'R XFR'),(83,'1'),(111,'2')]:
    push(x,72)
    ink(t,x+4 if abs(x)>80 else x,87,0,3.9,23)
for sign in (-1,1):
    for j,c in enumerate('FUEL'):
        ink(c,157*sign,93-j*6,0,4.8)

fascia(0,151,330,70)
for x,t in [(-96,'GREEN'),(0,'BLUE'),(96,'YELLOW')]:
    route(x,132,x,171)
    group_label(x,176,t)
route(-96,163,96,163)
for x,y,t in [(-96,132,'ENG 1 PUMP'),(-44,132,'RAT MAN ON'),(0,132,'ELEC PUMP'),(49,152,'PTU'),(96,132,'ENG 2 PUMP'),(130,132,'ELEC PUMP')]:
    if x==-44:
        guard(x,y)
    else:
        push(x,y)
    ink(t,x,y+15,0,3.9,31)
for sign in (-1,1):
    for j,c in enumerate('HYD'):
        ink(c,157*sign,159-j*6,0,4.8)

fascia(0,253,330,134)
for x,t in [(-97,'ENG 1'),(0,'APU'),(97,'ENG 2')]:
    ink(t,x,286,0,7)
    box('Gap',x,246,4,57,52,5,5,1.4)
    box('Red',x,246,9,52,45,6,4,2)
    box('Burgundy',x,246,16,47,32,10,4,2)
    for dx in (-26,26):
        box('Red',x+dx,245,21,4,45,17)
    box('Red',x,267,20,54,5,14)
    ink('FIRE',x,250,16,7)
    ink('PUSH',x,238,16,4)
    disk('Seal',x,205,2,7,4)
    disk('Cap',x,205,6,5,5)
    ink('TEST',x+16,205,0,4)
for x in (-134,-60,60,134,-26):
    push(x,213 if x==-26 else 272)
    ink('AGENT',x,228 if x==-26 else 287,0,4)
for sign in (-1,1):
    for j,c in enumerate('FIRE'):
        ink(c,157*sign,267-j*7,0,5.1)

fascia(0,-107,330,110)
for x,t in [(-129,'PACK FLOW'),(-48,'COCKPIT'),(0,'FWD CABIN'),(48,'AFT CABIN')]:
    knob(x,-81,0,11)
    ink(t,x,-61,0,4.5)
    arc(x,-81,0,17,.17,2.97)
for x,t in [(-91,'PACK 1'),(91,'PACK 2')]:
    route(x,-138,x,-103)
    group_label(x,-103,t)
route(-91,-112,91,-112)
for x,y,t in [(-133,-115,'ENG 1'),(133,-115,'ENG 2'),(-91,-142,'ENG 1 BLEED'),(91,-142,'ENG 2 BLEED'),(0,-142,'APU BLEED'),(128,-75,'HOT AIR')]:
    push(x,y)
    ink(t,x,y+15,0,4.4,36)
guard(-43,-142)
ink('RAM AIR',-43,-127)
knob(43,-142,0,10)
ink('X BLEED',43,-124)
for sign in (-1,1):
    for j,c in enumerate('AIR COND'):
        ink(c,157*sign,-77-j*8,0,5.1)

fascia(0,-184,330,44)
for x,t in [(-132,'WING'),(-70,'ENG 1'),(-43,'ENG 2'),(1,'PROBE/WINDOW HEAT'),(70,'MODE SEL'),(133,'DITCHING')]:
    push(x,-189)
    ink(t,x,-174,0,4.1,42)
knob(98,-189,0,9)
for x,w in [(-91,148),(0,34),(91,148)]:
    fascia(x,-258,w,104)
for y,t in [(-237,'MASTER SW'),(-285,'START')]:
    push(0,y)
    ink(t,0,y+15,0,3.9,25)
ink('APU',0,-212,0,4.8)
for sign,title in [(-1,'EXT LT'),(1,'INT LT')]:
    ink(title,sign*91,-212,0,4.6)
    for j,t in enumerate((['STROBE','BEACON','WING','NAV & LOGO','RWY TURN OFF','LAND L','LAND R','NOSE'] if sign<0 else
                          ['OVHD INTEG','DOME','ANN LT','ICE IND','SEAT BELTS','NO SMOKING','EMER EXIT','SIGNS'])):
        x=sign*91+((j%4)-1.5)*31
        y=-242-(j//4)*44
        ink(t,x,y+16,0,4,27)
        disk('Gap',x,y,1,10,2)
        disk('Oxide',x,y,3,8,3)
        lathe('Fastener',x,y,[(3,4.7),(7,4.3),(18,2.4),(23,3),(25,2.7)],16,tilt=.44)

for side in (-1,1):
    x=241*side
    if side<0:
        fascia(x,231,151,178)
        ink('ADIRS',x,309,0,5.3)
        for j in range(3):
            a=x+(j-1)*42
            for y in (171,268):
                push(a,y)
                ink(('ADR ' if y<200 else 'IR ')+str([1,3,2][j]),a,y+15)
            knob(a,218,0,11)
            ink('NAV',a,238)
        fascia(x,120,151,44)
        groups=['FLT CTL','EVAC','EMER ELEC PWR','GPWS','RCDR','OXYGEN','CALLS','WIPER']
        y=98
    else:
        fascia(x,180,151,280)
        groups=['FLT CTL','','CARGO SMOKE','VENTILATION','ENG MAN START','WIPER']
        y=40
    for title in groups:
        h=50 if side<0 else 57
        y-=h/2
        fascia(x,y,151,h)
        if title:
            ink(title,x,y+h/2-6,0,5)
            if title=='WIPER':
                knob(x,y-6,0,10)
            else:
                for dx in (-43,-14,15,44):
                    if title in ('OXYGEN','EMER ELEC PWR','CARGO SMOKE') and dx==44:
                        guard(x+dx,y-6)
                    else:
                        push(x+dx,y-6)
        y-=h/2
rename('Legend','TopLegend')
# 大块顶棚沿同一倾角退至顶板背面，不遮住 FIRE 与 HYD。
box('Lining',0,320,-118,2520,1330,90,45,12)
for sign in (-1,1):
    for x in (452,794,1118):
        box('Lining',x*sign,312,-83,319,1220,42,32,11)
        box('Rail',x*sign,312,-82,4,1211,26)
for node in list(geometry):
    if node not in coating and node!='ElecPlate':
        rename(node,'Top'+node)
for node in geometry:
    parents.setdefault(node,'Overhead')
