# Android internal build

Application com.tavryc.alhaq, 2.0.0 (code 2), minimum API 26, target 35. Use an updated Android System WebView. The Java client packages dist as local APK assets. Only internet permission is requested. A local HTTPS interception origin serves the app and selected source links open outside it. There is no JavaScript interface or long-lived mobile credential. The user signs in again when the page reloads. The service worker is web only. The web and Android clients use the same JSON commands and code-based sign-in without a browser callback.

On Linux use JDK 21, Android SDK platform 35 and Build Tools 35.0.0, Node 24, npm and zip. Set ANDROID_HOME. From repository root run:

```sh
npm ci
bash android/build.sh
adb install -r android/out/Al-Haq-debug.apk
adb shell am start -W com.tavryc.alhaq/.MainActivity
```

For a configured staging build export VITE_API_BASE_URL as the exact approved HTTPS website origin without a trailing slash before the build. With no URL, the bundled demonstration runs locally and the shared service is unavailable. Never include provider keys. The script signs with a debug keystore outside the repository, verifies the signature, checks alignment and prints the checksum. The optional ECJ path supports environments with only a JRE. The native insets compatibility calls have deprecation warnings.

GitHub Actions runs the install and launch check on an Android 35 emulator for same-repository pull requests. Only after a passing check is a debug artifact eligible for upload. A debug APK is for synthetic evaluation. Do not use for private case data. Different debug keys require uninstalling the old test package, which erases its demo state.

For distribution, obtain a permanent unique application ID and a dedicated signing key kept in secure storage. Replace debug signing with apksigner sign using the release alias and an external password source, then verify signatures and test upgrades on supported phones. The shell script builds APK files only. For AAB distribution first migrate the Java source, res and manifest into an Android Gradle Plugin application module, copy dist to src/main/assets, configure the approved release signingConfig and run bundleRelease. No signing material or Play publication is provided.
