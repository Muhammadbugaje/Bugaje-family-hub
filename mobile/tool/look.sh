#!/bin/bash
# Opens the app on an iPhone simulator with a made-up family and takes pictures of it.
set -euo pipefail
ID=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices']; r=sorted((k for k in d if 'iOS-26' in k and any('iPhone' in x['name'] for x in d[k])), key=lambda k:[int(x) for x in k.split('iOS-')[1].split('-')])
print(next(x['udid'] for x in d[r[-1]] if 'iPhone' in x['name']))")
xcrun simctl boot "$ID" || true; xcrun simctl bootstatus "$ID" -b
flutter build ios --simulator --debug --dart-define=DEMO=true
xcrun simctl install "$ID" build/ios/iphonesimulator/Runner.app; mkdir -p build/sim
for look in light dark; do
  xcrun simctl ui "$ID" appearance $look
  for at in home person chapter meet; do
    xcrun simctl terminate "$ID" ng.bugaje.family 2> /dev/null || true
    SIMCTL_CHILD_OPEN=$at xcrun simctl launch "$ID" ng.bugaje.family; sleep 15; xcrun simctl io "$ID" screenshot "build/sim/$at-$look.png"
  done
done
