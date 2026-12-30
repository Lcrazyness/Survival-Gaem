// Entry point.
import { Game } from './core/Game.js';

function showBootError(err) {
  const app = document.getElementById('app');
  const existing = document.getElementById('boot-error');
  if (existing) return;
  const card = document.createElement('div');
  card.id = 'boot-error';
  card.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#0a0f0d;font-family:system-ui,sans-serif;padding:24px;';
  card.innerHTML = `
    <div style="max-width:560px;background:#141a13;border:1px solid #3a4238;border-radius:14px;padding:28px;text-align:center;color:#e8e4d5;box-shadow:0 20px 80px rgba(0,0,0,0.6);">
      <div style="font-size:44px;margin-bottom:8px;">🌍</div>
      <h1 style="color:#e0a850;letter-spacing:3px;margin:0 0 10px;font-size:22px;">Survival Gaem</h1>
      <p style="color:#c9b98d;font-size:15px;line-height:1.6;margin:0 0 16px;">
        The game failed to start. Your browser could not create the 3D graphics context.
      </p>
      <p style="color:#a89f86;font-size:12px;line-height:1.6;margin:0 0 12px;">
        Check that hardware acceleration is enabled and your browser supports WebGL.
        If the error persists, open this page in Chrome, Edge, or Safari.
      </p>
      <pre style="text-align:left;background:#0d110c;border:1px solid #2b322a;border-radius:8px;padding:10px;font-size:10px;color:#e0a850;max-height:140px;overflow:auto;white-space:pre-wrap;word-break:break-all;">${String(err && (err.message || err) || 'Unknown error').replace(/</g, '&lt;')}</pre>
    </div>
  `;
  document.body.appendChild(card);
  console.error('[Survival Gaem] boot failure:', err);
}

function boot() {
  try {
    const game = new Game();
    window.__game = game; // debug handle
    window.__hideSplash?.();
  } catch (err) {
    showBootError(err);
    const splash = document.getElementById('splash');
    if (splash) splash.remove();
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
