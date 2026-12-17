(function () {
  'use strict';

  const SAMPLE_TEXTS = [
    "In today's fast-paced world, artificial intelligence plays a crucial role in transforming how teams collaborate. Furthermore, organizations can utilize these cutting-edge tools to streamline workflows and foster innovation. It is important to note that adopting new technology requires a comprehensive strategy, which ensures seamless integration across departments. Moreover, leveraging data-driven insights underscores the importance of continuous learning. In conclusion, companies that embark on this journey will build a robust foundation for future growth.",
    "In the ever-evolving landscape of remote work, maintaining clear communication is paramount. Additionally, managers must delve into new ways to support team morale without micromanaging. It is worth noting that flexible schedules do not automatically reduce productivity; however, they require clear expectations. Consequently, teams that utilize transparent check-ins often experience a myriad of benefits and stronger trust.",
    "Writing clearly is a pivotal skill in modern workplaces. Needless to say, overly formal language can create unnecessary distance between a writer and their audience. In order to connect with readers, it is important to note that simple, direct sentences are often more effective than a plethora of buzzwords. Ultimately, good writing is a testament to clear thinking."
  ];

  const inputEl = document.getElementById('inputText');
  const outputEl = document.getElementById('outputText');
  const inputStatsEl = document.getElementById('inputStats');
  const outputStatsEl = document.getElementById('outputStats');
  const inputScoreBadge = document.getElementById('inputScoreBadge');
  const outputScoreBadge = document.getElementById('outputScoreBadge');
  const changeSummaryEl = document.getElementById('changeSummary');

  const humanizeBtn = document.getElementById('humanizeBtn');
  const rephraseBtn = document.getElementById('rephraseBtn');
  const copyBtn = document.getElementById('copyBtn');
  const clearBtn = document.getElementById('clearBtn');
  const pasteBtn = document.getElementById('pasteBtn');
  const sampleBtn = document.getElementById('sampleBtn');
  const cleverToggleBtn = document.getElementById('cleverToggleBtn');
  const builtInView = document.getElementById('builtInView');
  const cleverView = document.getElementById('cleverView');
  const strengthSelect = document.getElementById('strengthSelect');
  const diffToggle = document.getElementById('diffToggle');
  const tonePills = Array.from(document.querySelectorAll('.pill[data-tone]'));

  let activeTone = 'natural';
  let variantCounter = 0;
  let sampleIndex = 0;
  let lastSource = '';
  let lastOutput = '';

  function countStats(text) {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = text.length;
    return `${words} ${words === 1 ? 'word' : 'words'} · ${chars} ${chars === 1 ? 'char' : 'chars'}`;
  }

  function updateScoreBadge(badgeEl, text) {
    if (!text || !text.trim()) {
      badgeEl.textContent = 'AI Pattern: —';
      badgeEl.className = 'badge badge-neutral';
      return;
    }
    const { score, label } = window.Humanizer.estimateAiScore(text);
    badgeEl.textContent = `AI Pattern: ${score}% (${label})`;
    const levelClass = label === 'High' ? 'badge-high' : label === 'Medium' ? 'badge-medium' : 'badge-low';
    badgeEl.className = `badge ${levelClass}`;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // Word-level LCS diff to highlight added/rephrased words in output
  function buildHighlightedOutput(source, target) {
    const srcWords = source.trim().split(/\s+/);
    const tgtTokens = target.split(/(\s+)/);
    const tgtWords = tgtTokens.filter((t) => t.trim().length > 0);

    // Guard for very long inputs so UI stays instant
    if (srcWords.length > 450 || tgtWords.length > 450) {
      return escapeHtml(target);
    }

    const m = srcWords.length;
    const n = tgtWords.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));

    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (srcWords[i].toLowerCase() === tgtWords[j].toLowerCase()) {
          dp[i][j] = dp[i + 1][j + 1] + 1;
        } else {
          dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
        }
      }
    }

    const matchedTgt = new Set();
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (srcWords[i].toLowerCase() === tgtWords[j].toLowerCase()) {
        matchedTgt.add(j);
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        i++;
      } else {
        j++;
      }
    }

    let wordIdx = 0;
    return tgtTokens
      .map((token) => {
        if (!token.trim()) return escapeHtml(token);
        const isMatched = matchedTgt.has(wordIdx);
        wordIdx++;
        return isMatched ? escapeHtml(token) : `<mark class="diff-added">${escapeHtml(token)}</mark>`;
      })
      .join('');
  }

  function renderOutput() {
    if (!lastOutput) {
      outputEl.classList.add('empty');
      outputEl.innerHTML = '<span class="placeholder-text">Your humanized text will appear here.</span>';
      outputStatsEl.textContent = '0 words · 0 chars';
      updateScoreBadge(outputScoreBadge, '');
      changeSummaryEl.textContent = '';
      copyBtn.disabled = true;
      rephraseBtn.disabled = true;
      return;
    }

    outputEl.classList.remove('empty');
    if (diffToggle.checked) {
      outputEl.innerHTML = buildHighlightedOutput(lastSource, lastOutput);
    } else {
      outputEl.textContent = lastOutput;
    }

    outputStatsEl.textContent = countStats(lastOutput);
    updateScoreBadge(outputScoreBadge, lastOutput);

    const before = window.Humanizer.estimateAiScore(lastSource).score;
    const after = window.Humanizer.estimateAiScore(lastOutput).score;
    const delta = before - after;
    changeSummaryEl.textContent = delta > 0 ? `AI pattern reduced by ${delta} pts` : 'Refined for natural flow';

    copyBtn.disabled = false;
    rephraseBtn.disabled = false;
  }

  function runHumanize(nextVariant) {
    const source = inputEl.value;
    if (!source.trim()) {
      lastSource = '';
      lastOutput = '';
      renderOutput();
      inputEl.focus();
      return;
    }

    if (nextVariant) {
      variantCounter += 1;
    } else {
      variantCounter = 0;
    }

    lastSource = source;
    lastOutput = window.Humanizer.humanize(source, {
      tone: activeTone,
      strength: strengthSelect.value,
      variant: variantCounter
    });

    renderOutput();
  }

  function updateInputUI() {
    const val = inputEl.value;
    inputStatsEl.textContent = countStats(val);
    updateScoreBadge(inputScoreBadge, val);
  }

  tonePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      tonePills.forEach((p) => {
        p.classList.remove('active');
        p.setAttribute('aria-checked', 'false');
      });
      pill.classList.add('active');
      pill.setAttribute('aria-checked', 'true');
      activeTone = pill.dataset.tone;
      if (inputEl.value.trim()) {
        runHumanize(false);
      }
    });
  });

  strengthSelect.addEventListener('change', () => {
    if (inputEl.value.trim()) {
      runHumanize(false);
    }
  });

  diffToggle.addEventListener('change', renderOutput);
  humanizeBtn.addEventListener('click', () => runHumanize(false));
  rephraseBtn.addEventListener('click', () => runHumanize(true));

  inputEl.addEventListener('input', updateInputUI);
  inputEl.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runHumanize(false);
    }
  });

  sampleBtn.addEventListener('click', () => {
    inputEl.value = SAMPLE_TEXTS[sampleIndex % SAMPLE_TEXTS.length];
    sampleIndex += 1;
    updateInputUI();
    runHumanize(false);
  });

  clearBtn.addEventListener('click', () => {
    inputEl.value = '';
    lastSource = '';
    lastOutput = '';
    updateInputUI();
    renderOutput();
    inputEl.focus();
  });

  pasteBtn.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        inputEl.value = text;
        updateInputUI();
        runHumanize(false);
      }
    } catch (_) {
      inputEl.focus();
    }
  });

  copyBtn.addEventListener('click', async () => {
    if (!lastOutput) return;
    try {
      await navigator.clipboard.writeText(lastOutput);
      const original = copyBtn.textContent;
      copyBtn.textContent = 'Copied!';
      setTimeout(() => {
        copyBtn.textContent = original;
      }, 1500);
    } catch (_) {
      copyBtn.textContent = 'Copy failed';
      setTimeout(() => {
        copyBtn.textContent = 'Copy';
      }, 1500);
    }
  });

  let showingClever = false;
  cleverToggleBtn.addEventListener('click', () => {
    showingClever = !showingClever;
    builtInView.hidden = showingClever;
    cleverView.classList.toggle('clever-hidden', !showingClever);
    sampleBtn.hidden = showingClever;
    cleverToggleBtn.textContent = showingClever ? 'Back to Standard UI' : 'Clever AI Widget';
  });

  updateInputUI();
  renderOutput();
})();
