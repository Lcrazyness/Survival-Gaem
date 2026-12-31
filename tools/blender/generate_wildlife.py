import bpy
import os

OUT = os.path.abspath("public/models")
os.makedirs(OUT, exist_ok=True)

def material(name, color, roughness=0.9):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    if shader:
        shader.inputs["Base Color"].default_value = (*color, 1)
        shader.inputs["Roughness"].default_value = roughness
    return mat

def ellipsoid(name, location, scale, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj

def build_deer():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    hide = material("Deer tawny coat", (.42, .29, .17))
    light = material("Deer muzzle and chest", (.68, .55, .38))
    dark = material("Hooves and nose", (.12, .09, .065))
    antler = material("Weathered antler", (.47, .36, .23))
    ellipsoid("Deer torso", (0, 0, 1.04), (.78, .34, .43), hide)
    ellipsoid("Deer rump", (-.43, 0, 1.08), (.4, .36, .4), hide)
    ellipsoid("Deer chest", (.42, 0, 1.09), (.36, .32, .46), hide)
    neck = ellipsoid("Deer neck", (.56, 0, 1.42), (.22, .23, .55), hide)
    neck.rotation_euler[1] = -.28
    ellipsoid("Deer head", (.7, 0, 1.78), (.3, .24, .3), hide)
    ellipsoid("Deer muzzle", (.91, 0, 1.68), (.2, .19, .13), light)
    ellipsoid("Deer nose", (1.075, 0, 1.69), (.07, .12, .07), dark)
    for side in (-1, 1):
        ellipsoid("Deer eye", (.79, side * .215, 1.82), (.045, .025, .045), dark)
        ear = ellipsoid("Deer ear", (.55, side * .29, 1.91), (.18, .07, .08), hide)
        ear.rotation_euler[1] = -.3
        for x in (-.46, .42):
            leg = ellipsoid("Deer leg", (x, side * .19, .52), (.105, .115, .48), hide)
            leg.rotation_euler[1] = -.05 if x > 0 else .08
            ellipsoid("Deer hoof", (x + .02, side * .19, .09), (.13, .13, .105), dark)
        # Antler stems and two tines on each side.
        base = (.68, side * .13, 2.0)
        bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=.055, radius2=.025, depth=.58,
                                        location=(base[0] + .02, base[1], base[2] + .26))
        stem = bpy.context.object
        stem.name = "Antler main"
        stem.data.materials.append(antler)
        stem.rotation_euler[1] = -.18
        for tine in range(2):
            x = base[0] - .10 + tine * .14
            bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=.035, radius2=.008, depth=.29,
                                            location=(x, base[1], base[2] + .38 + tine * .05))
            branch = bpy.context.object
            branch.name = "Antler tine"
            branch.data.materials.append(antler)
            branch.rotation_euler[1] = .65
    out = os.path.join(OUT, "deer.glb")
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=False)
    if not os.path.isfile(out) or os.path.getsize(out) < 1024:
        raise RuntimeError("Deer export failed: " + out)
    print("Generated deer wildlife model:", out, os.path.getsize(out), "bytes")

build_deer()
