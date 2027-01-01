#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:-$HOME/Android/Sdk}"
bt="${BUILD_TOOLS:-$sdk/build-tools/35.0.0}"
jar="${ANDROID_JAR:-$sdk/platforms/android-35/android.jar}"
base="$PWD"
out="$base/android/out"
mkdir -p "$out"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/classes" "$tmp/res/drawable"
cp -r android/res/* "$tmp/res/"
cp public/icon-192.png "$tmp/res/drawable/mark.png"
npm run build
"$bt/aapt2" compile --dir "$tmp/res" -o "$tmp/res.zip"
"$bt/aapt2" link -I "$jar" --manifest android/AndroidManifest.xml -A dist -o "$tmp/raw.apk" "$tmp/res.zip"
if [ -n "${ECJ:-}" ];then
 java -jar "$ECJ" -1.8 -proc:none -classpath "$jar" -d "$tmp/classes" android/MainActivity.java
else
 javac -source 8 -target 8 -bootclasspath "$jar" -d "$tmp/classes" android/MainActivity.java
fi
"$bt/d8" --min-api 26 --lib "$jar" --output "$tmp" "$tmp/classes/com/tavryc/alhaq/"*.class
(cd "$tmp" && zip -q raw.apk classes.dex)
"$bt/zipalign" -f 4 "$tmp/raw.apk" "$tmp/aligned.apk"
key="${DEBUG_KEYSTORE:-$HOME/.android/debug.keystore}"
mkdir -p "$(dirname "$key")"
if [ ! -f "$key" ];then
 keytool -genkeypair -keystore "$key" -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 3650 -storepass android -keypass android -dname "CN=Android Debug,O=Android,C=US"
fi
apk="$out/Al-Haq-debug.apk"
"$bt/apksigner" sign --ks "$key" --ks-key-alias androiddebugkey --ks-pass pass:android --out "$apk" "$tmp/aligned.apk"
"$bt/apksigner" verify --verbose "$apk"
"$bt/zipalign" -c 4 "$apk"
"$bt/aapt2" dump badging "$apk" | head -12
sha256sum "$apk"
