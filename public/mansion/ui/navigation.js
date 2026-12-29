'use strict';
function focusOnNavObject(item, instant = false) {
      if (STATE.mode === 'transition' || STATE.mode === 'preview') return;
      toggleAutoOrbit(false); STATE.mode = 'focus';
      STATE.focusedItem = item;
      setCameraMode('god');

      // 自动剖切上方遮挡楼层，确保镜头清晰直视目标物品
      if (item.floor === 1) setFloorCutaway('1', false, instant);
      else if (item.floor === 2) setFloorCutaway('2', false, instant);
      else setFloorCutaway('3', false, instant);

      dispatchHostMessage({ type: 'MANSION_FOCUS_CHANGE', focusId: item.id });

      // 更新底部建筑检视卡片信息
      document.getElementById('inspect-floor').textContent = item.floorLabel;
      document.getElementById('inspect-room').textContent = item.roomName;
      document.getElementById('inspect-route').textContent = item.route;
      document.getElementById('inspect-module-badge').textContent = item.navTitle;
      document.getElementById('inspect-card-inner')?.style.setProperty('--inspect-accent', item.accent || '#D4AD72');
      document.getElementById('inspect-object-name').textContent = item.objectName;
      document.getElementById('inspect-desc').textContent = item.desc;
      document.getElementById('inspect-cta-text').textContent = item.action === 'open-palette' ? '唤起全局命令中心 (Ctrl+K)' : `进入${item.navTitle}`;
      const secWrap = document.getElementById('inspect-secondary-actions');
      if (secWrap) {
        secWrap.innerHTML = '';
        (item.secondaryActions || []).forEach((sa) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'inspect-sec-btn';
          const iconSvg = sa.action === 'toggle-holo-mode'
            ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.66-5.66L20 8.5M20 12a8 8 0 0 1-13.66 5.66L4 15.5"/></svg>'
            : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';
          btn.innerHTML = `<span>${sa.label}</span>${iconSvg}`;
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (sa.action === 'toggle-holo-mode' && typeof window.toggleFloor3HoloMode === 'function') {
              window.toggleFloor3HoloMode();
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

      // 隐藏底部模块坞，弹出检视卡片
      bottomDockWrap?.classList.add('is-hidden');
      inspectCard.classList.add('is-visible');
      inspectCard.setAttribute('aria-hidden', 'false');
      if (typeof syncPinControlsUI === 'function') syncPinControlsUI();

      updateDockActiveState();
      const camDest = item.targetPos.clone().add(item.camOffset);
      const camTarget = item.targetPos.clone().add(new THREE.Vector3(0,({home:.08,game:.31,vip:.25,graph:.17,ai:.11,challenge:-.13,notes:.09,code:.03})[item.id]||0,0));
      if (instant) {
        const finalPos = camDest.clone().sub(camTarget).multiplyScalar(Math.max(1, 1.06 / camera.aspect)).add(camTarget);
        camera.position.copy(finalPos);
        controls.target.copy(camTarget);
        STATE.cameraTween = null;
        controls.update();
        const shift = Math.min(.2, (innerWidth < 720 ? 52 : 127) / innerHeight);
        camera.projectionMatrix.elements[9] = -shift;
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      } else {
        startCameraTween(camDest, camTarget, 850);
      }
    }

    function exitFocusMode(resetCam = true) {
      STATE.mode = 'explore';
      STATE.focusedItem = null;
      toggleAutoOrbit(false);
      inspectCard.classList.remove('is-visible');
      inspectCard.setAttribute('aria-hidden', 'true');
      bottomDockWrap?.classList.remove('is-hidden');
      updateDockActiveState();
      dispatchHostMessage({ type: 'MANSION_FOCUS_CHANGE', focusId: null });

      if (resetCam) {
        setFloorCutaway('all', false);
        startCameraTween(GOD_CAM_POS, GOD_CAM_TARGET, 850);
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
      document.getElementById('prev-obj-tag').textContent = item.objectName;
      document.getElementById('prev-title').textContent = `禾硙书房·Unolgy · ${item.navTitle}`;
      document.getElementById('prev-desc').textContent = item.desc;
      document.getElementById('prev-route-code').textContent = `window.location.href = '${item.route}'`;

      const cardsWrap = document.getElementById('prev-cards');
      cardsWrap.innerHTML = item.cards.map((c) => `
        <div class="preview-card rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm hover:shadow-md transition-shadow">
          <span class="inline-block px-2.5 py-0.5 rounded-md bg-sky-500/15 text-sky-400 text-xs font-semibold font-mono">${c.tag}</span>
          <h3 class="mt-3 text-base font-semibold text-slate-900">${c.title}</h3>
          <p class="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">${c.desc}</p>
        </div>
      `).join('');

      modulePreview.classList.remove('hidden');
      requestAnimationFrame(() => {
        modulePreview.classList.remove('opacity-0');
        transitionVeil.classList.remove('active');
      });
    }

    function closeModulePreview() {
      modulePreview.classList.add('opacity-0');
      setTimeout(() => {
        modulePreview.classList.add('hidden');
        exitFocusMode(true);
      }, 340);
    }

    function spawnMiniHearts(worldPos, count = 3) {
      const p = worldPos.clone().project(camera);
      if (p.z > 1) return;
      const sx = (p.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-p.y * 0.5 + 0.5) * window.innerHeight;
      for (let i = 0; i < count; i++) {
        const el = document.createElement('div');
        el.className = 'pet-heart';
        el.textContent = i % 2 === 0 ? '❤️' : '✨';
        el.style.left = `${sx + (Math.random() - 0.5) * 26}px`;
        el.style.top = `${sy + (Math.random() - 0.5) * 16}px`;
        el.style.setProperty('--dx', `${(Math.random() - 0.5) * 44}px`);
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 1150);
      }
    }
