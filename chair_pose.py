"""Export a seated pose in the exact vertex order of bake.py's crawler."""
import sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector, Matrix

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=str(Path(sys.argv[-1]).resolve()),use_anim=False)
rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
model = next(o for o in bpy.context.scene.objects if o.type == "MESH")
bones = {b.name.split(":")[-1]: b for b in rig.pose.bones}
for b in bones.values():
    b.matrix_basis = Matrix.Identity(4)
bpy.context.view_layer.update()
def aim(name, axis):
    bone = bones[name]
    target = rig.matrix_world.to_3x3().inverted() @ Vector(axis)
    turn = (bone.tail-bone.head).rotation_difference(target)
    m = bone.matrix.copy()
    bone.matrix = Matrix.Translation(m.translation) @ turn.to_matrix().to_4x4() @ Matrix.Translation(-m.translation) @ m
    bpy.context.view_layer.update()

aim("Spine", (0,-.19,1))
aim("Neck", (0,-.42,1))
for side, s in [("Left",1),("Right",-1)]:
    aim(side+"UpLeg", (.095*s,-1,-.09))
    aim(side+"Leg", (0,.13,-1))
    aim(side+"Foot", (0,-1,-.35))
    aim(side+"Arm", (.12*s,-.20,-1))
    aim(side+"ForeArm", (-.3*s,-1,-.50))
    aim(side+"Hand", (-.33*s,-1,-.25))
obj = model.evaluated_get(bpy.context.evaluated_depsgraph_get())
verts = np.array([list(obj.matrix_world @ v.co) for v in obj.data.vertices])
hip = np.array(rig.matrix_world @ bones["Hips"].head)
pivot = np.array(rig.matrix_world @ bones["Head"].head)
def game(points):
    return (points-hip)*[-.91,1.,.98]+[0,.078,.616]
seat = game(verts)[:,[0,2,1]]
neck = game(pivot)[[0,2,1]]
print("bounds", seat.min(0),seat.max(0),neck)
out = Path(__file__).parent / "private"
out.mkdir(exist_ok=True)
with (out/"seat.bin").open("wb") as f:
    neck.astype("<f4").tofile(f)
    np.round(seat*10000).astype("<i2").tofile(f)
