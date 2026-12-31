/* «Третий пар»: детектив-хоррор после основной истории. */
(function () {
  'use strict';
  const title = document.getElementById('title-screen');
  const S = window.Sound;
  const N = { me: 'Я', dima: 'Дима', ilya: 'Илья', fedorov: 'Фёдоров', apanasenko: 'Апанасенко', platonov: 'Платонов', mag: 'Илюха Маг' };
  // habit — привычка; truth / fake — ответ настоящего и подменыша; note — улика из телефона
  const P = {
    dima: { habit: 'Дима всегда за еду и победу', truth: 'По факту, я пирожки считал. Осталось два. Потом ноль, ура победа', fake: 'Благодарю, я не голоден и ничего не считал', note: 'у него на тарелке пирожок. нетронутый' },
    ilya: { habit: 'У Ильи деньги не живут и дня', truth: 'Какие деньги? Я вчера всё проебал', fake: 'Все мои деньги на месте. Я их берегу', note: 'он пересчитывает деньги. второй день те же' },
    fedorov: { habit: 'Фёдоров вечно зовёт хавать', truth: 'Бл, да какой допрос. Хавать идём?', fake: 'Есть мне не хочется. Давайте просто посидим', note: 'он сказал что есть не хочет. вообще' },
    apanasenko: { habit: 'Апанасенко от всего хуеет', truth: 'Я хуею с вас. Типо я похож на нечисть?', fake: 'Это весьма тревожная ситуация', note: 'он увидел тень и вообще не удивился' },
  };

  const root = document.createElement('div');
  root.className = 'third';
  root.innerHTML = '<img class="t-char" alt=""><div class="t-box"><b></b><p></p><div class="t-opts"></div></div><button class="btn btn-ghost t-exit" type="button">Выйти</button>';
  document.body.appendChild(root);
  const img = root.querySelector('.t-char'), who = root.querySelector('b'), text = root.querySelector('p'), opts = root.querySelector('.t-opts');
  let run = 0, ac = null;

  function options(list) {                       // после выхода промис не разрешается
    const id = run;
    return new Promise(function (done) {
      opts.innerHTML = '';
      list.forEach(function (label, i) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'btn btn-ghost'; b.textContent = label;
        b.onclick = function () {
          if (S) { S.ensure(); S.click(); }
          if (id === run) { opts.innerHTML = ''; done(i); }
        };
        opts.appendChild(b);
      });
    });
  }
  function say(k, line) {
    who.textContent = N[k] || '';
    text.textContent = line;
    const sprite = k === 'mag' ? 'ilya_mag' : k;
    img.hidden = !(P[k] || k === 'platonov' || k === 'mag');
    if (!img.hidden) img.src = 'assets/chars/' + sprite + '/00.png';
    return options(['Дальше']);
  }
  async function lines(list) { for (const l of list) await say(l[0], l[1]); }
  function bg(name) { root.style.backgroundImage = 'url(assets/bg/bg_' + name + '.png)'; }

  function shriek() {
    if (!ac || (S && S.isMuted())) return;
    const t = ac.currentTime, out = ac.createGain();
    out.gain.setValueAtTime(0.7, t);
    out.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    out.connect(ac.destination);
    [620, 667, 1490].forEach(function (f) {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 0.45, t + 1);
      o.connect(out); o.start(t); o.stop(t + 1.1);
    });
    const buf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const n = ac.createBufferSource(); n.buffer = buf; n.connect(out); n.start(t);
  }

  // морда банника: рисуется кодом, на весь экран, без мигания
  function face() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64; c.className = 't-scare';
    const g = c.getContext('2d');
    const box = function (color, x, y, w, h) { g.fillStyle = color; g.fillRect(x, y, w, h); };
    box('#000', 0, 0, 64, 64);
    for (let i = 0; i < 90; i++) box('#2b2118', 8 + Math.random() * 48, 2 + Math.random() * 50, 2, 6 + Math.random() * 14);
    box('#8f9c8a', 16, 10, 32, 42); box('#6d7a6b', 20, 52, 24, 6);
    [19, 36].forEach(function (x) { box('#0a0505', x, 20, 10, 11); box('#fff', x + 2, 22, 6, 6); box('#e00', x + 4, 24, 2, 2); });
    box('#3a0004', 21, 38, 22, 17);
    for (let x = 22; x < 42; x += 4) { box('#e8e2c8', x, 38, 2, 5); box('#e8e2c8', x + 2, 50, 2, 5); }
    return c;
  }
  function scare() {
    const id = run, c = face();
    root.appendChild(c);
    shriek();
    if (navigator.vibrate) navigator.vibrate(400);
    return new Promise(function (done) { setTimeout(function () { c.remove(); if (id === run) done(); }, 1200); });
  }

  async function story() {
    const names = Object.keys(P);
    const bad = names[Math.floor(Math.random() * names.length)];
    let clues = 0;

    bg('room_warm');
    await say('', 'Звук лучше включить погромче… но будет резкий скример с криком.');
    await lines([
      ['', 'Глава 1. Кто занял пар. Был третий пар, а третий, по поверью, принадлежит хозяину бани. Заняли его мы.'],
      ['me', 'Запоминаем друг друга. ' + names.map(function (k) { return P[k].habit; }).join('. ') + '.'],
      ['platonov', 'Я за вениками. Без меня не хавать'],
      ['', 'Гаснет свет. Платонова нет пять минут. Десять. Окно бани запотело изнутри…'],
    ]);
    bg('banya_cold');
    await scare();
    await say('', 'На стекле остался след ладони и слова: «ОДИН МОЙ». Платонова внутри нет.');

    await say('', 'Глава 2. Следы. До рассвета успеем проверить только три места.');
    const places = [
      ['Мокрые следы', 'Следы ведут из бани в дом. Обратно ни одного. Значит, кто-то из нас вышел оттуда лишним.', true],
      ['Телефон Платонова', 'Последняя заметка: «' + P[bad].note + '»', true],
      ['Веник', 'На венике чужие волосы, серые и мокрые. А пар всё ещё горячий, хотя печь остыла.', true],
      ['Погреб', 'Банки, картошка, холод. Пока лазили, потеряли полчаса.', false],
    ];
    for (let i = 0; i < 3; i++) {
      const p = places.splice(await options(places.map(function (x) { return x[0]; })), 1)[0];
      if (p[2]) clues++;
      await say('', p[1]);
    }

    bg('room_cold');
    await say('', 'Глава 3. Нас шестеро. Платонов ушёл, нас должно быть пятеро вместе со мной. На столе шесть кружек, и все тёплые.');
    await say(bad, 'Я всё это время был с остальными. Отвечаю');
    await scare();
    await say('me', 'Кто-то из них не тот, кем кажется.');

    await say('', 'Глава 4. Допрос. Спросите каждого и вспомните привычки.');
    const left = names.slice();
    while (left.length) {
      const k = left.splice(await options(left.map(function (x) { return 'Спросить: ' + N[x]; })), 1)[0];
      await say(k, k === bad ? P[k].fake : P[k].truth);
    }

    bg('banya_cold');
    await say('', 'Глава 5. Третий пар. Печь снова горит сама. Назовите подменыша.');
    const list = names.concat('mag');
    const canMag = bad !== 'ilya' && clues === 3 && +read('bng.stipend.best') > 0;
    const pick = list[await options(names.map(function (x) { return N[x]; }).concat(canMag ? ['Позвать Илюху Мага'] : []))];

    if (pick === 'mag') {
      bg('banya_steam');
      await lines([
        ['mag', 'Банник. Забирай всю мою стипуху и отдай пацана'],
        ['', 'Из пара высовывается серая рука, берёт деньги и выталкивает Платонова.'],
        ['platonov', 'Я готов. Хавать есть чё?'],
      ]);
      return end('Секретная: сделка', 'Банник доволен. Илья снова без денег уже через минуту после получения.');
    }
    if (pick !== bad) {
      await say(pick, 'Вы чё, серьёзно? Это же я…');
      await say(bad, 'Спасибо, что выбрали не меня.');
      await scare();
      return end('Плохая: чужой пар', 'Из бани уехали все. Только под именем «' + N[bad] + '» теперь едет банник.');
    }
    await say(bad, 'Как ты понял…');
    await scare();
    if (clues === 3) {
      bg('banya_steam');
      await say('platonov', 'Пацаны, я там в пару сидел. Респект, что вытащили');
      return end('Истинная: все дома', 'Баннику оставили веник и третий пар. Он больше никого не берёт.');
    }
    bg('arrival');
    await say('', 'Утром все садятся в машину. Платонов молчит, потом тихо говорит: «Затопим ещё разок?»');
    return end('Обычная: не все улики', 'Подменыша выгнали, но вернулся ли настоящий Платонов, никто не знает.');
  }

  function read(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  async function end(name, line) {
    let got = read('bng.third.ends').split('|').filter(Boolean);
    if (got.indexOf(name) < 0) got.push(name);
    try { localStorage.setItem('bng.third.ends', got.join('|')); } catch (e) {}
    who.textContent = 'Концовка. ' + name;
    text.textContent = line + ' Открыто концовок: ' + got.length + ' из 4.';
    if (await options(['Сыграть ещё раз', 'В меню']) === 0) start(); else close();
  }
  function start() { run++; img.hidden = true; story(); }
  function close() { run++; root.classList.remove('show'); const c = root.querySelector('.t-scare'); if (c) c.remove(); }
  root.querySelector('.t-exit').onclick = close;
  window.addEventListener('keydown', function (e) {
    if (!root.classList.contains('show')) return;
    e.stopPropagation();                         // клавиши не должны управлять игрой под экраном
    if (e.key === 'Escape') close();
  }, true);

  const open = document.createElement('button');
  open.type = 'button'; open.className = 'btn btn-ghost'; open.textContent = 'Третий пар';
  open.onclick = function (e) {
    e.stopPropagation();
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    if (S) { S.ensure(); S.click(); }
    root.classList.add('show');
    start();
  };
  title.querySelector('.title-actions').appendChild(open);
})();
