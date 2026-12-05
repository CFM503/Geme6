/**
 * Standalone WeChat Mini Game #2 — 《万物皆可砸 · PhotoSmash》
 * 100% DOM-Free Native wx.createCanvas() Entry!
 * Zero dependency on Game 1's 80-level cartoon codebase (~100 KB ultra-light package!).
 */

import { BeatAudioEngine } from './core/BeatAudioEngine.js';
import {
  PhotoDestructionSession,
  createRealisticPresetCanvas,
  createCroppedPhotoCanvas,
} from './core/PhotoDestructionRenderer.js';
import { TEST2_WEAPONS, TEST2_PRESETS } from './levels/smashCatalog.js';
import { WeChatPlatformAdapter } from './adapters/WeChatPlatformAdapter.js';

const STANDALONE_SKIN = {
  skinId: 'photo_smash',
  brand: {
    gameName: '万物皆可砸',
    subtitle: '传图选武器 · 压力全砸碎！',
    wechatAppId: 'wx_replace_with_photo_smash_appid',
    adUnits: {
      rewardedVideoId: 'adunit-photo-smash-reward',
      interstitialId: 'adunit-photo-smash-interstitial',
      bannerId: 'adunit-photo-smash-banner',
    },
    currencyName: '解压币',
  },
};

const info = (typeof wx !== 'undefined' && wx.getWindowInfo)
  ? wx.getWindowInfo()
  : (typeof wx !== 'undefined' ? wx.getSystemInfoSync() : { windowWidth: 390, windowHeight: 844, pixelRatio: 2 });

const W = info.windowWidth || 390;
const H = info.windowHeight || 844;
const DPR = Math.min(info.pixelRatio || 2, 2);

const canvas = wx.createCanvas();
const ctx = canvas.getContext('2d');
const platform = new WeChatPlatformAdapter(STANDALONE_SKIN);
const audio = new BeatAudioEngine(platform);

const SAVE_KEY = 'wx_photo_smash_v1';
let save = platform.loadStorage(SAVE_KEY, {
  coins: 200,
  totalHits: 0,
  unlockedWeapons: ['PAN', 'SLIPPER'],
  activeWeapon: 'PAN',
});

let view = 'HOME'; // 'HOME' | 'FREE_PLAY' | 'ARMORY'
let presetIdx = 0;
let cropShape = 'CIRCLE';
let rotationDeg = 0;
let uploadedImg = null;
const presetCache = {};
let hitBoxes = [];

let freeSession = null;
let freeRaf = null;
let freeLastTs = 0;
let freeTime = 0;
let rushTimer = null;

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function addBtn(x, y, w, h, fill, stroke, text, textColor, onTap, fontSize = 13) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  rr(x, y, w, h, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = textColor;
  ctx.font = `bold ${fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2);
  ctx.restore();
  hitBoxes.push({ x, y, w, h, onTap });
}

function getRotatedSource() {
  const p = TEST2_PRESETS[presetIdx] || TEST2_PRESETS[0];
  let base = uploadedImg;
  if (!base) {
    if (!presetCache[p.id]) presetCache[p.id] = createRealisticPresetCanvas(p.id, 320);
    base = presetCache[p.id];
  }
  if (!base) return null;
  const deg = ((rotationDeg % 360) + 360) % 360;
  if (deg === 0) return base;
  const sw = base.width || 320;
  const sh = base.height || 320;
  const swap = deg === 90 || deg === 270;
  const c = wx.createCanvas();
  c.width = swap ? sh : sw;
  c.height = swap ? sw : sh;
  const rctx = c.getContext('2d');
  rctx.translate(c.width / 2, c.height / 2);
  rctx.rotate((deg * Math.PI) / 180);
  rctx.drawImage(base, -sw / 2, -sh / 2, sw, sh);
  return c;
}

function stopLoop() {
  if (freeRaf !== null) {
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(freeRaf);
    else clearTimeout(freeRaf);
    freeRaf = null;
  }
}

function startFreeSmash(rush30 = false) {
  stopLoop();
  const p = TEST2_PRESETS[presetIdx] || TEST2_PRESETS[0];
  const cropped = createCroppedPhotoCanvas(getRotatedSource(), { cx: 0.5, cy: 0.48, radius: 0.44 }, 320);
  freeSession = new PhotoDestructionSession({
    sourceCanvas: cropped,
    subjectType: uploadedImg ? 'PERSON' : p.material,
    targetLabel: uploadedImg ? '📸 自定义写真破损度' : `${p.icon} ${p.name}破损度`,
    cropShape,
    weaponId: save.activeWeapon,
    strikeMode: 'FREE',
  });
  freeTime = 0;
  rushTimer = rush30 ? 30.0 : null;
  view = 'FREE_PLAY';
  platform.showBanner(false);
  audio.ensureContext();
  freeLastTs = Date.now();

  const tick = () => {
    if (view !== 'FREE_PLAY') return;
    const now = Date.now();
    const dt = Math.min(0.05, Math.max(0.008, (now - freeLastTs) / 1000));
    freeLastTs = now;
    freeTime += dt;
    if (rushTimer !== null) {
      rushTimer = Math.max(0, rushTimer - dt);
      if (rushTimer <= 0) {
        const reward = Math.max(40, Math.min(360, freeSession.freeHitCount * 5));
        save.coins += reward;
        platform.saveStorage(SAVE_KEY, save);
        audio.playStageClear(3);
        const wMeta = TEST2_WEAPONS.find((w) => w.id === save.activeWeapon) || TEST2_WEAPONS[0];
        if (wx.showModal) {
          wx.showModal({
            title: '⏱️ 30秒极速发泄完成！',
            content: `狂砸 ${freeSession.freeHitCount} 下，获得 +${reward} 解压币！是否立刻生成对比战报发给好友？`,
            confirmText: '转发战报',
            cancelText: '继续砸',
            success: (res) => {
              if (res.confirm) {
                const poster = freeSession.generateDestructionPosterCanvas({
                  skin: STANDALONE_SKIN,
                  weaponMeta: wMeta,
                  stats: { damagePct: 100, maxCombo: freeSession.freeHitCount },
                });
                platform.shareCanvasPoster(poster, `我30秒用【${wMeta.icon}${wMeta.name}】狂砸${freeSession.freeHitCount}下，太解压了！`);
              }
              rushTimer = null;
            },
          });
        }
        rushTimer = null;
      }
    }

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    hitBoxes = [];
    freeSession.renderFreeSmash(ctx, W, H, { dt, timeSec: freeTime, targetMaxHits: 24, timerSec: rushTimer });

    // Top-left Back + Action Strip + Bottom Live 5-Weapon Quick Bar
    addBtn(12, 34, 66, 26, 'rgba(15,20,30,0.8)', '#4B5563', '◀ 返回', '#F3F4F6', () => {
      stopLoop();
      view = 'HOME';
      renderUI();
    }, 11);

    const actY = H - 108;
    const actW = (W - 36) / 3;
    addBtn(12, actY, actW, 30, '#1F2937', '#4B5563', '🔄 还原再砸', '#F3F4F6', () => {
      freeSession.resetDamage();
    }, 11);
    addBtn(18 + actW, actY, actW, 30, '#D97706', '#FDE68A', '🖼️ 转发战报', '#FFFFFF', () => {
      const wMeta = TEST2_WEAPONS.find((w) => w.id === save.activeWeapon) || TEST2_WEAPONS[0];
      const pct = Math.min(100, Math.round((freeSession.freeHitCount / 24) * 100));
      const poster = freeSession.generateDestructionPosterCanvas({
        skin: STANDALONE_SKIN,
        weaponMeta: wMeta,
        stats: { damagePct: pct, maxCombo: freeSession.freeHitCount },
      });
      platform.shareCanvasPoster(poster, `我用【${wMeta.icon}${wMeta.name}】轰出 ${pct}% 破损，太解压了！`);
    }, 11);
    addBtn(24 + actW * 2, actY, actW, 30, '#1F2937', '#F59E0B', '🧰 换武器', '#FDE68A', () => {
      stopLoop();
      view = 'ARMORY';
      renderUI();
    }, 11);

    // Quick Weapon Strip (first 5 unlocked/featured weapons at bottom)
    const dockY = H - 68;
    const dockCols = 5;
    const dw = (W - 24 - (dockCols - 1) * 4) / dockCols;
    TEST2_WEAPONS.slice(0, 5).forEach((wep, i) => {
      const owned = save.unlockedWeapons.includes(wep.id);
      const act = save.activeWeapon === wep.id;
      addBtn(12 + i * (dw + 4), dockY, dw, 46, act ? '#991B1B' : '#181E2C', act ? '#F59E0B' : '#334155', `${wep.icon}${owned ? '' : '🔒'}`, '#FFFFFF', () => {
        if (owned) {
          save.activeWeapon = wep.id;
          freeSession.setWeapon(wep.id);
          platform.saveStorage(SAVE_KEY, save);
          audio.playWeaponHit(wep.id, 0.45, 2);
        } else {
          platform.showRewardedVideoAd({
            onReward: () => {
              if (!save.unlockedWeapons.includes(wep.id)) save.unlockedWeapons.push(wep.id);
              save.activeWeapon = wep.id;
              freeSession.setWeapon(wep.id);
              platform.saveStorage(SAVE_KEY, save);
              audio.playWeaponHit(wep.id, 0.55, 3);
            },
          });
        }
      }, 17);
    });

    freeRaf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(tick) : setTimeout(tick, 16);
  };
  tick();
}

function renderUI() {
  stopLoop();
  hitBoxes = [];
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#0F131C';
  ctx.fillRect(0, 0, W, H);

  if (view === 'HOME') {
    platform.showBanner(true);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('🔨 万物皆可砸', W / 2, 74);
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '12px sans-serif';
    ctx.fillText(`🪙 ${save.coins} 解压币  ·  💥 累计 ${save.totalHits} 砸  ·  🔒 仅本机处理`, W / 2, 98);

    // Upload from WeChat Album/Camera
    addBtn(18, 114, W - 36, 40, '#2563EB', '#93C5FD', '📤 从微信相册选图 / 拍照开砸', '#FFFFFF', () => {
      platform.choosePhotoImage({
        onSuccess: (img) => { uploadedImg = img; rotationDeg = 0; renderUI(); },
      });
    }, 13.5);

    // 8 Built-in Presets (4x2)
    const pW = (W - 48) / 4;
    TEST2_PRESETS.forEach((p, idx) => {
      const r = Math.floor(idx / 4);
      const c = idx % 4;
      const act = !uploadedImg && presetIdx === idx;
      addBtn(18 + c * (pW + 4), 162 + r * 36, pW, 30, act ? '#B45309' : '#1B2230', act ? '#FBBF24' : '#334155', `${p.icon}${p.name.slice(0, 3)}`, '#FFFFFF', () => {
        uploadedImg = null; presetIdx = idx; cropShape = p.defaultShape; rotationDeg = 0; renderUI();
      }, 10.5);
    });

    // Live Cropped Photo Preview + Rotate / Shape Controls
    const prevS = 166;
    const px = W / 2 - prevS / 2;
    const py = 242;
    const src = getRotatedSource();
    ctx.save();
    if (cropShape === 'CIRCLE') { ctx.beginPath(); ctx.arc(W / 2, py + prevS / 2, prevS / 2, 0, Math.PI * 2); ctx.clip(); }
    else { rr(px, py, prevS, prevS, 14); ctx.clip(); }
    if (src) ctx.drawImage(src, px, py, prevS, prevS);
    ctx.restore();
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 3;
    if (cropShape === 'CIRCLE') { ctx.beginPath(); ctx.arc(W / 2, py + prevS / 2, prevS / 2, 0, Math.PI * 2); ctx.stroke(); }
    else { rr(px, py, prevS, prevS, 14); ctx.stroke(); }

    const cY = py + prevS + 10;
    const cW = (W - 48) / 3;
    addBtn(18, cY, cW, 28, '#1F2937', '#4B5563', '↺ 左转90°', '#F3F4F6', () => { rotationDeg = (rotationDeg + 270) % 360; renderUI(); }, 11);
    addBtn(18 + cW + 6, cY, cW, 28, '#1F2937', '#4B5563', '↻ 右转90°', '#F3F4F6', () => { rotationDeg = (rotationDeg + 90) % 360; renderUI(); }, 11);
    addBtn(18 + (cW + 6) * 2, cY, cW, 28, '#1F2937', '#4B5563', cropShape === 'CIRCLE' ? '⭕ 圆形' : '⬜ 方形', '#F3F4F6', () => { cropShape = cropShape === 'CIRCLE' ? 'SQUARE' : 'CIRCLE'; renderUI(); }, 11);

    // Armory button
    const wMeta = TEST2_WEAPONS.find((w) => w.id === save.activeWeapon) || TEST2_WEAPONS[0];
    addBtn(18, cY + 38, W - 36, 36, '#1E2433', '#F59E0B', `⚔️ 当前武器：${wMeta.icon} ${wMeta.name}（点此进9把武器库）▶`, '#FDE68A', () => {
      view = 'ARMORY';
      renderUI();
    }, 12);

    // Launch Dual Buttons
    addBtn(18, cY + 84, (W - 42) * 0.58, 52, '#DC2626', '#FDE68A', '🔥 自由狂砸发泄', '#FFFFFF', () => startFreeSmash(false), 15);
    addBtn(18 + (W - 42) * 0.58 + 6, cY + 84, (W - 42) * 0.42, 52, '#7C3AED', '#F472B6', '⏱️ 30秒赚币', '#FFFFFF', () => startFreeSmash(true), 13.5);
  } else if (view === 'ARMORY') {
    platform.showBanner(false);
    addBtn(16, 44, 72, 30, '#1F2937', '#4B5563', '◀ 返回', '#F3F4F6', () => { view = 'HOME'; renderUI(); }, 12);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FDE68A'; ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`🧰 写实武器军火库（🪙 ${save.coins}）`, W / 2 + 20, 62);

    TEST2_WEAPONS.forEach((wep, idx) => {
      const y = 94 + idx * 62;
      const owned = save.unlockedWeapons.includes(wep.id);
      const act = save.activeWeapon === wep.id;
      ctx.fillStyle = act ? 'rgba(245,158,11,0.16)' : '#1B2230';
      ctx.strokeStyle = act ? '#F59E0B' : '#334155'; ctx.lineWidth = 1.5;
      rr(16, y, W - 32, 54, 12); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'left'; ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`${wep.icon} ${wep.name}`, 28, y + 22);
      ctx.fillStyle = '#9CA3AF'; ctx.font = '11px sans-serif';
      ctx.fillText(wep.desc, 28, y + 42);

      if (act) {
        addBtn(W - 96, y + 12, 70, 30, '#10B981', '#052E16', '使用中', '#052E16', () => { audio.ensureContext(); audio.playWeaponHit(wep.id, 0.5, 2); }, 11);
      } else if (owned) {
        addBtn(W - 96, y + 12, 70, 30, '#F59E0B', '#78350F', '装备', '#111827', () => {
          save.activeWeapon = wep.id; platform.saveStorage(SAVE_KEY, save);
          audio.ensureContext(); audio.playWeaponHit(wep.id, 0.5, 2); renderUI();
        }, 11);
      } else {
        addBtn(W - 106, y + 12, 80, 30, '#38BDF8', '#0284C7', '🎬 免费解锁', '#082F49', () => {
          platform.showRewardedVideoAd({
            onReward: () => {
              if (!save.unlockedWeapons.includes(wep.id)) save.unlockedWeapons.push(wep.id);
              save.activeWeapon = wep.id; platform.saveStorage(SAVE_KEY, save);
              audio.ensureContext(); audio.playWeaponHit(wep.id, 0.6, 3); renderUI();
            },
          });
        }, 11);
      }
    });
  }
}

wx.onTouchStart((e) => {
  const t = e.changedTouches && e.changedTouches[0];
  if (!t) return;
  for (let i = hitBoxes.length - 1; i >= 0; i--) {
    const b = hitBoxes[i];
    if (t.clientX >= b.x && t.clientX <= b.x + b.w && t.clientY >= b.y && t.clientY <= b.y + b.h) {
      audio.playUiTap();
      b.onTap();
      return;
    }
  }
  if (view === 'FREE_PLAY' && freeSession && t.clientY < H - 115) {
    audio.ensureContext();
    const res = freeSession.triggerDirectStrike({
      weaponId: save.activeWeapon,
      impactNx: t.clientX / W,
      impactNy: t.clientY / H,
      stageW: W,
      stageH: H,
      targetMaxHits: 24,
    });
    audio.playWeaponHit(save.activeWeapon, res.damagePct / 100, res.hitCount);
    platform.vibrate(save.activeWeapon === 'BOMB' || save.activeWeapon === 'HAMMER' ? 'heavy' : 'medium');
    save.totalHits++;
    if (save.totalHits % 5 === 0) { save.coins += 5; platform.saveStorage(SAVE_KEY, save); }
  }
});

if (wx.onHide) wx.onHide(() => audio.setMuted(true));
if (wx.onShow) wx.onShow(() => audio.setMuted(false));

renderUI();
