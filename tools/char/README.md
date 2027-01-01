# Rebuilding Kaouma
Unpack `makehuman-cc0-data.tar.gz` here so `tools/char/data/` exists (MakeHuman base body, CC0). It is large, so it is kept outside this repository; the game itself doesn't need it.
Python 3.13 with `bpy==5.3.1 pygarment scipy pillow`, plus a checkout of github.com/maria-korosteleva/GarmentCode.
1. `python patterns.py <GarmentCode folder>` cuts the sewing patterns
2. `python garments.py` drapes them on the body (its preview render writes to /tmp/w)
3. `python char.py blend` builds the model into `src/view/models/kaouma.ts` and saves `kaouma.blend`

## Nishoto
1. `nishoto_garments.py` drapes his trousers and jacket (about 20 s) into `patterns/nishoto-draped.pkl`.
2. `nishoto.py` builds the body, face, clothes, guns and hair and writes `src/view/models/nishoto.ts`. `nishoto.py blend` also saves a Blender file.
He uses the same skeleton as Kaouma. `new Character(..., who = 1)` turns on his skin, stubble, leather and badges; `arm(true)` moves the guns from hips to hands.

## Skill icons
Start `npx vite --port 5199`, then `node tools/icons.mjs [id ...]`. Poses, cameras and brushwork are in `tools/icons.json`; painting is in `tools/iconart.ts`.

## The hellspawn guards
`python tools/char/oni.py genba|dobu|hibachi` (6 s each, `clay` as a second word also renders /tmp/w/clay-*.png). Needs `pip install bpy scipy pillow` and the unpacked data folder. Shapes in `oni_shape.py`, drawn on Goro's frame. Weapons, poses and swings are in `src/view/onis.ts`.

## The Kaimaren
`python shizue.py` (on Cecilia's body, through the Bridge Bride's kimono in hashi.py), `python gang.py ito` and `python gang.py kaimaren` (on Agario's body, gang_shape.py), about 6 s each, `clay` for a grey picture. Rin is Ren's model recoloured when it loads (`pink` in src/view/gang.ts). Look numbers 14 Shizue, 15 Ito, 16 Kaimaren.
