# The Android app
The whole game in one app that needs no internet. `www.sh` builds the game from `../source` into it and adds `app.js` (back button, photos, pause when a call comes). The game's own files don't know about the app.

GitHub builds it on every push that changes the game or the app (`.github/workflows/android-apk.yml`):
- **Loud-Pedal-Test.apk**, to try on a phone. It is called Loud Pedal Test, and the store app can sit beside it. It is signed with a throwaway key, a new one each time, so a newer one only installs after the old one is removed.
- The store file (`bundleRelease`) is built to see that it can be, and stays unsigned. **The store key never goes into this repo**, which everyone can read.
- On other branches than main the app also starts on two emulators, Android 14 and 16 (`try.sh`). Its pictures and log go to the branches `app-pictures-34` and `app-pictures-36`.

Never change: `com.loudpedal.app` (the store knows the game by it) and the address in `MainActivity` (the saves hang on it).
