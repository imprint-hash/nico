# Nico's box of real parts: a TV, remote bodies and every kind of button. Blender models them, the website puts them together live.
import bpy, bmesh, math, os, sys
from mathutils import Vector
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web'); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; col = S.collection
def mat(name, color, rough, metal=0, coat=0, trans=0, ior=1.45, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08; b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = ior
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 1
    return m
M = dict(shell=mat('shell', (.012, .012, .014), .42, 0, .15), shellback=mat('shellback', (.02, .02, .022), .6), button=mat('button', (.035, .035, .04), .5), rubber=mat('rubber', (.05, .05, .055), .72), metal=mat('metal', (.62, .63, .66), .28, 1), dark=mat('dark', (.10, .10, .11), .32, 1), screen=mat('screen', (.004, .004, .006), .08, 0, 1), frame=mat('frame', (.016, .016, .018), .3, .6), red=mat('red', (.55, .02, .02), .4), gap=mat('gap', (.002, .002, .002), .9), lens=mat('lens', (.05, .003, .008), .05, 0, 1))
def finish(o, m, bevel=0, seg=4, smooth=40):
    col.objects.link(o) if o.name not in col.objects else None; o.data.materials.append(M[m] if isinstance(m, str) else m); bpy.context.view_layer.objects.active = o; o.select_set(True)
    if bevel: k = o.modifiers.new('b', 'BEVEL'); k.width = bevel; k.segments = seg; k.limit_method = 'ANGLE'; k.angle_limit = math.radians(50); k.harden_normals = True
    for p in o.data.polygons: p.use_smooth = True
    for k in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=k.name)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth)); o.select_set(False); return o
def outline(w, h, r, n=14):  # rounded rectangle, counter-clockwise
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4); pts = []
    for cx, cy, a0 in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        for i in range(n + 1): a = math.radians(a0 + 90 * i / n); pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts
def loft(name, rings, m, smooth=60, cap=True):  # skin a stack of rings with the same number of points
    bm = bmesh.new(); R = [[bm.verts.new(p) for p in ring] for ring in rings]; n = len(R[0])
    for a, b in zip(R, R[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i+1) % n], b[(i+1) % n], b[i]))
    if cap: bm.faces.new(list(reversed(R[0]))); bm.faces.new(R[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return finish(bpy.data.objects.new(name, me), m, smooth=smooth)
def slab(name, w, h, t, r, edge, m, dish=0, seg=7):  # rounded slab with a real curved edge, face up at z=t
    rings = []
    for i in range(seg + 1): a = math.pi/2 * i/seg; k = edge*(1-math.sin(a)); rings.append([(x, y, edge*(1-math.cos(a))) for x, y in outline(w-2*k, h-2*k, r-k)])
    for i in range(seg + 1): a = math.pi/2 * i/seg; k = edge*(1-math.cos(a)); rings.append([(x, y, t-edge+edge*math.sin(a)) for x, y in outline(w-2*k, h-2*k, r-k)])
    if dish:
        for i in range(1, 9): f = 1 - i/9; z = t - dish*(1-f*f); rings.append([(x*f, y*f, z) for x, y in outline(w-2*edge, h-2*edge, r-edge)])
    return loft(name, rings, m)
def lathe(name, prof, m, n=96, smooth=45, cap=True):
    return loft(name, [[(r*math.cos(2*math.pi*i/n), r*math.sin(2*math.pi*i/n), z) for i in range(n)] for r, z in prof], m, smooth, cap)
# --- remote bodies. Length runs along y, the face looks up at +z. One unit is 10 cm.
def body(name, L, W, T, r, edge, curve=0, waist=0, m='shell'):
    rings = []; N = 46
    sec = []  # cross-section walked from the bottom to the top
    for i in range(10): a = math.pi/2*i/9; sec.append((1-math.sin(a), edge*1.3*(1-math.cos(a))))
    for i in range(10): a = math.pi/2*i/9; sec.append((1-math.cos(a), T-edge+edge*math.sin(a)))
    for k, z in sec:
        ring = []
        for x, y in outline(W-2*k*edge, L-2*k*edge, max(.02, r-k*edge), 18): ring.append((x, y, z))
        rings.append(ring)
    rings += [[(x*f, y*f, T) for x, y, _ in rings[-1]] for f in (.97, .9, .6, .3, .02)]
    o = loft(name, rings, m, 50)
    # straight sides need points along the length before they can curve
    if curve or waist:
        bm = bmesh.new(); bm.from_mesh(o.data)
        for i in range(1, N): bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(0, -L/2+L*i/N, 0), plane_no=(0, 1, 0))
        for v in bm.verts: u = v.co.y/(L/2); v.co.x *= 1-waist*(1-u*u)*(1 if v.co.y < L*.1 else .6); v.co.z += curve*(u*u)
        bm.to_mesh(o.data); bm.free(); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    return o
body('body_slim', 1.66, .36, .125, .17, .055)
body('body_classic', 2.1, .5, .19, .1, .06)
body('body_wave', 1.78, .47, .17, .2, .075, curve=.07, waist=.13)
body('body_stick', 1.42, .385, .15, .19, .07)
# --- buttons. They sit with z=0 on the face.
lathe('b_round', [(.0782, 0), (.0782, .012), (.0765, .0185), (.072, .0225), (.066, .0235), (.05, .0222), (.03, .0212), (.004, .0208)], 'button')
lathe('b_small', [(.056, 0), (.056, .009), (.0545, .0145), (.0505, .0175), (.045, .018), (.03, .0172), (.004, .0168)], 'button')
slab('b_pill', .13, .078, .02, .039, .008, 'button', .0015); slab('b_wide', .19, .085, .02, .024, .008, 'button', .0015); slab('b_square', .115, .09, .02, .02, .008, 'button', .0018)
slab('b_tall', .115, .3, .024, .0575, .010, 'button', .003)
def rocker(name, w, h, m):  # a bar you push up or down: high ends, low waist
    rings = []; n = 24
    o = slab(name, w, h, .034, .035, .012, m); bm = bmesh.new(); bm.from_mesh(o.data)
    for i in range(1, n): bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(0, -h/2+h*i/n, 0), plane_no=(0, 1, 0))
    for v in bm.verts:
        u = v.co.y/(h/2); 
        if v.co.z > .012: v.co.z += .016*math.cos(u*math.pi)*-1
    bm.to_mesh(o.data); bm.free(); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
rocker('b_rocker', .1, .25, 'metal'); rocker('b_rocker_dark', .1, .27, 'button')
def ring(name, r0, r1, t, m, n=128):
    w = (r1-r0); pr = [(r1, 0), (r1, t*.55), (r1-.006, t*.9), (r1-.016, t), (r1-w*.3, t*.86), (r0+w*.35, t*.8), (r0+.014, t*.86), (r0+.005, t*.8), (r0, t*.5), (r0, 0)]
    return lathe(name, pr+[pr[0]], m, n, 45, False)
ring('b_dpad', .083, .152, .024, 'button'); ring('b_dpad_big', .098, .19, .026, 'button'); ring('b_halo', .152, .158, .01, 'metal')
lathe('b_ok', [(.0765, 0), (.0765, .012), (.0745, .019), (.068, .0235), (.05, .026), (.025, .0272), (.003, .0275)], 'button')
lathe('b_mic', [(.0075, 0), (.0075, .001), (.0005, .001)], 'gap', 24); slab('b_lens', .12, .035, .006, .0175, .003, 'lens')
# --- the television, 55 inches. Faces -y so it stands upright; one unit is 10 cm here too.
def upright(o, x=0, y=0, z=0): o.rotation_euler = (math.pi/2, 0, 0); o.location = (x, y, z); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.select_set(False); return o
W, H = 12.28, 7.06; Z = 4.35
upright(slab('tv_back', W, H, .16, .05, .03, 'frame'), 0, .2, Z); upright(slab('tv_box', 8.6, 3.6, .42, .3, .12, 'shellback'), 0, .6, Z-1.2)
def frame(name, w, h, b, t, m):
    o, i = outline(w, h, .05, 6), outline(w-2*b, h-2*b, .025, 6); e = .016
    return loft(name, [[(x, y, 0) for x, y in o], [(x, y, t-e) for x, y in o], [(x*(1-2*e/w), y*(1-2*e/h), t) for x, y in o], [(x, y, t) for x, y in i], [(x, y, t-.035) for x, y in i], [(x, y, 0) for x, y in i], [(x, y, 0) for x, y in o]], m, 35, False)
upright(frame('tv_frame', W, H, .07, .09, 'dark'), 0, .04, Z)
bpy.ops.mesh.primitive_plane_add(size=1); sc = bpy.context.object; sc.name = 'tv_screen'; sc.scale = (W-.13, H-.13, 1); bpy.ops.object.transform_apply(scale=True); sc.data.materials.append(M['screen']); upright(sc, 0, -.02, Z)
def foot(name, x, s):  # a slim bent metal leg
    bm = bmesh.new(); prof = [(0, .78), (.03*s, .5), (.09*s, .22), (.2*s, .07), (.42*s, .03)]
    R = [[(x+px+dx, dy, pz+dz) for dx, dy, dz in ((-.045, -.1-.95*(1-pz/.8)**1.5, 0), (.045, -.1-.95*(1-pz/.8)**1.5, 0), (.045, .25+.85*(1-pz/.8)**1.5, 0), (-.045, .25+.85*(1-pz/.8)**1.5, 0))] for px, pz in prof]; o = loft(name, R, 'dark', 35); return o
bpy.ops.object.select_all(action='DESELECT')
def leg(name, x):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .045; c.bevel_resolution = 6; sp = c.splines.new('BEZIER'); P = [(x, -1.1, .05), (x, -.1, .82), (x, .25, .82), (x, 1.2, .05)]; sp.bezier_points.add(3)
    for b, p in zip(sp.bezier_points, P): b.co = p; b.handle_left_type = b.handle_right_type = 'VECTOR'
    o = bpy.data.objects.new(name, c); col.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o.data.materials.append(M['dark']); bpy.ops.object.shade_smooth_by_angle(angle=.7); o.select_set(False)
leg('tv_leg_l', -4.3); leg('tv_leg_r', 4.3); lathe('tv_led', [(.022, 0), (.02, .006), (.001, .008)], 'red', 24); upright(bpy.data.objects['tv_led'], 0, -.05, Z-H/2+.035)
# --- a smartphone, 7.2 x 15.4 cm. Lies flat like the remotes, its glass looks up.
M['titan'] = mat('titan', (.30, .31, .33), .3, 1); M['back'] = mat('back', (.10, .13, .15), .3, 0, .4)
slab('ph_body', .74, 1.56, .078, .125, .022, 'titan'); slab('ph_glass', .722, 1.542, .006, .117, .003, 'screen').location.z = .076
for n, y, l in (('ph_vol_up', .36, .16), ('ph_vol_down', .17, .16)): o = slab(n, .05, l, .016, .008, .005, 'titan'); o.rotation_euler = (0, -math.pi/2, 0); o.location = (-.366, y, .039)
o = slab('ph_side', .05, .22, .016, .008, .005, 'titan'); o.rotation_euler = (0, math.pi/2, 0); o.location = (.366, .3, .039)
o = lathe('ph_lens', [(.0001, 0), (.016, 0), (.016, .001), (.0001, .001)], 'lens', 32); o.location = (0, .715, .0822)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
print('PARTS', len(col.objects), 'FACES', sum(len(o.data.polygons) for o in col.objects))
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'kit.glb'), export_format='GLB', export_apply=True, export_yup=True, export_cameras=False, export_lights=False); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kit.blend'))
