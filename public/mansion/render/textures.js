'use strict';
    /**
     * =========================================================================
     * 5. 高清程序化 PBR 材质纹理生成器 (木地板、卡拉拉大理石、格栅木、羊羔绒、玄武岩、真实屏幕 UI)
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
        // Subtle natural plank hue variation
        ctx.fillStyle = r % 3 === 0 ? 'rgba(255,248,238,0.07)' : r % 3 === 1 ? 'rgba(60,35,15,0.06)' : 'rgba(255,255,255,0.02)';
        ctx.fillRect(0, y, 512, ph);

        // Organic wood grain lines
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

        // Horizontal plank seams
        ctx.strokeStyle = seam;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();

        bctx.strokeStyle = '#303030';
        bctx.lineWidth = 2.2;
        bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(512, y); bctx.stroke();

        // Staggered vertical end joints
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

      // Soft misty mineral clouds
      for (let i = 0; i < 18; i++) {
        const gx = Math.random() * 512, gy = Math.random() * 512;
        const rad = 60 + Math.random() * 140;
        const grad = ctx.createRadialGradient(gx, gy, 5, gx, gy, rad);
        grad.addColorStop(0, 'rgba(180, 188, 198, 0.14)');
        grad.addColorStop(1, 'rgba(245, 246, 247, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 512);
      }

      // Organic thin grey marble veins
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
    // Live Dynamic Screen Textures Registry (synced via bridge.js postMessage)
    // =========================================================================
    const LIVE_SCREENS = {};
    let LAST_LIVE_DATA = null;

    function createLiveScreen(key, width, height, drawFn) {
      if (LIVE_SCREENS[key]) return LIVE_SCREENS[key].texture;
      const c = document.createElement('canvas');
      c.width = width; c.height = height;
      const ctx = c.getContext('2d');
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      const entry = { canvas: c, ctx, texture: tex, draw: drawFn };
      LIVE_SCREENS[key] = entry;
      drawFn(ctx, width, height, LAST_LIVE_DATA);
      tex.needsUpdate = true;
      return tex;
    }

    function refreshAllLiveScreens(data) {
      LAST_LIVE_DATA = data || {};
      Object.values(LIVE_SCREENS).forEach((entry) => {
        try {
          entry.draw(entry.ctx, entry.canvas.width, entry.canvas.height, LAST_LIVE_DATA);
          entry.texture.needsUpdate = true;
        } catch (err) {
          console.warn('[mansion] live screen redraw failed:', err);
        }
      });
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

    // 1F Living Room 85" OLED TV: Authentic 禾硙书房·Unolgy Homepage Showcase
    function makeHomeHeroScreenTexture() {
      return createLiveScreen('homeHero', 1024, 576, (ctx, w, h, data) => {
        const d = data || {};
        const isDark = d.theme === 'dark';
        const bg = ctx.createLinearGradient(0, 0, w, h);
        if (isDark) {
          bg.addColorStop(0, '#0E1116');
          bg.addColorStop(0.55, '#151D2B');
          bg.addColorStop(1, '#101826');
        } else {
          bg.addColorStop(0, '#0F1D33');
          bg.addColorStop(0.55, '#162C4E');
          bg.addColorStop(1, '#0F223D');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Ambient warm-gold & sky glows
        const g1 = ctx.createRadialGradient(w * 0.78, h * 0.25, 20, w * 0.78, h * 0.25, 360);
        g1.addColorStop(0, 'rgba(56,189,248,0.28)');
        g1.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = g1; ctx.fillRect(0, 0, w, h);

        const g2 = ctx.createRadialGradient(w * 0.22, h * 0.72, 20, w * 0.22, h * 0.72, 320);
        g2.addColorStop(0, 'rgba(212,173,114,0.24)');
        g2.addColorStop(1, 'rgba(212,173,114,0)');
        ctx.fillStyle = g2; ctx.fillRect(0, 0, w, h);

        // Top glass navbar strip
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        drawRoundRect(ctx, 42, 28, w - 84, 52, 26); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.5; ctx.stroke();

        ctx.fillStyle = '#D4AD72';
        ctx.beginPath(); ctx.arc(76, 54, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#F2EDE4';
        ctx.font = '700 20px "Microsoft YaHei UI", Inter, sans-serif';
        ctx.fillText('禾硙书房 · Unolgy', 96, 61);

        ctx.fillStyle = 'rgba(242,237,228,0.72)';
        ctx.font = '500 15px "Microsoft YaHei UI", Inter, sans-serif';
        ['首页', '笔记', '图谱', '数据', '代码', '挑战', '浮光屿'].forEach((nav, i) => {
          ctx.fillText(nav, 420 + i * 74, 60);
        });

        // Hero left copy
        ctx.fillStyle = '#D4AD72';
        ctx.font = '600 15px monospace';
        ctx.fillText('AI NATIVE INTERACTIVE STUDY SANCTUARY', 56, 152);

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 48px "Microsoft YaHei UI", Georgia, serif';
        ctx.fillText('如禾生息，如硙精研。', 56, 224);
        ctx.fillStyle = '#7DD3FC';
        ctx.fillText('让每一行算法立体可见。', 56, 288);

        ctx.fillStyle = 'rgba(226,232,240,0.8)';
        ctx.font = '400 18px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('全栈翻书书院 · 54 项 3D 算法流形 · 双隔离沙箱 · 禾硙 AI 伴侣', 56, 338);

        // CTA pills
        ctx.fillStyle = '#D4AD72';
        drawRoundRect(ctx, 56, 372, 184, 48, 14); ctx.fill();
        ctx.fillStyle = '#0F1D33';
        ctx.font = '700 18px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('进入经典主站 →', 84, 403);

        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        drawRoundRect(ctx, 258, 372, 168, 48, 14); ctx.fill();
        ctx.strokeStyle = 'rgba(212,173,114,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#F2EDE4';
        ctx.fillText('代码实验室', 298, 403);

        // Right stylized floating study window preview
        ctx.fillStyle = 'rgba(14,22,38,0.82)';
        drawRoundRect(ctx, 646, 128, 324, 286, 22); ctx.fill();
        ctx.strokeStyle = 'rgba(212,173,114,0.38)'; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = '#38BDF8';
        ctx.font = '600 13px monospace';
        ctx.fillText('UNOLGY SANCTUARY · ONLINE', 672, 162);
        // Mini 3D node rings
        ctx.strokeStyle = 'rgba(212,173,114,0.5)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(808, 272, 92, 42, -0.25, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(56,189,248,0.6)';
        ctx.beginPath(); ctx.ellipse(808, 272, 76, 30, 0.35, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath(); ctx.arc(808, 272, 14, 0, Math.PI * 2); ctx.fill();
        [[738, 250, '#38BDF8'], [878, 252, '#34D399'], [768, 312, '#A78BFA'], [856, 306, '#FB7185']].forEach(([nx, ny, col]) => {
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(nx, ny, 7, 0, Math.PI * 2); ctx.fill();
        });

        // Bottom 4 KPI cards
        const kpis = [
          ['课程章节', d.chaptersCount ? `${d.chaptersCount}` : '467', '#34D399'],
          ['3D 算法流形', d.algosCount ? `${d.algosCount}` : '54', '#38BDF8'],
          ['星图挑战', d.challengesCount ? `${d.challengesCount}+` : '215+', '#D4AD72'],
          ['平台用户', d.platformUsers ? `${d.platformUsers}+` : '100+', '#A78BFA']
        ];
        kpis.forEach(([label, val, col], idx) => {
          const x = 56 + idx * 232;
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          drawRoundRect(ctx, x, 456, 214, 86, 16); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.fillStyle = col;
          ctx.fillRect(x + 18, 478, 6, 42);
          ctx.fillStyle = '#94A3B8';
          ctx.font = '500 15px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(label, x + 36, 496);
          ctx.fillStyle = '#F8FAFC';
          ctx.font = '700 28px monospace';
          ctx.fillText(val, x + 36, 528);
        });
      });
    }

    // Legacy alias kept safe if referenced elsewhere
    function makeOLEDGameScreenTexture() {
      return makeHomeHeroScreenTexture();
    }

    // 2F Triple Monitors: Left Explorer (0), Center Monaco Editor (1), Right Sandbox Console (2)
    function makeIDECodingTexture(variant = 0) {
      const key = `ide_${variant}`;
      return createLiveScreen(key, 640, 360, (ctx, w, h, data) => {
        ctx.fillStyle = '#0D1320';
        ctx.fillRect(0, 0, w, h);
        // Titlebar
        ctx.fillStyle = '#151E30';
        ctx.fillRect(0, 0, w, 30);
        ['#EF4444', '#F59E0B', '#22C55E'].forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(18 + i * 16, 15, 4.5, 0, Math.PI * 2); ctx.fill();
        });

        if (variant === 0) {
          ctx.fillStyle = '#D4AD72';
          ctx.font = '600 13px monospace';
          ctx.fillText('UNOLGY WORKSPACE · FILES', 78, 20);
          ctx.fillStyle = '#111827';
          ctx.fillRect(0, 30, w, h - 30);
          const files = [
            ['▾ partjava-lab/', '#E2E8F0'],
            ['   Solution.java', '#38BDF8'],
            ['   quick_sort.py', '#34D399'],
            ['   avl_tree.cpp', '#FBBF24'],
            ['   graph_dijkstra.go', '#A78BFA'],
            ['▾ testcases/', '#94A3B8'],
            ['   public_case_1.in', '#CBD5E1'],
            ['   hidden_case_4.out', '#64748B'],
          ];
          ctx.font = '500 15px Consolas, monospace';
          files.forEach(([f, col], i) => {
            if (i === 1) {
              ctx.fillStyle = 'rgba(56,189,248,0.16)';
              ctx.fillRect(10, 52 + i * 28, w - 20, 26);
            }
            ctx.fillStyle = col;
            ctx.fillText(f, 22, 70 + i * 28);
          });
          // Language pills
          ctx.fillStyle = 'rgba(212,173,114,0.18)';
          drawRoundRect(ctx, 22, 302, 596, 38, 10); ctx.fill();
          ctx.fillStyle = '#F2EDE4';
          ctx.font = '600 13px monospace';
          ctx.fillText('JAVA 21 · PYTHON 3.14 · C++20 · GO 1.22 · JUDGE0 READY', 44, 326);
        } else if (variant === 1) {
          ctx.fillStyle = '#E2E8F0';
          ctx.font = '600 13px monospace';
          ctx.fillText('Solution.java  ·  Monaco Editor', 78, 20);
          ctx.fillStyle = '#10B981';
          drawRoundRect(ctx, w - 122, 5, 108, 20, 6); ctx.fill();
          ctx.fillStyle = '#052E16';
          ctx.font = '700 12px "Microsoft YaHei UI", sans-serif';
          ctx.fillText('▶ 运行代码', w - 102, 19);

          const lines = (data && data.recentCode)
            ? String(data.recentCode).split('\n').slice(0, 12)
            : [
                'import java.util.*;',
                '',
                'public class Solution {',
                '  public int[] twoSum(int[] nums, int target) {',
                '    Map<Integer, Integer> seen = new HashMap<>();',
                '    for (int i = 0; i < nums.length; i++) {',
                '      int need = target - nums[i];',
                '      if (seen.containsKey(need)) {',
                '        return new int[]{seen.get(need), i};',
                '      }',
                '      seen.put(nums[i], i);',
                '    }',
                '    return new int[]{};',
                '  }',
                '}',
              ];
          ctx.font = '14px Consolas, monospace';
          lines.forEach((line, i) => {
            const y = 56 + i * 20;
            ctx.fillStyle = '#475569';
            ctx.fillText(String(i + 1).padStart(2, ' '), 12, y);
            const col = i === 0 || line.includes('return') ? '#C084FC'
              : line.includes('public') || line.includes('for') || line.includes('if') ? '#38BDF8'
              : line.includes('Map') || line.includes('HashMap') ? '#34D399'
              : '#E2E8F0';
            ctx.fillStyle = col;
            ctx.fillText(line.slice(0, 56), 44, y);
          });
        } else {
          ctx.fillStyle = '#7DD3FC';
          ctx.font = '600 13px monospace';
          ctx.fillText('SANDBOX CONSOLE · JUDGE0 CE', 78, 20);
          ctx.fillStyle = 'rgba(16,185,129,0.16)';
          drawRoundRect(ctx, 24, 52, w - 48, 56, 12); ctx.fill();
          ctx.strokeStyle = 'rgba(16,185,129,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = '#34D399';
          ctx.font = '700 22px monospace';
          ctx.fillText('✓ STATUS: ACCEPTED', 44, 88);

          ctx.fillStyle = '#94A3B8';
          ctx.font = '500 14px monospace';
          ctx.fillText('TIME: 14 ms    MEM: 18.4 MB    EXIT: 0', 26, 142);

          const cases = [
            'Case 1 [2,7,11,15], 9   -> [0, 1]   PASS',
            'Case 2 [3,2,4], 6       -> [1, 2]   PASS',
            'Case 3 [3,3], 6         -> [0, 1]   PASS',
            'Hidden Case 4 (10^4)    -> VERIFIED PASS',
          ];
          cases.forEach((c, i) => {
            ctx.fillStyle = '#1E293B';
            drawRoundRect(ctx, 24, 166 + i * 38, w - 48, 30, 8); ctx.fill();
            ctx.fillStyle = '#6EE7B7';
            ctx.font = '500 13px Consolas, monospace';
            ctx.fillText(c, 38, 186 + i * 38);
          });
        }
      });
    }

    // 2F Left Study Wall: Real Platform Architecture Schematic Board
    function makeArchitectureBoardTexture() {
      return createLiveScreen('archBoard', 640, 352, (ctx, w, h) => {
        ctx.fillStyle = '#0B1324';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(56,189,248,0.35)'; ctx.lineWidth = 2;
        ctx.strokeRect(10, 10, w - 20, h - 20);

        ctx.fillStyle = '#D4AD72';
        ctx.font = '700 16px "Microsoft YaHei UI", monospace';
        ctx.fillText('UNOLGY SYSTEM ARCHITECTURE · 禾硙全栈架构', 28, 42);

        const drawBox = (x, y, bw, bh, title, sub, stroke) => {
          ctx.fillStyle = 'rgba(30,41,59,0.9)';
          drawRoundRect(ctx, x, y, bw, bh, 12); ctx.fill();
          ctx.strokeStyle = stroke; ctx.lineWidth = 1.8; ctx.stroke();
          ctx.fillStyle = '#F8FAFC';
          ctx.font = '700 14px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(title, x + 14, y + 28);
          ctx.fillStyle = '#94A3B8';
          ctx.font = '400 11px monospace';
          ctx.fillText(sub, x + 14, y + 48);
        };

        drawBox(28, 72, 170, 68, 'Next.js 14', 'React 18 · Three.js · GLSL', '#38BDF8');
        drawBox(235, 72, 185, 68, 'Spring Boot 3.3', 'Java 21 · 34 Controllers', '#D4AD72');
        drawBox(454, 72, 158, 68, 'FastAPI Agent', 'DeepSeek · MCP · RAG', '#34D399');

        drawBox(28, 196, 170, 68, 'MySQL 8.0', '37 Core Tables', '#60A5FA');
        drawBox(235, 196, 185, 68, 'Redis 7.x', 'Cache · 206 Streaming', '#F43F5E');
        drawBox(454, 196, 158, 68, 'Dual Sandbox', 'Judge0 / OnlineCompiler', '#A78BFA');

        ctx.strokeStyle = 'rgba(125,211,252,0.55)'; ctx.lineWidth = 2;
        [[198, 106, 235, 106], [420, 106, 454, 106], [327, 140, 113, 196], [327, 140, 327, 196], [327, 140, 533, 196]].forEach(([x1, y1, x2, y2]) => {
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        });

        ctx.fillStyle = '#7DD3FC';
        ctx.font = '500 12px monospace';
        ctx.fillText('VIRTUAL THREAD SSE  ·  4096-DIM STATIC RAG (509 DOCS)  ·  HTTP 206 PDF', 28, 314);
      });
    }

    // 1F Kitchen/Dining Smart Data Glass Wall: Real User Learning Analytics
    function makeSmartDataGlassTexture() {
      return createLiveScreen('dataGlass', 640, 420, (ctx, w, h, data) => {
        const d = data || {};
        ctx.fillStyle = 'rgba(11, 18, 34, 0.94)';
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = 'rgba(16, 185, 129, 0.5)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(10, 10, w - 20, h - 20);

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 20px "Microsoft YaHei UI", Inter, sans-serif';
        ctx.fillText(d.nickname ? `${d.nickname} · 学习驾驶舱` : '禾硙学习驾驶舱 · 成长热力图', 28, 46);

        ctx.fillStyle = '#34D399';
        ctx.font = '600 12px monospace';
        ctx.fillText(d.loggedIn ? 'REAL-TIME SYNCED' : 'PREVIEW MODE · LOGIN TO SYNC', w - 230, 44);

        // 365-day heatmap grid (driven by real array if provided)
        const palette = ['#0F2933', '#0D5C63', '#0E9F6E', '#10B981', '#34D399', '#6EE7B7'];
        const heat = Array.isArray(d.heatmap) ? d.heatmap : [];
        for (let r = 0; r < 7; r++) {
          for (let col = 0; col < 24; col++) {
            const idx = r * 24 + col;
            const lv = heat.length > 0
              ? Math.min(5, Math.max(0, Number(heat[idx % heat.length]) || 0))
              : ((r * 7 + col * 3 + ((r * col) % 5)) % 6);
            ctx.fillStyle = palette[lv];
            drawRoundRect(ctx, 28 + col * 24.4, 72 + r * 21, 19, 15, 3);
            ctx.fill();
          }
        }

        // Smooth growth trend line
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        const pts = [312, 290, 296, 268, 274, 246, 256, 232, 240, 224];
        pts.forEach((py, i) => {
          const px = 28 + i * 64;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();

        // Bottom real KPI tiles
        const stats = [
          ['连续打卡', `${d.streakDays ?? 12} 天`],
          ['累计时长', `${d.studyHours ?? 0} h`],
          ['笔记数', `${d.notesCount ?? 0} 篇`],
          ['徽章解锁', `${d.badgesCount ?? 0} 枚`],
        ];
        stats.forEach(([k, v], i) => {
          const x = 28 + i * 149;
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          drawRoundRect(ctx, x, 332, 136, 62, 10); ctx.fill();
          ctx.fillStyle = '#94A3B8';
          ctx.font = '500 12px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(k, x + 14, 354);
          ctx.fillStyle = '#F8FAFC';
          ctx.font = '700 20px monospace';
          ctx.fillText(v, x + 14, 381);
        });
      });
    }

    // 2F Master Bedroom 65" TV: Bilibili 5-Course 22-Lecture Video Center
    function makeVideoTheaterScreenTexture() {
      return createLiveScreen('videoTheater', 640, 360, (ctx, w, h) => {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#FB7185';
        ctx.font = '700 14px monospace';
        ctx.fillText('BILIBILI ANIMATED LECTURES · 视频教程中心', 28, 38);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 24px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('5 门精品动画课 · 22 讲拆解', 28, 72);

        const courses = [
          ['数据结构动画精讲', '6 讲 · 栈/树/图', '#0EA5E9'],
          ['Python 核心语法', '4 讲 · 上手实战', '#10B981'],
          ['Java 并发与 JVM', '4 讲 · 原理透视', '#F59E0B'],
          ['SQL 查询与索引', '4 讲 · 执行计划', '#8B5CF6'],
          ['高频算法可视拆解', '4 讲 · 动态规划', '#F43F5E'],
        ];
        courses.forEach(([title, sub, col], i) => {
          const colIdx = i % 3;
          const rowIdx = Math.floor(i / 3);
          const x = 28 + colIdx * 198;
          const y = 98 + rowIdx * 122;
          ctx.fillStyle = '#1E293B';
          drawRoundRect(ctx, x, y, 184, 108, 12); ctx.fill();
          ctx.fillStyle = col;
          drawRoundRect(ctx, x, y, 184, 52, 12); ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath(); ctx.arc(x + 92, y + 26, 14, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.moveTo(x + 88, y + 19); ctx.lineTo(x + 100, y + 26); ctx.lineTo(x + 88, y + 33); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#F8FAFC';
          ctx.font = '700 13px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(title, x + 12, y + 76);
          ctx.fillStyle = '#94A3B8';
          ctx.font = '400 11px "Microsoft YaHei UI", sans-serif';
          ctx.fillText(sub, x + 12, y + 96);
        });
      });
    }

    // 2F Terrace Smart Mirror: 11-Stage Star-Map Coding Challenges HUD
    function makeFitnessMirrorTexture() {
      return createLiveScreen('challengeMirror', 320, 640, (ctx, w, h, data) => {
        const d = data || {};
        const passed = Number(d.challengePassed ?? 0);
        const total = Number(d.challengesCount ?? 215);
        const stage = Math.min(11, Math.max(1, Number(d.challengeStage ?? (Math.floor(passed / 18) + 1))));
        const ratio = Math.min(1, Math.max(0.08, total > 0 ? passed / total : 0.12));

        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#1B253A');
        g.addColorStop(0.5, '#0F172A');
        g.addColorStop(1, '#1A2236');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#D4AD72';
        ctx.font = '700 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('STAR-MAP ARENA', w / 2, 56);

        // Progress ring
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 14;
        ctx.beginPath(); ctx.arc(w / 2, 224, 86, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = '#F43F5E';
        ctx.lineWidth = 14;
        ctx.beginPath(); ctx.arc(w / 2, 224, 86, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (stage / 11)); ctx.stroke();

        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(w / 2, 224, 66, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio); ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 32px monospace';
        ctx.fillText(`S${stage}/11`, w / 2, 234);

        ctx.fillStyle = '#CBD5E1';
        ctx.font = '600 16px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('星图编程闯关', w / 2, 362);

        ctx.fillStyle = '#38BDF8';
        ctx.font = '700 24px monospace';
        ctx.fillText(`AC ${passed} / ${total}`, w / 2, 412);

        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        drawRoundRect(ctx, 36, 466, w - 72, 108, 16); ctx.fill();
        ctx.fillStyle = '#FDE68A';
        ctx.font = '600 14px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('OnlineCompiler 严格判题', w / 2, 508);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '400 13px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('AI 导师主观题实时点评', w / 2, 540);
        ctx.textAlign = 'left';
      });
    }

    // 1F Foyer Console: UNOLGY HOME OS
    function makeFoyerHomePanelTexture() {
      return createLiveScreen('foyerPanel', 320, 200, (ctx, w, h, data) => {
        const d = data || {};
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#D4AD72';
        ctx.font = '700 13px monospace';
        ctx.fillText('UNOLGY HOME OS', 20, 28);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 30px monospace';
        ctx.fillText(`${hh}:${mm}`, 20, 66);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 13px "Microsoft YaHei UI", sans-serif';
        ctx.fillText(d.nickname ? `欢迎回来，${d.nickname}` : '浮光屿 3D 空间访客', 132, 62);

        const pills = [
          ['CTRL+K', '#1E293B', '#E2E8F0'],
          ['书院 467', '#1E293B', '#7DD3FC'],
          ['AI READY', '#0369A1', '#FFFFFF'],
        ];
        pills.forEach(([label, bg, fg], i) => {
          ctx.fillStyle = bg;
          drawRoundRect(ctx, 20 + i * 96, 102, 86, 66, 12); ctx.fill();
          ctx.fillStyle = fg;
          ctx.font = '600 12px monospace';
          ctx.fillText(label, 30 + i * 96, 140);
        });
      });
    }

    // 3F AI Hub Terminal & Rear Telemetry Screen
    function makeAICoreScreenTexture() {
      return createLiveScreen('aiCore', 640, 320, (ctx, w, h, data) => {
        const d = data || {};
        ctx.fillStyle = '#06111F';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(148, 160, 82, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(212, 173, 114, 0.65)';
        ctx.beginPath(); ctx.arc(148, 160, 54, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#7DD3FC';
        ctx.beginPath(); ctx.arc(148, 160, 14, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = '#38BDF8';
        ctx.font = '700 22px monospace';
        ctx.fillText('HEWEI AI CORE · UNOLGY', 268, 86);
        ctx.fillStyle = '#E2E8F0';
        ctx.font = '500 15px monospace';
        ctx.fillText('ENGINE  : DEEPSEEK DUAL-MODEL', 268, 128);
        ctx.fillText('RAG IDX : 509 DOCS (4096-DIM)', 268, 160);
        ctx.fillText('MCP STD : 4 / 4 TOOLS ONLINE', 268, 192);
        const vipLabel = (d.vipLevel || 0) >= 1 ? `VIP LV.${d.vipLevel} · WEB SEARCH ON` : 'STANDARD · LOCAL RAG READY';
        ctx.fillStyle = (d.vipLevel || 0) >= 1 ? '#FDE68A' : '#34D399';
        ctx.fillText(vipLabel, 268, 228);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '400 12px monospace';
        ctx.fillText('JAVA 21 VIRTUAL THREAD SSE STREAMING', 268, 262);
      });
    }

    // 2F Desk Quantum Notebook Spread: Real Latest Note Title
    function makeNotebookSpreadTexture() {
      return createLiveScreen('notebookSpread', 320, 224, (ctx, w, h, data) => {
        const d = data || {};
        ctx.fillStyle = '#FAF7F0';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#D6CFC2';
        ctx.fillRect(w / 2 - 2, 0, 4, h);
        ctx.strokeStyle = '#E6DFD3';
        ctx.lineWidth = 1;
        for (let y = 32; y < h - 18; y += 18) {
          ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(w / 2 - 14, y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(w / 2 + 14, y); ctx.lineTo(w - 16, y); ctx.stroke();
        }
        ctx.fillStyle = '#1B3B6F';
        ctx.font = '700 14px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('禾硙素笺笔记', 18, 38);
        ctx.fillStyle = '#334155';
        ctx.font = '600 12px "Microsoft YaHei UI", sans-serif';
        const noteTitle = (d.latestNoteTitle || '数据结构与算法精要').slice(0, 11);
        ctx.fillText(noteTitle, 18, 68);
        ctx.fillStyle = '#64748B';
        ctx.font = '10px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('## 核心思路 / 复杂度', 18, 94);
        ctx.fillText('- O(n log n) 归并分治', 18, 114);
        ctx.fillText('- 双指针边界收敛', 18, 134);
        ctx.fillText('点击落座 3D 书房 →', 18, 174);

        ctx.fillStyle = '#1B3B6F';
        ctx.font = '700 13px "Microsoft YaHei UI", sans-serif';
        ctx.fillText('浮光屿 / 2F 书案', w / 2 + 18, 38);
        ctx.strokeStyle = '#46607C';
        for (let i = 0; i < 3; i++) {
          const y = 84 + i * 22;
          ctx.beginPath();
          ctx.moveTo(w / 2 + 22, y);
          ctx.lineTo(w / 2 + 86, y - 16);
          ctx.lineTo(w / 2 + 126, y - 8);
          ctx.lineTo(w / 2 + 62, y + 8);
          ctx.closePath();
          ctx.stroke();
        }
        ctx.fillStyle = '#687583';
        ctx.font = '10px monospace';
        ctx.fillText('Markdown + KaTeX', w / 2 + 18, 174);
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

          // Subtle horizontal brushed-metal / board-formed grain streaks
          for (let s = 0; s < 14; s++) {
            const sy = y + 4 + ((s * 29 + r * 11) % Math.max(8, ph - 8));
            ctx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.045)';
            ctx.fillRect(x + 3, sy, pw - 6, 1.5);
          }

          // Roughness tile variation
          const rv = 95 + ((r * 17 + c * 23) % 55);
          rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rctx.fillRect(x + 2, y + 2, pw - 4, ph - 4);

          // Crisp architectural expansion joint seam
          ctx.strokeStyle = seamHex; ctx.lineWidth = 3.2;
          ctx.strokeRect(x + 1, y + 1, pw - 2, ph - 2);
          bctx.strokeStyle = '#181818'; bctx.lineWidth = 4;
          bctx.strokeRect(x + 1, y + 1, pw - 2, ph - 2);

          // Corner micro fastener dots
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
      // Radial anti-skid ring texture
      const cx = S / 2, cy = S / 2;
      ctx.strokeStyle = 'rgba(148,163,184,0.16)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 460, 0, Math.PI * 2); ctx.stroke();
      // Dashed safety ring
      ctx.strokeStyle = '#eab308'; ctx.lineWidth = 14;
      ctx.setLineDash([42, 26]);
      ctx.beginPath(); ctx.arc(cx, cy, 392, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      // Cyan inner landing circle
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(cx, cy, 290, 0, Math.PI * 2); ctx.stroke();
      // Bold H / VTOL marking
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(cx - 110, cy - 135, 36, 270);
      ctx.fillRect(cx + 74, cy - 135, 36, 270);
      ctx.fillRect(cx - 110, cy - 18, 220, 36);
      // Tactical stencil label
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '700 44px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('VTOL-01 · DRONE', cx, cy + 235);
      // Cardinal ticks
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
