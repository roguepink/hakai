// 1面「月曜のオフィス」(v2・エリア5つ)
//   エリア1 オフィス → 奥の壁がはじけて エリア2 社長室 → 右の壁がはじけて エリア3 サーバー室
//   → 奥の壁がはじけて エリア4 会議室 → 左の壁がはじけて エリア5 金庫室(さいご)。
//   エリアごとに「何割こわす」と「ねらう物(▼)」を決める。全部のエリアを 時間内に終えたらクリア。書き方は docs/stage-guide-v2.md
//   物の名前は 頭に of_ をつける(props は全部の面で共通の箱に入るため)
import { screenUI } from '../v2/kit.js';
let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

export default {
  id: 'v2-office', no: 1,
  title: '月曜のオフィス', sub: 'オフィス → 社長室 → サーバー室 → 会議室 → 金庫室',
  color: '#2c4a7a', hp: 1.3, backdrop: 'night', starTime: 15,
  camera: { pos: [0, 1.8, -0.35], look: [0, 0.8, -7], fov: 66 },
  light: { sky: '#e8ecf4', ground: '#4a4640', skyPower: 0.62, sunPower: 0.0, bg: '#07080c',
    points: [{ pos: [0, 2.2, -3.0], color: '#fff3de', power: 6, distance: 11 }, { pos: [0, 2.2, -12.5], color: '#fff3de', power: 6, distance: 12 }] },
  spot: { pos: [0, 3.0, -3.5], target: [0, 0, -5.5], power: 60, angle: 1.15 },
  blast: 0.6,
  bgm: { tempo: 112, key: 'D', mood: 'light' },
  props: {
    // 天井の板の 上の ふた(天井に 穴が あいても 黒い空が 見えない)。天井の板とは すき間をあけて 支えに しない(柱を壊すと 天井は 落ちる)
    of_roof(K, P, o) {
      const R = K.body('of_roof', { fixed: true, cnt: false });
      P.b(R, 0, o.y, 0, o.w, 0.1, o.d, 'concrete', 0x3c3b38, [2, 0.1, 2]);
    },
    // 金庫(厚い鉄の箱・ダイヤル・取っ手)。かたい
    of_safe(K, P, o) {
      const S = K.body('of_safe', { snd: 'safe_clang' }), w = o.w || 0.8, h = o.h || 1.1;
      P.b(S, 0, 0, 0, w, h, 0.7, 'metal', 0x3a4048, [w / 3, h / 4, 0.35]);
      P.b(S, 0, 0.08, 0.36, w - 0.12, h - 0.16, 0.03, 'metal', 0x4a525c, [(w - 0.12) / 2, (h - 0.16) / 3, 0.03]);
      P.b(S, -0.05, h * 0.55, 0.39, 0.16, 0.16, 0.04, 'chrome', 0xc8ccd0, 1);
      P.b(S, w * 0.3, h * 0.35, 0.39, 0.05, 0.3, 0.05, 'chrome', 0xc8ccd0, 1);
      const G = K.body('of_gold'); for (let i = 0; i < 3; i++) P.b(G, -0.2 + i * 0.2, h, 0, 0.16, 0.07, 0.3, 'chrome', 0xd8b24a, 1);   // 上に金の延べ棒
    },
    // 社長の大きい机(木・ひきだし・パソコン2台・電話)
    of_ceoDesk(K, P) {
      const D = K.body('of_ceodesk');
      P.b(D, 0, 0, 0, 2.4, 0.72, 0.1, 'wood', 0x4a2a18, [0.4, 0.24, 0.1]);   // 前板(カメラ側)
      P.b(D, -1.1, 0, -0.45, 0.2, 0.72, 0.9, 'wood', 0x4a2a18, [0.2, 0.24, 0.45]);
      P.b(D, 1.1, 0, -0.45, 0.2, 0.72, 0.9, 'wood', 0x4a2a18, [0.2, 0.24, 0.45]);
      P.b(D, 0, 0.72, -0.4, 2.5, 0.06, 1.05, 'wood', 0x5c3520, [0.42, 0.06, 0.35]);
      for (let i = 0; i < 2; i++) { const M = K.body('monitor'); P.b(M, -0.45 + i * 0.9, 0.78, -0.65, 0.12, 0.2, 0.12, 'plastic', 0x1c1d20, 1); P.b(M, -0.45 + i * 0.9, 0.98, -0.65, 0.62, 0.38, 0.04, 'plastic', 0x1c1d20, [0.31, 0.19, 0.04]); P.b(M, -0.45 + i * 0.9, 1.0, -0.625, 0.56, 0.32, 0.01, 'screen', i ? 0x1c3656 : 0x18402e, [0.28, 0.16, 0.01]); screenUI(P, M, -0.45 + i * 0.9, 1.0, -0.617, 0.56, 0.32, i + 1); }
      const T = K.body('of_phone'); P.b(T, 0.95, 0.78, -0.2, 0.22, 0.08, 0.18, 'plastic', 0x1c1d20, 1);
      const N = K.body('of_name'); P.b(N, 0, 0.78, -0.08, 0.4, 0.08, 0.06, 'chrome', 0xd8b24a, [0.2, 0.08, 0.06]);
    },
    // 大きい革のいす(社長)
    of_ceoChair(K, P) {
      const C = K.body('of_ceochair');
      P.b(C, 0, 0, 0, 0.5, 0.42, 0.5, 'metal', 0x2a2a2e, [0.25, 0.21, 0.25]);
      P.b(C, 0, 0.42, 0, 0.7, 0.14, 0.66, 'soft', 0x2a1a14, [0.35, 0.14, 0.33]);
      P.b(C, 0, 0.56, -0.3, 0.7, 0.9, 0.14, 'soft', 0x2a1a14, [0.35, 0.3, 0.14]);
    },
    // サーバーの棚(黒い鉄・点滅する緑と青の小さい明かり・前はガラス戸)
    of_server(K, P, o) {
      const S = K.body('of_server'), h = o.h || 2.1, n = Math.floor((h - 0.3) / 0.1);
      P.b(S, 0, 0, 0, 0.66, 0.08, 0.9, 'plastic', 0x0c0d0f, [0.33, 0.08, 0.3]);   // 台(黒)
      P.b(S, -0.31, 0.08, 0, 0.04, h - 0.08, 0.9, 'metal', 0x1a1c20, [0.04, (h - 0.08) / 7, 0.3]);   // 左右の柱
      P.b(S, 0.31, 0.08, 0, 0.04, h - 0.08, 0.9, 'metal', 0x1a1c20, [0.04, (h - 0.08) / 7, 0.3]);
      P.b(S, 0, 0.08, -0.43, 0.58, h - 0.16, 0.04, 'metal', 0x121417, [0.29, (h - 0.16) / 6, 0.04]);   // 背中
      P.b(S, 0, h - 0.08, 0, 0.66, 0.08, 0.9, 'metal', 0x1a1c20, [0.33, 0.08, 0.3]);   // 天板
      for (let k = 0; k < 2; k++) P.b(S, -0.15 + k * 0.3, h, 0, 0.2, 0.04, 0.2, 'metal', 0x2a2e34, [0.2, 0.04, 0.2]);   // 上の換気扇
      // 機械(1段 = 高さ 0.1 か 0.2)。前の面に すき間の筋・小さい明かり・取っ手
      let y = 0.068;
      while (y < h - 0.2) {
        const u = rnd() < 0.35 ? 0.2 : 0.1, U = K.body('of_unit', { snd: 'server_spark' }), c = rnd() < 0.2 ? 0x3c424a : rnd() < 0.5 ? 0x24282e : 0x2c3036;
        P.b(U, 0, y, 0.02, 0.6, u + 0.014, 0.8, 'metal', c, [0.3, u + 0.014, 0.4]);   // 下と左右に 少し重ねる(浮かないように)
        P.b(U, 0.04, y + 0.02, 0.425, 0.4, u - 0.05, 0.008, 'metal', 0x15171a, [0.2, u - 0.05, 0.008]);   // 前の黒い あみ
        for (let k = 0; k < (u > 0.1 ? 6 : 3); k++) P.b(U, -0.24 + (k % 3) * 0.035, y + 0.025 + Math.floor(k / 3) * 0.06, 0.428, 0.018, 0.018, 0.008, 'led', rnd() < 0.55 ? 0x5aff8a : rnd() < 0.6 ? 0x5ab0ff : 0xffb040, 1);
        P.b(U, 0.255, y + 0.015, 0.428, 0.012, u - 0.04, 0.012, 'chrome', 0xb8bcc0, 1);   // 取っ手
        y += u;
      }
      const G = K.body('of_srvglass', { shatter: true, stick: true, once: 'glass_fine' }); P.b(G, 0, 0.07, 0.445, 0.63, h - 0.14, 0.012, 'glass', 0x9cc0dc, [0.1, 0.12, 0.012]);   // 細かく割れる戸
      P.b(G, 0.27, 0.9, 0.455, 0.02, 0.3, 0.025, 'chrome', 0xc8ccd0, 1);   // 戸の取っ手
      P.b(G, -0.2, h - 0.22, 0.455, 0.16, 0.05, 0.004, 'paint', 0xf0f0f0, 1);   // 名札
    },
    // 床の上の電線の通り道と大きい電池の箱(UPS)
    of_ups(K, P) {
      const U = K.body('of_ups');
      P.b(U, 0, 0, 0, 0.6, 1.0, 0.7, 'metal', 0xd8d8d4, [0.3, 0.25, 0.35]);
      P.b(U, 0, 0.7, 0.36, 0.3, 0.12, 0.01, 'screen', 0xffb05a, [0.15, 0.12, 0.01]);
    },
    // 天井から下がる 電線の棚(はしご形・黄色い電線)
    of_tray(K, P, o) {
      const T = K.body('of_tray', { stick: true }), L = o.len || 5;
      P.b(T, 0, 2.62, 0, 0.5, 0.05, L, 'metal', 0x8a8c90, [0.25, 0.05, 0.5]);
      P.b(T, 0, 2.67, 0, 0.36, 0.08, L, 'plastic', 0xe0b020, [0.18, 0.08, 0.5]);
      for (let z = -L / 2 + 0.3; z < L / 2; z += 1.5) for (const x of [-0.22, 0.22]) P.b(T, x, 2.62, z, 0.03, 0.72, 0.03, 'metal', 0x6a6c70, [0.03, 0.24, 0.03]);   // 天井から つるす棒
    },
    // 社長室の水そう(ガラス・水色・魚の色)
    of_tank(K, P) {
      const B = K.body('of_tankbase'); P.b(B, 0, 0, 0, 1.6, 0.8, 0.5, 'wood', 0x2a1a12, [0.4, 0.4, 0.25]);
      const G = K.body('of_tank', { shatter: true, once: 'aquarium' }); P.b(G, 0, 0.8, 0, 1.6, 0.7, 0.5, 'glass', 0x7ad0e8, [0.2, 0.175, 0.25]);
      const F = K.body('of_fish', { stick: true }); for (let i = 0; i < 5; i++) P.b(F, -0.6 + i * 0.3, 0.95 + (i % 2) * 0.2, 0, 0.1, 0.05, 0.04, 'plastic', [0xff8a2a, 0xffd23a, 0x3aa0ff][i % 3], 1);
    },
    // 社長の肖像画
    of_portrait(K, P) {
      const F = K.body('of_portrait', { stick: true });
      P.b(F, 0, 1.2, 0, 1.1, 1.3, 0.06, 'chrome', 0xb8922a, [0.37, 0.43, 0.06]);
      P.b(F, 0, 1.28, 0.035, 0.9, 1.1, 0.01, 'paint', 0x4a3a30, [0.3, 0.37, 0.01]);
      P.b(F, 0, 1.6, 0.04, 0.34, 0.4, 0.01, 'paint', 0xd8b09a, [0.34, 0.4, 0.01]);
    },
    // 社長室の奥の壁の 木の羽目板(縦の板・金の細い線)
    of_panels(K, P) {
      const W = K.body('of_panels', { stick: true });
      for (let i = 0; i < 16; i++) P.b(W, -3.75 + i * 0.5, 0.1, 0, 0.48, 2.9, 0.04, 'wood', i % 2 ? 0x5a3624 : 0x633c28, [0.48, 0.42, 0.04]);
      P.b(W, 0, 0.95, 0.03, 8, 0.03, 0.02, 'chrome', 0xc8a040, [0.5, 0.03, 0.02]);
      P.b(W, 0, 2.95, 0.02, 8, 0.12, 0.06, 'wood', 0x3e2418, [0.5, 0.12, 0.06]);
    },
    // 机の下の じゅうたん(模様)
    of_rug(K, P) {
      const R = K.body('of_rug', { cnt: false });
      P.b(R, 0, 0, 0, 4.2, 0.02, 3.0, 'carpet', 0x2a3a5a, [0.35, 0.02, 0.3]);
      P.b(R, 0, 0.02, 0, 3.8, 0.004, 2.6, 'carpet', 0xb89a5a, [0.38, 0.004, 0.26]);
      P.b(R, 0, 0.024, 0, 3.6, 0.004, 2.4, 'carpet', 0x2a3a5a, [0.36, 0.004, 0.24]);
    },
    // 大きい植木(陶器のはち・葉を何段も)
    of_plant(K, P) {
      const Pt = K.body('of_pot', { snd: 'ceramic_break' }); P.b(Pt, 0, 0, 0, 0.44, 0.5, 0.44, 'marble', 0xe8e4dc, [0.22, 0.25, 0.22]);
      P.b(Pt, 0, 0.5, 0, 0.5, 0.05, 0.5, 'marble', 0xd8d2c6, [0.25, 0.05, 0.25]);
      const L = K.body('of_leaf');
      P.b(L, 0, 0.55, 0, 0.07, 1.36, 0.07, 'wood', 0x4a3a22, [0.07, 0.34, 0.07]);
      for (let k = 0; k < 5; k++) { const y = 0.9 + k * 0.22, r = 0.7 - Math.abs(k - 1.5) * 0.14; for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + k * 0.6; P.b(L, Math.cos(a) * r * 0.3, y, Math.sin(a) * r * 0.3, r * 0.55, 0.08, r * 0.55, 'plastic', k % 2 ? 0x2e6a32 : 0x3c7f3a, [r * 0.28, 0.08, r * 0.28]); } }
    },
    // トロフィーの棚(ガラス戸・金のカップ)
    of_trophy(K, P) {
      const C = K.body('of_trophycab'); P.b(C, 0, 0, 0, 1.4, 1.9, 0.45, 'wood', 0x3e2418, [0.35, 0.32, 0.45]);
      for (let r = 0; r < 3; r++) { P.b(C, 0, 0.5 + r * 0.45, 0.02, 1.3, 0.03, 0.4, 'wood', 0x5a3624, [0.33, 0.03, 0.4]); for (let k = 0; k < 3; k++) { const T = K.body('of_cup', { snd: 'gold_clang' }); P.b(T, -0.4 + k * 0.4, 0.53 + r * 0.45, 0.02, 0.1, 0.06, 0.1, 'chrome', 0xd8b24a, 1); P.b(T, -0.4 + k * 0.4, 0.59 + r * 0.45, 0.02, 0.04, 0.1, 0.04, 'chrome', 0xd8b24a, 1); P.b(T, -0.4 + k * 0.4, 0.69 + r * 0.45, 0.02, 0.14, 0.14, 0.14, 'chrome', 0xe0bc52, [0.07, 0.07, 0.07]); } }
      const G = K.body('of_trophyglass', { shatter: true, stick: true, once: 'glass_fine' }); P.b(G, 0, 0.1, 0.235, 1.3, 1.7, 0.012, 'glass', 0xcfe4f0, [0.1, 0.12, 0.012]);
    },
    // サーバー室の床の 穴あき板(冷たい風が出る)
    of_floorvent(K, P) {
      const V = K.body('of_vent', { cnt: false });
      for (let i = 0; i < 4; i++) P.b(V, 0, 0, -1.2 + i * 0.8, 0.6, 0.012, 0.6, 'metal', 0x8a9096, [0.1, 0.012, 0.1]);
    },
    // ---- ここから エリア4(会議室)・エリア5(金庫室)の物 ----
    // 会議室の長い机(奥にのびる・天板は こげ茶・上に ノートパソコン・水のびん・グラス)
    of_mtgTable(K, P, o) {
      const T = K.body('of_mtgtable'), L = o.len || 3.6;
      P.b(T, 0, 0.72, 0, 1.4, 0.05, L, 'wood', 0x3a2418, [0.35, 0.05, 0.36]);
      P.b(T, 0, 0.765, 0, 1.24, 0.008, L - 0.16, 'wood', 0x4a2e1e, [0.31, 0.008, 0.36]);   // 天板の まん中の 明るい帯
      for (const z of [-L / 2 + 0.6, L / 2 - 0.6]) { P.b(T, 0, 0, z, 0.7, 0.05, 0.6, 'metal', 0x2a2c30, [0.35, 0.05, 0.3]); P.b(T, 0, 0.05, z, 0.24, 0.68, 0.24, 'metal', 0x3a3c42, [0.24, 0.23, 0.24]); }   // 2本の太い脚
      for (let i = 0; i < 6; i++) {
        const side = i % 2 ? 1 : -1, z = -L / 2 + 0.6 + Math.floor(i / 2) * ((L - 1.2) / 2);
        const N = K.body('of_laptop', { snd: 'plastic' });
        P.b(N, side * 0.42, 0.77, z, 0.24, 0.02, 0.34, 'plastic', 0xb8bcc2, [0.12, 0.02, 0.17]);   // 本体
        P.b(N, side * 0.3, 0.785, z, 0.016, 0.22, 0.34, 'plastic', 0xb8bcc2, [0.016, 0.11, 0.17]);   // ふた
        P.b(N, side * 0.316, 0.8, z, 0.006, 0.18, 0.3, 'screen', [0x2a5a9a, 0x1e5a3e, 0x6a3a8a][i % 3], [0.006, 0.09, 0.15]);
        const W = K.body('of_bottle', { snd: 'bottle_break' }); P.b(W, side * 0.52, 0.77, z + 0.3, 0.07, 0.24, 0.07, 'bottle', 0x9ad0e8, 1); P.b(W, side * 0.52, 1.0, z + 0.3, 0.035, 0.05, 0.035, 'plastic', 0x2a6ab0, 1);
        const G = K.body('of_glass', { shatter: true }); P.b(G, side * 0.4, 0.77, z + 0.32, 0.07, 0.11, 0.07, 'glass', 0xdff0f8, 1);
      }
      const C = K.body('of_phonebox'); P.b(C, 0, 0.77, 0, 0.36, 0.06, 0.36, 'plastic', 0x1c1d20, [0.18, 0.06, 0.18]); P.b(C, 0, 0.83, 0, 0.12, 0.01, 0.12, 'led', 0x5ab0ff, 1);   // まん中の 会議用の電話
    },
    // 奥の壁の 大きい画面(4枚を つなげた画面・黒いふち・グラフ)
    of_videoWall(K, P) {
      const V = K.body('of_videowall', { stick: true, snd: 'server_spark', once: 'tv_break' });
      P.b(V, 0, 0.95, 0, 2.9, 1.66, 0.08, 'plastic', 0x101114, [0.29, 0.21, 0.08]);
      for (let i = 0; i < 4; i++) {
        const cx = (i % 2 ? 0.71 : -0.71), y = 1.0 + (i < 2 ? 0.79 : 0);
        P.b(V, cx, y, 0.04, 1.38, 0.74, 0.008, 'screen', [0x183a62, 0x1a4a3a, 0x2a2a5a, 0x3a2a1a][i], [0.23, 0.185, 0.008]);
        screenUI(P, V, cx, y + 0.06, 0.046, 1.3, 0.62, i);
      }
      P.b(V, 1.25, 1.0, 0.045, 0.1, 0.03, 0.006, 'led', 0x5aff8a, 1);
    },
    // 画面の下の 低い木の棚(引き戸・上に 花びん)
    of_credenza(K, P) {
      const C = K.body('of_credenza');
      P.b(C, 0, 0, 0, 3.0, 0.62, 0.45, 'wood', 0x4a2e1e, [0.3, 0.31, 0.225]);
      for (let i = 0; i < 4; i++) { P.b(C, -1.125 + i * 0.75, 0.05, 0.225, 0.72, 0.52, 0.02, 'wood', i % 2 ? 0x5a3826 : 0x553424, [0.36, 0.26, 0.02]); P.b(C, -0.85 + i * 0.75, 0.25, 0.245, 0.02, 0.14, 0.02, 'chrome', 0xc8ccd0, 1); }
      for (let i = 0; i < 2; i++) { const Vs = K.body('of_vase', { snd: 'ceramic_break' }); P.b(Vs, -1.1 + i * 2.2, 0.62, 0, 0.18, 0.36, 0.18, 'ceramic', i ? 0x2a4a6a : 0xe8e0d0, [0.09, 0.12, 0.09]); }
    },
    // 飲み物のワゴン(びん・グラスが いっぱい)
    of_drinkCart(K, P) {
      const C = K.body('of_cart');
      for (const y of [0.1, 0.48, 0.86]) P.b(C, 0, y, 0, 1.0, 0.03, 0.5, 'chrome', 0xb8bcc0, [0.25, 0.03, 0.25]);
      for (const [x, z] of [[-0.48, -0.23], [0.48, -0.23], [-0.48, 0.23], [0.48, 0.23]]) { P.b(C, x, 0.04, z, 0.03, 0.86, 0.03, 'chrome', 0xc8ccd0, [0.03, 0.29, 0.03]); P.b(C, x, 0, z, 0.05, 0.05, 0.05, 'rubber', 0x1a1a1c, 1); }
      const cols = [0x6a3a14, 0x2a5a2a, 0xd8e8f0, 0x8a2a1a, 0xb07a2a];
      for (const y of [0.51, 0.89]) for (let i = 0; i < 8; i++) {
        const B = K.body('of_bottle', { snd: 'bottle_break' }), x = -0.4 + (i % 4) * 0.27, z = i < 4 ? -0.12 : 0.12;
        if (y > 0.6 && i >= 4) { P.b(B, x, y, z, 0.07, 0.1, 0.07, 'glass', 0xe8f4fa, 1); continue; }   // 上の段の 手前は グラス
        P.b(B, x, y, z, 0.08, 0.26, 0.08, 'bottle', cols[(i + (y > 0.6 ? 2 : 0)) % 5], 1); P.b(B, x, y + 0.26, z, 0.035, 0.08, 0.035, 'bottle', cols[(i + (y > 0.6 ? 2 : 0)) % 5], 1);
      }
      const I = K.body('of_ice', { shatter: true }); P.b(I, 0.0, 0.13, 0, 0.3, 0.2, 0.3, 'chrome', 0xd0d4d8, [0.15, 0.1, 0.15]);
    },
    // 金庫室の 丸い大きな扉(厚い鉄・銀の輪・まん中の ハンドル)。うしろの鉄の板が 壁と床に つく
    of_vaultDoor(K, P) {
      const F = K.body('of_vaultframe', { stick: true, snd: 'safe_clang' });
      P.b(F, 0, 0, -0.32, 3.4, 3.15, 0.2, 'metal', 0x3a3e44, [0.34, 0.35, 0.2]);
      P.b(F, 0, 0, -0.24, 3.6, 0.2, 0.36, 'metal', 0x2a2d32, [0.4, 0.2, 0.36]);   // 下の 敷居
      for (const s of [-1, 1]) P.b(F, s * 1.62, 0.2, -0.24, 0.3, 2.95, 0.3, 'metal', 0x4a4e56, [0.3, 0.37, 0.3]);   // 左右の 太い わく
      P.b(F, 0, 2.95, -0.24, 3.0, 0.2, 0.3, 'metal', 0x4a4e56, [0.33, 0.2, 0.3]);
      for (const s of [-1, 1]) P.b(F, s * 1.62, 2.6, -0.075, 0.08, 0.08, 0.04, 'led', s < 0 ? 0xff3a2a : 0x3aff6a, 1);
      const D = K.body('of_vaultdoor', { stick: true, snd: 'safe_clang', landSnd: 'heavy_land' }), R = 1.32, c = 1.5;
      for (let y = c - R; y < c + R - 0.05; y += 0.18) {
        const ym = y + 0.09, w = 2 * Math.sqrt(Math.max(0.04, R * R - (ym - c) * (ym - c)));
        P.b(D, 0, y, -0.01, w, 0.18, 0.45, 'metal', 0x5a6068, [0.26, 0.18, 0.225]);
      }
      for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; P.b(D, Math.cos(a) * (R - 0.14), c + Math.sin(a) * (R - 0.14) - 0.08, 0.24, 0.24, 0.16, 0.08, 'chrome', 0xc8ccd2, 1); }   // 銀の輪
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; P.b(D, Math.cos(a) * (R - 0.42), c + Math.sin(a) * (R - 0.42) - 0.04, 0.23, 0.08, 0.08, 0.06, 'gold', 0xd4a640, 1); }   // 金の びょう
      P.b(D, 0, c - 0.14, 0.27, 0.28, 0.28, 0.14, 'chrome', 0xd0d4d8, 1);   // ハンドルの まん中
      P.b(D, 0, c - 0.03, 0.27, 1.2, 0.06, 0.14, 'chrome', 0xd0d4d8, [0.3, 0.06, 0.14]);
      P.b(D, 0, c - 0.6, 0.27, 0.06, 1.2, 0.14, 'chrome', 0xd0d4d8, [0.06, 0.3, 0.14]);
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; P.b(D, Math.cos(a) * 0.6, c + Math.sin(a) * 0.6 - 0.05, 0.265, 0.13, 0.1, 0.13, 'chrome', 0xd8dce0, 1); }
    },
    // 金の延べ棒の山(パレットの上に ピラミッドに 積む。段ごとに 1つ)
    of_goldPile(K, P) {
      const Pl = K.body('of_pallet', { cnt: false }); P.b(Pl, 0, 0, 0, 2.1, 0.14, 1.45, 'wood', 0x8a6a40, [0.35, 0.14, 0.36]);
      for (let k = 0; k < 6; k++) {
        const G = K.body('of_goldbars', { snd: 'gold_clang' }), nx = 6 - k, nz = 8 - k;
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) P.b(G, (i - (nx - 1) / 2) * 0.33, 0.14 + k * 0.12, (j - (nz - 1) / 2) * 0.17, 0.31, 0.12, 0.16, 'gold', (i + j + k) % 3 ? 0xd4a640 : 0xe0b850, 1);
      }
    },
    // 貸金庫の壁(小さい銀の扉が ずらり・鍵穴・番号札)。1つずつ 落ちる
    of_lockers(K, P, o) {
      const W = o.w || 4.8, cols = Math.round(W / 0.48), Bk = K.body('of_lockerback', { stick: true, cnt: false });
      P.b(Bk, 0, 0, -0.2, W + 0.1, 2.62, 0.06, 'metal', 0x2a2d32, [0.5, 0.33, 0.06]);
      const Bs = K.body('of_lockerbase'); P.b(Bs, 0, 0, 0, W, 0.12, 0.36, 'metal', 0x2a2d32, [0.48, 0.12, 0.36]);
      for (let r = 0; r < 7; r++) for (let c = 0; c < cols; c++) {
        const L = K.body('of_locker', { stick: true, snd: 'metal' }), x = -W / 2 + 0.24 + c * 0.48, y = 0.12 + r * 0.355;
        P.b(L, x, y, 0, 0.47, 0.35, 0.36, 'chrome', (r + c) % 2 ? 0xa8aeb6 : 0x9aa0a8, 1);
        P.b(L, x + 0.14, y + 0.15, 0.18, 0.04, 0.05, 0.04, 'gold', 0xc89a3a, 1);   // 鍵穴
        P.b(L, x - 0.1, y + 0.25, 0.18, 0.12, 0.04, 0.02, 'paper', 0xf0ece0, 1);   // 番号札
      }
    },
    // お金を運ぶ 鉄のワゴン(札たばの 山・帯)
    of_cashCart(K, P) {
      const C = K.body('of_cashcart');
      P.b(C, 0, 0.12, 0, 1.1, 0.04, 0.65, 'metal', 0x6a6e74, [0.275, 0.04, 0.325]); P.b(C, 0, 0.62, 0, 1.1, 0.04, 0.65, 'metal', 0x6a6e74, [0.275, 0.04, 0.325]);
      for (const [x, z] of [[-0.53, -0.3], [0.53, -0.3], [-0.53, 0.3], [0.53, 0.3]]) { P.b(C, x, 0.05, z, 0.04, 0.62, 0.04, 'metal', 0x4a4e54, [0.04, 0.31, 0.04]); P.b(C, x, 0, z, 0.07, 0.06, 0.07, 'rubber', 0x1a1a1c, 1); }
      for (const y of [0.16, 0.66]) for (let i = 0; i < 6; i++) {
        const S = K.body('of_cash', { snd: 'paper' }), x = -0.36 + (i % 3) * 0.36, z = i < 3 ? -0.15 : 0.15, n = 2 + ((i + (y > 0.5 ? 1 : 0)) % 3);
        for (let k = 0; k < n; k++) { P.b(S, x, y + k * 0.09, z, 0.32, 0.09, 0.16, 'paper', k % 2 ? 0x9ab894 : 0xa8c4a0, [0.16, 0.09, 0.16]); P.b(S, x, y + k * 0.09 + 0.02, z, 0.06, 0.05, 0.17, 'paper', 0xf0ece0, 1); }
      }
    },
    // 札を数える台(鉄の机・機械・画面・スタンドの明かり)
    of_countTable(K, P) {
      const T = K.body('of_counttable');
      P.b(T, 0, 0.78, 0, 1.6, 0.04, 0.7, 'metal', 0x8a9098, [0.4, 0.04, 0.35]);
      for (const [x, z] of [[-0.74, -0.3], [0.74, -0.3], [-0.74, 0.3], [0.74, 0.3]]) P.b(T, x, 0, z, 0.05, 0.78, 0.05, 'metal', 0x5a6068, [0.05, 0.26, 0.05]);
      const M = K.body('of_counter', { snd: 'plastic' }); P.b(M, -0.3, 0.82, 0, 0.36, 0.22, 0.3, 'plastic', 0x2a2c30, [0.18, 0.11, 0.15]); P.b(M, -0.3, 0.92, 0.155, 0.2, 0.08, 0.008, 'screen', 0x5aff8a, 1);
      const S = K.body('of_cash', { snd: 'paper' }); for (let k = 0; k < 3; k++) P.b(S, 0.3, 0.82 + k * 0.09, 0, 0.32, 0.09, 0.16, 'paper', k % 2 ? 0x9ab894 : 0xa8c4a0, [0.16, 0.09, 0.16]);
      const L = K.body('of_desklamp'); P.b(L, 0.65, 0.82, -0.2, 0.14, 0.03, 0.14, 'metal', 0x2a2c30, 1); P.b(L, 0.65, 0.85, -0.2, 0.03, 0.4, 0.03, 'metal', 0x2a2c30, [0.03, 0.2, 0.03]); P.b(L, 0.65, 1.24, -0.12, 0.12, 0.06, 0.2, 'metal', 0x2a5a3a, [0.12, 0.06, 0.1]);
    },
    // ---- 金庫室の 小物(採点8回目: 物が少ない・手前が空の床) ----
    // 金貨の 木箱(ふたが開いて 金貨が山に)
    // 採点10回目: 弾が届くかけらが少ないので 数えない物にした
    of_coinCrate(K, P) {
      const C = K.body('of_crate', { snd: 'wood', cnt: false });
      P.b(C, 0, 0, 0, 0.8, 0.4, 0.55, 'wood', 0x8a6236, [0.4, 0.2, 0.275]);
      for (let i = 0; i < 3; i++) P.b(C, 0, 0.06 + i * 0.12, 0.27, 0.82, 0.05, 0.03, 'wood', 0x6a4a28, [0.41, 0.05, 0.03]);   // 前の板の すじ
      for (const s of [-1, 1]) P.b(C, s * 0.39, 0, 0.27, 0.05, 0.4, 0.04, 'metal', 0x3a3c40, [0.05, 0.2, 0.04]);   // 角の 鉄の金具
      P.b(C, 0, 0.38, -0.3, 0.8, 0.4, 0.04, 'wood', 0x7a5530, [0.4, 0.2, 0.04]);   // 開いた ふた(うしろに 立つ)
      const G = K.body('of_coins', { snd: 'gold_clang', cnt: false });
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const h = 0.03 + ((i * 7 + j * 3) % 4) * 0.025; P.b(G, -0.31 + i * 0.124, 0.38, -0.19 + j * 0.124, 0.12, h, 0.12, 'gold', (i + j) % 3 ? 0xd4a640 : 0xe8c060, 1); }
    },
    // 帆布の お金の ふくろ(口を ひもで しばる)
    of_cashBags(K, P) {
      const cs = [0xa89878, 0x9a8a68, 0xb4a484];
      for (let i = 0; i < 4; i++) {
        const B = K.body('of_bag', { snd: 'soft' }), x = [-0.36, 0.06, 0.42, -0.12][i], z = [0, 0.08, -0.04, -0.34][i], h = [0.44, 0.38, 0.42, 0.36][i];
        P.b(B, x, 0, z, 0.3, 0.05, 0.26, 'fabric', cs[i % 3], 1);   // 底は 少し 細く(丸みに 見せる)
        P.b(B, x, 0.04, z, 0.38, h * 0.55, 0.34, 'fabric', cs[i % 3], [0.19, h * 0.275, 0.17]);
        P.b(B, x, 0.03 + h * 0.55, z, 0.3, h * 0.3, 0.27, 'fabric', cs[i % 3], [0.15, h * 0.3, 0.27]);
        P.b(B, x, h * 0.85, z, 0.14, 0.1, 0.12, 'fabric', cs[(i + 1) % 3], 1);   // しぼった 口
        P.b(B, x, h * 0.85 + 0.03, z, 0.16, 0.025, 0.14, 'rubber', 0x5a3a22, 1);   // ひも
        P.b(B, x, h * 0.85 + 0.09, z, 0.2, 0.05, 0.16, 'fabric', cs[(i + 2) % 3], 1);   // 口の ひらひら
        P.b(B, x, h * 0.25, z + 0.17, 0.3, 0.03, 0.012, 'paint', 0x6a5a40, 1);   // 前の 帯
      }
    },
    // 床の 黄色と黒の しま(ここから 先は 立ち入り禁止)
    of_stripe(K, P, o) {
      const S = K.body('of_stripe', { cnt: false }), L = o.len || 6.6, n = Math.round(L / 0.3);
      for (let i = 0; i < n; i++) P.b(S, -L / 2 + (i + 0.5) * (L / n), 0, 0, L / n, 0.008, 0.16, 'paint', i % 2 ? 0x1a1a1a : 0xe8c020, 1);
    },
    // 天井の 防犯カメラ(白い本体・黒い レンズ・赤い 明かり)
    of_secCam(K, P) {
      const C = K.body('of_seccam', { stick: true, snd: 'plastic' });
      P.b(C, 0, 3.14, 0, 0.12, 0.18, 0.12, 'metal', 0xd8d8d4, 1);
      P.b(C, 0, 2.96, 0.05, 0.16, 0.16, 0.34, 'plastic', 0xe8e8e4, [0.16, 0.16, 0.17]);
      P.b(C, 0, 2.99, 0.23, 0.1, 0.1, 0.03, 'glass', 0x101418, 1);
      P.b(C, 0.05, 3.08, 0.2, 0.025, 0.025, 0.01, 'led', 0xff3a2a, 1);
    },
    // 扉の上の 赤い 回転灯
    of_alarm(K, P) {
      const A = K.body('of_alarm', { stick: true, snd: 'plastic' });
      P.b(A, 0, 0, 0, 0.22, 0.03, 0.22, 'metal', 0x2a2c30, 1);
      P.b(A, 0, 0.03, 0, 0.16, 0.1, 0.16, 'led', 0xff2a1a, 1);
    },
    // 会議室の 低い書類の箱(ふたつき・横に 取っ手の穴・ラベル)
    of_docBox(K, P, o) {
      const n = o.n || 2; let y = 0;
      for (let i = 0; i < n; i++) {
        const B = K.body('of_docbox', { snd: 'paper' }), h = 0.27;
        P.b(B, i * 0.03, y, 0, 0.44, h, 0.34, 'paper', i % 2 ? 0xd8d0be : 0xe6e0d0, [0.22, 0.135, 0.17]);
        P.b(B, i * 0.03, y + h - 0.012, 0, 0.46, 0.04, 0.36, 'paper', 0xc8bea8, [0.23, 0.04, 0.18]);   // ふた
        P.b(B, i * 0.03, y + 0.1, 0.168, 0.16, 0.08, 0.006, 'paper', 0xf6f4ee, 1);   // ラベル
        P.b(B, i * 0.03, y + 0.13, 0.172, 0.12, 0.012, 0.004, 'paper', i % 2 ? 0x3a6ab0 : 0xb04a3a, 1);
        y += h + 0.028;
      }
    },
    // ごみ箱(灰色の 丸っぽい箱・中に 丸めた紙)
    of_trash(K, P) {
      const T = K.body('of_trash', { snd: 'plastic' });
      P.b(T, 0, 0, 0, 0.3, 0.42, 0.3, 'plastic', 0x5a5e64, [0.15, 0.21, 0.15]);
      P.b(T, 0, 0.4, 0, 0.33, 0.035, 0.33, 'plastic', 0x6a6e74, [0.165, 0.035, 0.165]);
      const W = K.body('of_paperball', { snd: 'paper' });
      P.b(W, -0.04, 0.42, 0.02, 0.1, 0.08, 0.09, 'paper', 0xf2f0ea, 1); P.b(W, 0.05, 0.42, -0.04, 0.08, 0.07, 0.08, 'paper', 0xe8e6de, 1);
    },
    // 扉の横の 暗証番号の パネル(ボタン12個・小さい画面)
    of_keypad(K, P) {
      const Kp = K.body('of_keypad', { stick: true, snd: 'plastic' });
      P.b(Kp, 0, 1.1, 0, 0.3, 0.44, 0.06, 'metal', 0x3a3e44, [0.15, 0.22, 0.06]);
      P.b(Kp, 0, 1.42, 0.031, 0.22, 0.07, 0.006, 'screen', 0x3aff8a, 1);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) P.b(Kp, -0.07 + c * 0.07, 1.15 + r * 0.06, 0.032, 0.05, 0.04, 0.012, 'chrome', 0xc8ccd0, 1);
    },
  },
  areas: [
    // ---- エリア1: オフィス(机の島・自動販売機・コピー機)----
    { time: 28,
      goal: { pct: 0.17, text: 'オフィスを こわせ', target: '自販機とコピー機' },
      room: { x0: -4, x1: 4, zf: 0.8, zb: -9.3, h: 3.3, wall: 0xc9c5bc, skip: ['B'],
        windowsL: [[-8.0, -5.4], [-4.4, -2.0]],
        pillarX: [-2.3, 2.3], pillarZ: [-0.9, -4.6, -8.4], lampX: [-1.15, 1.15], lampZ: [-1.0, -4.0, -7.0] },
      items: [
        ['of_roof', 0.0, -4.25, 0, { w: 7.9, d: 10.0, y: 3.45 }],   // 天井の上の ふた
        // 手前の島(画面のまん中に入るように 寄せる)
        ['desk', -0.62, -3.1, 0, { i: 0, mug: 0xd9d4c8 }], ['desk', 0.62, -3.1, 0, { i: 1 }],
        ['chair', -0.62, -2.35, 0], ['chair', 0.62, -2.35, 0, { color: 0x3b3f46 }],
        // まん中の島
        ['desk', -1.15, -5.1, 0, { i: 2 }], ['desk', 1.15, -5.1, 0, { i: 3, mug: 0x8a3a30 }],
        ['chair', -1.15, -4.35, 0, { color: 0x3b3f46 }], ['chair', 1.15, -4.35, 0],
        // 奥の島
        ['desk', -1.7, -7.0, 0, { i: 4, mon: 1 }], ['desk', 1.7, -7.0, 0, { i: 5 }],
        ['chair', -1.7, -6.25, 0], ['chair', 1.7, -6.25, 0, { color: 0x3b3f46 }],
        ['boxes', 0.5, -7.3, 0, { n: 4 }],
        // 奥の壁ぎわ(主役の 自販機・コピー機)
        //   ▼の2つは 縦長の画面でも 見えるように まん中寄り(柱の内がわ)
        //   コピー機は 机の島の あいだ(まん中の すき間)から 見える所。左に よせると モニターの 陰に かくれる
        ['cabinet', -3.05, -8.9, 0], ['water', -1.55, -8.95, 0],
        ['copier', -0.75, -8.6, 0, { target: 0.3 }], ['bookshelf', 0.25, -8.95, 0, { w: 1.0 }],
        ['vending', 1.5, -8.6, 0, { target: 0.4 }], ['cabinet', 3.2, -8.9, 0, { color: 0x7f817c }],
        // 左右の壁ぎわ(奥のほうだけ 画面に入る)
        ['bookshelf', -3.8, -7.2, 1, { w: 1.2 }], ['rack', 3.5, -7.0, 3], ['rack', 3.5, -6.35, 3],
        ['cabinet', -3.66, -5.6, 1], ['cabinet', 3.66, -5.4, 3, { color: 0x7f817c }],
      ] },
    // ---- エリア2: 社長室(奥の壁の向こう)----
    { time: 21, camera: { pos: [0, 1.62, -7.6], look: [0, 1.05, -15] },
      spot: { pos: [0, 3.0, -11.5], target: [0, 0, -13.5], power: 60 },
      hint: '社長室だ! 金庫を こわせ',
      goal: { pct: 0.18, text: '社長室を こわせ', target: '金庫' },
      wall: { x: 0, z: -9.45, w: 8, h: 3.55, color: 0xb8b2a6 },
      room: { x0: -4, x1: 4, zf: -9.3, zb: -16.3, h: 3.3, wall: 0x8a6a52, skip: ['R'], baseColor: 0x2a1a12,
        floor: { mat: 'carpet', colors: [0x5a1a1e, 0x521820], tile: 0.7 },
        windowsL: [[-14.6, -12.0]], windowsB: [[-3.4, -0.6], [0.6, 3.4]],
        pillarX: [-2.3, 2.3], pillarZ: [-9.95, -15.6], lampX: [-1.15, 1.15], lampZ: [-11.0, -14.0], lampColor: 0xffe6b8 },
      items: [
        ['of_roof', 0.0, -12.8, 0, { w: 7.9, d: 6.9, y: 3.45 }],   // 天井の上の ふた
        ['of_ceoDesk', 0, -13.0, 0], ['of_ceoChair', 0, -14.2, 0],
        ['of_safe', -1.75, -15.5, 0, { target: 0.45 }], ['of_safe', 1.75, -15.5, 0, { target: 0.45, w: 0.7, h: 1.0 }],
        ['of_portrait', 0, -16.285, 0],
        ['bookshelf', -3.8, -11.2, 1, { w: 1.2 }], ['bookshelf', -3.8, -12.5, 1, { w: 1.2 }],
        ['of_tank', -3.4, -14.3, 1],
        ['sofa', 2.2, -10.8, 2], ['table', 2.2, -11.9, 0, { w: 1.2, d: 0.6 }],
        ['tv', -3.2, -15.6, 1],
        ['of_panels', 0, -16.27, 0], ['of_rug', 0, -12.6, 0],
        ['of_plant', -3.3, -9.95, 0], ['of_plant', 3.3, -15.7, 0], ['of_trophy', 3.55, -10.1, 3],
      ] },
    // ---- エリア3: サーバー室(右の壁の向こう)----
    { time: 24, camera: { pos: [1.4, 1.62, -12.8], look: [11, 1.15, -12.8] }, moveTime: 1.8,
      spot: { pos: [8, 3.0, -12.8], target: [8.5, 0, -12.8], power: 55 },
      hint: 'サーバー室! 光る棚を こわせ',
      goal: { pct: 0.22, text: 'サーバー室を こわせ', target: 'サーバー' },
      wall: { x: 4.15, z: -12.8, rot: 1, w: 7.0, h: 3.55, color: 0x9a9890 },
      room: { x0: 4, x1: 12, zf: -9.3, zb: -16.3, h: 3.3, wall: 0x9aa0a6, skip: ['L', 'B'],
        floor: { mat: 'marble', colors: [0x9ea4aa, 0x8e949a], tile: 0.6 },
        pillarX: [8.0], pillarZ: [-9.9, -15.7], lampX: [6.2, 9.8], lampZ: [-11.0, -14.6], lampColor: 0xe0f0ff },
      items: [
        ['of_roof', 8.0, -12.8, 0, { w: 7.9, d: 6.9, y: 3.45 }],   // 天井の上の ふた
        //   ▼は まん中寄りの 3台。奥の列は 手前の列に かくれて ねらいにくいので 数えない(free)
        ['of_server', 9.5, -10.6, 3], ['of_server', 9.5, -11.4, 3, { target: 0.4 }], ['of_server', 9.5, -12.2, 3, { target: 0.4 }],
        ['of_server', 9.5, -13.4, 3], ['of_server', 9.5, -14.2, 3, { target: 0.4 }], ['of_server', 9.5, -15.0, 3],
        ['of_server', 11.4, -11.0, 3, { h: 2.3, free: true }], ['of_server', 11.4, -12.0, 3, { h: 2.3, free: true }], ['of_server', 11.4, -13.6, 3, { h: 2.3, free: true }], ['of_server', 11.4, -14.6, 3, { h: 2.3, free: true }],
        ['of_ups', 7.0, -11.4, 3], ['of_ups', 7.0, -14.2, 3],   // 画面の はしに 入るように 寄せる(数える物を ふやす)
        ['of_tray', 9.5, -12.8, 0, { len: 6.4 }],
        ['boxes', 6.2, -15.6, 3, { n: 3 }], ['of_floorvent', 7.6, -12.8, 0],
      ] },
    // ---- エリア4: 会議室(サーバー室の奥の壁の向こう)----
    { time: 20, camera: { pos: [8, 1.62, -16.1], look: [8, 1.0, -23.6] }, moveTime: 1.8,
      spot: { pos: [8, 3.0, -19.0], target: [8, 0, -21.2], power: 60 },
      hint: '会議室だ! ガラスと 大画面を こわせ',
      goal: { text: '会議室を こわせ', target: '大画面と会議机' },
      wall: { x: 8, z: -16.45, w: 8, h: 3.55, color: 0x9a9890 },
      room: { x0: 4, x1: 12, zf: -16.3, zb: -23.6, h: 3.3, wall: 0xd8d4cc, skip: ['L'], baseColor: 0x2a2b2e,
        floor: { mat: 'carpet', colors: [0x3a4656, 0x36404e], tile: 0.6 },
        windowsR: [[-22.4, -19.8]],
        pillarX: [4.7, 11.3], pillarZ: [-17.0, -23.0], lampX: [6.6, 9.4], lampZ: [-18.6, -21.6], lampColor: 0xfff3de },
      items: [
        ['of_roof', 8.0, -19.95, 0, { w: 7.9, d: 7.2, y: 3.45 }],   // 天井の上の ふた
        // ガラスの会議室(左右がガラス。ガラスの向こうの物は 数えない = free)
        ['glassWall', 5.4, -20.6, 1, { w: 4.6, h: 2.5 }], ['glassWall', 10.6, -20.6, 3, { w: 4.6, h: 2.5 }],
        ['of_mtgTable', 8, -20.4, 0, { len: 3.4, target: 0.4 }],
        ['chair', 7.05, -19.3, 1], ['chair', 7.05, -20.4, 1, { color: 0x3b3f46 }], ['chair', 7.05, -21.5, 1],
        ['chair', 8.95, -19.3, 3, { color: 0x3b3f46 }], ['chair', 8.95, -20.4, 3], ['chair', 8.95, -21.5, 3, { color: 0x3b3f46 }],
        ['of_videoWall', 8, -23.57, 0, { target: 0.4 }], ['of_credenza', 8, -23.35, 0],
        ['whiteboard', 10.05, -19.4, 3], ['water', 5.95, -18.9, 0],
        // 手前の 低い物(画面の下が 空の じゅうたんに ならないように)・左の 壁ぎわに もう1枚 ホワイトボード
        ['of_docBox', 7.35, -18.4, 0, { n: 2 }], ['of_docBox', 8.7, -18.42, 1, { n: 1 }], ['of_trash', 8.05, -18.1, 0],
        ['whiteboard', 5.95, -21.7, 1],
        ['of_plant', 6.0, -23.0, 0], ['of_plant', 10.0, -23.0, 0],
        ['of_drinkCart', 5.65, -17.45, 1],
        ['bookshelf', 4.2, -20.0, 1, { w: 1.2, free: true }], ['bookshelf', 4.2, -21.4, 1, { w: 1.2, free: true }],
        ['cabinet', 11.66, -19.6, 3, { free: true }], ['cabinet', 11.66, -20.2, 3, { free: true, color: 0x7f817c }], ['cabinet', 11.66, -20.8, 3, { free: true }],
      ] },
    // ---- エリア5: 金庫室(左の壁の向こう・さいご)----
    { time: 26, camera: { pos: [6.3, 1.62, -20.0], look: [-4, 1.5, -20.0] }, moveTime: 1.9,
      spot: { pos: [0.5, 3.0, -20.0], target: [-2.2, 0, -20.0], power: 70 },
      hint: '金庫室だ! 大きな扉と 金の山を こわせ',
      goal: { text: '金庫室を こわせ', target: '金庫の扉と金の山' },
      wall: { x: 3.85, z: -19.95, rot: 1, w: 7.3, h: 3.55, color: 0xb8b2a6 },
      room: { x0: -4, x1: 4, zf: -16.6, zb: -23.6, h: 3.3, wall: 0x8a9098, wallMat: 'concrete', skip: ['R'], baseColor: 0x2a2d32,
        floor: { mat: 'metal', colors: [0x5a6068, 0x50565e], tile: 0.6 },
        pillarX: [-2.4, 1.4], pillarZ: [-17.4, -22.7], pillarColor: 0x7a8088, lampX: [-1.8, 1.2], lampZ: [-18.3, -21.7], lampColor: 0xe8f0ff },
      items: [
        ['of_roof', 0.0, -20.1, 0, { w: 7.9, d: 6.9, y: 3.45 }],   // 天井の上の ふた
        ['of_vaultDoor', -3.76, -20.0, 1, { target: 0.35 }],
        ['of_goldPile', -1.0, -20.0, 1, { target: 0.4 }],
        ['of_lockers', -0.9, -23.38, 0, { w: 4.8 }], ['of_lockers', -0.9, -16.82, 2, { w: 4.8 }],
        ['of_cashCart', 1.6, -18.5, 1], ['of_cashCart', 1.6, -21.5, 1],
        ['of_countTable', 2.9, -17.3, 0], ['of_safe', 3.2, -23.0, 3],
        ['boxes', -3.4, -17.2, 0, { n: 3 }], ['boxes', -3.4, -22.9, 0, { n: 4 }],
        // 手前の 低い物(画面の下が 空の床にならないように)・天井と 壁の 小物
        ['of_coinCrate', 3.15, -18.75, 1], ['of_coinCrate', 3.15, -21.25, 1],
        ['of_cashBags', 2.75, -20.0, 1], ['of_cashBags', 0.7, -22.55, 0],
        ['of_stripe', 2.25, -20.0, 1, { len: 6.6 }], ['of_stripe', 3.6, -20.0, 1, { len: 6.6 }],
        ['of_secCam', 3.4, -17.05, 1], ['of_secCam', 3.4, -22.95, 1],
        ['of_alarm', -3.95, -20.0, 1, { y: 3.15 }], ['of_keypad', -3.97, -22.35, 1],
      ] },
  ],
};
