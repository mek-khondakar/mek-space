MEK SPACE — v3.4
================
Designed for Emran: a centered, bilingual Chrome New Tab dashboard.

INSTALL (Desktop Chrome on Windows, macOS, Linux)
1. Download the repository using Code > Download ZIP and extract it.
2. Open chrome://extensions in Chrome.
3. Enable Developer mode.
4. If using an older MEK version, first export its shortcuts/settings, then disable it.
5. Click Load unpacked and choose the extracted repository folder containing manifest.json.
6. Open a new tab; accept the browser's Keep it prompt, if shown.
   Keep the extracted folder in place.
7. The English / বাংলা glass selector switches the dashboard language. Settings also has a language selector.
8. Click Location in the Weather card, enter a city, and select the correct region.
   Default location is Dhaka, Bangladesh. No automatic GPS location access.

FEATURES
- 34 bundled, authentic website brand/favicons, grouped in six categories.
- Google/Bing/DuckDuckGo search, editable shortcuts, clock/date, Arabic Hijri
  civil calendar (calculated, not official moon sighting).
- English/Bangla interface with bundled Bengali fonts and localized numerals.
- Weather via Open-Meteo current weather and geocoding APIs, refreshed every
  15 minutes while a tab is open. Offline cached readings are explicitly marked.
- Task list, 15/25/50-minute focus timer, quick notes, animated week/month calendar with local events, world clock.
- Themes, custom wallpaper, widget visibility, shortcut/settings export/import.
- Settings > Manage apps: select a category, add/edit/remove apps, and choose rounded square, circle, hexagon or triangle shapes. Individual apps can override their category shape. App/shape changes save immediately.

PRIVACY AND LIMITATIONS
The extension stores settings and widget data on the local browser. It requests
host access only to the Open-Meteo weather and city search APIs, sending selected
city search text and coordinates for weather. No GPS permissions or account
connections. The default 34 favicon assets are packaged locally. For custom public
website shortcuts, Google favicon service may receive the site's hostname;
private/local hostnames use initials instead. Brand icons belong to their owners.
Export covers shortcuts and settings; notes, tasks, timer and weather location are
separate local data. Calendar events are also local-only, are not exported, do not sync with Google Calendar and do not send reminders. Import older settings backups manually if Chrome assigns a new
extension ID. Focus timer elapsed time survives closing a tab, but completion
feedback requires an open tab. Weather and external websites require internet.
Not published in the Chrome Web Store. Standard Android Chrome cannot install
desktop extensions. API and simulated interface tests passed, but a full Chrome
runtime test was unavailable in the build environment.

