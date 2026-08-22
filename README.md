# PromptPilot AI Assistant — Intelligence Orchestrator

PromptPilot is a full-stack prompt engineering, orchestration, and LLM benchmarking suite powered by native Gemini API integration and custom heuristic engines.

## Key Features

- **Prompt Engineering Studio**: Transforms brief ideas into structured, high-resilience prompts with role conditioning, constraint boundaries, and deterministic output schemas.
- **Direct Native Gemini API Integration**: Direct HTTPS requests to Google's Generative Language API (`/v1beta/models/...:generateContent`) with dual-mode authentication supporting both API keys (`x-goog-api-key`) and OAuth Bearer tokens (`Authorization: Bearer`).
- **Live Model Execution Sandbox**: Execute and benchmark prompts directly with live latency metrics, token consumption counts, and response previewing.
- **Optimization History Dashboard**: Filter, search, compare, favorite, and export your prompt optimization logs to CSV.
- **Template Library**: Reusable prompt scaffolds across Coding, Marketing, Business, Reasoning, and Data categories with interactive `{{variable}}` substitution.
- **Settings & Live Key Verification**: Live key validation via `/api/verify-key` against Google's model catalog with auto-saving to local storage.
- **Earth & Obsidian UI**: High-contrast, accessibility-compliant dark theme built with Tailwind CSS.

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Configuration
Create or update your `.env` file at the root of the project (note: use `.env`, not `.env.local`):

```env
# Google Gemini API Key
GEMINI_API_KEY="your_google_gemini_api_key_here"
```

*Note: You can also enter and verify your Google API Key directly inside the in-app **Settings & API Control** page.*

### 3. Start Development Server
```bash
npm run dev
```
The application will start on `http://localhost:3000`.

### 4. Build for Production
```bash
npm run build
npm start
```

## Backend API Endpoints

- `GET /api/health`: System health and active API key diagnostics.
- `POST /api/verify-key`: Authenticate and verify Google API keys against Google's endpoint.
- `POST /api/optimize`: Analyze and restructure raw prompts into production-grade LLM instructions.
- `POST /api/run-prompt`: Execute prompt against Gemini in a sandbox environment.
