// Shared data tools: stored and live temperature records, place lookup, hazard profiles. No drawing here.
window.HE = window.HE || {};
HE.data = new (class {
  heatDb = HE.heat;
  rkExtra = HE.storm;
  riskProfiles = HE.riskProfiles;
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

  heatNorm(str) {
    return String(str || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]+/g, (ch) => (/^[\u0300-\u036f]+$/.test(ch) ? '' : ' ')).replace(/\s+/g, ' ').trim();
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
    if (hit) return out(hit[0], hit[1], hit[2], hit[3], hit[4]);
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
    try { const all = JSON.parse(localStorage.getItem('he_heat_era5') || '{}'); return all[key] || null; } catch (e) { return null; }
  }

  heatCachePut(key, data) {
    try {
      const all = JSON.parse(localStorage.getItem('he_heat_era5') || '{}');
      all[key] = { t: Date.now(), d: data.map((x) => [x.label, Math.round(x.c * 100) / 100, x.n]) };
      const keys = Object.keys(all).sort((a, b) => all[b].t - all[a].t);
      keys.slice(40).forEach((k) => { delete all[k]; });
      localStorage.setItem('he_heat_era5', JSON.stringify(all));
    } catch (e) {}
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
      + '&daily=temperature_2m_mean&timezone=auto&models=era5'; // ERA5 alone: the default blend changes model in 2017, which puts a false step in long records
    return fetch(url).then((r) => r.json()).then((json) => {
      if (!json.daily || !json.daily.time) throw new Error('no data');
      return { times: json.daily.time, temps: json.daily.temperature_2m_mean };
    });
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

  // ---- place picker: continent, then country, then city ----
  // Every place the picker offers, biggest first: the stored cities plus the gazetteer (see heat-data.js for the rule)
  places() {
    if (this.placeList) return this.placeList;
    this.contByIso = {};
    Object.keys(HE.continents).forEach((k) => HE.continents[k].codes.split(' ').forEach((iso) => { this.contByIso[iso] = k; }));
    const seen = {};
    const names = {};
    const list = [];
    this.heatDb.cities.concat(this.heatDb.gazetteer).forEach(([name, iso, lat, lon, pop]) => {
      const key = this.heatNorm(name) + iso;
      if (!this.contByIso[iso] || seen[key]) return;
      seen[key] = true;
      const country = names[iso] || (names[iso] = this.countryName(iso));
      list.push({ city: name, name: this.heatNorm(country) === this.heatNorm(name) ? name : name + ', ' + country, iso: iso, country: country, cont: this.contByIso[iso], lat: lat, lon: lon, pop: pop, norm: this.heatNorm(name) });
    });
    list.sort((a, b) => b.pop - a.pop || a.city.localeCompare(b.city));
    this.placeList = list;
    return list;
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
})();
