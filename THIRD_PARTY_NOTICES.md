# Third party parts inside Dikhao

All of these are bundled into the app at build time. Nothing loads from the internet when the app runs.

| Part | Use in Dikhao | Licence |
|---|---|---|
| Noto Nastaliq Urdu, Noto Naskh Arabic (Google) | Urdu and Arabic text | SIL Open Font License 1.1 |
| Gulzar | Urdu display text | SIL Open Font License 1.1 |
| Amiri | Arabic and Quran text | SIL Open Font License 1.1 |
| Scheherazade New (SIL) | Arabic text | SIL Open Font License 1.1 |
| Inter | English text | SIL Open Font License 1.1 |
| Lucide icons | Buttons and menus | ISC licence |
| Tabler Icons | Icons users insert on slides (`src/js/data/icon-set.js`) | MIT licence, Copyright (c) 2020-2024 Paweł Kuna |
| esbuild | Build tool (not shipped) | MIT licence |

## qrcode-generator 1.4.4

Used to draw the QR code for the phone remote. Bundled into the app; nothing loads from the internet.
Copyright (c) 2009 Kazuhiko Arase. MIT licence: https://github.com/kazuhikoarase/qrcode-generator/blob/master/LICENSE
"QR Code" is a registered trademark of DENSO WAVE INCORPORATED.
