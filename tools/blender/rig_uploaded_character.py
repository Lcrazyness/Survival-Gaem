import bpy
import math
import os
import numpy as np

SOURCE = os.path.abspath("assets/models/player-source.glb")
OUT = os.path.abspath("public/models/survivor.glb")
os.makedirs(os.path.dirname(OUT), exist_ok=True)

if not os.path.isfile(SOURCE):
    print("[Survival Gaem] No assets/models/player-source.glb supplied; keeping the generated player model.")
    raise SystemExit(0)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=SOURCE)
mesh_objects=[obj for obj in bpy.context.scene.objects if obj.type=="MESH"]
if not mesh_objects:
    raise RuntimeError("The supplied GLB contains no mesh objects.")

bpy.ops.object.select_all(action="DESELECT")
for obj in mesh_objects: obj.select_set(True)
bpy.context.view_layer.objects.active=mesh_objects[0]
if len(mesh_objects)>1: bpy.ops.object.join()
mesh=bpy.context.object
mesh.name="Supplied_Caveman_Mesh"

# Downsample source textures to a browser-friendly size without changing their look.
for image in list(bpy.data.images):
    if image.source=="FILE" and image.size[0]>1024 and image.size[1]>0:
        factor=1024/max(image.size[0],image.size[1])
        image.scale(max(1,int(image.size[0]*factor)),max(1,int(image.size[1]*factor)))
        try: image.pack()
        except Exception: pass

# The longest bounding-box axis is treated as character height.
bpy.context.view_layer.objects.active=mesh
bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
dims=list(mesh.dimensions)
up_axis=max(range(3),key=lambda axis:dims[axis])
if up_axis==0: mesh.rotation_euler[1]=math.pi/2
elif up_axis==1: mesh.rotation_euler[0]=math.pi/2
bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
coords=np.asarray([v.co[:] for v in mesh.data.vertices],dtype=np.float64)
minimum=coords.min(axis=0);maximum=coords.max(axis=0)
height=max(.01,maximum[2]-minimum[2]);scale=2.65/height
for vertex in mesh.data.vertices:
    vertex.co.x=(vertex.co.x-(minimum[0]+maximum[0])*.5)*scale
    vertex.co.y=(vertex.co.y-(minimum[1]+maximum[1])*.5)*scale
    vertex.co.z=(vertex.co.z-minimum[2])*scale
mesh.data.update()

# Shared block-caveman skeleton with shoulder, elbow, wrist, hip, knee and ankle pivots.
bpy.ops.object.armature_add(enter_editmode=True,location=(0,0,0))
arm=bpy.context.object
arm.name="Supplied_Caveman_Rig";arm.data.name="Survival_Gaem_Shared_Skeleton"
edit=arm.data.edit_bones;edit.remove(edit[0])
specs=[
 ("root",(0,0,.68),(0,0,1.13),None),
 ("spine",(0,0,1.13),(0,0,1.98),"root"),
 ("neck",(0,0,1.92),(0,0,2.12),"spine"),
 ("head",(0,0,2.08),(0,0,2.57),"neck")
]
for side,suffix in [(-1,".L"),(1,".R")]:
    x=side
    specs += [
      ("shoulder"+suffix,(x*.38,0,1.91),(x*.52,0,1.91),"spine"),
      ("upper_arm"+suffix,(x*.52,0,1.91),(x*.59,0,1.43),"shoulder"+suffix),
      ("forearm"+suffix,(x*.59,0,1.43),(x*.61,-.015,.94),"upper_arm"+suffix),
      ("hand"+suffix,(x*.61,-.015,.94),(x*.61,-.04,.72),"forearm"+suffix),
      ("thigh"+suffix,(x*.22,0,1.13),(x*.23,0,.57),"root"),
      ("shin"+suffix,(x*.23,0,.57),(x*.23,-.02,.12),"thigh"+suffix),
      ("foot"+suffix,(x*.23,-.02,.12),(x*.23,-.24,.08),"shin"+suffix)
    ]
made={}
for name,head,tail,parent in specs:
    bone=edit.new(name);bone.head=head;bone.tail=tail
    if parent: bone.parent=made[parent]
    made[name]=bone
bpy.ops.object.mode_set(mode="OBJECT")
arm.show_in_front=True

vertices=np.asarray([v.co[:] for v in mesh.data.vertices],dtype=np.float64)
weight_columns=[]
bone_names=[]
for name,head,tail,parent in specs:
    start=np.asarray(head,dtype=np.float64);end=np.asarray(tail,dtype=np.float64)
    axis=end-start;length_sq=max(1e-8,float(np.dot(axis,axis)))
    projection=np.clip(np.einsum("ij,j->i",vertices-start,axis)/length_sq,0,1)
    closest=start+projection[:,None]*axis
    distance_sq=np.sum((vertices-closest)**2,axis=1)
    sigma=.34 if any(part in name for part in ("arm","forearm","thigh","shin")) else .46
    weight_columns.append(np.exp(-distance_sq/(2*sigma*sigma)))
    bone_names.append(name)
weights=np.stack(weight_columns,axis=1)
top=np.argpartition(weights,-3,axis=1)[:,-3:]
weights=np.where(np.isin(np.arange(weights.shape[1])[None,:],top),weights,0)
weights/=np.maximum(weights.sum(axis=1,keepdims=True),1e-8)

groups={name:mesh.vertex_groups.new(name=name) for name in bone_names}
for bone_index,name in enumerate(bone_names):
    group=groups[name]
    indices=np.where(weights[:,bone_index]>.001)[0]
    for index in indices:
        group.add([int(index)],float(weights[index,bone_index]),"REPLACE")

modifier=mesh.modifiers.new("Shared Caveman Armature","ARMATURE");modifier.object=arm
mesh.parent=arm;mesh.matrix_parent_inverse=arm.matrix_world.inverted()

arm.animation_data_create()
animated=["spine","head","upper_arm.L","upper_arm.R","forearm.L","forearm.R",
          "thigh.L","thigh.R","shin.L","shin.R"]
for action_name,amplitude,rate,bend in [
    ("Idle",.035,.25,1.0),("Walk",.48,1.0,1.0),("Run",.78,1.35,1.22)
]:
    action=bpy.data.actions.new(name=action_name);arm.animation_data.action=action
    for frame in (1,11,21,31,41):
        phase=(frame-1)/40*math.tau*rate
        for bone_name in animated:
            pose=arm.pose.bones.get(bone_name)
            if not pose: continue
            pose.rotation_mode="XYZ";value=0.0
            if bone_name=="spine": value=math.sin(phase*2)*amplitude*.06
            elif bone_name=="head": value=math.sin(phase)*amplitude*.035
            elif bone_name.startswith("upper_arm"):
                side=1 if bone_name.endswith(".L") else -1
                value=math.sin(phase)*amplitude*.95*side*bend
            elif bone_name.startswith("forearm"): value=-.18*amplitude
            elif bone_name.startswith("thigh"):
                side=1 if bone_name.endswith(".L") else -1
                value=-math.sin(phase)*amplitude*.92*side*bend
            elif bone_name.startswith("shin"):
                side=1 if bone_name.endswith(".L") else -1
                value=max(0,math.sin(phase*side))*amplitude*.58
            pose.rotation_euler=(value,0,0)
            pose.keyframe_insert(data_path="rotation_euler",frame=frame,group=bone_name)
bpy.context.scene.frame_start=1;bpy.context.scene.frame_end=41
bpy.ops.object.select_all(action="SELECT");bpy.context.view_layer.objects.active=arm
bpy.ops.export_scene.gltf(filepath=OUT,export_format="GLB",export_animations=True,
    export_animation_mode="ACTIONS",export_skins=True,use_selection=False)
if not os.path.isfile(OUT) or os.path.getsize(OUT)<1024:
    raise RuntimeError("Rigged supplied model was not exported: "+OUT)
print("Auto-rigged supplied player:",OUT,os.path.getsize(OUT),"bytes")
