<div align="center">

# MEK Space

![Version 1.2.0](https://img.shields.io/badge/version-1.2.0-7060ba)

**1.2.0** · New tabs render the workspace together and load only the active weather clip on demand. The signed updater compares internal build 4.6.8. Earlier builds display this number during the transition. For future releases increment both the public version_name and the internal build.

**A beautiful bilingual Chrome New Tab dashboard**

Turn every new tab into a calm, personal workspace — with your favorite apps, real-time weather, and productivity tools in one place.

`Manifest V3` · `HTML` · `CSS` · `JavaScript` · `English / বাংলা`

![MEK Space desktop design](docs/dashboard-en.jpg)

[Features](#features) · [Install](#installation) · [বাংলা নির্দেশনা](#বাংলা-নির্দেশনা) · [Language](#language-settings) · [Smart Update System](#check-for-updates) · [Update guide](#updating-an-existing-installation) · [Privacy](#privacy)

</div>

## Features

- **Quick access** — 34 recognizable website icons with a sliding category highlight and staggered icon flights that originate at the selected category button, organized into AI tools, everyday essentials, development, study, entertainment, and personal shortcuts. Manage all apps only in Settings → Manage apps, with category-specific or individual rounded square, circle, hexagon and triangle icon shapes.
- **Bilingual interface** — select English or বাংলা in **Settings → Language & identity** for localized dates and clock numerals.
- **Live weather** — current conditions, feels-like temperature, humidity, wind, sunrise and sunset from Open-Meteo. Select a city; updates run every 15 minutes while the tab is open.
- **Productivity widgets** — tasks, focus timer, quick notes, animated week/month calendar with local events and world clock.
- **Motion widgets (v3.6)** — daylight arc using the selected city’s sunrise and sunset, approximate lunar phase with NASA LRO global surface imagery, elevation-derived relief, slow illustrative motion and optional 360° exploration, goal countdown with moving milestone marker and reset, seven-day local task activity, multilingual animated phrasebook with optional device speech, and a rollable dice. The focus ring and real weather temperature range have motion feedback. The header shows Offline when the browser reports a disconnected network, or Connection unverified if the weather fetch fails at the network layer (which can also indicate a service outage); normal Chrome controls handle full screen and zoom. Enable/disable each card in Settings → Widgets. No fabricated flight, health, market, delivery or payment feeds.
- **Personalization** — a searchable right-side settings drawer with themes, custom wallpaper, widget visibility and settings backup. The gear is always accessible from the bottom-right corner.
- **Responsive layout** — adaptive phone, tablet and desktop layouts, touch-friendly controls and a full-width settings drawer on narrow phones; respects reduced-motion preferences.
- **Smart Update System** — check for releases in **Settings → Software updates** and use **Update Now** after Windows setup or download the ZIP.
- **Privacy** — local storage by default, with optional manual Chrome Sync backup. See [permissions and data use](#privacy).

## Interface previews

| বাংলা | AI Tools |
|---|---|
| ![Bangla interface](docs/dashboard-bn.jpg) | ![AI Tools group](docs/ai-tools.jpg) |

*Static previews show sample weather and clock values. The language switch is now in Settings → Language & identity.*

## Installation

### Windows 10 / 11 · One-time setup

1. Existing users should export a dashboard backup. Run [MEK Space Updater.exe](https://raw.githubusercontent.com/mek-khondakar/mek-space/main/windows/MEK%20Space%20Updater.exe) from Downloads, outside the extension folder. Requires .NET Framework 4.8 and desktop Chrome. The EXE has no Windows publisher certificate. Check the SHA-256 value before running it.
2. Existing users must click Browse and select the exact local MEK Space folder loaded in Chrome. Use a dedicated folder, never a Git checkout. New users can keep the default. Click Install updater.
3. If you already run v4.6.0 or newer, return to Software updates and connect. If setup replaced the running files, choose Reload MEK Space when offered. For older versions or a fresh install, open chrome://extensions/ and keep Developer mode on for this unpacked extension, including after setup. For an existing installation, click Reload once. New users click Load unpacked and select the path from Copy path.
4. In a new tab, open Settings → Software updates → Connect updater. Approve native messaging once. Look for “Windows updater connected.”
5. For future signed versions, click Update Now. Keep Chrome open until the extension reloads and open a new tab to verify Installed version. Chrome may request new permissions separately.

### Windows 10 / 11 · একবারের সেটআপ

১. আগে থেকেই ব্যবহার করলে ড্যাশবোর্ডের ব্যাকআপ নিন। এক্সটেনশনের ফোল্ডারের বাইরে Downloads থেকে [MEK Space Updater.exe](https://raw.githubusercontent.com/mek-khondakar/mek-space/main/windows/MEK%20Space%20Updater.exe) চালান। ডেস্কটপ Chrome ও .NET Framework 4.8 লাগবে। EXE-তে Windows পাবলিশার সার্টিফিকেট নেই। চালানোর আগে SHA-256 মিলিয়ে নিন।
২. আগের ব্যবহারকারী হলে Browse থেকে Chrome-এ লোড করা MEK Space-এর ঠিক আগের ফোল্ডারটি বেছে নিন। Git-এর ফোল্ডার বা অন্য কাজের ফোল্ডার ব্যবহার করবেন না। নতুন হলে ডিফল্ট পাথ রাখুন। Install updater চাপুন।
৩. v4.6.0 থেকে Software updates-এ সংযুক্ত করে প্রয়োজনে Reload MEK Space চাপুন। পুরোনো বা নতুন ইনস্টলে chrome://extensions/ খুলে Developer mode চালু করুন। সেটআপের পরও এটি চালু রাখুন। আগের MEK Space থাকলে একবার Reload করুন। নতুন হলে Load unpacked থেকে Copy path-এ পাওয়া ফোল্ডারটি বেছে নিন।
৪. নতুন ট্যাবে সেটিংস → সফটওয়্যার আপডেট → আপডেটার সংযুক্ত করুন চাপুন। Chrome অনুমতি চাইলে যাচাই করে দিন। সংযোগ সফল হওয়ার বার্তা দেখুন।
৫. পরের সই করা সংস্করণ এলে এখনই আপডেট করুন চাপুন। রিলোড হওয়া পর্যন্ত Chrome খোলা রাখুন। নতুন ট্যাবে বর্তমান সংস্করণ দেখুন। নতুন কোনো অনুমতি লাগলে Chrome আলাদাভাবে চাইতে পারে।

SHA-256 · MEK Space Updater.exe

`cf1f91cb956e6c0afd966fdcd0cbc30fd22a2e471da47df2631cae803c67958b`

[Windows setup, backups and recovery](windows/README.md)

### Manual ZIP installation

1. Download the repository using **Code → Download ZIP**, or clone it:

   ```bash
   git clone https://github.com/mek-khondakar/mek-space.git
   ```

2. Extract the ZIP if needed, and open `chrome://extensions` in desktop Chrome.
3. Enable **Developer mode**, then click **Load unpacked**.
4. Select the extracted repository folder containing `manifest.json`.
5. Open a new tab. If Chrome asks whether to keep the new-tab change, choose **Keep it**.
6. Select **Weather → Location** to choose your city. The default is Dhaka, Bangladesh.

> This is a locally installed Manifest V3 extension, not a Chrome Web Store listing. Keep its folder in place. Standard Android Chrome does not support desktop extensions.

## বাংলা নির্দেশনা

১. ডেস্কটপ Chrome-এ প্রথমবার ইনস্টল করতে **Code → Download ZIP** থেকে ZIP ডাউনলোড করে এক্সট্র্যাক্ট করুন।

২. `chrome://extensions/` খুলে **Developer mode** চালু করুন।

৩. **Load unpacked** চাপুন এবং যে ফোল্ডারে `manifest.json` আছে সেটি নির্বাচন করুন।

৪. নতুন ট্যাব খুলুন। Chrome অনুমতি চাইলে **Keep it** বেছে নিন। ফোল্ডারটি একই জায়গায় রাখুন।

৫. **আবহাওয়া → স্থান** থেকে নিজের শহর নির্বাচন করুন। শুরুতে ঢাকা নির্বাচন করা থাকে।

আগে থেকেই MEK Space ব্যবহার করলে নিচের [আপডেটের ধাপগুলো](#updating-an-existing-installation) অনুসরণ করুন।

## Language settings

**English** — Open a new tab and click the ⚙️ **Settings** button in the bottom-right corner. Expand **Language & identity** and select **English** or **বাংলা**. MEK Space applies and saves your choice immediately.

**বাংলা** — নতুন ট্যাব খুলে নিচের ডান কোণের ⚙️ **সেটিংস** চাপুন। **ভাষা ও পরিচয়** খুলে **English** অথবা **বাংলা** বেছে নিন। ভাষা সঙ্গে সঙ্গে বদলে যাবে এবং আপনার পছন্দ স্বয়ংক্রিয়ভাবে সেভ হবে।

## Privacy

### Host permissions

| HTTPS host | Purpose | ব্যবহার |
| --- | --- | --- |
| `api.open-meteo.com` | Forecasts use the selected city’s coordinates. | আবহাওয়ার জন্য নির্বাচিত শহরের স্থানাঙ্ক পাঠানো হয়। |
| `geocoding-api.open-meteo.com` | City searches send the search text and interface language. | শহর খোঁজার সময় অনুসন্ধানের লেখা ও ইন্টারফেসের ভাষা পাঠানো হয়। |
| `raw.githubusercontent.com` | The installed extension reads the version and release notes. | ইনস্টল করা এক্সটেনশন সংস্করণ নম্বর ও পরিবর্তনের বিবরণ পড়ে। |

The GitHub entry in `manifest.json` is `https://raw.githubusercontent.com/mek-khondakar/mek-space/*`. [Chrome ignores the path for host permissions](https://developer.chrome.com/docs/extensions/develop/concepts/match-patterns). The permission covers the entire HTTPS host. The automatic version check only requests [main/update.json](https://raw.githubusercontent.com/mek-khondakar/mek-space/main/update.json). The web demo reads `update.json` alongside the page.

হোস্টের অনুমতি নির্ধারণের সময় Chrome ঠিকানার পাথ উপেক্ষা করে। তাই অনুমতি পুরো `https://raw.githubusercontent.com` হোস্টে প্রযোজ্য। ইনস্টল করা এক্সটেনশন আপডেট খোঁজার সময় শুধু এই রিপোজিটরির `main/update.json` পড়ে। ওয়েব ডেমোতে একই পেজের ফোল্ডার থেকে `update.json` পড়া হয়।

### Extension permissions

| Permission | Type / ধরন | Purpose | ব্যবহার |
| --- | --- | --- | --- |
| `storage` | Required · আবশ্যিক | Extension storage and backups | এক্সটেনশনের তথ্য সংরক্ষণ ও ব্যাকআপ |
| `alarms` | Required · আবশ্যিক | Schedule reminders | নির্ধারিত সময়ে রিমাইন্ডার চালু করা |
| `bookmarks` | Optional · ঐচ্ছিক | Import Chrome bookmarks | Chrome বুকমার্ক ইমপোর্ট করা |
| `notifications` | Optional · ঐচ্ছিক | Show reminder alerts | রিমাইন্ডারের নোটিফিকেশন দেখানো |
| `tabs` | Optional · ঐচ্ছিক | Show the title of a tab playing audio | যে ট্যাবে অডিও চলছে তার শিরোনাম দেখানো |
| `nativeMessaging` | Optional · ঐচ্ছিক | Connect the Windows updater | Windows আপডেটার সংযুক্ত করা |
| Microphone | Separate browser prompt · আলাদা অনুমতি | Visualize ambient sound locally | ডিভাইসেই আশপাশের শব্দের মাত্রা দেখানো |

### English

- Dashboard data stays in your browser by default. **Export all data** includes notes, tasks, calendar events, timer state, shortcuts, settings, countdown goals, task history, the selected weather city and phrase language. The temporary weather cache is excluded.
- **Upload to Chrome Sync** requires confirmation. The backup includes notes and events. Custom wallpaper images stay on your device. Restoring a backup replaces local dashboard data. Calendar events do not sync with Google Calendar. Reminders are a separate feature.
- [Open-Meteo](https://open-meteo.com/) provides city search and weather without GPS access. Update checks omit credentials and send no dashboard content to GitHub. The version check reads release metadata. The optional Windows helper downloads the archive from codeload.github.com on setup or update and installs only verified runtime files. Online services may receive connection details such as your IP address.
- The 34 default icons are bundled. For custom public shortcuts, Google’s favicon service may receive the hostname. Searches go to your chosen search provider.
- Microphone access is off by default. Audio Orbit processes microphone input locally without recording, saving or uploading audio.

### বাংলা

- ডিফল্টভাবে ড্যাশবোর্ডের তথ্য আপনার ব্রাউজারেই থাকে। **সব তথ্য এক্সপোর্ট** করলে নোট, কাজ, ক্যালেন্ডারের ইভেন্ট, টাইমারের অবস্থা, শর্টকাট, সেটিংস, কাউন্টডাউনের লক্ষ্য, কাজের ইতিহাস, আবহাওয়ার শহর ও বাক্য শেখার ভাষা ব্যাকআপে থাকে। আবহাওয়ার অস্থায়ী ক্যাশ এতে থাকে না।
- **Chrome Sync-এ আপলোড** করার আগে আপনার সম্মতি চাওয়া হয়। ব্যাকআপে নোট ও ইভেন্টও থাকে। কাস্টম ওয়ালপেপার ডিভাইসেই থাকে। ব্যাকআপ রিস্টোর করলে স্থানীয় ডেটা প্রতিস্থাপিত হয়। ক্যালেন্ডারের ইভেন্ট Google Calendar-এর সঙ্গে সিঙ্ক হয় না। রিমাইন্ডার আলাদা সুবিধা।
- Open-Meteo থেকে শহর ও আবহাওয়ার তথ্য পেতে GPS লাগে না। আপডেট খোঁজার সময় GitHub-এ ড্যাশবোর্ডের তথ্য বা লগইনের তথ্য পাঠানো হয় না। এক্সটেনশন সংস্করণ নম্বর ও বিবরণ পড়ে। Windows আপডেটার সেটআপ বা আপডেটের সময় codeload.github.com থেকে আর্কাইভ নামিয়ে কেবল স্বাক্ষর দিয়ে যাচাই করা ফাইল ইনস্টল করে। অনলাইন সেবাগুলো আপনার IP ঠিকানার মতো সংযোগের তথ্য পেতে পারে।
- ডিফল্ট ৩৪টি আইকন এক্সটেনশনেই থাকে। নতুন পাবলিক শর্টকাটের আইকনের জন্য Google-এর favicon সেবায় সাইটের হোস্টনেম পাঠানো হতে পারে। সার্চের লেখা আপনার নির্বাচিত সার্চ ইঞ্জিনে যায়।
- শুরুতে মাইক্রোফোন বন্ধ থাকে। অনুমতি দিলে Audio Orbit ডিভাইসেই শব্দের মাত্রা বিশ্লেষণ করে। অডিও রেকর্ড, সংরক্ষণ বা আপলোড করে না।

### Dashboard and backup details

Preview category shapes in Manage apps. Save settings applies them, while closing the drawer discards them. Save app commits individual app edits. New installs use a neutral greeting and generic Personal shortcuts. Existing user preferences are preserved. Older backups default to rounded-square icons. Countdown goals and task completion history are stored in this browser. Complete backups include recoverable note conflicts. Older settings-only exports remain importable without overwriting widget data.

Click a calendar date, then **+** to add an event. Click an event to edit or delete it. The calendar starts in Week view and supports Month view.

The moon uses an approximate mean lunar cycle, with a bundled NASA SVS/LRO color and elevation map projected onto a sphere. Local weather adds separate illustrative clouds. Weather does not determine the Moon's phase. The standard view keeps the Earth-facing side with a subtle illustrative wobble. Explore 360° is a simulation, not a live telescope feed. The daylight curve is an illustration rather than an astronomical position. Phrasebook translations are bundled examples, not machine translation. The translate link opens Google Translate. Speech availability depends on device voices.

All third-party brand marks belong to their respective owners. See [logo sources](LOGO-SOURCES.txt) and the bundled font notices.

## Project structure

```text
windows/            Windows installer, updater source, tests and signed file list
manifest.json       Chrome extension configuration
index.html          New-tab interface
style.css           Responsive glass-inspired design
app.js              Shortcuts, search and settings
i18n.js             English / Bangla localization
data.js             Versioned backup schema and storage utilities
studio.js           Layout, personalization and Chrome Sync utilities
enhance.js          Setup, bookmarks, reminders and Chrome Sync controls
background.js       Service worker for reminder alarms and notifications
audio.js            Audio Orbit and optional microphone visualization
update.js           Version checks, release notes and reminders
update.json         Public version and bilingual release notes
weather.js          Live weather and city search
widgets.js          Tasks, timer, notes and clocks
calendar.js         Animated week/month calendar and local event planner
motion.js           Daylight, moon, countdown, activity, phrases and dice
lunar-renderer.js   Local NASA texture projection and phase shading
assets/             Lunar color and elevation maps; see attribution below
brand-logo.png      Original user-provided transparent monogram
tests/update.test.cjs  Update checks, version alignment and snooze behavior
tests/responsive.html  Viewport layout checks for the web dashboard
tests/features.html    Isolated browser feature regression suite
tests/lunar.html       Deterministic lunar-renderer checks
logos/              Bundled website icons
fonts/              English and Bengali fonts
icons/              Extension icons
docs/               Desktop design previews
```

## Status

In build 4.6.0, motion widgets use local state or weather measurements and support reduced motion. Run `node --test tests/stability.test.cjs` for storage, backup, countdown, note and connectivity regression checks. Use the GitHub Pages tests/features.html, tests/responsive.html and tests/lunar.html for browser regression, thirteen viewport sizes and lunar checks. Feature QA isolates fixture storage and mocks weather responses; use the real dashboard for live weather. Installed-Chrome and physical-device verification remains pending.

---

<div align="center">

Created for **[MD. Emran Khondakar](https://github.com/mek-khondakar)**.

</div>



## Lunar imagery credit

Lunar color and elevation maps adapted from [NASA Scientific Visualization Studio — CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/) (Ernie Wright; NASA/LRO, LROC and LOLA instrument teams). Bundled JPEG previews of the official maps are used for the local 3D-style visualization, with approximate shading and elevation relief. See [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). NASA does not endorse this project.

## v4.0.0 — Studio and weather ambience

- Eleven clock styles including a live analog dial with live preview; eight landscape color treatments; custom image support, seven accent choices and card opacity.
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

## v4.4.0 — Smart Update System

### Check for updates

**English** — ⚙️ **Settings → Software updates → Check for updates**

**বাংলা** — ⚙️ **সেটিংস → সফটওয়্যার আপডেট → আপডেট খুঁজুন**

Automatic checks are on by default. Turn off **Check for updates automatically** to stop automatic checks. You can still check manually and read the results in Settings.

ডিফল্টভাবে MEK Space নিজেই আপডেট খোঁজে। **স্বয়ংক্রিয়ভাবে আপডেট খুঁজুন** বন্ধ করলেও নিজে আপডেট খুঁজতে এবং সেটিংসে ফলাফল দেখতে পারবেন।

| Feature | English | বাংলা |
| --- | --- | --- |
| Automatic checks | Each visible dashboard checks on opening, then normally at six-hour intervals while visible. A new tab starts its own interval. | ড্যাশবোর্ড খুললে আপডেট খোঁজা হয়। ট্যাবটি দৃশ্যমান থাকলে সাধারণত প্রতি ৬ ঘণ্টা পর আবার খোঁজা হয়। প্রতিটি ট্যাবের হিসাব আলাদা। |
| Reconnection | A visible dashboard checks again when the connection returns or you re-enable automatic checks. | ইন্টারনেট সংযোগ ফিরলে বা স্বয়ংক্রিয়ভাবে আপডেট খোঁজা আবার চালু করলে দৃশ্যমান ড্যাশবোর্ড নতুন করে আপডেট খোঁজে। |
| Release notes | New versions include notes in your selected language. | নতুন সংস্করণে কী বদলেছে তা আপনার নির্বাচিত ভাষায় দেখায়। |
| Remind me later | Hide the notice for that version for 24 hours. | **পরে মনে করিয়ে দিন** চাপলে ওই সংস্করণের নোটিশ ২৪ ঘণ্টা লুকানো থাকবে। |
| Installation | Download and use **Update Now** after Windows setup or download the ZIP. | Windows আপডেটার সংযুক্ত থাকলে এক ক্লিকে আপডেট করুন। চাইলে ZIP ব্যবহার করুন। |

### Updating an existing installation

**Windows 10/11** — [Set up one-click updates](#installation) · [এক ক্লিকে আপডেট সেটআপ করুন](#installation)

#### Manual ZIP fallback · ম্যানুয়াল পদ্ধতি

> **Do not uninstall the extension or move its folder.** Back up your data before replacing files. If you use v4.2.1 or earlier, install v4.3.0 or later manually once to start receiving update notices.
>
> **আগের এক্সটেনশন আনইনস্টল করবেন না বা তার ফোল্ডারের অবস্থান বদলাবেন না।** ফাইল প্রতিস্থাপনের আগে ব্যাকআপ নিন। v4.2.1 বা তার আগের সংস্করণ ব্যবহার করলে আপডেটের নোটিশ পেতে প্রথমবার নিজে v4.3.0 বা পরের সংস্করণ ইনস্টল করুন।

| Step | English | বাংলা |
| --- | --- | --- |
| 1 | Go to **Settings → Backup & restore → Export all data**. Keep the JSON backup. | **সেটিংস → ব্যাকআপ ও রিস্টোর → সব তথ্য এক্সপোর্ট** চাপুন। JSON ব্যাকআপটি রেখে দিন। |
| 2 | [Download the latest ZIP](https://github.com/mek-khondakar/mek-space/archive/refs/heads/main.zip) and extract it. | [সর্বশেষ ZIP ডাউনলোড করুন](https://github.com/mek-khondakar/mek-space/archive/refs/heads/main.zip) এবং এক্সট্র্যাক্ট করুন। |
| 3 | Copy the **contents** of `mek-space-main` into the **existing extension folder**, replacing the old files. Keep `manifest.json` at the folder root. | `mek-space-main` ফোল্ডারের **ভেতরের ফাইল ও ফোল্ডারগুলো** আগের এক্সটেনশন ফোল্ডারে কপি করে পুরোনো ফাইলগুলো প্রতিস্থাপন করুন। `manifest.json` সরাসরি আগের ফোল্ডারেই রাখুন। |
| 4 | Open `chrome://extensions/` and click **Reload** on MEK Space. | `chrome://extensions/` খুলে MEK Space-এর **Reload** বাটনে ক্লিক করুন। |
| 5 | If Chrome asks, review and approve the GitHub host permission for update checks. | Chrome অনুমতি চাইলে আপডেট খোঁজার জন্য GitHub হোস্টের অনুমতি যাচাই করে অনুমোদন দিন। |
| 6 | Open a new tab and verify **Settings → Software updates → Installed version**. If data is missing, use **Backup & restore → Import** to restore your backup. | নতুন ট্যাব খুলে **সেটিংস → সফটওয়্যার আপডেট → বর্তমান সংস্করণ** যাচাই করুন। ডেটা না পেলে **ব্যাকআপ ও রিস্টোর → ইমপোর্ট** থেকে ব্যাকআপ ফিরিয়ে আনুন। |

### Publishing a future update

[Sign and verify the release](windows/README.md) before publishing. Keep `manifest.json`, the version constant in `update.js`, the footer and the bilingual `update.json` release metadata in sync. Update the cache-busting script/style versions and regression test expectations. Commit these together to main. The metadata contains only text and a version, never executable code. Download links always target the official MEK Space repository.

## 4.6.2 · Unified workspace and stability

All features now open directly in the main New Tab dashboard; no separate Studio or Classic view is required. Settings include the language and clock, typography, 12 existing and new wallpaper choices, custom images, shortcut shapes, widget arrangement, backup, and Software updates.

- Search history and app suggestions appear above the animated shortcuts with keyboard navigation.
- The Weather card refreshes live data automatically, shows an explicitly labelled sample when data is unavailable, and uses locally bundled original walking animations. Reduced-motion and offscreen states pause the video.
- Focus sessions retain their state across reloads. The dashboard includes Pattern Pulse and twelve Laser Logic levels, an Earth visualization, and a daylight visualization.
- Existing settings, shortcuts, tasks, notes, calendar events, countdown and reminders are migrated without deleting the original storage records.
- Audio Orbit uses microphone permission for local sound levels; optional Tabs mode shows estimated activity rather than capturing other tabs' audio.
- Existing Windows users can use the same signed updater. Settings → Software updates shows the installed version and the one-time connection instructions where necessary.

The screenshots above document previous dashboard versions. The current dashboard is `index.html`. Run `node --test tests/*.test.cjs` and `node windows/sign-release.cjs --verify` before publishing. Windows Actions also test the actual updater and Chromium layout.

**বাংলা:** নতুন ট্যাবেই সব ১৫টি কার্ড, সার্চ সাজেশন, নতুন গেম, উন্নত আবহাওয়া ও বাস্তবসম্মত গ্রাফিক্স। আলাদা Studio View প্রয়োজন নেই। আগের সেটিংস ও তথ্য সংরক্ষণ করা হয়। Windows-এ আপডেটারের মাধ্যমে পরবর্তী সংস্করণ ইনস্টল করুন।

## 4.6.6 · Classic controls restored

The original Classic right-hand settings drawer, corner-aligned logo, and single theme switch are restored in the unified dashboard. All fifteen widgets remain on the same New Tab; the settings drawer edits the unified records and supports Save/Cancel with live appearance and shape previews.

## 4.6.7 · Classic footer
Restored the portfolio credit and back-to-top link. The logo and theme switch stay in opposite corners.
Earth imagery via three-globe, Sun via THREEx.Planets. Weather scenes are illustrative.
