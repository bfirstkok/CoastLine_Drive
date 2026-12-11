# CoastLine Drive asset credits

## Vehicles

### BMW M3 Competition (2021 · G80)

| Packaged files | Source | Author | License | Modifications |
| --- | --- | --- | --- | --- |
| `dist/assets/vehicles/m3-g80-high.glb`, `dist/assets/vehicles/m3-g80-medium.glb`, `dist/assets/vehicles/m3-g80-low.glb` | [BMW M3 Competition G80, Sketchfab](https://sketchfab.com/3d-models/bmw-m3-competition-g80-0550ac4d2a3846b3bb75370eb8ef84c1) | [SLB (`Sloftm_Carz`)](https://sketchfab.com/SLBofficial) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Separated wheel assemblies (tires, rims, discs, calipers), cabin glass, headlights/taillights, and interior in Blender 4.5.3 LTS; normalized to 2.857 m wheelbase; refined PBR clearcoat/glass materials; generated High/Medium/Low LODs with Meshopt + WebP compression via `scripts/prepare-vehicle.py`. |

### Other 22 Roster Vehicles

The remaining 22 standard GLBs (`m5.glb`, `x1.glb`, ..., `pista.glb`) remain the existing project-authored GLBs baked from the previous procedural mesh generator so the full 23-car roster stays playable while awaiting individually licensed 3D assets. The procedural build command has been removed. See [M3 asset review](docs/m3-asset-review.md) for the G80 verification record and import workflow.

## Lighting

| Packaged file | Source | License |
| --- | --- | --- |
| `dist/assets/lighting/sunset.hdr` | [Kloppenheim 06 (Pure Sky), Poly Haven](https://polyhaven.com/a/kloppenheim_06_puresky) | [CC0](https://polyhaven.com/license) |
| `dist/assets/lighting/studio.hdr` | [Studio Small 03 by Greg Zaal, Poly Haven](https://polyhaven.com/a/studio_small_03) | [CC0](https://polyhaven.com/license) |

Both files are the 1K HDR editions. Detail textures for paint and carbon fiber are created by the project. The existing garage artwork is project-created raster art.
