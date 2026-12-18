<p align="center">
  <img src="public/icon-512.png" alt="Tarangam app icon" width="120" />
</p>

<h1 align="center">Tarangam · Telugu Radio</h1>

<p align="center">
  A Telugu-first live radio app with 73 stations: Akashvani (AIR), FM Rainbow, FM Gold, Vividh Bharati, devotional, music and education channels.<br/>
  Built once with <b>React + TypeScript</b>, shipped as a <b>web app (PWA)</b>, an <b>Android app</b> and an <b>iOS app</b> with Capacitor.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img src="https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white" />
  <img src="https://img.shields.io/badge/Android-Java-3DDC84?logo=android&logoColor=white" />
  <img src="https://img.shields.io/badge/iOS-Swift-F05138?logo=swift&logoColor=white" />
  <img src="https://img.shields.io/badge/Netlify-Functions-00C7B7?logo=netlify&logoColor=white" />
</p>

---

## Screenshots

<!-- Add screenshots or a demo GIF here, e.g.:
<p align="center">
  <img src="docs/screenshots/home.png" width="250" />
  <img src="docs/screenshots/guide.png" width="250" />
  <img src="docs/screenshots/car-mode.png" width="250" />
</p>
-->

_Screenshots coming soon._

## Features

### Listening
- **73 live stations**: Akashvani/AIR (Andhra Pradesh and Telangana first), FM Rainbow, FM Gold, Vividh Bharati, devotional, music and education channels
- Retro **FM tuning dial** with an LCD-style display and station art
- **HLS streaming** (hls.js, or native on iOS/Safari) plus plain MP3/AAC streams
- **Backup stream URLs** and **auto-skip of dead channels**
- **Now playing** song titles from HLS ID3 metadata
- **Lock-screen, headphone and car-stereo controls** (Media Session API)
- **Resume**: reopens your last station on launch

### Finding stations
- Channel guide with **search** by name, city or genre
- Categories: FM Radio, Music, Akashvani, Devotional, Education, News & Talk
- Background **station health check** (cached for 6 hours); unreachable stations are dimmed
- Optional live station directory through a Netlify function (Radio Browser API)

### Personal
- **Presets**: 12 slots, drag to reorder, keys 1–9 to tune
- **Recent stations**
- **Sleep timer** (15–90 min) with a volume fade-out
- **Alarm**: wake up to a chosen station
- **Record** the live stream and share or download it
- **Share** a station link (`/?s=<station-id>`)
- **Sync** presets across devices with a sync code (Netlify Functions + Netlify Blobs)

### Display and accessibility
- **Car mode**: large controls, swipe to change channel, screen stays awake
- **English and Telugu** interface, **light and dark** themes
- Keyboard shortcuts: Space, arrows, M, C, R, 1–9
- Focus rings and screen-reader status announcements

### Native apps
- **Android**: native foreground `RadioService` for background playback, **home-screen widget**, **Android Auto** support (`AutoBrowserService`), signed release APK
- **iOS**: native `RadioPlayer` in Swift, custom app icons and splash screens
- **Installable PWA** with a manifest, service worker and maskable icons

## Tech stack

| Layer | Tech |
| --- | --- |
| UI | React 18, TypeScript, Tailwind CSS 4, lucide-react, sonner |
| Build | Vite |
| Audio | hls.js, Media Session API, custom ID3 parser and TS demuxer |
| Mobile | Capacitor 8 (App, Filesystem, Local Notifications, Share) |
| Android native | Java: foreground service, media session, widget, Android Auto |
| iOS native | Swift |
| Backend | Netlify Functions (TypeScript) + Netlify Blobs |
| Fonts | Anek Telugu, Martian Mono |

## Project structure

```
src/
  App.tsx           app shell and layout
  Console.tsx       radio console: dial, display, controls
  Guide.tsx         channel guide: search, categories, presets, recents
  CarMode.tsx       large-control car mode
  SyncMenu.tsx      cross-device sync
  useRadio.ts       playback hook (HLS / MP3, fallbacks, auto-skip)
  stations.ts       station list
  health.ts         background dead-channel check
  id3.ts, demux.ts  now-playing metadata from HLS streams
  alarm.ts          alarm and sleep timer
  i18n.tsx          English / Telugu strings
  native.ts         bridge to the native Android/iOS players
netlify/functions/
  stations.mts      live station directory (Radio Browser)
  sync.mts          preset sync storage
android/            Capacitor Android project + native Java services
ios/                Capacitor iOS project + Swift player
```

## Getting started

**Requirements:** Node.js 20+, plus Android Studio (Android) or Xcode (iOS) for the native apps.

```bash
git clone https://github.com/AnjaneyuluReddy64/tarangam-radio.git
cd tarangam-radio
npm install

npm run dev           # web app at http://localhost:5173
npm run build         # production build in dist/
```

### Run on a phone

```bash
npm run android       # build, sync and run on an Android device or emulator
npm run ios           # build, sync and run on an iOS simulator or device
npm run android:open  # open the project in Android Studio
npm run ios:open      # open the project in Xcode
```

### Deploy the web app

The project is ready for Netlify (`netlify.toml` sets up the build and the `/api/*` functions). Connect the repo in Netlify, or run `netlify deploy`.

## Roadmap

- [ ] Language filter in the channel guide (Telugu, Hindi, Tamil, English…)
- [ ] Song titles for MP3 streams (ICY metadata via a server proxy)
- [ ] Alarm that fires when the app is closed (native scheduled notifications)
- [ ] Recording length limits and MP3 output
- [ ] Report-a-dead-station button
- [ ] Play Store release (`.aab`, store listing)
- [ ] Automated tests

## Note

All streams belong to their respective broadcasters. This app only plays publicly available stream URLs and does not host any audio.

## Author

**K V Anjaneyulu Reddy**: React Native and full-stack developer, Bengaluru
GitHub: [@AnjaneyuluReddy64](https://github.com/AnjaneyuluReddy64) · Portfolio: [anjaneyulureddy64.github.io](https://anjaneyulureddy64.github.io/)
