# Sehat Saathi Android

Expo Router / TypeScript Android app. Three-language strings are centralized in `src/strings.ts` and `src/translations.ts`; account access is in `src/api.ts`, session state in `src/session.tsx`, and encrypted records/sync/reminders in the health modules. See `../docs/FEATURES.md` for evidence, behaviours and content publication checks. SQLCipher requires a rebuilt standalone app; Expo Go cannot open health storage.

```sh
npm ci
cp .env.example .env
# Set EXPO_PUBLIC_API_URL to a reachable /api/v1 endpoint.
npm start
npm run typecheck
npm test
```

The release APK uses HTTPS. For a local emulator build only, set `SEHAT_LOCAL_QA=1` during prebuild to permit a local HTTP API. Never distribute a local QA build. See `../docs/DEPLOYMENT.md` for signed standalone APK instructions and `../docs/VERIFICATION.md` for device checks.
