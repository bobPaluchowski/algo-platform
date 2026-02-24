// ─── State ───────────────────────────────────────────────────────────────────
let editor, currentProblem = null, hintLevel = 1;
const PROG_KEY = 'algoforge_progress';
const THEME_KEY = 'algoforge_theme';
const HISTORY_KEY = 'algoforge_history';

// ─── Theme — apply immediately before Monaco loads ────────────────────────────
(function () {
  const saved = localStorage.getItem(THEME_KEY) || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  document.getElementById('btn-theme').textContent = saved === 'dark' ? '🌙' : '☀️';
  if (saved === 'light') {
    document.getElementById('hljs-theme').href =
      'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github.min.css';
  }
})();

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('btn-theme').textContent = theme === 'dark' ? '🌙' : '☀️';
  document.getElementById('hljs-theme').href = theme === 'dark'
    ? 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css'
    : 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github.min.css';
  localStorage.setItem(THEME_KEY, theme);
  if (editor) setMonacoTheme(theme);
}

function setMonacoTheme(theme) {
  if (theme === 'light') {
    monaco.editor.defineTheme('af-light', {
      base: 'vs', inherit: true,
      rules: [
        { token: 'comment', foreground: '888899', fontStyle: 'italic' },
        { token: 'keyword', foreground: '5040d0' },
        { token: 'string', foreground: '1a9950' },
        { token: 'number', foreground: 'b08800' },
      ],
      colors: {
        'editor.background': '#f4f4f8',
        'editor.foreground': '#111118',
        'editor.lineHighlightBackground': '#ededf3',
        'editorCursor.foreground': '#b08800',
        'editor.selectionBackground': '#d0d0ee',
        'editorLineNumber.foreground': '#ccccdd',
        'editorLineNumber.activeForeground': '#88889a',
        'editorGutter.background': '#f4f4f8',
      }
    });
    monaco.editor.setTheme('af-light');
  } else {
    monaco.editor.setTheme('af-dark');
  }
}

document.getElementById('btn-theme').addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme');
  applyTheme(cur === 'dark' ? 'light' : 'dark');
});

// ─── Monaco Init ─────────────────────────────────────────────────────────────
function initEditor(lang = 'javascript') {
  const container = document.getElementById('monaco-container');
  container.style.flex = '1';
  container.style.minHeight = '0';
  if (editor) { monaco.editor.setModelLanguage(editor.getModel(), lang); return; }

  const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';

  monaco.editor.defineTheme('af-dark', {
    base: 'vs-dark', inherit: true,
    rules: [
      { token: 'comment', foreground: '555566', fontStyle: 'italic' },
      { token: 'keyword', foreground: '7c6aff' },
      { token: 'string', foreground: '3ddc84' },
      { token: 'number', foreground: 'f0c040' },
    ],
    colors: {
      'editor.background': '#0d0d0f',
      'editor.foreground': '#e8e8f0',
      'editor.lineHighlightBackground': '#141417',
      'editorCursor.foreground': '#f0c040',
      'editor.selectionBackground': '#2e2e50',
      'editorLineNumber.foreground': '#333340',
      'editorLineNumber.activeForeground': '#6b6b7a',
      'editorGutter.background': '#0d0d0f',
    }
  });

  editor = monaco.editor.create(container, {
    value: getStarterCode(lang),
    language: lang,
    theme: savedTheme === 'light' ? 'af-light' : 'af-dark',
    fontSize: 14,
    fontFamily: "'Space Mono', 'Cascadia Code', monospace",
    fontLigatures: true,
    lineNumbers: 'on',
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    wordWrap: 'on',
    automaticLayout: true,
    tabSize: 2,
    padding: { top: 16, bottom: 16 },
    smoothScrolling: true,
    cursorBlinking: 'smooth',
    renderLineHighlight: 'gutter',
  });

  if (savedTheme === 'light') setMonacoTheme('light');
}

function getStarterCode(lang) {
  if (lang === 'python') return `# Write your solution here\ndef solution():\n    pass\n\n# Test your solution\nprint(solution())`;
  return `// Write your solution here\nfunction solution() {\n  \n}\n\n// Test your solution\nconsole.log(solution());`;
}

function waitForMonaco() {
  if (typeof monaco !== 'undefined') initEditor(document.getElementById('sel-language').value);
  else setTimeout(waitForMonaco, 100);
}
waitForMonaco();

// ─── Progress ─────────────────────────────────────────────────────────────────
function loadProgress() {
  try { return JSON.parse(localStorage.getItem(PROG_KEY)) || { sessions: [] }; }
  catch { return { sessions: [] }; }
}
function saveProgress(data) { localStorage.setItem(PROG_KEY, JSON.stringify(data)); }

function recordSession(verdict) {
  if (!currentProblem) return;
  const data = loadProgress();
  data.sessions.unshift({
    title: currentProblem.title, topic: currentProblem.topic,
    difficulty: currentProblem.difficulty, verdict, ts: Date.now()
  });
  if (data.sessions.length > 200) data.sessions = data.sessions.slice(0, 200);
  saveProgress(data);
  renderProgress();
  toast(verdict === 'solved' ? '✓ Marked as solved!' : '✗ Marked as failed');
}

function timeAgo(ts) {
  const d = Date.now() - ts;
  if (d < 60000) return 'just now';
  if (d < 3600000) return Math.floor(d / 60000) + 'm ago';
  if (d < 86400000) return Math.floor(d / 3600000) + 'h ago';
  return Math.floor(d / 86400000) + 'd ago';
}

function renderProgress() {
  const { sessions = [] } = loadProgress();

  if (sessions.length === 0) {
    document.getElementById('progress-empty').style.display = 'flex';
    document.getElementById('progress-content').style.display = 'none';
    return;
  }
  document.getElementById('progress-empty').style.display = 'none';
  document.getElementById('progress-content').style.display = 'flex';

  const solved = sessions.filter(s => s.verdict === 'solved');
  const failed = sessions.filter(s => s.verdict === 'failed');
  let streak = 0;
  for (const s of sessions) { if (s.verdict === 'solved') streak++; else break; }

  document.getElementById('prog-solved').textContent = solved.length;
  document.getElementById('prog-failed').textContent = failed.length;
  document.getElementById('prog-streak').textContent = streak;

  // Difficulty bars (solved only)
  const byDiff = { easy: 0, medium: 0, hard: 0 };
  solved.forEach(s => { if (s.difficulty in byDiff) byDiff[s.difficulty]++; });
  const maxD = Math.max(1, ...Object.values(byDiff));
  ['easy', 'medium', 'hard'].forEach(d => {
    document.getElementById(`bar-${d}`).style.width = (byDiff[d] / maxD * 100) + '%';
    document.getElementById(`cnt-${d}`).textContent = byDiff[d];
  });

  // Topics
  const topicMap = {};
  sessions.forEach(s => {
    if (!topicMap[s.topic]) topicMap[s.topic] = { solved: 0, failed: 0 };
    topicMap[s.topic][s.verdict]++;
  });
  const topics = Object.entries(topicMap).sort((a, b) => (b[1].solved + b[1].failed) - (a[1].solved + a[1].failed));
  const dotColors = ['var(--accent)', 'var(--accent2)', 'var(--green)', 'var(--red)', 'var(--muted)'];
  document.getElementById('topic-list').innerHTML = topics.slice(0, 8).map(([t, c], i) => {
    const total = c.solved + c.failed;
    const rate = Math.round(c.solved / total * 100);
    return `<div class="topic-row">
      <div class="topic-dot" style="background:${dotColors[i % dotColors.length]}"></div>
      <span class="topic-row-name">${t}</span>
      <span class="topic-row-count">${c.solved}/${total} · ${rate}%</span>
    </div>`;
  }).join('');

  // Weak spots
  const weak = topics.filter(([, c]) => c.solved + c.failed >= 2 && c.solved / (c.solved + c.failed) < 0.5);
  const ws = document.getElementById('weak-section');
  if (weak.length) {
    ws.style.display = 'block';
    document.getElementById('weak-list').innerHTML = weak.map(([t, c]) => {
      const total = c.solved + c.failed;
      return `<div class="weak-item"><span class="wi">↓</span><span>${t} — ${Math.round(c.solved / total * 100)}% success (${total} attempts)</span></div>`;
    }).join('');
  } else {
    ws.style.display = 'none';
  }

  // Recent sessions
  document.getElementById('session-list').innerHTML = sessions.slice(0, 10).map(s => `
    <div class="session-row">
      <span class="s-title" title="${s.title}">${s.title}</span>
      <span class="s-badge ${s.verdict}">${s.verdict}</span>
      <span class="s-meta">${timeAgo(s.ts)}</span>
    </div>
  `).join('');
}

// ─── History ──────────────────────────────────────────────────────────────────
function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; }
  catch { return []; }
}
function saveHistory(history) { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); }

function addToHistory(problem) {
  let history = loadHistory();
  // Remove if already exists with same title to avoid duplicates
  history = history.filter(p => p.title !== problem.title);
  history.unshift({ ...problem, ts: Date.now() });
  if (history.length > 50) history = history.slice(0, 50);
  saveHistory(history);
  renderHistory();
}

function renderHistory() {
  const history = loadHistory();
  const list = document.getElementById('history-list');
  const empty = document.getElementById('history-empty');

  if (!list || !empty) return;

  if (history.length === 0) {
    list.style.display = 'none';
    empty.style.display = 'flex';
    return;
  }

  empty.style.display = 'none';
  list.style.display = 'flex';
  list.innerHTML = history.map((p, idx) => `
    <div class="history-item" data-idx="${idx}">
      <div class="history-item-header">
        <span class="history-item-title">${p.title}</span>
        <button class="btn-delete-history" data-idx="${idx}" title="Delete session">✕</button>
      </div>
      <div class="history-item-meta">
        <span class="badge badge-${p.difficulty}">${p.difficulty}</span>
        <span class="history-item-topic">${p.topic}</span>
        <span>${timeAgo(p.ts)}</span>
      </div>
    </div>
  `).join('');

  // Add click listeners to items
  list.querySelectorAll('.history-item').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.btn-delete-history')) {
        const idx = parseInt(e.target.dataset.idx);
        deleteHistoryItem(idx);
        e.stopPropagation();
        return;
      }
      const idx = parseInt(el.dataset.idx);
      loadProblemFromHistory(history[idx]);
    });
  });
}

function deleteHistoryItem(idx) {
  const history = loadHistory();
  history.splice(idx, 1);
  saveHistory(history);
  renderHistory();
  toast('History item deleted');
}

function loadProblemFromHistory(p) {
  currentProblem = p;
  hintLevel = 1;
  renderProblem(p);
  if (editor && p.starter_code) editor.setValue(p.starter_code);

  // Switch to problem panel view if needed (scrolling)
  document.getElementById('panel-problem').scrollIntoView({ behavior: 'smooth' });

  // Switch back to feedback tab
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelector('[data-tab="feedback"]').classList.add('active');
  document.getElementById('tab-feedback').classList.add('active');

  toast('Loaded problem: ' + p.title);
}

document.getElementById('btn-clear-history').addEventListener('click', () => {
  if (!confirm('Clear all problem history?')) return;
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
  toast('History cleared');
});

document.getElementById('btn-mark-solved').addEventListener('click', () => recordSession('solved'));
document.getElementById('btn-mark-failed').addEventListener('click', () => recordSession('failed'));

document.getElementById('btn-clear-progress').addEventListener('click', () => {
  if (!confirm('Clear all progress history?')) return;
  localStorage.removeItem(PROG_KEY);
  renderProgress();
  toast('Progress cleared');
});

document.getElementById('btn-ai-analysis').addEventListener('click', async () => {
  const { sessions = [] } = loadProgress();
  if (!sessions.length) { toast('No sessions yet!', true); return; }

  // Switch to feedback tab
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelector('[data-tab="feedback"]').classList.add('active');
  document.getElementById('tab-feedback').classList.add('active');

  const fb = document.getElementById('feedback-body');
  fb.innerHTML = '<div style="display:flex;align-items:center;gap:10px;padding:16px;color:var(--muted)"><div class="spinner"></div> Analyzing your progress…</div>';

  const topicMap = {};
  sessions.forEach(s => {
    if (!topicMap[s.topic]) topicMap[s.topic] = { solved: 0, failed: 0 };
    topicMap[s.topic][s.verdict]++;
  });

  const summary = {
    total: sessions.length,
    solved: sessions.filter(s => s.verdict === 'solved').length,
    failed: sessions.filter(s => s.verdict === 'failed').length,
    topics: topicMap
  };

  try {
    const res = await fetch('/api/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        concept: 'personalized algorithm practice analysis',
        context: `My practice stats: ${JSON.stringify(summary)}. 
Give me a personalized coach analysis: strengths, weaknesses, which topics/difficulty to focus on next, and a concrete 1-week study plan. Use markdown with clear headers.`
      })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    renderMarkdown(fb, data.explanation);
  } catch (err) {
    fb.innerHTML = `<p style="color:var(--red)">Error: ${err.message}</p>`;
  }
});

// ─── Helpers ─────────────────────────────────────────────────────────────────
function toast(msg, isErr = false) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'show' + (isErr ? ' err' : '');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.className = '', 3000);
}

function renderMarkdown(el, md) {
  el.innerHTML = marked.parse(md);
  el.querySelectorAll('pre code').forEach(b => hljs.highlightElement(b));
}

function setOutput(text, isErr = false) {
  document.getElementById('output-content').textContent = text;
  document.getElementById('output-content').className = isErr ? 'error' : '';
  document.getElementById('status-dot').className = 'status-dot ' + (isErr ? 'err' : 'ok');
}

function showSpinner(id, show) {
  document.getElementById(id).style.display = show ? 'inline-block' : 'none';
}

// ─── Language switch ──────────────────────────────────────────────────────────
document.getElementById('sel-language').addEventListener('change', e => {
  const lang = e.target.value;
  document.getElementById('lang-badge').textContent = lang;
  if (editor) monaco.editor.setModelLanguage(editor.getModel(), lang);
  if (!currentProblem) editor.setValue(getStarterCode(lang));
});

// ─── Generate problem ─────────────────────────────────────────────────────────
document.getElementById('btn-generate').addEventListener('click', async () => {
  const difficulty = document.getElementById('sel-difficulty').value;
  const topic = document.getElementById('sel-topic').value;
  const language = document.getElementById('sel-language').value;

  document.getElementById('empty-problem').style.display = 'none';
  document.getElementById('problem-content').style.display = 'none';
  document.getElementById('gen-overlay').classList.add('show');

  try {
    const res = await fetch('/api/problem/generate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ difficulty, topic, language })
    });
    const problem = await res.json();
    if (problem.error) throw new Error(problem.error);

    currentProblem = problem;
    hintLevel = 1;
    addToHistory(problem);
    renderProblem(problem);
    if (editor && problem.starter_code) editor.setValue(problem.starter_code);

    setOutput('// Run your code to see output here');
    document.getElementById('status-dot').className = 'status-dot';
    document.getElementById('feedback-body').innerHTML =
      `<div class="empty-state"><div class="icon">🤖</div><p>Run your code and click "Get Feedback" for an AI review.</p></div>`;
  } catch (err) {
    toast('Failed to generate problem: ' + err.message, true);
    document.getElementById('empty-problem').style.display = 'flex';
  } finally {
    document.getElementById('gen-overlay').classList.remove('show');
  }
});

function renderProblem(p) {
  document.getElementById('problem-title').textContent = p.title;
  document.getElementById('problem-badges').innerHTML =
    `<span class="badge badge-${p.difficulty}">${p.difficulty}</span><span class="badge badge-topic">${p.topic}</span>`;
  document.getElementById('problem-desc').textContent = p.description;
  document.getElementById('problem-examples').innerHTML = (p.examples || []).map(ex => `
    <div class="example-block">
      <div><strong style="font-size:11px;color:var(--muted)">Input:</strong> <code>${ex.input}</code></div>
      <div><strong style="font-size:11px;color:var(--muted)">Output:</strong> <code>${ex.output}</code></div>
      ${ex.explanation ? `<div class="exp-label">→ ${ex.explanation}</div>` : ''}
    </div>`).join('');
  document.getElementById('problem-constraints').innerHTML = (p.constraints || []).map(c => `<li>${c}</li>`).join('');
  document.getElementById('verdict-row').style.display = 'flex';
  document.getElementById('problem-content').style.display = 'block';
}

// ─── Run code ─────────────────────────────────────────────────────────────────
document.getElementById('btn-run').addEventListener('click', runCode);
async function runCode() {
  if (!editor) return;
  const btn = document.getElementById('btn-run');
  btn.disabled = true;
  showSpinner('run-spinner', true);
  setOutput('Running…');
  try {
    const res = await fetch('/api/run', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: editor.getValue(), language: document.getElementById('sel-language').value })
    });
    const data = await res.json();
    if (data.error) setOutput(data.error, true);
    else setOutput(data.output || '(no output)');
  } catch (err) {
    setOutput('Server error: ' + err.message, true);
  } finally {
    btn.disabled = false;
    showSpinner('run-spinner', false);
  }
}

// ─── Feedback ─────────────────────────────────────────────────────────────────
document.getElementById('btn-feedback').addEventListener('click', async () => {
  if (!currentProblem) { toast('Generate a problem first!', true); return; }
  const fb = document.getElementById('feedback-body');
  fb.innerHTML = '<div style="display:flex;align-items:center;gap:10px;padding:16px;color:var(--muted)"><div class="spinner"></div> Analyzing…</div>';
  showSpinner('feedback-spinner', true);
  try {
    const res = await fetch('/api/feedback', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problem: currentProblem,
        code: editor.getValue(),
        output: document.getElementById('output-content').textContent
      })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    renderMarkdown(fb, data.feedback);
  } catch (err) {
    fb.innerHTML = `<p style="color:var(--red)">Error: ${err.message}</p>`;
  } finally {
    showSpinner('feedback-spinner', false);
  }
});

// ─── Hint ─────────────────────────────────────────────────────────────────────
document.getElementById('btn-hint').addEventListener('click', async () => {
  if (!currentProblem) { toast('Generate a problem first!', true); return; }
  const fb = document.getElementById('feedback-body');
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelector('[data-tab="feedback"]').classList.add('active');
  document.getElementById('tab-feedback').classList.add('active');
  fb.innerHTML = `<div style="display:flex;align-items:center;gap:10px;padding:16px;color:var(--muted)"><div class="spinner"></div> Getting hint ${hintLevel}/3…</div>`;
  try {
    const res = await fetch('/api/hint', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ problem: currentProblem, code: editor?.getValue() || '', hintLevel })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    renderMarkdown(fb, `**Hint ${hintLevel}/3**\n\n${data.hint}`);
    if (hintLevel < 3) hintLevel++;
  } catch (err) {
    fb.innerHTML = `<p style="color:var(--red)">Error: ${err.message}</p>`;
  }
});

// ─── Explain ─────────────────────────────────────────────────────────────────
document.getElementById('btn-explain').addEventListener('click', explainConcept);
document.getElementById('explain-input').addEventListener('keydown', e => { if (e.key === 'Enter') explainConcept(); });
async function explainConcept() {
  const input = document.getElementById('explain-input');
  const concept = input.value.trim();
  if (!concept) return;
  const eb = document.getElementById('explain-body');
  eb.innerHTML = '<div style="display:flex;align-items:center;gap:10px;padding:16px;color:var(--muted)"><div class="spinner"></div> Explaining…</div>';
  showSpinner('explain-spinner', true);
  try {
    const res = await fetch('/api/explain', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ concept, context: currentProblem?.topic || '' })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    renderMarkdown(eb, data.explanation);
    input.value = '';
  } catch (err) {
    eb.innerHTML = `<p style="color:var(--red)">Error: ${err.message}</p>`;
  } finally {
    showSpinner('explain-spinner', false);
  }
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    if (btn.dataset.tab === 'progress') renderProgress();
    if (btn.dataset.tab === 'history') renderHistory();
  });
});

// ─── Reset ────────────────────────────────────────────────────────────────────
document.getElementById('btn-reset').addEventListener('click', () => {
  if (!editor) return;
  editor.setValue(currentProblem?.starter_code || getStarterCode(document.getElementById('sel-language').value));
  setOutput('// Run your code to see output here');
  document.getElementById('status-dot').className = 'status-dot';
  toast('Editor reset');
});

// ─── Keyboard shortcuts ───────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runCode(); }
});

// ─── Timer / Stopwatch ───────────────────────────────────────────────────────
const timerState = {
  mode: 'stopwatch',   // 'stopwatch' | 'countdown'
  running: false,
  elapsed: 0,          // ms elapsed (stopwatch)
  remaining: 900,      // secs remaining (countdown)
  countdownTarget: 900,// selected countdown duration
  startedAt: null,
  interval: null,
};

// Toggle dropdown
document.getElementById('btn-timer').addEventListener('click', (e) => {
  e.stopPropagation();
  document.getElementById('timer-dropdown').classList.toggle('open');
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('#timer-dropdown') && !e.target.closest('#btn-timer')) {
    document.getElementById('timer-dropdown').classList.remove('open');
  }
});

// Mode cards
document.querySelectorAll('.mode-card').forEach(card => {
  card.addEventListener('click', () => {
    if (timerState.running) return; // don't switch while running
    document.querySelectorAll('.mode-card').forEach(c => c.classList.remove('active'));
    card.classList.add('active');
    timerState.mode = card.dataset.mode;
    const presets = document.getElementById('timer-presets');
    presets.style.display = timerState.mode === 'countdown' ? 'flex' : 'none';
    timerReset();
  });
});

// Preset chips
document.querySelectorAll('.preset-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    if (timerState.running) return;
    document.querySelectorAll('.preset-chip').forEach(c => c.classList.remove('selected'));
    chip.classList.add('selected');
    timerState.countdownTarget = parseInt(chip.dataset.secs);
    timerState.remaining = timerState.countdownTarget;
    updateTimerDisplay();
  });
});

// Start / Pause
document.getElementById('tc-start').addEventListener('click', () => {
  if (timerState.running) timerPause();
  else timerStart();
});

// Reset
document.getElementById('tc-reset').addEventListener('click', timerReset);

function timerStart() {
  timerState.running = true;
  timerState.startedAt = Date.now();
  timerState.interval = setInterval(timerTick, 100);
  document.getElementById('tc-start').textContent = '⏸ Pause';
  document.getElementById('tc-start').className = 'tc-btn pause';
  updateTimerDisplay();
}

function timerPause() {
  timerState.running = false;
  clearInterval(timerState.interval);
  document.getElementById('tc-start').textContent = '▶ Resume';
  document.getElementById('tc-start').className = 'tc-btn start';
}

function timerReset() {
  timerState.running = false;
  clearInterval(timerState.interval);
  timerState.elapsed = 0;
  timerState.remaining = timerState.countdownTarget;
  document.getElementById('tc-start').textContent = '▶ Start';
  document.getElementById('tc-start').className = 'tc-btn start';
  updateTimerDisplay();
}

function timerTick() {
  const now = Date.now();
  const delta = now - timerState.startedAt;
  timerState.startedAt = now;

  if (timerState.mode === 'stopwatch') {
    timerState.elapsed += delta;
  } else {
    timerState.remaining -= delta / 1000;
    if (timerState.remaining <= 0) {
      timerState.remaining = 0;
      timerPause();
      updateTimerDisplay();
      // Flash notification
      toast("⏰ Time's up!", false);
      // Briefly flash the header button red
      document.getElementById('btn-timer').classList.add('warning');
      setTimeout(() => document.getElementById('btn-timer').classList.remove('warning'), 4000);
      return;
    }
  }
  updateTimerDisplay();
}

function formatTime(totalMs, isCountdown = false) {
  let secs = isCountdown
    ? Math.ceil(totalMs)
    : Math.floor(totalMs / 1000);
  const h = Math.floor(secs / 3600);
  secs %= 3600;
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateTimerDisplay() {
  const isCountdown = timerState.mode === 'countdown';
  const timeStr = isCountdown
    ? formatTime(timerState.remaining, true)
    : formatTime(timerState.elapsed);

  const bigDisplay = document.getElementById('td-time');
  const headerDisplay = document.getElementById('timer-display-header');
  const headerBtn = document.getElementById('btn-timer');

  bigDisplay.textContent = timeStr;
  headerDisplay.textContent = timeStr;

  // Colour states
  const warning = isCountdown && timerState.remaining <= 60 && timerState.running;
  const running = timerState.running;

  bigDisplay.className = 'td-time' + (warning ? ' warning' : running ? ' running' : '');
  headerBtn.className = 'timer-btn' + (warning ? ' warning' : running ? ' running' : '');
}

// ─── Resize Logic ────────────────────────────────────────────────────────────
const resizer1 = document.getElementById('resizer-1');
const resizer2 = document.getElementById('resizer-2');
const workspace = document.getElementById('workspace');
const panelProblem = document.getElementById('panel-problem');
const panelEditor = document.getElementById('panel-editor');
const panelAI = document.getElementById('panel-ai');

function initResizing() {
  const savedColumns = localStorage.getItem('algoforge_layout');
  if (savedColumns) workspace.style.gridTemplateColumns = savedColumns;

  let activeResizer = null;
  let startX, startWidthProblem, startWidthAI; // Track the AI panel instead of Editor

  const onMouseDown = (e) => {
    activeResizer = e.target;
    activeResizer.classList.add('active');
    startX = e.clientX;

    const rectP = panelProblem.getBoundingClientRect();
    const rectAI = panelAI.getBoundingClientRect(); // Get right panel width
    startWidthProblem = rectP.width;
    startWidthAI = rectAI.width;

    document.body.style.cursor = 'col-resize';
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    document.body.style.userSelect = 'none';
  };

  const onMouseMove = (e) => {
    if (!activeResizer) return;

    const deltaX = e.clientX - startX;
    const workspaceRect = workspace.getBoundingClientRect();

    let columns = workspace.style.gridTemplateColumns ? workspace.style.gridTemplateColumns.split(' ') : [];

    // Fallback: Left is pixels, Middle is 1fr, Right is pixels
    if (columns.length !== 5) {
      columns = [startWidthProblem + 'px', '4px', '1fr', '4px', startWidthAI + 'px'];
    }

    if (activeResizer.id === 'resizer-1') {
      // Dragging left resizer changes the left panel (index 0)
      const newWidth = Math.max(200, Math.min(startWidthProblem + deltaX, workspaceRect.width - startWidthAI - 100));
      columns[0] = newWidth + 'px';
    } else if (activeResizer.id === 'resizer-2') {
      // Dragging right resizer changes the right panel (index 4)
      // Moving right (positive deltaX) means the right panel gets smaller, so we subtract
      const newWidth = Math.max(250, Math.min(startWidthAI - deltaX, workspaceRect.width - startWidthProblem - 100));
      columns[4] = newWidth + 'px';
    }

    // Force middle panel to always be '1fr'
    columns[2] = '1fr';

    workspace.style.gridTemplateColumns = columns.join(' ');
  };

  const onMouseUp = () => {
    if (activeResizer) {
      activeResizer.classList.remove('active');
      localStorage.setItem('algoforge_layout', workspace.style.gridTemplateColumns);
    }
    activeResizer = null;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);
    if (editor) editor.layout(); // Tell Monaco to resize
  };

  resizer1.addEventListener('mousedown', onMouseDown);
  resizer2.addEventListener('mousedown', onMouseDown);
}

// ─── Settings Logic ──────────────────────────────────────────────────────────
const SETTINGS_KEY = 'algoforge_settings';
const btnSettings = document.getElementById('btn-settings');
const settingsDropdown = document.getElementById('settings-dropdown');
const rangeUIFont = document.getElementById('range-ui-font');
const rangeEditorFont = document.getElementById('range-editor-font');
const valUIFont = document.getElementById('val-ui-font');
const valEditorFont = document.getElementById('val-editor-font');

function initSettings() {
  const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{"uiFontSize": 14, "editorFontSize": 14}');

  const applySettings = (settings) => {
    document.documentElement.style.setProperty('--ui-font-size', settings.uiFontSize + 'px');
    document.documentElement.style.setProperty('--editor-font-size', settings.editorFontSize + 'px');
    valUIFont.textContent = settings.uiFontSize + 'px';
    valEditorFont.textContent = settings.editorFontSize + 'px';
    rangeUIFont.value = settings.uiFontSize;
    rangeEditorFont.value = settings.editorFontSize;
    if (editor) editor.updateOptions({ fontSize: settings.editorFontSize });
  };

  applySettings(saved);

  btnSettings.addEventListener('click', (e) => {
    e.stopPropagation();
    settingsDropdown.classList.toggle('open');
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#settings-dropdown') && !e.target.closest('#btn-settings')) {
      settingsDropdown.classList.remove('open');
    }
  });

  rangeUIFont.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{"uiFontSize": 14, "editorFontSize": 14}');
    s.uiFontSize = val;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    applySettings(s);
  });

  rangeEditorFont.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{"uiFontSize": 14, "editorFontSize": 14}');
    s.editorFontSize = val;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    applySettings(s);
  });
}

// ─── Init ─────────────────────────────────────────────────────────────────────
initResizing();
initSettings();
renderProgress();
renderHistory();
