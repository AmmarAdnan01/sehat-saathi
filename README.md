# Sehat Saathi

A **Cell Biology and Public Health course project at Habib University** connecting Type 2 diabetes biology, published research and practical self-management support.

## Try the Android app

**[Download Sehat Saathi 1.2.0 (APK)](https://github.com/AmmarAdnan01/sehat-saathi/releases/latest/download/sehat-saathi-1.2.0.apk)** · [All releases](https://github.com/AmmarAdnan01/sehat-saathi/releases)

1. Open the download link on an Android phone and download the APK.
2. Open the downloaded file. Android may ask you to allow installation from that browser; allow it only if you choose to install this release.
3. Open Sehat Saathi and create an account with an email address you can verify. This is a standalone APK; Expo Go is not required.
4. To try reminders, enable notifications and use the 10-second test in Reminders. Phone notification, battery and alarm settings can affect delivery.

The APK targets Android 7.0+ on ARM64/ARMv7 devices. Account features require network access to the configured hosted API. This is a course prototype, not a Play Store release. Use synthetic demonstration readings when exploring it. No clinical effectiveness has been established, and physical-device acceptance testing remains limited.

## Features

- English, Urdu and Sindhi interfaces, including right-to-left layouts.
- Verified accounts, profile, recovery and deletion flows.
- Optional medication/glucose and one-time appointment reminders, editing, test notifications and a 10-minute snooze action.
- Manual glucose readings, encrypted local storage, offline history and account synchronization.
- Glucose graphs, consultation report preview and explicit PDF sharing.
- Offline source-based guidance with original-source links and translation attribution.

The app does not diagnose, recommend medication doses, provide appointment booking or replace professional care. A glucose reading does not directly measure insulin resistance or beta-cell function. Research participation data and app accounts are separate.

## Source layout

- `mobile/`: Expo / React Native / TypeScript app, source assets, plugins and tests.
- `api/`: Laravel account and glucose-record API, migrations and tests.
- `scripts/`: local Android build/signing and API packaging helpers.
- `docs/API.md`: API contract.

This public snapshot excludes survey responses, consent documents, databases, logs, deployment credentials and signing keys.

## Run the API locally

Requires PHP 8.3+ and Composer (see the lock file for exact dependencies).

```sh
cd api
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
php artisan serve --host=0.0.0.0 --port=8000
```

Local email uses the log mailer. Use test accounts only and keep verification/reset links private. Configure your own HTTPS host, database and SMTP before deploying. Never serve the application root; the document root must be `api/public`.

## Run the mobile app

Use a current Node version compatible with the locked Expo SDK and npm.

```sh
cd mobile
npm ci
cp .env.example .env
npm start
```

The example uses `http://10.0.2.2:8000/api/v1` for the Android emulator. A physical phone needs a reachable local server or your own HTTPS API. Releases require an HTTPS `/api/v1` endpoint.

```sh
cd mobile
npm run typecheck
npm test
npm run lint
```

API tests: `cd api && php artisan test`.

## Build a standalone APK

Install the Android SDK and a compatible JDK. Set `ANDROID_HOME`, `JAVA_HOME` and `EXPO_PUBLIC_API_URL` to your own HTTPS API ending in `/api/v1`, then run `bash scripts/build-android.sh`. The Expo native projects are generated locally and are excluded from this repository. SDK/build-tool versions are configured in `mobile/app.config.ts`.

For your own distributable build, securely set `SEHAT_KEYSTORE_PASSWORD` and run `bash scripts/sign-apk.sh`. The script creates a private signing key in `.private/` if needed. Do not commit keys or passwords. Your signing identity differs from the provided release and cannot update it in place.

## Course team

Group 1 · Instructor: Miss Javeria Samad · Habib University

Ammar Adnan · Ali · Muhammad Fouzan Abid · Ayaan Abbas

## License and attribution

Original project code is MIT licensed; see [LICENSE](LICENSE) and [third-party notices](THIRD_PARTY_NOTICES.md). Published guidance links and source attributions are preserved in the app. No publisher endorsement is implied.
