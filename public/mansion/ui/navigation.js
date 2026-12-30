'use strict';

function getAccessibleNavObjects() {
  return NAV_OBJECTS.filter((item) => !item.adminOnly || STATE.isAdmin);
}

function escapeHtml(raw) {
  return String(raw || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

function renderInspectLiveContext(item) {
  const wrap = document.getElementById('inspect-live-context');
  if (!wrap) return;
  const data = STATE.userData;
  wrap.innerHTML = '';
  wrap.hidden = true;
  if (!data || !item) return;

  if (item.id === 'study') {
    if (data.lastCourse && data.lastCourse.title && data.lastCourse.route) {
      wrap.innerHTML = `
        <div class="live-ctx-row">
          <div class="live-ctx-meta">
            <span class="live-ctx-kicker">上次读到</span>
            <span class="live-ctx-value">${escapeHtml(data.lastCourse.title)}</span>
          </div>
          <button type="button" class="live-ctx-btn" data-route="${escapeHtml(data.lastCourse.route)}">继续阅读</button>
        </div>`;
      wrap.hidden = false;
    } else if (data.loggedIn && data.lastBook && data.lastBook.title) {
      wrap.innerHTML = `
        <div class="live-ctx-row">
          <div class="live-ctx-meta">
            <span class="live-ctx-kicker">上次翻阅</span>
            <span class="live-ctx-value">${escapeHtml(data.lastBook.title)}</span>
          </div>
          <button type="button" class="live-ctx-btn" data-route="/study/library">继续阅读</button>
        </div>`;
      wrap.hidden = false;
    }
  } else if (item.id === 'code') {
    if (data.lastCode && data.lastCode.fileName) {
      wrap.innerHTML = `
        <div class="live-ctx-row">
          <div class="live-ctx-meta">
            <span class="live-ctx-kicker">上次编辑</span>
            <span class="live-ctx-value is-mono">${escapeHtml(data.lastCode.fileName)}</span>
          </div>
          <button type="button" class="live-ctx-btn" data-route="/code/editor">继续编写</button>
        </div>`;
      wrap.hidden = false;
    }
  } else if (item.id === 'notes') {
    if (data.loggedIn && data.latestNoteTitle) {
      const noteRoute = data.latestNoteId ? `/notes/${encodeURIComponent(String(data.latestNoteId))}` : '/notes';
      wrap.innerHTML = `
        <div class="live-ctx-row">
          <div class="live-ctx-meta">
            <span class="live-ctx-kicker">最近笔记</span>
            <span class="live-ctx-value">${escapeHtml(data.latestNoteTitle)}</span>
          </div>
          <button type="button" class="live-ctx-btn" data-route="${noteRoute}">打开看看</button>
        </div>`;
      wrap.hidden = false;
    }
  } else if (item.id === 'videos') {
    if (data.lastVideo && data.lastVideo.lessonTitle && data.lastVideo.route) {
      wrap.innerHTML = `
        <div class="live-ctx-row">
          <div class="live-ctx-meta">
            <span class="live-ctx-kicker">上次观看</span>
            <span class="live-ctx-value">${escapeHtml(data.lastVideo.lessonTitle)}</span>
          </div>
          <button type="button" class="live-ctx-btn" data-route="${escapeHtml(data.lastVideo.route)}">继续观看</button>
        </div>`;
      wrap.hidden = false;
    }
  } else if (item.id === 'data' && data.loggedIn) {
    const items = [];
    if (Number(data.todayStudyMinutes) > 0) items.push(`<span>今日 <b>${Number(data.todayStudyMinutes)}</b> 分钟</span>`);
    if (Number(data.streakDays) > 0) items.push(`<span>连续 <b>${Number(data.streakDays)}</b> 天</span>`);
    if (Number(data.studyHours) > 0) items.push(`<span>累计 <b>${Number(data.studyHours)}</b> 小时</span>`);
    if (Number(data.challengePassed) > 0) items.push(`<span>已完成 <b>${Number(data.challengePassed)}</b> 关</span>`);
    if (items.length > 0) {
      wrap.innerHTML = `<div class="live-ctx-stats">${items.join('')}</div>`;
      wrap.hidden = false;
    }
  }

  wrap.querySelectorAll('[data-route]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const target = btn.getAttribute('data-route');
      if (target) navigateToRoute(target);
    });
  });
}

function focusOnNavObject(item, instant = false) {
  if (STATE.mode === 'transition' || STATE.mode === 'preview') return;
  if (STATE.immersiveMode && typeof setImmersiveMode === 'function') {
    setImmersiveMode(false);
  }
  const petBar = document.getElementById('pet-action-bar');
  if (petBar) petBar.hidden = true;
  if (typeof closeAllHudPanels === 'function') closeAllHudPanels();

  toggleAutoOrbit(false);
  STATE.mode = 'focus';
  STATE.focusedItem = item;
  setCameraMode('god');

  if (item.floor === 1) setFloorCutaway('1', false, instant);
  else if (item.floor === 2) setFloorCutaway('2', false, instant);
  else setFloorCutaway('3', false, instant);

  dispatchHostMessage({ type: 'MANSION_FOCUS_CHANGE', focusId: item.id });

  document.getElementById('inspect-floor').textContent = item.floorLabel;
  document.getElementById('inspect-room').textContent = item.roomName;
  document.getElementById('inspect-card-inner')?.style.setProperty('--inspect-accent', item.accent || '#D4AD72');
  document.getElementById('inspect-object-name').textContent = item.objectName;
  document.getElementById('inspect-desc').textContent = item.desc;
  document.getElementById('inspect-cta-text').textContent = item.ctaLabel || `进入${item.navTitle}`;

  const kbdEl = document.getElementById('inspect-cta-kbd');
  if (kbdEl) {
    if (item.shortcutHint) {
      kbdEl.textContent = item.shortcutHint;
      kbdEl.hidden = false;
    } else {
      kbdEl.hidden = true;
    }
  }

  renderInspectLiveContext(item);

  const secWrap = document.getElementById('inspect-secondary-actions');
  if (secWrap) {
    secWrap.innerHTML = '';
    (item.secondaryActions || []).forEach((sa) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'inspect-sec-btn';
      btn.textContent = sa.label;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (sa.action === 'toggle-holo-mode' && typeof window.toggleFloor3HoloMode === 'function') {
          window.toggleFloor3HoloMode();
          showToast('已切换沙盘内容');
        } else if (sa.action === 'open-sanctuary') {
          if (!dispatchHostMessage({ type: 'MANSION_OPEN_SANCTUARY' })) {
            window.location.href = '/sanctuary/index.html';
          }
        } else if (sa.action === 'open-robot') {
          if (!dispatchHostMessage({ type: 'MANSION_OPEN_ROBOT' })) {
            navigateToRoute('/tools/ai-assistant');
          }
        } else if (sa.route) {
          navigateToRoute(sa.route);
        }
      });
      secWrap.appendChild(btn);
    });
  }

  inspectCard.classList.add('is-visible');
  inspectCard.setAttribute('aria-hidden', 'false');
  if (typeof syncPinControlsUI === 'function') syncPinControlsUI();

  const camDest = item.targetPos.clone().add(item.camOffset);
  const camTarget = item.targetPos.clone().add(
    new THREE.Vector3(0, ({ home: .08, game: .31, vip: .25, graph: .17, ai: .11, challenge: -.13, notes: .09, code: .03 })[item.id] || 0, 0)
  );
  if (instant) {
    const finalPos = camDest.clone().sub(camTarget).multiplyScalar(Math.max(1, 1.06 / camera.aspect)).add(camTarget);
    camera.position.copy(finalPos);
    controls.target.copy(camTarget);
    STATE.cameraTween = null;
    controls.update();
    const shift = Math.min(.22, (innerWidth < 768 ? 96 : 122) / innerHeight);
    camera.projectionMatrix.elements[9] = -shift;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  } else {
    startCameraTween(camDest, camTarget, 820);
  }
}

function exitFocusMode(resetCam = true) {
  STATE.mode = 'explore';
  STATE.focusedItem = null;
  toggleAutoOrbit(false);
  inspectCard.classList.remove('is-visible');
  inspectCard.setAttribute('aria-hidden', 'true');
  inspectCard.style.removeProperty('--drag-y');
  dispatchHostMessage({ type: 'MANSION_FOCUS_CHANGE', focusId: null });

  if (resetCam) {
    setFloorCutaway('all', false);
    startCameraTween(GOD_CAM_POS, GOD_CAM_TARGET, 820);
    if (typeof showPinsBriefly === 'function') showPinsBriefly(3000);
  } else if (typeof syncPinControlsUI === 'function') {
    syncPinControlsUI();
  }
}

function triggerDiveIntoModule(item) {
  if (STATE.mode === 'preview') return;
  navigateToPage(item);
}

function openModulePreview(item) {
  STATE.mode = 'preview';
  document.getElementById('prev-floor-tag').textContent = `${item.floorLabel} · ${item.roomName}`;
  document.getElementById('prev-title').textContent = item.objectName;
  document.getElementById('prev-desc').textContent = item.desc;

  const cardsWrap = document.getElementById('prev-cards');
  cardsWrap.innerHTML = (item.cards || []).map((c) => `
    <div class="preview-card">
      <span class="preview-tag">${escapeHtml(c.tag)}</span>
      <h3>${escapeHtml(c.title)}</h3>
      <p>${escapeHtml(c.desc)}</p>
    </div>
  `).join('');

  modulePreview.classList.remove('hidden');
  requestAnimationFrame(() => {
    modulePreview.classList.remove('opacity-0');
    if (transitionVeil) transitionVeil.classList.remove('active');
  });
}

function closeModulePreview() {
  modulePreview.classList.add('opacity-0');
  setTimeout(() => {
    modulePreview.classList.add('hidden');
    exitFocusMode(true);
  }, 320);
}

function spawnMiniHearts(worldPos, count = 3) {
  const p = worldPos.clone().project(camera);
  if (p.z > 1) return;
  const sx = (p.x * 0.5 + 0.5) * window.innerWidth;
  const sy = (-p.y * 0.5 + 0.5) * window.innerHeight;
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'pet-heart';
    el.textContent = i % 2 === 0 ? '♥' : '✦';
    el.style.left = `${sx + (Math.random() - 0.5) * 26}px`;
    el.style.top = `${sy + (Math.random() - 0.5) * 16}px`;
    el.style.setProperty('--dx', `${(Math.random() - 0.5) * 44}px`);
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }
}

// Mobile swipe-down to dismiss inspect card
(function bindInspectSheetSwipe() {
  if (!inspectCard) return;
  let startY = 0;
  let dragging = false;
  let deltaY = 0;

  inspectCard.addEventListener('pointerdown', (e) => {
    if (window.innerWidth > 768) return;
    if (!e.isPrimary || e.button !== 0 || e.target.closest('button')) return;
    const sheet = e.target.closest('.inspect-card-inner');
    if (!sheet || (sheet.scrollHeight > sheet.clientHeight && !e.target.closest('.inspect-sheet-handle'))) return;
    inspectCard.setPointerCapture(e.pointerId);
    dragging = true;
    startY = e.clientY;
    deltaY = 0;
  });
  inspectCard.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    deltaY = Math.max(0, e.clientY - startY);
    inspectCard.style.setProperty('--drag-y', `${deltaY}px`);
  });
  const endDrag = (event) => {
    if (!dragging) return;
    dragging = false;
    inspectCard.style.removeProperty('--drag-y');
    if (event.type === 'pointerup' && deltaY > 68) {
      exitFocusMode(true);
    }
    deltaY = 0;
  };
  inspectCard.addEventListener('pointerup', endDrag);
  inspectCard.addEventListener('pointercancel', endDrag);
})();
