/* Мини-игры и кликабельные предметы на фонах. */
(function () {
  'use strict';
  const $ = function (id) { return document.getElementById(id); };
  const S = window.Sound;
  const click = function () { if (S) { S.ensure(); S.click(); } };
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  // ───────────── предметы: [x, y] в пикселях фона 480×270 ─────────────
  const house = [
    [180, 150, 'Дима', 'О, свет горит. Значит за свет кто-то платит. Не Илюха'],
    [330, 145, 'Фёдоров', '«БАНЯ». Ну хоть не наврали'],
  ];
  const ITEMS = {
    arrival: house.concat([[201, 45, 'Платонов', 'Труба есть. Дыма нет. Я готов расстраиваться']]),
    exterior_night: house.concat([[340, 35, 'Апанасенко', 'Луна ваще имба']]),
    room_warm: [
      [50, 70, 'Дима', 'Банки с вареньем. Ура победа'],
      [112, 45, 'Фёдоров', 'Лампа робит. Уже праздник'],
      [232, 70, 'Илья', 'Снег. Красиво. Можно я посплю'],
      [322, 68, 'Апанасенко', 'Картина типо дорогая? Илюха бы купил'],
      [405, 70, 'Платонов', 'В кастрюле есть чё хавать?'],
    ],
    banya_cold: [
      [77, 50, 'Дима', 'Дует пиздец'],
      [155, 70, 'Фёдоров', 'Веник норм. Париться только негде'],
      [398, 120, 'Илья', 'Камни холодные. Как мой кошелёк'],
      [262, 205, 'Платонов', 'Вода ледяная, не советую'],
    ],
    banya_corner: [
      [115, 68, 'Я', 'За окном минус, внутри тоже'],
      [351, 75, 'Дима', 'Веником его разбудить?'],
      [336, 195, 'Фёдоров', 'Пустая шайка. Как планы на пар'],
    ],
  };
  // в холодной горнице те же предметы, что и в тёплой
  ITEMS.room_cold = ITEMS.room_warm.filter(function (it) { return it[2] !== 'Платонов'; });
  ITEMS.banya_steam = [[77, 50, 'Дима', 'Всё запотело, заебись'], [155, 70, 'Фёдоров', 'Ща как отхожу веником']];

  const stage = $('stage');
  const layer = el('div', 'hotspots');
  const bubble = el('div', 'hot-bubble hidden');
  stage.insertBefore(layer, $('fx-flash'));
  layer.appendChild(bubble);
  let bg = '', spots = [], timer = 0;

  function place() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const k = Math.max(w / 480, h / 270);                 // как background-size: cover
    spots.forEach(function (s) {
      const x = (w - 480 * k) / 2 + s.x * k, y = (h - 270 * k) / 2 + s.y * k;
      s.node.style.left = x + 'px';
      s.node.style.top = y + 'px';
      s.node.hidden = x < 22 || x > w - 22 || y < 56 || y > h - 22;
    });
  }

  function rebuild() {
    const on = stage.querySelector('.bg.on');
    const m = on && on.style.backgroundImage.match(/bg_(\w+)\.png/);
    if (!m || m[1] === bg) return;
    bg = m[1];
    spots.forEach(function (s) { s.node.remove(); });
    bubble.classList.add('hidden');
    spots = (ITEMS[bg] || []).map(function (it) {
      const node = el('button', 'hotspot');
      node.type = 'button';
      node.setAttribute('aria-label', 'Осмотреть предмет');
      node.addEventListener('keydown', function (ev) { ev.stopPropagation(); });
      node.addEventListener('click', function (ev) {
        ev.stopPropagation();                             // не листаем диалог
        click();
        bubble.textContent = it[2] + ': ' + it[3];
        bubble.classList.remove('hidden');
        clearTimeout(timer);
        timer = setTimeout(function () { bubble.classList.add('hidden'); }, 2800);
      });
      layer.appendChild(node);
      return { x: it[0], y: it[1], node: node };
    });
    place();
  }
  new MutationObserver(rebuild).observe(stage, { subtree: true, attributes: true, attributeFilter: ['class', 'style'], childList: false });
  window.addEventListener('resize', place);

  // ───────────── меню мини-игр ─────────────
  const title = $('title-screen');
  const menu = el('div', 'chapters mini');
  const panel = el('div', 'chapters-panel');
  menu.appendChild(panel);
  title.appendChild(menu);

  const BEST = 'bng.stipend.best';
  let loop = 0, spawner = 0;
  function best() { try { return +localStorage.getItem(BEST) || 0; } catch (e) { return 0; } }
  function stop() { clearInterval(loop); clearInterval(spawner); }
  function close() { stop(); menu.classList.remove('show'); }
  function button(text, cls, fn) {
    const b = el('button', 'btn ' + cls, text);
    b.type = 'button';
    b.addEventListener('click', function (ev) { ev.stopPropagation(); click(); fn(); });
    return b;
  }
  function screen(head, nodes) {
    stop();
    panel.innerHTML = '';
    panel.appendChild(el('div', 'chapters-head', head));
    nodes.forEach(function (n) { panel.appendChild(n); });
  }
  function list() {
    screen('Мини-игры', [
      button('Стипуха Ильи', 'btn-primary', intro),
      button('Назад', 'btn-ghost', close),
    ]);
  }
  function intro() {
    screen('Стипуха Ильи', [
      el('p', 'mini-text', 'Илье пришли 5000 ₽. Продержи деньги 30 секунд: тапай по покупкам, пока Илья их не оплатил.'),
      el('p', 'mini-text', 'Рекорд: ' + best() + ' ₽'),
      button('Старт', 'btn-primary', play),
      button('Назад', 'btn-ghost', list),
    ]);
  }

  const BUYS = [['Шаурма', 250], ['Скин в кс', 900], ['Игра на ggsel', 400], ['Такси до кб', 350], ['Энергетик', 150], ['Новые наушники', 1200], ['Пицца на всех', 800], ['Донат в дбд', 600]];

  function play() {
    let money = 5000, left = 30;
    const info = el('div', 'mini-info');
    const field = el('div', 'mini-field');
    screen('Не дай потратить!', [info, field, button('Выйти', 'btn-ghost', list)]);
    const show = function () { info.textContent = money + ' ₽ · ' + Math.ceil(left) + ' с'; };
    const items = [];
    const spawn = function () {
      const buy = BUYS[Math.floor(Math.random() * BUYS.length)];
      const b = el('button', 'mini-buy', buy[0] + ' −' + buy[1]);
      b.type = 'button';
      b.style.left = Math.random() * 100 + '%';
      b.style.top = Math.random() * 100 + '%';
      b.style.transform = 'translate(-' + b.style.left + ',-' + b.style.top + ')';
      // чем дальше, тем меньше времени на реакцию
      const item = { node: b, price: buy[1], life: 1.1 + left / 30 };
      b.addEventListener('pointerdown', function (ev) {
        ev.stopPropagation();
        click();
        items.splice(items.indexOf(item), 1);
        b.remove();
      });
      items.push(item);
      field.appendChild(b);
    };
    let ticks = 0;
    loop = setInterval(function () {
      // ушли из меню (например, начали игру) — останавливаемся
      if (!title.classList.contains('active')) { close(); return; }
      left -= 0.1;
      items.slice().forEach(function (it) {
        it.life -= 0.1;
        if (it.life > 0) return;
        money = Math.max(0, money - it.price);
        items.splice(items.indexOf(it), 1);
        it.node.remove();
      });
      if (++ticks % (left > 15 ? 8 : 5) === 0) spawn();
      show();
      if (money <= 0 || left <= 0) finish(money);
    }, 100);
    spawn();
    show();
  }

  function finish(money) {
    if (money > best()) { try { localStorage.setItem(BEST, money); } catch (e) {} }
    screen(money > 0 ? 'Ура победа!' : 'Стипухи больше нет', [
      el('p', 'mini-text', money > 0 ? 'Спасено ' + money + ' ₽. Илья потратит их через час.' : 'Илья: «Не, ну почему за день. За полминуты»'),
      button('Ещё раз', 'btn-primary', play),
      button('Назад', 'btn-ghost', list),
    ]);
  }

  const open = button('Мини-игры', 'btn-ghost', function () { list(); menu.classList.add('show'); });
  title.querySelector('.title-actions').appendChild(open);
  window.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') close(); });
})();
