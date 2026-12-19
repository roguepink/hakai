// 銃(設計書 4 章): 画面右下に浮いている角ばった銃(手は描かない)。カメラの子。反動・銃口の位置。
import * as THREE from '../vendor/three/build/three.module.js';
import { CONFIG } from './config.js';

export const Gun = {
  group: null, muzzle: null, flash: null, recoil: 0, _basePos: new THREE.Vector3(0.21, -0.36, -0.95),
  _tmp: new THREE.Vector3(), flashT: 0,

  init(camera) {
    const g = new THREE.Group();
    const dark = new THREE.MeshLambertMaterial({ color: 0x1b1b22 });
    const yellow = new THREE.MeshLambertMaterial({ color: 0xffe066, emissive: 0x332a00 });
    const grey = new THREE.MeshLambertMaterial({ color: 0x4a4a55 });
    const box = new THREE.BoxGeometry(1, 1, 1);
    const add = (mat, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); g.add(m); return m; };
    add(dark, 0.09, 0.1, 0.5, 0, 0, 0);               // 本体
    add(grey, 0.05, 0.05, 0.3, 0, 0.02, -0.3);        // 銃身
    add(yellow, 0.03, 0.012, 0.42, 0, 0.055, -0.02);   // 上の黄色いライン
    add(dark, 0.07, 0.18, 0.09, 0, -0.13, 0.12);      // グリップ
    add(yellow, 0.075, 0.02, 0.05, 0, -0.07, 0.13);   // グリップの帯
    add(grey, 0.11, 0.06, 0.08, 0, 0.0, -0.46);       // 銃口のブロック
    g.rotation.y = -0.3; g.rotation.x = 0.1;
    g.position.copy(this._basePos);
    camera.add(g);
    this.group = g;
    this.muzzle = new THREE.Object3D(); this.muzzle.position.set(0, 0.0, -0.52); g.add(this.muzzle);
    // 銃口の光(球)。1コマだけ大きく
    this.flash = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.95 }));
    this.flash.scale.setScalar(0.0001); this.flash.position.set(0, 0, -0.54); g.add(this.flash);
  },

  fire() { this.recoil = 1; this.flashT = 2; },

  // 銃口の world 座標
  muzzleWorld(out) { return this.muzzle.getWorldPosition(out || this._tmp); },

  update(realDt, light) {
    if (!this.group) return;
    if (this.recoil > 0) {
      this.recoil = Math.max(0, this.recoil - realDt / 0.15);
      const k = Math.sin(this.recoil * Math.PI);     // 0→1→0
      this.group.position.z = this._basePos.z + 0.06 * k;
      this.group.position.y = this._basePos.y + 0.015 * k;
      this.group.rotation.x = 0.1 + 0.12 * k;
    }
    if (this.flashT > 0) {
      this.flashT -= 1;
      const sz = this.flashT >= 1 ? 0.07 : 0.03;
      this.flash.scale.setScalar(sz);
      if (light) { light.intensity = this.flashT >= 1 ? 2 : 0.8; this.muzzleWorld(light.position); }
    } else {
      this.flash.scale.setScalar(0.0001);
      if (light) light.intensity = 0;
    }
  },
};
