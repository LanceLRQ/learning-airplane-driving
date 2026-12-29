"""遮光罩及面板。中部 FCU，左右 EFIS 控制板，外翼沿仪表板弧线后掠。"""
box('GlarePad',0,-123,-562,717,127,221,12,5)
box('GlarePad',0,-51,-530,730,34,554,12,7)
box('Seal',0,-64,-531,717,7,22,2.6,1)
box('Rail',0,-180,-554,716,11,44,3.7,1.5)
for s in (-1,1):
    # 端部逐渐变薄，外翼下沿留出亮度组与滑窗空间。
    for mat,profile in [('GlarePad',[(352,-34,-182,-550),(505,-54,-182,-548),(825,-106,-184,-551),(966,-129,-187,-589)]),
                        ('PanelFace',[(351,-72,-171,-545),(506,-87,-171,-543),(821,-124,-174,-546),(932,-145,-176,-576)]),
                        ('Seal',[(354,-58,-63,-541),(501,-76,-81,-539),(825,-116,-121,-542),(931,-134,-139,-572)])]:
        sections=[]
        for d,top,bottom,edge in profile:
            depth=edge+919 if mat=='GlarePad' else 18
            sections.append([(s*d,(bottom+top)/2+dy,edge-depth/2+dz)
                             for dy,dz in rect(top-bottom,depth,min(7,(top-bottom)*.3),4)])
        loft(mat,sections if s>0 else sections[::-1])
    for y,slug,title in [(-112,'warn','MASTER|WARN'),(-141,'caut','MASTER|CAUT')]:
        key(542*s,y,-543,31,23,title,('right-' if s>0 else '')+slug,mat='Burgundy' if slug=='warn' else 'Cap')
    key(s*409,-134,-543,21,20,'',('right-' if s>0 else '')+'priority')
    disk('Seal',s*409,-103,-541,9,3)
    disk('Cap',s*409,-103,-536,7,6)
    ink('CHRONO',s*409,-90,-543,4.7)
    ink('SIDE STICK PRIORITY',s*409,-118,-543,4)
    for d in (370,483,579,767):
        screw(d*s,-151,-543 if d<581 else -545,2.4)
    box('Gap',s*770,-143,-542,24,18,4,2)
    box('Cap',s*770,-143,-540,21,15,4,1.4)

fascia(0,-122,318,109,-558,mat='PanelFace')
window('fcu',0,-87,-558,270,24)
for x in (-31,31):
    line(x,-107,x,-168,-558)
for x,name in [(-112,'speed'),(-58,'hdg'),(58,'alt'),(122,'vs')]:
    y=-128
    arc(x,y,-558,17,0,pi*2,1, n=48)
    plane('Contact',x+1,y-1.4,-557.95,63,63)
    disk('Gap',x,y,-557,16.5,2)
    disk('Rail',x,y,-555,15,3)
    if name=='alt':
        # 步进环独立于高度预选轴。短指针对准上沿 100 或 1000。
        ring=moving('alt-step','Seal',x,y,-554)
        lathe(ring,x,y,[(-555,14),(-553,15.9),(-549,15.9),(-548,14.8)],64,.37)
        box(child(ring,'Line','Pointer'),x,y+14,-547.8,1.7,3.4,.54,.3)
    else:
        disk('Seal',x,y,-553,13.7,3)
    disk('Chrome',x,y,-548,6,6)
    # 短柄可轴向推拉；航向旋钮有八个较深的齿槽。
    moving(name,'Knob',x,y,-550)
    lathe(name,x,y,[(-552,8),(-549,11.4),(-548,11.65),(-534,11.7),(-532,11.3),(-531,10.5)],
          16 if name=='hdg' else 60,2.9 if name=='hdg' else .68)
    # 齿冠内圈回切，保留指示线下方的平面。
    lathe(name,x,y,[(-531.4,9.56),(-530.36,9.56),(-530.12,9.37),(-530.12,8.95),
                    (-530.42,8.73),(-530.42,8.46),(-530,8.2)],44)
    box(child(name,'Line','Pointer'),x,y+5.4,-529.8,1.35,5.1,.54)
    for j in range(3):
        disk(name,x,y,-529.95+j*.12,4-j,1,24,.16)

for x,y,t,name in [(-142,-112,'SPD|MACH','mach'),(0,-112,'HDG|TRK','reference'),(89,-112,'METRIC|ALT','metric')]:
    key(x,y,-558,12,12,'',name,True)
    if name=='reference':
        ink('HDG',-14,-109,-558)
        ink('TRK',-14,-114,-558)
        ink('V/S',14,-109,-558)
        ink('FPA',14,-114,-558)
    else:
        for i,row in enumerate(t.split('|')):
            ink(row,x+4 if name=='metric' else x,-124-i*5,-558,4.3)
for x,y,t,name in [(-58,-162,'LOC','loc'),(-13,-133,'AP1','ap-1'),(13,-133,'AP2','ap-2'),
                   (0,-161,'A/THR','athr'),(58,-162,'EXPED','exped'),(122,-162,'APPR','appr')]:
    key(x,y,-558,18,16,'',name)
    ink(t,x,y-3.1,-555,4.8,16.2,child(name,'Legend','Legend'))
    for i in range(3):
        box(child(name,'Light','Lens'),x,y+1.1+i*1.4,-554.8,10,.93,.45,.26)
for x,t in [(48,'100'),(70,'1000'),(122,'UP')]:
    ink(t,x,-107,-558)
ink('DN',122,-150,-558)
for i,t in enumerate(['PUSH','TO','LEVEL','OFF']):
    ink(t,151,-113-i*5,-558,3.7)
arc(122,-128,-558,20,2,4.27)
for s,side in [(-1,''),(1,'right-')]:
    x=254*s
    fascia(x,-122,188,109,-558,mat='PanelFace')
    for j,t in enumerate(['CSTR','WPT','VOR.D','NDB','ARPT']):
        a=x-s*27+(j-2)*22
        key(a,-91,-558,18,14,t,side+'efis-'+str(j))
    a=x+55*s
    window(side+'qnh',a,-97,-558,41,17)
    plane('Contact',a+1,-132,-557.95,54,54)
    disk('Seal',a,-131,-556,14,4)
    lathe(moving(side+'baro','Flute',a,-131,-556),a,-131,[(-556,10),(-552,11),(-535,9),(-533,8)],52,.48)
    ink('PULL',a,-129,-533,3.7,14,child(side+'baro','Legend','Legend'))
    ink('STD',a,-133,-533,3.7,14,side+'baroLegend')
    ink('IN HG        HPA',a,-115,-558,4.1)
    for dx,t in [(-11,'FD'),(11,'LS')]:
        name=side+t.lower()
        key(a+dx,-161,-558,18,13,'' if t=='FD' else t,name)
        if t=='FD':
            ink(t,a+dx,-163,-555,4.8,16,child(name,'Legend','Legend'))
            for i in range(3):
                box(child(name,'Light','Lens'),a+dx,-159.5+i*1.17,-554.8,10,.82,.45,.22)
    line(a-s*26,-114,a-s*26,-172,-558)
    for j,(d,tags) in enumerate([(0,['LS','VOR','NAV','ARC','PLAN']),(58,['10','20','40','80','160','320'])]):
        a=x-s*(d-3)
        # 初始读数与固定 ND 一致，按各自弧形刻度对准 ARC 和 40 NM。
        initial=tags.index('40' if j else 'ARC')
        knob(a,-130,-558,12,side+('range' if j else 'efis'),pi/2-initial*pi/(len(tags)-1))
        arc(a,-130,-558,15,0,pi)
        for i,tag in enumerate(tags):
            angle=pi-i*pi/(len(tags)-1)
            ink(tag,a+21*cos(angle),-130+21*sin(angle),-558,4.3)
        toggle(a,-160,-558,side+'adf-'+str(j+1),.2)
        ink('ADF        VOR',a,-159,-558,4)
        ink(str(j+1),a,-149,-558)
        ink('OFF',a,-171,-558)
rename('Legend','GlareLegend')
