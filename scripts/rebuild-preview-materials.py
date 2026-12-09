"""Rebuild compact offline PBR maps. Developer-only: Python 3, pillow, numpy and curl.
Run from the repository root. Upstream 1K JPEGs and CC0 license are from Poly Haven;
their API MD5 is checked before decoding. Data maps are not passed through sRGB.
"""
import concurrent.futures
import hashlib
import io
import json
import pathlib
import subprocess

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[1] / "public/render-assets"
ASSETS = {"floor": "wood_floor", "wood": "oak_veneer_01", "tile": "floor_tiles_08",
          "fabric": "rough_linen", "paint": "white_plaster_02", "stone": "marble_01"}
SLOTS = {"color": "Diffuse", "normal": "nor_gl", "roughness": "Rough"}
EDGE = 512

def fetch(url):
    return subprocess.check_output(["curl", "--fail", "--silent", "--show-error",
                                    "--location", "--retry", "2", "--max-time", "60", url])

def make(kind, slot, entry):
    raw = fetch(entry["url"])
    if hashlib.md5(raw).hexdigest() != entry["md5"]:
        raise ValueError("Upstream MD5 mismatch: " + entry["url"])
    src = Image.open(io.BytesIO(raw)).convert("RGB")
    edge = EDGE if slot == "color" else 256
    size = tuple(max(1, round(edge * a / max(src.size))) for a in src.size)
    # Filter albedo in linear light and average tangent vectors before renormalising.
    a = np.asarray(src, dtype=np.float32) / 255
    if slot == "color":
        a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
    elif slot == "normal":
        a = a * 2 - 1
    elif slot == "roughness":
        a = a[:, :, :1]
    a = np.stack([np.asarray(Image.fromarray(ch).resize(size, Image.Resampling.BOX))
                  for ch in np.moveaxis(a, 2, 0)], axis=2)
    if slot == "color":
        a = np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(0, a)**(1/2.4) - .055)
    elif slot == "normal":
        a = a / np.maximum(np.linalg.norm(a, axis=2, keepdims=True), 1e-6) * .5 + .5
    out = Image.fromarray((np.clip(a.squeeze(), 0, 1) * 255 + .5).astype("uint8"))
    name = "core-" + kind + "-" + slot + ".webp"
    # Lossless vectors avoid chroma subsampling of tangent-space components.
    out.save(ROOT / name, format="WEBP", lossless=slot != "color", quality=88, method=6)
    return {"file": name, "size": list(size), "bytes": (ROOT/name).stat().st_size,
            "sha256": hashlib.sha256((ROOT/name).read_bytes()).hexdigest(),
            "upstreamUrl": entry["url"], "upstreamMd5": entry["md5"]}

def main():
    ROOT.mkdir(parents=True, exist_ok=True)
    sources = {"license": "CC0-1.0", "licenseUrl": "https://polyhaven.com/license",
               "materials": {}}
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        jobs = []
        for kind, slug in ASSETS.items():
            info = json.loads(fetch("https://api.polyhaven.com/files/" + slug))
            sources["materials"][kind] = {"id": slug, "page": "https://polyhaven.com/a/" + slug,
                                          "maps": {}}
            for slot, key in SLOTS.items():
                jobs.append((kind, slot, pool.submit(make, kind, slot, info[key]["1k"]["jpg"])))
        for kind, slot, job in jobs:
            sources["materials"][kind]["maps"][slot] = job.result()
    (ROOT/"core-sources.json").write_text(json.dumps(sources, indent=2) + "\n")

if __name__ == "__main__":
    main()
