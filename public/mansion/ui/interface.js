'use strict';
/**
 * 顶部导航、三大独立面板（漫游 / 光影 / 设置）、沉浸模式与交互事件绑定
 */
const shapes = {
  home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  hub: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.35-4.35',
  study: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z',
  videos: 'M3 6h18v12H3zM10 9.5l5 2.5-5 2.5z',
  admin: 'M12 2 3 6v6c0 5.5 3.8 9.8 9 11 5.2-1.2 9-5.5 9-11V6l-9-4z',
  game: 'M7 6h10q3 0 4 6l1 5q0 4-4 1l-2.5-2.5h-7L6 18q-4 3-4-1l1-5q1-6 4-6zM6 11h4m-2-2v4m7-1h.1m2.4-2h.1',
  data: 'M4 4v16h17M8 16v-4m5 4V5m5 11V9',
  notes: 'M6 3h12q2 0 2 2v14q0 2-2 2H6q-2 0-2-2V5q0-2 2-2zM8 3v18m3-13h5m-5 4h3',
  code: 'M7 7l-5 5 5 5m10 0 5-5-5-5m-3-3-4 16',
  challenge: 'M7 3h10v6a5 5 0 1 1-10 0zM7 5H2q0 7 6 7m9-7h5q0 7-6 7m-4 2v6m-5 1h10',
  vip: 'M3 7l5 5 4-8 4 8 5-5-2 11H5zM6 21h12',
  graph: 'M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM22 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM10 7l-4 8m8-8 4 8M8 18h8',
  ai: 'M7 7h10q4 0 4 4v5q0 4-4 4H7q-4 0-4-4v-5q0-4 4-4zM12 7V3m-1 0h2M8 12v3m8-3v3M1 12v3m22-3v3',
  day: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0zM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  dusk: 'M2 16h20M6 20h12M6 16a6 6 0 1 1 12 0M12 3v3M3 7l2 2m14 0 2-2',
  night: 'M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14z'
};

function symbol(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + (shapes[name] || shapes.home) + '"/></svg>';
}

let activeHudPanel = null;
let immersiveExitTimer = null;

function setHudPanel(name) {
  const map = {
    roam: { btn: document.getElementById('btn-roam'), panel: document.getElementById('roam-panel') },
    skies: { btn: document.getElementById('btn-lighting'), panel: document.getElementById('skies') },
    settings: { btn: document.getElementById('more'), panel: document.getElementById('settings') },
  };
  activeHudPanel = name;
  Object.entries(map).forEach(([key, entry]) => {
    const isOpen = key === name;
    if (entry.panel) entry.panel.hidden = !isOpen;
    if (entry.btn) entry.btn.setAttribute('aria-expanded', String(isOpen));
  });
  if (name === 'skies' && typeof updateSkiesPanelUI === 'function') {
    updateSkiesPanelUI();
  }
  if (name === 'roam' && petStatusText && typeof catPet !== 'undefined' && catPet && typeof dogPet !== 'undefined' && dogPet) {
    petStatusText.textContent = `禾硙在${catPet.getRoomLabel()} · 小哈在${dogPet.getRoomLabel()}`;
  }
}

function closeAllHudPanels() {
  setHudPanel(null);
}

function revealImmersiveExitBriefly() {
  const exitBtn = document.getElementById('immersive-exit');
  if (!exitBtn || !STATE.immersiveMode) return;
  exitBtn.hidden = false;
  exitBtn.classList.add('is-visible');
  clearTimeout(immersiveExitTimer);
  immersiveExitTimer = setTimeout(() => {
    exitBtn.classList.remove('is-visible');
  }, 2600);
}

function setImmersiveMode(on) {
  const next = Boolean(on);
  STATE.immersiveMode = next;
  document.body.classList.toggle('immersive-mode', next);
  const hudBtn = document.getElementById('btn-immersive');
  if (hudBtn) {
    hudBtn.setAttribute('aria-pressed', String(next));
    hudBtn.setAttribute('aria-label', next ? '退出沉浸模式' : '进入沉浸模式');
  }
  const exitBtn = document.getElementById('immersive-exit');
  if (next) {
    closeAllHudPanels();
    const petBar = document.getElementById('pet-action-bar');
    if (petBar) petBar.hidden = true;
    if (STATE.mode === 'focus') {
      inspectCard.classList.remove('is-visible');
    }
    revealImmersiveExitBriefly();
    showToast('已进入沉浸模式，移动指针或按 Esc 退出');
  } else {
    clearTimeout(immersiveExitTimer);
    if (exitBtn) {
      exitBtn.classList.remove('is-visible');
      exitBtn.hidden = true;
    }
    if (STATE.mode === 'focus' && STATE.focusedItem) {
      inspectCard.classList.add('is-visible');
    }
  }
  syncPinControlsUI();
}

function openPetBar(pid) {
  const bar = document.getElementById('pet-action-bar');
  const title = document.getElementById('pet-action-title');
  const desc = document.getElementById('pet-action-desc');
  const chatBtn = document.getElementById('pet-btn-chat');
  const pairBtn = document.getElementById('pet-btn-pair');
  if (!bar || !title || !desc) return;
  closeAllHudPanels();
  bar.dataset.pet = pid;
  if (pid === 'cat') {
    title.textContent = '禾硙';
    desc.textContent = catPet ? catPet.getLiveStatusText() : '正在海景客厅晒太阳。';
    if (chatBtn) chatBtn.hidden = false;
    if (pairBtn) pairBtn.hidden = true;
  } else {
    title.textContent = '小哈';
    desc.textContent = dogPet ? dogPet.getLiveStatusText() : '好像又想出去跑跑了。';
    if (chatBtn) chatBtn.hidden = true;
    if (pairBtn) pairBtn.hidden = false;
  }
  bar.hidden = false;
}

function syncQualityButtonsUI() {
  document.querySelectorAll('[data-quality]').forEach((btn) => {
    const q = btn.getAttribute('data-quality');
    btn.setAttribute('aria-pressed', String(q === STATE.qualityTier));
  });
}

function connectPanel() {
  const roamBtn = document.getElementById('btn-roam');
  const skyBtn = document.getElementById('btn-lighting');
  const moreBtn = document.getElementById('more');
  const roamPanel = document.getElementById('roam-panel');
  const skyPanel = document.getElementById('skies');
  const settingsPanel = document.getElementById('settings');

  roamBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    setHudPanel(activeHudPanel === 'roam' ? null : 'roam');
  });
  skyBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    setHudPanel(activeHudPanel === 'skies' ? null : 'skies');
  });
  moreBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    setHudPanel(activeHudPanel === 'settings' ? null : 'settings');
  });

  document.addEventListener('pointerdown', (e) => {
    if (!activeHudPanel) return;
    const t = e.target;
    if (
      (roamPanel && roamPanel.contains(t)) ||
      (roamBtn && roamBtn.contains(t)) ||
      (skyPanel && skyPanel.contains(t)) ||
      (skyBtn && skyBtn.contains(t)) ||
      (settingsPanel && settingsPanel.contains(t)) ||
      (moreBtn && moreBtn.contains(t))
    ) {
      return;
    }
    closeAllHudPanels();
  });

  // Roam destinations
  document.getElementById('cam-villa')?.addEventListener('click', () => {
    closeAllHudPanels();
    if (STATE.mode === 'focus') exitFocusMode(false);
    setCameraMode('god');
    toggleAutoOrbit(false);
    setFloorCutaway('all', true);
    showToast('已回到海景别墅');
  });

  for (const id of Object.keys(listDestinations())) {
    const el = document.getElementById('cam-' + id);
    if (!el) continue;
    el.addEventListener('click', () => {
      closeAllHudPanels();
      if (STATE.mode === 'focus') exitFocusMode(false);
      setCameraMode('god');
      toggleAutoOrbit(false);
      setFloorCutaway('all', false);
      STATE.place = id;
      frameDestination(1200);
    });
  }

  document.getElementById('cam-rail')?.addEventListener('click', () => {
    closeAllHudPanels();
    if (STATE.mode === 'focus') exitFocusMode(false);
    toggleAutoOrbit(false);
    setFloorCutaway('all', false);
    setCameraMode('rail');
    startCameraTween(bayLine.eye, bayLine.focus, 1100);
    showToast('正在乘坐跨海轻轨');
  });

  document.getElementById('cam-drone')?.addEventListener('click', () => {
    closeAllHudPanels();
    if (STATE.mode === 'focus') exitFocusMode(false);
    toggleAutoOrbit(false);
    setFloorCutaway('all', false);
    STATE.droneTourTime = 0;
    setCameraMode('drone');
    if (typeof getDroneTourPose === 'function') {
      const p0 = getDroneTourPose(0);
      startCameraTween(p0.pos, p0.target, 1050);
    }
    showToast('正在空中巡游');
  });

  document.getElementById('cam-orbit')?.addEventListener('click', () => {
    closeAllHudPanels();
    toggleAutoOrbit();
  });

  // Navigation actions
  const goHome = () => navigateToRoute('/?classic=1');
  document.getElementById('btn-back-site')?.addEventListener('click', goHome);
  document.getElementById('btn-settings-home')?.addEventListener('click', goHome);

  // Settings toggles
  document.getElementById('btn-default-world')?.addEventListener('click', (e) => {
    STATE.defaultWorldHome = !STATE.defaultWorldHome;
    e.currentTarget.setAttribute('aria-pressed', String(STATE.defaultWorldHome));
    dispatchHostMessage({ type: 'MANSION_SET_DEFAULT_HOME', enabled: STATE.defaultWorldHome });
    showToast(STATE.defaultWorldHome ? '下次打开网站，将直接进入浮光屿' : '已恢复书房首页');
  });

  const rmBtn = document.getElementById('btn-reduced-motion');
  if (rmBtn) {
    rmBtn.setAttribute('aria-pressed', String(Boolean(STATE.reducedMotion)));
    rmBtn.addEventListener('click', () => {
      STATE.reducedMotion = !STATE.reducedMotion;
      window.dispatchEvent(new Event('world-visibility'));
      rmBtn.setAttribute('aria-pressed', String(STATE.reducedMotion));
      if (controls) controls.enableDamping = !STATE.reducedMotion;
      try { localStorage.setItem('hewei_world_reduced_motion', String(STATE.reducedMotion)); } catch {}
      showToast(STATE.reducedMotion ? '已开启减少动态效果' : '已恢复完整动态效果');
    });
  }

  document.querySelectorAll('[data-quality]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tier = btn.getAttribute('data-quality');
      if (typeof applyQualityTier === 'function') {
        applyQualityTier(tier);
      }
      syncQualityButtonsUI();
      const labels = { auto: '自动', eco: '节能', standard: '标准', high: '精致' };
      showToast(`已切换为${labels[tier] || '自动'}画质`);
    });
  });
  syncQualityButtonsUI();

  for (const [id, key] of [['orbit', 'autoOrbit'], ['shield', 'shieldActive']]) {
    const btn = document.getElementById('btn-' + id);
    if (btn) btn.setAttribute('aria-pressed', String(Boolean(STATE[key])));
  }

  // Immersive controls
  document.getElementById('btn-immersive')?.addEventListener('click', () => setImmersiveMode(!STATE.immersiveMode));
  document.getElementById('btn-settings-immersive')?.addEventListener('click', () => setImmersiveMode(true));
  document.getElementById('immersive-exit')?.addEventListener('click', () => setImmersiveMode(false));

  // Pet action bar
  const petBar = document.getElementById('pet-action-bar');
  document.getElementById('pet-btn-close')?.addEventListener('click', () => {
    if (petBar) petBar.hidden = true;
  });
  document.getElementById('pet-btn-pet')?.addEventListener('click', () => {
    const pid = petBar?.dataset?.pet || 'cat';
    const pet = pid === 'cat' ? catPet : dogPet;
    if (pet) pet.hopHappy();
    showToast(pid === 'cat' ? '禾硙蹭了蹭你的手' : '小哈开心地摇了摇尾巴');
  });
  document.getElementById('pet-btn-chat')?.addEventListener('click', () => {
    if (petBar) petBar.hidden = true;
    if (!dispatchHostMessage({ type: 'MANSION_OPEN_ROBOT' })) {
      navigateToRoute('/tools/ai-assistant');
    }
  });
  document.getElementById('pet-btn-follow')?.addEventListener('click', () => {
    const pid = petBar?.dataset?.pet || 'cat';
    if (petBar) petBar.hidden = true;
    setCameraMode(pid);
  });
  document.getElementById('pet-btn-pair')?.addEventListener('click', () => {
    if (petBar) petBar.hidden = true;
    pairPortrait();
  });

  document.getElementById('cam-pair')?.addEventListener('click', () => {
    closeAllHudPanels();
    pairPortrait();
  });
  for (const key of ['cat', 'dog']) {
    document.getElementById('cam-' + key)?.addEventListener('click', () => {
      closeAllHudPanels();
      setCameraMode(key);
    });
  }

  syncPinControlsUI();
  bindHudLiquidGlassRefraction();
}

function bindHudLiquidGlassRefraction() {
  const hud = document.getElementById('hud');
  if (!hud) return;
  const islands = Array.from(hud.querySelectorAll('.hud-island'));
  if (islands.length === 0) return;

  let pointerInside = false;
  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  let initialized = false;
  let rafId = 0, lastGlow = -Infinity;

  const applyCoords = (clientX, clientY, glowOpacity) => {
    const rects = islands.map(island => island.getBoundingClientRect());
    for (let i = 0; i < islands.length; i++) {
      const island = islands[i], rect = rects[i];
      if (!rect.width || !rect.height) continue;
      island.style.setProperty('--nav-mx', `${(clientX - rect.left).toFixed(1)}px`);
      island.style.setProperty('--nav-my', `${(clientY - rect.top).toFixed(1)}px`);
      island.style.setProperty('--nav-glow-opacity', glowOpacity);
    }
  };

  const setStaticFallback = () => {
    for (const island of islands) {
      island.style.setProperty('--nav-mx', '35%');
      island.style.setProperty('--nav-my', '50%');
      island.style.setProperty('--nav-glow-opacity', '0.45');
    }
  };

  hud.addEventListener('pointermove', (e) => {
    pointerInside = true;
    targetX = e.clientX;
    targetY = e.clientY;
    if (!initialized) {
      curX = targetX;
      curY = targetY;
      initialized = true;
    }
    if (STATE.reducedMotion) applyCoords(targetX, targetY, '0.85');
  }, { passive: true });

  hud.addEventListener('pointerleave', () => {
    pointerInside = false;
    if (STATE.reducedMotion) setStaticFallback();
  }, { passive: true });

  const tick = (now) => {
    rafId = 0;
    if (STATE.pageHidden || STATE.reducedMotion) return;
    rafId = requestAnimationFrame(tick);
    if (STATE.immersiveMode || now - lastGlow < (pointerInside ? 15 : 32)) return;
    lastGlow = now;
    const rect = hud.getBoundingClientRect();
    if (!rect.width) return;
    if (!pointerInside) {
      const sec = now * 0.001;
      targetX = rect.left + rect.width * (0.5 + Math.cos(sec * 0.55) * 0.36);
      targetY = rect.top + rect.height * (0.5 + Math.sin(sec * 0.8) * 0.2);
    }
    if (!initialized) {
      curX = targetX;
      curY = targetY;
      initialized = true;
    }
    curX += (targetX - curX) * 0.14;
    curY += (targetY - curY) * 0.14;
    applyCoords(curX, curY, pointerInside ? '1' : '0.58');
  };

  if (STATE.reducedMotion) {
    setStaticFallback();
  } else {
    rafId = requestAnimationFrame(tick);
  }
  window.addEventListener('world-visibility', () => {
    if (rafId) cancelAnimationFrame(rafId);
    if (STATE.reducedMotion) setStaticFallback();
    rafId = STATE.pageHidden || STATE.reducedMotion ? 0 : requestAnimationFrame(tick);
  });
}

function syncPinControlsUI() {
  const on = Boolean(STATE.showPins && !STATE.immersiveMode);
  if (pinOverlay) {
    pinOverlay.classList.toggle('is-visible', on && STATE.mode === 'explore');
  }
  const hudBtn = document.getElementById('btn-hud-pins');
  const hudText = document.getElementById('hud-pins-text');
  if (hudBtn) {
    hudBtn.setAttribute('aria-pressed', String(Boolean(STATE.showPins)));
    hudBtn.setAttribute('aria-label', STATE.showPins ? '隐藏地点标记' : '显示地点标记');
  }
  if (hudText) hudText.textContent = '标记';
  const settingsBtn = document.getElementById('btn-pins');
  if (settingsBtn) settingsBtn.setAttribute('aria-pressed', String(Boolean(STATE.showPins)));
}

function clearPinHideTimer() {
  if (STATE.pinHideTimer) {
    clearTimeout(STATE.pinHideTimer);
    STATE.pinHideTimer = null;
  }
}

function schedulePinAutoHide(delayMs = 3000) {
  clearPinHideTimer();
  if (STATE.pinsPinnedManual) return;
  STATE.pinHideTimer = setTimeout(() => {
    STATE.pinHideTimer = null;
    if (STATE.pinsPinnedManual) return;
    if (STATE.pinHoverCount > 0) return;
    STATE.showPins = false;
    syncPinControlsUI();
  }, delayMs);
}

function showPinsBriefly(durationMs = 3000) {
  if (STATE.mode !== 'explore' || STATE.immersiveMode) return;
  STATE.showPins = true;
  syncPinControlsUI();
  if (!STATE.pinsPinnedManual) {
    schedulePinAutoHide(durationMs);
  }
}

function togglePinsManual() {
  clearPinHideTimer();
  if (STATE.showPins) {
    STATE.showPins = false;
    STATE.pinsPinnedManual = false;
  } else {
    STATE.showPins = true;
    STATE.pinsPinnedManual = true;
  }
  syncPinControlsUI();
}

function getVisibleNavColliders() {
  return interactiveObjs
    .filter((o) => {
      if (o.item.adminOnly && !STATE.isAdmin) return false;
      if (o.item.floor === 2 && STATE.f2Lift > 0.35) return false;
      if (o.item.floor === 3 && STATE.f3Lift > 0.35) return false;
      return true;
    })
    .map((o) => o.hitMesh);
}

function bindEvents() {
  let resizeFrame = 0;
  function resizeWorld() {
    resizeFrame = 0;
    if (STATE.pageHidden) return;
    const w = window.innerWidth, h = window.innerHeight;
    if (w <= 0 || h <= 0) return;
    camera.aspect = w / h;
    if (STATE.camMode === 'pair') pairPortrait();
    skyMat.uniforms.portrait.value = camera.aspect < .9 ? 1 : 0;
    frameHome();
    controls.maxDistance = Math.max(108, GOD_CAM_POS.length() * 2.2);
    if (STATE.place) frameDestination(360);
    else if (STATE.mode === 'explore' && STATE.camMode === 'god' && !STATE.manualView) setFloorCutaway(STATE.floorCutaway);
    else if (STATE.mode === 'focus' && STATE.focusedItem) focusOnNavObject(STATE.focusedItem, true);
    camera.updateProjectionMatrix();
    syncRenderSize();
  }
  let pendingResize = false;
  window.addEventListener('resize', () => {
    pendingResize = true;
    if (STATE.pageHidden || resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      if (!STATE.pageHidden) pendingResize = false;
      resizeWorld();
    });
  });
  window.addEventListener('world-visibility', () => {
    if (STATE.pageHidden && resizeFrame) {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = 0;
    } else if (!STATE.pageHidden && pendingResize) {
      pendingResize = false;
      resizeWorld();
    }
  });

  document.addEventListener('visibilitychange', () => {
    window.syncWorldVisibility();
    if (!STATE.pageHidden) {
      clock.getDelta();
      syncClockAndSeason();
    }
  });

  // Floor cutaway switcher
  ['all', '1', '2', '3'].forEach((lvl) => {
    document.getElementById(lvl === 'all' ? 'fl-all' : `fl-${lvl}`)?.addEventListener('click', () => {
      if (STATE.mode === 'focus') exitFocusMode(false);
      setFloorCutaway(lvl, true);
    });
  });

  setupSkies();
  document.getElementById('btn-shield')?.addEventListener('click', toggleHoloShield);
  document.getElementById('btn-orbit')?.addEventListener('click', () => toggleAutoOrbit());
  document.getElementById('btn-hud-pins')?.addEventListener('click', togglePinsManual);
  document.getElementById('btn-pins')?.addEventListener('click', togglePinsManual);

  const resetAllView = (notify = false) => {
    closeAllHudPanels();
    const pb = document.getElementById('pet-action-bar');
    if (pb) pb.hidden = true;
    setCameraMode('god');
    toggleAutoOrbit(false);
    if (STATE.mode === 'focus') exitFocusMode(true);
    else setFloorCutaway('all', true);
    if (typeof showPinsBriefly === 'function') showPinsBriefly(3000);
    if (notify) showToast('已回到全景');
  };
  document.getElementById('btn-brand-reset')?.addEventListener('click', () => resetAllView(false));
  document.getElementById('btn-hud-reset')?.addEventListener('click', () => resetAllView(true));
  document.getElementById('cam-reset')?.addEventListener('click', () => resetAllView(true));

  // Inspect card controls (filter out adminOnly when not admin)
  document.getElementById('btn-close-inspect')?.addEventListener('click', () => exitFocusMode(true));
  document.getElementById('btn-enter-now')?.addEventListener('click', (e) => {
    if (STATE.focusedItem) triggerDiveIntoModule(STATE.focusedItem, e.clientX, e.clientY);
  });
  document.getElementById('btn-prev-obj')?.addEventListener('click', () => {
    if (!STATE.focusedItem) return;
    const list = getAccessibleNavObjects();
    const idx = list.findIndex((o) => o.id === STATE.focusedItem.id);
    if (idx >= 0) focusOnNavObject(list[(idx - 1 + list.length) % list.length]);
  });
  document.getElementById('btn-next-obj')?.addEventListener('click', () => {
    if (!STATE.focusedItem) return;
    const list = getAccessibleNavObjects();
    const idx = list.findIndex((o) => o.id === STATE.focusedItem.id);
    if (idx >= 0) focusOnNavObject(list[(idx + 1) % list.length]);
  });

  document.getElementById('btn-return-mansion')?.addEventListener('click', closeModulePreview);
  document.getElementById('btn-return-mansion-2')?.addEventListener('click', closeModulePreview);

  // Reveal immersive exit pill on pointer/touch
  window.addEventListener('pointermove', () => {
    if (STATE.immersiveMode) revealImmersiveExitBriefly();
  }, { passive: true });
  window.addEventListener('pointerdown', () => {
    if (STATE.immersiveMode) revealImmersiveExitBriefly();
  }, { passive: true });

  // Guarded keyboard shortcuts (Esc / H / F / R / ArrowLeft / ArrowRight)
  window.addEventListener('keydown', (e) => {
    const target = e.target;
    const inEditable = target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable
    );
    if (inEditable || e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === 'Escape') {
      const pb = document.getElementById('pet-action-bar');
      if (pb && !pb.hidden) { pb.hidden = true; return; }
      if (activeHudPanel) { closeAllHudPanels(); return; }
      if (STATE.immersiveMode) { setImmersiveMode(false); return; }
      if (STATE.mode === 'preview') { closeModulePreview(); return; }
      if (STATE.mode === 'focus') { exitFocusMode(true); return; }
      if (STATE.camMode !== 'god' || STATE.place) { resetAllView(false); }
      return;
    }

    const keyLower = e.key.toLowerCase();
    if (keyLower === 'h') {
      e.preventDefault();
      setImmersiveMode(!STATE.immersiveMode);
    } else if (keyLower === 'r') {
      e.preventDefault();
      resetAllView(true);
    } else if (keyLower === 'f') {
      e.preventDefault();
      try {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      } catch {}
    } else if (STATE.mode === 'focus' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const list = getAccessibleNavObjects();
      const idx = list.findIndex((o) => o.id === STATE.focusedItem?.id);
      if (idx >= 0) {
        const step = e.key === 'ArrowRight' ? 1 : -1;
        focusOnNavObject(list[(idx + step + list.length) % list.length]);
      }
    }
  });

  // Canvas pointer interactions
  const dom = renderer.domElement;
  dom.addEventListener('pointerdown', (e) => {
    if (e.button === 2 && STATE.mode === 'focus') {
      exitFocusMode(true);
      return;
    }
    STATE.pointerDown = { x: e.clientX, y: e.clientY, active: true };
  });

  dom.addEventListener('pointermove', (e) => {
    STATE.pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    STATE.pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;

    if (STATE.mode === 'transition' || STATE.mode === 'preview') return;

    raycaster.setFromCamera(STATE.pointerNDC, camera);
    const navHits = raycaster.intersectObjects(getVisibleNavColliders(), false);
    const petHits = raycaster.intersectObjects([catPet, dogPet].filter((p) => p.rig.root.visible).map((p) => p.rig.hitMesh), false);
    const carHits = raycaster.intersectObjects(evCars.map((c) => c.hitMesh), false);

    if (navHits.length > 0) {
      STATE.hoveredId = navHits[0].object.userData.navId;
      dom.style.cursor = 'pointer';
    } else {
      STATE.hoveredId = null;
      dom.style.cursor = (petHits.length > 0 || carHits.length > 0 || STATE.mode === 'focus') ? 'pointer' : 'grab';
    }
  });

  dom.addEventListener('pointercancel', () => { STATE.pointerDown.active = false; });
  dom.addEventListener('pointerup', (e) => {
    if (!STATE.pointerDown.active) return;
    STATE.pointerDown.active = false;
    const moveDist = Math.hypot(e.clientX - STATE.pointerDown.x, e.clientY - STATE.pointerDown.y);
    if (moveDist > 6 || e.button !== 0) return;

    if (STATE.mode === 'transition' || STATE.mode === 'preview') return;

    STATE.pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    STATE.pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(STATE.pointerNDC, camera);

    // 1) Companion pets
    const petHits = raycaster.intersectObjects([catPet, dogPet].filter((p) => p.rig.root.visible).map((p) => p.rig.hitMesh), false);
    if (petHits.length > 0) {
      const pid = petHits[0].object.userData.petId;
      const pet = pid === 'cat' ? catPet : dogPet;
      if (pet) pet.hopHappy();
      openPetBar(pid);
      return;
    }

    // 2) Parked cars headlight easter egg
    const carHits = raycaster.intersectObjects(evCars.map((c) => c.hitMesh), false);
    if (carHits.length > 0) {
      const ev = evCars[carHits[0].object.userData.evIndex];
      if (ev) {
        ev.flashTimer = 1.2;
        showToast('车灯已打开');
      }
      return;
    }

    // 3) Interactive space objects
    const navHits = raycaster.intersectObjects(getVisibleNavColliders(), false);
    if (navHits.length > 0) {
      const clickedItem = NAV_OBJECTS.find((o) => o.id === navHits[0].object.userData.navId);
      if (clickedItem) {
        if (STATE.mode === 'focus' && STATE.focusedItem?.id === clickedItem.id) {
          triggerDiveIntoModule(clickedItem, e.clientX, e.clientY);
        } else {
          focusOnNavObject(clickedItem);
        }
        return;
      }
    }

    // 4) Tap empty area while focused -> enter module directly
    if (STATE.mode === 'focus' && STATE.focusedItem && !STATE.immersiveMode) {
      triggerDiveIntoModule(STATE.focusedItem, e.clientX, e.clientY);
    }
  });
}
