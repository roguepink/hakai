// 画面(設計書 8 章): HTML を書きかえる(canvas に字を描かない)。上の帯・飛び出る字・コンボ・カウントダウン・タイトル・カード・結果・ポーズ。
import { CONFIG } from './config.js';
import { Engine } from './engine.js';

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('ja-JP');
const STAR = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const ICONS = { 'v2-office': '🖥', 'v2-bar': '🍸', 'v2-denki': '📺', 'v2-souko': '📦', 'v2-hotel': '💎', 'v2-museum': '🖼', 'v2-live': '🎸', 'v2-bowling': '🎳', 'v2-cars': '🚗', 'v2-palace': '👑' };

export const UI = {
  h: {}, floats: [], fNext: 0, _bigT: 0, _quietT: 0, _comboBigT: 0, _hintT: 0, _lastScore: -1, _scoreBumpT: 0, _tickSec: -1, _screen: '',
  _countdownEl: null, _resultTimer: null,

  init(handlers) {
    this.h = handlers;
    const on = (id, fn) => { const el = $(id); if (!el) return; el.addEventListener('click', (e) => { e.preventDefault(); fn(e); el.blur(); }); };
    on('btnPlay', () => this.h.onPlay());
    on('btnContinue', () => this.h.onContinue());
    on('btnBack', () => this.h.onBack());
    on('btnPause', () => this.h.onPause());
    on('btnGo', () => this.h.onGo && this.h.onGo());
    on('btnResume', () => this.h.onResume());
    on('btnRetry', () => this.h.onRetry());
    on('btnPauseSelect', () => this.h.onToSelect());
    on('btnAgain', () => this.h.onRetry());
    on('btnNext', () => this.h.onNext());
    on('btnOni', () => this.h.onOni && this.h.onOni());
    this.mode = 'normal';
    document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { this.mode = b.dataset.mode; if (this._cardArgs) this.cards.apply(this, this._cardArgs); }));
    on('btnResSelect', () => this.h.onToSelect());
    on('btnSound', () => this.h.onSound());
    on('btnSoundTitle', () => this.h.onSound());
    document.querySelectorAll('[data-shake]').forEach((b) => b.addEventListener('click', () => { this.h.onShake(b.dataset.shake); b.blur(); }));
    document.querySelectorAll('[data-quality]').forEach((b) => b.addEventListener('click', () => { this.h.onQuality(b.dataset.quality); b.blur(); }));
    // 飛び出る字 8
    const layer = $('floats');
    for (let i = 0; i < 8; i++) { const d = document.createElement('div'); d.className = 'float'; layer.appendChild(d); this.floats.push({ el: d, t: 0 }); }
    this._countdownEl = $('countdown');
  },

  // 画面の切りかえ。'title' 'select' 'loading' 'play' 'pause' 'result'
  show(screen) {
    this._screen = screen;
    document.body.className = 'st-' + screen;
    for (const id of ['title', 'select', 'loading', 'pause', 'result']) { const el = $(id); if (el) el.classList.toggle('hidden', id !== screen); }
    $('hud').classList.toggle('hidden', !(screen === 'play' || screen === 'pause'));
    $('floats').classList.toggle('hidden', screen !== 'play');
  },
  // UI の上(撃たない領域)? CSS px
  isDead(x, y) {
    // 帯の本当の下の端(ノッチの分も入る)より上は撃たない
    const hud = $('hud'); const b = hud && !hud.classList.contains('hidden') ? hud.getBoundingClientRect().bottom : 0;
    if (y < Math.max(80 * Engine.s, b)) return true;
    return false;
  },
  goBtn(on) { const el = $('btnGo'); if (el) el.classList.toggle('hidden', !on); },
  setSound(on) { for (const id of ['btnSound', 'btnSoundTitle']) { const el = $(id); if (el) { el.classList.toggle('off', !on); el.setAttribute('aria-label', on ? '音を消す' : '音を出す'); } } },
  setShake(v) { document.querySelectorAll('[data-shake]').forEach((b) => b.classList.toggle('on', b.dataset.shake === v)); },
  setQuality(v) { document.querySelectorAll('[data-quality]').forEach((b) => b.classList.toggle('on', b.dataset.quality === v)); },

  // 上の帯
  hud(score, timeLeft, ratio, combo, comboLeft, dt, goal, timeMax) {
    const gl = $('goal'); if (gl && goal !== this._goal) { this._goal = goal; gl.textContent = goal || ''; gl.classList.toggle('hidden', !goal); }
    if (score !== this._lastScore) { this._lastScore = score; $('score').innerHTML = fmt(score) + '<small>点</small>'; $('score').classList.toggle('long', score >= 10000); this._scoreBumpT = 0.15; $('score').classList.add('bump'); }
    if (this._scoreBumpT > 0) { this._scoreBumpT -= dt; if (this._scoreBumpT <= 0) $('score').classList.remove('bump'); }
    const sec = Math.max(0, Math.ceil(timeLeft));
    const tEl = $('timer');
    if (sec !== this._tickSec) {
      this._tickSec = sec;
      tEl.textContent = sec >= 60 ? Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') : String(sec);   // 1分以内は 秒だけ大きく
      tEl.classList.toggle('red', sec <= 10);
      if (sec <= 10) { tEl.classList.remove('pop'); void tEl.offsetWidth; tEl.classList.add('pop'); }
    }
    const ring = $('ringFg');
    if (ring) ring.style.strokeDashoffset = (1 - Math.min(1, Math.max(0, timeLeft) / (timeMax || CONFIG.STAGE_TIME))) * 138;
    const pct = Math.round(ratio * 100);
    $('ratioFill').style.width = pct + '%';
    $('ratioFill').className = 'fill ' + (pct >= 100 ? 'gold' : pct >= 60 ? 'yellow' : 'green');
    $('ratioPct').textContent = pct + '%';
    const c = $('combo');
    if (combo >= 2) { c.textContent = combo + 'コンボ ×' + (Math.min(CONFIG.COMBO_MAX, 1 + CONFIG.COMBO_STEP * (combo - 1))).toFixed(1); c.classList.toggle('long', combo >= 100); c.style.opacity = comboLeft < 0.33 ? 0.5 : 1; c.classList.remove('hidden'); }
    else c.classList.add('hidden');
  },

  // 飛び出る字(CSS px の位置)
  float(x, y, text, cls) {
    if (this._quietT > 0 && !(cls && cls.indexOf('gold') >= 0)) return;
    const now = performance.now();
    let f = cls === 'gold' && this._goldF && now - this._goldT < 400 ? this._goldF : null;
    if (!f) { f = this.floats[this.fNext]; this.fNext = (this.fNext + 1) % this.floats.length; }
    if (cls === 'gold') { this._goldF = f; this._goldT = now; }
    f.el.classList.remove('go');
    const el = f.el;
    el.textContent = text; el.className = 'float ' + (cls || '');
    if (this._bigT > 0) {   // 大きな字が出ている間は、その高さの飛び出る字を 下へずらす(重ねない)
      const r = $('bigText').getBoundingClientRect();
      if (y > r.top - 30 * Engine.s && y < r.bottom + 30 * Engine.s) y = r.bottom + 40 * Engine.s;
    }
    { const L = this._lastF; if (cls !== 'gold' && L && now - L.t < 350 && Math.abs(L.x - x) < 70 * Engine.s && Math.abs(L.y - y) < 40 * Engine.s) { x = L.x + (L.k % 2 ? -1 : 1) * 64 * Engine.s; y = L.y - 14 * Engine.s; this._lastF = { x, y, t: now, k: L.k + 1 }; } else this._lastF = { x, y, t: now, k: 0 }; }   // 同じ所に 続けて出る点数の字は 左右に ずらす
    const m = Math.max((cls && cls.indexOf('chain') >= 0 ? 90 : 50) * Engine.s, el.offsetWidth / 2 + 6); el.style.left = Math.max(m, Math.min(Engine.w - m, x)) + 'px'; el.style.top = Math.max(118 * Engine.s, Engine.h * 0.2, Math.min(Engine.h - 40, y)) + 'px';   // 上の帯(コンボ・ボタン)と重ねない
    void el.offsetWidth; el.classList.add('go');
  },
  comboBig(n) { const now = performance.now(); if (now - (this._comboBigAt || 0) < 1000) return false; this._comboBigAt = now; const el = $('comboBig'); el.textContent = n + 'コンボ!'; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); return true; },
  // 大きな字(同時に1つ)。cls: 'gold' など
  // quiet = 出ている間は 点数の飛び出る字(金色以外)を出さない。今 出ている字も消す
  big(text, cls, sec, quiet) {
    // 2つ目は 色の名前('gold')か、下に小さく出す 2行目の字(前は 2行目が 色の名前に まちがって 入っていて 出ていなかった)
    const el = $('bigText'), isCls = cls === 'gold', sub = isCls ? '' : (cls || '');
    el.textContent = text; if (sub) { const sm = document.createElement('small'); sm.textContent = sub; el.appendChild(sm); }
    el.className = 'big ' + (isCls ? cls : ''); el.classList.remove('hidden'); this._bigT = sec || 1.2;
    if (quiet) { this._quietT = this._bigT; for (const f of this.floats) f.el.classList.remove('go'); $('comboBig').classList.remove('go'); }
  },
  hint(text, sec) { const el = $('hint'); el.textContent = text; el.classList.remove('hidden'); this._hintT = sec || 3; },
  countdown(text) { const el = this._countdownEl; if (!text) { el.classList.add('hidden'); return; } if (el.textContent !== text) { el.textContent = text; el.classList.remove('hidden'); el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); } },

  update(dt, paused) {
    if (paused) return;   // ポーズ中は ヒントの時間も止める
    if (this._bigT > 0) { this._bigT -= dt; if (this._bigT <= 0) $('bigText').classList.add('hidden'); }
    if (this._quietT > 0) this._quietT -= dt;
    if (this._hintT > 0) { this._hintT -= dt; if (this._hintT <= 0) $('hint').classList.add('hidden'); }
  },

  // タイトル
  title(info) {
    const b = $('titleBest');
    if (info.bestTotal > 0) { b.textContent = 'ベスト ' + fmt(info.bestTotal) + ' 点  ★ ' + info.stars + '/' + info.starsMax; b.classList.remove('hidden'); } else b.classList.add('hidden');
    const c = $('btnContinue');
    if (info.continueStage) { c.textContent = 'つづきから(ステージ ' + info.continueStage + ')'; c.classList.remove('hidden'); } else c.classList.add('hidden');
    $('titleH1').classList.toggle('gold', !!info.king);
  },
  loading(title, sub) { $('loadTitle').textContent = title; $('loadSub').textContent = sub || ''; },

  // ステージ選び(カードは配列の長さから自動)
  cards(stages, bests, stars, opened, onPick) {
    this._cardArgs = [stages, bests, stars, opened, onPick];
    const wrap = $('cards'); wrap.innerHTML = '';
    // 👹おにモード: ★3つを とった面が 1つでも あれば 切りかえが 出る
    const anyOni = stages.some((st) => (stars[st.id] || 0) >= 3);
    if (!anyOni) this.mode = 'normal';
    $('modeSeg').classList.toggle('hidden', !anyOni);
    document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('on', b.dataset.mode === this.mode));
    const oniM = this.mode === 'oni';
    wrap.classList.toggle('oni', oniM);
    let starSum = 0, perfect = 0, oniClear = 0;
    stages.forEach((st, i) => {
      const no = i + 1, s0 = stars[st.id] || 0, so = stars[st.id + '_oni'] || 0;
      const open = oniM ? s0 >= 3 : no <= opened, s = oniM ? so : s0, best = bests[oniM ? st.id + '_oni' : st.id] || 0;
      starSum += s0; if (s0 === 3) perfect++; if (so >= 3) oniClear++;
      const card = document.createElement('button'); card.type = 'button';
      card.className = 'card' + (open ? '' : ' locked') + (open && !best ? ' new' : '');
      card.style.setProperty('--c', st.color || '#334');
      card.innerHTML = open
        ? `<span class="no">${no}</span><span class="ico">${ICONS[st.id] || '💥'}</span><span class="name${st.title.length > 9 ? ' long' : ''}">${st.title}</span>` +
          (best ? `<span class="rec"><span class="stars">${oniM ? (so >= 3 ? '👹クリア' : '👹') : STAR(s)}</span> ${fmt(best)}</span>` : `<span class="rec newtag">${oniM ? '👹' : 'NEW'}</span>`) + (!oniM && so >= 3 ? '<span class="onib">👹</span>' : '')
        : `<span class="no">${no}</span><span class="ico">🔒</span><span class="name">${st.title}</span><span class="rec"></span>`;
      card.addEventListener('click', () => {
        card.blur();
        if (!open) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); this.toast(oniM ? 'ふつうで ★3つ とると 開くよ' : '前のステージを遊ぶと開くよ'); return; }
        onPick(no, oniM);
      });
      wrap.appendChild(card);
    });
    $('selectTotal').textContent = 'あつめた★ ' + starSum + '/' + stages.length * 3 + '  ・  ★3つ ' + perfect + '面' + (anyOni ? '  ・  👹クリア ' + oniClear + '面' : '');
  },
  toast(text) { const el = $('toast'); el.textContent = text; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); },

  // 結果。data = { title, ratio, score, best, newBest, stars, maxCombo, chain, perfect, perfectBonus, isLast, onStar }
  result(d) {
    this.show('result');
    $('resTitle').textContent = d.title;
    const pctEl = $('resPct'), starsEl = $('resStars');
    pctEl.textContent = d.head || '0%'; starsEl.innerHTML = ''; pctEl.classList.toggle('word', !!d.head);
    document.querySelector('#result .res-label').textContent = d.label != null ? d.label : 'こわした';
    $('resScore').textContent = fmt(d.score) + ' 点';
    const bb = $('resBest');
    if (d.newBest) { bb.textContent = '★ 最高記録!'; bb.className = 'res-best new'; } else { bb.textContent = d.best ? 'ベスト ' + fmt(d.best) : ''; bb.className = 'res-best'; }
    $('resSub').textContent = 'さいだい ' + d.maxCombo + 'コンボ ・ まきこみ ' + d.chain;
    const pf = $('resPerfect'); pf.classList.toggle('hidden', !d.perfect); if (d.perfect) pf.textContent = 'ぜんぶ壊した! +' + fmt(d.perfectBonus);
    $('btnNext').classList.toggle('hidden', !!d.isLast); $('btnNext').classList.toggle('gold', !!d.perfect);
    $('btnResSelect').classList.toggle('big-alt', !!d.isLast);
    $('resKing').classList.toggle('hidden', !d.king);
    const bo = $('btnOni'); bo.classList.toggle('hidden', !d.oni); bo.textContent = d.oniNew ? '👹 おにモードが ひらいた! ちょうせん' : '👹 おにモードに ちょうせん';
    const rh = $('resHint'); rh.classList.toggle('hidden', !d.hintStar); rh.textContent = d.hintStar || '';
    // 数え上げ 1秒 → 星 0.3秒ずつ
    const target = Math.round(d.ratio * 100), t0 = performance.now();
    if (this._resultTimer) cancelAnimationFrame(this._resultTimer);
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / 1000);
      pctEl.textContent = d.head ? d.head : Math.round(target * (1 - Math.pow(1 - k, 3))) + '%';
      if (k < 1) this._resultTimer = requestAnimationFrame(tick);
      else { pctEl.classList.toggle('gold', d.ratio >= 1 || !!d.clear); for (let i = 0; i < 3; i++) setTimeout(() => { const s = document.createElement('span'); s.textContent = i < d.stars ? '★' : '☆'; s.className = i < d.stars ? 'on' : ''; starsEl.appendChild(s); if (i < d.stars && d.onStar) d.onStar(i); }, 200 + i * 300); }
    };
    tick();
  },
};
