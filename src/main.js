/**
 * Standalone Game #2 Entry — 《万物皆可砸 · PhotoSmash》
 * Dual Mode: Free-Smash Sandbox (zero-fail, exact finger strike, live 9-weapon swap!) + Beat-Smash Rhythm Mode
 */

import { BeatAudioEngine } from './core/BeatAudioEngine.js';
import { UnifiedInputAdapter } from './core/GestureEngine.js';
import { SmashStageRenderer } from './core/SmashStageRenderer.js';
import { GameEngine } from './core/GameEngine.js';
import {
  PhotoDestructionSession,
  createRealisticPresetCanvas,
  createCroppedPhotoCanvas,
} from './core/PhotoDestructionRenderer.js';
import { TEST2_WEAPONS, TEST2_PRESETS, TEST2_STRIKE_MODES, buildTest2CustomLevel } from './levels/smashCatalog.js';

const SAVE_KEY = 'photo_smash_standalone_v1';
const SMASH_SKIN = {
  skinId: 'photo_smash',
  brand: {
    gameName: '万物皆可砸',
    subtitle: '传图选武器 · 压力全砸碎！',
    currencyName: '解压币',
  },
  shell: {
    visualStyle: 'DARK_INDUSTRIAL',
    palette: {
      bgTop: '#1c2230', bgBottom: '#0d1017', stageBg: '#11151e',
      primary: '#dc2626', secondary: '#f59e0b', accent: '#10b981',
      neonBg: '#090b10', neonStroke: '#f59e0b', neonAccent: '#ef4444',
      danger: '#ef4444', ink: '#f3f4f6',
    },
  },
  audioBank: { musicStyle: 'CYBER_OFFICE' },
  actors: {
    SLOT_TEST2_PHOTO_LAB: {
      variant: 'REALISTIC_PHOTO',
      label: '写实解压靶',
      popWords: ['暴击!', '裂开了!', '爆碎!', '极度解压!'],
      failCaption: '节奏慢了半拍，再来一记狠的！',
    },
  },
};

function defaultSave() {
  return {
    coins: 200,
    totalHits: 0,
    unlockedWeapons: ['PAN', 'SLIPPER'],
    activeWeapon: 'PAN',
  };
}

let store = defaultSave();
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) store = { ...defaultSave(), ...JSON.parse(raw) };
} catch (_) {}

function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(store)); } catch (_) {}
}

// State
const state = {
  mode: 'HOME', // 'HOME' | 'FREE' | 'RUSH30' | 'BEAT'
  presetId: 'ALARM',
  cropShape: 'CIRCLE',
  uploadedImg: null,
  rotationDeg: 0,
  rotatedKey: '',
  rotatedCanvas: null,
  presetCache: {},
  crop: { cx: 0.5, cy: 0.48, radius: 0.38 },
  draggingCrop: false,

  // Active Free-Smash session
  freeSession: null,
  freeRaf: null,
  freeLastTs: 0,
  freeTime: 0,
  rushRemaining: null,
  isPointerDownFree: false,
  lastSwipeHitAt: 0,

  // Last finished result / poster
  lastSession: null,
  lastResult: null,
  lastPosterUrl: '',
  doubledUsed: false,
};

// Audio & Beat Engine
const audio = new BeatAudioEngine();
const beatCanvas = document.getElementById('beatCanvas');
const beatRenderer = new SmashStageRenderer(beatCanvas);
const beatEngine = new GameEngine({
  audio,
  renderer: beatRenderer,
  callbacks: {
    onFail: (failData) => {
      state.lastSession = failData.photoSession || null;
      showResultModal({
        emoji: '🔥',
        title: '节奏差一点点！',
        sub: `已打到 ${failData.damagePct || 0}% 破损，已结算本局解压币！`,
        hits: (failData.photoSession && failData.photoSession.lastHitCount) || 0,
        dmgPct: failData.damagePct || 0,
        coins: Math.max(30, Math.round((failData.damagePct || 20) * 1.2)),
        maxCombo: failData.combo || 0,
      });
    },
    onClear: (res) => {
      state.lastSession = res.photoSession || null;
      showResultModal({
        emoji: '💥',
        title: '节拍爆破通关！',
        sub: `完美连击 ${res.maxCombo} 拍 · 破损 ${res.damagePct || 100}%！`,
        hits: res.hitCount || 0,
        dmgPct: res.damagePct || 100,
        coins: res.rewardCoins || 160,
        maxCombo: res.maxCombo || 0,
      });
    },
  },
});
new UnifiedInputAdapter(beatCanvas, (action) => {
  if (state.mode === 'BEAT') beatEngine.handleInput(action);
}, false);

// DOM Refs
const backHomeBtn = document.getElementById('backHomeBtn');
const muteBtn = document.getElementById('muteBtn');
const coinText = document.getElementById('coinText');
const bestHitsText = document.getElementById('bestHitsText');
const openArmoryBtn = document.getElementById('openArmoryBtn');
const smashHome = document.getElementById('smashHome');
const freePlayScreen = document.getElementById('freePlayScreen');
const beatPlayScreen = document.getElementById('beatPlayScreen');
const freeCanvas = document.getElementById('freeCanvas');
const freeCtx = freeCanvas.getContext('2d');
const liveWeaponDock = document.getElementById('liveWeaponDock');

const photoFileInput = document.getElementById('photoFileInput');
const resetPhotoBtn = document.getElementById('resetPhotoBtn');
const presetGrid = document.getElementById('presetGrid');
const cropCanvas = document.getElementById('cropCanvas');
const cropSizeSlider = document.getElementById('cropSizeSlider');
const shapeToggleBtn = document.getElementById('shapeToggleBtn');
const homeWeaponStrip = document.getElementById('homeWeaponStrip');
const beatModeSelect = document.getElementById('beatModeSelect');

const armoryModal = document.getElementById('armoryModal');
const armoryBalanceText = document.getElementById('armoryBalanceText');
const armoryList = document.getElementById('armoryList');
const resultModal = document.getElementById('resultModal');
const posterModal = document.getElementById('posterModal');
const posterImg = document.getElementById('posterImg');
const adModal = document.getElementById('adModal');

// ==================== PHOTO SOURCE, ROTATE & CROPPER ====================

function getActivePresetMeta() {
  return TEST2_PRESETS.find((p) => p.id === state.presetId) || TEST2_PRESETS[0];
}

function getBaseImage() {
  if (state.uploadedImg) return state.uploadedImg;
  if (!state.presetCache[state.presetId]) {
    state.presetCache[state.presetId] = createRealisticPresetCanvas(state.presetId, 320);
  }
  return state.presetCache[state.presetId];
}

function getRotatedImage() {
  const base = getBaseImage();
  if (!base) return null;
  const deg = ((state.rotationDeg % 360) + 360) % 360;
  if (deg === 0) return base;

  const key = `${state.uploadedImg ? 'UP' : state.presetId}_${base.naturalWidth || base.width}_${deg}`;
  if (state.rotatedKey === key && state.rotatedCanvas) return state.rotatedCanvas;

  const sw = base.naturalWidth || base.width || 320;
  const sh = base.naturalHeight || base.height || 320;
  const swap = deg === 90 || deg === 270;
  const scale = Math.min(1, 960 / Math.max(sw, sh));
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));

  const c = document.createElement('canvas');
  c.width = swap ? dh : dw;
  c.height = swap ? dw : dh;
  const rctx = c.getContext('2d');
  rctx.translate(c.width / 2, c.height / 2);
  rctx.rotate((deg * Math.PI) / 180);
  rctx.drawImage(base, -dw / 2, -dh / 2, dw, dh);

  state.rotatedKey = key;
  state.rotatedCanvas = c;
  return c;
}

function getDisplayRect(img, cw, ch) {
  const sw = img.naturalWidth || img.width || 320;
  const sh = img.naturalHeight || img.height || 320;
  const sc = Math.min(cw / sw, ch / sh);
  const dw = sw * sc;
  const dh = sh * sc;
  return { dx: (cw - dw) / 2, dy: (ch - dh) / 2, dw, dh };
}

function renderCropper() {
  const ctx = cropCanvas.getContext('2d');
  const cw = cropCanvas.width;
  const ch = cropCanvas.height;
  const img = getRotatedImage();
  ctx.fillStyle = '#090b10';
  ctx.fillRect(0, 0, cw, ch);
  if (!img) return;

  const r = getDisplayRect(img, cw, ch);
  ctx.drawImage(img, r.dx, r.dy, r.dw, r.dh);

  const baseSide = Math.min(r.dw, r.dh);
  const rad = Math.max(20, baseSide * state.crop.radius);
  const cx = Math.max(r.dx + rad, Math.min(r.dx + r.dw - rad, r.dx + state.crop.cx * r.dw));
  const cy = Math.max(r.dy + rad, Math.min(r.dy + r.dh - rad, r.dy + state.crop.cy * r.dh));
  state.crop.cx = (cx - r.dx) / r.dw;
  state.crop.cy = (cy - r.dy) / r.dh;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.58)';
  ctx.beginPath();
  ctx.rect(0, 0, cw, ch);
  if (state.cropShape === 'CIRCLE') ctx.arc(cx, cy, rad, 0, Math.PI * 2, true);
  else ctx.rect(cx + rad, cy - rad, -rad * 2, rad * 2);
  ctx.fill('evenodd');

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.5;
  if (state.cropShape === 'CIRCLE') { ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke(); }
  else ctx.strokeRect(cx - rad, cy - rad, rad * 2, rad * 2);
  ctx.restore();
}

function rotatePhoto(delta) {
  const ox = state.crop.cx, oy = state.crop.cy;
  state.rotationDeg = ((state.rotationDeg + delta) % 360 + 360) % 360;
  state.rotatedKey = '';
  if (delta === 90) { state.crop.cx = 1 - oy; state.crop.cy = ox; }
  else { state.crop.cx = oy; state.crop.cy = 1 - ox; }
  renderCropper();
}

// ==================== UI RENDERING ====================

function updateStatsUI() {
  coinText.textContent = `🪙 ${store.coins}`;
  bestHitsText.textContent = `💥 累计砸击 ${store.totalHits}`;
  openArmoryBtn.textContent = `🧰 武器库 (${store.unlockedWeapons.length}/${TEST2_WEAPONS.length})`;
  armoryBalanceText.textContent = `当前拥有：🪙 ${store.coins} 解压币（点选武器即可试听写实音效！）`;
}

function renderPresetGrid() {
  presetGrid.innerHTML = '';
  TEST2_PRESETS.forEach((p) => {
    const btn = document.createElement('button');
    btn.className = `preset-btn ${!state.uploadedImg && state.presetId === p.id ? 'active' : ''}`;
    btn.innerHTML = `<span>${p.icon}</span>${p.name}`;
    btn.addEventListener('click', () => {
      audio.ensureContext();
      audio.playUiTap();
      state.uploadedImg = null;
      state.presetId = p.id;
      state.cropShape = p.defaultShape;
      state.rotationDeg = 0;
      state.rotatedKey = '';
      state.crop = { cx: 0.5, cy: 0.48, radius: 0.38 };
      syncHomeUI();
    });
    presetGrid.appendChild(btn);
  });
}

function renderHomeWeaponStrip() {
  homeWeaponStrip.innerHTML = '';
  TEST2_WEAPONS.forEach((w) => {
    const owned = store.unlockedWeapons.includes(w.id);
    const active = store.activeWeapon === w.id;
    const btn = document.createElement('button');
    btn.className = `w-chip ${active ? 'active' : ''} ${owned ? '' : 'locked'}`;
    btn.innerHTML = `<span class="wi">${w.icon}</span><strong>${w.name}</strong><small>${owned ? (active ? '✓ 使用中' : '点选装备') : `🔒 🎬解锁`}</small>`;
    btn.addEventListener('click', () => {
      audio.ensureContext();
      if (owned) {
        store.activeWeapon = w.id;
        persist();
        audio.playWeaponHit(w.id, 0.45, 2);
        syncHomeUI();
      } else {
        openArmoryModal();
      }
    });
    homeWeaponStrip.appendChild(btn);
  });
}

function renderLiveWeaponDock() {
  liveWeaponDock.innerHTML = '';
  TEST2_WEAPONS.forEach((w) => {
    const owned = store.unlockedWeapons.includes(w.id);
    const active = store.activeWeapon === w.id;
    const btn = document.createElement('button');
    btn.className = `dock-w-btn ${active ? 'active' : ''} ${owned ? '' : 'locked'}`;
    btn.innerHTML = `<span>${w.icon}</span><small>${owned ? w.name.slice(0, 4) : '🔒解锁'}</small>`;
    btn.addEventListener('click', () => {
      audio.ensureContext();
      if (owned) {
        store.activeWeapon = w.id;
        persist();
        if (state.freeSession) state.freeSession.setWeapon(w.id);
        audio.playWeaponHit(w.id, 0.45, 2);
        renderLiveWeaponDock();
      } else {
        simulateAd(`看激励视频永久解锁：${w.icon} ${w.name}`, () => {
          if (!store.unlockedWeapons.includes(w.id)) store.unlockedWeapons.push(w.id);
          store.activeWeapon = w.id;
          persist();
          if (state.freeSession) state.freeSession.setWeapon(w.id);
          audio.playWeaponHit(w.id, 0.55, 4);
          updateStatsUI();
          renderLiveWeaponDock();
        });
      }
    });
    liveWeaponDock.appendChild(btn);
  });
}

function renderArmoryModal() {
  updateStatsUI();
  armoryList.innerHTML = '';
  TEST2_WEAPONS.forEach((w) => {
    const owned = store.unlockedWeapons.includes(w.id);
    const active = store.activeWeapon === w.id;
    const row = document.createElement('div');
    row.className = `armory-row ${active ? 'equipped' : ''}`;
    row.innerHTML = `
      <div class="armory-info">
        <strong>${w.icon} ${w.name}</strong>
        <small>${w.desc}</small>
      </div>
      <div class="armory-acts"></div>
    `;
    const acts = row.querySelector('.armory-acts');
    if (active) {
      const b = document.createElement('button');
      b.className = 'a-btn active';
      b.textContent = '使用中';
      b.addEventListener('click', () => { audio.ensureContext(); audio.playWeaponHit(w.id, 0.5, 3); });
      acts.appendChild(b);
    } else if (owned) {
      const b = document.createElement('button');
      b.className = 'a-btn equip';
      b.textContent = '装备';
      b.addEventListener('click', () => {
        audio.ensureContext();
        store.activeWeapon = w.id;
        persist();
        if (state.freeSession) state.freeSession.setWeapon(w.id);
        audio.playWeaponHit(w.id, 0.5, 3);
        syncHomeUI();
        renderLiveWeaponDock();
        renderArmoryModal();
      });
      acts.appendChild(b);
    } else {
      const buyBtn = document.createElement('button');
      buyBtn.className = 'a-btn buy';
      buyBtn.textContent = `🪙${w.price}`;
      buyBtn.addEventListener('click', () => {
        if (store.coins < w.price) {
          alert(`解压币还差 ${w.price - store.coins}，可以玩 30 秒极速砸赚币或点击右侧【🎬 免费解锁】！`);
          return;
        }
        store.coins -= w.price;
        store.unlockedWeapons.push(w.id);
        store.activeWeapon = w.id;
        persist();
        if (state.freeSession) state.freeSession.setWeapon(w.id);
        audio.ensureContext();
        audio.playWeaponHit(w.id, 0.6, 4);
        syncHomeUI();
        renderLiveWeaponDock();
        renderArmoryModal();
      });

      const adBtn = document.createElement('button');
      adBtn.className = 'a-btn ad';
      adBtn.textContent = '🎬免费';
      adBtn.addEventListener('click', () => {
        simulateAd(`看激励视频永久解锁：${w.icon} ${w.name}`, () => {
          if (!store.unlockedWeapons.includes(w.id)) store.unlockedWeapons.push(w.id);
          store.activeWeapon = w.id;
          persist();
          if (state.freeSession) state.freeSession.setWeapon(w.id);
          audio.ensureContext();
          audio.playWeaponHit(w.id, 0.6, 4);
          syncHomeUI();
          renderLiveWeaponDock();
          renderArmoryModal();
        });
      });

      acts.appendChild(buyBtn);
      acts.appendChild(adBtn);
    }
    armoryList.appendChild(row);
  });
}

function openArmoryModal() {
  renderArmoryModal();
  armoryModal.classList.remove('hidden');
}

function syncHomeUI() {
  updateStatsUI();
  resetPhotoBtn.classList.toggle('hidden', !state.uploadedImg);
  shapeToggleBtn.textContent = state.cropShape === 'CIRCLE' ? '⭕ 圆形' : '⬜ 方形';
  cropSizeSlider.value = String(Math.round(state.crop.radius * 100));
  renderPresetGrid();
  renderHomeWeaponStrip();
  renderCropper();
}

// ==================== FREE-SMASH & 30S RUSH SANDBOX ENGINE ====================

function resizeFreeCanvas() {
  const rect = freeCanvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  freeCanvas.width = Math.round((rect.width || 390) * dpr);
  freeCanvas.height = Math.round((rect.height || 720) * dpr);
  freeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function createCurrentCroppedPhoto() {
  const img = getRotatedImage();
  return createCroppedPhotoCanvas(img, state.crop, 320);
}

function startFreeSmash(rush30 = false) {
  stopAllPlay();
  state.mode = rush30 ? 'RUSH30' : 'FREE';
  state.rushRemaining = rush30 ? 30.0 : null;
  state.freeTime = 0;

  const presetMeta = getActivePresetMeta();
  const matType = state.uploadedImg ? 'PERSON' : presetMeta.material;
  state.freeSession = new PhotoDestructionSession({
    sourceCanvas: createCurrentCroppedPhoto(),
    subjectType: matType,
    targetLabel: state.uploadedImg ? '📸 自定义写真破损度' : `${presetMeta.icon} ${presetMeta.name}破损度`,
    cropShape: state.cropShape,
    weaponId: store.activeWeapon,
    strikeMode: 'FREE',
  });
  state.lastSession = state.freeSession;

  hideAllModals();
  smashHome.classList.add('hidden');
  beatPlayScreen.classList.add('hidden');
  freePlayScreen.classList.remove('hidden');
  backHomeBtn.classList.remove('hidden');
  resizeFreeCanvas();
  renderLiveWeaponDock();

  state.freeLastTs = performance.now();
  const loop = (ts) => {
    if (state.mode !== 'FREE' && state.mode !== 'RUSH30') return;
    const dt = Math.min(0.05, Math.max(0.004, (ts - state.freeLastTs) / 1000));
    state.freeLastTs = ts;
    state.freeTime += dt;

    if (state.mode === 'RUSH30' && state.rushRemaining !== null) {
      state.rushRemaining -= dt;
      if (state.rushRemaining <= 0) {
        state.rushRemaining = 0;
        const hits = state.freeSession.freeHitCount;
        const dmgPct = Math.min(100, Math.round((hits / 24) * 100));
        const earned = Math.max(40, Math.min(360, hits * 5));
        state.lastSession = state.freeSession;
        state.mode = 'HOME_OVERLAY';
        audio.playStageClear(3);
        showResultModal({
          emoji: '⏱️',
          title: '30 秒极限发泄达成！',
          sub: `狂砸 ${hits} 下 · 碎裂 ${state.freeSession.shardsDetached} 块真实碎片！`,
          hits,
          dmgPct,
          coins: earned,
          maxCombo: hits,
        });
        return;
      }
    }

    const rect = freeCanvas.getBoundingClientRect();
    const w = rect.width || 390;
    const h = rect.height || 720;
    state.freeSession.renderFreeSmash(freeCtx, w, h, {
      dt,
      timeSec: state.freeTime,
      targetMaxHits: 24,
      timerSec: state.rushRemaining,
    });
    state.freeRaf = requestAnimationFrame(loop);
  };
  state.freeRaf = requestAnimationFrame(loop);
}

function hitFreeCanvasAt(clientX, clientY) {
  if (!state.freeSession || (state.mode !== 'FREE' && state.mode !== 'RUSH30')) return;
  const rect = freeCanvas.getBoundingClientRect();
  const nx = (clientX - rect.left) / rect.width;
  const ny = (clientY - rect.top) / rect.height;
  // Ignore taps on bottom weapon dock area
  if (ny > 0.80) return;

  audio.ensureContext();
  const res = state.freeSession.triggerDirectStrike({
    weaponId: store.activeWeapon,
    impactNx: nx,
    impactNy: ny,
    stageW: rect.width,
    stageH: rect.height,
    targetMaxHits: 24,
  });
  audio.playWeaponHit(store.activeWeapon, res.damagePct / 100, res.hitCount);
  if (navigator.vibrate) {
    try { navigator.vibrate(store.activeWeapon === 'BOMB' || store.activeWeapon === 'HAMMER' ? 42 : 18); } catch (_) {}
  }
  store.totalHits++;
  if (store.totalHits % 5 === 0) {
    store.coins += 5;
    persist();
    updateStatsUI();
  }
}

// ==================== BEAT-SMASH RHYTHM LAUNCH ====================

function startBeatSmash() {
  stopAllPlay();
  state.mode = 'BEAT';
  const presetMeta = getActivePresetMeta();
  const matType = state.uploadedImg ? 'PERSON' : presetMeta.material;
  const strikeMode = beatModeSelect.value || 'ALL_COMBO';
  const level = buildTest2CustomLevel({
    strikeMode,
    weaponId: store.activeWeapon,
    bpm: 120,
    subjectType: matType,
  });

  hideAllModals();
  smashHome.classList.add('hidden');
  freePlayScreen.classList.add('hidden');
  beatPlayScreen.classList.remove('hidden');
  backHomeBtn.classList.remove('hidden');
  beatRenderer.resize();

  beatEngine.startLevel({
    skin: SMASH_SKIN,
    level,
    assistMode: false,
    photoConfig: {
      sourceCanvas: createCurrentCroppedPhoto(),
      subjectType: matType,
      targetLabel: state.uploadedImg ? '📸 自定义写真破损度' : `${presetMeta.icon} ${presetMeta.name}破损度`,
      cropShape: state.cropShape,
      weaponId: store.activeWeapon,
      strikeMode,
    },
  });
}

// ==================== MODALS, POSTER & AD SIM ====================

function stopAllPlay() {
  beatEngine.stop();
  if (state.freeRaf) {
    cancelAnimationFrame(state.freeRaf);
    state.freeRaf = null;
  }
}

function hideAllModals() {
  armoryModal.classList.add('hidden');
  resultModal.classList.add('hidden');
  posterModal.classList.add('hidden');
  adModal.classList.add('hidden');
}

function goHome() {
  stopAllPlay();
  state.mode = 'HOME';
  hideAllModals();
  freePlayScreen.classList.add('hidden');
  beatPlayScreen.classList.add('hidden');
  backHomeBtn.classList.add('hidden');
  smashHome.classList.remove('hidden');
  syncHomeUI();
}

function showResultModal(data) {
  state.lastResult = data;
  state.doubledUsed = false;
  store.coins += data.coins;
  persist();
  updateStatsUI();

  document.getElementById('resEmoji').textContent = data.emoji;
  document.getElementById('resTitle').textContent = data.title;
  document.getElementById('resSub').textContent = data.sub;
  document.getElementById('resHits').textContent = String(data.hits);
  document.getElementById('resDmg').textContent = `${data.dmgPct}%`;
  document.getElementById('resCoins').textContent = `+${data.coins}`;
  const dblBtn = document.getElementById('resDoubleBtn');
  dblBtn.disabled = false;
  dblBtn.textContent = `🎬 看激励视频解压币翻倍 (+${data.coins})`;
  resultModal.classList.remove('hidden');
}

function openPosterModal(sessionOverride = null) {
  const session = sessionOverride || state.lastSession || state.freeSession;
  if (!session) return;
  const wMeta = TEST2_WEAPONS.find((w) => w.id === (session.weaponId || store.activeWeapon)) || TEST2_WEAPONS[0];
  const hits = Math.max(session.freeHitCount || 0, session.lastHitCount || 0);
  const dmgPct = state.lastResult ? state.lastResult.dmgPct : Math.min(100, Math.round((hits / 24) * 100));
  const canvas = session.generateDestructionPosterCanvas({
    skin: SMASH_SKIN,
    weaponMeta: wMeta,
    stats: { damagePct: dmgPct, maxCombo: hits },
  });
  if (!canvas) return;
  state.lastPosterUrl = canvas.toDataURL('image/png');
  posterImg.src = state.lastPosterUrl;
  posterModal.classList.remove('hidden');
}

function simulateAd(title, onReward) {
  document.getElementById('adTitle').textContent = title;
  const fill = document.getElementById('adFill');
  const count = document.getElementById('adCount');
  fill.style.width = '0%';
  count.textContent = '还有 2 秒获得奖励...';
  adModal.classList.remove('hidden');
  let elapsed = 0;
  const t = setInterval(() => {
    elapsed += 100;
    fill.style.width = `${Math.min(100, (elapsed / 2000) * 100)}%`;
    const rem = Math.max(0, Math.ceil((2000 - elapsed) / 1000));
    count.textContent = rem > 0 ? `还有 ${rem} 秒获得奖励...` : '✅ 奖励已发放！';
    if (elapsed >= 2000) {
      clearInterval(t);
      setTimeout(() => {
        adModal.classList.add('hidden');
        onReward();
      }, 180);
    }
  }, 100);
}

// ==================== EVENT WIRING ====================

// Populate Beat Strike Modes select
TEST2_STRIKE_MODES.forEach((m) => {
  const opt = document.createElement('option');
  opt.value = m.id;
  opt.textContent = `${m.icon} ${m.name}`;
  beatModeSelect.appendChild(opt);
});

backHomeBtn.addEventListener('click', () => { audio.playUiTap(); goHome(); });
muteBtn.addEventListener('click', () => {
  const next = !audio.muted;
  audio.setMuted(next);
  muteBtn.textContent = next ? '🔇' : '🔊';
});
document.getElementById('shareTopBtn').addEventListener('click', () => {
  alert('📤 模拟调起微信分享：\n《万物皆可砸 · 写实写真解压工坊》\n传一张图选把平底锅/液氮枪/小炸弹，把压力全砸碎！');
});

openArmoryBtn.addEventListener('click', () => { audio.ensureContext(); audio.playUiTap(); openArmoryModal(); });
document.getElementById('openArmoryLink').addEventListener('click', () => { audio.ensureContext(); audio.playUiTap(); openArmoryModal(); });
document.getElementById('freeArmoryBtn').addEventListener('click', () => { audio.ensureContext(); audio.playUiTap(); openArmoryModal(); });
document.getElementById('closeArmoryBtn').addEventListener('click', () => { audio.playUiTap(); armoryModal.classList.add('hidden'); });

photoFileInput.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      state.uploadedImg = img;
      state.rotationDeg = 0;
      state.rotatedKey = '';
      state.crop = { cx: 0.5, cy: 0.44, radius: 0.36 };
      syncHomeUI();
    };
    img.src = String(reader.result);
  };
  reader.readAsDataURL(file);
  e.target.value = '';
});

resetPhotoBtn.addEventListener('click', () => {
  audio.playUiTap();
  state.uploadedImg = null;
  state.rotationDeg = 0;
  state.rotatedKey = '';
  syncHomeUI();
});

document.getElementById('rotLeftBtn').addEventListener('click', () => { audio.playUiTap(); rotatePhoto(-90); });
document.getElementById('rotRightBtn').addEventListener('click', () => { audio.playUiTap(); rotatePhoto(90); });
shapeToggleBtn.addEventListener('click', () => {
  audio.playUiTap();
  state.cropShape = state.cropShape === 'CIRCLE' ? 'SQUARE' : 'CIRCLE';
  syncHomeUI();
});
cropSizeSlider.addEventListener('input', () => {
  state.crop.radius = Number(cropSizeSlider.value) / 100;
  renderCropper();
});

function dragCropAt(clientX, clientY) {
  const rect = cropCanvas.getBoundingClientRect();
  const px = ((clientX - rect.left) / rect.width) * cropCanvas.width;
  const py = ((clientY - rect.top) / rect.height) * cropCanvas.height;
  const img = getRotatedImage();
  if (!img) return;
  const r = getDisplayRect(img, cropCanvas.width, cropCanvas.height);
  state.crop.cx = Math.max(0, Math.min(1, (px - r.dx) / r.dw));
  state.crop.cy = Math.max(0, Math.min(1, (py - r.dy) / r.dh));
  renderCropper();
}

cropCanvas.addEventListener('pointerdown', (e) => {
  state.draggingCrop = true;
  if (cropCanvas.setPointerCapture) cropCanvas.setPointerCapture(e.pointerId);
  dragCropAt(e.clientX, e.clientY);
});
cropCanvas.addEventListener('pointermove', (e) => { if (state.draggingCrop) dragCropAt(e.clientX, e.clientY); });
cropCanvas.addEventListener('pointerup', () => { state.draggingCrop = false; });
cropCanvas.addEventListener('pointercancel', () => { state.draggingCrop = false; });

document.getElementById('startFreeBtn').addEventListener('click', () => { audio.ensureContext(); audio.playUiTap(); startFreeSmash(false); });
document.getElementById('startRush30Btn').addEventListener('click', () => { audio.ensureContext(); audio.playUiTap(); startFreeSmash(true); });
document.getElementById('startBeatBtn').addEventListener('click', () => { audio.ensureContext(); audio.playUiTap(); startBeatSmash(); });

// Direct touch/click/drag striking on Free-Smash Canvas!
freeCanvas.addEventListener('pointerdown', (e) => {
  state.isPointerDownFree = true;
  hitFreeCanvasAt(e.clientX, e.clientY);
  state.lastSwipeHitAt = performance.now();
});
freeCanvas.addEventListener('pointermove', (e) => {
  if (!state.isPointerDownFree) return;
  const now = performance.now();
  if (now - state.lastSwipeHitAt > 145) {
    state.lastSwipeHitAt = now;
    hitFreeCanvasAt(e.clientX, e.clientY);
  }
});
window.addEventListener('pointerup', () => { state.isPointerDownFree = false; });
window.addEventListener('resize', () => {
  if (state.mode === 'FREE' || state.mode === 'RUSH30') resizeFreeCanvas();
  if (state.mode === 'BEAT') beatRenderer.resize();
});

document.getElementById('freeRestoreBtn').addEventListener('click', () => {
  audio.playUiTap();
  if (state.freeSession) state.freeSession.resetDamage();
});
document.getElementById('freePosterBtn').addEventListener('click', () => {
  audio.playUiTap();
  state.lastResult = null;
  openPosterModal(state.freeSession);
});

document.getElementById('resPosterBtn').addEventListener('click', () => { audio.playUiTap(); openPosterModal(); });
document.getElementById('resDoubleBtn').addEventListener('click', () => {
  if (state.doubledUsed || !state.lastResult) return;
  simulateAd('观看激励视频 · 本局解压币翻倍', () => {
    state.doubledUsed = true;
    store.coins += state.lastResult.coins;
    persist();
    updateStatsUI();
    const b = document.getElementById('resDoubleBtn');
    b.disabled = true;
    b.textContent = '✅ 已领取双倍解压币！';
  });
});
document.getElementById('resAgainBtn').addEventListener('click', () => {
  audio.playUiTap();
  if (state.mode === 'BEAT') startBeatSmash();
  else startFreeSmash(state.rushRemaining !== null);
});
document.getElementById('resHomeBtn').addEventListener('click', () => { audio.playUiTap(); goHome(); });

document.getElementById('closePosterBtn').addEventListener('click', () => { audio.playUiTap(); posterModal.classList.add('hidden'); });
document.getElementById('downloadPosterBtn').addEventListener('click', () => {
  if (!state.lastPosterUrl) return;
  audio.playUiTap();
  const a = document.createElement('a');
  a.href = state.lastPosterUrl;
  a.download = `万物皆可砸战报_${store.activeWeapon}_${Date.now()}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
});
document.getElementById('sharePosterBtn').addEventListener('click', () => {
  audio.playUiTap();
  alert('📤 模拟微信带图转发战报海报！（独立微信小游戏包 dist/wx/photo_smash 已自动调用 wx.canvasToTempFilePath + wx.shareAppMessage 真机带图分享！）');
});

// Boot standalone PhotoSmash!
syncHomeUI();
