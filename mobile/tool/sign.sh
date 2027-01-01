#!/bin/bash
# Signs the app with the family's own Apple certificate. The secrets live in GitHub, never in this repository.
set -euo pipefail
K=$RUNNER_TEMP/sign.keychain-db; W=$(openssl rand -hex 12)
echo "$P12" | base64 -d > "$RUNNER_TEMP/c.p12"; echo "$PROFILE" | base64 -d > "$RUNNER_TEMP/p.mobileprovision"
security create-keychain -p "$W" "$K"; security set-keychain-settings -lut 3600 "$K"; security unlock-keychain -p "$W" "$K"
security import "$RUNNER_TEMP/c.p12" -P "$P12_PASSWORD" -A -t cert -f pkcs12 -k "$K"; security set-key-partition-list -S apple-tool:,apple: -s -k "$W" "$K" > /dev/null; security list-keychain -d user -s "$K"
security cms -D -i "$RUNNER_TEMP/p.mobileprovision" > "$RUNNER_TEMP/p.plist"; NAME=$(/usr/libexec/PlistBuddy -c 'Print Name' "$RUNNER_TEMP/p.plist"); UUID=$(/usr/libexec/PlistBuddy -c 'Print UUID' "$RUNNER_TEMP/p.plist")
for d in "$HOME/Library/MobileDevice/Provisioning Profiles" "$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles"; do mkdir -p "$d"; cp "$RUNNER_TEMP/p.mobileprovision" "$d/$UUID.mobileprovision"; done
cat > "$RUNNER_TEMP/export.plist" <<P
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>method</key><string>app-store-connect</string><key>teamID</key><string>$TEAM</string><key>signingStyle</key><string>manual</string><key>provisioningProfiles</key><dict><key>ng.bugaje.family</key><string>$NAME</string></dict></dict></plist>
P
xcodebuild -workspace ios/Runner.xcworkspace -scheme Runner -configuration Release -archivePath build/ios/Runner.xcarchive archive CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM="$TEAM" CODE_SIGNING_ALLOWED=NO
xcodebuild -exportArchive -archivePath build/ios/Runner.xcarchive -exportOptionsPlist "$RUNNER_TEMP/export.plist" -exportPath build/ios/ipa
