/**
 * TEST 2 — Realistic Photo-Physics Destruction Engine (100% Canvas 2D, Browser + WeChat Safe!)
 *
 * Features:
 *  - Supports player-uploaded local photos (cropped circle/square head or region) + 3 high-detail realistic presets (Person / Pet / House)
 *  - Zero cartoonish flat vectors: moody studio vignette lighting, concrete backdrop, beveled tempered-glass cracks,
 *    multiply-blended realistic bruising, local impact strip-mesh pixel deformation, RGB chromatic aberration flash,
 *    volumetric dust/smoke, and PHYSICAL CLIPPED PHOTO SHARDS literally breaking off & flying under gravity!
 *  - Supports ALL 12 game strike modes (SLAP, PUNCH, SLAM, KNOCK, WALK, CLAP, POINT, THROW, SHAKE, WIPE, JUMP_DUCK, DODGE) + ALL_COMBO!
 */

function makeOffscreenCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  if (typeof wx !== 'undefined' && typeof wx.createCanvas === 'function') {
    const c = wx.createCanvas();
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Deterministic pseudo-random for rich micro-textures
function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Generates high-detail realistic painterly studio presets (320x320) so players can test immediately
 * even before uploading a local photo, or switch between Person / Pet / House!
 */
export function createRealisticPresetCanvas(subjectType = 'PERSON', size = 320) {
  const c = makeOffscreenCanvas(size, size);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rng = seededRand(subjectType === 'PET' ? 409 : subjectType === 'HOUSE' ? 911 : 137);

  if (subjectType === 'ALARM') {
    // Realistic Brushed Stainless-Steel Twin-Bell Monday 07:00 Alarm Clock under harsh spotlight!
    const bg = ctx.createRadialGradient(size * 0.45, size * 0.35, 16, size / 2, size / 2, size * 0.72);
    bg.addColorStop(0, '#3B2828'); bg.addColorStop(0.6, '#1A161A'); bg.addColorStop(1, '#0A090C');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size);
    const cx = size / 2, cy = size * 0.56;
    // Metallic legs & twin chrome bells
    ctx.strokeStyle = '#9CA3AF'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 56, cy + 72); ctx.lineTo(cx - 78, cy + 104); ctx.moveTo(cx + 56, cy + 72); ctx.lineTo(cx + 78, cy + 104); ctx.stroke();
    for (const dir of [-1, 1]) {
      ctx.save(); ctx.translate(cx + dir * 72, cy - 78); ctx.rotate(dir * 0.52);
      const bellG = ctx.createLinearGradient(-34, -22, 34, 22);
      bellG.addColorStop(0, '#E5E7EB'); bellG.addColorStop(0.45, '#DC2626'); bellG.addColorStop(1, '#450A0A');
      ctx.fillStyle = bellG;
      ctx.beginPath(); ctx.arc(0, 0, 38, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // Outer crimson steel casing + chrome bezel
    const rimG = ctx.createLinearGradient(cx - 102, cy - 102, cx + 102, cy + 102);
    rimG.addColorStop(0, '#EF4444'); rimG.addColorStop(0.5, '#991B1B'); rimG.addColorStop(1, '#3B0808');
    ctx.fillStyle = rimG; ctx.beginPath(); ctx.arc(cx, cy, 102, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#D1D5DB'; ctx.lineWidth = 7; ctx.stroke();
    // Glossy off-white dial face + tick marks + glowing digital 07:00 MON readout!
    const dialG = ctx.createRadialGradient(cx - 24, cy - 24, 12, cx, cy, 92);
    dialG.addColorStop(0, '#FFFFFF'); dialG.addColorStop(0.75, '#E5E7EB'); dialG.addColorStop(1, '#9CA3AF');
    ctx.fillStyle = dialG; ctx.beginPath(); ctx.arc(cx, cy, 88, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      ctx.strokeStyle = '#1F2937'; ctx.lineWidth = i % 3 === 0 ? 4 : 2;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70); ctx.lineTo(cx + Math.cos(a) * 82, cy + Math.sin(a) * 82); ctx.stroke();
    }
    // Red digital LED banner inside dial
    ctx.fillStyle = '#111827'; rr(ctx, cx - 56, cy + 14, 112, 32, 6); ctx.fill();
    ctx.fillStyle = '#EF4444'; ctx.font = '900 18px monospace'; ctx.textAlign = 'center';
    ctx.fillText('07:00 周一', cx, cy + 36);
    // Clock hands pointing to 7:00
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 58); ctx.moveTo(cx, cy); ctx.lineTo(cx - 34, cy + 22); ctx.stroke();
    ctx.fillStyle = '#DC2626'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
  } else if (subjectType === 'WORK_POPUP') {
    // Realistic Glowing Office Monitor flooded with 99+ Urgent Overtime Popups!
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, '#111827'); bg.addColorStop(1, '#05070B');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size);
    // Monitor aluminum stand & dark bezel
    ctx.fillStyle = '#4B5563'; ctx.fillRect(size / 2 - 22, 246, 44, 42);
    ctx.fillStyle = '#6B7280'; rr(ctx, size / 2 - 64, 282, 128, 12, 6); ctx.fill();
    ctx.fillStyle = '#1F2937'; ctx.strokeStyle = '#4B5563'; ctx.lineWidth = 5;
    rr(ctx, 20, 32, size - 40, 218, 12); ctx.fill(); ctx.stroke();
    // Harsh blue-screen / red alert desktop glow
    const scrG = ctx.createLinearGradient(30, 42, size - 30, 236);
    scrG.addColorStop(0, '#1D4ED8'); scrG.addColorStop(1, '#0F172A');
    ctx.fillStyle = scrG; ctx.fillRect(30, 42, size - 60, 196);
    // Stacked realistic OS alert dialogs!
    const drawDialog = (x, y, title, body, red) => {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 14;
      ctx.fillStyle = '#F3F4F6'; rr(ctx, x, y, 204, 82, 8); ctx.fill();
      ctx.restore();
      ctx.fillStyle = red ? '#DC2626' : '#2563EB';
      rr(ctx, x, y, 204, 24, 6); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 12px "PingFang SC", sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(title, x + 10, y + 16);
      ctx.fillStyle = '#111827'; ctx.font = '800 13px "PingFang SC", sans-serif';
      ctx.fillText(body, x + 12, y + 52);
      ctx.fillStyle = '#EF4444'; ctx.font = '900 11px "PingFang SC", sans-serif';
      ctx.fillText('[立即加班]   [收到!]', x + 12, y + 72);
    };
    drawDialog(38, 52, '💬 工作群 (99+ 未读)', '方案再改第 12 版，今晚交!', false);
    drawDialog(72, 118, '🚨 紧急周末加班通知', '周六早上 8:30 全员开会!', true);
  } else if (subjectType === 'TRAFFIC') {
    // Rain-Wet Night Windshield POV staring at endless crimson Traffic Jam brake lights!
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, '#070B14'); bg.addColorStop(0.45, '#171C28'); bg.addColorStop(1, '#0B0D12');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size);
    // Distant city bokeh & red brake light glare reflections on wet asphalt
    for (let row = 0; row < 4; row++) {
      const y = 116 + row * 46;
      const carW = 64 + row * 38;
      const carH = 34 + row * 16;
      const cx = size / 2 + (row % 2 === 0 ? -18 : 14);
      ctx.fillStyle = '#1F2430'; ctx.strokeStyle = '#374151'; ctx.lineWidth = 2;
      rr(ctx, cx - carW / 2, y, carW, carH, 8); ctx.fill(); ctx.stroke();
      // Blazing red LED tail lights + wet road halo!
      for (const dir of [-1, 1]) {
        const lx = cx + dir * (carW * 0.36);
        const ly = y + carH * 0.56;
        const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 26 + row * 8);
        glow.addColorStop(0, 'rgba(255, 45, 65, 0.95)'); glow.addColorStop(0.35, 'rgba(220, 38, 38, 0.45)'); glow.addColorStop(1, 'rgba(220,38,38,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, 26 + row * 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FEF2F2'; ctx.fillRect(lx - 8, ly - 3, 16, 6);
      }
    }
    // Red traffic signal & horn sign
    ctx.fillStyle = '#111827'; rr(ctx, size / 2 - 46, 22, 92, 34, 8); ctx.fill();
    ctx.fillStyle = '#EF4444'; ctx.font = '900 15px "PingFang SC", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🔴 堵车 99分钟', size / 2, 44);
  } else if (subjectType === 'SCALE') {
    // Sleek Tempered-Glass Bathroom Weight Scale displaying painful glowing red "88.8 KG"!
    const bg = ctx.createLinearGradient(0, 0, size, size);
    bg.addColorStop(0, '#334155'); bg.addColorStop(1, '#0F172A');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size);
    const padG = ctx.createLinearGradient(28, 28, size - 28, size - 28);
    padG.addColorStop(0, '#E2E8F0'); padG.addColorStop(0.45, '#94A3B8'); padG.addColorStop(1, '#475569');
    ctx.fillStyle = padG; ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = 4;
    rr(ctx, 30, 30, size - 60, size - 60, 26); ctx.fill(); ctx.stroke();
    // Brushed electrode strips
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    rr(ctx, 52, 130, 56, 132, 10); ctx.fill();
    rr(ctx, size - 108, 130, 56, 132, 10); ctx.fill();
    // Recessed dark LED display panel
    ctx.fillStyle = '#090B0F'; rr(ctx, 62, 54, size - 124, 58, 10); ctx.fill();
    ctx.fillStyle = '#EF4444'; ctx.shadowColor = '#EF4444'; ctx.shadowBlur = 12;
    ctx.font = '900 34px monospace'; ctx.textAlign = 'center';
    ctx.fillText('88.8 KG', size / 2, 94);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1E293B'; ctx.font = '900 14px "PingFang SC", sans-serif';
    ctx.fillText('⚠️ 昨夜奶茶已精准入账', size / 2, 276);
  } else if (subjectType === 'EXAM') {
    // Realistic Paper Credit Card Bill / Red-Stamped Report under warm desk lamp!
    ctx.fillStyle = '#1E1B18'; ctx.fillRect(0, 0, size, size);
    ctx.save(); ctx.translate(size / 2, size / 2); ctx.rotate(-0.04);
    const paperG = ctx.createLinearGradient(-115, -135, 115, 135);
    paperG.addColorStop(0, '#FAF8F5'); paperG.addColorStop(1, '#DDD6C7');
    ctx.fillStyle = paperG; ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 22;
    ctx.fillRect(-114, -134, 228, 268);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#111827'; ctx.font = '900 20px "PingFang SC", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('本月账单明细', 0, -92);
    ctx.fillStyle = '#4B5563'; ctx.font = '700 13px "PingFang SC", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('• 外卖奶茶续命 ....... ¥1,280', -92, -52);
    ctx.fillText('• 冲动剁手快递 ....... ¥3,899', -92, -22);
    ctx.fillText('• 房租水电账单 ....... ¥4,820', -92, 8);
    ctx.strokeStyle = '#9CA3AF'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-94, 28); ctx.lineTo(94, 28); ctx.stroke();
    ctx.fillStyle = '#DC2626'; ctx.font = '900 28px monospace'; ctx.textAlign = 'center';
    ctx.fillText('合计 ¥9,999', 0, 70);
    // Bold crimson stamp
    ctx.rotate(-0.22);
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.85)'; ctx.lineWidth = 4;
    rr(ctx, -64, 72, 128, 36, 6); ctx.stroke();
    ctx.fillStyle = 'rgba(220, 38, 38, 0.85)'; ctx.font = '900 18px "PingFang SC", sans-serif';
    ctx.fillText('已出账 · 立刻还!', 0, 96);
    ctx.restore();
  } else if (subjectType === 'HOUSE') {
    // Realistic Architectural Brick & Glass Facade under dramatic dusk sky!
    const sky = ctx.createLinearGradient(0, 0, 0, size * 0.55);
    sky.addColorStop(0, '#1B2838');
    sky.addColorStop(0.6, '#3B5168');
    sky.addColorStop(1, '#7C8FA0');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, size, size);

    // Subtle atmospheric clouds
    for (let i = 0; i < 6; i++) {
      const cx = rng() * size;
      const cy = 22 + rng() * 68;
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 56 + rng() * 44);
      cg.addColorStop(0, 'rgba(235, 240, 248, 0.22)');
      cg.addColorStop(1, 'rgba(235, 240, 248, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, size, size * 0.5);
    }

    // Ground concrete sidewalk
    const ground = ctx.createLinearGradient(0, size * 0.84, 0, size);
    ground.addColorStop(0, '#44484F');
    ground.addColorStop(1, '#25282D');
    ctx.fillStyle = ground;
    ctx.fillRect(0, size * 0.84, size, size * 0.16);

    // Main two-story concrete & terracotta brick building with directional sunlight
    const bx = 36, by = 82, bw = 248, bh = 192;
    const wallGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    wallGrad.addColorStop(0, '#B58972');
    wallGrad.addColorStop(0.55, '#9A6D57');
    wallGrad.addColorStop(1, '#6D4B3B');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(bx, by, bw, bh);

    // Individual textured brick courses with mortar grooves
    const rows = 20, cols = 10;
    const brickH = bh / rows, brickW = bw / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (brickW * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = bx + col * brickW + offset;
        const y = by + r * brickH;
        const shade = (rng() - 0.5) * 26;
        ctx.fillStyle = `rgba(${150 + shade}, ${94 + shade * 0.7}, ${74 + shade * 0.6}, 0.45)`;
        ctx.fillRect(Math.max(bx, x + 1), y + 1, Math.min(brickW - 2, bx + bw - x - 1), brickH - 2);
      }
      ctx.fillStyle = 'rgba(30,22,18,0.22)';
      ctx.fillRect(bx, by + r * brickH, bw, 1);
    }

    // Pitched slate shingle roof with overhang shadow
    const roofGrad = ctx.createLinearGradient(0, 26, 0, 88);
    roofGrad.addColorStop(0, '#3C4654');
    roofGrad.addColorStop(1, '#1E242C');
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.moveTo(20, 86);
    ctx.lineTo(size / 2, 24);
    ctx.lineTo(size - 20, 86);
    ctx.closePath();
    ctx.fill();
    // Shingle lines
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    for (let ry = 38; ry < 84; ry += 10) {
      ctx.beginPath(); ctx.moveTo(26, ry); ctx.lineTo(size - 26, ry); ctx.stroke();
    }
    // Deep roof eaves shadow on masonry
    const eaveShadow = ctx.createLinearGradient(0, 82, 0, 102);
    eaveShadow.addColorStop(0, 'rgba(0,0,0,0.62)');
    eaveShadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = eaveShadow;
    ctx.fillRect(bx, by, bw, 20);

    // Realistic reflective glass windows with curtains, mullions & diagonal specular reflection
    const drawWindow = (wx, wy, ww, wh, warmLit) => {
      ctx.fillStyle = '#2B3038';
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      const wg = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
      if (warmLit) {
        wg.addColorStop(0, '#F5C478');
        wg.addColorStop(0.55, '#C48440');
        wg.addColorStop(1, '#583A22');
      } else {
        wg.addColorStop(0, '#7AA0BA');
        wg.addColorStop(0.5, '#3E5A70');
        wg.addColorStop(1, '#1E2D3A');
      }
      ctx.fillStyle = wg;
      ctx.fillRect(wx, wy, ww, wh);
      // Specular sky reflection streak
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(wx + 4, wy + wh); ctx.lineTo(wx + ww * 0.48, wy);
      ctx.lineTo(wx + ww * 0.68, wy); ctx.lineTo(wx + ww * 0.24, wy + wh);
      ctx.closePath(); ctx.fill();
      // Window frame mullions & sill
      ctx.strokeStyle = '#D8DCE2'; ctx.lineWidth = 3;
      ctx.strokeRect(wx, wy, ww, wh);
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.moveTo(wx, wy + wh * 0.5); ctx.lineTo(wx + ww, wy + wh * 0.5);
      ctx.stroke();
      ctx.fillStyle = '#CFD4DC';
      ctx.fillRect(wx - 6, wy + wh + 2, ww + 12, 6);
    };
    drawWindow(62, 108, 62, 56, true);
    drawWindow(196, 108, 62, 56, false);
    drawWindow(62, 192, 62, 56, false);
    drawWindow(196, 192, 62, 56, true);

    // Heavy oak front door with brass handle
    const doorG = ctx.createLinearGradient(136, 186, 184, 274);
    doorG.addColorStop(0, '#593A27');
    doorG.addColorStop(1, '#321F14');
    ctx.fillStyle = doorG;
    ctx.fillRect(138, 188, 44, 86);
    ctx.strokeStyle = '#24140B'; ctx.lineWidth = 3;
    ctx.strokeRect(138, 188, 44, 86);
    ctx.fillStyle = '#E6C27A';
    ctx.beginPath(); ctx.arc(174, 232, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (subjectType === 'PET') {
    // Realistic Studio Bokeh Pet Portrait (Fluffy Golden Shiba/Retriever with glossy eyes & wet nose!)
    const bg = ctx.createRadialGradient(size * 0.5, size * 0.42, 24, size * 0.5, size * 0.5, size * 0.72);
    bg.addColorStop(0, '#596B61');
    bg.addColorStop(0.6, '#2F3B36');
    bg.addColorStop(1, '#151B18');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Soft out-of-focus bokeh circles
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(255, 242, 200, ${0.05 + rng() * 0.08})`;
      ctx.beginPath(); ctx.arc(rng() * size, rng() * size, 12 + rng() * 28, 0, Math.PI * 2); ctx.fill();
    }

    const cx = size / 2, cy = size * 0.54;
    // Neck & chest fur silhouette
    const chestG = ctx.createRadialGradient(cx, cy + 88, 12, cx, cy + 95, 110);
    chestG.addColorStop(0, '#FAF0DF');
    chestG.addColorStop(0.6, '#D69F63');
    chestG.addColorStop(1, '#84552B');
    ctx.fillStyle = chestG;
    ctx.beginPath(); ctx.ellipse(cx, cy + 98, 96, 72, 0, 0, Math.PI * 2); ctx.fill();

    // Pointed triangular Shiba ears with realistic depth shadow
    const drawEar = (dir) => {
      ctx.save();
      ctx.translate(cx + dir * 64, cy - 72);
      ctx.rotate(dir * 0.28);
      const eg = ctx.createLinearGradient(0, -48, 0, 32);
      eg.addColorStop(0, '#A96B36');
      eg.addColorStop(1, '#D79D61');
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.moveTo(0, -52); ctx.quadraticCurveTo(dir * 38, -6, dir * 24, 34); ctx.quadraticCurveTo(-dir * 12, 28, -dir * 26, 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E8C5B0';
      ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(dir * 16, 18); ctx.lineTo(-dir * 14, 14); ctx.closePath(); ctx.fill();
      ctx.restore();
    };
    drawEar(-1); drawEar(1);

    // Sculpted dog head with warm rim light & soft cheek shading
    const headG = ctx.createRadialGradient(cx - 24, cy - 32, 16, cx, cy, 108);
    headG.addColorStop(0, '#F0BA7A');
    headG.addColorStop(0.55, '#CF8B48');
    headG.addColorStop(0.88, '#9A5E2B');
    headG.addColorStop(1, '#683B18');
    ctx.fillStyle = headG;
    ctx.beginPath(); ctx.ellipse(cx, cy - 6, 98, 86, 0, 0, Math.PI * 2); ctx.fill();

    // Cream muzzle & cheek fur markings
    const muzG = ctx.createRadialGradient(cx, cy + 20, 8, cx, cy + 26, 68);
    muzG.addColorStop(0, '#FFF8EE');
    muzG.addColorStop(0.7, '#EFE0CA');
    muzG.addColorStop(1, 'rgba(207, 139, 72, 0)');
    ctx.fillStyle = muzG;
    ctx.beginPath(); ctx.ellipse(cx, cy + 26, 72, 50, 0, 0, Math.PI * 2); ctx.fill();

    // Realistic fine fur strokes radiating around face!
    ctx.lineCap = 'round';
    for (let i = 0; i < 420; i++) {
      const a = rng() * Math.PI * 2;
      const rad = 28 + rng() * 72;
      const fx = cx + Math.cos(a) * rad;
      const fy = cy - 4 + Math.sin(a) * rad * 0.86;
      const len = 6 + rng() * 9;
      ctx.strokeStyle = fy > cy + 6 && Math.abs(fx - cx) < 58
        ? `rgba(255, 247, 232, ${0.18 + rng() * 0.22})`
        : `rgba(${120 + rng() * 90}, ${72 + rng() * 60}, ${34 + rng() * 30}, ${0.18 + rng() * 0.22})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(a) * len, fy + Math.sin(a) * len);
      ctx.stroke();
    }

    // Glossy realistic canine eyes with dark brown iris & twin window catchlights
    const drawPetEye = (ex, ey) => {
      ctx.fillStyle = 'rgba(42, 22, 10, 0.45)';
      ctx.beginPath(); ctx.ellipse(ex, ey, 16, 14, 0, 0, Math.PI * 2); ctx.fill();
      const ig = ctx.createRadialGradient(ex - 2, ey - 3, 2, ex, ey, 13);
      ig.addColorStop(0, '#5C3418');
      ig.addColorStop(0.65, '#2A1408');
      ig.addColorStop(1, '#0F0703');
      ctx.fillStyle = ig;
      ctx.beginPath(); ctx.arc(ex, ey, 12.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath(); ctx.ellipse(ex - 4, ey - 4, 3.8, 2.8, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.arc(ex + 4, ey + 3, 1.8, 0, Math.PI * 2); ctx.fill();
    };
    drawPetEye(cx - 38, cy - 16);
    drawPetEye(cx + 38, cy - 16);

    // Wet leather black nose with specular shine & nostrils
    const noseG = ctx.createRadialGradient(cx - 4, cy + 12, 3, cx, cy + 18, 22);
    noseG.addColorStop(0, '#545860');
    noseG.addColorStop(0.45, '#1D1F24');
    noseG.addColorStop(1, '#08090B');
    ctx.fillStyle = noseG;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy + 10);
    ctx.quadraticCurveTo(cx, cy + 2, cx + 20, cy + 10);
    ctx.quadraticCurveTo(cx + 18, cy + 28, cx, cy + 31);
    ctx.quadraticCurveTo(cx - 18, cy + 28, cx - 20, cy + 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath(); ctx.ellipse(cx - 5, cy + 10, 7, 3, -0.15, 0, Math.PI * 2); ctx.fill();

    // Subtle mouth cleft
    ctx.strokeStyle = '#3B2518'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 31); ctx.lineTo(cx, cy + 43);
    ctx.moveTo(cx, cy + 43); ctx.quadraticCurveTo(cx - 14, cy + 50, cx - 24, cy + 42);
    ctx.moveTo(cx, cy + 43); ctx.quadraticCurveTo(cx + 14, cy + 50, cx + 24, cy + 42);
    ctx.stroke();
  } else {
    // Realistic Studio Portrait Bust (Dramatic Rembrandt lighting, realistic skin shading, NOT cartoon!)
    const bg = ctx.createRadialGradient(size * 0.42, size * 0.36, 18, size * 0.5, size * 0.5, size * 0.72);
    bg.addColorStop(0, '#4A5568');
    bg.addColorStop(0.55, '#252C38');
    bg.addColorStop(1, '#10141B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    const cx = size / 2, cy = size * 0.48;

    // Tailored dark charcoal suit jacket + crisp collared shirt & textured tie
    const suitG = ctx.createLinearGradient(cx - 110, cy + 72, cx + 110, size);
    suitG.addColorStop(0, '#2C3340');
    suitG.addColorStop(0.5, '#1D222C');
    suitG.addColorStop(1, '#0E1117');
    ctx.fillStyle = suitG;
    ctx.beginPath();
    ctx.moveTo(cx - 122, size);
    ctx.quadraticCurveTo(cx - 110, cy + 88, cx - 42, cy + 76);
    ctx.lineTo(cx + 42, cy + 76);
    ctx.quadraticCurveTo(cx + 110, cy + 88, cx + 122, size);
    ctx.closePath(); ctx.fill();

    // White shirt V-collar & burgundy silk tie
    ctx.fillStyle = '#E6E9EF';
    ctx.beginPath(); ctx.moveTo(cx - 32, cy + 76); ctx.lineTo(cx, cy + 148); ctx.lineTo(cx + 32, cy + 76); ctx.closePath(); ctx.fill();
    const tieG = ctx.createLinearGradient(cx, cy + 84, cx, size);
    tieG.addColorStop(0, '#8E1F32');
    tieG.addColorStop(1, '#4C0E18');
    ctx.fillStyle = tieG;
    ctx.beginPath(); ctx.moveTo(cx - 10, cy + 86); ctx.lineTo(cx + 10, cy + 86); ctx.lineTo(cx + 14, size); ctx.lineTo(cx - 14, size); ctx.closePath(); ctx.fill();

    // Neck with realistic jaw cast shadow
    const neckG = ctx.createLinearGradient(cx - 28, cy + 44, cx + 28, cy + 92);
    neckG.addColorStop(0, '#D4A080');
    neckG.addColorStop(1, '#9E6E52');
    ctx.fillStyle = neckG;
    ctx.fillRect(cx - 26, cy + 44, 52, 48);
    ctx.fillStyle = 'rgba(42, 20, 14, 0.45)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 56, 30, 18, 0, 0, Math.PI * 2); ctx.fill();

    // Ears with warm subsurface rim light
    ctx.fillStyle = '#C99374';
    ctx.beginPath(); ctx.ellipse(cx - 72, cy - 2, 13, 24, -0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#A87356';
    ctx.beginPath(); ctx.ellipse(cx + 72, cy - 2, 13, 24, 0.1, 0, Math.PI * 2); ctx.fill();

    // Sculpted realistic face with Rembrandt light (lit upper-left, shaded right cheek)
    const faceG = ctx.createRadialGradient(cx - 24, cy - 30, 14, cx + 6, cy + 4, 102);
    faceG.addColorStop(0, '#F3CEB4');
    faceG.addColorStop(0.45, '#DFAD8C');
    faceG.addColorStop(0.82, '#B98162');
    faceG.addColorStop(1, '#85553E');
    ctx.fillStyle = faceG;
    ctx.beginPath();
    ctx.moveTo(cx - 68, cy - 28);
    ctx.quadraticCurveTo(cx - 70, cy + 42, cx - 28, cy + 68);
    ctx.quadraticCurveTo(cx, cy + 80, cx + 28, cy + 68);
    ctx.quadraticCurveTo(cx + 70, cy + 42, cx + 68, cy - 28);
    ctx.quadraticCurveTo(cx + 66, cy - 92, cx, cy - 94);
    ctx.quadraticCurveTo(cx - 66, cy - 92, cx - 68, cy - 28);
    ctx.closePath();
    ctx.fill();

    // Cheekbone warm blush + brow ridge & eye socket ambient occlusion
    ctx.fillStyle = 'rgba(176, 84, 68, 0.14)';
    ctx.beginPath(); ctx.ellipse(cx - 38, cy + 16, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 38, cy + 16, 22, 14, 0, 0, Math.PI * 2); ctx.fill();

    // Styled textured dark hair with specular sheen
    const hairG = ctx.createLinearGradient(cx - 68, cy - 110, cx + 70, cy - 22);
    hairG.addColorStop(0, '#3B3635');
    hairG.addColorStop(0.45, '#1D1B1C');
    hairG.addColorStop(1, '#0E0D0E');
    ctx.fillStyle = hairG;
    ctx.beginPath();
    ctx.moveTo(cx - 72, cy - 18);
    ctx.quadraticCurveTo(cx - 78, cy - 96, cx - 12, cy - 108);
    ctx.quadraticCurveTo(cx + 76, cy - 114, cx + 74, cy - 20);
    ctx.quadraticCurveTo(cx + 58, cy - 58, cx + 26, cy - 64);
    ctx.quadraticCurveTo(cx - 26, cy - 56, cx - 58, cy - 42);
    ctx.closePath();
    ctx.fill();
    // Hair highlight strands
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - 48 + i * 6, cy - 82 - (i % 3) * 4);
      ctx.quadraticCurveTo(cx - 24 + i * 5, cy - 94, cx + 8 + i * 3, cy - 78);
      ctx.stroke();
    }

    // Realistic sculpted nose bridge + tip shadow + nostrils
    const noseShadow = ctx.createLinearGradient(cx, cy - 16, cx + 16, cy + 18);
    noseShadow.addColorStop(0, 'rgba(110, 62, 42, 0.34)');
    noseShadow.addColorStop(1, 'rgba(110, 62, 42, 0)');
    ctx.fillStyle = noseShadow;
    ctx.beginPath(); ctx.moveTo(cx, cy - 16); ctx.lineTo(cx + 14, cy + 18); ctx.lineTo(cx - 2, cy + 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255, 232, 212, 0.42)';
    ctx.beginPath(); ctx.ellipse(cx - 3, cy + 12, 5, 7, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(84, 42, 28, 0.55)';
    ctx.beginPath(); ctx.ellipse(cx - 9, cy + 21, 4.5, 2.5, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 9, cy + 21, 4.5, 2.5, -0.2, 0, Math.PI * 2); ctx.fill();

    // Realistic almond eyes with sclera shading, dark iris, upper lashline & brows
    const drawRealEye = (ex, ey, dir) => {
      // Socket shadow
      ctx.fillStyle = 'rgba(92, 52, 38, 0.25)';
      ctx.beginPath(); ctx.ellipse(ex, ey - 2, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
      // Eyebrow (slightly cocky smug arch!)
      ctx.strokeStyle = '#231D1B'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - dir * 18, ey - 18);
      ctx.quadraticCurveTo(ex, ey - 26 - (dir > 0 ? 4 : 0), ex + dir * 18, ey - 16);
      ctx.stroke();
      // Sclera
      ctx.fillStyle = '#EFECE9';
      ctx.beginPath();
      ctx.moveTo(ex - 16, ey);
      ctx.quadraticCurveTo(ex, ey - 11, ex + 16, ey);
      ctx.quadraticCurveTo(ex, ey + 9, ex - 16, ey);
      ctx.fill();
      // Iris + Pupil + Specular catchlight
      ctx.fillStyle = '#362319';
      ctx.beginPath(); ctx.arc(ex, ey, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0D0806';
      ctx.beginPath(); ctx.arc(ex, ey, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(ex - 2.2, ey - 2.2, 1.8, 0, Math.PI * 2); ctx.fill();
      // Upper eyelid crease & lashline
      ctx.strokeStyle = '#2B1B14'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(ex - 16, ey); ctx.quadraticCurveTo(ex, ey - 11, ex + 16, ey); ctx.stroke();
    };
    drawRealEye(cx - 29, cy - 14, -1);
    drawRealEye(cx + 29, cy - 14, 1);

    // Realistic smug lips with lip-line shadow & subtle lower-lip sheen
    ctx.fillStyle = '#B86B5E';
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 41);
    ctx.quadraticCurveTo(cx - 6, cy + 35, cx, cy + 38);
    ctx.quadraticCurveTo(cx + 6, cy + 35, cx + 22, cy + 38);
    ctx.quadraticCurveTo(cx + 4, cy + 49, cx - 22, cy + 41);
    ctx.fill();
    ctx.strokeStyle = '#6A332A'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 22, cy + 41); ctx.quadraticCurveTo(cx, cy + 42, cx + 23, cy + 37); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,210,0.38)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 44, 9, 2.2, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Subtle photographic film grain across the whole preset image for real camera feel!
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 650; i++) {
    ctx.fillRect(rng() * size, rng() * size, 1.5, 1.5);
  }
  return c;
}

/**
 * Crops any HTMLImageElement or Canvas into a crisp 320x320 target canvas using normalized crop box { cx, cy, size }.
 */
export function createCroppedPhotoCanvas(sourceImg, crop = { cx: 0.5, cy: 0.45, radius: 0.36 }, outSize = 320) {
  const c = makeOffscreenCanvas(outSize, outSize);
  if (!c || !sourceImg) return null;
  const ctx = c.getContext('2d');
  const sw = sourceImg.naturalWidth || sourceImg.width || 320;
  const sh = sourceImg.naturalHeight || sourceImg.height || 320;
  const baseSide = Math.min(sw, sh);
  const cropSide = Math.max(40, baseSide * (crop.radius || 0.36) * 2);
  let sx = (crop.cx ?? 0.5) * sw - cropSide / 2;
  let sy = (crop.cy ?? 0.45) * sh - cropSide / 2;
  sx = Math.max(0, Math.min(sw - cropSide, sx));
  sy = Math.max(0, Math.min(sh - cropSide, sy));
  ctx.drawImage(sourceImg, sx, sy, cropSide, cropSide, 0, 0, outSize, outSize);
  return c;
}

/**
 * Stateful Realistic Destruction Session attached to a TEST2 playthrough.
 */
export class PhotoDestructionSession {
  constructor(config = {}) {
    this.subjectType = config.subjectType || 'PERSON'; // 'PERSON' | 'PET' | 'HOUSE'
    this.targetLabel = config.targetLabel || '';
    this.cropShape = config.cropShape || (this.subjectType === 'HOUSE' ? 'SQUARE' : 'CIRCLE');
    this.strikeMode = config.strikeMode || 'ALL_COMBO';
    this.weaponId = config.weaponId || 'PAN'; // 'PAN' | 'GLOVE' | 'HAMMER' | 'SLIPPER' | 'EGG_TOMATO' | 'LASER'
    this.size = 320;

    // Source cropped photo canvas (either player upload or realistic preset!)
    this.sourceCanvas = config.sourceCanvas || createRealisticPresetCanvas(this.subjectType, this.size);

    // Persistent accumulated damage overlay canvas (multiply-blended bruises, craters, soot, footprints)
    this.damageCanvas = makeOffscreenCanvas(this.size, this.size);
    this.damageCtx = this.damageCanvas ? this.damageCanvas.getContext('2d') : null;

    // Persistent vibrant wet/opaque surface layer (source-over: runny egg yolk, tomato pulp, tape, laser burns!)
    this.splatCanvas = makeOffscreenCanvas(this.size, this.size);
    this.splatCtx = this.splatCanvas ? this.splatCanvas.getContext('2d') : null;

    // Working copy of photo that literally loses polygonal chunks as shards break off!
    this.intactCanvas = makeOffscreenCanvas(this.size, this.size);
    this.intactCtx = this.intactCanvas ? this.intactCanvas.getContext('2d') : null;
    if (this.intactCtx && this.sourceCanvas) {
      this.intactCtx.drawImage(this.sourceCanvas, 0, 0, this.size, this.size);
    }

    this.lastHitCount = 0;
    this.freeHitCount = 0;
    this.shardsDetached = 0;
    this.cracks = [];
    this.slashes = [];
    this.dents = [];      // { x, y, r, strength, dirX } in 0..320 coords for strip-mesh distortion
    this.shards = [];     // Real clipped polygon shards flying with gravity!
    this.dust = [];       // Volumetric smoke/dust/mist puffs
    this.weaponFx = null; // Active realistic impact silhouette
    this.rgbSplit = 0;
    this.impactRecoilX = 0;
    this.impactRecoilY = 0;
    this.impactTilt = 0;
    this.freeScaleX = 1;
    this.freeScaleY = 1;
    this.freeHitFlash = 0;
    this.shattered = false;
    this.lastRenderTime = 0;
  }

  setWeapon(weaponId) {
    if (weaponId) this.weaponId = weaponId;
  }

  /**
   * Restores the photo to 100% intact for instant "🔄 还原再砸一次" replay in Free Smash mode!
   */
  resetDamage() {
    this.lastHitCount = 0;
    this.freeHitCount = 0;
    this.shardsDetached = 0;
    this.cracks = [];
    this.slashes = [];
    this.dents = [];
    this.shards = [];
    this.dust = [];
    this.weaponFx = null;
    this.shattered = false;
    this.rgbSplit = 0;
    this.impactRecoilX = 0;
    this.impactRecoilY = 0;
    this.impactTilt = 0;
    if (this.damageCtx) this.damageCtx.clearRect(0, 0, this.size, this.size);
    if (this.splatCtx) this.splatCtx.clearRect(0, 0, this.size, this.size);
    if (this.intactCtx && this.sourceCanvas) {
      this.intactCtx.clearRect(0, 0, this.size, this.size);
      this.intactCtx.drawImage(this.sourceCanvas, 0, 0, this.size, this.size);
    }
  }

  /**
   * Instant direct strike for Standalone Free-Smash Sandbox Mode (no beat lock, exact finger hit!)
   */
  triggerDirectStrike({ weaponId, impactNx, impactNy, stageW, stageH, targetMaxHits = 24 }) {
    if (weaponId) this.weaponId = weaponId;
    this.freeHitCount++;
    const dmgRatio = Math.min(1, this.freeHitCount / Math.max(10, targetMaxHits));
    const isHeavy = this.weaponId === 'HAMMER' || this.weaponId === 'BOMB' || this.weaponId === 'PAN';
    this.freeScaleX = isHeavy ? 1.24 : 1.14;
    this.freeScaleY = isHeavy ? 0.80 : 0.88;
    this.freeHitFlash = 1.0;
    const lane = typeof impactNx === 'number' ? (impactNx < 0.45 ? 'LEFT' : impactNx > 0.55 ? 'RIGHT' : 'CENTER') : 'CENTER';
    const gesture = this.weaponId === 'SLIPPER' ? 'SLAP'
      : this.weaponId === 'HAMMER' || this.weaponId === 'BOMB' ? 'SLAM'
      : this.weaponId === 'LASER' ? 'DODGE'
      : 'PUNCH';
    this.applyStrike({
      gesture,
      lane,
      damageRatio: dmgRatio,
      hitCount: this.freeHitCount,
      stageW,
      stageH,
      impactNx,
      impactNy,
    });
    this.lastHitCount = this.freeHitCount;
    return { hitCount: this.freeHitCount, damagePct: Math.min(100, Math.round(dmgRatio * 100)), shattered: this.shattered };
  }

  /**
   * Registers a brand-new rhythmic strike & permanently carves realistic damage into the photo!
   */
  applyStrike({ gesture, lane, damageRatio, hitCount, stageW, stageH, impactNx = null, impactNy = null }) {
    const s = this.size;
    // Use exact player touch/click coordinate inside the photo if provided, else derive realistically from lane!
    let ix = s * (0.34 + Math.random() * 0.32);
    let iy = s * (0.30 + Math.random() * 0.36);
    if (typeof impactNx === 'number' && typeof impactNy === 'number' && impactNx > 0.05 && impactNx < 0.95) {
      const dispSize = 256;
      const sx = impactNx * stageW;
      const sy = impactNy * stageH;
      const relX = (sx - (stageW / 2 - dispSize / 2)) / dispSize;
      const relY = (sy - (stageH * 0.50 - dispSize / 2)) / dispSize;
      if (relX >= 0.08 && relX <= 0.92 && relY >= 0.08 && relY <= 0.92) {
        ix = relX * s;
        iy = relY * s;
      } else if (lane === 'LEFT') {
        ix = s * (0.24 + Math.random() * 0.22);
      } else if (lane === 'RIGHT') {
        ix = s * (0.54 + Math.random() * 0.22);
      }
    } else if (lane === 'LEFT') ix = s * (0.24 + Math.random() * 0.22);
    else if (lane === 'RIGHT') ix = s * (0.54 + Math.random() * 0.22);
    else if (lane === 'UP') iy = s * (0.22 + Math.random() * 0.22);
    else if (lane === 'DOWN') iy = s * (0.54 + Math.random() * 0.24);
    else if (typeof lane === 'number') {
      ix = (lane % 2 === 0 ? 0.32 : 0.68) * s;
      iy = (Math.floor(lane / 2) === 0 ? 0.34 : 0.66) * s;
    }

    const dirX = lane === 'LEFT' ? -1 : lane === 'RIGHT' ? 1 : (Math.random() > 0.5 ? 1 : -1);
    const heavy = gesture === 'SLAM' || gesture === 'WALK' || gesture === 'PUNCH' || this.weaponId === 'HAMMER' || this.weaponId === 'PAN' || this.weaponId === 'BOMB' || damageRatio >= 0.85;

    // Chromatic aberration & physical camera recoil
    this.rgbSplit = heavy ? 1.0 : 0.65;
    this.impactRecoilX = dirX * (heavy ? 18 : 11);
    this.impactRecoilY = gesture === 'SLAM' || gesture === 'JUMP_DUCK' || this.weaponId === 'HAMMER' ? 16 : -6;
    this.impactTilt = dirX * (heavy ? 0.14 : 0.085);

    // Weapon motion-blur visual
    this.weaponFx = {
      gesture,
      weaponId: this.weaponId,
      dirX,
      ix,
      iy,
      life: 1.0,
    };

    // 1. Add persistent local elastic dent / swelling warp point
    this.dents.push({
      x: ix,
      y: iy,
      r: heavy ? 74 : 56,
      strength: heavy ? 11 : 7,
      dirX,
    });
    if (this.dents.length > 10) this.dents.shift();

    // 2. Paint realistic material + weapon-specific permanent marks!
    if (this.damageCtx) {
      this._paintPersistentDamage(this.damageCtx, ix, iy, gesture, dirX, damageRatio);
    }
    if (this.splatCtx) {
      this._paintWeaponSurfaceMark(this.splatCtx, ix, iy, dirX, damageRatio);
    }

    // 3. Add photorealistic beveled glass / concrete spiderweb cracks!
    if (
      this.subjectType === 'HOUSE'
      || this.weaponId === 'HAMMER'
      || this.weaponId === 'PAN'
      || gesture === 'SLAM'
      || gesture === 'THROW'
      || gesture === 'POINT'
      || gesture === 'KNOCK'
      || damageRatio >= 0.25
    ) {
      this._addCrackTree(ix, iy, (this.weaponId === 'HAMMER' || heavy) ? 7 : 4, heavy ? 86 : 56);
    }

    // 4. Diagonal razor slash marks for LASER / DODGE / SHAKE
    if (this.weaponId === 'LASER' || gesture === 'DODGE' || (gesture === 'SHAKE' && Math.random() > 0.4)) {
      const ang = (Math.random() - 0.5) * 1.1 + (dirX > 0 ? -0.55 : 0.55);
      this.slashes.push({ x: ix, y: iy, angle: ang, len: 150 + Math.random() * 90, shift: dirX * 6, isLaser: this.weaponId === 'LASER' });
    }

    // 5. Punch out REAL polygon chunk(s) from the actual uploaded photo & launch as flying physical shards!
    const shouldBreakChunk =
      this.weaponId === 'HAMMER'
      || this.weaponId === 'BOMB'
      || this.weaponId === 'FREEZE'
      || this.weaponId === 'LASER'
      || gesture === 'SLAM'
      || gesture === 'WALK'
      || gesture === 'THROW'
      || gesture === 'DODGE'
      || (this.subjectType === 'HOUSE' && hitCount >= 2)
      || damageRatio >= 0.34;

    if (shouldBreakChunk && !this.shattered) {
      const chunkCount = this.weaponId === 'BOMB' ? 4 : (this.weaponId === 'HAMMER' || gesture === 'SLAM') ? 3 : heavy ? 2 : 1;
      for (let i = 0; i < chunkCount; i++) {
        this._detachPhotoShard(
          ix + (Math.random() - 0.5) * 48,
          iy + (Math.random() - 0.5) * 48,
          heavy ? 30 + Math.random() * 20 : 20 + Math.random() * 14,
          dirX,
          stageW,
          stageH
        );
      }
    }

    // 6. Volumetric dust, debris, sweat mist or fur tufts
    const puffCount = heavy ? 16 : 10;
    for (let i = 0; i < puffCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * (heavy ? 220 : 145);
      this.dust.push({
        x: stageW / 2 + (ix - s / 2) * 0.82,
        y: stageH * 0.50 + (iy - s / 2) * 0.82,
        vx: Math.cos(a) * spd + dirX * 40,
        vy: Math.sin(a) * spd - 45,
        r: this.subjectType === 'HOUSE' ? (10 + Math.random() * 18) : (6 + Math.random() * 12),
        kind: this.subjectType === 'HOUSE'
          ? (i % 3 === 0 ? 'EMBER' : 'SMOKE')
          : this.subjectType === 'PET'
            ? (i % 2 === 0 ? 'FUR' : 'GLASS')
            : (i % 3 === 0 ? 'MIST' : 'GLASS'),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        life: 1,
      });
    }

    // 7. 92%+ Climax: Full Photo Explodes into 20 Real Clipped Voronoi Shards!!
    if (damageRatio >= 0.92 && !this.shattered) {
      this._triggerTotalPhotoShatter(stageW, stageH);
    }
  }

  _paintPersistentDamage(dctx, ix, iy, gesture, dirX, damageRatio) {
    dctx.save();
    if (this.subjectType === 'HOUSE') {
      // Concrete impact crater + soot scorch + rubble dark hole
      const g = dctx.createRadialGradient(ix, iy, 2, ix, iy, 46);
      g.addColorStop(0, 'rgba(18, 16, 15, 0.88)');
      g.addColorStop(0.45, 'rgba(42, 36, 32, 0.58)');
      g.addColorStop(0.8, 'rgba(85, 76, 68, 0.24)');
      g.addColorStop(1, 'rgba(85, 76, 68, 0)');
      dctx.fillStyle = g;
      dctx.beginPath(); dctx.arc(ix, iy, 46, 0, Math.PI * 2); dctx.fill();
    } else if (gesture === 'SLAP') {
      // Realistic flushed slap welt + subtle finger-streak redness
      const g = dctx.createRadialGradient(ix, iy, 4, ix, iy, 48);
      g.addColorStop(0, 'rgba(178, 28, 48, 0.56)');
      g.addColorStop(0.55, 'rgba(205, 58, 76, 0.32)');
      g.addColorStop(1, 'rgba(205, 58, 76, 0)');
      dctx.fillStyle = g;
      dctx.beginPath(); dctx.ellipse(ix, iy, 48, 34, dirX * 0.25, 0, Math.PI * 2); dctx.fill();
      // Subtle finger impact stripes
      dctx.strokeStyle = 'rgba(165, 22, 42, 0.35)';
      dctx.lineWidth = 6; dctx.lineCap = 'round';
      for (let f = -1.5; f <= 1.5; f += 1) {
        dctx.beginPath();
        dctx.moveTo(ix - dirX * 22, iy + f * 10);
        dctx.lineTo(ix + dirX * 20, iy + f * 10 + dirX * 6);
        dctx.stroke();
      }
    } else if (gesture === 'WALK') {
      // Realistic dusty boot-sole footprint stamp!
      dctx.translate(ix, iy);
      dctx.rotate(dirX * 0.32);
      dctx.fillStyle = 'rgba(34, 30, 26, 0.42)';
      rr(dctx, -20, -34, 40, 38, 16); dctx.fill();
      rr(dctx, -15, 10, 30, 22, 8); dctx.fill();
      // Tread grooves
      dctx.strokeStyle = 'rgba(220, 210, 195, 0.25)'; dctx.lineWidth = 2.5;
      for (let ty = -24; ty <= 26; ty += 9) {
        dctx.beginPath(); dctx.moveTo(-16, ty); dctx.lineTo(16, ty); dctx.stroke();
      }
    } else if (gesture === 'WIPE') {
      // Abrasive scuff scratches stripping glossy emulsion
      dctx.strokeStyle = 'rgba(245, 240, 232, 0.48)';
      dctx.lineWidth = 3;
      for (let k = 0; k < 7; k++) {
        const oy = (k - 3) * 7;
        dctx.beginPath();
        dctx.moveTo(ix - 48, iy + oy - 10);
        dctx.lineTo(ix + 48, iy + oy + 10);
        dctx.stroke();
      }
    } else if (gesture === 'THROW') {
      // Splat / impact residue + dark rock crater
      const g = dctx.createRadialGradient(ix, iy, 3, ix, iy, 38);
      g.addColorStop(0, 'rgba(38, 30, 28, 0.62)');
      g.addColorStop(0.5, 'rgba(130, 50, 115, 0.35)');
      g.addColorStop(1, 'rgba(130, 50, 115, 0)');
      dctx.fillStyle = g;
      dctx.beginPath(); dctx.arc(ix, iy, 38, 0, Math.PI * 2); dctx.fill();
    } else {
      // Photorealistic deep multi-layered hematoma bruise (plum-purple core + crimson mid + greenish-yellow halo)
      const rad = 28 + damageRatio * 24;
      const g = dctx.createRadialGradient(ix, iy, 3, ix, iy, rad);
      g.addColorStop(0, 'rgba(62, 18, 86, 0.62)');
      g.addColorStop(0.42, 'rgba(116, 30, 96, 0.45)');
      g.addColorStop(0.75, 'rgba(166, 98, 52, 0.22)');
      g.addColorStop(1, 'rgba(148, 146, 56, 0)');
      dctx.fillStyle = g;
      dctx.beginPath(); dctx.ellipse(ix, iy, rad * 1.12, rad * 0.88, Math.random() * Math.PI, 0, Math.PI * 2); dctx.fill();

      // Subtle glossy swollen skin bump sheen next to bruise
      const sheen = dctx.createRadialGradient(ix - 8, iy - 8, 1, ix - 8, iy - 8, rad * 0.55);
      sheen.addColorStop(0, 'rgba(255, 240, 235, 0.24)');
      sheen.addColorStop(1, 'rgba(255, 240, 235, 0)');
      dctx.fillStyle = sheen;
      dctx.beginPath(); dctx.arc(ix - 8, iy - 8, rad * 0.55, 0, Math.PI * 2); dctx.fill();
    }

    // Add realistic medical adhesive tape strip at mid-high damage for Person/Pet
    if (this.subjectType !== 'HOUSE' && damageRatio >= 0.42 && damageRatio < 0.52) {
      dctx.save();
      dctx.translate(ix, iy);
      dctx.rotate((Math.random() - 0.5) * 0.9);
      dctx.fillStyle = 'rgba(225, 198, 165, 0.88)';
      dctx.strokeStyle = 'rgba(145, 118, 88, 0.7)';
      dctx.lineWidth = 1.5;
      rr(dctx, -26, -9, 52, 18, 5); dctx.fill(); dctx.stroke();
      dctx.fillStyle = 'rgba(245, 236, 224, 0.9)';
      dctx.fillRect(-10, -7, 20, 14);
      dctx.restore();
    }
    dctx.restore();
  }

  /**
   * Paints opaque/glossy wet weapon residues (runny egg yolk, crushed tomato pulp, pan soot ring, slipper tread, laser plasma burn)
   */
  _paintWeaponSurfaceMark(sctx, ix, iy, dirX, damageRatio) {
    sctx.save();
    if (this.weaponId === 'EGG_TOMATO') {
      const isEgg = Math.random() > 0.48;
      if (isEgg) {
        // Glossy translucent runny egg white + vertical drip + intact/burst golden yolk!
        sctx.fillStyle = 'rgba(255, 252, 240, 0.56)';
        sctx.beginPath();
        sctx.ellipse(ix, iy + 8, 38, 28, 0.2, 0, Math.PI * 2);
        sctx.ellipse(ix - 14, iy + 42, 8, 24, 0, 0, Math.PI * 2);
        sctx.ellipse(ix + 16, iy + 36, 6, 19, 0, 0, Math.PI * 2);
        sctx.fill();
        const yg = sctx.createRadialGradient(ix - 5, iy - 5, 2, ix, iy, 19);
        yg.addColorStop(0, '#FEF08A'); yg.addColorStop(0.45, '#F59E0B'); yg.addColorStop(1, '#B45309');
        sctx.fillStyle = yg;
        sctx.beginPath(); sctx.ellipse(ix, iy, 19, 17, 0, 0, Math.PI * 2); sctx.fill();
        // Wet specular crescent glint on yolk
        sctx.fillStyle = 'rgba(255,255,255,0.72)';
        sctx.beginPath(); sctx.ellipse(ix - 6, iy - 6, 6, 3, -0.5, 0, Math.PI * 2); sctx.fill();
      } else {
        // Crushed glossy crimson tomato pulp splatter + tiny pale seeds + vertical juice drip!
        sctx.fillStyle = 'rgba(205, 24, 34, 0.78)';
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.35;
          const dist = 12 + Math.random() * 24;
          sctx.beginPath(); sctx.ellipse(ix + Math.cos(a) * dist, iy + Math.sin(a) * dist, 14, 9, a, 0, Math.PI * 2); sctx.fill();
        }
        sctx.beginPath(); sctx.arc(ix, iy, 22, 0, Math.PI * 2); sctx.fill();
        // Vertical juice drip
        sctx.fillStyle = 'rgba(185, 18, 28, 0.72)';
        rr(sctx, ix - 4, iy + 14, 8, 42 + Math.random() * 26, 4); sctx.fill();
        // Tiny realistic tomato seeds + glossy specular dots
        sctx.fillStyle = '#FEF3C7';
        for (let k = 0; k < 5; k++) {
          sctx.beginPath(); sctx.ellipse(ix + (Math.random() - 0.5) * 26, iy + (Math.random() - 0.5) * 22, 2.5, 1.4, k, 0, Math.PI * 2); sctx.fill();
        }
        sctx.fillStyle = 'rgba(255,255,255,0.48)';
        sctx.beginPath(); sctx.arc(ix - 7, iy - 6, 4, 0, Math.PI * 2); sctx.fill();
      }
    } else if (this.weaponId === 'PAN') {
      // Cast-iron pan soot ring smudge
      sctx.strokeStyle = 'rgba(18, 18, 22, 0.42)';
      sctx.lineWidth = 7;
      sctx.beginPath(); sctx.arc(ix, iy, 32, 0, Math.PI * 2); sctx.stroke();
    } else if (this.weaponId === 'SLIPPER') {
      // Crisp crimson rubber flip-flop grid imprint
      sctx.translate(ix, iy); sctx.rotate(dirX * 0.35);
      sctx.strokeStyle = 'rgba(220, 38, 38, 0.38)'; sctx.lineWidth = 2;
      for (let ry = -22; ry <= 22; ry += 8) {
        sctx.beginPath(); sctx.moveTo(-16, ry); sctx.lineTo(16, ry); sctx.stroke();
      }
    } else if (this.weaponId === 'LASER') {
      // Glowing cyan-orange cauterized burn halo
      const lg = sctx.createRadialGradient(ix, iy, 2, ix, iy, 26);
      lg.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
      lg.addColorStop(0.5, 'rgba(249, 115, 22, 0.25)');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = lg;
      sctx.beginPath(); sctx.arc(ix, iy, 26, 0, Math.PI * 2); sctx.fill();
    } else if (this.weaponId === 'FREEZE') {
      // Realistic translucent glacial frost crust + razor crystal ice needles!
      const fg = sctx.createRadialGradient(ix, iy, 4, ix, iy, 58);
      fg.addColorStop(0, 'rgba(224, 242, 254, 0.72)');
      fg.addColorStop(0.52, 'rgba(56, 189, 248, 0.42)');
      fg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      sctx.fillStyle = fg;
      sctx.beginPath(); sctx.arc(ix, iy, 58, 0, Math.PI * 2); sctx.fill();
      sctx.strokeStyle = 'rgba(240, 249, 255, 0.85)'; sctx.lineWidth = 2;
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * 2 * k) / 6 + Math.random() * 0.25;
        sctx.beginPath(); sctx.moveTo(ix, iy); sctx.lineTo(ix + Math.cos(a) * 44, iy + Math.sin(a) * 44); sctx.stroke();
      }
    } else if (this.weaponId === 'BOMB') {
      // Heavy charred explosion soot blast crater + glowing ember rim!
      const bg = sctx.createRadialGradient(ix, iy, 6, ix, iy, 64);
      bg.addColorStop(0, 'rgba(10, 8, 8, 0.92)');
      bg.addColorStop(0.45, 'rgba(32, 24, 20, 0.72)');
      bg.addColorStop(0.75, 'rgba(234, 88, 12, 0.35)');
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = bg;
      sctx.beginPath(); sctx.arc(ix, iy, 64, 0, Math.PI * 2); sctx.fill();
    } else if (this.weaponId === 'PAINTBALL') {
      // Vibrant glossy neon paintball splash + vertical paint drip!
      const cols = ['#EC4899', '#06B6D4', '#84CC16', '#F59E0B', '#A855F7'];
      const col = cols[Math.floor(Math.random() * cols.length)];
      sctx.fillStyle = col;
      sctx.globalAlpha = 0.84;
      sctx.beginPath(); sctx.arc(ix, iy, 20, 0, Math.PI * 2); sctx.fill();
      for (let i = 0; i < 7; i++) {
        const a = (Math.PI * 2 * i) / 7 + Math.random() * 0.4;
        const d = 14 + Math.random() * 20;
        sctx.beginPath(); sctx.ellipse(ix + Math.cos(a) * d, iy + Math.sin(a) * d, 10, 6, a, 0, Math.PI * 2); sctx.fill();
      }
      rr(sctx, ix - 3.5, iy + 10, 7, 34 + Math.random() * 24, 3.5); sctx.fill();
      sctx.globalAlpha = 0.55; sctx.fillStyle = '#FFFFFF';
      sctx.beginPath(); sctx.arc(ix - 6, iy - 6, 4.5, 0, Math.PI * 2); sctx.fill();
    }
    sctx.restore();
  }

  _addCrackTree(cx, cy, branches, maxLen) {
    const segments = [];
    for (let b = 0; b < branches; b++) {
      let ang = (Math.PI * 2 * b) / branches + (Math.random() - 0.5) * 0.55;
      let px = cx, py = cy;
      const steps = 4 + Math.floor(Math.random() * 3);
      for (let st = 0; st < steps; st++) {
        const segLen = (maxLen / steps) * (0.7 + Math.random() * 0.65);
        const nx = px + Math.cos(ang) * segLen;
        const ny = py + Math.sin(ang) * segLen;
        segments.push({ x1: px, y1: py, x2: nx, y2: ny, w: Math.max(0.8, 2.4 - st * 0.35) });
        // Occasional micro fork
        if (st === 1 && Math.random() > 0.45) {
          const fa = ang + (Math.random() > 0.5 ? 0.65 : -0.65);
          segments.push({
            x1: nx, y1: ny,
            x2: nx + Math.cos(fa) * segLen * 0.75,
            y2: ny + Math.sin(fa) * segLen * 0.75,
            w: 1.0,
          });
        }
        px = nx; py = ny;
        ang += (Math.random() - 0.5) * 0.65;
      }
    }
    this.cracks.push({ cx, cy, segments });
    if (this.cracks.length > 14) this.cracks.shift();
  }

  _detachPhotoShard(cx, cy, radius, dirX, stageW, stageH) {
    if (!this.intactCtx || !this.sourceCanvas) return;
    // Build irregular jagged polygon in photo coords (0..320)
    const sides = 5 + Math.floor(Math.random() * 3);
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = (Math.PI * 2 * i) / sides + (Math.random() - 0.5) * 0.35;
      const r = radius * (0.62 + Math.random() * 0.55);
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }

    // Carve dark broken cavity out of intactCanvas so player SEES the real hole left behind!
    const ic = this.intactCtx;
    ic.save();
    ic.globalCompositeOperation = 'destination-out';
    ic.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ic.moveTo(cx + p.x, cy + p.y) : ic.lineTo(cx + p.x, cy + p.y)));
    ic.closePath();
    ic.fill();
    ic.restore();

    // Launch the exact clipped chunk of sourceCanvas as a flying spinning shard!
    const scale = 256 / this.size;
    const screenX = stageW / 2 + (cx - this.size / 2) * scale;
    const screenY = stageH * 0.50 + (cy - this.size / 2) * scale;
    this.shardsDetached++;
    this.shards.push({
      srcCx: cx,
      srcCy: cy,
      pts,
      x: screenX,
      y: screenY,
      vx: dirX * (70 + Math.random() * 160) + (Math.random() - 0.5) * 140,
      vy: -130 - Math.random() * 190,
      rot: 0,
      vrot: (Math.random() - 0.5) * 12,
      scale,
      life: 1.0,
      decay: 0.62,
    });
  }

  _triggerTotalPhotoShatter(stageW, stageH) {
    this.shattered = true;
    const grid = 4;
    const cell = this.size / grid;
    const scale = 256 / this.size;
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const cx = (c + 0.5) * cell;
        const cy = (r + 0.5) * cell;
        const hw = cell * 0.56;
        const pts = [
          { x: -hw + (Math.random() - 0.5) * 10, y: -hw + (Math.random() - 0.5) * 10 },
          { x: hw + (Math.random() - 0.5) * 10, y: -hw + (Math.random() - 0.5) * 10 },
          { x: hw + (Math.random() - 0.5) * 10, y: hw + (Math.random() - 0.5) * 10 },
          { x: -hw + (Math.random() - 0.5) * 10, y: hw + (Math.random() - 0.5) * 10 },
        ];
        const dx = cx - this.size / 2;
        const dy = cy - this.size / 2;
        const dist = Math.max(12, Math.hypot(dx, dy));
        this.shardsDetached++;
    this.shards.push({
          srcCx: cx,
          srcCy: cy,
          pts,
          x: stageW / 2 + dx * scale,
          y: stageH * 0.50 + dy * scale,
          vx: (dx / dist) * (160 + Math.random() * 210),
          vy: (dy / dist) * (140 + Math.random() * 180) - 120,
          rot: 0,
          vrot: (Math.random() - 0.5) * 14,
          scale,
          life: 1.0,
          decay: 0.34,
        });
      }
    }
    // Clear intact canvas because all 16 pieces exploded outward!
    if (this.intactCtx) {
      this.intactCtx.clearRect(0, 0, this.size, this.size);
    }
  }

  /**
   * Renders the complete realistic studio destruction scene on the main stage canvas!
   */
  render(ctx, w, h, state, isMirror) {
    const { actorState, beat, nextEvent, segment, isCharging } = state;
    const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    const dt = this.lastRenderTime ? Math.min(0.05, Math.max(0.004, (now - this.lastRenderTime) / 1000)) : 0.016;
    this.lastRenderTime = now;

    const totalHits = Math.max(8, state.totalPlayableHits || 16);
    const hits = actorState.hitCount || 0;
    const dmg = Math.min(1, hits / totalHits);
    const pct = Math.min(100, Math.round(dmg * 100));

    // Detect fresh hit -> carve permanent realistic damage!
    if (hits > this.lastHitCount) {
      const diff = hits - this.lastHitCount;
      for (let i = 0; i < diff; i++) {
        this.applyStrike({
          gesture: segment ? segment.gesture : 'PUNCH',
          lane: actorState.lastLane || 'CENTER',
          damageRatio: dmg,
          hitCount: hits,
          stageW: w,
          stageH: h,
          impactNx: actorState.lastImpactNx,
          impactNy: actorState.lastImpactNy,
        });
      }
      this.lastHitCount = hits;
    }

    // Physics step for flying shards, dust & recoil
    this.rgbSplit = Math.max(0, this.rgbSplit - dt * 5.2);
    this.impactRecoilX += (0 - this.impactRecoilX) * Math.min(1, dt * 14);
    this.impactRecoilY += (0 - this.impactRecoilY) * Math.min(1, dt * 14);
    this.impactTilt += (0 - this.impactTilt) * Math.min(1, dt * 12);
    if (this.weaponFx) {
      this.weaponFx.life -= dt * 4.2;
      if (this.weaponFx.life <= 0) this.weaponFx = null;
    }
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.vy += 680 * dt;
      sh.rot += sh.vrot * dt;
      sh.life -= dt * sh.decay;
      if (sh.life <= 0 || sh.y > h + 90) this.shards.splice(i, 1);
    }
    for (let i = this.dust.length - 1; i >= 0; i--) {
      const d = this.dust[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= 0.96;
      d.vy += (d.kind === 'SMOKE' ? -60 : 320) * dt;
      d.r += (d.kind === 'SMOKE' ? 22 : 4) * dt;
      d.rot += d.vrot * dt;
      d.life -= dt * (d.kind === 'SMOKE' ? 0.9 : 1.4);
      if (d.life <= 0) this.dust.splice(i, 1);
    }

    // ==================== 1. MOODY REALISTIC DARK STUDIO WALL BACKDROP ====================
    ctx.save();
    const studioBg = ctx.createRadialGradient(w / 2, h * 0.48, 28, w / 2, h * 0.5, h * 0.65);
    studioBg.addColorStop(0, '#2C313A');
    studioBg.addColorStop(0.55, '#181B21');
    studioBg.addColorStop(1, '#090B0E');
    ctx.fillStyle = studioBg;
    ctx.fillRect(0, 0, w, h);

    // Overhead dramatic studio spotlight cone
    const spot = ctx.createRadialGradient(w / 2, h * 0.16, 10, w / 2, h * 0.48, 230);
    spot.addColorStop(0, 'rgba(255, 245, 228, 0.12)');
    spot.addColorStop(1, 'rgba(255, 245, 228, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);

    // Subtle concrete studio wall grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 48) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (let gy = 0; gy < h; gy += 48) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    // ==================== 2. SLEEK REALISTIC TOP DAMAGE TELEMETRY BAR ====================
    const barW = 248, barH = 14, barX = w / 2 - barW / 2, barY = 136;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    rr(ctx, barX - 6, barY - 20, barW + 12, barH + 26, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.stroke();
    const subjectLabel = this.targetLabel || (this.subjectType === 'HOUSE' ? '🏚️ 建筑结构破损率' : this.subjectType === 'PET' ? '🐾 写真趣味爆破度' : '📸 目标写实破损度');
    ctx.fillStyle = '#E5E7EB';
    ctx.font = '800 11.5px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${subjectLabel}：${pct}%`, w / 2, barY - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    rr(ctx, barX, barY, barW, barH, 7); ctx.fill();
    const fillG = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    fillG.addColorStop(0, '#10B981');
    fillG.addColorStop(0.5, '#F59E0B');
    fillG.addColorStop(1, '#EF4444');
    ctx.fillStyle = fillG;
    rr(ctx, barX + 1.5, barY + 1.5, Math.max(8, (barW - 3) * dmg), barH - 3, 5.5); ctx.fill();

    // ==================== 3. CENTRAL FRAMED REALISTIC PHOTO TARGET ====================
    const dispSize = 256;
    const half = dispSize / 2;
    const centerX = w / 2 + this.impactRecoilX;
    const centerY = h * 0.50 + this.impactRecoilY;
    const isCircle = this.cropShape === 'CIRCLE';

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(this.impactTilt);
    ctx.scale(actorState.scaleX, actorState.scaleY);

    // Deep realistic wall shadow behind mounted portrait/frame
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = '#14171D';
    if (isCircle) {
      ctx.beginPath(); ctx.arc(0, 0, half + 8, 0, Math.PI * 2); ctx.fill();
    } else {
      rr(ctx, -half - 8, -half - 8, dispSize + 16, dispSize + 16, 14); ctx.fill();
    }
    ctx.restore();

    // Exposed dark shattered backing cavity (visible wherever photo shards have broken away!)
    ctx.save();
    if (isCircle) {
      ctx.beginPath(); ctx.arc(0, 0, half, 0, Math.PI * 2); ctx.clip();
    } else {
      rr(ctx, -half, -half, dispSize, dispSize, 8); ctx.clip();
    }

    const cavityG = ctx.createRadialGradient(0, 0, 12, 0, 0, half * 1.15);
    cavityG.addColorStop(0, '#221E1D');
    cavityG.addColorStop(1, '#0B0C0E');
    ctx.fillStyle = cavityG;
    ctx.fillRect(-half, -half, dispSize, dispSize);
    // Subtle exposed rubble / torn paper fibers inside empty holes
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 2;
    for (let k = -half; k < half; k += 18) {
      ctx.beginPath(); ctx.moveTo(k, -half); ctx.lineTo(k + 24, half); ctx.stroke();
    }

    if (!this.shattered && this.intactCanvas) {
      // Draw photo via 16 horizontal elastic strip-slices so local punch dents & earthquake SHAKE physically warp the real pixels!!
      const slices = 16;
      const srcSliceH = this.size / slices;
      const dstSliceH = dispSize / slices;
      const isShake = segment && segment.gesture === 'SHAKE' && actorState.hitFlash > 0;

      for (let i = 0; i < slices; i++) {
        const sy = i * srcSliceH;
        const dy = -half + i * dstSliceH;
        let dxOff = 0;
        let scaleOff = 0;
        // Local dent / swell warp from recent hits
        for (const d of this.dents) {
          const distY = Math.abs(sy + srcSliceH * 0.5 - d.y);
          if (distY < d.r) {
            const wgt = Math.cos((distY / d.r) * (Math.PI / 2));
            dxOff += d.dirX * d.strength * wgt * (0.28 + actorState.hitFlash * 0.85);
            scaleOff += wgt * d.strength * 0.25;
          }
        }
        // Earthquake horizontal shear waves on SHAKE!
        if (isShake) {
          dxOff += Math.sin(beat * 28 + i * 1.4) * 14 * actorState.hitFlash;
        }
        // Diagonal slash split shift
        for (const sl of this.slashes) {
          dxOff += (sy < sl.y ? -sl.shift : sl.shift) * 0.45;
        }

        ctx.drawImage(
          this.intactCanvas,
          0, sy, this.size, srcSliceH,
          -half + dxOff - scaleOff, dy, dispSize + scaleOff * 2, dstSliceH + 0.6
        );
      }

      // Layer accumulated realistic bruises / craters / footprints with Multiply blend!
      if (this.damageCanvas) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(this.damageCanvas, -half, -half, dispSize, dispSize);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.55;
        ctx.drawImage(this.damageCanvas, -half, -half, dispSize, dispSize);
        ctx.restore();
      }

      // Layer opaque/glossy wet weapon marks (egg yolk, tomato pulp, pan soot, laser scorch!)
      if (this.splatCanvas) {
        ctx.drawImage(this.splatCanvas, -half, -half, dispSize, dispSize);
      }

      // Brief cinematic RGB chromatic aberration ghost on fresh impact!
      if (this.rgbSplit > 0.05) {
        const shift = this.rgbSplit * 7;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = this.rgbSplit * 0.28;
        ctx.drawImage(this.intactCanvas, -half - shift, -half, dispSize, dispSize);
        ctx.drawImage(this.intactCanvas, -half + shift, -half + 2, dispSize, dispSize);
        ctx.restore();
      }

      // High-definition Beveled Tempered-Glass & Concrete Cracks!
      const sScale = dispSize / this.size;
      for (const tree of this.cracks) {
        // Dark shadow fissure
        ctx.strokeStyle = 'rgba(10, 12, 16, 0.82)';
        for (const seg of tree.segments) {
          ctx.lineWidth = seg.w + 0.8;
          ctx.beginPath();
          ctx.moveTo(-half + seg.x1 * sScale, -half + seg.y1 * sScale);
          ctx.lineTo(-half + seg.x2 * sScale, -half + seg.y2 * sScale);
          ctx.stroke();
        }
        // Bright specular glass-edge highlight (+1px offset)
        ctx.strokeStyle = 'rgba(240, 248, 255, 0.72)';
        for (const seg of tree.segments) {
          ctx.lineWidth = Math.max(0.7, seg.w * 0.55);
          ctx.beginPath();
          ctx.moveTo(-half + seg.x1 * sScale + 1, -half + seg.y1 * sScale + 1);
          ctx.lineTo(-half + seg.x2 * sScale + 1, -half + seg.y2 * sScale + 1);
          ctx.stroke();
        }
      }

      // Razor slash cuts across photo
      for (const sl of this.slashes) {
        const sx = -half + sl.x * sScale;
        const sy = -half + sl.y * sScale;
        const dx = Math.cos(sl.angle) * sl.len * 0.5;
        const dy = Math.sin(sl.angle) * sl.len * 0.5;
        ctx.strokeStyle = 'rgba(0,0,0,0.88)'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(sx - dx, sy - dy); ctx.lineTo(sx + dx, sy + dy); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(sx - dx + 1, sy - dy + 1); ctx.lineTo(sx + dx + 1, sy + dy + 1); ctx.stroke();
      }

      // Subtle curved studio glass reflection across intact portrait frame
      const glassGlare = ctx.createLinearGradient(-half, -half, half * 0.4, half * 0.4);
      glassGlare.addColorStop(0, 'rgba(255,255,255,0.16)');
      glassGlare.addColorStop(0.35, 'rgba(255,255,255,0.03)');
      glassGlare.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glassGlare;
      ctx.fillRect(-half, -half, dispSize, dispSize);
    } else {
      // Total 100% Shattered Climax inside the empty broken frame!
      ctx.fillStyle = '#F59E0B';
      ctx.font = '900 22px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💥 100% 彻底粉碎!', 0, -8);
      ctx.fillStyle = '#9CA3AF';
      ctx.font = '700 13px "PingFang SC", sans-serif';
      ctx.fillText('极度解压 · 碎片已炸飞全屏', 0, 20);
    }
    ctx.restore();

    // Realistic brushed metallic bezel frame around photo (cracks/chips at high damage!)
    const rimGrad = ctx.createLinearGradient(-half, -half, half, half);
    rimGrad.addColorStop(0, '#9CA3AF');
    rimGrad.addColorStop(0.5, '#374151');
    rimGrad.addColorStop(1, '#1F2937');
    ctx.strokeStyle = isCharging ? '#EF4444' : rimGrad;
    ctx.lineWidth = 7;
    if (isCircle) {
      ctx.beginPath(); ctx.arc(0, 0, half + 2, 0, Math.PI * 2); ctx.stroke();
    } else {
      rr(ctx, -half - 2, -half - 2, dispSize + 4, dispSize + 4, 10); ctx.stroke();
    }
    ctx.restore();

    // ==================== 4. PHYSICAL CLIPPED PHOTO SHARDS FLYING WITH GRAVITY! ====================
    if (this.sourceCanvas && this.shards.length > 0) {
      for (const sh of this.shards) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, sh.life * 1.4));
        ctx.translate(sh.x, sh.y);
        ctx.rotate(sh.rot);
        ctx.beginPath();
        sh.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * sh.scale, p.y * sh.scale) : ctx.lineTo(p.x * sh.scale, p.y * sh.scale)));
        ctx.closePath();
        ctx.save();
        ctx.clip();
        ctx.drawImage(
          this.sourceCanvas,
          -sh.srcCx * sh.scale,
          -sh.srcCy * sh.scale,
          this.size * sh.scale,
          this.size * sh.scale
        );
        ctx.restore();
        // Sharp bright glass/torn-edge bevel outline on flying shard!
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
    }

    // ==================== 5. VOLUMETRIC DUST, SMOKE, GLASS SPLINTERS & MIST ====================
    for (const d of this.dust) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, d.life * 0.72);
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      if (d.kind === 'SMOKE') {
        const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, d.r);
        sg.addColorStop(0, 'rgba(180, 178, 172, 0.55)');
        sg.addColorStop(1, 'rgba(60, 58, 55, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(0, 0, d.r, 0, Math.PI * 2); ctx.fill();
      } else if (d.kind === 'EMBER') {
        ctx.fillStyle = '#FF7B00';
        ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
      } else if (d.kind === 'FUR') {
        ctx.strokeStyle = '#E8C08A'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-7, -2); ctx.quadraticCurveTo(0, 4, 7, -3); ctx.stroke();
      } else if (d.kind === 'MIST') {
        ctx.fillStyle = 'rgba(235, 245, 255, 0.78)';
        ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        // Specular glass splinter triangle
        ctx.fillStyle = 'rgba(230, 245, 255, 0.88)';
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4, 5); ctx.lineTo(-4, 3); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    // ==================== 6. REALISTIC SCULPTED WEAPON SWING & IMPACT FX ====================
    if (this.weaponFx) {
      const fx = this.weaponFx;
      const t = 1 - fx.life;
      const sx = w / 2 + (fx.ix - this.size / 2) * (dispSize / this.size);
      const sy = h * 0.50 + (fx.iy - this.size / 2) * (dispSize / this.size);
      this._drawWeaponImpactFx(ctx, sx, sy, fx, t);
    }

    // Charging red laser reticle when holding SLAM
    if (isCharging && segment && segment.gesture === 'SLAM') {
      ctx.save();
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(w / 2, h * 0.50, 74 - Math.sin(beat * 12) * 8, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // ==================== 7. BOTTOM REALISTIC STATUS & STRIKE MODE HUD ====================
    const upcoming = nextEvent && !nextEvent.resolved && (nextEvent.absBeat - beat) < 1.25 ? nextEvent : null;
    const lane = upcoming && isMirror && (upcoming.lane === 'LEFT' || upcoming.lane === 'RIGHT')
      ? (upcoming.lane === 'LEFT' ? 'RIGHT' : 'LEFT')
      : (upcoming ? upcoming.lane : null);
    const activeGesture = segment ? segment.gesture : 'PUNCH';
    const gHint = {
      SLAP: '👋 左右横划狂扇',
      PUNCH: '🥊 踩拍暴风连拳（点屏/空格）',
      SLAM: '🔨 按住蓄力 → 重拍松手砸碎',
      KNOCK: '🥁 点左/右交替双敲（←/→）',
      WALK: '🦶 左右飞脚连踹（←/→）',
      CLAP: '👏 踩拍双手挤压捏爆',
      POINT: '👆 精准点戳打出弹孔裂纹',
      THROW: '🪨 向上快甩狂砸（↑）',
      SHAKE: '🌀 按住左右狂摇震碎画面',
      WIPE: '🧽 来回涂擦强力刮花剥离',
      JUMP_DUCK: '⚡ 上划跃砸 / 下划滑铲（↑/↓）',
      DODGE: '⚔️ 左右闪避斜斩裂屏（←/→）',
    }[activeGesture] || '💥 踩拍破坏目标';

    // Directional left/right hint highlight when using dual-lane gestures
    if (lane === 'LEFT' || lane === 'RIGHT') {
      const hx = lane === 'LEFT' ? w * 0.16 : w * 0.84;
      ctx.save();
      ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
      ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(hx, h * 0.50, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(lane === 'LEFT' ? '◀' : '▶', hx, h * 0.50);
      ctx.restore();
    }

    // Sleek dark glass telemetry caption at bottom (above metronome dots!)
    if (!(actorState.failTimer > 0)) {
      const stageQuote = pct >= 92
        ? '💥 100% 彻底粉碎！所有碎片已炸飞！'
        : pct >= 68
          ? '🔥 结构崩溃边缘！再来几下彻底打爆！'
          : pct >= 40
            ? '⚡ 裂纹扩散 · 碎片开始大片崩落！'
            : pct >= 15
              ? '💥 命中生效！表面出现明显损伤！'
              : `🎯 ${gHint}`;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 18, 24, 0.84)';
      ctx.strokeStyle = pct >= 68 ? 'rgba(239, 68, 68, 0.7)' : 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.5;
      rr(ctx, w / 2 - 160, h * 0.812, 320, 34, 17); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pct >= 92 ? '#FBBF24' : '#F3F4F6';
      ctx.font = '800 12.5px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(stageQuote, w / 2, h * 0.812 + 21);
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Draws realistic 2.5D weapon impact animation (Pan / Boxing Glove / Sledgehammer / Slipper / Tomato-Egg / Laser Blade)
   */
  _drawWeaponImpactFx(ctx, sx, sy, fx, t) {
    const wid = fx.weaponId || this.weaponId || 'PAN';
    ctx.save();
    ctx.globalAlpha = Math.max(0, fx.life);

    // Expanding air-pressure shockwave ring
    ctx.strokeStyle = wid === 'LASER' ? '#38BDF8' : wid === 'EGG_TOMATO' ? '#EF4444' : 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = Math.max(1, 5 * fx.life);
    ctx.beginPath(); ctx.arc(sx, sy, 18 + t * 96, 0, Math.PI * 2); ctx.stroke();

    ctx.translate(sx, sy);
    if (wid === 'PAN') {
      // Heavy Cast-Iron Frying Pan swinging across with metallic sheen & concentric ring!
      ctx.rotate(fx.dirX * (-0.5 + t * 1.1));
      ctx.scale(1.15 - t * 0.25, 1.15 - t * 0.25);
      // Handle
      ctx.fillStyle = '#1F2937'; ctx.strokeStyle = '#6B7280'; ctx.lineWidth = 2;
      rr(ctx, fx.dirX * 36, -8, fx.dirX * 68, 16, 6); ctx.fill(); ctx.stroke();
      // Cast iron circular skillet body
      const pg = ctx.createRadialGradient(-10, -10, 6, 0, 0, 46);
      pg.addColorStop(0, '#6B7280'); pg.addColorStop(0.55, '#1F2937'); pg.addColorStop(1, '#090B0E');
      ctx.fillStyle = pg; ctx.strokeStyle = '#9CA3AF'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 52 + t * 24, 0, Math.PI * 2); ctx.stroke();
    } else if (wid === 'GLOVE') {
      // Sculpted Crimson Leather Boxing Glove thrusting into depth!
      const sc = 1.48 - t * 0.55;
      ctx.scale(sc, sc);
      ctx.rotate(fx.dirX * 0.2);
      const gg = ctx.createRadialGradient(-12, -14, 5, 0, 0, 44);
      gg.addColorStop(0, '#F87171'); gg.addColorStop(0.42, '#DC2626'); gg.addColorStop(1, '#7F1D1D');
      ctx.fillStyle = gg; ctx.strokeStyle = '#450A0A'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, -4, 40, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Thumb + white wrist cuff
      ctx.beginPath(); ctx.ellipse(fx.dirX * 30, 8, 15, 20, fx.dirX * 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F3F4F6'; rr(ctx, -24, 24, 48, 18, 5); ctx.fill(); ctx.stroke();
    } else if (wid === 'HAMMER') {
      // Forged Iron Sledgehammer crashing downward with hot anvil sparks!
      ctx.rotate(fx.dirX * (-0.35 + t * 0.85));
      ctx.fillStyle = '#78350F'; ctx.strokeStyle = '#291509'; ctx.lineWidth = 2.5;
      rr(ctx, -7, 10, 14, 92, 5); ctx.fill(); ctx.stroke();
      const hg = ctx.createLinearGradient(-46, -24, 46, 20);
      hg.addColorStop(0, '#9CA3AF'); hg.addColorStop(0.5, '#374151'); hg.addColorStop(1, '#111827');
      ctx.fillStyle = hg; ctx.strokeStyle = '#E5E7EB'; ctx.lineWidth = 2.5;
      rr(ctx, -46, -24, 92, 42, 6); ctx.fill(); ctx.stroke();
      // Anvil burst sparks
      ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24); ctx.lineTo(Math.cos(a) * (54 + t * 28), Math.sin(a) * (54 + t * 28)); ctx.stroke();
      }
    } else if (wid === 'SLIPPER') {
      // Whipping Blue/White Flip-Flop Slipper with fast motion smear!
      ctx.rotate(fx.dirX * (-0.7 + t * 1.4));
      ctx.fillStyle = '#1D4ED8'; ctx.strokeStyle = '#EFF6FF'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 26, 56, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(-18, 10); ctx.moveTo(0, -28); ctx.lineTo(18, 10); ctx.stroke();
    } else if (wid === 'EGG_TOMATO') {
      // Explosive burst splash ring of crimson pulp & golden yolk droplets!
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        const r = 18 + t * 68;
        ctx.fillStyle = i % 2 === 0 ? '#DC2626' : '#F59E0B';
        ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 7 * fx.life, 0, Math.PI * 2); ctx.fill();
      }
    } else if (wid === 'LASER') {
      // Blazing Cyan-White Plasma Katana diagonal beam!
      ctx.rotate(fx.dirX > 0 ? -0.55 : 0.55);
      ctx.shadowColor = '#38BDF8'; ctx.shadowBlur = 22;
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 14 * fx.life; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-135, 0); ctx.lineTo(135, 0); ctx.stroke();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5 * fx.life;
      ctx.beginPath(); ctx.moveTo(-130, 0); ctx.lineTo(130, 0); ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (wid === 'FREEZE') {
      // Cryo freezing blast starburst + crystalline snowflake aura!
      ctx.strokeStyle = '#E0F2FE'; ctx.shadowColor = '#38BDF8'; ctx.shadowBlur = 18;
      ctx.lineWidth = 4 * fx.life;
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + t * 0.4;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (48 + t * 44), Math.sin(a) * (48 + t * 44)); ctx.stroke();
      }
      ctx.shadowBlur = 0;
    } else if (wid === 'BOMB') {
      // Fiery expanding detonation fireball + shock ring!
      const rad = 26 + t * 94;
      const bg = ctx.createRadialGradient(0, 0, 4, 0, 0, rad);
      bg.addColorStop(0, 'rgba(255, 255, 220, 0.95)');
      bg.addColorStop(0.42, 'rgba(249, 115, 22, 0.85)');
      bg.addColorStop(0.8, 'rgba(185, 28, 28, 0.45)');
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
    } else if (wid === 'PAINTBALL') {
      // Vivid splashing paint droplets ring!
      const cols = ['#EC4899', '#06B6D4', '#84CC16', '#F59E0B'];
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        const r = 16 + t * 72;
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 8 * fx.life, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * Generates a 540x760 Viral Dark-Gold "Before vs After" Realistic Destruction Poster Canvas!
   * Works identically in Browser (PNG download / preview) AND WeChat Mini Game (wx.canvasToTempFilePath -> wx.shareAppMessage)!
   */
  generateDestructionPosterCanvas({ skin, weaponMeta, stats = {} } = {}) {
    const pw = 540, ph = 760;
    const c = makeOffscreenCanvas(pw, ph);
    if (!c) return null;
    const ctx = c.getContext('2d');

    // 1. Sleek Dark-Studio Metallic Background
    const bg = ctx.createRadialGradient(pw / 2, ph * 0.35, 30, pw / 2, ph * 0.5, ph * 0.72);
    bg.addColorStop(0, '#272E3B'); bg.addColorStop(0.6, '#131720'); bg.addColorStop(1, '#080A0F');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, pw, ph);

    // Subtle gold hairline border
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 5;
    rr(ctx, 14, 14, pw - 28, ph - 28, 24); ctx.stroke();

    // 2. Top Viral Header
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F59E0B';
    ctx.font = '900 18px "PingFang SC", sans-serif';
    ctx.fillText(`📸 ${(skin && skin.brand && skin.brand.gameName) || '拍拍节奏王'} · 写实解压战报`, pw / 2, 56);

    const wName = weaponMeta ? `${weaponMeta.icon} ${weaponMeta.name}` : '🍳 铸铁平底锅';
    const vTitle = weaponMeta ? weaponMeta.titleWord : '写实解压终结者';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 30px "PingFang SC", sans-serif';
    ctx.fillText(`【${vTitle}】`, pw / 2, 100);

    // 3. Giant AFTER Battered Photo Showcase (with small BEFORE inset thumbnail in top-left!)
    const afterSize = 310;
    const ax = pw / 2 - afterSize / 2;
    const ay = 132;
    const isCircle = this.cropShape === 'CIRCLE';

    // Frame shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#0F131A';
    if (isCircle) { ctx.beginPath(); ctx.arc(pw / 2, ay + afterSize / 2, afterSize / 2 + 8, 0, Math.PI * 2); ctx.fill(); }
    else { rr(ctx, ax - 8, ay - 8, afterSize + 16, afterSize + 16, 18); ctx.fill(); }
    ctx.restore();

    // Composite AFTER battered image (source + missing holes + bruises + egg/tomato splats + cracks + slashes!)
    ctx.save();
    if (isCircle) { ctx.beginPath(); ctx.arc(pw / 2, ay + afterSize / 2, afterSize / 2, 0, Math.PI * 2); ctx.clip(); }
    else { rr(ctx, ax, ay, afterSize, afterSize, 12); ctx.clip(); }

    ctx.fillStyle = '#111318'; ctx.fillRect(ax, ay, afterSize, afterSize);
    const baseDraw = this.shattered ? this.sourceCanvas : (this.intactCanvas || this.sourceCanvas);
    if (baseDraw) ctx.drawImage(baseDraw, ax, ay, afterSize, afterSize);
    if (this.damageCanvas) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(this.damageCanvas, ax, ay, afterSize, afterSize);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.55;
      ctx.drawImage(this.damageCanvas, ax, ay, afterSize, afterSize);
      ctx.restore();
    }
    if (this.splatCanvas) ctx.drawImage(this.splatCanvas, ax, ay, afterSize, afterSize);

    // Bake all beveled cracks & slashes onto poster!
    const sScale = afterSize / this.size;
    for (const tree of this.cracks) {
      ctx.strokeStyle = 'rgba(10,12,16,0.85)';
      for (const seg of tree.segments) {
        ctx.lineWidth = seg.w + 1;
        ctx.beginPath(); ctx.moveTo(ax + seg.x1 * sScale, ay + seg.y1 * sScale); ctx.lineTo(ax + seg.x2 * sScale, ay + seg.y2 * sScale); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(240,248,255,0.75)';
      for (const seg of tree.segments) {
        ctx.lineWidth = Math.max(0.8, seg.w * 0.55);
        ctx.beginPath(); ctx.moveTo(ax + seg.x1 * sScale + 1, ay + seg.y1 * sScale + 1); ctx.lineTo(ax + seg.x2 * sScale + 1, ay + seg.y2 * sScale + 1); ctx.stroke();
      }
    }
    for (const sl of this.slashes) {
      const sx = ax + sl.x * sScale, sy = ay + sl.y * sScale;
      const dx = Math.cos(sl.angle) * sl.len * 0.55, dy = Math.sin(sl.angle) * sl.len * 0.55;
      ctx.strokeStyle = 'rgba(0,0,0,0.88)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(sx - dx, sy - dy); ctx.lineTo(sx + dx, sy + dy); ctx.stroke();
    }
    if (this.shattered) {
      ctx.fillStyle = 'rgba(220, 38, 38, 0.85)';
      ctx.save(); ctx.translate(pw / 2, ay + afterSize / 2); ctx.rotate(-0.18);
      rr(ctx, -110, -28, 220, 56, 12); ctx.fill();
      ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 28px "PingFang SC", sans-serif';
      ctx.fillText('💥 100% 粉碎!', 0, 10);
      ctx.restore();
    }
    ctx.restore();

    // Metallic ring border around AFTER image
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 5;
    if (isCircle) { ctx.beginPath(); ctx.arc(pw / 2, ay + afterSize / 2, afterSize / 2 + 2, 0, Math.PI * 2); ctx.stroke(); }
    else { rr(ctx, ax - 2, ay - 2, afterSize + 4, afterSize + 4, 14); ctx.stroke(); }

    // Miniature BEFORE inset badge in upper-left corner!
    if (this.sourceCanvas) {
      const bx = 42, by = 140, bs = 92;
      ctx.save();
      ctx.fillStyle = '#0F172A'; rr(ctx, bx - 4, by - 4, bs + 8, bs + 26, 12); ctx.fill();
      ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); rr(ctx, bx, by, bs, bs, 8); ctx.clip();
      ctx.drawImage(this.sourceCanvas, bx, by, bs, bs);
      ctx.restore();
      ctx.fillStyle = '#E5E7EB'; ctx.font = '800 12px "PingFang SC", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('打击前原图', bx + bs / 2, by + bs + 15);
    }

    // 4. Stats Telemetry Strip
    const dmgPct = Math.min(100, Math.round(stats.damagePct ?? (this.shattered ? 100 : 88)));
    const cards = [
      { label: '使用武器', val: wName },
      { label: '破损程度', val: `${dmgPct}%` },
      { label: '最高连击', val: `${stats.maxCombo || 0} 拍` },
    ];
    cards.forEach((item, idx) => {
      const cx = 36 + idx * 160;
      const cy = 482;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.5;
      rr(ctx, cx, cy, 148, 84, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9CA3AF'; ctx.font = '700 13px "PingFang SC", sans-serif';
      ctx.fillText(item.label, cx + 74, cy + 28);
      ctx.fillStyle = idx === 1 ? '#EF4444' : '#FDE68A';
      ctx.font = '900 19px "PingFang SC", sans-serif';
      ctx.fillText(item.val, cx + 74, cy + 60);
    });

    // 5. Viral Call-To-Action Footer
    ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)'; ctx.lineWidth = 1.5;
    rr(ctx, 36, 594, pw - 72, 114, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FDE68A'; ctx.font = '900 20px "PingFang SC", sans-serif';
    ctx.fillText(`我用【${wName}】轰出 ${dmgPct}% 破损，太解压了!!`, pw / 2, 634);
    ctx.fillStyle = '#D1D5DB'; ctx.font = '700 15px "PingFang SC", sans-serif';
    ctx.fillText('不服来战！传一张图选把武器，跟着节拍把压力全砸碎！', pw / 2, 668);
    ctx.fillStyle = '#9CA3AF'; ctx.font = '700 13px "PingFang SC", sans-serif';
    ctx.fillText('微信搜索小游戏《万物皆可砸》· 写实写真解压工坊', pw / 2, 696);

    return c;
  }

  /**
   * Renders Standalone Free-Smash Sandbox Mode (zero hearts, instant finger strike, live HUD telemetry!)
   */
  renderFreeSmash(ctx, w, h, { dt = 0.016, timeSec = 0, targetMaxHits = 24, timerSec = null } = {}) {
    this.freeScaleX += (1 - this.freeScaleX) * Math.min(1, dt * 14);
    this.freeScaleY += (1 - this.freeScaleY) * Math.min(1, dt * 14);
    this.freeHitFlash = Math.max(0, this.freeHitFlash - dt * 4.5);

    this.render(ctx, w, h, {
      actorState: {
        scaleX: this.freeScaleX,
        scaleY: this.freeScaleY,
        hitFlash: this.freeHitFlash,
        failTimer: 0,
        hitCount: this.freeHitCount,
        lastLane: 'CENTER',
      },
      beat: timeSec * 2,
      nextEvent: null,
      segment: { gesture: 'PUNCH', actorSlot: 'SLOT_TEST2_PHOTO_LAB' },
      totalPlayableHits: targetMaxHits,
      isCharging: false,
    }, false);

    // Compact live Free-Smash telemetry pills (Hits, Shards, optional 30s Timer)
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.54)';
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.38)';
    ctx.lineWidth = 1.2;
    rr(ctx, 14, 62, w - 28, 32, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FDE68A';
    ctx.font = '800 12px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    const timerTxt = typeof timerSec === 'number' ? `  ·  ⏱️ ${Math.max(0, timerSec).toFixed(1)}s` : '  ·  🔥 无限发泄';
    ctx.fillText(`💥 命中 ${this.freeHitCount} 下  ·  🧩 碎块 ${this.shardsDetached}${timerTxt}`, w / 2, 82);
    ctx.restore();
  }
}
