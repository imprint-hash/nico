# Mum's home, cut open like a doll's house: the living room and the kitchen side by side.
# PART=look one photo, PART=fly:living / fly:kitchen the camera's flight into a room, PART=idle the slow turn at the start.
import bpy, math, os, sys, random
from mathutils import Vector
D = os.path.dirname(os.path.abspath(__file__)); part = os.environ.get('PART', 'look'); random.seed(8); bpy.ops.wm.open_mainfile(filepath=os.path.join(D, 'room.blend')); S = bpy.context.scene; C = S.collection; KX, KY, KZ = 27.0, -2.0, 3.9; F = -5.2
with bpy.data.libraries.load(os.path.join(D, 'kitchen.blend')) as (a, b): b.objects = [n for n in a.objects]
skip = ('k_wall', 'k_floor', 'k_carc0', 'k_door0', 'k_bar0', 'k_carc5', 'k_door5', 'k_bar5', 'k_kick', 'a', 'b_')
for o in b.objects:
    if o is None: continue
    if o.type == 'LIGHT' or o.type == 'CAMERA' or o.name.split('.')[0] in skip or o.name.startswith('b_'): continue
    C.objects.link(o); o.location += Vector((KX, KY, KZ))
    if o.name.startswith('k_top'): o.scale.x = 25.6/40
for o in list(C.objects):
    if o.name in ('wall', 'floor', 'skirting', 'rail') or o.type in ('LIGHT', 'CAMERA') or o.name.startswith(('b_', 'body_', 'ph_')) : bpy.data.objects.remove(o)
def mat(n, c, r, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
g = bpy.data.materials.get; WALL, OAK, WHITE, WALNUT, TILE, BRASS, LEAF, POT = g('wall'), g('oak'), g('whitepaint'), g('walnut'), g('tiles'), g('brass'), g('leaf'), g('pot')
SAGE, CUT, SOFA, CUSH, RUG, RUG2, CREAM, GLASS, LINEN = mat('sage', (.56, .60, .50), .9), mat('cut', (.90, .88, .83), .8), mat('sofa', (.23, .33, .30), .95), mat('cush', (.72, .46, .12), .95), mat('rug', (.66, .56, .42), 1), mat('rug2', (.45, .20, .13), 1), mat('warmwall', (.80, .76, .66), .9), mat('pane', (.7, .85, 1), .1, Emission_Color=(.75, .88, 1, 1), Emission_Strength=1.6), mat('linen', (.86, .82, .74), 1)
def box(n, x0, x1, y0, y1, z0, z1, m, bevel=.05, soft=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0+x1)/2, (y0+y1)/2, (z0+z1)/2)); o = bpy.context.object; o.name = n; o.scale = (x1-x0, y1-y0, z1-z0); bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m)
    if bevel: k = o.modifiers.new('b', 'BEVEL'); k.width = bevel; k.segments = 5 if bevel > .2 else 2; bpy.ops.object.shade_smooth_by_angle(angle=.8)
    return o
def rod(n, x, y, z0, z1, r, m, r2=None): bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r if r2 is None else r2, depth=z1-z0, location=(x, y, (z0+z1)/2), vertices=40); o = bpy.context.object; o.name = n; o.data.materials.append(m); bpy.ops.object.shade_smooth_by_angle(angle=.8); return o
T, FRONT, L0, L1, K1 = 15.5, -25.5, -14.3, 14.1, 40.2
# walls are thick and their cut tops are pale, so the house reads like a model
box('fl_l', L0, L1, FRONT, 2, F-.12, F, OAK, 0); box('fl_k', L1, K1, FRONT, 2, F-.12, F, mat('kfl', (.62, .58, .50), .5), 0); box('slab', L0-.7, K1+.7, FRONT-.6, 2.9, F-1.1, F-.12, CUT, .12)
def wall(n, x0, x1, y0, y1, inner, axis, holes=()):
    o = box(n, x0, x1, y0, y1, F, F+T, CUT, 0); return o
wall('w_back', L0-.6, K1+.6, 2.15, 2.75, 0, 0); wall('w_left', L0-.6, L0-.12, FRONT, 2.75, 0, 0); wall('w_right', K1+.12, K1+.6, FRONT, 2.75, 0, 0); 
box('p_back', L0, L1-.3, 2.0, 2.16, F, F+T, SAGE, 0); box('p_left', L0-.13, L0, FRONT, 2.1, F, F+T, SAGE, 0); box('p_kback', L1+.3, K1, 2.0, 2.16, F, F+T, TILE, 0); box('p_kright', K1, K1+.13, FRONT, 2.1, F, F+T, CREAM, 0)
# the wall between the rooms stops half way, like an open doorway
box('w_mid', L1-.25, L1+.25, -9.5, 2.1, F, F+T, CUT, 0); box('p_mid', L1-.3, L1-.24, -9.5, 2.1, F, F+T, SAGE, 0); box('p_mid2', L1+.24, L1+.3, -9.5, 2.1, F, F+T, CREAM, 0); box('w_mid2', L1-.25, L1+.25, FRONT, -19, F, F+4.5, CUT, .04)
box('sk1', L0, L1-.3, 1.86, 2.0, F, F+1.1, WHITE, .03); box('sk2', L0, L0+.14, FRONT, 2, F, F+1.1, WHITE, .03)
# windows
box('win1', L0-.02, L0+.05, -15.5, -8, F+4.5, F+12, GLASS, 0); [box(f'wf{i}', L0-.02, L0+.2, a, b, c, d, WHITE, .03) for i, (a, b, c, d) in enumerate(((-15.8, -7.7, F+12, F+12.4), (-16, -7.5, F+4.1, F+4.5), (-15.8, -15.4, F+4.3, F+12.2), (-8.1, -7.7, F+4.3, F+12.2), (-11.9, -11.6, F+4.3, F+12.2)))]
for i, y in enumerate((-17, -6.9)):
    for j in range(7): rod(f'cur{i}{j}', L0+.45+.12*(j % 2), y-.9+j*.3, F+.3, F+12.8, .2, LINEN)
box('win2', K1-.05, K1+.02, -15, -8.5, F+5.5, F+12, GLASS, 0); [box(f'kf{i}', K1-.2, K1+.02, a, b, c, d, WHITE, .03) for i, (a, b, c, d) in enumerate(((-15.3, -8.2, F+12, F+12.4), (-15.5, -8, F+5.1, F+5.5), (-15.3, -14.9, F+5.3, F+12.2), (-8.6, -8.2, F+5.3, F+12.2), (-11.9, -11.6, F+5.3, F+12.2)))]
# living room: rug, sofa, armchair, low table with the phone on it
box('rug', -9, 8, -21, -7.5, F, F+.1, RUG, .04); box('rug_in', -8.3, 7.3, -20.3, -8.2, F+.02, F+.115, RUG2, .03); box('rug_in2', -7.9, 6.9, -19.9, -8.6, F+.03, F+.125, RUG, .03)
def sofa(x, y, w, d, turn, m, n, seats):
    P = [box(n+'base', -w/2, w/2, -d/2, d/2, F+.7, F+1.9, m, .25), box(n+'back', -w/2, w/2, -d/2, -d/2+1.1, F+1.2, F+4.6, m, .45), box(n+'a1', -w/2-.5, -w/2+.5, -d/2, d/2, F+.7, F+3.1, m, .4), box(n+'a2', w/2-.5, w/2+.5, -d/2, d/2, F+.7, F+3.1, m, .4)]
    for i in range(seats): a = -w/2+.55+i*(w-1.1)/seats; P.append(box(f'{n}c{i}', a+.03, a+(w-1.1)/seats-.03, -d/2+.9, d/2+.05, F+1.8, F+2.6, m, .3))
    for sx in (-1, 1):
        for sy in (-1, 1): P.append(rod(f'{n}l{sx}{sy}', sx*(w/2-.3), sy*(d/2-.4), F, F+.8, .1, WALNUT, .16))
    e = bpy.data.objects.new(n, None); C.objects.link(e); [setattr(o, 'parent', e) for o in P]; e.location = (x, y, 0); e.rotation_euler.z = math.radians(turn); return e
s = sofa(-1, -21.2, 11, 4.2, 0, SOFA, 'sofa', 3); a = sofa(9.6, -13.5, 3.9, 4, 72, mat('chair', (.62, .35, .13), .95), 'arm', 1)
for x, r, m in ((-5.4, .3, CUSH), (3.4, -.35, LINEN), (2.1, .1, mat('cu3', (.5, .2, .12), .95))): o = box('cushion', -.95, .95, -.3, .3, -.9, .9, m, .28); o.location = (x, -21.7, F+3.5); o.rotation_euler = (-.3, r, r*.3)
rod('tbl', -1, -14.3, F+1.75, F+1.95, 2.7, WALNUT); [rod(f'tl{i}', -1+1.5*math.cos(t), -14.3+1.5*math.sin(t), F+.1, F+1.8, .1, WALNUT, .15) for i, t in enumerate((.6, 2.7, 4.8))]
o = box('phone_t', -.37, .37, -.78, .78, 0, .08, mat('ph', (.02, .02, .025), .1, Coat_Weight=1), .03); o.location = (-.1, -14.6, F+1.95); o.rotation_euler.z = -.5; rod('cup_t', -2.2, -13.6, F+1.95, F+2.75, .36, g('cup') or WHITE, .42)
# pictures and a shelf
for i, (y, z, w, h, c) in enumerate(((-3.6, 9, 3.4, 4.2, (.62, .30, .16)), (-.3, 9.8, 2.2, 2.7, (.20, .34, .36)))): box(f'pf{i}', L0, L0+.16, y-w/2, y+w/2, F+z-h/2, F+z+h/2, WALNUT, .03); box(f'pi{i}', L0+.1, L0+.19, y-w/2+.25, y+w/2-.25, F+z-h/2+.25, F+z+h/2-.25, mat(f'art{i}', c, .9), 0)
for k, z in enumerate((3.2, 6.2, 9.2)):
    box(f'sh{k}', L1-1.7, L1-.3, -8.8, -4.4, F+z, F+z+.16, WALNUT, .02); y = -8.6
    while y < -5.2: w = .22+.25*random.random(); h = 1.4+.8*random.random(); box('bk', L1-1.5, L1-.5, y, y+w, F+z+.16, F+z+.16+h, mat('bk', random.choice(((.45, .09, .07), (.10, .19, .27), (.72, .55, .24), (.25, .33, .22), (.78, .72, .6))), .8), .02); y += w+.02
# kitchen: fridge, table, chairs, hanging lamp, mat
box('fridge', K1-6, K1-.2, -3.2, 1.9, F, F+17.5-4, mat('fridge', (.80, .78, .70), .3, Coat_Weight=.4), .3); [box(f'fh{i}', K1-5.6, K1-5.4, -3.5, -3.35, a, b, BRASS, .04) for i, (a, b) in enumerate(((F+3, F+7), (F+9, F+11.5)))]; box('fl', K1-6, K1-.2, -3.24, -3.1, F+8, F+8.1, mat('seam', (.3, .3, .28), .9), 0)
tx, ty = KX+1, -15.5; rod('kt', tx, ty, F+6.6, F+6.9, 4.1, g('oaktop') or OAK); rod('kl', tx, ty, F, F+6.6, .9, WHITE, .35); rod('kb', tx, ty, F, F+.3, 2.2, WHITE, 1.9)
for i, t in enumerate((.5, 2.3, 3.9, 5.4)):
    cx, cy = tx+5*math.cos(t), ty+5*math.sin(t); e = bpy.data.objects.new('ch', None); C.objects.link(e); Q = [box('cs', -1.5, 1.5, -1.4, 1.4, F+3.9, F+4.2, WALNUT, .12), box('cb', -1.45, 1.45, 1.2, 1.4, F+6.4, F+8.3, WALNUT, .09)]+[rod('cl', sx*1.25, sy*1.2, F, F+(8.2 if sy > 0 else 4), .12, WALNUT) for sx in (-1, 1) for sy in (-1, 1)]; [setattr(o, 'parent', e) for o in Q]; e.location = (cx, cy, 0); e.rotation_euler.z = t-math.pi/2
rod('bowl', tx, ty, F+6.9, F+7.7, .7, POT, 1.3); [bpy.ops.mesh.primitive_uv_sphere_add(radius=.5, location=(tx+.6*math.cos(t), ty+.6*math.sin(t), F+7.8)) or bpy.context.object.data.materials.append(mat('fruit', c, .4)) for t, c in ((0, (.75, .25, .05)), (2, (.7, .08, .05)), (4, (.35, .5, .08)))]
box('kmat', KX+.5, KX+7.5, -8.2, -5, F, F+.1, RUG2, .03)
def area(loc, at, size, e, c): d = bpy.data.lights.new('a', 'AREA'); d.energy = e; d.size = size; d.color = c; o = bpy.data.objects.new('a', d); o.location = loc; o.rotation_euler = (Vector(at)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); C.objects.link(o)
area((34, -50, 46), (13, -10, F), 16, 42000, (1, .94, .86)); area((-36, -40, 38), (8, -10, F), 24, 15000, (.84, .91, 1)); area((-9, -22, 15), (0, 2, 2), 12, 1100, (.9, .94, 1))
for x, y, z, e in ((-10.9, -.1, F+12.3, 900), (KX+1, -15.5, F+12, 500)): d = bpy.data.lights.new('p', 'POINT'); d.energy = e; d.color = (1, .64, .34); d.shadow_soft_size = .6; o = bpy.data.objects.new('p', d); o.location = (x, y, z); C.objects.link(o)
S.world.node_tree.nodes['Background'].inputs[1].default_value = .55; S.render.film_transparent = True; S.view_settings.view_transform = 'AgX'; S.cycles.use_denoising = True; S.cycles.max_bounces = 4; S.render.threads_mode = 'FIXED'; S.render.threads = int(os.environ.get('THREADS', 6))
for o in C.objects:
    if o.name.startswith('tv_') or o.name.startswith(('mw_', 'wm_')): o.hide_render = part.startswith('fly')
cam = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', cam); C.objects.link(c); S.camera = c; c.rotation_mode = 'QUATERNION'; cam.clip_end = 400
MID = Vector((13, -11.5, -1)); OUT = dict(at=Vector((-16, -84, 66)), to=MID, lens=50)
END = dict(living=dict(at=Vector((0, -27, 5)), pitch=-2.5, lens=38), kitchen=dict(at=Vector((KX, KY-27, KZ+1)), pitch=-4, lens=36))
def look(at, to): return (to-at).to_track_quat('-Z', 'Y')
def aim(k, room):  # k=0 above the house, k=1 standing in the room
    e = k*k*k*(k*(6*k-15)+10); E = END[room]; d = Vector((0, math.cos(math.radians(E['pitch'])), math.sin(math.radians(E['pitch'])))); tgt = E['at']+d*27; up = math.sin(e*math.pi)*6
    c.location = OUT['at'].lerp(E['at'], e)+Vector((0, -4*math.sin(e*math.pi), up*.4)); c.rotation_quaternion = look(OUT['at'], OUT['to']).slerp(look(E['at'], tgt), min(1, e*1.06) if e < .999 else 1); cam.lens = OUT['lens']+(E['lens']-OUT['lens'])*e
fast = os.environ.get('SAMPLES'); S.cycles.samples = int(fast or 32); W = int(os.environ.get('WIDTH', 1280)); S.render.resolution_x, S.render.resolution_y = W, W*9//16; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
def shoot(f): S.render.filepath = f; bpy.ops.render.render(write_still=True)
if part == 'look': aim(0, 'living'); shoot(os.path.join(D, '..', 'chk', 'house.png'))
if part == 'home': aim(0, 'living'); shoot(os.path.join(D, 'house.png'))
if part.startswith('fly'):
    _, room, a, b, n = part.split(':'); S.render.use_persistent_data = True; os.makedirs(os.path.join(D, 'fly'), exist_ok=True)
    for i in range(int(a), int(b)): aim(i/(int(n)-1), room); shoot(os.path.join(D, 'fly', f'{room}_{i:03d}.png'))
print('BAKED', part)
