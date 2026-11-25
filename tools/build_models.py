"""Builds Spark Academy's 3D hardware library in Blender and exports it as one glTF binary.

Run with Blender's Python module (pip install bpy) or inside Blender:
    python tools/build_models.py out.glb
Units: 1 Blender unit = 10 cm. Fronts face -Y in Blender, which glTF turns into +Z.
Every wiring point is an empty named  T__<asset>__<terminal>  so the cabinet simulator knows where wires land
(three.js strips ':' and '.' from node names, so the separator is a double underscore).
"""
import bpy, math, sys

OUT = sys.argv[-1] if sys.argv[-1].endswith('.glb') else 'models.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------------------------------------------------------------- materials
def mat(name, color, metal=0.0, rough=0.5, emit=None, coat=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    if coat:
        p.inputs['Coat Weight'].default_value = coat
    if emit:
        p.inputs['Emission Color'].default_value = (*emit, 1)
        p.inputs['Emission Strength'].default_value = 1.0
    if alpha < 1:
        p.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    return m

def srgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)

M = {
    'enclosure': mat('enclosure_paint', srgb(0xd9d6cf), 0.15, 0.38, coat=0.5),
    'backplate': mat('backplate_zinc', srgb(0xc9ced4), 0.85, 0.42),
    'gasket': mat('gasket_rubber', srgb(0x1b1d20), 0.0, 0.8),
    'zinc': mat('zinc', srgb(0xc6ccd3), 1.0, 0.32),
    'steel': mat('steel_dark', srgb(0x6d7682), 1.0, 0.45),
    'stainless': mat('stainless', srgb(0xd4d8dd), 1.0, 0.22),
    'copper': mat('copper', srgb(0xc47a45), 1.0, 0.3),
    'brass': mat('brass', srgb(0xc9a545), 1.0, 0.32),
    'plastic_light': mat('plastic_light', srgb(0xe4e6e8), 0.0, 0.45),
    'plastic_grey': mat('plastic_grey', srgb(0x8b9199), 0.0, 0.5),
    'plastic_dark': mat('plastic_dark', srgb(0x2b2f35), 0.0, 0.45),
    'plastic_black': mat('plastic_black', srgb(0x121417), 0.0, 0.4),
    'terminal': mat('terminal_grey', srgb(0xb7bcc2), 0.0, 0.55),
    'pe': mat('terminal_pe', srgb(0x5ab34a), 0.0, 0.5),
    'pe_yellow': mat('terminal_pe_yellow', srgb(0xf0d23a), 0.0, 0.5),
    'duct': mat('duct_grey', srgb(0x9ea4aa), 0.0, 0.6),
    'blue': mat('accent_blue', srgb(0x1f5fb8), 0.1, 0.4, coat=0.6),
    'tank': mat('tank_blue', srgb(0x2a63b8), 0.25, 0.3, coat=0.9),
    'red': mat('accent_red', srgb(0xc62828), 0.0, 0.4),
    'yellow': mat('accent_yellow', srgb(0xf2c230), 0.0, 0.45),
    'green': mat('accent_green', srgb(0x2e9e57), 0.0, 0.45),
    'orange': mat('accent_orange', srgb(0xe0701e), 0.0, 0.45),
    'glass': mat('lens_glass', srgb(0xbfe3ff), 0.0, 0.05, alpha=0.35),
    'screen': mat('screen', srgb(0x0b1a24), 0.0, 0.2, emit=srgb(0x0f3a4a)),
    'label': mat('label_white', srgb(0xf4f4f2), 0.0, 0.6),
    'cable': mat('cable_black', srgb(0x16181b), 0.0, 0.55),
    'motor_lead': mat('lead_yellow', srgb(0xe8c43a), 0.0, 0.5),
}

# ---------------------------------------------------------------- helpers
def _finish(o, m, bevel, parent, smooth=False):
    if m:
        o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width = bevel
        b.segments = 2
        b.limit_method = 'ANGLE'
        b.harden_normals = True
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    if parent:
        o.parent = parent
    return o

def box(name, size, loc, m, bevel=0.0, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    return _finish(o, m, bevel, parent)

def cyl(name, r, depth, loc, m, rot=(0, 0, 0), verts=24, bevel=0.0, parent=None, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=verts, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=depth, vertices=verts, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    return _finish(o, m, bevel, parent, smooth=True)

def sphere(name, r, loc, m, parent=None, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=28, ring_count=16)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    return _finish(o, m, 0, parent, smooth=True)

def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    scene.collection.objects.link(o)
    o.location = loc
    if parent:
        o.parent = parent
    return o

def asset(name, x):
    """A root empty for one asset; assets are laid out in a row so the file opens tidy in Blender."""
    return empty('asset_' + name, (x, 0, 0))

def screw(name, loc, parent, r=0.032):
    s = cyl(name, r, 0.03, loc, M['zinc'], rot=(math.pi / 2, 0, 0), verts=16, parent=parent)
    box(name + '_slot', (r * 1.6, 0.012, 0.008), (loc[0], loc[1] - 0.016, loc[2]), M['steel'], parent=parent)
    return s

def terminal(asset_name, tname, loc, parent, with_screw=True):
    if with_screw:
        screw('scr_' + asset_name + '_' + tname, loc, parent)
    return empty('T__' + asset_name + '__' + tname, (loc[0], loc[1] - 0.02, loc[2]), parent)

# Positions below are relative to each asset root. Front face is at y = -depth/2.

# ---------------------------------------------------------------- enclosure (12 x 3 x 16, door hinged left)
A = asset('enclosure', 0)
W, D, H, t = 12.0, 3.0, 16.0, 0.12
box('enc_back', (W, t, H), (0, D / 2, 0), M['enclosure'], 0.03, A)
box('enc_left', (t, D, H), (-W / 2, 0, 0), M['enclosure'], 0.03, A)
box('enc_right', (t, D, H), (W / 2, 0, 0), M['enclosure'], 0.03, A)
box('enc_top', (W + 0.2, D + 0.3, t), (0, -0.1, H / 2), M['enclosure'], 0.04, A)
box('enc_bottom', (W, D, t), (0, 0, -H / 2), M['enclosure'], 0.03, A)
box('enc_drip', (W + 0.5, D + 0.6, 0.08), (0, -0.2, H / 2 + 0.12), M['enclosure'], 0.03, A)
for z in (-H / 2 + 0.8, H / 2 - 0.8):
    for x in (-W / 2 - 0.25, W / 2 + 0.25):
        box('enc_foot', (0.5, 0.25, 0.8), (x, D / 2, z), M['steel'], 0.02, A)
box('enc_backplate', (W - 1.2, 0.08, H - 1.2), (0, D / 2 - 0.25, 0), M['backplate'], 0.02, A)
for x in (-W / 2 + 0.9, W / 2 - 0.9):
    for z in (-H / 2 + 0.9, H / 2 - 0.9):
        cyl('enc_stud', 0.07, 0.1, (x, D / 2 - 0.32, z), M['zinc'], rot=(math.pi / 2, 0, 0), parent=A)
for nm, size, loc in (('enc_lip_t', (W - 0.1, 0.06, 0.12), (0, -D / 2 + 0.05, H / 2 - 0.1)),
                      ('enc_lip_b', (W - 0.1, 0.06, 0.12), (0, -D / 2 + 0.05, -H / 2 + 0.1)),
                      ('enc_lip_l', (0.12, 0.06, H - 0.1), (-W / 2 + 0.1, -D / 2 + 0.05, 0)),
                      ('enc_lip_r', (0.12, 0.06, H - 0.1), (W / 2 - 0.1, -D / 2 + 0.05, 0))):
    box(nm, size, loc, M['gasket'], 0, A)
door = empty('enc_door', (-W / 2, -D / 2 - 0.06, 0), A)   # hinge axis is this empty's local Z
box('door_panel', (W, 0.1, H), (W / 2, -0.05, 0), M['enclosure'], 0.05, door)
for nm, size, loc in (('door_gasket_t', (W - 0.6, 0.05, 0.1), (W / 2, 0.03, H / 2 - 0.3)),
                      ('door_gasket_b', (W - 0.6, 0.05, 0.1), (W / 2, 0.03, -H / 2 + 0.3)),
                      ('door_gasket_l', (0.1, 0.05, H - 0.6), (0.3, 0.03, 0)),
                      ('door_gasket_r', (0.1, 0.05, H - 0.6), (W - 0.3, 0.03, 0))):
    box(nm, size, loc, M['gasket'], 0, door)
box('door_stiff', (W - 2.4, 0.18, 0.3), (W / 2, 0.12, 3), M['enclosure'], 0.02, door)
box('door_stiff2', (W - 2.4, 0.18, 0.3), (W / 2, 0.12, -3), M['enclosure'], 0.02, door)
for z in (H / 2 - 1.5, 0, -H / 2 + 1.5):
    cyl('door_hinge', 0.14, 1.0, (0, -0.02, z), M['steel'], parent=door)
box('door_nameplate', (2.6, 0.03, 1.0), (W / 2, -0.12, H / 2 - 1.6), M['label'], 0.01, door)
box('door_warning', (1.6, 0.03, 1.4), (W / 2, -0.12, H / 2 - 3.2), M['yellow'], 0.01, door)
handle = empty('enc_handle', (W - 1.4, -0.12, 0.5), door)   # rotary disconnect handle; turns about local Y
cyl('handle_base', 0.6, 0.12, (0, -0.06, 0), M['plastic_black'], rot=(math.pi / 2, 0, 0), verts=32, bevel=0.02, parent=handle)
box('handle_grip', (0.28, 0.42, 1.5), (0, -0.3, 0), M['red'], 0.08, handle)
box('handle_plate', (1.6, 0.04, 1.6), (0, 0.02, 0), M['yellow'], 0.03, handle)
for x in (2.6, 4.2, 5.8):
    lamp = empty('door_pilot_%d' % int(x), (x, -0.14, -5.5), door)
    cyl('pilot_bezel', 0.28, 0.12, (0, 0, 0), M['zinc'], rot=(math.pi / 2, 0, 0), verts=24, parent=lamp)
    cyl('pilot_lens', 0.22, 0.12, (0, -0.07, 0), M['plastic_light'], rot=(math.pi / 2, 0, 0), verts=24, parent=lamp)
hoa = empty('door_hoa', (7.6, -0.14, -5.5), door)
cyl('hoa_bezel', 0.3, 0.12, (0, 0, 0), M['zinc'], rot=(math.pi / 2, 0, 0), verts=24, parent=hoa)
knob = empty('hoa_knob', (0, -0.1, 0), hoa)
box('hoa_lever', (0.14, 0.2, 0.5), (0, -0.05, 0.05), M['plastic_black'], 0.04, knob)
box('door_latch', (0.25, 0.2, 1.2), (W - 0.35, -0.12, -3), M['steel'], 0.04, door)

# ---------------------------------------------------------------- DIN rail, duct (1 unit long; scale X in the app)
A = asset('din_rail', 16)
box('rail_web', (1, 0.03, 0.15), (0, 0, 0), M['zinc'], 0, A)
box('rail_flange_t', (1, 0.075, 0.03), (0, -0.04, 0.165), M['zinc'], 0, A)
box('rail_flange_b', (1, 0.075, 0.03), (0, -0.04, -0.165), M['zinc'], 0, A)
box('rail_lip_t', (1, 0.03, 0.06), (0, -0.075, 0.15), M['zinc'], 0, A)
box('rail_lip_b', (1, 0.03, 0.06), (0, -0.075, -0.15), M['zinc'], 0, A)

A = asset('duct', 18)  # horizontal wire duct 1 unit long, 0.6 high, 0.6 deep, with fingers
box('duct_base', (1, 0.04, 0.6), (0, 0.28, 0), M['duct'], 0, A)
for z in (0.3, -0.3):
    for i in range(8):
        box('duct_finger', (0.07, 0.56, 0.035), (-0.5 + 0.0625 + i * 0.125, 0, z), M['duct'], 0.005, A)
box('duct_cover', (1, 0.035, 0.66), (0, -0.3, 0), M['duct'], 0.01, A)

# ---------------------------------------------------------------- 3-pole breaker (1.6 wide, 2.2 tall, 1.6 deep)
A = asset('breaker3p', 20)
box('cb_body', (1.6, 1.4, 2.2), (0, 0, 0), M['plastic_light'], 0.06, A)
box('cb_front', (1.5, 0.3, 1.0), (0, -0.8, 0), M['plastic_light'], 0.05, A)
box('cb_label', (1.0, 0.02, 0.25), (0, -0.96, 0.32), M['label'], 0, A)
tog = empty('cb_toggle', (0, -0.95, 0), A)    # rotate about X: +0.35 rad = ON (up)
box('toggle_bar', (1.4, 0.3, 0.22), (0, -0.12, 0), M['plastic_black'], 0.05, tog)
for i, (top, bot) in enumerate((('L1', 'T1'), ('L2', 'T2'), ('L3', 'T3'))):
    x = -0.52 + i * 0.52
    terminal('breaker3p', top, (x, -0.55, 0.95), A)
    terminal('breaker3p', bot, (x, -0.55, -0.95), A)

A = asset('fuse1p', 22)  # 1-pole DIN fuse holder, 0.5 wide
box('fh_body', (0.5, 1.4, 2.2), (0, 0, 0), M['plastic_grey'], 0.04, A)
carrier = empty('fh_carrier', (0, -0.75, 0), A)
box('fh_carrier_body', (0.44, 0.3, 1.0), (0, 0, 0), M['plastic_dark'], 0.04, carrier)
box('fh_window', (0.2, 0.05, 0.4), (0, -0.16, 0.1), M['glass'], 0, carrier)
terminal('fuse1p', '1', (0, -0.55, 0.95), A)
terminal('fuse1p', '2', (0, -0.55, -0.95), A)

# ---------------------------------------------------------------- contactor (1.0 wide, 1.6 tall, 1.3 deep)
A = asset('contactor', 24)
box('k_body', (1.0, 1.1, 1.6), (0, 0.1, 0), M['plastic_light'], 0.05, A)
box('k_front', (0.86, 0.35, 0.8), (0, -0.55, 0), M['plastic_grey'], 0.05, A)
box('k_window', (0.42, 0.03, 0.22), (0, -0.74, 0.12), M['plastic_dark'], 0, A)
arm = empty('k_armature', (0, -0.76, 0.12), A)   # slides in local Z (down when energized)
box('k_flag', (0.24, 0.04, 0.12), (0, 0, 0), M['yellow'], 0.01, arm)
box('k_label', (0.6, 0.02, 0.16), (0, -0.74, -0.22), M['label'], 0, A)
for i, (top, bot) in enumerate((('L1', 'T1'), ('L2', 'T2'), ('L3', 'T3'))):
    x = -0.32 + i * 0.32
    terminal('contactor', top, (x, -0.47, 0.7), A)
    terminal('contactor', bot, (x, -0.47, -0.7), A)
terminal('contactor', 'A1', (-0.44, -0.62, 0.52), A)
terminal('contactor', 'A2', (0.44, -0.62, 0.52), A)
terminal('contactor', '13', (-0.44, -0.62, -0.52), A)
terminal('contactor', '14', (0.44, -0.62, -0.52), A)

# ---------------------------------------------------------------- overload relay (mounts under contactor)
A = asset('overload', 26)
box('ol_body', (1.0, 1.0, 0.9), (0, 0.05, 0), M['plastic_grey'], 0.04, A)
box('ol_front', (0.9, 0.2, 0.6), (0, -0.52, -0.05), M['plastic_light'], 0.03, A)
dial = empty('ol_dial', (-0.15, -0.64, 0.0), A)
cyl('ol_dial_knob', 0.16, 0.06, (0, 0, 0), M['blue'], rot=(math.pi / 2, 0, 0), parent=dial)
box('ol_dial_mark', (0.03, 0.02, 0.14), (0, -0.04, 0.06), M['label'], 0, dial)
rst = empty('ol_reset', (0.25, -0.62, 0.05), A)
cyl('ol_reset_btn', 0.09, 0.08, (0, 0, 0), M['blue'], rot=(math.pi / 2, 0, 0), parent=rst)
trip = empty('ol_tripflag', (0.25, -0.62, -0.22), A)
box('ol_trip_flag', (0.14, 0.04, 0.06), (0, 0, 0), M['orange'], 0.01, trip)
for i, t in enumerate(('T1', 'T2', 'T3')):
    terminal('overload', t, (-0.32 + i * 0.32, -0.42, -0.4), A)
for t, x in (('95', -0.44), ('96', -0.2), ('97', 0.2), ('98', 0.44)):
    terminal('overload', t, (x, -0.55, 0.36), A)

# ---------------------------------------------------------------- terminal blocks
A = asset('tblock', 28)   # 0.06 wide feed-through block
box('tb_body', (0.06, 0.6, 0.9), (0, 0, 0), M['terminal'], 0.005, A)
box('tb_marker', (0.05, 0.02, 0.12), (0, -0.31, 0), M['label'], 0, A)
terminal('tblock', 'top', (0, -0.22, 0.3), A, with_screw=False)
terminal('tblock', 'bot', (0, -0.22, -0.3), A, with_screw=False)
for z in (0.3, -0.3):
    cyl('tb_screw', 0.022, 0.03, (0, -0.31, z), M['zinc'], rot=(math.pi / 2, 0, 0), verts=12, parent=A)
A = asset('tblock_pe', 29)
box('tbpe_body', (0.06, 0.6, 0.9), (0, 0, 0), M['pe'], 0.005, A)
box('tbpe_stripe', (0.062, 0.6, 0.18), (0, 0, 0), M['pe_yellow'], 0, A)
terminal('tblock_pe', 'top', (0, -0.22, 0.3), A, with_screw=False)
terminal('tblock_pe', 'bot', (0, -0.22, -0.3), A, with_screw=False)
for z in (0.3, -0.3):
    cyl('tbpe_screw', 0.022, 0.03, (0, -0.31, z), M['zinc'], rot=(math.pi / 2, 0, 0), verts=12, parent=A)

# ---------------------------------------------------------------- control transformer
A = asset('transformer', 30)
box('xf_base', (1.6, 1.2, 0.12), (0, 0, -0.75), M['steel'], 0.02, A)
box('xf_core', (1.4, 0.9, 1.2), (0, 0, 0), M['steel'], 0.02, A)
for x in (-0.38, 0.38):
    cyl('xf_coil', 0.34, 0.95, (x, -0.05, 0), M['copper'], rot=(0, 0, 0), verts=28, parent=A)
box('xf_tb', (1.4, 0.3, 0.25), (0, -0.55, 0.7), M['plastic_black'], 0.02, A)
for t, x in (('H1', -0.55), ('H2', -0.2), ('X1', 0.2), ('X2', 0.55)):
    terminal('transformer', t, (x, -0.72, 0.7), A)

# ---------------------------------------------------------------- 24 V power supply, PLC, phase monitor, pump relay
A = asset('psu24', 32)
box('psu_body', (1.0, 1.2, 1.6), (0, 0, 0), M['plastic_light'], 0.04, A)
for i in range(6):
    box('psu_vent', (0.7, 0.02, 0.04), (0, -0.61, 0.45 - i * 0.09), M['plastic_dark'], 0, A)
led = empty('psu_led', (0.3, -0.62, -0.1), A)
cyl('psu_led_lens', 0.045, 0.03, (0, 0, 0), M['green'], rot=(math.pi / 2, 0, 0), verts=12, parent=led)
for t, x in (('L', -0.35), ('N', -0.12)):
    terminal('psu24', t, (x, -0.5, -0.62), A)
for t, x in (('+', 0.12), ('-', 0.35)):
    terminal('psu24', t, (x, -0.5, 0.62), A)

A = asset('plc', 34)
box('plc_body', (2.4, 1.2, 1.6), (0, 0, 0), M['plastic_dark'], 0.05, A)
box('plc_face', (2.2, 0.06, 0.9), (0, -0.62, 0.05), M['plastic_black'], 0.02, A)
box('plc_brand', (0.9, 0.02, 0.18), (-0.55, -0.66, 0.38), M['blue'], 0, A)
for i in range(8):
    led = empty('plc_in_led_%d' % i, (-0.9 + i * 0.12, -0.66, 0.08), A)
    cyl('plc_led', 0.03, 0.02, (0, 0, 0), M['plastic_grey'], rot=(math.pi / 2, 0, 0), verts=10, parent=led)
    led = empty('plc_out_led_%d' % i, (0.2 + i * 0.12, -0.66, 0.08), A)
    cyl('plc_led', 0.03, 0.02, (0, 0, 0), M['plastic_grey'], rot=(math.pi / 2, 0, 0), verts=10, parent=led)
for i, t in enumerate(('X0', 'X1', 'X2', 'X3', 'XC')):
    terminal('plc', t, (-1.05 + i * 0.2, -0.55, 0.65), A)
for i, t in enumerate(('Y0', 'Y1', 'Y2', 'YC')):
    terminal('plc', t, (0.25 + i * 0.2, -0.55, -0.65), A)
for t, x in (('24V', 0.85), ('0V', 1.05)):
    terminal('plc', t, (x, -0.55, 0.65), A)

A = asset('phase_monitor', 36)
box('pm_body', (0.45, 1.2, 1.6), (0, 0, 0), M['plastic_light'], 0.03, A)
box('pm_face', (0.4, 0.05, 0.7), (0, -0.61, 0), M['plastic_grey'], 0.01, A)
for name, z, c in (('pm_led_ok', 0.2, 'green'), ('pm_led_fault', 0.0, 'red')):
    led = empty(name, (0, -0.64, z), A)
    cyl(name + '_lens', 0.04, 0.02, (0, 0, 0), M[c], rot=(math.pi / 2, 0, 0), verts=10, parent=led)
for t, x in (('L1', -0.14), ('L2', 0.0), ('L3', 0.14)):
    terminal('phase_monitor', t, (x, -0.5, 0.65), A)
for t, x in (('11', -0.14), ('12', 0.0), ('14', 0.14)):
    terminal('phase_monitor', t, (x, -0.5, -0.65), A)

A = asset('pump_relay', 38)  # current-sensing dry-run / underload relay with a CT window
box('pr_body', (0.9, 1.2, 1.6), (0, 0, 0), M['plastic_light'], 0.03, A)
box('pr_face', (0.8, 0.05, 0.7), (0, -0.61, 0.1), M['plastic_dark'], 0.01, A)
cyl('pr_ct', 0.2, 0.3, (0, 0.1, -0.5), M['plastic_dark'], rot=(math.pi / 2, 0, 0), parent=A)
for name, x, c in (('pr_led_run', -0.2, 'green'), ('pr_led_dry', 0.0, 'yellow'), ('pr_led_ol', 0.2, 'red')):
    led = empty(name, (x, -0.64, 0.28), A)
    cyl(name + '_lens', 0.04, 0.02, (0, 0, 0), M[c], rot=(math.pi / 2, 0, 0), verts=10, parent=led)
for t, x in (('A1', -0.3), ('A2', -0.1), ('11', 0.1), ('12', 0.3)):
    terminal('pump_relay', t, (x, -0.5, 0.65), A)

# ---------------------------------------------------------------- VFD
A = asset('vfd', 40)
box('vfd_body', (2.4, 1.8, 3.6), (0, 0, 0), M['plastic_dark'], 0.08, A)
box('vfd_heatsink', (2.2, 0.3, 3.4), (0, 1.0, 0), M['steel'], 0.02, A)
for i in range(9):
    box('vfd_fin', (0.06, 0.4, 3.3), (-1.0 + i * 0.25, 1.25, 0), M['steel'], 0, A)
box('vfd_keypad', (1.2, 0.08, 1.0), (0, -0.92, 0.9), M['plastic_black'], 0.03, A)
scr = box('vfd_screen', (0.9, 0.02, 0.4), (0, -0.97, 1.1), M['screen'], 0, A)
box('vfd_accent', (2.4, 0.02, 0.12), (0, -0.91, 1.62), M['blue'], 0, A)
for i in range(5):
    box('vfd_vent', (1.6, 0.02, 0.05), (0, -0.91, -0.8 - i * 0.14), M['plastic_black'], 0, A)
for t, x in (('L1', -0.7), ('L2', -0.45), ('L3', -0.2), ('T1', 0.2), ('T2', 0.45), ('T3', 0.7)):
    terminal('vfd', t, (x, -0.8, -1.6), A)

# ---------------------------------------------------------------- submersible motor + pump (vertical, Z up)
A = asset('sub_motor', 44)     # 4-inch class motor: radius 0.5, length 6
cyl('sm_body', 0.5, 5.4, (0, 0, -2.7), M['stainless'], verts=40, bevel=0.03, parent=A)
cyl('sm_base', 0.48, 0.3, (0, 0, -5.55), M['stainless'], verts=40, bevel=0.06, parent=A)
cyl('sm_top', 0.46, 0.25, (0, 0, 0.12), M['stainless'], verts=40, parent=A)
cyl('sm_shaft', 0.1, 0.5, (0, 0, 0.45), M['steel'], verts=16, parent=A)
box('sm_lead_guard', (0.22, 0.12, 5.0), (0, -0.52, -2.6), M['stainless'], 0.02, A)
box('sm_nameplate', (0.5, 0.02, 0.9), (0.33, -0.36, -1.5), M['label'], 0, A).rotation_euler = (0, 0, math.radians(35))
for i in range(3):
    cyl('sm_lead', 0.04, 6.0, (-0.08 + i * 0.08, -0.62, -2.0), M['motor_lead'], verts=8, parent=A)
A = asset('sub_pump', 46)      # pump end with intake screen, stages and discharge
cyl('sp_intake', 0.5, 0.8, (0, 0, 0.4), M['stainless'], verts=40, parent=A)
for i in range(18):
    box('sp_slot', (0.1, 0.06, 0.55), (math.cos(i / 18 * 2 * math.pi) * 0.49, math.sin(i / 18 * 2 * math.pi) * 0.49, 0.4),
        M['plastic_black'], 0, A).rotation_euler = (0, 0, i / 18 * 2 * math.pi)
for i in range(7):
    cyl('sp_stage', 0.48, 0.42, (0, 0, 1.05 + i * 0.44), M['stainless'], verts=40, bevel=0.03, parent=A)
    cyl('sp_ring', 0.5, 0.05, (0, 0, 1.27 + i * 0.44), M['steel'], verts=40, parent=A)
cyl('sp_discharge', 0.4, 0.5, (0, 0, 4.4), M['stainless'], verts=32, r2=0.28, parent=A)
cyl('sp_check', 0.3, 0.45, (0, 0, 4.85), M['brass'], verts=24, parent=A)

A = asset('pressure_tank', 48)   # captive-air tank, radius 1.2, height 4.6
cyl('pt_shell', 1.2, 3.6, (0, 0, 2.3), M['tank'], verts=48, parent=A)
sphere('pt_dome', 1.2, (0, 0, 4.1), M['tank'], A, scale=(1, 1, 0.42))
sphere('pt_bottom', 1.2, (0, 0, 0.5), M['tank'], A, scale=(1, 1, 0.35))
cyl('pt_stand', 1.0, 0.45, (0, 0, 0.18), M['plastic_black'], verts=40, parent=A)
cyl('pt_valve', 0.05, 0.25, (0, 0, 4.65), M['brass'], verts=12, parent=A)
box('pt_label', (1.0, 0.03, 0.8), (0, -1.2, 2.8), M['label'], 0, A)
cyl('pt_inlet', 0.14, 0.6, (0, -1.0, 0.25), M['brass'], rot=(math.pi / 2, 0, 0), verts=16, parent=A)

A = asset('pressure_switch', 50)
box('ps_body', (0.9, 0.7, 1.0), (0, 0, 0), M['plastic_grey'], 0.06, A)
box('ps_cover', (0.95, 0.15, 1.05), (0, -0.4, 0), M['plastic_dark'], 0.06, A)
cyl('ps_port', 0.1, 0.4, (0, 0, -0.65), M['brass'], verts=16, parent=A)
gauge = empty('ps_gauge', (0.0, -0.1, 0.95), A)
cyl('ps_gauge_body', 0.35, 0.2, (0, 0, 0), M['zinc'], rot=(math.pi / 2, 0, 0), verts=32, parent=gauge)
cyl('ps_gauge_face', 0.3, 0.02, (0, -0.11, 0), M['label'], rot=(math.pi / 2, 0, 0), verts=32, parent=gauge)
needle = empty('ps_needle', (0, -0.13, 0), gauge)
box('ps_needle_bar', (0.03, 0.01, 0.24), (0, 0, 0.1), M['red'], 0, needle)

A = asset('surge_arrestor', 52)
cyl('sa_body', 0.3, 0.8, (0, 0, 0), M['plastic_grey'], verts=24, parent=A)
cyl('sa_nipple', 0.12, 0.3, (0, 0, -0.55), M['zinc'], verts=16, parent=A)
for i in range(4):
    cyl('sa_lead', 0.025, 1.0, (-0.12 + i * 0.08, 0, 0.8), [M['cable'], M['cable'], M['cable'], M['pe']][i], verts=8, parent=A)

A = asset('well_cap', 54)
cyl('wc_cap', 0.95, 0.4, (0, 0, 0.2), M['steel'], verts=40, bevel=0.04, parent=A)
cyl('wc_vent', 0.18, 0.3, (0.5, 0, 0.55), M['steel'], verts=16, parent=A)
box('wc_conduit', (0.2, 0.2, 0.6), (-0.5, 0, 0.55), M['steel'], 0.02, A)

# ---------------------------------------------------------------- export
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format='GLB',
    export_apply=True,
    export_yup=True,
    export_extras=False,
    export_materials='EXPORT',
)
n_mesh = sum(1 for o in scene.objects if o.type == 'MESH')
n_term = sum(1 for o in scene.objects if o.name.startswith('T__'))
print('EXPORTED', OUT, 'meshes', n_mesh, 'terminals', n_term)
