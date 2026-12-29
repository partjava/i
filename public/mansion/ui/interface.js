'use strict';
    /**
     * =========================================================================
     * 11. 底部 9 大模块导航栏与交互事件绑定
     * =========================================================================
     */
const shapes={
  home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  hub:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.35-4.35',
  study:'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z',
  videos:'M3 6h18v12H3zM10 9.5l5 2.5-5 2.5z',
  admin:'M12 2 3 6v6c0 5.5 3.8 9.8 9 11 5.2-1.2 9-5.5 9-11V6l-9-4z',
  game:'M7 6h10q3 0 4 6l1 5q0 4-4 1l-2.5-2.5h-7L6 18q-4 3-4-1l1-5q1-6 4-6zM6 11h4m-2-2v4m7-1h.1m2.4-2h.1',
  data:'M4 4v16h17M8 16v-4m5 4V5m5 11V9',
  notes:'M6 3h12q2 0 2 2v14q0 2-2 2H6q-2 0-2-2V5q0-2 2-2zM8 3v18m3-13h5m-5 4h3',
  code:'M7 7l-5 5 5 5m10 0 5-5-5-5m-3-3-4 16',
  challenge:'M7 3h10v6a5 5 0 1 1-10 0zM7 5H2q0 7 6 7m9-7h5q0 7-6 7m-4 2v6m-5 1h10',
  vip:'M3 7l5 5 4-8 4 8 5-5-2 11H5zM6 21h12',
  graph:'M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM22 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM10 7l-4 8m8-8 4 8M8 18h8',
  ai:'M7 7h10q4 0 4 4v5q0 4-4 4H7q-4 0-4-4v-5q0-4 4-4zM12 7V3m-1 0h2M8 12v3m8-3v3M1 12v3m22-3v3',
  day:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0zM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  dusk:'M2 16h20M6 20h12M6 16a6 6 0 1 1 12 0M12 3v3M3 7l2 2m14 0 2-2',
  night:'M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14z'
};
function symbol(name){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+shapes[name]+'"/></svg>'}
function connectPanel(){
  const more=document.getElementById('more'), menu=document.getElementById('settings');
  function open(value){menu.hidden=!value;more.setAttribute('aria-expanded',String(value))}
  for(const id of Object.keys(listDestinations())){
    document.getElementById('cam-'+id).onclick=()=>{
      open(false);
      if(STATE.mode==='focus')exitFocusMode(false);
      setCameraMode('god');toggleAutoOrbit(false);setFloorCutaway('all',false);
      STATE.place=id;
      frameDestination(1300);
    };
  }
  document.getElementById('cam-rail').onclick=()=>{
    open(false);if(STATE.mode==='focus')exitFocusMode(false);
    toggleAutoOrbit(false);setFloorCutaway('all',false);setCameraMode('rail');
    startCameraTween(bayLine.eye,bayLine.focus,1150);
    showToast('🚝 跨海轻轨随车漫游 · 拖动或点「重置视角」退出');
  };
  document.getElementById('cam-drone')?.addEventListener('click', () => {
    open(false);
    if (STATE.mode === 'focus') exitFocusMode(false);
    toggleAutoOrbit(false);
    setFloorCutaway('all', false);
    STATE.droneTourTime = 0;
    setCameraMode('drone');
    if (typeof getDroneTourPose === 'function') {
      const p0 = getDroneTourPose(0);
      startCameraTween(p0.pos, p0.target, 1100);
    }
    showToast('🛸 无人机巡岛航拍 · 拖动或点「重置视角」退出');
  });
  document.getElementById('btn-back-site')?.addEventListener('click', () => {
    navigateToRoute('/?classic=1');
  });
  document.getElementById('btn-sync-time')?.addEventListener('click', (e) => {
    STATE.syncRealTime = !STATE.syncRealTime;
    e.currentTarget.setAttribute('aria-pressed', String(STATE.syncRealTime));
    if (STATE.syncRealTime && typeof window.syncMansionToRealClock === 'function') {
      window.syncMansionToRealClock();
      showToast('🕒 已同步现实时间光影');
    }
  });
  document.getElementById('btn-default-world')?.addEventListener('click', (e) => {
    STATE.defaultWorldHome = !STATE.defaultWorldHome;
    e.currentTarget.setAttribute('aria-pressed', String(STATE.defaultWorldHome));
    dispatchHostMessage({ type: 'MANSION_SET_DEFAULT_HOME', enabled: STATE.defaultWorldHome });
    showToast(STATE.defaultWorldHome ? '🏝 已设为默认首页（访问 / 自动进入浮光屿）' : '已恢复经典首页为默认入口');
  });
  const petBar = document.getElementById('pet-action-bar');
  document.getElementById('pet-btn-close')?.addEventListener('click', () => {
    if (petBar) petBar.hidden = true;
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
  more.onclick=()=>open(menu.hidden);
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&!more.contains(e.target))open(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')open(false)});
  for(const [id,key] of [['orbit','autoOrbit'],['shield','shieldActive']]){
    const btn=document.getElementById('btn-'+id);
    const sync=()=>btn.setAttribute('aria-pressed',String(STATE[key]));
    btn.addEventListener('click',sync);sync();
  }
  syncPinControlsUI();
  document.getElementById('cam-pair').onclick=()=>{open(false);pairPortrait()};
  for(const key of ['cat','dog','reset'])document.getElementById('cam-'+key).addEventListener('click',()=>open(false));
}
    function syncPinControlsUI() {
      const on = Boolean(STATE.showPins);
      if (pinOverlay) {
        pinOverlay.classList.toggle('is-visible', on && STATE.mode === 'explore');
      }
      const hudBtn = document.getElementById('btn-hud-pins');
      const hudText = document.getElementById('hud-pins-text');
      if (hudBtn) {
        hudBtn.setAttribute('aria-pressed', String(on));
        hudBtn.setAttribute('aria-label', on ? '隐藏空间标记' : '显示空间标记');
      }
      if (hudText) hudText.textContent = on ? '隐藏标记' : '显示标记';
      const settingsBtn = document.getElementById('btn-pins');
      if (settingsBtn) settingsBtn.setAttribute('aria-pressed', String(on));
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
      if (STATE.mode !== 'explore') return;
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

    function buildBottomModuleDock() {
      if (!moduleDock) return;
      moduleDock.innerHTML = '';
      NAV_OBJECTS.filter((item) => item.dock || (item.adminOnly && STATE.isAdmin)).forEach((item) => {
        const btn = document.createElement('button');
        btn.className = 'dock-item px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap flex items-center gap-1.5';
        btn.dataset.id = item.id;
        btn.innerHTML = symbol(item.id)+'<span>'+item.navTitle+'</span>';
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (STATE.mode === 'focus' && STATE.focusedItem?.id === item.id) {
            triggerDiveIntoModule(item, e.clientX, e.clientY);
          } else {
            focusOnNavObject(item);
          }
        });
        btn.addEventListener('mouseenter', () => {
          if (STATE.mode === 'explore') STATE.hoveredId = item.id;
        });
        btn.addEventListener('mouseleave', () => {
          if (STATE.hoveredId === item.id) STATE.hoveredId = null;
        });
        moduleDock.appendChild(btn);
      });
    }

    function updateDockActiveState() {
      if (!moduleDock) return;
      moduleDock.querySelectorAll('.dock-item').forEach((el) => {
        const id = el.dataset.id;
        el.classList.toggle('is-active', STATE.focusedItem?.id === id);
        el.classList.toggle('is-hovered', STATE.hoveredId === id && STATE.focusedItem?.id !== id);
      });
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
      window.addEventListener('resize', () => {
        const w = window.innerWidth, h = window.innerHeight;
        camera.aspect = w / h;if(STATE.camMode==='pair')pairPortrait();skyMat.uniforms.portrait.value=camera.aspect<.9?1:0;
        frameHome();
        controls.maxDistance = Math.max(108,GOD_CAM_POS.length()*2.2);
        if(STATE.place)frameDestination(360);
        else if(STATE.mode==='explore'&&STATE.camMode==='god'&&!STATE.manualView)setFloorCutaway(STATE.floorCutaway);
        else if(STATE.mode==='focus'&&STATE.focusedItem) focusOnNavObject(STATE.focusedItem);
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(pixelRatio());renderer.setSize(w, h);
        if (composer) composer.setSize(w, h);

      });

      document.addEventListener('visibilitychange', () => {
        STATE.pageHidden = document.hidden;
        if(!document.hidden)clock.getDelta();
      });

      // 顶部楼层剖切按钮
      document.getElementById('fl-all').addEventListener('click', () => {
        if (STATE.mode === 'focus') exitFocusMode(false);
        setFloorCutaway('all', true);
      });
      document.getElementById('fl-1').addEventListener('click', () => {
        if (STATE.mode === 'focus') exitFocusMode(false);
        setFloorCutaway('1', true);
      });
      document.getElementById('fl-2').addEventListener('click', () => {
        if (STATE.mode === 'focus') exitFocusMode(false);
        setFloorCutaway('2', true);
      });
      document.getElementById('fl-3').addEventListener('click', () => {
        if (STATE.mode === 'focus') exitFocusMode(false);
        setFloorCutaway('3', true);
      });

      // 日光 / 暮色夜景切换 & 护盾 & 巡航
      setupSkies();
      document.getElementById('btn-shield')?.addEventListener('click', toggleHoloShield);
      document.getElementById('btn-orbit')?.addEventListener('click', () => toggleAutoOrbit());

      // 微光交互点开关（顶栏与设置菜单共用）
      document.getElementById('btn-hud-pins')?.addEventListener('click', togglePinsManual);
      document.getElementById('btn-pins')?.addEventListener('click', togglePinsManual);

      // 品牌 Logo 与视角重置
      const resetAllView = (notify = false) => {
        const pb = document.getElementById('pet-action-bar');
        if (pb) pb.hidden = true;
        setCameraMode('god');
        toggleAutoOrbit(false);
        if (STATE.mode === 'focus') exitFocusMode(true);
        else setFloorCutaway('all', true);
        if (typeof showPinsBriefly === 'function') showPinsBriefly(3000);
        if (notify) showToast('↺ 已重置至全景视角');
      };
      document.getElementById('btn-brand-reset').addEventListener('click', () => resetAllView(false));
      document.getElementById('btn-hud-reset')?.addEventListener('click', () => resetAllView(true));
      document.getElementById('cam-reset')?.addEventListener('click', () => resetAllView(true));


      // 萌宠跟随视角
      document.getElementById('cam-cat')?.addEventListener('click', () => setCameraMode('cat'));

      document.getElementById('cam-dog')?.addEventListener('click', () => setCameraMode('dog'));


      // Step 1 检视卡片按钮
      document.getElementById('btn-close-inspect').addEventListener('click', () => exitFocusMode(true));
      document.getElementById('btn-enter-now').addEventListener('click', (e) => {
        if (STATE.focusedItem) triggerDiveIntoModule(STATE.focusedItem, e.clientX, e.clientY);
      });
      document.getElementById('btn-prev-obj').addEventListener('click', () => {
        if (!STATE.focusedItem) return;
        const idx = NAV_OBJECTS.findIndex((o) => o.id === STATE.focusedItem.id);
        focusOnNavObject(NAV_OBJECTS[(idx - 1 + NAV_OBJECTS.length) % NAV_OBJECTS.length]);
      });
      document.getElementById('btn-next-obj').addEventListener('click', () => {
        if (!STATE.focusedItem) return;
        const idx = NAV_OBJECTS.findIndex((o) => o.id === STATE.focusedItem.id);
        focusOnNavObject(NAV_OBJECTS[(idx + 1) % NAV_OBJECTS.length]);
      });

      // 预览页返回按钮
      document.getElementById('btn-return-mansion').addEventListener('click', closeModulePreview);
      document.getElementById('btn-return-mansion-2').addEventListener('click', closeModulePreview);

      // 键盘快捷键 (ESC 返回全景，左右方向键切换物品)
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          const pb = document.getElementById('pet-action-bar'); if (pb) pb.hidden = true;
          if (STATE.mode === 'preview') closeModulePreview();
          else if (STATE.mode === 'focus') exitFocusMode(true);
          else if (STATE.camMode !== 'god' || STATE.place) resetAllView(false);
        } else if (STATE.mode === 'focus' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
          const idx = NAV_OBJECTS.findIndex((o) => o.id === STATE.focusedItem.id);
          const step = e.key === 'ArrowRight' ? 1 : -1;
          focusOnNavObject(NAV_OBJECTS[(idx + step + NAV_OBJECTS.length) % NAV_OBJECTS.length]);
        }
      });

      // Canvas 指针交互（精准区分拖拽旋转与轻点选中）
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
        const petHits = raycaster.intersectObjects([catPet,dogPet].filter(p=>p.rig.root.visible).map(p=>p.rig.hitMesh),false);
        const carHits = raycaster.intersectObjects(evCars.map((c) => c.hitMesh), false);

        if (navHits.length > 0) {
          STATE.hoveredId = navHits[0].object.userData.navId;
          dom.style.cursor = 'pointer';
        } else {
          STATE.hoveredId = null;
          dom.style.cursor = (petHits.length > 0 || carHits.length > 0 || STATE.mode === 'focus') ? 'pointer' : 'grab';
        }
      });

      dom.addEventListener('pointercancel', () => STATE.pointerDown.active=false);
      dom.addEventListener('pointerup', (e) => {
        if (!STATE.pointerDown.active) return;
        STATE.pointerDown.active = false;
        const moveDist = Math.hypot(e.clientX - STATE.pointerDown.x, e.clientY - STATE.pointerDown.y);
        if (moveDist > 6 || e.button !== 0) return; // 超过 6px 视为拖拽旋转相机，不触发点击

        if (STATE.mode === 'transition' || STATE.mode === 'preview') return;

        STATE.pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
        STATE.pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(STATE.pointerNDC, camera);

        // 1) 优先检测是否点击了萌宠（点猫/狗开心蹦跳冒爱心）
        const petHits = raycaster.intersectObjects([catPet,dogPet].filter(p=>p.rig.root.visible).map(p=>p.rig.hitMesh),false);
        if (petHits.length > 0) {
          const pid = petHits[0].object.userData.petId;
          const bar = document.getElementById('pet-action-bar');
          const barTitle = document.getElementById('pet-action-title');
          const barChat = document.getElementById('pet-btn-chat');
          if (pid === 'cat') {
            catPet.hopHappy();
            showToast('🐾 禾硙蹭了蹭你的指尖，随时可以向它提问！');
            if (bar && barTitle && barChat) {
              bar.dataset.pet = 'cat';
              barTitle.textContent = '🐾 禾硙奶牛猫 · AI 伴侣';
              barChat.style.display = '';
              bar.hidden = false;
            }
          } else {
            dogPet.hopHappy();
            const dogTips = [
              '🐶 小哈摇着尾巴：刷题累了？去右上角坐趟跨海轻轨看看海吧！',
              '🐶 小哈：海洋馆夜里有鳐鱼光影秀，很适合放空 3 分钟～',
              '🐶 小哈：今日打卡别忘了去 2F 露台挑战星图闯关哦！',
            ];
            showToast(dogTips[Math.floor(Math.random() * dogTips.length)]);
            if (bar && barTitle && barChat) {
              bar.dataset.pet = 'dog';
              barTitle.textContent = '🐶 小哈 · 巡岛向导';
              barChat.style.display = 'none';
              bar.hidden = false;
            }
          }
          return;
        }

        // 2) 检测是否点击了门口新能源轿跑（唤醒大灯彩蛋）
        const carHits = raycaster.intersectObjects(evCars.map((c) => c.hitMesh), false);
        if (carHits.length > 0) {
          const ev = evCars[carHits[0].object.userData.evIndex];
          if (ev) {
            ev.flashTimer = 1.2;
            showToast('⚡ 智能纯电轿跑 LED 矩阵大灯已唤醒');
          }
          return;
        }

        // 3) 检测是否点击了 9 大真实智能家居物品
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

        // 4) 第二步交互：在聚焦某物品的状态下，轻点画面任意空白处立即进入对应模块！
        if (STATE.mode === 'focus' && STATE.focusedItem) {
          triggerDiveIntoModule(STATE.focusedItem, e.clientX, e.clientY);
        }
      });
    }
