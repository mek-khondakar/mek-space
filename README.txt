MEK SPACE — v4.4.0
English / বাংলা · Chrome New Tab dashboard
https://github.com/mek-khondakar/mek-space

https://raw.githubusercontent.com/mek-khondakar/mek-space/main/windows/MEK%20Space%20Updater.exe

Windows 10 / 11 · One-time setup

1. Existing users should export a dashboard backup. Run MEK Space Updater.exe from Downloads, outside the extension folder. Requires .NET Framework 4.8 and desktop Chrome. The EXE has no Windows publisher certificate. Check the SHA-256 value before running it.
2. Existing users must click Browse and select the exact local MEK Space folder loaded in Chrome. Use a dedicated folder, never a Git checkout. New users can keep the default. Click Install updater.
3. Open chrome://extensions/ and keep Developer mode on for this unpacked extension, including after setup. For an existing installation, click Reload once. New users click Load unpacked and select the path from Copy path.
4. In a new tab, open Settings → Software updates → Connect updater. Approve native messaging once. Look for “Windows updater connected.”
5. For future signed versions, click Update Now. Keep Chrome open until the extension reloads and open a new tab to verify Installed version. Chrome may request new permissions separately.

Windows 10 / 11 · একবারের সেটআপ

১. আগে থেকেই ব্যবহার করলে ড্যাশবোর্ডের ব্যাকআপ নিন। এক্সটেনশনের ফোল্ডারের বাইরে Downloads থেকে MEK Space Updater.exe চালান। ডেস্কটপ Chrome ও .NET Framework 4.8 লাগবে। EXE-তে Windows পাবলিশার সার্টিফিকেট নেই। চালানোর আগে SHA-256 মিলিয়ে নিন।
২. আগের ব্যবহারকারী হলে Browse থেকে Chrome-এ লোড করা MEK Space-এর ঠিক আগের ফোল্ডারটি বেছে নিন। Git-এর ফোল্ডার বা অন্য কাজের ফোল্ডার ব্যবহার করবেন না। নতুন হলে ডিফল্ট পাথ রাখুন। Install updater চাপুন।
৩. chrome://extensions/ খুলে Developer mode চালু করুন। সেটআপের পরও এটি চালু রাখুন। আগের MEK Space থাকলে একবার Reload করুন। নতুন হলে Load unpacked থেকে Copy path-এ পাওয়া ফোল্ডারটি বেছে নিন।
৪. নতুন ট্যাবে সেটিংস → সফটওয়্যার আপডেট → আপডেটার সংযুক্ত করুন চাপুন। Chrome অনুমতি চাইলে যাচাই করে দিন। সংযোগ সফল হওয়ার বার্তা দেখুন।
৫. পরের সই করা সংস্করণ এলে এখনই আপডেট করুন চাপুন। রিলোড হওয়া পর্যন্ত Chrome খোলা রাখুন। নতুন ট্যাবে বর্তমান সংস্করণ দেখুন। নতুন কোনো অনুমতি লাগলে Chrome আলাদাভাবে চাইতে পারে।

SHA-256 · MEK Space Updater.exe
cf1f91cb956e6c0afd966fdcd0cbc30fd22a2e471da47df2631cae803c67958b

OPTIONAL MANUAL ZIP INSTALLATION · DESKTOP CHROME
1. Choose Code → Download ZIP, then extract the ZIP.
2. Open chrome://extensions in desktop Chrome.
3. Enable Developer mode, then click Load unpacked.
4. Select the extracted repository folder containing manifest.json.
5. Open a new tab. If Chrome asks whether to keep the new-tab change, choose Keep it.
6. Select Weather → Location to choose your city. The default is Dhaka, Bangladesh.

Keep the extracted folder in place. Standard Android Chrome cannot install desktop extensions. For existing installations, see the update steps below.

বাংলা নির্দেশনা

১. ডেস্কটপ Chrome-এ প্রথমবার ইনস্টল করতে Code → Download ZIP থেকে ZIP ডাউনলোড করে এক্সট্র্যাক্ট করুন।
২. chrome://extensions/ খুলে Developer mode চালু করুন।
৩. Load unpacked চাপুন এবং যে ফোল্ডারে manifest.json আছে সেটি নির্বাচন করুন।
৪. নতুন ট্যাব খুলুন। Chrome অনুমতি চাইলে Keep it বেছে নিন। ফোল্ডারটি একই জায়গায় রাখুন।
৫. আবহাওয়া → স্থান থেকে নিজের শহর নির্বাচন করুন। শুরুতে ঢাকা নির্বাচন করা থাকে।

আগে থেকেই MEK Space ব্যবহার করলে নিচের আপডেটের ধাপগুলো অনুসরণ করুন।

Language settings

English — Open a new tab and click the ⚙️ Settings button in the bottom-right corner. Expand Language & identity and select English or বাংলা. MEK Space applies and saves your choice immediately.

বাংলা — নতুন ট্যাব খুলে নিচের ডান কোণের ⚙️ সেটিংস চাপুন। ভাষা ও পরিচয় খুলে English অথবা বাংলা বেছে নিন। ভাষা সঙ্গে সঙ্গে বদলে যাবে এবং আপনার পছন্দ স্বয়ংক্রিয়ভাবে সেভ হবে।

v4.4.0 — Smart Update System

Check for updates

English — ⚙️ Settings → Software updates → Check for updates
বাংলা — ⚙️ সেটিংস → সফটওয়্যার আপডেট → আপডেট খুঁজুন

Automatic checks are on by default. Turn off Check for updates automatically to stop automatic checks. You can still check manually and read the results in Settings.

ডিফল্টভাবে MEK Space নিজেই আপডেট খোঁজে। স্বয়ংক্রিয়ভাবে আপডেট খুঁজুন বন্ধ করলেও নিজে আপডেট খুঁজতে এবং সেটিংসে ফলাফল দেখতে পারবেন।

English

- Automatic checks — Each visible dashboard checks on opening, then normally at six-hour intervals while visible. A new tab starts its own interval.
- Reconnection — A visible dashboard checks again when the connection returns or you re-enable automatic checks.
- Release notes — New versions include notes in your selected language.
- Remind me later — Hide the notice for that version for 24 hours.
- Installation — Download and use **Update Now** after Windows setup or download the ZIP.

বাংলা

- স্বয়ংক্রিয় পরীক্ষা — ড্যাশবোর্ড খুললে আপডেট খোঁজা হয়। ট্যাবটি দৃশ্যমান থাকলে সাধারণত প্রতি ৬ ঘণ্টা পর আবার খোঁজা হয়। প্রতিটি ট্যাবের হিসাব আলাদা।
- পুনঃসংযোগ — ইন্টারনেট সংযোগ ফিরলে বা স্বয়ংক্রিয়ভাবে আপডেট খোঁজা আবার চালু করলে দৃশ্যমান ড্যাশবোর্ড নতুন করে আপডেট খোঁজে।
- পরিবর্তনের বিবরণ — নতুন সংস্করণে কী বদলেছে তা আপনার নির্বাচিত ভাষায় দেখায়।
- নোটিশ — পরে মনে করিয়ে দিন চাপলে ওই সংস্করণের নোটিশ ২৪ ঘণ্টা লুকানো থাকবে।
- ইনস্টলেশন — Windows আপডেটার সংযুক্ত থাকলে এক ক্লিকে আপডেট করুন। চাইলে ZIP ব্যবহার করুন।

Updating an existing installation manually (ZIP fallback)

Do not uninstall the extension or move its folder. Back up your data before replacing files. If you use v4.2.1 or earlier, install v4.3.0 or later manually once to start receiving update notices.

আগের এক্সটেনশন আনইনস্টল করবেন না বা তার ফোল্ডারের অবস্থান বদলাবেন না। ফাইল প্রতিস্থাপনের আগে ব্যাকআপ নিন। v4.2.1 বা তার আগের সংস্করণ ব্যবহার করলে আপডেটের নোটিশ পেতে প্রথমবার নিজে v4.3.0 বা পরের সংস্করণ ইনস্টল করুন।

English

1. Go to Settings → Backup & restore → Export all data. Keep the JSON backup.
2. Download the latest ZIP (https://github.com/mek-khondakar/mek-space/archive/refs/heads/main.zip) and extract it.
3. Copy the contents of mek-space-main into the existing extension folder, replacing the old files. Keep manifest.json at the folder root.
4. Open chrome://extensions/ and click Reload on MEK Space.
5. If Chrome asks, review and approve the GitHub host permission for update checks.
6. Open a new tab and verify Settings → Software updates → Installed version. If data is missing, use Backup & restore → Import to restore your backup.

বাংলা

1. সেটিংস → ব্যাকআপ ও রিস্টোর → সব তথ্য এক্সপোর্ট চাপুন। JSON ব্যাকআপটি রেখে দিন।
2. সর্বশেষ ZIP ডাউনলোড করুন (https://github.com/mek-khondakar/mek-space/archive/refs/heads/main.zip) এবং এক্সট্র্যাক্ট করুন।
3. mek-space-main ফোল্ডারের ভেতরের ফাইল ও ফোল্ডারগুলো আগের এক্সটেনশন ফোল্ডারে কপি করে পুরোনো ফাইলগুলো প্রতিস্থাপন করুন। manifest.json সরাসরি আগের ফোল্ডারেই রাখুন।
4. chrome://extensions/ খুলে MEK Space-এর Reload বাটনে ক্লিক করুন।
5. Chrome অনুমতি চাইলে আপডেট খোঁজার জন্য GitHub হোস্টের অনুমতি যাচাই করে অনুমোদন দিন।
6. নতুন ট্যাব খুলে সেটিংস → সফটওয়্যার আপডেট → বর্তমান সংস্করণ যাচাই করুন। ডেটা না পেলে ব্যাকআপ ও রিস্টোর → ইমপোর্ট থেকে ব্যাকআপ ফিরিয়ে আনুন।

PRIVACY & PERMISSIONS · গোপনীয়তা ও অনুমতি

Host permissions · হোস্টের অনুমতি
- api.open-meteo.com — Forecasts use the selected city’s coordinates. — আবহাওয়ার জন্য নির্বাচিত শহরের স্থানাঙ্ক পাঠানো হয়।
- geocoding-api.open-meteo.com — City searches send the search text and interface language. — শহর খোঁজার সময় অনুসন্ধানের লেখা ও ইন্টারফেসের ভাষা পাঠানো হয়।
- raw.githubusercontent.com — The installed extension reads the version and release notes. — ইনস্টল করা এক্সটেনশন সংস্করণ নম্বর ও পরিবর্তনের বিবরণ পড়ে।

The GitHub entry in manifest.json is https://raw.githubusercontent.com/mek-khondakar/mek-space/*. Chrome ignores the path for host permissions (https://developer.chrome.com/docs/extensions/develop/concepts/match-patterns). The permission covers the entire HTTPS host. The automatic version check only requests main/update.json (https://raw.githubusercontent.com/mek-khondakar/mek-space/main/update.json). The web demo reads update.json alongside the page.

হোস্টের অনুমতি নির্ধারণের সময় Chrome ঠিকানার পাথ উপেক্ষা করে। তাই অনুমতি পুরো https://raw.githubusercontent.com হোস্টে প্রযোজ্য। ইনস্টল করা এক্সটেনশন আপডেট খোঁজার সময় শুধু এই রিপোজিটরির main/update.json পড়ে। ওয়েব ডেমোতে একই পেজের ফোল্ডার থেকে update.json পড়া হয়।

Extension permissions · এক্সটেনশনের অনুমতি
- nativeMessaging — Optional · ঐচ্ছিক — Connect Windows updater · Windows আপডেটার সংযুক্ত করা
- storage — Required · আবশ্যিক — Extension storage and backups — এক্সটেনশনের তথ্য সংরক্ষণ ও ব্যাকআপ
- alarms — Required · আবশ্যিক — Schedule reminders — নির্ধারিত সময়ে রিমাইন্ডার চালু করা
- bookmarks — Optional · ঐচ্ছিক — Import Chrome bookmarks — Chrome বুকমার্ক ইমপোর্ট করা
- notifications — Optional · ঐচ্ছিক — Show reminder alerts — রিমাইন্ডারের নোটিফিকেশন দেখানো
- tabs — Optional · ঐচ্ছিক — Show the title of a tab playing audio — যে ট্যাবে অডিও চলছে তার শিরোনাম দেখানো
- Microphone — Separate browser prompt · আলাদা অনুমতি — Visualize ambient sound locally — ডিভাইসেই আশপাশের শব্দের মাত্রা দেখানো

English

- Dashboard data stays in your browser by default. Export all data includes notes, tasks, calendar events, timer state, shortcuts, settings, countdown goals, task history, the selected weather city and phrase language. The temporary weather cache is excluded.
- Upload to Chrome Sync requires confirmation. The backup includes notes and events. Custom wallpaper images stay on your device. Restoring a backup replaces local dashboard data. Calendar events do not sync with Google Calendar. Reminders are a separate feature.
- Open-Meteo (https://open-meteo.com/) provides city search and weather without GPS access. Update checks omit credentials and send no dashboard content to GitHub. The version check reads release metadata. The optional Windows helper downloads the archive from codeload.github.com on setup or update and installs only verified runtime files. Online services may receive connection details such as your IP address.
- The 34 default icons are bundled. For custom public shortcuts, Google’s favicon service may receive the hostname. Searches go to your chosen search provider.
- Microphone access is off by default. Audio Orbit processes microphone input locally without recording, saving or uploading audio.

বাংলা

- ডিফল্টভাবে ড্যাশবোর্ডের তথ্য আপনার ব্রাউজারেই থাকে। সব তথ্য এক্সপোর্ট করলে নোট, কাজ, ক্যালেন্ডারের ইভেন্ট, টাইমারের অবস্থা, শর্টকাট, সেটিংস, কাউন্টডাউনের লক্ষ্য, কাজের ইতিহাস, আবহাওয়ার শহর ও বাক্য শেখার ভাষা ব্যাকআপে থাকে। আবহাওয়ার অস্থায়ী ক্যাশ এতে থাকে না।
- Chrome Sync-এ আপলোড করার আগে আপনার সম্মতি চাওয়া হয়। ব্যাকআপে নোট ও ইভেন্টও থাকে। কাস্টম ওয়ালপেপার ডিভাইসেই থাকে। ব্যাকআপ রিস্টোর করলে স্থানীয় ডেটা প্রতিস্থাপিত হয়। ক্যালেন্ডারের ইভেন্ট Google Calendar-এর সঙ্গে সিঙ্ক হয় না। রিমাইন্ডার আলাদা সুবিধা।
- Open-Meteo থেকে শহর ও আবহাওয়ার তথ্য পেতে GPS লাগে না। আপডেট খোঁজার সময় GitHub-এ ড্যাশবোর্ডের তথ্য বা লগইনের তথ্য পাঠানো হয় না। এক্সটেনশন সংস্করণ নম্বর ও বিবরণ পড়ে। Windows আপডেটার সেটআপ বা আপডেটের সময় codeload.github.com থেকে আর্কাইভ নামিয়ে কেবল স্বাক্ষর দিয়ে যাচাই করা ফাইল ইনস্টল করে। অনলাইন সেবাগুলো আপনার IP ঠিকানার মতো সংযোগের তথ্য পেতে পারে।
- ডিফল্ট ৩৪টি আইকন এক্সটেনশনেই থাকে। নতুন পাবলিক শর্টকাটের আইকনের জন্য Google-এর favicon সেবায় সাইটের হোস্টনেম পাঠানো হতে পারে। সার্চের লেখা আপনার নির্বাচিত সার্চ ইঞ্জিনে যায়।
- শুরুতে মাইক্রোফোন বন্ধ থাকে। অনুমতি দিলে Audio Orbit ডিভাইসেই শব্দের মাত্রা বিশ্লেষণ করে। অডিও রেকর্ড, সংরক্ষণ বা আপলোড করে না।

FEATURES
- 34 bundled, authentic website brand/favicons, grouped in six categories.
- Google/Bing/DuckDuckGo search, editable shortcuts, clock/date, Arabic Hijri
  civil calendar (calculated, not official moon sighting).
- English/Bangla interface with bundled Bengali fonts and localized numerals.
- Weather via Open-Meteo current weather and geocoding APIs, refreshed every
  15 minutes while a tab is open. Offline cached readings are explicitly marked.
- Task list, 15/25/50-minute focus timer, quick notes, animated week/month calendar with local events, world clock.
- Themes, custom wallpaper, widget visibility, dashboard backup and restore.
- Settings > Manage apps: select a category, add/edit/remove apps, and choose rounded square, circle, hexagon or triangle shapes. Individual apps can override their category shape. App/shape changes save immediately.

Weather and external websites require internet. Focus timer completion feedback requires an open dashboard. The extension is distributed through GitHub. Brand icons belong to their respective owners.
