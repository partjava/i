'use strict';
const calendar = {
  season: 2,
  hour: 2,
  names: ['春', '夏', '秋', '冬'],
  times: ['清晨', '白昼', '黄昏', '夜晚'],
  greens: [],
  fogRange: 324
};

function getLocalClockSpec(date = new Date()) {
  const h = date.getHours();
  const m = date.getMinutes();
  const month = date.getMonth(); // 0..11
  const timeText = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

  let hourIndex = 2;
  let periodLabel = '黄昏';
  if (h >= 0 && h < 5) { hourIndex = 3; periodLabel = '深夜'; }
  else if (h >= 5 && h < 7) { hourIndex = 0; periodLabel = '拂晓'; }
  else if (h >= 7 && h < 9) { hourIndex = 0; periodLabel = '清晨'; }
  else if (h >= 9 && h < 12) { hourIndex = 1; periodLabel = '上午'; }
  else if (h >= 12 && h < 15) { hourIndex = 1; periodLabel = '午后'; }
  else if (h >= 15 && h < 17) { hourIndex = 1; periodLabel = '下午'; }
  else if (h >= 17 && h < 19) { hourIndex = 2; periodLabel = '黄昏'; }
  else if (h >= 19 && h < 20) { hourIndex = 2; periodLabel = '暮色'; }
  else { hourIndex = 3; periodLabel = '夜晚'; }

  let seasonIndex = 2;
  if (month >= 2 && month <= 4) seasonIndex = 0;
  else if (month >= 5 && month <= 7) seasonIndex = 1;
  else if (month >= 8 && month <= 10) seasonIndex = 2;
  else seasonIndex = 3;

  return {
    hourIndex,
    seasonIndex,
    timeText,
    periodLabel,
    seasonLabel: calendar.names[seasonIndex],
  };
}

function updateSkiesPanelUI() {
  const panel = document.getElementById('skies');
  if (!panel) return;
  const spec = getLocalClockSpec();
  const clockTime = document.getElementById('sky-clock-time');
  const clockPeriod = document.getElementById('sky-clock-period');
  const syncTimeBtn = document.getElementById('btn-sync-time');
  const syncSeasonBtn = document.getElementById('btn-sync-season');
  const restoreBtn = document.getElementById('btn-restore-clock');

  if (clockTime) clockTime.textContent = spec.timeText;
  if (clockPeriod) {
    clockPeriod.textContent = STATE.isManualTimePreview
      ? `预览 · ${calendar.times[calendar.hour]}`
      : spec.periodLabel;
  }
  if (syncTimeBtn) syncTimeBtn.setAttribute('aria-pressed', String(Boolean(STATE.syncRealTime)));
  if (syncSeasonBtn) syncSeasonBtn.setAttribute('aria-pressed', String(Boolean(STATE.syncRealSeason)));
  if (restoreBtn) restoreBtn.hidden = Boolean(STATE.syncRealTime && STATE.syncRealSeason);

  for (const k of ['season', 'hour']) {
    panel.querySelectorAll('[data-' + k + ']').forEach((b, i) => {
      b.setAttribute('aria-pressed', String(calendar[k] === i));
    });
  }
  const nightBtn = panel.querySelector('[data-hour="3"]');
  if (nightBtn) {
    nightBtn.querySelector('.sky-opt-label').textContent = ['春雨夜', '烟花夜', '月夜', '极光夜'][calendar.season];
  }
  const dawnBtn = panel.querySelector('[data-hour="0"]');
  if (dawnBtn) {
    dawnBtn.querySelector('.sky-opt-label').textContent = calendar.season === 1 ? '热气球' : '清晨';
  }
}

function syncClockAndSeason(opts = {}) {
  const instant = Boolean(opts.instant);
  const forceBoth = Boolean(opts.forceBoth);
  const spec = getLocalClockSpec();
  const prevHour = calendar.hour;
  const prevSeason = calendar.season;

  if (STATE.syncRealTime || forceBoth) {
    calendar.hour = spec.hourIndex;
    STATE.isManualTimePreview = false;
  }
  if (STATE.syncRealSeason || forceBoth) {
    calendar.season = spec.seasonIndex;
  }

  STATE.lightMode = [0, 0, 1, 2][calendar.hour];
  STATE.isTwilight = STATE.lightMode !== 0;
  if (typeof coast !== 'undefined' && coast && coast.effect) {
    coast.effect.value = calendar.hour === 0 ? 1 : (calendar.season === 3 && calendar.hour === 3 ? 2 : 0);
  }

  const changed = instant || prevHour !== calendar.hour || prevSeason !== calendar.season;
  if (changed && typeof applyLightingState === 'function') {
    applyLightingState({ instant });
  } else {
    updateLightingHudLabel();
  }
  updateSkiesPanelUI();
}

function setupSkies() {
  const panel = document.getElementById('skies');
  if (!panel) return;
  panel.innerHTML = '';

  const palettes = [
    '#5BA8D8,#F4C5A3',
    '#2F80C9,#CFE9FA',
    '#5C4E82,#E99A66',
    '#0C1A36,#35668F'
  ];

  // Header + real-time toggle
  const timeHead = document.createElement('div');
  timeHead.className = 'pane-head-row';
  timeHead.innerHTML = '<span class="pane-title">光影</span>';
  panel.append(timeHead);

  const syncTimeBtn = document.createElement('button');
  syncTimeBtn.type = 'button';
  syncTimeBtn.id = 'btn-sync-time';
  syncTimeBtn.className = 'toggle-row';
  syncTimeBtn.innerHTML = '<span>跟随当地时间</span><i></i>';
  syncTimeBtn.setAttribute('aria-pressed', String(STATE.syncRealTime));
  syncTimeBtn.onclick = () => {
    STATE.syncRealTime = !STATE.syncRealTime;
    if (STATE.syncRealTime) {
      STATE.isManualTimePreview = false;
      syncClockAndSeason({ instant: false });
      showToast('已跟随当地时间');
    } else {
      updateSkiesPanelUI();
      updateLightingHudLabel();
    }
  };
  panel.append(syncTimeBtn);

  const clockRow = document.createElement('div');
  clockRow.className = 'sky-clock-row';
  clockRow.innerHTML = '<span id="sky-clock-time" class="sky-clock-time">--:--</span><span id="sky-clock-period" class="sky-clock-period"></span>';
  panel.append(clockRow);

  // Time preview grid
  const timeLabel = document.createElement('p');
  timeLabel.className = 'pane-section-label';
  timeLabel.textContent = '体验其他时段';
  panel.append(timeLabel);

  const hourGroup = document.createElement('div');
  hourGroup.className = 'sky-hour-grid';
  calendar.times.forEach((name, i) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'sky-hour-btn';
    item.dataset.hour = String(i);
    item.style.setProperty('--sky', `linear-gradient(155deg,${palettes[i]})`);
    item.innerHTML = `<span class="sky-swatch" aria-hidden="true"></span><span class="sky-opt-label">${name}</span>`;
    item.onclick = () => {
      calendar.hour = i;
      STATE.syncRealTime = false;
      STATE.isManualTimePreview = true;
      STATE.lightMode = [0, 0, 1, 2][calendar.hour];
      STATE.isTwilight = STATE.lightMode !== 0;
      coast.effect.value = calendar.hour === 0 ? 1 : (calendar.season === 3 && calendar.hour === 3 ? 2 : 0);
      applyLightingState({ instant: false });
      updateSkiesPanelUI();
      if (STATE.place === 'reef') frameDestination(740);
      showToast(`正在预览${calendar.times[i]}光影`);
    };
    hourGroup.append(item);
  });
  panel.append(hourGroup);

  const divider = document.createElement('hr');
  divider.className = 'pane-divider';
  panel.append(divider);

  // Season toggle + pills (independent from clock sync)
  const syncSeasonBtn = document.createElement('button');
  syncSeasonBtn.type = 'button';
  syncSeasonBtn.id = 'btn-sync-season';
  syncSeasonBtn.className = 'toggle-row';
  syncSeasonBtn.innerHTML = '<span>跟随当前季节</span><i></i>';
  syncSeasonBtn.setAttribute('aria-pressed', String(STATE.syncRealSeason));
  syncSeasonBtn.onclick = () => {
    STATE.syncRealSeason = !STATE.syncRealSeason;
    if (STATE.syncRealSeason) {
      syncClockAndSeason({ instant: false });
      showToast('已跟随当前季节');
    } else {
      updateSkiesPanelUI();
    }
  };
  panel.append(syncSeasonBtn);

  const seasonGroup = document.createElement('div');
  seasonGroup.className = 'sky-season-row';
  calendar.names.forEach((name, i) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'sky-season-btn';
    item.dataset.season = String(i);
    item.textContent = name;
    item.onclick = () => {
      calendar.season = i;
      STATE.syncRealSeason = false;
      coast.effect.value = calendar.hour === 0 ? 1 : (calendar.season === 3 && calendar.hour === 3 ? 2 : 0);
      applyLightingState({ instant: false });
      updateSkiesPanelUI();
    };
    seasonGroup.append(item);
  });
  panel.append(seasonGroup);

  const restoreBtn = document.createElement('button');
  restoreBtn.type = 'button';
  restoreBtn.id = 'btn-restore-clock';
  restoreBtn.className = 'sky-restore-btn';
  restoreBtn.textContent = '恢复当前时间';
  restoreBtn.onclick = () => {
    STATE.syncRealTime = true;
    STATE.syncRealSeason = true;
    STATE.isManualTimePreview = false;
    syncClockAndSeason({ instant: false, forceBoth: true });
    showToast('已恢复当地时间');
  };
  panel.append(restoreBtn);

  updateSkiesPanelUI();
}

function changeSeason() {
  const { season: q, hour: h } = calendar;
  if (calendar.previous !== q) for (const mesh of calendar.greens) {
    const a = mesh.instanceColor;
    if (!a) continue;
    mesh.userData.summer ??= a.array.slice();
    const raw = mesh.userData.summer, c = new THREE.Color();
    for (let i = 0; i < a.count; i++) {
      c.fromArray(raw, i * 3);
      const level = Math.min(1.15, .48 + c.g * 1.65);
      if (mesh.userData.grass) {
        if (q !== 1) c.set(['#89b959', null, '#ce944b', '#eaf5ff'][q]).multiplyScalar(level);
      } else if (mesh.userData.rainforest) {
        const group = (i * 37) % 17;
        if (q === 0) c.lerp(new THREE.Color(group < 3 ? '#ffacba' : '#88ca53'), group < 3 ? .53 : .26);
        if (q === 2 && group < 7) c.lerp(new THREE.Color(group < 3 ? '#dc6132' : '#dfad39'), .56);
        if (q === 3) c.lerp(new THREE.Color('#538499'), .43);
      } else if (q !== 1) c.set([i % 4 ? '#ffacc7' : '#fff0ed', null, i % 3 ? '#ee812b' : '#b7381a', i % 4 ? '#e2f2ff' : '#587389'][q]).multiplyScalar(level);
      mesh.setColorAt(i, c);
    }
    a.needsUpdate = true;
  }
  calendar.previous = q;
  calendar.lawn.color.set(['#578849', '#364d37', '#98713b', '#ecf6ff'][q]);
  calendar.road.roughness = q === 0 && h === 3 ? .15 : .84;
  if (scene.fog) {
    scene.fog.color.lerp(new THREE.Color(['#e8b9ce', '#8ec9ee', '#ffc484', '#bcdcff'][q]), h === 3 ? .08 : .26);
    scene.fog.far = [420, 506, 458, 395][q];
    if (h === 0) scene.fog.far *= .91;
    if (h === 3 && q === 0) scene.fog.far = 355;
    calendar.fogRange = scene.fog.far;
  }
  climate.set(q, h);
  if (!calendar.effects) calendar.effects = createSeasonEffects();
  calendar.effects.reset(q, h);
}

function createSeasonEffects() {
  const random = randomStream(153);
  const geo = new THREE.BufferGeometry(), data = [];
  for (let i = 0; i < 16000; i++) data.push(random() * 166, random() * 54, random() * 166);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(data, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { anchor: { value: new THREE.Vector3() }, t: { value: 0 }, kind: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: `uniform vec3 anchor;uniform float t,kind; varying float fade;
    void main(){
      vec3 p=position;
      bool rain=kind==4.;
      p.y=mod(p.y-t*(rain?13.:kind==3.?1.6:1.),54.);
      p.x+=rain?p.y*.13:sin(p.y*.38+p.z)*1.4;
      p.xz=mod(p.xz-anchor.xz+83.,166.)-83.+anchor.xz;
      fade=(abs(p.x)<11. && p.z> -6.5 && p.z<5.95 && p.y<11.5)|| (distance(p.xz,vec2(-17.,93.))<12.05 && p.y<9.25)?0.:.86;
      fade*=1.-smoothstep(71.,83.,max(abs(p.x-anchor.x),abs(p.z-anchor.z)));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp((rain?480.:kind==3.?82.:147.)/max(1.,-mv.z),1.,rain?28.:9.);
    }`,
    fragmentShader: `uniform float kind;varying float fade;
    void main(){
      vec2 uv=gl_PointCoord-.5;
      if(kind==4.)uv.x=(uv.x+.13*uv.y)*13.;
      else if(kind<3.)uv.x+=.65*uv.y;
      float a=(1.-smoothstep(.21,.5,length(uv)))*fade;
      vec3 color=kind==0.?vec3(1.,.46,.62):kind==2.?vec3(1.,.31,.025):vec3(.8,.94,1.);
      gl_FragColor=vec4(color,a*(kind==4.?.32:1.));
    }`
  });
  const dust = new THREE.Points(geo, mat); dust.frustumCulled = false; scene.add(dust);
  const bursts = [];
  for (let j = 0; j < 3; j++) {
    const pts = new THREE.BufferGeometry(), v = [];
    for (let i = 0; i < 230; i++) {
      const p = new THREE.Vector3().randomDirection().multiplyScalar(.65 + .35 * random()); v.push(...p.toArray());
    }
    pts.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const star = new THREE.Points(pts, new THREE.PointsMaterial({ size: .21, color: [0xffad53, 0xff538c, 0x5feaff][j], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    star.material.color.multiplyScalar(4); scene.add(star); bursts.push(star);
  }
  const people = makeNeighbors();
  return {
    reset(q, h) {
      mat.uniforms.kind.value = q === 0 && h === 3 ? 4 : q;
      geo.setDrawRange(0, q === 3 || q === 0 && h === 3 ? 16000 : 2100);
      dust.visible = q !== 1;
      bursts.forEach(b => b.visible = q === 1 && h === 3);
    },
    tick(t) {
      mat.uniforms.t.value = t;
      mat.uniforms.anchor.value.copy(controls.target).lerp(camera.position, .28);
      people(t);
      bursts.forEach((b, i) => {
        if (!b.visible) return;
        const u = (t * .24 + i / 3) % 1;
        b.position.set([14, -63, -32][i], 22 + 2 * i - 7 * u * u, -89);
        b.scale.setScalar(.15 + 6 * (1 - Math.exp(-6 * u)));
        b.material.opacity = Math.max(0, 1 - u * 1.45);
      });
    }
  };
}
