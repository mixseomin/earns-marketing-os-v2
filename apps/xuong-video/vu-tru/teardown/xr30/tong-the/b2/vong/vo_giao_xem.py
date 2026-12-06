# Blender nền: nhập vo-giao.obj, làm mượt nhẹ, lưu .blend + chụp 4 góc (top, rear, ngang, 3/4). Dùng: Blender -b -P vo_giao_xem.py -- <obj> <ra.blend> <thu-muc-anh>
import bpy, sys, math
a = sys.argv[sys.argv.index('--') + 1:]; obj, blend, anh = a
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.obj_import(filepath=obj, forward_axis='Y', up_axis='Z')
o = bpy.context.selected_objects[0]; o.name = 'xr30-vo-giao'
m = o.modifiers.new('muot', 'SMOOTH'); m.factor = 0.5; m.iterations = 4
mat = bpy.data.materials.new('vo'); mat.diffuse_color = (0.55, 0.6, 0.5, 1); o.data.materials.append(mat)
s = bpy.context.scene; s.render.engine = 'BLENDER_WORKBENCH'; s.render.resolution_x = 900; s.render.resolution_y = 600
s.display.shading.light = 'STUDIO'; s.display.shading.color_type = 'MATERIAL'; s.display.shading.show_cavity = True
w = bpy.data.worlds.new('w'); s.world = w
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam
c = (4.1, 0, 1.5)
for ten, vt, ortho in (('top', (0, 0, 1), 9.5), ('rear', (1, 0, 0), 6.8), ('ngang', (0, -1, 0), 9.5), ('3-4', (0.8, -0.9, 0.6), None)):
    d = 14; cam.location = (c[0] + vt[0] * d, c[1] + vt[1] * d, c[2] + vt[2] * d)
    cam.data.type = 'ORTHO' if ortho else 'PERSP'
    if ortho: cam.data.ortho_scale = ortho
    else: cam.data.lens = 40
    from mathutils import Vector
    cam.rotation_euler = (Vector(c) - cam.location).to_track_quat('-Z', 'Y' if ten != 'top' else 'X').to_euler()
    s.render.filepath = f'{anh}/vo-giao-{ten}.png'; bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=blend)
print('XONG', [round(x, 3) for x in o.dimensions])
