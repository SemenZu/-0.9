'use strict';
/** Угол холодной бани: Илья дремлет на лавке. Техника та же, что в banya.js. */
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const { Pix, mix, mul, rng } = require('../pixel-engine');
const W = 480, H = 270, CX = 240, FY = 166;

function walls(img) {
  const base = (x) => FY + Math.abs(x - CX) * 0.2;       // стык стены и пола
  for (let x = 0; x < W; x++) {
    const left = x < CX, slope = (CX - Math.abs(x - CX)) / CX;
    for (let y = 0; y < base(x); y++) {
      const v = (y + Math.abs(x - CX) * 0.07 * (1 - y / FY * 2)) % 14;
      let c = v < 1.5 ? '#4b5876' : v > 11.5 ? '#141a2c' : left ? '#2c354b' : '#36425f';
      img.set(x, y, mul(c, 1 - slope * 0.12));
    }
  }
  const r = rng(7);
  for (let i = 0; i < 90; i++) img.rect(Math.floor(r() * W), Math.floor(r() * 160), 3 + Math.floor(r() * 9), 1, '#222a40');
  // угловой брус и торцы брёвен
  img.rect(CX - 5, 0, 10, FY, '#232c44');
  img.rect(CX - 5, 0, 2, FY, '#111726');
  img.rect(CX + 3, 0, 2, FY, '#42506f');
  for (let y = 8; y < FY - 6; y += 14) { img.ellipse(CX, y, 5, 5, '#42506f'); img.ellipse(CX, y, 3, 3, '#2f3a56'); img.set(CX, y, '#141a2c'); }
  // пол
  for (let x = 0; x < W; x++) for (let y = Math.floor(base(x)); y < H; y++) {
    img.set(x, y, mix('#202b42', '#101829', Math.min(1, (y - FY) / 90)));
  }
  for (const y of [180, 194, 210, 230, 254]) for (let x = 0; x < W; x++) if (y > base(x)) { img.set(x, y, '#080e1a'); img.set(x, y + 1, '#3a4c6e'); }
  for (let k = -5; k <= 5; k++) img.line(CX + k * 34, FY + Math.abs(k) * 7, CX + k * 90, H, '#080e1a', 1);
}

function decor(img) {
  // окошко на левой стене
  img.rect(88, 46, 54, 44, '#4d5876'); img.rect(89, 47, 52, 42, '#8a97b5');
  img.vgrad(93, 51, 44, 34, [[0, '#2a3a66'], [1, '#8ba3cf']], false);
  img.rect(93, 77, 44, 8, '#a6bcd8');
  const s = rng(5);
  for (let i = 0; i < 16; i++) img.add(93 + Math.floor(s() * 44), 51 + Math.floor(s() * 34), '#ffffff', 0.7);
  img.rect(114, 51, 3, 34, '#8a97b5'); img.rect(93, 66, 44, 3, '#8a97b5');
  img.rect(85, 90, 60, 3, '#b9c6e2');
  // веник на правой стене
  img.rect(350, 40, 2, 16, '#4a5670');
  for (let i = 0; i < 11; i++) img.line(351, 54, 336 + i * 3, 98 - Math.abs(i - 5), i % 2 ? '#34464c' : '#1e2c36', 2);
  img.rect(346, 54, 10, 3, '#4a5670');
  // пустая шайка на полу
  img.ellipse(336, 204, 22, 5, '#080e1a');
  img.rect(316, 186, 40, 17, '#3c4c6c'); img.rect(316, 186, 6, 17, '#6e84ac'); img.rect(316, 196, 40, 2, '#141c30');
  img.ellipse(336, 186, 20, 5, '#6e84ac'); img.ellipse(336, 186, 17, 3.5, '#1e2a44');
  // паутина в углу
  for (let i = 0; i < 5; i++) img.line(CX + 5, 2, CX + 12 + i * 8, 34 - i * 7, '#5d719c', 1);
  img.line(CX + 8, 18, CX + 28, 6, '#4c5f88', 1);
}

function bench(img) {
  img.ellipse(CX, 188, 70, 7, '#080e1a');
  for (const x of [190, 282]) { img.rect(x, 164, 8, 24, '#28324c'); img.rect(x, 164, 2, 24, '#5d6f96'); }
  img.poly([[200, 146], [280, 146], [296, 160], [184, 160]], '#3e4a68');
  img.line(192, 153, 288, 153, '#28324c', 1);
  img.rect(184, 160, 112, 8, '#2f3a56'); img.rect(184, 160, 112, 2, '#7186b0');
}

function ilya(img) {
  // верх берём из кадра с закрытыми глазами (1 пиксель арта = 5 px спрайта)
  const src = PNG.sync.read(fs.readFileSync(path.resolve(__dirname, '../../www/assets/chars/ilya/03.png')));
  const ox = CX - 22, oy = 92;
  const paint = (x0, x1, y0, y1) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = ((y * 5 + 2) * src.width + x * 5 + 2) * 4;
      if (src.data[i + 3] < 128) continue;
      const c = [src.data[i] * 0.78, src.data[i + 1] * 0.84, Math.min(255, src.data[i + 2] * 0.96)].map(Math.round);
      img.set(ox + x, oy + y, c);
    }
  };
  paint(0, 45, 0, 60);
  const leg = (x) => {
    img.rect(x - 1, 149, 17, 17, '#0e0f15'); img.rect(x, 150, 15, 15, '#2a2c38'); img.rect(x + 2, 152, 10, 3, '#3c4052');
    img.rect(x + 1, 165, 13, 18, '#0e0f15'); img.rect(x + 2, 165, 11, 17, '#1d1f29'); img.rect(x + 4, 167, 2, 12, '#333646');
    img.rect(x + 3, 182, 9, 3, '#b9968a');
    img.rect(x, 184, 15, 5, '#0e0f15'); img.rect(x + 2, 184, 11, 1, '#3a3d4c');
  };
  leg(CX - 17); leg(CX + 2);
  paint(0, 11, 48, 68); paint(34, 45, 48, 68);      // ладони на коленях
  // сонное «z z z»
  for (const [x, y, n] of [[268, 98, 5], [278, 86, 7], [291, 72, 9]]) {
    img.rect(x, y, n, 1, '#dbe8fa'); img.rect(x, y + n - 1, n, 1, '#dbe8fa'); img.line(x + n - 1, y, x, y + n - 1, '#dbe8fa', 1);
  }
}

function makeCorner() {
  const img = new Pix(W, H, '#000000');
  walls(img); decor(img); bench(img); ilya(img);
  img.glow(115, 68, 70, '#9fc0f0', 0.28, 2);
  img.ellipseBlend(170, 222, 70, 20, '#a6c4f0', 0.12);
  img.vignette(0.42, 2.4);
  return img;
}
module.exports = { makeCorner };
