/* Босс-файт: Илья Маг против банника. */
(function () {
  'use strict';
  const S = window.Sound;
  const FRIEND = 'assets/chars/';
  let root = null;

  // банник: спрайт из tools/make-bannik.py
  function bannik() {
    const i = new Image();
    i.src = 'assets/boss/bannik.png'; i.alt = ''; i.className = 'boss-foe';
    return i;
  }

  function stop() { if (root) { root.remove(); root = null; } }

  function start(vars, done) {
    stop();
    const me = root = document.createElement('div');
    me.className = 'boss';
    me.innerHTML =
      '<div class="boss-bars"><div>Илюха Маг <i><s class="hp-me"></s></i></div><div><span class="foe-name">Банник</span> <i><s class="hp-foe"></s></i></div></div>' +
      '<div class="boss-arena"><img class="boss-mag" alt="" src="' + FRIEND + 'ilya_mag/00.png"><div class="boss-side"></div></div>' +
      '<p class="boss-log"></p><div class="boss-moves"></div>';
    document.getElementById('game-screen').appendChild(me);
    me.addEventListener('click', function (e) { e.stopPropagation(); });
    const q = function (s) { return me.querySelector(s); };
    const side = q('.boss-side'), mag = q('.boss-mag'), log = q('.boss-log'), moves = q('.boss-moves');
    side.appendChild(bannik());
    let money = 0;
    try { money = +localStorage.getItem('bng.stipend.best') || 0; } catch (e) {}
    const MAX = 220;
    let hp = 100, foe = MAX, turn = 1, pies = 2, ulta = true, phase = 1, strong = false, busy = false;

    // ── эффекты: элемент летит или вспыхивает в координатах экрана боя ──
    function spot(node, dy) {
      const a = me.getBoundingClientRect(), r = node.getBoundingClientRect();
      return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height * dy };
    }
    function anim(cls, frames, ms, delay, text) {
      const e = document.createElement('span');
      e.className = 'fx ' + cls;
      if (text) e.textContent = text;
      me.appendChild(e);
      e.animate(frames, { duration: ms, delay: delay || 0, fill: 'both', easing: 'ease-in' })
        .onfinish = function () { e.remove(); };
    }
    function at(p, scale, opacity, turn) {
      return { transform: 'translate(' + p.x + 'px,' + p.y + 'px) translate(-50%,-50%) scale(' + scale + ') rotate(' + (turn || 0) + 'deg)', opacity: opacity == null ? 1 : opacity };
    }
    function burst(cls, p, n, spread, text) {
      for (let i = 0; i < n; i++) {
        const a = Math.PI * 2 * i / n;
        anim(cls, [at(p, 1), at({ x: p.x + Math.cos(a) * spread, y: p.y + Math.sin(a) * spread }, 0.3, 0)], 450, 0, text);
      }
    }
    function fireball(big) {
      const from = spot(mag, 0.55), to = spot(side, 0.55), k = big ? 2.4 : 1;
      anim('fx-ball', [at(from, 0.2 * k), at(from, k)], 180);
      for (let i = 0; i < 6; i++) {             // сам шар и хвост из искр
        anim(i ? 'fx-spark' : 'fx-ball', [at(from, i ? k : k, i ? 0.8 : 1), at(to, i ? 0.4 * k : 1.2 * k, i ? 0.3 : 1)], 420, 180 + i * 35);
      }
      later(600, function () { burst('fx-spark', to, 12, 70 * k); fx(side, 'boss-hurt'); });
    }
    function pie() {
      const p = spot(mag, 0.5), from = { x: 0, y: p.y - 60 };
      anim('fx-pie', [at(from, 1, 1, 0), at({ x: p.x / 2, y: p.y - 110 }, 1.3, 1, 360), at(p, 0.6, 1, 720)], 550, 0, '🥟');
      for (let i = 0; i < 8; i++) {
        const x = p.x - 45 + (i * 13) % 90, y = p.y + 40 - (i * 29) % 80;
        anim('fx-heal', [at({ x: x, y: y }, 0.6, 0), at({ x: x, y: y - 25 }, 1.2), at({ x: x, y: y - 60 }, 1, 0)], 700, 500 + i * 45, '+');
      }
    }
    function shieldUp() {
      const p = spot(mag, 0.55);
      anim('fx-shield', [at(p, 0.1, 0), at(p, 1.15, 1), at(p, 1, 0.9), at(p, 1, 0.9), at(p, 1.05, 0)], 2000);
      for (let i = 0; i < 10; i++) {
        const x = p.x - 50 + (i * 23) % 100;
        anim('fx-steam', [at({ x: x, y: p.y + 70 }, 0.4, 0), at({ x: x, y: p.y }, 1, 0.8), at({ x: x, y: p.y - 70 }, 1.5, 0)], 800, i * 60);
      }
    }
    function foeAttack(big) {
      const from = spot(side, 0.45), to = spot(mag, 0.55);
      if (big) {                               // струя кипятка
        for (let i = 0; i < 18; i++) {
          const dy = (i % 5 - 2) * 14;
          anim('fx-water', [at(from, 0.6), at({ x: (from.x + to.x) / 2, y: from.y - 60 + dy }, 1.3), at({ x: to.x, y: to.y + dy }, 1, 0.7)], 420, i * 22);
        }
        later(600, function () { burst('fx-water', to, 14, 80); });
      } else {                                 // бросок веника
        anim('fx-broom', [at(from, 0.7, 1, 0), at({ x: (from.x + to.x) / 2, y: from.y - 50 }, 1.3, 1, -540), at(to, 1, 1, -1080)], 500, 0, '🌿');
        later(500, function () { burst('fx-leaf', to, 10, 60); });
      }
    }
    function bars() {
      q('.hp-me').style.width = hp + '%';
      q('.hp-foe').style.width = (foe / MAX * 100) + '%';
    }
    function fx(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
    function later(ms, fn) { setTimeout(function () { if (root === me) fn(); }, ms); }
    function button(text, off, fn) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn btn-ghost'; b.textContent = text; b.disabled = off;
      b.onclick = function () { if (busy) return; if (S) { S.ensure(); S.click(); } fn(); };
      moves.appendChild(b);
    }
    function menu() {
      busy = false;
      moves.innerHTML = '';
      button('Огненный шар', false, function () {
        const d = 20 + Math.floor(Math.random() * 9);
        fireball(false);
        hit(d, 'Шар прилетел баннику в морду: −' + d, false, 600);
      });
      button('Щит из пара', false, function () { shieldUp(); hit(0, 'Маг поднял щит из пара.', true, 0); });
      button('Пирожок Димы (' + pies + ')', !pies, function () {
        pies--; hp = Math.min(100, hp + 35); pie(); hit(0, 'Дима кинул пирожок. Ура победа: +35', false, 550);
      });
      button(ulta ? (turn < 4 ? 'Вся стипуха (ход 4)' : 'Вся стипуха') : 'Стипухи нет', !ulta || turn < 4, function () {
        ulta = false;
        const d = 50 + Math.min(20, Math.round(money / 250));
        fx(me, 'boss-ulta');
        fireball(true);
        hit(d, 'Илья потратил всё за один ход: −' + d, false, 600);
      });
    }
    function hit(d, msg, shield, wait) {
      busy = true; moves.innerHTML = '';
      foe = Math.max(0, foe - d);
      if (d && S && S.fire) S.fire();
      later(wait, function () {
        log.textContent = msg; bars();
        if (!foe) { later(900, win); return; }
        later(900, function () { answer(shield); });
      });
    }
    function answer(shield) {
      const big = strong;
      let d = big ? 42 : 15;
      let msg = big ? 'Банник окатил крутым кипятком' : 'Банник хлестнул веником';
      if (shield) { d = Math.round(d / 5); msg += ', но щит всё вернул ему'; }
      foeAttack(big);
      later(600, function () {
        hp = Math.max(0, hp - d);
        if (shield) {
          foe = Math.max(1, foe - (big ? 18 : 6));
          burst('fx-steam', spot(mag, 0.55), 10, 75);
          fx(side, 'boss-hurt');
        } else { fx(mag, 'boss-hurt'); fx(me, 'boss-shake'); }
        log.textContent = msg + ': −' + d;
        bars(); turn++;
        if (!hp) { later(1200, lose); return; }
        later(1100, next);
      });
    }
    function next() {
      let msg = '';
      if (phase === 1 && foe <= MAX * 0.65) {
        phase = 2;
        side.innerHTML = '<img class="boss-foe boss-copy" alt="" src="' + FRIEND + (vars.bad || 'dima') + '/00.png">';
        q('.foe-name').textContent = 'Двойник';
        msg = 'Банник принял облик друга! Фёдоров поддаёт пару: двойник поплыл. ';
        foe -= 12;
      } else if (phase === 2 && foe <= MAX * 0.3) {
        phase = 3;
        side.innerHTML = ''; side.appendChild(bannik());
        side.classList.add('boss-giant');
        q('.foe-name').textContent = 'Хозяин бани';
        if (window.Scare) window.Scare(function () {});
        msg = 'Банник вырос до потолка! Апанасенко так хуеет, что тот отвлёкся. ';
        foe -= 8;
      }
      strong = turn % 3 === 0;
      bars();
      log.textContent = msg + (strong ? '⚠ Банник кипятит воду. Мощный удар!' : 'Твой ход.');
      menu();
    }
    function lose() {
      log.textContent = 'Маг упал. Пар гаснет…';
      busy = false; moves.innerHTML = '';
      button('…', false, function () { stop(); done(false); });
    }
    function win() {
      log.textContent = 'Банник трещит по швам. Проклятье спадает…';
      side.classList.remove('boss-giant');
      fx(side, 'boss-change');
      if (S && S.magic) S.magic();
      later(1300, function () {
        side.classList.remove('boss-change');
        side.innerHTML = '<img class="boss-foe" alt="" src="' + FRIEND + 'iskhak/00.png">';
        q('.foe-name').textContent = 'Исхак';
        q('.hp-foe').style.width = '100%';
        log.textContent = 'Из пара выходит… Исхак!';
        busy = false;
        button('Дальше', false, function () { stop(); done(true); });
      });
    }
    bars();
    log.textContent = 'Банник забрал стипуху и всё равно не отдал Платонова. Бой!';
    menu();
  }
  window.Boss = { start: start, stop: stop };
})();
