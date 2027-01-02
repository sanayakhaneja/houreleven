# Hour Eleven

A daily climate app for your city. Pick a city and what you care about; that choice picks the facts, habits and articles. Every day opens with today's weather against the same date in past years, then the Bin Sorter, a fact, Habit Hero, a second card on your topic, and The Green St. Journal. Plain HTML, CSS and JavaScript, no build step.

| File | What it holds |
|---|---|
| `index.html`, `styles.css`, `fonts/` | Page, colors and type, from the first portal |
| `home.js` | Every card, and `curate()`, which builds the page from the chosen topics |
| `portal.js` | Sanaya's own Bin Sorter items, Habit Hero habits and Swap Shop swaps |
| `facts.js` | Facts by topic, each with its source |
| `journal.js` | Articles by city, plus hopeful stories. Update these often |
| `events.js`, `city-packs.js` | Events, groups and local rules by city |
| `core.js`, `heat-data.js`, `places.js` | Temperature records and city search |
| `weather-data.js`, `waste-atlas.js`, `art.js` | Hazards, the Waste Atlas, the spiral |

Live data: weather.gov forecasts and alerts, ACIS station records (same date in past years, US only), FEMA National Risk Index, OpenFEMA, Open-Meteo (CC BY 4.0; its free tier is for non-commercial use) and NASA POWER. Places: GeoNames (CC BY 4.0). Fonts: Yeseva One and Newsreader (SIL Open Font License).

Preview only for now: sign-up, city against city, and Plus do not save, send or charge anything.
