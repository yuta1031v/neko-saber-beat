"""
NEKO SABER BEAT! (BuzzDemo11) - Headless Blender 5.3 model builder (100% procedural, non-AI)

Usage:
  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" --background --python scripts/build_models.py

Outputs (assets/models/):
  hero_tabby.glb, ally_black_mage.glb, ally_calico_samurai.glb,
  boss_dark_cat.glb, princess_white_cat.glb

Conventions (shared by Three.js and a future Unity port):
  * Blender -Y is the character's front  ->  glTF / Three.js +Z front.
  * Named pivot nodes for code-driven animation:
      Root > Body > { Head, ArmL, ArmR, Tail, Cape?, ScarfTail? }
  * Glowing parts use Principled "Emission Color" (exported as emissiveFactor).
"""
import bpy
import bmesh
import math
import os
from mathutils import Vector, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "assets", "models")
os.makedirs(OUT, exist_ok=True)


# ------------------------------------------------------------------ utilities
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def srgb2lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hexcol(h):
    h = h.lstrip("#")
    return tuple(srgb2lin(int(h[i:i + 2], 16)) for i in (0, 2, 4))


def mat(name, color, emit=None, strength=1.0, rough=0.55, metal=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    if m.node_tree is None:
        try:
            m.use_nodes = True
        except Exception:
            pass
    bsdf = None
    for n in m.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            bsdf = n
    if bsdf is None:
        bsdf = m.node_tree.nodes.new("ShaderNodeBsdfPrincipled")
        outn = None
        for n in m.node_tree.nodes:
            if n.type == "OUTPUT_MATERIAL":
                outn = n
        if outn is None:
            outn = m.node_tree.nodes.new("ShaderNodeOutputMaterial")
        m.node_tree.links.new(bsdf.outputs[0], outn.inputs[0])
    bsdf.inputs["Base Color"].default_value = (*hexcol(color), 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*hexcol(emit), 1.0)
        bsdf.inputs["Emission Strength"].default_value = strength
    m.diffuse_color = (*hexcol(color), 1.0)
    return m


def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def upd():
    bpy.context.view_layer.update()


def smooth(o):
    if o.type == "MESH":
        for p in o.data.polygons:
            p.use_smooth = True


def assign(o, m):
    o.data.materials.clear()
    o.data.materials.append(m)


def setparent(o, p):
    if p is None:
        return o
    upd()
    o.parent = p
    o.matrix_parent_inverse = p.matrix_world.inverted()
    return o


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.1
    link(e)
    e.location = loc
    setparent(e, parent)
    return e


def _finish(o, name, m, parent, rot, scale, shade=True):
    o.name = name
    if rot is not None:
        if isinstance(rot, Euler):
            o.rotation_euler = rot
        elif len(rot) == 4:
            o.rotation_mode = "QUATERNION"
            o.rotation_quaternion = rot
        else:
            o.rotation_euler = Euler(rot)
    if scale is not None:
        o.scale = scale
    if shade:
        smooth(o)
    if m is not None:
        assign(o, m)
    setparent(o, parent)
    return o


def sphere(name, loc, scale, m, parent=None, rot=None, seg=32, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1.0, location=loc)
    return _finish(bpy.context.active_object, name, m, parent, rot, scale)


def ico(name, loc, r, m, parent=None, sub=1, rot=None, scale=None, shade=False):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc)
    return _finish(bpy.context.active_object, name, m, parent, rot, scale, shade)


def cone(name, loc, r1, r2, depth, m, parent=None, rot=None, verts=24, scale=None, shade=True):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc)
    return _finish(bpy.context.active_object, name, m, parent, rot, scale, shade)


def cyl(name, loc, r, depth, m, parent=None, rot=None, verts=24, scale=None, shade=True):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc)
    return _finish(bpy.context.active_object, name, m, parent, rot, scale, shade)


def torus(name, loc, R, r, m, parent=None, rot=None, scale=None, seg=32, mseg=12):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg,
                                     minor_segments=mseg, location=loc)
    return _finish(bpy.context.active_object, name, m, parent, rot, scale)


def half_torus(name, loc, R, r, m, parent, quat):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=20, minor_segments=6, location=(0, 0, 0))
    o = bpy.context.active_object
    bm = bmesh.new()
    bm.from_mesh(o.data)
    kill = [v for v in bm.verts if v.co.y < -0.004]
    bmesh.ops.delete(bm, geom=kill, context="VERTS")
    bm.to_mesh(o.data)
    bm.free()
    # torus lies in XY; turn it to face -Y with the open side up
    from mathutils import Quaternion
    q = quat @ Quaternion((1, 0, 0), math.radians(-90))
    o.location = loc
    return _finish(o, name, m, parent, q, None)


def box(name, loc, size, m, parent=None, rot=None, bevel=0.0, subsurf=0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    o = bpy.context.active_object
    o.scale = size
    if bevel > 0 or subsurf:
        # bake scale first so bevel stays uniform
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        if bevel > 0:
            b = o.modifiers.new("bevel", "BEVEL")
            b.width = bevel
            b.segments = 3
        if subsurf:
            s = o.modifiers.new("sub", "SUBSURF")
            s.levels = subsurf
            s.render_levels = subsurf
        bake_modifiers(o)
        return _finish(o, name, m, parent, rot, None, True)
    return _finish(o, name, m, parent, rot, None, False)


def bake_modifiers(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    old = o.data
    o.data = me
    if old.users == 0:
        bpy.data.meshes.remove(old)


def delete(o):
    bpy.data.objects.remove(o, do_unlink=True)


def patch(name, base, cutter, m, grow=1.025):
    """Surface marking: a slightly inflated copy of `base` intersected with `cutter`."""
    upd()
    sh = base.copy()
    sh.data = base.data.copy()
    link(sh)
    sh.parent = base.parent
    sh.matrix_parent_inverse = base.matrix_parent_inverse.copy()
    sh.scale = (base.scale[0] * grow, base.scale[1] * grow, base.scale[2] * grow)
    sh.name = name
    mod = sh.modifiers.new("cut", "BOOLEAN")
    mod.operation = "INTERSECT"
    mod.object = cutter
    try:
        mod.solver = "EXACT"
    except Exception:
        pass
    upd()
    bake_modifiers(sh)
    delete(cutter)
    smooth(sh)
    assign(sh, m)
    return sh


def cutter_box(loc, size, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    o = bpy.context.active_object
    o.scale = size
    o.rotation_euler = Euler(rot)
    return o


def cutter_sphere(loc, r):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=r, location=loc)
    return bpy.context.active_object


def tube(name, pts, radii, m, parent=None, cap=True):
    cu = bpy.data.curves.new(name + "_c", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 1.0
    cu.bevel_resolution = 4
    cu.use_fill_caps = cap
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (p[0], p[1], p[2], 1.0)
        sp.points[i].radius = radii[i]
    sp.use_endpoint_u = True
    sp.order_u = 3
    sp.resolution_u = 10
    ob = link(bpy.data.objects.new(name + "_tmp", cu))
    upd()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    delete(ob)
    o = link(bpy.data.objects.new(name, me))
    smooth(o)
    assign(o, m)
    setparent(o, parent)
    return o


def on_ellipsoid(c, r, az, el, sink=0.0):
    """Point + outward normal on an ellipsoid. az: 0=front(-Y), +90=character's left(+X)."""
    a, e = math.radians(az), math.radians(el)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    p = Vector((c[0] + d.x * r[0], c[1] + d.y * r[1], c[2] + d.z * r[2]))
    n = Vector((d.x / r[0], d.y / r[1], d.z / r[2])).normalized()
    p = p - n * sink
    return p, n


def face_quat(n, roll=0.0):
    """Quaternion that points local -Y along normal n (so flat-in-Y features lie on the surface)."""
    q = (-n).to_track_quat("Y", "Z")
    if roll:
        from mathutils import Quaternion
        q = q @ Quaternion((0, 1, 0), roll)
    return q


def export(fname):
    path = os.path.join(OUT, fname)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_apply=True, export_yup=True)
    print("[build_models] wrote", path, os.path.getsize(path), "bytes")


# ------------------------------------------------------------------ the cute cat rig
def build_cat(p):
    """Chibi cat (big head, tiny body). p = palette/proportion dict. Returns node dict."""
    M = p["mats"]
    root = empty("Root")
    body = empty("Body", (0, 0, 0), root)

    tz = p.get("torso_z", 0.5)
    tr = p.get("torso_r", (0.34, 0.31, 0.38))
    torso = sphere("Torso", (0, 0, tz), tr, M["fur"], body)
    if M.get("belly"):
        sphere("Belly", (0, -0.13, tz - 0.04), (tr[0] * 0.68, tr[1] * 0.62, tr[2] * 0.72), M["belly"], body)
    fr = p.get("foot_r", (0.13, 0.16, 0.1))
    for s in (-1, 1):
        sphere("Foot" + ("L" if s > 0 else "R"), (s * 0.17, -0.05, fr[2] * 0.95), fr, M.get("paw", M["fur"]), body)

    # ---- head
    hz = p.get("head_z", 1.17)
    hr = p.get("head_r", (0.56, 0.5, 0.47))
    neck = tz + tr[2] * 0.8
    head = empty("Head", (0, 0, neck), body)
    skull = sphere("Skull", (0, 0, hz), hr, M["fur"], head, seg=40, rings=20)
    # fluffy cheeks
    for s in (-1, 1):
        c, n = on_ellipsoid((0, 0, hz), hr, s * 62, -30, sink=0.14)
        sphere("Cheek", c, (0.2, 0.17, 0.15), M["fur"], head)
    # muzzle
    mz = M.get("muzzle", M["fur"])
    for s in (-1, 1):
        c, n = on_ellipsoid((0, 0, hz), hr, s * 9, -14, sink=0.045)
        sphere("Muzzle", c, (0.095, 0.07, 0.075), mz, head, rot=face_quat(n))
    c, n = on_ellipsoid((0, 0, hz), hr, 0, -24, sink=0.07)
    sphere("Chin", c, (0.075, 0.06, 0.05), mz, head, rot=face_quat(n))
    c, n = on_ellipsoid((0, 0, hz), hr, 0, -6, sink=-0.01)
    sphere("Nose", c, (0.048, 0.03, 0.034), M["nose"], head, rot=face_quat(n))
    # mouth "w" (two lower half-rings under the nose)
    for s in (-1, 1):
        c, n = on_ellipsoid((0, 0, hz), hr, s * 4.4, -15.5, sink=-0.012)
        half_torus("Mouth", c, 0.032, 0.0085, M["line"], head, face_quat(n))
    # eyes
    eaz = p.get("eye_az", 21)
    eel = p.get("eye_el", 2)
    esc = p.get("eye_scale", (0.088, 0.05, 0.118))
    for s in (-1, 1):
        c, n = on_ellipsoid((0, 0, hz), hr, s * eaz, eel, sink=0.012)
        q = face_quat(n)
        if M.get("iris"):
            sphere("EyeIris", c, esc, M["iris"], head, rot=q)
            c2 = c - n * -0.012
            sphere("EyePupil", c2, (esc[0] * 0.42, esc[1] * 0.9, esc[2] * 0.82), M["eye"], head, rot=q)
        else:
            sphere("Eye", c, esc, M["eye"], head, rot=q)
        ch, nh = on_ellipsoid((0, 0, hz), hr, s * eaz + s * 2.5, eel + 4.5, sink=-0.035)
        sphere("EyeShine", ch, (0.032, 0.012, 0.034), M["shine"], head, rot=face_quat(nh))
        ch, nh = on_ellipsoid((0, 0, hz), hr, s * eaz - s * 2.2, eel - 4.0, sink=-0.03)
        sphere("EyeShine2", ch, (0.015, 0.01, 0.016), M["shine"], head, rot=face_quat(nh))
        # blush
        cb, nb = on_ellipsoid((0, 0, hz), hr, s * 38, -12, sink=-0.005)
        sphere("Blush", cb, (0.07, 0.012, 0.04), M["blush"], head, rot=face_quat(nb))
        # whiskers
        for k, ang in enumerate((-8, 6)):
            cw, nw = on_ellipsoid((0, 0, hz), hr, s * 30, -12 + k * 6, sink=0.0)
            w = cyl("Whisker", cw + Vector((s * 0.12, 0, 0)), 0.0065, 0.26, M["line"], head,
                    rot=Euler((0, math.radians(90 + s * ang), math.radians(s * 12))), verts=6, shade=False)
    # ears
    eh = p.get("ear_h", 0.36)
    ear_tilt = p.get("ear_tilt", 24)
    for s in (-1, 1):
        c, n = on_ellipsoid((0, 0, hz), hr, s * 50, 48, sink=0.08)
        rot = Euler((math.radians(-6), math.radians(s * ear_tilt), 0))
        cone("Ear", c + Vector((0, 0, eh * 0.35)), 0.17, 0.012, eh, M.get("ear_" + ("L" if s > 0 else "R"), M["fur"]), head, rot=rot, verts=28)
        inner = c + Vector((0, -0.055, eh * 0.33))
        cone("EarIn", inner, 0.105, 0.006, eh * 0.72, M["inner_ear"], head, rot=rot, verts=20)

    # ---- arms
    arms = {}
    ar = p.get("arm_r", (0.1, 0.1, 0.19))
    for s in (-1, 1):
        nm = "ArmL" if s > 0 else "ArmR"
        sh = (s * (tr[0] * 0.82), 0.0, tz + tr[2] * 0.48)
        piv = empty(nm, sh, body)
        sphere(nm + "_Up", (sh[0] + s * 0.045, -0.01, sh[2] - ar[2] * 0.85), ar, M["fur"], piv)
        sphere(nm + "_Paw", (sh[0] + s * 0.06, -0.02, sh[2] - ar[2] * 1.75), (ar[0] * 1.08, ar[0] * 1.08, ar[0] * 1.0), M.get("paw", M["fur"]), piv)
        arms[nm] = piv

    # ---- tail
    tail = empty("Tail", (0, tr[1] * 0.9, tz - tr[2] * 0.55), body)
    tb = Vector(tail.location)
    tp = p.get("tail_pts", [(0, 0, 0), (0, 0.22, 0.02), (0.12, 0.42, 0.22), (0.18, 0.46, 0.52), (0.1, 0.38, 0.78)])
    pts = [tb + Vector(q) for q in tp]
    trd = p.get("tail_radius", 0.075)
    tobj = tube("TailMesh", pts, [trd * 0.95, trd, trd, trd * 0.98, trd * 0.85], M.get("tail", M["fur"]), tail)
    sphere("TailTip", pts[-1], (trd * 0.9, trd * 0.9, trd * 0.9), M.get("tail_tip", M.get("tail", M["fur"])), tail)

    return {"root": root, "body": body, "head": head, "skull": skull, "torso": torso, "tail": tail,
            "tailmesh": tobj, "hz": hz, "hr": hr, "tz": tz, "tr": tr, **arms}


def base_mats(fur, belly=None, eye="#20140e", nose="#ff8fa3", inner="#ffb3c4", blush="#ff9eb5", muzzle=None, iris=None):
    M = {
        "fur": mat("fur", fur, rough=0.8),
        "eye": mat("eye", eye, rough=0.2),
        "shine": mat("shine", "#ffffff", emit="#ffffff", strength=1.0),
        "nose": mat("nose", nose),
        "inner_ear": mat("inner_ear", inner),
        "blush": mat("blush", blush),
        "line": mat("line", "#3a2626"),
    }
    if belly:
        M["belly"] = mat("belly", belly, rough=0.8)
    if muzzle:
        M["muzzle"] = mat("muzzle", muzzle, rough=0.8)
    if iris:
        M["iris"] = mat("iris", iris, emit=iris, strength=0.35)
    return M


# ------------------------------------------------------------------ 1. hero tabby knight
def build_hero():
    reset()
    M = base_mats("#f39237", belly="#fff1db", muzzle="#fff4e2")
    M["stripe"] = mat("stripe", "#b9561c", rough=0.8)
    M["paw"] = mat("paw", "#fff1db", rough=0.8)
    M["cape"] = mat("cape", "#d52c3c", rough=0.7)
    M["cape_in"] = mat("cape_in", "#8e1630", rough=0.7)
    M["gold"] = mat("gold", "#ffc93c", rough=0.3, metal=0.6)
    M["grip"] = mat("grip", "#5a3a2a")
    M["blade"] = mat("blade", "#b8fbff", emit="#3fe6ff", strength=1.4)
    R = build_cat({"mats": M})
    hz, hr, tz, tr = R["hz"], R["hr"], R["tz"], R["tr"]
    # forehead "M" + head stripes
    for i, (x, rz) in enumerate(((0.0, 0), (-0.11, 0.35), (0.11, -0.35))):
        patch("Stripe", R["skull"], cutter_box((x, -0.35, hz + 0.33), (0.045, 0.5, 0.22), (math.radians(25), 0, rz)), M["stripe"])
    for i, y in enumerate((0.0, 0.17, 0.34)):
        patch("Stripe", R["skull"], cutter_box((0, y, hz + 0.25), (1.4, 0.065, 0.7), (math.radians(-15 - 12 * i), 0, 0)), M["stripe"])
    for s in (-1, 1):
        patch("Stripe", R["skull"], cutter_box((s * 0.5, 0.05, hz - 0.02), (0.4, 0.05, 0.6), (0, 0, math.radians(s * 20))), M["stripe"])
    for i, z in enumerate((tz + 0.22, tz + 0.04, tz - 0.14)):
        patch("Stripe", R["torso"], cutter_box((0, 0.3, z), (1.0, 0.5, 0.055), (math.radians(-10), 0, 0)), M["stripe"])
    for z in (0.15, 0.4, 0.62):
        patch("TailStripe", R["tailmesh"], cutter_box((0.1, R["tail"].location.y + 0.4, R["tail"].location.z + z), (0.8, 0.8, 0.05), (0.25, 0, 0)), M["stripe"], grow=1.06)

    # cape (half-cone behind shoulders, flared) + collar
    cape_piv = empty("Cape", (0, 0.05, tz + tr[2] * 0.75), R["body"])
    bm = bmesh.new()
    rows, cols = 6, 14
    verts = []
    for r in range(rows + 1):
        t = r / rows
        z = (tz + tr[2] * 0.78) - t * 0.86
        rad = 0.3 + t * 0.27
        ring = []
        for c in range(cols + 1):
            a = math.radians(-118 + 236 * c / cols)
            wave = 0.03 * math.sin(c * 1.4) * t
            ring.append(bm.verts.new((math.sin(a) * (rad + wave), math.cos(a) * (rad + wave) + 0.06 + t * 0.12, z - 0.04 * t * math.cos(c * 1.4))))
        verts.append(ring)
    for r in range(rows):
        for c in range(cols):
            bm.faces.new((verts[r][c], verts[r][c + 1], verts[r + 1][c + 1], verts[r + 1][c]))
    me = bpy.data.meshes.new("CapeMesh")
    bm.to_mesh(me)
    bm.free()
    co = link(bpy.data.objects.new("CapeCloth", me))
    sol = co.modifiers.new("sol", "SOLIDIFY")
    sol.thickness = 0.035
    sol.material_offset = 1
    co.data.materials.append(M["cape"])
    co.data.materials.append(M["cape_in"])
    bake_modifiers(co)
    smooth(co)
    setparent(co, cape_piv)
    torus("Collar", (0, 0, tz + tr[2] * 0.82), 0.25, 0.05, M["gold"], R["body"], scale=(1, 0.92, 1))
    sphere("Clasp", (0, -0.25, tz + tr[2] * 0.8), (0.06, 0.04, 0.06), M["gold"], R["body"])

    # saber in right arm (rest: blade forward, arm swings up)
    arm = R["ArmR"]
    paw = Vector((arm.location.x - 0.06, -0.02, arm.location.z - 0.19 * 1.75))
    cyl("Grip", paw + Vector((0, -0.02, 0)), 0.032, 0.2, M["grip"], arm, rot=Euler((math.radians(90), 0, 0)), verts=12)
    box("Guard", paw + Vector((0, -0.13, 0)), (0.2, 0.04, 0.05), M["gold"], arm, bevel=0.01)
    cyl("Blade", paw + Vector((0, -0.62, 0)), 0.034, 0.92, M["blade"], arm, rot=Euler((math.radians(90), 0, 0)), verts=12)
    cone("BladeTip", paw + Vector((0, -1.12, 0)), 0.034, 0.0, 0.1, M["blade"], arm, rot=Euler((math.radians(90), 0, 0)), verts=12)
    sphere("Pommel", paw + Vector((0, 0.1, 0)), (0.045, 0.045, 0.045), M["gold"], arm)
    upd()
    arm.rotation_euler = Euler((math.radians(-125), math.radians(0), math.radians(-18)))
    R["ArmL"].rotation_euler = Euler((math.radians(-30), 0, math.radians(15)))
    export("hero_tabby.glb")


# ------------------------------------------------------------------ 2. black cat mage
def build_mage():
    reset()
    M = base_mats("#2b2d44", belly="#3a3d5c", muzzle="#4a4e70", eye="#101018", nose="#ff8fb0",
                  inner="#e58aa8", blush="#ff8fb0", iris="#ffd84a")
    M["paw"] = mat("paw", "#3a3d5c", rough=0.8)
    M["hat"] = mat("hat", "#2f6fd8", rough=0.6)
    M["hat_dark"] = mat("hat_dark", "#1f4fa8", rough=0.6)
    M["gold"] = mat("gold", "#ffc93c", rough=0.3, metal=0.6)
    M["scarf"] = mat("scarf", "#3a8ff0", rough=0.75)
    M["wood"] = mat("wood", "#6b4426")
    M["crystal"] = mat("crystal", "#c9f6ff", emit="#59d8ff", strength=1.5)
    R = build_cat({"mats": M, "eye_scale": (0.095, 0.05, 0.122), "ear_tilt": 52})
    hz, hr, tz, tr = R["hz"], R["hr"], R["tz"], R["tr"]
    head = R["head"]
    # wizard hat (brim + bent cone + gold band)
    hat = empty("Hat", (0, 0.02, hz + 0.36), head)
    hat.rotation_euler = Euler((math.radians(-8), math.radians(-6), 0))
    cyl("Brim", (0, 0.02, hz + 0.36), 0.62, 0.045, M["hat"], hat, verts=40)
    cone("HatLow", (0, 0.05, hz + 0.62), 0.36, 0.16, 0.52, M["hat"], hat, verts=32)
    cone("HatTip", (0.0, 0.18, hz + 0.98), 0.165, 0.02, 0.36, M["hat"], hat, rot=Euler((math.radians(38), 0, 0)), verts=24)
    torus("HatBand", (0, 0.04, hz + 0.43), 0.345, 0.045, M["gold"], hat, scale=(1, 1, 0.75))
    ico("HatStar", (0.0, -0.3, hz + 0.47), 0.07, M["gold"], hat, sub=1)
    # scarf
    torus("Scarf", (0, 0, tz + tr[2] * 0.82), 0.27, 0.085, M["scarf"], R["body"], scale=(1, 0.95, 0.9))
    sct = empty("ScarfTail", (0.16, 0.18, tz + tr[2] * 0.8), R["body"])
    tube("ScarfEnd", [(0.16, 0.2, tz + 0.3), (0.32, 0.42, tz + 0.2), (0.48, 0.62, tz + 0.26), (0.6, 0.8, tz + 0.18)],
         [0.075, 0.07, 0.065, 0.06], M["scarf"], sct)
    # wand in right arm
    arm = R["ArmR"]
    paw = Vector((arm.location.x - 0.06, -0.02, arm.location.z - 0.19 * 1.75))
    cyl("Wand", paw + Vector((0, -0.3, 0)), 0.026, 0.72, M["wood"], arm, rot=Euler((math.radians(90), 0, 0)), verts=10)
    ico("WandGem", paw + Vector((0, -0.7, 0)), 0.09, M["crystal"], arm, sub=1, scale=(1, 1, 1.4))
    torus("WandRing", paw + Vector((0, -0.62, 0)), 0.05, 0.016, M["gold"], arm, rot=Euler((math.radians(90), 0, 0)))
    upd()
    arm.rotation_euler = Euler((math.radians(-115), 0, math.radians(-25)))
    R["ArmL"].rotation_euler = Euler((math.radians(-20), 0, math.radians(20)))
    export("ally_black_mage.glb")


# ------------------------------------------------------------------ 3. calico samurai
def build_samurai():
    reset()
    M = base_mats("#fffaf1", eye="#21140c", nose="#ff8fa3", inner="#ffb3c4", blush="#ff9eb5")
    M["orange"] = mat("orange", "#f29233", rough=0.8)
    M["black"] = mat("black", "#2c2a33", rough=0.8)
    M["ear_L"] = M["orange"]
    M["ear_R"] = M["black"]
    M["tail"] = M["fur"]
    M["tail_tip"] = M["black"]
    M["scarf"] = mat("scarf", "#ffcb2e", rough=0.75)
    M["hilt"] = mat("hilt", "#d8262f")
    M["gold"] = mat("gold", "#ffc93c", rough=0.3, metal=0.6)
    M["blade"] = mat("blade", "#ffe3e0", emit="#ff4d5e", strength=0.9)
    R = build_cat({"mats": M})
    hz, hr, tz, tr = R["hz"], R["hr"], R["tz"], R["tr"]
    patch("PatchO", R["skull"], cutter_sphere((0.36, -0.22, hz + 0.3), 0.3), M["orange"])
    patch("PatchB", R["skull"], cutter_sphere((-0.42, -0.05, hz + 0.28), 0.3), M["black"])
    patch("PatchO2", R["skull"], cutter_sphere((0.3, 0.3, hz + 0.1), 0.3), M["orange"])
    patch("PatchB2", R["skull"], cutter_sphere((-0.1, 0.55, hz + 0.1), 0.25), M["black"])
    patch("BodyO", R["torso"], cutter_sphere((0.18, 0.32, tz + 0.12), 0.25), M["orange"])
    patch("BodyB", R["torso"], cutter_sphere((-0.22, 0.28, tz - 0.12), 0.2), M["black"])
    patch("TailO", R["tailmesh"], cutter_sphere((0.12, R["tail"].location.y + 0.4, R["tail"].location.z + 0.3), 0.16), M["orange"], grow=1.06)
    # scarf
    torus("Scarf", (0, 0, tz + tr[2] * 0.82), 0.27, 0.085, M["scarf"], R["body"], scale=(1, 0.95, 0.9))
    sct = empty("ScarfTail", (-0.16, 0.18, tz + tr[2] * 0.8), R["body"])
    tube("ScarfEnd", [(-0.16, 0.2, tz + 0.3), (-0.32, 0.42, tz + 0.22), (-0.5, 0.6, tz + 0.28), (-0.62, 0.78, tz + 0.2)],
         [0.075, 0.07, 0.065, 0.06], M["scarf"], sct)
    # katana in right arm
    arm = R["ArmR"]
    paw = Vector((arm.location.x - 0.06, -0.02, arm.location.z - 0.19 * 1.75))
    cyl("Hilt", paw + Vector((0, 0.0, 0)), 0.03, 0.26, M["hilt"], arm, rot=Euler((math.radians(90), 0, 0)), verts=10)
    cyl("Tsuba", paw + Vector((0, -0.14, 0)), 0.075, 0.025, M["gold"], arm, rot=Euler((math.radians(90), 0, 0)), verts=20)
    bl = box("Katana", paw + Vector((0, -0.6, 0.02)), (0.028, 0.86, 0.075), M["blade"], arm, bevel=0.008)
    cone("KatanaTip", paw + Vector((0, -1.06, 0.02)), 0.045, 0.0, 0.08, M["blade"], arm, rot=Euler((math.radians(90), 0, 0)), verts=4, scale=(0.6, 1, 1))
    upd()
    arm.rotation_euler = Euler((math.radians(-140), 0, math.radians(-30)))
    R["ArmL"].rotation_euler = Euler((math.radians(-60), 0, math.radians(40)))
    export("ally_calico_samurai.glb")


# ------------------------------------------------------------------ 4. dark armored boss cat
def build_boss():
    reset()
    M = base_mats("#2e2545", belly="#3b3058", muzzle="#4a3f6c", eye="#120a12", nose="#b05a9a",
                  inner="#8a4f8f", blush="#7c3f7c", iris="#ffd23a")
    M["armor"] = mat("armor", "#5b3c96", rough=0.35, metal=0.4)
    M["armor_hi"] = mat("armor_hi", "#8562cf", rough=0.3, metal=0.4)
    M["armor_dk"] = mat("armor_dk", "#33205e", rough=0.5)
    M["spike"] = mat("spike", "#b9a3ee", rough=0.3)
    M["fang"] = mat("fang", "#fffaf0")
    M["gem"] = mat("gem", "#ff3d8b", emit="#ff2f86", strength=1.2)
    M["brow"] = mat("brow", "#120d1d")
    R = build_cat({"mats": M, "torso_z": 0.72, "torso_r": (0.62, 0.52, 0.62), "head_z": 1.75,
                   "head_r": (0.6, 0.52, 0.5), "arm_r": (0.19, 0.19, 0.3), "foot_r": (0.22, 0.26, 0.15),
                   "eye_az": 23, "eye_el": 4, "eye_scale": (0.11, 0.05, 0.09), "ear_h": 0.4, "ear_tilt": 20,
                   "tail_radius": 0.1,
                   "tail_pts": [(0, 0, 0), (0, 0.3, 0.0), (-0.25, 0.6, 0.25), (-0.35, 0.62, 0.65), (-0.2, 0.5, 0.95)]})
    hz, hr, tz, tr = R["hz"], R["hr"], R["tz"], R["tr"]
    head, body = R["head"], R["body"]
    # angry brows (thick wedges slanting to the center)
    for s in (-1, 1):
        c, n = on_ellipsoid((0, 0, hz), hr, s * 22, 17, sink=-0.02)
        q = face_quat(n) @ Euler((0, math.radians(-s * 24), 0)).to_quaternion()
        box("Brow", c, (0.22, 0.05, 0.06), M["brow"], head, rot=q, bevel=0.015)
        # fang
        cf, nf = on_ellipsoid((0, 0, hz), hr, s * 7, -24, sink=0.02)
        cone("Fang", cf + Vector((0, -0.02, -0.03)), 0.028, 0.0, 0.08, M["fang"], head, rot=Euler((math.radians(180), 0, 0)), verts=8)
    # spiky circlet
    torus("Circlet", (0, 0.02, hz + 0.33), 0.46, 0.05, M["armor"], head, scale=(1, 0.95, 1), rot=Euler((math.radians(-8), 0, 0)))
    sphere("CircletGem", (0, -0.44, hz + 0.36), (0.07, 0.04, 0.08), M["gem"], head)
    # chest plate & belly armor
    c, n = on_ellipsoid((0, 0, tz), tr, 0, 15, sink=0.25)
    sphere("Chest", (0, -0.12, tz + 0.12), (0.6, 0.45, 0.48), M["armor"], body)
    sphere("ChestHi", (0, -0.36, tz + 0.2), (0.34, 0.2, 0.26), M["armor_hi"], body)
    sphere("ChestGem", (0, -0.55, tz + 0.18), (0.09, 0.05, 0.11), M["gem"], body)
    box("Tabard", (0, -0.44, tz - 0.35), (0.42, 0.06, 0.5), M["armor_dk"], body, rot=Euler((math.radians(8), 0, 0)), bevel=0.03)
    torus("Belt", (0, 0, tz - 0.18), 0.56, 0.07, M["armor_dk"], body, scale=(1, 0.88, 1))
    # chest spikes (small)
    for k, (az, el) in enumerate(((-35, 30), (35, 30), (0, 45))):
        c2, n2 = on_ellipsoid((0, -0.12, tz + 0.12), (0.6, 0.45, 0.48), az, el, sink=0.02)
        cone("ChestSpike", c2 + n2 * 0.06, 0.06, 0.0, 0.16, M["spike"], body, rot=n2.to_track_quat("Z", "Y"), verts=10)
    # shoulder pads with spikes (attached to arm pivots)
    for nm, s in (("ArmL", 1), ("ArmR", -1)):
        piv = R[nm]
        sc = Vector(piv.location) + Vector((s * 0.12, 0, 0.06))
        sphere(nm + "Pad", sc, (0.3, 0.3, 0.22), M["armor"], piv)
        sphere(nm + "PadRim", sc + Vector((0, 0, -0.06)), (0.33, 0.33, 0.1), M["armor_dk"], piv)
        for k in range(3):
            a = math.radians(-50 + 50 * k)
            d = Vector((s * math.cos(a) * 0.55, math.sin(a) * 0.6, 0.75)).normalized()
            cone(nm + "Spike", sc + Vector((d.x * 0.26, d.y * 0.26, d.z * 0.2)), 0.07, 0.0, 0.26, M["spike"], piv,
                 rot=d.to_track_quat("Z", "Y"), verts=10)
        # gauntlet & claws
        paw = Vector((piv.location.x + s * 0.06, -0.02, piv.location.z - 0.3 * 1.75))
        sphere(nm + "Gauntlet", paw + Vector((0, 0, 0.16)), (0.22, 0.22, 0.16), M["armor"], piv)
        for k in (-1, 0, 1):
            cone(nm + "Claw", paw + Vector((k * 0.08, -0.17, -0.06)), 0.03, 0.0, 0.12, M["fang"], piv,
                 rot=Euler((math.radians(70), 0, 0)), verts=8)
    upd()
    R["ArmL"].rotation_euler = Euler((math.radians(-25), 0, math.radians(30)))
    R["ArmR"].rotation_euler = Euler((math.radians(-25), 0, math.radians(-30)))
    export("boss_dark_cat.glb")


# ------------------------------------------------------------------ 5. princess white cat
def build_princess():
    reset()
    M = base_mats("#fbfbff", eye="#173a7a", nose="#ff8fb0", inner="#ffb6cb", blush="#ff9ebd", iris="#3f9cff")
    M["gold"] = mat("gold", "#ffcf3d", rough=0.25, metal=0.7)
    M["ruby"] = mat("ruby", "#ff3366", emit="#ff2a5a", strength=0.6)
    M["sapph"] = mat("sapph", "#3fa0ff", emit="#2f8cff", strength=0.6)
    M["ribbon"] = mat("ribbon", "#ff7fb4", rough=0.6)
    R = build_cat({"mats": M, "eye_scale": (0.098, 0.05, 0.13), "ear_tilt": 22,
                   "tail_pts": [(0, 0, 0), (0.0, 0.2, 0.05), (-0.15, 0.4, 0.25), (-0.22, 0.42, 0.55), (-0.1, 0.33, 0.78)]})
    hz, hr, tz, tr = R["hz"], R["hr"], R["tz"], R["tr"]
    head = R["head"]
    crown = empty("Crown", (0, 0.04, hz + 0.44), head)
    crown.rotation_euler = Euler((math.radians(-10), 0, math.radians(8)))
    cyl("CrownBand", (0, 0.04, hz + 0.47), 0.2, 0.1, M["gold"], crown, verts=32)
    for k in range(5):
        a = math.radians(k * 72)
        x, y = math.sin(a) * 0.2, -math.cos(a) * 0.2 + 0.04
        cone("CrownSpike", (x, y, hz + 0.57), 0.06, 0.0, 0.15, M["gold"], crown, verts=8)
        sphere("CrownBall", (x, y, hz + 0.65), (0.026, 0.026, 0.026), M["gold"], crown)
    sphere("CrownRuby", (0, -0.165, hz + 0.47), (0.045, 0.025, 0.05), M["ruby"], crown)
    for s in (-1, 1):
        sphere("CrownSapph", (s * 0.14, -0.12, hz + 0.47), (0.03, 0.02, 0.035), M["sapph"], crown)
    torus("Collar", (0, 0, tz + tr[2] * 0.82), 0.25, 0.04, M["ribbon"], R["body"], scale=(1, 0.92, 1))
    sphere("Bell", (0, -0.27, tz + tr[2] * 0.7), (0.06, 0.06, 0.06), M["gold"], R["body"])
    # bow on tail
    tl = R["tail"]
    for s in (-1, 1):
        sphere("Bow", Vector(tl.location) + Vector((s * 0.07 - 0.05, 0.22, 0.22)), (0.07, 0.03, 0.05), M["ribbon"], tl)
    upd()
    R["ArmL"].rotation_euler = Euler((math.radians(-20), 0, math.radians(25)))
    R["ArmR"].rotation_euler = Euler((math.radians(-20), 0, math.radians(-25)))
    export("princess_white_cat.glb")


if __name__ == "__main__":
    build_hero()
    build_mage()
    build_samurai()
    build_boss()
    build_princess()
    print("[build_models] DONE")
