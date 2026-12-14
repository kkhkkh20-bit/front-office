"""Build the original grandstand kit. Blender 4.3, no add-ons or external files.
    blender -b --factory-startup --python-exit-code 1 -P tools/art/make-grandstand.py

Design coordinates are metres (+Y up and +Z towards the diamond). Seat anchors
in stadium.glb use normalised frames with two different instance scales.
UV.x controls club tint. UV.y labels arms, legs, heads and handheld props.
_HINGE holds the elbow pivot and angle for a cheer in the browser shader.
"""
from math import sin, cos, tau, sqrt, atan2
from pathlib import Path

import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parents[2] / "assets/match3d/grandstand.glb"
bpy.ops.wm.read_factory_settings(use_empty=True)


def colour(hex_rgb):
    return tuple(c / 255 for c in bytes.fromhex(hex_rgb)) + (1.0,)


class Part:
    def __init__(self):
        self.vertices, self.faces, self.colours, self.coords, self.shading = [], [], [], [], []
        self.arm = 0
        self.hinge = (0, 0, 0)
        self.hinges = []

    def vertex(self, p, rgb, tint):
        x, y, z = p
        self.vertices.append((x, -z, y))
        self.colours.append(colour(rgb))
        self.coords.append((tint, .5 - self.arm * .4))
        self.hinges.append(self.hinge)
        return len(self.vertices) - 1

    def face(self, corners, smooth=True):
        self.faces.append(corners)
        self.shading.append(smooth)

    def loft(self, rings, rgb, tint=0, smooth=True, caps=True):
        prev = None
        for points in rings:
            row = [self.vertex(p, rgb, tint) for p in points]
            if prev:
                for i in range(len(row)):
                    self.face([prev[i-1], row[i-1], row[i], prev[i]], smooth)
            elif caps:
                self.face(row, False)
            prev = row
        if caps:
            self.face(row[::-1], False)

    def body(self, rings, rgb, tint=0, sides=10):
        # Each contour is height, x radius, z radius, z offset, optional x offset.
        def ring(y, rx, rz, dz=0, dx=0):
            return [(dx + rx * cos(tau*i/sides), y, dz + rz * sin(tau*i/sides))
                    for i in range(sides)]
        self.loft([ring(*r) for r in rings], rgb, tint)

    def tube(self, a, b, r1, r2, rgb, tint=0, sides=7, caps=True):
        a, b = Vector(a), Vector(b)
        d = (b-a).normalized()
        u = d.orthogonal().normalized()
        w = u.cross(d)
        basis = [u*cos(tau*i/sides) + w*sin(tau*i/sides) for i in range(sides)]
        self.loft([[p + r*v for v in basis] for (p, r) in [(a, r1), (b, r2)]],
                  rgb, tint, caps=caps)

    def box(self, center, size, rgb, tint=0):
        x, y, z = center
        a, b, c = (i/2 for i in size)
        self.loft([[(x+u*a, y+h, z+v*c) for u, v in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
                   for h in [-b, b]], rgb, tint, smooth=False)

    def ellipsoid(self, p, scale, rgb, tint=0, sides=8, steps=4):
        x, y, z = p
        a, b, c = scale
        self.body([(y - b * cos(i), a*sin(i), c*sin(i), z, x)
                   for i in [.19 + (tau/2-.38)*k/steps for k in range(steps+1)]],
                  rgb, tint, sides)

    def finish(self, name, unit=1):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([tuple(x/unit for x in v) for v in self.vertices], [], self.faces)
        colours = mesh.color_attributes.new(name="Albedo", type='BYTE_COLOR', domain='POINT')
        mesh.color_attributes.active_color = colours
        for idx, rgb in enumerate(self.colours):
            colours.data[idx].color_srgb = rgb
        uv = mesh.uv_layers.new(name="Paint")
        for loop in mesh.loops:
            uv.data[loop.index].uv = self.coords[loop.vertex_index]
        if any(elbow[1] for elbow in self.hinges):
            arm = mesh.attributes.new("_HINGE", "FLOAT_VECTOR", "POINT")
            for i, (y, z, angle) in enumerate(self.hinges):
                arm.data[i].vector = (y/unit, z/unit, angle)
        for face, smooth in zip(mesh.polygons, self.shading):
            face.use_smooth = smooth
        mesh.update()
        bpy.context.collection.objects.link(bpy.data.objects.new(name, mesh))


def seat():
    p = Part()
    base, steel = "375571", "374653"
    # Concave moulded seatback with a rounded rim, slotted number plate and armrests.
    def back(y, rx, z):
        curve = [(rx*u, y, z + .048*u*u) for u in (-1, -.58, 0, .58, 1)]
        return curve + [(x, h, d+.035) for x, h, d in curve[::-1]]
    p.loft([back(y, rx, z) for y, rx, z in
            [(-.20, .202, -.18), (.04, .209, -.235), (.242, .206, -.28),
             (.292, .178, -.287), (.307, .12, -.288)]], base, 1)
    p.box((0, .246, -.237), (.071, .03, .009), "9CA8AD")
    p.box((0, -.232, .025), (.415, .061, .421), base, 1)
    p.box((0, -.42, -.14), (.086, .418, .12), steel)
    for side in (-1, 1):
        x = side*.226
        p.tube((x, -.24, -.137), (x, -.039, .02), .021, .016, steel, sides=5)
        p.box((x, -.044, .025), (.041, .032, .278), "203448")
    p.finish("Seat", .325)

    p = Part()
    # Distant rows retain the silhouette without mechanical details.
    a = [(-.21, -.20, .24), (-.21, -.2, -.18), (-.21, .235, -.26),
         (-.155, .29, -.268), (.155, .29, -.268), (.21, .235, -.26),
         (.21, -.2, -.18), (.21, -.20, .24)]
    vs = [p.vertex(v, base, 1) for v in a]
    p.face([vs[i] for i in [0, 7, 6, 1]])
    p.face([vs[i] for i in [1, 6, 5, 4, 3, 2]])
    p.finish("SeatFar", .325)


SKINS = ["EBB18B", "EBBA98", "D69A75", "F0C3A6", "D88B64", "ECB095", "A7694B", "D6A07C", "F4C2A2", "DCA97D"]
HAIR = ["231A18", "18161B", "32201B", "502B23", "211819", "272126", "241916", "594035", "40281C", "1E1E21"]
PANTS = ["3C4658", "202C42", "42576B", "B29D88", "46566F", "37445E", "252A37", "34425B", "4F6D86", "3F4643"]


def face(p, n):
    p.arm = .25
    hair, skin = HAIR[n], SKINS[n]
    # Neck, jaw, cheekbones, dome, ears, brows and the shadow under a cap brim.
    p.tube((0, .085, -.012), (0, .206, .023), .068, .06, skin)
    p.body([(.168, .038, .058, .054), (.195, .071, .092, .036),
            (.253, .089, .102, .027), (.309, .089, .097, .022),
            (.354, .065, .071, .016), (.37, .031, .029, .017)], skin, sides=12)
    p.body([(.22, .014, .013, .132), (.228, .018, .016, .128),
            (.265, .012, .013, .119)], skin, sides=6)
    p.body([(.204, .082, .061, -.025), (.26, .096, .083, -.021),
            (.324, .096, .114, .014), (.362, .084, .086, .01),
            (.391, .044, .042, .014)], hair)
    for side in (-1, 1):
        p.ellipsoid((side*.086, .233, .011), (.015, .028, .022), skin, sides=5, steps=2)
        p.box((side*.037, .251, .122), (.024, .009, .006), "2D1C1A")
        p.box((side*.037, .267, .118), (.036, .008, .009), hair)
    p.box((0, .2, .129), (.036, .008, .005), "965749")
    if n in (1, 3, 5, 8):
        for side in (-1, 1):
            p.body([(.026, .037, .058, -.052, .113*side), (.166, .044, .091, -.028, .083*side),
                    (.292, .029, .073, .014, .079*side)], hair, sides=7)
        p.ellipsoid((0, .321, .094), (.096, .053, .046), hair, steps=3)
    if n in (0, 1, 2, 4, 6, 8):
        p.body([(.278, .108, .122, .018), (.337, .1, .112, .019),
                (.383, .079, .089, .019), (.406, .026, .032, .016)],
               "FFFFFF" if n != 4 else "162237", .97 if n != 4 else 0, 12)
        p.ellipsoid((0, .287, .138), (.102, .012, .09), "B7BAC1", 1, steps=2)
        p.box((0, .335, .134), (.04, .03, .008), "F6F4E9")
    elif n == 7:
        p.ellipsoid((-.022, .329, .079), (.083, .046, .066), hair, steps=3)
    if n in (2, 7):
        for side in (-1, 1):
            p.ellipsoid((side*.044, .251, .127), (.041, .024, .009), "231F26", steps=2)
        p.box((0, .256, .132), (.025, .007, .006), "211E1F")


def fan(n):
    p = Part()
    slim = n in (1, 3, 5, 8)
    jersey = n in (0, 1, 3, 4, 6)
    shirt = "F4F2ED" if jersey else "C4C4C6"
    trim = "DBE1E7" if n % 2 else "303344"
    w = .15 if slim else .17
    p.body([(-.32, w*.92, .132, -.054), (-.24, w, .127, -.04),
            (-.105, w*.89, .117, -.026), (.042, w*1.03, .126, -.01),
            (.093, w*1.01, .108, -.012), (.134, .073, .079, -.012)], shirt, 1, 12)
    p.body([(.114, .085, .083, -.006), (.139, .075, .076, -.01)], trim)
    if jersey:
        for side in (-1, 1):
            p.tube((.061*side, .126, .044), (0, .023, .115), .009, .009, trim, sides=5)
        p.tube((0, .021, .116), (0, -.246, .087), .005, .005, trim, sides=5)
        p.box((.074, .032, .105), (.056, .036, .009), trim)
    face(p, n)
    for side in (-1, 1):
        p.arm = .45
        p.hinge = (0, 0, 0)
        # Feet stay on the tread. The two legs share a seat but fan out at the knee.
        dx = .09 if slim else .128
        hip = (side*.08, -.304, -.034)
        knee = (side*dx, -.321, .282)
        foot = (side*(dx+.023), -.704, .264+.048*side*(1 if n % 2 else -1))
        p.tube(hip, knee, .096, .077, PANTS[n], sides=8)
        p.tube(knee, foot, .079, .052, PANTS[n], sides=8)
        p.ellipsoid(knee, (.077, .08, .075), PANTS[n], sides=7, steps=2)
        p.ellipsoid((foot[0], -.747, foot[2]+.055), (.058, .054, .113),
                    "DED6C9" if n % 3 else "333745", steps=3)

        # The clapper, phone, crossed and resting arms have different silhouettes.
        p.arm = side
        shoulder = (side*w, .057, -.015)
        elbow = (side*.201, -.206, .088)
        hand = (side*.113, -.216, .25)
        if n in (0, 5):
            hand = (side*.057, -.022, .224)
        if n in (1, 6):
            elbow = (side*.212, -.137, .126)
            hand = (side*.092, .113, .241)
        if n == 2 and side == 1:
            hand = (.064, .134, .144)
        if n == 3:
            hand = (-side*.101, -.101+side*.036, .158)
        if n == 7:
            hand = (side*.05, -.13, .264)
        if n == 8:
            elbow = (.218*side, -.117, .123)
            hand = (.189*side, .007, .237)
        if n == 9 and side == -1:
            hand = (-.179, -.008, .274)
        p.hinge = (elbow[1], elbow[2], 4)
        sleeve = Vector(shoulder).lerp(Vector(elbow), .63)
        p.ellipsoid(shoulder, (.074, .072, .076), shirt, 1, steps=3)
        p.tube(shoulder, sleeve, .075, .073, shirt, 1, sides=8)
        p.tube(sleeve, sleeve.lerp(Vector(elbow), .13), .074, .072, trim, sides=8)
        p.tube(sleeve, elbow, .052, .043, SKINS[n])
        tilt = atan2(hand[1]-elbow[1], hand[2]-elbow[2])
        p.hinge = (elbow[1], elbow[2], 1.42-tilt)
        p.ellipsoid(elbow, (.048, .046, .047), SKINS[n], sides=7, steps=2)
        p.tube(elbow, hand, .048, .033, SKINS[n])
        p.ellipsoid(hand, (.048, .056, .044), SKINS[n], sides=7, steps=3)
        if n == 1:
            tip = (.165*side, .409, .228)
            p.tube(hand, tip, .018, .034, "FFE69C" if side == 1 else "F6F6F6", side == 1, sides=7)
        if n == 7 and side == 1:
            p.box((0, -.102, .256), (.082, .119, .015), "262632")
        if n == 9 and side == -1:
            p.tube((-.16, -.09, .274), (-.268, .48, .266), .007, .007, "DECDA1", sides=5)
            p.loft([[(x, y, z), (x+.03, y-.171, z), (x+.03, y-.171, z-.005), (x, y, z-.005)]
                    for x, y, z in [(-.268, .48, .266), (-.382, .464, .25),
                                    (-.47, .485, .30), (-.521, .475, .294)]], "FFFFFF", .97)
            p.box((-.362, .383, .267), (.084, .015, .022), "F2EFE6")
    if n == 8:
        # The scarf moves with both hands. Stripes retain their own colours.
        p.arm = -.25
        p.box((0, -.02, .262), (.44, .111, .014), "FAFCFF", .97)
        for y in (.023, -.062):
            p.box((0, y, .27), (.44, .012, .008), "FDFCF6")
        for x in (-.2, .2):
            p.box((x, -.102, .26), (.058, .119, .016), "C9D0D5", .97)
    p.finish("Fan"+str(n), .3775)


def distant(n):
    p = Part()
    p.body([(-.375, .178, .185, .068), (-.165, .175, .145, -.015),
            (.071, .214, .13, 0), (.128, .091, .081, 0)], "E1E1E2", 1, 5)
    p.body([(.153, .064, .082, .03), (.282, .099, .11, .025),
            (.334, .082, .097, .02)], SKINS[n], 0, 5)
    p.body([(.28, .108, .128, .025), (.368, .064, .081, .013)],
           "FFFFFF" if n == 0 else HAIR[n], n == 0, 5)
    if n == 0:
        p.tube((0, .297, .05), (0, .288, .216), .104, .079, "D2D0CC", 1, 4, caps=False)
    for side in (-1, 1):
        p.arm = .45
        p.hinge = (0, 0, 0)
        p.tube((side*.105, -.309, .214), (side*.125, -.706, .223),
               .09, .052, PANTS[n], sides=4, caps=False)
        p.arm = side
        elbow = (side*.183, -.16, .091)
        p.hinge = (elbow[1], elbow[2], 4)
        p.tube((side*.16, .04, -.019), elbow, .067, .062,
               "DFDEE0", 1, sides=4, caps=False)
        p.hinge = (elbow[1], elbow[2], 1.42-atan2(-.02+.151*n, .129))
        p.tube(elbow, (side*(.051+.043*n), -.18+.151*n, .22), .058, .045,
               SKINS[n], sides=4, caps=False)
    p.finish("FanFar"+str(n), .3775)


def camera_bay():
    # Fixed TV position in the opening between two front-row sections.
    p = Part()
    steel, black, jacket, trim = "9AABBA", "192431", "2E4E70", "46688B"
    p.box((0, .034, -.07), (1.25, .067, 1.15), "243442")
    p.box((0, .071, -.07), (1.24, .015, 1.14), "55606B")
    # Independent pedestal, pan head, lens servos and control handles.
    for i in range(3):
        a = i*tau/3
        foot = (.323*sin(a), .103, .045+.333*cos(a))
        p.tube(foot, (0, .66, .047), .026, .041, steel)
        p.ellipsoid(foot, (.05, .036, .046), black, steps=2)
    p.tube((0, .478, .047), (0, .852, .047), .058, .051, "454D58")
    p.box((0, .851, .043), (.241, .132, .263), black)
    p.box((0, 1.031, .007), (.277, .266, .524), "475268")
    p.box((0, 1.189, -.087), (.327, .148, .127), black)
    p.box((0, 1.281, -.087), (.13, .036, .079), "EC3A3F")
    for side in (-1, 1):
        p.tube((side*.088, .836, -.043), (side*.26, .747, -.397), .019, .019, black)
        p.box((side*.257, .75, -.389), (.079, .066, .113), "232935")
        p.box((side*.213, 1.052, .213), (.064, .134, .222), black)
        p.box((side*.198, 1.168, .282), (.02, .109, .199), "CAD3DB")
    p.box((0, 1.074, .244), (.394, .358, .355), "C8D2DA")
    p.box((0, 1.074, .401), (.371, .341, .085), "657482")
    p.box((0, 1.074, .448), (.372, .32, .044), "101421")
    for z, r, c in [(.467, .154, "2B343E"), (.478, .132, "101D29"),
                    (.488, .109, "314E75"), (.5, .079, "08162F")]:
        p.tube((0, 1.074, z-.014), (0, 1.074, z+.002), r, r, c, sides=16)
    p.ellipsoid((.045, 1.114, .504), (.023, .031, .005), "6597B7", steps=3)
    # Headset and operator leaning into the viewfinder.
    p.box((-.093, .421, -.444), (.406, .075, .353), black)
    p.tube((-.09, .084, -.444), (-.09, .44, -.444), .071, .066, steel)
    p.body([(.432, .187, .161, -.433, -.097), (.548, .227, .147, -.428, -.092),
            (.921, .229, .15, -.394, -.092), (1.021, .205, .142, -.374, -.105),
            (1.076, .118, .103, -.356, -.121)], jacket)
    begin = len(p.vertices)
    face(p, 4)
    for i in range(begin, len(p.vertices)):
        x, nz, y = p.vertices[i]
        p.vertices[i] = (x-.12, nz+.341, y+.931)
    for side in (-1, 1):
        ear = (-.12+.107*side, 1.17, -.332)
        p.ellipsoid(ear, (.041, .061, .05), black, steps=3)
        p.tube(ear, (-.12+.051*side, 1.337, -.33), .018, .012, black)
        knee = (-.076+side*.154, .447, -.084)
        p.tube((-.078+side*.12, .446, -.417), knee, .103, .094, black)
        p.tube(knee, (-.083+side*.177, .125, -.074), .094, .06, "202735")
        shoulder = (-.12+side*.193, .976, -.37)
        elbow = (-.095+side*.291, .733, -.48)
        hand = (side*.255, .768, -.39)
        p.ellipsoid(shoulder, (.088, .081, .08), trim)
        p.tube(shoulder, elbow, .092, .066, jacket)
        p.tube(elbow, hand, .069, .042, trim)
        p.ellipsoid(hand, (.048, .051, .062), SKINS[4])
    p.finish("CameraBay")


def architecture():
    # Padded modular backstop, including steel rails and a dark kick plate.
    p = Part()
    p.box((0, .706, -.053), (.995, 1.342, .19), "122731")
    p.box((0, .712, .044), (.972, 1.18, .058), "14343F")
    p.box((0, 1.319, .063), (.99, .03, .05), "516372")
    p.box((0, -.091, .058), (1.006, .441, .045), "0B1820")
    p.tube((-.498, 1.4, .011), (.498, 1.4, .011), .057, .057, "16232F", sides=10)
    p.tube((-.484, 1.365, -.081), (-.484, 1.75, -.086), .018, .018, "606973")
    p.tube((-.50, 1.75, -.086), (.50, 1.75, -.086), .021, .021, "98A3A7")
    p.tube((-.5, 1.551, -.082), (.5, 1.551, -.082), .009, .009, "4C5760")
    p.finish("BackstopBay")

    # Beams and service walkway behind the floodlight banks.
    p = Part()
    steel, rim = "697984", "BAC4C2"
    for i in range(5):
        y = -26 + i*4.6
        for side in (-1, 1):
            z = .63*side
            p.tube((-1.12, y, z), (1.12, y+4.6, z), .058, .058, steel, sides=5)
            p.tube((1.12, y, z), (-1.12, y+4.6, z), .058, .058, steel, sides=5)
            p.box((0, y, z), (2.27, .129, .138), rim)
    for x in (-1.12, 1.12):
        for z in (-.63, .63):
            p.box((x, -14.5, z), (.174, 23.3, .174), steel)
        p.tube((x, -8.5, 0), (x*4, -2.7, 0), .105, .105, rim)
    p.box((0, -2.8, -.15), (10.672, .20, 2.53), steel)
    p.box((0, 0, 0), (10.02, 4.4, .32), "283849")
    for h in (-2.23, 2.23):
        p.box((0, h, 0), (10.385, .156, .7), rim)
    for i in range(11):
        p.box((i-5, -.23, -.988), (.054, 4.968, .054), rim)
        p.box((i-5, 0, .22), (.055, 4.38, .14), steel)
    for j in range(-2, 3):
        p.box((0, j*1.075, .26), (10.03, .06, .228), steel)
    p.finish("Floodlight")

    p = Part()
    for j in range(4):
        for i in range(10):
            p.ellipsoid((i-4.5, (j-1.5)*1.075, .36), (.403, .413, .072),
                        "F5F6FA", sides=8, steps=2)
    p.finish("Reflectors")

    # A reusable triangular roof truss in 6 m sections.
    p = Part()
    for h, z in [(.55, -.37), (.55, .37), (-.46, 0)]:
        p.tube((-3, h, z), (3, h, z), .074, .074, rim, sides=6)
    for i in range(6):
        x = -3+i
        for sign in (-1, 1):
            p.tube((x, .55, sign*.37), (x+.5, -.46, 0), .039, .039, steel, sides=5)
            p.tube((x+1, .55, sign*.37), (x+.5, -.46, 0), .039, .039, steel, sides=5)
    p.finish("RoofSpan")


def suites():
    # A 7.5 m club section, measured from the outer edge of the bowl.
    # The open footway lets daylight through between the seats and ledge.
    p = Part()
    steel, dark, concrete = "84959E", "1E3445", "BFC8CB"
    p.box((0, .86, 2.28), (7.55, 1.75, 1.31), "223746")
    p.box((0, 2.08, 1.35), (7.57, .32, 3.92), "435460")
    p.box((0, 2.25, 3.06), (7.57, .094, .45), concrete)
    p.box((0, 4.45, 1.27), (7.52, 4.60, .32), dark)
    p.box((0, 2.78, 1.66), (7.52, .93, .47), "627681")
    p.box((0, 6.98, 1.66), (7.52, 1.15, .47), "42505F")
    for x in (-3.47, 3.47):
        p.box((x, 4.89, 1.38), (.59, 5.53, 1.24), concrete)
        p.box((x, 4.89, 2.03), (.14, 5.51, .08), steel)
        p.tube((x, 5.2, 1.9), (x, 7.52, 4.79), .101, .088, dark, sides=5)
    for x in (-1.59, 0, 1.59):
        p.box((x, 4.83, 1.84), (.099, 3.21, .177), steel)
    p.box((0, 5.66, 1.88), (6.55, .09, .23), steel)
    # Slim railing with safety net supports, a ribbed shade and service walk.
    for x in (-3.7, -1.85, 0, 1.85):
        p.box((x, 2.79, 3.16), (.052, 1.10, .064), steel)
    for y in (2.65, 3.31):
        p.box((0, y, 3.16), (7.53, .06, .067), "CFD5D1")
    p.box((0, 7.67, 1.92), (7.63, .31, 5.88), steel)
    p.box((0, 7.594, 4.73), (7.44, .51, .22), "DFE6E6")
    p.box((0, 7.387, 4.86), (7.44, .125, .123), dark)
    for x in (-3.47, -1.74, 0, 1.74, 3.47):
        p.box((x, 7.394, 3.23), (.095, .23, 3.0), "475968")
    for x in (-3.28, 0, 3.28):
        p.box((x, 8.26, -.2), (.067, 1.07, .065), steel)
    p.box((0, 8.76, -.2), (7.59, .07, .07), steel)
    p.finish("ClubDeck")

    p = Part()
    for i in range(4):
        x = (i-1.5)*1.585
        p.box((x, 4.843, 1.58), (1.516, 3.25, .094), ["668796", "7DA6B4", "94B2C3", "729FB7"][i])
        p.box((x, 6.2, 1.64), (1.03, .142, .03), "FFEDBD")
    p.finish("ClubGlass")

    p = Part()
    p.tube((0, 0, 0), (0, 4.87, 0), .067, .043, "B0BECA", sides=7)
    p.ellipsoid((0, 4.9, 0), (.087, .094, .087), "F9CA63", sides=6, steps=2)
    p.finish("Flagstaff")


def baselines():
    """Roof trusses, rail padding and equipment for both 18 metre dugouts."""
    p = Part()
    steel, trim, shade = "607683", "A1B4BC", "223A49"
    for i in range(5):
        x = (i-2)*4.5
        p.box((x, 1.618, 2.397), (.123, 2.21, .135), shade)
        p.tube((x, 2.04, 2.385), (x, 2.665, 1.66), .043, .051, steel, sides=5)
        p.box((x, 2.633, 0), (.123, .166, 5.28), steel)
        p.box((x, 2.552, 0), (.18, .035, 5.1), shade)
        p.box((x, 3.011, 0), (.105, .101, 5.36), shade)
        p.box((x-.017, 3.068, 0), (.044, .022, 5.36), steel)
    for sign in (-1, 1):
        z = sign*2.652
        p.box((0, 3.012, z), (18.59, .092, .103), shade)
        p.box((0, 3.057, z), (18.59, .027, .104), trim)
        p.box((sign*9.247, 2.837, 0), (.124, .327, 5.42), shade)
        p.box((sign*9.303, 2.871, 0), (.018, .032, 5.38), trim)
    for i in range(4):
        x = -6.75+i*4.5
        p.box((x, 2.575, 1.89), (2.441, .077, .24), "C3C9C7")
        p.box((x, 2.522, 1.89), (2.205, .043, .216), "FFFDE1")
        p.box((x, 2.032, -1.84), (4.49, .733, .12), shade)
        for j in range(7):
            u = x+(.624*(j-3))
            p.box((u, 2.052, -1.77), (.56, .58, .031), "12232D")
            p.box((u, 1.801, -1.69), (.55, .035, .207), steel)
            if (j+i) % 3 != 2:
                p.body([(1.82, .186, .145, -1.618, u), (1.97, .162, .158, -1.618, u),
                        (2.064, .101, .129, -1.626, u)], "384659", sides=6)
                p.box((u, 1.828, -1.462), (.211, .023, .146), "253146")
    # Segmented padding, a walk-through gap at each end, and an equipment rack.
    for i in range(6):
        x = -6+2.4*i
        p.tube((x-1.183, 1.043, 2.194), (x+1.183, 1.043, 2.194), .081, .081, "14615E", sides=7)
        p.box((x, .778, 2.181), (2.39, .455, .054), "134351")
        p.box((x, .594, 2.221), (2.37, .035, .033), "317276")
    for sign in (-1, 1):
        x = sign*8.17
        p.box((x, .374, -.62), (1, .78, .544), shade)
        for j in range(7):
            u = x+.129*(j-3)
            bat = ["C88F62", "382228", "EAC894"][j % 3]
            p.tube((u, .68, -.62), (u, 1.018+.047*(j % 3), -.58), .027, .048, bat, sides=5)
        p.box((sign*7.05, .454, -.59), (.812, .89, .671), "B33729")
        p.box((sign*7.05, .909, -.59), (.864, .101, .702), "EEEEDE")
        p.box((sign*7.05, .709, -.231), (.393, .037, .043), "ECE7D6")
    p.finish("DugoutKit")

    # The flat face of the fair pole faces home. The wire wing is on the
    # fair side of the foul line so that long flies can be judged on camera.
    p = Part()
    yel = "FFD33A"
    p.tube((0, 0, 0), (0, 16, 0), .122, .072, yel, sides=9)
    for x in [.279, .598, .917]:
        p.box((x, 9.95, 0), (.037, 11.94, .032), yel)
    for n in range(31):
        y = 3.95+n*.398
        p.box((.481, y, 0), (.929, .032, .036), yel)
    p.box((.288, 2.882, 0), (.818, 1.001, .213), "193D45")
    p.finish("FairPole")

    # Recessed pen with catch screens, a padded fence and a shade bench.
    p = Part()
    for side in (-1, 1):
        x = side*11.842
        for z in (-2, 0, 2):
            p.tube((x, 0, z), (x, 2.556, z), .047, .047, shade, sides=6)
            p.tube((x, 0, z), (x, .93, z), .087, .087, "215259", sides=6)
        p.box((x, 2.51, 0), (.12, .1, 4.061), steel)
        for j in range(21):
            p.box((x, 1.472, (j-10)*.194), (.023, 2.052, .018), steel)
        for j in range(11):
            p.box((x, .498+.2*j, 0), (.017, .017, 4), steel)
    for i in range(9):
        x = (i-4)*2.95
        p.tube((x, .018, 2.285), (x, 1.217, 2.285), .04, .04, shade, sides=6)
        if i < 8:
            p.box((x+1.475, .47, 2.285), (2.92, .89, .097), "245861")
            p.box((x+1.475, .077, 2.341), (2.92, .109, .025), "132C38")
    p.tube((-11.8, 1.198, 2.285), (11.8, 1.198, 2.285), .066, .066, "367579", sides=6)
    for i in (-2.72, 0, 2.72):
        p.box((i, 1.114, -3.07), (.099, 2.19, .1), shade)
        p.box((i, .226, -2.49), (.113, .41, .447), steel)
    p.box((0, .47, -2.49), (5.82, .11, .506), "A27050")
    p.box((0, 2.322, -2.609), (6, .183, 1.496), "234A59")
    p.box((0, 2.247, -1.861), (6, .055, .042), "ADBDCB")
    p.finish("PenKit")


baselines()
seat()
for i in range(10):
    fan(i)
for i in range(3):
    distant(i)
architecture()
camera_bay()
suites()
bpy.ops.export_scene.gltf(filepath=str(OUT), export_format='GLB',
                          export_yup=True, export_materials='NONE', export_vertex_color='ACTIVE',
                          export_attributes=True,
                          export_cameras=False, export_lights=False, export_animations=False)
