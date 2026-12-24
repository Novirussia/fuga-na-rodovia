P=io.github.novirussia.fuga
adb install Fuga-na-rodovia-1.0.apk > install.txt 2>&1
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell svc wifi disable; adb shell svc data disable; sleep 8
tap() { adb shell input tap $((W/2)) $((H*$1/100)); }
S=$(adb shell wm size | grep -o '[0-9]*x[0-9]*'); W=${S%x*}; H=${S#*x}
adb shell am start -W -n $P/.MainActivity; sleep 25; adb exec-out screencap -p > 1-offline.png
tap 87; sleep 8; adb exec-out screencap -p > 2-offline-jogo.png
for i in 1 2 3 4 5 6; do sleep 12; done; adb exec-out screencap -p > 3-offline-fim.png
adb shell am force-stop $P; adb shell svc wifi enable; adb shell svc data enable; sleep 12
adb shell am start -W -n $P/.MainActivity; sleep 25; adb exec-out screencap -p > 4-voltou.png
adb logcat -d | grep -E "I chromium|FATAL|AndroidRuntime" | tail -40 > log.txt
