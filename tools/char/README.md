# Rebuilding Kaouma
Unpack `makehuman-cc0-data.tar.gz` here so `tools/char/data/` exists (MakeHuman base body, CC0). It is large, so it is kept outside this repository; the game itself doesn't need it.
Python 3.13 with `bpy==5.3.1 pygarment scipy pillow`, plus a checkout of github.com/maria-korosteleva/GarmentCode.
1. `python patterns.py <GarmentCode folder>` cuts the sewing patterns
2. `python garments.py` drapes them on the body (its preview render writes to /tmp/w)
3. `python char.py blend` builds the model into `src/view/models/kaouma.ts` and saves `kaouma.blend`
