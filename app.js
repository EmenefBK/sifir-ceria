(() => {
  'use strict';

  const STORAGE_KEY_V1 = 'sifir_ceria_records_v1';
  const STORAGE_KEY = 'sifir_ceria_records_v2';
  const SPEED_DURATION_SEC = 60;
  const WORKSHEET_COUNT = 12;

  const TILE_PALETTE = [
    { bg: '#FFE5EC', border: '#FF8FAB', shadow: '#FB6F92', emoji: '🍓' },
    { bg: '#FFF3B0', border: '#FFD166', shadow: '#E6A925', emoji: '🐥' },
    { bg: '#D8F3DC', border: '#74C69D', shadow: '#40916C', emoji: '🐸' },
    { bg: '#DBEAFE', border: '#60A5FA', shadow: '#2563EB', emoji: '🐳' },
    { bg: '#F3E8FF', border: '#C084FC', shadow: '#9333EA', emoji: '🦄' },
    { bg: '#FFEDD5', border: '#FB923C', shadow: '#EA580C', emoji: '🦊' },
    { bg: '#CCFBF1', border: '#2DD4BF', shadow: '#0D9488', emoji: '🐢' },
    { bg: '#FCE7F3', border: '#F472B6', shadow: '#DB2777', emoji: '🌸' },
    { bg: '#FEF9C3', border: '#FACC15', shadow: '#CA8A04', emoji: '🐝' },
    { bg: '#E0E7FF', border: '#818CF8', shadow: '#4F46E5', emoji: '🚀' },
    { bg: '#DCFCE7', border: '#4ADE80', shadow: '#16A34A', emoji: '🦖' },
    { bg: '#FFE4E6', border: '#FB7185', shadow: '#E11D48', emoji: '🍉' }
  ];

  const PRAISE_WORDS = [
    'Betul! Pandainya! 🌟',
    'Hebat! Teruskan! 🎉',
    'Syabas! Tepat sekali! ✨',
    'Laju & Bijak! 🚀',
    'Wah, cemerlang! 🏆'
  ];

  // --- State ---
  const state = {
    mode: 'worksheet',      // 'worksheet' | 'speed'
    blankType: 'random',    // 'random' | 'multiplier' | 'product'
    selectedSifir: '2',     // '1'..'12' | 'mixed'
    soundOn: true,
    questions: [],
    currentIndex: 0,
    score: 0,
    streak: 0,
    maxRoundStreak: 0,
    inputBuffer: '',
    isLocked: false,
    timerId: null,
    elapsedSec: 0,
    remainingSec: SPEED_DURATION_SEC,
    trophyTab: 'top10',
    pendingSifir: null,
    resetConfirmArmed: false,
    store: loadStore()
  };

  // --- DOM Cache ---
  const el = {
    homeScreen: document.getElementById('home-screen'),
    gameScreen: document.getElementById('game-screen'),
    resultScreen: document.getElementById('result-screen'),
    homeBtn: document.getElementById('home-btn'),
    playerBtn: document.getElementById('player-btn'),
    currentPlayerName: document.getElementById('current-player-name'),
    trophyBtn: document.getElementById('trophy-btn'),
    soundBtn: document.getElementById('sound-btn'),
    soundIcon: document.getElementById('sound-icon'),
    totalStars: document.getElementById('total-stars'),
    sifirGrid: document.getElementById('sifir-grid'),
    mixedBtn: document.getElementById('mixed-btn'),
    mixedBest: document.getElementById('mixed-best'),
    modeBtns: document.querySelectorAll('.mode-btn'),
    blankBtns: document.querySelectorAll('.small-pill'),
    homeSpeech: document.getElementById('home-speech'),

    gameTitleEmoji: document.getElementById('game-title-emoji'),
    gameTitleText: document.getElementById('game-title-text'),
    timerBox: document.getElementById('timer-box'),
    timerLabel: document.getElementById('timer-label'),
    timerDisplay: document.getElementById('timer-display'),
    scoreDisplay: document.getElementById('score-display'),
    hudBestDisplay: document.getElementById('hud-best-display'),
    quitBtn: document.getElementById('quit-btn'),
    speedBarWrap: document.getElementById('speed-bar-wrap'),
    speedBarFill: document.getElementById('speed-bar-fill'),

    questionBadge: document.getElementById('question-badge'),
    streakPill: document.getElementById('streak-pill'),
    streakCount: document.getElementById('streak-count'),
    equationCard: document.getElementById('equation-card'),
    eqIndex: document.getElementById('eq-index'),
    slotA: document.getElementById('slot-a'),
    slotB: document.getElementById('slot-b'),
    slotC: document.getElementById('slot-c'),
    feedbackBanner: document.getElementById('feedback-banner'),
    feedbackEmoji: document.getElementById('feedback-emoji'),
    feedbackText: document.getElementById('feedback-text'),
    numBtns: document.querySelectorAll('.num-btn'),

    worksheetTitle: document.getElementById('worksheet-title'),
    worksheetMarkah: document.getElementById('worksheet-markah'),
    worksheetList: document.getElementById('worksheet-list'),

    resultEmoji: document.getElementById('result-emoji'),
    resultHeading: document.getElementById('result-heading'),
    resultSubtitle: document.getElementById('result-subtitle'),
    newRecordBadge: document.getElementById('new-record-badge'),
    resScore: document.getElementById('res-score'),
    resTime: document.getElementById('res-time'),
    resStars: document.getElementById('res-stars'),
    reviewSection: document.getElementById('review-section'),
    reviewList: document.getElementById('review-list'),
    playAgainBtn: document.getElementById('play-again-btn'),
    nextSifirBtn: document.getElementById('next-sifir-btn'),
    resultTop10Btn: document.getElementById('result-top10-btn'),
    backHomeBtn: document.getElementById('back-home-btn'),

    trophyModal: document.getElementById('trophy-modal'),
    closeTrophyBtn: document.getElementById('close-trophy-btn'),
    modalPlayerSub: document.getElementById('modal-player-sub'),
    modalStars: document.getElementById('modal-stars'),
    modalGames: document.getElementById('modal-games'),
    modalStreak: document.getElementById('modal-streak'),
    tabBtns: document.querySelectorAll('.tab-btn'),
    trophyTableWrap: document.getElementById('trophy-table-wrap'),
    leaderboardWrap: document.getElementById('leaderboard-wrap'),
    resetScoresBtn: document.getElementById('reset-scores-btn'),

    playerModal: document.getElementById('player-modal'),
    closePlayerBtn: document.getElementById('close-player-btn'),
    playerForm: document.getElementById('player-form'),
    playerNameInput: document.getElementById('player-name-input'),
    playerError: document.getElementById('player-error'),
    savedPlayersSection: document.getElementById('saved-players-section'),
    savedPlayersList: document.getElementById('saved-players-list'),

    confettiCanvas: document.getElementById('confetti-canvas')
  };

  // --- Audio (Web Audio API, zero external files) ---
  let audioCtx = null;

  function ensureAudio() {
    if (!state.soundOn) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.12, type = 'sine', delay = 0, gainVal = 0.14) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function sfxTap() {
    playTone(520, 0.06, 'triangle', 0, 0.08);
  }

  function sfxCorrect() {
    playTone(523.25, 0.12, 'triangle', 0, 0.15);
    playTone(659.25, 0.14, 'triangle', 0.08, 0.15);
    playTone(783.99, 0.2, 'triangle', 0.16, 0.16);
  }

  function sfxWrong() {
    playTone(280, 0.14, 'sine', 0, 0.12);
    playTone(220, 0.2, 'sine', 0.1, 0.12);
  }

  function sfxWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => playTone(n, 0.22, 'triangle', idx * 0.1, 0.16));
  }

  // --- Persistence & Cloud Sync ---
  function makePlayerId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }

  function defaultPlayer(name) {
    return {
      playerId: makePlayerId(),
      name,
      totalStars: 0,
      gamesPlayed: 0,
      bestStreak: 0,
      fastestTimeSec: null,
      worksheet: {},
      speed: {}
    };
  }

  function defaultStore() {
    return {
      currentPlayerKey: null,
      players: {}
    };
  }

  function normalizePlayerKey(name) {
    return name.trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadStore() {
    try {
      const rawV2 = localStorage.getItem(STORAGE_KEY);
      if (rawV2) {
        const parsed = JSON.parse(rawV2);
        const players = parsed.players || {};
        Object.values(players).forEach((p) => {
          if (p && !p.playerId) p.playerId = makePlayerId();
        });
        return {
          currentPlayerKey: parsed.currentPlayerKey || null,
          players
        };
      }
      // Migrate existing v1 data if present
      const rawV1 = localStorage.getItem(STORAGE_KEY_V1);
      if (rawV1) {
        const v1 = JSON.parse(rawV1);
        if (v1 && (v1.gamesPlayed > 0 || v1.totalStars > 0)) {
          const p = defaultPlayer('Pemain 1');
          p.totalStars = v1.totalStars || 0;
          p.gamesPlayed = v1.gamesPlayed || 0;
          p.bestStreak = v1.bestStreak || 0;
          p.worksheet = v1.worksheet || {};
          p.speed = v1.speed || {};
          const times = Object.values(p.worksheet)
            .filter((r) => r && r.bestScore >= 8 && typeof r.bestTimeSec === 'number')
            .map((r) => r.bestTimeSec);
          if (times.length > 0) p.fastestTimeSec = Math.min(...times);
          return {
            currentPlayerKey: null,
            players: { 'pemain 1': p }
          };
        }
      }
      return defaultStore();
    } catch {
      return defaultStore();
    }
  }

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.store));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }

  function getActivePlayer() {
    const key = state.store.currentPlayerKey;
    if (!key) return null;
    return state.store.players[key] || null;
  }

  function registerOrSelectPlayer(rawName) {
    const cleanName = rawName.trim().replace(/\s+/g, ' ');
    if (!cleanName) return null;
    const key = normalizePlayerKey(cleanName);
    if (!state.store.players[key]) {
      state.store.players[key] = defaultPlayer(cleanName);
    } else {
      state.store.players[key].name = cleanName;
      if (!state.store.players[key].playerId) {
        state.store.players[key].playerId = makePlayerId();
      }
    }
    state.store.currentPlayerKey = key;
    saveStore();
    return state.store.players[key];
  }

  function getCloudConfig() {
    const cfg = window.SIFIR_CONFIG;
    if (!cfg || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) return null;
    const url = String(cfg.SUPABASE_URL).trim().replace(/\/+$/, '');
    const key = String(cfg.SUPABASE_ANON_KEY).trim();
    if (!url || !key) return null;
    return { url, key };
  }

  function buildSupabaseHeaders(apiKey, extra = {}) {
    const headers = { apikey: apiKey, ...extra };
    if (apiKey.startsWith('eyJ')) {
      headers.Authorization = `Bearer ${apiKey}`;
    }
    return headers;
  }

  let pendingSyncPromise = null;

  async function syncScoreToCloud(player, starsEarned, roundFastestTimeSec) {
    const cfg = getCloudConfig();
    if (!cfg || !player) return false;
    try {
      const res = await fetch(`${cfg.url}/rest/v1/rpc/submit_sifir_score`, {
        method: 'POST',
        headers: buildSupabaseHeaders(cfg.key, {
          'Content-Type': 'application/json'
        }),
        body: JSON.stringify({
          p_player_id: player.playerId,
          p_name: player.name,
          p_stars_earned: starsEarned,
          p_streak: state.maxRoundStreak,
          p_fastest_time_sec: roundFastestTimeSec
        })
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async function fetchCloudTop10() {
    const cfg = getCloudConfig();
    if (!cfg) return null;
    const endpoint =
      `${cfg.url}/rest/v1/sifir_leaderboard` +
      '?select=player_id,name,total_stars,fastest_time_sec,best_streak,games_played' +
      '&games_played=gt.0' +
      '&order=total_stars.desc,fastest_time_sec.asc.nullslast,best_streak.desc,games_played.desc' +
      '&limit=10';
    const res = await fetch(endpoint, {
      headers: buildSupabaseHeaders(cfg.key)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  // --- Helpers ---
  function formatTime(totalSec) {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function pickBlankSlot(sifirKey) {
    if (state.blankType === 'multiplier') return 'b';
    if (state.blankType === 'product') return 'c';
    if (sifirKey === 'mixed') {
      const slots = ['a', 'b', 'c'];
      return slots[Math.floor(Math.random() * slots.length)];
    }
    return Math.random() < 0.5 ? 'b' : 'c';
  }

  function makeQuestion(a, b, sifirKey) {
    const product = a * b;
    const blankSlot = pickBlankSlot(sifirKey);
    const answer = blankSlot === 'a' ? a : blankSlot === 'b' ? b : product;
    return {
      a,
      b,
      product,
      blankSlot,
      answer,
      userAnswer: null,
      status: 'pending' // 'pending' | 'correct' | 'wrong'
    };
  }

  function generateWorksheetQuestions(sifirKey) {
    if (sifirKey !== 'mixed') {
      const s = Number(sifirKey);
      const multipliers = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      return multipliers.map((m) => makeQuestion(s, m, sifirKey));
    }

    const seen = new Set();
    const list = [];
    while (list.length < WORKSHEET_COUNT) {
      const a = Math.floor(Math.random() * 12) + 1;
      const b = Math.floor(Math.random() * 12) + 1;
      const sig = `${a}x${b}`;
      if (!seen.has(sig)) {
        seen.add(sig);
        list.push(makeQuestion(a, b, 'mixed'));
      }
    }
    return list;
  }

  function generateNextSpeedQuestion(sifirKey, prevQ) {
    let a, b;
    for (let tries = 0; tries < 8; tries++) {
      a = sifirKey === 'mixed' ? Math.floor(Math.random() * 12) + 1 : Number(sifirKey);
      b = Math.floor(Math.random() * 12) + 1;
      if (!prevQ || prevQ.a !== a || prevQ.b !== b) break;
    }
    return makeQuestion(a, b, sifirKey);
  }

  function getBestLabel(sifirKey, mode) {
    const player = getActivePlayer();
    if (!player) return 'Belum cuba';
    if (mode === 'worksheet') {
      const rec = player.worksheet[sifirKey];
      if (!rec) return 'Belum cuba';
      return `${rec.bestScore}/12 • ${formatTime(rec.bestTimeSec)}`;
    }
    const rec = player.speed[sifirKey];
    if (!rec) return 'Belum cuba';
    return `${rec.bestScore} Betul`;
  }

  function updateHomeSpeech() {
    const player = getActivePlayer();
    const safeName = player ? escapeHtml(player.name) : '';
    if (!player) {
      el.homeSpeech.innerHTML = 'Hai! Sila daftar nama dahulu, kemudian pilih sifir dan isi petak kosong <strong>[ ? ]</strong>!';
      return;
    }
    if (state.mode === 'worksheet') {
      el.homeSpeech.innerHTML = `Hai <strong>${safeName}</strong>! Pilih sifir dan isi petak kosong <strong>[ ? ]</strong>!`;
    } else {
      el.homeSpeech.innerHTML = `Hai <strong>${safeName}</strong>! Pilih sifir dan jawab sebanyak mungkin dalam <strong>60 saat</strong>!`;
    }
  }

  // --- Screen Navigation ---
  function showScreen(name) {
    el.homeScreen.hidden = name !== 'home';
    el.gameScreen.hidden = name !== 'game';
    el.resultScreen.hidden = name !== 'result';
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // --- Render Home ---
  function renderHome() {
    const player = getActivePlayer();
    el.currentPlayerName.textContent = player ? player.name : 'Daftar Nama';
    el.totalStars.textContent = String(player ? player.totalStars : 0);
    el.mixedBest.textContent = `Rekod: ${getBestLabel('mixed', state.mode)}`;
    updateHomeSpeech();

    el.sifirGrid.innerHTML = '';
    for (let n = 1; n <= 12; n++) {
      const key = String(n);
      const pal = TILE_PALETTE[n - 1];
      const rec = player
        ? (state.mode === 'worksheet' ? player.worksheet[key] : player.speed[key])
        : null;
      const isCrown = state.mode === 'worksheet'
        ? rec && rec.bestScore === 12
        : rec && rec.bestScore >= 10;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sifir-tile';
      btn.dataset.sifir = key;
      btn.style.setProperty('--tile-bg', pal.bg);
      btn.style.setProperty('--tile-border', pal.border);
      btn.style.setProperty('--tile-shadow', pal.shadow);

      btn.innerHTML = `
        ${isCrown ? '<span class="tile-crown" title="Tahniah!">👑</span>' : ''}
        <span class="tile-num">${pal.emoji} ${n}</span>
        <span class="tile-label">Sifir ${n}</span>
        <span class="tile-best">${getBestLabel(key, state.mode)}</span>
      `;

      btn.addEventListener('click', () => {
        sfxTap();
        startGame(key);
      });
      el.sifirGrid.appendChild(btn);
    }
  }

  // --- Start & Gameplay ---
  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startGame(sifirKey) {
    if (!getActivePlayer()) {
      state.pendingSifir = sifirKey;
      openPlayerModal();
      return;
    }
    stopTimer();
    state.selectedSifir = sifirKey;
    state.currentIndex = 0;
    state.score = 0;
    state.streak = 0;
    state.maxRoundStreak = 0;
    state.inputBuffer = '';
    state.isLocked = false;
    state.elapsedSec = 0;
    state.remainingSec = SPEED_DURATION_SEC;

    if (state.mode === 'worksheet') {
      state.questions = generateWorksheetQuestions(sifirKey);
    } else {
      state.questions = [generateNextSpeedQuestion(sifirKey, null)];
    }

    // Setup HUD
    const isMixed = sifirKey === 'mixed';
    const pal = isMixed ? { emoji: '🌈' } : TILE_PALETTE[Number(sifirKey) - 1];
    const titleLabel = isMixed ? 'Sifir Campur' : `Sifir ${sifirKey}`;
    el.gameTitleEmoji.textContent = pal.emoji;
    el.gameTitleText.textContent = titleLabel;
    el.worksheetTitle.textContent = isMixed ? 'LATIHAN: CAMPUR' : `LATIHAN: SIFIR ${sifirKey}`;
    el.hudBestDisplay.textContent = getBestLabel(sifirKey, state.mode);

    el.timerBox.classList.remove('urgent');
    if (state.mode === 'worksheet') {
      el.timerLabel.textContent = '⏱️ Masa';
      el.timerDisplay.textContent = '0:00';
      el.speedBarWrap.hidden = true;
    } else {
      el.timerLabel.textContent = '⏳ Baki Masa';
      el.timerDisplay.textContent = `${SPEED_DURATION_SEC}s`;
      el.speedBarWrap.hidden = false;
      el.speedBarWrap.setAttribute('aria-valuenow', String(SPEED_DURATION_SEC));
      el.speedBarFill.style.width = '100%';
    }

    showScreen('game');
    renderGameStep();
    startTimer();
  }

  function startTimer() {
    stopTimer();
    state.timerId = setInterval(() => {
      if (state.mode === 'worksheet') {
        state.elapsedSec += 1;
        el.timerDisplay.textContent = formatTime(state.elapsedSec);
      } else {
        state.remainingSec -= 1;
        state.elapsedSec = SPEED_DURATION_SEC - state.remainingSec;
        const clamped = Math.max(0, state.remainingSec);
        el.timerDisplay.textContent = `${clamped}s`;
        el.speedBarWrap.setAttribute('aria-valuenow', String(clamped));
        const pct = (clamped / SPEED_DURATION_SEC) * 100;
        el.speedBarFill.style.width = `${pct}%`;

        if (state.remainingSec <= 10) {
          el.timerBox.classList.add('urgent');
        }
        if (state.remainingSec <= 0) {
          stopTimer();
          finishGame();
        }
      }
    }, 1000);
  }

  function updateSlotDisplay(slotEl, value, isBlank) {
    slotEl.classList.remove('blank-box', 'has-input');
    if (!isBlank) {
      slotEl.textContent = String(value);
      return;
    }
    slotEl.classList.add('blank-box');
    if (state.inputBuffer.length > 0) {
      slotEl.textContent = state.inputBuffer;
      slotEl.classList.add('has-input');
    } else {
      slotEl.textContent = '?';
    }
  }

  function renderEquation() {
    const q = state.questions[state.currentIndex];
    el.eqIndex.textContent = `(${state.currentIndex + 1})`;
    el.equationCard.classList.remove('correct-flash', 'wrong-shake');

    updateSlotDisplay(el.slotA, q.a, q.blankSlot === 'a');
    updateSlotDisplay(el.slotB, q.b, q.blankSlot === 'b');
    updateSlotDisplay(el.slotC, q.product, q.blankSlot === 'c');

    if (state.mode === 'worksheet') {
      el.questionBadge.textContent = `Soalan ${state.currentIndex + 1} / ${WORKSHEET_COUNT}`;
      el.scoreDisplay.textContent = `${state.score}/${WORKSHEET_COUNT}`;
      el.worksheetMarkah.textContent = `Markah: ${state.score}/${WORKSHEET_COUNT}`;
    } else {
      el.questionBadge.textContent = `Soalan #${state.currentIndex + 1}`;
      el.scoreDisplay.textContent = `${state.score}`;
      el.worksheetMarkah.textContent = `Betul: ${state.score}`;
    }

    if (state.streak >= 2) {
      el.streakPill.hidden = false;
      el.streakCount.textContent = String(state.streak);
    } else {
      el.streakPill.hidden = true;
    }
  }

  function renderWorksheetPanel() {
    el.worksheetList.innerHTML = '';
    state.questions.forEach((q, idx) => {
      const li = document.createElement('li');
      li.className = 'ws-row';
      if (idx === state.currentIndex) li.classList.add('current');
      if (q.status === 'correct') li.classList.add('done-ok');
      if (q.status === 'wrong') li.classList.add('done-wrong');

      const fmtPart = (slotName, val) => {
        if (q.blankSlot !== slotName) return `<span>${val}</span>`;
        if (q.status === 'pending') {
          return `<span class="ws-blank">${idx === state.currentIndex && state.inputBuffer ? state.inputBuffer : ''}</span>`;
        }
        return `<span class="ws-blank">${q.answer}</span>`;
      };

      const statusIcon = q.status === 'correct' ? '⭐' : q.status === 'wrong' ? '❌' : idx === state.currentIndex ? '✏️' : '';

      li.innerHTML = `
        <span class="ws-eq">
          <span class="ws-num">(${idx + 1})</span>
          ${fmtPart('a', q.a)}
          <span>×</span>
          ${fmtPart('b', q.b)}
          <span>=</span>
          ${fmtPart('c', q.product)}
        </span>
        <span class="ws-status">${statusIcon}</span>
      `;
      el.worksheetList.appendChild(li);
    });

    const activeRow = el.worksheetList.children[state.currentIndex];
    if (activeRow) {
      // Scroll only inside the worksheet panel so the main page & HUD never jump
      const list = el.worksheetList;
      const rowTop = activeRow.offsetTop - list.offsetTop;
      const rowBottom = rowTop + activeRow.offsetHeight;
      if (rowTop < list.scrollTop) {
        list.scrollTop = rowTop;
      } else if (rowBottom > list.scrollTop + list.clientHeight) {
        list.scrollTop = rowBottom - list.clientHeight;
      }
    }
  }

  function setFeedback(kind, emoji, text) {
    el.feedbackBanner.classList.remove('ok', 'oops');
    if (kind) el.feedbackBanner.classList.add(kind);
    el.feedbackEmoji.textContent = emoji;
    el.feedbackText.textContent = text;
  }

  function renderGameStep() {
    renderEquation();
    renderWorksheetPanel();
    setFeedback('', '🦉', 'Isi nombor di petak kuning, kemudian tekan Semak!');
  }

  // --- Input & Answer Checking ---
  function handleDigit(digit) {
    if (state.isLocked || el.gameScreen.hidden) return;
    if (state.inputBuffer.length >= 3) return;
    sfxTap();
    state.inputBuffer += digit;
    renderEquation();
    renderWorksheetPanel();
  }

  function handleBackspace() {
    if (state.isLocked || el.gameScreen.hidden) return;
    if (state.inputBuffer.length === 0) return;
    sfxTap();
    state.inputBuffer = state.inputBuffer.slice(0, -1);
    renderEquation();
    renderWorksheetPanel();
  }

  function handleSubmit() {
    if (state.isLocked || el.gameScreen.hidden) return;
    if (state.inputBuffer.length === 0) {
      setFeedback('oops', '🤔', 'Taip nombor dahulu sebelum tekan Semak!');
      el.equationCard.classList.remove('wrong-shake');
      void el.equationCard.offsetWidth;
      el.equationCard.classList.add('wrong-shake');
      return;
    }

    const q = state.questions[state.currentIndex];
    const guess = Number(state.inputBuffer);
    q.userAnswer = guess;
    state.isLocked = true;

    if (guess === q.answer) {
      q.status = 'correct';
      state.score += 1;
      state.streak += 1;
      state.maxRoundStreak = Math.max(state.maxRoundStreak, state.streak);
      sfxCorrect();
      el.equationCard.classList.add('correct-flash');
      const praise = PRAISE_WORDS[Math.floor(Math.random() * PRAISE_WORDS.length)];
      setFeedback('ok', '🎉', praise);
    } else {
      q.status = 'wrong';
      state.streak = 0;
      sfxWrong();
      el.equationCard.classList.add('wrong-shake');
      setFeedback('oops', '💡', `Hampir! ${q.a} × ${q.b} = ${q.product} (Jawapan: ${q.answer})`);
    }

    renderWorksheetPanel();

    const delayMs = q.status === 'correct' ? 650 : 1250;
    setTimeout(() => {
      // Guard if user quit or speed timer ended during feedback delay
      if (el.gameScreen.hidden) return;
      advanceQuestion();
    }, delayMs);
  }

  function advanceQuestion() {
    state.inputBuffer = '';
    state.isLocked = false;

    if (state.mode === 'worksheet') {
      if (state.currentIndex + 1 >= WORKSHEET_COUNT) {
        stopTimer();
        finishGame();
        return;
      }
      state.currentIndex += 1;
    } else {
      const prev = state.questions[state.currentIndex];
      state.questions.push(generateNextSpeedQuestion(state.selectedSifir, prev));
      state.currentIndex += 1;
    }

    renderGameStep();
  }

  // --- Finish & Records ---
  function finishGame() {
    state.isLocked = true;
    const key = state.selectedSifir;
    const player = getActivePlayer();
    if (!player) return;

    player.gamesPlayed += 1;
    player.bestStreak = Math.max(player.bestStreak, state.maxRoundStreak);

    let isNewRecord = false;
    let earnedStars = 1;
    let roundFastestTimeSec = null;

    if (state.mode === 'worksheet') {
      const prev = player.worksheet[key];
      if (
        !prev ||
        state.score > prev.bestScore ||
        (state.score === prev.bestScore && state.elapsedSec < prev.bestTimeSec)
      ) {
        player.worksheet[key] = {
          bestScore: state.score,
          bestTimeSec: state.elapsedSec
        };
        isNewRecord = true;
      }
      if (state.score >= 8) {
        roundFastestTimeSec = state.elapsedSec;
        player.fastestTimeSec =
          player.fastestTimeSec === null
            ? state.elapsedSec
            : Math.min(player.fastestTimeSec, state.elapsedSec);
      }
      earnedStars = state.score === 12 ? 3 : state.score >= 8 ? 2 : 1;
    } else {
      const prev = player.speed[key];
      if (!prev || state.score > prev.bestScore) {
        player.speed[key] = { bestScore: state.score };
        isNewRecord = state.score > 0;
      }
      earnedStars = state.score >= 15 ? 3 : state.score >= 8 ? 2 : 1;
    }

    player.totalStars += earnedStars;
    saveStore();
    el.totalStars.textContent = String(player.totalStars);
    pendingSyncPromise = syncScoreToCloud(player, earnedStars, roundFastestTimeSec);

    // Populate Result Screen
    const sifirName = key === 'mixed' ? 'Sifir Campur (1–12)' : `Sifir ${key}`;
    if (state.mode === 'worksheet') {
      el.resScore.textContent = `${state.score}/12`;
      el.resTime.textContent = formatTime(state.elapsedSec);
      if (state.score === 12) {
        el.resultEmoji.textContent = '🏆';
        el.resultHeading.textContent = `Sempurna 12/12, ${player.name}!`;
      } else if (state.score >= 8) {
        el.resultEmoji.textContent = '🌟';
        el.resultHeading.textContent = `Bagus Sekali, ${player.name}!`;
      } else {
        el.resultEmoji.textContent = '💪';
        el.resultHeading.textContent = `Cubaan yang Baik, ${player.name}!`;
      }
      el.resultSubtitle.textContent = `Kamu sudah siapkan Latihan ${sifirName}!`;
    } else {
      el.resScore.textContent = `${state.score} Betul`;
      el.resTime.textContent = `${SPEED_DURATION_SEC}s`;
      el.resultEmoji.textContent = state.score >= 10 ? '🚀' : '⚡';
      el.resultHeading.textContent = `Masa Tamat, ${player.name}!`;
      el.resultSubtitle.textContent = `Cabaran 60 Saat untuk ${sifirName}`;
    }

    el.resStars.textContent = `+${earnedStars} ⭐`;
    el.newRecordBadge.hidden = !isNewRecord;

    // Review wrong answers
    const mistakes = state.questions.filter((q) => q.status === 'wrong');
    el.reviewList.innerHTML = '';
    if (mistakes.length > 0) {
      el.reviewSection.hidden = false;
      mistakes.forEach((m) => {
        const li = document.createElement('li');
        li.textContent = `${m.a} × ${m.b} = ${m.product}`;
        el.reviewList.appendChild(li);
      });
    } else {
      el.reviewSection.hidden = true;
    }

    // Next sifir button visibility
    if (key === 'mixed' || Number(key) >= 12) {
      el.nextSifirBtn.hidden = key === 'mixed';
      el.nextSifirBtn.textContent = '🌈 Cuba Sifir Campur';
    } else {
      el.nextSifirBtn.hidden = false;
      el.nextSifirBtn.textContent = `➡️ Sifir ${Number(key) + 1}`;
    }

    showScreen('result');
    sfxWin();
    if (isNewRecord || state.score >= 10) {
      launchConfetti();
    }
  }

  // --- Confetti ---
  function launchConfetti() {
    const canvas = el.confettiCanvas;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#ff6b6b', '#ffd166', '#4ecdc4', '#9b5de5', '#38b000', '#3a86ff'];
    const pieces = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height * 0.4,
      w: 8 + Math.random() * 8,
      h: 6 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;
    function tick() {
      frame += 1;
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (frame < 130) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(tick);
  }

  // --- Top 10 Leaderboard & Trophy Modal ---
  function getLocalTop10Players() {
    return Object.entries(state.store.players)
      .filter(([, p]) => p && p.gamesPlayed > 0)
      .sort(([, a], [, b]) => {
        if (b.totalStars !== a.totalStars) return b.totalStars - a.totalStars;
        const timeA = typeof a.fastestTimeSec === 'number' ? a.fastestTimeSec : Infinity;
        const timeB = typeof b.fastestTimeSec === 'number' ? b.fastestTimeSec : Infinity;
        if (timeA !== timeB) return timeA - timeB;
        if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
        if (b.gamesPlayed !== a.gamesPlayed) return b.gamesPlayed - a.gamesPlayed;
        return a.name.localeCompare(b.name);
      })
      .slice(0, 10)
      .map(([pKey, p]) => ({
        player_id: p.playerId || pKey,
        localKey: pKey,
        name: p.name,
        total_stars: p.totalStars,
        fastest_time_sec: p.fastestTimeSec
      }));
  }

  function renderLeaderboardRows(rows, statusKind, statusText, showRefresh) {
    el.leaderboardWrap.innerHTML = '';

    const statusBar = document.createElement('div');
    statusBar.className = `lb-status-bar ${statusKind}`;
    const statusLabel = document.createElement('span');
    statusLabel.textContent = statusText;
    statusBar.appendChild(statusLabel);

    if (showRefresh) {
      const refreshBtn = document.createElement('button');
      refreshBtn.type = 'button';
      refreshBtn.className = 'lb-refresh-btn';
      refreshBtn.textContent = '🔄 Muat Semula';
      refreshBtn.addEventListener('click', () => {
        sfxTap();
        renderLeaderboard();
      });
      statusBar.appendChild(refreshBtn);
    }
    el.leaderboardWrap.appendChild(statusBar);

    const note = document.createElement('p');
    note.className = 'lb-header-note';
    note.textContent = 'Kedudukan Top 10 berdasarkan ⭐ Bintang terbanyak & ⏱️ Masa terpantas (≥8/12)';
    el.leaderboardWrap.appendChild(note);

    if (rows.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'lb-empty';
      empty.textContent = 'Belum ada rekod pemain lagi. Jawab satu latihan untuk masuk Carta Top 10!';
      el.leaderboardWrap.appendChild(empty);
      return;
    }

    const activePlayer = getActivePlayer();
    const medals = ['🥇', '🥈', '🥉'];
    rows.slice(0, 10).forEach((p, idx) => {
      const isMe = activePlayer
        ? (p.player_id && p.player_id === activePlayer.playerId) ||
          (p.localKey && p.localKey === state.store.currentPlayerKey)
        : false;
      const rankClass = idx < 3 ? ` top-${idx + 1}` : '';
      const meClass = isMe ? ' is-me' : '';
      const rankDisplay = idx < 3 ? medals[idx] : `#${idx + 1}`;
      const fastLabel = typeof p.fastest_time_sec === 'number' ? `⏱️ ${formatTime(p.fastest_time_sec)}` : '⏱️ —';

      const row = document.createElement('div');
      row.className = `lb-row${rankClass}${meClass}`;
      row.innerHTML = `
        <span class="lb-rank">${rankDisplay}</span>
        <span class="lb-name">${escapeHtml(p.name)}${isMe ? '<span class="lb-me-tag">Anda</span>' : ''}</span>
        <span class="lb-stat">⭐ ${p.total_stars}</span>
        <span class="lb-stat lb-time">${fastLabel}</span>
      `;
      el.leaderboardWrap.appendChild(row);
    });
  }

  let leaderboardRenderNonce = 0;

  async function renderLeaderboard() {
    const nonce = ++leaderboardRenderNonce;
    const cfg = getCloudConfig();
    if (!cfg) {
      renderLeaderboardRows(
        getLocalTop10Players(),
        'local',
        '📱 Mod Tempatan (Peranti ini sahaja — isi config.js untuk Global)',
        false
      );
      return;
    }

    el.leaderboardWrap.innerHTML = '<div class="lb-empty">⏳ Memuatkan Carta Top 10 Global...</div>';
    try {
      if (pendingSyncPromise) {
        await pendingSyncPromise;
      }
      const cloudRows = await fetchCloudTop10();
      if (nonce !== leaderboardRenderNonce) return;
      renderLeaderboardRows(
        Array.isArray(cloudRows) ? cloudRows : [],
        'global',
        '🌐 Carta Global (Semua Laptop, PC, Tablet & Telefon)',
        true
      );
    } catch {
      if (nonce !== leaderboardRenderNonce) return;
      renderLeaderboardRows(
        getLocalTop10Players(),
        'local',
        '⚠️ Sambungan global gagal — papar rekod peranti ini',
        true
      );
    }
  }

  function renderTrophyModal() {
    const player = getActivePlayer();
    el.modalPlayerSub.textContent = player ? `Pemain Aktif: ${player.name}` : 'Tiada pemain aktif';
    el.modalStars.textContent = String(player ? player.totalStars : 0);
    el.modalGames.textContent = String(player ? player.gamesPlayed : 0);
    el.modalStreak.textContent = String(player ? player.bestStreak : 0);

    el.tabBtns.forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === state.trophyTab);
    });

    if (state.trophyTab === 'top10') {
      el.trophyTableWrap.hidden = true;
      el.leaderboardWrap.hidden = false;
      renderLeaderboard();
      return;
    }

    el.leaderboardWrap.hidden = true;
    el.trophyTableWrap.hidden = false;
    el.trophyTableWrap.innerHTML = '';
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', 'mixed'];
    keys.forEach((key) => {
      const cell = document.createElement('div');
      const rec = player
        ? (state.trophyTab === 'worksheet' ? player.worksheet[key] : player.speed[key])
        : null;
      const mastered = state.trophyTab === 'worksheet'
        ? rec && rec.bestScore === 12
        : rec && rec.bestScore >= 10;

      cell.className = `trophy-cell${mastered ? ' mastered' : ''}`;
      const label = key === 'mixed' ? '🌈 Campur' : `${TILE_PALETTE[Number(key) - 1].emoji} Sifir ${key}`;
      const detail = getBestLabel(key, state.trophyTab);
      cell.innerHTML = `
        <strong>${mastered ? '👑 ' : ''}${label}</strong>
        <span>${detail}</span>
      `;
      el.trophyTableWrap.appendChild(cell);
    });
  }

  function openTrophyModal(tabOverride) {
    if (tabOverride) state.trophyTab = tabOverride;
    state.resetConfirmArmed = false;
    el.resetScoresBtn.textContent = '🗑️ Padam Semua Rekod';
    renderTrophyModal();
    el.trophyModal.hidden = false;
  }

  function closeTrophyModal() {
    el.trophyModal.hidden = true;
  }

  // --- Player Registration Modal ---
  function renderSavedPlayers() {
    const entries = Object.entries(state.store.players)
      .sort(([, a], [, b]) => b.totalStars - a.totalStars || a.name.localeCompare(b.name));

    el.savedPlayersList.innerHTML = '';
    if (entries.length === 0) {
      el.savedPlayersSection.hidden = true;
      return;
    }

    el.savedPlayersSection.hidden = false;
    entries.forEach(([key, p]) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `player-chip${key === state.store.currentPlayerKey ? ' active' : ''}`;
      chip.innerHTML = `<span>👤</span><span>${escapeHtml(p.name)}</span><span>(⭐ ${p.totalStars})</span>`;
      chip.addEventListener('click', () => {
        sfxTap();
        state.store.currentPlayerKey = key;
        saveStore();
        finishPlayerSelection();
      });
      el.savedPlayersList.appendChild(chip);
    });
  }

  function openPlayerModal() {
    const player = getActivePlayer();
    el.closePlayerBtn.hidden = !player;
    el.playerError.hidden = true;
    el.playerNameInput.value = '';
    renderSavedPlayers();
    el.playerModal.hidden = false;
    setTimeout(() => el.playerNameInput.focus(), 40);
  }

  function closePlayerModal() {
    if (!getActivePlayer()) return;
    el.playerModal.hidden = true;
    state.pendingSifir = null;
  }

  function finishPlayerSelection() {
    el.playerModal.hidden = true;
    renderHome();
    if (state.pendingSifir) {
      const nextSifir = state.pendingSifir;
      state.pendingSifir = null;
      startGame(nextSifir);
    }
  }

  // --- Event Listeners ---
  el.modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      sfxTap();
      state.mode = btn.dataset.mode;
      el.modeBtns.forEach((b) => b.classList.toggle('active', b === btn));
      renderHome();
    });
  });

  el.blankBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      sfxTap();
      state.blankType = btn.dataset.blank;
      el.blankBtns.forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  el.mixedBtn.addEventListener('click', () => {
    sfxTap();
    startGame('mixed');
  });

  el.numBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.key;
      if (key === 'backspace') handleBackspace();
      else if (key === 'enter') handleSubmit();
      else handleDigit(key);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (!el.playerModal.hidden && e.key === 'Escape') {
      closePlayerModal();
      return;
    }
    if (!el.trophyModal.hidden && e.key === 'Escape') {
      closeTrophyModal();
      return;
    }
    if (el.gameScreen.hidden || !el.playerModal.hidden || !el.trophyModal.hidden) return;
    if (e.key >= '0' && e.key <= '9') {
      e.preventDefault();
      handleDigit(e.key);
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      handleBackspace();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  });

  function goHome() {
    stopTimer();
    renderHome();
    showScreen('home');
  }

  el.homeBtn.addEventListener('click', () => {
    sfxTap();
    goHome();
  });

  el.quitBtn.addEventListener('click', () => {
    sfxTap();
    goHome();
  });

  el.backHomeBtn.addEventListener('click', () => {
    sfxTap();
    goHome();
  });

  el.playAgainBtn.addEventListener('click', () => {
    sfxTap();
    startGame(state.selectedSifir);
  });

  el.nextSifirBtn.addEventListener('click', () => {
    sfxTap();
    const cur = state.selectedSifir;
    if (cur !== 'mixed' && Number(cur) < 12) {
      startGame(String(Number(cur) + 1));
    } else {
      startGame('mixed');
    }
  });

  el.resultTop10Btn.addEventListener('click', () => {
    sfxTap();
    openTrophyModal('top10');
  });

  el.soundBtn.addEventListener('click', () => {
    state.soundOn = !state.soundOn;
    el.soundBtn.setAttribute('aria-pressed', String(state.soundOn));
    el.soundIcon.textContent = state.soundOn ? '🔊' : '🔇';
    if (state.soundOn) sfxTap();
  });

  el.playerBtn.addEventListener('click', () => {
    sfxTap();
    state.pendingSifir = null;
    openPlayerModal();
  });

  el.closePlayerBtn.addEventListener('click', () => {
    sfxTap();
    closePlayerModal();
  });

  el.playerModal.addEventListener('click', (e) => {
    if (e.target === el.playerModal) closePlayerModal();
  });

  el.playerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const entered = el.playerNameInput.value;
    const player = registerOrSelectPlayer(entered);
    if (!player) {
      el.playerError.hidden = false;
      el.playerNameInput.focus();
      return;
    }
    sfxCorrect();
    finishPlayerSelection();
  });

  el.trophyBtn.addEventListener('click', () => {
    sfxTap();
    openTrophyModal();
  });

  el.closeTrophyBtn.addEventListener('click', () => {
    sfxTap();
    closeTrophyModal();
  });

  el.trophyModal.addEventListener('click', (e) => {
    if (e.target === el.trophyModal) closeTrophyModal();
  });

  el.tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      sfxTap();
      state.trophyTab = btn.dataset.tab;
      renderTrophyModal();
    });
  });

  el.resetScoresBtn.addEventListener('click', () => {
    if (!state.resetConfirmArmed) {
      state.resetConfirmArmed = true;
      el.resetScoresBtn.textContent = '⚠️ Klik sekali lagi untuk sahkan!';
      return;
    }
    state.store = defaultStore();
    saveStore();
    localStorage.removeItem(STORAGE_KEY_V1);
    state.resetConfirmArmed = false;
    el.resetScoresBtn.textContent = '✅ Rekod Dipadam!';
    renderTrophyModal();
    renderHome();
    closeTrophyModal();
    openPlayerModal();
  });

  // Init
  renderHome();
  showScreen('home');
  if (!getActivePlayer()) {
    openPlayerModal();
  }
})();
