import * as THREE from 'three';
import { Batch } from './build';
import type { Game } from './game';
import { damp } from './math';

/** A small goat with opinions. */
export function goat(g: Game, at: THREE.Vector3, target: () => THREE.Vector3 = () => g.player.pos) {
  const b = new Batch(), root = new THREE.Group();
  b.box(0.5, 0.46, 0.85, '#e8e0d0', { p: [0, 0.66, 0] }).box(0.46, 0.2, 0.3, '#8a6847', { p: [0, 0.83, -0.24] }).box(0.24, 0.42, 0.24, '#e8e0d0', { p: [0, 1, 0.46], r: [0.4, 0, 0] }).box(0.27, 0.27, 0.42, '#d9cdb8', { p: [0, 1.24, 0.66], r: [0.2, 0, 0] }).box(0.1, 0.18, 0.05, '#c9bda5', { p: [0, 1.03, 0.78] })
    .box(0.24, 0.07, 0.1, '#c9bda5', { p: [0.22, 1.28, 0.54], r: [0, 0, -0.4] }).box(0.24, 0.07, 0.1, '#c9bda5', { p: [-0.22, 1.28, 0.54], r: [0, 0, 0.4] }).box(0.1, 0.18, 0.08, '#e8e0d0', { p: [0, 0.95, -0.46], r: [-0.5, 0, 0] }); for (const s of [-1, 1]) b.add(new THREE.ConeGeometry(0.05, 0.34, 5), '#6b5a48', { p: [s * 0.08, 1.48, 0.52], r: [-0.5, 0, s * 0.15] }).box(0.045, 0.06, 0.06, '#1d1a1c', { p: [s * 0.137, 1.28, 0.7] });
  root.add(b.mesh()); const legs = [[-0.17, 0.3], [0.17, 0.3], [-0.17, -0.3], [0.17, -0.3]].map(([x, z], i) => { const lb = new Batch(); lb.box(0.11, 0.46, 0.12, '#d9cdb8', { p: [0, -0.2, 0] }); const l = new THREE.Group(); l.add(lb.mesh()); l.position.set(x, 0.45, z); l.userData.s = i % 3 ? 1 : -1; root.add(l); return l; });
  root.position.copy(at); root.scale.setScalar(0.95); g.scene.add(root); let ph = 0, hop = 0;
  const off = g.tick((dt) => {
    const p = target(), dx = p.x - root.position.x, dz = p.z - root.position.z, d = Math.hypot(dx, dz), sp = d > 3.2 ? Math.min(7.2, (d - 2.6) * 2.2) : 0; if (d > 40) root.position.set(p.x - 3, 0, p.z);
    if (sp) { root.position.x += (dx / d) * sp * dt; root.position.z += (dz / d) * sp * dt; ph += dt * (5 + sp * 1.6); } const want = Math.atan2(dx, dz), da = Math.atan2(Math.sin(want - root.rotation.y), Math.cos(want - root.rotation.y)); if (sp || Math.abs(da) > 1) root.rotation.y += da * damp(6, dt);
    if (!sp && Math.random() < dt * 0.12) hop = 1; hop = Math.max(0, hop - dt * 2.4); root.position.y = g.terrain.height(root.position.x, root.position.z) + Math.sin(hop * Math.PI) * 0.5 + (sp ? Math.abs(Math.sin(ph)) * 0.1 : 0); legs.forEach((l) => { l.rotation.x = sp ? Math.sin(ph) * 0.65 * l.userData.s : 0; });
  });
  return () => { off(); g.scene.remove(root); };
}
