'use strict';
/** Экстерьер: загородный дом с баней (зимние сумерки и зимняя ночь, снег). */
const { Pix, C, mix, mul, rng } = require('../pixel-engine');

const W = 480, H = 270;

// ---------- вспомогательные элементы ----------

function drawSky(img, night) {
  if (!night) {
    img.vgrad(0, 0, W, 180, [
      [0, '#0b1430'], [0.24, '#1b2750'], [0.5, '#384877'], [0.72, '#65769e'],
      [0.88, '#b396a5'], [1, '#dfc2b2'],
    ]);
  } else {
    img.vgrad(0, 0, W, 180, [
      [0, '#030818'], [0.3, '#09132b'], [0.58, '#132242'], [0.82, '#21355b'], [1, '#324a70'],
    ]);
  }
}

function drawStars(img, seed, count = 170) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(r() * W), y = Math.floor(r() * 140);
    const b = 0.35 + r() * 0.65;
    const big = r() < 0.08;
    const c = r() < 0.25 ? '#ffe9c4' : r() < 0.5 ? '#cfe0ff' : '#ffffff';
    img.add(x, y, c, b);
    if (big) {
      img.add(x - 1, y, c, b * 0.5); img.add(x + 1, y, c, b * 0.5);
      img.add(x, y - 1, c, b * 0.5); img.add(x, y + 1, c, b * 0.5);
    }
  }
}

function drawMoon(img, cx, cy, r) {
  img.glow(cx, cy, r * 4.2, '#a9c2e8', 0.28, 2.2);
  for (let y = cy - r - 2; y <= cy + r + 2; y++) {
    for (let x = cx - r - 2; x <= cx + r + 2; x++) {
      const dx = x - cx, dy = y - cy;
      const inside = dx * dx + dy * dy <= r * r;
      const sx = x - (cx + 5), sy = y - (cy - 3);
      const shadow = sx * sx + sy * sy <= (r - 1.2) * (r - 1.2);
      if (inside && !shadow) img.set(x, y, dx + dy < -r * 0.5 ? '#fffbe8' : '#edf0dc');
    }
  }
}

function cloud(img, cx, cy, w, h, pal) {
  // pal: {shadow, base, light, under?}
  const puffs = [
    [-0.32, 0.1, 0.34, 0.62], [-0.08, -0.1, 0.42, 0.8], [0.18, -0.02, 0.38, 0.72], [0.38, 0.14, 0.28, 0.55],
    [-0.5, 0.22, 0.22, 0.45], [0.02, 0.24, 0.5, 0.5],
  ];
  for (const [px, py, prx, pry] of puffs) img.ellipse(cx + px * w, cy + py * h + 2, prx * w, pry * h * 0.75, pal.shadow);
  for (const [px, py, prx, pry] of puffs) img.ellipse(cx + px * w, cy + py * h, prx * w, pry * h * 0.7, pal.base);
  for (const [px, py, prx, pry] of puffs.slice(0, 4)) img.ellipse(cx + px * w - 1, cy + py * h - 2.5, prx * w * 0.72, pry * h * 0.42, pal.light);
  if (pal.under) img.ellipse(cx + 0.1 * w, cy + 0.34 * h, 0.42 * w, 0.14 * h, pal.under);
}

function pineSilhouette(img, x, baseY, h, w, c, snow) {
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers, t1 = (i + 1.15) / tiers;
    const yTop = baseY - h + h * t0;
    const yBot = baseY - h + h * Math.min(1, t1);
    const hw = w * (0.35 + 0.65 * (i + 1) / tiers);
    img.poly([[x, yTop], [x - hw, yBot], [x - hw * 0.45, yBot - 1], [x - hw * 0.15, yBot + 1], [x, yBot - 2],
      [x + hw * 0.15, yBot + 1], [x + hw * 0.45, yBot - 1], [x + hw, yBot]], c);
    if (snow) img.poly([[x, yTop], [x - hw * 0.55, yBot - (yBot - yTop) * 0.42], [x, yBot - (yBot - yTop) * 0.52], [x + hw * 0.5, yBot - (yBot - yTop) * 0.42]], snow);
  }
  img.rect(x - 1, baseY - 2, 2, 4, c);
}

function bigPine(img, cx, baseY, topY, halfW, pal) {
  // pal: {dark, base, light, trunk, trunkLight, snow?, snowShade?}
  const total = baseY - topY;
  img.rect(cx - 4, baseY - total * 0.34, 8, total * 0.34 + 4, pal.trunk);
  img.rect(cx - 4, baseY - total * 0.34, 2, total * 0.34 + 4, pal.trunkLight);
  img.rect(cx + 2, baseY - total * 0.34, 2, total * 0.34 + 4, mul(pal.trunk, 0.7));
  const tiers = 7;
  for (let i = 0; i < tiers; i++) {
    const k = i / (tiers - 1);
    const yTop = topY + total * 0.66 * (i / tiers) * 0.95;
    const tierH = total * 0.24 * (0.72 + 0.45 * k);
    const yBot = Math.min(baseY - 6, yTop + tierH);
    const hw = halfW * (0.22 + 0.78 * k);
    const left = cx - hw, right = cx + hw;
    const pts = [[cx, yTop], [left, yBot], [left + hw * 0.3, yBot - 3], [left + hw * 0.55, yBot + 2],
      [cx - hw * 0.12, yBot - 3], [cx + hw * 0.12, yBot + 3], [cx + hw * 0.52, yBot - 2], [right - hw * 0.34, yBot + 2], [right, yBot - 2]];
    img.poly(pts, pal.base);
    // тень слева
    img.poly([[cx, yTop], [left, yBot], [left + hw * 0.42, yBot - 2], [cx - hw * 0.18, yBot - 4], [cx - 2, yTop + tierH * 0.5]], pal.dark);
    // подсветка справа (сторона закатного света)
    img.poly([[cx + 2, yTop + 3], [right, yBot - 2], [right - hw * 0.28, yBot - 1], [cx + hw * 0.28, yTop + tierH * 0.72]], pal.light);
    // рваные иголки
    for (let j = 0; j < 7; j++) {
      const px = left + (right - left) * (0.15 + 0.7 * ((j * 37) % 10) / 10);
      img.set(px, yBot + 1 + (j % 3), pal.dark);
    }
    // шапка снега на ярусе
    if (pal.snow) {
      const snowPts = [
        [cx, yTop - 1],
        [cx - hw * 0.55, yTop + tierH * 0.5],
        [cx - hw * 0.3, yTop + tierH * 0.36],
        [cx - hw * 0.05, yTop + tierH * 0.56],
        [cx + hw * 0.25, yTop + tierH * 0.38],
        [cx + hw * 0.58, yTop + tierH * 0.52],
      ];
      img.poly(snowPts, pal.snow);
      img.line(cx, yTop, cx - hw * 0.54, yTop + tierH * 0.5, pal.snowLight || pal.snow, 1);
      img.poly([[cx, yTop + tierH * 0.36], [cx + hw * 0.25, yTop + tierH * 0.38], [cx + hw * 0.58, yTop + tierH * 0.52], [cx + hw * 0.35, yTop + tierH * 0.46]], pal.snowShade || pal.snow);
      // снежные комочки на концах ветвей
      img.set(left + 1, yBot - 2, pal.snow);
      img.set(right - 1, yBot - 2, pal.snowShade || pal.snow);
    }
  }
}

function smallPine(img, cx, baseY, h, halfW, pal) {
  bigPine(img, cx, baseY, baseY - h, halfW, pal);
}

function winterBirch(img, cx, baseY, topY, pal, seed) {
  const r = rng(seed);
  const w = 6;
  // голый ствол со снегом на северной стороне
  for (let y = topY; y < baseY; y++) {
    const t = (y - topY) / (baseY - topY);
    const off = Math.round(Math.sin(t * 3.1 + seed) * 2);
    const x = cx + off - Math.round(w / 2) + Math.round(t * 1);
    img.rect(x, y, w, 1, pal.trunk);
    img.rect(x, y, 1, 1, pal.shade);
    img.rect(x + w - 1, y, 1, 1, pal.light);
    img.rect(x + 1, y, 2, 1, pal.highlight);
    if (r() < 0.14) img.rect(x + 1, y, 2 + Math.floor(r() * 2), 1, pal.mark);
  }
  // ветви со снегом сверху
  const branches = [
    [topY + 10, -1, 15, 8], [topY + 19, 1, 18, 10], [topY + 29, -1, 22, 9],
    [topY + 38, 1, 17, 7], [topY + 46, -1, 13, 6], [topY + 53, 1, 12, 5],
  ];
  for (const [y, dir, len, rise] of branches) {
    const x1 = cx + dir * len, y1 = y - rise;
    img.line(cx, y, x1, y1, pal.mark, 1);
    img.line(cx, y - 1, cx + dir * len * 0.62, y - rise * 0.65 - 1, pal.snow, 1);
    // тонкие веточки
    img.line(cx + dir * len * 0.55, y - rise * 0.55, cx + dir * (len * 0.55 + 5), y - rise * 0.55 - 6, pal.mark, 1);
    img.set(cx + dir * len, y1, pal.snow);
    img.set(cx + dir * len * 0.55 + 5, y - rise * 0.55 - 6, pal.snow);
  }
  // снег у основания
  img.ellipse(cx, baseY + 1, 11, 3, pal.snow);
}

function snowPal(night) {
  return night
    ? { base: '#b4c7e2', mid: '#93abc9', dark: '#6e88ad', hi: '#e2edfb', warm: '#e7d6c8' }
    : { base: '#e6effa', mid: '#cbdcf0', dark: '#9fb6d4', hi: '#ffffff', warm: '#f6dfd2' };
}

function drawGround(img, night) {
  if (!night) {
    img.vgrad(0, 170, W, 100, [[0, '#c6d6ea'], [0.28, '#adc2dc'], [0.6, '#8da6c6'], [1, '#647f9f']]);
  } else {
    img.vgrad(0, 170, W, 100, [[0, '#8ea6c6'], [0.3, '#6d86a9'], [0.65, '#4a6285'], [1, '#2c405c']]);
  }
  const sp = snowPal(night);
  const r = rng(1337);
  // мягкие сугробы и тени от них
  for (let i = 0; i < 95; i++) {
    const x = Math.floor(r() * W), y = 173 + Math.floor(r() * 96);
    const rx = 10 + r() * 26, ry = rx * (0.2 + r() * 0.12);
    img.ellipseBlend(x + 2, y + 2, rx, ry, sp.dark, 0.16);
    img.ellipseBlend(x, y, rx * 0.9, ry * 0.8, r() < 0.5 ? sp.base : sp.hi, 0.2);
  }
}

function pathCenterX(y) {
  // y: 176..270; изгиб тропинки
  const t = Math.max(0, Math.min(1, (y - 176) / 94));
  return 272 - 70 * Math.pow(1 - t, 1.7) + 2 * Math.sin(t * 5);
}
function pathHalfW(y) {
  const t = Math.max(0, Math.min(1, (y - 176) / 94));
  return 13 + 52 * Math.pow(t, 1.25);
}

function drawPath(img, night) {
  const sp = snowPal(night);
  const base = night ? '#526584' : '#96aac5';
  const dark = night ? '#364764' : '#7086a6';
  const light = night ? '#778eae' : '#c4d5ea';
  const highlight = night ? '#a5bcd8' : '#eef5ff';
  for (let y = 176; y < H; y++) {
    const cx = pathCenterX(y), hw = pathHalfW(y);
    // снежные валы по краям расчищенной тропы
    for (let x = Math.round(cx - hw - 3); x <= Math.round(cx + hw + 3); x++) {
      const d = Math.abs(x - cx) - hw;
      if (d > 0) img.set(x, y, d < 2 ? highlight : sp.mid);
    }
    for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) {
      const nx = (x - cx) / hw;
      const n = Math.sin(y * 0.9 + x * 0.23) * 0.5 + Math.sin(x * 0.11 - y * 0.31) * 0.5;
      let c = base;
      if (Math.abs(nx) > 0.82) c = light;
      else if (nx < -0.25 && nx > -0.6 && n > 0.15) c = highlight;
      else if (n > 0.58) c = light;
      else if (n < -0.6) c = mix(base, dark, 0.55);
      img.set(x, y, c);
    }
  }
  // следы на утоптанном снегу
  const r = rng(77);
  for (let y = 184; y < H - 2; y += 6) {
    const t = (y - 176) / 94;
    const cx = pathCenterX(y);
    const step = Math.floor((y - 184) / 6);
    const side = step % 2 ? 1 : -1;
    const fx = Math.round(cx + side * (2 + t * 5));
    const rw = 1 + Math.round(t * 2), rh = 1 + Math.round(t * 1.2);
    img.ellipse(fx, y, rw + 1, rh + 0.7, light);
    img.ellipse(fx, y + 1, rw, rh, dark);
  }
  // комочки и искры снега на тропе
  for (let i = 0; i < 120; i++) {
    const y = 178 + Math.floor(r() * 92);
    const t = (y - 176) / 94;
    const cx = pathCenterX(y), hw = pathHalfW(y);
    const x = Math.round(cx + (r() * 2 - 1) * hw * 0.9);
    if (r() < 0.55) {
      const len = 1 + Math.floor(t * 3);
      img.rect(x, y, len + 1, 1, r() < 0.5 ? highlight : dark);
    } else {
      img.rect(x, y, 1 + (t > 0.5 ? 1 : 0), 1 + (r() < 0.3 ? 1 : 0), r() < 0.5 ? light : dark);
    }
  }
}
function inPath(x, y) {
  if (y < 177) return false;
  const cx = pathCenterX(y), hw = pathHalfW(y);
  return Math.abs(x - cx) < hw + 3;
}

function drawSnowField(img, night, seed) {
  const sp = snowPal(night);
  const r = rng(seed);
  // блики и тени на снегу
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(r() * W), y = 174 + Math.floor(r() * 95);
    if (inPath(x, y)) continue;
    const c = r() < 0.45 ? sp.hi : r() < 0.75 ? sp.mid : sp.dark;
    const len = y > 235 ? 2 + Math.floor(r() * 3) : 1 + Math.floor(r() * 2);
    img.rect(x, y, len, 1, c);
  }
  // редкие торчащие из снега сухие травинки
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(r() * W), y = 180 + Math.floor(r() * 88);
    if (inPath(x, y)) continue;
    const c = night ? '#2c3d55' : '#596477';
    img.set(x, y, c); img.set(x + 1, y - 1, c);
    img.set(x, y - 1, sp.base);
  }
  // искры на снегу
  for (let i = 0; i < 110; i++) {
    const x = Math.floor(r() * W), y = 176 + Math.floor(r() * 92);
    if (inPath(x, y)) continue;
    img.add(x, y, '#ffffff', 0.4 + r() * 0.5);
  }
}

function bush(img, cx, cy, rx, ry, pal, snow) {
  const r = rng(Math.floor(cx * 13 + cy));
  img.ellipse(cx, cy, rx, ry, pal.dark);
  img.ellipse(cx - rx * 0.22, cy - ry * 0.22, rx * 0.72, ry * 0.66, pal.base);
  img.ellipse(cx + rx * 0.3, cy - ry * 0.12, rx * 0.45, ry * 0.46, pal.light);
  for (let i = 0; i < rx * 2.2; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const x = cx + Math.cos(a) * rx * 0.9 * d, y = cy + Math.sin(a) * ry * 0.9 * d;
    img.set(x, y, r() < 0.5 ? pal.light : pal.dark);
  }
  if (snow) {
    img.ellipse(cx - rx * 0.08, cy - ry * 0.62, rx * 0.85, ry * 0.44, snow.mid);
    img.ellipse(cx - rx * 0.15, cy - ry * 0.7, rx * 0.68, ry * 0.34, snow.base);
    img.ellipse(cx - rx * 0.25, cy - ry * 0.78, rx * 0.36, ry * 0.18, snow.hi);
  }
}

function drawFence(img, x0, x1, baseY, pal, night, snow) {
  // столбики и перекладины
  for (let x = x0; x <= x1; x += 12) {
    img.rect(x, baseY - 22, 3, 24, pal.base);
    img.rect(x, baseY - 22, 1, 24, pal.light);
    img.rect(x, baseY - 24, 3, 2, pal.light);
    img.rect(x + 2, baseY - 20, 1, 22, pal.dark);
    // снежные шапки на столбиках
    img.rect(x - 1, baseY - 25, 5, 2, snow.base);
    img.set(x, baseY - 26, snow.hi);
  }
  img.rect(x0 - 2, baseY - 16, x1 - x0 + 6, 3, pal.base);
  img.rect(x0 - 2, baseY - 9, x1 - x0 + 6, 3, pal.base);
  img.rect(x0 - 2, baseY - 16, x1 - x0 + 6, 1, pal.light);
  img.rect(x0 - 2, baseY - 9, x1 - x0 + 6, 1, pal.light);
  // снег на перекладинах
  img.rect(x0 - 2, baseY - 17, x1 - x0 + 6, 2, snow.base);
  img.rect(x0 - 2, baseY - 10, x1 - x0 + 6, 1, snow.mid);
  if (night) {
    // холодный контровой блик на снегу
    img.rect(x0 - 2, baseY - 18, x1 - x0 + 6, 1, snow.hi);
  }
}

/** Снежная шапка на скатной крыше + сосульки по свесу. */
function snowRoof(img, apex, eaveL, eaveR, snow, night) {
  const mid = [(eaveL[0] + eaveR[0]) / 2, (eaveL[1] + eaveR[1]) / 2];
  // левый (освещённый) и правый (в тени) скаты
  img.poly([apex, eaveL, mid], snow.base);
  img.poly([apex, mid, eaveR], snow.mid);
  img.poly([apex, [apex[0] + 2, apex[1] + 3], [eaveR[0] - 3, eaveR[1] - 2], eaveR], snow.dark);
  // конёк и мягкие волны снега
  img.line(apex[0], apex[1] - 1, eaveL[0], eaveL[1] - 2, snow.hi, 1);
  img.line(apex[0], apex[1], eaveR[0], eaveR[1] - 1, snow.base, 1);
  for (let yy = apex[1] + 8; yy < eaveL[1] - 4; yy += 8) {
    const t = (yy - apex[1]) / (eaveL[1] - apex[1]);
    const lx = Math.round(apex[0] - (apex[0] - eaveL[0]) * t);
    const rx = Math.round(apex[0] + (eaveR[0] - apex[0]) * t);
    img.rect(lx + 3, yy, Math.round((rx - lx) * 0.42), 1, snow.hi);
    img.rect(Math.round(apex[0] + (rx - apex[0]) * 0.14), yy + 2, Math.round((rx - lx) * 0.38), 1, snow.dark);
  }
  // нависший снег по карнизу
  const eaveY = Math.round(eaveL[1]);
  for (let x = Math.round(eaveL[0]) - 2; x <= Math.round(eaveR[0]) + 2; x++) {
    img.set(x, eaveY - 1, snow.hi);
    img.set(x, eaveY, snow.base);
    if ((x + 100) % 4 !== 0) img.set(x, eaveY + 1, snow.mid);
  }
  // сосульки
  const r = rng(Math.round(apex[0] + apex[1]));
  for (let x = Math.round(eaveL[0]) + 6; x < Math.round(eaveR[0]) - 4; x += 7 + Math.floor(r() * 5)) {
    const len = 3 + Math.floor(r() * 6);
    img.rect(x, eaveY + 1, 1, len, night ? '#b7d4f0' : '#dceeff');
    img.set(x, eaveY + len, '#ffffff');
  }
}

function icicles(img, x0, x1, y, snow, seed) {
  const r = rng(seed);
  for (let x = x0; x <= x1; x += 6 + Math.floor(r() * 4)) {
    const len = 2 + Math.floor(r() * 4);
    img.rect(x, y, 1, len, snow.hi);
    img.set(x, y + len, snow.base);
  }
}

function snowCap(img, x, y, w, snow, h = 2) {
  img.rect(x, y - h, w, h, snow.base);
  img.rect(x + 1, y - h - 1, Math.max(1, w - 3), 1, snow.hi);
  img.rect(x, y, w, 1, snow.mid);
}

const FONT = {
  'Б': ['11111', '10000', '10000', '11110', '10001', '10001', '11110'],
  'А': ['00100', '01010', '10001', '10001', '11111', '10001', '10001'],
  'Н': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  'Я': ['01111', '10001', '10001', '01111', '00101', '01001', '10001'],
};
function pixelText(img, text, x, y, c, scale = 1) {
  let cx = x;
  for (const ch of text) {
    const g = FONT[ch];
    if (g) for (let r = 0; r < 7; r++) for (let cc = 0; cc < 5; cc++) if (g[r][cc] === '1') img.rect(cx + cc * scale, y + r * scale, scale, scale, c);
    cx += 6 * scale;
  }
}

// ---------- дом ----------

function housePalette(night) {
  if (!night) return {
    wall: '#7c4c31', gap: '#4e2e1f', logHi: '#a56b41', logMid: '#8d5836', end: '#c28a57', endDark: '#7a4d30',
    roof: '#5d3239', roofDark: '#40232d', roofHi: '#87464a', roofEdge: '#c27b5c', trim: '#e6d6b6', trimShade: '#b9a382',
    shutter: '#3c6872', shutterDark: '#2a4c57', door: '#4b2c21', doorHi: '#6c402c', brick: '#7d493b', brickDark: '#5a332c',
    glassTop: '#fff1bb', glassBottom: '#ffb44a', curtain: '#f3d79c', step: '#8b5b3a', stepHi: '#b58052', flowerBox: '#5a3624',
  };
  return {
    wall: '#3c2c38', gap: '#221a28', logHi: '#56414f', logMid: '#483644', end: '#6a5663', endDark: '#3d2f3d',
    roof: '#231d33', roofDark: '#151222', roofHi: '#392d4b', roofEdge: '#5c4a6b', trim: '#8e889b', trimShade: '#625e77',
    shutter: '#263d52', shutterDark: '#182a3d', door: '#261d2b', doorHi: '#3c2c3a', brick: '#3c2f45', brickDark: '#2a2236',
    glassTop: '#fff3c4', glassBottom: '#ffab3a', curtain: '#e8c98f', step: '#3b2f44', stepHi: '#5a4a66', flowerBox: '#2c2236',
  };
}

function logWall(img, x, y, w, h, pal, rowH = 9) {
  img.rect(x, y, w, h, pal.wall);
  let row = 0;
  for (let yy = y; yy < y + h; yy += rowH, row++) {
    const hh = Math.min(rowH, y + h - yy);
    img.rect(x, yy, w, 1, pal.logHi);
    img.rect(x, yy + 1, w, hh - 2, row % 2 ? pal.logMid : pal.wall);
    img.rect(x, yy + hh - 2, w, 2, pal.gap);
    // вертикальные стыки брёвен
    const off = (row % 2) * 23 + 9;
    for (let sx = x + off; sx < x + w; sx += 46) {
      img.rect(sx, yy + 1, 1, hh - 3, pal.gap);
      img.rect(sx + 1, yy + 1, 1, hh - 3, pal.logHi);
    }
  }
  // торцы брёвен по краям
  for (let yy = y + 2, i = 0; yy < y + h; yy += rowH, i++) {
    for (const ex of [x - 1, x + w]) {
      img.circle(ex, yy + 1, 4.2, pal.end);
      img.circle(ex, yy + 1, 2.6, pal.endDark);
      img.circle(ex, yy + 1, 1.3, pal.end);
    }
  }
}

function windowGlow(img, x, y, w, h, pal, strength) {
  img.glow(x + w / 2, y + h / 2, Math.max(w, h) * 1.35, '#ffb24d', strength, 2);
  // блик на стекле
  img.blend(x + 2, y + 3, '#ffffff', 0.28);
  img.blend(x + 3, y + 3, '#ffffff', 0.28);
  img.blend(x + 4, y + 3, '#ffffff', 0.2);
}

function drawWindow(img, x, y, w, h, pal, opts = {}, snow) {
  const { shutters = true, glow = 0.4, curtain = true, box = false } = opts;
  // рама
  img.rect(x - 3, y - 3, w + 6, h + 6, pal.trimShade);
  img.rect(x - 2, y - 2, w + 4, h + 4, pal.trim);
  // стёкла
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const t = yy / h;
      const c = mix(pal.glassTop, pal.glassBottom, Math.round(t * 3) / 3);
      img.set(x + xx, y + yy, c);
    }
  }
  // верхняя тень от рамы
  img.rect(x, y, w, 2, mul(pal.glassBottom, 0.82));
  // шторка
  if (curtain) {
    const cw = Math.max(4, Math.floor(w * 0.22));
    for (let yy = 0; yy < Math.floor(h * 0.62); yy++) {
      const ww = Math.max(1, Math.round(cw * (1 - yy / (h * 0.8))));
      img.rect(x, y + yy, ww, 1, pal.curtain);
      img.set(x + ww, y + yy, mul(pal.curtain, 0.72));
    }
  }
  // переплёт
  const mx = Math.round(x + w / 2) - 1, my = Math.round(y + h * 0.42);
  img.rect(mx, y, 2, h, pal.trim);
  img.rect(x, my, w, 2, pal.trim);
  // блик
  for (let k = 0; k < Math.floor(h * 0.28); k++) img.blend(x + Math.floor(w * 0.6) + k, y + 4 + k, '#ffffff', 0.22);
  // ставни
  if (shutters) {
    const sw = 13;
    for (const sx of [x - 3 - sw, x + w + 3]) {
      img.rect(sx, y - 4, sw, h + 8, pal.shutter);
      img.frame(sx, y - 4, sw, h + 8, pal.shutterDark, 1);
      for (let ly = y + 1; ly < y + h + 2; ly += 4) img.rect(sx + 2, ly, sw - 4, 1, pal.shutterDark);
      img.rect(sx + 1, y - 3, 1, h + 6, mix(pal.shutter, '#ffffff', 0.12));
      // снег на ставнях
      snowCap(img, sx, y - 4, sw, snow, 1);
    }
  }
  // подоконник со снегом
  snowCap(img, x - 3, y + h + 3, w + 6, snow, 2);
  // ящик под окном: зимой — снег и веточки с ягодами
  if (box) {
    img.rect(x - 4, y + h + 2, w + 8, 6, pal.flowerBox);
    img.rect(x - 4, y + h + 2, w + 8, 1, mix(pal.flowerBox, '#ffffff', 0.2));
    const r = rng(x * 7 + y);
    for (let i = 0; i < w + 6; i += 4) {
      const px = x - 3 + i + Math.floor(r() * 2), py = y + h + 1;
      img.set(px, py, '#2d4f45'); img.set(px + 1, py - 2, '#3c6856');
      if (r() < 0.55) img.set(px, py - 1, '#d84b4b');
    }
    snowCap(img, x - 4, y + h + 2, w + 8, snow, 2);
  }
  if (glow > 0) windowGlow(img, x, y, w, h, pal, glow);
}

function drawHouse(img, night, snow) {
  const pal = housePalette(night);
  const x0 = 58, x1 = 240, wallTop = 112, wallBottom = 200;
  const apex = [149, 52], eaveL = [38, 114], eaveR = [260, 114];

  // труба (до крыши)
  img.rect(196, 38, 16, 52, pal.brick);
  img.rect(196, 38, 16, 4, pal.brickDark);
  img.rect(193, 35, 22, 4, pal.brickDark);
  img.rect(193, 35, 22, 1, mix(pal.brickDark, '#ffffff', 0.16));
  for (let yy = 44; yy < 86; yy += 7) {
    img.rect(196, yy, 16, 1, pal.brickDark);
    img.rect(200 + ((yy / 7) % 2) * 5, yy - 6, 1, 6, pal.brickDark);
  }
  snowCap(img, 192, 35, 24, snow, 3);
  // тело сруба
  logWall(img, x0, wallTop, x1 - x0, wallBottom - wallTop, pal);
  // цоколь
  img.rect(x0 - 4, wallBottom, x1 - x0 + 8, 5, night ? '#1a1626' : '#3b2a25');
  img.rect(x0 - 4, wallBottom, x1 - x0 + 8, 1, night ? '#2f2944' : '#5c4032');

  // крыша
  img.poly([apex, eaveL, eaveR], pal.roof);
  img.poly([apex, [149, 56], [258, 114], eaveR], pal.roofDark);
  img.poly([apex, [149, 56], [40, 114], eaveL], pal.roof);
  for (let yy = 62; yy < 114; yy += 7) {
    const t = (yy - apex[1]) / (eaveL[1] - apex[1]);
    const lx = Math.round(apex[0] - (apex[0] - eaveL[0]) * t), rx = Math.round(apex[0] + (eaveR[0] - apex[0]) * t);
    img.rect(lx + 2, yy, Math.round((rx - lx) * 0.45), 1, pal.roofDark);
    img.rect(Math.round(apex[0] + (rx - apex[0]) * 0.12), yy + 1, Math.round((rx - lx) * 0.46), 1, mul(pal.roofDark, 0.86));
    img.rect(lx + 3 + ((yy / 7) % 2) * 9, yy + 2, 2, 3, mul(pal.roofDark, 0.9));
    img.rect(lx + 3 + ((yy / 7) % 2) * 9 + 22, yy + 2, 2, 3, mul(pal.roof, 0.9));
  }
  img.line(apex[0], apex[1], eaveL[0], eaveL[1], pal.roofEdge, 1);
  img.line(apex[0], apex[1], eaveR[0], eaveR[1], mul(pal.roofEdge, 0.72), 1);
  img.line(eaveL[0], eaveL[1], eaveR[0], eaveR[1], pal.roofDark, 2);
  // толстый слой снега на крыше и сосульки
  snowRoof(img, apex, eaveL, eaveR, snow, night);

  // слуховое окно на фронтоне
  img.rect(142, 78, 14, 14, pal.trim);
  img.rect(144, 80, 10, 10, pal.glassTop);
  img.rect(144, 80, 10, 3, mix(pal.glassTop, pal.glassBottom, 0.5));
  img.rect(148, 80, 2, 10, pal.trim); img.rect(144, 85, 10, 2, pal.trim);
  snowCap(img, 140, 78, 18, snow, 2);
  img.glow(149, 86, 17, '#ffb24d', night ? 0.3 : 0.18, 2);

  // окно слева от крыльца (маленькое)
  drawWindow(img, 62, 142, 18, 24, pal, { shutters: true, glow: night ? 0.4 : 0.26, curtain: false }, snow);
  // большое окно
  drawWindow(img, 152, 134, 54, 38, pal, { shutters: true, glow: night ? 0.55 : 0.36, box: true }, snow);

  // крыльцо: навес
  const cApex = [110, 122], cL = [84, 139], cR = [136, 139];
  img.poly([cApex, cL, cR], pal.roof);
  img.poly([cApex, [110, 125], [135, 139], cR], pal.roofDark);
  img.line(cApex[0], cApex[1], cL[0], cL[1], pal.roofEdge, 1);
  snowRoof(img, cApex, cL, cR, snow, night);
  // столбы крыльца
  img.rect(86, 138, 4, 63, pal.wall); img.rect(86, 138, 1, 63, pal.logHi); img.rect(89, 138, 1, 63, pal.gap);
  img.rect(130, 138, 4, 63, pal.wall); img.rect(130, 138, 1, 63, pal.logHi); img.rect(133, 138, 1, 63, pal.gap);
  // дверь
  img.rect(94, 139, 32, 62, pal.trimShade);
  img.rect(96, 141, 28, 59, pal.trim);
  img.rect(99, 144, 22, 56, pal.door);
  img.rect(99, 144, 22, 1, pal.doorHi);
  img.rect(101, 148, 8, 20, pal.doorHi); img.rect(112, 148, 7, 20, pal.doorHi);
  img.rect(101, 172, 8, 24, pal.doorHi); img.rect(112, 172, 7, 24, pal.doorHi);
  img.rect(101, 148, 8, 1, mul(pal.door, 0.8)); img.rect(112, 148, 7, 1, mul(pal.door, 0.8));
  img.rect(115, 171, 2, 2, '#ffd27a'); // ручка
  // свет из-под двери
  img.rect(99, 198, 22, 1, mix(pal.glassBottom, '#ffffff', 0.25));
  img.glow(110, 200, 26, '#ffb24d', night ? 0.35 : 0.2, 2);
  // ступеньки со снегом
  const steps = [[90, 200, 40, 3, 1], [86, 203, 48, 3, 0.85], [82, 206, 56, 3, 0.72]];
  for (const [sx, sy, sw, sh, k] of steps) {
    img.rect(sx, sy, sw, sh + 2, mul(pal.step, k));
    img.rect(sx, sy, sw, 1, mul(pal.stepHi, k + 0.1));
    img.rect(sx, sy + sh + 2, sw, 1, night ? '#141020' : '#3a251f');
    img.rect(sx + 1, sy - 1, sw - 2, 1, snow.base);
    img.rect(sx + 3, sy - 2, sw - 8, 1, snow.hi);
  }
  // сугроб у крыльца
  img.ellipse(80, 208, 14, 4, snow.base);
  img.ellipse(140, 208, 12, 3, snow.mid);

  // фонарик над крыльцом
  const lx = 82, ly = 139;
  img.rect(lx, ly - 8, 2, 8, pal.roofDark);
  img.rect(lx - 3, ly - 1, 8, 9, night ? '#3e3340' : '#4a3028');
  img.rect(lx - 1, ly + 1, 4, 5, '#ffe39a');
  img.rect(lx, ly + 2, 2, 3, '#fff8dc');
  snowCap(img, lx - 4, ly - 1, 10, snow, 1);
  img.glow(lx + 1, ly + 4, night ? 34 : 24, '#ffb24d', night ? 0.55 : 0.3, 2);
}

// ---------- баня ----------

function banyaPalette(night) {
  if (!night) return {
    wall: '#6b4631', gap: '#432b21', logHi: '#8c5e40', logMid: '#7a5138', end: '#a97a52', endDark: '#664428',
    roof: '#33504b', roofDark: '#223630', roofHi: '#4f7263', roofEdge: '#86ab8c', trim: '#cdbfa4', trimShade: '#9c8d75',
    door: '#3f2a22', doorHi: '#5b3c2c', metal: '#6b7080', metalHi: '#9aa0b3', metalDark: '#434756', glass: '#233150',
  };
  return {
    wall: '#342b3a', gap: '#1e192a', logHi: '#4c3f56', logMid: '#40354a', end: '#5d5270', endDark: '#372f48',
    roof: '#1c2839', roofDark: '#101828', roofHi: '#2c3d55', roofEdge: '#53688a', trim: '#77738a', trimShade: '#514e64',
    door: '#241c2c', doorHi: '#3a2d40', metal: '#3f435c', metalHi: '#666c8c', metalDark: '#262a40', glass: '#1c2a48',
  };
}

function drawBanya(img, night, snow) {
  const pal = banyaPalette(night);
  const x0 = 306, x1 = 436, wallTop = 136, wallBottom = 200;
  const apex = [371, 94], eaveL = [292, 138], eaveR = [450, 138];

  // труба
  img.rect(397, 74, 9, 40, pal.metal);
  img.rect(397, 74, 2, 40, pal.metalHi);
  img.rect(404, 74, 2, 40, pal.metalDark);
  img.rect(394, 71, 15, 4, pal.metalDark);
  img.rect(394, 71, 15, 1, pal.metalHi);
  img.rect(396, 68, 11, 3, pal.metalDark);
  snowCap(img, 393, 68, 17, snow, 2);

  // сруб
  logWall(img, x0, wallTop, x1 - x0, wallBottom - wallTop, pal);
  img.rect(x0 - 4, wallBottom, x1 - x0 + 8, 5, night ? '#171526' : '#352725');
  img.rect(x0 - 4, wallBottom, x1 - x0 + 8, 1, night ? '#2a2942' : '#543c31');

  // крыша
  img.poly([apex, eaveL, eaveR], pal.roof);
  img.poly([apex, [371, 98], [448, 138], eaveR], pal.roofDark);
  img.poly([apex, [371, 98], [294, 138], eaveL], pal.roof);
  for (let yy = 103; yy < 138; yy += 6) {
    const t = (yy - apex[1]) / (eaveL[1] - apex[1]);
    const lx = Math.round(apex[0] - (apex[0] - eaveL[0]) * t), rx = Math.round(apex[0] + (eaveR[0] - apex[0]) * t);
    img.rect(lx + 2, yy, Math.round((rx - lx) * 0.44), 1, pal.roofDark);
    img.rect(Math.round(apex[0] + (rx - apex[0]) * 0.1), yy + 1, Math.round((rx - lx) * 0.45), 1, mul(pal.roofDark, 0.86));
    img.rect(lx + 4 + ((yy / 6) % 2) * 8, yy + 2, 2, 2, mul(pal.roofDark, 0.88));
  }
  img.line(apex[0], apex[1], eaveL[0], eaveL[1], pal.roofEdge, 1);
  img.line(apex[0], apex[1], eaveR[0], eaveR[1], mul(pal.roofEdge, 0.7), 1);
  snowRoof(img, apex, eaveL, eaveR, snow, night);

  // дверь
  img.rect(316, 156, 28, 45, pal.trimShade);
  img.rect(318, 158, 24, 43, pal.trim);
  img.rect(320, 161, 20, 40, pal.door);
  for (let yy = 165; yy < 198; yy += 7) img.rect(320, yy, 20, 1, mul(pal.door, 1.35));
  img.rect(336, 178, 2, 3, pal.metalHi);
  snowCap(img, 315, 156, 30, snow, 2);
  // табличка «БАНЯ»
  img.rect(313, 139, 34, 13, pal.trimShade);
  img.rect(314, 140, 32, 11, night ? '#5b5468' : '#d8c196');
  img.rect(314, 140, 32, 1, night ? '#7b748c' : '#ecd9b4');
  pixelText(img, 'БАНЯ', 319, 142, night ? '#262133' : '#4a2f24', 1);
  snowCap(img, 313, 139, 34, snow, 1);

  // окошко (тёмное, баня не топлена)
  img.rect(364, 150, 26, 24, pal.trimShade);
  img.rect(366, 152, 22, 20, pal.trim);
  img.rect(368, 154, 18, 16, pal.glass);
  img.rect(376, 154, 2, 16, pal.trim);
  img.rect(368, 161, 18, 2, pal.trim);
  // морозные разводы на стекле
  img.line(371, 166, 378, 156, mix(pal.glass, '#b9d7f5', 0.65), 1);
  img.line(379, 168, 384, 160, mix(pal.glass, '#b9d7f5', 0.45), 1);
  img.set(370, 155, '#dcecff'); img.set(371, 156, '#c4dbf7');
  img.set(383, 167, '#dcecff'); img.set(382, 168, '#c4dbf7');
  snowCap(img, 364, 150, 26, snow, 2);

  // лавка у бани (под снегом)
  img.rect(408, 190, 28, 3, night ? '#3c3148' : '#7d5538');
  img.rect(408, 190, 28, 1, night ? '#57496a' : '#a2714b');
  img.rect(411, 193, 3, 7, night ? '#2a2238' : '#5a3b28');
  img.rect(430, 193, 3, 7, night ? '#2a2238' : '#5a3b28');
  img.rect(406, 187, 32, 3, snow.base);
  img.rect(408, 186, 28, 1, snow.hi);
  // ведро у двери (примёрзло к снегу)
  img.rect(346, 190, 12, 10, night ? '#33314a' : '#6d6a63');
  img.rect(346, 190, 12, 2, night ? '#4b4a68' : '#908d84');
  img.rect(345, 195, 14, 1, night ? '#232238' : '#4a4842');
  img.rect(343, 187, 1, 4, night ? '#4b4a68' : '#808080');
  img.rect(360, 187, 1, 4, night ? '#4b4a68' : '#808080');
  img.rect(343, 187, 18, 1, night ? '#4b4a68' : '#808080');
  img.ellipse(352, 188, 7, 2, snow.base);
  icicles(img, 346, 357, 192, snow, 44);
}

function woodpile(img, x, y, rows, cols, night, snow) {
  const end = night ? '#5f5064' : '#c18c5b', ring = night ? '#3a3048' : '#845a38', hi = night ? '#84738a' : '#dbaa75';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = x + c * 8 + (r % 2) * 4, cy = y + r * 7;
      img.circle(cx, cy, 4.2, end);
      img.circle(cx, cy, 2.9, ring);
      img.circle(cx, cy, 1.5, end);
      img.set(cx - 1, cy - 1, hi);
    }
  }
  img.rect(x - 5, y + rows * 7 - 2, cols * 8 + 8, 2, night ? '#221d33' : '#5a3c29');
  // снег на поленнице
  img.ellipse(x + cols * 4, y - 3, cols * 4 + 6, 4, snow.base);
  img.ellipse(x + cols * 4 - 2, y - 4, cols * 3 + 3, 2.5, snow.hi);
}

// ---------- падающий снег ----------

function drawSnowfall(img, night, seed) {
  const r = rng(seed);
  for (let i = 0; i < 230; i++) {
    const x = Math.floor(r() * W), y = Math.floor(r() * H);
    const big = r() < 0.1;
    const b = night ? 0.35 + r() * 0.6 : 0.4 + r() * 0.55;
    const c = r() < 0.25 ? '#d4e5ff' : '#ffffff';
    if (big) {
      img.circle(x, y, 1.4, c);
      img.add(x, y, c, 0.3);
    } else {
      img.add(x, y, c, b);
    }
  }
}

// ---------- общий экстерьер ----------

function makeExterior(night) {
  const img = new Pix(W, H, '#000000');
  const r = rng(night ? 2024 : 1995);
  const snow = snowPal(night);
  drawSky(img, night);

  if (night) {
    drawStars(img, 42, 170);
    drawMoon(img, 340, 34, 11);
    // зимние облака
    cloud(img, 90, 52, 150, 26, { shadow: '#0c1533', base: '#16224a', light: '#2b3b6b' });
    cloud(img, 300, 96, 120, 20, { shadow: '#101a40', base: '#1d2b56', light: '#34467e' });
    cloud(img, 180, 116, 110, 16, { shadow: '#182552', base: '#253568', light: '#3d4f8b' });
  } else {
    drawStars(img, 42, 45);
    // бледное зимнее солнце у горизонта
    img.glow(318, 168, 100, '#ffd7b0', 0.26, 2.2);
    img.glow(318, 168, 40, '#ffe8cc', 0.42, 2);
    // снежные облака
    cloud(img, 78, 44, 150, 30, { shadow: '#43517d', base: '#7787b0', light: '#b3c1df', under: '#e0c8c8' });
    cloud(img, 232, 28, 120, 22, { shadow: '#4a5784', base: '#8492b8', light: '#c2cee7' });
    cloud(img, 400, 58, 138, 26, { shadow: '#46547f', base: '#7d8cb4', light: '#bac7e2', under: '#e6cfcc' });
    cloud(img, 122, 96, 120, 18, { shadow: '#6b7099', base: '#a7adc9', light: '#dcd4dc' });
    cloud(img, 356, 104, 104, 15, { shadow: '#77759d', base: '#b5b2cc', light: '#e7d9dc' });
    cloud(img, 30, 118, 90, 12, { shadow: '#857fa3', base: '#c1bcd2', light: '#eadde0' });
    cloud(img, 462, 122, 80, 12, { shadow: '#857fa3', base: '#c1bcd2', light: '#eadde0' });
    img.circle(318, 168, 10, '#fff3dc');
    img.circle(318, 167, 8, '#fffaf0');
  }

  // дальний лес (силуэты со снегом)
  const far1 = night ? '#0e1a35' : '#394667';
  const far2 = night ? '#0b152c' : '#2c3856';
  const farSnow = night ? '#748cab' : '#c6d4e8';
  for (let x = -4; x < W + 8; x += 7) {
    const h = 10 + r() * 14;
    pineSilhouette(img, x + r() * 4, 173, h, 5 + r() * 3, far1, farSnow);
  }
  img.rect(0, 168, W, 8, far1);
  for (let x = -6; x < W + 10; x += 10) {
    const h = 14 + r() * 18;
    pineSilhouette(img, x + r() * 6, 178, h, 7 + r() * 4, far2, farSnow);
  }
  img.rect(0, 173, W, 8, far2);

  if (!night) {
    // холодный туман у горизонта
    for (let y = 150; y < 176; y++) for (let x = 0; x < W; x++) {
      const f = Math.max(0, 1 - Math.abs(y - 166) / 13) * 0.16;
      img.add(x, y, '#e8d5de', f * (0.5 + 0.5 * Math.sin(x * 0.05 + y)));
    }
  }

  // снежная земля
  drawGround(img, night);

  // деревья на заднем плане (за домом и баней)
  const distantPinePal = night
    ? { dark: '#0c1b26', base: '#10252f', light: '#1a3742', trunk: '#1a1a28', trunkLight: '#2a2a3c', snow: '#91a8c6', snowShade: '#6f87a8', snowLight: '#b8cbe4' }
    : { dark: '#1c3530', base: '#24443a', light: '#3f6748', trunk: '#3a2a2c', trunkLight: '#5a3c33', snow: '#dce8f6', snowShade: '#abc0da', snowLight: '#f4f9ff' };
  smallPine(img, 268, 184, 62, 16, distantPinePal);
  smallPine(img, 284, 186, 46, 13, distantPinePal);
  smallPine(img, 446, 190, 86, 22, distantPinePal);
  smallPine(img, 468, 194, 104, 26, distantPinePal);

  // тропинка и снежное поле (до дома, чтобы дом стоял на снегу)
  drawPath(img, night);
  drawSnowField(img, night, 11);

  // забор между домом и баней и справа
  const fencePal = night
    ? { base: '#2b253d', light: '#4a4264', dark: '#191528' }
    : { base: '#4f372e', light: '#8a6044', dark: '#2f201e' };
  drawFence(img, 250, 302, 194, fencePal, night, snow);
  drawFence(img, 446, 484, 196, fencePal, night, snow);

  // голая берёза со снегом на ветвях
  const birchPal = night
    ? { trunk: '#727d9a', shade: '#3d4260', light: '#9aa5c0', highlight: '#b9c4d8', mark: '#1c2038', snow: '#c2d4eb' }
    : { trunk: '#d8dce3', shade: '#a1a9b8', light: '#f4f6fa', highlight: '#ffffff', mark: '#3b322e', snow: '#eef5ff' };
  winterBirch(img, 270, 192, 46, birchPal, 5);

  // дом и баня
  woodpile(img, 444, 180, 3, 3, night, snow);
  drawHouse(img, night, snow);
  drawBanya(img, night, snow);

  // кусты под снегом
  const bushPal = night
    ? { dark: '#0c1e24', base: '#132c31', light: '#1f4244' }
    : { dark: '#1d3a2f', base: '#2d5440', light: '#4e7a4b' };
  bush(img, 46, 196, 22, 13, bushPal, snow);
  bush(img, 252, 199, 18, 11, bushPal, snow);
  bush(img, 300, 200, 12, 8, bushPal, snow);
  bush(img, 468, 200, 20, 12, bushPal, snow);

  // фонарный столб
  const postC = night ? '#2a2338' : '#402c29';
  const postHi = night ? '#4a4164' : '#7a523c';
  img.rect(288, 152, 3, 48, postC);
  img.rect(288, 152, 1, 48, postHi);
  img.rect(282, 152, 9, 2, postC);
  img.rect(282, 152, 9, 1, postHi);
  img.rect(279, 154, 2, 2, postC);
  // фонарь
  img.rect(277, 156, 8, 2, postC);
  img.rect(278, 158, 6, 8, night ? '#453a4a' : '#4a3028');
  img.rect(279, 159, 4, 6, '#ffe39a');
  img.rect(280, 160, 2, 4, '#fff9df');
  snowCap(img, 276, 156, 10, snow, 2);
  img.glow(281, 163, night ? 48 : 36, '#ffb24d', night ? 0.62 : 0.48, 2);

  // ночные детали: свет из окон на снег, дым из трубы бани
  if (night) {
    img.glow(110, 212, 52, '#ff9f45', 0.24, 2);
    img.glow(180, 208, 46, '#ff9f45', 0.22, 2);
    img.glow(72, 205, 28, '#ff9f45', 0.16, 2);
    // светящийся дым из трубы бани
    drawBanyaSmoke(img);
  } else {
    img.glow(281, 170, 30, '#ffb24d', 0.16, 2);
  }

  // передний план: сугробы по нижним углам
  const fgBase = night ? '#758dad' : '#dce8f6';
  const fgHi = night ? '#a7bdd8' : '#ffffff';
  const fgDark = night ? '#3b526f' : '#91a9c6';
  for (let i = 0; i < 9; i++) {
    const x = i < 5 ? 4 + i * 13 + Math.floor(r() * 5) : W - 8 - (i - 5) * 14 - Math.floor(r() * 5);
    const y = H - 4 - Math.floor(r() * 7);
    const rx = 11 + r() * 12, ry = 5 + r() * 5;
    img.ellipse(x + 2, y + 2, rx, ry, fgDark);
    img.ellipse(x, y, rx, ry, fgBase);
    img.ellipse(x - 2, y - 2, rx * 0.6, ry * 0.5, fgHi);
  }

  // падающий снег поверх сцены
  drawSnowfall(img, night, night ? 808 : 707);

  img.vignette(night ? 0.34 : 0.26, 2.4);
  return img;
}

function drawBanyaSmoke(img) {
  // клубы пара/дыма из трубы бани (труба на x=401, верх y=68)
  const puffs = [
    [401, 62, 5, 0.85, '#ffe6b0'], [404, 54, 7, 0.8, '#ffd08a'], [399, 44, 9, 0.72, '#f3a874'],
    [407, 34, 11, 0.62, '#c98f95'], [398, 24, 13, 0.5, '#8f7fa8'], [412, 15, 14, 0.36, '#5a608f'],
    [392, 8, 13, 0.26, '#3a4676'], [420, 6, 12, 0.2, '#2f3c6c'],
  ];
  for (const [x, y, rr, a, c] of puffs) img.ellipseBlend(x, y, rr, rr * 0.85, c, a);
  for (const [x, y, rr, a, c] of puffs.slice(0, 5)) img.ellipseBlend(x - rr * 0.25, y - rr * 0.2, rr * 0.55, rr * 0.45, c, a * 0.85);
  // искры
  const r = rng(31);
  for (let i = 0; i < 16; i++) {
    const x = 392 + r() * 24, y = 20 + r() * 42;
    img.add(x, y, '#ffb347', 0.9);
    img.glow(x, y, 4, '#ff8a2a', 0.3, 2);
  }
  img.glow(401, 62, 22, '#ffd27a', 0.4, 2);
}

module.exports = { makeExterior };

if (require.main === module) {
  const path = require('path');
  const out = path.resolve(__dirname, '..', '..', 'www', 'assets', 'bg');
  const which = process.argv[2];
}
