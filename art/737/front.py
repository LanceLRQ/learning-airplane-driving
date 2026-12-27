"""P1、P2、P3。4:3 矩形主屏分列备用仪表两侧，外侧屏与驾驶盘共轴。"""
box('PanelFace',0,-356,-765,1540,441,97,28,6)
box('GlarePad',0,-467,-732,1576,19,93,9,3)
for x,name in [(-568,'pfd'),(-220,'nd'),(220,'right-nd'),(568,'right-pfd')]:
    box('Seal',x,-310,-757,345,275,18,8,3)
    box('PanelFace',x,-310,-753,342,272,16,9,3)
    box('ScreenCase',x,-310,-747,331,258,19,10,3)
    box('Seal',x,-310,-740,315,239,13,6,1.58)
    box('Lens',x,-310,-739.35,309,232,4,3,.56)
    plane(moving(name,'Display',x,-310,-739),x,-310,-739,307,230)
    for dx in (-160,160):
        for dy in (-120,120):
            screw(x+dx,-310+dy,-747,2.2)
        for dy in (-76,76):
            box('Gap',x+dx,-310+dy,-746.9,2.7,36,.5,.85,.33)
    for dx in (-168,168):
        for dy in (-130,130): screw(x+dx,-310+dy,-753)
for x,d in [(-568,1),(568,-1)]:
    name='' if d==1 else 'right-'
    for i,t in enumerate(['A/P','A/T','FMC']):
        lamp(name+'reset-'+str(i),x+137*d+(i-1)*21,-158,t,-755,18.8,10.9)
    for i,text in enumerate(['SPEED BRAKE|ARMED','SPEED BRAKE|DO NOT ARM']):
        lamp(name+'spoiler-'+str(i),x+d*(221+i*35),-158,text,-755,33,12)
    x0=x+d*44
    for i in range(3):
        x1=x0+d*(i-1)*156
        fascia(x1,-524,156,91,-751,'PanelFace')
    disk('Rail',x-166*d,-519,-753,28,18)
    disk('Seal',x-166*d,-519,-748,24,11)
    disk('Gap',x-166*d,-519,-746,22,3)
    for i,t in enumerate(['SHOULDER','FOOT']):
        xx=x-106*d+i*36*d
        disk('Seal',xx,-520,-743,11,14)
        ink(t,xx,-519,-743,h=3.48)
    for dx,t,k in [(4,'MAIN PANEL','lights'),(90,'LOWER DU','lower'),(149,'BACKGROUND','background'),(224,'AFDS FLOOD','flood')]:
        xx=x+d*dx
        knob(xx,-501,-751,12,name+k)
        ink(t,xx,-482,-751,h=4.61)
        ink('OFF',xx-16,-511,-751)
    for dx,t in [(17,'OUTBD DU'),(78,'INBD DU')]:
        knob(x+d*dx,-546,-751,9,name+'brightness-'+str(dx))
        ink(t,x+d*dx,-531,-751,h=4.37)
    box('Rail',x,-692,-686,96,170,61,5,1.25)
    for i in range(15): box('Gap',x,-632-i*6,-685,81,3.3,4,.63)
    box('Rail',x,-757,-796,442,380,84,14,5)
    box('Gap',x,-773,-789,390,332,36,9,3)
    for dx in (-97,97):
        bar('Oxide',(x+dx,-825,-794),(x+dx,-772,-684),12)
        box('Seal',x+dx,-759,-644,89,127,29,9,4)
        box('Rail',x+dx,-759,-640,77,115,6,6,1.3)
        for i in range(11):
            box('Gap',x+dx,-811+i*10,-639,67,4.2,4,1.6,.5)
        axle('Oxide',x+dx,-827,-664,[(-47,11),(47,11)])
box('Rail',0,-745,-789,556,381,125,22,6)
for d in (-1,1):
    box('Rail',d*274,-755,-556,23,364,269,4,1)
    box('PanelFace',d*174,-528,-749,165,102,18,5,1)
    box('Seal',d*174,-526,-744,128,77,8,3,1)
    box('Lens',d*174,-526,-743,117,65,4,2,.6)
    for i in range(6):
        box('Gap',d*174-73,-554+i*11,-743,11,6,8,.7)
        box('Gap',d*174+73,-554+i*11,-743,11,6,8,.7)
box('PanelFace',0,-528,-749,176,102,18,5,1)
for i in range(3):
    knob((i-1)*46,-546,-747,9)
    ink(['FUEL FLOW','AUTO BRAKE','SELECTOR'][i],(i-1)*46,-517,-748,h=4.6)
for d in (-1,1):
    x=174*d
    for j in range(3):
        for i in range(9):
            box('Cap',x-56+i*14,-592-j*14,-734,12,11,6,1.7,.65)
    box('Rail',x,-613,-737,157,79,12,5,2)
    box('Seal',x,-666,-765,166,305,43,8,2)
box('PanelFace',0,-618,-738,177,85,15,4,1)

# 中间的设备竖列。
box('ScreenCase',0,-298,-746,93,308,27,7,2)
box('PanelFace',0,-298,-745,89,302,5,5,1)
box('ScreenCase',0,-180,-733,80,71,13,4,1)
window('isfd',0,-179,-732,54,53)
for i in range(5):
    key(-34,-158-i*10,-733,8,7,['+','-','APP','HP','RST'][i])
knob(32,-207,-732,5,'isfd-baro')
for xx,yy in [(0,-226),(-25,-245),(25,-245)]:
    lamp('gear-'+str(xx)+'Red',xx,yy,'GEAR',-745,23,8)
    lamp('gear-'+str(xx)+'Green',xx,yy-10,'DOWN',-745,23,8)
ink('LANDING GEAR',0,-267,-745,h=4.94)
box('Seal',-18,-334,-741,24,106,11,7,2)
box('Gap',-18,-334,-740,10,100,7,5,1)
ink('UP',-18,-274,-745,h=5.1)
ink('DN',-18,-396,-745,h=5.1)
lathe(moving('gear','Chrome',-18,-373,-740),-18,-373,[(-740,5),(-696,4)])
axle(child('gear','Wheel','Handle'),-18,-373,-693,[(-11,9),(-9,12),(9,12),(11,9)])
for i,t in enumerate(['FLAPS LIMIT','1    250','2    250','5    250','10   210','15   200','25   180','30   175','40   162']):
    ink(t,0,-404-4.69*i,-745,h=4.36)
for i,t in enumerate(['NOSE','WHEEL','STEERING']):
    ink(t,20,-294-i*5,-745,h=4.43)
lever('steering',21,-325,-745,tilt=-.29,short=True)
ink('NORM',21,-314,-745,h=4.2)
ink('ALT',21,-338,-745,h=4.2)

# 两侧驾驶盘下缘自然挡住部分显示，保留探身空间。
for x,prefix,d in [(-568,'',1),(568,'right-',-1)]:
    y,z=-365,-411
    name=moving(prefix+'wheel','Leather',x,y,z)
    bar('Seal',(x,-958,-550),(x,y-38,z-63),39,30)
    bar('Rail',(x,-712,-500),(x,y-29,z-66),34,30)
    lathe('Rail',x,y,[(-489,35),(-460,46),(-440,42)])
    lathe(name,x,y,[(-459,46),(-432,50),(-393,49),(-388,47)],34)
    for sign in (-1,1):
        profile=[(0,-25,0,19),(69,-24,0,16),(87,-22,2,15),(99,-17,4,15),
                 (109,-9,4,14),(116,6,7,14),(126,34,9,16),(131,60,11,17),
                 (131,79,12,15),(130,89,12,16),(127,106,12,16),(125,112,12,14)]
        rings=[]
        seq=profile if sign==1 else profile[::-1]
        for i,(dx,dy,dz,r) in enumerate(seq):
            x0,y0,*_=seq[max(0,i-1)]
            x1,y1,*_=seq[min(len(seq)-1,i+1)]
            a=atan2(y1-y0,sign*(x1-x0))
            rings.append([(x+sign*dx-r*sin(a)*cos(pi*j/12),y+dy+r*cos(a)*cos(pi*j/12),z+dz+r*sin(pi*j/12))
                          for j in range(24)])
        loft(name,rings)
        box(name,x+sign*127,y+110,z+31,36,42,32,7,2.1)
    face=child(name,'Pad','Seal')
    box(face,x,y+25,z+33,79,133,27,9,3)
    box(face,x,y+25,z+34.5,63,112,5,4,1.5)
    legend=child(name,'Mark','Legend')
    for i,t in enumerate(['TAKEOFF','FLAPS    SET','STAB TRIM','V SPEEDS','BEFORE LANDING','GEAR    DOWN','FLAPS   SET']):
        ink(t,x,y+52-10*i,z+34.6,4.98,49,legend)
    box(child(name,'Clip','Fastener'),x,y+72,z+38,68,9,6,2,1)
    for sign in (-1,1):
        for i in range(4):
            box(face,x+127*sign,y+98+i*5,z+33,24,2.7,4,1)
    lathe(child(name,'Marker','Warning'),x+d*33,y+60,[(z+31,4),(z+40,5),(z+41,4)])
    xx=x-127*d
    button=moving(prefix+'ap-disc','Red',xx+d*16,y+76,z+25)
    parents[button]=name
    bar(button,(xx+d*12,y+76,z+16),(xx+d*27,y+76,z+16),5.2)
    for n in range(2):
        knob=moving(prefix+'trim-'+str(n+1),'Cap',xx-6+n*12,y+111,z+32)
        parents[knob]=name
        box(knob,xx-6+n*12,y+111,z+36,10,23,12,2,1)
