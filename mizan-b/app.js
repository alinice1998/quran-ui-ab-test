/* ==========================================================================
   مِيزان الركعات — Mizan Al-Rakaat
   Pure Vanilla JS Application (Zero Build Step, Zero External API)
   ========================================================================== */

(function () {
  "use strict";

  const DATA_URL = "./data/quran.json";

  const PACES = {
    hadr: { id: "hadr", label: "حدر", wpm: 150, desc: "~150 كلمة/د" },
    tadwir: { id: "tadwir", label: "تدوير", wpm: 115, desc: "~115 كلمة/د" },
    tahqiq: { id: "tahqiq", label: "تحقيق", wpm: 85, desc: "~85 كلمة/د" },
  };

  const PRESETS = [
    {
      id: "kahf-4",
      title: "سورة الكهف — 4 ركعات",
      subtitle: "الآيات 1 – 110",
      surahId: 18,
      startAyah: 1,
      endAyah: 110,
      rakaat: 4,
    },
    {
      id: "baqarah-end-2",
      title: "أواخر سورة البقرة — ركعتان",
      subtitle: "الآيات 255 – 286",
      surahId: 2,
      startAyah: 255,
      endAyah: 286,
      rakaat: 2,
    },
    {
      id: "yasin-2",
      title: "سورة يس — ركعتان",
      subtitle: "الآيات 1 – 83",
      surahId: 36,
      startAyah: 1,
      endAyah: 83,
      rakaat: 2,
    },
    {
      id: "mulk-4",
      title: "سورة الملك — 4 ركعات",
      subtitle: "الآيات 1 – 30",
      surahId: 67,
      startAyah: 1,
      endAyah: 30,
      rakaat: 4,
    },
  ];

  // Authentic Quranic waqf marks & tooltips
  const WAQF_META = {
    "\u06d8": { name: "وقف لازم (م)", score: 2.4, badge: "وقف لازم ۘ" },
    "\u06d7": { name: "الوقف أولى (قلى)", score: 2.2, badge: "الوقف أولى ۗ" },
    "\u06da": { name: "وقف جائز (ج)", score: 1.5, badge: "وقف جائز ۚ" },
    "\u06d6": { name: "الوصل أولى (صلى)", score: 0.9, badge: "موضع وقف ۖ" },
    "\u06db": { name: "تعانق الوقف", score: 1.1, badge: "تعانق الوقف ۛ" },
    "\u06d9": { name: "لا تقف (لا)", score: -2.0, badge: "" },
    "\u06dc": { name: "سكتة لطيفة", score: 0.5, badge: "" },
    "\u06e9": { name: "موضع سجدة تلاوة", score: 2.3, badge: "آية سجدة ۩" },
  };

  const WAQF_HIGHLIGHT_REGEX = /([\u06d6\u06d7\u06d8\u06d9\u06da\u06db\u06dc\u06e9])/g;

  // Common thematic discourse openers in normalized plain Arabic
  const THEMATIC_OPENERS = [
    "واذ ",
    "ولقد ",
    "يايها ",
    "يا ايها ",
    "قل ",
    "الم ",
    "افلم ",
    "واتل ",
    "واضرب ",
    "واذكر ",
    "ويسئلونك ",
    "ويسالونك ",
    "ان الذين ",
    "ان الله ",
    "يوم ",
    "ثم ",
    "هل ",
    "تلك ",
    "الله ",
  ];

  // Application State
  const state = {
    surahs: [],
    surahMap: new Map(),
    selectedSurahId: 18,
    startAyah: 1,
    endAyah: 110,
    rakaatCount: 4,
    pace: "tadwir",
    preferWaqf: true,
    isManuallyEdited: false,
    splits: [], // Array of { startIdx, endIdx } relative to selectedVerses
    selectedVerses: [],
    comboboxOpen: false,
    comboboxFiltered: [],
    comboboxHighlightIdx: -1,
    readingOpen: false,
    readingRakaahIdx: 0,
    readingTheme: "light",
    readingFontScale: 100, // percentage: 75..160
  };

  // DOM References
  const dom = {};
  let toastTimer = null;

  /* ========================================================================
     Utilities
     ======================================================================== */

  function normalizeArabic(text) {
    if (!text) return "";
    return text
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function countWords(verse) {
    const src = (verse.text_plain || verse.text || "").trim();
    if (!src) return 1;
    // Remove standalone decorative markers like ۞ or ۩ before counting words
    const cleaned = src.replace(/[\u06de\u06e9]/g, "").trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    return Math.max(1, parts.length);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatNumber(n) {
    return new Intl.NumberFormat("en-US").format(Math.round(n));
  }

  function formatDuration(totalSeconds) {
    const sec = Math.max(1, Math.round(totalSeconds));
    const hours = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const remSec = sec % 60;
    const pad = (v) => String(v).padStart(2, "0");
    if (hours > 0) {
      return `${hours}:${pad(mins)}:${pad(remSec)}`;
    }
    return `${mins}:${pad(remSec)}`;
  }

  function formatAyahCount(n) {
    if (n === 1) return "آية واحدة";
    if (n === 2) return "آيتان";
    if (n >= 3 && n <= 10) return `${n} آيات`;
    return `${formatNumber(n)} آية`;
  }

  function formatWordCount(n) {
    if (n === 1) return "كلمة واحدة";
    if (n === 2) return "كلمتان";
    if (n >= 3 && n <= 10) return `${n} كلمات`;
    return `${formatNumber(n)} كلمة`;
  }

  function formatRakaatCount(n) {
    if (n === 1) return "ركعة واحدة";
    if (n === 2) return "ركعتان";
    if (n >= 3 && n <= 10) return `${n} ركعات`;
    return `${n} ركعة`;
  }

  function getSurahTypeLabel(type) {
    return type === "medinan" ? "مدنية" : "مكية";
  }

  function formatRakaahOrdinal(indexOneBased) {
    const ordinals = [
      "",
      "الأولى",
      "الثانية",
      "الثالثة",
      "الرابعة",
      "الخامسة",
      "السادسة",
      "السابعة",
      "الثامنة",
      "التاسعة",
      "العاشرة",
      "الحادية عشرة",
      "الثانية عشرة",
    ];
    if (indexOneBased >= 1 && indexOneBased < ordinals.length) {
      return `الركعة ${ordinals[indexOneBased]}`;
    }
    return `الركعة ${indexOneBased}`;
  }

  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.remove("is-hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.classList.add("is-hidden");
    }, 2600);
  }

  /* ========================================================================
     Pause Quality & Optimal Balanced Splitting Engine (Exact DP)
     ======================================================================== */

  function evaluateBoundaryPause(verses, boundaryIdx) {
    // boundaryIdx is the last ayah index of a Rakaah (0 <= boundaryIdx < verses.length - 1)
    const curr = verses[boundaryIdx];
    const next = verses[boundaryIdx + 1];
    if (!curr || !next) {
      return { score: 0, badge: "" };
    }

    let score = 0;
    let bestBadge = "";
    let bestBadgePriority = 0;

    // 1. Next ayah starts a new Rub' / Hizb section (۞)
    if (next.text.includes("\u06de")) {
      score += 3.0;
      if (4 > bestBadgePriority) {
        bestBadgePriority = 4;
        bestBadge = "بداية ربع حزب ۞";
      }
    }

    // 2. Check waqf / sajdah marks inside current ayah
    let bestWaqfScore = 0;
    let hasLaEnd = false;

    for (const ch of curr.text) {
      const meta = WAQF_META[ch];
      if (!meta) continue;
      if (ch === "\u06d9") {
        hasLaEnd = true;
      } else if (meta.score > bestWaqfScore) {
        bestWaqfScore = meta.score;
        if (meta.badge && meta.score > bestBadgePriority) {
          bestBadgePriority = meta.score;
          bestBadge = meta.badge;
        }
      }
    }

    score += bestWaqfScore;
    if (hasLaEnd && curr.text.trim().endsWith("\u06d9")) {
      score -= 2.2;
    }

    // 3. Thematic section opener on next ayah when current ayah is substantial
    const nextNorm = next._normPlain || "";
    const startsNewTheme = THEMATIC_OPENERS.some((prefix) => nextNorm.startsWith(prefix));
    if (startsNewTheme && curr._wordCount >= 6) {
      score += 1.4;
      if (!bestBadge) {
        bestBadge = "ختام مقطع";
      }
    }

    // 4. Gentle penalty for stopping right after an ultra-short 1-2 word verse (like disconnected letters)
    if (curr._wordCount <= 2) {
      score -= 1.2;
    }

    return { score, badge: bestBadge };
  }

  function computeAutoSplits(verses, rakaatCount, preferWaqf) {
    const M = verses.length;
    const N = Math.max(1, Math.min(rakaatCount, M));

    if (N === 1) {
      return [{ startIdx: 0, endIdx: M - 1 }];
    }

    // Prefix sums of word counts
    const prefix = new Float64Array(M + 1);
    for (let i = 0; i < M; i++) {
      prefix[i + 1] = prefix[i] + verses[i]._wordCount;
    }

    const totalWords = prefix[M];
    const target = totalWords / N;

    // Precompute boundary pause scores for 0 .. M-2
    const pauseScores = new Float64Array(M);
    if (preferWaqf) {
      for (let b = 0; b < M - 1; b++) {
        pauseScores[b] = evaluateBoundaryPause(verses, b).score;
      }
    }

    // Calibrated weight so natural pauses can gently adjust 1-2 ayahs (~8-10% of target)
    // without sacrificing Rakaat length balance
    const tolerance = Math.max(5, target * 0.085);
    const waqfWeight = preferWaqf ? tolerance * tolerance * 0.42 : 0;

    // Exact Dynamic Programming:
    // dp[k][j] = min cost to split first j ayahs (0..j-1) into k Rakaat
    const INF = 1e18;
    const dp = Array.from({ length: N + 1 }, () => new Float64Array(M + 1).fill(INF));
    const prev = Array.from({ length: N + 1 }, () => new Int32Array(M + 1).fill(-1));

    // Base case: 1 Rakaah covering 0..j-1
    for (let j = 1; j <= M - (N - 1); j++) {
      const words = prefix[j];
      const diff = words - target;
      const pauseBonus = waqfWeight * pauseScores[j - 1];
      dp[1][j] = diff * diff - pauseBonus;
      prev[1][j] = 0;
    }

    // Transitions for k = 2 .. N
    for (let k = 2; k <= N; k++) {
      const minJ = k;
      const maxJ = k === N ? M : M - (N - k);
      for (let j = minJ; j <= maxJ; j++) {
        // Last Rakaah covers [i .. j-1]
        const minI = k - 1;
        const maxI = j - 1;
        let bestCost = INF;
        let bestI = -1;

        // Only apply boundary pause bonus if this is NOT the final end of the selection (k < N)
        const pauseBonus = k < N ? waqfWeight * pauseScores[j - 1] : 0;

        for (let i = minI; i <= maxI; i++) {
          const prevCost = dp[k - 1][i];
          if (prevCost >= INF * 0.5) continue;
          const words = prefix[j] - prefix[i];
          const diff = words - target;
          const cost = prevCost + diff * diff - pauseBonus;
          if (cost < bestCost) {
            bestCost = cost;
            bestI = i;
          }
        }

        dp[k][j] = bestCost;
        prev[k][j] = bestI;
      }
    }

    // Reconstruct optimal splits
    const splits = new Array(N);
    let currEnd = M;
    for (let k = N; k >= 1; k--) {
      const start = prev[k][currEnd];
      splits[k - 1] = {
        startIdx: Math.max(0, start),
        endIdx: currEnd - 1,
      };
      currEnd = start;
    }

    return splits;
  }

  /* ========================================================================
     Plan Statistics Computation
     ======================================================================== */

  function computePlanStats() {
    const surah = state.surahMap.get(state.selectedSurahId);
    const verses = state.selectedVerses;
    const paceObj = PACES[state.pace] || PACES.tadwir;
    const wpm = paceObj.wpm;

    const rakaatItems = state.splits.map((seg, idx) => {
      const slice = verses.slice(seg.startIdx, seg.endIdx + 1);
      let words = 0;
      for (let i = 0; i < slice.length; i++) {
        words += slice[i]._wordCount;
      }
      const seconds = (words / wpm) * 60;
      const isLast = idx === state.splits.length - 1;
      const pauseInfo = isLast ? { score: 0, badge: "" } : evaluateBoundaryPause(verses, seg.endIdx);

      return {
        index: idx,
        number: idx + 1,
        startIdx: seg.startIdx,
        endIdx: seg.endIdx,
        startAyahId: slice[0].id,
        endAyahId: slice[slice.length - 1].id,
        ayahCount: slice.length,
        wordCount: words,
        seconds,
        previewText: slice[0].text,
        pauseBadge: pauseInfo.badge,
        verses: slice,
      };
    });

    const totalAyahs = verses.length;
    const totalWords = rakaatItems.reduce((acc, r) => acc + r.wordCount, 0);
    const totalSeconds = (totalWords / wpm) * 60;
    const avgWords = totalWords / Math.max(1, rakaatItems.length);
    const avgSeconds = totalSeconds / Math.max(1, rakaatItems.length);
    const maxWords = Math.max(...rakaatItems.map((r) => r.wordCount), 1);

    let balanceScore = 100;
    if (rakaatItems.length > 1 && avgWords > 0) {
      const variance =
        rakaatItems.reduce((acc, r) => {
          const d = r.wordCount - avgWords;
          return acc + d * d;
        }, 0) / rakaatItems.length;
      const stdDev = Math.sqrt(variance);
      const cv = stdDev / avgWords;
      balanceScore = Math.max(0, Math.min(100, Math.round((1 - cv) * 100)));
    }

    return {
      surah,
      paceObj,
      totalAyahs,
      totalWords,
      totalSeconds,
      avgWords,
      avgSeconds,
      maxWords,
      balanceScore,
      rakaatItems,
    };
  }

  /* ========================================================================
     State Actions
     ======================================================================== */

  function refreshSelection({ recalculateSplits = true, validationMsg = "" } = {}) {
    const surah = state.surahMap.get(state.selectedSurahId);
    if (!surah) return;

    // Clamp range safely
    let start = Math.max(1, Math.min(surah.total_verses, Math.floor(state.startAyah) || 1));
    let end = Math.max(1, Math.min(surah.total_verses, Math.floor(state.endAyah) || surah.total_verses));

    let feedback = validationMsg;
    if (start > end) {
      end = start;
      feedback = "تم ضبط نهاية المقطع تلقائيًا لتساوي بدايته.";
    }

    state.startAyah = start;
    state.endAyah = end;
    state.selectedVerses = surah.verses.slice(start - 1, end);

    const maxAllowedRakaat = Math.min(20, state.selectedVerses.length);
    if (state.rakaatCount > maxAllowedRakaat) {
      state.rakaatCount = maxAllowedRakaat;
      feedback = `تم تقليص عدد الركعات إلى ${formatRakaatCount(maxAllowedRakaat)} ليتوافق مع عدد الآيات المختارة.`;
    }
    if (state.rakaatCount < 1) {
      state.rakaatCount = 1;
    }

    if (recalculateSplits) {
      state.isManuallyEdited = false;
      state.splits = computeAutoSplits(state.selectedVerses, state.rakaatCount, state.preferWaqf);
    }

    renderControls(feedback);
    renderPlan();
  }

  function selectSurah(surahId, { resetFullRange = true } = {}) {
    const surah = state.surahMap.get(surahId);
    if (!surah) return;

    state.selectedSurahId = surah.id;
    if (resetFullRange) {
      state.startAyah = 1;
      state.endAyah = surah.total_verses;
    }
    closeCombobox();
    refreshSelection({ recalculateSplits: true });
  }

  function applyPreset(preset) {
    state.selectedSurahId = preset.surahId;
    state.startAyah = preset.startAyah;
    state.endAyah = preset.endAyah;
    state.rakaatCount = preset.rakaat;
    closeCombobox();
    refreshSelection({ recalculateSplits: true });
  }

  function shiftBoundary(rakaahIdx, delta) {
    // delta = +1 pulls 1 ayah from next Rakaah into rakaahIdx
    // delta = -1 pushes 1 ayah from rakaahIdx into next Rakaah
    if (rakaahIdx < 0 || rakaahIdx >= state.splits.length - 1) return;

    const curr = state.splits[rakaahIdx];
    const next = state.splits[rakaahIdx + 1];

    if (delta === 1) {
      const nextCount = next.endIdx - next.startIdx + 1;
      if (nextCount <= 1) return;
      curr.endIdx += 1;
      next.startIdx += 1;
    } else if (delta === -1) {
      const currCount = curr.endIdx - curr.startIdx + 1;
      if (currCount <= 1) return;
      curr.endIdx -= 1;
      next.startIdx -= 1;
    } else {
      return;
    }

    state.isManuallyEdited = true;
    renderControls("");
    renderPlan();
  }

  /* ========================================================================
     Rendering: Presets, Controls & Combobox
     ======================================================================== */

  function renderPresets() {
    dom.presetsGrid.innerHTML = PRESETS.map((preset) => {
      const isActive =
        state.selectedSurahId === preset.surahId &&
        state.startAyah === preset.startAyah &&
        state.endAyah === preset.endAyah &&
        state.rakaatCount === preset.rakaat;

      return `
        <button
          type="button"
          class="preset-card${isActive ? " is-active" : ""}"
          data-preset-id="${preset.id}"
          aria-pressed="${isActive ? "true" : "false"}"
        >
          <span class="preset-title">${escapeHtml(preset.title)}</span>
          <span class="preset-sub">${escapeHtml(preset.subtitle)}</span>
        </button>
      `;
    }).join("");
  }

  function renderControls(feedbackMessage) {
    const surah = state.surahMap.get(state.selectedSurahId);
    if (!surah) return;

    renderPresets();

    // Combobox display value (only overwrite if not actively typing)
    if (document.activeElement !== dom.surahSearch) {
      dom.surahSearch.value = `${surah.id}. سورة ${surah.name}`;
    }

    dom.selectedSurahMeta.innerHTML = `
      <span class="type-chip ${surah.type}">${getSurahTypeLabel(surah.type)}</span>
      <span>رقم السورة: <strong>${surah.id}</strong></span>
      <span>•</span>
      <span>عدد آياتها: <strong>${formatAyahCount(surah.total_verses)}</strong></span>
    `;

    // Ayah range inputs
    dom.ayahStart.min = "1";
    dom.ayahStart.max = String(surah.total_verses);
    dom.ayahStart.value = String(state.startAyah);

    dom.ayahEnd.min = "1";
    dom.ayahEnd.max = String(surah.total_verses);
    dom.ayahEnd.value = String(state.endAyah);

    // Validation message or selected range summary
    if (feedbackMessage) {
      dom.rangeValidation.textContent = feedbackMessage;
      dom.rangeValidation.classList.remove("is-info");
    } else {
      dom.rangeValidation.textContent = `النطاق المختار: ${formatAyahCount(state.selectedVerses.length)} (من ${state.startAyah} إلى ${state.endAyah}).`;
      dom.rangeValidation.classList.add("is-info");
    }

    // Rakaat controls
    const maxAllowed = Math.min(20, state.selectedVerses.length);
    dom.rakaatCustom.min = "1";
    dom.rakaatCustom.max = String(maxAllowed);
    dom.rakaatCustom.value = String(state.rakaatCount);
    dom.rakaatCapHint.textContent = `من 1 إلى ${maxAllowed} ركعة`;

    dom.rakaatQuickBtns.forEach((btn) => {
      const val = Number(btn.dataset.rakaat);
      btn.disabled = val > maxAllowed;
      btn.classList.toggle("is-active", val === state.rakaatCount);
      btn.setAttribute("aria-pressed", val === state.rakaatCount ? "true" : "false");
    });

    // Pace selector
    dom.paceBtns.forEach((btn) => {
      const active = btn.dataset.pace === state.pace;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });

    // Waqf toggle
    dom.toggleWaqf.checked = state.preferWaqf;

    // Reset auto button visibility
    dom.btnResetAuto.classList.toggle("is-hidden", !state.isManuallyEdited);
    dom.manualEditNotice.classList.toggle("is-hidden", !state.isManuallyEdited);
  }

  function openCombobox(query = "") {
    state.comboboxOpen = true;
    dom.surahSearch.setAttribute("aria-expanded", "true");
    dom.surahListbox.classList.remove("is-hidden");
    renderComboboxList(query);
  }

  function closeCombobox() {
    state.comboboxOpen = false;
    state.comboboxHighlightIdx = -1;
    dom.surahSearch.setAttribute("aria-expanded", "false");
    dom.surahListbox.classList.add("is-hidden");
    const surah = state.surahMap.get(state.selectedSurahId);
    if (surah) {
      dom.surahSearch.value = `${surah.id}. سورة ${surah.name}`;
    }
  }

  function renderComboboxList(rawQuery) {
    const q = normalizeArabic(rawQuery);
    const rawTrim = (rawQuery || "").trim().toLowerCase();

    const filtered = state.surahs.filter((s) => {
      if (!q && !rawTrim) return true;
      if (String(s.id) === rawTrim) return true;
      if (s._searchName.includes(q)) return true;
      if (s._searchTranslit.includes(rawTrim)) return true;
      if (String(s.id).startsWith(rawTrim)) return true;
      return false;
    });

    state.comboboxFiltered = filtered;
    state.comboboxHighlightIdx = filtered.length > 0 ? 0 : -1;

    if (filtered.length === 0) {
      dom.surahListbox.innerHTML = `<li class="combobox-empty">لم يُعثر على سورة مطابقة لـ «${escapeHtml(rawQuery)}»</li>`;
      return;
    }

    dom.surahListbox.innerHTML = filtered
      .map((s, idx) => {
        const selected = s.id === state.selectedSurahId;
        const highlighted = idx === state.comboboxHighlightIdx;
        return `
          <li
            class="combobox-item${selected ? " is-selected" : ""}${highlighted ? " is-highlighted" : ""}"
            role="option"
            aria-selected="${selected ? "true" : "false"}"
            data-surah-id="${s.id}"
            data-idx="${idx}"
          >
            <div class="surah-item-main">
              <span class="surah-num-badge">${s.id}</span>
              <span class="surah-item-name">سورة ${escapeHtml(s.name)}</span>
            </div>
            <div class="surah-item-meta">
              <span>${formatAyahCount(s.total_verses)}</span>
              <span class="type-chip ${s.type}">${getSurahTypeLabel(s.type)}</span>
            </div>
          </li>
        `;
      })
      .join("");
  }

  function updateComboboxHighlight(newIdx) {
    const len = state.comboboxFiltered.length;
    if (len === 0) return;
    state.comboboxHighlightIdx = ((newIdx % len) + len) % len;

    const items = dom.surahListbox.querySelectorAll(".combobox-item");
    items.forEach((el, i) => {
      const isHigh = i === state.comboboxHighlightIdx;
      el.classList.toggle("is-highlighted", isHigh);
      if (isHigh) {
        el.scrollIntoView({ block: "nearest" });
      }
    });
  }

  /* ========================================================================
     Rendering: Plan Summary & Rakaat Breakdown
     ======================================================================== */

  function renderPlan() {
    const stats = computePlanStats();
    const { surah, paceObj, totalAyahs, totalWords, totalSeconds, avgSeconds, maxWords, balanceScore, rakaatItems } =
      stats;

    // Header badges & headings
    const fullSurah = state.startAyah === 1 && state.endAyah === surah.total_verses;
    dom.planBadges.innerHTML = `
      <span class="plan-badge plan-badge-accent">سورة ${getSurahTypeLabel(surah.type)}</span>
      <span class="plan-badge">${paceObj.label} (${paceObj.desc})</span>
      ${state.preferWaqf ? '<span class="plan-badge plan-badge-gold">مراعاة الوقوف الطبيعية</span>' : ""}
    `;

    dom.planHeading.textContent = `سورة ${surah.name}`;
    dom.planSubheading.textContent = `${fullSurah ? "كامل السورة" : `من آية ${state.startAyah} إلى آية ${state.endAyah}`} • توزيع على ${formatRakaatCount(rakaatItems.length)}`;

    dom.printPlanSubtitle.textContent = `سورة ${surah.name} (الآيات ${state.startAyah} – ${state.endAyah}) • ${formatRakaatCount(rakaatItems.length)} • سرعة التلاوة: ${paceObj.label} (${paceObj.desc})`;

    // KPI Metrics
    dom.metricAyahs.textContent = formatAyahCount(totalAyahs);
    dom.metricWords.textContent = formatWordCount(totalWords);
    dom.metricTotalTime.textContent = formatDuration(totalSeconds);
    dom.metricAvgTime.textContent = formatDuration(avgSeconds);
    dom.metricBalance.textContent = `${balanceScore}%`;

    dom.metricBalanceFill.style.width = `${balanceScore}%`;
    dom.metricBalanceTag.classList.remove("is-good", "is-uneven");

    if (balanceScore >= 90) {
      dom.metricBalanceTag.textContent = "متوازن جدًا";
      dom.metricBalanceFill.style.backgroundColor = "var(--accent)";
    } else if (balanceScore >= 75) {
      dom.metricBalanceTag.textContent = "توازن جيد";
      dom.metricBalanceTag.classList.add("is-good");
      dom.metricBalanceFill.style.backgroundColor = "var(--gold)";
    } else {
      dom.metricBalanceTag.textContent = "متفاوت";
      dom.metricBalanceTag.classList.add("is-uneven");
      dom.metricBalanceFill.style.backgroundColor = "var(--danger)";
    }

    // Average line position on the relative bar (relative to maxWords)
    const avgPercent = Math.min(100, Math.max(4, (stats.avgWords / maxWords) * 100));

    // Render Rakaat Cards
    dom.rakaatList.innerHTML = rakaatItems
      .map((r, idx) => {
        const barPct = Math.max(5, Math.round((r.wordCount / maxWords) * 100));
        const deltaSec = Math.round(r.seconds - avgSeconds);
        let deltaLabel = "مطابق للمتوسط";
        let isNear = true;
        if (Math.abs(deltaSec) >= 2) {
          deltaLabel = deltaSec > 0 ? `+${deltaSec} ث` : `${deltaSec} ث`;
          isNear = Math.abs(deltaSec) <= Math.max(8, avgSeconds * 0.08);
        }

        const isLast = idx === rakaatItems.length - 1;
        const canPushToNext = !isLast && r.ayahCount > 1;
        const canPullFromNext = !isLast && rakaatItems[idx + 1].ayahCount > 1;
        const rangeText =
          r.startAyahId === r.endAyahId
            ? `آية ${r.startAyahId}`
            : `من آية ${r.startAyahId} إلى آية ${r.endAyahId}`;

        return `
          <article class="rakaah-card" data-rakaah-idx="${idx}">
            <div class="rakaah-card-top">
              <div
                class="rakaah-identity"
                role="button"
                tabindex="0"
                data-open-reading="${idx}"
                aria-label="فتح ${formatRakaahOrdinal(r.number)} (${rangeText}) في وضع القراءة الهادئ"
              >
                <div class="rakaah-num-circle" aria-hidden="true">${r.number}</div>
                <div class="rakaah-heading-wrap">
                  <div class="rakaah-title-line">
                    <h4 class="rakaah-name">${formatRakaahOrdinal(r.number)}</h4>
                    <span class="rakaah-range-pill">${rangeText}</span>
                    ${r.pauseBadge ? `<span class="rakaah-waqf-chip">${escapeHtml(r.pauseBadge)}</span>` : ""}
                  </div>
                  <p class="rakaah-preview" title="بداية الركعة">﴿ ${escapeHtml(r.previewText)} ﴾</p>
                </div>
              </div>

              <div class="rakaah-stats">
                <div class="stat-item">
                  <span class="stat-value">${r.ayahCount}</span>
                  <span class="stat-label">${r.ayahCount === 2 ? "آيتان" : r.ayahCount >= 3 && r.ayahCount <= 10 ? "آيات" : "آية"}</span>
                </div>
                <div class="stat-item">
                  <span class="stat-value">${formatNumber(r.wordCount)}</span>
                  <span class="stat-label">كلمة</span>
                </div>
                <div class="stat-item">
                  <span class="stat-value stat-value-time ltr-num">${formatDuration(r.seconds)}</span>
                  <span class="stat-label">الزمن التقديري</span>
                </div>
              </div>
            </div>

            <div class="rakaah-bar-row" aria-label="مقارنة طول الركعة نسبيًا">
              <div class="rakaah-bar-track">
                <div class="rakaah-bar-fill" style="width: ${barPct}%"></div>
                ${rakaatItems.length > 1 ? `<div class="rakaah-bar-avg-marker" style="right: ${avgPercent}%" title="متوسط طول الركعة"></div>` : ""}
              </div>
              <span class="rakaah-delta${isNear ? " is-near" : ""}">${deltaLabel}</span>
            </div>

            <div class="rakaah-card-footer no-print">
              <button type="button" class="btn-read-rakaah" data-open-reading="${idx}">
                <span>قراءة الآيات (${r.ayahCount})</span>
              </button>

              ${
                !isLast
                  ? `
                <div class="boundary-controls" role="group" aria-label="تعديل الحدود بين الركعة ${r.number} والركعة ${r.number + 1}">
                  <span class="boundary-label">تعديل الحد مع الركعة ${r.number + 1}:</span>
                  <button
                    type="button"
                    class="boundary-btn"
                    data-shift-idx="${idx}"
                    data-shift-delta="1"
                    title="ضم آية من بداية الركعة ${r.number + 1} إلى هذه الركعة"
                    ${canPullFromNext ? "" : "disabled"}
                  >+ آية</button>
                  <button
                    type="button"
                    class="boundary-btn"
                    data-shift-idx="${idx}"
                    data-shift-delta="-1"
                    title="نقل آخر آية من هذه الركعة إلى بداية الركعة ${r.number + 1}"
                    ${canPushToNext ? "" : "disabled"}
                  >- آية</button>
                </div>
              `
                  : `<span class="last-rakaah-note">ختام المقطع المختار (آية ${r.endAyahId})</span>`
              }
            </div>
          </article>
        `;
      })
      .join("");
  }

  /* ========================================================================
     Quiet Imam / Qiyam Reading Mode
     ======================================================================== */

  function formatUthmaniWithWaqf(text) {
    const escaped = escapeHtml(text);
    return escaped.replace(WAQF_HIGHLIGHT_REGEX, (match) => {
      const meta = WAQF_META[match];
      const title = meta ? meta.name : "علامة وقف";
      return `<span class="waqf-mark" title="${escapeHtml(title)}">${match}</span>`;
    });
  }

  function openReadingMode(rakaahIdx) {
    if (state.splits.length === 0) return;
    state.readingRakaahIdx = Math.max(0, Math.min(state.splits.length - 1, rakaahIdx));
    state.readingOpen = true;
    dom.readingModal.classList.remove("is-hidden");
    document.body.style.overflow = "hidden";
    renderReadingSheet();
    dom.readingBody.scrollTop = 0;
    dom.btnCloseReading.focus();
  }

  function closeReadingMode() {
    if (!state.readingOpen) return;
    state.readingOpen = false;
    dom.readingModal.classList.add("is-hidden");
    document.body.style.overflow = "";
  }

  function renderReadingSheet() {
    const stats = computePlanStats();
    const totalRakaat = stats.rakaatItems.length;
    const rakaah = stats.rakaatItems[state.readingRakaahIdx];
    if (!rakaah) return;

    // Theme & font size
    dom.readingSheet.setAttribute("data-theme", state.readingTheme);
    const isDark = state.readingTheme === "dark";
    dom.readingThemeIcon.textContent = isDark ? "☀" : "☾";
    dom.readingThemeLabel.textContent = isDark ? "نهاري هادئ" : "ليلي للقيام";

    const fontRem = (1.85 * (state.readingFontScale / 100)).toFixed(2);
    dom.readingAyahs.style.setProperty("--reading-font-size", `${fontRem}rem`);
    dom.fontSizeLabel.textContent = `${state.readingFontScale}%`;

    // Header metadata
    dom.readingRakaahPill.textContent = `${formatRakaahOrdinal(rakaah.number)} (${rakaah.number} من ${totalRakaat})`;
    dom.readingModalTitle.textContent = `سورة ${stats.surah.name}`;
    const rangeStr =
      rakaah.startAyahId === rakaah.endAyahId
        ? `الآية ${rakaah.startAyahId}`
        : `الآيات ${rakaah.startAyahId} – ${rakaah.endAyahId}`;
    dom.readingMeta.textContent = `${rangeStr} • ${formatAyahCount(rakaah.ayahCount)} • ${formatWordCount(rakaah.wordCount)} • الزمن التقديري ${formatDuration(rakaah.seconds)}`;

    // Show Basmalah when starting at Ayah 1 for surahs other than Al-Fatihah (1) and At-Tawbah (9)
    const showBasmalah = rakaah.startAyahId === 1 && stats.surah.id !== 1 && stats.surah.id !== 9;
    dom.readingBasmalah.classList.toggle("is-hidden", !showBasmalah);

    // Render Uthmani Ayahs with waqf highlight and verse numbers
    dom.readingAyahs.innerHTML = rakaah.verses
      .map((v) => {
        return `<span class="ayah-chunk">${formatUthmaniWithWaqf(v.text)}<span class="ayah-end-badge" aria-label="نهاية الآية ${v.id}">${v.id}</span></span>`;
      })
      .join(" ");

    // Navigation buttons
    dom.btnPrevRakaah.disabled = state.readingRakaahIdx <= 0;
    dom.btnNextRakaah.disabled = state.readingRakaahIdx >= totalRakaat - 1;

    // Quick dots
    dom.readingDots.innerHTML = stats.rakaatItems
      .map((item, idx) => {
        const active = idx === state.readingRakaahIdx;
        return `
          <button
            type="button"
            class="reading-dot-btn${active ? " is-active" : ""}"
            data-jump-rakaah="${idx}"
            aria-label="الانتقال إلى الركعة ${item.number}"
            aria-current="${active ? "step" : "false"}"
          >${item.number}</button>
        `;
      })
      .join("");
  }

  function changeReadingFontSize(delta) {
    state.readingFontScale = Math.max(75, Math.min(160, state.readingFontScale + delta));
    try {
      localStorage.setItem("mizan_font_scale", String(state.readingFontScale));
    } catch (_) {}
    renderReadingSheet();
  }

  function toggleReadingTheme() {
    state.readingTheme = state.readingTheme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("mizan_reading_theme", state.readingTheme);
    } catch (_) {}
    renderReadingSheet();
  }

  /* ========================================================================
     Copy Plan Summary & Print
     ======================================================================== */

  function buildCopySummaryText() {
    const stats = computePlanStats();
    const lines = [
      "⚖️ خطة «مِيزان الركعات»",
      `السورة: سورة ${stats.surah.name} (الآيات ${state.startAyah} – ${state.endAyah})`,
      `عدد الركعات: ${formatRakaatCount(stats.rakaatItems.length)} | سرعة التلاوة: ${stats.paceObj.label} (${stats.paceObj.desc})`,
      `الإجمالي: ${formatAyahCount(stats.totalAyahs)} • ${formatWordCount(stats.totalWords)} • الزمن التقديري: ${formatDuration(stats.totalSeconds)} • التوازن: ${stats.balanceScore}%`,
      "",
    ];

    stats.rakaatItems.forEach((r) => {
      const rangeStr =
        r.startAyahId === r.endAyahId
          ? `آية ${r.startAyahId}`
          : `من آية ${r.startAyahId} إلى ${r.endAyahId}`;
      lines.push(
        `${r.number}) ${formatRakaahOrdinal(r.number)}: ${rangeStr} (${formatAyahCount(r.ayahCount)} | ${formatWordCount(r.wordCount)} | ${formatDuration(r.seconds)})`
      );
    });

    return lines.join("\n");
  }

  async function copyPlanSummary() {
    const text = buildCopySummaryText();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        fallbackCopy(text);
      }
      showToast("تم نسخ ملخص الخطة بنجاح — جاهز للملاحظات أو واتساب.");
    } catch (_) {
      fallbackCopy(text);
      showToast("تم نسخ ملخص الخطة بنجاح.");
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }

  /* ========================================================================
     Event Binding
     ======================================================================== */

  function bindEvents() {
    // Quick presets
    dom.presetsGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-preset-id]");
      if (!btn) return;
      const preset = PRESETS.find((p) => p.id === btn.dataset.presetId);
      if (preset) applyPreset(preset);
    });

    // Full surah button
    dom.btnFullSurah.addEventListener("click", () => {
      const surah = state.surahMap.get(state.selectedSurahId);
      if (!surah) return;
      state.startAyah = 1;
      state.endAyah = surah.total_verses;
      refreshSelection({ recalculateSplits: true });
    });

    // Combobox search input
    dom.surahSearch.addEventListener("focus", () => {
      dom.surahSearch.select();
      openCombobox("");
    });

    dom.surahSearch.addEventListener("input", () => {
      if (!state.comboboxOpen) {
        openCombobox(dom.surahSearch.value);
      } else {
        renderComboboxList(dom.surahSearch.value);
      }
    });

    dom.surahSearch.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!state.comboboxOpen) openCombobox("");
        else updateComboboxHighlight(state.comboboxHighlightIdx + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!state.comboboxOpen) openCombobox("");
        else updateComboboxHighlight(state.comboboxHighlightIdx - 1);
      } else if (e.key === "Enter") {
        if (state.comboboxOpen && state.comboboxHighlightIdx >= 0) {
          e.preventDefault();
          const chosen = state.comboboxFiltered[state.comboboxHighlightIdx];
          if (chosen) selectSurah(chosen.id);
        }
      } else if (e.key === "Escape") {
        closeCombobox();
        dom.surahSearch.blur();
      }
    });

    dom.surahToggleBtn.addEventListener("click", () => {
      if (state.comboboxOpen) {
        closeCombobox();
      } else {
        dom.surahSearch.focus();
        openCombobox("");
      }
    });

    dom.surahListbox.addEventListener("mousedown", (e) => {
      // Prevent input blur before click registers
      e.preventDefault();
      const item = e.target.closest("[data-surah-id]");
      if (!item) return;
      selectSurah(Number(item.dataset.surahId));
    });

    document.addEventListener("click", (e) => {
      if (state.comboboxOpen && !dom.surahCombobox.contains(e.target)) {
        closeCombobox();
      }
    });

    // Range inputs
    const handleRangeChange = () => {
      const surah = state.surahMap.get(state.selectedSurahId);
      if (!surah) return;
      const rawStart = parseInt(dom.ayahStart.value, 10);
      const rawEnd = parseInt(dom.ayahEnd.value, 10);
      if (Number.isNaN(rawStart) || Number.isNaN(rawEnd)) return;

      let msg = "";
      let start = rawStart;
      let end = rawEnd;
      if (start < 1) {
        start = 1;
        msg = "بداية النطاق لا تقل عن الآية 1.";
      } else if (start > surah.total_verses) {
        start = surah.total_verses;
        msg = `السورة تنتهي عند الآية ${surah.total_verses}.`;
      }

      if (end > surah.total_verses) {
        end = surah.total_verses;
        msg = `تم ضبط نهاية النطاق إلى آخر آية في السورة (${surah.total_verses}).`;
      } else if (end < 1) {
        end = 1;
      }

      if (start > end) {
        end = start;
        msg = "لا يمكن أن تكون بداية النطاق أكبر من نهايته؛ تم ضبطهما تلقائيًا.";
      }

      state.startAyah = start;
      state.endAyah = end;
      refreshSelection({ recalculateSplits: true, validationMsg: msg });
    };

    dom.ayahStart.addEventListener("change", handleRangeChange);
    dom.ayahEnd.addEventListener("change", handleRangeChange);

    // Rakaat quick buttons
    dom.rakaatQuickGroup.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-rakaat]");
      if (!btn || btn.disabled) return;
      state.rakaatCount = Number(btn.dataset.rakaat);
      refreshSelection({ recalculateSplits: true });
    });

    // Rakaat custom input
    dom.rakaatCustom.addEventListener("change", () => {
      const val = parseInt(dom.rakaatCustom.value, 10);
      if (Number.isNaN(val)) return;
      const maxAllowed = Math.min(20, state.selectedVerses.length);
      let msg = "";
      if (val > maxAllowed) {
        msg = `الحد الأقصى المتاح لهذا المقطع هو ${formatRakaatCount(maxAllowed)}.`;
      }
      state.rakaatCount = Math.max(1, Math.min(maxAllowed, val));
      refreshSelection({ recalculateSplits: true, validationMsg: msg });
    });

    // Pace selector
    dom.paceSelector.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pace]");
      if (!btn) return;
      state.pace = btn.dataset.pace;
      renderControls("");
      renderPlan();
    });

    // Waqf toggle
    dom.toggleWaqf.addEventListener("change", () => {
      state.preferWaqf = dom.toggleWaqf.checked;
      refreshSelection({ recalculateSplits: true });
    });

    // Reset auto distribution
    dom.btnResetAuto.addEventListener("click", () => {
      refreshSelection({ recalculateSplits: true });
      showToast("تمت إعادة التوزيع التلقائي المتوازن.");
    });

    // Rakaat list interactions (open reading mode + manual +/- boundary shifts)
    dom.rakaatList.addEventListener("click", (e) => {
      const shiftBtn = e.target.closest("[data-shift-idx]");
      if (shiftBtn) {
        if (shiftBtn.disabled) return;
        shiftBoundary(Number(shiftBtn.dataset.shiftIdx), Number(shiftBtn.dataset.shiftDelta));
        return;
      }

      const openTrigger = e.target.closest("[data-open-reading]");
      if (openTrigger) {
        openReadingMode(Number(openTrigger.dataset.openReading));
      }
    });

    dom.rakaatList.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const openTrigger = e.target.closest("[data-open-reading]");
        if (openTrigger && openTrigger.tagName !== "BUTTON") {
          e.preventDefault();
          openReadingMode(Number(openTrigger.dataset.openReading));
        }
      }
    });

    // Start reading from Rakaah 1
    dom.btnStartReading.addEventListener("click", () => openReadingMode(0));

    // Copy & Print buttons
    dom.btnCopyHeader.addEventListener("click", copyPlanSummary);
    dom.btnCopySummary.addEventListener("click", copyPlanSummary);
    dom.btnPrintHeader.addEventListener("click", () => window.print());
    dom.btnPrintSummary.addEventListener("click", () => window.print());

    // Reading modal controls
    dom.readingModal.addEventListener("click", (e) => {
      if (e.target.dataset.closeModal === "true") {
        closeReadingMode();
        return;
      }
      const jumpBtn = e.target.closest("[data-jump-rakaah]");
      if (jumpBtn) {
        state.readingRakaahIdx = Number(jumpBtn.dataset.jumpRakaah);
        renderReadingSheet();
        dom.readingBody.scrollTop = 0;
      }
    });

    dom.btnCloseReading.addEventListener("click", closeReadingMode);
    dom.btnFontDec.addEventListener("click", () => changeReadingFontSize(-10));
    dom.btnFontInc.addEventListener("click", () => changeReadingFontSize(10));
    dom.btnReadingTheme.addEventListener("click", toggleReadingTheme);

    dom.btnPrevRakaah.addEventListener("click", () => {
      if (state.readingRakaahIdx > 0) {
        state.readingRakaahIdx -= 1;
        renderReadingSheet();
        dom.readingBody.scrollTop = 0;
      }
    });

    dom.btnNextRakaah.addEventListener("click", () => {
      if (state.readingRakaahIdx < state.splits.length - 1) {
        state.readingRakaahIdx += 1;
        renderReadingSheet();
        dom.readingBody.scrollTop = 0;
      }
    });

    // Keyboard shortcuts inside reading modal
    document.addEventListener("keydown", (e) => {
      if (!state.readingOpen) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeReadingMode();
      } else if (e.key === "ArrowLeft") {
        // In RTL, left arrow moves forward to the next Rakaah
        if (state.readingRakaahIdx < state.splits.length - 1) {
          e.preventDefault();
          state.readingRakaahIdx += 1;
          renderReadingSheet();
          dom.readingBody.scrollTop = 0;
        }
      } else if (e.key === "ArrowRight") {
        // In RTL, right arrow moves back to the previous Rakaah
        if (state.readingRakaahIdx > 0) {
          e.preventDefault();
          state.readingRakaahIdx -= 1;
          renderReadingSheet();
          dom.readingBody.scrollTop = 0;
        }
      }
    });
  }

  /* ========================================================================
     Initialization
     ======================================================================== */

  function cacheDom() {
    dom.appStatus = document.getElementById("app-status");
    dom.appMain = document.getElementById("app-main");
    dom.presetsGrid = document.getElementById("presets-grid");
    dom.btnFullSurah = document.getElementById("btn-full-surah");

    dom.surahCombobox = document.getElementById("surah-combobox");
    dom.surahSearch = document.getElementById("surah-search");
    dom.surahToggleBtn = document.getElementById("surah-toggle-btn");
    dom.surahListbox = document.getElementById("surah-listbox");
    dom.selectedSurahMeta = document.getElementById("selected-surah-meta");

    dom.ayahStart = document.getElementById("ayah-start");
    dom.ayahEnd = document.getElementById("ayah-end");
    dom.rangeValidation = document.getElementById("range-validation");

    dom.rakaatCapHint = document.getElementById("rakaat-cap-hint");
    dom.rakaatQuickGroup = document.getElementById("rakaat-quick-group");
    dom.rakaatQuickBtns = Array.from(dom.rakaatQuickGroup.querySelectorAll("[data-rakaat]"));
    dom.rakaatCustom = document.getElementById("rakaat-custom");

    dom.paceSelector = document.getElementById("pace-selector");
    dom.paceBtns = Array.from(dom.paceSelector.querySelectorAll("[data-pace]"));

    dom.toggleWaqf = document.getElementById("toggle-waqf");
    dom.btnResetAuto = document.getElementById("btn-reset-auto");
    dom.manualEditNotice = document.getElementById("manual-edit-notice");

    dom.planBadges = document.getElementById("plan-badges");
    dom.planHeading = document.getElementById("plan-heading");
    dom.planSubheading = document.getElementById("plan-subheading");
    dom.printPlanSubtitle = document.getElementById("print-plan-subtitle");

    dom.metricAyahs = document.getElementById("metric-ayahs");
    dom.metricWords = document.getElementById("metric-words");
    dom.metricTotalTime = document.getElementById("metric-total-time");
    dom.metricAvgTime = document.getElementById("metric-avg-time");
    dom.metricBalance = document.getElementById("metric-balance");
    dom.metricBalanceTag = document.getElementById("metric-balance-tag");
    dom.metricBalanceFill = document.getElementById("metric-balance-fill");

    dom.rakaatList = document.getElementById("rakaat-list");
    dom.btnStartReading = document.getElementById("btn-start-reading");
    dom.btnCopyHeader = document.getElementById("btn-copy-header");
    dom.btnCopySummary = document.getElementById("btn-copy-summary");
    dom.btnPrintHeader = document.getElementById("btn-print-header");
    dom.btnPrintSummary = document.getElementById("btn-print-summary");

    dom.readingModal = document.getElementById("reading-modal");
    dom.readingSheet = document.getElementById("reading-sheet");
    dom.readingRakaahPill = document.getElementById("reading-rakaah-pill");
    dom.readingModalTitle = document.getElementById("reading-modal-title");
    dom.readingMeta = document.getElementById("reading-meta");
    dom.readingBody = document.getElementById("reading-body");
    dom.readingBasmalah = document.getElementById("reading-basmalah");
    dom.readingAyahs = document.getElementById("reading-ayahs");
    dom.btnFontDec = document.getElementById("btn-font-dec");
    dom.btnFontInc = document.getElementById("btn-font-inc");
    dom.fontSizeLabel = document.getElementById("font-size-label");
    dom.btnReadingTheme = document.getElementById("btn-reading-theme");
    dom.readingThemeIcon = document.getElementById("reading-theme-icon");
    dom.readingThemeLabel = document.getElementById("reading-theme-label");
    dom.btnCloseReading = document.getElementById("btn-close-reading");
    dom.btnPrevRakaah = document.getElementById("btn-prev-rakaah");
    dom.btnNextRakaah = document.getElementById("btn-next-rakaah");
    dom.readingDots = document.getElementById("reading-dots");

    dom.toast = document.getElementById("toast");
  }

  function restorePreferences() {
    try {
      const savedTheme = localStorage.getItem("mizan_reading_theme");
      if (savedTheme === "dark" || savedTheme === "light") {
        state.readingTheme = savedTheme;
      }
      const savedScale = parseInt(localStorage.getItem("mizan_font_scale"), 10);
      if (!Number.isNaN(savedScale) && savedScale >= 75 && savedScale <= 160) {
        state.readingFontScale = savedScale;
      }
    } catch (_) {}
  }

  async function init() {
    cacheDom();
    restorePreferences();
    bindEvents();

    try {
      const res = await fetch(DATA_URL);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("ملف البيانات فارغ أو غير صالح.");
      }

      // Enrich dataset once for instant search & DP splitting
      state.surahs = data.map((surah) => {
        const enrichedVerses = surah.verses.map((v) => ({
          ...v,
          _wordCount: countWords(v),
          _normPlain: normalizeArabic(v.text_plain || ""),
        }));
        const enrichedSurah = {
          ...surah,
          verses: enrichedVerses,
          _searchName: normalizeArabic(`سورة ${surah.name}`),
          _searchTranslit: (surah.transliteration || "").toLowerCase(),
        };
        state.surahMap.set(enrichedSurah.id, enrichedSurah);
        return enrichedSurah;
      });

      dom.appStatus.classList.add("is-hidden");
      dom.appMain.classList.remove("is-hidden");

      // Load default realistic preset (سورة الكهف — 4 ركعات)
      applyPreset(PRESETS[0]);
    } catch (err) {
      dom.appStatus.classList.add("is-error");
      dom.appStatus.innerHTML = `
        <span>تعذّر تحميل بيانات المصحف (<code>./data/quran.json</code>). تأكّد من تشغيل التطبيق عبر خادم محلي (HTTP Server).</span>
      `;
      console.error("Failed to load Quran dataset:", err);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
