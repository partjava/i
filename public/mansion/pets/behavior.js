'use strict';
    class MansionPet {
      constructor(id, name, rig, startWp, speed) {
        this.id = id;
        this.name = name;
        this.rig = rig;
        this.curWp = startWp;
        this.speed = speed;
        this.state = 'idle'; // 'walk' | 'idle' | 'nap' | 'play'
        this.path = [];
        this.pathIdx = 0;
        this.timer = 9 + Math.random() * 4;
        this.jumpT = 0;
        this.walkCycle = 0;
        this.playCenter = new THREE.Vector3();
        this.playAngle = id === 'cat' ? 0 : Math.PI;
        this.rig.root.position.copy(WAYPOINTS[startWp].pos);
        scene.add(this.rig.root);
      }

      getRoomLabel() {
        return WAYPOINTS[this.curWp]?.label || '别墅里';
      }

      getLiveStatusText() {
        const room = this.getRoomLabel();
        if (this.state === 'nap') return `正在${room}小憩。`;
        if (this.state === 'play') return `正在${room}玩耍。`;
        if (this.state === 'walk' && this.path.length > 0) {
          const destKey = this.path[this.path.length - 1];
          const destLabel = WAYPOINTS[destKey]?.label || room;
          return destLabel === room ? `正在${room}散步。` : `正在去${destLabel}的路上。`;
        }
        const h = typeof calendar !== 'undefined' ? calendar.hour : 2;
        if (h === 0) return `正在${room}晒晨光。`;
        if (h === 1) return this.id === 'cat' ? `正在${room}晒太阳。` : `好像又想在${room}跑跑了。`;
        if (h === 2) return `正在${room}看日落。`;
        return `正在${room}安静休息。`;
      }

      goTo(wp, nextState = 'idle', nextDur = 3.8) {
        const p = findWaypointPath(this.curWp, wp);
        this.path = p;
        this.pathIdx = p.length > 1 ? 1 : 0;
        this.state = 'walk';
        this.nextState = nextState;
        this.nextDur = nextDur;
      }

      hopHappy() {
        this.jumpT = 1.0;
        this.waveUntil = performance.now() + 1780;
        spawnMiniHearts(this.rig.root.position.clone().add(new THREE.Vector3(0, 0.9, 0)), 3);
      }

      update(dt, elapsed) {
        const py = this.rig.root.position.y;
        const hiddenOn2 = py > 2.2 && py < 6.0 && (STATE.f2Lift > 0.04 || STATE.f2LiftTarget > 0.5);
        const hiddenOn3 = py >= 6.0 && (STATE.f3Lift > 0.04 || STATE.f3LiftTarget > 0.5);
        this.rig.root.visible = !(hiddenOn2 || hiddenOn3);

        let moving = false;
        let targetYaw = this.rig.root.rotation.y;

        if (STATE.camMode === 'pair') {
          this.rig.headG.rotation.y = Math.sin(elapsed * 1.4 + (this.id === 'cat' ? 0 : 1.9)) * .115;
          this.rig.headG.rotation.x = -.087;
        } else if (STATE.camMode === this.id && performance.now() < this.greet) {
          this.rig.headG.rotation.y = Math.sin(elapsed * 1.6) * .14;
        } else if (this.state === 'walk' && this.path.length > 0) {
          const wpKey = this.path[this.pathIdx];
          const dest = WAYPOINTS[wpKey].pos;
          const pos = this.rig.root.position;
          const diff = dest.clone().sub(pos);
          const dist = diff.length();

          if (dist < 0.12) {
            this.curWp = wpKey;
            if (this.pathIdx < this.path.length - 1) {
              this.pathIdx++;
            } else {
              this.state = this.nextState || 'idle';
              this.timer = this.nextDur || (3.5 + Math.random() * 3.5);
              if (this.state === 'play') {
                this.playCenter.copy(dest);
                if (petBall) petBall.position.set(dest.x, dest.y + 0.14, dest.z);
              }
            }
          } else {
            moving = true;
            pos.addScaledVector(diff.normalize(), Math.min(dist, this.speed * dt));
            targetYaw = Math.atan2(diff.x, diff.z);
          }
        } else if (this.state === 'play') {
          moving = true;
          this.timer -= dt;
          this.playAngle += dt * 2.4;
          const nx = this.playCenter.x + Math.cos(this.playAngle) * 0.95;
          const nz = this.playCenter.z + Math.sin(this.playAngle) * 0.95;
          targetYaw = Math.atan2(nx - this.rig.root.position.x, nz - this.rig.root.position.z);
          this.rig.root.position.set(nx, this.playCenter.y, nz);
          if (petBall && Math.random() < dt * 1.2) {
            petBall.userData.vel.set((Math.random() - 0.5) * 2.2, 0, (Math.random() - 0.5) * 2.2);
          }
          if (this.timer <= 0) { this.state = 'idle'; this.timer = 2.0; }
        } else if (this.state === 'nap') {
          this.timer -= dt;
          this.rig.bodyPivot.position.y = -.05 + Math.sin(elapsed * 1.8) * 0.015;
          this.rig.headG.rotation.x = 0.22;
          if (this.timer <= 0) { this.state = 'idle'; this.rig.headG.rotation.x = 0; this.timer = 1.0; }
        } else {
          this.timer -= dt;
          this.rig.headG.rotation.y = Math.sin(elapsed * 1.4 + (this.id === 'cat' ? 0 : 1.8)) * 0.34;
          if (this.timer <= 0) {
            const isNight = typeof calendar !== 'undefined' && calendar.hour === 3;
            const pool = isNight && typeof PET_INDOOR_STOPS !== 'undefined' ? PET_INDOOR_STOPS : PET_STOPS;
            const nxt = pool[Math.floor(Math.random() * pool.length)];
            const napChance = isNight ? 0.65 : 0.35;
            const shouldNap = (nxt === 'living_rug' || (isNight && nxt === 'bedroom_2f')) && Math.random() < napChance;
            const idleDur = isNight ? 7.5 + Math.random() * 5 : 3.5 + Math.random() * 3.5;
            this.goTo(nxt, shouldNap ? 'nap' : 'idle', shouldNap ? (isNight ? 10 : 6.0) : idleDur);
          }
        }

        if (moving) {
          let dYaw = targetYaw - this.rig.root.rotation.y;
          while (dYaw > Math.PI) dYaw -= Math.PI * 2;
          while (dYaw < -Math.PI) dYaw += Math.PI * 2;
          this.rig.root.rotation.y += dYaw * Math.min(1, dt * 8.5);
          this.rig.headG.rotation.y *= 0.88;
          this.rig.headG.rotation.x *= 0.85;

          this.walkCycle += dt * (this.state === 'play' ? 14 : 10.5);
          this.rig.bodyPivot.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.042;
          this.rig.legs[0].rotation.x = Math.sin(this.walkCycle) * 0.62;
          this.rig.legs[1].rotation.x = Math.sin(this.walkCycle) * 0.62;
          this.rig.legs[2].rotation.x = -Math.sin(this.walkCycle) * 0.62;
          this.rig.legs[3].rotation.x = -Math.sin(this.walkCycle) * 0.62;
        } else if (this.state !== 'nap') {
          this.rig.bodyPivot.position.y = Math.sin(elapsed * 2.4) * 0.02;
          this.rig.legs.forEach((l) => (l.rotation.x *= 0.82));
        }

        if (!moving && this.state !== 'nap') {
          this.rig.bodyPivot.position.y = Math.sin(elapsed * 2.6) * .007;
          this.rig.legs.forEach(l => l.rotation.x *= .72);
        }
        if (this.jumpT > 0.001) {
          this.jumpT = Math.max(0, this.jumpT - dt * 2.0);
          this.rig.bodyPivot.position.y += Math.sin(this.jumpT * Math.PI) * 0.34;
        }

        this.rig.pose(elapsed, moving, this.state === 'nap' && STATE.camMode !== this.id && STATE.camMode !== 'pair', dt);
        const wave = (this.waveUntil - performance.now()) / 1000;
        if (wave > 0 && !moving) {
          const lift = Math.min(1, wave * 5, Math.max(0, (1.46 - wave) * 6));
          this.rig.legs[0].rotation.x = -lift * 1.84;
          this.rig.legs[0].rotation.z = lift * (-.42 + .28 * Math.sin(wave * 14));
        } else {
          this.rig.legs[0].rotation.z = 0;
        }
        const tFreq = this.id === 'dog' ? (moving ? 13 : 8) : 3.2;
        this.rig.tailG.rotation.z = Math.sin(elapsed * tFreq) * (this.id === 'dog' ? 0.3 : 0.16);
      }
    }

    function buildPetsAndBall() {
      catPet = new MansionPet('cat', '禾硙', companion(false), 'living_rug', 2.05);
      dogPet = new MansionPet('dog', '小哈', companion(true), 'terrace_2f', 2.25);

      petBall = new THREE.Mesh(
        new THREE.SphereGeometry(0.135, 16, 14),
        new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 1.6, roughness: 0.2 })
      );
      petBall.position.set(-5.8, 0.16, 0.4);
      petBall.castShadow = true;
      petBall.userData = { vel: new THREE.Vector3() };
      scene.add(petBall);
    }
