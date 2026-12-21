"""Bake diffuse irradiance on oriented microfacets at each probe center with Cycles."""
from pathlib import Path
import bpy, json, numpy as np
from itertools import product
from mathutils import Vector
root=Path(__file__).parent
tmp=root/'private'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=32
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=3
scene.cycles.use_denoising=False
scene.world=bpy.data.worlds.new('Night')
scene.world.color=(.002,.003,.006)

def mesh(name,v,f):
    data=bpy.data.meshes.new(name)
    data.from_pydata(v,[],f)
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    return obj

def diffuse(obj,col):
    m=bpy.data.materials.new('Diffuse')
    m.use_nodes=True
    nt=m.node_tree
    bs=nt.nodes.new('ShaderNodeBsdfDiffuse')
    bs.inputs[0].default_value=(*col,1)
    nt.links.new(bs.outputs[0],nt.nodes.get('Material Output').inputs[0])
    obj.data.materials.append(m)

# Keep Three's axes throughout. All lamps face the negative Y axis.
v=np.fromfile(tmp/'triangles.bin',dtype='<f4').reshape(-1,3)
obj=mesh('Office',v.tolist(),np.arange(len(v)).reshape(-1,3).tolist())
cols,ids=np.unique(np.fromfile(tmp/'colors.bin',dtype='<u4'),return_inverse=True)
for c in cols:diffuse(obj,[(int(c)>>k&255)*.0027 for k in [16,8,0]])
obj.data.polygons.foreach_set('material_index',ids.astype(np.int32))
floor=mesh('Carpet',[(-8,0,8),(8,0,8),(8,0,-8),(-8,0,-8)],[(0,1,2,3)])
diffuse(floor,[.085,.106,.13])
for pt in json.loads((tmp/'lights.json').read_text()):
    light=bpy.data.lights.new('Troffer','AREA')
    cloud=pt['y']<3
    light.energy=9 if cloud else 2.6
    light.color=(.55,.73,1) if cloud else (.84,.98,1)
    light.size=1.55 if cloud else .84
    lamp=bpy.data.objects.new('Panel',light)
    scene.collection.objects.link(lamp)
    lamp.location=(pt['x'],pt['y'],pt['z'])
    lamp.rotation_euler=Vector((0,-1,0)).to_track_quat('-Z','Y').to_euler()
dirs=np.array([d for d in product([-1,0,1],repeat=3) if sum(map(abs,d)) in (1,3)],dtype=float)
dirs/=np.linalg.norm(dirs,axis=1)[:,None]
x,y,z=dirs.T
# Three's polynomial irradiance evaluation for the 9 RGB SH coefficients.
B=np.stack([0*x+.886227,1.023328*y,1.023328*z,1.023328*x,.858086*x*y,.858086*y*z,.743125*z*z-.247708,.858086*x*z,.429043*(x*x-y*y)],axis=1)
facets=[]
for d in dirs:
    a=Vector(d).orthogonal().normalized()
    b=Vector(d).cross(a)
    facets.append(np.array([-a-b,a-b,2*b])*.0004)
for grid in json.loads((root/'probes.json').read_text()):
    w,h,l=grid['cells']
    centers=np.array([(x,y,z) for z in range(l) for y in range(h) for x in range(w)])
    centers=grid['center']+((centers+.5)/grid['cells']-.5)*grid['extent']
    pts=centers[:,None,None,:]+np.array(facets)[None,:,:,:]
    verts=pts.reshape(-1,3)
    receiver=mesh('Samples',verts.tolist(),np.arange(len(verts)).reshape(-1,3).tolist())
    receiver.data.uv_layers.new()
    receiver.visible_shadow=receiver.visible_diffuse=receiver.visible_glossy=False
    diffuse(receiver,[1,1,1])
    attr=receiver.data.color_attributes.new(name='Bake',type='FLOAT_COLOR',domain='POINT')
    bpy.context.view_layer.objects.active=receiver
    receiver.select_set(True)
    scene.render.bake.target='VERTEX_COLORS'
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS',use_clear=True)
    out=np.zeros((len(verts),4),dtype=np.float32)
    attr.data.foreach_get('color',out.ravel())
    rgb=out[:,:3].reshape(-1,14,3,3).mean(axis=2)
    print('BAKE',grid['name'],np.percentile(rgb,[0,25,50,75,95,100]),flush=True)
    assert np.isfinite(rgb).all() and rgb.max()>0
    coeff=np.einsum('ij,njk->nik',np.linalg.pinv(B),np.minimum(rgb,.7))
    atlas=np.zeros((l,h,w,28))
    atlas[:,:,:,:27]=coeff.reshape(l,h,w,27)
    packed=atlas.reshape(l,h,w,7,4).transpose(3,0,1,2,4)
    np.pad(packed,((0,0),(1,1),(0,0),(0,0),(0,0)),mode='edge').astype('<f2').tofile(root/(grid['name']+'.sh.bin'))
    bpy.data.objects.remove(receiver,do_unlink=True)
