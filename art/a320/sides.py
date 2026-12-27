"""两侧操纵台。俯视局部 +Y 向机头，+Z 向上。"""
for s,prefix in [(-1,''),(1,'right-')]:
    x=s*1019
    box('Lining',x,147,-12,282,946,523,42,13)
    box('Rail',x,148,1,277,937,20,38,7)
    box('Leather',x,148,5,272,931,10,36,5)
    box('Oxide',x,532,6,197,94,4,11,1.2)
    for j in range(12):
        box('Seal',x,498+j*6,7.3,151,2.8,2,1)
    for dx in (-89,89):
        for dy in (-34,34):
            screw(x+dx,532+dy,6)
    # 手轮的握柄在轴座外缘，侧杆的扳机、红钮和防尘套分别建模。
    a=s*1064
    disk('Seal',a,251,9,62,6)
    lathe('Rail',a,251,[(8,53),(19,48),(22,35),(37,31)])
    wheel=moving(prefix+'tiller','GlarePad',a,251,36)
    disk(wheel,a,251,49,34,14)
    for sign in (-1,1):
        bar(wheel,(a+sign*20,251,46),(a+sign*61,235,54),11)
        bar(wheel,(a+sign*61,235,54),(a+sign*73,193,64),12)
        bar(wheel,(a+sign*73,193,64),(a+sign*48,152,73),13)
    disk(child(wheel,'Button','Seal'),a,251,51,21,4)
    ink('N/W STRG',a,251,51,4.7,33)
    a=s*951
    box('Table',a,126,10,126,166,8,20,3)
    for dx in (-52,52):
        for dy in (-70,70):
            screw(a+dx,126+dy,10)
    bellows=[]
    for i in range(5):
        for j,d in [(0,5),(3,0),(5,1),(9,6)]:
            w=119-i*13-d
            bellows.append([(a+dx,126+dy,10+i*10+j) for dx,dy in rect(w,w*1.18,14,5)])
    loft('Gaiter',bellows)
    box('Seal',a,126,61,57,67,5,12,2)
    node=moving(prefix+'sidestick','Cap',a,126,57)
    # 握把从窄腰过渡到带拇指托的头部。
    loft(node,[[(a+s*off+u,b+v,z) for u,v in rect(w,h,r,6)] for z,off,b,w,h,r in [
        (57,0,126,36,43,11),(68,0,127,39,47,15),(76,0,128,38,43,14),
        (103,1,132,30,34,14),(134,3,137,32,39,14),(152,6,142,39,49,16),
        (159,1,140,54,55,16),(179,-2,140,57,54,16),(190,4,142,47,50,17),(194,6,143,36,39,15)]])
    box(child(node,'Trigger','Seal'),a,167,164,18,10,27,4,2)
    box(child(node,'Head','GlarePad'),a+6*s,142,196,32,36,9,13,4)
    for i in range(5):
        box(node,a+6*s,133+i*4,196.6,19,1.5,1.6)
    bar(node,(a-18*s,132,168),(a-24*s,113,179),11)
    red=moving(prefix+'ap-disc','Red',a-24*s,113,179)
    parents[red]=node
    bar(red,(a-24*s,113,179),(a-25*s,108,182),7,28)
    # 带杯槽及滑窗导轨的上层窗台。
    a=s*1148
    box('Roof',a,38,293,196,1078,76,39,8)
    box('Table',a,38,295,185,1068,9,32,4)
    box('Gap',s*1069,135,296,11,635,3,4,1)
    box('Chrome',s*1069,135,296.5,3,631,1.6,1)
    for y in (-148,411):
        screw(s*1103,y,296)
    disk('Seal',a,-94,297,45,3)
    disk('Gap',a,-94,298,36,3)
    lathe('Rail',a,-94,[(295,45),(300,46),(302,44),(302,38),(299,36)],44)
    box('Seal',a,338,308,105,84,14,7,2)
    box('Cap',a,338,319,18,122,18,8,3)
