This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **React Navigation Native Stack** (`@react-navigation/native-stack` with `react-native-screens`) defined in `App.tsx` (`RootStackParamList` and `navigationRef`). Do NOT introduce Expo Router.
- Ensure every screen uses a clean white (`#FFFFFF`) background and preserves smooth iOS/Android swipe-back navigation without black flicker or blank frames during transitions.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Design & UI

- Strictly follow the project's existing **Cartoon design language** (bold black borders, offset cartoon shadows, vibrant palette from `CARTOON_COLORS`, and `CARTOON_FONTS` in `src/components/cartoon/CartoonUI.tsx`). Never deviate from this style.
- Reuse existing UI components and established patterns instead of designing new variants. For example, all back buttons must use the signature bright yellow circular cartoon back button — never invent a different back button style.
- Ensure every layout fits cleanly even on narrow screens down to **iPhone 5 (320px width)** without horizontal overflow or clipping. If elements will not comfortably fit side-by-side in a row, stack them vertically instead.
- Keep all user-facing UI copy, labels, button texts, and `Alert` messages in **Turkish**.

## Token Efficiency & Workflow

- Before running broad codebase scans or token-heavy investigations, pause and ask the user for details (such as exact error logs, screen names, or target file paths) so they can guide you directly and minimize token usage.
- Keep files modular: extract new modals, tabs, or large UI sections into dedicated component files under `src/components/` instead of expanding already-large screen files (`ProfileScreen.tsx`, `AdminManagementScreen.tsx`).

## Backend & Database

- The backend lives in `backend/` and uses **NestJS + Prisma (PostgreSQL)**.
- Never make destructive database schema or migration changes without explicitly asking the user for confirmation first.

