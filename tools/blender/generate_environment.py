import bpy, math, os, random
from mathutils import Vector

OUT=os.path.abspath("public/models/environment.glb")
os.makedirs(os.path.dirname(OUT),exist_ok=True)
random.seed(173)
bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)

def mat(name,color,roughness=.95):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    shader=m.node_tree.nodes.get("Principled BSDF")
    if shader:
        shader.inputs["Base Color"].default_value=(*color,1);shader.inputs["Roughness"].default_value=roughness
    return m

bark=mat("Pine bark - warm charcoal",(.20,.14,.095))
pine_dark=mat("Pine needles - deep forest",(.055,.18,.075))
pine_mid=mat("Pine needles - forest green",(.10,.30,.105))
pine_light=mat("Pine needles - sunlit green",(.25,.43,.13))
rock_mats=[mat("Mountain rock - slate",(.26,.29,.29)),mat("Mountain rock - warm gray",(.40,.39,.34)),
           mat("Mountain rock - limestone",(.57,.53,.44)),mat("Mountain rock - shadow",(.16,.19,.20))]
snow=mat("Alpine snow",(.91,.90,.82));snow_shadow=mat("Snow shadow",(.72,.75,.73))
fern_dark=mat("Fern - shadow",(.08,.25,.10));fern_light=mat("Fern - fresh",(.28,.48,.16))
cloud_mat=mat("Cloud white",(.88,.88,.84));cloud_shadow=mat("Cloud warm shadow",(.74,.75,.72))

def root(name):
    obj=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(obj);return obj

def cone(parent,name,r1,r2,depth,loc,material,verts=8,rotation=None):
    bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r1,radius2=r2,depth=depth,location=loc)
    obj=bpy.context.object;obj.name=name;obj.data.materials.append(material)
    if rotation:obj.rotation_euler=rotation
    obj.parent=parent;return obj

def make_pine(name,height,wide):
    parent=root(name)
    cone(parent,"Pine trunk",wide*.105,wide*.15,height*.74,(0,0,height*.37),bark,7)
    layers=5 if height>6 else 4
    for i in range(layers):
        t=i/layers;center=height*(.30+t*.48);depth=height*(.40-t*.025);radius=wide*(.48-t*.075)
        foliage=[pine_dark,pine_mid,pine_light,pine_mid,pine_dark][i%5]
        cone(parent,"Layered pine bough",radius,.04,depth,(0,0,center),foliage,7,(0,0,random.random()*math.pi))
    return parent

make_pine("Pine_Tall",10.5,4.7);make_pine("Pine_Medium",7.5,3.6);make_pine("Pine_Small",5.0,2.5)

def make_mountain(name,height,width,snowline):
    parent=root(name)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(0,0,0))
    obj=bpy.context.object;obj.name=name+"_faceted_mesh";mesh=obj.data
    for v in mesh.vertices:
        x,y,z=v.co;level=(z+1)*.5;taper=.72+.32*(1-level);jitter=random.uniform(-.075,.075)
        v.co.x=x*width*taper*(1+jitter);v.co.y=y*width*taper*(1-jitter*.5)
        v.co.z=max(0,level*height+random.uniform(-.035,.035)*height)
    mesh.update();obj.data.materials.clear()
    for material in rock_mats+[snow,snow_shadow]:obj.data.materials.append(material)
    for poly in mesh.polygons:
        avg=sum(mesh.vertices[index].co.z for index in poly.vertices)/len(poly.vertices)
        normalized=avg/height;r=random.random()
        if normalized>snowline:poly.material_index=4 if r>.18 else 5
        elif normalized>snowline-.12 and r>.66:poly.material_index=2
        else:poly.material_index=random.choice([0,1,2,3])
    obj.parent=parent;return parent

make_mountain("Mountain_Snow",104,53,.68);make_mountain("Mountain_Rocky",77,47,.86)

def make_rock(parent,name,loc,scale,material=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=loc)
    obj=bpy.context.object;obj.name=name;obj.scale=scale
    obj.rotation_euler=(random.random()*.5,random.random()*math.pi,random.random()*.5)
    obj.data.materials.append(material or random.choice(rock_mats));obj.parent=parent;return obj

boulders=root("Boulder_Cluster")
for i in range(6):
    s=random.uniform(.7,1.8)
    make_rock(boulders,"Angular boulder",(random.uniform(-2.2,2.2),random.uniform(-1.6,1.6),s*.55),(s*1.15,s*.8,s*.7))
make_rock(boulders,"Large standing rock",(0,0,1.4),(2.5,1.7,2.4),rock_mats[1])

clouds=root("Cloud_Cluster")
for i in range(8):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(random.uniform(-3,3),random.uniform(-1,1),random.uniform(-.5,.8)))
    obj=bpy.context.object;obj.name="Low polygon cloud puff";s=random.uniform(1.1,2.5)
    obj.scale=(s*1.4,s,s*.8);obj.data.materials.append(cloud_mat if i%3 else cloud_shadow);obj.parent=clouds

ferns=root("Fern_Cluster")
for i in range(9):
    angle=i/9*math.tau;start=Vector((math.cos(angle)*.22,math.sin(angle)*.22,.12))
    end=Vector((math.cos(angle)*random.uniform(.7,1.1),math.sin(angle)*random.uniform(.7,1.1),random.uniform(.5,.9)))
    delta=end-start;midpoint=(end+start)*.5
    bpy.ops.mesh.primitive_cone_add(vertices=5,radius1=.075,radius2=.008,depth=delta.length(),location=midpoint)
    blade=bpy.context.object;blade.name="Fern blade";blade.data.materials.append(fern_light if i%2 else fern_dark)
    blade.rotation_euler=delta.to_track_quat("Z","Y").to_euler();blade.parent=ferns

bpy.ops.object.select_all(action="SELECT")
bpy.context.view_layer.objects.active=bpy.context.selected_objects[0]
bpy.ops.export_scene.gltf(filepath=OUT,export_format="GLB",use_selection=True,export_apply=True)
if not os.path.isfile(OUT) or os.path.getsize(OUT)<1024:raise RuntimeError("Environment GLB export failed: "+OUT)
print("Generated stylized prehistoric environment kit:",OUT,os.path.getsize(OUT),"bytes")
