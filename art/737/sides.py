"""P21、P23 窗下侧台。机长侧有前轮转向手轮，另一侧不推定相同装机。"""
for d,prefix in [(-1,''),(1,'right-')]:
    x=d*871
    # 窗下卡槽、加强板和装配边条。
    for dz in (16,144):
        box('Rail',x+67*d,59,dz,11,386,11,4,1.5)
    for yy in (-133,251):
        box('Panel',x+66*d,yy,151,13,12,151,3,1)
    for j in range(4):
        box('Lining',x+76*d,60,35+j*29,7,371,2,1)
    box('Rail',x,-67,-6,167,743,637,28,8)
    box('Panel',x,-68,0,158,712,11,23,4)
    for i,(dx,y,t) in enumerate([(14,250,'MAP'),(-20,192,'CHART')]):
        xx=x+d*dx
        knob(xx,y,0,12,prefix+('map-light' if i==0 else 'chart-light'))
        ink(t,xx,y+20,h=4.71)
        ink('OFF',xx-17,y-11)
        ink('BRT',xx+17,y-11)
    fascia(x,77,135,136)
    box('Seal',x,80,3,107,89,6,5,1.2)
    box(moving(prefix+'mask','Rail',x,77,5),x,77,5,99,78,3,3,1)
    grip=child(prefix+'mask','Grip','Red')
    for xx in (x-29,x+29):
        box(grip,xx,80,14,13,49,11,4,1)
        box('Guard',xx,80,15,4,29,3,1.6)
    disk('Guard',x,83,17,18,12)
    disk('Chrome',x,83,20,12,5)
    bar('Gaiter',(x,77,20),(x-13,37,26),6)
    ink('CREW OXYGEN',x,133,h=4.7)
    ink('RESET / TEST',x,21,h=4.34)
    box('Seal',x,-37,3,127,58,6,12,2)
    box('Gap',x,-37,4,112,47,4,11,2)
    disk('Rail',x,-128,4,48,6,52)
    disk('Trim',x,-128,5,42,2,48)
    disk('Gap',x,-128,6,37,2,48)
    box('Rail',x,-284,6,140,180,8,6,1.7)
    for j in range(21):
        box('Seal',x,-207-7*j,9,111,3.6,6,1.7)
    for yy in (279,164,-4,-182,-369):
        for side in (-1,1): screw(x+side*61,yy,.5 if yy>-190 else 6,3.6)
# 窗下前段的半圆手轮与转角刻度。操作面朝上，留足左手位置。
x,y=-853,321
box('PanelFace',x,y,3,169,143,66,14,4)
disk('Seal',x,y,5,59,9,48)
arc(x,y,5,54,-pi*.45,pi*.45,2.1,n=32)
for j in range(-9,10):
    a=j*pi*.05
    line(x+47*cos(a),y+47*sin(a),x+54*cos(a),y+54*sin(a),5,1.35)
ink('L',x+16,y+41,5,5)
ink('R',x+16,y-41,5,5)
ink('0',x+42,y,5,5)
rim=moving('tiller','Guard',x,y,12)
disk(rim,x,y,34,21,37,36)
for d in [-1,1]: bar(rim,(x,y,25),(x-32,y+d*69,32),7,16)
points=[(x-81*cos(i*.054),y+81*sin(i*.054),32) for i in range(-22,23)]
loft(rim,[[(a-(12+.68*cos(1.6*i))*cos(t)*cos((i-22)*.054),b+12*cos(t)*sin((i-22)*.054),c+13*sin(t))
            for t in [j*pi/9 for j in range(18)]] for i,(a,b,c) in enumerate(points)])
