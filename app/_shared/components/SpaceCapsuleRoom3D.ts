import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export interface WarmStudyRoomController {
  robotAnchor: THREE.Group;
  virtualPropsGroup: THREE.Group;
  update: (time: number) => void;
}

/**
 * 构建「浮光屿 · 禾硙全景海景书房舱 (Skyline Ocean Study Pavilion)」
 * 设计语言：素笺珠光白 × 暖胡桃木格栅 × 墨砚鎏金 (#D4AD72) × 暮色海湾全景落地窗
 * - 严格保留 robotAnchor (0, 0.016, -1.55) 契约，保证 GLB 奶牛猫姿态、视线追踪、摸猫射线与全息对话引线零偏移
 * - virtualPropsGroup 保持可独立开关显隐
 */
export function buildSpaceCapsuleRoom(scene: THREE.Scene): WarmStudyRoomController {
  scene.background = new THREE.Color('#0f172a');
  scene.fog = new THREE.FogExp2('#10192b', 0.0082);

  // 确定性伪随机数，保证每次进入陈设布局一致自然
  let seed = 2026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // ==========================================
  // 1. 高清程序化 PBR 纹理生成器（北欧浅橡木 / 胡桃木 / 珠光灰泥 / 羊羔绒地毯 / 浮光屿海景全景）
  // ==========================================
  function createLightOakFloorTextures() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d')!;

    const b = document.createElement('canvas');
    b.width = 1024;
    b.height = 1024;
    const bctx = b.getContext('2d')!;

    ctx.fillStyle = '#c4a482';
    ctx.fillRect(0, 0, 1024, 1024);
    bctx.fillStyle = '#888888';
    bctx.fillRect(0, 0, 1024, 1024);

    const rows = 8;
    const rowH = 1024 / rows;
    const tones = ['#c8a886', '#bfa07e', '#ceb08f', '#b99875', '#c5a583', '#d0b394'];

    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const cols = 3;
      const colW = 1024 / cols;
      const offset = (r % 2) * (colW * 0.42);

      for (let col = -1; col <= cols; col++) {
        const x = col * colW + offset;
        ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
        ctx.fillRect(x, y, colW, rowH);

        for (let i = 0; i < 48; i++) {
          const gy = y + rand() * rowH;
          const gh = 1 + rand() * 3;
          ctx.fillStyle = rand() > 0.5 ? 'rgba(90, 62, 36, 0.055)' : 'rgba(255, 248, 236, 0.055)';
          ctx.fillRect(x, gy, colW, gh);
          bctx.fillStyle = rand() > 0.5 ? 'rgba(110,110,110,0.08)' : 'rgba(155,155,155,0.08)';
          bctx.fillRect(x, gy, colW, gh);
        }

        ctx.fillStyle = 'rgba(115, 86, 58, 0.35)';
        ctx.fillRect(x, y, colW, 2);
        ctx.fillRect(x, y, 2, rowH);
        bctx.fillStyle = '#363636';
        bctx.fillRect(x, y, colW, 2.5);
        bctx.fillRect(x, y, 2.5, rowH);
      }
    }

    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3.2, 2.6);
    map.anisotropy = 8;

    const bump = new THREE.CanvasTexture(b);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(3.2, 2.6);

    return { map, bump };
  }

  function createFineWoodTexture(baseHex: string, grainDarkHex: string, grainLightHex: string, repeatX = 1, repeatY = 1) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 240; i++) {
      const y = rand() * 512;
      ctx.fillStyle = i % 2 === 0 ? grainDarkHex : grainLightHex;
      ctx.globalAlpha = 0.04 + rand() * 0.05;
      ctx.fillRect(0, y, 512, 1 + rand() * 3.5);
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 4;
    return tex;
  }

  function createPearlPlasterTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#e7edf4';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3600; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(148,163,184,0.04)';
      ctx.fillRect(x, y, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  }

  function createRoundBoucleRugTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ebe5dc';
    ctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 16000; i++) {
      const x = rand() * 1024;
      const y = rand() * 1024;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,252,246,0.28)' : 'rgba(150,136,118,0.12)';
      ctx.fillRect(x, y, 3, 3);
    }

    // Subtle concentric woven lines & refined brass-tinted inner ring
    ctx.strokeStyle = 'rgba(180, 152, 114, 0.24)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(512, 512, 462, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(212, 173, 114, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(512, 512, 434, 0, Math.PI * 2);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createFloatingIslandPanoramaTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 1024;
    const g = c.getContext('2d')!;

    // Deep twilight sapphire sky transitioning into warm amber horizon glow
    const sky = g.createLinearGradient(0, 0, 0, 620);
    sky.addColorStop(0.0, '#091529');
    sky.addColorStop(0.32, '#132a4f');
    sky.addColorStop(0.62, '#2d4b7c');
    sky.addColorStop(0.84, '#7d6b8a');
    sky.addColorStop(0.95, '#d49a6a');
    sky.addColorStop(1.0, '#f0be88');
    g.fillStyle = sky;
    g.fillRect(0, 0, 2048, 620);

    // Subtle crisp stars
    for (let i = 0; i < 220; i++) {
      const sx = rand() * 2048;
      const sy = rand() * 380;
      const sr = 0.6 + rand() * 1.4;
      g.fillStyle = `rgba(240, 249, 255, ${0.25 + rand() * 0.65})`;
      g.beginPath();
      g.arc(sx, sy, sr, 0, Math.PI * 2);
      g.fill();
    }

    // Soft crescent moon
    g.save();
    g.fillStyle = '#fff6dc';
    g.beginPath();
    g.arc(460, 170, 38, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#122647';
    g.beginPath();
    g.arc(474, 162, 34, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Horizon sunset aura behind bay skyline
    const aura = g.createRadialGradient(1320, 600, 30, 1320, 600, 560);
    aura.addColorStop(0, 'rgba(255, 214, 153, 0.55)');
    aura.addColorStop(0.45, 'rgba(125, 211, 252, 0.16)');
    aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
    g.fillStyle = aura;
    g.fillRect(0, 0, 2048, 620);

    // Soft layered clouds
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(255, 226, 196, 0.12)' : 'rgba(148, 197, 255, 0.1)';
      g.beginPath();
      g.ellipse(180 + i * 225, 280 + (i % 3) * 58, 180 + rand() * 80, 22 + rand() * 14, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Distant mountain headland silhouette
    g.fillStyle = '#14243d';
    g.beginPath();
    g.moveTo(0, 620);
    for (let x = 0; x <= 2048; x += 24) {
      const y = 556 - Math.sin(x * 0.0028) * 42 - Math.cos(x * 0.007) * 18;
      g.lineTo(x, y);
    }
    g.lineTo(2048, 620);
    g.closePath();
    g.fill();

    // Futuristic Floating Island coastal skyline towers with warm gold & cyan lights
    let bx = 110;
    while (bx < 1940) {
      const bw = 24 + rand() * 44;
      const bh = 38 + Math.pow(rand(), 1.4) * 145;
      const by = 620 - bh;
      g.fillStyle = rand() > 0.45 ? '#0f1c31' : '#162742';
      g.fillRect(bx, by, bw, bh);

      // Tower crown glow
      if (rand() > 0.6) {
        g.fillStyle = rand() > 0.4 ? 'rgba(56,189,248,0.85)' : 'rgba(212,173,114,0.9)';
        g.fillRect(bx + 2, by, bw - 4, 2.5);
      }
      // Subtle lit window bands
      for (let wy = by + 10; wy < 608; wy += 12) {
        for (let wx = bx + 5; wx < bx + bw - 6; wx += 9) {
          if (rand() > 0.48) {
            g.fillStyle = rand() > 0.35 ? 'rgba(255, 222, 168, 0.72)' : 'rgba(125, 211, 252, 0.72)';
            g.fillRect(wx, wy, 4, 5);
          }
        }
      }
      bx += bw + 10 + rand() * 28;
    }

    // Calm reflective ocean bay
    const sea = g.createLinearGradient(0, 620, 0, 1024);
    sea.addColorStop(0.0, '#2a4a75');
    sea.addColorStop(0.28, '#17345a');
    sea.addColorStop(0.65, '#0f223d');
    sea.addColorStop(1.0, '#0a1628');
    g.fillStyle = sea;
    g.fillRect(0, 620, 2048, 404);

    // Golden & cyan water reflections
    for (let i = 0; i < 420; i++) {
      const rx = rand() * 2048;
      const ry = 626 + rand() * 380;
      const rw = 18 + rand() * 90;
      const nearSunset = Math.abs(rx - 1320) < 420;
      g.fillStyle = nearSunset
        ? `rgba(255, 206, 138, ${0.06 + rand() * 0.22})`
        : `rgba(125, 211, 252, ${0.04 + rand() * 0.14})`;
      g.fillRect(rx, ry, rw, 1.5 + rand() * 2);
    }

    // Subtle bridge arc across the bay (hinting at the light-rail!)
    g.strokeStyle = 'rgba(212, 173, 114, 0.45)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 634);
    g.quadraticCurveTo(960, 594, 2048, 632);
    g.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createStudioDisplayTexture() {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 420;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0c1322';
    ctx.fillRect(0, 0, 768, 420);

    // Top chrome bar
    ctx.fillStyle = '#162033';
    ctx.fillRect(0, 0, 768, 36);
    ['#ef4444', '#f59e0b', '#22c55e'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(20 + i * 16, 18, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#D4AD72';
    ctx.font = '600 13px monospace';
    ctx.fillText('UNOLGY STUDIO DISPLAY · HEWEI ENGINE', 86, 22);

    // Left clean code pane
    const lines = [
      'export class HeweiCompanion {',
      '  readonly model = "deepseek-v4";',
      '  readonly ragDim = 4096;',
      '',
      '  async think(query: string) {',
      '    const docs = searchRAG(query, 4);',
      '    return streamSSE(docs);',
      '  }',
      '}',
    ];
    ctx.font = '15px Consolas, monospace';
    lines.forEach((line, i) => {
      const y = 78 + i * 28;
      ctx.fillStyle = '#475569';
      ctx.fillText(`${i + 1}`, 22, y);
      ctx.fillStyle =
        line.includes('class') || line.includes('return')
          ? '#7dd3fc'
          : line.includes('readonly')
            ? '#D4AD72'
            : '#e2e8f0';
      ctx.fillText(line, 48, y);
    });

    // Right status & mini wave chart
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(468, 56, 272, 330);
    ctx.strokeStyle = 'rgba(212,173,114,0.38)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(468, 56, 272, 330);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 13px monospace';
    ctx.fillText('RAG 509 DOCS · ONLINE', 490, 92);
    ctx.fillStyle = '#34d399';
    ctx.fillText('MCP TOOLS : 4 / 4', 490, 122);
    ctx.fillStyle = '#D4AD72';
    ctx.fillText('SANDBOX   : READY', 490, 152);

    // Waveform
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x < 224; x += 6) {
      const y = 264 + Math.sin(x * 0.08) * 34 * Math.sin(x * 0.015);
      if (x === 0) ctx.moveTo(492 + x, y);
      else ctx.lineTo(492 + x, y);
    }
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createHoloTelemetryTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 320);

    ctx.fillStyle = 'rgba(11, 22, 38, 0.72)';
    ctx.fillRect(8, 8, 496, 304);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, 496, 304);

    // Corner gold ticks
    ctx.fillStyle = '#D4AD72';
    ctx.fillRect(8, 8, 36, 4);
    ctx.fillRect(468, 308, 36, 4);

    ctx.fillStyle = '#D4AD72';
    ctx.font = '700 18px monospace';
    ctx.fillText('UNOLGY AI · HEWEI PAVILION', 32, 54);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 15px monospace';
    ctx.fillText('STATUS  : STREAMING READY', 32, 102);
    ctx.fillText('MEMORY  : PAGE-SCOPED ISOLATION', 32, 138);
    ctx.fillText('RAG     : 4096-DIM · 509 DOCS', 32, 174);
    ctx.fillText('TOOLS   : NAV / SEARCH / NOTE / 3D', 32, 210);

    // Small metric bars
    [0.82, 0.94, 0.68, 0.9].forEach((val, idx) => {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(32 + idx * 112, 246, 94, 10);
      ctx.fillStyle = idx % 2 === 0 ? '#38bdf8' : '#D4AD72';
      ctx.fillRect(32 + idx * 112, 246, 94 * val, 10);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ==========================================
  // 2. 材质库
  // ==========================================
  const floorTex = createLightOakFloorTextures();
  const walnutTex = createFineWoodTexture('#7b5539', '#3a2414', '#aa7c59', 1, 1);
  const walnutDarkTex = createFineWoodTexture('#4c3322', '#21140b', '#765339', 1, 1);
  const plasterTex = createPearlPlasterTexture();
  const rugTex = createRoundBoucleRugTexture();

  const matFloor = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    bumpMap: floorTex.bump,
    bumpScale: 0.006,
    roughness: 0.42,
    metalness: 0.04,
  });

  const matWalnut = new THREE.MeshStandardMaterial({
    map: walnutTex,
    bumpMap: walnutTex,
    bumpScale: 0.0025,
    roughness: 0.44,
    metalness: 0.05,
  });

  const matWalnutDeep = new THREE.MeshStandardMaterial({
    map: walnutDarkTex,
    roughness: 0.48,
    metalness: 0.06,
  });

  const matPearlWall = new THREE.MeshStandardMaterial({
    map: plasterTex,
    color: '#e5ebf2',
    roughness: 0.72,
    metalness: 0.03,
  });

  const matPearlTrim = new THREE.MeshStandardMaterial({
    color: '#f0f4f8',
    roughness: 0.36,
    metalness: 0.14,
  });

  const M = (color: string, roughness = 0.7, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const matTitaniumDark = M('#1f2937', 0.3, 0.76);
  const matBrushedTitanium = M('#b8c4d4', 0.24, 0.84);
  const matWarmGold = M('#D4AD72', 0.26, 0.88);
  const matBoucle = M('#ebe5dc', 0.92, 0.02);
  const matTravertine = M('#dfd7ca', 0.56, 0.04);
  const matCeramic = M('#f4efe6', 0.28, 0.05);
  const matLeafDark = M('#2d5938', 0.66, 0.02);
  const matLeafLight = M('#457b4f', 0.62, 0.02);
  const matSmokedGlass = new THREE.MeshPhysicalMaterial({
    color: '#7dd3fc',
    transparent: true,
    opacity: 0.16,
    roughness: 0.06,
    metalness: 0.18,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });
  const matGlowGold = new THREE.MeshStandardMaterial({
    color: '#fff1d0',
    emissive: '#f5b951',
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const matGlowCyan = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: '#38bdf8',
    emissiveIntensity: 1.15,
    roughness: 0.16,
  });

  function box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    parent: THREE.Object3D = scene,
    cast = true,
    receive = true
  ) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    parent.add(m);
    return m;
  }

  function rbox(
    w: number,
    h: number,
    d: number,
    r: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    parent: THREE.Object3D = scene,
    cast = true,
    receive = true
  ) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), material);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    parent.add(m);
    return m;
  }

  function cyl(
    r1: number,
    r2: number,
    h: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    parent: THREE.Object3D = scene,
    segs = 28
  ) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, segs), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // ==========================================
  // 3. 建筑外壳：珠光白现代海景书房舱 + 11.2m 全景海湾落地窗
  // ==========================================
  box(20.0, 0.24, 15.0, 0, -0.12, -0.6, matFloor, scene, false, true);

  // Clean recessed architectural ceiling with pearl skylight frame
  box(20.0, 0.28, 15.0, 0, 7.25, -0.6, matPearlTrim, scene, false, true);
  box(11.0, 0.14, 5.2, 0, 7.05, -2.1, matSmokedGlass, scene, false, false);
  // Subtle linear cyan & warm-gold ceiling light cove strips
  box(14.8, 0.04, 0.07, 0, 7.08, -5.85, matGlowCyan, scene, false, false);
  box(14.8, 0.04, 0.07, 0, 7.08, 1.4, matGlowGold, scene, false, false);
  for (const bx of [-5.5, 0, 5.5]) {
    box(0.18, 0.18, 12.8, bx, 7.02, -0.6, matPearlTrim, scene, true, true);
  }

  // Left & Right structural framing walls (clean pearl plaster)
  box(0.32, 7.3, 15.0, -9.2, 3.65, -0.6, matPearlWall, scene, true, true);
  box(0.32, 7.3, 15.0, 9.2, 3.65, -0.6, matPearlWall, scene, true, true);

  // Back wall piers flanking the wide panoramic ocean bay window (x: -5.6..+5.6)
  box(3.8, 7.3, 0.34, -7.5, 3.65, -6.4, matPearlWall, scene, true, true);
  box(3.8, 7.3, 0.34, 7.5, 3.65, -6.4, matPearlWall, scene, true, true);
  box(11.4, 0.56, 0.36, 0, 0.28, -6.4, matPearlTrim, scene, true, true);
  box(11.4, 1.24, 0.36, 0, 6.62, -6.4, matPearlTrim, scene, true, true);

  // Brushed warm-gold baseboard trim along back & side walls
  box(18.2, 0.09, 0.04, 0, 0.045, -6.22, matWarmGold, scene, false, false);
  box(0.04, 0.09, 14.0, -9.02, 0.045, -0.6, matWarmGold, scene, false, false);
  box(0.04, 0.09, 14.0, 9.02, 0.045, -0.6, matWarmGold, scene, false, false);

  // Right accent wall: warm fluted walnut acoustic slats with soft vertical gold cove lights
  const slatGroup = new THREE.Group();
  scene.add(slatGroup);
  box(3.2, 5.4, 0.06, 7.42, 3.1, -6.18, matWalnutDeep, slatGroup);
  for (let sx = 5.95; sx <= 8.88; sx += 0.14) {
    box(0.065, 5.34, 0.065, sx, 3.1, -6.14, matWalnut, slatGroup);
  }
  box(0.04, 5.2, 0.04, 5.76, 3.1, -6.14, matGlowGold, slatGroup, false, false);
  box(0.04, 5.2, 0.04, 9.0, 3.1, -6.14, matGlowGold, slatGroup, false, false);

  // Slim titanium panoramic window frame & mullions
  box(11.4, 0.1, 0.22, 0, 0.58, -6.4, matTitaniumDark, scene, true, true);
  box(11.4, 0.1, 0.22, 0, 5.98, -6.4, matTitaniumDark, scene, true, true);
  for (const mx of [-5.62, -2.82, 2.82, 5.62]) {
    box(0.08, 5.45, 0.18, mx, 3.28, -6.4, matTitaniumDark, scene, true, true);
  }

  // Outside Floating Island twilight coastal panorama backdrop
  const panoramaTex = createFloatingIslandPanoramaTexture();
  const panoramaMat = new THREE.MeshBasicMaterial({ map: panoramaTex });
  const panoramaMesh = new THREE.Mesh(new THREE.PlaneGeometry(24.0, 12.0), panoramaMat);
  panoramaMesh.position.set(0, 3.4, -9.2);
  scene.add(panoramaMesh);

  // Subtle animated shimmer sheen floating on bay water surface
  const seaShimmerMat = new THREE.MeshBasicMaterial({
    color: '#ffe0a3',
    transparent: true,
    opacity: 0.055,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const seaShimmer = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 1.4), seaShimmerMat);
  seaShimmer.position.set(0.8, 1.55, -8.8);
  scene.add(seaShimmer);

  // ==========================================
  // 4. 影棚级冷暖融合光照（冷蓝海景天光 + 暖金室内主光）
  // ==========================================
  const hemiLight = new THREE.HemisphereLight('#dceeff', '#8b735a', 1.15);
  scene.add(hemiLight);

  const seaKeyLight = new THREE.DirectionalLight('#cbe5ff', 1.55);
  seaKeyLight.position.set(-2.5, 6.8, -8.5);
  seaKeyLight.target.position.set(0, 1.0, -1.5);
  seaKeyLight.castShadow = true;
  seaKeyLight.shadow.mapSize.set(2048, 2048);
  seaKeyLight.shadow.camera.near = 1;
  seaKeyLight.shadow.camera.far = 28;
  seaKeyLight.shadow.camera.left = -9;
  seaKeyLight.shadow.camera.right = 9;
  seaKeyLight.shadow.camera.top = 8;
  seaKeyLight.shadow.camera.bottom = -4;
  seaKeyLight.shadow.bias = -0.0005;
  scene.add(seaKeyLight, seaKeyLight.target);

  const frontWarmFill = new THREE.DirectionalLight('#ffe8c6', 1.15);
  frontWarmFill.position.set(3.8, 5.4, 8.2);
  scene.add(frontWarmFill);

  const shelfWarmLight = new THREE.PointLight('#ffdca8', 6.5, 11, 1.7);
  shelfWarmLight.position.set(-6.4, 3.2, -5.0);
  scene.add(shelfWarmLight);

  const deskWarmLight = new THREE.PointLight('#ffe0b2', 5.8, 10, 1.7);
  deskWarmLight.position.set(5.4, 2.7, -3.5);
  scene.add(deskWarmLight);

  // ==========================================
  // 5. 左侧建筑书架墙 + 拱形落地灯 + 雕塑感橄榄盆栽
  // ==========================================
  const leftShelf = new THREE.Group();
  leftShelf.position.set(-7.15, 0, -5.82);
  scene.add(leftShelf);

  box(2.9, 4.9, 0.56, 0, 2.45, 0, matWalnut, leftShelf);
  const bookColors = ['#e2e8f0', '#cbd5e1', '#1B3B6F', '#334155', '#D4AD72', '#64748b', '#94a3b8', '#b88a44'];
  const bookMaterials = bookColors.map(color => M(color, 0.65));
  for (let row = 0; row < 4; row++) {
    const sy = 0.65 + row * 1.05;
    box(2.74, 0.045, 0.52, 0, sy, 0.02, matPearlTrim, leftShelf);
    box(2.6, 0.018, 0.02, 0, sy + 0.94, 0.24, matGlowGold, leftShelf, false, false);
    for (let b = 0; b < 7; b++) {
      if ((row + b) % 4 === 0) continue;
      const bw = 0.14 + (b % 2) * 0.04;
      const bh = 0.42 + (b % 3) * 0.08;
      box(bw, bh, 0.34, -1.05 + b * 0.35, sy + 0.02 + bh / 2, 0.02, bookMaterials[(row * 5 + b) % bookColors.length], leftShelf);
    }
    // Minimalist ceramic art vessel in negative space
    if (row === 1 || row === 2) {
      cyl(0.08, 0.11, 0.32, row === 1 ? 0.68 : -0.68, sy + 0.18, 0.04, matCeramic, leftShelf, 16);
    }
  }

  // Arching Brushed-Gold Designer Floor Lamp
  const archLamp = new THREE.Group();
  archLamp.position.set(-5.25, 0, -4.45);
  scene.add(archLamp);
  cyl(0.32, 0.34, 0.1, 0, 0.05, 0, matTravertine, archLamp, 22);
  const lampCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.1, 0),
    new THREE.Vector3(-0.08, 2.35, 0),
    new THREE.Vector3(0.92, 2.72, 0.55),
  ]);
  const lampStem = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 22, 0.026, 10, false), matWarmGold);
  lampStem.castShadow = true;
  archLamp.add(lampStem);
  const lampGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), matGlowGold);
  lampGlobe.position.set(0.92, 2.54, 0.55);
  archLamp.add(lampGlobe);

  // Sculpted Travertine Planter + Indoor Olive Tree
  const planter = new THREE.Group();
  planter.position.set(-5.6, 0, -2.55);
  scene.add(planter);
  cyl(0.42, 0.34, 0.72, 0, 0.36, 0, matTravertine, planter, 20);
  cyl(0.37, 0.37, 0.03, 0, 0.71, 0, M('#3d3228', 0.92), planter, 18);
  cyl(0.05, 0.08, 1.35, 0, 1.38, 0, M('#5f4632', 0.85), planter, 10);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rad = 0.2 + (i % 3) * 0.14;
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.2 + (i % 2) * 0.06, 10, 8),
      i % 2 === 0 ? matLeafDark : matLeafLight
    );
    leaf.scale.set(1.2, 0.78, 0.92);
    leaf.position.set(Math.cos(a) * rad, 1.85 + (i % 4) * 0.16, Math.sin(a) * rad);
    leaf.castShadow = true;
    planter.add(leaf);
  }

  // ==========================================
  // 6. 右侧极简悬浮胡桃木书案 + Studio Display + 羊羔绒单椅
  // ==========================================
  const deskGroup = new THREE.Group();
  deskGroup.position.set(5.45, 0, -3.55);
  deskGroup.rotation.y = -0.34;
  scene.add(deskGroup);

  const deskY = 1.02;
  rbox(3.3, 0.1, 1.32, 0.03, 0, deskY, 0, matWalnut, deskGroup);
  rbox(0.14, deskY, 1.08, 0.025, -1.42, deskY / 2, 0, matPearlTrim, deskGroup);
  rbox(0.14, deskY, 1.08, 0.025, 1.42, deskY / 2, 0, matPearlTrim, deskGroup);
  box(2.7, 0.024, 0.03, 0, deskY - 0.06, -0.62, matGlowGold, deskGroup, false, false);

  // Curved Ultrawide Studio Display with authentic Unolgy dashboard texture
  const displayFrame = rbox(1.96, 1.06, 0.06, 0.025, 0, deskY + 0.78, -0.28, matBrushedTitanium, deskGroup);
  const displayTex = createStudioDisplayTexture();
  const displayScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.86, 0.96),
    new THREE.MeshStandardMaterial({
      map: displayTex,
      emissive: '#38bdf8',
      emissiveMap: displayTex,
      emissiveIntensity: 0.42,
      roughness: 0.1,
    })
  );
  displayScreen.position.set(0, 0, 0.034);
  displayFrame.add(displayScreen);
  box(0.18, 0.34, 0.08, 0, deskY + 0.18, -0.32, matBrushedTitanium, deskGroup);
  box(0.56, 0.025, 0.36, 0, deskY + 0.06, -0.28, matBrushedTitanium, deskGroup);

  // Minimalist warm-brass desk lamp & ceramic coffee mug
  cyl(0.09, 0.09, 0.03, 1.24, deskY + 0.065, -0.18, matWarmGold, deskGroup, 18);
  cyl(0.016, 0.016, 0.56, 1.24, deskY + 0.35, -0.18, matWarmGold, deskGroup, 10);
  const shade = cyl(0.16, 0.24, 0.16, 1.24, deskY + 0.65, -0.18, matWarmGold, deskGroup, 20);
  shade.castShadow = true;
  cyl(0.072, 0.062, 0.14, -1.16, deskY + 0.12, 0.24, matCeramic, deskGroup, 18);

  // Cream Bouclé Lounge Chair on right foreground
  const chair = new THREE.Group();
  chair.position.set(5.15, 0, -1.65);
  chair.rotation.y = -2.35;
  scene.add(chair);
  cyl(0.045, 0.045, 0.44, 0, 0.22, 0, matTitaniumDark, chair, 12);
  cyl(0.36, 0.38, 0.03, 0, 0.02, 0, matWarmGold, chair, 22);
  rbox(0.82, 0.18, 0.78, 0.08, 0, 0.48, 0, matBoucle, chair);
  rbox(0.8, 0.56, 0.18, 0.08, 0, 0.78, -0.32, matBoucle, chair);

  // ==========================================
  // 7. 中央舞台：圆形羊羔绒编织地毯 + 暖金镶边 + robotAnchor (零偏移契约)
  // ==========================================
  const centerZ = -1.55;
  const rugGroup = new THREE.Group();
  rugGroup.position.set(0, 0, centerZ);
  scene.add(rugGroup);

  const roundRug = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.18, 0.024, 64),
    new THREE.MeshStandardMaterial({
      map: rugTex,
      bumpMap: rugTex,
      bumpScale: 0.004,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  roundRug.position.y = 0.012;
  roundRug.receiveShadow = true;
  rugGroup.add(roundRug);

  const rugBrassRing = new THREE.Mesh(new THREE.TorusGeometry(2.17, 0.018, 10, 72), matWarmGold);
  rugBrassRing.rotation.x = Math.PI / 2;
  rugBrassRing.position.y = 0.015;
  rugGroup.add(rugBrassRing);

  const robotAnchor = new THREE.Group();
  robotAnchor.position.set(0, 0.016, centerZ);
  scene.add(robotAnchor);

  // ==========================================
  // 8. 精致可隐藏全息伴学陈设 (virtualPropsGroup) — 替代旧版杂乱霓虹机柜
  // ==========================================
  const virtualPropsGroup = new THREE.Group();
  scene.add(virtualPropsGroup);

  // Left-rear: Machined Pearl & Titanium Star-Ring Knowledge Pedestal
  const pedestalGroup = new THREE.Group();
  pedestalGroup.position.set(-2.35, 0, centerZ - 0.55);
  virtualPropsGroup.add(pedestalGroup);

  cyl(0.42, 0.5, 0.92, 0, 0.46, 0, matPearlTrim, pedestalGroup, 32);
  cyl(0.45, 0.45, 0.04, 0, 0.93, 0, matBrushedTitanium, pedestalGroup, 32);
  const pedRingBase = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.016, 8, 40), matGlowCyan);
  pedRingBase.rotation.x = Math.PI / 2;
  pedRingBase.position.y = 0.95;
  pedestalGroup.add(pedRingBase);

  const holoGalaxy = new THREE.Group();
  holoGalaxy.position.y = 1.56;
  pedestalGroup.add(holoGalaxy);

  const orbitA = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.012, 8, 48), matWarmGold);
  orbitA.rotation.x = Math.PI / 2.4;
  const orbitB = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.01, 8, 40), matGlowCyan);
  orbitB.rotation.y = Math.PI / 3;
  const coreGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 1),
    new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 1.45, roughness: 0.12 })
  );
  holoGalaxy.add(orbitA, orbitB, coreGem);
  const nodePalette = ['#38bdf8', '#D4AD72', '#34d399', '#a78bfa', '#fb7185', '#7dd3fc'];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 12, 10),
      new THREE.MeshStandardMaterial({ color: nodePalette[i], emissive: nodePalette[i], emissiveIntensity: 1.4 })
    );
    node.position.set(Math.cos(a) * 0.44, Math.sin(a * 2) * 0.12, Math.sin(a) * 0.44);
    holoGalaxy.add(node);
  }

  // Right-side: Frameless Floating Holographic Telemetry Glass Pane
  const holoPaneGroup = new THREE.Group();
  holoPaneGroup.position.set(2.45, 1.52, centerZ - 0.5);
  holoPaneGroup.rotation.y = -0.4;
  virtualPropsGroup.add(holoPaneGroup);

  const teleTex = createHoloTelemetryTexture();
  const telePane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.52, 0.95),
    new THREE.MeshBasicMaterial({
      map: teleTex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  holoPaneGroup.add(telePane);

  const stylusRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.01, 8, 32), matWarmGold);
  stylusRing.position.set(-0.68, -0.58, 0.1);
  stylusRing.rotation.x = Math.PI / 2.2;
  holoPaneGroup.add(stylusRing);

  // Subtle floating warm-gold ambient dust motes
  const dustCount = 48;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustSeeds = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (rand() - 0.5) * 9.5;
    dustPositions[i * 3 + 1] = 0.5 + rand() * 4.5;
    dustPositions[i * 3 + 2] = -4.2 + rand() * 4.0;
    dustSeeds[i] = rand() * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xfde6b8,
    size: 0.036,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  return {
    robotAnchor,
    virtualPropsGroup,
    update(time: number) {
      seaShimmerMat.opacity = 0.045 + Math.sin(time * 0.9) * 0.018;
      holoGalaxy.rotation.y = time * 0.55;
      holoGalaxy.position.y = 1.56 + Math.sin(time * 1.9) * 0.05;
      orbitA.rotation.z = time * 0.42;
      orbitB.rotation.x = time * -0.62;
      coreGem.rotation.y = -time * 0.9;
      holoPaneGroup.position.y = 1.52 + Math.sin(time * 1.5 + 0.8) * 0.04;
      stylusRing.rotation.z = time * 1.1;

      const attr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        const s = dustSeeds[i];
        attr.setY(i, attr.getY(i) + Math.sin(time * 0.45 + s) * 0.0005);
        attr.setX(i, attr.getX(i) + Math.cos(time * 0.28 + s * 1.6) * 0.0004);
      }
      attr.needsUpdate = true;
      dustMat.opacity = 0.32 + Math.sin(time * 0.7) * 0.1;
    },
  };
}
