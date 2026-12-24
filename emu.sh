P=io.github.novirussia.fuga
adb install Fuga-na-rodovia-1.0.apk > install.txt 2>&1
adb logcat -c
adb shell am start -W -n $P/.MainActivity
sleep 25; adb exec-out screencap -p > 1-online.png
S=$(adb shell wm size | grep -o '[0-9]*x[0-9]*'); W=${S%x*}; H=${S#*x}
adb shell input tap $((W/2)) $((H*85/100)); sleep 2; adb shell input tap $((W/2)) $((H*83/100)); sleep 8; adb exec-out screencap -p > 2-jogo.png
adb shell pm clear $P; adb shell svc wifi disable; adb shell svc data disable; sleep 6
adb shell am start -W -n $P/.MainActivity; sleep 25; adb exec-out screencap -p > 3-offline.png
adb shell input tap $((W/2)) $((H*83/100)); sleep 8; adb exec-out screencap -p > 4-offline-jogo.png
adb logcat -d | grep -iE "chromium|AndroidRuntime|$P" | tail -60 > log.txt
