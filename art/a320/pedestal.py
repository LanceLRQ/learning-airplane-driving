"""中央台前坡。左右对称的航电架、键盘和收发机，中列为仪表源及 ECAM 控制板。"""
box('Rail',0,-265,-7.9,542,530,77,7,2)
for x in (-268,-111,111,268):
    box('Seal',x,-265,1.1,5,527,12,1.8,.62)
    box('Oxide',x,-265,1.5,2.5,527,4,1,.58)
for x in (-76,76):
    box('Panel',x,-166,-1,63,31,9)
    screw(x,-167,-1)

def rack(x,y,h,mat='Panel'):
    box(mat,x,y,0,149,h-1,8,2.3,.8)
    for dx in (-68,68):
        for dy in (-h/2+12,h/2-12):
            if h==68 and x>0: continue
            stud(x+dx,y+dy)

for sign,side in [(-1,''),(1,'right-')]:
    x=sign*190
    rack(x,-115,230,'ScreenCase')
    box('Gap',x,-49,1,106,86,2,4,1.2)
    box('Seal',x,-49,2,102,83,2,3,1)
    window(side+'mcdu',x,-49,2,95,79)
    for dx in (-32,-16,0,16,32):
        box('Gap',x+dx,-4,1,11,3,2,1.2)
    for lr,d in [('l',-1),('r',1)]:
        for row in range(6):
            y=-21-row*11.26
            line(x+d*51,y,x+d*55,y,.08)
            key(x+d*60,y,0,9,6.3,'-',side+'mcdu-'+lr+str(row+1))
        box('Oxide',x+d*70,-133,2.5,4,17,5)
        box('Gap',x+d*70,-161,.7,4,19,2)
        stud(x+d*68,-105)
    # 保留与侧边行选键、暂存行和功能键之间的空隙。
    for j,(slug,text) in enumerate([
        ('dir','DIR'),('prog','PROG'),('perf','PERF'),('init','INIT'),('data','DATA'),('',''),
        ('f-pln','F-PLN'),('rad-nav','RAD|NAV'),('fuel','FUEL|PRED'),('sec','SEC|F-PLN'),('atc','ATC|COM'),('menu','MCDU|MENU'),
        ('airport','AIR|PORT'),('',''),('left','<'),('up','^'),('right','>'),('down','_')
    ]):
        col,row=(j%6,j//6) if j<12 else (j%2,2+(j-12)//2)
        key(x-50+18*col,-101-row*12.7,0,15 if col==5 else 16,10.5,text,side+'mcdu-'+slug if slug else None)
    key(x+53,-107,0,9.8,20,'BRT|DIM',side+'mcdu-brt')
    for i,c in enumerate('ABCDEFGHIJKLMNOPQRSTUVWXYZ/ -#'):
        slug={' ':'space','/':'slash','-':'ovfy','#':'clr'}.get(c,c.lower())
        text={' ':'SP','-':'OVFY','#':'CLR'}.get(c,c)
        cx=x-8+(i%5)*15
        cy=-131-(i//5)*15
        key(cx,cy,0,11.5,11.4,text,side+'mcdu-'+slug)
        if c in 'ENSW':
            label=side+'mcdu-'+slug+'Legend'
            for k in (-4.36,4.36):
                plane(label,cx+k,cy,3.11,.52,9.24,SOLID)
                plane(label,cx,cy+k,3.11,8.2,.52,SOLID)
    for i,c in enumerate('123456789.0+'):
        slug={'.':'dot','+':'sign'}.get(c,c)
        key(x-52+(i%3)*14.4,-167-(i//3)*13.7,0,10.5,10.5,'+/-' if c=='+' else c,side+'mcdu-'+slug,True)
    for i,t in enumerate(['FM1','IND','RDY','FM2']):
        ink(t,x+29+i*10,-221,0,3.2,9)
    # RMP 的两个同心调谐旋钮独立，切换键在两块显示器之间。
    rack(x,-274,88)
    for dx,t,n in [(-30,'ACTIVE','rmp'),(30,'STBY/CRS','rmp-stby')]:
        ink(t,x+dx,-235,0,3.5)
        window(side+n,x+dx,-244,0,42,12)
    key(x,-244,0,12,9,'',side+'rmp-swap')
    plane(child(side+'rmp-swap','Legend','Legend'),x,-244,3.11,10,7,glyph('~'))
    for i,t in enumerate(['VHF1','VHF2','VHF3','HF1','','HF2','AM']):
        xx=x-52+(i%4 if i>=6 else i%3)*17
        if i==6: xx=x-1
        yy=-264 if i<3 else -279
        if t:
            key(xx,yy,0,13.7,8.8,t,side+'rmp-'+t.lower())
            disk('Lens',xx,yy+6.2,.41,1.5,.74,12)
            if i<2:
                lamp=moving(side+'rmp-'+t.lower()+'Light','Lens',xx,yy+6.2,.48)
                disk(lamp,xx,yy+6.2,.48,1.17,.3,12)
        else:
            disk('Seal',xx,yy,.5,4,1,14)
    ink('STBY NAV',x,-287)
    for i,t in enumerate(['NAV','VOR','ILS','','','ADF']):
        key(x-52+i*17,-307,0,14,10,t,side+'rmp-'+t.lower() if t else None)
    toggle(x+51,-303,0,side+'rmp-on')
    ink('ON',x+51,-292)
    ink('OFF',x+51,-314)
    disk('Seal',x+30,-271,1,14,2)
    plane('Contact',x+31,-272,.05,54,54)
    for slug,z,r in [('outer',1,12.5),('inner',9,9)]:
        node=moving(side+'rmp-'+slug,'Flute',x+30,-271,z)
        lathe(node,x+30,-271,[(z,r-.5),(z+1,r),(z+7,r),(z+8,r-.9)],48,.51)
    # 音频板上排发射，下排收听，两侧各有一套。
    rack(x,-362,88)
    for i,t in enumerate(['VHF1','VHF2','VHF3','HF1','HF2','INT','CAB']):
        a=x-54+i*18
        key(a,-329,0,14,9,'',side+'acp-'+t.lower())
        ink(t,a,-337,0,3.7)
        for yy,slug in [(-345,'vol'),(-393,'nav')]:
            name=side+'acp-'+slug+str(i+1)
            plane('Contact',a+.45,yy-.65,.05,22,22)
            lathe(moving(name,'Cap',a,yy,0),a,yy,[(0,6),(2,5.4),(8,5.3),(9,4.5)],22,.45)
            box(child(name,'Line','Pointer'),a,yy+2,9.2,1,3,.8)
        ink(['VOR1','VOR2','MKR','LS','ADF1','ADF2','PA'][i],a,-385,0,3.56)
    toggle(x-45,-366,0,side+'acp-int-rad')
    ink('INT',x-45,-356)
    ink('RAD',x-45,-377)
    for dx,t in [(-15,'VOICE'),(3,'RESET'),(40,'PA')]:
        key(x+dx,-366,0,15,10,t,side+'acp-'+t.lower())
    rack(x,-432,52)
    for j,t in enumerate(['FLOOD LT','INTEG LT']):
        a=x-31+j*44
        knob(a,-435,0,8.6,side+'flood-'+str(j+1))
        arc(a,-435,0,13,-.8,3.95)
        ink(t,a,-415,0,3.55)
    disk('Gap',x+43,-435,1.3,9,2)
    disk('Fastener',x+43,-435,2,7.4,1)
    disk('Seal',x+43,-435,2.5,6,1)

fascia(0,-33.5,216,67)
group_label(0,-6,'SWITCHING')
for i,t in enumerate(['ATT HDG','AIR DATA','EIS DMC','ECAM/ND XFR']):
    x=-75+i*50
    mark('switching-'+str(i+1),t,x,-15,0,4.4)
    ink('NORM',x,-23)
    for sign,a in [(-1,'CAPT 3'),(1,'F/O 3')]:
        ink(a if i<3 else ('CAPT' if sign<0 else 'F/O'),x+sign*17,-29,0,3.4)
    knob(x,-45,0,10,'switching-'+str(i+1))
    arc(x,-45,0,14,.57,2.57)
fascia(0,-111,216,88)
group_label(0,-74,'ECAM')
for x,t in [(-82,'UPPER'),(82,'LOWER')]:
    knob(x,-98,0,9,'ecam-'+t.lower())
    arc(x,-98,0,13,-1.04,4)
    ink(t,x,-81)
    ink('OFF',x-12,-110,0,3)
    key(x,-140,0,18,12,'CLR','ecam-clr-'+t.lower())
for i,t in enumerate(['ENG','BLEED','PRESS','ELEC','HYD','FUEL','APU','COND','DOOR','WHEEL','F/CTL','ALL']):
    key(-52.5+i%6*21,-105-i//6*16,0,18,12,t,'ecam-'+t.lower().replace('/',''))
for x,y,t,slug in [(-35,-87,'T.O CONFIG','config'),(35,-87,'EMER CANC','canc'),(-10,-139,'STS','sts'),(12,-139,'RCL','rcl')]:
    key(x,y,0,32 if y==-87 else 17,11,t,'ecam-'+slug,mat='Burgundy' if slug=='canc' else 'Cap')

rack(-190,-492,68)
ink('WXR',-190,-466)
for i,t in enumerate(['GAIN','MODE','TILT']):
    a=-232+i*42
    knob(a,-503,0,8,'wxr-'+t.lower())
    ink(t,a,-488)
    arc(a,-503,0,11,.15,2.99)
for a,t in [(-233,'SYS'),(-167,'PWS')]:
    toggle(a,-476,0,'wxr-'+t.lower())
    ink(t,a,-465)

rack(190,-492,68)
for x in (119,260):
    for y in (-462,-521):
        screw(x,y,0,1.7)
ink('ATC',161,-465)
for i,t in enumerate(['STBY AUTO ON','1    2','OFF   ON']):
    knob(133,-474-i*18,0,5,'xpdr-switch'+str(i+1))
    ink(t,133,-466-i*18,0,3,23)
for i,t in enumerate(['1','2','3','4','5','6','7','0','CLR']):
    key(154+i%3*15,-478-i//3*15,0,10,10,t,'xpdr-'+t.lower(),True)
window('xpdr',220,-475,0,45,13)
key(210,-490,0,6,6,'','xpdr-ident',True)
ink('IDENT',224,-490,0,3.8)
ink('TCAS',249,-493,0,4)
for i,t in enumerate(['THRT ALL ABV BLW','STBY TA TA/RA']):
    knob(206+i*31,-512,0,6,'tcas-'+str(i+1))
    ink(t,206+i*31,-502,0,3,28)
