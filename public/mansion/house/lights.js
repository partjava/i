'use strict';
    /**
     * =========================================================================
     * 7. 建筑基座、深灰玄武岩车道、两台写实新能源轿跑与现代下沉庭院
     * =========================================================================
     */
    function addWarmLight(parent, x, y, z, color = '#ffc884', dayInt = 1.6, nightInt = 4.6, dist = 10) {
      const pl = new THREE.PointLight(color, dayInt, dist, 1.4);
      pl.position.set(x, y, z);
      pl.userData.floor=parent;scene.add(pl);
      interiorLights.push({ light: pl, day: dayInt, night: nightInt });
      return pl;
    }

    function addCoveStrip(parent, x, y, z, w, h, d, color = '#ffdfb3', dayEm = 1.1, nightEm = 2.8) {
      if(color==="#38bdf8" && y<7.36)color="#ffb66c";
      const mat = new THREE.MeshStandardMaterial({
        color, emissive: color, emissiveIntensity: dayEm, roughness: 0.2
      });
      emissiveAccents.push({ mat, day: dayEm, night: nightEm });
      const strip = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      strip.position.set(x, y, z);
      parent.add(strip);
      return strip;
    }
