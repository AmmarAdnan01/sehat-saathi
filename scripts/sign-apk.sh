#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
: "${ANDROID_HOME:?Set ANDROID_HOME}"
: "${JAVA_HOME:?Set JAVA_HOME}"
: "${SEHAT_KEYSTORE_PASSWORD:?Set SEHAT_KEYSTORE_PASSWORD; never commit it}"
INPUT="${1:-$ROOT/mobile/android/app/build/outputs/apk/release/app-release.apk}"
KEY="$ROOT/.private/sehat-saathi.jks"
mkdir -p "$ROOT/.private" "$ROOT/artifacts"
if [[ ! -f "$KEY" ]]; then
 "$JAVA_HOME/bin/keytool" -genkeypair -keystore "$KEY" -storepass:env SEHAT_KEYSTORE_PASSWORD -keypass:env SEHAT_KEYSTORE_PASSWORD -alias sehatsaathi -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Sehat Saathi'
 chmod 600 "$KEY"
fi
TOOLS="$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort | tail -1)"
# Align before replacing the disposable signature; preserve packaged resources.
"$TOOLS/zipalign" -f -P 16 4 "$INPUT" "$ROOT/artifacts/sehat-saathi.apk"
"$TOOLS/apksigner" sign --ks "$KEY" --ks-key-alias sehatsaathi --ks-pass env:SEHAT_KEYSTORE_PASSWORD --key-pass env:SEHAT_KEYSTORE_PASSWORD "$ROOT/artifacts/sehat-saathi.apk"
"$TOOLS/apksigner" verify --verbose "$ROOT/artifacts/sehat-saathi.apk"
echo 'Signed APK: artifacts/sehat-saathi.apk. Back up .private/sehat-saathi.jks and its password securely.'
