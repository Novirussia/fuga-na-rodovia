P=io.github.novirussia.fuga
adb install Fuga-na-rodovia-1.0.apk > install.txt 2>&1
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell svc wifi disable; adb shell svc data disable; sleep 8
S=$(adb shell wm size | grep -o '[0-9]*x[0-9]*'); W=${S%x*}; H=${S#*x}
adb shell am start -W -n $P/.MainActivity; sleep 15; adb exec-out screencap -p > 1.png
sleep 25; adb exec-out screencap -p > 2.png
adb shell input tap 40 $((H/2)); sleep 6; adb exec-out screencap -p > 3.png
adb shell input tap $((W/2)) $((H*87/100)); sleep 8; adb exec-out screencap -p > 4.png
adb logcat -d | grep -E "chromium|FATAL|AndroidRuntime" | tail -120 > log.txt
