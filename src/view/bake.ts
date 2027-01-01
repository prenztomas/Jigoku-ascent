// Scenery is built from hundreds of small boxes. Everything that never moves and looks alike is poured into one shape, so a phone draws it in one go.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/** keep: leave these, and what is in them, as they are */
export function bake<T extends THREE.Object3D>(root: T, keep: (o: THREE.Object3D) => boolean = () => false): T {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), heaps = new Map<string, { m: THREE.Material; cast: boolean; get: boolean; geo: THREE.BufferGeometry[]; from: THREE.Mesh[] }>();
  const walk = (o: THREE.Object3D) => {
    if (o !== root && (keep(o) || !o.visible)) return; o.children.forEach(walk); if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || o instanceof THREE.SkinnedMesh || Array.isArray(o.material) || o.name || o.children.length || o.renderOrder || o.matrixWorld.determinant() < 0) return; const m = o.material as THREE.MeshStandardMaterial;
    if (!(m instanceof THREE.MeshStandardMaterial || (m as unknown) instanceof THREE.MeshBasicMaterial) || m.transparent || !m.userData.wear && Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) return;
    const key = [m.type, m.userData.wear, m.color.getHexString(), m.color.r + m.color.g, m.map?.uuid, m.emissive?.getHexString(), m.emissiveMap?.uuid, m.emissive ? m.emissiveIntensity : 0, m.roughness, m.metalness, m.side, m.flatShading, m.fog, o.castShadow, o.receiveShadow].join();
    let g = o.geometry.clone(); if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const h = heaps.get(key) ?? { m, cast: o.castShadow, get: o.receiveShadow, geo: [], from: [] }; h.geo.push(g); h.from.push(o); heaps.set(key, h);
  }; walk(root);
  for (const h of heaps.values()) { if (h.geo.length < 2) continue; const g = mergeGeometries(h.geo); if (!g) continue; for (const o of h.from) o.removeFromParent(); const one = new THREE.Mesh(g, h.m); one.castShadow = h.cast; one.receiveShadow = h.get; root.add(one); }
  return root;
}
