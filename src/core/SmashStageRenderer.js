/**
 * Game6 — Dedicated Lightweight Dark-Industrial Rhythm Stage Renderer
 * 100% Canvas 2D (Browser + WeChat wx.createCanvas() safe, zero ctx.roundRect!)
 * Drives Beat-Smash mode countdown, gesture preview, realistic PhotoDestructionSession stage & HUD.
 */

export class SmashStageRenderer {
  constructor(canvas, explicitSize = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = explicitSize ? explicitSize.width : 390;
    this.height = explicitSize ? explicitSize.height : 720;
    this.dpr = explicitSize ? explicitSize.dpr : Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
    this.resize(explicitSize);
  }

  resize(explicitSize = null) {
    if (explicitSize) {
      this.width = explicitSize.width;
      this.height = explicitSize.height;
      this.dpr = explicitSize.dpr || 2;
    } else if (typeof this.canvas.getBoundingClientRect === 'function') {
      const rect = this.canvas.getBoundingClientRect();
      this.width = rect.width || 390;
      this.height = rect.height || 720;
      this.dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
    }
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  render(state) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const { beat, segment, particles, popTexts, shakeAmt, flashAlpha, flashColor } = state;

    ctx.save();
    if (shakeAmt > 0.2) {
      ctx.translate((Math.random() - 0.5) * shakeAmt * 2, (Math.random() - 0.5) * shakeAmt * 2);
    }

    if (beat < 4) {
      this._renderCountdown(ctx, w, h, state);
    } else if (segment && segment.mode === 'NEON_PREVIEW') {
      this._renderGesturePreview(ctx, w, h, state);
    } else if (segment && state.photoSession) {
      this._renderPlayScene(ctx, w, h, state);
    } else {
      ctx.fillStyle = '#0d1017';
      ctx.fillRect(0, 0, w, h);
    }

    this._renderParticles(ctx, particles);
    this._renderPopTexts(ctx, popTexts);

    if (flashAlpha > 0.01) {
      ctx.fillStyle = flashColor || '#FFFFFF';
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    this._renderHUD(ctx, w, h, state);
    ctx.restore();
  }

  _renderCountdown(ctx, w, h, state) {
    const { beat } = state;
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(0, 0, w, h);

    const beatFrac = Math.max(0, beat % 1);
    ctx.strokeStyle = '#f59e0b';
    ctx.globalAlpha = Math.max(0, 0.55 - beatFrac * 0.55);
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(w / 2, h * 0.48, 56 + beatFrac * 175, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;

    const idx = Math.floor(Math.max(0, beat));
    const labels = ['准备开砸!', '3', '2', '1 · 砸!'];
    const scale = 1 + (1 - beatFrac) * 0.26;

    ctx.save();
    ctx.translate(w / 2, h * 0.47);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 48px "PingFang SC", sans-serif';
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 22;
    ctx.fillStyle = idx === 3 ? '#fde68a' : '#f9fafb';
    ctx.fillText(labels[Math.min(idx, 3)], 0, 0);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.font = '700 14px "PingFang SC", sans-serif';
    ctx.fillStyle = '#9ca3af';
    ctx.fillText('跟着重低音节拍把压力彻底砸碎！', w / 2, h * 0.60);
  }

  _renderGesturePreview(ctx, w, h, state) {
    const { beat, segment } = state;
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(0, 0, w, h);

    const gMap = {
      CLAP: { icon: '👏', title: '双拍挤压', tip: '踩拍点击屏幕 / 空格' },
      POINT: { icon: '👆', title: '精准点戳', tip: '踩拍点击照片目标' },
      KNOCK: { icon: '🥁', title: '左右双敲', tip: '点左/右 或 按 ← / →' },
      SLAP: { icon: '👋', title: '狂扇耳光', tip: '左右横划 或 点屏幕' },
      PUNCH: { icon: '🥊', title: '暴风连拳', tip: '踩拍连点照片 / 空格' },
      SLAM: { icon: '🔨', title: '蓄力重锤', tip: '按住蓄力 → 重拍松手砸下' },
      SHAKE: { icon: '🌀', title: '地震震碎', tip: '按住来回晃动 / 交替 ←→' },
      THROW: { icon: '🪨', title: '飞石狂砸', tip: '向上快甩 或 点屏 / ↑' },
      WALK: { icon: '🦶', title: '飞脚连踹', tip: '交替点左/右 或 按 ← / →' },
      WIPE: { icon: '🧽', title: '强力刮花', tip: '按住来回涂擦刮裂照片' },
      JUMP_DUCK: { icon: '⚡', title: '跃砸+滑铲', tip: '上划/↑ 跃砸 · 下划/↓ 滑铲' },
      DODGE: { icon: '⚔️', title: '利刃斜斩', tip: '左右横划 或 按 ← / →' },
    };
    const meta = gMap[segment.gesture] || gMap.PUNCH;
    const pulse = 1 + Math.abs(Math.sin(beat * Math.PI)) * 0.14;

    ctx.save();
    ctx.translate(w / 2, h * 0.44);
    ctx.scale(pulse, pulse);
    ctx.font = '68px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.icon, 0, 0);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.font = '900 26px "PingFang SC", sans-serif';
    ctx.fillText(meta.title, w / 2, h * 0.56);
    ctx.fillStyle = '#d1d5db';
    ctx.font = '700 14px "PingFang SC", sans-serif';
    ctx.fillText(meta.tip, w / 2, h * 0.62);
    ctx.fillStyle = '#f59e0b';
    ctx.font = '800 12px "PingFang SC", sans-serif';
    ctx.fillText('⚡ 节拍预演中 · 马上开砸!', w / 2, h * 0.70);
  }

  _renderPlayScene(ctx, w, h, state) {
    const { beat, segment, actorState, nextEvent, assistMode, activeModifiers } = state;
    const isMirror = activeModifiers && activeModifiers.includes('MIRROR');

    state.photoSession.render(ctx, w, h, state, isMirror);

    // Sleek dark-glass Scene Pill
    const gMap = {
      CLAP: '双拍', POINT: '点戳', KNOCK: '左右敲', SLAP: '横扇', PUNCH: '连拳',
      SLAM: '蓄力砸', SHAKE: '震碎', THROW: '上甩', WALK: '飞脚', WIPE: '刮花',
      JUMP_DUCK: '跃砸滑铲', DODGE: '斜斩',
    };
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    ctx.strokeStyle = 'rgba(245,158,11,0.32)';
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, w / 2 - 110, 90, 220, 26, 13);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 12px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🎵 节拍狂砸 · ${gMap[segment.gesture] || '连击'}`, w / 2, 107);
    ctx.restore();

    // Soft outer framing timing ring
    if (nextEvent && !nextEvent.resolved) {
      const beatsUntil = nextEvent.absBeat - beat;
      if (beatsUntil > -0.25 && beatsUntil < 1.25) {
        const t = Math.max(0, Math.min(1, beatsUntil));
        const inSweet = Math.abs(beatsUntil) < (assistMode ? 0.34 : 0.22);
        const baseR = 82;
        const ringR = baseR + t * 72;
        const tx = w / 2;
        const ty = h * 0.50;
        ctx.save();
        if (state.showBeatRing !== false || assistMode) {
          ctx.beginPath(); ctx.arc(tx, ty, baseR, 0, Math.PI * 2);
          ctx.lineWidth = inSweet ? 3.5 : 2;
          ctx.strokeStyle = inSweet ? 'rgba(16,185,129,0.65)' : 'rgba(255,255,255,0.28)';
          ctx.stroke();

          ctx.beginPath(); ctx.arc(tx, ty, ringR, 0, Math.PI * 2);
          ctx.lineWidth = inSweet ? 6.5 : 3.5;
          ctx.strokeStyle = inSweet ? '#10b981' : '#f59e0b';
          ctx.globalAlpha = inSweet ? 0.9 : 0.56;
          ctx.stroke();
        }
        if (nextEvent.type === 'HOLD_RELEASE') {
          ctx.globalAlpha = 1;
          ctx.textAlign = 'center';
          ctx.font = '900 15px "PingFang SC", sans-serif';
          ctx.fillStyle = inSweet ? '#10b981' : '#f59e0b';
          ctx.fillText(inSweet ? '💥 松手重砸!!' : '✊ 按住蓄力...', tx, ty - baseR - 16);
        }
        ctx.restore();
      }
    }

    if (actorState.failTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, actorState.failTimer * 2.5);
      ctx.fillStyle = 'rgba(15,18,24,0.92)';
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
      this._roundRect(ctx, w / 2 - 144, h * 0.79, 288, 38, 12);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 13px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🔥 差半拍！跟着低音鼓点狠狠砸下去！', w / 2, h * 0.79 + 24);
      ctx.restore();
    }
  }

  _renderParticles(ctx, particles) {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(0, 0, p.size * 0.75, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  _renderPopTexts(ctx, popTexts) {
    for (const t of popTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, t.life);
      ctx.translate(t.x, t.y);
      ctx.scale(t.scale, t.scale);
      ctx.textAlign = 'center';
      ctx.font = `900 ${t.size}px "PingFang SC", sans-serif`;
      ctx.lineWidth = 5; ctx.strokeStyle = '#090b10';
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);
      ctx.restore();
    }
  }

  _renderHUD(ctx, w, h, state) {
    const { hearts, maxHearts, combo, progress, beat } = state;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, 0, w, 6);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, w * Math.max(0, Math.min(1, progress)), 6);

    ctx.font = '17px sans-serif';
    ctx.textAlign = 'left';
    let s = '';
    for (let i = 0; i < maxHearts; i++) s += i < hearts ? '❤️' : '🤍';
    ctx.fillText(s, 14, 78);

    if (combo >= 2) {
      ctx.save();
      ctx.textAlign = 'right';
      ctx.font = '900 22px "Segoe UI", sans-serif';
      ctx.lineWidth = 5; ctx.strokeStyle = '#090b10';
      ctx.strokeText(`${combo} COMBO!`, w - 16, 82);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(`${combo} COMBO!`, w - 16, 82);
      ctx.restore();
    }

    const activeDot = Math.floor(Math.max(0, beat)) % 4;
    const dotY = h - 26;
    for (let i = 0; i < 4; i++) {
      const dx = w / 2 - 48 + i * 32;
      const isNow = i === activeDot;
      ctx.beginPath(); ctx.arc(dx, dotY, isNow ? 8.5 : 5, 0, Math.PI * 2);
      ctx.fillStyle = isNow ? '#f59e0b' : 'rgba(255,255,255,0.28)';
      ctx.fill();
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
