P=io.github.novirussia.fuga
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -c
S=$(adb shell wm size | grep -o '[0-9]*x[0-9]*'); W=${S%x*}; H=${S#*x}
tap() { adb shell input tap $((W*$1/100)) $((H*$2/100)); }
abre() { adb shell am force-stop $P; sleep 3; adb shell am start -W -n $P/.MainActivity | grep -E "TotalTime" >> install.txt; for s in 01 02 03 04 05 06 07 08 09 10 11 12; do adb exec-out screencap -p > $1-$s.png; sleep 1; done; }
cpu() { for q in $(adb shell ps -A | grep -E "fuga|webview|sandboxed" | awk '{print $2}'); do adb shell cat /proc/$q/stat 2>/dev/null | awk '{print $14+$15}'; done | paste -sd+ | bc; }
adb install Fuga-na-rodovia-1.2.apk >> install.txt 2>&1
abre a; sleep 25
abre b; sleep 60
a=$(cpu); sleep 15; b=$(cpu); echo "CPU inicio 15s: $((b-a))" >> install.txt
adb shell input keyevent KEYCODE_HOME; sleep 5; a=$(cpu); sleep 20; b=$(cpu); echo "CPU escondido 20s: $((b-a))" >> install.txt
adb shell am start -n $P/.MainActivity; sleep 6; tap 73 91; sleep 2; tap 73 94; sleep 3; adb exec-out screencap -p > c-1.png; a=$(cpu); sleep 15; b=$(cpu); echo "CPU opcoes 15s: $((b-a))" >> install.txt
adb shell svc wifi disable; adb shell svc data disable; sleep 8; abre d
adb logcat -d | grep -E "FATAL|E AndroidRuntime|CONSOLE" | tail -20 > log.txt
