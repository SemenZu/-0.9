/* Финальная сцена с Хозяином Кошмаров после каждой концовки. */
(function () {
  'use strict';
  const S = window.Sound;
  const laugh = new Audio('assets/sfx/smeh_hozyaina.mp3');
  laugh.preload = 'auto';
  [ 'assets/boss/hozyain.png', 'assets/boss/hozyain_face.png' ].forEach(function (src) { new Image().src = src; });
  // концовка: [что происходит, что говорит Бактияр]
  const SCENES = {
    quiet: ['Все уже клюют носом. В дверь тихо и очень вежливо стучат.', 'Не вставайте. Я подожду, пока вы уснёте.'],
    true: ['Посреди праздника тени в комнате встают и кланяются кому-то в углу.', 'Прошу прощения, что прерываю. Доедайте, пожалуйста.'],
    normal: ['За рулём сидит не тот, кто садился. Дорога за окном исчезает.', 'Пристегнитесь. Мне бы не хотелось, чтобы вы пострадали раньше времени.'],
    bad: ['Двойник стоит на коленях перед человеком в галстуке.', 'Прекрасная работа. Пригласите остальных, будьте так любезны.'],
    secret: ['Исхак падает на колени. Свет гаснет во всём доме.', 'Вы освободили моего слугу. Я не сержусь. Я просто заберу вашего Мага.'],
    death: ['Он перелистывает книгу имён и смотрит прямо на тебя.', 'Благодарю за ожидание. Теперь вы.'],
  };
  let root = null, timers = [];

  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    laugh.pause();
    if (root) { root.remove(); root = null; }
  }
  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }

  function play(id, done) {
    stop();
    const scene = SCENES[id];
    if (!scene) { done(); return; }
    root = document.createElement('div');
    root.className = 'finale';
    root.innerHTML = '<div class="finale-art"></div><p class="finale-text"></p><button type="button" class="btn btn-ghost finale-next">Дальше</button>';
    document.body.appendChild(root);
    const art = root.querySelector('.finale-art'), text = root.querySelector('.finale-text'), next = root.querySelector('.finale-next');
    let step = 0;
    function picture(name, cls) {
      art.innerHTML = '';
      const i = new Image();
      i.src = 'assets/boss/' + name + '.png'; i.alt = ''; i.className = cls;
      art.appendChild(i);
    }
    function finish() { stop(); done(); }
    function advance() {
      step++;
      if (step === 1) {
        picture('hozyain', 'finale-full');
        text.textContent = 'Бактияр, Хозяин Кошмаров: «' + scene[1] + '»';
        return;
      }
      // сначала глаза, потом лицо, потом надпись; пропустить можно через 3,5 с
      next.hidden = true;
      text.textContent = '';
      picture('hozyain_face', 'finale-eyes');
      if (!(S && S.isMuted())) {
        const p = laugh.play();
        if (p) p.catch(function () {});
      }
      laugh.currentTime = 0;
      later(3500, function () {
        next.textContent = 'Пропустить';
        next.hidden = false;
        next.onclick = finish;
      });
      later(5000, function () { text.textContent = 'Продолжение следует…'; text.classList.add('finale-title'); });
      later(10800, finish);
    }
    text.textContent = scene[0];
    next.onclick = function (e) { e.stopPropagation(); advance(); };
    root.addEventListener('click', function (e) { e.stopPropagation(); });
  }
  window.addEventListener('keydown', function (e) { if (root) e.stopImmediatePropagation(); }, true);
  window.Finale = { play: play, stop: stop };
})();
