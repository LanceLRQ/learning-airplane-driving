"""P8 后电子台。窗口、发射选择器、音量和换频键均按侧别独立。"""
box('Rail',0,-39,-6,476,506,390,12,3)
box('Gap',0,-39,-4,462,490,8,6,2)
box('Rail',0,240,-6,321,82,378,7,2)
fascia(0,240,315,76)
for i,(x,t) in enumerate([(-72,'1'),(0,'APU'),(72,'2')]):
    box('Seal',x,240,4,28,52,7,4,2)
    handle=moving('fire-'+str(i),'Red',x,234,24)
    box(handle,x,234,26,23,49,24,4,2)
    ink(t,x,229,26,12 if i!=1 else 7.1,20,child(handle,'Legend','Legend'))
    ink('DISCH',x,250,26,4.4,20,handle+'Legend')
    for dx in [-1,1]: bar('Chrome',(x+dx*14,258,2),(x+dx*14,210,17),1.3)
for x,t in [(-115,'OVHT DET'),(42,'OVHT DET'),(117,'EXT TEST')]:
    ink(t,x,268,h=4.52)
    lever('ext-test-'+str(x),x,254,short=True)
    ink('TEST',x,236)
for i,t in enumerate(['WHEEL|WELL','FAULT','APU DET|INOP','APU BOTTLE|DISCHARGE']): lamp('fire-fault-'+str(i),-38,266-15*i,t,w=29)
for x in [103,118,133]: disk('Lens',x,224,3,5.2,4)
for d,prefix in [(-1,''),(1,'right-')]:
    x=d*151
    # 全尺寸双层滚花手轮。外环高于面板，内圈独立，不用透明代理热区。
    for y,k in [(163,prefix+'rtp')]+([(-97,'aux-rtp')] if d>0 else []):
        fascia(x,y,151,74)
        for dx,txt,suffix in [(-40,'ACTIVE','-active'),(40,'STANDBY','-standby')]:
            ink(txt,x+dx,y+29,h=4.4)
            window(k+suffix,x+dx,y+16,0,48,14)
        key(x,y+16,0,13,10,'~',k+'-swap')
        for j,t in enumerate(['VHF 1','VHF 2','VHF 3','HF 1','AM','HF 2']):
            xx=x-21+j%3*21
            yy=y-3-j//3*15.5
            key(xx,yy,0,17,10,t,k+'-'+str(j))
            box(moving(k+'-on-'+str(j),'Lens',xx,yy+5.9,2.8),xx,yy+5.9,3,8,1.6,1)
        knob(x-51,y-16,0,7,k+'-off')
        ink('OFF',x-51,y-4)
        xx=x+48
        plane('Contact',xx+1,y-14,.2,42,42)
        disk('Gap',xx,y-13,1.5,15,2,40)
        lathe(moving(k+'-coarse','Knob',xx,y-13,1),xx,y-13,[(1,13),(9,13),(10,12)],58,.64)
        lathe(moving(k+'-fine','Handle',xx,y-13,11),xx,y-13,[(10,8),(19,8),(20,7)],42,.58)
    fascia(x,90,151,72)
    for yy,word in [(101,'ACT'),(80,'STBY')]:
        ink(word,x-56,yy,0,4.1)
        window(prefix+'nav-'+word.lower(),x-19,yy,0,51,13)
    for j,t in enumerate(['1','2','3','4','5','6','7','8','9','CLR','0','ENT']):
        key(x+21+j%3*15.5,111-j//3*14,0,10,9,t,prefix+'nav-'+t,True)
    key(x-23,64,0,14,9,'~',prefix+'nav-swap')
    key(x-41,64,0,14,9,'TFR',prefix+'nav-tfr')
    fascia(x,-3,151,113)
    for j,text in enumerate(['1','2','3','1','2','FLT','SVC','PA']):
        xx=x-53.2+j*15.2
        if j in (1,3): ink('VHF' if j==1 else 'HF',xx,48,h=4.2)
        key(xx,36,0,12,13,text,prefix+'mic-'+str(j))
        box(moving(prefix+'mic-on-'+str(j),'Lens',xx,29.7,3.28),xx,29.7,3.28,9,2,1)
        for row in (0,1):
            code=prefix+'audio-'+str(j+8*row)
            yy=13-23*row
            disk('Seal',xx,yy,.66,6.8,2)
            lathe(moving(code,'Knob',xx,yy,1),xx,yy,[(.5,5.5),(7,6),(9,5.5)],24,.31)
            disk(child(code,'Lamp','Lens'),xx,yy,9.2,2,1.2)
            if row==1: ink(['SPKR','NAV 1','NAV 2','ADF 1','ADF 2','MKR','DME 1','DME 2'][j],xx,1,h=3.55,w=13)
    lever(prefix+'acp-ptt',x-48,-39,short=True)
    ink('R/T',x-48,-27)
    ink('I/C',x-48,-51)
    for j,t in enumerate(['ALT','NORM','MASK','BOOM']):
        key(x-23+j*19,-39,0,16,10,t,prefix+'acp-'+str(j))
    knob(x+53,-39,0,7,prefix+'acp-volume')
    ink('VOL',x+53,-27)

fascia(0,163,151,74)
for i,t in enumerate(['FWD','AFT']):
    xx=-24+i*48
    ink('DET SELECT',xx,187)
    knob(xx,174,0,7,'cargo-det-'+str(i))
    key(xx,146,0,26,18,t,'cargo-'+str(i))
ink('CARGO FIRE',0,158,h=4.51)
for x,t in [(-55,'TEST'),(55,'DISCH')]:
    key(x,150,0,19,16,t,'cargo-'+t)
fascia(0,90,151,72)
for j,t in enumerate(['GAIN','TILT','MODE','WX','MAP','TEST']):
    xx=-42+j%3*42
    yy=103-j//3*33
    ink(t,xx,yy+12,h=4.5)
    knob(xx,yy,0,8,'wx-'+str(j))
# 采用默认模拟机可查到的八进制输入键，不用通用图中的双旋钮替代。
fascia(0,19,151,70)
window('xpdr',16,34,0,34,14)
ink('ATC',16,46,h=4.36)
for i in range(8):
    key(-59+15*(i%4),31-i//4*16,0,10.7,10.5,str(i),'xpdr-'+str(i),True)
key(-39,-3,0,17,10,'CLR','xpdr-clr')
key(-17,-3,0,19,10,'IDENT','xpdr-ident')
rotary('xpdr-mode',49,12,[(94,'STBY'),(45,None),(0,'XPNDR'),(-42,'TA|ONLY'),(-93,'TA/RA')],94,r=8)
lever('xpdr-select',12,9,short=True)
# 选机数字放在左右拨杆行程外，ALT OFF 位于代码窗下沿与指针刻线之间。
mark('xpdr-select-1','1',4,-3)
mark('xpdr-select-2','2',20,-3)
mark('xpdr-mode-alt','ALT',32.8,23.5,h=3.85)
mark('xpdr-mode-off','OFF',32.8,19.55,h=3.85)
fascia(0,-64,151,96)
box('Gap',0,-37,1,111,16,3,2,.55)
for j in range(-15,16):
    line(j*3,-38,j*3,-38+(7 if j%5==0 else 3.5),1.1,.55)
    if j%5==0: ink(str(abs(j)),j*3,-42,1.2,3.68)
ink('RUDDER TRIM',22,-55,h=4.42)
knob(22,-81,0,18,'rudder-trim')
ink('AILERON TRIM',-39,-55,h=4.23)
for j in range(2):
    lever('aileron-trim-'+str(j),-48+16*j,-80,short=True)
ink('LEFT     RIGHT',-39,-96)
fascia(0,-199,151,174)
box('ScreenCase',0,-196,3,122,150,6,4,2)
for j,t in enumerate(['PWR','ALERT','PAPER','TEST','OFF']):
    key(-45+j*22.5,-136,3,18,9,t,'printer-'+str(j))
box('Seal',0,-156,4,103,4,2,1)
ink('DATA PRINTER',0,-174,3,4.56)
bar('Trim',(-46,-186,11),(46,-186,11),3.8)
for x in (-46,46): bar('Trim',(x,-186,2),(x,-186,11),3.8)
fascia(-151,-97,151,74)
window('adf-act',-184,-84,0,43,14)
window('adf-stby',-118,-84,0,43,14)
key(-151,-84,0,13,10,'~','adf-swap')
for x,t in [(-185,'ADF'),(-151,'ANT'),(-117,'BFO')]:
    ink(t,x,-125)
    knob(x,-111,0,7)
fascia(151,-182,151,96)
fascia(151,-258,151,56)
ink('FLOOD CONTROL',144,-244,h=4.5)
knob(151,-265,0,9)
fascia(-151,-182,151,96)
cover('override',-205,-199)
ink('STAB TRIM',-205,-172)
ink('FLT DK DOOR',-129,-165,h=4.56)
rotary('flight-door',-129,-199,[(56,'UNLKD'),(0,'AUTO'),(-56,'DENY')])
fascia(-151,-258,151,56)
for x,node in [(-181,'flood-light'),(-121,'panel-light')]:
    knob(x,-262,0,11,node)
    ink(node.split('-')[0].upper(),x,-242,h=4.55)
    ink('OFF',x-17,-274)
    ink('BRT',x+17,-274)
