# Android Lab

Android Lab is a browser-based pre-device testing surface for rehearsing Android build, install, navigation, interaction, and agent-command workflows before touching a physical phone.

The current profile is matched to the AADB-observed device:

- Hardware identifier: `Samsung SM-S938B`
- Android: `16`
- API level: `36`
- Display: `1080 x 2340`
- Density: `450 dpi`
- Detected capability groups: biometrics, camera, NFC/eSE/HCE, UWB/Bluetooth LE, GPS, sensors, telephony/eSIM, Vulkan/Wi-Fi RTT

## Run Locally

```powershell
npm install
npm run build
py -m http.server 4173
```

Open `http://127.0.0.1:4173/`.

## Production

The verified Netlify deployment is:

https://android-lab-sandbox.netlify.app

The production site is a static browser simulator. It does not execute arbitrary APKs or provide privileged Android hardware access by itself; those capabilities require a real emulator or a backend bridge.

## Interaction Surface

- Home, Back, Recents, and Power/Volume controls
- Mouse-click app launching and in-device navigation
- Swipe-up gesture support for Recents
- Status-bar notification shade and quick settings
- Aster Notes app menu and state changes
- Device-focus fullscreen layout
- Build/install/check simulations
- Agent command stream with selector commands
- Assertion, artifact, and project-file panels

## Verification

```powershell
node --check app.js
npm run build
```

The browser smoke path was verified against both localhost and the Netlify deployment: launch Home, open Aster Notes, open Recents, navigate Back, expand quick settings, run `tap #add-note`, and enable device-focus mode.
