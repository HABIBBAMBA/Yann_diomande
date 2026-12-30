"""
Script Blender (bpy) — Génère et exporte un maillot 3D couture biseauté
pour Yan Diomandé au format `public/models/jersey.glb` avec maillage haute résolution.

Usage (en local avec Blender installé) :
    blender --background --python scripts/blender/yan_atelier_jersey.py

Crée une géométrie subdivisée/biseautée propre avec matériau Principled BSDF
(tissu micro-tissé + sheen + col or brossé), prête pour compression Draco.
"""
import math
import os

try:
    import bpy
except ImportError:
    raise SystemExit("Ce script doit être exécuté depuis Blender : blender --background --python scripts/blender/yan_atelier_jersey.py")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def create_principled_material(name, color, roughness=0.78, metallic=0.0, sheen=0.45):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    return mat


def create_jersey_mesh():
    verts = [
        (-0.56, -0.14, -0.92), (0.56, -0.14, -0.92),
        (0.58, -0.14, 0.12), (0.68, -0.14, 0.62),
        (1.16, -0.12, 0.36), (1.28, -0.12, 0.58),
        (0.68, -0.12, 0.96), (0.28, -0.12, 1.00),
        (0.0, -0.12, 0.78),
        (-0.28, -0.12, 1.00), (-0.68, -0.12, 0.96),
        (-1.28, -0.12, 0.58), (-1.16, -0.12, 0.36),
        (-0.68, -0.14, 0.62), (-0.58, -0.14, 0.12),
    ]
    faces = [list(range(len(verts)))]

    mesh = bpy.data.meshes.new("JerseyMesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()

    obj = bpy.data.objects.new("Jersey", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    # Épaisseur + biseau + subdivision pour une finition couture Blender
    sol = obj.modifiers.new("Solidify", type="SOLIDIFY")
    sol.thickness = 0.24
    sol.offset = 0.0

    bev = obj.modifiers.new("Bevel", type="BEVEL")
    bev.width = 0.045
    bev.segments = 4

    sub = obj.modifiers.new("Subsurf", type="SUBSURF")
    sub.levels = 2
    sub.render_levels = 2

    bpy.ops.object.modifier_apply(modifier="Solidify")
    bpy.ops.object.modifier_apply(modifier="Bevel")
    bpy.ops.object.modifier_apply(modifier="Subsurf")
    bpy.ops.object.shade_smooth()

    mat = create_principled_material("JerseyFabric", (0.98, 0.98, 0.97), roughness=0.80, sheen=0.55)
    obj.data.materials.append(mat)
    return obj


def main():
    clear_scene()
    create_jersey_mesh()

    out_dir = os.path.join(os.getcwd(), "public", "models")
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "jersey.glb")

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_apply=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    print(f"Export réussi : {out_path}")


if __name__ == "__main__":
    main()
