# KVR · Telugu Radio — Features

Web app (React + Vite + Tailwind) wrapped as Android and iOS apps with Capacitor.

## Available features

### Listening
- 73 live stations: Akashvani/AIR (AP and Telangana first), FM Rainbow, FM Gold, Vividh Bharati, devotional, hits/music, and education channels in several languages.
- Tuning dial with fake FM frequencies, LCD-style display, station art with initials fallback.
- Play/pause, previous/next channel, volume, mute.
- HLS support (hls.js, or native on iOS/Safari) and plain MP3/AAC streams.
- Backup stream URLs: tries a station's fallback before giving up.
- Auto-skip dead channels (can be switched off).
- Resume: reopens your last station on launch and starts playing; if the browser blocks autoplay, the first tap or key press resumes.
- Song title shown when an HLS stream sends ID3 metadata.
- Lock-screen, headphone and car-stereo controls (Media Session): play, pause, next, previous.

### Finding stations
- Channel guide with search (name, city, genre).
- Categories: All, FM Radio, Music, Akashvani, Devotional, Education, News & Talk (empty ones hidden).
- Akashvani list pinned order: Kadapa, Anantapur, Kurnool, Tirupati, then the rest.
- Tabs: All channels, Presets, Recent.
- Dead-channel check in the background (cached 6 hours); unreachable stations are dimmed.
- Optional live directory refresh through the Netlify function `/api/stations` (Radio Browser).

### Personal
- Presets: save with the heart, up to 12 slots, drag or arrow-button reorder, keys 1-9 to tune.
- Recent stations list.
- Sleep timer (15-90 min) with volume fade-out.
- Alarm: pick a time and station (works while the app is open).
- Record: save the live stream (HLS segments or direct stream) and share or download it.
- Share a station link (`/?s=<id>`).

### Display and access
- Car mode: large controls, swipe to change channel, screen stays awake.
- Mini player bar when the main console scrolls out of view.
- English and Telugu interface, light and dark theme (both remembered).
- Keyboard shortcuts: Space, arrows, M, C, R, 1-9.
- Focus rings and screen-reader status announcements.

### App packaging
- Installable PWA (manifest, service worker, maskable icons).
- Android release APK (signed) and iOS project, with custom app icons.
- Native recording save: file written to app storage and the share sheet opens.

## Missing features

### High value
1. Language filter in the guide (Telugu, Hindi, Tamil, English...). With 73 stations there is no way to show only one language.
2. English-learning channels. Only DepEd Radio Learning English is included; Slow English FM was found but not added.
3. Android background playback. Audio will likely stop when the app goes to the background or the screen locks; needs a foreground-service media plugin.
4. Cross-device sync of presets and recents (they live in one browser or phone only).
5. Real song titles for MP3/Zeno streams (needs a server proxy for ICY metadata).

### Medium
6. Recording limits: no maximum length or storage warning; recordings stay in memory until stopped; output is raw `.ts`/`.aac`, not `.mp3`.
7. Alarm that fires when the app is closed (needs native scheduled notifications).
8. Station report button to flag dead streams, plus error reporting and analytics.
9. Play Store release: app bundle (`.aab`), final app id, store listing, and a rights review for streaming AIR and other broadcasters' feeds.
10. Real audio visualizer (needs CORS on every stream; most would go silent), so the animated bars are decorative.

### Not verified yet
- Live directory function, alarm, share, drag reorder and dead-channel dots (not tried end to end).
- PWA install and offline behavior (needs a deployed HTTPS build).
- Android APK on a real device, and iOS background audio on a real device.
- Telugu translations need a native-speaker read.
- Light theme was only checked on the guide section.

### Housekeeping
- No automated tests.
- Project is not a git repo and is not deployed (Netlify config is ready).
- App id `com.tarangam.radio` is a placeholder and should be changed before store release.
