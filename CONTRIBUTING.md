# Contributing to Pomodoro Tool - Melikşah

Thank you for your interest in contributing to **Pomodoro Tool & Focus Tracker - Melikşah** (`focus`)! Every improvement—from bug fixes and UI refinements to new translations—is appreciated.

## Getting Started

1. Fork the repository and clone your fork:
   ```bash
   git clone https://github.com/<your-username>/focus.git
   cd focus
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## Before Submitting a Pull Request

Run all checks locally and make sure they pass without errors:

```bash
npm run lint
npm run typecheck
npm run build
```

## Adding a New Language (i18n)

The project uses statically typed translation dictionaries under `src/i18n/`:

1. Add the new ISO 639-1 language code to `locales` in `src/i18n/types.ts`.
2. Create a new dictionary file `src/i18n/<locale>.ts` implementing the `Dictionary` type (you can use `src/i18n/en.ts` as a reference).
3. Register the dictionary in `src/i18n/dictionaries.ts`.
4. Verify with `npm run typecheck` and `npm run build` that all static locale routes generate properly.

## Pull Request Guidelines

- Keep pull requests focused on a single feature, fix, or translation.
- Preserve the privacy-first, zero-backend architecture (no analytics trackers or external data collection).
- Write clear commit messages and describe your changes in the PR description.
