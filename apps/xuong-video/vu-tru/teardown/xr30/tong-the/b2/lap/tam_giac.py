# Blender: nạp glb chi tiết → xuất tam giác (mét, hệ trục CỦA CHI TIẾT sau khi Blender đổi glTF Y-up → Z-up) ra .npy cho cong.py chấm.
# Dùng: Blender -b -P tam_giac.py -- <vào.glb> <ra.npy>
import bpy, sys, numpy as np
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=a[0])
dg = bpy.context.evaluated_depsgraph_get(); tg = []
for o in bpy.context.scene.objects:
    if o.type != 'MESH': continue
    e = o.evaluated_get(dg); m = e.to_mesh(); m.calc_loop_triangles(); M = o.matrix_world
    v = np.array([(M @ x.co)[:] for x in m.vertices]); t = np.array([lt.vertices[:] for lt in m.loop_triangles])
    if len(t): tg.append(v[t])
    e.to_mesh_clear()
np.save(a[1], np.concatenate(tg) if tg else np.zeros((0, 3, 3)))
