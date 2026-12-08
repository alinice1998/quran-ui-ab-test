/* =========================================================
   مُدقّق النص القرآني (Quran Linter) — محرك الفحص والتصحيح
   يعمل محليًا بنسبة 100% داخل المتصفح فوق 114 سورة و6,236 آية
   ========================================================= */

(() => {
  "use strict";

  // ---------------------------------------------------------
  // 1. النصوص التجريبية الواقعية (3 عينات جاهزة)
  // ---------------------------------------------------------
  const SAMPLES = {
    errors: [
      "تزخر آيات القرآن الكريم بمبادئ عظيمة لبناء الإيمان وتزكية النفس، ومن أعظم ما يرسّخ اليقين في القلب قراءة آية الكرسي بتدبّر: «الله لا إله إلا هو القيوم لا تأخذه سنة ولا نوم له ما في السماوات وما في الأرض من ذا الذي يشفع عنده إلا بإذنه يعلم ما بين أيديهم وما خلفهم ولا يحيطون بشيء من علمه إلا بما شاء وسع كرسيه السماوات والأرض ولا يؤوده حفظهما وهو العلي العظيم».",
      "",
      "كما وجّهنا القرآن الكريم إلى حفظ أعراض الناس واجتناب سوء الظن، فقد جاء في سورة الحجرات: يا أيها الذين آمنوا اجتنبوا كثيرا من الضن إن بعض الظن إثم ولا تجسسوا ولا يغتب بعضكم بعضا أيحب أحدكم أن يأكل لحم أخيه ميتا فكرهتموه واتقوا الله إن الله تواب رحيم. وفي أوقات الشدة يتجدد الأمل بتذكّر الوعد الإلهي الصادق \"فإن بعد العسر يسرا إن بعد العسر يسرا\"، ويجتمع أصل التوحيد الخالص في سورة الإخلاص (قل هو الله أحد الله الصمد لم يلد ولم يولد ولم يكن له كفوا أحد) التي تعدل ثلث القرآن."
    ].join("\n"),

    clean: [
      "الطمأنينة الحقيقية لا تُشترى ولا تُستجلب بكثرة الأسباب المادية وحدها، بل تنبع من صلة القلب بالله وذكره الدائم، كما قال الله تعالى: ﴿الَّذِينَ ءَامَنُواْ وَتَطۡمَئِنُّ قُلُوبُهُم بِذِكۡرِ اللَّهِۗ أَلَا بِذِكۡرِ اللَّهِ تَطۡمَئِنُّ الۡقُلُوبُ﴾ [سورة الرعد: 28].",
      "",
      "ومن جمع بين الإيمان الصادق والعمل الصالح النافع وعده الله بحياة مطمئنة كريمة في الدنيا وأجر عظيم في الآخرة: ﴿مَنۡ عَمِلَ صَٰلِحٗا مِّن ذَكَرٍ أَوۡ أُنثَىٰ وَهُوَ مُؤۡمِنٞ فَلَنُحۡيِيَنَّهُۥ حَيَوٰةٗ طَيِّبَةٗۖ وَلَنَجۡزِيَنَّهُمۡ أَجۡرَهُم بِأَحۡسَنِ مَا كَانُواْ يَعۡمَلُونَ﴾ [سورة النحل: 97]."
    ].join("\n"),

    plain: [
      "يُعدّ التحرير الدقيق للنصوص العربية من أهم المهارات التي يعتمد عليها الكتّاب والمحرّرون في المنصّات الرقمية الحديثة. فعند إعداد مقالة معرفية أو منشور تعليمي، يحرص الكاتب على مراجعة علامات الترقيم، وتنظيم الفقرات بأسلوب متسلسل واضح، والتحقق من صحة التواريخ والأسماء والمراجع المذكورة قبل النشر.",
      "",
      "وتسهم أدوات المراجعة اللغوية المحلية في تسريع العمل التحريري وحماية خصوصية النصوص، لأنها تعمل مباشرةً داخل المتصفح دون الحاجة إلى إرسال المسوّدات إلى خوادم خارجية."
    ].join("\n")
  };

  // كلمات شائعة جدًا تُستبعد عند تقييم الوزن الدلالي لمنع المطابقات الوهمية
  const STOP_WORDS = new Set([
    "في", "من", "الي", "علي", "عن", "مع", "ان", "إن", "لا", "ما", "هو", "هي",
    "هم", "هذا", "هذه", "ذلك", "تلك", "التي", "الذي", "الذين", "كان", "كانت",
    "او", "ثم", "بل", "قد", "لم", "لن", "كل", "بعض", "بين", "عند", "بعد",
    "قبل", "حيث", "كيف", "لما", "اذا", "فان", "وان", "ولا", "وما", "وهو",
    "بما", "له", "لهم", "لها", "فيه", "فيها", "منه", "منهم", "منها", "عليهم",
    "الله", "قال", "قالوا", "قل", "يا"
  ]);

  // تعبيرات التطبيع والتشكيل
  const DIACRITICS_AND_MARKS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
  const HARAKAT_RE = /[\u064B-\u0652\u0670]/g;
  const WAQF_AND_SMALL_RE = /[\u06D6-\u06ED\u0640\u06DF-\u06E8\u06EA-\u06ED]/g;
  const ARABIC_CHAR_RE = /[\u0621-\u064A]/;
  const NON_ARABIC_WORD_RE = /[^\u0621-\u063A\u0641-\u064A]/g;

  // ---------------------------------------------------------
  // 2. حالة التطبيق والفهرس
  // ---------------------------------------------------------
  const state = {
    isReady: false,
    verses: [], // مصفوفة مسطّحة لكل 6,236 آية
    surahMap: new Map(), // surahId -> metadata
    bigramIndex: new Map(), // "w1 w2" -> number[] (globalIndex)
    wordIndex: new Map(), // "w1" -> number[] (globalIndex)
    findings: [],
    activeFilter: "all",
    debounceTimer: null,
    toastTimer: null
  };

  // عناصر الواجهة
  const dom = {
    indexStatus: document.getElementById("indexStatus"),
    indexStatusDot: document.getElementById("indexStatusDot"),
    indexStatusText: document.getElementById("indexStatusText"),

    editor: document.getElementById("editorTextarea"),
    textCounter: document.getElementById("textCounter"),
    liveCheckToggle: document.getElementById("liveCheckToggle"),
    sampleChips: Array.from(document.querySelectorAll(".sample-chip")),

    lintBtn: document.getElementById("lintBtn"),
    copyBtn: document.getElementById("copyBtn"),
    copyBtnText: document.getElementById("copyBtnText"),
    clearBtn: document.getElementById("clearBtn"),
    fixAllBtn: document.getElementById("fixAllBtn"),

    outputFormatRadios: Array.from(document.querySelectorAll('input[name="outputFormat"]')),
    includeAttribution: document.getElementById("includeAttribution"),

    lintTiming: document.getElementById("lintTiming"),
    statCards: Array.from(document.querySelectorAll(".stat-card")),
    statTotal: document.getElementById("statTotal"),
    statValid: document.getElementById("statValid"),
    statError: document.getElementById("statError"),
    statTashkeel: document.getElementById("statTashkeel"),

    loadingState: document.getElementById("loadingState"),
    loadErrorState: document.getElementById("loadErrorState"),
    loadErrorMessage: document.getElementById("loadErrorMessage"),
    retryLoadBtn: document.getElementById("retryLoadBtn"),
    emptyEditorState: document.getElementById("emptyEditorState"),
    noVersesState: document.getElementById("noVersesState"),
    allValidBanner: document.getElementById("allValidBanner"),
    findingsList: document.getElementById("findingsList"),
    emptyFilterState: document.getElementById("emptyFilterState"),
    toast: document.getElementById("toast")
  };

  // ---------------------------------------------------------
  // 3. دوال التطبيع العربي وتنظيف النص القرآني
  // ---------------------------------------------------------

  function normalizeArabicWord(word) {
    if (!word) return "";
    return word
      .replace(/[\u2009\u00A0]/g, " ")
      .replace(DIACRITICS_AND_MARKS_RE, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(NON_ARABIC_WORD_RE, "")
      .trim();
  }

  function cleanPlainVerseText(rawPlain) {
    if (!rawPlain) return "";
    return rawPlain
      .replace(/[\u2009\u00A0]/g, " ")
      // إصلاح مواضع الهمزة المركبة الشائعة في text_plain للعرض الإملائي الواضح
      .replace(/ي\u0654و/g, "يؤو")
      .replace(/ي\u0654ا/g, "يئا")
      .replace(/ي\u0654/g, "يؤ")
      .replace(/ب\u0654ا/g, "بآ")
      .replace(/س\u0654ل/g, "سأل")
      .replace(/[\u065E\u0656\u0653\u0654\u0655\u065C\u06D6-\u06ED]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  // توليد الصيغ الإملائية المقبولة للكلمة القرآنية الواحدة (عثماني + إملائي قياسي)
  function buildWordVariants(uthmaniWord, plainWord) {
    const variants = new Set();

    const plainNorm = normalizeArabicWord(plainWord);
    if (plainNorm) variants.add(plainNorm);

    const uthNorm = normalizeArabicWord(uthmaniWord);
    if (uthNorm) variants.add(uthNorm);

    // تحويل الألف الخنجرية إلى ألف إملائية (السَّمَٰوَٰتِ -> السماوات، الۡإِنسَٰنَ -> الانسان)
    const daggerToAlef = uthmaniWord
      .replace(/\u0640\u0670/g, "ا")
      .replace(/و\u0670/g, "ا") // حَيَوٰة -> حياة، صَلَوٰة -> صلاة
      .replace(/\u0670/g, "ا")
      .replace(/ءا/g, "ا")
      .replace(/ءَ?ا/g, "ا");
    const imlaiNorm = normalizeArabicWord(daggerToAlef);
    if (imlaiNorm) variants.add(imlaiNorm);

    // صيغة إضافية لمعالجة الهمزة المتطرفة أو المتوسطة المرسومة برسم عثماني
    const cleanedPlainNorm = normalizeArabicWord(cleanPlainVerseText(plainWord));
    if (cleanedPlainNorm) variants.add(cleanedPlainNorm);

    // تحويل ءا -> ا في النسخة العثمانية العادية (ءامنوا -> امنوا)
    const noLeadingHamzaAlef = normalizeArabicWord(uthmaniWord.replace(/ء\u064E?ا/g, "ا").replace(/ءا/g, "ا"));
    if (noLeadingHamzaAlef) variants.add(noLeadingHamzaAlef);

    // صيغ خاصة شائعة في النداء والأسماء الموصولة والممدودة
    if (plainNorm === "يايها" || imlaiNorm === "ياايها") {
      variants.add("يايها");
      variants.add("ياايها");
    }
    if (plainNorm === "السموت" || imlaiNorm === "السماوات") {
      variants.add("السموت");
      variants.add("السموات");
      variants.add("السماوات");
    }
    if (plainNorm === "هؤلا" || plainNorm === "هؤلاء" || imlaiNorm === "هاؤلاء") {
      variants.add("هؤلاء");
      variants.add("هاؤلاء");
      variants.add("هولا");
    }
    if (plainNorm === "اولئك" || imlaiNorm === "اولئك" || plainNorm === "أولئك") {
      variants.add("اولئك");
      variants.add("اوليك");
    }
    if (plainNorm === "الرحمن" || imlaiNorm === "الرحمان") {
      variants.add("الرحمن");
      variants.add("الرحمان");
    }
    if (plainNorm === "اله" || imlaiNorm === "الاه") {
      variants.add("اله");
      variants.add("الاه");
    }
    if (plainNorm === "لكنه" || plainNorm === "لكن") {
      variants.add(plainNorm);
    }

    return Array.from(variants);
  }

  // استخراج الرموز (الكلمات) من نص المستخدم مع مواقعها الحرفية الدقيقة
  function tokenizeUserText(text, baseOffset = 0) {
    const rawTokens = [];
    const regex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+/g;
    let m;
    while ((m = regex.exec(text)) !== null) {
      const raw = m[0];
      if (!ARABIC_CHAR_RE.test(raw)) continue;
      const norm = normalizeArabicWord(raw);
      if (!norm) continue;
      rawTokens.push({
        raw,
        norm,
        start: baseOffset + m.index,
        end: baseOffset + m.index + raw.length
      });
    }

    // دمج صيغ النداء المنفصلة إملائيًا والموصولة عثمانيًا (يا أيها -> يايها، يا أبت -> يابت، ها أنتم -> هانتم)
    const merged = [];
    for (let i = 0; i < rawTokens.length; i++) {
      const cur = rawTokens[i];
      const next = rawTokens[i + 1];
      if (
        next &&
        next.start - cur.end <= 3 &&
        ((cur.norm === "يا" && (next.norm === "ايها" || next.norm === "ابت")) ||
          (cur.norm === "ها" && next.norm === "انتم"))
      ) {
        merged.push({
          raw: text.slice(cur.start - baseOffset, next.end - baseOffset),
          norm: cur.norm + next.norm,
          start: cur.start,
          end: next.end
        });
        i++;
      } else {
        merged.push(cur);
      }
    }

    return merged;
  }

  // مسافة ليفنشتاين على مستوى الحروف لحساب التشابه بين كلمتين
  function charSimilarity(a, b) {
    if (a === b) return 1;
    if (!a || !b) return 0;
    const lenA = a.length;
    const lenB = b.length;
    const maxLen = Math.max(lenA, lenB);
    if (Math.abs(lenA - lenB) > 4 && maxLen <= 6) return 0;

    let prev = new Uint16Array(lenB + 1);
    let curr = new Uint16Array(lenB + 1);
    for (let j = 0; j <= lenB; j++) prev[j] = j;

    for (let i = 1; i <= lenA; i++) {
      curr[0] = i;
      const ca = a.charCodeAt(i - 1);
      for (let j = 1; j <= lenB; j++) {
        const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
        let v = prev[j] + 1;
        const ins = curr[j - 1] + 1;
        const sub = prev[j - 1] + cost;
        if (ins < v) v = ins;
        if (sub < v) v = sub;
        curr[j] = v;
      }
      const tmp = prev;
      prev = curr;
      curr = tmp;
    }

    return 1 - prev[lenB] / maxLen;
  }

  // ---------------------------------------------------------
  // 4. تحميل quran.json وبناء الفهرس المعكوس في الذاكرة
  // ---------------------------------------------------------

  function addToIndex(map, key, val) {
    if (!key) return;
    let arr = map.get(key);
    if (!arr) {
      arr = [val];
      map.set(key, arr);
    } else if (arr[arr.length - 1] !== val) {
      arr.push(val);
    }
  }

  async function loadAndIndexQuran() {
    setIndexStatus("loading", "جارٍ تحميل فهرس المصحف (6,236 آية)...");
    dom.loadingState.classList.remove("hidden");
    dom.loadErrorState.classList.add("hidden");
    dom.emptyEditorState.classList.add("hidden");

    const t0 = performance.now();
    try {
      const response = await fetch("./data/quran.json", { cache: "force-cache" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const surahs = await response.json();
      if (!Array.isArray(surahs) || surahs.length === 0) {
        throw new Error("بنية ملف quran.json غير صالحة");
      }

      state.verses = [];
      state.surahMap.clear();
      state.bigramIndex.clear();
      state.wordIndex.clear();

      let globalIndex = 0;

      for (const surah of surahs) {
        state.surahMap.set(surah.id, {
          id: surah.id,
          name: surah.name,
          transliteration: surah.transliteration,
          type: surah.type,
          totalVerses: surah.total_verses
        });

        for (const verse of surah.verses) {
          const textUthmani = verse.text.trim();
          const textPlainClean = cleanPlainVerseText(verse.text_plain);

          const rawUthWords = textUthmani.split(/\s+/).filter(Boolean);
          const rawPlainWords = textPlainClean.split(/\s+/).filter(Boolean);

          // بناء مصفوفة الكلمات الموحّدة لكل آية
          const words = [];
          const wordCount = Math.max(rawUthWords.length, rawPlainWords.length);
          for (let i = 0; i < wordCount; i++) {
            const uWord = rawUthWords[i] || rawPlainWords[i] || "";
            const pWord = rawPlainWords[i] || cleanPlainVerseText(uWord);
            const variants = buildWordVariants(uWord, pWord);
            const primaryNorm = variants[0] || normalizeArabicWord(pWord);
            if (!primaryNorm) continue;

            words.push({
              uthmani: uWord,
              plain: pWord,
              norm: primaryNorm,
              variants,
              variantSet: new Set(variants)
            });
          }

          const entry = {
            globalIndex,
            surahId: surah.id,
            surahName: surah.name,
            ayahId: verse.id,
            text: textUthmani,
            textPlain: textPlainClean,
            words
          };

          state.verses.push(entry);

          // فهرسة الكلمات المفردة والثنائيات (Bigrams) بكل الصيغ الإملائية
          for (let i = 0; i < words.length; i++) {
            const curVariants = words[i].variants;
            for (const v1 of curVariants) {
              addToIndex(state.wordIndex, v1, globalIndex);
            }
            if (i + 1 < words.length) {
              const nextVariants = words[i + 1].variants;
              for (const v1 of curVariants) {
                for (const v2 of nextVariants) {
                  addToIndex(state.bigramIndex, `${v1} ${v2}`, globalIndex);
                }
              }
            }
          }

          globalIndex++;
        }
      }

      // فهرسة الثنائيات العابرة للآيات المتتالية داخل نفس السورة
      for (let g = 0; g < state.verses.length - 1; g++) {
        const curV = state.verses[g];
        const nextV = state.verses[g + 1];
        if (curV.surahId !== nextV.surahId) continue;
        if (curV.words.length === 0 || nextV.words.length === 0) continue;

        const lastW = curV.words[curV.words.length - 1];
        const firstW = nextV.words[0];
        for (const v1 of lastW.variants) {
          for (const v2 of firstW.variants) {
            addToIndex(state.bigramIndex, `${v1} ${v2}`, g);
          }
        }
      }

      const elapsed = Math.round(performance.now() - t0);
      state.isReady = true;
      setIndexStatus("ready", `الفهرس جاهز: ${surahs.length} سورة • ${state.verses.length.toLocaleString("en-US")} آية (${elapsed} مللي ثانية)`);
      dom.loadingState.classList.add("hidden");
      updateButtonsState();

      if (dom.editor.value.trim()) {
        runLinter();
      } else {
        showEmptyEditorState();
      }
    } catch (err) {
      state.isReady = false;
      setIndexStatus("error", "تعذّر تحميل بيانات المصحف");
      dom.loadingState.classList.add("hidden");
      dom.loadErrorState.classList.remove("hidden");
      dom.loadErrorMessage.textContent = `حدث خطأ أثناء قراءة ./data/quran.json (${err.message}). تأكد من فتح الصفحة عبر خادم HTTP محلي.`;
    }
  }

  function setIndexStatus(mode, text) {
    dom.indexStatusDot.className = `status-dot ${mode}`;
    dom.indexStatusText.textContent = text;
  }

  // ---------------------------------------------------------
  // 5. محرك المطابقة الحتمي ومقارنة الكلمات (Word-Level DP Diff)
  // ---------------------------------------------------------

  function isWordExactMatch(userNorm, qWord) {
    return qWord.variantSet.has(userNorm);
  }

  // محاذاة دقيقة بين مصفوفة كلمات المستخدم ومصفوفة كلمات القرآن
  function alignWords(uTokens, qWords, semiGlobal = false) {
    const m = uTokens.length;
    const n = qWords.length;

    const dp = Array.from({ length: m + 1 }, () => new Float32Array(n + 1));
    const bt = Array.from({ length: m + 1 }, () => new Uint8Array(n + 1));
    // رموز التتبع: 1 = تطابق/استبدال، 2 = زيادة من المستخدم (حذف في المقارنة)، 3 = سقط من القرآن

    for (let i = 1; i <= m; i++) {
      dp[i][0] = i * 1.1;
      bt[i][0] = 2;
    }
    for (let j = 1; j <= n; j++) {
      dp[0][j] = semiGlobal ? 0 : j * 1.1;
      bt[0][j] = 3;
    }

    for (let i = 1; i <= m; i++) {
      const uNorm = uTokens[i - 1].norm;
      for (let j = 1; j <= n; j++) {
        const qWord = qWords[j - 1];
        let subCost;
        if (isWordExactMatch(uNorm, qWord)) {
          subCost = 0;
        } else {
          const sim = charSimilarity(uNorm, qWord.norm);
          // الاستبدال أرخص من الحذف+الإضافة حتى تُحاذي الكلمة المخطوءة نظيرتها القرآنية مباشرةً
          subCost = 1.0 - 0.35 * sim;
        }

        const diag = dp[i - 1][j - 1] + subCost;
        const up = dp[i - 1][j] + 1.1; // كلمة زائدة عند المستخدم
        const left = dp[i][j - 1] + 1.1; // كلمة ساقطة من القرآن

        if (diag <= up && diag <= left) {
          dp[i][j] = diag;
          bt[i][j] = 1;
        } else if (left <= up) {
          dp[i][j] = left;
          bt[i][j] = 3;
        } else {
          dp[i][j] = up;
          bt[i][j] = 2;
        }
      }
    }

    let i = m;
    let j = n;
    if (semiGlobal) {
      let bestCost = Infinity;
      let bestJ = n;
      for (let col = 1; col <= n; col++) {
        if (dp[m][col] < bestCost) {
          bestCost = dp[m][col];
          bestJ = col;
        }
      }
      j = bestJ;
    }

    const ops = [];
    let qEndIdx = j - 1;
    let qStartIdx = j;

    while (i > 0 || (!semiGlobal && j > 0)) {
      if (semiGlobal && i === 0) break;
      const move = bt[i][j];
      if (i > 0 && j > 0 && move === 1) {
        const uTok = uTokens[i - 1];
        const qWord = qWords[j - 1];
        const matched = isWordExactMatch(uTok.norm, qWord);
        ops.push({
          type: matched ? "equal" : "wrong",
          userToken: uTok,
          quranWord: qWord,
          qIndex: j - 1
        });
        qStartIdx = j - 1;
        i--;
        j--;
      } else if (j > 0 && (i === 0 || move === 3)) {
        ops.push({
          type: "missing",
          userToken: null,
          quranWord: qWords[j - 1],
          qIndex: j - 1
        });
        qStartIdx = j - 1;
        i = i;
        j--;
      } else {
        ops.push({
          type: "extra",
          userToken: uTokens[i - 1],
          quranWord: null,
          qIndex: j
        });
        i--;
      }
    }

    ops.reverse();

    // حساب الإحصائيات ودرجة التطابق
    let equalCount = 0;
    let wrongCount = 0;
    let missingCount = 0;
    let extraCount = 0;
    let contentMatchCount = 0;

    for (const op of ops) {
      if (op.type === "equal") {
        equalCount++;
        if (!STOP_WORDS.has(op.quranWord.norm) && op.quranWord.norm.length >= 3) {
          contentMatchCount++;
        }
      } else if (op.type === "wrong") {
        wrongCount++;
      } else if (op.type === "missing") {
        missingCount++;
      } else if (op.type === "extra") {
        extraCount++;
      }
    }

    const totalAligned = ops.length || 1;
    const score = (equalCount + wrongCount * 0.25) / totalAligned;
    const exactRatio = equalCount / Math.max(uTokens.length, qEndIdx - qStartIdx + 1, 1);

    return {
      ops,
      equalCount,
      wrongCount,
      missingCount,
      extraCount,
      contentMatchCount,
      score,
      exactRatio,
      qStartIdx: Math.max(0, qStartIdx),
      qEndIdx: Math.max(0, qEndIdx)
    };
  }

  // استرجاع المرشحين الأفضل من الفهرس المعكوس لنطاق كلمات محدد
  function getCandidateSeeds(uTokens, maxSeeds = 20) {
    const scores = new Map();

    // 1. مطابقة الثنائيات المتجاورة (وزن 3)
    for (let i = 0; i < uTokens.length - 1; i++) {
      const key = `${uTokens[i].norm} ${uTokens[i + 1].norm}`;
      const hits = state.bigramIndex.get(key);
      if (hits) {
        for (const g of hits) {
          scores.set(g, (scores.get(g) || 0) + 3);
        }
      }
    }

    // 2. مطابقة الكلمات المتخطاة بكلمة واحدة (لرصد السقط أو الخطأ في الآيات القصيرة)
    if (uTokens.length >= 3) {
      for (let i = 0; i < uTokens.length - 2; i++) {
        const w1 = uTokens[i].norm;
        const w3 = uTokens[i + 2].norm;
        if (STOP_WORDS.has(w1) && STOP_WORDS.has(w3)) continue;
        const h1 = state.wordIndex.get(w1);
        const h3 = state.wordIndex.get(w3);
        if (!h1 || !h3 || h1.length > 350 || h3.length > 350) continue;
        const set3 = new Set(h3);
        for (const g of h1) {
          if (set3.has(g)) {
            scores.set(g, (scores.get(g) || 0) + 1.5);
          }
        }
      }
    }

    // 3. احتياطي للآيات القصيرة جدًا (2–4 كلمات) عبر فهرس الكلمات النادرة
    if (scores.size < 6 || uTokens.length <= 5) {
      for (const tok of uTokens) {
        if (STOP_WORDS.has(tok.norm)) continue;
        const hits = state.wordIndex.get(tok.norm);
        if (!hits || hits.length > 260) continue;
        const weight = hits.length < 25 ? 2 : 1;
        for (const g of hits) {
          scores.set(g, (scores.get(g) || 0) + weight);
        }
      }
    }

    // إضافة الآية السابقة كمرشح محتمل عندما تبدأ المطابقة من منتصف نطاق متعدد الآيات
    const expanded = new Map(scores);
    for (const [g, sc] of scores.entries()) {
      if (g > 0 && state.verses[g - 1].surahId === state.verses[g].surahId) {
        if (!expanded.has(g - 1) && sc >= 3) {
          expanded.set(g - 1, sc * 0.6);
        }
      }
    }

    return Array.from(expanded.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, maxSeeds)
      .map(([g]) => g);
  }

  // فحص هل نص المستخدم مضبوط التشكيل ومطابق للرسم الموثّق
  function classifyMatchStatus(userSliceRaw, matchedUthmaniText, alignment) {
    const hasWordErrors =
      alignment.wrongCount > 0 || alignment.missingCount > 0 || alignment.extraCount > 0;

    if (hasWordErrors) {
      return "error";
    }

    // مقارنة مباشرة بعد إزالة علامات الوقف والتطويل والأقواس
    const stripForStrict = (s) =>
      s
        .replace(/[﴿﴾«»"“”()\[\].,،؛:!؟]/g, "")
        .replace(WAQF_AND_SMALL_RE, "")
        .replace(/\s+/g, " ")
        .trim();

    const uStrict = stripForStrict(userSliceRaw);
    const qStrict = stripForStrict(matchedUthmaniText);

    if (uStrict === qStrict) {
      return "valid";
    }

    // فحص نسبة التشكيل إذا كان الكاتب استخدم رسمًا إملائيًا مشكولًا بالكامل
    const uHarakat = (uStrict.match(HARAKAT_RE) || []).length;
    const qHarakat = (qStrict.match(HARAKAT_RE) || []).length;

    if (qHarakat > 0 && uHarakat / qHarakat >= 0.72) {
      // التحقق من تطابق الحروف الأساسية وتوفر تشكيل حقيقي
      const uNoMark = uStrict.replace(DIACRITICS_AND_MARKS_RE, "").replace(/\s+/g, " ");
      const qNoMark = qStrict.replace(DIACRITICS_AND_MARKS_RE, "").replace(/\s+/g, " ");
      if (uNoMark === qNoMark) {
        return "valid";
      }
    }

    return "tashkeel";
  }

  // مطابقة نطاق من كلمات المستخدم ضد أفضل آية أو مجموعة آيات متتالية
  function matchTokensToQuran(uTokens, rawSliceText, options = {}) {
    const { isQuoted = false } = options;
    if (uTokens.length < (isQuoted ? 2 : 4)) return null;

    const seeds = getCandidateSeeds(uTokens, 22);
    if (seeds.length === 0) return null;

    let best = null;

    for (const startG of seeds) {
      const firstVerse = state.verses[startG];
      let combinedWords = [];

      // تجربة 1 إلى 7 آيات متتالية من نفس السورة
      const maxSpan = Math.min(7, state.verses.length - startG);
      for (let len = 1; len <= maxSpan; len++) {
        const curVerse = state.verses[startG + len - 1];
        if (curVerse.surahId !== firstVerse.surahId) break;

        combinedWords = combinedWords.concat(curVerse.words);

        // إيقاف التوسّع إذا تجاوز طول الآيات المجمعة ضعف طول النص المدخل بشكل واضح
        if (len > 1 && combinedWords.length > uTokens.length * 1.45 + 5) break;

        const isPartialSingleAyah =
          len === 1 && combinedWords.length > uTokens.length * 1.45 && uTokens.length >= 4;

        const alignment = alignWords(uTokens, combinedWords, isPartialSingleAyah);

        // التحقق من الحدود الدنيا للقبول
        const minEqual = isQuoted
          ? uTokens.length <= 3
            ? Math.max(2, uTokens.length - 1)
            : Math.ceil(uTokens.length * 0.58)
          : Math.max(3, Math.ceil(uTokens.length * 0.68));

        if (alignment.equalCount < minEqual) continue;
        if (alignment.contentMatchCount < (uTokens.length <= 3 ? 1 : 2)) continue;

        // تفضيل التطابق الكامل للآية أو الآيات على التطابق الجزئي عندما تكون الدرجات متقاربة
        const errorPenalty =
          (alignment.wrongCount + alignment.missingCount + alignment.extraCount) * 0.04;
        const partialPenalty = isPartialSingleAyah ? 0.04 : 0;
        const compositeScore = alignment.score - errorPenalty - partialPenalty + alignment.equalCount * 0.004;

        const minScore = isQuoted ? 0.62 : 0.72;
        if (alignment.score < minScore) continue;

        if (!best || compositeScore > best.compositeScore) {
          const matchedVerses = state.verses.slice(startG, startG + len);
          const matchedSliceWords = isPartialSingleAyah
            ? combinedWords.slice(alignment.qStartIdx, alignment.qEndIdx + 1)
            : combinedWords;

          best = {
            compositeScore,
            alignment,
            verses: matchedVerses,
            isPartial: isPartialSingleAyah,
            matchedUthmani: isPartialSingleAyah
              ? matchedSliceWords.map((w) => w.uthmani).join(" ")
              : matchedVerses.map((v) => v.text).join(" "),
            matchedPlain: isPartialSingleAyah
              ? matchedSliceWords.map((w) => w.plain).join(" ")
              : matchedVerses.map((v) => v.textPlain).join(" "),
            fullUthmani: matchedVerses.map((v) => v.text).join(" "),
            fullPlain: matchedVerses.map((v) => v.textPlain).join(" ")
          };
        }
      }
    }

    if (!best) return null;

    // رفض عبارة البسملة الناقصة جدًا أو العبارات العادية القصيرة غير القرآنية
    if (uTokens.length === 2 && best.alignment.equalCount < 2) return null;
    if (uTokens.length === 2 && best.verses[0].words.length > 3) return null;

    const status = classifyMatchStatus(rawSliceText, best.matchedUthmani, best.alignment);

    return {
      ...best,
      status
    };
  }

  // ---------------------------------------------------------
  // 6. اكتشاف النطاقات المقتبسة وغير المقتبسة في كامل النص
  // ---------------------------------------------------------

  function extractQuotedSpans(text) {
    const spans = [];
    const patterns = [
      { re: /﴿([^﴿﴾]{4,2500})﴾/g, kind: "ornate", open: "﴿", close: "﴾" },
      { re: /«([^«»]{4,2500})»/g, kind: "guillemet", open: "«", close: "»" },
      { re: /"([^"\n]{4,2500})"/g, kind: "double", open: '"', close: '"' },
      { re: /“([^”\n]{4,2500})”/g, kind: "curly", open: "“", close: "”" },
      { re: /\(([^()\n]{6,2500})\)/g, kind: "paren", open: "(", close: ")" }
    ];

    for (const pat of patterns) {
      let m;
      while ((m = pat.re.exec(text)) !== null) {
        const innerText = m[1];
        // تجاهل الإحالات والعزو مثل (سورة البقرة: 255) أو (صلى الله عليه وسلم)
        if (/^\s*(سورة\s+)?[\u0621-\u064A\s]{2,25}\s*[:،-]\s*\d+/.test(innerText)) {
          continue;
        }
        const innerStart = m.index + pat.open.length;
        const innerEnd = innerStart + innerText.length;
        spans.push({
          outerStart: m.index,
          outerEnd: m.index + m[0].length,
          innerStart,
          innerEnd,
          innerText,
          kind: pat.kind
        });
      }
    }

    // إزالة التداخل بين الأقواس المتداخلة بتفضيل الأقواس القرآنية أولًا
    const priority = { ornate: 5, guillemet: 4, double: 3, curly: 3, paren: 2 };
    spans.sort((a, b) => a.outerStart - b.outerStart || priority[b.kind] - priority[a.kind]);

    const filtered = [];
    for (const sp of spans) {
      const overlaps = filtered.some(
        (ex) => sp.outerStart < ex.outerEnd && sp.outerEnd > ex.outerStart
      );
      if (!overlaps) filtered.push(sp);
    }

    return filtered;
  }

  // تقليص حواف النطاق غير المقتبس بحيث يبدأ وينتهي عند الكلمات القرآنية الفعلية فقط
  function trimUnquotedWindow(windowTokens, targetVerseWords) {
    if (windowTokens.length < 4) return null;

    // البحث عن أول وآخر كلمة في النافذة تشترك مع كلمات الآية المستهدفة (تطابق أو شبه إملائي)
    const targetNorms = targetVerseWords.map((w) => w.norm);
    const matchesTarget = (tok) => {
      for (const qw of targetVerseWords) {
        if (qw.variantSet.has(tok.norm)) return true;
      }
      for (const tn of targetNorms) {
        if (tn.length >= 3 && charSimilarity(tok.norm, tn) >= 0.72) return true;
      }
      return false;
    };

    let start = 0;
    while (start < windowTokens.length && !matchesTarget(windowTokens[start])) {
      start++;
    }
    let end = windowTokens.length - 1;
    while (end >= start && !matchesTarget(windowTokens[end])) {
      end--;
    }

    if (end - start + 1 < 4) return null;
    return windowTokens.slice(start, end + 1);
  }

  // اكتشاف الآيات غير المحاطة بعلامات تنصيص (≥ 4 كلمات)
  function detectUnquotedMatches(text, coveredRanges) {
    const results = [];
    const isCovered = (start, end) =>
      coveredRanges.some((r) => start < r.end && end > r.start);

    // تقسيم النص إلى مقاطع غير مغطاة تفصلها فواصل الأسطر أو النطاقات المقتبسة
    const allTokens = tokenizeUserText(text, 0).filter((t) => !isCovered(t.start, t.end));
    if (allTokens.length < 4) return results;

    // تقسيم إلى كتل متصلة لا يفصل بين كلماتها سطر جديد مزدوج أو نطاق مغطى
    const blocks = [];
    let currentBlock = [allTokens[0]];
    for (let i = 1; i < allTokens.length; i++) {
      const prev = allTokens[i - 1];
      const cur = allTokens[i];
      const between = text.slice(prev.end, cur.start);
      const hasBreak = /\n\s*\n/.test(between) || isCovered(prev.end, cur.start);
      if (hasBreak) {
        if (currentBlock.length >= 4) blocks.push(currentBlock);
        currentBlock = [cur];
      } else {
        currentBlock.push(cur);
      }
    }
    if (currentBlock.length >= 4) blocks.push(currentBlock);

    for (const block of blocks) {
      let idx = 0;
      while (idx <= block.length - 4) {
        // فحص نافذة متدحرجة واسعة من الثنائيات لرصد بذور الآيات (بما يتجاوز الفواتح المتكررة مثل «يا أيها الذين آمنوا»)
        const lookahead = Math.min(block.length - idx, 20);
        const voteMap = new Map();

        for (let k = 0; k < lookahead - 1; k++) {
          const key = `${block[idx + k].norm} ${block[idx + k + 1].norm}`;
          const hits = state.bigramIndex.get(key);
          if (!hits) continue;
          // وزن أعلى للثنائيات المميزة النادرة مقارنة بالفواتح شديدة التكرار
          const weight = hits.length <= 5 ? 3 : hits.length <= 20 ? 2 : 1;
          for (const g of hits) {
            voteMap.set(g, (voteMap.get(g) || 0) + weight);
          }
        }

        // نحتاج وزنًا كافيًا في النافذة المتدحرجة للدلالة على آية غير مقتبسة
        let topG = -1;
        let topVotes = 0;
        for (const [g, v] of voteMap.entries()) {
          if (v > topVotes) {
            topVotes = v;
            topG = g;
          }
        }

        if (topVotes < 4 || topG < 0) {
          idx++;
          continue;
        }

        // تحديد أول كلمة فعلية في النافذة تشارك في ثنائية مطابقة للآية topG
        // حتى لا يبتلع هامش النثر السابق لها نهاية الآية
        let anchorIdx = idx;
        for (let k = 0; k < lookahead - 1; k++) {
          const key = `${block[idx + k].norm} ${block[idx + k + 1].norm}`;
          const hits = state.bigramIndex.get(key);
          if (hits && hits.includes(topG)) {
            anchorIdx = Math.max(idx, idx + k - 2);
            break;
          }
        }

        // تقدير امتداد الآية أو الآيات المتتالية انطلاقًا من anchorIdx
        const startVerse = state.verses[topG];
        let targetWords = [...startVerse.words];
        let estEnd = Math.min(block.length, anchorIdx + Math.max(startVerse.words.length + 6, 12));

        // فحص إذا كان النص يستمر إلى الآيات التالية في نفس السورة
        let nextG = topG + 1;
        while (
          nextG < state.verses.length &&
          state.verses[nextG].surahId === startVerse.surahId &&
          estEnd < block.length &&
          nextG - topG < 6
        ) {
          const nv = state.verses[nextG];
          const checkSlice = block.slice(Math.max(anchorIdx, estEnd - 6), Math.min(block.length, estEnd + nv.words.length + 3));
          let hitCount = 0;
          for (const tok of checkSlice) {
            if (nv.words.some((qw) => qw.variantSet.has(tok.norm))) hitCount++;
          }
          if (hitCount >= Math.min(3, nv.words.length)) {
            targetWords = targetWords.concat(nv.words);
            estEnd = Math.min(block.length, estEnd + nv.words.length + 2);
            nextG++;
          } else {
            break;
          }
        }

        // قص عند نهاية الجملة بعد انتهاء طول الآية المتوقع
        const candidateWindow = block.slice(anchorIdx, estEnd);
        const trimmed = trimUnquotedWindow(candidateWindow, targetWords);

        if (trimmed && trimmed.length >= 4) {
          const spanStart = trimmed[0].start;
          const spanEnd = trimmed[trimmed.length - 1].end;
          const rawSlice = text.slice(spanStart, spanEnd);
          const match = matchTokensToQuran(trimmed, rawSlice, { isQuoted: false });

          if (match) {
            // تقليص أي كلمات زائدة في أول أو آخر نتيجة المحاذاة غير المقتبسة
            let firstMatchedTok = null;
            let lastMatchedTok = null;
            for (const op of match.alignment.ops) {
              if (op.userToken && op.type !== "extra") {
                if (!firstMatchedTok) firstMatchedTok = op.userToken;
                lastMatchedTok = op.userToken;
              }
            }

            const finalStart = firstMatchedTok ? firstMatchedTok.start : spanStart;
            const finalEnd = lastMatchedTok ? lastMatchedTok.end : spanEnd;
            const finalTokens = trimmed.filter((t) => t.start >= finalStart && t.end <= finalEnd);
            const finalRaw = text.slice(finalStart, finalEnd);

            const finalMatch =
              finalTokens.length !== trimmed.length && finalTokens.length >= 4
                ? matchTokensToQuran(finalTokens, finalRaw, { isQuoted: false }) || match
                : match;

            results.push({
              id: `u_${finalStart}_${finalEnd}`,
              isQuoted: false,
              quoteKind: null,
              outerStart: finalStart,
              outerEnd: finalEnd,
              innerStart: finalStart,
              innerEnd: finalEnd,
              userText: finalRaw,
              ...finalMatch
            });

            // القفز لما بعد النطاق المكتشف
            const nextIdx = block.findIndex((t) => t.start >= finalEnd);
            idx = nextIdx === -1 ? block.length : nextIdx;
            continue;
          }
        }

        idx++;
      }
    }

    return results;
  }

  // الفحص الشامل للنص
  function analyzeText(text) {
    if (!state.isReady || !text.trim()) return [];

    const findings = [];
    const coveredRanges = [];

    // المرحلة 1: النطاقات المحاطة بأقواس أو علامات تنصيص
    const quotedSpans = extractQuotedSpans(text);
    for (const sp of quotedSpans) {
      const tokens = tokenizeUserText(sp.innerText, sp.innerStart);
      if (tokens.length < 2) continue;

      const match = matchTokensToQuran(tokens, sp.innerText, { isQuoted: true });
      if (match) {
        findings.push({
          id: `q_${sp.outerStart}_${sp.outerEnd}`,
          isQuoted: true,
          quoteKind: sp.kind,
          outerStart: sp.outerStart,
          outerEnd: sp.outerEnd,
          innerStart: sp.innerStart,
          innerEnd: sp.innerEnd,
          userText: sp.innerText,
          ...match
        });
        coveredRanges.push({ start: sp.outerStart, end: sp.outerEnd });
      }
    }

    // المرحلة 2: العبارات القرآنية غير المقتبسة (≥ 4 كلمات)
    const unquoted = detectUnquotedMatches(text, coveredRanges);
    for (const item of unquoted) {
      findings.push(item);
    }

    // ترتيب النتائج حسب موضعها في النص
    findings.sort((a, b) => a.outerStart - b.outerStart);
    return findings;
  }

  // ---------------------------------------------------------
  // 7. توليد نصوص الإصلاح والاستبدال الذكي (منفرد وجماعي)
  // ---------------------------------------------------------

  function formatCitation(verses) {
    const first = verses[0];
    const last = verses[verses.length - 1];
    const range = first.ayahId === last.ayahId ? `${first.ayahId}` : `${first.ayahId}-${last.ayahId}`;
    return `سورة ${first.surahName}: ${range}`;
  }

  function getSelectedOutputFormat() {
    const checked = dom.outputFormatRadios.find((r) => r.checked);
    return checked ? checked.value : "uthmani";
  }

  function buildReplacementForFinding(finding, fullText) {
    const format = getSelectedOutputFormat();
    const withAttribution = dom.includeAttribution.checked;
    const verseBody = format === "uthmani" ? finding.matchedUthmani : finding.matchedPlain;
    const citation = formatCitation(finding.verses);

    // تحديد النطاق المستبدَل بدقة دون تكرار الأقواس أو العزو المجاور
    let replaceStart = finding.innerStart;
    let replaceEnd = finding.innerEnd;

    if (withAttribution) {
      replaceStart = finding.outerStart;
      replaceEnd = finding.outerEnd;

      // فحص وجود عزو سابق مباشر بعد الآية مثل [سورة البقرة: 255] أو (البقرة: 255) لتجنب تكراره
      const tail = fullText.slice(replaceEnd, replaceEnd + 65);
      const existingCiteMatch = tail.match(/^\s*[\[(]\s*(?:سورة\s+)?[\u0621-\u064A\s]{2,25}\s*[:،-]\s*\d+(?:\s*[-–]\s*\d+)?\s*[\])]/);
      if (existingCiteMatch) {
        replaceEnd += existingCiteMatch[0].length;
      }

      return {
        start: replaceStart,
        end: replaceEnd,
        replacement: `﴿${verseBody}﴾ [${citation}]`
      };
    }

    return {
      start: replaceStart,
      end: replaceEnd,
      replacement: verseBody
    };
  }

  function fixSingleFinding(findingId) {
    const finding = state.findings.find((f) => f.id === findingId);
    if (!finding) return;

    const currentText = dom.editor.value;
    const { start, end, replacement } = buildReplacementForFinding(finding, currentText);
    const updated = currentText.slice(0, start) + replacement + currentText.slice(end);

    dom.editor.value = updated;
    updateTextCounter();
    runLinter();
    showToast(`تم إصلاح آية (${formatCitation(finding.verses)}) بنجاح`);
  }

  function fixAllFindings() {
    if (!state.findings.length) return;

    let updated = dom.editor.value;
    // التطبيق من الأسفل إلى الأعلى للحفاظ على سلامة المواقع الحرفية
    const sortedDesc = [...state.findings].sort((a, b) => b.outerStart - a.outerStart);
    let fixedCount = 0;

    for (const finding of sortedDesc) {
      const { start, end, replacement } = buildReplacementForFinding(finding, updated);
      if (updated.slice(start, end) !== replacement) {
        updated = updated.slice(0, start) + replacement + updated.slice(end);
        fixedCount++;
      }
    }

    dom.editor.value = updated;
    updateTextCounter();
    runLinter();

    if (fixedCount > 0) {
      showToast(`تم إصلاح وتحديث ${fixedCount} ${fixedCount === 1 ? "آية" : fixedCount === 2 ? "آيتين" : "آيات"} بنجاح`);
    } else {
      showToast("جميع الآيات مضبوطة بالفعل وفق الخيارات المحددة");
    }
  }

  // ---------------------------------------------------------
  // 8. بناء واجهة الفروقات (Word-Level Visual Diff) والتقرير
  // ---------------------------------------------------------

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderDiffHtml(finding) {
    const ops = finding.alignment.ops;
    const parts = [];

    for (const op of ops) {
      if (op.type === "equal") {
        const displayWord =
          finding.status === "valid" ? op.quranWord.uthmani : op.userToken.raw;
        parts.push(`<span class="diff-token diff-equal">${escapeHtml(displayWord)}</span>`);
      } else if (op.type === "wrong") {
        parts.push(
          `<span class="diff-sub-group" title="استبدال أو خطأ إملائي">` +
            `<span class="diff-token diff-del">${escapeHtml(op.userToken.raw)}</span>` +
            `<span class="diff-arrow" aria-hidden="true">←</span>` +
            `<span class="diff-token diff-ins">${escapeHtml(op.quranWord.plain)}</span>` +
          `</span>`
        );
      } else if (op.type === "missing") {
        parts.push(
          `<span class="diff-token diff-missing" title="كلمة ساقطة من النص">${escapeHtml(op.quranWord.plain)}</span>`
        );
      } else if (op.type === "extra") {
        parts.push(
          `<span class="diff-token diff-del" title="كلمة زائدة غير موجودة في الآية">${escapeHtml(op.userToken.raw)}</span>`
        );
      }
    }

    return parts.join(" ");
  }

  function buildSummarySentence(finding) {
    if (finding.status === "valid") {
      return finding.isPartial
        ? "مقطع قرآني سليم تمامًا ومطابق للرسم العثماني الموثّق."
        : "النص سليم تمامًا ومطابق للرسم القرآني الموثّق بالتشكيل.";
    }

    if (finding.status === "tashkeel") {
      return "الألفاظ صحيحة ومطابقة تمامًا، لكن النص يحتاج إلى ضبط التشكيل أو الرسم العثماني.";
    }

    const formatWordCount = (n) =>
      n === 1 ? "كلمة واحدة" : n === 2 ? "كلمتين" : `${n} كلمات`;
    const formatPlaceCount = (n) =>
      n === 1 ? "موضع واحد" : n === 2 ? "موضعين" : `${n} مواضع`;

    const notes = [];
    if (finding.alignment.missingCount > 0) {
      notes.push(`سقط ${formatWordCount(finding.alignment.missingCount)}`);
    }
    if (finding.alignment.wrongCount > 0) {
      notes.push(`خطأ إملائي أو تبديل في ${formatPlaceCount(finding.alignment.wrongCount)}`);
    }
    if (finding.alignment.extraCount > 0) {
      notes.push(`زيادة ${formatWordCount(finding.alignment.extraCount)}`);
    }
    return `رُصدت ملاحظات نصية: ${notes.join(" • ")}.`;
  }

  function getStatusMeta(status) {
    if (status === "valid") {
      return { label: "سليم تمامًا", badgeClass: "badge-valid" };
    }
    if (status === "tashkeel") {
      return { label: "يحتاج ضبط تشكيل / رسم", badgeClass: "badge-tashkeel" };
    }
    return { label: "خطأ نصي أو سقط", badgeClass: "badge-error" };
  }

  function renderFindings() {
    const all = state.findings;
    const validCount = all.filter((f) => f.status === "valid").length;
    const errorCount = all.filter((f) => f.status === "error").length;
    const tashkeelCount = all.filter((f) => f.status === "tashkeel").length;

    dom.statTotal.textContent = String(all.length);
    dom.statValid.textContent = String(validCount);
    dom.statError.textContent = String(errorCount);
    dom.statTashkeel.textContent = String(tashkeelCount);

    dom.emptyEditorState.classList.add("hidden");
    dom.noVersesState.classList.add("hidden");
    dom.allValidBanner.classList.add("hidden");
    dom.emptyFilterState.classList.add("hidden");
    dom.findingsList.classList.add("hidden");

    if (!dom.editor.value.trim()) {
      showEmptyEditorState();
      return;
    }

    if (all.length === 0) {
      dom.noVersesState.classList.remove("hidden");
      updateButtonsState();
      return;
    }

    if (errorCount === 0 && tashkeelCount === 0) {
      dom.allValidBanner.classList.remove("hidden");
    }

    const filtered =
      state.activeFilter === "all"
        ? all
        : all.filter((f) => f.status === state.activeFilter);

    if (filtered.length === 0) {
      dom.emptyFilterState.classList.remove("hidden");
      updateButtonsState();
      return;
    }

    dom.findingsList.innerHTML = filtered
      .map((finding) => {
        const meta = getStatusMeta(finding.status);
        const citation = formatCitation(finding.verses);
        const sourceTag = finding.isQuoted ? "مقتبس داخل أقواس" : "مكتشف داخل النص بدون أقواس";
        const partialNote = finding.isPartial ? " (مقطع من الآية)" : "";
        const fixBtnLabel =
          finding.status === "valid" ? "تحديث الصيغة والعزو" : "إصلاح هذه الآية";

        return `
          <article class="finding-card status-${finding.status}" data-id="${escapeHtml(finding.id)}">
            <header class="finding-header">
              <div class="finding-badges">
                <span class="surah-badge">${escapeHtml(citation)}${partialNote}</span>
                <span class="status-badge ${meta.badgeClass}">${meta.label}</span>
              </div>
              <span class="source-tag">${sourceTag}</span>
            </header>

            <div class="finding-body">
              <p class="finding-summary">${escapeHtml(buildSummarySentence(finding))}</p>

              <div class="diff-section">
                <span class="section-micro-label">مقارنة النص المكتوب مع النص القرآني الموثّق (Diff):</span>
                <div class="diff-box">${renderDiffHtml(finding)}</div>
              </div>

              <div class="verified-box">
                <span class="section-micro-label">النص القرآني الموثّق — الرسم العثماني بالتشكيل:</span>
                <p class="verified-uthmani">﴿${escapeHtml(finding.matchedUthmani)}﴾</p>
                <div class="verified-plain-wrap">
                  <span class="section-micro-label">الرسم الإملائي الواضح:</span>
                  <p class="verified-plain">${escapeHtml(finding.matchedPlain)}</p>
                </div>
              </div>
            </div>

            <footer class="finding-actions">
              <div class="finding-actions-group">
                <button type="button" class="btn btn-primary btn-sm" data-action="fix" data-id="${escapeHtml(finding.id)}">
                  ${fixBtnLabel}
                </button>
                <button type="button" class="btn btn-secondary btn-sm" data-action="locate" data-id="${escapeHtml(finding.id)}">
                  تحديد في المحرّر
                </button>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" data-action="copy-verse" data-id="${escapeHtml(finding.id)}">
                نسخ الآية
              </button>
            </footer>
          </article>
        `;
      })
      .join("");

    dom.findingsList.classList.remove("hidden");
    updateButtonsState();
  }

  function showEmptyEditorState() {
    state.findings = [];
    dom.statTotal.textContent = "0";
    dom.statValid.textContent = "0";
    dom.statError.textContent = "0";
    dom.statTashkeel.textContent = "0";
    dom.lintTiming.textContent = "";
    dom.noVersesState.classList.add("hidden");
    dom.allValidBanner.classList.add("hidden");
    dom.findingsList.classList.add("hidden");
    dom.emptyFilterState.classList.add("hidden");
    if (state.isReady) {
      dom.emptyEditorState.classList.remove("hidden");
    }
    updateButtonsState();
  }

  // ---------------------------------------------------------
  // 9. التفاعلات والأحداث
  // ---------------------------------------------------------

  function runLinter() {
    if (!state.isReady) return;
    const text = dom.editor.value;
    if (!text.trim()) {
      showEmptyEditorState();
      return;
    }

    const t0 = performance.now();
    state.findings = analyzeText(text);
    const elapsed = (performance.now() - t0).toFixed(1);
    dom.lintTiming.textContent = `اكتمل الفحص خلال ${elapsed} مللي ثانية`;
    renderFindings();
  }

  function updateTextCounter() {
    const text = dom.editor.value;
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    dom.textCounter.textContent = `${words} كلمة • ${text.length} حرف`;
    updateButtonsState();
  }

  function updateButtonsState() {
    const hasText = dom.editor.value.trim().length > 0;
    dom.lintBtn.disabled = !state.isReady || !hasText;
    dom.copyBtn.disabled = !hasText;
    dom.clearBtn.disabled = !hasText;
    dom.fixAllBtn.disabled = !state.isReady || state.findings.length === 0;
  }

  async function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }

  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.add("show");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      dom.toast.classList.remove("show");
    }, 2800);
  }

  function locateFindingInEditor(findingId) {
    const finding = state.findings.find((f) => f.id === findingId);
    if (!finding) return;
    dom.editor.focus();
    dom.editor.setSelectionRange(finding.outerStart, finding.outerEnd);
    dom.editor.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function setActiveFilter(filter) {
    state.activeFilter = filter;
    for (const card of dom.statCards) {
      const isSelected = card.dataset.filter === filter;
      card.classList.toggle("active", isSelected);
      card.setAttribute("aria-selected", String(isSelected));
    }
    if (dom.editor.value.trim() && state.findings.length > 0) {
      renderFindings();
    }
  }

  function bindEvents() {
    // الكتابة في المحرر
    dom.editor.addEventListener("input", () => {
      for (const chip of dom.sampleChips) chip.classList.remove("active");
      updateTextCounter();
      if (!dom.editor.value.trim()) {
        clearTimeout(state.debounceTimer);
        showEmptyEditorState();
        return;
      }
      if (dom.liveCheckToggle.checked && state.isReady) {
        clearTimeout(state.debounceTimer);
        state.debounceTimer = setTimeout(runLinter, 350);
      }
    });

    // النصوص التجريبية الثلاثة
    for (const chip of dom.sampleChips) {
      chip.addEventListener("click", () => {
        const key = chip.dataset.sample;
        if (!SAMPLES[key]) return;
        for (const c of dom.sampleChips) c.classList.toggle("active", c === chip);
        dom.editor.value = SAMPLES[key];
        setActiveFilter("all");
        updateTextCounter();
        if (state.isReady) {
          runLinter();
        }
      });
    }

    // زر فحص النص الفوري
    dom.lintBtn.addEventListener("click", () => {
      setActiveFilter("all");
      runLinter();
    });

    // زر مسح النص
    dom.clearBtn.addEventListener("click", () => {
      dom.editor.value = "";
      for (const chip of dom.sampleChips) chip.classList.remove("active");
      setActiveFilter("all");
      updateTextCounter();
      showEmptyEditorState();
      dom.editor.focus();
    });

    // زر نسخ النص المصحّح
    dom.copyBtn.addEventListener("click", async () => {
      const text = dom.editor.value;
      if (!text.trim()) return;
      try {
        await copyTextToClipboard(text);
        const originalLabel = dom.copyBtnText.textContent;
        dom.copyBtnText.textContent = "تم النسخ ✓";
        showToast("تم نسخ النص إلى الحافظة");
        setTimeout(() => {
          dom.copyBtnText.textContent = originalLabel;
        }, 1800);
      } catch {
        showToast("تعذّر النسخ تلقائيًا، يمكنك النسخ يدويًا من المحرّر");
      }
    });

    // زر إصلاح وتوثيق الكل
    dom.fixAllBtn.addEventListener("click", fixAllFindings);

    // إعادة المحاولة عند فشل التحميل
    dom.retryLoadBtn.addEventListener("click", loadAndIndexQuran);

    // أزرار الفلترة في شريط الإحصائيات
    for (const card of dom.statCards) {
      card.addEventListener("click", () => {
        setActiveFilter(card.dataset.filter || "all");
      });
    }

    // أحداث بطاقات النتائج (إصلاح منفرد / تحديد / نسخ الآية)
    dom.findingsList.addEventListener("click", async (event) => {
      const btn = event.target.closest("button[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;

      if (action === "fix") {
        fixSingleFinding(id);
      } else if (action === "locate") {
        locateFindingInEditor(id);
      } else if (action === "copy-verse") {
        const finding = state.findings.find((f) => f.id === id);
        if (!finding) return;
        const format = getSelectedOutputFormat();
        const body = format === "uthmani" ? finding.matchedUthmani : finding.matchedPlain;
        const output = dom.includeAttribution.checked
          ? `﴿${body}﴾ [${formatCitation(finding.verses)}]`
          : body;
        try {
          await copyTextToClipboard(output);
          showToast(`تم نسخ آية (${formatCitation(finding.verses)})`);
        } catch {
          showToast("تعذّر نسخ الآية");
        }
      }
    });
  }

  // ---------------------------------------------------------
  // 10. التهيئة الأولية
  // ---------------------------------------------------------
  bindEvents();
  updateTextCounter();
  loadAndIndexQuran();
})();
