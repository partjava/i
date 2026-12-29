'use strict';
    try {
      initScene();
      if (new URLSearchParams(window.location.search).get('clean') === '1') {
        document.body.classList.add('mansion-clean');
      }
      const urlFocus = new URLSearchParams(window.location.search).get('focus');
      if (urlFocus && typeof NAV_OBJECTS !== 'undefined' && typeof focusOnNavObject === 'function') {
        const target = NAV_OBJECTS.find((o) => o.id === urlFocus);
        if (target && !target.adminOnly) {
          focusOnNavObject(target, true);
          window.__mansionAppliedInitialFocus = target.id;
        }
      }
      animate();
      document.body.classList.add('mansion-ready');
      if (STATE.mode === 'explore' && typeof showPinsBriefly === 'function') {
        showPinsBriefly(3000);
      }
    } catch (e) {
      console.error(e);
      const err = document.createElement('div');
      err.style.cssText = 'position:fixed;inset:0;z-index:100;display:grid;place-content:center;background:#0f172a;color:#f8fafc;font-size:14px;padding:24px;text-align:center;';
      err.textContent = '场景加载失败，请检查浏览器的 WebGL 硬件加速设置';
      document.body.appendChild(err);
    }
