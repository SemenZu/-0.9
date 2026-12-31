from PIL import Image, ImageDraw, ImageFilter
import random
random.seed(11)
W,H=128,144; OUT=(8,8,10,255)
img=Image.new('RGBA',(W,H))
def part(fn, outline=True):
    l=Image.new('RGBA',(W,H)); fn(ImageDraw.Draw(l))
    if outline:
        o=Image.new('RGBA',(W,H),OUT); o.putalpha(l.getchannel('A').filter(ImageFilter.MaxFilter(3))); img.alpha_composite(o)
    img.alpha_composite(l); return l
def poly(c,pts,o=True): return part(lambda d:d.polygon(pts,fill=c),o)
def line(c,pts,w=1,o=False): return part(lambda d:d.line(pts,fill=c,width=w),o)
SKIN,DARK,LIT,BONE,BLOOD,WET='#74806f','#454f46','#99a48f','#d9d0ac','#8e0f16','#c4232a'
M=lambda s,v:64+s*v
def limb(pts,widths):
    for (a,b),w in zip(zip(pts,pts[1:]),widths): line(SKIN,[a,b],w,True)
    for x,y in pts[1:-1]: part(lambda d:d.ellipse([x-4,y-4,x+4,y+4],fill=SKIN))
    line(DARK,pts,1)
# костлявые ноги с вывернутыми коленями
for s in (-1,1):
    limb([(M(s,9),92),(M(s,23),108),(M(s,13),124),(M(s,19),137)],[7,5,4])
    for k in (-7,0,8): line(BONE,[(M(s,19),137),(M(s,19)+s*k,142)],2,True)
# руки: правая свисает, левая заносит веник
limb([(45,48),(24,70),(17,101)],[7,5])
limb([(83,48),(105,62),(110,38)],[7,5])
def claws(x,y,dirs):
    for dx,dy in dirs:
        poly(BONE,[(x-2,y),(x+2,y),(x+dx,y+dy)]); line(BLOOD,[(x+dx*0.6,y+dy*0.6),(x+dx,y+dy)],2)
        line(WET,[(x+dx,y+dy+1),(x+dx,y+dy+random.randint(3,8))])
claws(17,101,[(-10,15),(-4,23),(3,24),(9,16)])
# веник из голых прутьев, в крови
line('#4a2c1c',[(108,44),(114,22)],4,True)
for _ in range(34):
    x=114+random.randint(-13,12); y=random.randint(2,24)
    line(random.choice(['#3a2a1e','#5a4026','#2b1c14',BLOOD]),[(113,25),(x,y)],1,True)
    if random.random()<.4: poly('#51521f',[(x-2,y),(x,y-2),(x+2,y),(x,y+2)])
part(lambda d:d.ellipse([105,33,117,44],fill=SKIN))
for k in (35,39): line(BONE,[(117,k),(121,k+4)],2,True)
# тощий торс: грудная клетка, впалый живот, таз
poly(SKIN,[(42,46),(54,40),(74,40),(86,46),(78,66),(69,76),(68,84),(77,92),(64,98),(51,92),(60,84),(59,76),(50,66)])
poly('#2a302b',[(52,69),(76,69),(69,77),(68,86),(60,86),(59,77)],False)
for i,y in enumerate(range(54,70,4)):
    w=18-i*2
    for s in (-1,1):
        line(DARK,[(M(s,2),y+1),(M(s,w//2+2),y-1),(M(s,w),y+2)],2); line(LIT,[(M(s,3),y-1),(M(s,w//2+2),y-3),(M(s,w-1),y)])
line(LIT,[(64,50),(64,70)],2)
for y in (78,81,84): line(BONE,[(62,y),(66,y)],2)
# рваные следы на груди
for k in (0,5,10): line(BLOOD,[(70+k,50),(60+k,66)],2); line(WET,[(60+k,66),(60+k,70+k//2)])
# набедренная повязка из прелых листьев
for _ in range(44):
    x=random.randint(48,80); y=random.randint(88,101)
    poly(random.choice(['#27351f','#3a4522','#5a4a1e']),[(x-4,y),(x,y-3),(x+3,y),(x,y+5)],random.random()<.5)
# жидкие мокрые космы
for _ in range(60):
    s=random.choice((-1,1)); x=M(s,random.randint(9,19)); y=random.randint(17,30)
    line(random.choice(['#c9cfc2','#8b948a','#666e66']),[(x,y),(x+s*random.randint(0,9),y+random.randint(18,42))])
# рога из сучьев
for s in (-1,1):
    line('#3c2618',[(M(s,10),18),(M(s,22),10),(M(s,24),1)],4,True); line('#3c2618',[(M(s,20),11),(M(s,34),10),(M(s,39),3)],2,True)
# вытянутый череп и распахнутая пасть
poly(LIT,[(52,14),(59,9),(69,9),(76,14),(80,28),(75,40),(80,48),(72,66),(64,71),(56,66),(48,48),(53,40),(48,28)])
for s in (-1,1):
    poly('#0b0708',[(M(s,3),27),(M(s,7),20),(M(s,15),21),(M(s,13),31),(M(s,6),33)],False)
    poly('#ff2a12',[(M(s,6),27),(M(s,12),24),(M(s,10),29)],False); part(lambda d:d.point((M(s,9),26),fill='#fff0a0'),False)
    line(DARK,[(M(s,1),19),(M(s,14),16)],2); line(BLOOD,[(M(s,9),31),(M(s,9),39)])
    line(DARK,[(M(s,14),33),(M(s,9),39)],2)
poly('#0b0708',[(62,32),(64,28),(66,32),(66,35),(62,35)],False)
poly('#190406',[(51,39),(58,37),(64,40),(70,37),(77,39),(76,54),(70,63),(64,66),(58,63),(52,54)])
poly(WET,[(60,53),(68,53),(67,70),(64,79),(62,68)])
for x in range(53,77,4):
    l=random.randint(5,10); poly(BONE,[(x-2,39),(x+2,39),(x,39+l)],False)
for x,y in [(55,56),(59,62),(63,65),(68,62),(72,57)]:
    poly(BONE,[(x-2,y),(x+2,y),(x,y-random.randint(5,9))],False)
for x,y,l in [(54,56,16),(58,63,9),(70,62,22),(73,55,10),(64,79,13)]:
    line(BLOOD,[(x,y),(x,y+l)],2); part(lambda d:d.point((x,y+l+3),fill=WET),False)
img.save('www/assets/boss/bannik.png')  # запускать из корня проекта
