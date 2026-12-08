(() => {
  'use strict';

  const PRESETS = {
    kahf: { id: 'kahf', surahId: 18, start: 1, end: 110, rakaat: 4 },
    baqarah: { id: 'baqarah', surahId: 2, start: 255, end: 286, rakaat: 2 },
    yasin: { id: 'yasin', surahId: 36, start: 1, end: 83, rakaat: 2 },
    mulk: { id: 'mulk', surahId: 67, start: 1, end: 30, rakaat: 4 },
  };

  const PACES = {
    hadr: { id: 'hadr', label: 'الحدر', short: 'حدر', wpm: 150 },
    tadwir: { id: 'tadwir', label: 'التدوير', short: 'تدوير', wpm: 115 },
    tahqiq: { id: 'tahqiq', label: 'التحقيق', short: 'تحقيق', wpm: 85 },
  };

  const RAKAAT_ORDINALS = [
    'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة',
    'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة',
    'الحادية عشرة', 'الثانية عشرة', 'الثالثة عشرة', 'الرابعة عشرة', 'الخامسة عشرة',
    'السادسة عشرة', 'السابعة عشرة', 'الثامنة عشرة', 'التاسعة عشرة', 'العشرون',
  ];

  const WAQF_REGEX = /([\u06D6\u06D7\u06D8\u06D9\u06DA\u06DB\u06DC])/g;
  const STRONG_WAQF_CHARS = ['\u06D8', '\u06D7', '\u06D6', '\u06DA', '\u06DC', '\u06DB'];

  const DISCOURSE_OPENERS = [
    'يا ايها', 'ياايها', 'قل ', 'واذ ', 'ولما ', 'ولقد ', 'واضرب ',
    'واتل ', 'يسالونك', 'ان الذين', 'الذين ', 'تلك ', 'ذلك ', 'اولئك ',
    'فاما ', 'اما ', 'الم ', 'قد ', 'هل ', 'سبحان', 'الحمد', 'الله لا اله',
    'لا اكراه', 'امن الرسول', 'لله ما', 'والله ', 'ومن ', 'ان ', 'وان ',
  ];

  const TIGHT_CONTINUATIONS = [
    'الا ', 'الذي ', 'التي ', 'لكي', 'كي ', 'او ', 'فان ', 'حتى ',
  ];

  const state = {
    surahs: [],
    surahMap: new Map(),
    surahId: 18,
    startAyah: 1,
    endAyah: 110,
    rakaatCount: 4,
    pace: 'tadwir',
    preferWaqf: true,
    segments: [], // Array of { startIdx, endIdx } relative to selected ayahs slice
    isManualOverride: false,
    pickerOpen: false,
    readingOpen: false,
    readingIndex: 0,
    readingFontSize: 28,
    readingTheme: 'light',
    toastTimer: null,
  };

  // DOM References
  const el = {
    loadingState: document.getElementById('loadingState'),
    errorState: document.getElementById('errorState'),
    errorStateTitle: document.getElementById('errorStateTitle'),
    errorStateDesc: document.getElementById('errorStateDesc'),
    retryBtn: document.getElementById('retryBtn'),
    planResults: document.getElementById('planResults'),

    presetsGrid: document.getElementById('presetsGrid'),
    surahComboWrap: document.getElementById('surahComboWrap'),
    surahTrigger: document.getElementById('surahTrigger'),
    surahTriggerLabel: document.getElementById('surahTriggerLabel'),
    surahBackdrop: document.getElementById('surahBackdrop'),
    surahPopover: document.getElementById('surahPopover'),
    closeSurahPickerBtn: document.getElementById('closeSurahPickerBtn'),
    surahSearchInput: document.getElementById('surahSearchInput'),
    surahList: document.getElementById('surahList'),

    fullSurahBtn: document.getElementById('fullSurahBtn'),
    startAyahInput: document.getElementById('startAyahInput'),
    endAyahInput: document.getElementById('endAyahInput'),
    rangeError: document.getElementById('rangeError'),

    rakaatPills: document.getElementById('rakaatPills'),
    customRakaatInput: document.getElementById('customRakaatInput'),
    rakaatCapHint: document.getElementById('rakaatCapHint'),
    rakaatError: document.getElementById('rakaatError'),

    paceGroup: document.getElementById('paceGroup'),
    waqfToggleBtn: document.getElementById('waqfToggleBtn'),

    planTitle: document.getElementById('planTitle'),
    planMetaBadge: document.getElementById('planMetaBadge'),
    planSubtitle: document.getElementById('planSubtitle'),
    resetBalanceBtn: document.getElementById('resetBalanceBtn'),

    kpiTotalDuration: document.getElementById('kpiTotalDuration'),
    kpiAvgDuration: document.getElementById('kpiAvgDuration'),
    kpiBalanceScore: document.getElementById('kpiBalanceScore'),
    kpiBalanceLabel: document.getElementById('kpiBalanceLabel'),
    kpiTotalAyahs: document.getElementById('kpiTotalAyahs'),
    kpiRakaatCount: document.getElementById('kpiRakaatCount'),
    kpiTotalWords: document.getElementById('kpiTotalWords'),
    kpiAvgWords: document.getElementById('kpiAvgWords'),

    rakaatList: document.getElementById('rakaatList'),
    copyPlanBtn: document.getElementById('copyPlanBtn'),
    printPlanBtn: document.getElementById('printPlanBtn'),
    printHeader: document.getElementById('printHeader'),

    readingModal: document.getElementById('readingModal'),
    readingSheet: document.getElementById('readingSheet'),
    readingTitle: document.getElementById('readingTitle'),
    readingRangePill: document.getElementById('readingRangePill'),
    readingMeta: document.getElementById('readingMeta'),
    closeReadingBtn: document.getElementById('closeReadingBtn'),
    fontDecBtn: document.getElementById('fontDecBtn'),
    fontIncBtn: document.getElementById('fontIncBtn'),
    fontSizeLabel: document.getElementById('fontSizeLabel'),
    readingThemeBtn: document.getElementById('readingThemeBtn'),
    readingThemeLabel: document.getElementById('readingThemeLabel'),
    readingThemeIcon: document.getElementById('readingThemeIcon'),
    readingBody: document.getElementById('readingBody'),
    readingBismillah: document.getElementById('readingBismillah'),
    readingText: document.getElementById('readingText'),
    prevRakaahBtn: document.getElementById('prevRakaahBtn'),
    nextRakaahBtn: document.getElementById('nextRakaahBtn'),
    readingCounter: document.getElementById('readingCounter'),

    toast: document.getElementById('toast'),
  };

  /* ------------------------------------------------------------------------
     Helpers: Arabic Normalization, Counting, Formatting & Escaping
     ------------------------------------------------------------------------ */

  function normalizeArabic(str) {
    return String(str || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .trim()
      .toLowerCase();
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function countWords(textPlain) {
    const cleaned = String(textPlain || '').trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).filter(Boolean).length;
  }

  function formatDuration(totalSeconds) {
    const secs = Math.max(1, Math.round(totalSeconds));
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (h > 0) {
      return `${h}:${pad(m)}:${pad(s)}`;
    }
    return `${m}:${pad(s)}`;
  }

  function formatRakaatPhrase(count) {
    if (count === 1) return 'ركعة واحدة';
    if (count === 2) return 'ركعتين';
    if (count >= 3 && count <= 10) return `${count} ركعات`;
    return `${count} ركعة`;
  }

  function formatRakaatTitle(index) {
    const ordinal = RAKAAT_ORDINALS[index];
    return ordinal ? `الركعة ${ordinal}` : `الركعة رقم ${index + 1}`;
  }

  function surahTypeAr(type) {
    return type === 'medinan' ? 'مدنية' : 'مكية';
  }

  function formatAyahSnippet(text, maxWords = 10) {
    const words = String(text || '').trim().split(/\s+/);
    if (words.length <= maxWords) return text;
    return `${words.slice(0, maxWords).join(' ')}…`;
  }

  function showToast(message) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2600);
  }

  /* ------------------------------------------------------------------------
     Dataset Loading
     ------------------------------------------------------------------------ */

  async function loadQuranData() {
    el.loadingState.hidden = false;
    el.errorState.hidden = true;
    el.planResults.hidden = true;

    try {
      const response = await fetch('./data/quran.json', { cache: 'default' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const raw = await response.json();
      if (!Array.isArray(raw) || raw.length === 0) {
        throw new Error('تنسيق بيانات المصحف غير مكتمل.');
      }

      state.surahs = raw.map((s) => {
        const verses = (s.verses || []).map((v) => {
          const words = countWords(v.text_plain || v.text);
          const norm = normalizeArabic(v.text_plain || v.text);
          const hasWaqf = STRONG_WAQF_CHARS.some((ch) => (v.text || '').includes(ch));
          return {
            id: v.id,
            text: v.text,
            text_plain: v.text_plain || '',
            words,
            norm,
            hasWaqf,
          };
        });
        return {
          id: s.id,
          name: s.name,
          normName: normalizeArabic(s.name),
          transliteration: s.transliteration || '',
          type: s.type,
          typeAr: surahTypeAr(s.type),
          total_verses: s.total_verses || verses.length,
          verses,
        };
      });

      state.surahMap.clear();
      state.surahs.forEach((s) => state.surahMap.set(s.id, s));

      renderSurahList('');
      applyPreset('kahf', false);
    } catch (err) {
      el.loadingState.hidden = true;
      el.planResults.hidden = true;
      el.errorState.hidden = false;
      el.errorStateTitle.textContent = 'تعذر تحميل بيانات المصحف الشريف';
      el.errorStateDesc.textContent = 'تأكد من تشغيل الأداة عبر خادم محلي وتوفر ملف data/quran.json ثم أعد المحاولة.';
      el.surahTriggerLabel.textContent = 'تعذر التحميل';
    }
  }

  /* ------------------------------------------------------------------------
     Balanced Splitting Engine (Exact DP + Natural Pause / Waqf Scoring)
     ------------------------------------------------------------------------ */

  function boundaryPauseScore(endVerse, nextVerse) {
    if (!endVerse || !nextVerse) return 0;
    let score = 0;

    // 1. Check if nextVerse begins a clear Quranic discourse/paragraph
    const nextNorm = nextVerse.norm;
    if (DISCOURSE_OPENERS.some((prefix) => nextNorm.startsWith(prefix))) {
      score += 1.0;
    }

    // 2. Check if endVerse contains strong internal waqf marks
    if (endVerse.hasWaqf) {
      score += 0.35;
    }

    // 3. Mildly avoid splitting before a tightly coupled grammatical continuation
    if (TIGHT_CONTINUATIONS.some((prefix) => nextNorm.startsWith(prefix))) {
      score -= 0.75;
    }

    return score;
  }

  function computeBalancedSegments(verses, rakaatCount, preferWaqf) {
    const M = verses.length;
    const N = Math.max(1, Math.min(rakaatCount, M));

    if (N === 1) {
      return [{ startIdx: 0, endIdx: M - 1 }];
    }

    // Prefix sums of word counts
    const prefix = new Array(M + 1).fill(0);
    for (let i = 0; i < M; i++) {
      prefix[i + 1] = prefix[i] + verses[i].words;
    }
    const totalWords = prefix[M];
    const target = totalWords / N;

    // Precompute boundary pause bonus for split ending at verse index i (0..M-2)
    const pauseBonus = new Array(M).fill(0);
    if (preferWaqf) {
      // Scale bonus relative to target^2 so it nudges boundaries onto clean pauses
      // without ever destroying word balance (max ~6% of target variance budget)
      const weight = Math.max(12, Math.pow(target * 0.14, 2));
      for (let i = 0; i < M - 1; i++) {
        pauseBonus[i] = boundaryPauseScore(verses[i], verses[i + 1]) * weight;
      }
    }

    // DP: dp[r][i] = min cost to partition first i verses (0..i-1) into r rakaat
    const INF = Number.POSITIVE_INFINITY;
    const dp = Array.from({ length: N + 1 }, () => new Array(M + 1).fill(INF));
    const prevSplit = Array.from({ length: N + 1 }, () => new Array(M + 1).fill(0));

    dp[0][0] = 0;

    for (let r = 1; r <= N; r++) {
      const minI = r;
      const maxI = M - (N - r);
      for (let i = minI; i <= maxI; i++) {
        const minK = r - 1;
        const maxK = i - 1;
        let bestCost = INF;
        let bestK = minK;

        for (let k = minK; k <= maxK; k++) {
          if (dp[r - 1][k] === INF) continue;
          const w = prefix[i] - prefix[k];
          const diff = w - target;
          let cost = dp[r - 1][k] + diff * diff;
          // Apply pause bonus on internal boundaries (when r < N, i.e., before next Rakaah)
          if (preferWaqf && r < N) {
            cost -= pauseBonus[i - 1];
          }
          if (cost < bestCost) {
            bestCost = cost;
            bestK = k;
          }
        }
        dp[r][i] = bestCost;
        prevSplit[r][i] = bestK;
      }
    }

    // Backtrack segments
    const segments = new Array(N);
    let cur = M;
    for (let r = N; r >= 1; r--) {
      const start = prevSplit[r][cur];
      segments[r - 1] = { startIdx: start, endIdx: cur - 1 };
      cur = start;
    }

    return segments;
  }

  /* ------------------------------------------------------------------------
     Validation & Plan Recomputation
     ------------------------------------------------------------------------ */

  function getCurrentSurah() {
    return state.surahMap.get(state.surahId) || null;
  }

  function getSelectedVerses() {
    const surah = getCurrentSurah();
    if (!surah) return [];
    return surah.verses.slice(state.startAyah - 1, state.endAyah);
  }

  function validateInputs() {
    const surah = getCurrentSurah();
    if (!surah) return { valid: false };

    const startVal = parseInt(el.startAyahInput.value, 10);
    const endVal = parseInt(el.endAyahInput.value, 10);
    const rakaatVal = parseInt(el.customRakaatInput.value, 10);

    let rangeMsg = '';
    let rakaatMsg = '';

    el.startAyahInput.classList.remove('is-invalid');
    el.endAyahInput.classList.remove('is-invalid');
    el.customRakaatInput.classList.remove('is-invalid');

    if (Number.isNaN(startVal) || Number.isNaN(endVal)) {
      rangeMsg = 'يرجى إدخال رقم آية صحيح في حقلي البداية والنهاية.';
      if (Number.isNaN(startVal)) el.startAyahInput.classList.add('is-invalid');
      if (Number.isNaN(endVal)) el.endAyahInput.classList.add('is-invalid');
    } else if (startVal < 1 || endVal > surah.total_verses) {
      rangeMsg = `نطاق آيات سورة ${surah.name} يمتد من 1 إلى ${surah.total_verses}.`;
      if (startVal < 1) el.startAyahInput.classList.add('is-invalid');
      if (endVal > surah.total_verses) el.endAyahInput.classList.add('is-invalid');
    } else if (startVal > endVal) {
      rangeMsg = 'يجب أن يكون رقم آية البداية أقل من أو مساويًا لرقم آية النهاية.';
      el.startAyahInput.classList.add('is-invalid');
      el.endAyahInput.classList.add('is-invalid');
    }

    const selectedCount = !rangeMsg ? (endVal - startVal + 1) : 0;
    const maxRakaat = Math.min(20, Math.max(1, selectedCount || surah.total_verses));
    el.rakaatCapHint.textContent = selectedCount > 0 && selectedCount < 20
      ? `الحد الأقصى ${maxRakaat} (حسب عدد الآيات)`
      : 'الحد الأقصى 20 ركعة';

    if (Number.isNaN(rakaatVal) || rakaatVal < 1) {
      rakaatMsg = 'أدخل عدد ركعات صحيحًا لا يقل عن 1.';
      el.customRakaatInput.classList.add('is-invalid');
    } else if (rakaatVal > 20) {
      rakaatMsg = 'الحد الأقصى لعدد الركعات في الخطة هو 20 ركعة.';
      el.customRakaatInput.classList.add('is-invalid');
    } else if (!rangeMsg && rakaatVal > selectedCount) {
      rakaatMsg = `عدد الركعات (${rakaatVal}) يتجاوز عدد الآيات المختارة (${selectedCount}).`;
      el.customRakaatInput.classList.add('is-invalid');
    }

    el.rangeError.textContent = rangeMsg;
    el.rangeError.hidden = !rangeMsg;
    el.rakaatError.textContent = rakaatMsg;
    el.rakaatError.hidden = !rakaatMsg;

    if (rangeMsg || rakaatMsg) {
      return { valid: false, message: rangeMsg || rakaatMsg };
    }

    return { valid: true, startVal, endVal, rakaatVal };
  }

  function recalculatePlan(recomputeSegments = true) {
    const surah = getCurrentSurah();
    if (!surah) return;

    const check = validateInputs();
    updatePresetSelectionUI();
    updateRakaatPillsUI();
    updateFullSurahLink();

    if (!check.valid) {
      el.loadingState.hidden = true;
      el.planResults.hidden = true;
      el.errorState.hidden = false;
      el.errorStateTitle.textContent = 'تعديل مطلوب في نطاق الخطة';
      el.errorStateDesc.textContent = check.message;
      el.retryBtn.textContent = 'العودة إلى كامل السورة';
      return;
    }

    state.startAyah = check.startVal;
    state.endAyah = check.endVal;
    state.rakaatCount = check.rakaatVal;

    const verses = getSelectedVerses();

    if (recomputeSegments) {
      state.segments = computeBalancedSegments(verses, state.rakaatCount, state.preferWaqf);
      state.isManualOverride = false;
    }

    el.loadingState.hidden = true;
    el.errorState.hidden = true;
    el.planResults.hidden = false;

    renderPlan(surah, verses);
  }

  /* ------------------------------------------------------------------------
     Rendering: Plan Summary, Rakaat Cards & Print Header
     ------------------------------------------------------------------------ */

  function buildPlanMetrics(verses) {
    const paceObj = PACES[state.pace] || PACES.tadwir;
    const wpm = paceObj.wpm;

    const items = state.segments.map((seg, idx) => {
      const slice = verses.slice(seg.startIdx, seg.endIdx + 1);
      const words = slice.reduce((acc, v) => acc + v.words, 0);
      const seconds = (words / wpm) * 60;
      const startVerse = slice[0];
      const endVerse = slice[slice.length - 1];
      const nextVerse = verses[seg.endIdx + 1] || null;
      const pauseScore = nextVerse ? boundaryPauseScore(endVerse, nextVerse) : 0;

      let pauseNote = '';
      if (state.preferWaqf && nextVerse) {
        if (pauseScore >= 1.0) pauseNote = 'بداية مقطع';
        else if (pauseScore >= 0.35) pauseNote = 'وقف مناسب';
      }

      return {
        index: idx,
        title: formatRakaatTitle(idx),
        startIdx: seg.startIdx,
        endIdx: seg.endIdx,
        startAyah: startVerse.id,
        endAyah: endVerse.id,
        ayahCount: slice.length,
        words,
        seconds,
        snippet: formatAyahSnippet(startVerse.text, 9),
        verses: slice,
        pauseNote,
      };
    });

    const totalAyahs = verses.length;
    const totalWords = items.reduce((sum, it) => sum + it.words, 0);
    const totalSeconds = (totalWords / wpm) * 60;
    const avgWords = totalWords / items.length;
    const avgSeconds = totalSeconds / items.length;
    const maxWords = Math.max(...items.map((it) => it.words), 1);

    let balanceScore = 100;
    if (items.length > 1 && avgWords > 0) {
      const meanAbsDev = items.reduce((sum, it) => sum + Math.abs(it.words - avgWords), 0) / items.length;
      balanceScore = Math.max(0, Math.min(100, Math.round(100 - (meanAbsDev / avgWords) * 100)));
    }

    let balanceLabel = 'توازن ممتاز';
    if (balanceScore < 75) balanceLabel = 'تفاوت ملحوظ';
    else if (balanceScore < 86) balanceLabel = 'توازن مقبول';
    else if (balanceScore < 94) balanceLabel = 'توازن جيد جدًا';

    return {
      paceObj,
      items,
      totalAyahs,
      totalWords,
      totalSeconds,
      avgWords,
      avgSeconds,
      maxWords,
      balanceScore,
      balanceLabel,
    };
  }

  function renderPlan(surah, verses) {
    const m = buildPlanMetrics(verses);

    el.planTitle.textContent = `سورة ${surah.name}`;
    el.planMetaBadge.textContent = `${surah.typeAr} · الآيات ${state.startAyah}–${state.endAyah}`;
    el.planSubtitle.textContent = `توزيع ${state.isManualOverride ? 'معدّل يدويًا' : 'متوازن'} على ${formatRakaatPhrase(m.items.length)} بسرعة ${m.paceObj.label} (${m.paceObj.wpm} كلمة/دقيقة)`;
    el.resetBalanceBtn.hidden = !state.isManualOverride;

    // KPIs
    el.kpiTotalDuration.textContent = formatDuration(m.totalSeconds);
    el.kpiAvgDuration.textContent = `متوسط الركعة ${formatDuration(m.avgSeconds)}`;
    el.kpiBalanceScore.textContent = `${m.balanceScore}%`;
    el.kpiBalanceLabel.textContent = m.balanceLabel;
    el.kpiTotalAyahs.textContent = String(m.totalAyahs);
    el.kpiRakaatCount.textContent = `على ${formatRakaatPhrase(m.items.length)}`;
    el.kpiTotalWords.textContent = String(m.totalWords);
    el.kpiAvgWords.textContent = `متوسط ${Math.round(m.avgWords)} كلمة/ركعة`;

    // Print Header
    el.printHeader.innerHTML = `
      <h1 style="margin:0;font-size:1.35rem;">مِيزان الركعات — سورة ${escapeHtml(surah.name)}</h1>
      <p style="margin:4px 0 0;font-size:0.9rem;color:#333;">
        النطاق: الآيات ${state.startAyah}–${state.endAyah} (${m.totalAyahs} آية) ·
        ${formatRakaatPhrase(m.items.length)} ·
        السرعة: ${escapeHtml(m.paceObj.label)} ·
        الزمن الكلي: ${formatDuration(m.totalSeconds)}
      </p>
    `;

    // Rakaat Rows
    const frag = document.createDocumentFragment();

    m.items.forEach((item, idx) => {
      const isLast = idx === m.items.length - 1;
      const nextItem = !isLast ? m.items[idx + 1] : null;
      const canAdd = !isLast && nextItem && nextItem.ayahCount > 1;
      const canSub = !isLast && item.ayahCount > 1;

      const relPct = Math.round((item.words / m.maxWords) * 100);
      const sharePct = m.totalWords > 0 ? Math.round((item.words / m.totalWords) * 100) : 0;

      const row = document.createElement('article');
      row.className = 'rakaah-row';
      row.dataset.index = String(idx);

      row.innerHTML = `
        <div class="rakaah-top">
          <div class="rakaah-identity">
            <div class="rakaah-index" aria-hidden="true">${idx + 1}</div>
            <div class="rakaah-main-info">
              <div class="rakaah-head-line">
                <h4 class="rakaah-name">${escapeHtml(item.title)}</h4>
                <span class="rakaah-range">من آية ${item.startAyah} إلى ${item.endAyah}</span>
                ${item.pauseNote ? `<span class="waqf-tag">${escapeHtml(item.pauseNote)}</span>` : ''}
              </div>
              <p class="rakaah-snippet" title="${escapeHtml(item.verses[0].text)}">${escapeHtml(item.snippet)}</p>
            </div>
          </div>

          <div class="rakaah-metrics">
            <div class="metric-block">
              <span class="metric-val">${item.ayahCount}</span>
              <span class="metric-lbl">آية</span>
            </div>
            <div class="metric-block">
              <span class="metric-val">${item.words}</span>
              <span class="metric-lbl">كلمة</span>
            </div>
            <div class="metric-block">
              <span class="metric-val metric-time">${formatDuration(item.seconds)}</span>
              <span class="metric-lbl">الزمن</span>
            </div>
          </div>
        </div>

        <div class="rakaah-bottom">
          <div class="bar-wrap" aria-label="نسبة طول الركعة ${sharePct}% من إجمالي القراءة">
            <div class="bar-track">
              <div class="bar-fill" style="width: ${relPct}%;"></div>
            </div>
            <span class="bar-pct">${sharePct}%</span>
          </div>

          <div class="rakaah-actions no-print">
            ${!isLast ? `
              <div class="boundary-controls" role="group" aria-label="تعديل حد ${escapeHtml(item.title)} مع ${escapeHtml(nextItem.title)}">
                <button
                  type="button"
                  class="step-btn"
                  data-action="expand"
                  data-index="${idx}"
                  ${canAdd ? '' : 'disabled'}
                  title="ضم آية من الركعة التالية"
                >+ آية</button>
                <button
                  type="button"
                  class="step-btn"
                  data-action="shrink"
                  data-index="${idx}"
                  ${canSub ? '' : 'disabled'}
                  title="نقل آخر آية إلى الركعة التالية"
                >− آية</button>
              </div>
            ` : ''}
            <button type="button" class="read-btn" data-action="read" data-index="${idx}">
              <svg class="icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H10v14H5.5A2.5 2.5 0 0 0 3 19.5v-14Z" />
                <path d="M17 5.5A2.5 2.5 0 0 0 14.5 3H10v14h4.5a2.5 2.5 0 0 1 2.5 2.5v-14Z" />
              </svg>
              <span>قراءة الركعة</span>
            </button>
          </div>
        </div>
      `;

      frag.appendChild(row);
    });

    el.rakaatList.innerHTML = '';
    el.rakaatList.appendChild(frag);
  }

  /* ------------------------------------------------------------------------
     Manual Boundary Adjustment (+ آية / - آية)
     ------------------------------------------------------------------------ */

  function adjustBoundary(index, delta) {
    if (index < 0 || index >= state.segments.length - 1) return;
    const cur = state.segments[index];
    const next = state.segments[index + 1];

    if (delta === 1) {
      // Pull 1 ayah from next into cur
      if (next.endIdx - next.startIdx < 1) return;
      cur.endIdx += 1;
      next.startIdx += 1;
    } else if (delta === -1) {
      // Push 1 ayah from cur into next
      if (cur.endIdx - cur.startIdx < 1) return;
      cur.endIdx -= 1;
      next.startIdx -= 1;
    } else {
      return;
    }

    state.isManualOverride = true;
    recalculatePlan(false);
  }

  /* ------------------------------------------------------------------------
     Searchable 114-Surah Combo Picker
     ------------------------------------------------------------------------ */

  function updateSurahTriggerUI() {
    const surah = getCurrentSurah();
    if (!surah) return;
    el.surahTriggerLabel.textContent = `${surah.id} · سورة ${surah.name} (${surah.total_verses} آية · ${surah.typeAr})`;
    el.startAyahInput.max = String(surah.total_verses);
    el.endAyahInput.max = String(surah.total_verses);
  }

  function renderSurahList(query) {
    const q = normalizeArabic(query);
    const matches = state.surahs.filter((s) => {
      if (!q) return true;
      return (
        s.normName.includes(q) ||
        String(s.id) === q ||
        normalizeArabic(s.typeAr).includes(q) ||
        s.transliteration.toLowerCase().includes(q)
      );
    });

    el.surahList.innerHTML = '';

    if (matches.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'combo-empty';
      empty.innerHTML = `
        <span>لا توجد سورة مطابقة لـ «${escapeHtml(query)}».</span>
        <button type="button" class="btn btn-secondary" id="clearSurahSearchBtn">إظهار كل السور</button>
      `;
      el.surahList.appendChild(empty);
      const clearBtn = empty.querySelector('#clearSurahSearchBtn');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          el.surahSearchInput.value = '';
          renderSurahList('');
          el.surahSearchInput.focus();
        });
      }
      return;
    }

    const frag = document.createDocumentFragment();
    matches.forEach((s) => {
      const isSelected = s.id === state.surahId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `combo-item${isSelected ? ' is-selected' : ''}`;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      btn.dataset.surahId = String(s.id);
      btn.innerHTML = `
        <span class="combo-item-right">
          <span class="surah-num-badge">${s.id}</span>
          <span class="surah-item-name">سورة ${escapeHtml(s.name)}</span>
        </span>
        <span class="combo-item-meta">
          <span>${s.total_verses} آية</span>
          <span>·</span>
          <span>${escapeHtml(s.typeAr)}</span>
        </span>
      `;
      frag.appendChild(btn);
    });

    el.surahList.appendChild(frag);
  }

  function openSurahPicker() {
    if (state.surahs.length === 0) return;
    state.pickerOpen = true;
    el.surahPopover.hidden = false;
    el.surahBackdrop.hidden = window.innerWidth > 640;
    el.surahTrigger.setAttribute('aria-expanded', 'true');
    el.surahSearchInput.value = '';
    renderSurahList('');

    requestAnimationFrame(() => {
      el.surahSearchInput.focus();
      const activeItem = el.surahList.querySelector('.combo-item.is-selected');
      if (activeItem) {
        activeItem.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function closeSurahPicker() {
    if (!state.pickerOpen) return;
    state.pickerOpen = false;
    el.surahPopover.hidden = true;
    el.surahBackdrop.hidden = true;
    el.surahTrigger.setAttribute('aria-expanded', 'false');
  }

  function selectSurah(surahId) {
    const surah = state.surahMap.get(surahId);
    if (!surah) return;
    state.surahId = surah.id;
    state.startAyah = 1;
    state.endAyah = surah.total_verses;

    el.startAyahInput.value = '1';
    el.endAyahInput.value = String(surah.total_verses);

    // Clamp rakaat count if surah has fewer ayahs than current rakaatCount
    if (state.rakaatCount > surah.total_verses) {
      state.rakaatCount = surah.total_verses;
      el.customRakaatInput.value = String(state.rakaatCount);
    }

    updateSurahTriggerUI();
    closeSurahPicker();
    recalculatePlan(true);
  }

  /* ------------------------------------------------------------------------
     Presets & Control State Sync
     ------------------------------------------------------------------------ */

  function applyPreset(presetKey, announce = true) {
    const p = PRESETS[presetKey];
    if (!p) return;
    const surah = state.surahMap.get(p.surahId);
    if (!surah) return;

    state.surahId = p.surahId;
    state.startAyah = p.start;
    state.endAyah = p.end;
    state.rakaatCount = p.rakaat;

    el.startAyahInput.value = String(p.start);
    el.endAyahInput.value = String(p.end);
    el.customRakaatInput.value = String(p.rakaat);

    updateSurahTriggerUI();
    recalculatePlan(true);

    if (announce) {
      showToast(`تم تطبيق خطة سورة ${surah.name}`);
    }
  }

  function updatePresetSelectionUI() {
    const buttons = el.presetsGrid.querySelectorAll('.preset-card');
    buttons.forEach((btn) => {
      const p = PRESETS[btn.dataset.preset];
      const matches = p &&
        p.surahId === state.surahId &&
        p.start === parseInt(el.startAyahInput.value, 10) &&
        p.end === parseInt(el.endAyahInput.value, 10) &&
        p.rakaat === parseInt(el.customRakaatInput.value, 10);
      btn.classList.toggle('is-selected', Boolean(matches));
      btn.setAttribute('aria-pressed', matches ? 'true' : 'false');
    });
  }

  function updateRakaatPillsUI() {
    const current = parseInt(el.customRakaatInput.value, 10);
    el.rakaatPills.querySelectorAll('.choice-pill').forEach((btn) => {
      const val = parseInt(btn.dataset.rakaat, 10);
      const selected = val === current;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  }

  function updatePacePillsUI() {
    el.paceGroup.querySelectorAll('.pace-pill').forEach((btn) => {
      const selected = btn.dataset.pace === state.pace;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  }

  function updateFullSurahLink() {
    const surah = getCurrentSurah();
    if (!surah) return;
    const isPartial =
      parseInt(el.startAyahInput.value, 10) !== 1 ||
      parseInt(el.endAyahInput.value, 10) !== surah.total_verses;
    el.fullSurahBtn.hidden = !isPartial;
  }

  /* ------------------------------------------------------------------------
     Quiet Imam / Qiyam Reading Mode Modal
     ------------------------------------------------------------------------ */

  function renderVerseWithWaqf(uthmaniText) {
    const safe = escapeHtml(uthmaniText);
    return safe.replace(WAQF_REGEX, '<span class="waqf-mark" title="علامة وقف">$1</span>');
  }

  function renderReadingModal() {
    const surah = getCurrentSurah();
    if (!surah) return;
    const verses = getSelectedVerses();
    const metrics = buildPlanMetrics(verses);
    const item = metrics.items[state.readingIndex];
    if (!item) return;

    el.readingTitle.textContent = item.title;
    el.readingRangePill.textContent = `آية ${item.startAyah} – ${item.endAyah}`;
    el.readingMeta.textContent = `سورة ${surah.name} · ${item.ayahCount} آية · ${item.words} كلمة · الزمن التقديري ${formatDuration(item.seconds)}`;

    // Show Bismillah when Rakaah starts at Ayah 1 (excluding Al-Fatihah [1] and At-Tawbah [9])
    const showBismillah = item.startAyah === 1 && surah.id !== 1 && surah.id !== 9;
    el.readingBismillah.hidden = !showBismillah;

    const html = item.verses
      .map(
        (v) =>
          `<span class="ayah-span">${renderVerseWithWaqf(v.text)}<span class="ayah-end-num" aria-label="آية ${v.id}">${v.id}</span></span>`
      )
      .join(' ');
    el.readingText.innerHTML = html;

    el.readingSheet.style.setProperty('--reading-font-size', `${state.readingFontSize}px`);
    el.fontSizeLabel.textContent = `${state.readingFontSize}px`;
    el.fontDecBtn.disabled = state.readingFontSize <= 20;
    el.fontIncBtn.disabled = state.readingFontSize >= 44;

    el.readingSheet.dataset.theme = state.readingTheme;
    const isDark = state.readingTheme === 'dark';
    el.readingThemeBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    el.readingThemeLabel.textContent = isDark ? 'قراءة نهارية' : 'قراءة ليلية';
    el.readingThemeIcon.innerHTML = isDark
      ? '<circle cx="10" cy="10" r="3.5" /><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" />'
      : '<path d="M15.5 12.2A6 6 0 0 1 7.8 4.5a6.5 6.5 0 1 0 7.7 7.7Z" />';

    el.readingCounter.textContent = `${state.readingIndex + 1} / ${metrics.items.length}`;
    el.prevRakaahBtn.disabled = state.readingIndex <= 0;
    el.nextRakaahBtn.disabled = state.readingIndex >= metrics.items.length - 1;

    el.readingBody.scrollTop = 0;
  }

  function openReadingMode(index) {
    if (index < 0 || index >= state.segments.length) return;
    clearTimeout(state.toastTimer);
    if (el.toast) el.toast.hidden = true;
    state.readingIndex = index;
    state.readingOpen = true;
    el.readingModal.hidden = false;
    document.body.style.overflow = 'hidden';
    renderReadingModal();
    el.readingBody.focus();
  }

  function closeReadingMode() {
    if (!state.readingOpen) return;
    state.readingOpen = false;
    el.readingModal.hidden = true;
    document.body.style.overflow = '';
  }

  /* ------------------------------------------------------------------------
     Copy Plan Summary & Print
     ------------------------------------------------------------------------ */

  function buildCopyText() {
    const surah = getCurrentSurah();
    if (!surah) return '';
    const verses = getSelectedVerses();
    const m = buildPlanMetrics(verses);

    const lines = [
      `خطة مِيزان الركعات — سورة ${surah.name} (${surah.typeAr})`,
      `النطاق: من آية ${state.startAyah} إلى ${state.endAyah} (${m.totalAyahs} آية · ${m.totalWords} كلمة)`,
      `الركعات: ${formatRakaatPhrase(m.items.length)} · السرعة: ${m.paceObj.label} (${m.paceObj.wpm} ك/د)`,
      `الزمن التقديري الكلي: ${formatDuration(m.totalSeconds)} (متوسط الركعة ${formatDuration(m.avgSeconds)}) · التوازن: ${m.balanceScore}%`,
      '',
    ];

    m.items.forEach((it) => {
      lines.push(
        `${it.index + 1}. ${it.title}: آية ${it.startAyah}–${it.endAyah} (${it.ayahCount} آية · ${it.words} كلمة · ${formatDuration(it.seconds)})`
      );
    });

    return lines.join('\n');
  }

  async function copyPlanSummary() {
    const text = buildCopyText();
    if (!text) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast('تم نسخ ملخص الخطة إلى الحافظة');
    } catch {
      showToast('تعذر النسخ التلقائي — يمكنك استخدام الطباعة');
    }
  }

  /* ------------------------------------------------------------------------
     Event Bindings
     ------------------------------------------------------------------------ */

  function bindEvents() {
    // Quick Presets
    el.presetsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.preset-card');
      if (!btn) return;
      applyPreset(btn.dataset.preset, true);
    });

    // Surah Combo Picker
    el.surahTrigger.addEventListener('click', () => {
      if (state.pickerOpen) closeSurahPicker();
      else openSurahPicker();
    });

    el.closeSurahPickerBtn.addEventListener('click', closeSurahPicker);
    el.surahBackdrop.addEventListener('click', closeSurahPicker);

    el.surahSearchInput.addEventListener('input', (e) => {
      renderSurahList(e.target.value);
    });

    el.surahList.addEventListener('click', (e) => {
      const item = e.target.closest('.combo-item');
      if (!item) return;
      selectSurah(parseInt(item.dataset.surahId, 10));
    });

    document.addEventListener('click', (e) => {
      if (state.pickerOpen && !el.surahComboWrap.contains(e.target)) {
        closeSurahPicker();
      }
    });

    // Full Surah Link
    el.fullSurahBtn.addEventListener('click', () => {
      const surah = getCurrentSurah();
      if (!surah) return;
      el.startAyahInput.value = '1';
      el.endAyahInput.value = String(surah.total_verses);
      recalculatePlan(true);
    });

    // Ayah Range Inputs
    el.startAyahInput.addEventListener('input', () => recalculatePlan(true));
    el.endAyahInput.addEventListener('input', () => recalculatePlan(true));

    // Rakaat Pills
    el.rakaatPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.choice-pill');
      if (!btn) return;
      el.customRakaatInput.value = btn.dataset.rakaat;
      recalculatePlan(true);
    });

    // Custom Rakaat Input
    el.customRakaatInput.addEventListener('input', () => recalculatePlan(true));

    // Recitation Speed
    el.paceGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.pace-pill');
      if (!btn) return;
      state.pace = btn.dataset.pace;
      updatePacePillsUI();
      recalculatePlan(false);
    });

    // Balance & Pause Toggle
    el.waqfToggleBtn.addEventListener('click', () => {
      state.preferWaqf = !state.preferWaqf;
      el.waqfToggleBtn.classList.toggle('is-on', state.preferWaqf);
      el.waqfToggleBtn.setAttribute('aria-checked', state.preferWaqf ? 'true' : 'false');
      recalculatePlan(true);
    });

    // Reset Manual Overrides
    el.resetBalanceBtn.addEventListener('click', () => {
      recalculatePlan(true);
      showToast('تمت إعادة توزيع الركعات تلقائيًا');
    });

    // Retry / Recovery Action
    el.retryBtn.addEventListener('click', () => {
      if (state.surahs.length === 0) {
        loadQuranData();
      } else {
        const surah = getCurrentSurah();
        if (surah) {
          el.startAyahInput.value = '1';
          el.endAyahInput.value = String(surah.total_verses);
          const safeRakaat = Math.min(4, surah.total_verses);
          el.customRakaatInput.value = String(safeRakaat);
          recalculatePlan(true);
        }
      }
    });

    // Rakaat List Delegated Actions (+ آية, - آية, Read Mode)
    el.rakaatList.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('button[data-action]');
      if (actionBtn) {
        const idx = parseInt(actionBtn.dataset.index, 10);
        const action = actionBtn.dataset.action;
        if (action === 'expand') adjustBoundary(idx, 1);
        else if (action === 'shrink') adjustBoundary(idx, -1);
        else if (action === 'read') openReadingMode(idx);
        return;
      }

      // Clicking the Rakaah identity/snippet area also opens Reading Mode cleanly
      const identity = e.target.closest('.rakaah-identity');
      if (identity) {
        const row = identity.closest('.rakaah-row');
        if (row) openReadingMode(parseInt(row.dataset.index, 10));
      }
    });

    // Reading Mode Controls
    el.closeReadingBtn.addEventListener('click', closeReadingMode);
    el.readingModal.addEventListener('click', (e) => {
      if (e.target === el.readingModal) closeReadingMode();
    });

    el.fontDecBtn.addEventListener('click', () => {
      state.readingFontSize = Math.max(20, state.readingFontSize - 2);
      renderReadingModal();
    });

    el.fontIncBtn.addEventListener('click', () => {
      state.readingFontSize = Math.min(44, state.readingFontSize + 2);
      renderReadingModal();
    });

    el.readingThemeBtn.addEventListener('click', () => {
      state.readingTheme = state.readingTheme === 'light' ? 'dark' : 'light';
      renderReadingModal();
    });

    el.prevRakaahBtn.addEventListener('click', () => {
      if (state.readingIndex > 0) {
        state.readingIndex -= 1;
        renderReadingModal();
      }
    });

    el.nextRakaahBtn.addEventListener('click', () => {
      if (state.readingIndex < state.segments.length - 1) {
        state.readingIndex += 1;
        renderReadingModal();
      }
    });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.readingOpen) closeReadingMode();
        else if (state.pickerOpen) closeSurahPicker();
      } else if (state.readingOpen) {
        // In RTL, ArrowLeft advances to next Rakaah, ArrowRight goes to previous
        if (e.key === 'ArrowLeft' && state.readingIndex < state.segments.length - 1) {
          state.readingIndex += 1;
          renderReadingModal();
        } else if (e.key === 'ArrowRight' && state.readingIndex > 0) {
          state.readingIndex -= 1;
          renderReadingModal();
        }
      }
    });

    // Copy & Print
    el.copyPlanBtn.addEventListener('click', copyPlanSummary);
    el.printPlanBtn.addEventListener('click', () => window.print());
  }

  bindEvents();
  loadQuranData();
})();
