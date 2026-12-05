/**
 * IInputAdapter Implementation: Full 10-Gesture Touch + Mouse + Keyboard Engine
 * Supports both Browser DOM Pointer/Keyboard AND WeChat Mini Game Touch streams!
 *
 * Normalized Action Payloads emitted to GameEngine:
 *   - phase: 'DOWN' | 'UP' | 'SWIPE_LEFT' | 'SWIPE_RIGHT' | 'SWIPE_UP' | 'SWIPE_DOWN' | 'SCRUB'
 *   - nx, ny: normalized 0..1 coordinates
 *   - side: 'LEFT' | 'RIGHT' | 'CENTER'
 *   - gridCell: 0..3 or -1
 *   - multiTouch: boolean
 */

export class UnifiedInputAdapter {
  constructor(canvas, onAction, isWeChat = false) {
    this.canvas = canvas;
    this.onAction = onAction;
    this.isWeChat = isWeChat;

    this.activePointers = new Map(); // id -> { startX, startY, lastX, lastY, swiped, scrubAcc }
    this.isChargingSlam = false;

    if (!isWeChat) {
      this._bindBrowserEvents();
    }
  }

  /**
   * Public touch bridge for WeChat Mini Game runtime (wx.onTouchStart/Move/End)
   */
  feedExternalTouch(type, id, nx, ny, totalTouches = 1) {
    if (type === 'start') {
      this._onPointerDown(id, nx, ny, totalTouches >= 2);
    } else if (type === 'move') {
      this._onPointerMove(id, nx, ny);
    } else {
      this._onPointerUp(id, nx, ny);
    }
  }

  _getNormalizedCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      nx: Math.max(0, Math.min(1, (clientX - rect.left) / (rect.width || 1))),
      ny: Math.max(0, Math.min(1, (clientY - rect.top) / (rect.height || 1))),
    };
  }

  _onPointerDown(id, nx, ny, multiTouch = false) {
    this.activePointers.set(id, {
      startX: nx,
      startY: ny,
      lastX: nx,
      lastY: ny,
      swiped: false,
      scrubAcc: 0,
      lastDirX: 0,
    });
    this.isChargingSlam = true;
    const side = nx < 0.5 ? 'LEFT' : 'RIGHT';
    const gridCell = (ny < 0.52 ? 0 : 2) + (nx < 0.5 ? 0 : 1);
    this.onAction({
      phase: 'DOWN',
      nx,
      ny,
      side,
      gridCell,
      multiTouch: multiTouch || this.activePointers.size >= 2,
    });
  }

  _onPointerMove(id, nx, ny) {
    const p = this.activePointers.get(id);
    if (!p) return;

    const dxTotal = nx - p.startX;
    const dyTotal = ny - p.startY;
    const dxStep = nx - p.lastX;
    const dyStep = ny - p.lastY;
    const stepDist = Math.hypot(dxStep, dyStep);
    p.lastX = nx;
    p.lastY = ny;

    // 1. Directional Swipe detection (for SLAP left/right, THROW up, SLAM down)
    if (!p.swiped && Math.hypot(dxTotal, dyTotal) > 0.085) {
      p.swiped = true;
      if (Math.abs(dxTotal) >= Math.abs(dyTotal)) {
        this.onAction({
          phase: dxTotal < 0 ? 'SWIPE_LEFT' : 'SWIPE_RIGHT',
          nx,
          ny,
          side: dxTotal < 0 ? 'LEFT' : 'RIGHT',
          gridCell: -1,
        });
      } else {
        this.onAction({
          phase: dyTotal < 0 ? 'SWIPE_UP' : 'SWIPE_DOWN',
          nx,
          ny,
          side: 'CENTER',
          gridCell: -1,
        });
      }
    }

    // 2. Continuous Scrub / Shake detection (for SHAKE FINGER & WIPE FOG/INK!)
    p.scrubAcc += stepDist;
    const dirX = Math.abs(dxStep) > 0.008 ? Math.sign(dxStep) : p.lastDirX;
    const reversed = p.lastDirX !== 0 && dirX !== 0 && dirX !== p.lastDirX;
    if (p.scrubAcc > 0.14 || (reversed && p.scrubAcc > 0.06)) {
      p.scrubAcc = 0;
      p.lastDirX = dirX;
      this.onAction({
        phase: 'SCRUB',
        nx,
        ny,
        side: dirX < 0 ? 'LEFT' : 'RIGHT',
        gridCell: -1,
      });
    } else if (dirX !== 0) {
      p.lastDirX = dirX;
    }
  }

  _onPointerUp(id, nx, ny) {
    if (!this.activePointers.has(id)) return;
    this.activePointers.delete(id);
    if (this.isChargingSlam && this.activePointers.size === 0) {
      this.isChargingSlam = false;
      this.onAction({
        phase: 'UP',
        nx,
        ny,
        side: nx < 0.5 ? 'LEFT' : 'RIGHT',
        gridCell: -1,
      });
    }
  }

  _bindBrowserEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const { nx, ny } = this._getNormalizedCoords(e.clientX, e.clientY);
      this._onPointerDown(e.pointerId, nx, ny, false);
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      const { nx, ny } = this._getNormalizedCoords(e.clientX, e.clientY);
      this._onPointerMove(e.pointerId, nx, ny);
    });

    const handleUp = (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      const { nx, ny } = this._getNormalizedCoords(e.clientX, e.clientY);
      this._onPointerUp(e.pointerId, nx, ny);
    };

    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);

    // Rich arcade-style Keyboard mapping for crisp desktop playtesting
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const navKeys = [
        'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
        'KeyZ', 'KeyX', 'KeyA', 'KeyD', 'KeyW', 'KeyS',
        'Digit1', 'Digit2', 'Digit3', 'Digit4',
      ];
      if (navKeys.includes(e.code)) e.preventDefault();

      if (e.code === 'Space' || e.code === 'Enter') {
        this.isChargingSlam = true;
        this.onAction({ phase: 'DOWN', nx: 0.5, ny: 0.5, side: 'CENTER', gridCell: -1, key: 'SPACE' });
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyZ') {
        this.onAction({ phase: 'DOWN', nx: 0.25, ny: 0.55, side: 'LEFT', gridCell: 0, key: 'LEFT' });
        this.onAction({ phase: 'SWIPE_LEFT', nx: 0.25, ny: 0.55, side: 'LEFT', gridCell: -1, key: 'LEFT' });
        this.onAction({ phase: 'SCRUB', nx: 0.25, ny: 0.55, side: 'LEFT', gridCell: -1, key: 'LEFT' });
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'KeyX') {
        this.onAction({ phase: 'DOWN', nx: 0.75, ny: 0.55, side: 'RIGHT', gridCell: 1, key: 'RIGHT' });
        this.onAction({ phase: 'SWIPE_RIGHT', nx: 0.75, ny: 0.55, side: 'RIGHT', gridCell: -1, key: 'RIGHT' });
        this.onAction({ phase: 'SCRUB', nx: 0.75, ny: 0.55, side: 'RIGHT', gridCell: -1, key: 'RIGHT' });
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        this.onAction({ phase: 'SWIPE_UP', nx: 0.5, ny: 0.3, side: 'CENTER', gridCell: -1, key: 'UP' });
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        this.onAction({ phase: 'SWIPE_DOWN', nx: 0.5, ny: 0.75, side: 'CENTER', gridCell: -1, key: 'DOWN' });
      } else if (e.code === 'Digit1') {
        this.onAction({ phase: 'DOWN', nx: 0.25, ny: 0.35, side: 'LEFT', gridCell: 0 });
      } else if (e.code === 'Digit2') {
        this.onAction({ phase: 'DOWN', nx: 0.75, ny: 0.35, side: 'RIGHT', gridCell: 1 });
      } else if (e.code === 'Digit3') {
        this.onAction({ phase: 'DOWN', nx: 0.25, ny: 0.7, side: 'LEFT', gridCell: 2 });
      } else if (e.code === 'Digit4') {
        this.onAction({ phase: 'DOWN', nx: 0.75, ny: 0.7, side: 'RIGHT', gridCell: 3 });
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        if (this.isChargingSlam) {
          this.isChargingSlam = false;
          this.onAction({ phase: 'UP', nx: 0.5, ny: 0.5, side: 'CENTER', gridCell: -1, key: 'SPACE' });
        }
      }
    });
  }
}
