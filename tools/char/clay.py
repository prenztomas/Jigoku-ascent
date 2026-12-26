"""Quick clay renders with Blender Cycles for judging shapes."""
import bpy, numpy as np, math
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 12; s.cycles.use_denoising = False; s.render.film_transparent = False
    s.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .4, .45, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    l = bpy.data.lights.new('k', 'SUN'); l.energy = 3.4; l.angle = .05; o = bpy.data.objects.new('k', l); s.collection.objects.link(o); o.rotation_euler = (math.radians(50), 0, math.radians(125))
def add(name, v, faces, col=(.8, .62, .52), smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata([(a[0], -a[2], a[1]) for a in np.asarray(v).tolist()], [], faces); m.update()  # forward -> +x, up -> z
    if smooth: m.shade_smooth()
    o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o); t = bpy.data.materials.new(name); t.use_nodes = True; b = t.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = .8; m.materials.append(t); return o
def shot(path, yaw, centre, h, res=(420, 760)):
    """yaw 0 = front, 90 = his left side"""
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.type = 'PERSP'; c.lens = 85; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; c.sensor_fit = 'VERTICAL'; c.sensor_height = 24
    d = h / 24 * 85; a = math.radians(yaw); import mathutils; p = mathutils.Vector((math.cos(a) * d, math.sin(a) * d, centre + .02 * d)); o.location = p; o.rotation_euler = (mathutils.Vector((0, 0, centre)) - p).to_track_quat('-Z', 'Y').to_euler()
    s.render.resolution_x, s.render.resolution_y = res; s.render.filepath = path; bpy.ops.render.render(write_still=True)
def sheet(out, shots, res=(420, 760)):
    from PIL import Image
    ims = []
    for i, (y, c, h) in enumerate(shots): shot(f'/tmp/w/clay{i}.png', y, c, h, res); ims.append(Image.open(f'/tmp/w/clay{i}.png').convert('RGB'))
    W = Image.new('RGB', (res[0] * len(ims), res[1])); [W.paste(im, (i * res[0], 0)) for i, im in enumerate(ims)]; W.save(out)
