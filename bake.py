"""Blender 4.4: bake the 55-frame Mixamo Mannequin crawl into local game poses."""
import sys
from pathlib import Path
import bpy
import numpy as np

source = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
out = Path(__file__).parent / "private" / "motion.bin"
out.parent.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=str(source))
scene = bpy.context.scene
rig = next(o for o in scene.objects if o.type == "ARMATURE")
model = next(o for o in scene.objects if o.type == "MESH")
head = next(b for b in rig.pose.bones if b.name.endswith(":Head"))
assert tuple(rig.animation_data.action.frame_range) == (1, 55)
poses = []
for frame in range(1, 55, 2):
    scene.frame_set(frame)
    obj = model.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = obj.data
    pts = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.vertices.foreach_get("co", pts)
    if not poses:
        mesh.calc_loop_triangles()
        triangles = np.empty(len(mesh.loop_triangles) * 3, dtype=np.int32)
        mesh.loop_triangles.foreach_get("vertices", triangles)
        assert triangles.max() < 65536
        group = model.vertex_groups[head.name].index
        weights = np.array([sum(g.weight for g in v.groups if g.group == group)
                            for v in model.data.vertices])
    world = np.array(obj.matrix_world)
    pts = np.einsum("ij,nj->ni", world[:3, :3], pts.reshape(-1, 3)) + world[:3, 3]
    x, y, z = pts.T
    # Stretch the silhouette and remove forward travel. The game drives it by distance.
    xyz = np.column_stack(((-y - .878 * (frame - 1) / 54) * 1.22,
                           (z + .035) * 1.04, -x * .91))
    poses.append(xyz)
print("Pose bounds", np.min(poses, axis=(0, 1)), np.max(poses, axis=(0, 1)))
with out.open("wb") as f:
    np.array([len(weights), len(triangles), len(poses)], dtype="<u4").tofile(f)
    triangles.astype("<u2").tofile(f)
    (weights * 1024).astype("<u2").tofile(f)
    np.round(np.array(poses) * 10000).astype("<i2").tofile(f)
