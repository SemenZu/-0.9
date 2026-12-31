/* Резкий скример на весь экран с криком. */
(function () {
  'use strict';
  const S = window.Sound;
  const krik = new Audio('assets/sfx/skrimer_krik.wav');
  const laugh = new Audio('assets/sfx/smeh_gibel.wav');
  krik.preload = laugh.preload = 'auto';
  function play(a) {
    if (S && S.isMuted()) return;
    a.currentTime = 0;
    const p = a.play();
    if (p) p.catch(function () {});        // браузер может запретить звук до первого касания
  }
  function shriek() { laugh.pause(); play(krik); }
  let dark = null, darkTimer = 0;
  function clearDark() {
    clearTimeout(darkTimer);
    if (dark) { dark.remove(); dark = null; }
  }
  window.Laugh = { stop: function () { laugh.pause(); krik.pause(); clearDark(); } };

  // чёрный экран, пока банник смеётся
  function blackout(done) {
    clearDark();
    dark = document.createElement('div');
    dark.className = 't-scare';
    dark.addEventListener('click', function (e) { e.stopPropagation(); });
    document.body.appendChild(dark);
    krik.pause();
    play(laugh);
    darkTimer = setTimeout(function () { clearDark(); done(); }, S && S.isMuted() ? 2000 : 7000);
  }

  const art = new Image();                 // грузим заранее, чтобы выскочил мгновенно
  art.src = 'assets/boss/bannik.png';
  function face() {
    const box = document.createElement('div');
    box.className = 't-scare';
    box.appendChild(art.cloneNode());
    return box;
  }
  window.Scare = function (done, then) {
    const c = face();
    document.body.appendChild(c);
    shriek();
    if (navigator.vibrate) navigator.vibrate(400);
    setTimeout(function () {
      if (then === 'laugh') blackout(done);       // сначала чёрный экран, потом убираем морду
      c.remove();
      if (then !== 'laugh') done();
    }, 1200);
  };
})();
