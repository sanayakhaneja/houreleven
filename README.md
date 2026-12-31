# Hour Eleven

A daily climate app for your city: five cards a day (what is happening now, a guess, something to learn, something from nature, something to do), then everything else for anyone who wants more. Plain HTML, CSS and JavaScript, no build step.

| File | What it holds |
|---|---|
| `index.html`, `styles.css`, `fonts/` | Page, colors and type. Add `?colors=a`, `b`, `c` or `d` to the address to compare palettes |
| `home.js` | Every card, the daily rotation (`DAILY`), the closing lines (`LAST`, `DAYLINES`), habits and guesses |
| `art.js` | The moving nature drawings |
| `city-packs.js` | Local rules, alerts and good news. To add a city, copy an entry and link a source for each card |
| `events.js` | Events and groups by city. Past events hide themselves |
| `core.js`, `heat-data.js`, `places.js` | Temperature records and city search |
| `weather-data.js`, `waste-atlas.js` | Hazard profiles and the Waste Atlas |
| `manifest.webmanifest`, `sw.js`, icons | Make it installable on a phone |

Live data: weather.gov alerts, FEMA National Risk Index, OpenFEMA, Open-Meteo (CC BY 4.0; its free tier is for non-commercial use) and NASA POWER. Places: GeoNames (CC BY 4.0). Fonts: Yeseva One and Hanken Grotesk (SIL Open Font License).

Preview only for now: sign-up, city against city, and Plus do not save, send or charge anything.
