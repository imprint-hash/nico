# The kitchen: a microwave on the counter and a washing machine under it.
# PART=kit writes the two machines, PART=look takes a photo, PART=mesh / PART=off / PART=on paint the light.
import bpy, bmesh, math, os, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D); W = os.path.join(D, '..', 'web'); part = os.environ.get('PART', 'look')
src = open(os.path.join(D, 'kit.py')).read().split('# --- remote bodies')[0]; exec(compile(src, 'kit.py', 'exec'))  # the same hand tools: loft, slab, lathe
M.update(white=mat('white', (.80, .80, .79), .32, 0, .3), steel=mat('steel', (.50, .51, .53), .34, 1), glass=mat('glass', (.012, .013, .016), .06, 0, 1), chrome=mat('chrome', (.78, .79, .82), .14, 1), cavity=mat('cavity', (.30, .30, .31), .5, .6), drum=mat('drum', (.55, .56, .58), .3, 1), seal=mat('seal', (.08, .08, .085), .7), panel=mat('panel', (.014, .014, .016), .22, 0, .6), display=mat('display', (.003, .004, .005), .1, 0, 1))
def move(o, x, y, z, up=True):
    o.rotation_euler = (math.pi/2, 0, 0) if up else (0, 0, 0); o.location = (x, y, z); [q.select_set(q is o) for q in col.objects]; bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.select_set(False); return o
def block(name, x, y, z, w, d, h, m, bevel=.03):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = bpy.context.object; o.name = name; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, scale=True); o.data.materials.clear(); return finish(o, m, bevel)
def ringslab(name, w, h, iw, ih, r, ir, t, m, e=.02):
    f = lambda a, b, q, z: [(x, y, z) for x, y in outline(a, b, q, 10)]
    return loft(name, [f(w, h, r, 0), f(w, h, r, t-e), f(w-2*e, h-2*e, r-e, t), f(iw+2*e, ih+2*e, ir+e, t), f(iw, ih, ir, t-e), f(iw, ih, ir, 0), f(w, h, r, 0)], m, 40, False)
# The counter top is z=0. Fronts face -y. One unit is 10 cm.
# --- microwave, 50 x 29 x 38 cm, standing at x=-3.4
X, MZ, MW, MH = -3.4, 1.6, 5.0, 2.9
def shell(name, w, h, d, t, m):  # an open box
    f = lambda a, b, r, z: [(x, y, z) for x, y in outline(a, b, r, 6)]
    return loft(name, [f(w, h, .1, 0), f(w, h, .1, d), f(w-2*t, h-2*t, .06, d), f(w-2*t, h-2*t, .06, t)], m, 40)
move(shell('mw_body', MW, MH, 3.7, .12, 'steel'), X, 1.9, MZ); move(shell('mw_cavity', 3.5, 2.3, 3.2, .06, 'cavity'), X-.62, 1.75, MZ)
move(ringslab('mw_door', 3.72, 2.84, 2.75, 1.85, .08, .1, .16, 'steel'), X-.6, -1.8, MZ); move(slab('mw_glass', 2.9, 2.0, .06, .1, .02, 'glass'), X-.6, -1.8, MZ)
move(slab('mw_panel', 1.16, 2.84, .16, .08, .03, 'panel'), X+1.9, -1.8, MZ); move(slab('mw_display', .92, .34, .012, .03, .004, 'display'), X+1.9, -1.955, MZ+1.14)
bpy.ops.mesh.primitive_cylinder_add(radius=.055, depth=2.3, location=(X+1.1, -2.2, MZ), vertices=32); h = bpy.context.object; h.name = 'mw_handle'; finish(h, 'chrome', .02)
for i, z in enumerate((-.95, .95)): bpy.ops.mesh.primitive_cylinder_add(radius=.04, depth=.3, location=(X+1.1, -2.07, MZ+z), rotation=(math.pi/2, 0, 0), vertices=24); q = bpy.context.object; q.name = f'mw_pin{i}'; finish(q, 'chrome')
o = lathe('mw_plate', [(.001, 0), (1.2, 0), (1.26, .05), (1.2, .06), (1.15, .03), (.001, .03)], 'glass'); move(o, X-.62, .1, MZ-1.08, False)
o = lathe('mw_bowl', [(.001, 0), (.35, 0), (.42, .04), (.72, .42), (.74, .46), (.70, .46), (.62, .36), (.001, .34)], 'white'); move(o, X-.62, .1, MZ-1.04, False)
# --- washing machine, 60 x 85 cm, under the counter at x=4.2
VX, VZ = 4.2, -4.75; VW, VH = 5.96, 8.4
move(slab('wm_body', VW, VH, 5.4, .12, .05, 'white'), VX, 3.9, VZ); move(slab('wm_panel', VW-.06, 1.12, .07, .06, .02, 'white'), VX, -1.5, VZ+3.58)
move(slab('wm_drawer', 1.62, .84, .05, .05, .015, 'white'), VX-2.0, -1.565, VZ+3.58); move(slab('wm_grip', .9, .2, .02, .09, .006, 'seal'), VX-2.0, -1.61, VZ+3.36); move(slab('wm_display', 1.16, .44, .012, .04, .004, 'display'), VX+.62, -1.565, VZ+3.66)
move(slab('wm_plinth', VW-.1, .6, .03, .03, .01, 'white'), VX, -1.5, VZ-3.85)
o = lathe('wm_ring', [(1.78, -.2), (1.78, 0), (1.78, .1), (1.72, .2), (1.6, .25), (1.45, .22), (1.36, .12), (1.34, 0)], 'chrome', 128, 40, False); move(o, VX, -1.68, VZ-.35)
o = lathe('wm_seal', [(1.36, .1), (1.2, -.05), (1.18, -.35), (1.3, -.5)], 'seal', 128, 60, False); move(o, VX, -1.68, VZ-.35)
o = lathe('wm_glass', [(1.38, .14), (1.25, .2), (1.0, .1), (.8, -.05), (.4, -.12), (.001, -.13)], 'glass', 128, 60, False); move(o, VX, -1.68, VZ-.35)
o = lathe('wm_drum', [(1.3, -.02), (1.3, -.1), (1.28, -.14), (.001, -.14)], 'drum', 96); move(o, VX, -1.68, VZ-.35)
move(slab('wm_latch', .2, .62, .08, .09, .03, 'chrome'), VX+1.58, -1.9, VZ-.35)
# --- a turning knob with a pointer line, for any machine
lathe('b_knob', [(.34, 0), (.34, .03), (.31, .05), (.275, .06), (.26, .2), (.25, .235), (.22, .25), (.001, .25)], 'chrome', 96); slab('b_knobline', .03, .15, .008, .014, .003, 'seal')
for n in ('b_knob', 'b_knobline'): bpy.data.objects[n].location = (0, 0, 0)
machines = [o for o in col.objects]
def export(obs, f): [o.select_set(o in obs) for o in col.objects]; bpy.ops.export_scene.gltf(filepath=os.path.join(W, f), export_format='GLB', use_selection=True, export_yup=True)
if part == 'kit': export(machines, 'kitchen-kit.glb'); print('BAKED kit', len(machines)); sys.exit()
# --- the room itself
S.render.engine = 'CYCLES'; S.cycles.samples = int(os.environ.get('SAMPLES', 40)); S.cycles.max_bounces = 5; S.render.threads_mode = 'FIXED'; S.render.threads = int(os.environ.get('THREADS', 4)); S.cycles.use_denoising = part == 'look'
def nodes(name): m = bpy.data.materials.new(name); m.use_nodes = True; return m, m.node_tree, m.node_tree.nodes['Principled BSDF']
def tiles():
    m, n, b = nodes('tiles'); tc = n.nodes.new('ShaderNodeTexCoord'); mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.pi/2, 0, 0); k = n.nodes.new('ShaderNodeTexBrick'); k.inputs['Color1'].default_value = (.71, .75, .69, 1); k.inputs['Color2'].default_value = (.60, .66, .59, 1); k.inputs['Mortar'].default_value = (.50, .49, .45, 1); k.inputs['Scale'].default_value = 1; k.inputs['Brick Width'].default_value = 2.0; k.inputs['Row Height'].default_value = .75; k.inputs['Mortar Size'].default_value = .025; n.links.new(tc.outputs['Object'], mp.inputs['Vector']); n.links.new(mp.outputs['Vector'], k.inputs['Vector']); n.links.new(k.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .3; return m
def grain(name, a, c, scale, rough):
    m, n, b = nodes(name); tc = n.nodes.new('ShaderNodeTexCoord'); mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale; ns = n.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 2.2; ns.inputs['Detail'].default_value = 8; ns.inputs['Distortion'].default_value = .6; r = n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[0].color = (*a, 1); r.color_ramp.elements[1].position = .72; r.color_ramp.elements[1].color = (*c, 1); n.links.new(tc.outputs['Object'], mp.inputs['Vector']); n.links.new(mp.outputs['Vector'], ns.inputs['Vector']); n.links.new(ns.outputs['Fac'], r.inputs['Fac']); n.links.new(r.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; return m
CAB = mat('cab', (.10, .17, .15), .5); OAKTOP = grain('oaktop', (.34, .19, .09), (.56, .36, .19), (.3, 4, 4), .4); FLOOR = grain('kfloor', (.30, .17, .085), (.50, .32, .18), (.3, 3.2, 3), .45); TILE = tiles(); BR = mat('kbrass', (.75, .52, .22), .25, 1); CREAM = mat('cream', (.78, .70, .56), .35, 0, .4); GREEN = mat('herb', (.07, .20, .06), .5); RED = mat('kettle', (.42, .05, .04), .25, 0, .8)
room = []; R = lambda o: (room.append(o), o)[1]; F = -9.1
R(block('k_wall', 0, 4.1, 6, 70, .2, 32, TILE, 0)); R(block('k_floor', 0, -14, F-.1, 70, 37, .2, FLOOR, 0)); R(block('k_top', 0, 1.0, -.2, 40, 5.9, .4, OAKTOP, .05))
for i, (x, w) in enumerate(((-16.9, 6), (-10.8, 6), (-4.7, 6), (-.3, 2.6), (10.4, 6), (16.5, 6))):
    w = w-.06; R(block(f'k_carc{i}', x, 1.4, -4.55, w, 5, 8.3, CAB, .02)); R(block(f'k_door{i}', x, -1.2, -4.5, w-.06, .18, 7.9, CAB, .04)); R(block(f'k_bar{i}', x+(w/2-.5)*(1 if i % 2 else -1), -1.45, -2.2, .09, .09, 1.9, BR, .03))
R(block('k_kick', 0, -.6, F+.3, 40, .2, .6, CAB, 0)); R(block('k_side', 7.28, 1.2, -4.6, .12, 5, 8.4, CAB, .01)); R(block('k_side2', 1.1, 1.2, -4.6, .12, 5, 8.4, CAB, .01))
def turn(name, prof, x, y, z, m, cap=True): o = lathe(name, prof, m, 64, 45, cap); move(o, x, y, z, False); return R(o)
turn('k_jar', [(.001, 0), (.62, 0), (.7, .08), (.7, 1.5), (.62, 1.62), (.62, 1.8), (.001, 1.8)], 3.2, 2.6, 0, CREAM); turn('k_jar2', [(.001, 0), (.5, 0), (.56, .06), (.56, 1.05), (.5, 1.15), (.5, 1.3), (.001, 1.3)], 4.7, 2.7, 0, CREAM)
turn('k_kettle', [(.001, 0), (1.0, 0), (1.05, .1), (.98, .7), (.78, 1.45), (.6, 1.7), (.3, 1.8), (.1, 1.83), (.1, 2.0), (.001, 2.02)], 8.6, 1.4, 0, RED); bpy.ops.mesh.primitive_torus_add(major_radius=.62, minor_radius=.06, location=(8.6, 1.4, 1.95), rotation=(math.pi/2, 0, 0)); q = bpy.context.object; q.name = 'k_hoop'; finish(q, mat('kblack', (.03, .03, .03), .4)); R(q)
c = bpy.data.curves.new('k_spout', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .15; c.bevel_resolution = 6; sp = c.splines.new('BEZIER'); sp.bezier_points.add(1)
for b, p, l, r, rad in zip(sp.bezier_points, ((7.75, 1.4, .75), (7.05, 1.4, 1.5)), ((8.1, 1.4, .6), (7.25, 1.4, 1.15)), ((7.35, 1.4, .9), (6.9, 1.4, 1.75)), (1.25, .7)): b.co = p; b.handle_left = l; b.handle_right = r; b.radius = rad
q = bpy.data.objects.new('k_spout', c); col.objects.link(q); [x.select_set(x is q) for x in col.objects]; bpy.context.view_layer.objects.active = q; bpy.ops.object.convert(target='MESH'); q = bpy.context.object; finish(q, RED); R(q)
turn('k_pot', [(.001, 0), (.6, 0), (.78, 1.1), (.82, 1.2), (.74, 1.2), (.7, 1.0), (.001, 1.0)], 1.35, 2.4, 0, CREAM)
import random; random.seed(3)
bm = bmesh.new()
for k in range(90):
    a = random.random()*6.28; r = .7*random.random()**.5; h = .5+1.0*random.random(); q = bm.verts.new((r*math.cos(a), r*math.sin(a), h)); s = .17; b = random.random()*6.28; e = [bm.verts.new((r*math.cos(a)+s*math.cos(b+j*1.57), r*math.sin(a)+s*math.sin(b+j*1.57), h+(.09 if j % 2 else -.05))) for j in range(4)]
    for j in range(4): bm.faces.new((q, e[j], e[(j+1) % 4]))
me = bpy.data.meshes.new('k_herb'); bm.to_mesh(me); bm.free(); hb = bpy.data.objects.new('k_herb', me); finish(hb, GREEN); move(hb, 1.35, 2.4, 1.0, False); R(hb)
def area(loc, rot, size, e, c): d = bpy.data.lights.new('a', 'AREA'); d.energy = e; d.size = size; d.color = c; o = bpy.data.objects.new('a', d); o.location = loc; o.rotation_euler = rot; col.objects.link(o)
area((16, -14, 10), (math.radians(62), 0, math.radians(48)), 8, 5200, (1, .95, .87)); area((-10, -22, 14), (math.radians(56), 0, math.radians(-24)), 12, 2300, (.88, .93, 1))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.78, .82, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .25; S.view_settings.view_transform = 'AgX'
for n in ('b_knob', 'b_knobline'): bpy.data.objects[n].hide_render = True
if part == 'look':
    cam = bpy.data.cameras.new('c'); cam.lens = 42; c = bpy.data.objects.new('c', cam); col.objects.link(c); c.location = (1, -27, 1.5); c.rotation_euler = (math.radians(86), 0, math.radians(1)); S.camera = c; S.render.resolution_x, S.render.resolution_y = 1000, 640; S.render.filepath = os.path.join(D, '..', 'chk', 'kitchen.png'); bpy.ops.render.render(write_still=True); print('BAKED look'); sys.exit()
if part == 'save': bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D, 'kitchen.blend')); print('BAKED save'); sys.exit()
if part.startswith('plate'):
    on = part.endswith('on'); cam = bpy.data.cameras.new('c'); cam.lens = 36; c = bpy.data.objects.new('c', cam); col.objects.link(c); c.location = (0, -27, 1); c.rotation_euler = (math.radians(86), 0, 0); S.camera = c
    for q in machines: q.hide_render = q.name in ('b_knob', 'b_knobline') or not on; q.visible_camera = False
    S.render.resolution_x, S.render.resolution_y = 1920, 1080; S.cycles.samples = 48; S.cycles.use_denoising = True; S.render.threads = 6; S.render.image_settings.file_format = 'PNG'; S.render.filepath = os.path.join(D, 'kitchen_' + part.split(':')[1] + '.png'); bpy.ops.render.render(write_still=True); print('BAKED', part); sys.exit()
def join(name, obs):
    [o.select_set(o in obs) for o in col.objects]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.005); bpy.ops.object.mode_set(mode='OBJECT'); return o
# the wall is behind everything, so give it its own picture
walls = join('kitchen_shell', [o for o in room if o.name in ('k_wall', 'k_floor')]); units = join('kitchen_units', [o for o in room if o.name not in ('k_wall', 'k_floor')] if False else [o for o in col.objects if o.name.startswith('k_')])
if part == 'mesh':
    for o in (walls, units): o.data.materials.clear(); o.data.materials.append(bpy.data.materials.new(o.name))
    export([walls, units], 'kitchen.glb'); print('BAKED mesh'); sys.exit()
name, state = part.split(':'); o = {'shell': walls, 'units': units}[name]
for q in machines:
    if state == 'off': q.hide_render = True
size = int(os.environ.get('SIZE', 1024)); im = bpy.data.images.new('bake', size, size, float_buffer=True)
for m in o.data.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
[q.select_set(q is o) for q in col.objects]; bpy.context.view_layer.objects.active = o; S.render.bake.margin = 10; S.render.bake.view_from = 'ABOVE_SURFACE'; bpy.ops.object.bake(type='COMBINED'); import numpy as np; a = np.array(im.pixels[:], dtype=np.float32).reshape(-1, 4); a[:, :3] *= .5; a[:, 3] = 1; out = bpy.data.images.new('out', size, size, float_buffer=True); out.pixels.foreach_set(a.ravel()); out.update(); out.file_format = 'PNG'; out.filepath_raw = os.path.join(D, f'kitchen_{name}_{state}.png'); out.save(); print('BAKED mean', float(a[:, :3].mean())); print('BAKED', part)
