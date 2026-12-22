# Resonance Live
Native Android 10+ prototype. Java and hardware Canvas, one saved mix. Network access is used for GitHub updates. No audio is saved or uploaded.
 
Fresh installs start with an empty mix. Add an effect or load the Original preset to see Aurora and Spectrum. Only active layers appear in the editor. Switch a layer off to hide it, then use + Add layer → Restore hidden to bring back its settings. Remove deletes it from the current mix.

Use + Add layer to append any effect. Edit → Duplicate inserts an independent copy immediately after the original. Copies initially overlap. Horizontal and Vertical place the anchor between 0% and 100%. Rotation turns clockwise around that point. Use − and + for single steps and ↺ to reset each axis. The preview and wallpaper clip at their edges. Presets include the whole layer list.

Open Spectrum → Edit → Layout to change how the bars move. Mirror and Side mirror grow in both directions. Up, Down, Left and Right grow from a fixed baseline. Ring out, Ring in and Ring both wrap the frequencies clockwise around a circle. Set Vertical for Up and Down or Horizontal for Left and Right near 85 for Up or Left and 15 for Down or Right to leave more space. Layout and bar shape save independently in each preset. Older presets use Mirror.

Open Spectrum → Edit → Bar shape to choose Rounded (original), Square, Diamond, Spikes, Blocks or Dots. One selection applies to all 48 bands and is saved for the app and live wallpaper.

Use Save as to name a snapshot before experimenting. Presets contains your saves and four built-in mixes. Loading replaces the active mix in the app and wallpaper. Undo load returns to the mix immediately before the last load. Saving under an existing name asks before replacing it. Deleting a saved mix leaves the active one intact.

## Try it
Install the test APK and open Resonance. Demo generates synthetic levels only in the app. Tap the visual to toggle full screen. Play YouTube Music on the phone, tap Live / retry and allow audio access. Android calls this microphone permission. The app requests Visualizer session 0, the device output mix. Check for moving spectrum bars and “Live · output detected”. Pause for several seconds to confirm the signal disappears. Some layers drift even in silence. Other apps can contribute audio.

Repeat on Bluetooth, tapping Live / retry after switching routes. If Demo works but Live stays silent, note the exact status, phone model, Android version and audio route. Device audio processing and background permission limits may prevent live analysis. Casting to another device is outside the test.

Tap Edit on any layer. Size, hue and opacity each accept one source. Fixed disables modulation for that control. Spectrum bars always follow individual frequencies. Edge light uses size for thickness. Bass is below 250 Hz, mids span 250 to 2500 Hz and treble extends to 18 kHz. Each band uses its strongest bin. Overall uses peak magnitude. These are relative visual levels.

Preview live wallpaper opens the system picker. Applying changes your wallpaper. Available destinations depend on the device. Wallpaper uses live input only. Check playback separately on the lock screen. Hidden wallpaper releases its visualizer. A previously visible wallpaper may need a visibility change after granting audio permission.

## Scope
Six effect types with independent instances drawn in list order. No true widget, photo background, custom frequency ranges, beat tracking, multi-source modulation or album art yet. No guarantee of locked-screen capture or always-on display support.

## Updates
 
Manual checks fetch the latest release again and request Android confirmation. After a failed install the app displays the Android status and waits for a manual retry or a newer build. Use Try file installer to open a verified update via Android’s file handler. Alternatively, tap GitHub release and install the APK over the existing app to keep presets.

Install Resonance Live once, then open Install access and allow this app as an installation source if you want automatic updates. The prototype has a different app ID and its settings stay separate. The update checkbox controls checks on resume and a network job scheduled roughly every six hours. Android can delay jobs or require confirmation. Open the app and tap Check for updates to retry. Automatic updates may restart the app. The download is checked against the installed package, signing certificate and expected higher version code. No GitHub login is needed on the phone.

## Maintainer setup

Keep the private signing backup offline. Put its full single line into the repository's Actions secret RESONANCE_SIGNING. Never commit it. Only the public certificate fingerprint belongs in signing.sha256. Protect write access to main because its workflows can access the secret.

Run Android under Actions on main after configuring the secret. Pushes to main test and compile. Without the secret they stop before publication. Increase android:versionCode and update android:versionName for each patch. A new code publishes a release tagged build-N with Resonance.apk and version.txt. Do not reuse a version code or move tags.

## Local build

Use Linux with zip, JDK 17 or 21, ANDROID_HOME, SDK platform 35 and build-tools 35.0.0. Run bash build.sh to create unsigned.apk. Optional ECJ points at Eclipse compiler 3.39.0. For authorized release signing run bash sign.sh with RESONANCE_SIGNING supplied privately via the environment.

    javac -d out src/Bands.java tests/BandsTest.java
    java -ea -cp out studio.resonance.live.BandsTest
