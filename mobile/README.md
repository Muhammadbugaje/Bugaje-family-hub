# Bugaje on the phone

The family's home as an app for Android and iPhone, written in Flutter. It uses the same Supabase project as the website, so an account, a correction or a photograph made in one is in the other at once. The database decides what each person may see or change; the app holds no secret key.

## Where things are

| Folder | What it holds |
|---|---|
| `lib/core` | The records, how two people are related, the lessons, the story, sound and pictures |
| `lib/ui` | Glass, buttons, forms and sheets |
| `lib/pages` | One file for each place in the app |
| `shaders/glass.frag` | Liquid glass for Android: a lens that bends what is behind it |
| `ios/Runner/LiquidGlass.swift` | Apple's own Liquid Glass (iOS 26 and later) for the bar, the buttons and the player |
| `tool/content.mjs` | Copies the story and word lists from the website. Run it from the folder above after changing them: `node mobile/tool/content.mjs` |

The 3D tree, film, tournaments, certificates, book studio, settings and the "written twice" list open from the website inside the app.

## Try it without signing in

```
flutter run --dart-define=DEMO=true     # a made-up family
flutter test --dart-define=DEMO=true    # opens every page in four sizes and both languages
```

## Android

The signing key is not in this repository. `android/key.properties` (never committed) says where it is:

```
storeFile=/path/to/bugaje.jks
storePassword=...
keyAlias=bugaje
keyPassword=...
```

```
flutter build appbundle --release                                   # for Google Play
flutter build apk --release --target-platform android-arm64         # to hand to people directly
```

Keep a copy of the key and its password somewhere safe. Without them the app can't be updated by the same owner.

## iPhone

Needs a Mac with Xcode 26, or GitHub's own Macs. To turn GitHub's on, once: open the repository on github.com, choose Add file, Create new file, name it `.github/workflows/app.yml`, paste in everything from [`ci/app.yml`](ci/app.yml), and commit. From then on every change to this folder is built, and an unsigned app and simulator pictures appear under Actions.

To put it on phones you need an Apple Developer account with the identifier `ng.bugaje.family`. Add these under Settings, Secrets and variables, Actions, and the workflow also makes a signed file for App Store Connect:

| Secret | What it is |
|---|---|
| `APPLE_TEAM` | The ten-letter team id |
| `APPLE_P12` | The distribution certificate as a `.p12`, in base64 |
| `APPLE_P12_PASSWORD` | Its password |
| `APPLE_PROFILE` | The App Store provisioning profile, in base64 |

Raise `version` in `pubspec.yaml` before each upload to either store.
