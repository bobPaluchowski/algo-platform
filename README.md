# AlgoForge 🔥

A personal algorithm practice platform with AI-powered problem generation, hints, and code feedback.

## Features

- **Monaco Editor** — VS Code-grade editor with syntax highlighting
- **AI Problem Generation** — Gemini generates unique problems by topic & difficulty
- **Code Execution** — Run JavaScript and Python directly in the browser
- **AI Feedback** — Get detailed analysis of your solution (correctness, complexity, style)
- **Hints System** — 3-level progressive hints so you're never fully stuck
- **Concept Explainer** — Ask AI to explain any algorithm or data structure

## Quick Start

### 1. Get a free Gemini API key
Go to https://aistudio.google.com/app/apikey and create a key (free, no credit card).

### 2. Set up your environment
```bash
cp .env.example .env
# Edit .env and paste your Gemini API key
```

### 3. Run with Docker
```bash
docker compose up --build
```

Open http://localhost:3000

That's it. 🎉

## Without Docker (local Node.js)
```bash
npm install
cp .env.example .env   # add your key
node server.js
```

## Keyboard Shortcuts
- `Ctrl+Enter` / `Cmd+Enter` — Run code

## Supported Languages
- JavaScript (Node.js 20)
- Python 3

## Adding More Languages
1. Add the runtime to the `Dockerfile` (e.g. `RUN apk add --no-cache go`)
2. Add a runner entry in `server.js` under the `runners` object
3. Add the option to the `<select>` in `public/index.html`
