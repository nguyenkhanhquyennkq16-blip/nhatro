(() => {
  'use strict';

  const STORAGE_KEY = 'cozy_apartment_vocab_srs_v1';
  const MIN_MS = 60 * 1000;
  const DAY_MINUTES = 1440;

  // 10 từ vựng mẫu chủ đề nhà cửa / đời sống
  const SAMPLE_WORDS = [
    {
      word: 'landlord',
      phonetic: '/ˈlænd.lɔːrd/',
      meaning: 'chủ nhà cho thuê',
      example: 'The landlord fixed the leaking pipe this morning.'
    },
    {
      word: 'tenant',
      phonetic: '/ˈten.ənt/',
      meaning: 'người thuê nhà',
      example: 'Our new tenant moved into apartment 3B yesterday.'
    },
    {
      word: 'cozy',
      phonetic: '/ˈkoʊ.zi/',
      meaning: 'ấm cúng, dễ chịu',
      example: 'The living room feels warm and cozy with soft lighting.'
    },
    {
      word: 'balcony',
      phonetic: '/ˈbæl.kə.ni/',
      meaning: 'ban công',
      example: 'She grows small herbs on her sunny balcony.'
    },
    {
      word: 'furnish',
      phonetic: '/ˈfɜːr.nɪʃ/',
      meaning: 'trang bị nội thất',
      example: 'It took a week to furnish the studio apartment.'
    },
    {
      word: 'lease',
      phonetic: '/liːs/',
      meaning: 'hợp đồng thuê nhà',
      example: 'They signed a one-year lease for the flat.'
    },
    {
      word: 'utility',
      phonetic: '/juːˈtɪl.ə.ti/',
      meaning: 'tiện ích (điện, nước, gas)',
      example: 'The monthly rent includes all utility bills.'
    },
    {
      word: 'renovate',
      phonetic: '/ˈren.ə.veɪt/',
      meaning: 'cải tạo, sửa sang lại',
      example: 'We plan to renovate the kitchen next spring.'
    },
    {
      word: 'amenity',
      phonetic: '/əˈmen.ə.ti/',
      meaning: 'tiện nghi chung',
      example: 'The building offers amenities like a shared laundry room.'
    },
    {
      word: 'spacious',
      phonetic: '/ˈspeɪ.ʃəs/',
      meaning: 'rộng rãi, thoáng đãng',
      example: 'The corner room has a spacious wardrobe and big windows.'
    }
  ];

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

  // Tham chiếu DOM
  const els = {
    canvas: document.getElementById('apartmentCanvas'),
    hudDueCount: document.getElementById('hudDueCount'),
    hudTotalCount: document.getElementById('hudTotalCount'),
    reviewArea: document.getElementById('reviewArea'),
    chkAutoSpeak: document.getElementById('chkAutoSpeak'),

    btnOpenBank: document.getElementById('btnOpenBank'),
    btnOpenAdd: document.getElementById('btnOpenAdd'),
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
    inputPhonetic: document.getElementById('inputPhonetic'),
    inputMeaning: document.getElementById('inputMeaning'),
    inputExample: document.getElementById('inputExample'),
    toast: document.getElementById('toast')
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

  function createWordObject({ word, phonetic = '', meaning, example = '' }) {
    return {
      id: generateId(),
      word: word.trim(),
      phonetic: phonetic.trim(),
      meaning: meaning.trim(),
      example: example.trim(),
      interval: 0,
      easeFactor: 2.5,
      nextReview: Date.now(),
      level: 0
    };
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
    els.toast.textContent = message;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2400);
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

  function speakWord(text) {
    if (!text || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = preferredVoice ? preferredVoice.lang : 'en-US';
      if (preferredVoice) utter.voice = preferredVoice;
      utter.rate = 0.95;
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
      const nextInterval = level === 0 || interval < DAY_MINUTES
        ? 10
        : Math.max(10, Math.round(interval * 1.2));
      return {
        interval: nextInterval,
        easeFactor: Math.max(1.3, +(easeFactor - 0.15).toFixed(2)),
        level: Math.max(1, level)
      };
    }

    if (rating === 3) {
      const nextInterval = level === 0 || interval < DAY_MINUTES
        ? DAY_MINUTES
        : Math.round(interval * easeFactor);
      return {
        interval: nextInterval,
        easeFactor,
        level: level + 1
      };
    }

    // rating === 4 (Dễ)
    const nextInterval = level === 0 || interval < DAY_MINUTES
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

  function rateCurrentWord(rating) {
    if (!state.isFlipped || !state.currentWordId) return;
    const word = state.words.find(w => w.id === state.currentWordId);
    if (!word) return;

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

    const prevId = word.id;
    state.isFlipped = false;
    const next = pickNextWord(prevId);
    state.currentWordId = next ? next.id : null;
    state.lastSpokenId = null;

    renderAll();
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
          example: parts[3] || ''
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
      phonetic: els.inputPhonetic.value,
      meaning,
      example: els.inputExample.value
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
    els.hudDueCount.textContent = getDueWords().length;
    els.hudTotalCount.textContent = state.words.length;
  }

  function renderReviewCard() {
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
              ? `<button class="btn btn-sage" id="btnPracticeAhead" type="button">Ôn trước (Luyện thêm)</button>`
              : `<button class="btn btn-peach" id="btnEmptyAdd" type="button">＋ Thêm từ ngay</button>`
          }
        </div>
      `;

      const btnAhead = document.getElementById('btnPracticeAhead');
      if (btnAhead) {
        btnAhead.addEventListener('click', () => {
          state.practiceMode = true;
          const next = pickNextWord();
          state.currentWordId = next ? next.id : null;
          state.isFlipped = false;
          state.lastSpokenId = null;
          renderAll();
        });
      }

      const btnEmptyAdd = document.getElementById('btnEmptyAdd');
      if (btnEmptyAdd) {
        btnEmptyAdd.addEventListener('click', () => openModal('modalAdd'));
      }
      return;
    }

    state.currentWordId = activeWord.id;

    if (state.autoSpeak && state.lastSpokenId !== activeWord.id) {
      state.lastSpokenId = activeWord.id;
      speakWord(activeWord.word);
    }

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
          <button class="btn-icon btn-speak" id="btnSpeakCurrent" type="button" title="Phát âm (Phím R)">🔊</button>
        </div>
      </div>

      <div class="card-middle">
        ${
          state.isFlipped
            ? `
              <div class="answer-meaning">${escapeHtml(activeWord.meaning)}</div>
              ${activeWord.example ? `<div class="answer-example">“${escapeHtml(activeWord.example)}”</div>` : ''}
            `
            : `
              <div class="reveal-area">
                <span class="shortcut-hint">Nhấn <kbd>Space</kbd> để xem nghĩa &nbsp;·&nbsp; <kbd>R</kbd> để nghe lại</span>
                <button class="btn btn-peach" id="btnRevealAnswer" type="button">Xem đáp án</button>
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
      speakWord(activeWord.word);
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
        return `
          <div class="bank-item">
            <div class="bank-item-main">
              <div class="bank-word-line">
                <span class="bank-word">${escapeHtml(w.word)}</span>
                ${w.phonetic ? `<span class="bank-phonetic">${escapeHtml(w.phonetic)}</span>` : ''}
              </div>
              <div class="bank-meaning">${escapeHtml(w.meaning)}</div>
              <div class="bank-meta">Cấp ${w.level} · Ease ${w.easeFactor} · ${status}</div>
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
    if (!els.modalBank.classList.contains('hidden')) {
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
      els.bankSearch.focus();
    } else if (modalId === 'modalAdd') {
      els.quizletInput.focus();
    }
  }

  function closeModal(modalId) {
    document.getElementById(modalId)?.classList.add('hidden');
  }

  function hasOpenModal() {
    return Boolean(document.querySelector('.modal-backdrop:not(.hidden)'));
  }

  function bindEvents() {
    els.btnOpenBank.addEventListener('click', () => openModal('modalBank'));
    els.btnOpenAdd.addEventListener('click', () => openModal('modalAdd'));

    els.chkAutoSpeak.addEventListener('change', e => {
      state.autoSpeak = e.target.checked;
    });

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });

    [els.modalBank, els.modalAdd].forEach(backdrop => {
      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });

    document.querySelectorAll('.tab-btn[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn[data-tab]').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const targetId = btn.dataset.tab === 'quizlet' ? 'tabQuizlet' : 'tabSingle';
        document.getElementById(targetId).classList.add('active');
      });
    });

    els.quizletInput.addEventListener('keydown', e => {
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

    els.quizletInput.addEventListener('input', () => {
      const count = parseQuizletLines(els.quizletInput.value).length;
      els.quizletPreviewCount.textContent = `${count} dòng hợp lệ`;
    });

    els.btnImportQuizlet.addEventListener('click', importQuizlet);
    els.tabSingle.addEventListener('submit', addSingleWord);

    els.bankSearch.addEventListener('input', e => {
      state.search = e.target.value;
      renderBankList();
    });

    els.bankFilterGroup.addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      els.bankFilterGroup.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      state.filter = chip.dataset.filter;
      renderBankList();
    });

    els.bankList.addEventListener('click', e => {
      const speakBtn = e.target.closest('[data-speak]');
      if (speakBtn) {
        speakWord(speakBtn.dataset.speak);
        return;
      }
      const delBtn = e.target.closest('[data-delete]');
      if (delBtn) {
        deleteWord(delBtn.dataset.delete);
        showToast('Đã xóa từ vựng');
      }
    });

    els.btnResetSample.addEventListener('click', () => {
      state.words = SAMPLE_WORDS.map(createWordObject);
      state.currentWordId = null;
      state.isFlipped = false;
      state.lastSpokenId = null;
      saveWords();
      renderAll();
      showToast('Đã khôi phục 10 từ mẫu');
    });

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && hasOpenModal()) {
        closeModal('modalBank');
        closeModal('modalAdd');
        return;
      }

      if (hasOpenModal()) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space' || e.key === 'Enter') {
        if (!state.isFlipped && state.currentWordId) {
          e.preventDefault();
          state.isFlipped = true;
          renderReviewCard();
        }
        return;
      }

      if (e.key.toLowerCase() === 'r' && state.currentWordId) {
        const w = state.words.find(item => item.id === state.currentWordId);
        if (w) speakWord(w.word);
        return;
      }

      if (state.isFlipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        rateCurrentWord(Number(e.key));
      }
    });
  }

  function resizeCanvas() {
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
      const word = state.words.find(item => item.id === wordId);
      if (!word) return false;

      const updated = calculateNextSRS(word, rating);
      word.interval = updated.interval;
      word.easeFactor = updated.easeFactor;
      word.level = updated.level;
      word.nextReview = Date.now() + updated.interval * MIN_MS;
      saveWords();

      if (state.currentWordId === wordId) {
        state.isFlipped = false;
        const next = pickNextWord(wordId);
        state.currentWordId = next ? next.id : null;
        state.lastSpokenId = null;
      }

      renderAll();
      return true;
    }
  };

  init();
})();
