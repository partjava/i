'use strict';
/**
 * 浮光屿 ↔ 禾硙书房·Unolgy（Next.js 宿主）双向通信桥接层
 */
(function () {
  let didInitialFocus = false;

  window.syncMansionToRealClock = function syncMansionToRealClock(opts) {
    if (typeof syncClockAndSeason === 'function') {
      syncClockAndSeason(opts || { instant: false });
    }
  };

  function applyVipGlow(vipLevel) {
    const refs = window.__mansionVipRefs;
    if (!refs || !refs.cardMat) return;
    if (!refs.cardMat.userData) refs.cardMat.userData = {};
    if (vipLevel >= 2) {
      refs.cardMat.emissive.set('#ffe4a3');
      refs.cardMat.emissiveIntensity = 1.05;
    } else if (vipLevel === 1) {
      refs.cardMat.emissive.set('#f5d59c');
      refs.cardMat.emissiveIntensity = 0.88;
    } else {
      refs.cardMat.emissive.set('#cde8fa');
      refs.cardMat.emissiveIntensity = 0.72;
    }
    refs.cardMat.userData.litIntensity = refs.cardMat.emissiveIntensity;
  }

  function handleSyncData(payload) {
    if (!payload || typeof payload !== 'object') return;
    STATE.userData = payload;

    // 管理员权限控制（控制三层管理中心热点与切换列表）
    STATE.isAdmin = Boolean(payload.isAdmin);

    // 同步“设为默认首页”开关 UI
    if (typeof payload.defaultWorldHome === 'boolean') {
      STATE.defaultWorldHome = payload.defaultWorldHome;
      const btnDef = document.getElementById('btn-default-world');
      if (btnDef) btnDef.setAttribute('aria-pressed', String(STATE.defaultWorldHome));
    }

    // 更新二层会员礼盒光效
    applyVipGlow(Number(payload.vipLevel || 0));

    // 重绘全部真实动态屏幕纹理
    if (typeof refreshAllLiveScreens === 'function') {
      refreshAllLiveScreens(payload);
    }

    // 若当前正在聚焦某点位，实时刷新其真实学习数据区
    if (STATE.mode === 'focus' && STATE.focusedItem && typeof renderInspectLiveContext === 'function') {
      renderInspectLiveContext(STATE.focusedItem);
    }

    // 仅在显式携带 ?focus=<id> 时自动聚焦
    if (!didInitialFocus && payload.initialFocus) {
      if (window.__mansionAppliedInitialFocus === payload.initialFocus) {
        didInitialFocus = true;
      } else {
        const targetItem = NAV_OBJECTS.find((o) => o.id === payload.initialFocus);
        if (targetItem && (!targetItem.adminOnly || STATE.isAdmin)) {
          didInitialFocus = true;
          if (typeof focusOnNavObject === 'function') {
            focusOnNavObject(targetItem, true);
            window.__mansionAppliedInitialFocus = targetItem.id;
          }
        }
      }
    }
  }

  // Serialize primitives only; retaining a Three.js object would pin the old iframe.
  window.captureWorldView = () => JSON.stringify({
    position: camera.position.toArray(), target: controls.target.toArray(),
    floor: STATE.floorCutaway, mode: STATE.camMode, orbit: STATE.autoOrbit,
    place: STATE.place, focus: STATE.mode === 'focus',
    season: STATE.syncRealSeason ? null : calendar.season
  });

  function handleCommand(msg) {
    const cmd = msg.cmd;
    if (cmd === 'restore_view' && typeof msg.view === 'string') {
      let view;
      try { view = JSON.parse(msg.view); } catch { return; }
      if (!view || ![view.position, view.target].every(v =>
        Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))) return;
      if (Number.isInteger(view.season) && view.season >= 0 && view.season <= 3) {
        STATE.syncRealSeason = false;
        calendar.season = view.season;
        resumeLocalTime(true);
      }
      if (view.focus || STATE.hasInitialUrlFocus || STATE.mode === 'focus') return;
      setCameraMode(view.mode);
      setFloorCutaway(view.floor, false, true);
      STATE.cameraTween = null;
      STATE.place = view.place;
      STATE.manualView = !view.place;
      camera.position.fromArray(view.position);
      controls.target.fromArray(view.target);
      controls.update();
      toggleAutoOrbit(Boolean(view.orbit));
      return;
    }
    if (cmd === 'resume_local_time') return resumeLocalTime(true);
    if (cmd === 'focus' && msg.id) {
      const target = NAV_OBJECTS.find((o) => o.id === msg.id);
      if (target && (!target.adminOnly || STATE.isAdmin)) {
        focusOnNavObject(target);
      }
    } else if (cmd === 'focus_instant' && msg.id) {
      const target = NAV_OBJECTS.find((o) => o.id === msg.id);
      if (target && (!target.adminOnly || STATE.isAdmin)) {
        focusOnNavObject(target, true);
      }
    } else if (cmd === 'reset_instant') {
      const pb = document.getElementById('pet-action-bar');
      if (pb) pb.hidden = true;
      if (typeof closeAllHudPanels === 'function') closeAllHudPanels();
      setCameraMode('god');
      toggleAutoOrbit(false);
      if (STATE.mode === 'focus') exitFocusMode(false);
      setFloorCutaway('all', false, true);
      if (typeof camera !== 'undefined' && typeof controls !== 'undefined' && typeof GOD_CAM_POS !== 'undefined') {
        camera.position.copy(GOD_CAM_POS);
        controls.target.copy(GOD_CAM_TARGET);
        STATE.cameraTween = null;
        controls.update();
        camera.projectionMatrix.elements[9] = 0;
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      }
      if (typeof showPinsBriefly === 'function') showPinsBriefly(3000);
    } else if (cmd === 'season') {
      if (Number.isInteger(msg.season) && msg.season >= 0 && msg.season <= 3) {
        calendar.season = msg.season;
        STATE.syncRealSeason = false;
      }
      if (Number.isInteger(msg.hour) && msg.hour >= 0 && msg.hour <= 3) {
        calendar.hour = msg.hour;
        STATE.syncRealTime = false;
        STATE.isManualTimePreview = true;
      }
      syncClockAndSeason({ refresh: true });
    } else if (cmd === 'ai_pulse') {
      if (window.__mansionAiCore) {
        window.__mansionAiCore.boostUntil = performance.now() + 4500;
      }
      if (typeof catPet !== 'undefined' && catPet) catPet.hopHappy();
    } else if (cmd === 'reset') {
      setCameraMode('god');
      toggleAutoOrbit(false);
      if (STATE.mode === 'focus') exitFocusMode(true);
      else setFloorCutaway('all', true);
    }
  }

  window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin || event.source !== window.parent) return;
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'MANSION_SYNC_DATA') {
      handleSyncData(msg.payload);
    } else if (msg.type === 'MANSION_VISIBILITY') {
      STATE.hostHidden = !msg.visible;
      syncWorldVisibility();
      if (msg.visible) {
        if (typeof clock !== 'undefined' && clock) {
          clock.getDelta();
        }
        // 返回浮光屿时重新校准当地时间与季节
        refreshLocalClock();
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (w > 0 && h > 0 && typeof renderer !== 'undefined' && renderer && typeof camera !== 'undefined' && camera) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          if (STATE.mode === 'focus') {
            const shift = Math.min(.22, (w < 768 ? 96 : 122) / h);
            camera.projectionMatrix.elements[9] = -shift;
            camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
          }
          syncRenderSize();
        }
        if (STATE.mode === 'explore' && !STATE.immersiveMode && typeof showPinsBriefly === 'function') {
          showPinsBriefly(3000);
        }
      }
    } else if (msg.type === 'MANSION_COMMAND') {
      handleCommand(msg);
    }
  });

  function refreshLocalClock() {
    if (document.hidden || STATE.pageHidden) return;
    refreshAllLiveScreens(null);
    if (STATE.syncRealTime || STATE.syncRealSeason) syncClockAndSeason();
    else updateSkiesPanelUI();
  }
  let coolDown;
  function syncWorldVisibility() {
    STATE.pageHidden = STATE.hostHidden || document.hidden || STATE.contextLost || STATE.frozen || false;
    clearTimeout(coolDown);
    clearTimeout(STATE.clockSyncTimer);
    if (STATE.pageHidden) {
      if (STATE.rafId != null) cancelAnimationFrame(STATE.rafId);
      STATE.rafId = null;
      coolDown = setTimeout(() => {
        if (!STATE.pageHidden || STATE.contextLost) return;
        trimSkylineCache(1);
        composer?.release?.();
        coast.releaseReflection?.();
      }, 30000);
    } else {
      if (!clock || !renderer) return;
      clock.getDelta();
      STATE.fpsSampleCount = 0;
      syncRenderSize();
      if (STATE.rafId == null) STATE.rafId = requestAnimationFrame(animate);
      scheduleClockSync();
    }
    window.dispatchEvent(new Event('world-visibility'));
  }
  window.syncWorldVisibility = syncWorldVisibility;
  function scheduleClockSync() {
    STATE.clockSyncTimer = window.setTimeout(() => {
      refreshLocalClock();
      if (!STATE.pageHidden) scheduleClockSync();
    }, 60000 - Date.now() % 60000);
  }
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      STATE.frozen = false;
      syncWorldVisibility();
    }
    refreshLocalClock();
  });
  if (!document.hidden) scheduleClockSync();
  window.addEventListener('pagehide', event => {
    STATE.frozen = true;
    syncWorldVisibility();
    if (event.persisted) return;
    clearTimeout(coolDown);
    clearTimeout(STATE.pinHideTimer);
    for (const release of [
      () => controls?.dispose(),
      () => composer?.release(),
      () => coast.releaseReflection?.(),
      () => trimSkylineCache(0),
      () => scene?.environment?.dispose(),
      () => renderer?.dispose(),
      () => renderer?.forceContextLoss()
    ]) {
      try { release(); }
      catch (error) { console.warn('[mansion] resource release failed', error); }
    }
  });
})();
