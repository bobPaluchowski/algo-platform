require('dotenv').config();
const express = require('express');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const app = express();
app.use(express.json());
app.use(express.static('public'));

// Gemini setup — using @google/genai SDK (v1beta, supports current free-tier models)
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = 'gemini-3-flash-preview'; // latest default model

const SYSTEM_PROMPT = `You are an expert algorithm and data structures coach. 
You help developers practice coding through well-crafted problems.
When generating problems, always respond with valid JSON only (no markdown, no backticks).
When giving feedback or explanations, respond in clear markdown.
Keep problems focused, solvable in under 1 hour, and educational.`;

async function gemini(prompt) {
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { systemInstruction: SYSTEM_PROMPT }
  });
  return response.text;
}

// ─── Code Execution ───────────────────────────────────────────────────────────

app.post('/api/run', (req, res) => {
  const { code, language = 'javascript' } = req.body;
  if (!code) return res.json({ error: 'No code provided' });

  const tmpDir = '/tmp/algo_exec';
  fs.mkdirSync(tmpDir, { recursive: true });

  const runners = {
    javascript: {
      file: path.join(tmpDir, 'solution.js'),
      cmd: (f) => `node --max-old-space-size=64 "${f}"`
    },
    python: {
      file: path.join(tmpDir, 'solution.py'),
      cmd: (f) => `python3 "${f}"`
    }
  };

  const runner = runners[language];
  if (!runner) return res.json({ error: `Language '${language}' not supported` });

  fs.writeFileSync(runner.file, code);

  exec(runner.cmd(runner.file), { timeout: 5000, maxBuffer: 1024 * 512 }, (err, stdout, stderr) => {
    if (err && err.killed) return res.json({ output: '', error: 'Execution timed out (5s limit)' });
    res.json({
      output: stdout || '',
      error: stderr || (err ? err.message : '')
    });
  });
});

// ─── Gemini: Generate Problem ─────────────────────────────────────────────────

app.post('/api/problem/generate', async (req, res) => {
  const { difficulty = 'medium', topic = 'arrays', language = 'javascript' } = req.body;

  const prompt = `Generate an algorithm problem with these specs:
- Difficulty: ${difficulty}
- Topic: ${topic}  
- Language: ${language}

Respond ONLY with this exact JSON structure, no markdown, no backticks:
{
  "title": "Problem title",
  "difficulty": "${difficulty}",
  "topic": "${topic}",
  "description": "Full problem description with context",
  "examples": [
    { "input": "example input", "output": "expected output", "explanation": "why" }
  ],
  "constraints": ["constraint 1", "constraint 2"],
  "starter_code": "// starter code with function signature for ${language}",
  "hints": ["hint 1", "hint 2"]
}`;

  try {
    const text = (await gemini(prompt)).trim();
    const clean = text.replace(/```json|```/g, '').trim();
    const problem = JSON.parse(clean);
    res.json(problem);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate problem: ' + err.message });
  }
});

// ─── Gemini: Get Feedback ─────────────────────────────────────────────────────

app.post('/api/feedback', async (req, res) => {
  const { problem, code, output, language = 'javascript' } = req.body;

  const prompt = `A developer is practicing algorithms. Review their solution.

PROBLEM:
${problem.title}
${problem.description}

THEIR ${language.toUpperCase()} SOLUTION:
\`\`\`${language}
${code}
\`\`\`

EXECUTION OUTPUT:
${output || '(no output)'}

Provide feedback covering:
1. **Correctness** — does it solve the problem? any edge cases missed?
2. **Time Complexity** — Big O analysis
3. **Space Complexity** — Big O analysis  
4. **Code Quality** — readability, naming, structure
5. **Improvement Tips** — what could be better or more optimal?

Be encouraging but honest. Use markdown formatting.`;

  try {
    const text = await gemini(prompt);
    res.json({ feedback: text });
  } catch (err) {
    res.status(500).json({ error: 'Failed to get feedback: ' + err.message });
  }
});

// ─── Gemini: Explain Concept ──────────────────────────────────────────────────

app.post('/api/explain', async (req, res) => {
  const { concept, context } = req.body;

  const prompt = `Explain "${concept}" clearly for a developer practicing algorithms.
${context ? `Context: ${context}` : ''}

Cover: what it is, when to use it, time/space complexity, a simple example.
Use markdown. Keep it practical and concise.`;

  try {
    const text = await gemini(prompt);
    res.json({ explanation: text });
  } catch (err) {
    res.status(500).json({ error: 'Failed to explain: ' + err.message });
  }
});

// ─── Gemini: Get Hint ─────────────────────────────────────────────────────────

app.post('/api/hint', async (req, res) => {
  const { problem, code, hintLevel = 1 } = req.body;

  const levels = {
    1: 'Give a subtle directional hint without revealing the approach',
    2: 'Suggest the general algorithm or data structure to use',
    3: 'Give a more concrete hint about the implementation'
  };

  const prompt = `The developer is stuck on this problem:

${problem.title}: ${problem.description}

Their current code:
\`\`\`
${code || '(empty)'}
\`\`\`

Hint level ${hintLevel}/3: ${levels[hintLevel]}
Keep it brief (2-3 sentences max). Don't give away the full solution.`;

  try {
    const text = await gemini(prompt);
    res.json({ hint: text });
  } catch (err) {
    res.status(500).json({ error: 'Failed to get hint: ' + err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Algo Platform running on http://localhost:${PORT}`));
