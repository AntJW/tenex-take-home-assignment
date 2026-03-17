# Drive Agent

Sign in with Google and chat with an AI agent about the contents of a Google Drive folder. The frontend loads a folder or file by URL and streams assistant responses over SSE.

![App architecture](docs/images/architecture.png)

## Prerequisites

- **Node.js** (v18+)
- **API server** running (e.g. at `http://127.0.0.1:5000`, as configured in `vite.config.ts`)

## Setup

1. Clone the repo and install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and set your Google OAuth client ID:

   ```bash
   cp .env.example .env
   ```

   Add `VITE_GOOGLE_CLIENT_ID=<your-client-id>` to `.env`.

## Running the app

With the API server running, start the dev server:

```bash
npm run dev
```

Open the URL shown in the terminal (e.g. `http://localhost:5173`). Sign in with Google, paste a Google Drive folder link, click **Load**, then ask questions about the files.

---

## Scripts

| Command           | Description                |
|-------------------|----------------------------|
| `npm run dev`      | Start Vite dev server      |
| `npm run build`    | Type-check and production build |
| `npm run preview`  | Preview production build   |
| `npm run lint`     | Run ESLint                 |
| `npm run test`     | Run unit tests (Vitest)    |
| `npm run test:watch` | Run tests in watch mode  |

---

## Project structure

| Path | Purpose |
|------|---------|
| `src/types/` | Shared TypeScript types (auth, drive agent) |
| `src/constants/` | Route paths, API endpoints, citation regexes |
| `src/api/` | API client: `driveAgentApi` (load folder, streaming chat), `authApi` (Google userinfo) |
| `src/utils/` | Helpers (e.g. `getErrorMessage`, `isAbortError`) |
| `src/hooks/` | `useDriveFolder`, `useAgentChat` (testable, API-agnostic) |
| `src/components/chat/` | Citation, FormattedMessage, MessageBubble, TypingIndicator |
| `src/components/drive/` | AgentHeader, FolderBar, FileList, ErrorBar, ChatInputBar |
| `src/pages/` | Sign-in and Drive Agent pages |
| `src/context/` | Auth (user, token, login/logout) |

Tests live beside source: `*.test.ts` / `*.test.tsx`. Run `npm run lint`, `npm run test`, and `npm run build` to verify.
