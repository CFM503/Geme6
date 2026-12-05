/**
 * Core Arcade-Feel Rhythm Game Engine (All 10 Gestures + 4 Modifiers + Platform Agnostic!)
 * Works identically in Browser AND WeChat Mini Game runtime.
 */

import { PhotoDestructionSession } from './PhotoDestructionRenderer.js';

export class GameEngine {
  constructor({ audio, renderer, platform = null, callbacks }) {
    this.audio = audio;
    this.renderer = renderer;
    this.platform = platform;
    this.callbacks = callbacks;

    this.skin = null;
    this.level = null;
    this.hitFxPack = 'DEFAULT'; // 'DEFAULT' | 'FLAME_GLOVE' | 'MAGIC_WAND' | 'GOLD_HAND'
    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.lastTs = 0;

    this.beat = 0;
    this.totalBeats = 32;
    this.events = [];
    this.hearts = 5;
    this.maxHearts = 5;
    this.combo = 0;
    this.maxCombo = 0;
    this.score = 0;
    this.perfectCount = 0;
    this.goodCount = 0;
    this.missCount = 0;
    this.assistMode = false;
    this.showBeatRing = true;
    this.photoSession = null;
    this.shieldTimer = 0;
    this.isCharging = false;
    this.inkLevel = 0;
    this.lastPreviewBeatInt = -1;
    this.lastSegmentIdx = -1;

    this.actorState = this._freshActorState();
    this.particles = [];
    this.popTexts = [];
    this.shakeAmt = 0;
    this.flashAlpha = 0;
    this.flashColor = '#FFFFFF';
  }

  _freshActorState() {
    return {
      scaleX: 1,
      scaleY: 1,
      hitFlash: 0,
      failTimer: 0,
      hitCount: 0,
      lastLane: null,
      pumpLevel: 0,
      wipeProgress: 0,
    };
  }

  setHitFxPack(packId) {
    this.hitFxPack = packId || 'DEFAULT';
  }

  setShowBeatRing(enabled) {
    this.showBeatRing = !!enabled;
  }

  startLevel({ skin, level, assistMode = false, photoConfig = null }) {
    this.stop();
    this.skin = skin;
    this.level = level;
    this.assistMode = assistMode;
    this.photoSession = (photoConfig || (level && level.isTest2PhotoLab))
      ? new PhotoDestructionSession(photoConfig || {})
      : null;
    this.maxHearts = level.hearts || 5;
    this.hearts = this.maxHearts;
    this.combo = 0;
    this.maxCombo = 0;
    this.score = 0;
    this.perfectCount = 0;
    this.goodCount = 0;
    this.missCount = 0;
    this.shieldTimer = 0;
    this.isCharging = false;
    this.inkLevel = 0;
    this.lastPreviewBeatInt = -1;
    this.lastSegmentIdx = -1;
    this.particles = [];
    this.popTexts = [];
    this.shakeAmt = 0;
    this.flashAlpha = 0;
    this.actorState = this._freshActorState();

    // Flatten segment events & compute total beats
    this.events = [];
    let endBeat = 12;
    for (const seg of level.segments) {
      endBeat = Math.max(endBeat, seg.startBeat + seg.durationBeats);
      for (const ev of seg.events) {
        this.events.push({
          ...ev,
          absBeat: seg.startBeat + ev.beat,
          gesture: seg.gesture,
          actorSlot: seg.actorSlot,
          modifiers: seg.modifiers || [],
          resolved: false,
          cued: false,
        });
      }
    }
    this.events.sort((a, b) => a.absBeat - b.absBeat);
    this.totalPlayableHits = this.events.filter((e) => e.type !== 'TRAP_DO_NOT_HIT').length;
    this.totalBeats = endBeat + 1.5;

    this.running = true;
    this.paused = false;
    this.audio.startTrack({
      bpm: level.bpm,
      tempoChanges: level.tempoChanges || [],
      musicStyle: skin.audioBank.musicStyle,
      leadInSec: 0.14,
      totalBeats: this.totalBeats,
    });

    this.lastTs = this._now();
    this._scheduleFrame();
  }

  stop() {
    this.running = false;
    this.paused = false;
    this.audio.stopTrack();
    if (this.rafId !== null) {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.rafId);
      else clearTimeout(this.rafId);
      this.rafId = null;
    }
  }

  reviveWithShield() {
    if (!this.level) return;
    this.hearts = this.maxHearts;
    this.shieldTimer = 3.5;
    this.inkLevel = 0;
    this.paused = false;
    const resumeBeat = Math.max(4, this.beat - 0.5);
    for (const ev of this.events) {
      if (ev.absBeat < resumeBeat + 0.45) ev.resolved = true;
    }
    this.audio.startTrack({
      bpm: this.level.bpm,
      tempoChanges: this.level.tempoChanges || [],
      musicStyle: this.skin.audioBank.musicStyle,
      leadInSec: 0.05,
      totalBeats: this.totalBeats,
      resumeBeat,
    });
    this._spawnPopText('🛡️ 满血复活!', this.renderer.width / 2, this.renderer.height * 0.42, '#06D6A0', 28);
    this.lastTs = this._now();
    this._scheduleFrame();
  }

  _now() {
    return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  }

  _scheduleFrame() {
    if (typeof requestAnimationFrame === 'function') {
      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    } else {
      this.rafId = setTimeout(() => this._loop(this._now()), 16);
    }
  }

  _getCurrentSegmentInfo(beat) {
    if (!this.level) return { seg: null, idx: -1 };
    for (let i = 0; i < this.level.segments.length; i++) {
      const seg = this.level.segments[i];
      if (beat >= seg.startBeat && beat < seg.startBeat + seg.durationBeats) {
        return { seg, idx: i };
      }
    }
    return { seg: null, idx: -1 };
  }

  handleInput(action) {
    if (!this.running || this.paused) return;
    const beat = this.audio.getCurrentBeat();
    const { seg } = this._getCurrentSegmentInfo(beat);
    if (!seg) return;

    // 1. Safe Neon Preview Mode (ZERO penalty!)
    if (seg.mode === 'NEON_PREVIEW') {
      if (['DOWN', 'SCRUB', 'SWIPE_UP', 'SWIPE_DOWN', 'SWIPE_LEFT', 'SWIPE_RIGHT'].includes(action.phase)) {
        this.audio.playPreviewTick(true);
        this._spawnBurst(this.renderer.width / 2, this.renderer.height * 0.48, 8, ['#4DF3FF', '#FFD166']);
        this._spawnPopText('Good!', this.renderer.width / 2, this.renderer.height * 0.34, '#4DF3FF', 22);
      }
      return;
    }

    // 2. Clean Ink Splash with SCRUB (or rapid taps) when INK_SPLASH modifier is active!
    if (this.inkLevel > 0.05 && action.phase === 'SCRUB') {
      this.inkLevel = Math.max(0, this.inkLevel - 0.38);
      this.audio.playWipeHit(this.combo);
      this._spawnBurst(action.nx * this.renderer.width, action.ny * this.renderer.height, 6, ['#4CC9F0', '#FFFFFF']);
      if (this.inkLevel <= 0.05) {
        this._spawnPopText('✨ 擦干净啦!', this.renderer.width / 2, this.renderer.height * 0.35, '#06D6A0', 26);
      }
      if (seg.gesture !== 'WIPE' && seg.gesture !== 'SHAKE') return;
    }

    const g = seg.gesture;

    // 3. SLAM (HOLD -> RELEASE, plus SWIPE_DOWN or gentle tap fallback)
    if (g === 'SLAM') {
      if (action.phase === 'DOWN') {
        this.isCharging = true;
        this.audio.playSlamCharge();
        const candidate = this._findCandidateEvent(beat);
        if (candidate && Math.abs(candidate.absBeat - beat) <= this._getGoodWindowBeats() * 0.82) {
          this.isCharging = false;
          this._judgeHit(candidate, beat, action, false);
        }
        return;
      }
      if (action.phase === 'UP' || action.phase === 'SWIPE_DOWN') {
        const wasCharging = this.isCharging || action.phase === 'SWIPE_DOWN';
        this.isCharging = false;
        if (!wasCharging) return;
        const candidate = this._findCandidateEvent(beat);
        if (candidate) this._judgeHit(candidate, beat, action, true);
        return;
      }
      return;
    }

    // 4. SHAKE / WIPE accept SCRUB or alternating DOWN taps
    if (g === 'SHAKE' || g === 'WIPE') {
      if (action.phase !== 'SCRUB' && action.phase !== 'DOWN') return;
      const candidate = this._findCandidateEvent(beat);
      if (!candidate) {
        if (g === 'WIPE') this.actorState.wipeProgress = Math.min(1, (this.actorState.wipeProgress || 0) + 0.08);
        return;
      }
      if (candidate.type === 'TRAP_DO_NOT_HIT') {
        candidate.resolved = true;
        this._triggerMiss('🚫 划走财神啦!', candidate);
        return;
      }
      this._judgeHit(candidate, beat, action, true);
      return;
    }

    // 5. SLAP accepts SWIPE_LEFT / SWIPE_RIGHT (and directional tap/keys fallback!)
    if (g === 'SLAP') {
      const isSwipe = action.phase === 'SWIPE_LEFT' || action.phase === 'SWIPE_RIGHT';
      if (!isSwipe && action.phase !== 'DOWN') return;
      const candidate = this._findCandidateEvent(beat);
      if (!candidate) return;
      if (candidate.type === 'TRAP_DO_NOT_HIT') {
        candidate.resolved = true;
        this._triggerMiss('🚫 误伤啦!', candidate);
        return;
      }
      this._judgeHit(candidate, beat, action, true);
      return;
    }

    // 6. THROW accepts SWIPE_UP (and quick Space/tap fallback!)
    if (g === 'THROW') {
      if (action.phase !== 'SWIPE_UP' && action.phase !== 'DOWN') return;
      const candidate = this._findCandidateEvent(beat);
      if (!candidate) return;
      if (candidate.type === 'TRAP_DO_NOT_HIT') {
        candidate.resolved = true;
        this._triggerMiss('🚫 砸到鸭子啦!', candidate);
        return;
      }
      this._judgeHit(candidate, beat, action, true);
      return;
    }

    // 6B. JUMP_DUCK (FitImmersive POV Jump Up / Duck Down!)
    // Accepts SWIPE_UP / SWIPE_DOWN, keyboard ↑/↓ (W/S), OR tapping upper/lower half of screen!
    if (g === 'JUMP_DUCK') {
      const isVerticalSwipe = action.phase === 'SWIPE_UP' || action.phase === 'SWIPE_DOWN';
      if (!isVerticalSwipe && action.phase !== 'DOWN') return;
      const candidate = this._findCandidateEvent(beat);
      if (!candidate) return;
      if (candidate.type === 'TRAP_DO_NOT_HIT') {
        candidate.resolved = true;
        this._triggerMiss('🚫 红灯定格别动!', candidate);
        return;
      }
      const expectedDir = candidate.lane === 'DOWN' ? 'DOWN' : 'UP';
      const playerDir = action.phase === 'SWIPE_DOWN' ? 'DOWN'
        : action.phase === 'SWIPE_UP' ? 'UP'
        : (action.key === 'SPACE' ? expectedDir : (action.ny > 0.54 ? 'DOWN' : 'UP'));
      if (playerDir !== expectedDir && !this.assistMode) {
        candidate.resolved = true;
        this._triggerMiss(expectedDir === 'UP' ? '⬆️ 要往上跳!' : '⬇️ 要下蹲滑铲!', candidate);
        return;
      }
      this._judgeHit(candidate, beat, { ...action, side: expectedDir }, true);
      return;
    }

    // 6C. DODGE (FitImmersive POV Left / Right Lane Dodge!)
    // Accepts SWIPE_LEFT / SWIPE_RIGHT, keyboard ←/→ (A/D/Z/X), OR tapping left/right side!
    if (g === 'DODGE') {
      const isSideSwipe = action.phase === 'SWIPE_LEFT' || action.phase === 'SWIPE_RIGHT';
      if (!isSideSwipe && action.phase !== 'DOWN') return;
      const candidate = this._findCandidateEvent(beat);
      if (!candidate) return;
      if (candidate.type === 'TRAP_DO_NOT_HIT') {
        candidate.resolved = true;
        this._triggerMiss('🚫 别乱躲!', candidate);
        return;
      }
      const isMirror = (candidate.modifiers || []).includes('MIRROR');
      const expectedSide = candidate.lane === 'LEFT' || candidate.lane === 'RIGHT'
        ? (isMirror ? (candidate.lane === 'LEFT' ? 'RIGHT' : 'LEFT') : candidate.lane)
        : null;
      const playerSide = action.phase === 'SWIPE_LEFT' ? 'LEFT'
        : action.phase === 'SWIPE_RIGHT' ? 'RIGHT'
        : action.side;
      if (expectedSide && playerSide !== 'CENTER' && playerSide !== expectedSide && !this.assistMode) {
        candidate.resolved = true;
        this._triggerMiss(expectedSide === 'LEFT' ? '⬅️ 往左闪避!' : '➡️ 往右闪避!', candidate);
        return;
      }
      this._judgeHit(candidate, beat, { ...action, side: expectedSide || playerSide }, true);
      return;
    }

    // 7. Standard Beat Tap Gestures (CLAP / POINT / KNOCK / PUNCH / WALK)
    if (action.phase !== 'DOWN') return;
    const candidate = this._findCandidateEvent(beat);
    if (!candidate) {
      this._triggerSquash(1.12, 0.9);
      return;
    }

    if (candidate.type === 'TRAP_DO_NOT_HIT') {
      candidate.resolved = true;
      this._triggerMiss('🚫 中计啦!', candidate);
      return;
    }

    // Directional lane check for KNOCK & WALK (respecting MIRROR modifier!)
    if ((g === 'KNOCK' || g === 'WALK') && (candidate.lane === 'LEFT' || candidate.lane === 'RIGHT') && action.side !== 'CENTER') {
      const isMirror = (candidate.modifiers || []).includes('MIRROR');
      const expectedSide = isMirror ? (candidate.lane === 'LEFT' ? 'RIGHT' : 'LEFT') : candidate.lane;
      if (action.side !== expectedSide && !this.assistMode) {
        candidate.resolved = true;
        this._triggerMiss(expectedSide === 'LEFT' ? '👈 要按左边!' : '👉 要按右边!', candidate);
        return;
      }
    }

    // Quadrant check for 2x2 Grid Pop
    if (candidate.actorSlot === 'SLOT_GRID_POP' && typeof candidate.lane === 'number' && action.gridCell >= 0) {
      if (action.gridCell !== candidate.lane && !this.assistMode) {
        candidate.resolved = true;
        this._triggerMiss('点错格子啦!', candidate);
        return;
      }
    }

    this._judgeHit(candidate, beat, action, true);
  }

  _getPerfectWindowBeats() {
    const ms = this.assistMode ? 140 : 100;
    return (ms / 1000) / this.audio.getBeatDurationSec(this.beat);
  }

  _getGoodWindowBeats() {
    const ms = this.assistMode ? 245 : 190;
    return (ms / 1000) / this.audio.getBeatDurationSec(this.beat);
  }

  _findCandidateEvent(beat) {
    const maxW = this._getGoodWindowBeats() * 1.18;
    let best = null;
    let bestDist = Infinity;
    for (const ev of this.events) {
      if (ev.resolved) continue;
      const d = Math.abs(ev.absBeat - beat);
      if (d <= maxW && d < bestDist) {
        best = ev;
        bestDist = d;
      }
    }
    return best;
  }

  _judgeHit(ev, beat, action, fullCharge = true) {
    ev.resolved = true;
    const dist = Math.abs(ev.absBeat - beat);
    const isPerfect = fullCharge && dist <= this._getPerfectWindowBeats();

    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    if (isPerfect) {
      this.perfectCount++;
      this.score += 100 + this.combo * 10;
    } else {
      this.goodCount++;
      this.score += 70 + this.combo * 5;
    }

    this._playHitFeedback(ev, isPerfect, action);
  }

  _playHitFeedback(ev, isPerfect, action) {
    const w = this.renderer.width;
    const h = this.renderer.height;
    const actorSkin = this.skin.actors[ev.actorSlot] || this.skin.actors.SLOT_CLAP_BALLOON;
    const popWord = actorSkin.popWords[this.actorState.hitCount % actorSkin.popWords.length];
    this.actorState.hitCount++;
    this.actorState.hitFlash = 1;
    this.actorState.lastLane = action.side !== 'CENTER' ? action.side : (ev.lane ?? null);
    this.actorState.lastImpactNx = typeof action.nx === 'number' ? action.nx : null;
    this.actorState.lastImpactNy = typeof action.ny === 'number' ? action.ny : null;

    let fx = w / 2;
    let fy = h * 0.47;
    if (ev.actorSlot === 'SLOT_GRID_POP' && typeof ev.lane === 'number') {
      fx = (ev.lane % 2 === 0 ? 0.29 : 0.71) * w;
      fy = (Math.floor(ev.lane / 2) === 0 ? 0.39 : 0.62) * h;
    } else if (
      ev.actorSlot === 'SLOT_DUAL_DRUM'
      || ev.actorSlot === 'SLOT_MOLE_HOLE'
      || ev.actorSlot === 'SLOT_WOODEN_FISH'
      || (ev.actorSlot === 'SLOT_STAR_SABER' && ev.gesture === 'KNOCK')
      || (ev.actorSlot === 'SLOT_OFFICE_KEYBOARD' && ev.gesture === 'KNOCK')
    ) {
      fx = (ev.lane === 'LEFT' ? 0.27 : 0.73) * w;
      fy = ev.actorSlot === 'SLOT_OFFICE_KEYBOARD' ? h * 0.63 : h * 0.49;
    } else if (
      ev.actorSlot === 'SLOT_STEP_BARREL'
      || ev.actorSlot === 'SLOT_STEP_TRAIL'
      || ((ev.actorSlot === 'SLOT_FOREST_PATH' || ev.actorSlot === 'SLOT_DISCO_DANCE') && ev.gesture === 'WALK')
    ) {
      fx = (ev.lane === 'LEFT' ? 0.28 : 0.72) * w;
      fy = h * 0.68;
    }

    const g = ev.gesture;
    const isPhotoLabWeapon = ev.actorSlot === 'SLOT_TEST2_PHOTO_LAB' && this.photoSession;
    if (isPhotoLabWeapon) {
      const dmgRatio = Math.min(1, this.actorState.hitCount / Math.max(8, this.totalPlayableHits || 14));
      this.audio.playWeaponHit(this.photoSession.weaponId || 'PAN', dmgRatio, this.combo);
      const isHeavyW = this.photoSession.weaponId === 'HAMMER' || this.photoSession.weaponId === 'PAN' || g === 'SLAM';
      this._triggerSquash(isHeavyW ? 1.56 : 1.32, isHeavyW ? 0.56 : 0.74);
      this.shakeAmt = isHeavyW ? 13 : 8;
      this.flashAlpha = isHeavyW ? 0.28 : 0.16;
      this.flashColor = this.photoSession.weaponId === 'LASER' ? '#38BDF8' : this.photoSession.weaponId === 'EGG_TOMATO' ? '#EF4444' : '#FFFFFF';
      this._vibrate(isHeavyW ? 'heavy' : 'medium');
    } else if (g === 'CLAP') {
      this.audio.playClapHit(this.combo);
      this._triggerSquash(1.38, 0.72);
      this.shakeAmt = isPerfect ? 10 : 6;
      this.flashAlpha = 0.26; this.flashColor = '#FFD166';
      this.actorState.pumpLevel = 0;
      this._vibrate('medium');
    } else if (g === 'SLAM') {
      this.audio.playSlamImpact(this.combo);
      this._triggerSquash(1.82, 0.22);
      this.shakeAmt = 14;
      this.flashAlpha = 0.34; this.flashColor = '#FFFFFF';
      this._vibrate('heavy');
    } else if (g === 'KNOCK') {
      this.audio.playTaikoHit(ev.lane || 'LEFT', this.combo);
      this._triggerSquash(1.22, 0.84);
      this.shakeAmt = 6;
      this._vibrate('light');
    } else if (g === 'SLAP') {
      this.audio.playSlapHit(this.combo);
      this._triggerSquash(1.42, 0.75);
      this.shakeAmt = 8;
      this._vibrate('medium');
    } else if (g === 'PUNCH') {
      this.audio.playPunchHit(this.combo);
      this._triggerSquash(1.35, 0.7);
      this.shakeAmt = 9;
      this._vibrate('medium');
    } else if (g === 'SHAKE') {
      this.audio.playShakeHit(this.combo);
      this._triggerSquash(1.24, 0.85);
      this._vibrate('light');
    } else if (g === 'THROW') {
      this.audio.playThrowHit(this.combo);
      this._triggerSquash(0.76, 1.38);
      this.shakeAmt = 6;
      this._vibrate('light');
    } else if (g === 'WALK') {
      this.audio.playStepHit(ev.lane || 'LEFT', this.combo);
      this._triggerSquash(1.26, 0.8);
      this.shakeAmt = 5;
      this._vibrate('light');
    } else if (g === 'WIPE') {
      this.audio.playWipeHit(this.combo);
      this.actorState.wipeProgress = Math.min(1, (this.actorState.wipeProgress || 0) + 0.22);
      this._vibrate('light');
    } else if (g === 'JUMP_DUCK') {
      const dir = ev.lane === 'DOWN' ? 'DOWN' : 'UP';
      this.audio.playJumpDuckHit(dir, this.combo);
      this._triggerSquash(dir === 'DOWN' ? 1.45 : 0.78, dir === 'DOWN' ? 0.58 : 1.38);
      this.shakeAmt = 6;
      this._vibrate('medium');
    } else if (g === 'DODGE') {
      this.audio.playDodgeHit(ev.lane || 'LEFT', this.combo);
      this._triggerSquash(1.3, 0.85);
      this.shakeAmt = 5;
      this._vibrate('light');
    } else if (ev.actorSlot === 'SLOT_GRID_POP') {
      this.audio.playBubblePop(this.combo);
      this._triggerSquash(1.2, 0.85);
      this._vibrate('light');
    } else {
      this.audio.playPointSqueak(this.combo);
      this._triggerSquash(1.32, 0.74);
      this.shakeAmt = 4;
      if (ev.actorSlot === 'SLOT_PUMP_CLAP') {
        this.actorState.pumpLevel = Math.min(3, (this.actorState.pumpLevel || 0) + 1);
      }
      this._vibrate('light');
    }

    // Unlockable Hit FX color palettes from Toy Cabinet! (TEST2 Photo Lab uses crisp metallic/glass realistic sparks)
    let colors = ev.actorSlot === 'SLOT_TEST2_PHOTO_LAB'
      ? ['#F3F4F6', '#9CA3AF', '#F59E0B', '#EF4444']
      : isPerfect
        ? ['#FFD166', '#FF5A5F', '#06D6A0', '#4CC9F0']
        : ['#FFFFFF', '#FFD166'];
    if (this.hitFxPack === 'FLAME_GLOVE') colors = ['#FF3B5C', '#FF9F1C', '#FFD166'];
    else if (this.hitFxPack === 'MAGIC_WAND') colors = ['#C77DFF', '#4CC9F0', '#FF6BD6', '#FFFFFF'];
    else if (this.hitFxPack === 'GOLD_HAND') colors = ['#FFD700', '#FFF3B0', '#FFB703'];

    this._spawnBurst(fx, fy, isPerfect ? 18 : 10, colors);
    this._spawnPopText(
      isPerfect ? `${popWord} ★` : popWord,
      fx,
      fy - 34,
      isPerfect ? '#FFD166' : '#06D6A0',
      isPerfect ? 28 : 23
    );
  }

  _triggerMiss(label) {
    if (this.shieldTimer > 0) {
      this._spawnPopText('🛡️ 护盾抵挡!', this.renderer.width / 2, this.renderer.height * 0.4, '#06D6A0', 25);
      return;
    }
    this.combo = 0;
    this.missCount++;
    this.hearts = Math.max(0, this.hearts - 1);
    this.audio.playFunnyFail();
    this.actorState.failTimer = 1.15;
    this.shakeAmt = 11;
    this.flashAlpha = 0.24; this.flashColor = '#FF2E54';
    this._vibrate('heavy');
    this._spawnPopText(label || 'MISS!', this.renderer.width / 2, this.renderer.height * 0.38, '#FF3B5C', 26);

    if (this.hearts <= 0) {
      this.paused = true;
      this.audio.stopTrack();
      const progress = Math.min(0.95, Math.max(0.05, (this.beat - 4) / (this.totalBeats - 4)));
      const damagePct = Math.min(98, Math.round(((this.actorState.hitCount || 0) / Math.max(6, this.totalPlayableHits || 12)) * 100));
      const segInfo = this._getCurrentSegmentInfo(this.beat);
      const actorSkin = segInfo.seg && this.skin && this.skin.actors[segInfo.seg.actorSlot];
      this.callbacks.onFail({
        progressPct: Math.round(progress * 100),
        damagePct,
        targetName: actorSkin ? actorSkin.label : '目标',
        combo: this.maxCombo,
        score: this.score,
        level: this.level,
        photoSession: this.photoSession,
      });
    }
  }

  _triggerSquash(sx, sy) {
    this.actorState.scaleX = sx;
    this.actorState.scaleY = sy;
  }

  _vibrate(level = 'light') {
    if (this.platform && typeof this.platform.vibrate === 'function') {
      this.platform.vibrate(level);
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      const ms = level === 'heavy' ? 48 : level === 'medium' ? 24 : 14;
      try { navigator.vibrate(ms); } catch (_) {}
    }
  }

  _spawnBurst(x, y, count, colors) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 105 + Math.random() * 215;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        shape: i % 2 === 0 ? 'star' : 'dot',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 9,
        life: 1,
      });
    }
  }

  _spawnPopText(text, x, y, color, size = 25) {
    this.popTexts.push({ text, x, y, vy: -64, color, size, scale: 1.35, life: 1 });
  }

  _loop(ts) {
    if (!this.running || this.paused) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    this.beat = this.audio.getCurrentBeat();
    const { seg, idx } = this._getCurrentSegmentInfo(this.beat);

    // Segment transition cues (ink splash, blackout click, mirror chime, speed shift!)
    if (idx !== this.lastSegmentIdx && seg) {
      this.lastSegmentIdx = idx;
      if (seg.actorSlot === 'SLOT_WIPE_WINDOW') {
        this.actorState.wipeProgress = 0;
      }
      const mods = seg.modifiers || [];
      if (mods.includes('INK_SPLASH')) {
        this.inkLevel = 1;
        this.audio.playModifierCue('INK_SPLASH');
      } else {
        this.inkLevel = 0;
      }
      if (mods.includes('BLACKOUT')) this.audio.playModifierCue('BLACKOUT');
      if (mods.includes('MIRROR')) this.audio.playModifierCue('MIRROR');
      if (mods.includes('SPEED_UP')) this.audio.playModifierCue('SPEED_UP');
    }

    if (seg && seg.mode === 'NEON_PREVIEW') {
      const bInt = Math.floor(this.beat);
      if (bInt !== this.lastPreviewBeatInt && bInt >= seg.startBeat) {
        this.lastPreviewBeatInt = bInt;
        this.audio.playPreviewTick(bInt === seg.startBeat + seg.durationBeats - 1);
      }
    }

    const missWindow = this._getGoodWindowBeats();
    let nextEvent = null;

    for (const ev of this.events) {
      if (ev.resolved) continue;
      const delta = ev.absBeat - this.beat;

      if (!ev.cued && delta <= 0.65 && delta > 0) {
        ev.cued = true;
        if (ev.type === 'TRAP_DO_NOT_HIT') this.audio.playCuePing(true);
        else if (ev.type === 'DOUBLE_HIT' || ev.type === 'RUSH_HIT') this.audio.playCuePing(false);
      }

      if (!nextEvent) nextEvent = ev;

      if (this.beat > ev.absBeat + missWindow) {
        ev.resolved = true;
        if (ev.type === 'TRAP_DO_NOT_HIT') {
          this.combo++;
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          this.perfectCount++;
          this.score += 120;
          this.audio.playCuePing(false);
          this._spawnPopText('✨ 漂亮闪避!', this.renderer.width / 2, this.renderer.height * 0.34, '#06D6A0', 23);
        } else {
          this._triggerMiss('漏拍啦!');
          if (this.paused) return;
        }
      }
    }

    this.actorState.scaleX += (1 - this.actorState.scaleX) * Math.min(1, dt * 13);
    this.actorState.scaleY += (1 - this.actorState.scaleY) * Math.min(1, dt * 13);
    this.actorState.hitFlash = Math.max(0, this.actorState.hitFlash - dt * 4.5);
    this.actorState.failTimer = Math.max(0, this.actorState.failTimer - dt);
    this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 38);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt;
      p.rot += p.vrot * dt; p.life -= dt * 1.55;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.popTexts.length - 1; i >= 0; i--) {
      const t = this.popTexts[i];
      t.y += t.vy * dt; t.scale += (1 - t.scale) * Math.min(1, dt * 14);
      t.life -= dt * 1.35;
      if (t.life <= 0) this.popTexts.splice(i, 1);
    }

    const progress = Math.max(0, Math.min(1, (this.beat - 4) / (this.totalBeats - 4)));
    this.renderer.render({
      skin: this.skin,
      level: this.level,
      beat: this.beat,
      currentBpm: this.audio.getBpmAtBeat(this.beat),
      segment: seg,
      activeModifiers: seg ? (seg.modifiers || []) : [],
      inkLevel: this.inkLevel,
      actorState: this.actorState,
      totalPlayableHits: this.totalPlayableHits || 12,
      nextEvent,
      particles: this.particles,
      popTexts: this.popTexts,
      shakeAmt: this.shakeAmt,
      flashAlpha: this.flashAlpha,
      flashColor: this.flashColor,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      combo: this.combo,
      progress,
      assistMode: this.assistMode,
      showBeatRing: this.showBeatRing,
      photoSession: this.photoSession,
      shieldTimer: this.shieldTimer,
      isCharging: this.isCharging,
    });

    if (this.beat >= this.totalBeats) {
      this.stop();
      const totalJudged = Math.max(1, this.perfectCount + this.goodCount + this.missCount);
      const acc = (this.perfectCount + this.goodCount * 0.7) / totalJudged;
      const stars = acc >= 0.85 && this.missCount <= 1 ? 3 : acc >= 0.65 ? 2 : 1;
      const isCrown = this.missCount === 0 && this.goodCount <= 1;
      this.audio.playStageClear(stars);
      this.callbacks.onClear({
        level: this.level,
        stars,
        isCrown,
        score: this.score,
        maxCombo: this.maxCombo,
        perfectCount: this.perfectCount,
        goodCount: this.goodCount,
        missCount: this.missCount,
        hitCount: this.actorState.hitCount || 0,
        damagePct: Math.min(100, Math.round(((this.actorState.hitCount || 0) / Math.max(6, this.totalPlayableHits || 12)) * 100)),
        photoSession: this.photoSession,
        rewardCoins: stars * 60 + (this.level.isRemixBoss ? 120 : 0) + (this.level.isLazyWarmup ? 150 : 0),
      });
      return;
    }

    this._scheduleFrame();
  }
}
