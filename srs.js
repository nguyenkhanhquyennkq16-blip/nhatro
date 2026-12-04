(() => {
  'use strict';

  // GIỮ NGUYÊN KEY LOCALSTORAGE CŨ ĐỂ BẢO TOÀN 100% DỮ LIỆU NGƯỜI DÙNG
  const STORAGE_KEY = 'cozy_apartment_vocab_srs_v1';
  const MIN_MS = 60 * 1000;
  const DAY_MINUTES = 1440;

  // 10 từ vựng mẫu chủ đề nhà cửa / đời sống (đầy đủ pos, example, exampleVi)
  const SAMPLE_WORDS = [
    {
      word: 'landlord',
      pos: '(n)',
      phonetic: '/ˈlænd.lɔːrd/',
      meaning: 'chủ nhà cho thuê',
      example: 'The landlord fixed the leaking pipe this morning.',
      exampleVi: 'Chủ nhà cho thuê đã sửa ống nước bị rò sáng nay.'
    },
    {
      word: 'tenant',
      pos: '(n)',
      phonetic: '/ˈten.ənt/',
      meaning: 'người thuê nhà',
      example: 'Our new tenant moved into apartment 3B yesterday.',
      exampleVi: 'Người thuê nhà mới của chúng tôi đã chuyển vào căn hộ 3B hôm qua.'
    },
    {
      word: 'cozy',
      pos: '(adj)',
      phonetic: '/ˈkoʊ.zi/',
      meaning: 'ấm cúng, dễ chịu',
      example: 'The living room feels warm and cozy with soft lighting.',
      exampleVi: 'Phòng khách mang lại cảm giác ấm áp và dễ chịu với ánh đèn dịu nhẹ.'
    },
    {
      word: 'balcony',
      pos: '(n)',
      phonetic: '/ˈbæl.kə.ni/',
      meaning: 'ban công',
      example: 'She grows small herbs on her sunny balcony.',
      exampleVi: 'Cô ấy trồng những chậu thảo mộc nhỏ trên ban công đầy nắng.'
    },
    {
      word: 'furnish',
      pos: '(v)',
      phonetic: '/ˈfɜːr.nɪʃ/',
      meaning: 'trang bị nội thất',
      example: 'It took a week to furnish the studio apartment.',
      exampleVi: 'Phải mất một tuần để trang bị nội thất cho căn hộ studio.'
    },
    {
      word: 'lease',
      pos: '(n)',
      phonetic: '/liːs/',
      meaning: 'hợp đồng thuê nhà',
      example: 'They signed a one-year lease for the flat.',
      exampleVi: 'Họ đã ký hợp đồng thuê nhà một năm cho căn hộ.'
    },
    {
      word: 'utility',
      pos: '(n)',
      phonetic: '/juːˈtɪl.ə.ti/',
      meaning: 'tiện ích (điện, nước, gas)',
      example: 'The monthly rent includes all utility bills.',
      exampleVi: 'Tiền thuê hàng tháng đã bao gồm tất cả hóa đơn tiện ích.'
    },
    {
      word: 'renovate',
      pos: '(v)',
      phonetic: '/ˈren.ə.veɪt/',
      meaning: 'cải tạo, sửa sang lại',
      example: 'We plan to renovate the kitchen next spring.',
      exampleVi: 'Chúng tôi dự định cải tạo lại nhà bếp vào mùa xuân tới.'
    },
    {
      word: 'amenity',
      pos: '(n)',
      phonetic: '/əˈmen.ə.ti/',
      meaning: 'tiện nghi chung',
      example: 'A quiet rooftop garden is my favorite amenity in this building.',
      exampleVi: 'Khu vườn sân thượng yên tĩnh là tiện nghi chung yêu thích nhất của tôi ở tòa nhà này.'
    },
    {
      word: 'spacious',
      pos: '(adj)',
      phonetic: '/ˈspeɪ.ʃəs/',
      meaning: 'rộng rãi, thoáng đãng',
      example: 'The corner room has a spacious wardrobe and big windows.',
      exampleVi: 'Phòng góc có tủ quần áo rộng rãi và những ô cửa sổ lớn.'
    }
  ];

  const SAMPLE_MAP = new Map(SAMPLE_WORDS.map(item => [item.word.toLowerCase(), item]));

  const CHALLENGE_MODES = {
    dictation: {
      id: 'dictation',
      label: 'Nghe Chép Tả',
      icon: '🎧',
      pillClass: 'pill-lavender'
    },
    cloze: {
      id: 'cloze',
      label: 'Điền Từ Vào Câu Ví Dụ',
      icon: '✏️',
      pillClass: 'pill-butter'
    },
    meaning: {
      id: 'meaning',
      label: 'Gõ Từ Từ Nghĩa',
      icon: '💡',
      pillClass: 'pill-peach'
    }
  };

  // Trạng thái ứng dụng
  const state = {
    words: [],
    currentWordId: null,
    isFlipped: false,
    practiceMode: false,
    autoSpeak: true,
    filter: 'all',
    search: '',
    lastSpokenId: null
  };

  // Trạng thái Modal Thử Thách 3 Chế Độ
  const challenge = {
    open: false,
    step: 'question', // 'question' | 'result'
    mode: 'dictation', // 'dictation' | 'cloze' | 'meaning'
    wordId: null,
    wordSnapshot: null,
    isDue: true,
    hintCount: 0,
    attempts: 0,
    feedback: '',
    acceptedForms: [],
    lastResult: null,
    options: {
      title: 'Ôn tập từ vựng',
      badge: '',
      rewardText: 'Tiếp tục',
      continuous: true,
      onSuccess: null,
      onClose: null
    }
  };

  // Tham chiếu DOM
  const els = {
    canvas: document.getElementById('apartmentCanvas'),
    hudDueCount: document.getElementById('hudDueCount'),
    hudTotalCount: document.getElementById('hudTotalCount'),
    reviewArea: document.getElementById('reviewArea'),
    chkAutoSpeak: document.getElementById('chkAutoSpeak'),

    btnOpenBank: document.getElementById('btnOpenBank'),
    btnOpenAdd: document.getElementById('btnOpenAdd'),
    btnToggleSrsDrawer: document.getElementById('btnToggleSrsDrawer'),
    modalBank: document.getElementById('modalBank'),
    modalAdd: document.getElementById('modalAdd'),

    bankSearch: document.getElementById('bankSearch'),
    bankFilterGroup: document.getElementById('bankFilterGroup'),
    bankList: document.getElementById('bankList'),
    bankSummary: document.getElementById('bankSummary'),
    btnResetSample: document.getElementById('btnResetSample'),

    quizletInput: document.getElementById('quizletInput'),
    quizletPreviewCount: document.getElementById('quizletPreviewCount'),
    btnImportQuizlet: document.getElementById('btnImportQuizlet'),
    tabSingle: document.getElementById('tabSingle'),
    inputWord: document.getElementById('inputWord'),
    inputPos: document.getElementById('inputPos'),
    inputPhonetic: document.getElementById('inputPhonetic'),
    inputMeaning: document.getElementById('inputMeaning'),
    inputExample: document.getElementById('inputExample'),
    inputExampleVi: document.getElementById('inputExampleVi'),
    toast: document.getElementById('toast'),

    // Modal Thử Thách 3 Chế Độ
    modalChallenge: document.getElementById('modalVocabChallenge'),
    challengeBadge: document.getElementById('challengeModeBadge'),
    challengeContextBadge: document.getElementById('challengeContextBadge'),
    challengeTitle: document.getElementById('challengeTitle'),
    challengeBody: document.getElementById('challengeBody'),
    btnCloseChallenge: document.getElementById('btnCloseVocabChallenge')
  };

  // ---------------- TIỆN ÍCH CƠ BẢN ----------------

  function generateId() {
    return 'w_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function escapeHtml(str = '') {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeRegex(str = '') {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function normalizeAnswer(str = '') {
    return String(str)
      .trim()
      .toLowerCase()
      .replace(/[.,!?;:'"()]/g, '')
      .replace(/\s+/g, ' ');
  }

  function inferPosFromWord(wordObj) {
    if (wordObj.pos && wordObj.pos.trim()) return wordObj.pos.trim();
    const m = (wordObj.meaning || '').trim().toLowerCase();
    const w = (wordObj.word || '').trim().toLowerCase();
    if (/^\((n|v|adj|adv|prep|conj|phr)\)/.test(m)) {
      return m.match(/^\((n|v|adj|adv|prep|conj|phr)\)/)[0];
    }
    if (/(ous|ful|ive|able|ible|al|ic|y)$/.test(w) && !/(ty|ry|ny|cy)$/.test(w)) return '(adj)';
    if (/(ate|ify|ize|ise)$/.test(w)) return '(v)';
    if (/^(làm|tạo|sửa|trang bị|cải tạo|ký|thuê|mua|bán|đóng|mở)\b/.test(m)) return '(v)';
    return '(n)';
  }

  function createWordObject({ word, pos = '', phonetic = '', meaning, example = '', exampleVi = '' }) {
    const cleanWord = String(word || '').trim();
    const sample = SAMPLE_MAP.get(cleanWord.toLowerCase());
    return {
      id: generateId(),
      word: cleanWord,
      pos: String(pos || sample?.pos || '').trim(),
      phonetic: String(phonetic || sample?.phonetic || '').trim(),
      meaning: String(meaning || '').trim(),
      example: String(example || sample?.example || '').trim(),
      exampleVi: String(exampleVi || sample?.exampleVi || '').trim(),
      interval: 0,
      easeFactor: 2.5,
      nextReview: Date.now(),
      level: 0
    };
  }

  function enrichWordRecord(item) {
    if (!item || !item.word) return item;
    const sample = SAMPLE_MAP.get(String(item.word).trim().toLowerCase());
    let changed = false;

    if (typeof item.example !== 'string') {
      item.example = '';
      changed = true;
    }
    if (typeof item.exampleVi !== 'string') {
      item.exampleVi = '';
      changed = true;
    }
    if (typeof item.pos !== 'string') {
      item.pos = '';
      changed = true;
    }

    if (sample) {
      if (!item.example.trim()) {
        item.example = sample.example;
        changed = true;
      }
      if (!item.exampleVi.trim()) {
        item.exampleVi = sample.exampleVi;
        changed = true;
      }
      if (!item.pos.trim()) {
        item.pos = sample.pos;
        changed = true;
      }
      if (!item.phonetic || !item.phonetic.trim()) {
        item.phonetic = sample.phonetic;
        changed = true;
      }
    }

    return changed;
  }

  function formatDuration(minutes) {
    if (minutes < 60) return `${Math.max(1, Math.round(minutes))} phút`;
    if (minutes < DAY_MINUTES) {
      const hours = Math.round(minutes / 60);
      return `${hours} giờ`;
    }
    const days = Math.round(minutes / DAY_MINUTES);
    return `${days} ngày`;
  }

  function formatNextReview(timestamp) {
    const diffMin = Math.ceil((timestamp - Date.now()) / MIN_MS);
    if (diffMin <= 0) return 'Cần ôn ngay';
    return `Sau ${formatDuration(diffMin)}`;
  }

  let toastTimer = null;
  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2400);
  }

  // ---------------- XỬ LÝ CÂU VÍ DỤ (CLOZE & HIGHLIGHT) ----------------

  function buildWordMatchRegex(word) {
    const clean = String(word || '').trim();
    if (!clean) return null;
    const escaped = escapeRegex(clean);
    // Hỗ trợ khớp nguyên từ và dạng số nhiều / chia động từ phổ biến
    if (/^[a-zA-Z]+$/.test(clean)) {
      const stemY = clean.endsWith('y') ? `${escapeRegex(clean.slice(0, -1))}(?:y|ies|ied)` : null;
      const stemE = clean.endsWith('e') ? `${escapeRegex(clean.slice(0, -1))}(?:e|es|ed|ing)` : null;
      const pattern = stemY || stemE || `${escaped}(?:s|es|ed|ing)?`;
      return new RegExp(`\\b(${pattern})\\b`, 'i');
    }
    return new RegExp(`(${escaped})`, 'i');
  }

  function maskWordInExample(example, targetWord) {
    if (!example || !targetWord) return null;
    const regex = buildWordMatchRegex(targetWord);
    if (!regex) return null;
    const match = example.match(regex);
    if (!match) return null;
    const matchedToken = match[0];
    const masked = example.replace(regex, '________');
    return { masked, matchedToken };
  }

  function highlightWordInExample(example, targetWord) {
    if (!example) return '';
    const regex = buildWordMatchRegex(targetWord);
    if (!regex) return escapeHtml(example);
    const match = example.match(regex);
    if (!match) return escapeHtml(example);
    const idx = match.index;
    const before = escapeHtml(example.slice(0, idx));
    const hit = escapeHtml(match[0]);
    const after = escapeHtml(example.slice(idx + match[0].length));
    return `${before}<strong class="challenge-highlight">${hit}</strong>${after}`;
  }

  function buildHintDisplay(word, revealCount) {
    const chars = Array.from(String(word || '').trim());
    let letterIndex = 0;
    return chars
      .map(ch => {
        if (ch === ' ') return '   ';
        if (ch === '-' || ch === "'") return ch;
        const shown = letterIndex < revealCount ? ch : '_';
        letterIndex++;
        return shown;
      })
      .join(' ');
  }

  function countLetters(word) {
    return Array.from(String(word || '').trim()).filter(ch => ch !== ' ' && ch !== '-' && ch !== "'").length;
  }

  // ---------------- LƯU TRỮ LOCALSTORAGE ----------------

  function saveWords() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.words));
    } catch (err) {
      console.error('Không thể lưu localStorage:', err);
    }
  }

  function loadWords() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      state.words = SAMPLE_WORDS.map(createWordObject);
      saveWords();
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      state.words = Array.isArray(parsed) ? parsed : [];
      let migrated = false;
      state.words.forEach(w => {
        if (enrichWordRecord(w)) migrated = true;
      });
      if (migrated) saveWords();
    } catch {
      state.words = SAMPLE_WORDS.map(createWordObject);
      saveWords();
    }
  }

  // ---------------- PHÁT ÂM WEB SPEECH API ----------------

  let preferredVoice = null;

  function loadEnglishVoice() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    preferredVoice =
      voices.find(v => v.lang === 'en-US' && /Google|Natural|Samantha|Aria/i.test(v.name)) ||
      voices.find(v => v.lang === 'en-US') ||
      voices.find(v => v.lang.startsWith('en')) ||
      null;
  }

  if ('speechSynthesis' in window) {
    loadEnglishVoice();
    window.speechSynthesis.onvoiceschanged = loadEnglishVoice;
  }

  function speakWord(text, rate = 1.0) {
    if (!text || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = preferredVoice ? preferredVoice.lang : 'en-US';
      if (preferredVoice) utter.voice = preferredVoice;
      utter.rate = Math.max(0.5, Math.min(1.5, Number(rate) || 1.0));
      window.speechSynthesis.speak(utter);
    } catch (err) {
      console.warn('Lỗi phát âm:', err);
    }
  }

  // ---------------- THUẬT TOÁN SPACED REPETITION ----------------

  function calculateNextSRS(word, rating) {
    let { interval, easeFactor, level } = word;

    if (rating === 1) {
      return {
        interval: 1,
        easeFactor: Math.max(1.3, +(easeFactor - 0.2).toFixed(2)),
        level: 0
      };
    }

    if (rating === 2) {
      const nextInterval =
        level === 0 || interval < DAY_MINUTES
          ? 10
          : Math.max(10, Math.round(interval * 1.2));
      return {
        interval: nextInterval,
        easeFactor: Math.max(1.3, +(easeFactor - 0.15).toFixed(2)),
        level: Math.max(1, level)
      };
    }

    if (rating === 3) {
      const nextInterval =
        level === 0 || interval < DAY_MINUTES
          ? DAY_MINUTES
          : Math.round(interval * easeFactor);
      return {
        interval: nextInterval,
        easeFactor,
        level: level + 1
      };
    }

    // rating === 4 (Dễ)
    const nextInterval =
      level === 0 || interval < DAY_MINUTES
        ? DAY_MINUTES * 4
        : Math.round(Math.max(DAY_MINUTES * 4, interval * easeFactor * 1.3));
    return {
      interval: nextInterval,
      easeFactor: Math.min(3.0, +(easeFactor + 0.15).toFixed(2)),
      level: level + 1
    };
  }

  function getDueWords() {
    const now = Date.now();
    return state.words
      .filter(w => w.nextReview <= now)
      .sort((a, b) => a.nextReview - b.nextReview);
  }

  function pickNextWord(excludeId = null) {
    const due = getDueWords();
    if (due.length > 0) {
      state.practiceMode = false;
      const keepCurrent = due.find(w => w.id === state.currentWordId && w.id !== excludeId);
      return keepCurrent || due[0];
    }

    if (state.practiceMode && state.words.length > 0) {
      const sorted = [...state.words].sort((a, b) => a.nextReview - b.nextReview);
      return sorted.find(w => w.id !== excludeId) || sorted[0];
    }

    return null;
  }

  function applySrsRating(wordId, rating) {
    const word = state.words.find(item => item.id === wordId);
    if (!word) return null;

    const updated = calculateNextSRS(word, rating);
    word.interval = updated.interval;
    word.easeFactor = updated.easeFactor;
    word.level = updated.level;
    word.nextReview = Date.now() + updated.interval * MIN_MS;
    saveWords();

    window.dispatchEvent(
      new CustomEvent('srs:wordReviewed', {
        detail: { word: { ...word }, rating }
      })
    );

    if (state.currentWordId === wordId) {
      state.isFlipped = false;
      const next = pickNextWord(wordId);
      state.currentWordId = next ? next.id : null;
      state.lastSpokenId = null;
    }

    renderAll();
    return {
      word: { ...word },
      intervalText: formatDuration(updated.interval)
    };
  }

  function rateCurrentWord(rating) {
    if (!state.isFlipped || !state.currentWordId) return;
    applySrsRating(state.currentWordId, rating);
  }

  // ---------------- THỬ THÁCH TỪ VỰNG 3 CHẾ ĐỘ ----------------

  function pickChallengeWord(excludeId = null) {
    const due = getDueWords();
    if (due.length > 0) {
      const picked = due.find(w => w.id !== excludeId) || due[0];
      return { word: picked, isDue: true };
    }
    if (state.words.length === 0) return null;
    const sorted = [...state.words].sort((a, b) => a.nextReview - b.nextReview);
    const picked = sorted.find(w => w.id !== excludeId) || sorted[0];
    return { word: picked, isDue: false };
  }

  function pickRandomModeForWord(wordObj) {
    const clozeInfo = maskWordInExample(wordObj.example, wordObj.word);
    const pool = clozeInfo ? ['dictation', 'cloze', 'meaning'] : ['dictation', 'meaning'];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function prepareChallengeTurn(excludeId = null, forcedWord = null) {
    let picked = null;
    if (forcedWord) {
      const existing = state.words.find(w => w.id === forcedWord.id) || forcedWord;
      picked = { word: existing, isDue: existing.nextReview <= Date.now() };
    } else {
      picked = pickChallengeWord(excludeId);
    }

    if (!picked || !picked.word) {
      showToast('Kho từ đang trống — hãy thêm từ mới trước nhé!');
      closeChallengeModal();
      openModal('modalAdd');
      return false;
    }

    const w = picked.word;
    const mode = pickRandomModeForWord(w);
    const clozeInfo = maskWordInExample(w.example, w.word);

    const accepted = new Set([normalizeAnswer(w.word)]);
    if (clozeInfo?.matchedToken) {
      accepted.add(normalizeAnswer(clozeInfo.matchedToken));
    }

    challenge.step = 'question';
    challenge.mode = mode;
    challenge.wordId = w.id;
    challenge.wordSnapshot = { ...w };
    challenge.isDue = picked.isDue;
    challenge.hintCount = 0;
    challenge.attempts = 0;
    challenge.feedback = '';
    challenge.acceptedForms = Array.from(accepted);
    challenge.lastResult = null;

    renderChallengeModal();

    // Chế độ 1 (Nghe Chép Tả) luôn tự động phát âm; các chế độ khác tôn trọng autoSpeak
    if (mode === 'dictation') {
      speakWord(w.word, 1.0);
    }

    return true;
  }

  function openChallengeModal(options = {}) {
    if (!els.modalChallenge) return false;
    challenge.options = {
      title: options.title || 'Ôn tập từ vựng',
      badge: options.badge || '',
      rewardText: options.rewardText || (options.continuous === false ? 'Nhận thưởng' : 'Tiếp tục'),
      continuous: options.continuous !== undefined ? options.continuous : true,
      onSuccess: typeof options.onSuccess === 'function' ? options.onSuccess : null,
      onClose: typeof options.onClose === 'function' ? options.onClose : null
    };

    challenge.open = true;
    els.modalChallenge.classList.remove('hidden');

    const ok = prepareChallengeTurn(null, options.word || null);
    if (!ok) return false;
    return true;
  }

  function closeChallengeModal(silent = false) {
    if (!challenge.open) return;
    const cb = challenge.options.onClose;
    challenge.open = false;
    els.modalChallenge?.classList.add('hidden');
    if (!silent && typeof cb === 'function') {
      cb();
    }
  }

  function triggerChallengeHint() {
    if (!challenge.open || challenge.step !== 'question' || !challenge.wordSnapshot) return;
    const maxLetters = countLetters(challenge.wordSnapshot.word);
    if (challenge.hintCount < maxLetters) {
      challenge.hintCount++;
      renderChallengeModal({ preserveInput: true });
    }
  }

  function submitChallengeAnswer(rawValue) {
    if (!challenge.open || challenge.step !== 'question' || !challenge.wordSnapshot) return;
    const guess = normalizeAnswer(rawValue);
    if (!guess) return;

    challenge.attempts++;
    const isCorrect = challenge.acceptedForms.includes(guess);

    if (!isCorrect) {
      challenge.feedback = 'Chưa chính xác! Nhấn Shift để mở thêm gợi ý hoặc nghe lại (M) nhé.';
      renderChallengeModal({ preserveInput: true, shakeInput: true });
      return;
    }

    // Tự động tính mức SRS dựa trên số lần thử & gợi ý
    let rating = 4;
    if (challenge.attempts > 1 || challenge.hintCount >= 2) {
      rating = 2;
    } else if (challenge.hintCount === 1) {
      rating = 3;
    }

    const srsOutcome = applySrsRating(challenge.wordId, rating);
    const updatedWord = srsOutcome?.word || challenge.wordSnapshot;
    const intervalText = srsOutcome?.intervalText || '1 ngày';

    challenge.wordSnapshot = { ...updatedWord };
    challenge.step = 'result';
    challenge.feedback = '';
    challenge.lastResult = {
      word: { ...updatedWord },
      mode: challenge.mode,
      usedHints: challenge.hintCount,
      attempts: challenge.attempts,
      rating,
      intervalText
    };

    document.activeElement?.blur?.();
    renderChallengeModal();
    speakWord(updatedWord.word, 1.0);
  }

  function continueAfterChallengeResult() {
    if (!challenge.open || challenge.step !== 'result') return;
    const result = challenge.lastResult;
    const onSuccess = challenge.options.onSuccess;
    const isContinuous = challenge.options.continuous;

    if (typeof onSuccess === 'function') {
      onSuccess(result);
    }

    if (isContinuous) {
      prepareChallengeTurn(challenge.wordId);
    } else {
      closeChallengeModal(true);
    }
  }

  function renderChallengeModal({ preserveInput = false, shakeInput = false } = {}) {
    if (!challenge.open || !challenge.wordSnapshot || !els.challengeBody) return;

    const w = challenge.wordSnapshot;
    const modeMeta = CHALLENGE_MODES[challenge.mode] || CHALLENGE_MODES.dictation;
    const prevInputVal = preserveInput ? document.getElementById('challengeInput')?.value || '' : '';

    if (els.challengeBadge) {
      els.challengeBadge.className = `pill-tag ${modeMeta.pillClass}`;
      els.challengeBadge.textContent = `${modeMeta.icon} ${modeMeta.label}`;
    }

    if (els.challengeContextBadge) {
      const ctxLabel =
        challenge.options.badge || (challenge.isDue ? 'Từ đến hạn ôn' : 'Ôn luyện thêm');
      els.challengeContextBadge.textContent = ctxLabel;
    }

    if (els.challengeTitle) {
      els.challengeTitle.textContent = challenge.options.title || 'Ôn tập từ vựng';
    }

    // ---------- MÀN HÌNH KẾT QUẢ KHI TRẢ LỜI ĐÚNG ----------
    if (challenge.step === 'result' && challenge.lastResult) {
      const posLabel = inferPosFromWord(w);
      const nextIntervalText = challenge.lastResult.intervalText;
      const highlightedExample = w.example ? highlightWordInExample(w.example, w.word) : '';
      const continueLabel = challenge.options.rewardText || 'Tiếp tục';

      els.challengeBody.innerHTML = `
        <div class="challenge-result-banner">
          <span>✓ Chính xác</span>
          <span class="challenge-srs-badge">SRS Cấp ${w.level} • Ôn lại sau ${escapeHtml(nextIntervalText)}</span>
        </div>

        <div class="challenge-result-card">
          <div class="challenge-result-head">
            <div>
              <div class="challenge-word-row">
                <span class="challenge-word-big">${escapeHtml(w.word)}</span>
                <span class="pill-tag pill-lavender">${escapeHtml(posLabel)}</span>
              </div>
              ${w.phonetic ? `<div class="challenge-ipa">${escapeHtml(w.phonetic)}</div>` : ''}
            </div>
            <div class="challenge-audio-group">
              <button class="action-btn pill-sage" id="btnResultSpeak" type="button" title="Nghe phát âm (M)">
                <span>🔊 Nghe</span>
                <span class="key-badge">M</span>
              </button>
              <button class="action-btn pill-butter" id="btnResultSlow" type="button" title="Nghe chậm 0.7x">
                <span>🐢 0.7x</span>
              </button>
            </div>
          </div>

          <div class="challenge-meaning-line">${escapeHtml(w.meaning)}</div>

          ${
            highlightedExample
              ? `
                <div class="challenge-example-card">
                  <div class="challenge-example-en">“${highlightedExample}”</div>
                  ${w.exampleVi ? `<div class="challenge-example-vi">${escapeHtml(w.exampleVi)}</div>` : ''}
                </div>
              `
              : ''
          }
        </div>

        <div class="challenge-result-footer">
          <button class="btn btn-sage challenge-continue-btn" id="btnChallengeContinue" type="button">
            <span class="key-badge">Enter</span>
            <span>${escapeHtml(continueLabel)}</span>
          </button>
        </div>
      `;

      document.getElementById('btnResultSpeak')?.addEventListener('click', () => speakWord(w.word, 1.0));
      document.getElementById('btnResultSlow')?.addEventListener('click', () => speakWord(w.word, 0.7));
      document.getElementById('btnChallengeContinue')?.addEventListener('click', continueAfterChallengeResult);
      return;
    }

    // ---------- MÀN HÌNH CÂU HỎI (3 CHẾ ĐỘ) ----------
    let promptHtml = '';
    const posLabel = inferPosFromWord(w);

    if (challenge.mode === 'dictation') {
      promptHtml = `
        <div class="challenge-prompt-card">
          <p class="challenge-instruction">Nghe phát âm tiếng Anh và gõ chính xác từ bạn nghe được:</p>
          <div class="challenge-audio-row">
            <button class="action-btn pill-sage" id="btnChallengeSpeakNormal" type="button">
              <span>🔊 Nghe</span>
              <span class="key-badge">M</span>
            </button>
            <button class="action-btn pill-butter" id="btnChallengeSpeakSlow" type="button">
              <span>🐢 Chậm 0.7x</span>
            </button>
          </div>
          <div class="challenge-sub-hint">${countLetters(w.word)} chữ cái</div>
        </div>
      `;
    } else if (challenge.mode === 'cloze') {
      const clozeInfo = maskWordInExample(w.example, w.word);
      const maskedSentence = clozeInfo ? clozeInfo.masked : w.example;
      const viLine = w.exampleVi || w.meaning;
      promptHtml = `
        <div class="challenge-prompt-card">
          <p class="challenge-instruction">Điền từ tiếng Anh còn thiếu vào chỗ trống:</p>
          <div class="challenge-cloze-sentence">${escapeHtml(maskedSentence).replace(
            '________',
            '<span class="cloze-blank">________</span>'
          )}</div>
          <div class="challenge-cloze-vi">${escapeHtml(viLine)}</div>
          ${w.phonetic ? `<div class="challenge-ipa-pill">${escapeHtml(w.phonetic)}</div>` : ''}
        </div>
      `;
    } else {
      // Chế độ 3: Gõ Từ Từ Nghĩa
      promptHtml = `
        <div class="challenge-prompt-card">
          <p class="challenge-instruction">Nhớ lại và gõ từ tiếng Anh tương ứng:</p>
          <div class="challenge-meaning-prompt">
            <span class="pill-tag pill-lavender">${escapeHtml(posLabel)}</span>
            <span class="challenge-meaning-big">${escapeHtml(w.meaning)}</span>
          </div>
          ${w.phonetic ? `<div class="challenge-ipa-pill">${escapeHtml(w.phonetic)}</div>` : ''}
        </div>
      `;
    }

    const hintBlock =
      challenge.hintCount > 0
        ? `<div class="challenge-hint-strip">💡 Gợi ý: <code>${escapeHtml(buildHintDisplay(w.word, challenge.hintCount))}</code></div>`
        : '';

    els.challengeBody.innerHTML = `
      ${promptHtml}
      ${hintBlock}

      <form class="challenge-input-form" id="challengeAnswerForm" autocomplete="off">
        <input
          type="text"
          id="challengeInput"
          class="input-field challenge-input ${shakeInput ? 'is-shake' : ''}"
          placeholder="Gõ từ tiếng Anh rồi nhấn Enter..."
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          value="${escapeHtml(prevInputVal)}"
        />
        <button class="btn btn-sage" type="submit">
          <span>Gửi</span>
          <span class="key-badge">Enter</span>
        </button>
      </form>

      <div class="challenge-feedback ${challenge.feedback ? 'err' : ''}">
        ${escapeHtml(challenge.feedback)}
      </div>

      <div class="challenge-tools-row">
        <button class="action-btn pill-butter" id="btnChallengeHint" type="button">
          <span>💡 Gợi ý</span>
          <span class="key-badge">Shift</span>
        </button>

        <button class="action-btn pill-lavender" id="btnChallengePronounce" type="button">
          <span>🔊 Phát âm</span>
          <span class="key-badge">M</span>
        </button>

        <button class="action-btn pill-peach" id="btnChallengeSkip" type="button" title="Đóng thử thách (Esc)">
          <span>Đóng</span>
          <span class="key-badge">Esc</span>
        </button>
      </div>
    `;

    document.getElementById('btnChallengeSpeakNormal')?.addEventListener('click', () => speakWord(w.word, 1.0));
    document.getElementById('btnChallengeSpeakSlow')?.addEventListener('click', () => speakWord(w.word, 0.7));
    document.getElementById('btnChallengePronounce')?.addEventListener('click', () => speakWord(w.word, 1.0));
    document.getElementById('btnChallengeHint')?.addEventListener('click', () => {
      triggerChallengeHint();
      document.getElementById('challengeInput')?.focus();
    });
    document.getElementById('btnChallengeSkip')?.addEventListener('click', () => closeChallengeModal());

    const inputEl = document.getElementById('challengeInput');
    if (inputEl) {
      inputEl.focus();
      inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
    }

    document.getElementById('challengeAnswerForm')?.addEventListener('submit', e => {
      e.preventDefault();
      submitChallengeAnswer(inputEl ? inputEl.value : '');
    });
  }

  // ---------------- NHẬP TỪ QUIZLET & THÊM LẺ ----------------

  function parseQuizletLines(rawText) {
    const lines = rawText.split(/\r?\n/);
    const results = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      const parts = trimmed.split('\t').map(p => p.trim());
      if (parts.length >= 2 && parts[0] && parts[1]) {
        results.push({
          word: parts[0],
          meaning: parts[1],
          phonetic: parts[2] || '',
          example: parts[3] || '',
          exampleVi: parts[4] || ''
        });
      }
    }
    return results;
  }

  function importQuizlet() {
    const items = parseQuizletLines(els.quizletInput.value);
    if (items.length === 0) {
      showToast('Chưa có dòng hợp lệ (dùng phím Tab giữa từ và nghĩa)');
      return;
    }

    const existingSet = new Set(state.words.map(w => w.word.toLowerCase()));
    let added = 0;

    for (const item of items) {
      if (!existingSet.has(item.word.toLowerCase())) {
        state.words.unshift(createWordObject(item));
        existingSet.add(item.word.toLowerCase());
        added++;
      }
    }

    saveWords();
    els.quizletInput.value = '';
    els.quizletPreviewCount.textContent = '0 dòng hợp lệ';
    closeModal('modalAdd');

    if (!state.currentWordId) {
      const next = pickNextWord();
      state.currentWordId = next ? next.id : null;
      state.isFlipped = false;
    }

    renderAll();
    showToast(added > 0 ? `Đã thêm ${added} từ mới!` : 'Các từ này đã có trong kho');
  }

  function addSingleWord(e) {
    e.preventDefault();
    const word = els.inputWord.value.trim();
    const meaning = els.inputMeaning.value.trim();
    if (!word || !meaning) return;

    const duplicate = state.words.some(w => w.word.toLowerCase() === word.toLowerCase());
    if (duplicate) {
      showToast(`Từ "${word}" đã tồn tại trong kho`);
      return;
    }

    const newWord = createWordObject({
      word,
      pos: els.inputPos ? els.inputPos.value : '',
      phonetic: els.inputPhonetic.value,
      meaning,
      example: els.inputExample.value,
      exampleVi: els.inputExampleVi ? els.inputExampleVi.value : ''
    });

    state.words.unshift(newWord);
    saveWords();
    els.tabSingle.reset();
    closeModal('modalAdd');

    state.currentWordId = newWord.id;
    state.isFlipped = false;
    state.lastSpokenId = null;
    renderAll();
    showToast(`Đã thêm từ "${newWord.word}"`);
  }

  function deleteWord(id) {
    state.words = state.words.filter(w => w.id !== id);
    saveWords();
    if (state.currentWordId === id) {
      const next = pickNextWord();
      state.currentWordId = next ? next.id : null;
      state.isFlipped = false;
    }
    renderAll();
  }

  // ---------------- RENDER GIAO DIỆN ----------------

  function renderHud() {
    if (els.hudDueCount) els.hudDueCount.textContent = getDueWords().length;
    if (els.hudTotalCount) els.hudTotalCount.textContent = state.words.length;
  }

  function renderReviewCard() {
    if (!els.reviewArea) return;

    const activeWord =
      state.words.find(w => w.id === state.currentWordId) || pickNextWord();

    if (!activeWord) {
      state.currentWordId = null;
      const soonest = [...state.words].sort((a, b) => a.nextReview - b.nextReview)[0];
      const nextInfo = soonest
        ? `Lượt ôn tiếp theo: ${formatNextReview(soonest.nextReview)}`
        : 'Kho từ đang trống, hãy thêm vài từ mới nhé!';

      els.reviewArea.innerHTML = `
        <div class="empty-review">
          <div>
            <h3>🌿 Tuyệt vời! Bạn đã hoàn thành lượt ôn</h3>
            <p>${escapeHtml(nextInfo)}</p>
          </div>
          ${
            state.words.length > 0
              ? `<button class="btn btn-sage" id="btnPracticeAhead" type="button">Ôn 3 chế độ</button>`
              : `<button class="btn btn-peach" id="btnEmptyAdd" type="button">＋ Thêm từ ngay</button>`
          }
        </div>
      `;

      document.getElementById('btnPracticeAhead')?.addEventListener('click', () => {
        openChallengeModal({ title: 'Ôn tập từ vựng (3 chế độ)', continuous: true });
      });

      document.getElementById('btnEmptyAdd')?.addEventListener('click', () => openModal('modalAdd'));
      return;
    }

    state.currentWordId = activeWord.id;

    const preview1 = formatDuration(calculateNextSRS(activeWord, 1).interval);
    const preview2 = formatDuration(calculateNextSRS(activeWord, 2).interval);
    const preview3 = formatDuration(calculateNextSRS(activeWord, 3).interval);
    const preview4 = formatDuration(calculateNextSRS(activeWord, 4).interval);

    const levelLabel = activeWord.level === 0 ? 'Từ mới' : `Cấp ${activeWord.level}`;

    els.reviewArea.innerHTML = `
      <div class="card-top-row">
        <div class="word-head">
          <span class="word-text">${escapeHtml(activeWord.word)}</span>
          ${activeWord.phonetic ? `<span class="word-phonetic">${escapeHtml(activeWord.phonetic)}</span>` : ''}
        </div>
        <div class="card-badges">
          <span class="level-pill">${levelLabel}</span>
          <button class="btn-icon btn-speak" id="btnSpeakCurrent" type="button" title="Phát âm (Phím M)">🔊</button>
        </div>
      </div>

      <div class="card-middle">
        ${
          state.isFlipped
            ? `
              <div class="answer-meaning">${escapeHtml(activeWord.meaning)}</div>
              ${activeWord.example ? `<div class="answer-example">“${escapeHtml(activeWord.example)}”</div>` : ''}
              ${activeWord.exampleVi ? `<div class="answer-example" style="font-style:normal;">${escapeHtml(activeWord.exampleVi)}</div>` : ''}
            `
            : `
              <div class="reveal-area">
                <button class="btn btn-sage btn-sm" id="btnLaunchChallengeFromDrawer" type="button">✨ Mở thử thách 3 chế độ</button>
                <button class="btn btn-peach btn-sm" id="btnRevealAnswer" type="button">Xem đáp án</button>
              </div>
            `
        }
      </div>

      ${
        state.isFlipped
          ? `
            <div class="rating-grid">
              <button class="rate-btn rate-1" data-rate="1" type="button">
                <span class="rate-title">[1] Quên</span>
                <span class="rate-time">${preview1}</span>
              </button>
              <button class="rate-btn rate-2" data-rate="2" type="button">
                <span class="rate-title">[2] Khó</span>
                <span class="rate-time">${preview2}</span>
              </button>
              <button class="rate-btn rate-3" data-rate="3" type="button">
                <span class="rate-title">[3] Tốt</span>
                <span class="rate-time">${preview3}</span>
              </button>
              <button class="rate-btn rate-4" data-rate="4" type="button">
                <span class="rate-title">[4] Dễ</span>
                <span class="rate-time">${preview4}</span>
              </button>
            </div>
          `
          : ''
      }
    `;

    document.getElementById('btnSpeakCurrent')?.addEventListener('click', () => {
      speakWord(activeWord.word, 1.0);
    });

    document.getElementById('btnLaunchChallengeFromDrawer')?.addEventListener('click', () => {
      openChallengeModal({ title: 'Ôn tập từ vựng (3 chế độ)', continuous: true });
    });

    document.getElementById('btnRevealAnswer')?.addEventListener('click', () => {
      state.isFlipped = true;
      renderReviewCard();
    });

    els.reviewArea.querySelectorAll('[data-rate]').forEach(btn => {
      btn.addEventListener('click', () => {
        rateCurrentWord(Number(btn.dataset.rate));
      });
    });
  }

  function renderBankList() {
    const query = state.search.trim().toLowerCase();
    const now = Date.now();

    const filtered = state.words.filter(w => {
      if (state.filter === 'due' && w.nextReview > now) return false;
      if (state.filter === 'mastered' && w.level < 2) return false;
      if (!query) return true;
      return (
        w.word.toLowerCase().includes(query) ||
        w.meaning.toLowerCase().includes(query)
      );
    });

    els.bankSummary.textContent = `Hiển thị ${filtered.length} / ${state.words.length} từ`;

    if (filtered.length === 0) {
      els.bankList.innerHTML = `<p class="muted-text" style="text-align:center; padding: 32px 0;">Không tìm thấy từ vựng phù hợp.</p>`;
      return;
    }

    els.bankList.innerHTML = filtered
      .map(w => {
        const status = formatNextReview(w.nextReview);
        const pos = inferPosFromWord(w);
        return `
          <div class="bank-item">
            <div class="bank-item-main">
              <div class="bank-word-line">
                <span class="bank-word">${escapeHtml(w.word)}</span>
                <span class="bank-phonetic">${escapeHtml(pos)}</span>
                ${w.phonetic ? `<span class="bank-phonetic">${escapeHtml(w.phonetic)}</span>` : ''}
              </div>
              <div class="bank-meaning">${escapeHtml(w.meaning)}</div>
              ${w.example ? `<div class="bank-meta">“${escapeHtml(w.example)}”${w.exampleVi ? ` — ${escapeHtml(w.exampleVi)}` : ''}</div>` : ''}
              <div class="bank-meta">SRS Cấp ${w.level} · Ease ${w.easeFactor} · ${status}</div>
            </div>
            <div class="bank-item-actions">
              <button class="btn-icon btn-speak" data-speak="${escapeHtml(w.word)}" type="button" title="Phát âm">🔊</button>
              <button class="btn-icon" data-delete="${w.id}" type="button" title="Xóa từ">🗑</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderAll() {
    renderHud();
    renderReviewCard();
    if (els.modalBank && !els.modalBank.classList.contains('hidden')) {
      renderBankList();
    }
  }

  // ---------------- MODAL & PHÍM TẮT ----------------

  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('hidden');
    if (modalId === 'modalBank') {
      renderBankList();
      els.bankSearch?.focus();
    } else if (modalId === 'modalAdd') {
      els.quizletInput?.focus();
    }
  }

  function closeModal(modalId) {
    document.getElementById(modalId)?.classList.add('hidden');
  }

  function hasOpenModal() {
    return Boolean(document.querySelector('.modal-backdrop:not(.hidden)'));
  }

  // Theo dõi phím Shift độc lập (tap Shift -> Gợi ý, không kích hoạt khi đang giữ Shift để gõ chữ hoa)
  let shiftTappedAlone = false;

  function bindEvents() {
    els.btnOpenBank?.addEventListener('click', () => openModal('modalBank'));
    els.btnOpenAdd?.addEventListener('click', () => openModal('modalAdd'));

    // Nút "🎴 Cần ôn" trên Header mở trực tiếp Modal Thử Thách 3 Chế Độ
    els.btnToggleSrsDrawer?.addEventListener('click', e => {
      e.preventDefault();
      e.stopImmediatePropagation();
      openChallengeModal({ title: 'Ôn tập từ vựng', continuous: true });
      e.currentTarget.blur();
    });

    els.btnCloseChallenge?.addEventListener('click', () => closeChallengeModal());
    els.modalChallenge?.addEventListener('click', e => {
      if (e.target === els.modalChallenge) closeChallengeModal();
    });

    els.chkAutoSpeak?.addEventListener('change', e => {
      state.autoSpeak = e.target.checked;
    });

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });

    [els.modalBank, els.modalAdd].forEach(backdrop => {
      backdrop?.addEventListener('click', e => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });

    document.querySelectorAll('.tab-btn[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn[data-tab]').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const targetId = btn.dataset.tab === 'quizlet' ? 'tabQuizlet' : 'tabSingle';
        document.getElementById(targetId)?.classList.add('active');
      });
    });

    els.quizletInput?.addEventListener('keydown', e => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = els.quizletInput.selectionStart;
        const end = els.quizletInput.selectionEnd;
        const val = els.quizletInput.value;
        els.quizletInput.value = val.slice(0, start) + '\t' + val.slice(end);
        els.quizletInput.selectionStart = els.quizletInput.selectionEnd = start + 1;
        els.quizletPreviewCount.textContent = `${parseQuizletLines(els.quizletInput.value).length} dòng hợp lệ`;
      }
    });

    els.quizletInput?.addEventListener('input', () => {
      const count = parseQuizletLines(els.quizletInput.value).length;
      els.quizletPreviewCount.textContent = `${count} dòng hợp lệ`;
    });

    els.btnImportQuizlet?.addEventListener('click', importQuizlet);
    els.tabSingle?.addEventListener('submit', addSingleWord);

    els.bankSearch?.addEventListener('input', e => {
      state.search = e.target.value;
      renderBankList();
    });

    els.bankFilterGroup?.addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      els.bankFilterGroup.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      state.filter = chip.dataset.filter;
      renderBankList();
    });

    els.bankList?.addEventListener('click', e => {
      const speakBtn = e.target.closest('[data-speak]');
      if (speakBtn) {
        speakWord(speakBtn.dataset.speak, 1.0);
        return;
      }
      const delBtn = e.target.closest('[data-delete]');
      if (delBtn) {
        deleteWord(delBtn.dataset.delete);
        showToast('Đã xóa từ vựng');
      }
    });

    els.btnResetSample?.addEventListener('click', () => {
      state.words = SAMPLE_WORDS.map(createWordObject);
      state.currentWordId = null;
      state.isFlipped = false;
      state.lastSpokenId = null;
      saveWords();
      renderAll();
      showToast('Đã khôi phục 10 từ mẫu');
    });

    // PHÍM TẮT TOÀN CỤC CHO MODAL THỬ THÁCH 3 CHẾ ĐỘ & MODALS KHÁC
    window.addEventListener('keydown', e => {
      if (challenge.open) {
        if (e.key === 'Shift') {
          shiftTappedAlone = true;
          return;
        }
        shiftTappedAlone = false;

        if (e.key === 'Escape') {
          e.preventDefault();
          closeChallengeModal();
          return;
        }

        const inChallengeInput = document.activeElement?.id === 'challengeInput';

        if (challenge.step === 'result') {
          if (e.key === 'Enter') {
            e.preventDefault();
            continueAfterChallengeResult();
            return;
          }
          if (e.key.toLowerCase() === 'm' && challenge.wordSnapshot) {
            e.preventDefault();
            speakWord(challenge.wordSnapshot.word, 1.0);
            return;
          }
          return;
        }

        // Bước nhập câu trả lời
        if (e.key.toLowerCase() === 'm' && (!inChallengeInput || e.altKey || e.ctrlKey)) {
          e.preventDefault();
          if (challenge.wordSnapshot) speakWord(challenge.wordSnapshot.word, 1.0);
          return;
        }

        return;
      }

      if (e.key === 'Escape' && hasOpenModal()) {
        closeModal('modalBank');
        closeModal('modalAdd');
        return;
      }

      if (hasOpenModal()) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      // Chỉ xử lý phím tắt drawer nếu drawer đang mở
      const drawer = document.getElementById('vocabDrawer');
      if (drawer && !drawer.classList.contains('collapsed')) {
        if (e.code === 'Space' || e.key === 'Enter') {
          if (!state.isFlipped && state.currentWordId) {
            e.preventDefault();
            state.isFlipped = true;
            renderReviewCard();
          }
          return;
        }

        if (e.key.toLowerCase() === 'm' && state.currentWordId) {
          const w = state.words.find(item => item.id === state.currentWordId);
          if (w) speakWord(w.word, 1.0);
          return;
        }

        if (state.isFlipped && ['1', '2', '3', '4'].includes(e.key)) {
          e.preventDefault();
          rateCurrentWord(Number(e.key));
        }
      }
    });

    window.addEventListener('keyup', e => {
      if (challenge.open && challenge.step === 'question' && e.key === 'Shift' && shiftTappedAlone) {
        shiftTappedAlone = false;
        e.preventDefault();
        triggerChallengeHint();
        document.getElementById('challengeInput')?.focus();
      } else if (e.key === 'Shift') {
        shiftTappedAlone = false;
      }
    });
  }

  function resizeCanvas() {
    if (!els.canvas) return;
    const rect = els.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    els.canvas.width = Math.floor(rect.width * dpr);
    els.canvas.height = Math.floor(rect.height * dpr);
  }

  function startDueTicker() {
    setInterval(() => {
      renderHud();
      if (!state.currentWordId && getDueWords().length > 0) {
        const next = pickNextWord();
        state.currentWordId = next ? next.id : null;
        state.isFlipped = false;
        renderReviewCard();
      }
    }, 15000);
  }

  // ---------------- KHỞI CHẠY & API KẾT NỐI GAME.JS ----------------

  function init() {
    loadWords();
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    bindEvents();
    renderAll();
    startDueTicker();
  }

  const FALLBACK_MEANINGS = [
    'chủ nhà cho thuê',
    'người thuê nhà',
    'ban công thoáng mát',
    'trang bị nội thất',
    'hợp đồng thuê nhà',
    'tiện nghi chung',
    'cải tạo sửa sang',
    'phòng khách ấm cúng'
  ];

  window.SRSApp = {
    getWords: () => state.words,
    getDueCount: () => getDueWords().length,
    speak: speakWord,
    hidePlaceholder: () => document.getElementById('canvasPlaceholder')?.classList.add('hidden'),

    // API Thử thách 3 chế độ mới (dùng cho ôn tập, nâng cấp nội thất & Thu x2)
    openChallenge: openChallengeModal,
    closeChallenge: closeChallengeModal,
    isChallengeOpen: () => challenge.open,

    // API cũ giữ nguyên để tương thích 100% với game.js hiện tại
    getChallengeWord: () => {
      const due = getDueWords();
      if (due.length > 0) return { word: { ...due[0] }, isDue: true };
      if (state.words.length === 0) return null;
      const sorted = [...state.words].sort((a, b) => a.nextReview - b.nextReview);
      return { word: { ...sorted[0] }, isDue: false };
    },

    getDistractors: (excludeId, count = 3) => {
      const target = state.words.find(w => w.id === excludeId);
      const targetMeaning = target ? target.meaning.trim().toLowerCase() : '';
      const pool = state.words
        .filter(w => w.id !== excludeId && w.meaning.trim().toLowerCase() !== targetMeaning)
        .map(w => w.meaning);

      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      const picked = [];
      const seen = new Set([targetMeaning]);

      for (const m of [...shuffled, ...FALLBACK_MEANINGS]) {
        const key = m.trim().toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          picked.push(m);
        }
        if (picked.length >= count) break;
      }
      return picked;
    },

    previewRatings: wordId => {
      const w = state.words.find(item => item.id === wordId);
      if (!w) return { 1: '1 phút', 2: '10 phút', 3: '1 ngày', 4: '4 ngày' };
      return {
        1: formatDuration(calculateNextSRS(w, 1).interval),
        2: formatDuration(calculateNextSRS(w, 2).interval),
        3: formatDuration(calculateNextSRS(w, 3).interval),
        4: formatDuration(calculateNextSRS(w, 4).interval)
      };
    },

    rateWordById: (wordId, rating) => {
      return Boolean(applySrsRating(wordId, rating));
    }
  };

  init();
})();
Structuring room management data
