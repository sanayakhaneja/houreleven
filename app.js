// Hour Eleven: Heat Meter and Extreme Weather Events.
// Data lives in heat-data.js, weather-data.js and world-map.js; this file is the logic and the drawing.
{
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const chip = (act, v, label, on) => `<button type="button" class="chip" data-act="${act}" data-v="${esc(v)}" aria-pressed="${!!on}">${esc(label)}</button>`;
const PAGES = { 'heat-meter': 'Heat Meter', 'extreme-weather': 'Extreme Weather' };

// Claude, when this view offers it: used for cities outside the built-in set and for translation.
const claudeReady = window.claude && window.claude.use ? window.claude.use('sample').catch(() => null) : Promise.resolve(null);
const withTimeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);

class App {
  state = {
    page: 'heat-meter',
    rcCity: 'New York', rcPlace: null, rcQuery: '', rcSpan: '1 year', rcUnit: 'celsius', rcSource: 'openmeteo',
    pkCont: '', pkIso: '', // how far the place picker is drilled down: neither = continents, pkCont = countries, both = cities
    rcData: [], rcMode: '', rcStoredName: '', rcStoredKm: 0, rcSavedAt: 0, rcLoading: true, rcError: null,
    rkSel: null, rkZoom: null, rkQuery: '', rkMsg: '', rkSet: null,
    lang: 'en', translating: false,
  };
  root = $('app');
  rcToken = 0;
  heatDb = HE.heat;
  rkExtra = HE.storm;
  riskProfiles = HE.riskProfiles;
  worldCountries = HE.worldCountries;
  langs = ['en', 'es', 'fr', 'zh', 'hi', 'ar', 'pt', 'bn', 'ru', 'ja'];
  langNames = { en: 'English', es: 'Español', fr: 'Français', zh: '中文', hi: 'हिन्दी', ar: 'العربية', pt: 'Português', bn: 'বাংলা', ru: 'Русский', ja: '日本語' };
  langFull = { en: 'English', es: 'Spanish', fr: 'French', zh: 'Mandarin Chinese (Simplified)', hi: 'Hindi', ar: 'Arabic', pt: 'Portuguese', bn: 'Bengali', ru: 'Russian', ja: 'Japanese' };
  transCache = {};
  requested = {};
  nodeOrig = new WeakMap();

  setState(patch, cb) { Object.assign(this.state, patch); this.render(); if (cb) cb(); }
  forceUpdate() { this.render(); }

  // ---- shared lists ----
  rcCities = [
    { name: 'New York', lat: 40.71, lon: -74.01 },
    { name: 'Los Angeles', lat: 34.05, lon: -118.24 },
    { name: 'Denver', lat: 39.74, lon: -104.99 },
    { name: 'London', lat: 51.51, lon: -0.13 },
    { name: 'Geneva', lat: 46.20, lon: 6.14 },
    { name: 'Paris', lat: 48.86, lon: 2.35 },
    { name: 'Stockholm', lat: 59.33, lon: 18.07 },
    { name: 'Tokyo', lat: 35.68, lon: 139.69 },
    { name: 'Shanghai', lat: 31.23, lon: 121.47 },
    { name: 'Seoul', lat: 37.57, lon: 126.98 },
    { name: 'Delhi', lat: 28.61, lon: 77.21 },
    { name: 'Mumbai', lat: 19.08, lon: 72.88 },
    { name: 'Singapore', lat: 1.35, lon: 103.82 },
    { name: 'Jakarta', lat: -6.21, lon: 106.85 },
    { name: 'Bangkok', lat: 13.73, lon: 100.49 },
    { name: 'Dubai', lat: 25.20, lon: 55.27 },
    { name: 'Cairo', lat: 30.04, lon: 31.24 },
    { name: 'Lagos', lat: 6.52, lon: 3.38 },
    { name: 'Nairobi', lat: -1.29, lon: 36.82 },
    { name: 'Johannesburg', lat: -26.20, lon: 28.05 },
  ];

  rcSpans = [
    { label: '1 year', days: 364, bucket: 'week', size: '22px', unitNoun: 'week' },
    { label: '5 years', years: 5, bucket: 'year', unitNoun: 'year' },
    { label: '10 years', years: 10, bucket: 'year', unitNoun: 'year' },
    { label: '20 years', years: 20, bucket: 'year', unitNoun: 'year' },
    { label: '30 years', years: 30, bucket: 'year', unitNoun: 'year' },
    { label: '50 years', years: 50, bucket: 'year', unitNoun: 'year' },
    { label: '70 years', years: 70, bucket: 'year', unitNoun: 'year' },
    { label: '100 years', years: 100, bucket: 'year', unitNoun: 'year' },
  ];

  riskLevels = { severe: '#0f3b34', high: '#1a5045', rising: '#24604f', watch: '#2f6d5e' };

  riskFamilies = [
    { id: 'heat', label: 'heat', color: '#0f3b34', re: /heat/i },
    { id: 'water', label: 'flood and rain', color: '#0f3b34', re: /flood|rain|monsoon/i },
    { id: 'sea', label: 'sea level', color: '#0f3b34', re: /sea level|coastal|sinking|subsid|snowpack/i },
    { id: 'storm', label: 'storms and cyclones', color: '#0f3b34', re: /storm|cyclone|typhoon|hurricane/i },
    { id: 'fire', label: 'fire and smoke', color: '#0f3b34', re: /fire|smoke|air quality|haze|dust/i },
    { id: 'dry', label: 'drought and water', color: '#0f3b34', re: /drought|water/i },
  ];

  sampleCities(pool, n, current) {
    const rest = pool.slice();
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = rest[i]; rest[i] = rest[j]; rest[j] = t;
    }
    const picked = rest.slice(0, n);
    // keep the currently-selected city visible in the new hand
    if (current && !picked.some((c) => (c.id || c.name) === (current.id || current.name))) picked[0] = current;
    return picked;
  }

  // page copy rule: "and", never a plus sign between words; with noDash, no hyphens or dashes either
  plainText(t, noDash) {
    let out = String(t || '').replace(/\s+\+\s+/g, ' and ');
    if (noDash) out = out.replace(/\s*[\u2013\u2014]\s*/g, ', ').replace(/(\w)-(\w)/g, '$1 $2');
    return out;
  }

  // ---- places, population, stored temperature record ----
  fmtPop(n) {
    if (!n) return '';
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1e3) return Math.round(n / 1e3) + 'K';
    return String(n);
  }

  // population + country lookup, cached; keyed by plain city name
  cityMeta(name) {
    if (!name) return '';
    const key = name.split(',')[0].trim().toLowerCase();
    if (key === 'antarctica') return 'no permanent population · the seventh continent';
    this.cityMetaCache = this.cityMetaCache || {};
    if (this.cityMetaCache[key] !== undefined) return this.cityMetaCache[key];
    this.cityMetaCache[key] = ''; // mark in-flight
    fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(key) + '&count=1&language=en')
      .then((r) => r.json())
      .then((j) => {
        const r0 = j.results && j.results[0];
        if (!r0) return;
        const bits = [];
        if (r0.population) bits.push('population ' + this.fmtPop(r0.population));
        if (r0.country) bits.push(r0.country);
        this.cityMetaCache[key] = bits.join(' · ');
        this.forceUpdate();
      })
      .catch(() => {
        const g = this.gazFind(key);
        if (!g) { delete this.cityMetaCache[key]; return; }
        const bits = [];
        if (g.pop) bits.push('population ' + this.fmtPop(g.pop));
        if (g.country) bits.push(g.country);
        this.cityMetaCache[key] = bits.join(' · ');
        this.forceUpdate();
      });
    return this.cityMetaCache[key];
  }

  // ---- stored place + temperature database ----
  // Built into the page so the Heat Meter never depends on a second file loading. Same content as heat-meter-data.js:
  // cities = [name, iso2, lat, lon, population, firstYear, annual means x100, last 12 monthly means x10];

  heatNorm(str) {
    return String(str || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]+/g, (ch) => (/^[\u0300-\u036f]+$/.test(ch) ? '' : ' ')).replace(/\s+/g, ' ').trim();
  }

  // "City, Country" for any place name, the one format every page prints. Country comes from the stored
  // database or gazetteer, else from the live geocoder's answer; a name that already carries one is kept.
  placeLabel(name) {
    const raw = String(name || '').trim();
    if (!raw) return '';
    const cap = (t) => (t === t.toLowerCase() ? t.split(' ').map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(' ') : t);
    const parts = raw.split(',').map((x) => x.trim()).filter(Boolean);
    const city = cap(parts[0]);
    if (this.heatNorm(city) === 'antarctica') return 'Antarctica';
    let country = parts.length > 1 ? cap(parts.slice(1).join(', ')) : '';
    if (!country && this.heatDb) {
      const key = this.heatNorm(parts[0]);
      const hit = this.heatIndex()[key] || this.heatDb.gazetteer.find((g) => this.heatNorm(g[0]) === key);
      if (hit) country = this.countryName(hit[1]);
    }
    if (!country) {
      const live = (this.cityMeta(parts[0]) || '').split('·').map((x) => x.trim()).find((x) => x && !/population|permanent|continent/i.test(x));
      if (live) country = live;
    }
    return country && this.heatNorm(country) !== this.heatNorm(city) ? city + ', ' + country : city;
  }

  // the matching second line: "population 8.2M" (country lives in the title now)
  placePop(name) {
    const m = (this.cityMeta(String(name || '').split(',')[0]) || '').split('·').map((x) => x.trim());
    return m.find((x) => /population/i.test(x)) || '';
  }

  heatKm(lat1, lon1, lat2, lon2) {
    const r = Math.PI / 180;
    const a = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lon2 - lon1) * r / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(a));
  }

  countryName(iso) {
    try { return (new Intl.DisplayNames(['en'], { type: 'region' }).of(iso) || iso).replace(/ SAR China$/, ''); } catch (e) { return iso; }
  }

  heatIndex() {
    if (this.heatIdx || !this.heatDb) return this.heatIdx;
    const idx = {};
    this.heatDb.cities.forEach((c) => {
      idx[this.heatNorm(c[0])] = c;
      const bare = this.heatNorm(c[0].replace(/\(.*?\)/g, ''));
      if (bare && !idx[bare]) idx[bare] = c;
    });
    Object.keys(this.heatDb.aliases).forEach((k) => { const c = idx[this.heatNorm(this.heatDb.aliases[k])]; if (c) idx[this.heatNorm(k)] = c; });
    this.heatIdx = idx;
    return idx;
  }

  // the stored city for a place: by name first, otherwise the nearest stored city within 120 km
  heatStored(loc) {
    const idx = this.heatIndex();
    if (!idx || !loc) return null;
    const c = idx[this.heatNorm(String(loc.name || '').split(',')[0])];
    if (c && (loc.lat == null || this.heatKm(loc.lat, loc.lon, c[2], c[3]) < 400)) return { city: c, km: 0 };
    if (loc.lat == null) return null;
    let best = null, bestKm = 120;
    this.heatDb.cities.forEach((x) => { const km = this.heatKm(loc.lat, loc.lon, x[2], x[3]); if (km < bestKm) { best = x; bestKm = km; } });
    return best ? { city: best, km: Math.round(bestKm) } : null;
  }

  // offline place search over the stored cities + gazetteer; same shape as the live geocoder's answer
  gazFind(query) {
    if (!this.heatDb) return null;
    const q = this.heatNorm(String(query || '').split(',')[0]);
    if (!q) return null;
    const idx = this.heatIndex();
    const out = (name, iso, lat, lon, pop) => { const country = this.countryName(iso); return { name: (name + (country ? ', ' + country : '')).toLowerCase(), lat: lat, lon: lon, country: country, iso: iso, pop: pop || 0 }; };
    if (idx[q]) { const c = idx[q]; return out(c[0], c[1], c[2], c[3], c[4]); }
    const gz = this.heatDb.gazetteer;
    let hit = gz.find((g) => this.heatNorm(g[0]) === q);
    if (!hit && q.length >= 4) hit = gz.find((g) => this.heatNorm(g[0]).indexOf(q) === 0);
    if (hit) return out(hit[0], hit[1], hit[2], hit[3], hit[4] * 1000);
    if (q.length >= 4) { const k = Object.keys(idx).find((n) => n.indexOf(q) === 0); if (k) { const c = idx[k]; return out(c[0], c[1], c[2], c[3], c[4]); } }
    return null;
  }

  // year-by-year (or last-12-months) series from the stored database, in the same shape loadRc builds from live data
  storedSeries(loc, span) {
    const hit = this.heatStored(loc);
    if (!hit) return null;
    const c = hit.city;
    let data;
    if (span.bucket === 'year') {
      const all = c[6].map((v, i) => (v == null ? null : { label: String(c[5] + i), c: v / 100, n: 365 })).filter(Boolean);
      data = all.slice(Math.max(0, all.length - span.years));
    } else {
      data = c[7].map((v, i) => (v == null ? null : { label: this.heatDb.meta.months[i], c: v / 10, n: 30 })).filter(Boolean);
    }
    return data.length ? { data: data, name: c[0], km: hit.km } : null;
  }

  heatCacheGet(key) {
    try { const all = JSON.parse(localStorage.getItem('he_heat_cache') || '{}'); return all[key] || null; } catch (e) { return null; }
  }

  heatCachePut(key, data) {
    try {
      const all = JSON.parse(localStorage.getItem('he_heat_cache') || '{}');
      all[key] = { t: Date.now(), d: data.map((x) => [x.label, Math.round(x.c * 100) / 100, x.n]) };
      const keys = Object.keys(all).sort((a, b) => all[b].t - all[a].t);
      keys.slice(40).forEach((k) => { delete all[k]; });
      localStorage.setItem('he_heat_cache', JSON.stringify(all));
    } catch (e) {}
  }

  geocode(query, cb) {
    // live geocoder first; if it cannot be reached (or finds nothing), fall back to the stored gazetteer
    let done = false;
    const finish = (p) => { if (done) return; done = true; clearTimeout(timer); cb(p); };
    const local = () => finish(this.gazFind(query));
    const timer = setTimeout(local, 6000);
    if (this.geoDown && Date.now() - this.geoDown < 300000) { local(); return; }
    fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(query) + '&count=1&language=en')
      .then((r) => r.json())
      .then((j) => {
        if (j.results && j.results[0]) {
          const r0 = j.results[0];
          finish({ name: (r0.name + (r0.country ? ', ' + r0.country : '')).toLowerCase(), lat: r0.latitude, lon: r0.longitude, country: r0.country || '', iso: r0.country_code || '', pop: r0.population || 0 });
        } else local();
      })
      .catch(() => { this.geoDown = Date.now(); local(); });
  }

  // ---- Heat Meter ----
  rcFind() {
    const q = this.state.rcQuery.trim();
    if (!q) return;
    this.setState({ rcLoading: true, rcError: null });
    this.geocode(q, (p) => {
      if (p) this.goTo(p);
      else this.setState({ rcError: "couldn't find that place — try another spelling?", rcLoading: false });
    });
  }

  dayLabel(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return d + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1] + ' ' + y;
  }

  fmtDate(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  fmtDateNasa(d) {
    return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }

  fetchSeries(source, city, start, end) {
    if (source === 'nasa') {
      const url = 'https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M&community=RE'
        + '&latitude=' + city.lat + '&longitude=' + city.lon
        + '&start=' + this.fmtDateNasa(start) + '&end=' + this.fmtDateNasa(end) + '&format=JSON';
      return fetch(url).then((r) => r.json()).then((json) => {
        const p = json && json.properties && json.properties.parameter && json.properties.parameter.T2M;
        if (!p) throw new Error('no data');
        const times = [];
        const temps = [];
        Object.keys(p).sort().forEach((k) => {
          times.push(k.slice(0, 4) + '-' + k.slice(4, 6) + '-' + k.slice(6, 8));
          const v = p[k];
          temps.push((v == null || v <= -900) ? null : v);
        });
        return { times: times, temps: temps };
      });
    }
    const url = 'https://archive-api.open-meteo.com/v1/archive?latitude=' + city.lat + '&longitude=' + city.lon
      + '&start_date=' + this.fmtDate(start) + '&end_date=' + this.fmtDate(end)
      + '&daily=temperature_2m_mean&timezone=auto';
    return fetch(url).then((r) => r.json()).then((json) => {
      if (!json.daily || !json.daily.time) throw new Error('no data');
      return { times: json.daily.time, temps: json.daily.temperature_2m_mean };
    });
  }

  rcLocation() {
    if (this.state.rcPlace) return this.state.rcPlace;
    return this.rcCities.find((c) => c.name === this.state.rcCity) || this.rcCities[0];
  }

  // A finished series from this browser's own copy, or null. ERA5's free service counts one long request as
  // hundreds of calls, so nothing is asked for twice, and a long record also answers the shorter timespans.
  rcFromCache(source, city, span) {
    const day = (t) => new Date(t).toDateString();
    const fresh = (e) => (span.bucket === 'year' ? new Date(e.t).getFullYear() === new Date().getFullYear() : day(e.t) === day(Date.now()));
    const list = span.bucket === 'year' ? this.rcSpans.filter((s) => s.bucket === 'year' && s.years >= span.years) : [span];
    for (const s of list) {
      const e = this.heatCacheGet(this.rcKey(source, city, s));
      if (e && e.d && e.d.length && fresh(e)) return e.d.map((x) => ({ label: x[0], c: x[1], n: x[2] })).slice(span.years ? -span.years : 0);
    }
    return null;
  }

  rcKey(source, city, span) {
    return source + '|' + Number(city.lat).toFixed(2) + ',' + Number(city.lon).toFixed(2) + '|' + span.label;
  }

  // one live archive's daily readings, averaged into weeks or whole years
  async rcFromLive(source, city, span) {
    const end = new Date(Date.now() - 6 * 86400000);
    let start = new Date(end.getTime() - (span.bucket === 'year' ? (span.years + 1) * 366 : span.days) * 86400000);
    const floor = new Date(source === 'nasa' ? '1981-01-01' : '1940-01-01');
    if (start < floor) start = floor;
    const timeout = new Promise((resolve, reject) => setTimeout(() => reject(new Error('timeout')), 15000));
    const { times, temps } = await Promise.race([this.fetchSeries(source, city, start, end), timeout]);
    const buckets = new Map();
    times.forEach((t, i) => {
      if (temps[i] == null) return;
      const key = span.bucket === 'week' ? this.dayLabel(times[i - i % 7]) : t.slice(0, 4); // a week is named by its first day
      const b = buckets.get(key) || { label: key, sum: 0, n: 0 };
      b.sum += temps[i];
      b.n++;
      buckets.set(key, b);
    });
    // whole years only, and no stray day at the end posing as a week
    let data = [...buckets.values()].map((b) => ({ label: b.label, c: b.sum / b.n, n: b.n })).filter((d) => d.n >= (span.bucket === 'year' ? 360 : 4));
    if (span.years) data = data.slice(-span.years);
    if (!data.length) throw new Error('empty');
    this.heatCachePut(this.rcKey(source, city, span), data);
    return data;
  }

  // chosen archive first, then the other one, then the record stored in the page
  async loadRc() {
    const token = ++this.rcToken;
    const city = this.rcLocation();
    const span = this.rcSpans.find((s) => s.label === this.state.rcSpan);
    if (!city || !span) return;
    const chosen = this.state.rcSource;
    const order = [chosen, chosen === 'nasa' ? 'openmeteo' : 'nasa'];
    this.down = this.down || {}; // when each archive last refused; it is left alone for a minute
    const show = (data, used) => this.setState({ rcData: data, rcUsed: used, rcLoading: false, rcError: null, rcMode: 'live', rcStoredName: '', rcStoredKm: 0 });
    this.setState({ rcLoading: true, rcError: null });
    for (const source of order) {
      const have = this.rcFromCache(source, city, span);
      if (have) { show(have, source); return; }
      if (Date.now() - (this.down[source] || 0) < 60000) continue;
      try {
        const data = await this.rcFromLive(source, city, span);
        this.down[source] = 0;
        this.rcLiveDown = 0;
        if (token === this.rcToken) show(data, source);
        return;
      } catch (e) {
        this.down[source] = Date.now();
        if (token !== this.rcToken) return;
      }
    }
    this.rcLiveDown = Date.now();
    const st = this.storedSeries(city, span);
    if (st) { this.setState({ rcData: st.data, rcLoading: false, rcError: null, rcMode: 'stored', rcStoredName: st.name, rcStoredKm: st.km }); return; }
    this.setState({ rcData: [], rcLoading: false, rcMode: '', rcError: 'the weather archives are not answering right now, and ' + this.placeLabel(city.name).split(',')[0] + ' has no stored record — try again in a minute, or pick a nearby large city.' });
  }

  tempColor(c) {
    const stops = [
      [-10, [215, 236, 224]],
      [0, [169, 211, 193]],
      [10, [111, 174, 152]],
      [18, [63, 138, 119]],
      [25, [31, 107, 90]],
      [32, [20, 72, 63]],
      [40, [11, 44, 39]],
    ];
    if (c <= stops[0][0]) return 'rgb(' + stops[0][1].join(',') + ')';
    if (c >= stops[stops.length - 1][0]) return 'rgb(' + stops[stops.length - 1][1].join(',') + ')';
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const b = stops[i + 1];
      if (c >= a[0] && c <= b[0]) {
        const f = (c - a[0]) / (b[0] - a[0]);
        const rgb = a[1].map((v, j) => Math.round(v + (b[1][j] - v) * f));
        return 'rgb(' + rgb.join(',') + ')';
      }
    }
    return '#b8dbca';
  }

  // ---- place picker: continent, then country, then city ----
  // Every city the picker offers, biggest first: the stored cities plus the gazetteer. Places within 12 km of a
  // bigger one in the same country (boroughs, suburbs) are left out; the search box still finds them.
  places() {
    const local = !!this.rcLiveDown; // no live archive: offer only cities the stored record can answer
    if (this.placeList && this.placeLocal === local) return this.placeList;
    const contOf = {};
    Object.keys(HE.continents).forEach((k) => HE.continents[k].codes.split(' ').forEach((iso) => { contOf[iso] = k; }));
    this.contByIso = contOf;
    const seen = {};
    const kept = {};
    const list = [];
    const add = (name, iso, lat, lon, pop, near) => {
      const key = this.heatNorm(name) + iso;
      const mates = kept[iso] || (kept[iso] = []);
      if (!contOf[iso] || seen[key] || mates.some((m) => this.heatKm(m.lat, m.lon, lat, lon) < near)) return;
      seen[key] = true;
      const country = this.countryName(iso);
      const p = { city: name, name: this.heatNorm(country) === this.heatNorm(name) ? name : name + ', ' + country, iso: iso, country: country, cont: contOf[iso], lat: lat, lon: lon, pop: pop, norm: this.heatNorm(name) };
      if (local && !this.heatStored(p)) return;
      mates.push(p);
      list.push(p);
    };
    this.heatDb.cities.slice().sort((a, b) => b[4] - a[4]).forEach((c) => add(c[0], c[1], c[2], c[3], c[4], 8));
    this.heatDb.gazetteer.forEach((g) => add(g[0], g[1], g[2], g[3], g[4] * 1000, 12));
    list.sort((a, b) => b.pop - a.pop || a.city.localeCompare(b.city));
    this.placeLocal = local;
    this.placeList = list;
    return list;
  }

  // open a level of the picker; the new choices burst out of whatever was clicked
  openLevel(cont, iso) {
    if (cont && iso) {
      const only = this.places().filter((p) => p.iso === iso);
      if (only.length === 1) { this.goTo(only[0]); return; }
    }
    this.setState({ pkCont: cont, pkIso: iso });
    this.burst();
    $('pk-stage').focus({ preventScroll: true });
  }

  // show a city, and line the picker up with where it is
  goTo(p, stay) {
    this.places();
    const cont = this.contByIso[p.iso] || '';
    const moved = !stay && (this.state.pkIso !== p.iso || this.state.pkCont !== cont);
    $('rc-query').value = '';
    this.setState({ rcPlace: p, rcCity: null, rcQuery: '', pkCont: cont, pkIso: cont ? p.iso : '' }, () => this.loadRc());
    if (moved) this.burst();
    if (innerWidth <= 820) $('rc-place').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  burst() {
    const from = this.origin;
    const stage = $('pk-stage');
    stage.scrollTop = 0;
    this.stageCue();
    if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = stage.getBoundingClientRect();
    // start no further away than the stage's own edge, so chips are not clipped on the way in
    const x = Math.max(box.left, Math.min(box.right, from.left + from.width / 2));
    const y = Math.max(box.top, Math.min(box.bottom, from.top + from.height / 2));
    [...stage.children].slice(0, 70).forEach((el, i) => {
      const r = el.getBoundingClientRect();
      el.animate([
        { transform: `translate(${x - r.left - r.width / 2}px, ${y - r.top - r.height / 2}px) scale(.2)`, opacity: 0 },
        { opacity: 1, offset: 0.4 },
        { transform: 'none', opacity: 1 },
      ], { duration: 480, delay: Math.min(i * 9, 260), easing: 'cubic-bezier(.2, 1.25, .35, 1)', fill: 'backwards' });
    });
  }

  stageCue() {
    const el = $('pk-stage');
    el.classList.toggle('more', el.scrollHeight - el.scrollTop - el.clientHeight > 12);
  }

  renderPicker() {
    const { pkCont: cont, pkIso: iso, rcPlace: sel } = this.state;
    const all = this.places();
    // redraw only what changed, so a loading chart never interrupts the animation
    const put = (id, html) => { const el = $(id); if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; } };
    const count = (n, one, many) => n.toLocaleString('en') + ' ' + (n === 1 ? one : many);
    const here = cont ? all.filter((p) => p.cont === cont) : all;
    const contName = cont ? HE.continents[cont].name : '';

    let html, hint;
    if (!cont) {
      html = Object.keys(HE.continents).map((k) => {
        const mine = all.filter((p) => p.cont === k);
        return `<button type="button" class="tile" data-act="pkCont" data-v="${k}"><b>${HE.continents[k].name}</b><span>${count(new Set(mine.map((p) => p.iso)).size, 'country', 'countries')}, ${count(mine.length, 'city', 'cities')}</span></button>`;
      }).join('');
      hint = 'Pick a continent to open its countries';
    } else if (!iso) {
      const n = {};
      here.forEach((p) => { n[p.iso] = (n[p.iso] || 0) + 1; });
      const list = Object.keys(n).map((k) => ({ iso: k, name: this.countryName(k), n: n[k] })).sort((a, b) => a.name.localeCompare(b.name));
      html = list.map((c) => `<button type="button" class="chip" data-act="pkIso" data-v="${c.iso}">${esc(c.name)} <small>${c.n}</small></button>`).join('');
      hint = count(list.length, 'country or territory', 'countries and territories') + ' in ' + contName;
    } else {
      const mine = here.filter((p) => p.iso === iso);
      html = mine.map((p) => chip('pkCity', all.indexOf(p), p.city, sel && sel.name === p.name)).join('');
      hint = count(mine.length, 'city', 'cities') + ' in ' + this.countryName(iso) + (mine.length > 1 ? ', biggest first' : '');
    }
    $('pk-stage').className = cont ? '' : 'continents';
    put('pk-stage', html);
    $('pk-stage').setAttribute('aria-label', hint);
    $('pk-hint').textContent = hint;
    this.stageCue();

    // the trail: every earlier choice stays clickable
    const trail = [['', '', 'World']];
    if (cont) trail.push([cont, '', contName]);
    if (iso) trail.push([cont, iso, this.countryName(iso)]);
    let city = iso && sel && sel.iso === iso ? this.placeLabel(sel.name).split(',')[0] : '';
    if (city === this.countryName(iso)) city = ''; // Singapore is both
    put('pk-crumbs', trail.map(([c, k, label], i) => (i === trail.length - 1 && !city ? `<strong aria-current="true">${esc(label)}</strong>`
      : `<button type="button" data-crumb="${c}|${k}">${esc(label)}</button><i aria-hidden="true"></i>`)).join('') + (city ? `<strong aria-current="true">${esc(city)}</strong>` : ''));
  }

  // type-ahead over countries and cities; anything else goes to the live place finder
  startSearch() {
    const input = $('rc-query');
    const box = $('rc-hits');
    let hits = [], at = -1;
    const close = () => { box.hidden = true; at = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
    const mark = () => {
      [...box.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === at)));
      if (at >= 0) input.setAttribute('aria-activedescendant', 'hit-' + at); else input.removeAttribute('aria-activedescendant');
    };
    const choose = (h) => { close(); this.origin = input.getBoundingClientRect(); input.value = ''; if (h.city) this.goTo(h); else this.openLevel(h.cont, h.iso); };
    input.addEventListener('input', () => {
      const q = this.heatNorm(input.value);
      at = -1;
      if (q.length < 2) { close(); return; }
      const all = this.places();
      const isos = {};
      all.forEach((p) => { isos[p.iso] = p.cont; });
      const lands = Object.keys(isos).map((k) => ({ iso: k, cont: isos[k], country: this.countryName(k), norm: this.heatNorm(this.countryName(k)) }));
      const starts = (x) => x.norm.startsWith(q);
      const inside = (x) => !starts(x) && x.norm.includes(' ' + q);
      hits = lands.filter(starts).slice(0, 2).concat(all.filter(starts), all.filter(inside), lands.filter(inside)).slice(0, 7);
      box.innerHTML = hits.map((h, i) => `<li role="option" id="hit-${i}" data-i="${i}" aria-selected="false">${esc(h.city || h.country)}<small>${h.city ? esc(h.country) : 'see its cities'}</small></li>`).join('');
      box.hidden = !hits.length;
      input.setAttribute('aria-expanded', String(!!hits.length));
      input.removeAttribute('aria-activedescendant');
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { close(); return; }
      if (box.hidden || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
      e.preventDefault();
      at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
      mark();
    });
    box.addEventListener('mousedown', (e) => e.preventDefault());
    box.addEventListener('click', (e) => { const li = e.target.closest('li'); if (li) choose(hits[+li.dataset.i]); });
    input.addEventListener('blur', close);
    $('rc-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = this.heatNorm(input.value);
      const exact = box.hidden ? null : hits.find((h) => h.norm === q);
      if (at >= 0) { choose(hits[at]); return; }
      if (exact) { choose(exact); return; }
      close();
      this.origin = input.getBoundingClientRect();
      this.state.rcQuery = input.value;
      this.rcFind();
    });
    $('pk-stage').addEventListener('scroll', () => this.stageCue(), { passive: true });
    $('pk-crumbs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-crumb]');
      if (b) { this.origin = b.getBoundingClientRect(); const [c, k] = b.dataset.crumb.split('|'); this.openLevel(c, k); }
    });
  }

  heatVals() {
    const span = this.rcSpans.find((s) => s.label === this.state.rcSpan);
    const isF = this.state.rcUnit === 'fahrenheit';
    const toUnit = (c) => isF ? c * 9 / 5 + 32 : c;
    const deg = isF ? '°f' : '°c';
    const rcLoc = this.rcLocation();
    const rcSources = [
      { id: 'openmeteo', label: 'ERA5', credit: 'open-meteo historical weather archive (era5 reanalysis)' },
      { id: 'nasa', label: 'NASA POWER', credit: 'nasa power · merra-2 reanalysis (daily mean t2m, from 1981)' },
    ];
    const rcSourceObj = rcSources.find((s) => s.id === (this.state.rcUsed || this.state.rcSource)) || rcSources[0];
    const rcStoredMode = this.state.rcMode === 'stored' && !!this.heatDb;
    const rcSavedMode = this.state.rcMode === 'saved';
    const rcSourceCredit = rcStoredMode ? this.heatDb.meta.credit + ' — a regional estimate, not a station reading; the live archive was not reachable'
      : (rcSavedMode ? rcSourceObj.credit + ' · copy saved in this browser on ' + new Date(this.state.rcSavedAt || Date.now()).toISOString().slice(0, 10) : rcSourceObj.credit);
    const rcDataKind = rcStoredMode ? (span && span.bucket === 'year' ? 'Annual mean temperatures' : 'Monthly mean temperatures') : 'Daily mean temperatures';
    const rcShownName = rcStoredMode && this.state.rcStoredName && this.state.rcStoredKm ? this.state.rcStoredName : (rcLoc ? rcLoc.name : '');
    const rcStepNoun = rcStoredMode && span && span.bucket !== 'year' ? 'month' : (span ? span.unitNoun : 'step');
    // ── line chart: x = time, y = temperature ──
    let rcChart = null;
    const cd = this.state.rcData;
    if (cd.length) {
      const isYearly = span && span.bucket === 'year';
      // work entirely in the displayed unit so the axis lands on round numbers
      const vals = cd.map((d) => toUnit(d.c));
      let minV = Math.min.apply(null, vals);
      let maxV = Math.max.apply(null, vals);
      if (maxV - minV < 0.4) { minV -= 0.5; maxV += 0.5; }
      const padV = (maxV - minV) * 0.12;
      const rawLo = minV - padV;
      const rawHi = maxV + padV;
      // pick a "nice" label step so we get ~5-8 labels, then round bounds to it
      const niceStep = (range, target) => {
        const steps = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
        for (let k = 0; k < steps.length; k++) { if (range / steps[k] <= target) return steps[k]; }
        return 200;
      };
      const labelStep = niceStep(rawHi - rawLo, 7);
      const minorStep = labelStep / 5;
      const lo = Math.floor(rawLo / labelStep) * labelStep;
      const hi = Math.ceil(rawHi / labelStep) * labelStep;
      const yPrec = labelStep < 1 ? 1 : 0;
      const yOf = (v) => (hi - v) / (hi - lo) * 100;

      // x scale
      const n = cd.length;
      let xOf, xMajor, xMinor;
      if (isYearly) {
        const yrs = cd.map((d) => parseInt(d.label, 10));
        const xLo = Math.floor(Math.min.apply(null, yrs) / 5) * 5;
        const xHi = Math.ceil(Math.max.apply(null, yrs) / 5) * 5;
        const xSpan = (xHi - xLo) || 1;
        xOf = (yr) => (yr - xLo) / xSpan * 100;
        xMajor = [];
        for (let y = xLo; y <= xHi + 0.001; y += 5) xMajor.push({ x: xOf(y).toFixed(2), label: String(y) });
        xMinor = [];
        for (let y = xLo; y <= xHi + 0.001; y += 1) xMinor.push({ x: xOf(y).toFixed(2) });
      } else {
        const idxOf = (i) => n === 1 ? 50 : (i / (n - 1)) * 100;
        xOf = null;
        const maxTicks = 6;
        const stepI = Math.max(1, Math.ceil(n / maxTicks));
        xMajor = [];
        for (let i = 0; i < n; i += stepI) xMajor.push({ x: idxOf(i).toFixed(2), label: cd[i].label });
        if (n > 1 && parseFloat(xMajor[xMajor.length - 1].x) < 99) xMajor.push({ x: '100.00', label: cd[n - 1].label });
        xMinor = cd.map((d, i) => ({ x: idxOf(i).toFixed(2) }));
        // attach index position for points below
        cd._idxOf = idxOf;
      }

      const box = n > 90 ? 6 : n > 55 ? 8 : n > 30 ? 10 : n > 14 ? 13 : 18;
      const posX = (d, i) => isYearly ? xOf(parseInt(d.label, 10)) : (n === 1 ? 50 : (i / (n - 1)) * 100);
      const points = cd.map((d, i) => ({
        x: posX(d, i).toFixed(2),
        y: yOf(toUnit(d.c)).toFixed(2),
        color: this.tempColor(d.c),
        tip: d.label + ' · ' + toUnit(d.c).toFixed(1) + deg,
        size: box + 'px',
        off: (box / 2).toFixed(1) + 'px',
      }));
      const linePath = cd.map((d, i) => (i === 0 ? 'M' : 'L') + posX(d, i).toFixed(2) + ' ' + yOf(toUnit(d.c)).toFixed(2)).join(' ');

      // 5-year moving average (yearly spans only)
      let maPath = '';
      if (isYearly && cd.length >= 5) {
        const maPts = [];
        for (let i = 0; i < cd.length; i++) {
          let sum = 0, cnt = 0;
          for (let j = i - 2; j <= i + 2; j++) { if (j >= 0 && j < cd.length) { sum += toUnit(cd[j].c); cnt++; } }
          maPts.push(posX(cd[i], i).toFixed(2) + ' ' + yOf(sum / cnt).toFixed(2));
        }
        maPath = maPts.map((p, i) => (i === 0 ? 'M' : 'L') + p).join(' ');
      }

      const yMajor = [];
      const yMinor = [];
      for (let v = lo; v <= hi + 0.0001; v += labelStep) yMajor.push({ y: yOf(v).toFixed(2), label: v.toFixed(yPrec) + deg });
      for (let v = lo; v <= hi + 0.0001; v += minorStep) yMinor.push({ y: yOf(v).toFixed(2) });

      rcChart = { points: points, linePath: linePath, maPath: maPath, hasMa: !!maPath, yTicks: yMajor, xTicks: xMajor, yMinor: yMinor, xMinor: xMinor };
    }
    // while loading (or before any data), render a truly blank chart — no bunched placeholder squares
    if (!rcChart || this.state.rcLoading) {
      rcChart = { points: [], linePath: '', maPath: '', hasMa: false, yTicks: [], xTicks: [], yMinor: [], xMinor: [] };
    }

    let rcStatus;
    if (this.state.rcLoading) rcStatus = '';
    else if (this.state.rcError) rcStatus = this.state.rcError;
    else rcStatus = (span.years && cd.length < span.years ? 'full record, ' + cd[0].label + '–' + cd[cd.length - 1].label : 'last ' + this.state.rcSpan.replace(/^1 /, '')) + ' · each point = one ' + rcStepNoun + ' (' + this.state.rcData.length + ' of them)'
      + (rcStoredMode ? ' · stored record' + (this.state.rcStoredKm ? ' — nearest stored city, ' + this.state.rcStoredKm + ' km from ' + this.placeLabel(rcLoc.name).split(',')[0] : '') : (rcSavedMode ? ' · saved copy' : ''));
    if (this.state.rcMode === 'live' && !this.state.rcLoading && this.state.rcUsed !== this.state.rcSource) {
      const want = rcSources.find((s) => s.id === this.state.rcSource).label;
      rcStatus += ' · ' + want + ' is busy, so this is ' + rcSourceObj.label;
    }
    let rcSummary = '';
    if (!this.state.rcLoading && !this.state.rcError && this.state.rcData.length > 1) {
      const vals = this.state.rcData.map((d) => toUnit(d.c));
      const n = vals.length;
      const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
      if (span && span.bucket === 'year') {
        const k = Math.max(1, Math.round(n * 0.25));
        const delta = avg(vals.slice(n - k)) - avg(vals.slice(0, k));
        const mag = Math.abs(delta).toFixed(1);
        const first = this.state.rcData[0].label;
        const rcOver = span.years && n < span.years ? 'Over the ' + n + ' years on record' : 'Over the last ' + this.state.rcSpan;
        const lastL = this.state.rcData[n - 1].label;
        const cityName = this.placeLabel(rcShownName).split(',')[0];
        if (delta >= 0.05) rcSummary = rcOver + ' (' + first + '–' + lastL + '), the average annual temperature in ' + cityName + ' rose about ' + mag + deg + '.';
        else if (delta <= -0.05) rcSummary = rcOver + ' (' + first + '–' + lastL + '), the average annual temperature in ' + cityName + ' fell about ' + mag + deg + '.';
        else rcSummary = rcOver + ' (' + first + '–' + lastL + '), the average annual temperature in ' + cityName + ' held roughly steady.';
      } else {
        let hiD = this.state.rcData[0], loD = this.state.rcData[0];
        this.state.rcData.forEach((d) => { if (d.c > hiD.c) hiD = d; if (d.c < loD.c) loD = d; });
        const swing = (toUnit(hiD.c) - toUnit(loD.c)).toFixed(1);
        const cityName = this.placeLabel(rcShownName).split(',')[0];
        rcSummary = (rcStoredMode ? 'From ' + cd[0].label + ' to ' + cd[cd.length - 1].label : 'Across the past year') + ', the temperature in ' + cityName + ' ranged about ' + swing + deg + ' between its coldest and warmest ' + rcStepNoun + 's.';
      }
    }
    return { rcSources, rcChart, rcStatus, rcSummary, rcDataKind, rcSourceCredit, rcShownName, isF };
  }

  renderHeat() {
    const s = this.state;
    const v = this.heatVals();
    const ch = v.rcChart;
    this.renderPicker();
    $('rc-spans').innerHTML = this.rcSpans.map((x) => chip('rcSpan', x.label, x.label, s.rcSpan === x.label)).join('');
    $('rc-units').innerHTML = ['celsius', 'fahrenheit'].map((u) => chip('rcUnit', u, '°' + u[0], s.rcUnit === u)).join('');
    // the two live archives only matter where the page can reach them
    if (!s.rcLoading) $('rc-source-row').hidden = s.rcMode !== 'live';
    $('rc-sources').innerHTML = v.rcSources.map((x) => chip('rcSource', x.id, x.label, s.rcSource === x.id)).join('');
    $('rc-place').textContent = v.rcShownName ? this.placeLabel(v.rcShownName) : '';
    const own = s.rcPlace && s.rcPlace.pop && s.rcPlace.name === v.rcShownName;
    $('rc-pop').textContent = own ? 'population ' + this.fmtPop(s.rcPlace.pop) : v.rcShownName ? this.placePop(v.rcShownName) : '';
    $('rc-status').textContent = v.rcStatus;

    $('rc-y').innerHTML = ch.yTicks.map((t) => `<span style="top:${t.y}%">${esc(t.label)}</span>`).join('');
    // drop x labels that would collide at this width; the last one always stays
    const each = Math.max(1, Math.ceil(ch.xTicks.length * (s.rcSpan === '1 year' ? 96 : 44) / ($('rc-plot').clientWidth || 800)));
    const last = ch.xTicks.length - 1;
    $('rc-x').innerHTML = ch.xTicks.map((t, i) => ((last - i) % each ? '' : `<span style="left:${t.x}%">${esc(t.label)}</span>`)).join('');
    const line = (list, axis, cls) => list.map((g) => `<i class="${cls}" style="${axis === 'y' ? 'top' : 'left'}:${g[axis]}%"></i>`).join('');
    $('rc-plot').innerHTML = s.rcLoading
      ? '<div class="bars" role="status" aria-label="Loading the temperature record">' + [52, 38, 26, 18, 14, 16, 30, 44, 58, 70, 76, 72].map((h) => `<div class="sk" style="height:${h}%"></div>`).join('') + '</div>'
      : line(ch.yMinor, 'y', 'h') + line(ch.xMinor, 'x', 'v') + line(ch.yTicks, 'y', 'h major') + line(ch.xTicks, 'x', 'v major')
        + `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="trace" d="${ch.linePath}"/><path class="avg" d="${ch.maPath}"/></svg>`
        + ch.points.map((p) => `<b title="${esc(p.tip)}" style="left:${p.x}%;top:${p.y}%;width:${p.size};height:${p.size};background:${p.color}"></b>`).join('');
    $('rc-plot').setAttribute('aria-label', v.rcSummary || 'Temperature chart');
    $('rc-cold').textContent = v.isF ? '14°f' : '-10°c';
    $('rc-hot').textContent = v.isF ? '104°f+' : '40°c+';
    $('rc-avg').hidden = !ch.hasMa;
    $('rc-summary').textContent = v.rcSummary;
    $('rc-credit').textContent = v.rcDataKind + ' · source: ' + v.rcSourceCredit + ' · each box is colored by its temperature, the line traces the trend · hover any point';
  }

  // ---- Extreme Weather Events ----
  rkProfileFor(name) {
    if (!name) return null;
    if (this.riskProfiles[name]) return this.riskProfiles[name];
    if (this.rkAiCache && this.rkAiCache[name]) return this.rkAiCache[name];
    if (this.rkExtra) {
      const key = Object.keys(this.rkExtra.cities).find((k) => name.toLowerCase().indexOf(k.toLowerCase()) === 0 || k.toLowerCase() === name.toLowerCase());
      if (key) {
        const c = this.rkExtra.cities[key];
        return { intro: c[2], hazards: c[3].map((z) => {
          const t = this.rkExtra.templates[z[0]];
          return { h: t.h, level: z[1], science: t.science, causes: t.causes, recent: z[2] };
        }), builtin: true };
      }
    }
    return null;
  }

  rkZoomSpans = [8, 16, 40, 80, 150, 0]; // degrees across; 0 = whole world

  // country and city names that fall inside a map window, biggest first, skipping any that would overlap
  mapLabels(view, sel) {
    const world = !view.span;
    const K = 100;
    // a label box centred on (cx, cy) in degrees, sized in hundredths of a degree
    const box = (o, cx, cy, size) => { const fw = Math.max(8, o.name.length) * size * 1.1; o.fx = (cx - fw / 2) * K; o.fy = (cy - size * 0.6) * K; o.fw = fw * K; o.fh = size * 1.4 * K; o.fs = size * K; o.sw = size * 0.22 * K; return o; };
    const span = world ? 360 : view.span;
    const fs = span * 0.027;
    const x0 = world ? 0 : view.x0, y0 = world ? 4 : view.y0, w = span, h = world ? 164 : span;
    const inside = (x, y, pad) => x > x0 + w * pad && x < x0 + w * (1 - pad) && y > y0 + h * pad && y < y0 + h * (1 - pad);
    const placed = [];
    const clash = (x, y, len) => placed.some((p) => Math.abs(p.y - y) < fs * 1.5 && Math.abs(p.x - x) < (p.len + len) * fs * 0.33);
    const take = (x, y, name) => { const len = name.length; if (clash(x, y, len)) return false; placed.push({ x: x, y: y, len: len }); return true; };
    if (sel) placed.push({ x: sel.x, y: sel.y - fs * 0.9, len: sel.name.length });
    const cities = [];
    if (!world && this.heatDb) {
      const selKey = sel ? this.heatNorm(sel.name.split(',')[0]) : '';
      const pool = this.heatDb.gazetteer.filter((g) => inside(g[3] + 180, 90 - g[2], world ? 0.03 : 0.16) && this.heatNorm(g[0]) !== selKey && !(sel && Math.abs(g[3] + 180 - sel.x) < span * 0.04 && Math.abs(90 - g[2] - sel.y) < span * 0.04));
      pool.slice(0, 60).forEach((g) => {
        if (cities.length >= 7) return;
        const x = g[3] + 180, y = 90 - g[2];
        if (take(x, y - fs * 0.75, g[0])) cities.push(box({ name: g[0], x: x * K, y: y * K, r: fs * 0.16 * K }, x, y - fs * 0.95, fs * 0.82));
      });
    }
    const countries = [];
    this.worldCountries.forEach((c) => {
      if (countries.length >= (world ? 9 : 8) || !inside(c[1], c[2], world ? 0.03 : 0.17)) return;
      if (world && c[3] < 180) return;
      if (take(c[1], c[2], c[0].toUpperCase() + '    ')) countries.push(box({ name: c[0].toUpperCase(), ls: fs * 0.1 * K }, c[1], c[2] - fs * 0.4, fs * 0.76));
    });
    return { countries: countries, cities: cities, sel: sel ? box({ name: sel.name }, sel.x, sel.y - fs * 1.45, fs) : box({ name: '' }, 0, 0, fs) };
  }

  // viewBox + pin for the built-in map; span is the window in degrees, null = whole world
  mapView(lat, lon, span) {
    if (lat == null || lon == null || isNaN(lat) || isNaN(lon)) return { box: '0 4 360 164', fit: 'xMidYMid meet', x: 0, y: 0, r: 0, halo: 0 };
    const x = Math.round((Number(lon) + 180) * 100) / 100;
    const y = Math.round((90 - Number(lat)) * 100) / 100;
    const cy = Math.max(span / 2, Math.min(180 - span / 2, y));
    if (!span) return { box: '0 4 360 164', fit: 'xMidYMid meet', x: x, y: y, r: 2.6, halo: 7, span: 0 };
    return { box: (x - span / 2) + ' ' + (cy - span / 2) + ' ' + span + ' ' + span, fit: 'xMidYMid slice', x: x, y: y, r: span / 60, halo: span / 22, span: span, x0: x - span / 2, y0: cy - span / 2 };
  }

  rkFind() {
    const q = (this.state.rkQuery || '').trim();
    if (!q) return;
    this.setState({ rkMsg: 'searching…' });
    this.geocode(q, (p) => {
      if (!p) { this.setState({ rkMsg: "couldn't find that place — try another spelling?" }); return; }
      const known = this.rcCities.find((c) => p.name.toLowerCase().indexOf(c.name.toLowerCase()) >= 0 && this.riskProfiles[c.name]);
      if (known) { this.setState({ rkSel: { name: known.name, lat: known.lat, lon: known.lon }, rkMsg: '' }); return; }
      if (this.rkExtra) {
        const key = Object.keys(this.rkExtra.cities).find((k) => p.name.toLowerCase().indexOf(k.toLowerCase()) === 0);
        if (key) {
          const c = this.rkExtra.cities[key];
          this.setState({ rkSel: { name: key, lat: c[0], lon: c[1] }, rkMsg: '' });
          return;
        }
      }
      this.setState({ rkSel: { name: p.name, lat: p.lat, lon: p.lon }, rkMsg: 'charting this city\'s risks…' });
      this.rkAiLookup(p);
    });
  }

  // a city outside the built-in set: ask Claude for its hazards, and say so in the credit line
  async rkAiLookup(p) {
    this.rkAiCache = this.rkAiCache || {};
    if (this.rkAiCache[p.name]) { this.setState({ rkMsg: '' }); return; }
    const token = (this.rkToken = (this.rkToken || 0) + 1);
    const done = (msg) => { if (token === this.rkToken) this.setState({ rkMsg: msg }); };
    const sample = await withTimeout(claudeReady, 10000);
    if (!sample) { done("this city isn't in the built-in set yet — try one of the cities below."); return; }
    const prompt = 'You are a climate risk analyst. For the city of ' + p.name + ', identify the 3 to 5 natural hazards most amplified by climate change there. Reply ONLY with JSON, no markdown: {"intro":"one factual sentence about the land this city sits on: its approximate area, elevation and terrain, with no opinion, no hyphens and no dashes","hazards":[{"h":"hazard name, never using a plus sign (e.g. Extreme heat, Coastal flooding and sea level, Wildfire, Drought and water stress, Typhoons, Extreme rain, Air quality / smoke)","level":"severe|high|rising|watch","science":"one sentence: the physical change underway, with a number where you are confident","causes":"one sentence: what it can cause in this specific city","recent":"one sentence: a real event from 2023 or later with year; if unsure of specifics, describe the documented pattern honestly instead of inventing an event"}]}';
    try {
      const j = await sample.json(prompt);
      const hazards = (j.hazards || []).map((h) => ({ h: h.h || h.name || '', level: String(h.level || 'rising').toLowerCase(), science: h.science || '', causes: h.causes || '', recent: h.recent || '' }))
        .filter((h) => h.h && h.science && h.causes && h.recent).slice(0, 5);
      hazards.forEach((h) => { if (!this.riskLevels[h.level]) h.level = 'rising'; });
      if (!j.intro || hazards.length < 3) throw new Error('bad shape');
      this.rkAiCache[p.name] = { intro: j.intro, hazards: hazards };
      done('');
    } catch (e) {
      done("couldn't chart this city's risks — try again, or pick one of the cities below.");
    }
  }

  rkBase() {
    return this.rcCities.filter((c) => this.riskProfiles[c.name]).map((c) => ({ name: c.name, lat: c.lat, lon: c.lon }));
  }

  rkShuffle() {
    const base = this.rkBase();
    const extra = Object.keys(this.rkExtra.cities).map((k) => ({ name: k, lat: this.rkExtra.cities[k][0], lon: this.rkExtra.cities[k][1] }));
    const sel = this.state.rkSel;
    const cur = sel && this.rkProfileFor(sel.name) ? { name: sel.name, lat: sel.lat, lon: sel.lon } : null;
    this.setState({ rkSet: this.sampleCities(base.concat(extra), base.length + 1, cur) });
  }

  renderMap(sel, z) {
    const view = sel ? this.mapView(sel.lat, sel.lon, this.rkZoomSpans[z]) : this.mapView(null, null, null);
    const name = sel ? this.placeLabel(sel.name).split(',')[0] : '';
    const lab = this.mapLabels(view, sel && view.x ? { x: view.x, y: view.y, name: name } : null);
    const svg = $('rk-svg');
    svg.setAttribute('viewBox', view.box.split(' ').map((v) => Number(v) * 100).join(' '));
    svg.setAttribute('preserveAspectRatio', view.fit);
    const text = (o, cls) => (o.name ? `<text class="${cls}" x="${o.fx + o.fw / 2}" y="${o.fy + o.fs}" font-size="${o.fs}" stroke-width="${o.sw * 1.4}"${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${esc(o.name)}</text>` : '');
    $('rk-over').innerHTML = (view.r ? `<circle class="halo" cx="${view.x * 100}" cy="${view.y * 100}" r="${view.halo * 100}"/><circle class="pin" cx="${view.x * 100}" cy="${view.y * 100}" r="${view.r * 100}"/>` : '')
      + lab.countries.map((o) => text(o, 'country')).join('')
      + lab.cities.map((o) => `<circle class="dot" cx="${o.x}" cy="${o.y}" r="${o.r}"/>` + text(o, 'city')).join('')
      + text(lab.sel, 'sel');
    $('rk-map').setAttribute('aria-label', sel ? 'Map centred on ' + this.placeLabel(sel.name) : 'World map');
    $('rk-zoom').hidden = !sel;
    $('rk-in').disabled = z <= 0;
    $('rk-out').disabled = z >= this.rkZoomSpans.length - 1;
  }

  renderWeather() {
    const s = this.state;
    const sel = s.rkSel;
    const loading = /^charting/.test(s.rkMsg || '');
    const prof = sel ? this.rkProfileFor(sel.name) : null;
    $('rk-msg').textContent = loading ? '' : s.rkMsg;
    $('rk-cities').innerHTML = (s.rkSet || this.rkBase().concat([{ name: 'Antarctica', lat: -75, lon: 0 }])).map((c) => chip('rkCity', c.name, c.name, sel && sel.name === c.name)).join('');
    $('rk-head').hidden = !sel;
    $('rk-place').textContent = sel ? this.placeLabel(sel.name) : '';
    $('rk-pop').textContent = sel ? ((this.cityMeta(sel.name) || '').split('·').map((x) => x.trim()).find((x) => /population/i.test(x)) || '') : '';
    $('rk-intro').textContent = prof ? this.plainText(prof.intro, true) : '';
    this.renderMap(sel, s.rkZoom == null ? 2 : s.rkZoom);
    const part = (title, body) => `<div><h4>${title}</h4><p>${esc(this.plainText(body))}</p></div>`;
    $('rk-cards').innerHTML = loading ? '<div class="sk card"></div>'.repeat(4)
      : prof ? prof.hazards.map((h) => `<article class="card"><header><h3>${esc(this.plainText(h.h))}</h3><span class="level" style="background:${this.riskLevels[h.level] || '#2f6d5e'}">${esc(h.level)}</span></header>`
          + part("What's changing", h.science) + part('What it can cause', h.causes) + part('On the record', h.recent) + '</article>').join('')
      : `<div class="empty"><h4>What you'll see here</h4><p>Choose a city and this space fills with its hazard cards: which extreme weather events are growing there, the science behind each one, what they can cause, and recent events on the record.</p></div>`;
    $('rk-credit').textContent = !prof ? '' : (this.riskProfiles[sel.name] || prof.builtin)
      ? "Hand-researched from the latest UN climate science assessment (the IPCC's Sixth Assessment Report, which summarises what thousands of studies say is changing region by region), national weather services, and reported events · levels are directional, not official"
      : 'Charted by claude from its knowledge of ' + this.placeLabel(sel.name) + ' · verify against local hazard plans — levels are directional, not official';
  }

  // ---- language ----
  collectTextNodes() {
    const root = this.root;
    if (!root) return [];
    const out = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let n;
    while ((n = walker.nextNode())) {
      const v = n.nodeValue;
      if (!v || !v.trim()) continue;
      if (!/[A-Za-z]/.test(v)) continue;
      const p = n.parentElement;
      if (!p) continue;
      const tag = p.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CANVAS' || tag === 'OPTION') continue;
      if (p.closest('[data-no-translate]')) continue;
      out.push(n);
    }
    return out;
  }

  applyLang() {
    const lang = this.state.lang;
    const root = this.root;
    if (root) root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    const nodes = this.collectTextNodes();
    const cache = this.transCache[lang] || {};
    const missing = new Set();
    this.applying = true;
    for (const n of nodes) {
      let en = this.nodeOrig.get(n);
      if (en === undefined) { en = n.nodeValue; this.nodeOrig.set(n, en); }
      if (lang === 'en') { if (n.nodeValue !== en) n.nodeValue = en; continue; }
      const m = en.match(/^(\s*)([\s\S]*?)(\s*)$/);
      const lead = m[1], core = m[2], trail = m[3];
      const tr = cache[core];
      if (tr != null) {
        const val = lead + tr + trail;
        if (n.nodeValue !== val) n.nodeValue = val;
      } else if (!(this.requested[lang] && this.requested[lang].has(core))) {
        missing.add(core);
      }
    }
    this.applying = false;
    if (lang !== 'en' && missing.size) this.fetchTranslations(lang, Array.from(missing));
  }

  async fetchTranslations(lang, list) {
    const sample = await claudeReady;
    if (!sample) return;
    if (!this.requested[lang]) this.requested[lang] = new Set();
    list = list.filter((x) => !this.requested[lang].has(x));
    if (!list.length) return;
    list.forEach((x) => this.requested[lang].add(x));
    this.busy = (this.busy || 0) + 1;
    $('lang-note').textContent = 'Translating…';
    for (let i = 0; i < list.length && this.state.lang === lang; i += 16) {
      const batch = list.slice(i, i + 16);
      try {
        const arr = await sample.json('You are a localization engine for an artful climate website. Translate each string in this JSON array from English to ' + this.langFull[lang] + '. Return ONLY a JSON array of strings, same length, same order, no commentary, no markdown fences. Keep brand names, proper nouns, and city/place names unchanged. Preserve the gentle lowercase style where the source is lowercase. Input: ' + JSON.stringify(batch));
        if (!Array.isArray(arr)) continue;
        const cache = this.transCache[lang] || (this.transCache[lang] = {});
        batch.forEach((src, k) => { if (typeof arr[k] === 'string' && arr[k].trim()) cache[src] = arr[k]; });
        if (this.state.lang === lang) this.applyLang();
      } catch (e) { break; }
    }
    if (!--this.busy) $('lang-note').textContent = '';
  }

  // ---- page ----
  render() {
    const a = document.activeElement;
    const key = a && a.dataset && a.dataset.act ? [a.dataset.act, a.dataset.v] : null;
    const p = this.state.page;
    Object.keys(PAGES).forEach((id) => {
      $('page-' + id).hidden = id !== p;
      const link = $('nav-' + id);
      if (id === p) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    });
    if (p === 'heat-meter') this.renderHeat(); else this.renderWeather();
    if (key && !document.contains(a)) {
      const again = [...document.querySelectorAll(`[data-act="${key[0]}"]`)].find((x) => x.dataset.v === key[1]);
      if (again) again.focus({ preventScroll: true });
    }
    if (this.state.lang !== 'en') this.applyLang();
  }

  act(name, v) {
    const s = this.state;
    if (name === 'pkCont') this.openLevel(v, '');
    if (name === 'pkIso') this.openLevel(s.pkCont, v);
    if (name === 'pkCity') this.goTo(this.places()[+v], true);
    if (name === 'surprise') { const all = this.places().filter((p) => p.pop > 300000); this.goTo(all[Math.floor(Math.random() * all.length)]); }
    if (name === 'rcSpan') this.setState({ rcSpan: v }, () => this.loadRc());
    if (name === 'rcUnit') this.setState({ rcUnit: v });
    if (name === 'rcSource') this.setState({ rcSource: v }, () => this.loadRc());
    if (name === 'rkShuffle') this.rkShuffle();
    if (name === 'rkCity') {
      const c = (s.rkSet || this.rkBase().concat([{ name: 'Antarctica', lat: -75, lon: 0 }])).find((x) => x.name === v);
      this.rkToken = (this.rkToken || 0) + 1;
      this.setState({ rkSel: c, rkMsg: '' });
    }
    const z = s.rkZoom == null ? 2 : s.rkZoom;
    if (name === 'zoomIn') this.setState({ rkZoom: Math.max(0, z - 1) });
    if (name === 'zoomOut') this.setState({ rkZoom: Math.min(this.rkZoomSpans.length - 1, z + 1) });
  }

  route(first) {
    const id = location.hash.slice(1);
    this.setState({ page: PAGES[id] ? id : 'heat-meter' });
    if (!first) window.scrollTo(0, 0);
  }

  start() {
    $('rk-land').setAttribute('d', HE.worldLand);
    $('rk-borders').setAttribute('d', HE.worldBorders);
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) { this.origin = b.getBoundingClientRect(); this.act(b.dataset.act, b.dataset.v); } });
    this.startSearch();
    $('rk-form').addEventListener('submit', (e) => { e.preventDefault(); this.state.rkQuery = $('rk-query').value; this.rkFind(); });
    window.addEventListener('hashchange', () => this.route());
    let width = innerWidth;
    window.addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; this.render(); } });
    $('today').textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    $('lang').innerHTML = this.langs.map((c) => `<option value="${c}">${this.langNames[c]}</option>`).join('');
    $('lang').addEventListener('change', (e) => { this.requested = {}; this.state.lang = e.target.value; document.documentElement.lang = e.target.value; this.applyLang(); });
    claudeReady.then((s) => { $('lang-box').hidden = !s; });
    this.route(true);
    this.loadRc();
  }
}

new App().start();
}
