# My planner as an installable app

This folder is a complete web app (no build step). Put it on any HTTPS static host, for example Netlify Drop, Cloudflare Pages or GitHub Pages, open the address on a phone and choose "Add to Home Screen".

- Data stays on that device. Move it from the Claude version with Preferences > Save a backup, then Restore a backup.
- Barcodes are looked up on Open Food Facts.
- Reading meal photos, labels and descriptions needs Claude, so those work only in the Claude version until a small server with a Claude API key is added. Never put an API key in these files.
- For the App Store or Google Play, wrap this same folder with Capacitor.

Training, nutrition targets and check-ins are blank until the person loads a private setup file or fills them in. Health data stays in the browser's own storage: never commit setup files or backups. There is no analytics, and fonts are served from this folder.

Apple Calendar: tasks and trips make a calendar file on the phone. Events come in as text copied by an iPhone Shortcut (steps are in Plan > Apple Calendar).

## Deen section

Prayer times and the qibla are calculated on the device with [Adhan JS](https://github.com/batoulapps/adhan-js) (MIT, `vendor/`). The location stays in the browser's own storage.

`quran/` holds one file per surah: Arabic (Uthmani text, Hafs, King Fahd Complex encoding), a pronunciation and an English translation (Saheeh International, unchanged), collected from [quran-api](https://github.com/fawazahmed0/quran-api). The pronunciation is generated from the Arabic by rule and was compared with the Tanzil transliteration. Surah names are from [quran-json](https://github.com/risan/quran-json) (CC BY). Arabic is set in Amiri Quran (OFL, `fonts/`).
