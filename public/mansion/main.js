'use strict';
try {
  const params = new URLSearchParams(window.location.search);
  const urlFocus = params.get('focus');
  if (typeof STATE !== 'undefined') {
    STATE.hasInitialUrlFocus = Boolean(urlFocus);
  }
  initScene();
  // Optional deterministic scene query params (used for clean real-scene splash captures)
  const qSeason = params.get('season');
  const qHour = params.get('hour');
  if (qSeason !== null || qHour !== null) {
    if (qSeason !== null && /^[0-3]$/.test(qSeason)) {
      calendar.season = Number(qSeason);
      STATE.syncRealSeason = false;
    }
    if (qHour !== null && /^[0-3]$/.test(qHour)) {
      calendar.hour = Number(qHour);
      STATE.syncRealTime = false;
      STATE.lightMode = [0, 0, 1, 2][calendar.hour];
      STATE.isTwilight = STATE.lightMode !== 0;
      if (typeof coast !== 'undefined' && coast && coast.effect) {
        coast.effect.value = calendar.hour === 0 ? 1 : (calendar.season === 3 && calendar.hour === 3 ? 2 : 0);
      }
    }
    if (typeof applyLightingState === 'function') applyLightingState({ instant: true });
    if (typeof updateSkiesPanelUI === 'function') updateSkiesPanelUI();
  }
  if (params.get('clean') === '1') {
    document.body.classList.add('mansion-clean');
  }
  if (urlFocus && typeof NAV_OBJECTS !== 'undefined' && typeof focusOnNavObject === 'function') {
    const target = NAV_OBJECTS.find((o) => o.id === urlFocus);
    if (target && !target.adminOnly) {
      focusOnNavObject(target, true);
      window.__mansionAppliedInitialFocus = target.id;
    }
  }
  animate();
} catch (e) {
  console.error('[mansion] init failed:', e);
  if (typeof dispatchHostMessage === 'function') {
    dispatchHostMessage({
      type: 'MANSION_ERROR',
      message: '请检查浏览器的图形加速设置，或尝试重新加载。'
    });
  }
  if (window.parent === window) {
    const err = document.createElement('div');
    err.style.cssText = 'position:fixed;inset:0;z-index:100;display:grid;place-content:center;gap:14px;background:#0b1728;color:#f2ede4;font-size:14px;padding:24px;text-align:center;';
    err.innerHTML = '<div style="font-size:17px;font-weight:600">暂时无法进入浮光屿</div><div style="color:#a8b6c8">请检查浏览器的图形加速设置，或尝试重新加载。</div>';
    document.body.appendChild(err);
  }
}
