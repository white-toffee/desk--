"""Generate the original pixel art with Pillow."""

from pathlib import Path
from random import Random
from PIL import Image, ImageDraw

output = Path(__file__).resolve().parents[1] / "public" / "art"
output.mkdir(parents=True, exist_ok=True)
rng = Random(72)
image = Image.new("RGB", (480, 194))
d = ImageDraw.Draw(image)
r, p, l = d.rectangle, d.polygon, d.line

sky = ["#101d29", "#142432", "#182938", "#1d3040", "#263b48"]
for y in range(194):
    r((0,y,480,y), sky[min(y // 21, 4)])
for _ in range(130):
    x, y = rng.randrange(480), rng.randrange(105)
    c = rng.choice(["#3e5058", "#67767c", "#9a9885", "#e1c78d"])
    r((x,y,x,y), c)
for x,y in [(199,22),(239,63),(302,19),(431,28),(455,57),(145,45),(345,43)]:
    l((x-2,y,x+2,y), "#786f64")
    l((x,y-2,x,y+2), "#b5a58a")
for radius, color in [(33,"#223745"),(28,"#293d48"),(23,"#3e4a4d"),(18,"#ddaa64"),(16,"#f3d091"),(14,"#ffe1a1")]:
    d.ellipse((390-radius,43-radius,390+radius,43+radius), fill=color)
for x,y,w in [(382,36,8),(388,45,11),(394,49,7),(378,40,4),(398,37,4)]:
    r((x,y,x+w,y+1), "#e8b977")
for x,y in [(28,45),(121,69),(202,50),(414,65),(448,36),(323,35)]:
    for dx,dy,w in [(0,3,29),(6,1,22),(12,0,10),(-6,5,48),(6,7,30),(21,9,14)]:
        r((x+dx,y+dy,x+dx+w,y+dy+1),rng.choice(["#304758","#2b4253","#3a4f5b"]))

for points,color in [
    ([(0,99),(19,79),(29,87),(60,51),(72,51),(106,91),(137,65),(152,73),(175,57),(214,106),(240,85),(264,96),(298,59),(337,105),(379,85),(416,101),(447,70),(480,91)],"#273d49"),
    ([(0,116),(66,99),(105,116),(150,93),(174,99),(194,89),(216,108),(236,97),(257,113),(281,98),(316,113),(349,93),(378,109),(401,99),(442,117),(480,97)],"#223b43"),
    ([(0,131),(39,112),(77,124),(131,107),(158,119),(195,109),(244,129),(297,111),(343,127),(398,118),(442,123),(480,109)],"#203638")]:
    p(points+[(480,194),(0,194)],color)

r((0,133,480,193),"#1b3334")
for _ in range(390):
    x,y = rng.randrange(480),rng.randrange(133,194)
    l((x,y,x+rng.randrange(2,20),y),rng.choice(["#203e3d","#294544","#34514c","#1b3033","#42594f"]))
p([(240,145),(276,137),(352,138),(372,150),(416,161),(457,177),(480,194),(187,194),(205,176),(266,164)],"#454237")
p([(258,159),(294,147),(341,146),(366,157),(329,165),(353,176),(406,194),(224,194),(262,179),(300,171)],"#6b5a42")
for _ in range(240):
    x,y = rng.randrange(206,449),rng.randrange(146,194)
    if image.getpixel((x,y)) in [(107,90,66),(69,66,55)]:
        l((x,y,x+rng.randrange(1,5),y),rng.choice(["#574a38","#796448","#9c7850","#383b32"]))

def pine(x, y, size):
    r((x-1,y-size,x+1,y+2),"#282c2b")
    for f in (0.4,0.58,0.76,0.95):
        top=y-int(size*(1.25-f))
        width=int(size*f*.27)
        p([(x,top-10),(x-width,top+5),(x-width-3,top+7),(x+width+3,top+7),(x+width,top+5)],"#172d30")
        l((x,top-6,x-width+3,top+5),"#2e4743")

for x,y,s in [(5,151,54),(26,140,49),(41,132,32),(159,137,26),(173,141,33),(205,149,34),(225,147,50),(420,152,42),(440,157,62),(459,154,74),(477,164,82)]:
    pine(x,y,s)

def roof(cx, top, width, height):
    half=width//2
    outline=[(cx-half-7,top+height-5),(cx-half,top+height-5),(cx-half+10,top+height-11),
             (cx-24,top+5),(cx-17,top),(cx+17,top),(cx+24,top+5),
             (cx+half-10,top+height-11),(cx+half,top+height-5),(cx+half+7,top+height-5),
             (cx+half+4,top+height+1),(cx+half-6,top+height+4),(cx-half+6,top+height+4),
             (cx-half-4,top+height+1)]
    p(outline,"#19292f")
    p([(cx-half+6,top+height-1),(cx-21,top+5),(cx+21,top+5),(cx+half-6,top+height-1)],"#304849")
    for row in range(4,height-1,3):
        spread=20+int((half-22)*(row-3)/height)
        l((cx-spread,top+row,cx+spread,top+row),"#4f6660")
        for dx in range(-spread+2,spread,5):
            l((cx+dx,top+row,cx+dx+1,top+row+1),rng.choice(["#263c41","#374d4d","#6c7462"]))
    l((cx-20,top,cx+20,top),"#89917a",2)
    l((cx-half+1,top+height+2,cx+half-1,top+height+2),"#74644d",2)
    l((cx-half-5,top+height-7,cx-half+4,top+height-2),"#80917a")
    l((cx+half+5,top+height-7,cx+half-4,top+height-2),"#80917a")

def wall(x,y,w,h):
    r((x-2,y,x+w+2,y+h),"#22262c")
    r((x,y,x+w,y+h-3),"#875039")
    r((x,y+3,x+w,y+h-5),"#a36546")
    for sy in range(y+5,y+h-3,4):
        l((x,sy,x+w,sy),"#734432")
    for sx in range(x+2,x+w,16):
        r((sx,y,sx+3,y+h),"#422f2d")
        l((sx+3,y,sx+3,y+h),"#a5633d")
    r((x-2,y+h-3,x+w+2,y+h),"#51473c")

def window(x,y,w,h, lit=True):
    r((x-2,y-2,x+w+2,y+h+2),"#3e2a2a")
    r((x,y,x+w,y+h),"#e3a051" if lit else "#6e5c41")
    r((x+1,y+1,x+w-1,y+h-1),"#ffc66c" if lit else "#988052")
    for dx in range(3,w,4): l((x+dx,y,x+dx,y+h),"#b77548")
    l((x,y+h//2,x+w,y+h//2),"#a85d3a")

wall(244,115,54,36)
window(252,126,11,12); window(270,126,12,12)
roof(268,102,61,16)
wall(354,116,48,38)
window(365,128,12,14); window(383,126,12,13)
roof(381,99,64,22)
wall(283,108,82,48)
window(291,121,12,18); window(346,121,12,18)
roof(324,92,100,23)
wall(292,84,62,22)
window(300,90,11,10); window(318,89,12,10); window(337,90,10,10)
roof(324,64,81,26)
wall(305,62,35,13)
window(315,64,14,8)
roof(323,44,49,22)
r((312,124,336,155),"#3b2b29")
r((315,127,333,153),"#eeb366")
r((319,130,329,153),"#ffcf86")
l((324,127,324,153),"#97613e")
r((298,115,350,120),"#50332a")
r((306,111,342,122),"#482e2a")
r((307,111,341,112),"#d7a366")
for pos in (311,320,330):
    l((pos,115,pos+5,115),"#e9be73")
    l((pos+2,114,pos+2,119),"#e9be73")
    l((pos,119,pos+5,119),"#e9be73")
for y,w in [(155,32),(158,38),(161,44)]:
    r((324-w//2,y,324+w//2,y+2),"#6c5746")
    l((324-w//2,y,324+w//2,y),"#9c7e56")

def lantern(x,y,post=False):
    if post:
        r((x-5,y-5,x-4,y+15),"#745741")
        l((x-5,y-5,x,y-5),"#82664a")
    else: l((x,y-5,x,y),"#d9a260")
    r((x-4,y+1,x+4,y+7),"#9e4937")
    r((x-3,y,x+3,y+8),"#cc623e")
    r((x-2,y+1,x+2,y+7),"#f69a50")
    l((x,y+2,x,y+6),"#ffd28a")
    r((x-2,y+9,x+2,y+9),"#dca159")
    l((x,y+10,x,y+12),"#dba35b")

for x,y in [(286,117),(363,117),(246,120),(402,123),(315,95),(334,95),(324,76)]:
    lantern(x,y)
for x,y in [(270,155),(370,160),(389,170),(230,170)]:
    lantern(x,y,True)
    l((x-3,y+16,x+5,y+16),"#b48351")

for x,y in [(33,177),(180,177),(195,155),(416,172),(447,179),(464,186),(156,184),(213,191),(403,187)]:
    p([(x-7,y),(x-4,y-4),(x+3,y-5),(x+7,y-1),(x+8,y+2),(x-7,y+2)],"#293739")
    l((x-3,y-3,x+3,y-3),"#52645a")
    for dx in range(-6,8,3): l((x+dx,y,x+dx-1,y-4-rng.randrange(4)),"#577159")

for x,y in [(197,163),(255,179),(387,151),(400,188),(289,170),(453,161),(416,155),(236,144)]:
    r((x,y,x+1,y+1),"#c1a56a")
    r((x+1,y,x+1,y),"#ffe39c")
image.save(output / "inn-night.png", optimize=True)

icons = {
    "door": ("...yyyyyy...","..yOOOOOOy..",".yOOOOOOOOy.",".yOOyyyyOOy.",".yOyyGGyyOy.",".yOyGGGGyOy.",".yOyGGGGyOy.",".yOyGGyGyOy.",".yOyGGGGyOy.",".yOyGGGGyOy.","yyyyyyyyyyyy","..OOOOOOOO.."),
    "book": ("............","...YYY.YYY..","..YPPPYPPPY.","..YPGPYPGPY.","..YPPPYPPPY.","..YPGPYPGPY.","..YPPPYPPPY.","..YPPPYPPPY.",".GOYYYYYYYOG",".GGGGGGGGGG.","............","............"),
    "lantern": (".....Y......","....YYY.....","...YYYYY....","..ORRRRRO...",".OROYYORO..."," .ROYYORR..."," .ROYYORR...","..OROOORO...","...YYYYY....",".....Y......","....YYY.....","............"),
    "spark": (".....Y......",".....Y......","....YpY...Y.","..YYpppY..Y.","YYppPPppYYY.","..YYpppY....","....YpY.....",".....Y..Y...",".....Y.YYY..","........Y...","............","............"),
    "chest": ("............","..YYYYYYYY..",".YOOOOOOOOY.","YOOYYOOYYOOY","YYYYYYYYYYYY","YOORRYYRROOY","YOORRYYRROOY","YOOOOOOOOOOY","YOOOOOOOOOOY",".YYYYYYYYYY.","............","............"),
    "quill": (".........YY.",".......YYpY.","......YppYY.",".....YppYY..","....YppYY...","...YppYY....","...YpYY.....","..YYYY......","..YY........",".Y..........","YY..........","............"),
    "coin": ("............","....YYYY....","..YYOOOYYY..",".YOOppppOOY.",".YOppGGppOY.","YOOppGGppOOY","YOOppGGppOOY",".YOppppppOY.",".YOOOOOOOOY.","..YYYYYYYY..","....OOOO....","............"),
}
palette={"Y":"#d7aa69","p":"#edc583","P":"#f4d8a3","O":"#9e683e","R":"#b56e51","G":"#5b6655","y":"#c4935c"}
for name, rows in icons.items():
    sprite = Image.new("RGBA",(12,12))
    for y,row in enumerate(rows):
        for x,c in enumerate(row):
            if c in palette: sprite.putpixel((x,y), tuple(bytes.fromhex(palette[c][1:]))+(255,))
    sprite.save(output / (name + ".png"), optimize=True)
