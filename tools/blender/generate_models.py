import bpy, math, os
from mathutils import Vector

OUT = os.path.abspath("public/models")
os.makedirs(OUT, exist_ok=True)

def clean_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.armatures, bpy.data.actions):
        for item in list(datablocks):
            if item.users == 0:
                datablocks.remove(item)

def make_material(name, color, roughness=0.88):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.roughness = roughness
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    if shader:
        shader.inputs["Base Color"].default_value = (*color, 1)
        shader.inputs["Roughness"].default_value = roughness
    return mat

def make_armature():
    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    arm = bpy.context.object
    arm.name = "Caveman_Rig"
    arm.data.name = "Caveman_Skeleton"
    bones = arm.data.edit_bones
    bones.remove(bones[0])

    specs = [
        ("root", (0,0,0.72), (0,0,1.18), None),
        ("spine", (0,0,1.18), (0,0,1.98), "root"),
        ("neck", (0,0,1.93), (0,0,2.12), "spine"),
        ("head", (0,0,2.10), (0,0,2.58), "neck"),
    ]
    for side, suffix in [(-1, ".L"), (1, ".R")]:
        x = side
        specs += [
            ("shoulder"+suffix, (x*.40,0,1.92), (x*.53,0,1.92), "spine"),
            ("upper_arm"+suffix, (x*.53,0,1.92), (x*.59,0,1.43), "shoulder"+suffix),
            ("forearm"+suffix, (x*.59,0,1.43), (x*.61,-.015,.94), "upper_arm"+suffix),
            ("hand"+suffix, (x*.61,-.015,.94), (x*.61,-.04,.72), "forearm"+suffix),
            ("thigh"+suffix, (x*.22,0,1.16), (x*.23,0,.57), "root"),
            ("shin"+suffix, (x*.23,0,.57), (x*.23,-.02,.12), "thigh"+suffix),
            ("foot"+suffix, (x*.23,-.02,.12), (x*.23,-.24,.08), "shin"+suffix),
        ]

    made = {}
    for name, head, tail, parent in specs:
        bone = bones.new(name)
        bone.head = head
        bone.tail = tail
        if parent:
            bone.parent = made[parent]
            bone.use_connect = False
        made[name] = bone
    bpy.ops.object.mode_set(mode='OBJECT')
    arm.show_in_front = True
    arm.data.display_type = 'OCTAHEDRAL'
    return arm

def add_piece(arm, name, location, dimensions, mat, bone, bevel=0.045):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel > 0:
        mod = obj.modifiers.new("Soft rounded edges", "BEVEL")
        mod.width = min(bevel, min(dimensions) * .22)
        mod.segments = 3
        mod.limit_method = 'ANGLE'
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    group = obj.vertex_groups.new(name=bone)
    group.add(list(range(len(obj.data.vertices))), 1.0, 'REPLACE')
    deform = obj.modifiers.new("Caveman Rig", "ARMATURE")
    deform.object = arm
    obj.parent = arm
    obj.matrix_parent_inverse = arm.matrix_world.inverted()
    obj["rig_bone"] = bone
    return obj

def add_sphere(arm, name, location, scale, mat, bone):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    for face in obj.data.polygons:
        face.use_smooth = True
    group = obj.vertex_groups.new(name=bone)
    group.add(list(range(len(obj.data.vertices))), 1.0, 'REPLACE')
    deform = obj.modifiers.new("Caveman Rig", "ARMATURE")
    deform.object = arm
    obj.parent = arm
    obj.matrix_parent_inverse = arm.matrix_world.inverted()
    return obj

def add_animations(arm):
    arm.animation_data_create()
    bones = ["spine", "head", "upper_arm.L", "upper_arm.R", "forearm.L", "forearm.R", "thigh.L", "thigh.R", "shin.L", "shin.R"]
    definitions = [
        ("Idle", .035, 0.25, 1.0),
        ("Walk", .48, 1.0, 1.0),
        ("Run", .78, 1.35, 1.25),
    ]
    for name, amplitude, rate, bend in definitions:
        action = bpy.data.actions.new(name=name)
        arm.animation_data.action = action
        for frame in (1, 11, 21, 31, 41):
            phase = (frame - 1) / 40.0 * math.tau * rate
            for bone_name in bones:
                pose = arm.pose.bones.get(bone_name)
                if not pose:
                    continue
                pose.rotation_mode = 'XYZ'
                value = 0.0
                if bone_name == "spine":
                    value = math.sin(phase*2) * amplitude * .06
                elif bone_name == "head":
                    value = math.sin(phase) * amplitude * .035
                elif bone_name.startswith("upper_arm"):
                    side = 1 if bone_name.endswith(".L") else -1
                    value = math.sin(phase) * amplitude * .95 * side * bend
                elif bone_name.startswith("forearm"):
                    side = 1 if bone_name.endswith(".L") else -1
                    value = -.18 * amplitude + max(0, math.sin(phase*2)*side) * amplitude * .18
                elif bone_name.startswith("thigh"):
                    side = 1 if bone_name.endswith(".L") else -1
                    value = -math.sin(phase) * amplitude * .92 * side * bend
                elif bone_name.startswith("shin"):
                    side = 1 if bone_name.endswith(".L") else -1
                    value = max(0, math.sin(phase*side)) * amplitude * .58
                pose.rotation_euler = (value, 0, 0)
                pose.keyframe_insert(data_path="rotation_euler", frame=frame, group=bone_name)
    arm.animation_data.action = bpy.data.actions.get("Idle")
    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = 41

def build_caveman(filename, palette, hairstyle="shaggy", outfit=0, beard=True):
    clean_scene()
    skin_col, hide_col, hair_col = palette
    skin = make_material("Sun warmed skin", skin_col)
    skin_dark = make_material("Skin shadow", tuple(c*.78 for c in skin_col))
    hide = make_material("Layered hide clothing", hide_col)
    hide_light = make_material("Hide highlights", tuple(min(1,c*1.22) for c in hide_col))
    hide_dark = make_material("Hide seams", tuple(c*.66 for c in hide_col))
    hair = make_material("Hair", hair_col)
    bone_mat = make_material("Bone and tooth", (.78,.69,.52))
    eye = make_material("Eyes", (.045,.03,.02), .5)
    belt = make_material("Leather belt", (.18,.105,.06))

    arm = make_armature()
    # Body core: beveled rectangular forms with separate bone weights.
    add_piece(arm,"Torso core",(0,0,1.63),(.78,.48,.84),skin,"spine",.08)
    add_piece(arm,"Pelvis",(0,0,1.16),(.66,.46,.34),skin_dark,"root",.07)
    add_piece(arm,"Outer hide tunic",(0,-.005,1.65),(.88,.56,.91),hide,"spine",.10)
    add_piece(arm,"Tunic front panel",(0,-.296,1.65),(.66,.045,.67),hide_light,"spine",.035)
    add_piece(arm,"Tunic ragged hem",(0,0,1.21),(.92,.58,.15),hide_dark,"spine",.04)
    add_piece(arm,"Rounded shoulder mantle",(0,0,1.99),(1.12,.62,.28),hide_light,"spine",.12)
    add_piece(arm,"Belt",(0,-.01,1.32),(.74,.52,.105),belt,"root",.025)
    add_piece(arm,"Hide belt strip",(0,-.285,1.32),(.7,.035,.055),hide_light,"root",.012)
    add_piece(arm,"Front loincloth",(0,-.27,1.03),(.43,.06,.42),hide,"root",.035)
    add_piece(arm,"Belt pouch",(.28,-.31,1.34),(.19,.12,.2),hide_dark,"root",.035)
    # Neck and block-shaped head.
    add_piece(arm,"Neck",(0,0,2.08),(.24,.25,.25),skin,"neck",.04)
    add_piece(arm,"Head",(0,-.005,2.35),(.54,.49,.56),skin,"head",.085)
    add_piece(arm,"Jaw",(0,-.035,2.14),(.43,.43,.19),skin_dark,"head",.055)
    add_piece(arm,"Nose",(0,-.268,2.36),(.1,.1,.15),skin,"head",.025)
    for side in (-1,1):
        add_sphere(arm,"Ear",(side*.29,0,2.36),(.075,.085,.1),skin_dark,"head")
        add_sphere(arm,"Eye socket",(side*.13,-.248,2.41),(.06,.025,.043),skin_dark,"head")
        add_sphere(arm,"Eye",(side*.13,-.27,2.415),(.03,.018,.025),eye,"head")
        add_piece(arm,"Eyebrow",(side*.13,-.26,2.49),(.15,.035,.05),hair,"head",.015)
    if beard:
        add_piece(arm,"Beard",(0,-.24,2.13),(.37,.11,.22),hair,"head",.06)

    # Distinct hairstyles, still built from small rounded segments.
    add_piece(arm,"Hair cap",(0,.015,2.64),(.56,.52,.18),hair,"head",.075)
    if hairstyle in ("shaggy","long"):
        for i in range(7):
            x=-.24+i*.08
            add_piece(arm,"Front hair lock",(x,-.26,2.56+(.015 if i%2 else 0)),(.065,.08,.2),hair,"head",.022)
        if hairstyle=="long":
            for side in (-1,1):
                add_piece(arm,"Long side lock",(side*.25,.005,2.25),(.095,.12,.48),hair,"head",.03)
    elif hairstyle=="braids":
        for side in (-1,1):
            for i in range(3):
                add_sphere(arm,"Braid knot",(side*.25,.02,2.34-i*.09),(.065,.065,.07),hair,"head")
            add_piece(arm,"Long braid",(side*.25,.015,2.15),(.075,.08,.3),hair,"head",.03)
    elif hairstyle=="topknot":
        add_sphere(arm,"Topknot",(0,.02,2.78),(.14,.15,.17),hair,"head")
    elif hairstyle=="crop":
        add_piece(arm,"Short fringe",(0,-.25,2.56),(.48,.07,.1),hair,"head",.025)

    # Shoulder-to-hand joints and clothing wraps.
    for side, suffix in [(-1,".L"),(1,".R")]:
        shoulder_bone="shoulder"+suffix
        upper_bone="upper_arm"+suffix
        fore_bone="forearm"+suffix
        hand_bone="hand"+suffix
        add_sphere(arm,"Rounded shoulder joint",(side*.53,0,1.92),(.18,.2,.18),skin_dark,shoulder_bone)
        add_piece(arm,"Upper arm",(side*.57,0,1.67),(.29,.34,.52),skin,upper_bone,.06)
        if outfit in (1,3):
            add_piece(arm,"Hide sleeve",(side*.57,0,1.72),(.34,.39,.36),hide_dark,upper_bone,.065)
        add_sphere(arm,"Elbow joint",(side*.59,-.01,1.43),(.13,.14,.13),skin_dark,fore_bone)
        add_piece(arm,"Forearm",(side*.60,-.015,1.18),(.245,.3,.51),skin,fore_bone,.05)
        add_piece(arm,"Wrist wrap",(side*.60,-.02,.98),(.27,.34,.1),hide_light,fore_bone,.025)
        add_piece(arm,"Hand",(side*.61,-.045,.82),(.22,.24,.2),skin,hand_bone,.045)
        add_piece(arm,"Thigh",(side*.23,0,.86),(.34,.4,.58),skin,"thigh"+suffix,.06)
        if outfit in (2,3):
            add_piece(arm,"Leg hide wrap",(side*.23,-.015,.88),(.37,.44,.34),hide_dark,"thigh"+suffix,.055)
        add_piece(arm,"Knee joint",(side*.23,0,.57),(.22,.25,.2),skin_dark,"shin"+suffix,.05)
        add_piece(arm,"Shin",(side*.23,-.015,.34),(.26,.31,.48),skin,"shin"+suffix,.05)
        add_piece(arm,"Ankle wrap",(side*.23,-.02,.15),(.28,.33,.1),hide_light,"shin"+suffix,.022)
        add_piece(arm,"Hide sandal",(side*.23,-.14,.075),(.29,.43,.13),belt,"foot"+suffix,.04)

    # Small pelt, bone and hide details.
    if outfit in (0,2,4):
        add_piece(arm,"Chest strap",(-.17,-.315,1.7),(.1,.045,.78),hide_dark,"spine",.025)
    add_piece(arm,"Bone pendant",(0,-.35,1.42),(.055,.035,.16),bone_mat,"spine",.015)
    add_animations(arm)
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='OBJECT')
    out = os.path.join(OUT, filename)
    try:
        bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True,
                                  export_animation_mode='ACTIONS', export_nla_strips=False,
                                  export_skins=True, use_selection=False)
    except TypeError:
        bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True,
                                  export_skins=True, use_selection=False)
    if not os.path.isfile(out) or os.path.getsize(out) < 1024:
        raise RuntimeError("GLB export failed or produced an empty file: " + out)
    print("Generated rigged caveman:", out, os.path.getsize(out), "bytes")

def build_boar():
    clean_scene()
    fur=make_material("Wild boar fur",(.22,.14,.09))
    fur_light=make_material("Boar bristles",(.34,.23,.15))
    tusk=make_material("Ivory tusk",(.82,.74,.58))
    hoof=make_material("Hooves",(.12,.095,.07))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=(0,0,.85))
    body=bpy.context.object
    body.name="Boar body"
    body.scale=(.78,.42,.44)
    body.data.materials.append(fur)
    for poly in body.data.polygons: poly.use_smooth=True
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,location=(.58,-.03,1.02))
    head=bpy.context.object
    head.name="Boar head"
    head.scale=(.38,.34,.34)
    head.data.materials.append(fur)
    for poly in head.data.polygons: poly.use_smooth=True
    add_piece_to_boar = lambda n,loc,size,mat: primitive_boar_cube(n,loc,size,mat)
    def dummy():
        pass
    # Snout and tusks.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=(.88,-.05,.9))
    snout=bpy.context.object;snout.name="Boar snout";snout.scale=(.23,.2,.16);snout.data.materials.append(fur_light)
    for side in (-1,1):
        bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=.07,radius2=.008,depth=.28,location=(.73,side*.22,1.0))
        t=bpy.context.object;t.name="Tusk";t.rotation_euler[1]=-.45;t.data.materials.append(tusk)
        bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=.11,radius2=.075,depth=.48,location=(side*.43,0,.4))
        leg=bpy.context.object;leg.name="Boar leg";leg.data.materials.append(fur)
        bpy.ops.mesh.primitive_cube_add(size=1,location=(side*.43,-.02,.13))
        foot=bpy.context.object;foot.name="Boar hoof";foot.dimensions=(.15,.19,.09);foot.data.materials.append(hoof)
    out=os.path.join(OUT,"boar.glb")
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=False)
    if not os.path.isfile(out) or os.path.getsize(out) < 1024:
        raise RuntimeError("Boar GLB export failed or produced an empty file: " + out)
    print("Generated browser-ready boar:",out,os.path.getsize(out),"bytes")

def primitive_boar_cube(name, location, dimensions, mat):
    bpy.ops.mesh.primitive_cube_add(size=1,location=location)
    obj=bpy.context.object;obj.name=name;obj.dimensions=dimensions
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    obj.data.materials.append(mat)
    mod=obj.modifiers.new("Soft edges","BEVEL");mod.width=.035;mod.segments=2
    bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj

build_caveman("survivor.glb",((.48,.29,.18),(.29,.19,.11),(.055,.035,.025)),"shaggy",0,True)
build_caveman("mara.glb",((.66,.43,.29),(.34,.21,.14),(.08,.045,.025)),"braids",1,False)
build_caveman("bruk.glb",((.39,.25,.15),(.21,.25,.16),(.045,.028,.018)),"long",2,True)
build_caveman("oru.glb",((.57,.36,.23),(.43,.31,.18),(.09,.06,.035)),"topknot",3,True)
build_boar()
