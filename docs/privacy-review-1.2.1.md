# MEK Space privacy and testing notes

Reviewed 2 January 2027 against 5cd6b03, display version 1.2.1 (manifest 4.6.9).

## What leaves the browser

- Weather and world clocks can send city names to Open-Meteo geocoding and coordinates to Open-Meteo forecast and air-quality services. Those services receive network metadata such as IP address. Cached results may remain on this device.
- The installed extension checks update.json on raw.githubusercontent.com without sending browser credentials. GitHub receives network metadata. The web preview uses a relative URL.
- Search queries go to the selected provider. Opening a shortcut connects to that website. Review the destination before opening custom links.

## Local information and choices

Preferences and dashboard content use browser storage. Storage and alarms support reminders. The background worker stores reminder titles and delivery records locally. A notification can expose its title on a shared screen.

Bookmarks are optional for importing links. Notifications are optional for alerts. Tabs access supports detecting audible tabs. Native messaging is optional for communication with the separately installed Windows helper. Decline requests for features you do not need. Review permissions in Chrome's extension manager. Export anything you need before removing the extension or clearing local data.

## Release checks

The widget page rendered at 390 × 844 and 1440 × 900 and the AI tools category opened in a headless browser. This does not establish installed extension behavior.

- In a clean Chrome profile load the unpacked build and open a new tab. Check shortcut destinations, language and settings after restart, weather offline and online, countdown reset and lunar rendering.
- Test denial and revocation of each optional permission. Inspect network requests including custom icons and verify Windows helper behavior on a physical device.
- Preserve the README credit to Ernie Wright and NASA SVS/LRO for the CGI Moon Kit. Review each third-party logo's usage terms and document attribution before distribution. No blanket license or store approval is claimed.
