#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/mobile"
if [[ "${SEHAT_LOCAL_QA:-0}" == "1" ]]; then
 echo "Unset SEHAT_LOCAL_QA before building a release." >&2
 exit 1
fi
: "${ANDROID_HOME:?Set ANDROID_HOME to the Android SDK directory}"
: "${JAVA_HOME:?Set JAVA_HOME to a JDK 17+ installation}"
: "${EXPO_PUBLIC_API_URL:?Set EXPO_PUBLIC_API_URL to the reachable API /api/v1 URL}"
case "$EXPO_PUBLIC_API_URL" in https://*/api/v1) ;; *) echo 'A release API URL must use HTTPS and end in /api/v1.' >&2; exit 1;; esac
npm ci
CI=1 npx expo prebuild --platform android --no-install
GRADLE_CACHE_ARGS=()
if [[ -d "$ROOT/.private/maven-cache" ]]; then
 export SEHAT_RUNTIME_CACHE="$ROOT/.private/maven-cache"
 GRADLE_CACHE_ARGS=(--init-script "$ROOT/scripts/runtime-cache.gradle")
fi
./android/gradlew -p android assembleRelease "${GRADLE_CACHE_ARGS[@]}" -Pandroid.enableMinifyInReleaseBuilds=false --console=plain
mkdir -p "$ROOT/artifacts"
cp android/app/build/outputs/apk/release/app-release.apk "$ROOT/artifacts/sehat-saathi-debug-signed-preview.apk"
echo 'Generated standalone APK uses Expo’s debug signing key. Use sign-apk.sh for the persistent project signature before sharing.'
