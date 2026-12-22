"""Register archived SFU classroom diagrams to the 2024 interior outlines.

Each drawing has its own scale. The reference frame is a measured set of
wall centrelines on the source diagram, in pixels. Quarter turns are clockwise.
Furniture records contain only the table centres, depth, length and which
side the seats are on. Door swings do not establish accessibility.
"""
from math import atan2, cos, sin, pi, hypot, sqrt
from dataclasses import dataclass, field

import numpy as np
from shapely.geometry import LineString, Point
from shapely.ops import nearest_points

catalog = {}


@dataclass
class Drawing:
    key: str
    bounds: tuple
    turns: int
    front: str
    doors: tuple
    desks: list = field(default_factory=list)
    pods: list = field(default_factory=list)

    def __post_init__(self):
        catalog[tuple(self.key.split())] = self

    def table(self, x, y, side, count=3, length=70, depth=20, teacher=False):
        # side is the edge of the desk facing the seated person.
        self.desks.append((x, y, side, count, length, depth, teacher))

    def run(self, x, y, side, n, length=70, depth=20, count=3, stride=None):
        step = stride if stride is not None else length
        for j in range(n):
            self.table(x if side in 'RL' else x + j * step,
                       y + j * step if side in 'RL' else y, side, count, length, depth)

    def pod(self, x, y, across, turns=0):
        # Two trapezoids. 'across' measures between opposing flat edges.
        self.pods.append((x, y, across, turns))

    def groups(self):
        pods = []
        for x, y, across, quarters in self.pods:
            p = self.at(x, y)
            angle = atan2(self.down[0], self.down[1]) - quarters * pi/2
            radius = min(.92, across * sqrt(self.sx*self.sy/3))
            pods.append([round(float(p[0]),3), round(float(p[1]),3),
                         round(angle,5), round(radius,3)])
        return pods

    def orient(self, shape):
        # The campus drawing grid is slightly rotated from true north.
        # Majority wall direction is stable even with recesses and bevels.
        pts = list(shape.exterior.coords)
        s, c = 0, 0
        for (x, z), (a, b) in zip(pts, pts[1:]):
            w, h = a - x, b - z
            theta = 4 * atan2(h, w)
            s += sin(theta) * hypot(w, h)
            c += cos(theta) * hypot(w, h)
        angle = self.turns * pi / 2 + atan2(s, c) / 4
        self.right = np.array([cos(angle), sin(angle)])
        self.down = np.array([-sin(angle), cos(angle)])
        coords = np.array(pts)
        u = coords @ self.right
        v = coords @ self.down
        x, y, e, f = self.bounds
        self.sx = (max(u) - min(u)) / (e - x)
        self.sy = (max(v) - min(v)) / (f - y)
        self.origin = (min(u) - self.sx * x) * self.right + (min(v) - self.sy * y) * self.down
        return self

    def at(self, x, y):
        return self.origin + self.right * (x * self.sx) + self.down * (y * self.sy)

    def outward(self, side):
        return {'L': -self.right, 'T': -self.down, 'R': self.right, 'B': self.down}[side]

    def opening(self, shape, halls, others, edge, val, half=.533):
        x, y, e, f = self.bounds
        target = {'T': (val, y), 'B': (val, f), 'L': (x, val), 'R': (e, val)}[edge]
        xy, norm = self.at(*target), self.outward(edge)
        best = 1e5
        result = None
        pts = np.array(shape.exterior.coords)
        for start, end in zip(pts, pts[1:]):
            diff = end - start
            length = np.linalg.norm(diff)
            if length < 2 * half + .05:
                continue
            t = diff / length
            axis = np.array([-t[1], t[0]])
            if shape.contains(Point((start + end) * .5 + axis * .1)):
                axis = -axis
            if np.dot(axis, norm) < .906:
                continue
            k = float(np.clip(np.dot(xy - start, t), half+.081, length-half-.081))
            pos = start + k * t
            q = Point(pos + axis * .96)
            dst = nearest_points(q, halls)[1]
            distance = np.linalg.norm(xy - pos)
            loss = distance + q.distance(dst) * .75
            path = LineString([pos + axis*.14, pos + axis*.96, dst.coords[0]])
            if others.intersection(path.buffer(half, cap_style='flat')).area > .03:
                continue
            if loss < best and distance < 2.21:
                best = loss
                result = (pos, axis, half, dst)
        return result

    def furniture(self):
        desks = []
        for x, y, side, n, w, h, teacher in self.desks:
            # Avoid stretching stock desk sizes to follow a remodelled wall.
            sx, sy = (self.sx, self.sy) if side in 'TB' else (self.sy, self.sx)
            length = min(max(sx*w, n*.493), n*.734 if n>1 else 1.86)
            depth = min(max(sy*h, .419), .733)
            p = self.at(x, y)
            v = self.outward(side)
            desks.append([round(float(p[0]), 3), round(float(p[1]), 3),
                          round(atan2(v[0], v[1]), 5), round(length, 3),
                          round(depth, 3), n, int(teacher)])
        return desks


def seminar(num, bounds, turns, doors, tables):
    plan = Drawing('AQ '+str(num), bounds, turns, 'R', doors)
    x, y, gap, y2, u, v, step, mid, inner, teacher, length = tables
    plan.run(x, y, 'T', 2, length, stride=gap)
    plan.run(x, y2, 'B', 2, length, stride=gap)
    plan.run(u, v, 'L', 3 if len(inner)==2 else 2, length, stride=step)
    for z in inner:
        plan.table(mid, z, 'L', length=length)
    plan.table(*teacher, 'R', length=length, teacher=True)


# AQ, fifth floor. Each diagram is registered separately. For example,
# 5004 has a demonstration table in the corner. 5014 puts it at mid-wall.
seminar(5004,(55,51,343,337),0,(('B',308),('B',80)),
        (147,103,68,289,103,128,68,172,(162,230),(297,107),68))
seminar(5009,(49,54,339,341),0,(('B',311),('B',77)),
        (165,105,69,293,121,130,69,190,(165,233),(262,199),69))
seminar(5014,(50,51,344,345),0,(('B',305),('B',71)),
        (151,105,71,299,105,131,71,176,(162,242),(260,195),71))
seminar(5025,(53,53,341,341),1,(('B',309),('B',79)),
        (152,105,70,295,107,130,70,178,(165,235),(250,200),70))
seminar(5035,(43,49,337,343),1,(('B',307),('B',71)),
        (153,103,71,296,107,128,71,179,(164,235),(253,199),71))
seminar(5028,(71,48,315,351),1,(('B',288),('B',96)),
        (149,115,73,282,123,162,73,188,(198,),(246,199),73))
seminar(5038,(54,52,335,335),0,(('R',98),('B',84)),
        (147,114,73,279,121,160,73,186,(196,),(267,196),73))
seminar(5049,(82,48,323,347),2,(('B',298),('B',108)),
        (160,113,72,278,134,159,73,198,(195,),(256,196),72))
seminar(5050,(79,50,319,347),2,(('B',294),('B',106)),
        (151,120,73,284,125,166,73,190,(202,),(270,202),73))
seminar(5051,(71,47,315,344),2,(('B',288),('B',98)),
        (146,118,73,281,119,165,73,187,(200,),(266,201),73))

# Narrow conference rooms have a long central table facing both sides.
for num, bounds, turns, entry, x, top, base, left, right, first, step in [
    (5015,(99,49,281,353),0,256,186,118,285,161,213,165,73),
    (5019,(112,50,288,343),1,136,205,118,278,180,230,162,71),
    (5026,(107,48,291,351),1,266,195,117,284,169,221,164,73),
    (5027,(105,52,283,345),1,258,189,119,280,165,215,164,71),
    (5047,(105,43,285,347),2,130,203,115,282,177,229,162,73),
]:
    q = Drawing('AQ '+str(num),bounds,turns,'L' if entry>200 else 'R',(('B',entry),))
    q.table(x,top,'T',length=step)
    q.table(x,base,'B',length=step)
    q.run(left,first,'L',2,step)
    q.run(right,first,'R',2,step)

q=Drawing('AQ 5017',(58,60,327,328),0,'T',(('R',302),('T',94)))
q.run(118,163,'L',2,69)
q.run(276,163,'R',2,69)
q.run(162,257,'B',2,70)
q.table(197,195,'B')
q.table(195,103,'T',teacher=True)
q=Drawing('AQ 5036',(59,85,335,308),0,'B',(('L',123),('L',282)))
q.run(165,132,'T',2,67)
q.run(123,156,'L',2,68)
q.run(277,156,'R',2,68)
q.table(200,192,'T',length=67)
q.table(200,251,'B',length=67,teacher=True)
q=Drawing('AQ 5039',(63,19,317,366),1,'B',(('L',120),('L',288)))
q.run(163,80,'T',2,62,18)
q.run(163,249,'B',2,62,18)
q.run(123,103,'L',3,62,18)
q.run(264,103,'R',3,62,18)
q.table(241,307,'B',3,62,18,True)

# The teaching end and door positions of the fixed-seat rooms are visible
# in the archived photographs. The two large corner rooms have bevelled ends.
for num, turns, doors in [
    (5005,0,(('B',16),)), (5006,0,(('B',14),)), (5007,0,(('B',15),)),
    (5008,0,(('B',18),)), (5016,0,(('B',12),('B',91))),
    (5018,1,(('B',12),('B',91))), (5030,1,(('B',10),('B',91))),
    (5037,1,(('B',11),('B',91))),
]:
    Drawing('AQ '+str(num),(0,0,100,100),turns,'R',doors)

q=Drawing('AQ 2104',(22,45,360,356),0,'R',(('T',56),('T',325)))
for x in [75,132,190,247]:
    q.run(x,142,'L',3,70,19,stride=72)
q.table(306,286,'R',3,70,19,True)
q=Drawing('AQ 2122',(100,33,320,358),0,'R',(('L',316),))
for x in [146,193,243]:
    q.run(x,124,'L',3,71,19,stride=72)
q.table(272,198,'R',3,71,19,True)
q=Drawing('AQ 4125',(50,40,327,346),0,'B',(('B',280),))
for y in [94,140,186,231]:
    q.run(167,y,'T',2,74,20,stride=101)
q.table(168,293,'B',1,53,29,True)

# North classrooms in Blusson Hall. Each run has its own seat bank.
q=Drawing('BLU 10011',(76,37,314,352),2,'R',(('T',95),('T',296)))
for x in [114,151,188,225,262]:
    q.run(x,119,'L',3,44,15)
    q.run(x,280,'L',2,44,15)
q.table(278,289,'R',1,44,15,True)
q=Drawing('BLU 10021',(66,30,321,363),2,'T',(('T',85),('T',305)))
for j in range(7):
    for x in [99,146,241,288]:
        if not (j==0 and x==146):
            q.table(x,91+j*38.86,'B',3,47,15)
q.table(170,63,'T',1,47,15,True)
q=Drawing('BLU 10031',(38,66,364,304),2,'L',(('T',106),))
for x in [151,199,247,293]:
    for y in [130,213,270]:q.table(x,y,'R',3,56,19)
q.table(81,188,'L',1,56,18,True)
q=Drawing('BLU 10655',(91,39,294,379),3,'T',(('B',115),))
for y in [120,173,226,278,331]:q.run(169,y,'B',2,64,21)
q.table(160,78,'T',1,64,21,True)
q=Drawing('BLU 10901',(48,40,335,363),3,'L',(('B',81),))
for x in [142,207,271]:q.run(x,118,'R',3,77,25)
q.table(107,194,'L',1,77,25,True)
q=Drawing('BLU 10921',(66,30,320,364),2,'L',(('T',88),('T',297)))
for x in [130,165,201,237,273]:q.run(x,117,'R',5,47,15)
q.table(102,215,'L',1,47,15,True)
for num,x,y in [(11901,115,120),(11911,114,123)]:
    q=Drawing('BLU '+str(num),(47,57,358,342),0,'R',(('B',318),))
    for j in range(3):q.run(x+65*j,y,'L',3,77,25)
    q.table(294,198,'R',1,76,25,True)

# Twelve metres across the longer side of the SECB classrooms. The drawing
# has three three-person tables on either side of the cross aisle in each row.
for num, turns, first, y in [(1010,2,125,78),(1011,0,119,78),(1012,2,136,78),
                             (1013,0,124,79),(1014,2,126,72)]:
    q=Drawing('SECB '+str(num),(37,19,363,382),turns,'L',(('T',55),('T',342)))
    for j in range(5):
        q.run(first+39.25*j,y,'R',3,47.6,15)
        q.run(first+2.5+39.25*j,y+171,'R',3,47.6,15)
    q.table(first-44,y+240,'L',1,47.6,15,True)

for num,x,y in [(10051,119,122),(10061,115,124)]:
    q=Drawing('SWH '+str(num),(x-59,y-79,x+223,y+234),2,'T',
              (('T',x-28),('T',x+185)))
    for j in range(5):
        for i,chairs in enumerate([3,2,2,3]):
            q.table(x+i*54,y+j*44.75,'B',chairs,54,18)
    q.table(x+82,y-39,'T',1,54,18,True)

q=Drawing('TASC2 7201',(106,53,347,318),3,'B',(('T',210),))
q.table(232,133,'T',3,72,22)
q.table(232,260,'B',4,84,22)
for x,side in [(176,'L'),(288,'R')]:q.run(x,158,side,2,76,25)

# West Mall Centre. Most of the conference rooms use three tables at
# the closed end and a separate inward-facing pair down the centre.
def west(num,bounds,turns,front,door,mid,x0,x1,y0,y1,inner,faculty,step,deep=2):
    wall='L' if num not in (2531,3517) else 'R'
    q=Drawing('WMC '+str(num),bounds,turns,front,((wall,door),))
    opening_south=front=='B'
    back='T' if opening_south else 'B'
    thickness=round(step*.275)
    q.run(mid-step,y0,back,3,step,thickness)
    q.run(x0,y1,'L',deep,step,thickness)
    q.run(x1,y1,'R',deep,step,thickness)
    for y in inner:q.run(mid-step*.5 if deep==2 else mid,y,back,2 if deep==2 else 1,step,thickness)
    q.table(mid,faculty,front,1,step*.705,step*.438,True)
    return q

west(2260,(25,91,366,304),2,'T',128,210,123,296,265,161,[201],147,63)
west(2268,(28,89,376,303),2,'B',260,224,136,312,133,174,[198],251,64)
west(2501,(18,67,382,293),0,'B',231,212,121,303,110,153,[177],236,67)
west(2521,(25,78,376,318),2,'T',126,220,122,318,267,148,[194],131,73)
west(2523,(49,19,351,369),2,'B',321,214,129,299,199,239,[262],322,62)
q=Drawing('WMC 2530',(75,13,321,381),3,'R',(('T',101),))
q.table(206,243,'T',3,75,20)
q.table(206,297,'B',3,75,20)
q.table(158,270,'L',3,74,20)
q.table(254,270,'R',3,74,20)
west(2531,(20,51,378,324),0,'B',267,189,88,290,127,174,[201],261,74)
q=Drawing('WMC 2532',(15,27,365,342),2,'B',(('R',296),))
for y in [101,150,200,250]:
    for x in [74,135,237,298]:q.table(x,y,'T',3,59,16)
q.table(187,293,'B',1,42,26,True)
west(3251,(23,76,374,325),2,'T',121,216,114,317,279,156,[203],142,74)
west(3253,(43,30,359,371),2,'B',321,203,111,295,76,120,[133,190,249],317,67,3)
west(3517,(25,54,361,303),2,'B',255,168,67,268,104,152,[178],237,74)
west(3535,(39,23,365,366),2,'B',306,215,122,308,68,112,[125,181,242],310,68,3)

# RCB has a combination of perimeter rows, split-group tables and side
# teaching rooms. The long central seam is visible in the photographs.
q=Drawing('RCB 5100',(196,171,1008,982),0,'B',(('T',925),))
for x,y in [(391,374),(721,565),(391,756)]:q.pod(x,y,210)
q.table(861,834,'B',1,164,94,True)
# Keep the table groups and chair counts in these three small rooms.
# Allow space behind the pods and at the ends of the inner rows for the
# walker. The loose furniture can move up to 24 cm from the diagram.
q=Drawing('RCB 5118',(147,248,1000,840),0,'R',(('B',956),('B',535)))
for x,y in [(307,413),(724.5,413),(296,661),(730,661),(519,530)]:q.pod(x,y,146)
q.table(914,355,'R',1,114,67,True)
q=Drawing('RCB 5120',(94,217,1020,860),0,'R',(('B',912),('B',484)))
for y,side in [(337,'T'),(654,'B')]:q.run(346,y,side,3,186,51)
q.run(226,403.5,'L',2,184,51)
for x in [409,588]:q.table(x,518,'L',3,164,51)
q.table(824,515,'R',1,125,71,True)
q=Drawing('RCB 5125',(188,222,904,946),0,'B',(('R',327),))
q.run(412,348,'T',2,231,58)
for x,side in [(326,'L'),(728,'R')]:q.run(x,483,side,2,212,58)
for y in [497,640]:q.table(527,y,'T',3,190,58)
q.table(535,803,'B',1,143,83,True)
q=Drawing('RCB 6100',(202,173,983,956),0,'R',(('T',898),))
for x,y in [(413,373),(673,582),(413,763)]:q.pod(x,y,203)
q.table(855,830,'R',1,157,92,True)
q=Drawing('RCB 6101',(118,196,982,900),0,'B',(('T',197),))
q.run(481,346,'T',2,212,58)
for x,side in [(345,'L'),(829,'R')]:q.run(x,423,side,2,212,58)
for y in [484,651]:q.table(590,y,'T',3,212,58)
q.table(587,760,'B',1,142,83,True)
q=Drawing('RCB 6122',(168,146,950,966),0,'R',(('B',816),))
for y,side in [(324,'T'),(715,'B')]:q.run(445,y,side,2,237,65)
q.run(293,410,'L',2,237,65)
q.table(772,519,'R',1,159,94,True)
q=Drawing('RCB 6125',(107,314,1031,767),0,'R',(('R',370),))
for x,y in [(213,459),(434,460),(649,459),(868,462),(325,626),(538,617),(764,617)]:q.pod(x,y,118)
q.table(953,666,'R',1,93,55,True)
q=Drawing('RCB 6136',(96,104,969,976),0,'R',(('R',306),))
for x,y in [(371,255),(674,259),(281,546),(534,549),(384,830),(688,834)]:q.pod(x,y,148)
q.table(814,536,'R',1,117,69,True)
q=Drawing('RCB 7100',(113,126,968,967),0,'B',(('R',196),('R',867)))
for x,y in [(272,378),(538,378),(778,383),(260,644),(522,647),(773,647)]:q.pod(x,y,145,1)
q.table(452,837,'B',1,113,66,True)
for num,bounds,door,left,right,row,y,mid,front,pitch in [
    (7101,(144,214,989,876),291,318,776,470,743,547,381,201),
    (7102,(136,210,1000,882),817,304,770,469,747,538,354,204),
]:
    q=Drawing('RCB '+str(num),bounds,0,'T',(('R',door),))
    q.run(mid-pitch/2,y,'B',2,pitch,55)
    for x,side in [(left,'L'),(right,'R')]:q.run(x,row,side,2,pitch,55)
    for inner in [490,622]:q.table(mid,inner,'B',3,pitch,55)
    q.table(mid,front,'T',1,137,79,True)
q=Drawing('RCB 7105',(191,246,997,848),0,'T',(('R',302),))
for y in [415,555,696]:q.run(382,y,'B',2,230,64)
q.table(879,537,'R',1,154,91,True)
for num,bounds,door,xs,y,step,x,yf in [
    (8104,(129,272,991,783),351,[294,463,629],451,204,832,654),
    (8105,(124,279,958,808),729,[270,448,624],397,215,840,389),
    (8106,(136,280,950,793),346,[313,487,658],464,209,825,677),
]:
    q=Drawing('RCB '+str(num),bounds,0,'R',(('R',door),))
    for col in xs:q.run(col,y,'L',2,step,round(step*.276))
    q.table(x,yf,'R',1,round(step*.67),round(step*.39),True)

# AQ 5118 is a meeting room in the 2024 survey. The AV archive and
# published class timetables also show it used for teaching.
q=Drawing('AQ 5118',(28,26,327,321),0,'L',(('L',126),('T',126)))
for y,side in [(93,'T'),(270,'B')]:q.run(165,y,side,2,78,22)
q.run(271,142,'R',2,78,22)
q.table(115,182,'L',3,78,22,True)
q.table(202,182,'R',3,78,22)
