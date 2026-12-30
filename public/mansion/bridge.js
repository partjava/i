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

  function handleCommand(msg) {
    const cmd = msg.cmd;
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
      STATE.pageHidden = STATE.hostHidden || document.hidden;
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
          if (typeof pixelRatio === 'function') renderer.setPixelRatio(pixelRatio());
          renderer.setSize(w, h);
          if (typeof composer !== 'undefined' && composer) composer.setSize(w, h);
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
    if (STATE.syncRealTime || STATE.syncRealSeason) syncClockAndSeason();
    else updateSkiesPanelUI();
  }
  window.addEventListener('pageshow', refreshLocalClock);

  // 停留时每 60 秒自动检查一次当地时间变化并平滑过渡
  function scheduleClockSync() {
    STATE.clockSyncTimer = window.setTimeout(() => {
      refreshLocalClock();
      scheduleClockSync();
    }, 60000 - Date.now() % 60000);
  }
  scheduleClockSync();

  // 页面卸载时释放定时器与渲染帧
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    if (STATE.rafId) {
      cancelAnimationFrame(STATE.rafId);
      STATE.rafId = null;
    }
    if (STATE.clockSyncTimer) {
      clearTimeout(STATE.clockSyncTimer);
      STATE.clockSyncTimer = null;
    }
    if (STATE.pinHideTimer) {
      clearTimeout(STATE.pinHideTimer);
      STATE.pinHideTimer = null;
    }
  });
})();
