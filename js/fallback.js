// 代わりの画面(設計書 6 章・8-6)。絵と文字は index.html の古い書き方のスクリプト(window.__showFallback)が描く。
//   ここは module 側から呼ぶ入口。3D が作れなかった・途中で壊れたときに main が呼ぶ。
export const Fallback = {
  show(reason) {
    if (typeof window.__showFallback === 'function') window.__showFallback(reason);
    else {
      const fb = document.getElementById('fallback'); if (fb) fb.classList.remove('hidden');
    }
  },
};
