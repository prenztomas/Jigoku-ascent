// C3. Inside the grill house: a round clay belly of a room, smoke under the ceiling, and one big table that is half grill and half pot.
import * as THREE from 'three';
import { Kit } from './kit';
import { Land } from '../world/land';
import { FAT } from './fatfolk';
import { jar, crate } from './city3';
import { larder } from './fields3';
import { crowd, type Made } from './lands';
import { GRILL_AT, POT_AT, SEATS, TABLE } from '../world/seats3';
const { sin, cos, PI } = Math, TAU = PI * 2;
export function grillhouse(): Made {
  const L = new Land([-8.5, 8.5], [-7.5, 6]); L.hill = () => 0; L.yards = [{ x: 0, z: 0, w: 7 }]; const k = Object.assign(new Kit(L), { firm: true }); k.ground(34, 32, () => '#7a5636', ['planks', 'planks', () => 0]);
  // the wall bulges and leans in; the front is open, because that is where we look in from
  const prof = ([[9.4, 0], [9.9, 1.4], [9.5, 3.4], [8.0, 5.4], [5.2, 7.0], [1.6, 7.9], [0.9, 8.0]] as [number, number][]).map(([a, b]) => new THREE.Vector2(a, b)), g = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(20).reverse(), 40, 0.85, TAU - 1.7); k.add(g, '#c08c54', 0, 0, -0.5, { skin: 'plaster' });
  for (let i = 0; i < 9; i++) { const a = 1.25 + i * (TAU - 2.5) / 8, x = sin(a) * 9.3, z = -0.5 + cos(a) * 9.3; k.at(x, 0, z, a + PI, () => { if (i % 2) { k.add(new THREE.CircleGeometry(0.85, 18), '#ffb648', 0, 2.5, 0.16, { skin: 'shoji' }, 'glow', 0.9); k.add(new THREE.TorusGeometry(0.88, 0.12, 7, 20), '#5a3420', 0, 2.5, 0.16); for (const r of [0.05, 1.6]) k.box(1.7, 0.07, 0.08, 0, 2.5, 0.2, '#5a3420', { rz: r }); } else { k.box(0.4, 5.2, 0.4, 0, 2.6, 0.2, '#6a4024', { skin: 'beam', rz: k.r(0.05, -0.05) }); k.lantern(0, 3.4, 0.75, i % 4 ? '#ffb040' : '#ff8a38', 1.5, i % 4 ? 5 : 0); } }); }
  for (let i = 0; i < 5; i++) { const x = -5 + i * 2.5; k.rope([x - 1, 5.6, -7.2], [x + 0.6, 6.3, 2], 0.16, '#5a3822'); } larder(k, [-7, 4.9, -4.6], [7, 4.9, -4.6], 17, 0.6); larder(k, [-6.4, 5.0, -2.6], [6.4, 5.2, -2.8], 14, 0.5);
  k.words('おかわり', 2.6, 0.8, 0, 3.9, -8.9, '#5a2414', '#ffd98a', { rz: -0.03 }); k.words('食べ放題', 1.0, 2.4, -3.2, 3.2, -8.5, '#efdcae', '#7a2418', { ry: 0.36 }); k.words('無限', 1.0, 1.6, 3.2, 3.4, -8.5, '#efdcae', '#7a2418', { ry: -0.36 });
  // the table
  const t = new THREE.CylinderGeometry(1, 0.97, 0.13, 44); t.scale(TABLE.rx, 1, TABLE.rz); k.add(t, '#8a5430', TABLE.x, TABLE.y - 0.065, TABLE.z, { skin: 'planks' }); const e = new THREE.TorusGeometry(1, 0.035, 7, 50).rotateX(PI / 2); e.scale(TABLE.rx, 1.4, TABLE.rz); k.add(e, '#5a3420', TABLE.x, TABLE.y - 0.06, TABLE.z); for (const [x, z] of [[-1.3, -1.25], [1.3, -1.25]]) k.tube(0.3, 0.42, 0.76, x, 0.38, z, '#6a4024', { skin: 'bark' }, 12);
  { const { x, z, rx, rz } = GRILL_AT, r = new THREE.CylinderGeometry(1, 0.9, 0.1, 32); r.scale(rx * 1.1, 1, rz * 1.14); k.add(r, '#3a2c28', x, TABLE.y + 0.02, z, { skin: 'iron' }); const c = new THREE.CircleGeometry(1, 30).rotateX(-PI / 2); c.scale(rx, 1, rz); k.add(c, '#ff6a20', x, TABLE.y + 0.074, z, {}, 'glow', 1.1); for (let i = 0; i < 11; i++) { const u = (i - 5) / 5.6, w = Math.sqrt(1 - u * u) * rz * 2; k.box(0.022, 0.02, w, x + u * rx, TABLE.y + 0.085, z, '#2a2220'); } k.steam(x, TABLE.y + 0.5, z, 0.5, '#e8d8c0'); k.halo(x, TABLE.y + 0.2, z, 1.7, '#ff7a30', 0.3); }
  { const { x, z, rx, rz } = POT_AT, r = new THREE.TorusGeometry(1, 0.09, 8, 34).rotateX(PI / 2); r.scale(rx * 1.05, 1, rz * 1.08); k.add(r, '#6a5a50', x, TABLE.y + 0.07, z, { skin: 'iron' }); const c = new THREE.CircleGeometry(1, 30).rotateX(-PI / 2); c.scale(rx, 1, rz); k.add(c, '#d88a34', x, TABLE.y + 0.075, z); for (let i = 0; i < 12; i++) { const a = i * 2.4, q = 0.2 + (i % 4) * 0.2; k.add(new THREE.SphereGeometry(0.02 + (i % 3) * 0.008, 7, 5), '#f4c870', x + cos(a) * q * rx, TABLE.y + 0.08, z + sin(a) * q * rz); } k.steam(x, TABLE.y + 0.5, z, 0.5, '#fff0d8'); }
  for (const [, x, z] of SEATS) k.tube(0.27, 0.24, 0.5, x, 0.25, z, '#7a4a2a', { skin: 'bark' }, 12); k.tube(0.42, 0.6, 1.1, 0, 5.4, -1.3, '#5a4a40', { skin: 'iron' }, 14); k.tube(0.3, 0.3, 3, 0, 7, -1.3, '#4a3c34', { skin: 'iron' }, 12); k.halo(0, 3.2, -1.2, 5, '#ffb060', 0.22, 6);
  // the neighbours
  for (const [x, z] of [[-4.9, -4.5], [4.9, -4.5], [-6.2, -0.6], [6.4, -0.8]]) { k.tube(0.95, 0.9, 0.1, x, 0.74, z, '#7a4a2a', { skin: 'planks' }, 22); k.tube(0.16, 0.3, 0.7, x, 0.35, z, '#5a3822', {}, 9); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.2 + (i % 3) * 0.24; if (i % 3) k.tube(0.13, 0.09, 0.03 + (i % 4) * 0.05, x + cos(a) * q, 0.82 + (i % 4) * 0.025, z + sin(a) * q, '#efe4c8', {}, 11); else { const m = new THREE.SphereGeometry(0.15, 9, 7); m.scale(1.3, 0.8, 1); k.add(m, '#a8582c', x + cos(a) * q, 0.9, z + sin(a) * q); } } k.steam(x, 1.3, z, 0.4, '#f0e0c0'); }
  for (const s of [-1, 1]) { jar(k, s * 7.6, 0, -3.4, 0.7, '#a8843c'); jar(k, s * 7.9, 0, -2.2, 0.5, '#8a4a2c'); crate(k, s * 7.4, 0, 1.4, s > 0 ? 1 : 3); crate(k, s * 2.6, 0, -7.6, s > 0 ? 2 : 0); }
  const f = crowd(k, { who: FAT, stay: [[-4.9, -5.7, -0.2, 'eat'], [-6.1, -4.5, 1.4, 'laugh'], [-3.7, -5.0, -0.9, 'eat'], [4.6, -5.8, 0.2, 'eat'], [3.7, -5.0, 0.9, 'talk'], [-7.3, -1.2, 1.3, 'eat'], [-5.9, -1.8, 0.2, 'eat'], [7.4, -1.4, -1.3, 'eat'], [5.9, -2.0, 0, 'laugh'], [0.4, -6.9, 0, 'offer']], go: 0, spots: [] });
  return { land: L, root: k.done(), lamps: k.lamps, folk: f };
}
