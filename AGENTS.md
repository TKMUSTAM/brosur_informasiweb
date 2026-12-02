# AGENTS.md — Informasi (Landing Page Portal)

## Project Overview
Public landing page and information portal for TK Al-Mustam built with Vite, React 19, and TailwindCSS v4.

## Setup & Commands
- **Install**: `npm install`
- **Dev Server**: `npm run dev`
- **Build**: `npm run build` (`tsc -b && vite build`)
- **Lint**: `npm run lint` (`oxlint`)
- **Preview**: `npm run preview`

## Conventions
- Client-side routing with `react-router-dom` v7 (`src/App.tsx`).
- Component folder structure (`src/components/`):
  - `layout/`: App shell & navigation (`Layout`, `Navbar`, `Footer`, `Logo`, `MobileCTA`, `PageHeader`, `PageLoader`, `ScrollToTop`, `SearchOverlay`).
  - `ui/`: Shared UI elements (`Buttons`, `Icon`, `Reveal`, `SectionHeading`, `CTASection`, `BrochurePopup`).
  - `cards/`, `chat/`, `forms/`, `icons/`, `illustrations/`: Feature-specific UI modules.
- Public PPDB & CMS integration: `neon.ts`, `ppdb-api.ts` (keep at repo root for Neon Functions), `src/lib/ppdbApi.ts`, `src/context/CMSContext.tsx`, `src/context/cmsStore.ts`.
- AI Chatbot & static server: `server/index.mjs`, `server/knowledge.mjs`, `src/components/chat/ChatWidget.tsx`, `src/lib/aiChat.ts`, `src/lib/chatEngine.ts`.
- Icons: `lucide-react` & `react-icons`.
- Always run `npm run lint` and verify `npm run build` before finishing changes.
