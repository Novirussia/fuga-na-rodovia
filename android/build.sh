#!/bin/bash
# Monta o APK sem assinatura em android/out/fuga.apk (usa o SDK em $ANDROID_HOME)
set -euo pipefail
cd "$(dirname "$0")"
read -r NAME CODE < version
BT=$(ls -d "$ANDROID_HOME"/build-tools/3[5-9]* | sort -V | head -1)
JAR=$ANDROID_HOME/platforms/android-35/android.jar
rm -rf out && mkdir -p out/assets/site out/gen out/classes
(cd .. && cp -r index.html sw.js css js img som natal dev voz android/out/assets/site/)
"$BT/aapt2" compile --dir res -o out/res.zip
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml -A out/assets --java out/gen --auto-add-overlay \
  --min-sdk-version 26 --target-sdk-version 35 --version-code "$CODE" --version-name "$NAME" -o out/base.apk out/res.zip
mkdir -p out/gen/io/github/novirussia/fuga
printf 'package io.github.novirussia.fuga;\nfinal class BuildInfo {\n  static final String NAME = "%s";\n}\n' "$NAME" > out/gen/io/github/novirussia/fuga/BuildInfo.java
javac -source 11 -target 11 -Xlint:-options -cp "$JAR" -d out/classes $(find src out/gen -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output out $(find out/classes -name '*.class')
(cd out && zip -q base.apk classes.dex)
"$BT/zipalign" -f 4 out/base.apk out/fuga.apk
"$BT/aapt2" dump badging out/fuga.apk | head -20
