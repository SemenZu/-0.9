/*
 * «Баня не греет» — движок визуальной новеллы.
 * Без зависимостей: титульный экран, печатающийся текст, выборы,
 * смена фонов/спрайтов, сохранение прогресса и открытых концовок.
 */
(function () {
  'use strict';

  const STORY = window.STORY || [];
  const Sound = window.Sound;

  // ───────────────────────── справочники ─────────────────────────

  // фоны, на которых идёт снег (только улица)
  const OUTDOOR = { arrival: true, exterior_night: true };

  const BG = {
    arrival: 'assets/bg/bg_arrival.png',
    exterior_night: 'assets/bg/bg_exterior_night.png',
    room_cold: 'assets/bg/bg_room_cold.png',
    room_warm: 'assets/bg/bg_room_warm.png',
    banya_cold: 'assets/bg/bg_banya_cold.png',
    banya_steam: 'assets/bg/bg_banya_steam.png',
    banya_corner: 'assets/bg/bg_banya_corner.png',
  };

  const CHARS = {
    ilya:     { name: 'Илья',      frames: 8,  tag: '#9db6d6', blink: 3 },
    ilya_mag: { name: 'Илья Маг',  frames: 12, tag: '#ff8a4c', blink: null },
    dima:     { name: 'Дима',      frames: 8,  tag: '#c9a4e6', blink: 3 },
    fedorov:  { name: 'Фёдоров',   frames: 8,  tag: '#e0b070', blink: 3 },
    platonov:   { name: 'Платонов',   frames: 8, tag: '#c9c84a', blink: 3 },
    iskhak:     { name: 'Исхак',      frames: 8, tag: '#d0707c', blink: 3 },
    apanasenko: { name: 'Апанасенко', frames: 8, tag: '#f0b03c', blink: 3 },
  };

  const SPEAKERS = {
    narrator: { name: '', tag: null },
    me:       { name: 'Я', tag: '#e9c98e' },
    unknown:  { name: '???', tag: '#c0392b' },
  };

  const ENDINGS = [
    { id: 'quiet', title: 'Тихий вечер' },
    { id: 'true', title: 'Все дома' },
    { id: 'normal', title: 'Не все улики' },
    { id: 'bad', title: 'Чужой пар' },
    { id: 'secret', title: 'Сделка' },
    { id: 'death', title: 'Последний пар' },
  ];

  const KEY_SAVE = 'bng.save.v1';
  const KEY_ENDINGS = 'bng.endings.v1';
  const KEY_MUTED = 'bng.muted.v1';
  const KEY_CHAPTERS = 'bng.chapters.v1';
  const chapterKey = function (c) { return c.kicker + '|' + c.title; };
  function getChapters() {
    const arr = readJSON(KEY_CHAPTERS, []);
    return Array.isArray(arr) ? arr : [];
  }

  const ICON_SOUND_ON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor"/><path d="M15.5 8.6a5 5 0 0 1 0 6.8M18 6a8.6 8.6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICON_SOUND_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor"/><path d="m16 9 5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  function frameUrl(id, pose) {
    const max = CHARS[id] ? CHARS[id].frames : 8;
    const p = Math.max(0, Math.min((pose | 0), max - 1));
    return 'assets/chars/' + id + '/' + String(p).padStart(2, '0') + '.png';
  }

  // ───────────────────────── DOM ─────────────────────────

  const $ = function (id) { return document.getElementById(id); };

  const titleScreen = $('title-screen');
  const gameScreen = $('game-screen');
  const stage = $('stage');
  const bgLayers = [$('bg-a'), $('bg-b')];
  const charsLayer = $('chars-layer');
  const flashEl = $('fx-flash');
  const chapterCard = $('chapter-card');
  const chapterKicker = $('chapter-kicker');
  const chapterTitle = $('chapter-title');
  const choicesVeil = $('choices-veil');
  const choicesEl = $('choices');
  const endingCard = $('ending-card');
  const hudChapter = $('hud-chapter');
  const btnSound = $('btn-sound');
  const btnHome = $('btn-home');
  const dialogueWrap = $('dialogue-wrap');
  const dialogueEl = $('dialogue');
  const speakerEl = $('speaker');
  const dialogueText = $('dialogue-text');
  const btnStart = $('btn-start');
  const btnContinue = $('btn-continue');
  const titleEndings = $('title-endings');

  // ───────────────────────── состояние ─────────────────────────

  let mode = 'title';           // title | idle | chapter | typing | ready | choice | ending
  let idx = 0;                  // индекс следующего шага сценария
  let state = emptyState();
  let chapterTimer = 0;
  let typeTimer = 0;
  const typing = { full: [], pos: 0 };
  const chars = new Map();      // id -> { el, img, slot, pose, base, blinkTimer }
  const labels = {};
  let choiceButtons = [];

  function emptyState() {
    return { bg: null, amb: null, steam: false, chapter: '', chars: [], vars: {} };
  }

  STORY.forEach(function (s, i) {
    if (s && s.label) labels[s.label] = i;
  });

  // ───────────────────────── хранилище ─────────────────────────

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function removeKey(key) {
    try { localStorage.removeItem(key); } catch (e) {}
  }

  function getEndings() {
    const arr = readJSON(KEY_ENDINGS, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveGame(atIdx) {
    writeJSON(KEY_SAVE, {
      v: 1,
      idx: atIdx,
      state: {
        bg: state.bg,
        amb: state.amb,
        steam: state.steam,
        chapter: state.chapter,
        vars: state.vars,
        chars: Array.from(chars.entries()).map(function (kv) {
          return { id: kv[0], slot: kv[1].slot, pose: kv[1].pose };
        }),
      },
    });
  }

  function loadSave() {
    const s = readJSON(KEY_SAVE, null);
    if (!s || typeof s.idx !== 'number' || s.idx < 0 || s.idx >= STORY.length) return null;
    return s;
  }

  // ───────────────────────── предзагрузка картинок ─────────────────────────

  function preload() {
    Object.keys(BG).forEach(function (k) {
      const img = new Image();
      img.src = BG[k];
    });
    Object.keys(CHARS).forEach(function (id) {
      for (let i = 0; i < CHARS[id].frames; i++) {
        const img = new Image();
        img.src = frameUrl(id, i);
      }
    });
  }

  // ───────────────────────── фон и пар ─────────────────────────

  function setBg(key, instant) {
    const url = BG[key];
    if (!url) return;
    state.bg = key;
    state.steam = key === 'banya_steam';
    stage.classList.toggle('steam-on', state.steam);
    stage.classList.toggle('snow-on', !!OUTDOOR[key]);

    const activeIdx = bgLayers[0].classList.contains('on') ? 0 : (bgLayers[1].classList.contains('on') ? 1 : -1);
    const next = bgLayers[activeIdx === 1 ? 0 : 1];
    const prev = activeIdx >= 0 ? bgLayers[activeIdx] : null;

    if (instant || !prev) {
      bgLayers.forEach(function (l) { l.classList.remove('on'); l.style.backgroundImage = ''; });
      next.style.backgroundImage = 'url("' + url + '")';
      if (prev) prev.style.backgroundImage = '';
      // включаем без анимации перехода
      next.style.transition = 'none';
      next.classList.add('on');
      void next.offsetWidth;
      next.style.transition = '';
      return;
    }
    if (prev && prev.style.backgroundImage.indexOf(url) !== -1) return;
    next.style.backgroundImage = 'url("' + url + '")';
    next.classList.add('on');
    prev.classList.remove('on');
  }

  // ───────────────────────── персонажи ─────────────────────────

  // когда героев больше трёх, они становятся плотнее
  function updateCrowd() {
    charsLayer.classList.toggle('crowd', chars.size > 3);
  }

  function createCharNode(id, slot, pose) {
    const el = document.createElement('div');
    el.className = 'char';
    el.dataset.id = id;
    el.dataset.slot = slot || 'center';
    const img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    img.src = frameUrl(id, pose || 0);
    el.appendChild(img);
    charsLayer.appendChild(el);
    // даём браузеру отрисовать стартовое состояние, затем плавно проявляем
    void el.offsetWidth;
    el.classList.add('present', 'neutral');
    const node = { el: el, img: img, slot: slot || 'center', pose: pose || 0, blinkTimer: 0, blinking: false };
    chars.set(id, node);
    updateCrowd();
    return node;
  }

  function addChar(id, slot, pose) {
    if (!CHARS[id]) return null;
    const cur = chars.get(id);
    if (cur) {
      if (slot && slot !== cur.slot) { cur.slot = slot; cur.el.dataset.slot = slot; }
      if (typeof pose === 'number' && pose !== cur.pose) setPose(id, pose);
      return cur;
    }
    return createCharNode(id, slot, pose);
  }

  function setPose(id, pose) {
    const c = chars.get(id);
    if (!c) return;
    c.pose = pose;
    c.blinking = false;
    c.img.src = frameUrl(id, pose);
  }

  function removeChar(id) {
    const c = chars.get(id);
    if (!c) return;
    chars.delete(id);
    updateCrowd();
    c.el.classList.remove('present', 'active', 'neutral', 'dim');
    setTimeout(function () {
      if (c.el.parentNode) c.el.parentNode.removeChild(c.el);
    }, 420);
  }

  function morphChar(from, to, pose) {
    if (!CHARS[to]) return;
    const src = chars.get(from);
    const slot = src ? src.slot : 'center';
    if (src) {
      chars.delete(from);
      src.el.classList.remove('present', 'active', 'neutral', 'dim');
      const oldEl = src.el;
      setTimeout(function () { if (oldEl.parentNode) oldEl.parentNode.removeChild(oldEl); }, 50);
    }
    const node = createCharNode(to, slot, typeof pose === 'number' ? pose : 8);
    node.el.classList.remove('neutral');
    node.el.classList.add('active', 'pulse');
    setTimeout(function () { node.el.classList.remove('pulse'); }, 760);
  }

  function hideChars(which) {
    if (which === 'all') {
      Array.from(chars.keys()).forEach(removeChar);
    } else if (Array.isArray(which)) {
      which.forEach(removeChar);
    } else if (typeof which === 'string') {
      removeChar(which);
    }
  }

  function highlight(speaker) {
    const isChar = !!(speaker && chars.has(speaker));
    chars.forEach(function (c, id) {
      c.el.classList.remove('active', 'dim', 'neutral');
      if (!isChar) c.el.classList.add('neutral');
      else if (id === speaker) c.el.classList.add('active');
      else c.el.classList.add('dim');
    });
  }

  // мигание персонажей в покое
  function startBlinkLoop() {
    setInterval(function () {
      if (mode !== 'ready' && mode !== 'typing') return;
      chars.forEach(function (c, id) {
        const def = CHARS[id];
        if (!def || def.blink == null) return;
        if (c.pose !== 0 || c.blinking) return;
        if (Math.random() > 0.55) return;
        c.blinking = true;
        c.img.src = frameUrl(id, def.blink);
        setTimeout(function () {
          if (!c.blinking) return;
          c.blinking = false;
          if (chars.get(id) === c && c.pose === 0) c.img.src = frameUrl(id, 0);
        }, 140);
      });
    }, 1700);
  }

  // ───────────────────────── звук ─────────────────────────

  function applyMuted() {
    const m = !!readJSON(KEY_MUTED, false);
    Sound.setMuted(m);
    btnSound.innerHTML = m ? ICON_SOUND_OFF : ICON_SOUND_ON;
    btnSound.classList.toggle('off', m);
    btnSound.setAttribute('aria-pressed', m ? 'true' : 'false');
  }

  function toggleMute() {
    const m = !Sound.isMuted();
    Sound.setMuted(m);
    if (m) { window.Laugh.stop(); }
    writeJSON(KEY_MUTED, m);
    btnSound.innerHTML = m ? ICON_SOUND_OFF : ICON_SOUND_ON;
    btnSound.classList.toggle('off', m);
    btnSound.setAttribute('aria-pressed', m ? 'true' : 'false');
    if (!m) { Sound.ensure(); Sound.click(); applyAmb(); }
  }

  function applyAmb() {
    if (state.amb) Sound.setAmb(state.amb);
  }

  function playSfx(name) {
    if (name === 'door' && Sound.door) Sound.door();
    else if (name === 'knock') Sound.knock(1);
    else if (name === 'knock_loud') Sound.knock(1.5);
    else if (name === 'magic' && Sound.magic) Sound.magic();
    else if (name === 'fire' && Sound.fire) Sound.fire();
    else if (name === 'steam' && Sound.steam) Sound.steam();
    else if (name === 'twinkle' && Sound.twinkle) Sound.twinkle();
  }

  function doFlash(color) {
    flashEl.style.background = color || '#fff';
    flashEl.classList.remove('go');
    void flashEl.offsetWidth;
    flashEl.classList.add('go');
  }

  function doShake() {
    stage.classList.remove('shake');
    void stage.offsetWidth;
    stage.classList.add('shake');
    setTimeout(function () { stage.classList.remove('shake'); }, 700);
  }

  // ───────────────────────── диалог ─────────────────────────

  function showDialogue(show) {
    dialogueWrap.classList.toggle('soft-hidden', !show);
  }

  function setSpeaker(who) {
    const isChar = !!CHARS[who];
    const info = isChar ? CHARS[who] : (SPEAKERS[who] || { name: '', tag: null });
    if (!info.name) {
      speakerEl.classList.add('hidden');
      speakerEl.textContent = '';
      dialogueEl.classList.add('narrator');
      dialogueEl.classList.remove('character');
      return;
    }
    speakerEl.classList.remove('hidden');
    dialogueEl.classList.remove('narrator');
    dialogueEl.classList.add('character');
    speakerEl.style.setProperty('--tag', info.tag || '#e0a25a');
    speakerEl.innerHTML = '<span class="speaker-gem">◆</span>' + info.name;
  }

  function typeText(text) {
    clearTimeout(typeTimer);
    const arr = Array.from(text);
    typing.full = arr;
    typing.pos = 0;
    dialogueText.textContent = '';
    dialogueEl.classList.remove('ready');
    mode = 'typing';

    const step = function () {
      typing.pos++;
      dialogueText.textContent = typing.full.slice(0, typing.pos).join('');
      if (typing.pos >= typing.full.length) { finishTyping(); return; }
      const ch = typing.full[typing.pos - 1];
      let d = 24;
      if ('!.?…'.indexOf(ch) !== -1) d = 175;
      else if (',;:—'.indexOf(ch) !== -1) d = 85;
      else if (ch === ' ') d = 14;
      if (typing.pos > 70) d *= 0.7;
      typeTimer = setTimeout(function () { if (mode === 'typing') step(); }, d);
    };
    step();
  }

  function finishTyping() {
    clearTimeout(typeTimer);
    dialogueText.textContent = typing.full.join('');
    if (mode === 'typing') mode = 'ready';
    dialogueEl.classList.add('ready');
  }

  // ───────────────────────── главы ─────────────────────────

  function showChapter(step) {
    // глава открывается в меню, только когда до неё дошли
    const seen = getChapters();
    if (seen.indexOf(chapterKey(step)) === -1) writeJSON(KEY_CHAPTERS, seen.concat(chapterKey(step)));
    state.chapter = step.kicker + ' · ' + step.title;
    hudChapter.textContent = state.chapter;
    hudChapter.classList.add('show');
    chapterKicker.textContent = step.kicker;
    chapterTitle.textContent = step.title;
    chapterCard.classList.add('show');
    showDialogue(false);
    highlight(null);
    mode = 'chapter';
    saveGame(idx + 1);
    clearTimeout(chapterTimer);
    chapterTimer = setTimeout(skipChapter, 2900);
  }

  function skipChapter() {
    if (mode !== 'chapter') return;
    clearTimeout(chapterTimer);
    chapterCard.classList.remove('show');
    mode = 'idle';
    run();
  }

  // ───────────────────────── выбор ─────────────────────────

  const val = function (x, v) { return typeof x === 'function' ? x(v) : x; };
  const visible = function (step, v) {
    return step.choice.options.filter(function (o) { return !o.when || o.when(v); });
  };

  function showChoice(step) {
    const c = step.choice;
    mode = 'choice';
    showDialogue(false);
    choicesEl.innerHTML = '';
    choiceButtons = [];

    const wrap = document.createElement('div');
    wrap.className = 'choice-box';
    wrap.style.display = 'flex';
    wrap.style.flexDirection = 'column';
    wrap.style.gap = '12px';

    const prompt = document.createElement('div');
    prompt.className = 'choice-prompt';
    prompt.textContent = c.prompt || '';
    wrap.appendChild(prompt);

    if (c.hint) {
      const hint = document.createElement('div');
      hint.className = 'choice-hint';
      hint.textContent = c.hint;
      wrap.appendChild(hint);
    }

    const list = document.createElement('div');
    list.className = 'choice-list';

    visible(step, state.vars).forEach(function (opt, i) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-option ' + (i === 0 ? 'opt-calm' : 'opt-fire');
      btn.dataset.index = String(i);

      const num = document.createElement('span');
      num.className = 'opt-num';
      num.textContent = String(i + 1);

      const body = document.createElement('span');
      body.className = 'opt-body';
      const title = document.createElement('span');
      title.className = 'opt-title';
      title.textContent = opt.text;
      body.appendChild(title);
      if (opt.desc) {
        const desc = document.createElement('span');
        desc.className = 'opt-desc';
        desc.textContent = opt.desc;
        body.appendChild(desc);
      }

      btn.appendChild(num);
      btn.appendChild(body);
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        chooseOption(i);
      });
      list.appendChild(btn);
      choiceButtons.push(btn);
    });

    wrap.appendChild(list);
    choicesEl.appendChild(wrap);
    choicesVeil.classList.add('show');
    choicesEl.classList.add('show');

    saveGame(idx);
    setTimeout(function () {
      if (choiceButtons[0]) choiceButtons[0].focus({ preventScroll: true });
    }, 60);
  }

  function chooseOption(i) {
    if (mode !== 'choice') return;
    const step = STORY[idx];
    if (!step || !step.choice) return;
    const opt = visible(step, state.vars)[i];
    if (!opt) return;
    if (opt.set) opt.set(state.vars);
    Sound.ensure();
    Sound.choose();
    hideChoice();
    const target = labels[opt.goto];
    if (typeof target === 'number') {
      idx = target + 1;
    } else {
      idx = idx + 1;
    }
    saveGame(idx);
    run();
  }

  function hideChoice() {
    choicesEl.classList.remove('show');
    choicesVeil.classList.remove('show');
    if (mode === 'choice') mode = 'idle';
    setTimeout(function () {
      if (mode !== 'choice') choicesEl.innerHTML = '';
    }, 340);
  }

  // ───────────────────────── концовки ─────────────────────────

  function showEnding(e, stepIdx) {
    mode = 'ending';
    clearTimeout(typeTimer);
    showDialogue(false);
    hideChoice();
    highlight(null);

    const opened = getEndings();
    if (opened.indexOf(e.id) === -1) {
      opened.push(e.id);
      writeJSON(KEY_ENDINGS, opened);
    }
    removeKey(KEY_SAVE);

    const slots = ENDINGS.map(function (item) {
      const got = opened.indexOf(item.id) !== -1;
      return '<span class="ending-slot' + (got ? ' got' : '') + '">' +
        '<span class="gem">' + (got ? '◆' : '◇') + '</span>' + item.title +
        (item.id === e.id ? ' · сейчас' : '') + '</span>';
    }).join('');

    endingCard.innerHTML =
      '<div class="ending-panel">' +
        '<div class="ending-kicker"></div>' +
        '<div class="ending-title"></div>' +
        '<div class="ending-orn">◆ ◆ ◆</div>' +
        '<div class="ending-subtitle"></div>' +
        '<p class="ending-text"></p>' +
        '<div class="ending-progress">' + slots + '</div>' +
        '<div class="ending-actions">' +
          '<button class="btn btn-primary" type="button" data-act="again">Пройти заново</button>' +
          '<button class="btn btn-ghost" type="button" data-act="menu">В меню</button>' +
        '</div>' +
      '</div>';

    endingCard.querySelector('.ending-kicker').textContent = e.kicker || 'Концовка';
    endingCard.querySelector('.ending-title').textContent = e.title || '';
    endingCard.querySelector('.ending-subtitle').textContent = e.subtitle || '';
    endingCard.querySelector('.ending-text').textContent = e.text || '';

    endingCard.classList.add('show');
    state.chapter = '';
    hudChapter.classList.remove('show');
    Sound.ensure();
    Sound.ending();
  }

  endingCard.addEventListener('click', function (ev) {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    ev.stopPropagation();
    Sound.click();
    const act = btn.dataset.act;
    endingCard.classList.remove('show');
    if (act === 'again') {
      startNewGame();
    } else {
      goTitle();
    }
  });

  // ───────────────────────── выполнение сценария ─────────────────────────

  function run() {
    while (idx < STORY.length) {
      const step = STORY[idx];

      if (step.label) { idx++; continue; }
      if (step.when && !step.when(state.vars)) { idx++; continue; }
      if (step.init) step.init(state.vars);
      if (step.boss) {
        mode = 'boss';
        saveGame(idx);
        const at = idx, vars = state.vars;
        window.Boss.start(vars, function (won) {
          if (mode !== 'boss' || idx !== at || state.vars !== vars) return;
          idx = won ? idx + 1 : labels[step.boss.lose] + 1;
          mode = 'idle'; run();
        });
        return;
      }
      if (step.scare) {
        mode = 'scare';
        saveGame(idx);
        const at = idx, vars = state.vars;
        window.Scare(function () {
          if (mode !== 'scare' || idx !== at || state.vars !== vars) return;
          idx++; mode = 'idle'; run();
        }, step.scare);
        return;
      }
      if (step.goto && labels[step.goto] != null) { idx = labels[step.goto] + 1; continue; }

      // ── директивы (могут идти вместе с репликой) ──
      if (step.bg) setBg(step.bg, false);
      if (step.amb) { state.amb = step.amb; applyAmb(); }
      if (step.hide) hideChars(step.hide);
      if (step.show) {
        Object.keys(step.show).forEach(function (id) { addChar(id, step.show[id]); });
      }
      if (step.morph) morphChar(step.morph.from, step.morph.to, step.morph.pose);
      if (step.pose && typeof step.pose === 'object') {
        Object.keys(step.pose).forEach(function (id) { setPose(id, step.pose[id]); });
      }
      if (step.sfx) playSfx(step.sfx);
      if (step.flash) doFlash(step.flash);
      if (step.shake) doShake();

      // ── карточка главы ──
      if (step.chapter) {
        showChapter(step.chapter);
        idx++;
        return;
      }

      // ── концовка ──
      if (step.ending) {
        mode = 'finale';
        saveGame(idx);
        const at = idx, vars = state.vars;
        window.Finale.play(step.ending.id, function () {
          if (mode !== 'finale' || idx !== at || state.vars !== vars) return;
          showEnding(step.ending, at);
        });
        return;
      }

      // ── выбор ──
      if (step.choice) {
        showChoice(step);
        return;
      }

      // ── реплика ──
      if (step.who) {
        const who = val(step.who, state.vars);
        showDialogue(true);
        hideChoice();
        endingCard.classList.remove('show');
        chapterCard.classList.remove('show');

        setSpeaker(who);
        if (CHARS[who]) {
          if (typeof step.pose === 'number') setPose(who, step.pose);
          highlight(who);
        } else {
          highlight(null);
        }

        idx++;
        // сохраняемся на текущей реплике: «Продолжить» покажет её с начала
        saveGame(idx - 1);
        typeText(val(step.text, state.vars) || '');
        return;
      }

      idx++;
    }

    // сценарий закончился (не должен, но на всякий случай)
    goTitle();
  }

  // ───────────────────────── управление ─────────────────────────

  function advance() {
    if (mode === 'chapter') { skipChapter(); return; }
    if (mode === 'typing') { finishTyping(); Sound.click(); return; }
    if (mode === 'ready') { Sound.click(); run(); return; }
  }

  gameScreen.addEventListener('click', function (ev) {
    if (ev.target.closest('.hud, .choices, .ending-card, .choice-option, .chapter-card')) return;
    if (ev.target.closest('.dialogue')) { advance(); return; }
    advance();
  });

  window.addEventListener('keydown', function (ev) {
    if (titleScreen.classList.contains('active')) return;
    if (ev.repeat) return;

    if (mode === 'choice') {
      if (/^[1-9]$/.test(ev.key)) {
        const n = parseInt(ev.key, 10) - 1;
        if (choiceButtons[n]) { ev.preventDefault(); chooseOption(n); }
      }
      return;
    }
    if (mode === 'ending') return;

    if (ev.key === ' ' || ev.key === 'Enter' || ev.code === 'Space') {
      // не мешаем нажатию на кнопки HUD
      if (ev.target && ev.target.closest && ev.target.closest('.hud')) return;
      ev.preventDefault();
      advance();
    }
  });

  btnSound.addEventListener('click', function (ev) {
    ev.stopPropagation();
    toggleMute();
  });

  btnHome.addEventListener('click', function (ev) {
    ev.stopPropagation();
    Sound.click();
    goTitle();
  });

  // ───────────────────────── экраны ─────────────────────────

  function refreshTitle() {
    const openings = getEndings();
    const count = ENDINGS.filter(function (e) { return openings.indexOf(e.id) !== -1; }).length;
    titleEndings.textContent = 'Открыто концовок: ' + count + ' из ' + ENDINGS.length;
    const save = loadSave();
    btnContinue.classList.toggle('hidden', !save);
  }

  function goTitle() {
    window.Finale.stop();
    window.Laugh.stop();
    window.Boss.stop();
    clearTimeout(chapterTimer);
    clearTimeout(typeTimer);
    mode = 'title';
    chapterCard.classList.remove('show');
    endingCard.classList.remove('show');
    choicesVeil.classList.remove('show');
    choicesEl.classList.remove('show');
    choicesEl.innerHTML = '';
    dialogueEl.classList.remove('ready');
    hudChapter.classList.remove('show');
    refreshTitle();
    gameScreen.classList.remove('active');
    titleScreen.classList.add('active');
    window.scrollTo(0, 0);
  }

  function resetStage() {
    window.Finale.stop();
    window.Laugh.stop();
    window.Boss.stop();
    clearTimeout(chapterTimer);
    clearTimeout(typeTimer);
    chars.forEach(function (c) {
      if (c.el.parentNode) c.el.parentNode.removeChild(c.el);
    });
    chars.clear();
    updateCrowd();
    charsLayer.innerHTML = '';
    chapterCard.classList.remove('show');
    endingCard.classList.remove('show');
    endingCard.innerHTML = '';
    choicesEl.classList.remove('show');
    choicesEl.innerHTML = '';
    choicesVeil.classList.remove('show');
    dialogueEl.classList.remove('ready');
    dialogueText.textContent = '';
    speakerEl.classList.add('hidden');
    stage.classList.remove('steam-on', 'snow-on', 'shake');
    flashEl.classList.remove('go');
    hudChapter.classList.remove('show');
    hudChapter.textContent = '';
  }

  function enterGame() {
    titleScreen.classList.remove('active');
    gameScreen.classList.add('active');
    Sound.ensure();
    applyMuted();
  }

  function startNewGame() {
    Sound.ensure();
    resetStage();
    state = emptyState();
    idx = 0;
    enterGame();
    mode = 'idle';
    applyMuted();
    run();
  }

  function continueGame() {
    const save = loadSave();
    if (!save || save.idx >= STORY.length) { startNewGame(); return; }
    Sound.ensure();
    resetStage();
    idx = save.idx;
    const st = save.state || {};
    state = emptyState();
    state.amb = st.amb || null;
    state.vars = st.vars || {};
    if (st.chapter) {
      state.chapter = st.chapter;
      hudChapter.textContent = st.chapter;
      hudChapter.classList.add('show');
    }
    if (st.bg && BG[st.bg]) setBg(st.bg, true);
    if (Array.isArray(st.chars)) {
      st.chars.forEach(function (c) {
        if (CHARS[c.id]) addChar(c.id, c.slot, typeof c.pose === 'number' ? c.pose : 0);
      });
    }
    enterGame();
    mode = 'idle';
    applyMuted();
    applyAmb();
    run();
  }

  // ───────────────────────── выбор главы ─────────────────────────

  const chaptersEl = $('chapters');
  const chaptersList = $('chapters-list');
  const btnChapters = $('btn-chapters');

  // Проходит сценарий без показа, выбирая на развилках вариант pick.
  // Для каждой встреченной главы запоминает, что в этот момент на сцене.
  function walkStory(pick) {
    const found = [];
    const cast = {};
    let bg = null, amb = null, route = '';
    const v = {};
    for (let i = 0; i < STORY.length; i++) {
      const s = STORY[i];
      if (s.label || (s.when && !s.when(v))) continue;
      if (s.init) s.init(v);
      if (s.goto && labels[s.goto] != null) { i = labels[s.goto]; continue; }
      if (s.bg) bg = s.bg;
      if (s.amb) amb = s.amb;
      if (s.hide) {
        (s.hide === 'all' ? Object.keys(cast) : [].concat(s.hide)).forEach(function (id) { delete cast[id]; });
      }
      if (s.show) {
        Object.keys(s.show).forEach(function (id) {
          cast[id] = { slot: s.show[id], pose: cast[id] ? cast[id].pose : 0 };
        });
      }
      if (s.morph) {
        const slot = cast[s.morph.from] ? cast[s.morph.from].slot : 'center';
        delete cast[s.morph.from];
        cast[s.morph.to] = { slot: slot, pose: typeof s.morph.pose === 'number' ? s.morph.pose : 8 };
      }
      if (s.pose && typeof s.pose === 'object') {
        Object.keys(s.pose).forEach(function (id) { if (cast[id]) cast[id].pose = s.pose[id]; });
      }
      if (s.who && typeof s.pose === 'number' && cast[s.who]) cast[s.who].pose = s.pose;
      if (s.chapter) {
        found.push({
          idx: i, chapter: s.chapter, bg: bg, amb: amb, route: route,
          cast: JSON.parse(JSON.stringify(cast)), vars: JSON.parse(JSON.stringify(v)),
        });
      }
      if (s.ending) break;
      if (s.choice) {
        const list = visible(s, v);
        const opt = (list[0].set ? list[0] : list[pick]) || list[0];
        if (opt.set) opt.set(v);
        if (!opt.set) route = opt.text;
        if (labels[opt.goto] != null) i = labels[opt.goto];
      }
    }
    return found;
  }

  function listChapters() {
    const routes = [walkStory(0), walkStory(1)];
    const all = new Map();
    routes.forEach(function (r) {
      r.forEach(function (c) { if (!all.has(c.idx)) all.set(c.idx, c); });
    });
    return Array.from(all.values()).sort(function (a, b) { return a.idx - b.idx; }).map(function (c) {
      const shared = routes.every(function (r) {
        return r.some(function (x) { return x.idx === c.idx; });
      });
      if (shared) c.route = '';
      return c;
    });
  }

  function startChapter(c) {
    Sound.ensure();
    resetStage();
    state = emptyState();
    idx = c.idx;
    state.vars = JSON.parse(JSON.stringify(c.vars));
    if (state.vars.bad) state.vars.bad = window.pickImpostor();
    state.amb = c.amb;
    if (c.bg) setBg(c.bg, true);
    Object.keys(c.cast).forEach(function (id) { addChar(id, c.cast[id].slot, c.cast[id].pose); });
    enterGame();
    mode = 'idle';
    applyAmb();
    run();
  }

  function closeChapters() {
    chaptersEl.classList.remove('show');
  }

  function openChapters() {
    chaptersList.innerHTML = '';
    const seen = getChapters();
    listChapters().forEach(function (c) {
      const locked = seen.indexOf(chapterKey(c.chapter)) === -1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chapter-item';
      btn.disabled = locked;
      [['chapter-item-kicker', c.chapter.kicker], ['chapter-item-title', locked ? '🔒 Ещё не пройдена' : c.chapter.title],
        ['chapter-item-route', !locked && c.route ? 'Путь: ' + c.route : '']].forEach(function (part) {
        if (!part[1]) return;
        const span = document.createElement('span');
        span.className = part[0];
        span.textContent = part[1];
        btn.appendChild(span);
      });
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        Sound.ensure();
        Sound.click();
        closeChapters();
        startChapter(c);
      });
      chaptersList.appendChild(btn);
    });
    chaptersEl.classList.add('show');
  }

  btnChapters.addEventListener('click', function (ev) {
    ev.stopPropagation();
    Sound.ensure();
    Sound.click();
    openChapters();
  });

  $('btn-chapters-close').addEventListener('click', function (ev) {
    ev.stopPropagation();
    Sound.click();
    closeChapters();
  });

  window.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') closeChapters();
  });

  btnStart.addEventListener('click', function (ev) {
    ev.stopPropagation();
    Sound.ensure();
    Sound.click();
    startNewGame();
  });

  btnContinue.addEventListener('click', function (ev) {
    ev.stopPropagation();
    Sound.ensure();
    Sound.click();
    continueGame();
  });

  // ───────────────────────── снег ─────────────────────────

  function initSnow() {
    const layers = [$('snow-layer'), $('title-snow')];
    layers.forEach(function (layer, li) {
      if (!layer) return;
      const count = li === 0 ? 46 : 60;
      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const f = document.createElement('span');
        f.className = 'snowflake';
        const sz = 2 + Math.random() * 3.4;
        f.style.setProperty('--x', (Math.random() * 100).toFixed(2) + '%');
        f.style.setProperty('--sz', sz.toFixed(1) + 'px');
        f.style.setProperty('--op', (0.35 + Math.random() * 0.55).toFixed(2));
        f.style.setProperty('--dur', (7 + Math.random() * 10).toFixed(1) + 's');
        f.style.setProperty('--delay', (-Math.random() * 16).toFixed(1) + 's');
        f.style.setProperty('--drift', (Math.random() * 52 - 26).toFixed(0) + 'px');
        frag.appendChild(f);
      }
      layer.appendChild(frag);
    });
  }

  // ───────────────────────── запуск ─────────────────────────

  // высота окна диалога: герои встают прямо над ним
  function trackDialogueHeight() {
    const update = function () {
      if (dialogueWrap.offsetHeight) stage.style.setProperty('--dlg-h', dialogueWrap.offsetHeight + 'px');
    };
    if (window.ResizeObserver) new ResizeObserver(update).observe(dialogueWrap);
    window.addEventListener('resize', update);
    update();
  }

  function init() {
    trackDialogueHeight();
    initSnow();
    preload();
    applyMuted();
    refreshTitle();
    startBlinkLoop();

    // разблокировка звука по первому касанию (требование мобильных браузеров)
    const unlock = function () {
      Sound.ensure();
      applyAmb();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  init();
})();
