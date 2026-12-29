<div align="center">

# MEK Space

**A beautiful bilingual Chrome New Tab dashboard**

Turn every new tab into a calm, personal workspace — with your favorite apps, real-time weather, and productivity tools in one place.

`Manifest V3` · `HTML` · `CSS` · `JavaScript` · `English / বাংলা`

![MEK Space desktop design](docs/dashboard-en.jpg)

[Features](#features) · [Install](#installation) · [বাংলা নির্দেশনা](#বাংলা-নির্দেশনা) · [Privacy](#privacy)

</div>

## Features

- **Quick access** — 34 recognizable website icons with a sliding category highlight and staggered icon flights that originate at the selected category button, organized into AI tools, everyday essentials, development, study, entertainment, and personal shortcuts. Manage all apps only in Settings → Manage apps, with category-specific or individual rounded square, circle, hexagon and triangle icon shapes.
- **Bilingual interface** — switch between English and বাংলা, including localized dates and clock numerals, with an rounded sliding glass language selector.
- **Live weather** — current conditions, feels-like temperature, humidity, wind, sunrise and sunset from Open-Meteo. Select a city; updates run every 15 minutes while the tab is open.
- **Productivity widgets** — tasks, focus timer, quick notes, animated week/month calendar with local events and world clock.
- **Motion widgets (v3.6)** — daylight arc using the selected city’s sunrise and sunset, approximate lunar phase with NASA LRO global surface imagery, elevation-derived relief, slow illustrative motion and optional 360° exploration, goal countdown with moving milestone marker and reset, seven-day local task activity, multilingual animated phrasebook with optional device speech, and a rollable dice. The focus ring and real weather temperature range have motion feedback. The header shows Offline when the browser reports a disconnected network, or Connection unverified if the weather fetch fails at the network layer (which can also indicate a service outage); normal Chrome controls handle full screen and zoom. Enable/disable each card in Settings → Widgets. No fabricated flight, health, market, delivery or payment feeds.
- **Personalization** — a searchable right-side settings drawer with themes, custom wallpaper, widget visibility and settings backup. The gear is always accessible from the bottom-right corner.
- **Responsive layout** — adaptive phone, tablet and desktop layouts, touch-friendly controls and a full-width settings drawer on narrow phones; respects reduced-motion preferences.
- **Privacy-friendly** — no account registration or tracking; settings and calendar events are stored locally.

## Interface previews

| বাংলা | AI Tools |
|---|---|
| ![Bangla interface](docs/dashboard-bn.jpg) | ![AI Tools group](docs/ai-tools.jpg) |

*Images are static design previews; weather and clock values are illustrative snapshots.*

## Installation

1. Download the repository using **Code → Download ZIP**, or clone it:

   ```bash
   git clone https://github.com/mek-khondakar/mek-space.git
   ```

2. Extract the ZIP if needed, and open `chrome://extensions` in desktop Chrome.
3. Enable **Developer mode**, then click **Load unpacked**.
4. Select the extracted repository folder containing `manifest.json`.
5. Open a new tab. If Chrome asks whether to keep the new-tab change, choose **Keep it**.

> This is a locally installed Manifest V3 extension, not a Chrome Web Store listing. Keep its folder in place. Standard Android Chrome does not support desktop extensions.

## বাংলা নির্দেশনা

- ZIP ডাউনলোড করে Extract করুন।
- Chrome-এ `chrome://extensions` খুলে Developer mode চালু করুন।
- Load unpacked থেকে `manifest.json` থাকা ফোল্ডারটি নির্বাচন করুন।
- নতুন ট্যাব খুলুন, তারপর ডানদিকে বাংলা / English বাটন দিয়ে ভাষা পরিবর্তন করুন।
- Weather কার্ডে Location থেকে নিজের শহর নির্বাচন করুন।

## Privacy

App edits and category/app shape selections are saved locally immediately and included in complete backups. New installs use a neutral greeting and generic Personal shortcuts; existing user preferences are preserved. Older backups default to rounded-square icons. Countdown goals and task completion history are stored in this browser. The moon uses an approximate mean lunar cycle, with a bundled NASA SVS/LRO color and elevation map projected onto a sphere. Local weather adds separate illustrative clouds; weather does not determine the Moon's phase. The standard view keeps the Earth-facing side with a subtle illustrative wobble; Explore 360° is a simulation, not a live telescope feed. The daylight curve is an illustration rather than an astronomical position. Phrasebook translations are bundled examples, not machine translation; the translate link opens Google Translate. Speech availability depends on device voices. Calendar events stay in this browser; they are not synchronized with Google Calendar, do not send notifications, and are included in the complete dashboard backup. Click a date, then + to add an event; click an event to edit or delete it. The calendar starts in Week view and supports Month view.

Weather and city searches use [Open-Meteo](https://open-meteo.com/). The extension requests host access only to those APIs; it does not use GPS or collect personal account data. The 34 default site icons are bundled locally. New public shortcuts may use Google's favicon service for their domain; private and local hostnames use initials instead.

Notes, tasks, settings, and timer state are stored in this browser. The versioned dashboard backup covers shortcuts, settings, tasks, notes (including recoverable note conflicts), focus timer, task history, calendar, countdown, chosen weather city and phrase language. Older settings-only exports remain importable without overwriting widget data. Transient weather cache is excluded. All third-party brand marks belong to their respective owners; see [logo sources](LOGO-SOURCES.txt) and the bundled font notices.

## Project structure

```text
manifest.json       Chrome extension configuration
index.html          New-tab interface
style.css           Responsive glass-inspired design
app.js              Shortcuts, search and settings
i18n.js             English / Bangla localization
data.js             Versioned backup schema and storage utilities
weather.js          Live weather and city search
widgets.js          Tasks, timer, notes and clocks
calendar.js         Animated week/month calendar and local event planner
motion.js           Daylight, moon, countdown, activity, phrases and dice
lunar-renderer.js   Local NASA texture projection and phase shading
assets/             Lunar color and elevation maps; see attribution below
brand-logo.png      Original user-provided transparent monogram
tests/responsive.html  Viewport layout checks for the web dashboard
tests/features.html    Isolated browser feature regression suite
tests/lunar.html       Deterministic lunar-renderer checks
logos/              Bundled website icons
fonts/              English and Bengali fonts
icons/              Extension icons
docs/               Desktop design previews
```

## Status

Version 4.3.0. Motion widgets use local state or weather measurements and support reduced motion. Run `node --test tests/stability.test.cjs` for storage, backup, countdown, note and connectivity regression checks. Use the GitHub Pages tests/features.html, tests/responsive.html and tests/lunar.html for browser regression, thirteen viewport sizes and lunar checks. Feature QA isolates fixture storage and mocks weather responses; use the real dashboard for live weather. Installed-Chrome and physical-device verification remains pending.

---

<div align="center">

Created for **[MD. Emran Khondakar](https://github.com/mek-khondakar)**.

</div>



## Lunar imagery credit

Lunar color and elevation maps adapted from [NASA Scientific Visualization Studio — CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/) (Ernie Wright; NASA/LRO, LROC and LOLA instrument teams). Bundled JPEG previews of the official maps are used for the local 3D-style visualization, with approximate shading and elevation relief. See [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). NASA does not endorse this project.

## v4.0.0 — Studio and weather ambience

- Six clock styles with live preview; eight landscape color treatments; custom image support, seven accent choices and card opacity.
- Optional weather-driven rain, snow, heat, fog, sunrise, sunset, sunlight and night ambience. Forecasts older than one hour stop driving effects. Battery saver and the system reduced-motion setting disable decorative motion.
- Minimal, Standard and Productivity presets, shortcut size and spacing, drag-and-drop with keyboard/touch arrow controls, wide cards and widget visibility.
- Custom shortcut categories, non-destructive Chrome bookmark import (optional permission), and portable bookmarks HTML import/export.
- Gregorian, Bangladesh Bangla calendar and calculated civil Hijri calendar, all mapping events to the original Gregorian civil date.
- Local reminders plus optional Chrome notifications and alarms. Browser alerts require Chrome to be running and permission granted.
- Cloud backup and restore using Chrome storage.sync on signed-in Chrome installations (manual upload/restore, not continuous merging). Custom wallpaper files stay on the device. Size and browser quota limits apply. GitHub Pages cannot use the Chrome extension APIs.
- First-run setup can be skipped or reopened from Settings. No existing user data is cleared by the upgrade.

QA: `node --test tests/*.test.cjs`; `tests/features.html`, `tests/responsive.html`, `tests/lunar.html`.

## v4.1.0 — MEK Audio Orbit

An automatically appearing, theme-aware Now Playing card for audible Chrome tabs, with an animated organic orb and circular sound bars, open-source-tab and dismiss controls. Settings → Now playing enables/disables the card and provides a silent animation preview. Optional tab-title permission lets the card display the source tab's title; the permission can be removed in settings. No audio is captured, recorded or transmitted, and no titles are persisted. Bars are decorative, not audio amplitude measurements. The installed extension detects Chrome tab audio only (not operating-system audio or native music apps); GitHub Pages supports the silent preview only.

## v4.2.0 — Persistent Audio Orbit and ambient sound

Audio Orbit now appears directly in the widget grid beside Weather by default, even with no media playing. It respects the dashboard theme, widget visibility, layout and reduced-motion preferences. Chrome-tab audio continues to trigger an illustrative animation without capturing that tab's audio.

Click **Enable microphone** on the card to request explicit browser permission and visualize real local sound levels with a Web Audio analyser. No audio is recorded, saved, transmitted, transcribed or played back. Microphone access is off by default and is never automatically restarted, not even after a reload. A visible Mic on badge and Stop microphone control indicate live access. Microphone tracks and audio context are released when the dashboard is hidden, the card is hidden, battery saver is enabled, the page closes, or permission is revoked. Native system audio is not directly captured; a microphone can react to sound reaching it.


## v4.2.1 — Installation reliability

- Header logo now renders as the exact supplied PNG embedded in the page, not a CSS mask, so it does not depend on a network request or relative image path. The original PNG remains bundled.
- Browser extension name matches MEK Space; saved preferences and shortcut data are preserved.
- Weather fetch timeouts work without relying on newer AbortSignal.timeout support, and closed or superseded location searches cannot repopulate the dialog.
- Escape closes the appropriate modal instead of accidentally closing Settings; a failed microphone analyser releases microphone tracks.
- Package regression checks validate the original logo, script loading order, manifest, fonts, wallpapers, moon textures and all default shortcut icons.

## v4.3.0 — Smart Update System

MEK Space checks a small public release metadata file on GitHub when a dashboard is opened, when connectivity returns, and periodically while the dashboard is visible (at most once per six hours per open tab, except manual checks and reconnects). Settings → Software updates lets you check immediately or disable automatic checks. A new version displays bilingual release notes and a download link; “Remind me later” silences that version for 24 hours. No personal data is sent and no remote executable code is loaded.

### Updating an existing installation

1. In MEK Space Settings → Backup & restore, export a backup as a precaution.
2. [Download the latest ZIP](https://github.com/mek-khondakar/mek-space/archive/refs/heads/main.zip) and extract it.
3. Copy the contents of the extracted `mek-space-main` folder (including `manifest.json`) into the **same existing extension folder**, replacing the old files. Do not uninstall the extension or select a new folder; keeping the original folder preserves its extension identity and local data.
4. Open `chrome://extensions/` and click the circular Reload arrow on MEK Space. Open a new tab. Accept the new GitHub metadata host permission if Chrome requests it.
5. Check the version in Settings → Software updates. If data is missing, import the backup.

GitHub distribution does not silently install updates. A user on v4.2.1 or earlier needs to perform this update once to receive future update notifications.

### Publishing a future update

Keep `manifest.json`, the version constant in `update.js`, the footer and the bilingual `update.json` release metadata in sync; update the cache-busting script/style versions and regression test expectations. Commit these together to main. The metadata contains only text and a version, never executable code. Download links always target the official MEK Space repository.
