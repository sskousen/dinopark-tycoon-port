#!/bin/bash
# Builds apps that contain your own game files, into release/personal/. For your own devices only.
# usage: bash personal.sh        (DINOPARK_DIR=... when the game is not two folders up)
set -e; cd "$(dirname "$0")"; APP=$PWD; if [ -f ../re/tools/android-env.sh ]; then . ../re/tools/android-env.sh; fi   # otherwise JAVA_HOME and ANDROID_HOME must be set
clean() { cd "$APP"; npm run -s build >/dev/null 2>&1; npx cap sync android >/dev/null 2>&1; }   # leave the normal build behind
trap clean EXIT
npm run -s build -- --with-game 2>&1 | grep personal; mkdir -p release/personal
npx cap sync android >/dev/null 2>&1
(cd android; ./gradlew --no-daemon -q assembleDebug 2>&1 | grep -i error || true) & A=$!
OUT=release/personal node electron/package.mjs darwin-arm64 darwin-x64 >/dev/null 2>&1; wait $A
cp android/app/build/outputs/apk/debug/app-debug.apk release/personal/DinoPark-personal-android.apk
cd release/personal
for a in arm64 x64; do (rm -f DinoPark-personal-macos-$a.zip; cd "DinoPark player-darwin-$a"; zip -qry1 ../DinoPark-personal-macos-$a.zip "DinoPark player.app") & done; wait
rm -rf "DinoPark player-darwin-arm64" "DinoPark player-darwin-x64"; ls -lh | awk 'NR>1{print $5,$9}'
