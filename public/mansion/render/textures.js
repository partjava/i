'use strict';
    /**
     * =========================================================================
     * 5. 高清程序化 PBR 材质纹理生成器 (木地板、卡拉拉大理石、格栅木、羊羔绒、真实真彩屏幕 UI)
     * =========================================================================
     */
    function makeWoodPlankTextures(base = '#c9a176', seam = '#9b744c', grain = '#b5895c', repeatX = 3, repeatY = 3) {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 512, 512);

      const bumpC = document.createElement('canvas');
      bumpC.width = 512; bumpC.height = 512;
      const bctx = bumpC.getContext('2d');
      bctx.fillStyle = '#909090';
      bctx.fillRect(0, 0, 512, 512);

      const rows = 8;
      const ph = 512 / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * ph;
        ctx.fillStyle = r % 3 === 0 ? 'rgba(255,248,238,0.07)' : r % 3 === 1 ? 'rgba(60,35,15,0.06)' : 'rgba(255,255,255,0.02)';
        ctx.fillRect(0, y, 512, ph);

        ctx.strokeStyle = grain;
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = 1.5;
        for (let g = 0; g < 6; g++) {
          ctx.beginPath();
          const gy = y + 6 + g * (ph / 6);
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(170, gy + (g % 2 ? 3 : -3), 340, gy - (g % 2 ? 2 : -2), 512, gy);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        ctx.strokeStyle = seam;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();

        bctx.strokeStyle = '#303030';
        bctx.lineWidth = 2.2;
        bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(512, y); bctx.stroke();

        const vx = ((r * 173 + 84) % 512);
        ctx.beginPath(); ctx.moveTo(vx, y); ctx.lineTo(vx, y + ph); ctx.stroke();
        bctx.beginPath(); bctx.moveTo(vx, y); bctx.lineTo(vx, y + ph); bctx.stroke();
      }

      const map = new THREE.CanvasTexture(c);
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(repeatX, repeatY);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;

      const bumpMap = new THREE.CanvasTexture(bumpC);
      bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
      bumpMap.repeat.set(repeatX, repeatY);
      return { map, bumpMap };
    }

    function makeCarraraMarbleTexture() {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#f5f6f7';
      ctx.fillRect(0, 0, 512, 512);

      for (let i = 0; i < 18; i++) {
        const gx = Math.random() * 512, gy = Math.random() * 512;
        const rad = 60 + Math.random() * 140;
        const grad = ctx.createRadialGradient(gx, gy, 5, gx, gy, rad);
        grad.addColorStop(0, 'rgba(180, 188, 198, 0.14)');
        grad.addColorStop(1, 'rgba(245, 246, 247, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 512);
      }

      for (let v = 0; v < 14; v++) {
        ctx.beginPath();
        let x = Math.random() * 512;
        let y = 0;
        ctx.moveTo(x, y);
        ctx.strokeStyle = v % 3 === 0 ? 'rgba(110, 118, 128, 0.24)' : 'rgba(148, 156, 166, 0.16)';
        ctx.lineWidth = v % 4 === 0 ? 2.4 : 1.1;
        for (let step = 0; step < 16; step++) {
          x += (Math.random() - 0.42) * 58;
          y += 34;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      return tex;
    }

    function makeFlutedSlatTextures(woodHex = '#8d623f', grooveHex = '#462c18') {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 512;
      const ctx = c.getContext('2d');
      const bc = document.createElement('canvas');
      bc.width = 512; bc.height = 512;
      const bctx = bc.getContext('2d');

      const slats = 24;
      const sw = 512 / slats;
      for (let i = 0; i < slats; i++) {
        const x = i * sw;
        const grad = ctx.createLinearGradient(x, 0, x + sw, 0);
        grad.addColorStop(0, grooveHex);
        grad.addColorStop(0.18, woodHex);
        grad.addColorStop(0.55, '#a87951');
        grad.addColorStop(0.84, woodHex);
        grad.addColorStop(1, grooveHex);
        ctx.fillStyle = grad;
        ctx.fillRect(x, 0, sw, 512);

        const bg = bctx.createLinearGradient(x, 0, x + sw, 0);
        bg.addColorStop(0, '#101010');
        bg.addColorStop(0.22, '#e8e8e8');
        bg.addColorStop(0.78, '#e8e8e8');
        bg.addColorStop(1, '#101010');
        bctx.fillStyle = bg;
        bctx.fillRect(x, 0, sw, 512);
      }

      const map = new THREE.CanvasTexture(c);
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.colorSpace = THREE.SRGBColorSpace;
      const bumpMap = new THREE.CanvasTexture(bc);
      bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
      return { map, bumpMap };
    }

    function makeBoucleTextures(baseHex = '#ebe5dc') {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 256);

      const bc = document.createElement('canvas');
      bc.width = 256; bc.height = 256;
      const bctx = bc.getContext('2d');
      bctx.fillStyle = '#808080';
      bctx.fillRect(0, 0, 256, 256);

      for (let i = 0; i < 4500; i++) {
        const x = Math.random() * 256, y = Math.random() * 256;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(130,118,105,0.12)';
        ctx.fillRect(x, y, 2, 2);
        const v = 90 + Math.floor(Math.random() * 90);
        bctx.fillStyle = `rgb(${v},${v},${v})`;
        bctx.fillRect(x, y, 2, 2);
      }
      const map = new THREE.CanvasTexture(c);
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(4, 4);
      map.colorSpace = THREE.SRGBColorSpace;
      const bumpMap = new THREE.CanvasTexture(bc);
      bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
      bumpMap.repeat.set(4, 4);
      return { map, bumpMap };
    }

    function makeFineGrainTexture(baseHex, variance = 16, repeat = 4) {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 256);
      const col = new THREE.Color(baseHex);
      const r0 = Math.round(col.r * 255), g0 = Math.round(col.g * 255), b0 = Math.round(col.b * 255);
      for (let i = 0; i < 6500; i++) {
        const d = Math.floor((Math.random() - 0.5) * variance * 2);
        ctx.fillStyle = `rgb(${Math.min(255, Math.max(0, r0 + d))},${Math.min(255, Math.max(0, g0 + d))},${Math.min(255, Math.max(0, b0 + d))})`;
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeat, repeat);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    // =========================================================================
    // Live Dynamic Screen Textures Registry & Brand Asset Preloader
    // =========================================================================
    const LIVE_SCREENS = {};
    let LAST_LIVE_DATA = null;
    let BRAND_LOGO_LIGHT = null;
    let BRAND_LOGO_MARK = null;

    function preloadBrandAssets() {
      const tryLoad = (src, cb) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => cb(img);
        img.src = src;
      };
      tryLoad('/images/heauio/heauio-light.png', (img) => {
        BRAND_LOGO_LIGHT = img;
        refreshAllLiveScreens(LAST_LIVE_DATA, true);
      });
      tryLoad('/images/heauio/logo-mark.png', (img) => {
        BRAND_LOGO_MARK = img;
        refreshAllLiveScreens(LAST_LIVE_DATA, true);
      });
    }
    preloadBrandAssets();

    function createLiveScreen(key, width, height, drawFn) {
      if (LIVE_SCREENS[key]) return LIVE_SCREENS[key].texture;
      const c = document.createElement('canvas');
      c.width = width; c.height = height;
      const ctx = c.getContext('2d');
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 8;
      const entry = { canvas: c, ctx, texture: tex, draw: drawFn };
      LIVE_SCREENS[key] = entry;
      paintScreen(entry, key);
      return tex;
    }

    // Record exactly which payload fields each drawing function reads, including
    // conditional branches. Nested values are compared by content across messages.
    function screenSignature(key, fields) {
      const data = LAST_LIVE_DATA || {};
      const minute = key === 'foyerPanel' ? Math.floor(Date.now() / 60000) : 0;
      return JSON.stringify([minute, ...Array.from(fields, field => data[field])]);
    }
    function paintScreen(entry, key) {
      const fields = new Set();
      const input = new Proxy(LAST_LIVE_DATA || {}, {
        get(target, field) {
          if (typeof field === 'string') fields.add(field);
          return target[field];
        }
      });
      entry.draw(entry.ctx, entry.canvas.width, entry.canvas.height, input);
      entry.fields = fields;
      entry.signature = screenSignature(key, fields);
      entry.texture.needsUpdate = true;
    }
    let pendingScreens = false, invalidateScreens = false;
    function refreshAllLiveScreens(data, force = false) {
      LAST_LIVE_DATA = data || LAST_LIVE_DATA || {};
      pendingScreens = true;
      invalidateScreens ||= force;
    }
    function flushLiveScreens() {
      if (!pendingScreens || STATE.pageHidden) return;
      pendingScreens = false;
      for (const [key, entry] of Object.entries(LIVE_SCREENS)) {
        try {
          if (invalidateScreens || entry.signature !== screenSignature(key, entry.fields)) {
            paintScreen(entry, key);
          }
        } catch (err) {
          console.warn('[mansion] live screen redraw failed:', err);
        }
      }
      invalidateScreens = false;
    }

    // Pure-white emissiveMap OLED material factory so screen UI stays true-color day & night
    function createScreenMaterial(texture, opts = {}) {
      const day = typeof opts.day === 'number' ? opts.day : 0.94;
      const night = typeof opts.night === 'number' ? opts.night : 0.98;
      const mat = new THREE.MeshStandardMaterial({
        color: '#121824',
        map: texture,
        emissive: '#ffffff',
        emissiveMap: texture,
        emissiveIntensity: night * 0.85,
        roughness: typeof opts.roughness === 'number' ? opts.roughness : 0.58,
        metalness: typeof opts.metalness === 'number' ? opts.metalness : 0.0,
        transparent: Boolean(opts.transparent),
        opacity: typeof opts.opacity === 'number' ? opts.opacity : 1.0,
        side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
      });
      mat.userData = { isScreen: true, noClone: true, litIntensity: night * 0.85 };
      if (typeof emissiveAccents !== 'undefined' && Array.isArray(emissiveAccents)) {
        emissiveAccents.push({ mat, day, night });
      }
      return mat;
    }

    function drawRoundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    function drawBrandWordmark(ctx, x, y, h, fallbackText = '禾硙书房') {
      if (BRAND_LOGO_LIGHT && BRAND_LOGO_LIGHT.naturalWidth > 0) {
        const w = (BRAND_LOGO_LIGHT.naturalWidth / BRAND_LOGO_LIGHT.naturalHeight) * h;
        ctx.drawImage(BRAND_LOGO_LIGHT, x, y, w, h);
        return w;
      }
      ctx.fillStyle = '#F2EDE4';
      ctx.font = `700 ${Math.round(h * 0.7)}px "Microsoft YaHei UI", "PingFang SC", sans-serif`;
      ctx.fillText(fallbackText, x, y + h * 0.76);
      return ctx.measureText(fallbackText).width;
    }

    function drawBrandEmblem(ctx, cx, cy, r) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fill();
      if (BRAND_LOGO_MARK && BRAND_LOGO_MARK.naturalWidth > 0) {
        ctx.clip();
        const pad = r * 0.16;
        ctx.drawImage(BRAND_LOGO_MARK, cx - r + pad, cy - r + pad, (r - pad) * 2, (r - pad) * 2);
      } else {
        ctx.fillStyle = '#1B3B6F';
        ctx.font = `700 ${Math.round(r * 0.9)}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('禾', cx, cy + 1);
      }
      ctx.restore();
    }

    function drawMiniCatIcon(ctx, cx, cy, s) {
      ctx.save();
      ctx.translate(cx, cy);
      // Soft halo
      ctx.fillStyle = 'rgba(212,173,114,0.18)';
      ctx.beginPath(); ctx.arc(0, 0, s * 1.45, 0, Math.PI * 2); ctx.fill();
      // Ears
      ctx.fillStyle = '#1E293B';
      ctx.beginPath(); ctx.moveTo(-s * 0.65, -s * 0.15); ctx.lineTo(-s * 0.85, -s * 0.98); ctx.lineTo(-s * 0.18, -s * 0.55); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(s * 0.65, -s * 0.15); ctx.lineTo(s * 0.85, -s * 0.98); ctx.lineTo(s * 0.18, -s * 0.55); ctx.closePath(); ctx.fill();
      // Head
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.82, s * 0.72, 0, 0, Math.PI * 2); ctx.fill();
      // Cow-cat patches
      ctx.fillStyle = '#1E293B';
      ctx.beginPath(); ctx.arc(-s * 0.42, -s * 0.3, s * 0.38, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.48, -s * 0.24, s * 0.34, 0, Math.PI * 2); ctx.fill();
      // Eyes
      ctx.fillStyle = '#D4AD72';
      ctx.beginPath(); ctx.arc(-s * 0.28, s * 0.04, s * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.28, s * 0.04, s * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(-s * 0.28, s * 0.04, s * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.28, s * 0.04, s * 0.06, 0, Math.PI * 2); ctx.fill();
      // Nose
      ctx.fillStyle = '#F4A6A6';
      ctx.beginPath(); ctx.arc(0, s * 0.2, s * 0.065, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // 1F Living Room 85" OLED TV: Authentic 禾硙书房 · Unolgy Homepage (1280×720)
    // -------------------------------------------------------------------------
    function makeHomeHeroScreenTexture() {
      return createLiveScreen('homeHero', 1280, 720, (ctx, w, h, data) => {
        const d = data || {};
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#0B1628');
        bg.addColorStop(0.55, '#12243E');
        bg.addColorStop(1, '#0E1C30');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Ambient warm-gold & sky glows
        const g1 = ctx.createRadialGradient(w * 0.80, h * 0.30, 30, w * 0.80, h * 0.30, 440);
        g1.addColorStop(0, 'rgba(110,180,226,0.24)');
        g1.addColorStop(1, 'rgba(110,180,226,0)');
        ctx.fillStyle = g1; ctx.fillRect(0, 0, w, h);

        const g2 = ctx.createRadialGradient(w * 0.22, h * 0.68, 30, w * 0.22, h * 0.68, 390);
        g2.addColorStop(0, 'rgba(212,173,114,0.22)');
        g2.addColorStop(1, 'rgba(212,173,114,0)');
        ctx.fillStyle = g2; ctx.fillRect(0, 0, w, h);

        // Subtle mist grid
        ctx.strokeStyle = 'rgba(255,255,255,0.035)';
        ctx.lineWidth = 1;
        for (let x = 80; x < w; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
        for (let y = 80; y < h; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

        // Top Liquid-Glass Navbar capsule
        ctx.fillStyle = 'rgba(255,255,255,0.09)';
        drawRoundRect(ctx, 56, 36, w - 112, 66, 33); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.24)'; ctx.lineWidth = 1.6; ctx.stroke();

        const logoW = drawBrandWordmark(ctx, 84, 51, 36, '禾硙');
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(84 + logoW + 16, 57, 1.5, 24);
        ctx.fillStyle = 'rgba(242,237,228,0.86)';
        ctx.font = '600 18px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('Unolgy', 84 + logoW + 30, 75);

        const navItems = ['首页', '书院', '编程', '挑战', '笔记', '图谱', '浮光屿'];
        ctx.font = '500 19px "Microsoft YaHei UI", sans-serif';
        navItems.forEach((nav, i) => {
          const nx = 490 + i * 96;
          if (i === 0) {
            ctx.fillStyle = 'rgba(212,173,114,0.22)';
            drawRoundRect(ctx, nx - 16, 50, 70, 38, 19); ctx.fill();
            ctx.fillStyle = '#F3D7A5';
          } else {
            ctx.fillStyle = 'rgba(242,237,228,0.78)';
          }
          ctx.fillText(nav, nx, 76);
        });

        // Hero left copy
        ctx.fillStyle = '#D4AD72';
        drawRoundRect(ctx, 68, 166, 224, 34, 17);
        ctx.fillStyle = 'rgba(212,173,114,0.16)'; ctx.fill();
        ctx.strokeStyle = 'rgba(212,173,114,0.48)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = '#EBCFA0';
        ctx.font = '600 16px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('禾硙书房 · UNOLGY', 94, 189);

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 62px Georgia, "Microsoft YaHei UI", serif';
        ctx.fillText('如禾生息，如硙精研', 68, 286);

        ctx.fillStyle = '#E5C38A';
        ctx.font = '600 32px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('安静、立体、会思考的陪伴式书房', 68, 348);

        ctx.fillStyle = 'rgba(226,232,240,0.82)';
        ctx.font = '400 22px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('双页拟真研读  ·  在线编程与算法演示  ·  禾硙 AI 伴学', 68, 404);

        // Primary & secondary CTA buttons
        const ctaGrad = ctx.createLinearGradient(68, 446, 286, 504);
        ctaGrad.addColorStop(0, '#E8C993');
        ctaGrad.addColorStop(1, '#C99F5E');
        ctx.fillStyle = ctaGrad;
        drawRoundRect(ctx, 68, 448, 226, 58, 16); ctx.fill();
        ctx.fillStyle = '#0E1C30';
        ctx.font = '700 21px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('进入书房首页 →', 102, 485);

        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        drawRoundRect(ctx, 314, 448, 182, 58, 16); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = '#F2EDE4';
        ctx.font = '600 21px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('代码实验室', 352, 485);

        // Right rounded showcase window: Warm sea-view study desk + glowing star-ring + mini cat
        ctx.save();
        drawRoundRect(ctx, 796, 152, 424, 358, 26);
        ctx.fillStyle = 'rgba(13,24,42,0.86)'; ctx.fill();
        ctx.strokeStyle = 'rgba(212,173,114,0.44)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.clip();

        // Warm sunset sea window inside preview card
        const seaG = ctx.createLinearGradient(796, 152, 796, 372);
        seaG.addColorStop(0, '#1D3557');
        seaG.addColorStop(0.55, '#3E5F8A');
        seaG.addColorStop(0.76, '#E2A478');
        seaG.addColorStop(0.80, '#1E3A5F');
        seaG.addColorStop(1, '#0F223A');
        ctx.fillStyle = seaG;
        ctx.fillRect(796, 152, 424, 224);
        // Sun orb & shimmer
        ctx.fillStyle = 'rgba(254,235,195,0.85)';
        ctx.beginPath(); ctx.arc(1008, 286, 26, 0, Math.PI * 2); ctx.fill();
        for (let r = 0; r < 5; r++) {
          ctx.fillStyle = `rgba(254,215,170,${0.32 - r * 0.05})`;
          ctx.fillRect(972 + r * 8, 326 + r * 9, 72 - r * 16, 3);
        }
        // Subtle walnut desk edge
        ctx.fillStyle = '#3B281E';
        ctx.fillRect(796, 370, 424, 140);
        // Glowing star-ring hologram hovering over desk
        ctx.strokeStyle = 'rgba(212,173,114,0.72)'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(1008, 344, 108, 36, -0.18, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(125,211,252,0.72)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(1008, 344, 86, 24, 0.22, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#F2EDE4';
        drawRoundRect(ctx, 948, 378, 120, 62, 8); ctx.fill();
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(1007, 378, 2, 62);
        // Mini cow-cat companion badge
        drawMiniCatIcon(ctx, 1148, 434, 24);
        ctx.fillStyle = '#F2EDE4';
        ctx.font = '600 17px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('海景书房 · 伴学中', 824, 474);
        ctx.fillStyle = 'rgba(212,173,114,0.9)';
        ctx.font = '500 14px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('浮光屿 3D 空间', 824, 496);
        ctx.restore();

        // Bottom 4 frosted KPI cards
        const kpis = [
          ['课程章节', String(d.chaptersCount || '—'), '#6DB89C'],
          ['算法演示', String(d.algosCount ?? '—'), '#78B6D9'],
          ['星图关卡', `${d.challengesCount ?? '—'}`, '#D4AD72'],
          ['学习伙伴', `${d.platformUsers ?? '—'}`, '#A99AE0'],
        ];
        kpis.forEach(([label, val, col], idx) => {
          const x = 68 + idx * 290;
          ctx.fillStyle = 'rgba(255,255,255,0.065)';
          drawRoundRect(ctx, x, 558, 268, 114, 20); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.4; ctx.stroke();
          ctx.fillStyle = col;
          drawRoundRect(ctx, x + 24, 586, 6, 56, 3); ctx.fill();
          ctx.fillStyle = 'rgba(226,232,240,0.72)';
          ctx.font = '500 19px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(label, x + 48, 608);
          ctx.fillStyle = '#F8FAFC';
          ctx.font = '700 38px "Segoe UI", Consolas, monospace';
          ctx.fillText(val, x + 48, 650);
        });
      });
    }

    function makeOLEDGameScreenTexture() {
      return makeHomeHeroScreenTexture();
    }

    // -------------------------------------------------------------------------
    // 2F Triple Monitors (1024×576 each): Explorer+Algo / Monaco / Result+AI
    // -------------------------------------------------------------------------
    function makeIDECodingTexture(variant = 0) {
      const key = `ide_${variant}`;
      return createLiveScreen(key, 1024, 576, (ctx, w, h, data) => {
        const d = data || {};
        const activeFile = (d.lastCode && d.lastCode.fileName) ? String(d.lastCode.fileName).slice(0, 22) : 'Solution.java';

        ctx.fillStyle = '#111622';
        ctx.fillRect(0, 0, w, h);
        // Window chrome
        ctx.fillStyle = '#192132';
        ctx.fillRect(0, 0, w, 46);
        ['#F87171', '#FBBF24', '#34D399'].forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(28 + i * 24, 23, 7, 0, Math.PI * 2); ctx.fill();
        });

        if (variant === 0) {
          ctx.fillStyle = '#E5C38A';
          ctx.font = '600 19px "Microsoft YaHei UI", sans-serif';
          ctx.fillText('工作区文件', 106, 30);

          const files = [
            ['▾  禾硙算法练习/', '#E2E8F0', false],
            [`    ${activeFile}`, '#7DD3FC', true],
            ['    QuickSort.py', '#6EE7B7', false],
            ['    AVLTree.cpp', '#FCD34D', false],
            ['    GraphBFS.ts', '#C4B5FD', false],
            ['    TwoSum.go', '#93C5FD', false],
          ];
          ctx.font = '500 22px Consolas, "Microsoft YaHei UI", monospace';
          files.forEach(([label, col, active], i) => {
            const fy = 82 + i * 40;
            if (active) {
              ctx.fillStyle = 'rgba(125,211,252,0.16)';
              drawRoundRect(ctx, 22, fy - 26, w - 44, 36, 8); ctx.fill();
            }
            ctx.fillStyle = col;
            ctx.fillText(label, 34, fy);
          });

          // Mini 3D sorting visualization card
          ctx.fillStyle = 'rgba(255,255,255,0.045)';
          drawRoundRect(ctx, 32, 336, w - 64, 208, 18); ctx.fill();
          ctx.strokeStyle = 'rgba(212,173,114,0.32)'; ctx.lineWidth = 1.6; ctx.stroke();
          ctx.fillStyle = '#E5C38A';
          ctx.font = '600 18px "Microsoft YaHei UI", sans-serif';
          ctx.fillText('算法演示 · 快速排序', 56, 372);
          ctx.fillStyle = '#94A3B8';
          ctx.font = '500 16px Consolas, monospace';
          ctx.fillText('O(n log n)', w - 168, 372);

          const heights = [58, 118, 42, 134, 78, 96, 126, 66, 108, 86, 52, 112];
          heights.forEach((bh, i) => {
            const bx = 68 + i * 74;
            const by = 516 - bh;
            const active = i === 3 || i === 6;
            const bg = ctx.createLinearGradient(0, by, 0, 516);
            if (active) {
              bg.addColorStop(0, '#F3D7A5'); bg.addColorStop(1, '#C99F5E');
            } else {
              bg.addColorStop(0, '#7DD3FC'); bg.addColorStop(1, '#2563EB');
            }
            ctx.fillStyle = bg;
            drawRoundRect(ctx, bx, by, 44, bh, 8); ctx.fill();
          });
          // Swap arc indicator between highlighted bars
          ctx.strokeStyle = '#F3D7A5';
          ctx.lineWidth = 2.6;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.moveTo(68 + 3 * 74 + 22, 378);
          ctx.quadraticCurveTo(68 + 4.5 * 74 + 22, 342, 68 + 6 * 74 + 22, 386);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (variant === 1) {
          // Active tab pill
          ctx.fillStyle = '#111622';
          drawRoundRect(ctx, 104, 8, 250, 38, 10); ctx.fill();
          ctx.fillStyle = '#E2E8F0';
          ctx.font = '600 18px Consolas, "Microsoft YaHei UI", monospace';
          ctx.fillText(`●  ${activeFile}`, 124, 33);

          // Run button
          ctx.fillStyle = '#22C55E';
          drawRoundRect(ctx, w - 168, 9, 146, 28, 8); ctx.fill();
          ctx.fillStyle = '#052E16';
          ctx.font = '700 16px "Microsoft YaHei UI", sans-serif';
          ctx.fillText('▶  运行代码', w - 144, 29);

          // Highlighted current line
          ctx.fillStyle = 'rgba(125,211,252,0.09)';
          ctx.fillRect(0, 64 + 7 * 34, w, 34);

          const tokens = [
            [['import ', '#C678DD'], ['java.util.*;', '#E5C07B']],
            [['// 禾硙在线沙箱 · 哈希表双数求和', '#6A7B94']],
            [['public class ', '#C678DD'], ['Solution ', '#E5C07B'], ['{', '#ABB2BF']],
            [['  public int[] ', '#C678DD'], ['twoSum', '#61AFEF'], ['(int[] nums, int target) {', '#ABB2BF']],
            [['    Map<Integer, Integer> ', '#E5C07B'], ['seen ', '#E06C75'], ['= new HashMap<>();', '#ABB2BF']],
            [['    for ', '#C678DD'], ['(int i = 0; i < nums.length; i++) {', '#ABB2BF']],
            [['      int ', '#C678DD'], ['need ', '#E06C75'], ['= target - nums[i];', '#ABB2BF']],
            [['      if ', '#C678DD'], ['(seen.containsKey(need)) ', '#ABB2BF'], ['return new int[]{', '#C678DD'], ['seen.get(need), i', '#98C379'], ['};', '#ABB2BF']],
            [['      seen.put(nums[i], i);', '#ABB2BF']],
            [['    }', '#ABB2BF']],
            [['    return new int[]{};', '#C678DD']],
            [['  }', '#ABB2BF']],
            [['}', '#ABB2BF']],
          ];
          ctx.font = '500 22px Consolas, "JetBrains Mono", monospace';
          tokens.forEach((parts, li) => {
            const y = 88 + li * 34;
            ctx.fillStyle = li === 7 ? '#E5C38A' : '#4B5A70';
            ctx.fillText(String(li + 1).padStart(2, ' '), 22, y);
            let cx = 74;
            parts.forEach(([txt, col]) => {
              ctx.fillStyle = col;
              ctx.fillText(txt, cx, y);
              cx += ctx.measureText(txt).width;
            });
            if (li === 7) {
              ctx.fillStyle = '#F3D7A5';
              ctx.fillRect(cx + 2, y - 20, 3, 25);
            }
          });

          // Bottom status bar
          ctx.fillStyle = '#182235';
          ctx.fillRect(0, h - 38, w, 38);
          ctx.fillStyle = '#94A3B8';
          ctx.font = '500 16px Consolas, "Microsoft YaHei UI", monospace';
          ctx.fillText('Java 21   ·   UTF-8   ·   Ln 8, Col 58', 28, h - 13);
          ctx.fillStyle = '#6EE7B7';
          ctx.fillText('● 编译就绪', w - 132, h - 13);
        } else {
          ctx.fillStyle = '#93C5FD';
          ctx.font = '600 19px "Microsoft YaHei UI", sans-serif';
          ctx.fillText('运行结果与点评', 106, 30);

          // Pass banner
          ctx.fillStyle = 'rgba(16,185,129,0.16)';
          drawRoundRect(ctx, 34, 70, w - 68, 78, 16); ctx.fill();
          ctx.strokeStyle = 'rgba(52,211,153,0.52)'; ctx.lineWidth = 1.8; ctx.stroke();
          ctx.fillStyle = '#6EE7B7';
          ctx.font = '700 32px "Microsoft YaHei UI", sans-serif';
          ctx.fillText('✓  全部通过 (4 / 4)', 62, 118);
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '500 19px Consolas, monospace';
          ctx.fillText('14 ms  ·  18.4 MB', w - 252, 116);

          const cases = [
            ['用例 1', '[2, 7, 11, 15], target = 9', '[0, 1]  通过'],
            ['用例 2', '[3, 2, 4], target = 6', '[1, 2]  通过'],
            ['用例 3', '[3, 3], target = 6', '[0, 1]  通过'],
          ];
          cases.forEach(([tag, inp, out], i) => {
            const cy = 172 + i * 58;
            ctx.fillStyle = '#1B2436';
            drawRoundRect(ctx, 34, cy, w - 68, 46, 12); ctx.fill();
            ctx.fillStyle = '#E5C38A';
            ctx.font = '600 18px "Microsoft YaHei UI", sans-serif';
            ctx.fillText(tag, 54, cy + 30);
            ctx.fillStyle = '#CBD5E1';
            ctx.font = '500 19px Consolas, monospace';
            ctx.fillText(inp, 146, cy + 30);
            ctx.fillStyle = '#6EE7B7';
            ctx.fillText(out, w - 208, cy + 30);
          });

          // Hewei AI explanation bubble
          ctx.fillStyle = 'rgba(212,173,114,0.12)';
          drawRoundRect(ctx, 34, 368, w - 68, 174, 20); ctx.fill();
          ctx.strokeStyle = 'rgba(212,173,114,0.42)'; ctx.lineWidth = 1.6; ctx.stroke();
          drawMiniCatIcon(ctx, 88, 424, 24);
          ctx.fillStyle = '#F3D7A5';
          ctx.font = '700 22px "Microsoft YaHei UI", sans-serif';
          ctx.fillText('禾硙 · 思路提示', 132, 416);
          ctx.fillStyle = '#E2E8F0';
          ctx.font = '400 22px "Microsoft YaHei UI", sans-serif';
          ctx.fillText('利用哈希表单次遍历记录补数，避免双层循环。', 132, 462);
          ctx.fillStyle = '#94A3B8';
          ctx.font = '500 19px "Microsoft YaHei UI", sans-serif';
          ctx.fillText('时间复杂度 O(n)   ·   空间复杂度 O(n)', 132, 504);
        }
      });
    }

    // -------------------------------------------------------------------------
    // 2F Left Study Wall: Four-Domain Learning Roadmap Subway Map (1024×576)
    // -------------------------------------------------------------------------
    function makeArchitectureBoardTexture() {
      return createLiveScreen('archBoard', 1024, 576, (ctx, w, h) => {
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#0C1728');
        bg.addColorStop(1, '#122238');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 1;
        for (let x = 48; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
        for (let y = 48; y < h; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

        ctx.strokeStyle = 'rgba(212,173,114,0.34)'; ctx.lineWidth = 2;
        ctx.strokeRect(20, 20, w - 40, h - 40);

        ctx.fillStyle = '#E5C38A';
        ctx.font = '700 28px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('禾硙书房 · 四大领域学习路线', 54, 78);
        ctx.fillStyle = 'rgba(226,232,240,0.68)';
        ctx.font = '400 18px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('循序渐进，点亮每一段知识旅程', 54, 112);

        // Warm-gold compass emblem top right
        ctx.save();
        ctx.translate(w - 102, 86);
        ctx.strokeStyle = 'rgba(212,173,114,0.68)'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(7, 0); ctx.lineTo(0, 26); ctx.lineTo(-7, 0); ctx.closePath();
        ctx.fillStyle = 'rgba(212,173,114,0.75)'; ctx.fill();
        ctx.restore();

        const lines = [
          { name: '计算机基础', col: '#60A5FA', y: 190, stops: ['数据结构', '操作系统', '计算机网络', '编译原理'] },
          { name: '人工智能',   col: '#D4AD72', y: 288, stops: ['Python', '机器学习', '深度学习', '大模型应用'] },
          { name: '网络安全',   col: '#6DB89C', y: 386, stops: ['协议基础', '密码学', '渗透测试', '安全运维'] },
          { name: '软件工程',   col: '#C084FC', y: 484, stops: ['Java 进阶', '数据库', '前后端', '架构设计'] },
        ];
        lines.forEach((ln) => {
          // Track label badge
          ctx.fillStyle = ln.col;
          drawRoundRect(ctx, 54, ln.y - 22, 166, 44, 22); ctx.fill();
          ctx.fillStyle = '#0C1728';
          ctx.font = '700 20px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(ln.name, 78, ln.y + 7);

          // Main subway line
          ctx.strokeStyle = ln.col;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(240, ln.y);
          ctx.lineTo(w - 86, ln.y);
          ctx.stroke();

          // Milestone stops
          ln.stops.forEach((st, si) => {
            const sx = 286 + si * 192;
            ctx.fillStyle = '#0C1728';
            ctx.beginPath(); ctx.arc(sx, ln.y, 13, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = ln.col; ctx.lineWidth = 4.5; ctx.stroke();
            ctx.fillStyle = '#F2EDE4';
            ctx.font = '500 20px "Microsoft YaHei UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(st, sx, ln.y + 42);
            ctx.textAlign = 'left';
          });
        });
      });
    }

    // -------------------------------------------------------------------------
    // 1F Dining Smart Data Glass Wall: Learning Calendar + Radar (1024×680)
    // -------------------------------------------------------------------------
    function makeSmartDataGlassTexture() {
      return createLiveScreen('dataGlass', 1024, 680, (ctx, w, h, data) => {
        const d = data || {};
        ctx.fillStyle = 'rgba(12, 20, 34, 0.94)';
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = 'rgba(212, 173, 114, 0.42)';
        ctx.lineWidth = 2.4;
        drawRoundRect(ctx, 14, 14, w - 28, h - 28, 22); ctx.stroke();

        // Header
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 28px "Microsoft YaHei UI", sans-serif';
        ctx.fillText(d.nickname ? `${d.nickname} · 学习日历` : '禾硙学习日历 · 成长足迹', 44, 66);

        ctx.fillStyle = d.loggedIn ? 'rgba(52,211,153,0.18)' : 'rgba(212,173,114,0.18)';
        drawRoundRect(ctx, w - 216, 38, 168, 38, 19); ctx.fill();
        ctx.fillStyle = d.loggedIn ? '#6EE7B7' : '#F3D7A5';
        ctx.font = '600 17px "Microsoft YaHei UI", sans-serif';
        ctx.fillText(!d.loggedIn ? '○ 访客预览' : d.syncState === 'ready' ? '● 已同步'
          : d.syncState === 'partial' ? '○ 部分未同步' : '○ 同步中', w - 184, 63);

        // Top-left card: 26×7 rounded GitHub heatmap
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        drawRoundRect(ctx, 40, 96, 618, 250, 18); ctx.fill();
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '600 19px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('学习热力图', 64, 132);
        const now = d.calendarDay ? new Date(d.calendarDay) : new Date();
        const dateLabel = (ago) => {
          const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago);
          return (date.getMonth() + 1) + '/' + date.getDate();
        };
        ctx.fillStyle = '#64748B';
        ctx.font = '400 14px "Microsoft YaHei UI", sans-serif';
        for (let col = 0; col < 26; col += 5) {
          ctx.fillText(dateLabel(181 - col * 7), 64 + col * 22, 158);
        }

        const palette = ['#1E293B', '#0F4C4C', '#147A6E', '#10B981', '#5EEAD4'];
        const heat = Array.isArray(d.heatmap) ? d.heatmap : [];
        for (let r = 0; r < 7; r++) {
          for (let col = 0; col < 26; col++) {
            const lv = Math.min(4, Math.max(0, Math.trunc(heat[col * 7 + r] || 0)));
            ctx.fillStyle = palette[lv];
            drawRoundRect(ctx, 64 + col * 22, 172 + r * 22, 17, 17, 4);
            ctx.fill();
          }
        }

        // Top-right card: 5-axis skill radar
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        drawRoundRect(ctx, 678, 96, 306, 250, 18); ctx.fill();
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '600 19px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('学习足迹 · 累计', 704, 130);
        const rcx = 831, rcy = 242, rr = 62;
        const counts = [d.studyHours, d.notesCount, d.badgesCount, d.challengePassed, d.streakDays];
        const labels = ['小时', '笔记', '徽章', '通关', '连续天数'];
        // 各维度独立使用饱和曲线，标签显示原始数值。
        const vals = counts.map(value => (value || 0) / ((value || 0) + 10));
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.2;
        [0.4, 0.7, 1.0].forEach((sc) => {
          ctx.beginPath();
          for (let i = 0; i < 5; i++) {
            const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
            const px = rcx + Math.cos(a) * rr * sc;
            const py = rcy + Math.sin(a) * rr * sc;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.stroke();
        });
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
          const px = rcx + Math.cos(a) * rr * vals[i];
          const py = rcy + Math.sin(a) * rr * vals[i];
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(212,173,114,0.28)'; ctx.fill();
        ctx.strokeStyle = '#E5C38A'; ctx.lineWidth = 2.4; ctx.stroke();
        labels.forEach((lb, i) => {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
          ctx.fillStyle = '#F3D7A5';
          ctx.beginPath(); ctx.arc(rcx + Math.cos(a) * rr * vals[i], rcy + Math.sin(a) * rr * vals[i], 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '500 14px "Microsoft YaHei UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(lb + " " + (counts[i] ?? 0), rcx + Math.cos(a) * (rr + 25), rcy + Math.sin(a) * (rr + 20) + 5);
        });
        ctx.textAlign = 'left';

        // Bottom-left card: 7-day area trend chart
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        drawRoundRect(ctx, 40, 368, 520, 266, 18); ctx.fill();
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '600 19px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('近七日专注曲线', 64, 404);
        const days = Array.from({ length: 7 }, (_, i) => dateLabel(6 - i));
        const seconds = days.map((_, i) => d.weekSeconds?.[i] || 0);
        const peak = Math.max(60, ...seconds);
        const pts = seconds.map(value => 578 - 128 * value / peak);
        const areaG = ctx.createLinearGradient(0, 430, 0, 580);
        areaG.addColorStop(0, 'rgba(52,211,153,0.34)');
        areaG.addColorStop(1, 'rgba(52,211,153,0.0)');
        ctx.beginPath();
        ctx.moveTo(78, 578);
        pts.forEach((py, i) => ctx.lineTo(78 + i * 74, py));
        ctx.lineTo(78 + 6 * 74, 578);
        ctx.closePath();
        ctx.fillStyle = areaG; ctx.fill();
        ctx.strokeStyle = '#34D399'; ctx.lineWidth = 3.4;
        ctx.beginPath();
        pts.forEach((py, i) => {
          const px = 78 + i * 74;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
        days.forEach((dy, i) => {
          const px = 78 + i * 74;
          ctx.fillStyle = '#6EE7B7';
          ctx.beginPath(); ctx.arc(px, pts[i], 5.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#64748B';
          ctx.font = '400 14px "Microsoft YaHei UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(dy, px, 608);
          if (seconds[i]) {
            ctx.fillStyle = '#CBD5E1';
            ctx.fillText(seconds[i] < 60 ? '<1分' : Math.round(seconds[i] / 60) + '分', px, pts[i] - 14);
          }
        });
        ctx.textAlign = 'left';

        // Bottom-right 2×2 KPI tiles
        const stats = [
          ['连续打卡', `${d.streakDays ?? 0} 天`, '#E5C38A'],
          ['累计时长', `${d.studyHours ?? 0} h`, '#7DD3FC'],
          ['知识笔记', `${d.notesCount ?? 0} 篇`, '#6EE7B7'],
          ['成就徽章', `${d.badgesCount ?? 0} 枚`, '#C4B5FD'],
        ];
        stats.forEach(([k, v, col], i) => {
          const cx = 582 + (i % 2) * 208;
          const cy = 368 + Math.floor(i / 2) * 140;
          ctx.fillStyle = 'rgba(255,255,255,0.055)';
          drawRoundRect(ctx, cx, cy, 194, 126, 18); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.fillStyle = col;
          drawRoundRect(ctx, cx + 22, cy + 28, 36, 5, 2.5); ctx.fill();
          ctx.fillStyle = '#94A3B8';
          ctx.font = '500 18px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(k, cx + 22, cy + 64);
          ctx.fillStyle = '#F8FAFC';
          ctx.font = '700 32px Consolas, "Microsoft YaHei UI", monospace';
          ctx.fillText(v, cx + 22, cy + 104);
        });
      });
    }

    // -------------------------------------------------------------------------
    // 2F Master Bedroom 65" TV: Apple TV / Bilibili Theater (1024×576)
    // -------------------------------------------------------------------------
    function makeVideoTheaterScreenTexture() {
      return createLiveScreen('videoTheater', 1024, 576, (ctx, w, h, data) => {
        const d = data || {};
        const featured = (d.lastVideo && d.lastVideo.lessonTitle)
          ? String(d.lastVideo.lessonTitle).slice(0, 24)
          : '数据结构动画精讲 · 平衡二叉树旋转';

        ctx.fillStyle = '#0F1522';
        ctx.fillRect(0, 0, w, h);

        // Featured player window
        ctx.save();
        drawRoundRect(ctx, 36, 30, w - 72, 326, 20);
        const pg = ctx.createLinearGradient(36, 30, w - 36, 356);
        pg.addColorStop(0, '#162844');
        pg.addColorStop(0.55, '#1D3354');
        pg.addColorStop(1, '#2D2646');
        ctx.fillStyle = pg; ctx.fill();
        ctx.clip();

        // Animated AVL tree illustration inside video frame
        ctx.strokeStyle = 'rgba(125,211,252,0.52)'; ctx.lineWidth = 3;
        const treeEdges = [[512, 118, 412, 198], [512, 118, 612, 198], [412, 198, 352, 266], [412, 198, 468, 266], [612, 198, 560, 266], [612, 198, 672, 266]];
        treeEdges.forEach(([x1, y1, x2, y2]) => {
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        });
        [[512, 118, '#E5C38A'], [412, 198, '#7DD3FC'], [612, 198, '#7DD3FC'], [352, 266, '#6EE7B7'], [468, 266, '#6EE7B7'], [560, 266, '#C4B5FD'], [672, 266, '#6EE7B7']].forEach(([nx, ny, col]) => {
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(nx, ny, 16, 0, Math.PI * 2); ctx.fill();
        });

        // Subtle dark scrim at bottom
        const sc = ctx.createLinearGradient(0, 240, 0, 356);
        sc.addColorStop(0, 'rgba(15,21,34,0)');
        sc.addColorStop(1, 'rgba(15,21,34,0.88)');
        ctx.fillStyle = sc; ctx.fillRect(36, 240, w - 72, 116);

        // Centered Play button
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath(); ctx.arc(512, 186, 40, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.moveTo(500, 166); ctx.lineTo(532, 186); ctx.lineTo(500, 206); ctx.closePath(); ctx.fill();

        // Top badges
        ctx.fillStyle = 'rgba(212,173,114,0.9)';
        drawRoundRect(ctx, 64, 54, 96, 30, 15); ctx.fill();
        ctx.fillStyle = '#0F1522';
        ctx.font = '700 15px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('正在播放', 82, 74);

        ctx.fillStyle = 'rgba(15,23,42,0.7)';
        drawRoundRect(ctx, w - 134, 54, 72, 30, 8); ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '600 14px Consolas, monospace';
        ctx.fillText('1080P', w - 120, 74);

        // Title & playback scrubber
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 24px "Microsoft YaHei UI", sans-serif';
        ctx.fillText(featured, 64, 300);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 15px Consolas, monospace';
        ctx.fillText('08:42 / 14:20', w - 178, 300);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        drawRoundRect(ctx, 64, 322, w - 128, 7, 3.5); ctx.fill();
        ctx.fillStyle = '#E5C38A';
        drawRoundRect(ctx, 64, 322, (w - 128) * 0.61, 7, 3.5); ctx.fill();
        ctx.restore();

        // Bottom 4 episode cards
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '600 19px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('精品动画课程', 38, 392);

        const episodes = [
          ['数据结构', '栈 · 树 · 图拆解', '#2B6CB0', '#1E3A5F'],
          ['Python 入门', '语法与项目实战', '#1F7A68', '#134E4A'],
          ['Java 并发', '线程与内存模型', '#B7791F', '#5F370E'],
          ['动态规划', '状态转移可视化', '#6B46C1', '#3B236E'],
        ];
        episodes.forEach(([title, sub, c1, c2], i) => {
          const x = 36 + i * 242;
          const y = 412;
          ctx.fillStyle = '#182132';
          drawRoundRect(ctx, x, y, 224, 136, 16); ctx.fill();
          const eg = ctx.createLinearGradient(x, y, x + 224, y + 72);
          eg.addColorStop(0, c1); eg.addColorStop(1, c2);
          ctx.fillStyle = eg;
          drawRoundRect(ctx, x, y, 224, 70, 14); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.beginPath(); ctx.arc(x + 112, y + 35, 16, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = c1;
          ctx.beginPath(); ctx.moveTo(x + 107, y + 27); ctx.lineTo(x + 121, y + 35); ctx.lineTo(x + 107, y + 43); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#F8FAFC';
          ctx.font = '700 19px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(title, x + 16, y + 98);
          ctx.fillStyle = '#94A3B8';
          ctx.font = '400 15px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(sub, x + 16, y + 122);
        });
      });
    }

    // -------------------------------------------------------------------------
    // 2F Terrace Smart Mirror: Star-Map Challenge Arena (512×1024)
    // -------------------------------------------------------------------------
    function makeFitnessMirrorTexture() {
      return createLiveScreen('challengeMirror', 512, 1024, (ctx, w, h, data) => {
        const d = data || {};
        const passed = Number(d.challengePassed ?? 0);
        const total = d.challengesCount ?? '—';
        const stage = Math.min(11, Math.max(1, Number(d.challengeStage ?? (Math.floor(passed / 18) + 1))));
        const ratio = Math.min(1, Math.max(0, total > 0 ? passed / total : 0));

        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#0D1B32');
        g.addColorStop(0.5, '#12223C');
        g.addColorStop(1, '#0C1628');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        // Subtle constellation lines
        ctx.strokeStyle = 'rgba(212,173,114,0.18)'; ctx.lineWidth = 1.5;
        const stars = [[68, 130], [164, 92], [290, 148], [412, 104], [452, 224], [84, 250]];
        ctx.beginPath();
        stars.forEach(([sx, sy], i) => { if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy); });
        ctx.stroke();
        stars.forEach(([sx, sy]) => {
          ctx.fillStyle = 'rgba(255,245,214,0.72)';
          ctx.beginPath(); ctx.arc(sx, sy, 3.5, 0, Math.PI * 2); ctx.fill();
        });

        ctx.textAlign = 'center';
        ctx.fillStyle = '#E5C38A';
        ctx.font = '600 22px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('观海露台 · 练习关卡', w / 2, 128);

        // Concentric progress rings
        ctx.strokeStyle = 'rgba(255,255,255,0.11)'; ctx.lineWidth = 22;
        ctx.beginPath(); ctx.arc(w / 2, 366, 136, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#F29B7B'; ctx.lineWidth = 22; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(w / 2, 366, 136, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (stage / 11)); ctx.stroke();

        ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.arc(w / 2, 366, 104, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#7DD3FC'; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.arc(w / 2, 366, 104, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio); ctx.stroke();
        ctx.lineCap = 'butt';

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 54px Consolas, sans-serif';
        ctx.fillText(`S${stage} / 11`, w / 2, 384);

        ctx.fillStyle = '#F2EDE4';
        ctx.font = '700 32px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('星图闯关', w / 2, 578);

        ctx.fillStyle = '#7DD3FC';
        ctx.font = '700 40px Consolas, monospace';
        ctx.fillText(`AC ${passed} / ${total}`, w / 2, 636);

        // 3 difficulty tier bars
        ctx.textAlign = 'left';
        const tiers = [
          ['基础入门', 0.86, '#6EE7B7'],
          ['核心进阶', 0.54, '#E5C38A'],
          ['综合挑战', 0.28, '#F29B7B'],
        ];
        tiers.forEach(([label, pct, col], i) => {
          const ty = 708 + i * 64;
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '500 20px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(label, 68, ty);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          drawRoundRect(ctx, 68, ty + 14, w - 136, 12, 6); ctx.fill();
          ctx.fillStyle = col;
          drawRoundRect(ctx, 68, ty + 14, (w - 136) * pct, 12, 6); ctx.fill();
        });

        // Bottom pill
        ctx.fillStyle = 'rgba(212,173,114,0.18)';
        drawRoundRect(ctx, 88, 912, w - 176, 58, 29); ctx.fill();
        ctx.strokeStyle = 'rgba(212,173,114,0.48)'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = '#F3D7A5';
        ctx.font = '600 21px "Microsoft YaHei UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('星图挑战 · 实时判题', w / 2, 949);
        ctx.textAlign = 'left';
      });
    }

    // -------------------------------------------------------------------------
    // 1F Foyer Console: Minimalist iPad-style Home Panel (640×400)
    // -------------------------------------------------------------------------
    function makeFoyerHomePanelTexture() {
      return createLiveScreen('foyerPanel', 640, 400, (ctx, w, h, data) => {
        const d = data || {};
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        const hr = now.getHours();
        const period = hr < 6 ? '深夜' : hr < 9 ? '清晨' : hr < 12 ? '上午' : hr < 17 ? '午后' : hr < 19 ? '黄昏' : '夜晚';
        const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][now.getDay()];

        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#0F1B30');
        bg.addColorStop(1, '#182C46');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        drawBrandEmblem(ctx, 56, 54, 24);
        ctx.fillStyle = '#E5C38A';
        ctx.font = '600 20px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('浮光屿 · 玄关导航', 94, 62);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 18px "Microsoft YaHei UI", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`${week} · ${period}`, w - 34, 62);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 68px Consolas, "Segoe UI", sans-serif';
        ctx.fillText(`${hh}:${mm}`, 36, 152);
        ctx.fillStyle = 'rgba(226,232,240,0.82)';
        ctx.font = '500 22px "Microsoft YaHei UI", sans-serif';
        ctx.fillText(d.nickname ? `欢迎回家，${d.nickname}` : '欢迎来到禾硙书房', 274, 142);

        // Search pill
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        drawRoundRect(ctx, 36, 196, w - 72, 60, 30); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = 'rgba(242,237,228,0.68)';
        ctx.font = '400 20px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('搜索课程、笔记或工具…', 68, 234);
        ctx.fillStyle = 'rgba(212,173,114,0.22)';
        drawRoundRect(ctx, w - 142, 210, 86, 32, 8); ctx.fill();
        ctx.fillStyle = '#F3D7A5';
        ctx.font = '600 16px Consolas, monospace';
        ctx.fillText('Ctrl+K', w - 127, 232);

        // Bottom 3 quick glass tiles
        const tiles = [
          [`书院 ${d.chaptersCount || '—'} 节`, '随时继续阅读', '#7DD3FC'],
          [`${d.algosCount ?? '—'} 项算法`, '立体动态演练', '#E5C38A'],
          ['禾硙在线', '点击随时问答', '#6EE7B7'],
        ];
        tiles.forEach(([t1, t2, col], i) => {
          const tx = 36 + i * 196;
          ctx.fillStyle = 'rgba(255,255,255,0.065)';
          drawRoundRect(ctx, tx, 286, 178, 84, 16); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.fillStyle = col;
          ctx.font = '700 20px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(t1, tx + 18, 324);
          ctx.fillStyle = '#94A3B8';
          ctx.font = '400 15px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(t2, tx + 18, 352);
        });
      });
    }

    // -------------------------------------------------------------------------
    // 3F Rear Panoramic Wall: Knowledge Constellation & Algo Spectrum (1024×512)
    // -------------------------------------------------------------------------
    function makeKnowledgeWallTexture() {
      return createLiveScreen('knowledgeWall', 1024, 512, (ctx, w, h, data) => {
        const d = data || {};
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#091526');
        bg.addColorStop(1, '#102138');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(212,173,114,0.3)'; ctx.lineWidth = 2;
        drawRoundRect(ctx, 16, 16, w - 32, h - 32, 18); ctx.stroke();

        ctx.fillStyle = '#F2EDE4';
        ctx.font = '700 26px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('星海知识图谱', 48, 66);
        ctx.fillStyle = '#E5C38A';
        ctx.font = '500 18px "Microsoft YaHei UI", sans-serif';
        ctx.fillText(`${d.chaptersCount || '—'} 节点  ·  ${d.algosCount ?? '—'} 算法演示`, w - 270, 64);

        // Left constellation map
        const cx = 316, cy = 276;
        [76, 126, 168].forEach((rr) => {
          ctx.strokeStyle = 'rgba(125,211,252,0.14)'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
        });
        const nodes = [
          [0, 0, 14, '#F3D7A5'],
          [-82, -52, 9, '#60A5FA'], [76, -68, 9, '#D4AD72'],
          [-112, 46, 8, '#6DB89C'], [96, 62, 9, '#C084FC'],
          [-22, -124, 7, '#7DD3FC'], [34, 118, 8, '#6EE7B7'],
          [-154, -8, 7, '#60A5FA'], [152, -12, 7, '#D4AD72'],
          [0, 66, 7, '#F2EDE4'],
        ];
        const edges = [[0,1],[0,2],[0,3],[0,4],[0,9],[1,5],[1,7],[2,5],[2,8],[3,6],[3,7],[4,6],[4,8],[6,9]];
        ctx.strokeStyle = 'rgba(125,211,252,0.42)'; ctx.lineWidth = 1.8;
        edges.forEach(([a, b]) => {
          ctx.beginPath();
          ctx.moveTo(cx + nodes[a][0], cy + nodes[a][1]);
          ctx.lineTo(cx + nodes[b][0], cy + nodes[b][1]);
          ctx.stroke();
        });
        nodes.forEach(([nx, ny, nr, col]) => {
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(cx + nx, cy + ny, nr, 0, Math.PI * 2); ctx.fill();
        });

        // Domain legend bottom left
        const legend = [['计算机', '#60A5FA'], ['人工智能', '#D4AD72'], ['网络安全', '#6DB89C'], ['软件工程', '#C084FC']];
        legend.forEach(([name, col], i) => {
          const lx = 56 + i * 124;
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(lx, 464, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '500 16px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(name, lx + 14, 470);
        });

        // Right sorting spectrum card
        ctx.fillStyle = 'rgba(255,255,255,0.045)';
        drawRoundRect(ctx, 592, 108, 384, 344, 18); ctx.fill();
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '600 19px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('算法演示光谱', 622, 148);
        const bars = [82, 134, 62, 194, 118, 168, 212, 98, 152, 128, 76, 178];
        bars.forEach((bh, i) => {
          const bx = 622 + i * 28;
          const by = 408 - bh;
          ctx.fillStyle = i % 3 === 0 ? '#E5C38A' : i % 3 === 1 ? '#7DD3FC' : '#6DB89C';
          drawRoundRect(ctx, bx, by, 18, bh, 5); ctx.fill();
        });
      });
    }

    // -------------------------------------------------------------------------
    // 3F Central AI Companion Terminal: 禾硙 · AI 伴学助手 (1024×512)
    // -------------------------------------------------------------------------
    function makeAICoreScreenTexture() {
      return createLiveScreen('aiCore', 1024, 512, (ctx, w, h, data) => {
        const d = data || {};
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#091525');
        bg.addColorStop(1, '#12263F');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = 'rgba(125,211,252,0.34)'; ctx.lineWidth = 2;
        drawRoundRect(ctx, 16, 16, w - 32, h - 32, 20); ctx.stroke();

        // Left luminous voice halo + brand mark
        const cx = 198, cy = 256;
        [118, 92, 68].forEach((rr, idx) => {
          ctx.strokeStyle = idx === 1 ? 'rgba(212,173,114,0.58)' : 'rgba(125,211,252,0.38)';
          ctx.lineWidth = idx === 0 ? 1.8 : 2.6;
          ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
        });
        drawBrandEmblem(ctx, cx, cy, 48);

        // Right companion chat panel
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 30px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('禾硙 · AI 伴学助手', 368, 86);

        const vipTag = (d.vipLevel || 0) >= 1 ? `会员 Lv.${d.vipLevel} · 联网检索已开启` : '站内课程问答已就绪';
        ctx.fillStyle = (d.vipLevel || 0) >= 1 ? '#F3D7A5' : '#6EE7B7';
        ctx.font = '500 17px "Microsoft YaHei UI", sans-serif';
        ctx.fillText(vipTag, 368, 120);

        // 3 gentle thinking step pills
        ['理解问题', '检索课程', '生成解答'].forEach((st, i) => {
          const px = 368 + i * 158;
          ctx.fillStyle = i === 2 ? 'rgba(212,173,114,0.22)' : 'rgba(255,255,255,0.08)';
          drawRoundRect(ctx, px, 146, 134, 40, 20); ctx.fill();
          ctx.strokeStyle = i === 2 ? 'rgba(212,173,114,0.58)' : 'rgba(255,255,255,0.16)';
          ctx.lineWidth = 1.4; ctx.stroke();
          ctx.fillStyle = i === 2 ? '#F3D7A5' : '#CBD5E1';
          ctx.font = '600 17px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(st, px + 32, 172);
          if (i < 2) {
            ctx.fillStyle = 'rgba(212,173,114,0.68)';
            ctx.fillText('→', px + 139, 172);
          }
        });

        // User bubble
        ctx.fillStyle = 'rgba(125,211,252,0.18)';
        drawRoundRect(ctx, 512, 222, 456, 62, 18); ctx.fill();
        ctx.fillStyle = '#F0F9FF';
        ctx.font = '500 22px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('红黑树和 AVL 树平时应该怎么选？', 544, 261);

        // Assistant bubble
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        drawRoundRect(ctx, 368, 306, 600, 140, 20); ctx.fill();
        ctx.strokeStyle = 'rgba(212,173,114,0.34)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = '#E5C38A';
        ctx.font = '600 18px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('禾硙', 398, 340);
        ctx.fillStyle = '#E2E8F0';
        ctx.font = '400 21px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('查询远多于插入删除时选 AVL 树，高度更严格；', 398, 380);
        ctx.fillText('频繁修改时选红黑树，旋转次数更少、更均衡。', 398, 416);
      });
    }

    // -------------------------------------------------------------------------
    // 2F Desk Quantum Notebook Spread: Cotton Paper + Red Ink Annotation (640×448)
    // -------------------------------------------------------------------------
    function makeNotebookSpreadTexture() {
      return createLiveScreen('notebookSpread', 640, 448, (ctx, w, h, data) => {
        const d = data || {};
        ctx.fillStyle = '#FAF5EB';
        ctx.fillRect(0, 0, w, h);

        // Spine shadow
        const sp = ctx.createLinearGradient(w / 2 - 18, 0, w / 2 + 18, 0);
        sp.addColorStop(0, 'rgba(120,96,70,0)');
        sp.addColorStop(0.5, 'rgba(92,70,48,0.22)');
        sp.addColorStop(1, 'rgba(120,96,70,0)');
        ctx.fillStyle = sp;
        ctx.fillRect(w / 2 - 18, 0, 36, h);

        // Dot grid paper texture
        ctx.fillStyle = 'rgba(148,134,116,0.35)';
        for (let x = 28; x < w - 20; x += 24) {
          if (Math.abs(x - w / 2) < 16) continue;
          for (let y = 32; y < h - 24; y += 24) {
            ctx.beginPath(); ctx.arc(x, y, 1.3, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Left page: real latest note title + highlighter + red-box callout
        ctx.fillStyle = '#1B3B6F';
        ctx.font = '700 22px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('禾硙素笺笔记', 34, 58);

        ctx.fillStyle = 'rgba(232,201,147,0.48)';
        drawRoundRect(ctx, 32, 84, 244, 34, 6); ctx.fill();
        ctx.fillStyle = '#1E293B';
        ctx.font = '700 19px "Microsoft YaHei UI", sans-serif';
        const noteTitle = (d.latestNoteTitle || '二叉树与图论精要').slice(0, 12);
        ctx.fillText(noteTitle, 42, 108);

        ctx.fillStyle = '#334155';
        ctx.font = '400 16px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('• 递归分解为左右子问题', 36, 158);
        ctx.fillText('• 合并阶段保持有序性', 36, 192);
        ctx.fillText('• 注意边界与空节点判空', 36, 226);

        // Red-box annotation stroke echoing canvas annotation tool
        ctx.strokeStyle = '#C84B31'; ctx.lineWidth = 2.6;
        drawRoundRect(ctx, 34, 258, 224, 58, 8); ctx.stroke();
        ctx.fillStyle = '#9E3220';
        ctx.font = '600 17px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('重点：归并稳定 O(n log n)', 48, 293);
        // Tiny arrow pointing right
        ctx.beginPath(); ctx.moveTo(260, 286); ctx.lineTo(286, 274); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(276, 272); ctx.lineTo(286, 274); ctx.lineTo(281, 284); ctx.stroke();

        ctx.fillStyle = '#64748B';
        ctx.font = '500 14px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('点击进入安静小书桌 →', 36, 386);

        // Right page: hand-drawn binary tree & recurrence formula
        ctx.fillStyle = '#1B3B6F';
        ctx.font = '700 20px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('递归树拆解', w / 2 + 34, 58);

        const rx = w / 2 + 160;
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.2;
        [[rx, 118, rx - 72, 186], [rx, 118, rx + 72, 186], [rx - 72, 186, rx - 108, 248], [rx - 72, 186, rx - 36, 248], [rx + 72, 186, rx + 36, 248], [rx + 72, 186, rx + 108, 248]].forEach(([x1, y1, x2, y2]) => {
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        });
        [[rx, 118, 'n'], [rx - 72, 186, 'n/2'], [rx + 72, 186, 'n/2'], [rx - 108, 248, '·'], [rx - 36, 248, '·'], [rx + 36, 248, '·'], [rx + 108, 248, '·']].forEach(([nx, ny, lb]) => {
          ctx.fillStyle = '#FFFDF9';
          ctx.beginPath(); ctx.arc(nx, ny, 20, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#1B3B6F'; ctx.lineWidth = 2.2; ctx.stroke();
          ctx.fillStyle = '#1B3B6F';
          ctx.font = '600 14px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText(lb, nx, ny + 5);
        });
        ctx.textAlign = 'left';

        ctx.fillStyle = 'rgba(27,59,111,0.08)';
        drawRoundRect(ctx, w / 2 + 34, 304, 250, 56, 10); ctx.fill();
        ctx.fillStyle = '#1B3B6F';
        ctx.font = 'italic 700 20px Georgia, serif';
        ctx.fillText('T(n) = 2T(n/2) + O(n)', w / 2 + 54, 338);
      });
    }

    // -------------------------------------------------------------------------
    // Decorative New-Chinese Ink Landscape Paintings (512×680)
    // -------------------------------------------------------------------------
    function makeInkLandscapeArtTexture(variant = 0) {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 680;
      const ctx = c.getContext('2d');

      // Warm rice paper background
      const paper = ctx.createLinearGradient(0, 0, 0, 680);
      paper.addColorStop(0, '#F5EFE3');
      paper.addColorStop(1, '#E8DFCF');
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, 512, 680);

      // Subtle paper border
      ctx.strokeStyle = 'rgba(138,118,92,0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(22, 22, 468, 636);

      if (variant === 0) {
        // Distant misty mountain range + warm sun moon orb
        ctx.fillStyle = 'rgba(212,173,114,0.42)';
        ctx.beginPath(); ctx.arc(362, 174, 52, 0, Math.PI * 2); ctx.fill();

        const drawRidge = (pts, col) => {
          ctx.beginPath();
          ctx.moveTo(0, 680);
          pts.forEach(([px, py]) => ctx.lineTo(px, py));
          ctx.lineTo(512, 680);
          ctx.closePath();
          ctx.fillStyle = col;
          ctx.fill();
        };
        drawRidge([[0, 390], [92, 312], [194, 368], [306, 268], [418, 344], [512, 298]], 'rgba(90,108,128,0.26)');
        drawRidge([[0, 472], [116, 394], [228, 452], [356, 360], [458, 428], [512, 404]], 'rgba(46,66,88,0.46)');
        drawRidge([[0, 558], [134, 492], [278, 540], [408, 476], [512, 518]], 'rgba(26,42,60,0.72)');
      } else {
        // Minimalist ink bamboo & mist
        ctx.fillStyle = 'rgba(212,173,114,0.25)';
        ctx.beginPath(); ctx.arc(160, 180, 74, 0, Math.PI * 2); ctx.fill();

        const drawStalk = (x0, y0, lean, segs, w0, col) => {
          ctx.strokeStyle = col;
          let x = x0, y = y0;
          for (let i = 0; i < segs; i++) {
            const nx = x + lean;
            const ny = y - 82;
            ctx.lineWidth = Math.max(3, w0 - i * 1.1);
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
            ctx.fillStyle = col;
            ctx.fillRect(nx - 6, ny - 2, 12, 4);
            // Delicate leaves
            if (i >= 1) {
              ctx.save(); ctx.translate(nx, ny);
              ctx.rotate((i % 2 === 0 ? -1 : 1) * 0.6);
              ctx.beginPath(); ctx.ellipse(26, 0, 28, 5.5, 0, 0, Math.PI * 2); ctx.fill();
              ctx.rotate((i % 2 === 0 ? -0.45 : 0.45));
              ctx.beginPath(); ctx.ellipse(20, 4, 22, 4.5, 0, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            }
            x = nx; y = ny;
          }
        };
        drawStalk(328, 636, -12, 6, 11, 'rgba(30,44,54,0.34)');
        drawStalk(268, 636, 10, 5, 13, 'rgba(22,36,44,0.68)');
      }

      // Traditional vermilion seal mark
      ctx.fillStyle = '#B84A39';
      drawRoundRect(ctx, variant === 0 ? 52 : 426, 56, 30, 30, 4); ctx.fill();
      ctx.fillStyle = '#FAF5EB';
      ctx.font = '700 17px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('禾', (variant === 0 ? 52 : 426) + 15, 77);
      ctx.textAlign = 'left';

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 8;
      return tex;
    }

    // -------------------------------------------------------------------------
    // 2F Master Bedroom VIP Collector Card Texture (512×320, live-synced)
    // -------------------------------------------------------------------------
    function makeVipCardTexture() {
      return createLiveScreen('vipCard', 512, 320, (ctx, w, h, data) => {
        const d = data || {};
        const lv = Number(d.vipLevel || 0);
        const tierLabel = lv >= 2 ? '年度典藏' : lv === 1 ? '月度尊享' : '访客礼盒';

        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#0F1520');
        bg.addColorStop(0.55, '#1B2230');
        bg.addColorStop(1, '#101622');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Delicate guilloché arcs
        ctx.strokeStyle = lv >= 1 ? 'rgba(212,173,114,0.16)' : 'rgba(125,211,252,0.14)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 9; i++) {
          ctx.beginPath();
          ctx.arc(w * 0.85, h * 0.9, 60 + i * 32, Math.PI, Math.PI * 1.65);
          ctx.stroke();
        }

        // Outer metallic border
        ctx.strokeStyle = lv >= 1 ? '#D4AD72' : '#7DD3FC';
        ctx.lineWidth = 4;
        drawRoundRect(ctx, 14, 14, w - 28, h - 28, 22); ctx.stroke();

        // Real brand wordmark top-left
        drawBrandWordmark(ctx, 40, 44, 42, '禾硙');

        // Metallic EMV chip graphic
        const cg = ctx.createLinearGradient(44, 126, 114, 180);
        cg.addColorStop(0, '#F3D7A5'); cg.addColorStop(1, '#B88943');
        ctx.fillStyle = cg;
        drawRoundRect(ctx, 44, 128, 72, 54, 10); ctx.fill();
        ctx.strokeStyle = '#6B4E22'; ctx.lineWidth = 2;
        ctx.strokeRect(62, 128, 36, 54);
        ctx.beginPath(); ctx.moveTo(44, 155); ctx.lineTo(116, 155); ctx.stroke();

        // Tier label
        ctx.fillStyle = lv >= 1 ? '#F3D7A5' : '#BAE6FD';
        ctx.font = '700 32px "Microsoft YaHei UI", sans-serif';
        ctx.fillText(tierLabel, 44, 248);

        ctx.fillStyle = 'rgba(226,232,240,0.68)';
        ctx.font = '500 18px Consolas, monospace';
        ctx.fillText('UNOLGY · PRIVILEGE', 44, 280);
      });
    }

    /**
     * 高精度程序化建筑幕墙板材纹理 (漫反射分缝 + 凹凸凹槽 + 粗糙度微变化 + 轻微金属铆钉)
     */
    function makeArchPanelTextures(baseHex = '#222b38', seamHex = '#0c1118', cols = 4, rows = 4, repeatX = 2, repeatY = 2) {
      const S = 512;
      const mc = document.createElement('canvas'); mc.width = S; mc.height = S;
      const ctx = mc.getContext('2d');
      const bc = document.createElement('canvas'); bc.width = S; bc.height = S;
      const bctx = bc.getContext('2d');
      const rc = document.createElement('canvas'); rc.width = S; rc.height = S;
      const rctx = rc.getContext('2d');

      const baseCol = new THREE.Color(baseHex);
      const r0 = Math.round(baseCol.r * 255), g0 = Math.round(baseCol.g * 255), b0 = Math.round(baseCol.b * 255);
      ctx.fillStyle = baseHex; ctx.fillRect(0, 0, S, S);
      bctx.fillStyle = '#a0a0a0'; bctx.fillRect(0, 0, S, S);
      rctx.fillStyle = '#707070'; rctx.fillRect(0, 0, S, S);

      const pw = S / cols, ph = S / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * pw, y = r * ph;
          const tint = ((r * 7 + c * 13) % 5 - 2) * 4;
          ctx.fillStyle = `rgb(${Math.max(0, Math.min(255, r0 + tint))},${Math.max(0, Math.min(255, g0 + tint))},${Math.max(0, Math.min(255, b0 + tint))})`;
          ctx.fillRect(x + 2, y + 2, pw - 4, ph - 4);

          for (let s = 0; s < 14; s++) {
            const sy = y + 4 + ((s * 29 + r * 11) % Math.max(8, ph - 8));
            ctx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.045)';
            ctx.fillRect(x + 3, sy, pw - 6, 1.5);
          }

          const rv = 95 + ((r * 17 + c * 23) % 55);
          rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rctx.fillRect(x + 2, y + 2, pw - 4, ph - 4);

          ctx.strokeStyle = seamHex; ctx.lineWidth = 3.2;
          ctx.strokeRect(x + 1, y + 1, pw - 2, ph - 2);
          bctx.strokeStyle = '#181818'; bctx.lineWidth = 4;
          bctx.strokeRect(x + 1, y + 1, pw - 2, ph - 2);

          [[x + 9, y + 9], [x + pw - 9, y + 9], [x + 9, y + ph - 9], [x + pw - 9, y + ph - 9]].forEach(([fx, fy]) => {
            bctx.fillStyle = '#404040';
            bctx.beginPath(); bctx.arc(fx, fy, 2.2, 0, Math.PI * 2); bctx.fill();
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.beginPath(); ctx.arc(fx, fy, 1.8, 0, Math.PI * 2); ctx.fill();
          });
        }
      }

      const maxAniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 8;
      const map = new THREE.CanvasTexture(mc);
      map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(repeatX, repeatY);
      map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = maxAniso;
      const bumpMap = new THREE.CanvasTexture(bc);
      bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping; bumpMap.repeat.set(repeatX, repeatY);
      bumpMap.anisotropy = maxAniso;
      const roughnessMap = new THREE.CanvasTexture(rc);
      roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping; roughnessMap.repeat.set(repeatX, repeatY);
      return { map, bumpMap, roughnessMap };
    }

    /**
     * 1024px 高清战术停机坪纹理 (VTOL-01 Pad)
     */
    function makeVTOLPadTexture() {
      const S = 1024;
      const c = document.createElement('canvas'); c.width = S; c.height = S;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#181e28'; ctx.fillRect(0, 0, S, S);
      const cx = S / 2, cy = S / 2;
      ctx.strokeStyle = 'rgba(148,163,184,0.16)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 460, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#eab308'; ctx.lineWidth = 14;
      ctx.setLineDash([42, 26]);
      ctx.beginPath(); ctx.arc(cx, cy, 392, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(cx, cy, 290, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(cx - 110, cy - 135, 36, 270);
      ctx.fillRect(cx + 74, cy - 135, 36, 270);
      ctx.fillRect(cx - 110, cy - 18, 220, 36);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '700 44px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('VTOL-01 · DRONE', cx, cy + 235);
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 8;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 420, cy + Math.sin(a) * 420);
        ctx.lineTo(cx + Math.cos(a) * 452, cy + Math.sin(a) * 452);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 8;
      return tex;
    }
