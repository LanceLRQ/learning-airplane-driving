"""台体收窄后的水平段，操纵柄滑轨、停车制动及应急放轮。"""
box('Rail',0,-146,-7,424,308,86,6,2)
for x in (-207,-51,51,207):
    box('Trim',x,-145,0,4,290,12,1.2,.5)
for s,x,title,slug in [(-1,-78,'SPEED BRAKE','speed-brake'),(1,78,'FLAPS','flaps')]:
    fascia(s*130,-56,150,112)
    box('Gap',x,-56,1,14,97,2,7,1)
    box('Seal',x,-56,1.2,9,94,2,4,1)
    for i,t in enumerate(['RET','','1/2','','FULL'] if s<0 else ['0','1','2','3','FULL']):
        y=-17-i*20
        if t:
            ink(t,x+s*23,y,0,4.8,14)
        line(x+s*9,y,x+s*14,y,0)
        if s>0:
            box('Trim',x+8,y-5,4,6,6.4,6,1.8,.6)
    if s>0:
        for dx in (-13,13):
            box('Oxide',x+dx,-56,3,3,96,4)
    else:
        group_label(-116,-7,'GND SPLRS ARMED',56)
    mark(slug,title,s*156,-39,0,5.2)
    node=moving(slug,'Cap',x,-17,1)
    box(node,x,-17,46,7,16,47,2.1,.91)
    if s<0:
        loft(node,[[(x+dx,-17+dy,z) for dx,dy in rect(w,d,3)]
                   for z,w,d in [(38,11,12),(53,24,19),(60,24,20),(63,19,16)]])
        box(child(node,'Grip','Seal'),x,-17,63.4,16,12,3,3,1)
    else:
        box(node,x,-17,52,31,23,12,6,2.8)
        box(node,x,-17,59,36,29,11,8,3)
        box(child(node,'Latch','Trim'),x,-31,34,15,8,8,2,1)

fascia(0,-53.5,97,107)
ink('RUD TRIM',0,-40,0,4.5)
line(-43,-45,43,-45,0)
line(-43,-100,43,-100,0)
knob(20,-77,0,12,'rud-trim')
ink('NOSE L',5,-55,0,3.6)
ink('R',37,-55,0,4.2)
ink('0',20,-57)
window('rud-trim-read',-21,-62,0,28,11)
key(-21,-86,0,12,12,'','rud-trim-reset',True)
ink('RESET',-21,-76)
fascia(-130,-140,150,55)
ink('COCKPIT DOOR',-132,-121,0,4.6)
toggle(-140,-145,0,'door-lock')
for x,t in [(-178,'OPEN'),(-112,'FAULT')]:
    key(x,-145,0,15,14,t)
disk('Gap',-84,-145,2,9,3)
fascia(-130,-226,150,116)
fascia(130,-198,150,172)
box('Gap',130,-137,1,121,18,2)
box('Rail',130,-133,4,117,9,5)
box('Trim',130,-135,6,107,3,4)
box('Gap',130,-224,2,104,59,3,14,2)
box('Table',130,-222,4,94,52,4,11,2)
box('Seal',130,-244,9,65,13,8,4,1)
for x in (94,166):
    screw(x,-222,4)
    box('Oxide',x,-254,4,9,11,5)
fascia(0,-161,97,107)
line(-44,-122,44,-122,0)
ink('PARKING BRK',0,-130,0,5.2)
ink('PULL & TURN',-19,-152,0,3.6)
ink('OFF',-10,-192)
ink('ON',19,-146)
disk('Oxide',17,-172,2,15,4)
disk('Gap',17,-172,3,12,2)
lathe(moving('park-brk','Seal',17,-172,3),17,-172,[(2,8),(8,9),(30,8),(34,11)])
box('park-brk',17,-172,43,14,64,14,3,1.5)
plane(child('park-brk','Legend','Legend'),17,-172,43.12,54,8,glyph('PARK BRK'),-pi/2)
box(child('park-brk','Line','Pointer'),17,-148,43.34,8,1,1)
fascia(0,-251,97,73)
box('Gap',0,-253,1,51,58,3,8,1)
box(moving('gravity-gear','Burgundy',0,-247,0),0,-254,10,38,52,12,7,2)
box('Red',0,-284,11,47,13,15,5,2)
ink('GRAVITY',0,-244,10,5)
ink('GEAR',0,-251,10,5)
ink('EXTN',0,-258,10,5)
ink('PULL',0,-270,10,4)
for s in (-1,1):
    box('Leather',s*118,-293,2,176,16,23,5,2)
