# Hour Eleven

A climate education site with two pages: Heat Meter and Extreme Weather Events.
Plain HTML, CSS and JavaScript. There is nothing to install or build; open the site through any web server.

| File | What it holds |
|---|---|
| `index.html` | Page structure and wording |
| `styles.css` | Colors, type and layout |
| `app.js` | Logic and drawing |
| `heat-data.js` | Stored temperature records and city list |
| `places.js` | Which continent each country belongs to |
| `weather-data.js` | Hazard profiles by city |
| `world-map.js` | Map outlines |
| `netlify.toml` | Hosting settings |

Places and populations: [GeoNames](https://www.geonames.org/), CC BY 4.0. Weather: [Open-Meteo](https://open-meteo.com/), CC BY 4.0, and NASA POWER.

## Our Home (the personal city page)

- `home.js` builds the deck. Alerts (weather.gov), risk ratings (FEMA National Risk Index) and past disasters (OpenFEMA) load live for any US city.
- `city-packs.js` holds local knowledge: bin rules, alert sign-ups, good news. To add a city, copy an entry, change every field, and link a source for each card.
- `manifest.webmanifest`, `sw.js` and the icons make the site installable on a phone. The same files can be wrapped for the app stores with Capacitor.
