"""Draws the map data for the site from OpenStreetMap downloads.

  python scripts/build-map.py <folder with roads.json small.json water.json parks.json>

Each file is an Overpass API answer with "out geom". Writes lib/map/data.json.
Map units are 10 metres, x to the east and y to the south, with Lakvila Resort at 0, 0.
Road distances are the shortest way along the mapped roads. Times are estimates from the kind of road.
Map data (c) OpenStreetMap contributors, ODbL. Keep the credit on the page.
"""
import heapq, json, math, sys
from pathlib import Path

src = Path(sys.argv[1])
HOME = (6.4052552, 81.3575114)
KX = math.cos(math.radians(HOME[0])) * 111320 / 10
KY = 110574 / 10
BOX = (-1500, -700, 1600, 1750)  # what the page can ever show

PLACES = [
    ("devalaya", 6.41780, 81.33365), ("kiri-vehera", 6.42330, 81.33236), ("vedahiti-kanda", 6.38700, 81.33600),
    ("sella-kataragama", 6.43813, 81.30266), ("katagamuwa-gate", 6.38862, 81.41383), ("sithulpavva", 6.38763, 81.45062),
    ("tissamaharama", 6.27979, 81.29148),
]
SPEED = {"trunk": 50, "primary": 45, "secondary": 40, "tertiary": 35, "unclassified": 25, "residential": 20, "living_street": 15, "service": 15, "track": 12, "pedestrian": 8}

xy = lambda lat, lon: ((lon - HOME[1]) * KX, -(lat - HOME[0]) * KY)
read = lambda name: json.loads((src / name).read_text(encoding="utf8"))["elements"]


def simplify(pts, tol):
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    length = math.hypot(x2 - x1, y2 - y1)
    best, at = 0, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        d = abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / length if length > 1e-6 else math.hypot(x - x1, y - y1)
        if d > best:
            best, at = d, i
    return simplify(pts[: at + 1], tol)[:-1] + simplify(pts[at:], tol) if best > tol else [pts[0], pts[-1]]


def path(pts, tol, close=False):
    s = simplify(pts, tol)
    n = lambda v: f"{v:.1f}".rstrip("0").rstrip(".").replace("-0", "0") if abs(v) < 0.05 else f"{v:.1f}".rstrip("0").rstrip(".")
    return "M" + "L".join(f"{n(x)} {n(y)}" for x, y in s) + ("Z" if close else "")


inside = lambda pts: any(BOX[0] < x < BOX[2] and BOX[1] < y < BOX[3] for x, y in pts)
line = lambda e: [xy(p["lat"], p["lon"]) for p in e["geometry"]]


def rings(rel):
    """Joins the pieces of a relation's outline into closed rings."""
    parts = [[(p["lat"], p["lon"]) for p in m["geometry"]] for m in rel.get("members", []) if m.get("geometry") and m.get("role") != "inner" and m["type"] == "way"]
    out = []
    while parts:
        ring = parts.pop()
        grown = True
        while grown and ring[0] != ring[-1]:
            grown = False
            for i, p in enumerate(parts):
                if p[0] == ring[-1]: ring += p[1:]
                elif p[-1] == ring[-1]: ring += p[-2::-1]
                elif p[-1] == ring[0]: ring = p[:-1] + ring
                elif p[0] == ring[0]: ring = p[:0:-1] + ring
                else: continue
                parts.pop(i); grown = True
                break
        out.append([xy(*p) for p in ring])
    return out


roads, small, water, parks = read("roads.json"), read("small.json"), read("water.json"), read("parks.json")

# Shortest way along the roads -----------------------------------------------------------------
graph, where = {}, {}
for e in roads + small:
    kind = e["tags"]["highway"]
    for (a, pa), (b, pb) in zip(zip(e["nodes"], line(e)), list(zip(e["nodes"], line(e)))[1:]):
        d = math.hypot(pa[0] - pb[0], pa[1] - pb[1]) * 10
        t = d / 1000 / SPEED[kind] * 60
        graph.setdefault(a, []).append((b, d, t)); graph.setdefault(b, []).append((a, d, t))
        where[a], where[b] = pa, pb
near = lambda p: min(where, key=lambda n: math.hypot(where[n][0] - p[0], where[n][1] - p[1]))
start = near((0, 0))
cost, back, km, queue = {start: 0}, {}, {start: 0}, [(0, start)]
while queue:
    c, n = heapq.heappop(queue)
    if c > cost[n]: continue
    for m, d, t in graph[n]:
        if c + t < cost.get(m, 1e9):
            cost[m], back[m], km[m] = c + t, n, km[n] + d
            heapq.heappush(queue, (c + t, m))

places = []
for name, lat, lon in PLACES:
    p = xy(lat, lon)
    reach = [n for n in cost]
    end = min(reach, key=lambda n: math.hypot(where[n][0] - p[0], where[n][1] - p[1]))
    way = [end]
    while way[-1] != start: way.append(back[way[-1]])
    pts = [(0, 0)] + [where[n] for n in reversed(way)]
    gap = math.hypot(where[end][0] - p[0], where[end][1] - p[1]) * 10
    total = km[end] + gap + math.hypot(*where[start]) * 10
    places.append({"id": name, "x": round(p[0], 1), "y": round(p[1], 1), "km": round(total / 1000, 1), "minutes": round(cost[end] + gap / 1000 / 5 * 60), "route": path(pts, 0.6)})
    print(f"{name:18} {total/1000:5.1f} km  {cost[end]:4.0f} min drive  walk from road {gap:4.0f} m  start gap {math.hypot(*where[start])*10:.0f} m")

major = [path(line(e), 1.2) for e in roads if e["tags"]["highway"] in ("trunk", "primary", "secondary") and inside(line(e))]
minor = [path(line(e), 1.2) for e in roads if e["tags"]["highway"] in ("tertiary", "unclassified") and inside(line(e))]
lanes = [path(line(e), 0.7) for e in small if e["tags"]["highway"] != "service"]
river = [path(line(e), 1.2) for e in water if e["type"] == "way" and e["tags"].get("waterway") and "Menik" in str(e["tags"]) and inside(line(e))]
size = lambda pts: (max(x for x, _ in pts) - min(x for x, _ in pts)) * (max(y for _, y in pts) - min(y for _, y in pts))
lakes = [path(line(e), 2.2, True) for e in water if e["type"] == "way" and not e["tags"].get("waterway") and inside(line(e)) and size(line(e)) > 1800]
lakes += [path(r, 2.2, True) for e in water if e["type"] == "relation" for r in rings(e) if len(r) > 3 and inside(r) and size(r) > 1800]
forest = [path(r, 3, True) for e in parks for r in rings(e) if len(r) > 3]
data = {"major": "".join(major), "minor": "".join(minor), "lanes": "".join(lanes), "river": "".join(river), "lakes": "".join(lakes), "forest": "".join(forest), "places": places}
out = Path(__file__).resolve().parent.parent / "lib" / "map" / "data.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(data, separators=(",", ":")), encoding="utf8")
print({k: len(v) for k, v in data.items()}, out.stat().st_size // 1024, "KB")
