"""前排座椅。沿椅面曲率缝线，前后滑轨和安全带分件。"""
def seam(path,width=.9):
    vertices=[]
    for a,b in zip(path,path[1:]):
        a,b=Vector(a),Vector(b)
        tangent=(b-a).normalized()
        v=Vector((width/2,0,0))
        for i in range(int((b-a).length/6)):
            p=a+6*i*tangent
            q=p+4*tangent
            vertices.extend((p-v,q-v,q+v,p+v))
    add('Seam',vertices,[(i,i+1,i+2,i+3) for i in range(0,len(vertices),4)])

for s,prefix in [(-1,''),(1,'right-')]:
    x=s*593
    seat=moving(prefix+'seat','SeatCover',x,-682,-15)
    for k in (-1,1):
        a=x+k*158
        box('Seal',a,-1084,685,44,34,1084,6,3)
        box('Chrome',a,-1064,683,23,18,1056,4,2)
        box('Rail',a,-1047,477,42,32,592,6,2)
        for j in range(13):
            bar('Oxide',(a,-1062,639-j*62),(a,-1058,639-j*62),4,8)
        bar('Oxide',(a,-1043,378),(a,-810,-93),24)
        bar('Oxide',(a,-1043,-93),(a,-810,378),24)
        box('Lining',a,-879,379,55,199,487,17,8)
        box('Rail',a,-823,423,57,59,597,13,5)
        axle('Oxide',a,-824,95,[(-40,15),(40,15)])
        bar('Rail',(x+k*222,-681,193),(x+k*222,-475,186),17)
        box('Rail',x+k*237,-491,265,68,44,359,20,7)
        box('Leather',x+k*237,-464,269,70,44,367,21,9)
        for dx in (-33,33):
            bar('Harness',(x+k*237+dx,-472,-93),(x+k*237+dx,-472,264),2.8,8)
    box('Rail',x,-782,354,449,78,587,25,12)
    box('Leather',x,-755,303,469,100,520,44,14)

    # 截面在髋部下凹、侧垫加厚，在前唇收拢。
    bottom=[(-235,-715,181),(-222,-684,204),(-195,-661,220),(-149,-652,226),
            (-67,-658,229),(40,-671,229),(119,-675,227),(178,-668,220),(226,-697,201)]
    def top(dx,y,z):
        return y+max(0,(abs(dx)-135)*.19)+1.5*cos(dx*.047+z*.035)
    rings=[]
    for z,y,w in bottom:
        outline=[(-w+22,-770),(w-22,-770),(w,-749),(w,top(w,y,z)-22)]
        outline+=[(i*w/13,top(i*w/13,y,z)) for i in range(12,-13,-1)]
        outline.append((-w,top(w,y,z)-22))
        rings.append([(x+dx,v,z) for dx,v in outline])
    loft(seat,rings)
    for dx in range(-175,176,25):
        seam([(x+dx,top(dx,y,z)+1.5,z) for z,y,w in bottom])
    for k in (-1,1):
        for a,b in zip(bottom,bottom[1:]):
            bar('Leather',(x+k*a[2]*.91,top(a[2]*.91,a[1],a[0]),a[0]),
                (x+k*b[2]*.91,top(b[2]*.91,b[1],b[0]),b[0]),3,7)

    back=[(-716,182,189),(-640,196,227),(-512,218,226),(-385,221,221),
          (-228,244,221),(-123,256,228),(-62,269,197),(-32,279,163)]
    def face(dx,z):
        return z-max(0,(abs(dx)-123)*.41)+1.3*cos(dx*.03+z*.017)
    rings=[]
    for y,z,w in back:
        outline=[(-w+15,z+111),(w-15,z+111),(w,z+94),(w,face(w,z)+26)]
        outline+=[(i*w/13,face(i*w/13,z)) for i in range(12,-13,-1)]
        outline.append((-w,face(w,z)+26))
        rings.append([(x+dx,y,v) for dx,v in outline])
    loft(seat,rings)
    for dx in range(-150,151,25):
        seam([(x+dx,y,face(dx,z)-1.4) for y,z,w in back])
    for k in (-1,1):
        # 侧垫随椅背曲线收窄，外缘滚边压住两块面料的接缝。
        bolster=[(-608,212,46),(-591,200,62),(-573,201,69),(-512,211,76),(-385,214,76),
                 (-228,237,74),(-190,244,69),(-170,252,62),(-161,267,44)]
        loft('Leather',[[(x+k*202+u,y,z+v) for u,v in rect(w,124,w*.33,4)[::-1]]
                        for y,z,w in bolster])
        for (y,z,_),(b,c,_) in zip(bolster,bolster[1:]):
            bar('Harness',(x+k*202,y,z-62),(x+k*202,b,c-62),2.55,8)
        bar('Chrome',(x+k*68,-61,302),(x+k*68,84,302),11)
        # 弯折织带和露出的金属扣。
        box('Harness',x+k*112,-641,58,181,8,48,3,1)
        box('Chrome',x+k*62,-636,51,36,12,35,4,2)
        box('Harness',x+k*64,-632,45,19,8,23,2.6,.64)
        bar('Harness',(x+k*192,-645,25),(x+k*206,-727,25),11)
        loft('Harness',[[(x+k*112+dx,y,z-5+dy) for dx,dy in rect(47,9,2.5)[::-1]]
                        for y,z,w in back[1:]])
        box('Oxide',x+k*112,-546,206,65,56,12,4,2)
        box('Harness',x+k*112,-546,197,45,24,8)
    bar('Seal',(x,-649,31),(x,-623,31),38,32)
    bar('Oxide',(x,-626,31),(x,-617,31),26,32)
    bar('Harness',(x,-621,31),(x,-614,31),22,32)
    box('Leather',x,61,372,335,179,146,49,18)
    box('Harness',x,60,249,306,151,26,48,8)
    box('SeatCover',x,60,265,292,137,49,46,16)
    for i in range(-121,122,22):
        seam([(x+i,11,214),(x+i,110,214)])
