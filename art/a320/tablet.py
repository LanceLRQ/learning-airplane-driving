"""侧窗机载平板与支架。"""
side='' if mount=='Tablet' else 'right-'
s=-1 if not side else 1
box('Seal',0,0,-18,96,119,29,17,5)
box('Oxide',0,-62,-25,55,139,21,7,4)
for y in (-115,-93,-71):
    screw(0,y,-25)
box('GlarePad',0,0,-4,265,189,21,14,5)
box('Rail',0,0,-2,264,188,4,14,3)
box('Gap',0,0,0,262,186,3,13,2)
window(side+'efb',0,0,.2,234,164)
disk('Oxide',0,88,.8,2.3,1.5)
disk('Lens',0,88,1.1,1.6,.6)
box('Cap',s*145,0,-6,33,84,15,3,1)
key(s*145,0,-6,11,11,'O',side+'efb-power',True)
for k in (-1,1):
    box('Seal',s*145,25*k,-4,18,12,3)
    ink('+' if k>0 else '-',s*145,25*k,-4)
    box('Oxide',k*132,0,1,6,51,19,1.85)
    screw(k*132,0,1,1.87)
