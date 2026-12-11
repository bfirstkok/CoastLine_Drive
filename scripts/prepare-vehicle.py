"""Stage a licensed M3 G80 mesh. Run inside Blender with --disable-autoexec."""

import argparse
from hashlib import file_digest
import json
from math import atan2, pi
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from time import perf_counter

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
LIVE = (ROOT / "dist").resolve()
CORNER_NAMES = ("FL", "FR", "RL", "RR")
BODY_PARTS = ("body", "glass", "interior", "headlights", "taillights")
WHEEL_PARTS = ("tire", "rim", "disc", "caliper")
WHEELBASE = 2.857
TARGET_SPEC_M = {
    "length_m": 4.803,
    "body_width_m": 1.887,
    "width_with_mirrors_m": 2.068,
    "height_m": 1.433,
    "wheelbase_m": WHEELBASE,
}
PROFILES = (
    ("high", 4096, 0.96, 260000, "0.002"),
    ("medium", 2048, 0.65, 130000, "0.005"),
    ("low", 2048, 0.43, 60000, "0.010"),
)


def args():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path, help=".blend, .fbx, .gltf or .glb file")
    parser.add_argument("--manifest", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path, help="review directory outside dist")
    parser.add_argument("--skip-renders", action="store_true")
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1:])


def digest(path):
    with path.open("rb") as stream:
        return file_digest(stream, "sha256").hexdigest()


def validate_input(source, out, manifest):
    if not source.is_file() or source.suffix.lower() not in {".blend", ".fbx", ".gltf", ".glb"}:
        raise ValueError("Supply an existing .blend, .fbx, .gltf or .glb file.")
    if source.is_relative_to(LIVE) or out.is_relative_to(LIVE):
        raise ValueError("Use a separate source and review directory outside dist.")
    if out.exists() and (not out.is_dir() or any(out.iterdir())):
        raise ValueError("Choose an empty output directory to avoid mixing reviewed assets.")
    for legacy in (LIVE / "assets" / "vehicles").glob("*.glb"):
        if legacy.stat().st_size == source.stat().st_size and digest(legacy) == digest(source):
            raise ValueError("The input matches a legacy CoastLine Drive GLB.")
    if source.suffix.lower() == ".glb":
        with source.open("rb") as stream:
            header = stream.read(20)
            if header[:4] != b"glTF":
                raise ValueError("Invalid GLB header.")
            metadata = stream.read(int.from_bytes(header[12:16], "little"))
        if b"Coastline Drive original model" in metadata:
            raise ValueError("Legacy procedural provenance found in the input GLB.")
    rights = manifest.get("rights", {})
    fields = ("source_url", "author", "license", "license_url", "redistribution_basis")
    if not all(isinstance(rights.get(k), str) and rights[k].strip() for k in fields):
        raise ValueError("Manifest needs author, source, license, license URL and redistribution evidence.")
    if not all(rights[k].startswith("https://") for k in ("source_url", "license_url")):
        raise ValueError("Source and license must point to their HTTPS documentation.")
    if any(term in rights["license"].lower() for term in ("editorial", "personal use", "unknown")):
        raise ValueError("The declared license does not establish redistribution for this game.")
    if manifest.get("forward") not in {"+X", "-X", "+Y", "-Y"}:
        raise ValueError("Declare the source's forward direction in Blender's XY plane.")


def load_source(path):
    if path.suffix.lower() == ".blend":
        bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        if path.suffix.lower() == ".fbx":
            bpy.ops.import_scene.fbx(filepath=str(path))
        else:
            bpy.ops.import_scene.gltf(filepath=str(path))


def select_parts(manifest):
    parts = {}
    used = set()
    vehicle = manifest.get("parts", {})
    wheels = manifest.get("wheels", {})
    inputs = {name: vehicle.get(name) for name in BODY_PARTS}
    inputs.update({f"{name}_{corner}": wheels.get(corner, {}).get(name)
                   for corner in CORNER_NAMES for name in WHEEL_PARTS})
    for role, names in inputs.items():
        if not isinstance(names, list) or not names:
            raise ValueError(f"Map existing mesh objects to {role}.")
        parts[role] = []
        for name in names:
            obj = bpy.context.scene.objects.get(name)
            if obj is None or obj.type != "MESH" or name in used:
                raise ValueError(f"Missing, non-mesh, or duplicate object in {role}: {name}")
            used.add(name)
            parts[role].append(obj)
    return parts


def bounds(objects, transform, graph):
    points = [transform @ obj.matrix_world @ Vector(corner)
              for source in objects for obj in [source.evaluated_get(graph)] for corner in obj.bound_box]
    if not points:
        raise ValueError("An assigned role has no bounds.")
    return (Vector(tuple(min(p[i] for p in points) for i in range(3))),
            Vector(tuple(max(p[i] for p in points) for i in range(3))))


def stage_meshes(parts, forward, rights):
    scene = bpy.context.scene
    original = tuple(scene.objects)
    graph = bpy.context.evaluated_depsgraph_get()
    direction = {"+X": (1, 0), "-X": (-1, 0), "+Y": (0, 1), "-Y": (0, -1)}[forward]
    rotation = Matrix.Rotation(-pi / 2 - atan2(direction[1], direction[0]), 4, "Z")
    tires = {corner: bounds(parts[f"tire_{corner}"], rotation, graph) for corner in CORNER_NAMES}
    centers = {corner: (interval[0] + interval[1]) / 2 for corner, interval in tires.items()}
    front_center = (centers["FL"] + centers["FR"]) / 2
    rear_center = (centers["RL"] + centers["RR"]) / 2
    span = rear_center.y - front_center.y
    if span <= 0 or any(centers[l].x <= centers[r].x for l, r in (("FL", "FR"), ("RL", "RR"))):
        raise ValueError("Wheel mapping and forward direction must agree with +X left and -Y forward.")
    ratio = WHEELBASE / span
    mid = (front_center + rear_center) / 2
    ground = sum(interval[0].z for interval in tires.values()) / 4
    offset = Vector((-mid.x * ratio, -mid.y * ratio, -ground * ratio))
    normal = Matrix.Translation(offset) @ Matrix.Scale(ratio, 4) @ rotation
    contacts = {corner: (interval[0].z - ground) * ratio for corner, interval in tires.items()}
    if max(abs(z) for z in contacts.values()) > .035:
        raise ValueError("The four tire contact heights differ by too much for a road-ready rig.")

    collection = bpy.data.collections.new("M3 Review Meshes")
    scene.collection.children.link(collection)

    def empty(name, parent=None, at=None):
        obj = bpy.data.objects.new(name, None)
        collection.objects.link(obj)
        obj.parent = parent
        if at is not None:
            obj.location = at
        return obj

    vehicle = empty("Vehicle")
    vehicle["source"] = rights["source_url"]
    vehicle["license"] = rights["license"]
    vehicle["author"] = rights["author"]
    vehicle["preserve_clearance"] = True
    body = empty("VehicleShell", vehicle)

    def copy_parts(role, parent, center=None):
        for source in parts[role]:
            evaluated = source.evaluated_get(graph)
            mesh = bpy.data.meshes.new_from_object(evaluated, preserve_all_data_layers=True, depsgraph=graph)
            if not mesh.polygons:
                raise ValueError(f"{source.name} has no mesh faces.")
            matrix = normal @ evaluated.matrix_world
            if center is not None:
                matrix = Matrix.Translation(-center) @ matrix
            mesh.transform(matrix)
            obj = bpy.data.objects.new(f"{role}__{source.name}", mesh)
            collection.objects.link(obj)
            obj.parent = parent

    for role in BODY_PARTS:
        copy_parts(role, body)
    for corner in CORNER_NAMES:
        position = centers[corner] * ratio + offset
        axle = empty(f"Axle_{corner}", vehicle, position)
        wheel = empty(f"Wheel_{corner}", axle)
        for role in ("tire", "rim", "disc"):
            copy_parts(f"{role}_{corner}", wheel, position)
        copy_parts(f"caliper_{corner}", axle, position)

    for obj in original:
        bpy.data.objects.remove(obj, do_unlink=True)
    # Original object names may have collided with the canonical axle names.
    for obj in collection.objects:
        if obj.type == "EMPTY":
            obj.name = obj.name.split(".")[0]
    bpy.context.view_layer.update()
    return collection, contacts


def optimize(collection, out, source_triangles):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in collection.objects:
        obj.select_set(True)
    packer = ROOT / "node_modules" / "gltfpack" / "cli.js"
    if not packer.is_file():
        raise RuntimeError("Install the project's npm dependencies before optimizing.")
    images = [im for im in bpy.data.images if im.users and im.source in {"FILE", "GENERATED"}
              and im.size[0] and im.size[1]]
    sizes = {im.name: list(im.size) for im in images}
    exports = {}
    with TemporaryDirectory(prefix="coastline-m3-") as directory:
        raw = Path(directory) / "source.glb"
        for tier, limit, base_ratio, max_tris, error in PROFILES:
            for im in images:
                width, height = im.size
                if max(width, height) > limit:
                    scale = limit / max(width, height)
                    im.scale(max(1, round(width * scale)), max(1, round(height * scale)))
            bpy.ops.export_scene.gltf(filepath=str(raw), export_format="GLB", use_selection=True,
                                      export_extras=True, export_yup=True, export_animations=False,
                                      export_image_format="WEBP", export_image_quality=88)
            ratio = min(base_ratio, max_tris / max(1, source_triangles))
            output = out / f"m3-g80-{tier}.glb"
            command = ["node", str(packer), "-i", str(raw), "-o", str(output),
                       "-cc", "-ce", "ext", "-kn", "-km", "-ke", "-kv", "-vp", "15",
                       "-vn", "10", "-si", f"{ratio:.4f}", "-se", error, "-slb"]
            subprocess.run(command, check=True)
            exports[tier] = {"file": output.name, "bytes": output.stat().st_size,
                             "texture_limit": limit, "simplify_ratio": round(ratio, 4),
                             "sha256": digest(output)}
    return exports, sizes


def render_views(out):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 750
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    world = bpy.data.worlds.new("Review Studio")
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (.075, .084, .10, 1)
    background.inputs["Strength"].default_value = .45
    for label, pos, energy in (("Key", (-3, -4, 5), 1000), ("Rim", (3, 4, 4), 850)):
        light = bpy.data.lights.new(label, "AREA")
        light.energy = energy
        light.size = 4.0
        item = bpy.data.objects.new(label, light)
        scene.collection.objects.link(item)
        item.location = pos
        item.rotation_euler = (Vector((0, 0, .7)) - item.location).to_track_quat("-Z", "Y").to_euler()
    camera_data = bpy.data.cameras.new("Review Camera")
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 5.75
    camera = bpy.data.objects.new("Review Camera", camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    views = {"front": (0, -8, .74), "rear": (0, 8, .74),
             "side": (8, 0, .74), "45-degrees": (4.4, -4.6, 1.85)}
    for view, pos in views.items():
        if view == "45-degrees":
            camera_data.type = "PERSP"
            camera_data.lens = 52.0
        else:
            camera_data.type = "ORTHO"
            camera_data.ortho_scale = 5.75
        camera.location = pos
        camera.rotation_euler = (Vector((0, 0, .72)) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(out / (view + ".png"))
        bpy.ops.render.render(write_still=True)


def main():
    start = perf_counter()
    opt = args()
    source = opt.source.resolve()
    out = opt.out.resolve()
    manifest = json.loads(opt.manifest.read_text(encoding="utf-8-sig"))
    validate_input(source, out, manifest)
    load_source(source)
    collection, contacts = stage_meshes(select_parts(manifest), manifest["forward"], manifest["rights"])
    meshes = [obj for obj in collection.objects if obj.type == "MESH"]
    low, high = bounds(meshes, Matrix.Identity(4), bpy.context.evaluated_depsgraph_get())
    for obj in meshes:
        obj.data.calc_loop_triangles()
    source_triangles = sum(len(obj.data.loop_triangles) for obj in meshes)
    out.mkdir(parents=True, exist_ok=True)
    # Render the original texture sizes before the image downsampling used for the exports.
    if not opt.skip_renders:
        render_views(out)
    exports, textures = optimize(collection, out, source_triangles)
    size_xyz = [round(v, 4) for v in (high - low)]
    report = {
        "state": "staged_for_review",
        "source_sha256": digest(source),
        "rights": manifest["rights"],
        "normalized_size_m_xyz": size_xyz,
        "target_spec_m": TARGET_SPEC_M,
        "dimension_deltas_m": {
            "length_m": round(size_xyz[1] - TARGET_SPEC_M["length_m"], 4),
            "width_vs_body_m": round(size_xyz[0] - TARGET_SPEC_M["body_width_m"], 4),
            "width_vs_mirrors_m": round(size_xyz[0] - TARGET_SPEC_M["width_with_mirrors_m"], 4),
            "height_m": round(size_xyz[2] - TARGET_SPEC_M["height_m"], 4),
        },
        "wheelbase_m": WHEELBASE,
        "tire_contact_offsets_m": contacts,
        "source_triangles": source_triangles,
        "source_texture_sizes": textures,
        "exports": exports,
        "rendered_angles": [] if opt.skip_renders else ["front", "rear", "side", "45-degrees"],
        "preparation_seconds": round(perf_counter() - start, 2),
    }
    (out / "review.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Staged for review: {out}")


if __name__ == "__main__":
    main()

