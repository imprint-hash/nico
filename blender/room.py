# Grandma's living room. Blender works out the real light once (Cycles) and paints it onto the walls and furniture, so the website stays fast.
import bpy, math, os, random
D = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(D, '..', 'web'); bpy.ops.wm.open_mainfile(filepath=os.path.join(D, 'kit.blend')); S = bpy.context.scene; C = S.collection; random.seed(4)
for o in list(C.objects):
    if o.name.startswith(('b_', 'body_')): o.hide_render = True
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = int(os.environ.get('SAMPLES', 48)); S.cycles.use_denoising = True; S.cycles.max_bounces = 5; S.render.threads_mode = 'FIXED'; S.render.threads = 7
def nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; return m, n, n.nodes['Principled BSDF']
def plain(name, c, r, **k):
    m, n, b = nodes(name); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def wood(name, a, b2, scale, rough=.42):
    m, n, b = nodes(name); tc = n.nodes.new('ShaderNodeTexCoord'); mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale; ns = n.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 2.2; ns.inputs['Detail'].default_value = 9; ns.inputs['Roughness'].default_value = .62; ns.inputs['Distortion'].default_value = .7; r = n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[0].color = (*a, 1); r.color_ramp.elements[1].position = .72; r.color_ramp.elements[1].color = (*b2, 1)
    n.links.new(tc.outputs['Object'], mp.inputs['Vector']); n.links.new(mp.outputs['Vector'], ns.inputs['Vector']); n.links.new(ns.outputs['Fac'], r.inputs['Fac']); n.links.new(r.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; return m
WALNUT = wood('walnut', (.10, .042, .018), (.26, .125, .058), (.35, 5, 5)); OAK = wood('oak', (.30, .17, .085), (.50, .32, .18), (.3, 3.2, 3)); WALL = plain('wall', (.56, .60, .50), .9); WHITE = plain('whitepaint', (.82, .80, .74), .5); BRASS = plain('brass', (.75, .52, .22), .25, Metallic=1.0); POT = plain('pot', (.80, .74, .64), .6); LEAF = plain('leaf', (.06, .17, .06), .45); SHADE = plain('shade', (.95, .84, .66), .8); SHADE.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, .66, .34, 1); SHADE.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.6
room = []
def add(o, m, bevel=0, bake=True):
    o.data.materials.clear(); o.data.materials.append(m)
    if bevel: k = o.modifiers.new('b', 'BEVEL'); k.width = bevel; k.segments = 4; k.limit_method = 'ANGLE'; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='b')
    bpy.context.view_layer.objects.active = o; [x.select_set(x is o) for x in C.objects]; bpy.ops.object.shade_smooth_by_angle(angle=.7); room.append(o) if bake else None; return o
def box(name, x, y, z, w, d, h, m, bevel=.03): bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = bpy.context.object; o.name = name; o.scale = (w, d, h); bpy.ops.object.transform_apply(scale=True); return add(o, m, bevel)
def turn(name, prof, x, y, z, m, n=48):
    v = [(r*math.cos(2*math.pi*i/n), r*math.sin(2*math.pi*i/n), q) for r, q in prof for i in range(n)]; f = [(a*n+i, a*n+(i+1) % n, (a+1)*n+(i+1) % n, (a+1)*n+i) for a in range(len(prof)-1) for i in range(n)]; me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); o = bpy.data.objects.new(name, me); o.location = (x, y, z); C.objects.link(o); return add(o, m)
F = -5.2; TOP = 0  # the tabletop is z=0, the floor is 52 cm below
box('wall', 0, 2.1, 9, 60, .2, 30, WALL, 0); box('floor', 0, -14, F-.1, 60, 33, .2, OAK, 0); box('skirting', 0, 1.93, F+.55, 60, .16, 1.1, WHITE, .05)
box('rail', 0, 1.95, 3.1-4.1, 60, .1, .01, WALL, 0)
box('con_top', 0, .1, -.14, 18.6, 3.5, .28, WALNUT, .05); box('con_body', 0, .15, -1.75, 18, 3.1, 2.95, WALNUT, .04)
for i, x in enumerate((-6, 0, 6)): box(f'drawer{i}', x, -1.44, -1.75, 5.72, .1, 2.6, WALNUT, .035); turn(f'knob{i}', [(.001, 0), (.05, 0), (.05, .12), (.15, .2), (.16, .26), (.12, .31), (.001, .32)], x, -1.5, -1.6, BRASS).rotation_euler = (math.pi/2, 0, 0)
for i, (x, y) in enumerate(((-8.3, -1.1), (8.3, -1.1), (-8.3, 1.4), (8.3, 1.4))): turn(f'leg{i}', [(.17, -2.0), (.11, 0), (.001, 0)][::-1], x, y, -5.2+2.0, WALNUT); bpy.context.object and None
for o in [o for o in C.objects if o.name.startswith('leg')]: o.location.z = F+2.0
# a lamp, a plant, books, and the eggnog
lx = -10.9; turn('lamp_base', [(.001, 0), (1.0, 0), (1.05, .1), (.9, .22), (.18, .34), (.12, .6), (.12, 11.4), (.001, 11.4)], lx, -.1, F, BRASS); turn('lamp_shade', [(1.9, 0), (1.35, 2.5)], lx, -.1, F+11.2, SHADE)
px = 11.1; turn('pot', [(.001, 0), (.95, 0), (1.15, .2), (1.4, 2.3), (1.45, 2.45), (1.3, 2.45), (1.2, 2.1), (.001, 2.1)], px, -.3, F, POT)
V, FC = [], []
for k in range(34):
    a = k*2.4; lean = .25+.75*((k*7) % 11)/11; L = 4.2+2.6*((k*5) % 9)/9; w = .42; b = len(V); N = 9
    for i in range(N+1):
        t = i/N; r = lean*L*.62*t**1.3; z = L*(t-.42*lean*t*t)*1.02; wd = w*math.sin(math.pi*min(.98, .12+t*.88))**.8; cx, cy = math.cos(a), math.sin(a)
        V += [(r*cx-wd*cy, r*cy+wd*cx, z+.07), (r*cx, r*cy, z), (r*cx+wd*cy, r*cy-wd*cx, z+.07)]
    FC += [(b+i*3+j, b+i*3+j+1, b+i*3+j+4, b+i*3+j+3) for i in range(N) for j in (0, 1)]
me = bpy.data.meshes.new('plant'); me.from_pydata(V, [], FC); pl = bpy.data.objects.new('plant', me); pl.location = (px, -.3, F+2.0); C.objects.link(pl); add(pl, LEAF)
for i, (w, d, h, c) in enumerate(((1.9, 1.35, .3, (.45, .09, .07)), (1.7, 1.25, .24, (.10, .19, .27)), (1.5, 1.15, .2, (.72, .55, .24)))): o = box(f'book{i}', -7.75, -.55, .15+[0, .27, .49][i], w, d, h, plain(f'bk{i}', c, .7), .03); o.rotation_euler.z = (.08, -.12, .05)[i]
NOG = plain('nog', (.93, .78, .50), .35); CIN = plain('cinnamon', (.24, .09, .035), .8); CUP = plain('cup', (.86, .85, .80), .22, Coat_Weight=.6)
turn('mug', [(.001, 0), (.36, 0), (.42, .05), (.46, .3), (.46, .92), (.45, .95), (.42, .92), (.42, .78), (.001, .78)], 7.6, -.75, 0, CUP); turn('nog_top', [(.41, .8), (.3, .83), (.001, .84)], 7.6, -.75, 0, NOG); o = turn('stick', [(.001, 0), (.05, 0), (.05, 1.1), (.001, 1.1)], 7.5, -.7, .35, CIN); o.rotation_euler = (.1, .42, 0)
bpy.ops.mesh.primitive_torus_add(major_radius=.24, minor_radius=.05, location=(8.1, -.75, .5), rotation=(math.pi/2, 0, 0)); bpy.context.object.name = 'mug_handle'; add(bpy.context.object, CUP)
# picture on the wall
# light: soft daylight from a window on the right, the warm lamp, and a little fill
def area(loc, rot, size, e, c): d = bpy.data.lights.new('a', 'AREA'); d.energy = e; d.size = size; d.color = c; o = bpy.data.objects.new('a', d); o.location = loc; o.rotation_euler = rot; C.objects.link(o)
area((17, -15, 11), (math.radians(62), 0, math.radians(48)), 8, 5200, (1, .95, .87)); area((-9, -22, 15), (math.radians(55), 0, math.radians(-25)), 12, 1700, (.86, .92, 1))
d = bpy.data.lights.new('bulb', 'POINT'); d.energy = 900; d.color = (1, .62, .32); d.shadow_soft_size = .5; o = bpy.data.objects.new('bulb', d); o.location = (lx, -.1, F+12.3); C.objects.link(o)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .8, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .22
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast' if 'AgX - Medium High Contrast' in [l.name for l in []] else S.view_settings.look
mode = os.environ.get('MODE', 'look')
if mode == 'look':
    cam = bpy.data.cameras.new('c'); cam.lens = 50; c = bpy.data.objects.new('c', cam); C.objects.link(c); c.location = (1.5, -27, 5.2); c.rotation_euler = (math.radians(86.5), 0, math.radians(3)); S.camera = c; S.render.resolution_x, S.render.resolution_y = 1280, 720; S.render.filepath = os.path.join(D, '..', 'chk', 'look.png'); bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D, 'room.blend')); print('ROOM', len(room), sum(len(o.data.polygons) for o in room))
