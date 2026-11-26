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


# ================================================================ well station panel parts (user's cabinet)
# Units here match the station scene: 1 unit is about 2 inches. Front faces are at -Y.
M['varnish'] = mat('coil_varnish', srgb(0x7a4a24), 0.2, 0.45, coat=0.6)
M['rust'] = mat('steel_rust', srgb(0x6b4a33), 0.6, 0.75)
M['cream'] = mat('plastic_cream', srgb(0xe9e5dc), 0.0, 0.42)
M['lcd'] = mat('lcd_glass', srgb(0xb9c6ad), 0.0, 0.25)
M['pcb'] = mat('pcb_green', srgb(0x1f7a3a), 0.0, 0.45, coat=0.4)
M['sky'] = mat('timer_face', srgb(0x5fb3d6), 0.0, 0.4)
M['aluminium'] = mat('aluminium', srgb(0xb8bcc0), 1.0, 0.38)
M['cabinet_grey'] = mat('cabinet_grey', srgb(0x8f9497), 0.3, 0.5, coat=0.3)

def lug(name, loc, parent, w=0.55, h=0.9, d=0.6, m=None):
    box(name, (w, d, h), loc, m or M['aluminium'], 0.04, parent)
    cyl(name + '_bolt', 0.12, 0.08, (loc[0], loc[1] - d / 2 - 0.02, loc[2] + h * 0.18), M['steel'],
        rot=(math.pi / 2, 0, 0), verts=6, parent=parent)
    cyl(name + '_bolt2', 0.12, 0.08, (loc[0], loc[1] - d / 2 - 0.02, loc[2] - h * 0.22), M['steel'],
        rot=(math.pi / 2, 0, 0), verts=6, parent=parent)

def poles(an, A, xs, ztop, zbot, y, names_top=('L1', 'L2', 'L3'), names_bot=('T1', 'T2', 'T3'), screws=True):
    for i, x in enumerate(xs):
        terminal(an, names_top[i], (x, y, ztop), A, screws)
        terminal(an, names_bot[i], (x, y, zbot), A, screws)

# ---------------------------------------------------------------- large molded-case breaker with rotary handle
A = asset('mccb_large', 60)
box('mc_body', (3.2, 2.2, 7.6), (0, 0, 0), M['plastic_dark'], 0.08, A)
box('mc_front', (2.7, 0.3, 4.0), (0, -1.2, 0.9), M['plastic_dark'], 0.06, A)
box('mc_stripe', (2.4, 0.04, 0.45), (0, -1.37, 2.35), M['red'], 0, A)
box('mc_rating', (0.9, 0.04, 0.35), (-0.6, -1.37, 2.9), M['label'], 0, A)
h = empty('mccb_handle', (0, -1.38, 0.9), A)
cyl('mc_dial', 0.85, 0.12, (0, 0, 0), M['plastic_grey'], rot=(math.pi / 2, 0, 0), verts=40, bevel=0.02, parent=h)
box('mc_grip', (0.28, 0.25, 1.4), (0, -0.12, 0), M['plastic_black'], 0.05, h)
box('mc_arrow', (0.12, 0.05, 0.3), (0, -0.25, 0.5), M['label'], 0, h)
box('mc_trip', (2.6, 0.18, 1.4), (0, -1.15, -1.9), M['plastic_grey'], 0.04, A)
for i in range(3):
    cyl('mc_trip_dial', 0.16, 0.06, (-0.8 + i * 0.8, -1.26, -2.0), M['label'], rot=(math.pi / 2, 0, 0), verts=16, parent=A)
box('mc_led', (0.18, 0.04, 0.12), (1.0, -1.25, -1.45), M['green'], 0, A)
for i, x in enumerate((-1.0, 0, 1.0)):
    box('mc_ext_t%d' % i, (0.45, 0.25, 1.0), (x, -0.4, 4.2), M['aluminium'], 0.03, A)
    box('mc_ext_b%d' % i, (0.45, 0.25, 1.0), (x, -0.4, -4.2), M['aluminium'], 0.03, A)
poles('mccb_large', A, (-1.0, 0, 1.0), 4.5, -4.5, -0.55)

# ---------------------------------------------------------------- 400 A breaker with a flange operating mechanism
A = asset('breaker_op', 64)
box('bo_plate', (4.2, 0.12, 7.4), (0, 0.95, 0), M['zinc'], 0.02, A)
box('bo_body', (3.0, 2.0, 5.6), (0, 0, 0), M['plastic_black'], 0.07, A)
box('bo_mech', (2.9, 1.0, 3.2), (0, -1.3, 0.6), M['zinc'], 0.05, A)
box('bo_window', (1.0, 0.05, 0.7), (-0.3, -1.82, 1.4), M['plastic_dark'], 0, A)
box('bo_offlabel', (0.7, 0.04, 0.3), (-0.3, -1.82, -0.6), M['label'], 0, A)
box('bo_rating', (0.6, 0.04, 0.25), (0.5, -1.82, 1.9), M['label'], 0, A)
box('bo_tag', (0.9, 0.04, 0.45), (0.3, -1.05, -2.2), M['yellow'], 0, A)
lv = empty('op_lever', (0.9, -1.85, 0.9), A)
box('op_arm', (2.6, 0.18, 0.32), (1.3, 0, 0), M['zinc'], 0.03, lv)
box('op_flange', (0.3, 0.6, 1.0), (2.6, -0.2, 0), M['zinc'], 0.03, lv)
box('op_rod', (2.2, 0.12, 0.12), (3.6, -0.2, 0.2), M['stainless'], 0.02, lv)
poles('breaker_op', A, (-0.95, 0, 0.95), 3.05, -3.05, -0.4)
for i, x in enumerate((-0.95, 0, 0.95)):
    lug('bo_lug_t%d' % i, (x, -0.1, 3.3), A, 0.6, 0.6, 0.7)
    lug('bo_lug_b%d' % i, (x, -0.1, -3.3), A, 0.6, 0.6, 0.7)

# ---------------------------------------------------------------- 300 A contactor
A = asset('contactor_large', 68)
box('kl_body', (3.0, 2.6, 4.2), (0, 0, 0), M['cream'], 0.1, A)
for i, x in enumerate((-1.0, 0, 1.0)):
    box('kl_rib%d' % i, (0.9, 0.2, 3.9), (x, -1.35, 0.05), M['cream'], 0.06, A)
box('kl_window', (0.62, 0.06, 0.48), (0.05, -1.48, 0.45), M['orange'], 0.02, A)
fl = empty('kl_flag', (0.05, -1.52, 0.45), A)
box('kl_flag_bar', (0.5, 0.04, 0.14), (0, 0, 0.12), M['plastic_dark'], 0, fl)
box('kl_name', (0.7, 0.04, 0.32), (0.05, -1.48, -1.25), M['label'], 0, A)
box('kl_logo', (0.5, 0.04, 0.14), (-0.95, -1.48, 1.55), M['plastic_grey'], 0, A)
box('kl_aux', (0.5, 1.6, 1.6), (-1.75, 0.3, -0.3), M['cream'], 0.05, A)
box('kl_coilbox', (0.9, 0.6, 0.5), (0.9, -1.0, -1.9), M['plastic_grey'], 0.03, A)
terminal('contactor_large', 'A1', (0.6, -1.32, -1.9), A)
terminal('contactor_large', 'A2', (1.2, -1.32, -1.9), A)
terminal('contactor_large', 'NO', (-1.75, -0.52, 0.1), A)
terminal('contactor_large', 'NC', (-1.75, -0.52, -0.6), A)
for i, x in enumerate((-1.0, 0, 1.0)):
    box('kl_shroud_t%d' % i, (0.8, 1.4, 0.4), (x, -0.2, 2.25), M['cream'], 0.04, A)
    box('kl_shroud_b%d' % i, (0.8, 1.4, 0.4), (x, -0.2, -2.25), M['cream'], 0.04, A)
    lug('kl_lug_t%d' % i, (x, -0.3, 2.95), A, 0.6, 1.0, 0.8)
    lug('kl_lug_b%d' % i, (x, -0.3, -2.95), A, 0.6, 1.0, 0.8)
poles('contactor_large', A, (-1.0, 0, 1.0), 3.0, -3.0, -0.75, screws=False)

# ---------------------------------------------------------------- three-phase starting autotransformer (open core)
A = asset('autotransformer', 72)
box('at_yoke_top', (7.2, 1.5, 0.6), (0, 0, 1.5), M['steel'], 0.02, A)
box('at_yoke_bot', (7.2, 1.5, 0.6), (0, 0, -1.5), M['steel'], 0.02, A)
for i, x in enumerate((-2.4, 0, 2.4)):
    cyl('at_leg%d' % i, 0.55, 2.6, (x, 0, 0), M['steel'], verts=6, parent=A)
    cyl('at_coil%d' % i, 1.0, 2.3, (x, 0, 0), M['varnish'], verts=40, bevel=0.03, parent=A)
    cyl('at_band%d' % i, 1.03, 0.12, (x, 0, 0.75), M['rust'], verts=40, parent=A)
    cyl('at_band2%d' % i, 1.03, 0.12, (x, 0, -0.75), M['rust'], verts=40, parent=A)
    ph = 'ABC'[i]
    box('at_board%d' % i, (1.2, 0.15, 0.5), (x, -1.12, 1.15), M['plastic_dark'], 0.02, A)
    for j, tap in enumerate(('0', '50', '65', '80', '100')):
        tx = x - 0.48 + j * 0.24
        cyl('at_stud%d%d' % (i, j), 0.06, 0.25, (tx, -1.25, 1.15), M['brass'], rot=(math.pi / 2, 0, 0), verts=8, parent=A)
        empty('T__autotransformer__%s%s' % (ph, tap), (tx, -1.4, 1.15), A)
for z in (1.95, -1.95):
    box('at_clamp_f%.0f' % (z * 10), (7.6, 0.18, 0.35), (0, -0.85, z), M['rust'], 0.01, A)
    box('at_clamp_b%.0f' % (z * 10), (7.6, 0.18, 0.35), (0, 0.85, z), M['rust'], 0.01, A)
box('at_foot_l', (0.5, 2.4, 0.2), (-3.4, 0, -2.2), M['rust'], 0.01, A)
box('at_foot_r', (0.5, 2.4, 0.2), (3.4, 0, -2.2), M['rust'], 0.01, A)
box('at_thermo', (0.5, 0.35, 0.4), (3.0, -0.95, 1.55), M['zinc'], 0.03, A)
box('at_plate', (1.4, 0.05, 0.6), (0, -0.95, 1.95), M['label'], 0, A)

# ---------------------------------------------------------------- dry-type transformer (louvred enclosure)
A = asset('drytype', 80)
box('dt_case', (4.4, 3.0, 7.0), (0, 0, 0), M['cabinet_grey'], 0.06, A)
box('dt_hood', (4.7, 3.3, 0.25), (0, -0.05, 3.55), M['cabinet_grey'], 0.04, A)
box('dt_plate', (1.6, 0.04, 1.2), (0, -1.52, 0.8), M['label'], 0, A)
box('dt_logo', (1.0, 0.04, 0.2), (0, -1.53, 1.55), M['red'], 0, A)
for i in range(7):
    box('dt_louver%d' % i, (3.2, 0.05, 0.08), (0, -1.53, -1.2 - i * 0.28), M['plastic_dark'], 0, A)
cyl('dt_ko', 0.35, 0.05, (0, -0.5, 3.69), M['steel'], verts=24, parent=A)

# ---------------------------------------------------------------- NEMA size 00 starter: contactor + overload
A = asset('starter00', 84)
box('st_body', (1.9, 1.6, 2.0), (0, 0, 0.7), M['plastic_black'], 0.06, A)
box('st_face', (1.6, 0.04, 0.8), (0, -0.82, 1.0), M['label'], 0, A)
box('st_window', (0.5, 0.04, 0.35), (0, -0.82, 0.15), M['plastic_dark'], 0, A)
fl = empty('st_flag', (0, -0.85, 0.15), A)
box('st_flag_bar', (0.4, 0.03, 0.1), (0, 0, 0.08), M['label'], 0, fl)
box('st_ol', (1.9, 1.5, 1.5), (0, 0.05, -1.05), M['plastic_black'], 0.06, A)
for i, x in enumerate((-0.55, 0, 0.55)):
    box('st_heater%d' % i, (0.4, 0.05, 0.45), (x, -0.72, -0.95), M['copper'], 0, A)
box('st_reset', (0.5, 0.25, 0.25), (0, -0.85, -1.85), M['red'], 0.03, A)
fl = empty('st_tripflag', (0.6, -0.78, -1.6), A)
box('st_tripflag_bar', (0.2, 0.05, 0.12), (0, 0, 0), M['orange'], 0, fl)
terminal('starter00', 'A1', (-0.75, -0.82, 0.15), A)
terminal('starter00', 'A2', (0.75, -0.82, 0.15), A)
terminal('starter00', '95', (-0.75, -0.75, -1.65), A)
terminal('starter00', '96', (-0.45, -0.75, -1.65), A)
poles('starter00', A, (-0.55, 0, 0.55), 1.62, -1.85, -0.82)

# ---------------------------------------------------------------- manual motor protector (rotary-less GV2 style)
A = asset('mmp', 88)
box('mp_body', (0.9, 1.5, 1.8), (0, 0, 0), M['plastic_dark'], 0.05, A)
box('mp_face', (0.75, 0.05, 0.9), (0, -0.77, 0.05), M['plastic_grey'], 0.02, A)
box('mp_start', (0.28, 0.2, 0.28), (0.18, -0.85, 0.2), M['plastic_black'], 0.03, A)
box('mp_stop', (0.28, 0.2, 0.28), (-0.18, -0.85, 0.2), M['red'], 0.03, A)
cyl('mp_dial', 0.13, 0.05, (-0.18, -0.82, -0.25), M['label'], rot=(math.pi / 2, 0, 0), verts=16, parent=A)
fl = empty('mp_tripflag', (0.2, -0.82, -0.25), A)
box('mp_tripflag_bar', (0.18, 0.04, 0.1), (0, 0, 0), M['green'], 0, fl)
poles('mmp', A, (-0.27, 0, 0.27), 0.78, -0.78, -0.77)

# ---------------------------------------------------------------- 3-pole miniature circuit breaker
A = asset('mcb3', 90)
box('mb_body', (1.05, 1.4, 1.8), (0, 0, 0), M['plastic_light'], 0.04, A)
box('mb_cap', (1.0, 0.25, 0.9), (0, -0.78, 0), M['plastic_light'], 0.03, A)
box('mb_stripe', (1.0, 0.04, 0.12), (0, -0.92, 0.38), M['red'], 0, A)
tg = empty('mcb_toggle', (0, -0.92, 0.0), A)
box('mb_handle', (0.9, 0.18, 0.18), (0, -0.07, 0.08), M['plastic_black'], 0.02, tg)
poles('mcb3', A, (-0.33, 0, 0.33), 0.78, -0.78, -0.72)

# ---------------------------------------------------------------- DIN-rail analog timer (IDEC RTE style)
A = asset('timer_rte', 92)
box('tm_base', (0.95, 1.2, 1.4), (0, 0.15, 0), M['plastic_light'], 0.03, A)
box('tm_body', (0.85, 0.7, 1.1), (0, -0.6, 0.05), M['sky'], 0.05, A)
cyl('tm_knob', 0.22, 0.2, (0, -1.0, 0.12), M['plastic_black'], rot=(math.pi / 2, 0, 0), verts=24, bevel=0.02, parent=A)
box('tm_ptr', (0.04, 0.04, 0.16), (0, -1.11, 0.22), M['label'], 0, A)
empty('tm_led_out', (-0.28, -0.98, 0.45), A)
empty('tm_led_pwr', (0.28, -0.98, 0.45), A)
for i, x in enumerate((-0.25, 0.25)):
    terminal('timer_rte', ('15', '18')[i], (x, -0.5, -0.55), A)
    terminal('timer_rte', ('A1', 'A2')[i], (x, -0.5, 0.62), A)

# ---------------------------------------------------------------- 7-day digital time clock
A = asset('time_clock', 94)
box('tc_body', (1.6, 0.9, 1.9), (0, 0, 0), M['plastic_light'], 0.08, A)
box('tc_lcd', (1.15, 0.05, 0.5), (0, -0.47, 0.35), M['lcd'], 0.01, A)
for i in range(5):
    cyl('tc_btn%d' % i, 0.09, 0.08, (-0.5 + i * 0.25, -0.48, -0.15), M['plastic_grey'], rot=(math.pi / 2, 0, 0), verts=12, parent=A)
box('tc_strip', (1.3, 0.3, 0.35), (0, -0.25, -0.9), M['plastic_dark'], 0.02, A)
for i, t in enumerate(('L', 'N', 'O1', 'O2')):
    terminal('time_clock', t, (-0.45 + i * 0.3, -0.42, -0.9), A)

# ---------------------------------------------------------------- current transformer and electronic control board
A = asset('ct_donut', 96)
bpy.ops.mesh.primitive_torus_add(major_radius=0.42, minor_radius=0.17, location=(0, 0, 0), rotation=(math.pi / 2, 0, 0))
o = bpy.context.active_object
o.name = 'ct_ring'
_finish(o, M['plastic_black'], 0, A, smooth=True)
box('ct_tab', (0.4, 0.2, 0.25), (0, 0, -0.62), M['plastic_black'], 0.02, A)
box('ct_label', (0.28, 0.03, 0.12), (0, -0.12, -0.62), M['green'], 0, A)
terminal('ct_donut', 'S1', (-0.1, -0.12, -0.72), A, False)
terminal('ct_donut', 'S2', (0.1, -0.12, -0.72), A, False)

A = asset('pcb_board', 98)
box('pb_board', (2.6, 0.08, 2.2), (0, 0, 0), M['pcb'], 0.01, A)
box('pb_xf', (0.55, 0.45, 0.5), (0.55, -0.27, -0.05), M['yellow'], 0.03, A)
box('pb_ic', (0.6, 0.1, 0.22), (-0.55, -0.08, -0.35), M['plastic_black'], 0, A)
for i in range(4):
    cyl('pb_cap%d' % i, 0.09, 0.3, (-0.9 + i * 0.25, -0.2, 0.45), M['plastic_dark'], rot=(math.pi / 2, 0, 0), verts=12, parent=A)
box('pb_terms', (2.2, 0.3, 0.25), (0, -0.18, -0.95), M['green'], 0.02, A)
box('pb_terms2', (0.8, 0.3, 0.25), (-0.5, -0.18, 0.95), M['green'], 0.02, A)
box('pb_relay', (0.4, 0.35, 0.3), (0.95, -0.2, 0.7), M['plastic_black'], 0.02, A)


# ================================================================ soft-starter well panel parts (second site)
# ---------------------------------------------------------------- 12-circuit panelboard (load centre) with dead front
A = asset('loadcenter', 104)
box('lc_tub', (7.4, 2.0, 12.0), (0, 0, 0), M['cabinet_grey'], 0.05, A)
box('lc_front', (7.0, 0.12, 6.2), (0, -1.06, 2.6), M['cabinet_grey'], 0.03, A)
box('lc_lower', (7.0, 0.12, 5.4), (0, -1.06, -3.3), M['cabinet_grey'], 0.03, A)
box('lc_window', (5.0, 0.05, 4.8), (0, -1.13, 2.4), M['plastic_dark'], 0, A)
box('lc_label', (4.6, 0.04, 0.6), (0, -1.14, 5.2), M['label'], 0, A)
box('lc_danger', (2.4, 0.04, 1.1), (0, -1.14, -2.3), M['red'], 0, A)
box('lc_danger_w', (2.3, 0.045, 0.7), (0, -1.15, -2.45), M['label'], 0, A)
box('lc_warn', (2.4, 0.04, 1.0), (0, -1.14, -3.7), M['orange'], 0, A)
for col, x in ((0, -1.1), (1, 1.1)):
    for r in range(6):
        z = 4.1 - r * 0.72
        box('lc_brk%d%d' % (col, r), (1.5, 0.22, 0.6), (x, -1.2, z), M['plastic_black'], 0.02, A)
        h = empty('lc_handle_%d' % (col * 6 + r + 1), (x + (0.3 if col else -0.3), -1.34, z), A)
        box('lc_h%d%d' % (col, r), (0.35, 0.18, 0.3), (0, 0, 0), M['plastic_black'], 0.02, h)
        box('lc_num%d%d' % (col, r), (0.3, 0.04, 0.3), (0, -1.15, z), M['label'], 0, A)
box('lc_main', (1.6, 0.25, 1.4), (1.1, -1.24, 0.2), M['plastic_black'], 0.03, A)
for z in (3.0, 0.9, -1.0, -4.8):
    for x in (-3.0, 3.0):
        cyl('lc_scr', 0.08, 0.05, (x, -1.14, z), M['zinc'], rot=(math.pi / 2, 0, 0), verts=12, parent=A)

# ---------------------------------------------------------------- small thermal-magnetic breaker (toggle handle)
A = asset('mccb_small', 108)
box('ms_body', (2.2, 1.8, 4.0), (0, 0, 0), M['plastic_black'], 0.06, A)
box('ms_front', (1.8, 0.2, 2.2), (0, -0.98, 0.1), M['plastic_dark'], 0.04, A)
box('ms_label', (1.4, 0.04, 0.55), (0, -1.1, 0.75), M['label'], 0, A)
tg = empty('ms_toggle', (0, -1.1, -0.2), A)
box('ms_handle', (0.5, 0.35, 0.8), (0, -0.12, 0), M['plastic_black'], 0.04, tg)
for i, x in enumerate((-0.65, 0, 0.65)):
    box('ms_lugt%d' % i, (0.5, 0.6, 0.5), (x, -0.5, 1.75), M['plastic_dark'], 0.02, A)
    box('ms_lugb%d' % i, (0.5, 0.6, 0.5), (x, -0.5, -1.75), M['plastic_dark'], 0.02, A)
poles('mccb_small', A, (-0.65, 0, 0.65), 1.75, -1.75, -0.82)

# ---------------------------------------------------------------- soft starter (vented upper body, keypad module)
A = asset('soft_starter', 112)
box('sst_body', (7.0, 3.2, 8.0), (0, 0, -0.5), M['plastic_dark'], 0.08, A)
box('sst_top', (7.0, 3.3, 3.0), (0, 0, 2.6), M['zinc'], 0.05, A)
for r in range(7):
    for c in range(16):
        box('sst_vent', (0.25, 0.05, 0.14), (-3.0 + c * 0.4, -1.67, 1.5 + r * 0.32), M['plastic_black'], 0, A)
box('sst_face', (6.4, 0.1, 5.6), (0, -1.62, -1.2), M['steel'], 0.03, A)
box('sst_key', (2.8, 0.5, 3.4), (0.4, -1.85, -0.9), M['green'], 0.08, A)
box('sst_keyface', (1.3, 0.1, 2.4), (0.75, -2.12, -0.95), M['plastic_black'], 0.04, A)
box('sst_screen', (0.95, 0.04, 0.6), (0.75, -2.18, -0.35), M['screen'], 0.01, A)
for i, (x, z, c) in enumerate(((0.35, -1.6, 'red'), (1.15, -1.6, 'green'), (0.75, -1.15, 'plastic_grey'))):
    cyl('sst_btn%d' % i, 0.14, 0.06, (x, -2.19, z), M[c], rot=(math.pi / 2, 0, 0), verts=16, parent=A)
box('sst_bottom', (6.4, 0.1, 1.0), (0, -1.66, -3.9), M['plastic_grey'], 0.02, A)
box('sst_rating', (1.4, 0.04, 0.4), (-2.3, -1.68, 3.9 - 0.2), M['label'], 0, A)
empty('sst_disp', (0.75, -2.21, -0.35), A)
for i, x in enumerate((-2.3, 0, 2.3)):
    box('sst_lt%d' % i, (0.7, 0.9, 0.5), (x, -0.9, 4.25), M['aluminium'], 0.03, A)
    box('sst_lb%d' % i, (0.7, 0.9, 0.5), (x, -0.9, -4.75), M['aluminium'], 0.03, A)
    terminal('soft_starter', ('1L1', '3L2', '5L3')[i], (x, -1.4, 4.3), A)
    terminal('soft_starter', ('2T1', '4T2', '6T3')[i], (x, -1.4, -4.8), A)

# ---------------------------------------------------------------- plug-in "ice cube" relay on its socket
A = asset('relay_icecube', 116)
box('ri_base', (0.95, 0.5, 1.2), (0, 0.25, 0), M['plastic_black'], 0.03, A)
box('ri_cover', (0.8, 0.9, 0.95), (0, -0.4, 0.05), M['glass'], 0.04, A)
box('ri_coil', (0.5, 0.6, 0.5), (0, -0.35, 0.15), M['yellow'], 0.02, A)
box('ri_tag', (0.55, 0.04, 0.2), (0, -0.87, -0.32), M['label'], 0, A)
empty('ri_led', (0.25, -0.88, 0.38), A)
terminal('relay_icecube', 'A1', (-0.3, 0.0, -0.55), A)
terminal('relay_icecube', 'A2', (0.3, 0.0, -0.55), A)

# ---------------------------------------------------------------- power distribution block (three big lugs)
A = asset('power_block', 118)
box('pb2_base', (3.6, 0.8, 1.6), (0, 0, 0), M['plastic_black'], 0.04, A)
for i, x in enumerate((-1.15, 0, 1.15)):
    lug('pb2_lug%d' % i, (x, -0.55, 0.25), A, 0.8, 0.8, 0.6)
    for j in range(5):
        cyl('pb2_tap%d%d' % (i, j), 0.06, 0.1, (x - 0.4 + j * 0.2, -0.45, -0.55), M['zinc'], rot=(math.pi / 2, 0, 0), verts=8, parent=A)
    terminal('power_block', ('L1', 'L2', 'L3')[i], (x, -0.85, 0.25), A, False)
    terminal('power_block', ('T1', 'T2', 'T3')[i], (x, -0.5, -0.6), A, False)


# ---------------------------------------------------------------- mechanical 24-hour time switch (T100 style)
A = asset('mech_clock', 120)
box('mc2_case', (3.0, 1.6, 3.6), (0, 0, 0), M['cabinet_grey'], 0.12, A)
box('mc2_window', (2.7, 0.06, 3.3), (0, -0.82, 0), M['plastic_dark'], 0.02, A)
cyl('mc2_dial', 1.1, 0.06, (0, -0.86, 0.25), M['label'], rot=(math.pi / 2, 0, 0), verts=48, parent=A)
cyl('mc2_night', 1.08, 0.065, (0, -0.865, 0.25), M['plastic_dark'], rot=(math.pi / 2, 0, 0), verts=48, parent=A)
box('mc2_day', (1.08, 0.07, 2.16), (0.54, -0.87, 0.25), M['label'], 0, A)
cyl('mc2_hub', 0.14, 0.12, (0, -0.92, 0.25), M['steel'], rot=(math.pi / 2, 0, 0), verts=20, parent=A)
for i in range(24):
    a = i / 24 * 2 * math.pi
    box('mc2_tick%d' % i, (0.04, 0.03, 0.14 if i % 6 else 0.22), (math.sin(a) * 0.95, -0.9, 0.25 + math.cos(a) * 0.95), M['plastic_black'], 0, A)
box('mc2_on', (0.22, 0.22, 0.3), (1.08, -0.95, 0.25), M['green'], 0.02, A)
box('mc2_off', (0.22, 0.22, 0.3), (-1.08, -0.95, 0.25), M['red'], 0.02, A)
box('mc2_pointer', (0.08, 0.1, 0.4), (0, -0.92, 1.5), M['yellow'], 0, A)
box('mc2_lever', (0.5, 0.2, 0.2), (0.95, -0.9, -1.25), M['plastic_black'], 0.02, A)
box('mc2_terms', (1.8, 0.3, 0.35), (0, -0.82, -1.5), M['plastic_dark'], 0.02, A)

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
