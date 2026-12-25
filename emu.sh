P=io.github.novirussia.fuga
adb install Fuga-na-rodovia-1.0.apk > install.txt 2>&1
adb install -r Fuga-na-rodovia-1.1.apk >> install.txt 2>&1
adb shell dumpsys package $P | grep versionName >> install.txt
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
adb shell svc wifi disable; adb shell svc data disable; sleep 8
S=$(adb shell wm size | grep -o '[0-9]*x[0-9]*'); W=${S%x*}; H=${S#*x}
tap() { adb shell input tap $((W*$1/100)) $((H*$2/100)); }
adb shell am start -W -n $P/.MainActivity; sleep 20
tap 85 63; sleep 6; adb exec-out screencap -p > 1.png
tap 50 80; sleep 8; adb exec-out screencap -p > 2.png
for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14; do sleep 10; done; adb exec-out screencap -p > 3.png
tap 25 71; sleep 8; adb exec-out screencap -p > 4.png
tap 50 64; sleep 12; adb exec-out screencap -p > 5.png
adb shell dumpsys activity activities | grep -E "ResumedActivity|ACTION_SEND|Chooser" | head > act.txt
adb logcat -d | grep -E "FATAL|E AndroidRuntime|W Fuga|CardProvider|SecurityException" | tail -40 > log.txt
