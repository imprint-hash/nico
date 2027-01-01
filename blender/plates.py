# Photograph the living room once, in full quality. The page lays this photo back onto the real 3D shapes.
import bpy, os, math
D = os.path.dirname(os.path.abspath(__file__)); bpy.ops.wm.open_mainfile(filepath=os.path.join(D, 'room.blend')); S = bpy.context.scene; on = os.environ['PART'] == 'on'
for o in S.collection.objects:
    if o.name.startswith('tv_'): o.hide_render = not on; o.visible_camera = False
for o in [o for o in S.collection.objects if o.type == 'CAMERA']: bpy.data.objects.remove(o)
cam = bpy.data.cameras.new('c'); cam.lens = 38; c = bpy.data.objects.new('c', cam); S.collection.objects.link(c); c.location = (0, -27, 5); c.rotation_euler = (math.radians(87.5), 0, 0); S.camera = c
S.render.resolution_x, S.render.resolution_y = 1920, 1080; S.cycles.samples = 48; S.cycles.use_denoising = True; S.render.threads = 6; S.view_settings.view_transform = 'AgX'; S.render.image_settings.file_format = 'PNG'; S.render.filepath = os.path.join(D, f'living_{os.environ["PART"]}.png'); bpy.ops.render.render(write_still=True); print('BAKED', on)
