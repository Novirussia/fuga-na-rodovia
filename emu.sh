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
adb shell uiautomator dump /sdcard/u.xml; adb pull /sdcard/u.xml ui.txt
XY=$(python3 - <<'PY'
import re
s=open('ui.txt',encoding='utf8').read()
m=re.search(r'text="Compartilhar"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',s)
print((int(m[1])+int(m[3]))//2,(int(m[2])+int(m[4]))//2) if m else print('10 10')
PY
)
adb shell input tap $XY; sleep 5; adb exec-out screencap -p > 4.png
adb shell uiautomator dump /sdcard/u.xml; adb pull /sdcard/u.xml ui.txt
XY=$(python3 - <<'PY'
import re
s=open('ui.txt',encoding='utf8').read()
m=re.findall(r'<node[^>]*text="Compartilhar"[^>]*class="android.widget.Button"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',s)
m=[tuple(map(int,q)) for q in m]; q=max(m,key=lambda q:q[2]-q[0]) if m else (0,0,20,20)
print((q[0]+q[2])//2,(q[1]+q[3])//2)
PY
)
adb shell input tap $XY; sleep 7; adb exec-out screencap -p > 5.png
adb logcat -d | grep -E "chromium.*(CONSOLE|ERROR)|FATAL|AndroidRuntime|Fuga|TextToSpeech" | tail -40 > log.txt
