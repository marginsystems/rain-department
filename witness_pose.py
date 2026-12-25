"""Bake the witness poses from the local Mixamo Fitness Grandma FBX."""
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

models=[o for o in bpy.context.scene.objects if o.type=='MESH']
def points():
 dg=bpy.context.evaluated_depsgraph_get()
 return np.array([tuple(obj.matrix_world@v.co) for m in models for obj in [m.evaluated_get(dg)] for v in obj.data.vertices],dtype='f')
idx=[]
start=0
for m in models:
 for tri in m.data.loop_triangles:idx.extend(start+i for i in tri.vertices)
 start+=len(m.data.vertices)
rest=points()
print('size',len(rest),rest.min(0),rest.max(0),len(idx))
frames=[]
for u in [0,.08,.25,.5,.75,1]:
 for b in bones.values():b.matrix_basis=Matrix.Identity(4)
 bpy.context.view_layer.update()
 aim('Spine',(0,-.34+u*.39,1))
 aim('Neck',(0,-.85+u*1.1,1))
 aim('Head',(.27*u,-.98+1.55*u,1))
 bones["Head"].scale=(.54,.57,.54)
 bpy.context.view_layer.update()
 for side,s in [('Left',1),('Right',-1)]:
  aim(side+'Arm',(.34*s,-.78+u*.5,-1))
  aim(side+'ForeArm',(-.32*s,-.12+.06*s-.85*np.sin(np.pi*u),np.cos(np.pi*u)))
  aim(side+'Hand',(-.22*s,-.11-u*.38-.77*np.sin(np.pi*u),np.cos(np.pi*u)))
 frames.append(points())
with open('private/witness.bin','wb') as f:
 np.array([len(rest),len(idx)],dtype='<u4').tofile(f)
 np.array(idx,dtype='<u4').tofile(f)
 for p in frames:
  p[:,2]-=rest[:,2].min()
  (p[:,[0,2,1]]*[1.02,1.02,-1.02]).astype('<f4').tofile(f)
