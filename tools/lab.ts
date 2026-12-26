import * as THREE from 'three'; import { Character, unpack } from '../src/view/character'; import { Post } from '../src/view/post'; import K from '../src/view/models/kaouma'; import D from '../src/view/models/dummy'; import { kaoumaFace, nohFace, kaimaFace, SHAPE, KAIMA_SHAPE, type Mood, type KaimaMood } from '../src/view/faces'; import { P, poseFor } from '../src/view/poses';
await unpack(K, D);
const c = document.getElementById('c') as HTMLCanvasElement, gl = new THREE.WebGLRenderer({ canvas: c, antialias: false }); gl.setSize(1920, 1080, false); gl.shadowMap.enabled = true; gl.toneMapping = THREE.NoToneMapping; gl.autoClear = false;
const post = new Post(gl); post.size(1920, 1080); post.fin.uniforms.wood.value = 0; const s = new THREE.Scene(); s.background = new THREE.Color('#12262c');
const cam = new THREE.PerspectiveCamera(28, 16 / 9, .1, 60);
s.add(new THREE.HemisphereLight('#6fa9b8', '#1a1420', 1.1)); const k = new THREE.DirectionalLight('#ffd9a8', 2.6); k.position.set(3, 5, 5); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.camera.left = -4; k.shadow.camera.right = 4; k.shadow.camera.top = 4; k.shadow.camera.bottom = -4; k.shadow.bias = -.0008; k.shadow.normalBias = .02; s.add(k);
const f = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: '#2b3a40' })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f);
const face = kaoumaFace('calm');
(window as any).go = (view: string) => {
  const A = new Character('k', K, face), B = new Character('d', D, nohFace()); s.add(A.group, B.group);
  const T = P({ yaw: 0, cy: 0, cp: 0, lean: 0, ny: 0, np: 0, hy: .95, lx: .05, ly: 1.0, lz: -.55, rx: .05, ry: 1.0, rz: .55, fx: 0, fz: -.1, gx: 0, gz: .1 });
  const sets: any = { stance: [P({}), P({})], tpose: [T, T], back: [T, T], face: [P({}), P({})] };
  const [a, b] = sets[view]; for (let i = 0; i < 90; i++) { A.apply(a, 0, 0, 1 / 60); B.apply(b, 0, 0, 1 / 60); }
  A.group.position.x = -.8; B.group.position.x = .8; B.group.scale.x = -1;
  if (view === 'tpose') { A.group.rotation.y = B.group.rotation.y = -Math.PI / 2; B.group.scale.x = 1; } if (view === 'back') { A.group.rotation.y = B.group.rotation.y = Math.PI / 2; B.group.scale.x = 1; }
  if (view === 'face') { cam.position.set(.35, 1.5, 1.9); cam.lookAt(-.55, 1.42, 0); } else { cam.position.set(0, 1.2, 4.6); cam.lookAt(0, .95, 0); }
  post.render(s, cam); s.remove(A.group, B.group); return gl.info.render.triangles;
};
(window as any).ready = 1;

let A: Character | undefined;
(window as any).pose = (o: any) => { // {mv,t,pos,look,fov,face,turn,glow,aura}
  if (A) s.remove(A.group); A = new Character('k', K, kaoumaFace(o.face ?? 'calm'), kaimaFace(o.kf)); s.add(A.group); s.background = new THREE.Color(o.bg ?? (o.k ? '#2a1836' : '#1f3d42'));
  const st = o.mv ? 'move' : 'idle'; for (let i = 0; i < 60; i++) A.apply(poseFor(st, 0, 0, o.mv ?? '', 0, 0, 0, '', 0), 0, 0, 1 / 60, 0.2);
  for (let t = 0; t <= (o.t ?? 0); t++) A.apply(poseFor(st, t, 0, o.mv ?? '', 0, 0, 0, '', 0), 0, 0, 1 / 60, 0.2);
  A.group.rotation.y = o.turn ?? 0; if (o.k) { A.u.uKaima.value = o.k; A.u.uRim.value.set('#c85ad8'); A.u.uFlame.value = o.kf ? 0 : 1; A.flames.forEach(f => { f.visible = !o.kf; }); } if (o.glow) A.u.uGlow.value = o.glow; if (o.aura) A.u.uAura.value = o.aura;
  cam.fov = o.fov ?? 28; cam.updateProjectionMatrix(); cam.position.set(...(o.pos ?? [0, 1.15, 4.4]) as [number, number, number]); cam.lookAt(...(o.look ?? [0.1, .95, 0]) as [number, number, number]); A.express(kaoumaFace(o.face ?? 'calm'), o.kf ? KAIMA_SHAPE[o.kf as KaimaMood] : SHAPE[(o.face ?? 'calm') as Mood]); A.u.uFaceL.value.set(0.5, 0.62, 0.72).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), o.turn ?? 0); A.u.uOpen.value = o.open ?? 0; post.render(s, cam); return c.toDataURL('image/png');
};

const bl = new THREE.DirectionalLight('#58ffb0', 1.6); bl.position.set(-4, 3, -4); s.add(bl);
const f0 = (window as any).pose; (window as any).pose = (o: any) => { bl.color.set(o.k ? '#b04cff' : '#58ffb0'); f.material.color.set(o.floor ?? (o.k ? '#3a2a40' : '#2b3a40')); return f0(o); };
