P=io.github.novirussia.fuga
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
S=$(adb shell wm size | grep -o '[0-9]*x[0-9]*'); W=${S%x*}; H=${S#*x}
tap() { adb shell input tap $((W*$1/100)) $((H*$2/100)); }
net() { adb shell svc wifi $1; adb shell svc data $1; sleep 12; }
abrir() { adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity; sleep $2; adb exec-out screencap -p > $1a.png; tap 73 91; sleep 2; tap 73 94; sleep 3; adb exec-out screencap -p > $1b.png; }
rm -f *.png
curl -sI https://novirussia.github.io/fuga-na-rodovia/ > site.txt; for f in index.html js/habits.js js/server.js sw.js; do echo "$f $(curl -s https://novirussia.github.io/fuga-na-rodovia/$f | sha256sum)" >> site.txt; done
for v in 1.0 1.1 1.2; do
  adb uninstall $P > /dev/null 2>&1
  adb install Fuga-na-rodovia-$v.apk >> install.txt 2>&1
  net disable; abrir $v-1sem 22
  net enable; abrir $v-2com 40
  net disable; abrir $v-3sem 25
done
adb logcat -d | grep -E "FATAL|E AndroidRuntime|CONSOLE" | tail -20 > log.txt
