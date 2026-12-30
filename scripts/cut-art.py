"""Cuts the dancers, the lotus corner and the leaf branch out of the owner's pictures. python scripts/cut-art.py <folder with 32.webp> <proof.png>"""
import sys
import cv2, numpy as np
from PIL import Image
src, proof = sys.argv[1], sys.argv[2]
rgb = lambda p: np.asarray(Image.open(p).convert("RGB")).copy()
home = rgb(f"{src}/32.webp"); print(home.shape)
def up(a, k):
    b = cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4)
    return cv2.addWeighted(b, 1.3, cv2.GaussianBlur(b, (0, 0), 1.5), -.3, 0)
def trim(o):
    ys, xs = np.where(o[..., 3] > 25); return o[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
def bleed(a, al):
    """Pushes the inside colour out under soft edges, so no sky shows as a halo."""
    w = (al > 235).astype(np.float32)[..., None]; num = cv2.GaussianBlur(a.astype(np.float32) * w, (0, 0), 4); den = cv2.GaussianBlur(w[..., 0], (0, 0), 4)[..., None]
    return np.where(w > 0, a, np.where(den > .02, num / np.maximum(den, .02), a)).clip(0, 255).astype(np.uint8)
def traced(outline, holes=(), k=4):
    """Cuts along a line drawn by hand in the pixels of the picture."""
    pts = np.array(outline); x0, y0 = pts.min(0) - 4; x1, y1 = pts.max(0) + 4; a = up(home[y0:y1, x0:x1], k)
    m = np.zeros(a.shape[:2], np.uint8); cv2.fillPoly(m, [((pts - (x0, y0)) * k).astype(np.int32)], 255)
    for hole in holes: cv2.fillPoly(m, [((np.array(hole) - (x0, y0)) * k).astype(np.int32)], 0)
    m = ((cv2.GaussianBlur(m, (0, 0), 5) > 135) * 255).astype(np.uint8)
    # leaves that were caught between the line and the body
    rim = m & ~cv2.erode(m, np.ones((41, 41), np.uint8)); r, g, b = [cv2.GaussianBlur(a, (0, 0), 1.5)[..., i].astype(int) for i in range(3)]
    m[(rim > 0) & (g > r * .9) & (g > b * 1.1) & (r < 130)] = 0; m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    al = cv2.GaussianBlur(cv2.erode(m, np.ones((3, 3), np.uint8)), (0, 0), 1.3)
    return trim(np.dstack([bleed(a, al), al]))
ONE = [(617,537),(623,532),(632,533),(638,543),(644,552),(650,555),(662,556),(667,550),(660,538),(658,530),(668,527),(681,516),(692,527),(701,532),(699,541),(690,543),(690,556),(700,560),(718,565),(723,562),(716,551),(712,546),(718,543),(724,553),(732,564),(731,571),(722,575),(698,580),(692,590),(688,604),(694,606),(694,618),(705,632),(711,652),(716,690),(713,697),(717,704),(727,708),(722,711),(702,710),(700,697),(670,694),(658,689),(652,700),(646,700),(644,695),(650,686),(645,682),(634,668),(628,652),(636,634),(650,616),(650,604),(660,600),(656,580),(655,568),(646,566),(632,558),(625,546),(624,543),(617,543)]
TWO = [(732,483),(748,483),(756,474),(770,473),(781,459),(788,474),(786,488),(782,500),(778,512),(776,517),(790,521),(804,515),(800,510),(806,506),(816,508),(824,516),(824,530),(819,524),(810,536),(803,550),(790,546),(784,546),(782,553),(785,563),(800,575),(803,583),(792,584),(786,578),(788,590),(788,596),(795,617),(788,622),(787,645),(778,662),(760,684),(757,692),(752,697),(754,707),(764,712),(757,716),(735,708),(734,694),(729,697),(724,709),(719,694),(721,672),(727,650),(733,625),(726,613),(732,590),(744,567),(741,545),(739,525),(742,515),(750,508),(745,495),(738,490)]
one = traced(ONE); two = traced(TWO, [[(783,537),(801,532),(808,526),(801,541),(785,542)]])
# corner: green leaves and the white flower
c = up(home[540:941, 0:700], 2); h = cv2.cvtColor(c, cv2.COLOR_RGB2HSV).astype(int); r, g, b = [c[..., i].astype(int) for i in range(3)]
cream = np.clip((np.minimum(r, g) - 128) / 40, 0, 1) * np.clip((b - 95) / 40, 0, 1) * np.clip((r - g + 12) / 10, 0, 1)
maroon = np.clip((r - g * 1.45 - 6) / 14, 0, 1)
yy = np.arange(c.shape[0])[:, None]; xx = np.arange(c.shape[1])[None]
soft = cv2.GaussianBlur(np.dstack([cream, maroon]).astype(np.float32), (0, 0), 2)
green = (1 - np.clip(soft[..., 0] * 1.3, 0, 1)) * (1 - np.clip(soft[..., 1] * 1.3, 0, 1))
fl = np.zeros(green.shape, np.uint8); cv2.fillPoly(fl, [np.array([[270, 470], [300, 385], [405, 360], [490, 335], [530, 395], [590, 402], [632, 388], [640, 460], [705, 500], [690, 590], [480, 605], [330, 550]])], 1)
petal = ((h[..., 2] > 150) & (r > 140) & (g > 105) & (fl > 0)).astype(np.float32); petal = cv2.morphologyEx(petal, cv2.MORPH_CLOSE, np.ones((13, 13)))
al = (np.maximum(cv2.GaussianBlur(green.astype(np.float32), (0, 0), 1.2), cv2.GaussianBlur(petal, (0, 0), 1)) * 255).astype(np.uint8)
al = cv2.morphologyEx(al, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); keep = np.zeros(al.shape, np.uint8)
cv2.fillPoly(keep, [(np.array([(0,15),(82,15),(82,95),(150,108),(150,168),(230,196),(300,205),(345,215),(352,238),(400,240),(430,268),(452,315),(505,332),(560,366),(605,386),(700,372),(845,415),(895,520),(0,520)]) * 1400 / 900).astype(np.int32)], 255)
cv2.ellipse(al, (572, 725), (95, 75), 25, 0, 360, 255, -1)  # a pale leaf that reads as sky
al = np.minimum(al, cv2.GaussianBlur(keep, (0, 0), 3)); corner = np.dstack([bleed(c, al), al])
# branch from the mask picture
f = rgb("public/art/festival-mask.webp")[0:390, 545:1290]; r, g, b = [f[..., i].astype(int) for i in range(3)]
al = np.clip((np.maximum(r, g) - b - 48) / 34, 0, 1) * np.clip((222 - g) / 30, 0, 1); al = (cv2.GaussianBlur(al.astype(np.float32), (0, 0), .8) * 255).astype(np.uint8); al[372:] = 0
branch = np.dstack([bleed(f, al), al])[:, ::-1]
for n, i in (("dancer-one", one), ("dancer-two", two), ("lotus-leaves", corner), ("branch", branch)):
    Image.fromarray(i).save(f"public/art/{n}.webp", quality=88, method=6); print(n, i.shape)
W = Image.new("RGB", (1500, 1000), (87, 18, 23)); W.paste((250, 228, 200), (0, 0, 1500, 480))
for i, (x, y, z) in ((one, (10, 10, 460)), (two, (330, 10, 460)), (branch, (760, 0, 740)), (corner, (0, 480, 900)), (one, (950, 500, 460)), (two, (1230, 500, 460))):
    p = Image.fromarray(i); p.thumbnail((z, 460 if z == 460 else z)); W.paste(p, (x, y), p)
W.save(proof)
