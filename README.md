# TaskFlow – Smart Student Task Manager

A dark, graphic-first student productivity SaaS built with **React 19, Vite, TypeScript (strict), Tailwind CSS v4, and `lucide-react`**.

## Key Highlights
- **Graphic-First Identity:** Custom dependency-free SVG illustrations (`StatMotif`, `HeroArt`, `EmptyArt`) with `useId()` gradient isolation, ambient dot grids, rotating orbit rings, priority-tinted card dot textures, and breathing blooms.
- **Hand-Written CSS Motion & Micro-Interactions:** Magnetic cursor-tracking `Add Task` button, count-up stat numbers (`useCountUp`), presence-driven modal/drawer/toast exit animations (`usePresence`), completion pop + pulse rings, and full `prefers-reduced-motion` support.
- **Deterministic Recommendation Engine (`src/lib/recommend.ts`):** Evaluates overdue urgency, deadline proximity, and priority weights (`high: +30`, `medium: +18`, `low: +8`) to surface your single best next task with a clear `"Why now:"` explanation.
- **Client-Side Persistence (`src/lib/storage.ts`):** Saves tasks in browser `localStorage` (`taskflow.tasks.v1`), seeds 9 realistic student tasks across 6 subjects relative to today on first visit, and safely handles corrupt JSON.
- **Single-File Production Build:** Bundled via `vite-plugin-singlefile`.

## Local Development

```bash
npm install
npm run dev
```

## Verification Commands

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```
