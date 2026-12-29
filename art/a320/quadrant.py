"""中央台双推力手柄、左右配平轮和后方发动机面板。"""
box('Rail',0,-341,-.91,213,370,9,4,1)
box('Panel',0,-180,1,214,40,8,3,1)
box('PanelFace',0,-324,2,154,252,7,6,1.8)
for y in (-169,-437):
    for x in (-68,68):
        screw(x,y,2)
# 同心弧形象限。配平轮在外侧，扇面包覆在两个推力杆根部。
cy,cz=-320,-104
def sector(node,x,width,r,lo,hi,depth,steps=44):
    loft(node,[[(x+dx,cy+d*sin(a),cz+d*cos(a))
                for dx,d in [(-width/2,r-depth),(-width/2,r),(width/2,r),(width/2,r-depth)]]
               for a in [lo+(hi-lo)*j/steps for j in range(steps+1)]])

for s,n,lr in [(-1,'1','l'),(1,'2','r')]:
    x=s*92
    box('Gap',x,cy,2,26,277,7,9,1)
    wheel=moving('trim-'+lr,'Cap',x,cy,cz)
    axle(wheel,x,cy,cz,[(-11,152),(-10,162),(-7,166),(6,166),(10,163),(11,155)],72)
    stripes=child(wheel,'Stripe','Pointer')
    for j in range(8):
        a=j*pi/4
        sector(stripes,x,11,166.36,a-.105,a+.105,1.2,8)
    sector('Panel',s*63,29,153,-.86,.86,48)
    sector('Bus',s*73,2.8,153.3,-.44,.29,.8,20)
    for j in range(-9,10):
        a=j*.071
        sector('Pointer',s*67,7 if j%2 else 4,153.3,a-.0024,a+.0024,.7,1)
    for j,t in [(-7,'DN'),(-4,'0'),(-1,'1'),(2,'2'),(5,'3'),(8,'UP')]:
        a=j*.071
        ink(t,s*58,cy+154*sin(a),cz+154*cos(a)+1.4,4.8)
    # 轮上白色短指针与固定刻度对齐，随轮转动。
    sector(child(wheel,'Tip','Pointer'),s*76,11,154,-.295,-.273,1.3,3)
    sector('Rail',s*25,47,149,-.826,.826,45)
    sector('Seal',s*25,18,149.6,-.79,.79,4)
    sector('Gap',s*25,11,149.9,-.78,.78,4)
    x=s*25
    node=moving('thrust-'+n,'Seal',x,cy,cz)
    loft(node,[[(x+dx,y+dy,z) for dx,dy in rect(w,d,4)]
               for y,z,w,d in [(cy-41,19,13,41),(cy-47,75,13,44),(cy-60,102,34,56),
                               (cy-68,138,38,49),(cy-70,147,37,32)]])
    axle(node,x,cy-71,143,[(-24,16),(-22,20),(21,20),(24,16)],44)
    collar=child(node,'Collar','Cap')
    for dx in (-17,17):
        axle(collar,x+dx,cy-71,143,[(-2,20),(-1.2,20.7),(1.2,20.7),(2,20)],36)
    link=child(node,'Reverser','GlarePad')
    bar(link,(x,cy-49,94),(x,cy-23,131),7.8)
    box(link,x,cy-18,144,38,24,18,7,4)
    for j in range(-2,3):
        box(link,x,cy-18+j*3.3,144.53,27,1.61,1.3,.77,.56)
    button=moving('disc-'+n,'Red',s*51,cy-71,143)
    parents[button]=node
    axle(button,s*50,cy-71,143,[(-4.5,6),(-4.25,6.8),(-3,7.4),(3,7.4),(4.25,6.8),(4.5,6)])
    axle(child(node,'Pin','Oxide'),x,cy-34,111,[(-18,5),(-16,6),(16,6),(18,5)])
    for dx in (-11,11):
        bar('Oxide',(x+dx,cy-96,9),(x+dx,cy+95,9),1.8)

for j,t in enumerate(['TOGA','FLX MCT','CL','0','REV']):
    a=.70-j*.313
    ink(t,0,cy+153*sin(a),cz+153*cos(a)+1.6,4.72,17)
    for s in (-1,1):
        sector('Pointer',s*10,4,150.25,a-.004,a+.004,.8,1)

# 左右主开关各自带握片和铭牌。开关的长轴与点火选择器分开。
for s,n in [(-1,'1'),(1,'2')]:
    box('Panel',s*81,-486,0,49,79,12)
    for y in (-521,-455):
        screw(s*94,y,0)
fascia(0,-486,112,81)
for s,n in [(-1,'1'),(1,'2')]:
    x=s*31
    name='eng-'+n
    disk('Gap',x,-466,1,10,2)
    disk('Trim',x,-466,1.4,9,1)
    disk('Seal',x,-466,2,8.3,1.2)
    lathe(moving(name,'Oxide',x,-466,1),x,-466,[(1,6),(9,5),(19,3.5),(28,4.8)],20,tilt=.41)
    box(name,x,-477,32,21,14,8,2,1.2)
    ink('ENG '+n,x,-477,32,5,18,child(name,'Legend','Legend'))
    ink('MASTER',x,-453,0,4)
    ink('ON',x+s*14,-461,0,3.6)
    ink('OFF',x+s*14,-475,0,3.6)
    box('Seal',s*35,-503,1.5,20,21,3,1.6,.62)
    for dy in (-5,5):
        box('Lens',s*35,-503+dy,1.96,17,8.8,.7)
ink('ENG',0,-461,0,6)
knob(0,-506,0,10.4,'eng-mode')
for x,y,t in [(0,-486,'NORM'),(-16,-493,'CRANK'),(17,-493,'IGN/START')]:
    ink(t,x,y,0,3.55,18)
arc(0,-506,0,14,.4,2.75)
