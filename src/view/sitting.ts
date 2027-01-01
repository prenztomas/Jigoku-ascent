// Portraits for the talk box: the same three-dimensional people, photographed from close by.
import * as THREE from 'three';
import { Folk } from './folk';
import { isNamed, NAMED } from './townsfolk';
const done = new Map<string, string>();
export function sitting(gl: THREE.WebGLRenderer, look: string): string | null {
  if (!isNamed(look)) return null; const was = done.get(look); if (was) return was; const n = NAMED[look], W = 400, H = 300, S = 2, scene = new THREE.Scene(), f = new Folk(1), sun = new THREE.DirectionalLight('#ffe8cc', 2.3); sun.position.set(1.6, 2, 2.4); scene.add(f.root, sun, new THREE.HemisphereLight('#b0b0ee', '#4a3040', 1.6));
  f.add({ garb: f.garb({ ...n.g, right: undefined }), x: 0, z: 0, yaw: 0.32, act: n.act === 'drum' || n.act === 'umbrella' ? 'stand' : n.act }); f.all[0].blink = 9; f.all[0].t = 2; const cam = new THREE.PerspectiveCamera(22, W / H, 0.1, 10); const h = f.headOf(0); cam.position.set(0.02, h.y - 0.02, 1.9 * h.k); cam.lookAt(0.02, h.y - 0.075 * h.k, 0); f.update(1 / 60, { x: 0.35, y: 0, z: 2, fast: 0, loud: false }, cam.position, new THREE.Vector3(0, 0, -1));
  const rt = new THREE.WebGLRenderTarget(W * S, H * S, { samples: 4 }), back = gl.getRenderTarget(), col = gl.getClearColor(new THREE.Color()), al = gl.getClearAlpha(), sh = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; gl.setRenderTarget(rt); gl.setClearColor('#000000', 1); gl.clear(); gl.render(scene, cam); const px = new Uint8Array(W * S * H * S * 4); gl.readRenderTargetPixels(rt, 0, 0, W * S, H * S, px); gl.setRenderTarget(back); gl.setClearColor(col, al); gl.shadowMap.autoUpdate = sh; rt.dispose(); f.dispose();
  // people leave no alpha behind, so whatever is see-through here is somebody
  const e = document.createElement('canvas'); e.width = W * S; e.height = H * S; const c = e.getContext('2d')!, im = c.createImageData(W * S, H * S), up = (v: number) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); for (let y = 0; y < H * S; y++) for (let x = 0; x < W * S; x++) { const i = (y * W * S + x) * 4, j = ((H * S - 1 - y) * W * S + x) * 4, a = (255 - px[j + 3]) / 255; if (a <= 0) continue; for (let k = 0; k < 3; k++) im.data[i + k] = up(Math.min(1, px[j + k] / 255 / a)); im.data[i + 3] = a * 255; } c.putImageData(im, 0, 0);
  const o = document.createElement('canvas'); o.width = W; o.height = H; o.getContext('2d')!.drawImage(e, 0, 0, W, H); const url = o.toDataURL(); done.set(look, url); return url;
}
