#!/bin/bash
set -eu
cd "$(dirname "$0")"
BT=${BT:-$ANDROID_HOME/build-tools/35.0.0}
JAR=${JAR:-$ANDROID_HOME/platforms/android-35/android.jar}
OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT
mkdir "$OUT/classes"
"$BT/aapt2" compile --dir res -o "$OUT/res.zip"
"$BT/aapt2" link -A assets -I "$JAR" --manifest AndroidManifest.xml -o "$OUT/app.apk" "$OUT/res.zip"
if [ -n "${ECJ:-}" ]; then
 java -jar "$ECJ" -proc:none -1.8 -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -d "$OUT/classes" src/*.java
else
 javac -source 8 -target 8 -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -d "$OUT/classes" src/*.java
fi
"$BT/d8" --min-api 29 --lib "$JAR" --output "$OUT" $(find "$OUT/classes" -name '*.class')
(cd "$OUT"; zip -q app.apk classes.dex)
"$BT/zipalign" -f 4 "$OUT/app.apk" unsigned.apk
