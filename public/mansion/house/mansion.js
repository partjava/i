'use strict';
    /**
     * Register a Real Furnished Object as one of the 9 Interactive PartJava Navigation Targets
     */
    function registerRealNavObject(id, parentGroup, rootGroup, hitBoxSize, hitWorldOffset = new THREE.Vector3(), animFn = null) {
      const item = NAV_OBJECTS.find((o) => o.id === id);
      if (!item) return;

      // Collect emissive-capable highlight materials inside this real object
      const highlightMats = [];
      rootGroup.traverse((child) => {
        if (child.isMesh) {
          child.userData.navId = id;
          if (child.material && child.material.emissive) {
            const origMat = child.material;
            const ud = origMat.userData || {};
            const isScreen = Boolean(ud.isScreen);
            const skipClone = isScreen || Boolean(ud.noClone);
            if (!skipClone) {
              // Clone material once so hover glow affects only this object
              const cloned = origMat.clone();
              cloned.userData = Object.assign({}, origMat.userData);
              child.material = cloned;
              if (typeof emissiveAccents !== 'undefined' && Array.isArray(emissiveAccents)) {
                emissiveAccents.forEach((acc) => {
                  if (acc.mat === origMat) acc.mat = cloned;
                });
              }
            }
            highlightMats.push({
              mat: child.material,
              baseEmissive: child.material.emissive.clone(),
              baseIntensity: child.material.emissiveIntensity,
              isScreen
            });
          }
        }
      });

      // Invisible generous bounding collider for effortless clicking
      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(hitBoxSize.x, hitBoxSize.y, hitBoxSize.z),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.copy(item.targetPos).add(hitWorldOffset);
      hitMesh.userData = { navId: id };
      parentGroup.add(hitMesh);

      // Spatial architectural pin with icon + label (auto-hides after 3s, toggleable via HUD)
      const pinEl = document.createElement('button');
      pinEl.type = 'button';
      pinEl.className = 'arch-pin';
      pinEl.dataset.id = item.id;
      pinEl.title = `${item.navTitle} · ${item.objectName}`;
      pinEl.setAttribute('aria-label', `${item.navTitle}：${item.objectName}`);
      pinEl.style.setProperty('--pin-accent', item.accent || '#D4AD72');
      const iconHtml = typeof symbol === 'function' ? symbol(item.id) : '';
      pinEl.innerHTML = `
        <span class="arch-pin-pill">
          <span class="arch-pin-icon">${iconHtml}</span>
          <span class="arch-pin-label">${item.navTitle}</span>
        </span>
        <span class="arch-pin-dot"></span>
      `;
      pinEl.addEventListener('click', (e) => {
        e.stopPropagation();
        if (STATE.mode === 'focus' && STATE.focusedItem?.id === item.id) {
          triggerDiveIntoModule(item, e.clientX, e.clientY);
        } else if (STATE.mode !== 'transition' && STATE.mode !== 'preview') {
          focusOnNavObject(item);
        }
      });
      pinEl.addEventListener('mouseenter', () => {
        STATE.pinHoverCount = (STATE.pinHoverCount || 0) + 1;
        if (STATE.mode === 'explore') STATE.hoveredId = item.id;
      });
      pinEl.addEventListener('mouseleave', () => {
        STATE.pinHoverCount = Math.max(0, (STATE.pinHoverCount || 0) - 1);
        if (STATE.hoveredId === item.id) STATE.hoveredId = null;
        if (STATE.pinHoverCount === 0 && !STATE.pinsPinnedManual && STATE.showPins && typeof schedulePinAutoHide === 'function') {
          schedulePinAutoHide(800);
        }
      });
      pinOverlay.appendChild(pinEl);

      interactiveObjs.push({
        item, rootGroup, hitMesh, highlightMats, animFn, pinEl, hoverAmt: 0
      });
    }

    function buildThreeStoryMansion() {
      floor1Group = new THREE.Group();
      floor2Group = new THREE.Group();
      floor3Group = new THREE.Group();

      buildFloor1(floor1Group);
      buildFloor2(floor2Group);
      buildFloor3AIPenthouse(floor3Group);
      buildMaglevElevatorShaft();
      buildPatrolDrone();

      scene.add(floor1Group, floor2Group, floor3Group);
    }
