'use strict';
/**
 * =========================================================================
 * 浮光屿 ↔ 禾硙书房·Unolgy（Next.js 宿主）双向通信桥接层
 * -------------------------------------------------------------------------
 * - Host -> Mansion:
 *     MANSION_SYNC_DATA  : 同步平台统计、用户画像、热力图、笔记、VIP、管理员权限、主题与初始聚焦
 *     MANSION_VISIBILITY : 叠加模态层（3D 书房 / AI 奶牛猫）打开时暂停后台 GPU 渲染
 *     MANSION_COMMAND    : 远程控制镜头聚焦、季节/时段切换、AI 脉冲联动或复位
 * - Mansion -> Host:
 *     MANSION_READY / MANSION_NAVIGATE / MANSION_OPEN_SANCTUARY /
 *     MANSION_OPEN_ROBOT / MANSION_OPEN_PALETTE / MANSION_SET_DEFAULT_HOME
 * =========================================================================
 */
(function () {
  let didInitialFocus = false;

  function applySkyHour(hourIndex) {
    if (typeof calendar === 'undefined' || typeof STATE === 'undefined') return;
    calendar.hour = hourIndex;
    STATE.lightMode = [0, 0, 1, 2][calendar.hour];
    STATE.isTwilight = STATE.lightMode !== 0;
    if (typeof coast !== 'undefined' && coast && coast.effect) {
      coast.effect.value = calendar.hour === 0 ? 1 : calendar.season === 3 && calendar.hour === 3 ? 2 : 0;
    }
    if (typeof applyLightingState === 'function') applyLightingState();
    const panel = document.getElementById('skies');
    if (panel) {
      panel.querySelectorAll('[data-hour]').forEach((b, i) => {
        b.setAttribute('aria-pressed', String(calendar.hour === i));
      });
    }
  }

  window.syncMansionToRealClock = function syncMansionToRealClock() {
    const h = new Date().getHours();
    let idx = 2;
    if (h >= 5 && h < 9) idx = 0;       // 晨曦
    else if (h >= 9 && h < 17) idx = 1; // 日光
    else if (h >= 17 && h < 20) idx = 2;// 黄昏
    else idx = 3;                       // 夜色
    applySkyHour(idx);
  };

  function applyVipGlow(vipLevel) {
    const refs = window.__mansionVipRefs;
    if (!refs || !refs.cardMat) return;
    if (vipLevel >= 2) {
      refs.cardMat.emissive.set('#f59e0b');
      refs.cardMat.emissiveIntensity = 1.65;
    } else if (vipLevel === 1) {
      refs.cardMat.emissive.set('#D4AD72');
      refs.cardMat.emissiveIntensity = 1.15;
    } else {
      refs.cardMat.emissive.set('#38bdf8');
      refs.cardMat.emissiveIntensity = 0.72;
    }
  }

  function handleSyncData(payload) {
    if (!payload || typeof payload !== 'object') return;

    // 管理员权限控制（控制 3F 刀片服务器机柜热点）
    const nextAdmin = Boolean(payload.isAdmin);
    if (STATE.isAdmin !== nextAdmin) {
      STATE.isAdmin = nextAdmin;
      if (typeof buildBottomModuleDock === 'function') buildBottomModuleDock();
    }

    // 同步“设为默认首页”开关 UI
    if (typeof payload.defaultWorldHome === 'boolean') {
      STATE.defaultWorldHome = payload.defaultWorldHome;
      const btnDef = document.getElementById('btn-default-world');
      if (btnDef) btnDef.setAttribute('aria-pressed', String(STATE.defaultWorldHome));
    }

    // 更新 2F VIP 礼盒晶体光效
    applyVipGlow(Number(payload.vipLevel || 0));

    // 重绘全部真实动态屏幕纹理（in-place 更新 CanvasTexture，保留材质克隆引用）
    if (typeof refreshAllLiveScreens === 'function') {
      refreshAllLiveScreens(payload);
    }

    // 默认保持浮光屿「秋 · 黄昏」全景视效，仅在显式携带 ?focus=<id> 时自动聚焦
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
      if (typeof msg.season === 'number' && msg.season >= 0 && msg.season <= 3) {
        calendar.season = msg.season;
      }
      if (typeof msg.hour === 'number' && msg.hour >= 0 && msg.hour <= 3) {
        applySkyHour(msg.hour);
      } else if (typeof applyLightingState === 'function') {
        applyLightingState();
      }
      const panel = document.getElementById('skies');
      if (panel) {
        panel.querySelectorAll('[data-season]').forEach((b, i) => {
          b.setAttribute('aria-pressed', String(calendar.season === i));
        });
      }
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
    if (event.origin !== window.location.origin) return;
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'MANSION_SYNC_DATA') {
      handleSyncData(msg.payload);
    } else if (msg.type === 'MANSION_VISIBILITY') {
      STATE.pageHidden = !msg.visible;
      if (msg.visible) {
        if (typeof clock !== 'undefined' && clock) {
          clock.getDelta();
        }
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (w > 0 && h > 0 && typeof renderer !== 'undefined' && renderer && typeof camera !== 'undefined' && camera) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          if (STATE.mode === 'focus') {
            const shift = Math.min(.2, (w < 720 ? 52 : 127) / h);
            camera.projectionMatrix.elements[9] = -shift;
            camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
          }
          if (typeof pixelRatio === 'function') renderer.setPixelRatio(pixelRatio());
          renderer.setSize(w, h);
          if (typeof composer !== 'undefined' && composer) composer.setSize(w, h);
        }
        if (STATE.mode === 'explore' && typeof showPinsBriefly === 'function') {
          showPinsBriefly(3000);
        }
      }
    } else if (msg.type === 'MANSION_COMMAND') {
      handleCommand(msg);
    }
  });

  // Notify host once the first WebGL panoramic frame finishes painting
  window.addEventListener('load', () => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (typeof dispatchHostMessage === 'function') {
          dispatchHostMessage({ type: 'MANSION_READY' });
        }
      });
    });
  });
})();
