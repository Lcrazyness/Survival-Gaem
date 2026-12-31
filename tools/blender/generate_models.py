import bpy, math, os
from mathutils import Vector
OUT=os.path.abspath("public/models")
os.makedirs(OUT,exist_ok=True)
def clear():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def mat(name,color,rough=0.8):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.roughness=rough;return m
skin=mat("Sun-warmed skin",(0.34,.19,.105)); hide=mat("Layered hide",(0.16,.105,.065)); hair=mat("Dark hair",(0.055,.035,.025)); stone=mat("Flint",(0.22,.25,.24)); ivory=mat("Bone",(0.75,.68,.52))
def uv(name,loc,scale,ma):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(ma);bpy.ops.object.shade_smooth();return o
def limb(name,a,b,r1,r2,ma):
    mid=(Vector(a)+Vector(b))/2;d=Vector(b)-Vector(a)
    bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=r1,radius2=r2,depth=d.length,location=mid);o=bpy.context.object;o.name=name;o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');o.data.materials.append(ma);bpy.ops.object.shade_smooth();return o
def survivor():
    clear()
    uv("Torso",(0,0,1.43),(.39,.24,.57),skin);uv("Pelvis",(0,0,1.0),(.38,.25,.28),hide)
    uv("Head",(0,-.015,2.12),(.31,.29,.39),skin);uv("Hair",(0,.015,2.39),(.32,.3,.18),hair)
    uv("Nose",(0,-.29,2.13),(.07,.07,.12),skin)
    for s in [-1,1]:
        uv("Ear",(s*.31,0,2.14),(.07,.08,.1),skin)
        limb("Upper arm",(s*.38,0,1.78),(s*.52,-.01,1.37),.16,.12,skin)
        limb("Forearm",(s*.52,-.01,1.37),(s*.55,-.08,1.05),.12,.085,skin)
        uv("Hand",(s*.55,-.1,1.0),(.11,.09,.13),skin)
        limb("Thigh",(s*.2,0,.98),(s*.23,0,.55),.2,.15,skin)
        limb("Calf",(s*.23,0,.55),(s*.23,-.02,.14),.15,.095,skin)
        uv("Foot",(s*.23,-.13,.1),(.14,.25,.09),hide)
    # rough asymmetrical hide tunic and shoulder pelt
    uv("Hide shoulder",(0,.08,1.78),(.43,.27,.19),hide)
    for i in range(7):
        x=-.28+i*.09;uv("Hair lock",(x,-.22,2.35+math.sin(i)*.025),(.045,.055,.16),hair)
    # primitive flint hatchet held on right
    limb("Wood haft",(.64,-.12,1.0),(.76,-.18,.57),.035,.028,hide)
    uv("Flint head",(.77,-.18,.57),(.12,.06,.13),stone)
    bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,"survivor.glb"),export_format='GLB',use_selection=False)
def boar():
    clear();fur=mat("Boar fur",(.18,.12,.085));bone=ivory
    uv("Body",(0,0,.85),(.72,.4,.43),fur);uv("Head",(.58,-.02,1.02),(.35,.32,.34),fur);uv("Snout",(.84,-.02,.91),(.22,.2,.17),fur)
    for s in [-1,1]:
        limb("Leg",(s*.4,0,.65),(s*.43,0,.16),.12,.09,fur)
        limb("Tusk",(.65,s*.23,.91),(.83,s*.28,1.16),.045,.008,bone)
        uv("Ear",(.52,s*.2,1.3),(.12,.07,.15),fur)
    bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,"boar.glb"),export_format='GLB')
survivor();boar()
