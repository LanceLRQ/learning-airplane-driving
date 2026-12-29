"""P9 前电子台。双 CDU、行选择键及中部显示选择与制动装置。"""
box('Rail',0,1,-7,527,258,43,9,2.5)
box('PanelFace',0,0,-3,513,246,8,7,1.8)
# 下半部检修盖与左右 CDU 框分开固定。
box('Seal',0,-60,-2.5,205,119,2,4,.8)
box('Panel',0,-60,-1.2,201,115,3,3,.95)
for x in (-93,93):
    for y in (-109,-11): screw(x,y,-1.2)
for x,prefix in [(-180,''),(180,'right-')]:
    box('Seal',x,0,-.8,150,239,7,5,1.3)
    frame=moving(prefix+'cdu-frame','Panel',x,0,0)
    box(frame,x,0,0,148,237,6,5,1.8)
    box('Rail',x,57,1.1,144,110,5,4,1.5)
    box('Seal',x,58,2.3,109,104,4,4,1.2)
    window(prefix+'cdu',x,58,2.3,101,95)
    for d,suffix in [(-1,'l'),(1,'r')]:
        screw(x+d*69.5,-110,0,2.3)
        for y in (6,111):
            screw(x+d*66,y,1.55,3)
        for i in range(6):
            y=91-i*13.27
            name=prefix+'lsk-'+str(i+1)+suffix
            key(x+63*d,y,1.1,11.4,6.3,'-',name)
            line(x+56*d,y,x+52*d,y,2.4,.86)
            for offset in (-1.6,1.6):
                box(name,x+63*d,y+offset,4.46,7.1,.58,.8,.28,.19)
        box('Seal',x+d*68,-54,.85,9,56,2,2,.45)
        for j,t in enumerate(['FAIL','MSG'] if d<0 else ['OFST','DSPY']):
            for i,ch in enumerate(t):
                ink(ch,x+d*68,-34-i*4.63-j*25,.93,4.15)
    # 页键 LSK 与字母、圆形数字键的实际键帽独立运动。EXEC 指示不跟随键帽。
    for i,(code,word) in enumerate([
        ('init','INIT|REF'),('rte','RTE'),('dep','DEP|ARR'),('atc','ATC'),('vnav','VNAV'),
        ('fix','FIX'),('legs','LEGS'),('hold','HOLD'),('comm','FMC|COMM'),('prog','PROG'),
        ('menu','MENU'),('n1','N1|LIMIT'),('prev','PREV|PAGE'),('next','NEXT|PAGE')
    ]):
        dx,y=(i%5*21.6-52,-5-i//5*15.7) if i<10 else ((i%2)*18-54,-36-(i-10)//2*14.7)
        key(x+dx,y,0,18.4 if i<10 else 15.4,11.7,word,prefix+'cdu-'+code)
    knob(x+59,0,0,4.7,prefix+'cdu-brt')
    ink('BRT',x+68,-4,h=3.9,w=8.25)
    key(x+57,-20.7,0,17.5,10.6,'EXEC',prefix+'exec')
    box(moving(prefix+'exec-light','Lens',x+57,-12.6,.55),x+57,-12.6,.55,15,3.3,1,.42)
    for i,ch in enumerate('ABCDEFGHIJKLMNOPQRSTUVWXYZ'):
        key(x-15+i%5*18.1,-36.5-i//5*14.3,0,14.3,11.8,ch,prefix+'cdu-'+ch)
    for i,(name,text) in enumerate([('sp','SP'),('del','DEL'),('slash','/'),('clr','CLR')]):
        key(x+3.1+i*18.1,-108,0,14.3,11.8,text,prefix+'cdu-'+name)
    for i,ch in enumerate('123456789.0±'):
        suffix='dot' if ch=='.' else 'sign' if ch=='±' else ch
        key(x-57+i%3*13.2,-65-i//3*14.2,0,10.5,11,'+/-' if ch=='±' else ch,prefix+'cdu-'+suffix,True)

for d in (-1,1):
    x=d*79
    fascia(x,59,50,115)
    ink('SELECTOR',x,44,h=4.3)
    lever(('' if d==-1 else 'right-')+'display-selector',x,29,short=True)
    ink('PFD',x-15,29)
    ink('MFD',x+15,29)
    ink('NORM',x,16)
fascia(0,59,107,115)
ink('FUEL FLOW',-79,97,h=4.52)
lever('fuel-flow',-79,76,short=True)
ink('RESET',-91,86)
ink('USED',-67,66)
for i,(node,word) in enumerate([('eng','ENG'),('sys','SYS'),('tfr','ENG|TFR')]):
    xx=67+i%2*24
    y=83-i//2*18
    key(xx,y,0,17,14,word,'mfd-'+node)
ink('MFD',79,98,h=5)
ink('AUTO BRAKE',-26,96,h=4.76)
rotary('autobrake',-26,61,[(72,'RTO'),(36,'OFF'),(0,'1'),(-36,'2'),(-72,'3'),(-108,'MAX')],36,r=9)
lamp('brake-disarm',-26,26,'AUTO BRAKE|DISARM',w=29)
lamp('anti-skid',25,81,'ANTI-SKID|INOP',w=30)
disk('Seal',25,37,3,25,5,48)
disk('Chrome',25,37,4,22,3,48)
disk('Gap',25,37,5,20,3,48)
for i in range(31):
    a=pi*(1.21-i*.048)
    line(25+cos(a)*19,37+sin(a)*19,25+cos(a)*(15 if i%5==0 else 17),37+sin(a)*(15 if i%5==0 else 17),5.1,.4)
ink('BRAKE',25,43,5.1,3.93)
ink('PRESS',25,39,5.1,3.78)
box(moving('brake-pressure','Handle',25,37,5.4),19,33,5.5,15,1.56,.56,angle=.61)
disk('Guard',25,37,6,2.55,1)
disk('Glass',25,37,6.3,19.8,.25,48)
