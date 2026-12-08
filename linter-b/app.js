(() => {
  'use strict';

  /* ========================================================================
     1. Constants & Realistic Arabic Sample Texts (Strict Tanween Orthography)
     ======================================================================== */

  const SAMPLES = {
    errors: [
      'في لحظات الشدة وتقلّب الأحوال، يجد المسلم طمأنينته في استحضار عظمة الله وتوحيده، ولذلك تُعدّ آية الكرسي أعظم آية في كتاب الله، قال تعالى: «الله لا إله إلا هو الحي لا تأخذه سنة ولا نوم له ما في السماوات وما في الأرض من ذا الذي يشفع عنده إلا بإذنه يعلم ما بين أيديهم وما خلفهم ولا يحيطون بشيء من علمه إلا بما شاء وسع كرسيه السماوات والأرض ولا يؤوده حفظهما وهو العلي العظيم».',
      '',
      'وقد رسم القرآن الكريم منهجًا أخلاقيًا راقيًا لحفظ سلامة الصدور وحماية المجتمع من سوء الفهم والغيبة، إذ يقول سبحانه: «يا أيها الذين آمنوا اجتنبوا كثيرا من الضن إن بعض الضن إثم ولا تجسسوا ولا يغتب بعضكم بعضا أيحب أحدكم أن يأكل لحم أخيه ميتا فكرهتموه واتقوا الله إن الله تواب رحيم».',
      '',
      'وعندما يشتدّ الكرب على الإنسان، يأتيه التثبيت الرباني في قوله عزّ وجلّ: "فإن بعد العسر يسرا"، ليبقى اليقين حيًا في القلوب، ويكفي المؤمن أن يستحضر دائمًا قوله تعالى قل هو الله أحد فتصفو نيته ويستقيم طريقه.'
    ].join('\n'),

    clean: [
      'الذكر الصادق هو أعظم ما يبعث السكينة في النفس البشرية وسط ضجيج الحياة اليومية، قال الله تعالى: ﴿الَّذِينَ ءَامَنُواْ وَتَطۡمَئِنُّ قُلُوبُهُم بِذِكۡرِ اللَّهِۗ أَلَا بِذِكۡرِ اللَّهِ تَطۡمَئِنُّ الۡقُلُوبُ﴾ [سورة الرعد: 28].',
      '',
      'كما يرتبط صلاح المجتمع بروح الأخوّة والتآلف والإصلاح بين الناس، كما جاء في قوله سبحانه: ﴿إِنَّمَا الۡمُؤۡمِنُونَ إِخۡوَةٞ فَأَصۡلِحُواْ بَيۡنَ أَخَوَيۡكُمۡۚ وَاتَّقُواْ اللَّهَ لَعَلَّكُمۡ تُرۡحَمُونَ﴾ [سورة الحجرات: 10].'
    ].join('\n'),

    plain: [
      'تُعدّ مراجعة النصوص العربية قبل النشر خطوةً أساسيةً لضمان وضوح المعنى وسلامة الأسلوب. يبدأ الكاتب عادةً بتقسيم المقالة إلى فقرات مترابطة، ثم يختار عناوين فرعيةً دقيقةً تساعد القارئ على التقاط الفكرة الرئيسية سريعًا.',
      '',
      'كما يُستحسن التحقق من علامات الترقيم وتناسق المصطلحات التقنية في جميع أجزاء المقالة، ومراجعة التواريخ والأرقام المذكورة بدقة، حتى يخرج المحتوى بصورة احترافية ومريحة للعين على الشاشات المختلفة.'
    ].join('\n'),
  };

  const DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06E5\u06E6\u08D3-\u08FF\u2009\u200C-\u200F\u202A-\u202E\uFEFF]/g;
  const CORE_TASHKEEL_RE = /[\u064B-\u0652\u0670]/g;
  const NON_ARABIC_LETTERS_RE = /[^\u0621-\u063A\u0641-\u064A]/g;

  // Words too common to anchor a standalone unquoted match by themselves
  const STOP_WORDS = new Set([
    'من', 'في', 'علي', 'الي', 'عن', 'ان', 'ما', 'لا', 'ولا', 'وما',
    'هو', 'هم', 'الذين', 'الذي', 'التي', 'كان', 'قال', 'انما', 'كل',
    'قد', 'لم', 'لن', 'ثم', 'او', 'بل', 'يا', 'هذا', 'ذلك', 'الله',
  ]);

  /* ========================================================================
     2. Normalization & Indexing Engine (100% Client-Side, 6,236 Ayahs)
     ======================================================================== */

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cleanPlainDisplay(str) {
    return String(str || '')
      .replace(/ي\u0654/g, 'يؤ')
      .replace(/ا\u0654/g, 'أ')
      .replace(/ا\u0655/g, 'إ')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u2009]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeArabicWord(word) {
    if (!word) return '';
    return String(word)
      .replace(/ي\u0654/g, 'يؤ')
      .replace(/يـٔ/g, 'يؤ')
      .replace(/ا\u0654/g, 'أ')
      .replace(/ا\u0655/g, 'إ')
      .replace(DIACRITICS_RE, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(NON_ARABIC_LETTERS_RE, '');
  }

  function expandUthmaniNorm(uthmaniWord) {
    const expanded = String(uthmaniWord || '')
      .replace(/\u0640\u0670/g, 'ا')
      .replace(/\u0670/g, 'ا')
      .replace(/يـٔ/g, 'يو')
      .replace(/ي\u0654/g, 'يو');
    return normalizeArabicWord(expanded);
  }

  function countCoreTashkeel(str) {
    const m = String(str || '').match(CORE_TASHKEEL_RE);
    return m ? m.length : 0;
  }

  function tokensMatch(userTok, refTok) {
    if (!userTok || !refTok) return false;
    if (userTok.norm === refTok.norm1 || userTok.norm === refTok.norm2) return true;
    if (userTok.altNorm && (userTok.altNorm === refTok.norm1 || userTok.altNorm === refTok.norm2)) return true;
    return false;
  }

  /**
   * Tokenize an Arabic string with exact character offsets, merging "يا" + "أيها"
   * into a single aligned token so modern "يا أيها" matches Uthmani "يأيها" seamlessly.
   */
  function tokenizeWithOffsets(text, baseOffset = 0) {
    const rawTokens = [];
    const wordRe = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+/g;
    let m;
    while ((m = wordRe.exec(text)) !== null) {
      const raw = m[0];
      const norm = normalizeArabicWord(raw);
      if (!norm) continue;
      rawTokens.push({
        raw,
        norm,
        altNorm: null,
        start: baseOffset + m.index,
        end: baseOffset + m.index + raw.length,
      });
    }

    // Merge "يا" + "ايها" -> single token matching both "يايها" and "ياايها"
    const merged = [];
    for (let i = 0; i < rawTokens.length; i++) {
      const cur = rawTokens[i];
      const next = rawTokens[i + 1];
      if (
        cur.norm === 'يا' &&
        next &&
        next.norm === 'ايها' &&
        next.start - cur.end <= 2
      ) {
        merged.push({
          raw: text.slice(cur.start - baseOffset, next.end - baseOffset),
          norm: 'يايها',
          altNorm: 'ياايها',
          start: cur.start,
          end: next.end,
        });
        i++;
      } else {
        merged.push(cur);
      }
    }
    return merged;
  }

  const engine = {
    ready: false,
    ayahs: [],
    wordIndex: new Map(),
    bigramIndex: new Map(),
    trigramIndex: new Map(),

    build(surahs) {
      this.ayahs = [];
      this.wordIndex = new Map();
      this.bigramIndex = new Map();
      this.trigramIndex = new Map();

      let idx = 0;
      for (const surah of surahs) {
        for (const v of surah.verses) {
          const uthmaniWords = v.text.trim().split(/\s+/);
          const plainClean = cleanPlainDisplay(v.text_plain);
          const plainWords = plainClean.split(/\s+/);
          const tokens = [];

          const len = Math.max(uthmaniWords.length, plainWords.length);
          for (let i = 0; i < len; i++) {
            const uWord = uthmaniWords[i] || plainWords[i] || '';
            const pWord = plainWords[i] || cleanPlainDisplay(uWord);
            const norm1 = normalizeArabicWord(pWord) || normalizeArabicWord(uWord);
            const norm2 = expandUthmaniNorm(uWord) || norm1;
            if (!norm1) continue;
            tokens.push({
              norm1,
              norm2,
              plainWord: pWord,
              uthmaniWord: uWord,
            });
          }

          const ayah = {
            idx,
            surahId: surah.id,
            surahName: surah.name,
            ayahId: v.id,
            text: v.text.trim(),
            plainClean,
            tokens,
            wordCount: tokens.length,
            tashkeelCount: countCoreTashkeel(v.text),
          };
          this.ayahs.push(ayah);

          // Populate inverted indices (supporting both norm1 and dagger-alef expanded norm2)
          const seenWords = new Set();
          for (let i = 0; i < tokens.length; i++) {
            const t1 = tokens[i];
            const variants1 = t1.norm1 === t1.norm2 ? [t1.norm1] : [t1.norm1, t1.norm2];

            for (const w of variants1) {
              if (!seenWords.has(w)) {
                seenWords.add(w);
                let bucket = this.wordIndex.get(w);
                if (!bucket) {
                  bucket = [];
                  this.wordIndex.set(w, bucket);
                }
                bucket.push(idx);
              }
            }

            if (i + 1 < tokens.length) {
              const t2 = tokens[i + 1];
              const variants2 = t2.norm1 === t2.norm2 ? [t2.norm1] : [t2.norm1, t2.norm2];
              for (const w1 of variants1) {
                for (const w2 of variants2) {
                  const key = w1 + ' ' + w2;
                  let b = this.bigramIndex.get(key);
                  if (!b) {
                    b = [];
                    this.bigramIndex.set(key, b);
                  }
                  if (b[b.length - 1] !== idx) b.push(idx);
                }
              }
            }

            if (i + 2 < tokens.length) {
              const t2 = tokens[i + 1];
              const t3 = tokens[i + 2];
              const variants2 = t2.norm1 === t2.norm2 ? [t2.norm1] : [t2.norm1, t2.norm2];
              const variants3 = t3.norm1 === t3.norm2 ? [t3.norm1] : [t3.norm1, t3.norm2];
              for (const w1 of variants1) {
                for (const w2 of variants2) {
                  for (const w3 of variants3) {
                    const key = w1 + ' ' + w2 + ' ' + w3;
                    let b = this.trigramIndex.get(key);
                    if (!b) {
                      b = [];
                      this.trigramIndex.set(key, b);
                    }
                    if (b[b.length - 1] !== idx) b.push(idx);
                  }
                }
              }
            }
          }

          idx++;
        }
      }
      this.ready = true;
    },
  };

  /* ========================================================================
     3. LCS Alignment & Word-Level Diff
     ======================================================================== */

  function computeLcsAlignment(userTokens, refTokens) {
    const n = userTokens.length;
    const m = refTokens.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));

    for (let i = 1; i <= n; i++) {
      const u = userTokens[i - 1];
      const row = dp[i];
      const prevRow = dp[i - 1];
      for (let j = 1; j <= m; j++) {
        if (tokensMatch(u, refTokens[j - 1])) {
          row[j] = prevRow[j - 1] + 1;
        } else {
          row[j] = prevRow[j] >= row[j - 1] ? prevRow[j] : row[j - 1];
        }
      }
    }

    // Backtrack ops
    const ops = [];
    let i = n;
    let j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && tokensMatch(userTokens[i - 1], refTokens[j - 1])) {
        ops.push({ type: 'eq', text: refTokens[j - 1].plainWord, userText: userTokens[i - 1].raw });
        i--;
        j--;
      } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
        ops.push({ type: 'ins', text: refTokens[j - 1].plainWord });
        j--;
      } else {
        ops.push({ type: 'del', text: userTokens[i - 1].raw });
        i--;
      }
    }
    ops.reverse();

    const matched = dp[n][m];
    const hasErrors = ops.some((op) => op.type !== 'eq');
    const score = matched / Math.max(n, m, 1);

    return { matched, score, hasErrors, ops };
  }

  /**
   * Align userTokens against a combined range of ayahs [startIdx..endIdx],
   * also supporting clean sub-slice quotes when quoting part of a long ayah.
   */
  function evaluateRange(userTokens, startIdx, endIdx) {
    const first = engine.ayahs[startIdx];
    const last = engine.ayahs[endIdx];
    if (!first || !last || first.surahId !== last.surahId) return null;

    let refTokens = [];
    const uthmaniParts = [];
    const plainParts = [];
    let totalTashkeel = 0;

    for (let k = startIdx; k <= endIdx; k++) {
      const a = engine.ayahs[k];
      refTokens = refTokens.concat(a.tokens);
      uthmaniParts.push(a.text);
      plainParts.push(a.plainClean);
      totalTashkeel += a.tashkeelCount;
    }

    const fullAlign = computeLcsAlignment(userTokens, refTokens);
    let best = {
      startIdx,
      endIdx,
      surahId: first.surahId,
      surahName: first.surahName,
      ayahStart: first.ayahId,
      ayahEnd: last.ayahId,
      uthmaniText: uthmaniParts.join(' '),
      plainText: plainParts.join(' '),
      tashkeelCount: totalTashkeel,
      isPartial: false,
      ...fullAlign,
    };

    // If single long ayah and user quoted a clean contiguous slice (< 70% of ayah length, >= 4 words)
    if (
      startIdx === endIdx &&
      userTokens.length >= 4 &&
      userTokens.length <= refTokens.length * 0.72
    ) {
      let bestSlice = null;
      const winMin = Math.max(4, userTokens.length - 2);
      const winMax = Math.min(refTokens.length, userTokens.length + 2);

      // Find anchor positions in refTokens where first or second user word matches
      const candidateStarts = new Set();
      for (let r = 0; r < refTokens.length; r++) {
        if (tokensMatch(userTokens[0], refTokens[r])) candidateStarts.add(r);
        if (userTokens[1] && tokensMatch(userTokens[1], refTokens[r]) && r > 0) candidateStarts.add(r - 1);
      }

      for (const s of candidateStarts) {
        for (let wLen = winMin; wLen <= winMax; wLen++) {
          if (s + wLen > refTokens.length) continue;
          const slice = refTokens.slice(s, s + wLen);
          const al = computeLcsAlignment(userTokens, slice);
          if (al.score >= 0.8 && (!bestSlice || al.score > bestSlice.score)) {
            const sliceUthmani = slice.map((t) => t.uthmaniWord).join(' ');
            const slicePlain = slice.map((t) => t.plainWord).join(' ');
            bestSlice = {
              startIdx,
              endIdx,
              surahId: first.surahId,
              surahName: first.surahName,
              ayahStart: first.ayahId,
              ayahEnd: last.ayahId,
              uthmaniText: sliceUthmani,
              plainText: slicePlain,
              fullUthmaniText: first.text,
              fullPlainText: first.plainClean,
              tashkeelCount: countCoreTashkeel(sliceUthmani),
              isPartial: true,
              ...al,
            };
          }
        }
      }

      if (bestSlice && bestSlice.score > best.score + 0.15) {
        best = bestSlice;
      }
    }

    return best;
  }

  /* ========================================================================
     4. Scanner: Quoted Spans + Unquoted Prose Spans
     ======================================================================== */

  function findTrailingAttributionEnd(fullText, spanEnd) {
    const rest = fullText.slice(spanEnd, spanEnd + 60);
    const m = rest.match(/^\s*(?:\[\s*(?:سورة\s+)?[\u0600-\u06FF\s]+[:：]\s*[0-9٠-٩\-–]+\s*\]|\(\s*(?:سورة\s+)?[\u0600-\u06FF\s]+[:：]\s*[0-9٠-٩\-–]+\s*\))/);
    return m ? spanEnd + m[0].length : spanEnd;
  }

  function matchQuotedSpan(userTokens) {
    if (userTokens.length < 3) return null;

    // Score candidate ayahs via trigrams, bigrams, and rare words
    const scores = new Map();
    const addVote = (idx, weight) => {
      scores.set(idx, (scores.get(idx) || 0) + weight);
    };

    for (let i = 0; i < userTokens.length; i++) {
      const w1 = userTokens[i].norm;
      const w1Alt = userTokens[i].altNorm;

      // Trigram votes (strongest signal)
      if (i + 2 < userTokens.length) {
        const key = w1 + ' ' + userTokens[i + 1].norm + ' ' + userTokens[i + 2].norm;
        const b = engine.trigramIndex.get(key);
        if (b) {
          for (let k = 0; k < b.length; k++) addVote(b[k], 6);
        }
      }

      // Bigram votes
      if (i + 1 < userTokens.length) {
        const key = w1 + ' ' + userTokens[i + 1].norm;
        const b = engine.bigramIndex.get(key);
        if (b && b.length <= 220) {
          for (let k = 0; k < b.length; k++) addVote(b[k], 3);
        }
        if (w1Alt) {
          const bAlt = engine.bigramIndex.get(w1Alt + ' ' + userTokens[i + 1].norm);
          if (bAlt && bAlt.length <= 220) {
            for (let k = 0; k < bAlt.length; k++) addVote(bAlt[k], 3);
          }
        }
      }

      // Word votes (important for short 3–4 word verses with 1 substituted word)
      if (userTokens.length <= 8 && !STOP_WORDS.has(w1)) {
        const wb = engine.wordIndex.get(w1);
        if (wb && wb.length <= 320) {
          for (let k = 0; k < wb.length; k++) addVote(wb[k], 1);
        }
      }
    }

    if (scores.size === 0) return null;

    // Sort top 14 candidates
    const ranked = Array.from(scores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 14)
      .map(([idx]) => idx);

    let best = null;
    for (const candIdx of ranked) {
      const ayah = engine.ayahs[candIdx];
      const res = evaluateRange(userTokens, candIdx, candIdx);
      if (res && (!best || res.score > best.score || (res.score === best.score && res.matched > best.matched))) {
        best = res;
      }

      // If user span is longer than single ayah, test consecutive ayahs in the same surah
      if (userTokens.length > ayah.wordCount * 1.18) {
        let accumWords = ayah.wordCount;
        for (let end = candIdx + 1; end < engine.ayahs.length && end <= candIdx + 5; end++) {
          const nextAyah = engine.ayahs[end];
          if (nextAyah.surahId !== ayah.surahId) break;
          accumWords += nextAyah.wordCount;
          const multi = evaluateRange(userTokens, candIdx, end);
          if (multi && (!best || multi.score > best.score)) {
            best = multi;
          }
          if (accumWords > userTokens.length * 1.35) break;
        }
      }
    }

    if (!best) return null;

    // Precision gate: avoid false positives on non-Quranic quotes
    const minMatched = userTokens.length <= 4 ? 3 : 4;
    const minScore = userTokens.length <= 4 ? 0.72 : 0.62;
    if (best.matched < minMatched || best.score < minScore) return null;

    return best;
  }

  function scanUnquotedRegions(text, claimedRanges) {
    const findings = [];
    // Split into clean non-claimed chunks and clause segments
    const clauseRe = /[^\n.؟!؛،:()«»"“”\[\]﴿﴾]+/g;
    let cm;

    while ((cm = clauseRe.exec(text)) !== null) {
      const chunkStart = cm.index;
      const chunkEnd = cm.index + cm[0].length;
      if (claimedRanges.some((r) => chunkStart < r.end && chunkEnd > r.start)) {
        continue;
      }

      const tokens = tokenizeWithOffsets(cm[0], chunkStart);
      if (tokens.length < 4) continue;

      let cursor = 0;
      while (cursor <= tokens.length - 4) {
        const triKey =
          tokens[cursor].norm +
          ' ' +
          tokens[cursor + 1].norm +
          ' ' +
          tokens[cursor + 2].norm;

        const candidates = engine.trigramIndex.get(triKey);
        if (!candidates || candidates.length === 0 || candidates.length > 60) {
          cursor++;
          continue;
        }

        let bestUnquoted = null;
        for (const candIdx of candidates) {
          const ayah = engine.ayahs[candIdx];
          // Check if trigram aligns near start of ayah or inside it
          const maxWindow = Math.min(tokens.length - cursor, ayah.wordCount + 2);
          if (maxWindow < 4) continue;

          // Try exact ayah-length window first, plus +/-1 for missing/extra word
          const lensToTry = new Set();
          if (ayah.wordCount >= 4 && ayah.wordCount <= tokens.length - cursor) {
            lensToTry.add(ayah.wordCount);
          }
          if (ayah.wordCount - 1 >= 4 && ayah.wordCount - 1 <= tokens.length - cursor) {
            lensToTry.add(ayah.wordCount - 1);
          }
          if (ayah.wordCount + 1 <= tokens.length - cursor) {
            lensToTry.add(ayah.wordCount + 1);
          }
          // Also check 5–8 word partial phrases from longer ayahs
          if (ayah.wordCount > tokens.length - cursor && tokens.length - cursor >= 5) {
            lensToTry.add(tokens.length - cursor);
          }

          for (const wLen of lensToTry) {
            const sliceTokens = tokens.slice(cursor, cursor + wLen);
            const ev = evaluateRange(sliceTokens, candIdx, candIdx);
            if (!ev) continue;

            // Strict precision requirements for unquoted prose:
            // - At least 4 matched words
            // - >= 85% score for 4-word spans (i.e. 4/4), >= 80% for 5+ words
            // - Either full ayah match or >= 5 matched consecutive words
            const neededScore = wLen === 4 ? 0.99 : 0.80;
            const nonStopMatched = sliceTokens.filter((t) => !STOP_WORDS.has(t.norm)).length;
            const passesFullOrLong = !ev.isPartial || ev.matched >= 5;

            if (
              ev.matched >= 4 &&
              ev.score >= neededScore &&
              nonStopMatched >= 2 &&
              passesFullOrLong
            ) {
              // Also check if consecutive ayahs follow immediately!
              let extended = ev;
              let extendedLen = wLen;
              if (!ev.isPartial) {
                let endIdx = candIdx;
                let totalW = wLen;
                while (endIdx + 1 < engine.ayahs.length) {
                  const nxt = engine.ayahs[endIdx + 1];
                  if (nxt.surahId !== ayah.surahId) break;
                  if (cursor + totalW + nxt.wordCount > tokens.length) break;
                  const nextSlice = tokens.slice(cursor, cursor + totalW + nxt.wordCount);
                  const multi = evaluateRange(nextSlice, candIdx, endIdx + 1);
                  if (multi && multi.score >= 0.85) {
                    extended = multi;
                    extendedLen = totalW + nxt.wordCount;
                    totalW += nxt.wordCount;
                    endIdx++;
                  } else {
                    break;
                  }
                }
              }

              if (
                !bestUnquoted ||
                extended.matched > bestUnquoted.match.matched ||
                (extended.matched === bestUnquoted.match.matched && extended.score > bestUnquoted.match.score)
              ) {
                bestUnquoted = {
                  match: extended,
                  spanTokens: tokens.slice(cursor, cursor + extendedLen),
                  tokenCount: extendedLen,
                };
              }
            }
          }
        }

        if (bestUnquoted) {
          const firstTok = bestUnquoted.spanTokens[0];
          const lastTok = bestUnquoted.spanTokens[bestUnquoted.spanTokens.length - 1];
          const replaceEnd = findTrailingAttributionEnd(text, lastTok.end);
          const rawInner = text.slice(firstTok.start, lastTok.end);

          findings.push({
            mode: 'unquoted',
            openQuote: '',
            closeQuote: '',
            innerStart: firstTok.start,
            innerEnd: lastTok.end,
            replaceStart: firstTok.start,
            replaceEnd,
            rawInner,
            match: bestUnquoted.match,
          });
          claimedRanges.push({ start: firstTok.start, end: replaceEnd });
          cursor += bestUnquoted.tokenCount;
        } else {
          cursor++;
        }
      }
    }

    return findings;
  }

  function classifyFinding(rawInner, match) {
    if (match.hasErrors) {
      return 'error';
    }
    // Word-level wording matches verified Quran cleanly — check tashkeel / Uthmani accuracy
    const userMarks = countCoreTashkeel(rawInner);
    const refMarks = match.tashkeelCount;
    const minRequiredMarks = Math.max(3, Math.floor(refMarks * 0.45));
    if (rawInner.trim() === match.uthmaniText.trim() || userMarks >= minRequiredMarks) {
      return 'valid';
    }
    return 'tashkeel';
  }

  function scanText(text) {
    if (!engine.ready || !text.trim()) return [];

    const findings = [];
    const claimedRanges = [];

    // Pass A: Quoted / bracketed spans (﴿...﴾, «...», "...", “...”, (...))
    const quoteRe = /(﴿)([^﴿﴾]{6,1400})(﴾)|(«)([^«»]{6,1400})(»)|(")([^"\n]{6,1400})(")|(“)([^“”\n]{6,1400})(”)|(\()([^()\n]{10,1400})(\))/g;
    let qm;

    while ((qm = quoteRe.exec(text)) !== null) {
      const openQ = qm[1] || qm[4] || qm[7] || qm[10] || qm[13];
      const inner = qm[2] || qm[5] || qm[8] || qm[11] || qm[14];
      const closeQ = qm[3] || qm[6] || qm[9] || qm[12] || qm[15];

      const fullStart = qm.index;
      const fullEnd = qm.index + qm[0].length;
      const innerStart = fullStart + openQ.length;
      const innerEnd = fullEnd - closeQ.length;

      const userTokens = tokenizeWithOffsets(inner, innerStart);
      if (userTokens.length < 3) continue;

      const match = matchQuotedSpan(userTokens);
      if (!match) continue;

      const replaceEnd = findTrailingAttributionEnd(text, fullEnd);
      claimedRanges.push({ start: fullStart, end: replaceEnd });

      findings.push({
        mode: 'quoted',
        openQuote: openQ,
        closeQuote: closeQ,
        innerStart,
        innerEnd,
        replaceStart: fullStart,
        replaceEnd,
        rawInner: inner.trim(),
        match,
      });
    }

    // Pass B: Unquoted Quranic phrases (>= 4 words)
    const unquoted = scanUnquotedRegions(text, claimedRanges);
    findings.push(...unquoted);

    // Sort findings by position in the user's text and classify each
    findings.sort((a, b) => a.replaceStart - b.replaceStart);

    return findings.map((item, idx) => {
      const status = classifyFinding(item.rawInner, item.match);
      const ayahRef =
        item.match.ayahStart === item.match.ayahEnd
          ? String(item.match.ayahStart)
          : `${item.match.ayahStart}–${item.match.ayahEnd}`;

      return {
        id: `finding-${idx}`,
        index: idx,
        ...item,
        status,
        ayahRef,
        citationLabel: `${item.match.surahName}: ${ayahRef}`,
        fullCitation: `[سورة ${item.match.surahName}: ${ayahRef}]`,
      };
    });
  }

  /* ========================================================================
     5. Replacement Builder
     ======================================================================== */

  function buildReplacementText(finding, outputFormat, includeAttribution) {
    const verseBody =
      outputFormat === 'plain' ? finding.match.plainText : finding.match.uthmaniText;

    if (includeAttribution) {
      return `﴿${verseBody}﴾ ${finding.fullCitation}`;
    }

    if (finding.mode === 'quoted' && finding.openQuote && finding.closeQuote) {
      return `${finding.openQuote}${verseBody}${finding.closeQuote}`;
    }
    return verseBody;
  }

  /* ========================================================================
     6. UI State & DOM Wiring
     ======================================================================== */

  const dom = {
    indexStatus: document.getElementById('indexStatus'),
    indexStatusText: document.getElementById('indexStatusText'),
    editorMeta: document.getElementById('editorMeta'),
    autoScanToggle: document.getElementById('autoScanToggle'),
    samplePills: Array.from(document.querySelectorAll('.sample-pill')),
    editor: document.getElementById('sourceEditor'),
    scanBtn: document.getElementById('scanBtn'),
    copyBtn: document.getElementById('copyBtn'),
    copyBtnLabel: document.getElementById('copyBtnLabel'),
    clearBtn: document.getElementById('clearBtn'),
    editorNotice: document.getElementById('editorNotice'),
    reportTiming: document.getElementById('reportTiming'),

    stateLoading: document.getElementById('stateLoading'),
    stateError: document.getElementById('stateError'),
    stateErrorDesc: document.getElementById('stateErrorDesc'),
    retryLoadBtn: document.getElementById('retryLoadBtn'),
    stateInitial: document.getElementById('stateInitial'),
    quickTryBtn: document.getElementById('quickTryBtn'),
    stateEmptyResult: document.getElementById('stateEmptyResult'),

    resultsShell: document.getElementById('resultsShell'),
    statTabs: Array.from(document.querySelectorAll('.stat-tab')),
    countAll: document.getElementById('countAll'),
    countError: document.getElementById('countError'),
    countTashkeel: document.getElementById('countTashkeel'),
    countValid: document.getElementById('countValid'),

    formatBtns: Array.from(document.querySelectorAll('.seg-btn')),
    attributionToggle: document.getElementById('attributionToggle'),
    fixAllBtn: document.getElementById('fixAllBtn'),
    fixAllLabel: document.getElementById('fixAllLabel'),
    filterEmpty: document.getElementById('filterEmpty'),
    findingsList: document.getElementById('findingsList'),
  };

  const state = {
    autoScan: false,
    activeFilter: 'all',
    outputFormat: 'uthmani',
    includeAttribution: true,
    hasScanned: false,
    findings: [],
    lastScanMs: 0,
    debounceTimer: null,
    copyTimer: null,
  };

  function setReportView(viewName) {
    dom.stateLoading.hidden = viewName !== 'loading';
    dom.stateError.hidden = viewName !== 'error';
    dom.stateInitial.hidden = viewName !== 'initial';
    dom.stateEmptyResult.hidden = viewName !== 'empty';
    dom.resultsShell.hidden = viewName !== 'results';
  }

  function showEditorNotice(message) {
    if (!message) {
      dom.editorNotice.hidden = true;
      dom.editorNotice.textContent = '';
      return;
    }
    dom.editorNotice.textContent = message;
    dom.editorNotice.hidden = false;
  }

  function updateEditorMeta() {
    const val = dom.editor.value;
    const trimmed = val.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = val.length;
    dom.editorMeta.textContent = `${words.toLocaleString('en-US')} كلمة · ${chars.toLocaleString('en-US')} حرف`;
    dom.copyBtn.disabled = !trimmed;
  }

  function clearSampleSelection() {
    dom.samplePills.forEach((btn) => {
      btn.classList.remove('is-selected');
      btn.setAttribute('aria-pressed', 'false');
    });
  }

  function renderDiffHtml(ops) {
    return ops
      .map((op) => {
        if (op.type === 'del') {
          return `<del class="diff-del" title="كلمة غير مطابقة في النص">${escapeHtml(op.text)}</del>`;
        }
        if (op.type === 'ins') {
          return `<ins class="diff-ins" title="الكلمة الصحيحة في المصحف">${escapeHtml(op.text)}</ins>`;
        }
        return escapeHtml(op.userText || op.text);
      })
      .join(' ');
  }

  function renderFindings() {
    const findings = state.findings;
    const counts = {
      all: findings.length,
      error: findings.filter((f) => f.status === 'error').length,
      tashkeel: findings.filter((f) => f.status === 'tashkeel').length,
      valid: findings.filter((f) => f.status === 'valid').length,
    };

    dom.countAll.textContent = String(counts.all);
    dom.countError.textContent = String(counts.error);
    dom.countTashkeel.textContent = String(counts.tashkeel);
    dom.countValid.textContent = String(counts.valid);

    const needsActionCount = counts.error + counts.tashkeel;
    dom.fixAllLabel.textContent =
      needsActionCount > 0
        ? `إصلاح وتوثيق الكل (${needsActionCount})`
        : 'توحيد رسم وتوثيق جميع الآيات';

    const visible =
      state.activeFilter === 'all'
        ? findings
        : findings.filter((f) => f.status === state.activeFilter);

    dom.filterEmpty.hidden = visible.length > 0;
    dom.findingsList.innerHTML = '';

    if (visible.length === 0) return;

    const statusMeta = {
      error: { label: 'خطأ نصي أو سقط', cls: 'status-error' },
      tashkeel: { label: 'يحتاج ضبط تشكيل / رسم', cls: 'status-tashkeel' },
      valid: { label: 'سليم تمامًا', cls: 'status-valid' },
    };

    const fragment = document.createDocumentFragment();

    for (const f of visible) {
      const article = document.createElement('article');
      article.className = 'finding-item';
      article.dataset.findingId = f.id;

      const meta = statusMeta[f.status];
      const modeLabel = f.mode === 'quoted' ? 'آية مقتبسة' : 'مكتشفة ضمن النص';
      const partialNote = f.match.isPartial ? ' · مقطع من الآية' : '';
      const fixBtnLabel = f.status === 'valid' ? 'تحديث التنسيق' : 'إصلاح هذه الآية';

      let diffSection = '';
      if (f.status === 'error') {
        diffSection = `
          <div class="diff-block">
            <div class="diff-head">
              <span class="diff-label">مقارنة النص المكتوب بالمصحف (كلمةً بكلمة)</span>
              <div class="diff-legend">
                <span class="legend-item"><span class="legend-swatch swatch-del"></span>المكتوب خطأ</span>
                <span class="legend-item"><span class="legend-swatch swatch-ins"></span>الصواب</span>
              </div>
            </div>
            <p class="diff-content">${renderDiffHtml(f.match.ops)}</p>
          </div>
        `;
      } else if (f.status === 'tashkeel') {
        diffSection = `
          <div class="diff-block">
            <div class="diff-head">
              <span class="diff-label">النص المكتوب (ألفاظ سليمة دون تشكيل عثماني كامل)</span>
            </div>
            <p class="diff-content">${escapeHtml(f.rawInner)}</p>
          </div>
        `;
      }

      article.innerHTML = `
        <div class="finding-header">
          <div class="finding-badges">
            <span class="ref-badge">${escapeHtml(f.citationLabel)}</span>
            <span class="status-badge ${meta.cls}">${meta.label}</span>
            <span class="mode-tag">${modeLabel}${partialNote}</span>
          </div>
          <button type="button" class="btn-fix-one" data-fix-index="${f.index}">
            <svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3.8 9.2L7.2 12.6L14.4 5.4" />
            </svg>
            <span>${fixBtnLabel}</span>
          </button>
        </div>
        ${diffSection}
        <div class="verified-block">
          <span class="verified-label">النص القرآني الموثّق (الرسم العثماني)</span>
          <p class="verse-uthmani">﴿${escapeHtml(f.match.uthmaniText)}﴾</p>
          <p class="verse-plain"><span class="verse-plain-tag">الإملائي:</span>${escapeHtml(f.match.plainText)}</p>
        </div>
      `;

      fragment.appendChild(article);
    }

    dom.findingsList.appendChild(fragment);
  }

  function runScan(isManual = true) {
    if (!engine.ready) return;
    showEditorNotice('');

    const text = dom.editor.value;
    if (!text.trim()) {
      state.hasScanned = false;
      state.findings = [];
      dom.reportTiming.hidden = true;
      setReportView('initial');
      if (isManual) {
        showEditorNotice('أدخل نصًا عربيًا في المحرّر أو اختر أحد النصوص التجريبية قبل بدء الفحص.');
      }
      return;
    }

    const t0 = performance.now();
    const findings = scanText(text);
    const elapsed = Math.max(1, Math.round(performance.now() - t0));

    state.hasScanned = true;
    state.findings = findings;
    state.lastScanMs = elapsed;

    dom.reportTiming.textContent = `تم الفحص خلال ${elapsed} ملّي ثانية`;
    dom.reportTiming.hidden = false;

    if (findings.length === 0) {
      setReportView('empty');
      return;
    }

    // Reset filter to 'all' if current filter has zero matches
    if (
      state.activeFilter !== 'all' &&
      !findings.some((f) => f.status === state.activeFilter)
    ) {
      setActiveFilter('all');
    }

    setReportView('results');
    renderFindings();
  }

  function setActiveFilter(filterName) {
    state.activeFilter = filterName;
    dom.statTabs.forEach((tab) => {
      const selected = tab.dataset.filter === filterName;
      tab.classList.toggle('is-selected', selected);
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
    });
    if (state.findings.length > 0) {
      renderFindings();
    }
  }

  function applySingleFix(findingIndex) {
    const finding = state.findings.find((f) => f.index === findingIndex);
    if (!finding) return;

    const currentText = dom.editor.value;
    const replacement = buildReplacementText(
      finding,
      state.outputFormat,
      state.includeAttribution
    );

    const updated =
      currentText.slice(0, finding.replaceStart) +
      replacement +
      currentText.slice(finding.replaceEnd);

    dom.editor.value = updated;
    clearSampleSelection();
    updateEditorMeta();
    runScan(false);
  }

  function applyAllFixes() {
    if (state.findings.length === 0) return;

    let updated = dom.editor.value;
    // Apply from end to start so character offsets stay exact
    const sortedDesc = [...state.findings].sort((a, b) => b.replaceStart - a.replaceStart);

    for (const f of sortedDesc) {
      const replacement = buildReplacementText(
        f,
        state.outputFormat,
        state.includeAttribution
      );
      updated =
        updated.slice(0, f.replaceStart) +
        replacement +
        updated.slice(f.replaceEnd);
    }

    dom.editor.value = updated;
    clearSampleSelection();
    updateEditorMeta();
    runScan(false);
  }

  async function copyEditorText() {
    const text = dom.editor.value;
    if (!text.trim()) return;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        dom.editor.select();
        document.execCommand('copy');
      }

      dom.copyBtn.classList.add('is-copied');
      dom.copyBtnLabel.textContent = 'تم النسخ بنجاح';
      clearTimeout(state.copyTimer);
      state.copyTimer = setTimeout(() => {
        dom.copyBtn.classList.remove('is-copied');
        dom.copyBtnLabel.textContent = 'نسخ النص المصحّح';
      }, 2200);
    } catch {
      showEditorNotice('تعذّر النسخ تلقائيًا، يمكنك تحديد النص ونسخه يدويًا.');
    }
  }

  function loadSample(sampleKey) {
    const sampleText = SAMPLES[sampleKey];
    if (!sampleText) return;

    dom.editor.value = sampleText;
    dom.samplePills.forEach((btn) => {
      const active = btn.dataset.sample === sampleKey;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    showEditorNotice('');
    updateEditorMeta();
    setActiveFilter('all');
    if (engine.ready) {
      runScan(false);
    }
  }

  /* ========================================================================
     7. Data Loader & Event Listeners
     ======================================================================== */

  async function initQuranDatabase() {
    setReportView('loading');
    dom.indexStatus.dataset.state = 'loading';
    dom.indexStatusText.textContent = 'جارٍ تهيئة المصحف...';
    dom.scanBtn.disabled = true;

    try {
      const res = await fetch('./data/quran.json', { cache: 'force-cache' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const surahs = await res.json();
      if (!Array.isArray(surahs) || surahs.length < 114) {
        throw new Error('بنية ملف المصحف غير مكتملة.');
      }

      engine.build(surahs);

      dom.indexStatus.dataset.state = 'ready';
      dom.indexStatusText.textContent = `جاهز · ${engine.ayahs.length.toLocaleString('en-US')} آية`;
      dom.scanBtn.disabled = false;

      if (dom.editor.value.trim()) {
        runScan(false);
      } else {
        setReportView('initial');
      }
    } catch (err) {
      dom.indexStatus.dataset.state = 'error';
      dom.indexStatusText.textContent = 'تعذّر التحميل';
      dom.stateErrorDesc.innerHTML = `تعذّر تحميل الملف المحلي <code>data/quran.json</code> (${escapeHtml(err.message)}). تأكّد من تشغيل الصفحة عبر خادم HTTP محلي ثم أعد المحاولة.`;
      setReportView('error');
    }
  }

  function bindEvents() {
    dom.editor.addEventListener('input', () => {
      clearSampleSelection();
      showEditorNotice('');
      updateEditorMeta();

      if (state.autoScan && engine.ready) {
        clearTimeout(state.debounceTimer);
        state.debounceTimer = setTimeout(() => {
          if (dom.editor.value.trim()) {
            runScan(false);
          } else {
            state.findings = [];
            dom.reportTiming.hidden = true;
            setReportView('initial');
          }
        }, 280);
      }
    });

    dom.scanBtn.addEventListener('click', () => runScan(true));
    dom.copyBtn.addEventListener('click', copyEditorText);

    dom.clearBtn.addEventListener('click', () => {
      dom.editor.value = '';
      clearSampleSelection();
      showEditorNotice('');
      updateEditorMeta();
      state.findings = [];
      state.hasScanned = false;
      dom.reportTiming.hidden = true;
      setReportView(engine.ready ? 'initial' : 'loading');
      dom.editor.focus();
    });

    dom.autoScanToggle.addEventListener('click', () => {
      state.autoScan = !state.autoScan;
      dom.autoScanToggle.setAttribute('aria-pressed', state.autoScan ? 'true' : 'false');
      if (state.autoScan && dom.editor.value.trim() && engine.ready) {
        runScan(false);
      }
    });

    dom.samplePills.forEach((btn) => {
      btn.addEventListener('click', () => loadSample(btn.dataset.sample));
    });

    dom.quickTryBtn.addEventListener('click', () => loadSample('errors'));
    dom.retryLoadBtn.addEventListener('click', initQuranDatabase);

    dom.statTabs.forEach((tab) => {
      tab.addEventListener('click', () => setActiveFilter(tab.dataset.filter));
    });

    dom.formatBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.outputFormat = btn.dataset.format;
        dom.formatBtns.forEach((b) => {
          const active = b.dataset.format === state.outputFormat;
          b.classList.toggle('is-selected', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      });
    });

    dom.attributionToggle.addEventListener('click', () => {
      state.includeAttribution = !state.includeAttribution;
      dom.attributionToggle.classList.toggle('is-selected', state.includeAttribution);
      dom.attributionToggle.setAttribute('aria-pressed', state.includeAttribution ? 'true' : 'false');
    });

    dom.fixAllBtn.addEventListener('click', applyAllFixes);

    dom.findingsList.addEventListener('click', (ev) => {
      const btn = ev.target.closest('.btn-fix-one');
      if (!btn) return;
      const idx = Number(btn.dataset.fixIndex);
      if (!Number.isNaN(idx)) {
        applySingleFix(idx);
      }
    });
  }

  updateEditorMeta();
  bindEvents();
  initQuranDatabase();
})();
