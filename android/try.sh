#!/bin/sh
# Plays the test app on a running emulator: sh android/try.sh FOLDER-WITH-APK. Pictures and the log go to shots/
P=$ANDROID_HOME/platform-tools; A="$P/adb"; ID=com.loudpedal.app.test; mkdir -p shots
$A wait-for-device; i=0; until [ "$($A shell getprop sys.boot_completed | tr -d '\r')" = 1 ] || [ $i -gt 120 ]; do sleep 3; i=$((i+1)); done
$A shell settings put global window_animation_scale 0; $A shell settings put secure immersive_mode_confirmations confirmed
shot(){ $A exec-out screencap -p > "shots/$1.png"; echo "$1: $($A shell dumpsys activity activities | grep -m1 topResumedActivity | tr -d '\r')" | tee -a shots/steps.txt; }
# a tap at a share of the screen, sideways
size(){ $A shell dumpsys window displays | grep -oE 'cur=[0-9]+x[0-9]+' | head -1 | cut -d= -f2; }
tap(){ S=$(size); W=${S%x*}; H=${S#*x}; $A shell input tap $((W*$1/100)) $((H*$2/100)); }
back(){ $A shell input keyevent 4; }
echo "webview $($A shell dumpsys package com.google.android.webview | grep -m1 versionName)" | tee shots/steps.txt
$A install -r "$(ls $1/*.apk | head -1)" | tee -a shots/steps.txt
$A logcat -c; $A shell am start -W -n $ID/com.loudpedal.app.MainActivity | tee -a shots/steps.txt
sleep 35; echo "size $(size)" >> shots/steps.txt; shot 1-poster
tap 50 60; sleep 12; shot 2-home
back; sleep 4; shot 3-back-from-home
$A shell am start -n $ID/com.loudpedal.app.MainActivity; sleep 5; shot 4-again
$A logcat -d -s LoudPedal:V chromium:E AndroidRuntime:E ActivityManager:W | tail -200 > shots/log.txt
$A shell dumpsys meminfo $ID | head -40 > shots/memory.txt
grep -c FATAL shots/log.txt; exit 0
