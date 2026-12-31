// Hour Eleven: Our Home. Pick a city, then swipe the four things to do each day.
// Every day opens with the weather against this same date in past years, then the bins, two facts, habits and articles.
// What someone says they care about picks the facts, habits and articles, and orders everything after them.
window.HE = window.HE || {};
HE.home = (() => {
  const app = HE.data, art = HE.art;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CARES = { food: 'Food & waste', home: 'My home', health: 'My health', water: 'Water', kids: 'My kids' };
  const CARDS = { today: 'Today', sorter: 'Bin Sorter Game', habits: 'Habit Hero', journal: 'Articles', heat: 'Heat Meter', hazards: 'Extreme Weather', rivers: 'Waste Atlas', shop: 'Habit Swap Shop', impact: 'Impact', gMethane: 'Take a guess', gRisk: 'Take a guess', gPast: 'Take a guess', spiral: 'Growth', join: 'Get involved' };
  // tools that belong to a topic; facts.js adds the facts
  const TOOLS = { food: ['gMethane', 'rivers', 'impact'], home: ['gRisk', 'gPast', 'shop'], health: ['heat', 'hazards'], water: ['hazards'], kids: ['heat'] };
  const AREAS = { food: ['food'], home: ['home energy', 'stuff i buy'], health: ['getting around', 'headspace'], water: [], kids: ['headspace', 'reaching out'] };
  const WATERY = ['tap', 'shower', 'coldwash', 'phantom', 'seasonal'];
  const BEAT = { Compost: ['food'], Flooding: ['water', 'home'], Rain: ['water', 'home'], Storms: ['home', 'water'], 'Sea level': ['water', 'home'], Tides: ['water'], Ocean: ['water'], Heat: ['health', 'kids'], Winter: ['kids', 'health'], Climate: ['health'], Weather: ['home'], Policy: ['home'] };
  const HAZ = {
    HWAV: ['Heat waves', 'extreme heat', ['health', 'kids'], 'Check on someone who lives alone', 'Heat is most dangerous for older people, small children and homes without cooling. Agree now who you will call, and where you would go to cool off.', 'https://www.ready.gov/heat'],
    IFLD: ['Inland flooding', 'flooding', ['home', 'water'], 'Never walk or drive through floodwater', 'Know which streets near you flood first, and how you would get to higher ground. Renters’ and home insurance often leave floods out, so check yours.', 'https://www.ready.gov/floods'],
    CFLD: ['Coastal flooding', 'coastal flooding', ['home', 'water'], 'Look up your evacuation zone', 'Do it on a calm day. Then decide where you would go, how you would get there and what you would carry.', 'https://www.ready.gov/floods'],
    WFIR: ['Wildfire', 'wildfire', ['home', 'health'], 'Know two ways out', 'Pack a go bag, and leave as soon as you are told to. On smoky days, keep windows shut and stay inside if you can.', 'https://www.ready.gov/wildfires'],
    HRCN: ['Hurricanes', 'hurricanes', ['home', 'water'], 'Make your storm plan before the season', 'Hurricane season runs from June to November on the Atlantic coast. Know your evacuation zone, and keep water, medicine and chargers together.', 'https://www.ready.gov/hurricanes'],
    TRND: ['Tornadoes', 'tornadoes', ['home', 'kids'], 'Pick your safe room', 'Choose a small inside room on the lowest floor, away from windows. Show everyone in the house where it is.', 'https://www.ready.gov/tornadoes'],
    DRGT: ['Drought', 'drought', ['water', 'food'], 'Fix one leak this week', 'A dripping tap or a running toilet wastes water every hour. It is usually the cheapest water you will ever save.', 'https://www.ready.gov/drought'],
    SWND: ['Strong wind', 'strong wind', ['home'], 'Clear what could fly', 'Bring in or tie down anything loose outside, and charge your phone before a storm in case the power goes.', 'https://www.ready.gov/power-outages'],
    WNTW: ['Winter storms', 'winter storms', ['home', 'kids'], 'Get ready for a day without power', 'Keep blankets, a flashlight and food that needs no cooking. Never run a generator or grill indoors.', 'https://www.ready.gov/winter-weather'],
    CWAV: ['Cold waves', 'extreme cold', ['health', 'kids'], 'Make one room easy to keep warm', 'Block drafts, and keep heaters well away from bedding and curtains.', 'https://www.ready.gov/winter-weather'],
    ISTM: ['Ice storms', 'ice storms', ['home'], 'Get ready for a day without power', 'Ice brings down lines. Keep a flashlight, blankets and food that needs no cooking.', 'https://www.ready.gov/winter-weather'],
  };
  const LEVEL = { 'Very High': 5, 'Relatively High': 4, 'Relatively Moderate': 3, 'Relatively Low': 2, 'Very Low': 1 };
  const WORD = ['', 'Very low', 'Low', 'Moderate', 'High', 'Very high'];


  let place = null, cares = [], token = 0, info = {}, today = [], rest = [], live = [], mine = { keep: {}, days: {}, seen: [], swaps: {} };
  const load = () => { try { return JSON.parse(localStorage.getItem('he_home') || '{}'); } catch (e) { return {}; } };
  const save = () => { try { localStorage.setItem('he_home', JSON.stringify({ place, cares, mine })); } catch (e) {} };
  const getJson = (url) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), 12000); return fetch(url, { signal: c.signal }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).finally(() => clearTimeout(t)); };
  const key = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const dayNo = () => Math.floor(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / 864e5);
  const doneToday = () => (mine.days[key(new Date())] || (mine.days[key(new Date())] = { seen: {} }));
  function streak() { let n = 0; const d = new Date(); if (!(mine.days[key(d)] || {}).full) d.setDate(d.getDate() - 1); while ((mine.days[key(d)] || {}).full) { n++; d.setDate(d.getDate() - 1); } return n; }

  // ---- places ----
  const packFor = (p) => HE.packs.city.find((c) => p && p.iso === c.iso && c.also.includes(app.heatNorm(p.name)) && app.heatKm(p.lat, p.lon, c.lat, c.lon) < 45) || null;
  const fromPack = (c) => ({ name: c.name, admin: c.admin, iso: c.iso, lat: c.lat, lon: c.lon });
  const atlasFor = (p) => { const names = (packFor(p) || { also: [app.heatNorm(p.name)] }).also; return HE.wasteAtlas.find((w) => w[1] === p.iso && names.includes(app.heatNorm(w[0]))) || null; };
  const stormFor = (p) => { const x = app.rkProfileFor(p.name); return x && x.hazards && x.hazards.length ? x : null; };
  const layer = (key) => { const c = packFor(place), s = HE.packs.state[place.iso + '|' + place.admin], n = HE.packs.country[place.iso]; return (c && c[key]) || (s && s[key]) || (n && n[key]) || null; };
  const link = (p) => '#city/' + [p.name, p.admin || '', p.iso || '', p.lat, p.lon].map(encodeURIComponent).join('/');
  function fromHash() {
    const x = location.hash.slice(1).split('/').slice(1).map((s) => { try { return decodeURIComponent(s); } catch (e) { return ''; } });
    if (x.length < 5) return null;
    const lat = parseFloat(x[3]), lon = parseFloat(x[4]);
    return x[0] && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { name: x[0].slice(0, 60), admin: x[1].slice(0, 60), iso: x[2].slice(0, 2), lat, lon } : null;
  }
  const label = (p) => [p.name, p.admin && p.admin !== p.name ? p.admin : '', p.iso && p.iso !== 'US' ? app.countryName(p.iso) : ''].filter(Boolean).join(', ');

  async function search(q) {
    const n = app.heatNorm(q);
    const known = HE.packs.city.filter((c) => c.also.includes(n)).map(fromPack);
    let found = [];
    try {
      const j = await getJson('https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&name=' + encodeURIComponent(q));
      found = (j.results || []).filter((r) => /^PPL/.test(r.feature_code || 'PPL')).map((r) => ({ name: r.name, admin: r.admin1 || '', iso: r.country_code || '', lat: +r.latitude.toFixed(2), lon: +r.longitude.toFixed(2) }));
    } catch (e) {
      found = app.places().filter((p) => p.norm.startsWith(n)).slice(0, 6).map((p) => ({ name: p.city, admin: '', iso: p.iso, lat: p.lat, lon: p.lon }));
    }
    return known.concat(found.filter((f) => !known.some((k) => app.heatKm(k.lat, k.lon, f.lat, f.lon) < 30))).slice(0, 6);
  }

  // ---- feeds ----
  async function getHeat(p) {
    const st = app.heatStored(p);
    if (st && st.km < 40) { const s = app.storedSeries(p, { bucket: 'year', years: 100 }); return { data: s.data, src: 'Hour Eleven’s stored record, a regional estimate' }; }
    const span = app.rcSpans.find((s) => s.years === 70);
    for (const source of ['openmeteo', 'nasa']) {
      try { return { data: app.rcFromCache(source, p, span) || await app.rcFromLive(source, p, span), src: source === 'nasa' ? 'NASA POWER' : 'ERA5, by Open-Meteo' }; } catch (e) {}
    }
    throw new Error('no record');
  }
  function warming(d) {
    const from = d.filter((x) => +x.label >= 1961), mean = (a) => a.reduce((t, x) => t + x.c, 0) / a.length;
    const old = from.slice(0, 20), now = d.slice(-10);
    return { by: mean(now) - mean(old), a: old[0].label, b: old[old.length - 1].label, c: now[0].label, d: now[now.length - 1].label };
  }
  async function getRisk(p) {
    const pack = packFor(p), codes = Object.keys(HAZ);
    const where = pack ? 'where=' + encodeURIComponent('STCOFIPS IN (' + pack.counties.map((c) => "'" + c + "'").join(',') + ')') : 'geometry=' + p.lon + ',' + p.lat + '&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects';
    const j = await getJson('https://services.arcgis.com/XG15cJAlne2vxtgt/arcgis/rest/services/National_Risk_Index_Counties/FeatureServer/0/query?' + where + '&returnGeometry=false&f=json&outFields=COUNTY,COUNTYTYPE,STCOFIPS,' + codes.map((c) => c + '_RISKR,' + c + '_RISKS').join(','));
    const rows = (j.features || []).map((f) => f.attributes);
    if (!rows.length) throw new Error('no county');
    const list = codes.map((c) => ({ code: c, level: Math.max(...rows.map((r) => LEVEL[r[c + '_RISKR']] || 0)), score: Math.max(...rows.map((r) => r[c + '_RISKS'] || 0)) })).filter((x) => x.level).sort((a, b) => b.level - a.level || b.score - a.score);
    return { list, fips: rows.map((r) => r.STCOFIPS), area: pack ? pack.area : rows[0].COUNTY + (rows[0].COUNTYTYPE ? ' ' + rows[0].COUNTYTYPE : '') };
  }
  async function getPast(risk) {
    const f = "fipsStateCode eq '" + risk.fips[0].slice(0, 2) + "' and (" + risk.fips.map((x) => "fipsCountyCode eq '" + x.slice(2) + "'").join(' or ') + ") and declarationDate ge '2000-01-01T00:00:00.000Z' and incidentType ne 'Biological'";
    const j = await getJson('https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries?$top=1000&$orderby=' + encodeURIComponent('declarationDate desc') + '&$select=declarationTitle,incidentType,declarationDate,disasterNumber&$filter=' + encodeURIComponent(f));
    const seen = {};
    return j.DisasterDeclarationsSummaries.filter((d) => !/earthquake|terrorist|chemical|human cause|other/i.test(d.incidentType) && !seen[d.disasterNumber] && (seen[d.disasterNumber] = 1));
  }
  const getNow = (p) => getJson('https://api.weather.gov/alerts/active?point=' + p.lat.toFixed(4) + ',' + p.lon.toFixed(4)).then((j) => {
    const rank = { Extreme: 0, Severe: 1, Moderate: 2, Minor: 3 }, seen = {};
    return j.features.map((f) => f.properties).filter((a) => a.status === 'Actual' && !seen[a.event] && (seen[a.event] = 1)).sort((a, b) => (rank[a.severity] ?? 4) - (rank[b.severity] ?? 4));
  });

  // Today against the same date in other years: the National Weather Service forecast, and official station records from the Applied Climate Information System.
  const STATION = { nyc: 'NYCthr', la: 'LAXthr', sf: 'SFOthr', chi: 'ORDthr', sea: 'SEAthr', bos: 'BOSthr' };
  const acis = (what, q) => getJson('https://data.rcc-acis.org/' + what + '?params=' + encodeURIComponent(JSON.stringify(q)));
  async function getStation(p) {
    const pack = packFor(p); if (pack) return [STATION[pack.id]];
    const j = await acis('StnMeta', { bbox: [p.lon - .4, p.lat - .3, p.lon + .4, p.lat + .3].join(','), elems: 'maxt', meta: 'name,sids,ll,valid_daterange' });
    const ok = j.meta.filter((s) => s.valid_daterange[0].length && s.valid_daterange[0][0] < '1980' && s.valid_daterange[0][1] > String(new Date().getFullYear() - 1) + '-11').sort((a, b) => app.heatKm(p.lat, p.lon, a.ll[1], a.ll[0]) - app.heatKm(p.lat, p.lon, b.ll[1], b.ll[0]));
    return ok.slice(0, 6).map((s) => s.sids[0].split(' ')[0]);
  }
  async function getToday(p) {
    if (p.iso !== 'US') {
      const j = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`), d = j.daily;
      return { temp: d.temperature_2m_max[0], text: `Low of ${Math.round(d.temperature_2m_min[0])}°C. ${d.precipitation_probability_max[0]}% chance of rain or snow.`, unit: '°C', src: 'Open-Meteo', url: 'https://open-meteo.com/' };
    }
    const at = await getJson('https://api.weather.gov/points/' + p.lat.toFixed(4) + ',' + p.lon.toFixed(4)), f = (await getJson(at.properties.forecast)).properties.periods[0];
    const night = !f.isDaytime, [y, m, d] = f.startTime.slice(0, 10).split('-').map(Number), day = new Date(Date.UTC(y, m - 1, d + (night && +f.startTime.slice(11, 13) >= 12 ? 1 : 0)));
    const t = { temp: f.temperature, night, name: f.name, text: f.detailedForecast, unit: '°F', date: day.toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }), src: 'National Weather Service', url: 'https://www.weather.gov/' };
    try {
      const md = day.toISOString().slice(5, 10) === '02-29' ? '02-28' : day.toISOString().slice(5, 10), last = day.getUTCFullYear() - 1;
      for (const sid of await getStation(p)) {
        const r = await acis('StnData', { sid, sdate: last - 99 + '-' + md, edate: last + '-' + md, elems: [{ name: night ? 'mint' : 'maxt', interval: [1, 0, 0], duration: 1 }], meta: 'name' });
        const rows = r.data.map((x) => ({ label: x[0].slice(0, 4), v: parseFloat(x[1]) })).filter((x) => isFinite(x.v));
        // a station needs a long record and most of 1991 to 2020 for the average to be fair
        if (rows.length >= 40 && rows.filter((x) => +x.label >= 1991 && +x.label <= 2020).length >= 24) { t.rows = rows; t.station = r.meta.name.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()); break; }
      }
    } catch (e) {}
    return t;
  }

  // ---- helpers ----
  const us = () => place.iso === 'US';
  const deg = (c, sign) => { const v = us() ? c * 1.8 : c; return (sign && v > 0 ? '+' : '') + v.toFixed(1) + (us() ? '°F' : '°C'); };
  const abs = (c) => (us() ? c * 1.8 + 32 : c).toFixed(1) + (us() ? '°F' : '°C');
  const when = (iso) => { const m = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(iso || ''); if (!m) return ''; const h = +m[4]; return new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) + ' ' + (h % 12 || 12) + (m[5] === '00' ? '' : ':' + m[5]) + (h < 12 ? ' AM' : ' PM'); };
  const src = (url, text) => `<p class="src">Source: ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text)}</p>`;
  const wait = '<div class="sk"></div><div class="sk s"></div><div class="sk box"></div>';
  const failed = (what) => `<h3>${what} did not load</h3><p>The public feed isn’t answering. Try again in a minute.</p><button type="button" class="btn" data-act="retry">Try again</button>`;
  const btn = (act, v, label, cls, off) => `<button type="button" class="btn ${cls || ''}" data-act="${act}" data-v="${esc(v)}"${off ? ' disabled' : ''}>${label}</button>`;
  const canvas = (id, label, tall) => `<canvas class="art${tall ? ' tall' : ''}" id="cv-${id}" role="img" aria-label="${esc(label)}"></canvas>`;
  const bars = (d, on) => { const v = d.map((x) => x.c), lo = Math.min(...v), hi = Math.max(...v); return `<div class="yrs" aria-hidden="true">${d.map((x) => { const q = (x.c - lo) / (hi - lo || 1); return `<i style="height:${(16 + 84 * q).toFixed(0)}%;background:${art.heat(q)}"${on.includes(x.label) ? ' class="on"' : ''}></i>`; }).join('')}</div><div class="ends"><span>${d[0].label}</span><span>${d[d.length - 1].label}</span></div>`; };
  const cityId = () => (packFor(place) || {}).id;
  const base = () => { const w = info.heat.data.filter((x) => +x.label >= 1961).slice(0, 20); return { c: w.reduce((t, x) => t + x.c, 0) / w.length, a: w[0].label, b: w[w.length - 1].label }; };
  const TPL = { HWAV: 'heat', IFLD: 'rain', CFLD: 'coastal', WFIR: 'wildfire', HRCN: 'cyclone', TRND: 'storm', SWND: 'storm', DRGT: 'drought' };
  const FAM = [['sea', /sea level|coastal|sinking|subsid/i, 'relative sea level rise'], ['storm', /typhoon|hurricane|cyclone/i, 'tropical cyclone'], ['fire', /fire|smoke|air quality|haze|dust/i, 'wildland fire + fine particles (PM2.5)'], ['storm', /^storm/i, 'severe convective storm'], ['water', /flood|rain|monsoon/i, 'pluvial + fluvial flooding'], ['storm', /storm/i, 'severe convective storm'], ['dry', /drought|water|snowpack/i, 'hydrological drought'], ['heat', /./, 'extreme heat event']];
  const fam = (h) => FAM.find((f) => f[1].test(h));
  function hazardList() {
    const p = stormFor(place);
    if (p) return p.hazards.slice(0, 4);
    if (!info.risk) return info.risk === undefined ? undefined : null;
    const seen = {};
    return info.risk.list.filter((x) => x.level > 2 && TPL[x.code] && !seen[TPL[x.code]] && (seen[TPL[x.code]] = 1)).slice(0, 4).map((x) => Object.assign({ level: WORD[x.level] }, HE.storm.templates[TPL[x.code]]));
  }
  const guessed = (id) => (info.g = info.g || {})[id];
  const verdict = (ok, text) => `<p class="ans" role="status"><b>${ok ? 'You got it.' : 'Not quite.'}</b> ${text}</p>`;
  const events = () => ((HE.events[cityId()] || []).filter((e) => e[0] >= key(new Date())));
  const evDate = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const clock = (t) => { const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? ' AM' : ' PM'); };
  const evRow = (e) => `<li><a href="${esc(e[6])}" target="_blank" rel="noopener"><b>${evDate(e[0])}</b><span>${esc(e[3])}<small>${esc(e[4])}, ${esc(e[5])}${e[1] ? '<br>' + clock(e[1]) + (e[2] ? ' to ' + clock(e[2]) : '') : ''}</small></span></a></li>`;

  const ACTIONS = [['Skip the car two days a week', 440, 'mostly CO₂ from burned gasoline', 'scaled down from 2.4 tonnes a year for living car-free'], ['Go meat-free two days a week', 180, 'mostly methane from cattle', 'scaled down from 0.8 tonnes a year for a plant-based diet'], ['Skip one transatlantic round trip', 1600, 'mostly CO₂ from jet fuel', '1.6 tonnes for each round trip']];
  const shuffle = (list, seed) => { const a = list.slice(); let s = seed % 233280; for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const own = () => { const p = packFor(place); return p && p.id !== 'nyc' && p.bins ? p : null; };
  // the same street for everyone in a city on the same day, until someone deals a new one
  function street() {
    if (info.street) return info.street;
    const p = own(), all = p ? HE.binItems : HE.portal.items.filter((x) => !info.room || x[3].includes(info.room));
    return (info.street = { bins: p ? p.bins : HE.portal.bins, looks: p ? [0, 1, 3] : [0, 1, 2, 3], items: shuffle(all, dayNo() * 17 + (info.deal || 0) * 101).slice(0, 8), done: {}, first: 0 });
  }
  const forMe = (x) => !cares.length || cares.some((c) => AREAS[c].includes(x[1]) || (c === 'water' && WATERY.includes(x[0])));
  const heroHabits = () => shuffle(HE.portal.habits.filter((x) => (info.area ? info.area === 'all' || x[1] === info.area : forMe(x)) && !(info.noCar && x[4])), dayNo() * 13 + (info.hero || 0) * 97).slice(0, 4);
  const FACE = ['#5d5148', '#5f5a48', '#626448', '#667047', '#6b7f49'];
  function hero(on, of) {
    const r = on / of, y = 18 - 6 * r, k = FACE[Math.round(r * 4)];
    return `<svg class="hero" viewBox="0 0 80 92" role="img" aria-label="${r ? 'Habit Hero is cheering up' : 'Habit Hero is a little sad'}"><path d="M40 10Q43 2 50 4" stroke="${k}" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M40 10C26 10 19 27 19 49C19 70 28 84 40 84C52 84 61 70 61 49C61 27 54 10 40 10Z" fill="${k}"/><path d="M28 43q3.5 4.5 8 0M44 43q3.5 4.5 8 0" stroke="#f7eedd" stroke-width="2" stroke-linecap="round" fill="none"/>${r ? '' : '<ellipse cx="31" cy="52" rx="2.2" ry="3.8" fill="#f7eedd"/>'}<path transform="translate(40 60)" d="M-12 ${y} Q0 ${10 + 14 * r} 12 ${y}" stroke="#f7eedd" stroke-width="2" stroke-linecap="round" fill="none"/></svg>`;
  }
  const chips = (act, list, on, all) => `<div class="tabs">${(all ? [['', all]] : []).concat(list).map(([v, t]) => `<button type="button" data-act="${act}" data-v="${esc(v)}" aria-pressed="${(on || '') === v}">${esc(t)}</button>`).join('')}</div>`;
  const story = (s) => `<li><a href="${esc(s[4])}" target="_blank" rel="noopener"><small>${esc(s[1])}</small><b>${esc(s[2])}</b><small>${esc(s[3])}, ${new Date(s[0] + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small></a></li>`;

  // ---- the cards ----
  const body = {
    gRisk() {
      const r = info.risk; if (r === undefined) return wait; if (r === null) return failed('Risk ratings');
      const l = r.list.slice(0, 5), hi = l[0], low = r.list.filter((x) => x.level < hi.level), g = guessed('gRisk');
      const table = `<ul class="lv">${l.map((x) => `<li><span>${HAZ[x.code][0]}</span><i data-l="${x.level}" aria-hidden="true">${'<b></b>'.repeat(5)}</i><small>${WORD[x.level]}</small></li>`).join('')}</ul>`;
      if (low.length < 2) return `<h3>What puts ${esc(r.area)} at risk?</h3>${table}${src('https://hazards.fema.gov/nri/', 'FEMA National Risk Index')}`;
      const opts = [hi, low[0], low[Math.min(low.length - 1, 3)]].sort((a, b) => (a.code < b.code ? -1 : 1));
      return `<h3>Which of these does FEMA rate the biggest risk in ${esc(r.area)}?</h3>${g ? table + verdict(g === hi.code, 'The rating weighs expected damage against who lives here & how fast they can recover. It covers today, not the future.') : `<div class="opts one">${opts.map((x) => btn('guess', 'gRisk|' + x.code, HAZ[x.code][0])).join('')}</div>`}${src('https://hazards.fema.gov/nri/', 'FEMA National Risk Index')}`;
    },
    gPast() {
      const d = info.past; if (d === undefined) return wait; if (d === null) return failed('The disaster record');
      const g = guessed('gPast'), n = d.length, nice = (s) => s.toLowerCase().replace(/(^|[\s(-])[a-z]/g, (m) => m.toUpperCase()).replace(/\b(And|Of|The|From)\b/g, (m) => m.toLowerCase());
      if (g == null) return `<h3>How many weather & fire disasters has the US government declared in ${esc(info.risk.area)} since 2000?</h3><output class="big" id="v-gPast">20</output><input type="range" min="0" max="100" value="20" data-range="gPast" aria-label="Your guess">${btn('slideGuess', 'gPast', 'That’s my guess', 'solid')}${src('https://www.fema.gov/disaster/declarations', 'OpenFEMA')}`;
      return `<p class="big">${n}</p>${verdict(Math.abs(g - n) <= 5, `You said ${g}. The latest ones:`)}<ul class="log">${d.filter((x, i) => d.findIndex((y) => y.declarationTitle === x.declarationTitle && y.declarationDate.slice(0, 4) === x.declarationDate.slice(0, 4)) === i).slice(0, 3).map((x) => `<li><b>${x.declarationDate.slice(0, 4)}</b>${esc(nice(x.declarationTitle))}</li>`).join('')}</ul>${src('https://www.fema.gov/disaster/declarations', 'OpenFEMA, for ' + info.risk.area)}<p class="note">Uses the OpenFEMA API, not endorsed by FEMA.</p>`;
    },
    gMethane() {
      const g = guessed('gMethane'), url = 'https://www.epa.gov/land-research/quantifying-methane-emissions-landfilled-food-waste';
      if (g == null) return `<h3>How much of the methane leaking from US landfills comes from wasted food?</h3><output class="big" id="v-gMethane">25%</output><input type="range" min="0" max="100" value="25" data-range="gMethane" data-unit="%" aria-label="Your guess">${btn('slideGuess', 'gMethane', 'That’s my guess', 'solid')}`;
      return `<p class="big">58%</p>${verdict(Math.abs(g - 58) <= 8, `You said ${g}%.`)}<p>Food is only about a quarter of what we bury. But without oxygen it rots fast & gives off methane, a potent greenhouse gas. That’s why your food scraps matter so much.</p>${src(url, 'US Environmental Protection Agency')}`;
    },
    today() {
      const t = info.today; if (t === undefined) return wait; if (t === null) return failed('Today’s forecast');
      const a = info.now && info.now[0], head = `${a ? `<a class="alert" href="https://www.weather.gov/" target="_blank" rel="noopener"><b>${esc(a.event)}</b> ${a.ends || a.expires ? 'until ' + esc(when(a.ends || a.expires)) : 'in effect now'}</a>` : ''}<div class="now"><p class="big">${Math.round(t.temp)}°</p><p><b>${t.night ? 'Tonight’s low' : 'Today’s high'} in ${esc(place.name)}</b><br>${esc(t.text.length > 100 ? t.text.slice(0, t.text.lastIndexOf('. ', 100) + 1) || t.text.slice(0, 97) + '…' : t.text)}</p></div>`;
      if (!t.rows) return `${head}<p class="note">${us() ? 'The records for this date did not load.' : 'We can compare today with past years in US cities for now. The Heat Meter has this city’s longer record.'}</p>${src(t.url, t.src)}`;
      const n = t.rows.filter((x) => +x.label >= 1991 && +x.label <= 2020), avg = n.reduce((s, x) => s + x.v, 0) / n.length, gap = Math.round(t.temp - avg), hi = t.rows.reduce((m, x) => (x.v >= m.v ? x : m)), lo = t.rows.reduce((m, x) => (x.v <= m.v ? x : m)), below = t.rows.filter((x) => x.v < t.temp).length;
      t.all = t.rows.concat({ label: 'Today', v: t.temp }); t.avg = avg; const i = info.ty == null ? t.all.length - 1 : info.ty, v = t.all.map((x) => x.v), mn = Math.min(...v), mx = Math.max(...v), y = (x) => 6 + 88 * (x - mn) / (mx - mn || 1);
      return `${head}<h3>${gap === 0 ? 'Right at the average' : Math.abs(gap) + '° ' + (gap > 0 ? 'warmer' : 'colder') + ' than average'} for ${esc(t.date)}</h3>
        <div class="dots" id="ty">${t.all.map((x, k) => `<i style="left:${(k / (t.all.length - 1) * 100).toFixed(2)}%;bottom:${y(x.v).toFixed(1)}%;background:${art.heat((x.v - mn) / (mx - mn || 1))}"${k === i ? ' class="on"' : ''}></i>`).join('')}<hr style="bottom:${y(avg).toFixed(1)}%"><span style="bottom:${y(avg).toFixed(1)}%">average ${Math.round(avg)}°</span></div>
        <input type="range" min="0" max="${t.all.length - 1}" value="${i}" data-range="today" aria-label="Pick a year"><div class="ends"><span>${t.all[0].label}</span><span id="ty-read">${tyRead(i)}</span><span>Today</span></div>
        <p>Warmer than ${below} of the past ${t.rows.length} years. The ${t.night ? 'mildest night' : 'hottest'} was ${hi.v}° in ${hi.label}, the coldest ${lo.v}° in ${lo.label}.</p>
        <p class="src">Sources: <a href="${t.url}" target="_blank" rel="noopener">${t.src}</a>, and <a href="https://www.rcc-acis.org/" target="_blank" rel="noopener">NOAA station records</a> for ${esc(t.station)}. Average is 1991 to 2020.</p>`;
    },
    heat() {
      const h = info.heat; if (h === undefined) return wait; if (h === null) return failed('The temperature record');
      const d = h.data, n = d.length, i = info.yr == null ? n - 1 : info.yr, w = warming(d);
      return `<div><p class="big">${deg(w.by, 1)}</p><p class="under">How much ${w.by >= 0 ? 'hotter' : 'cooler'} ${esc(place.name)} is now, ${w.c} to ${w.d}, than in ${w.a} to ${w.b}.</p></div><div class="plot">${bars(d, [d[i].label].concat(info.pin != null ? [d[info.pin].label] : []))}</div><input type="range" min="0" max="${n - 1}" value="${i}" data-range="heat" aria-label="Year"><div id="heat-read">${heatRead(i)}</div>${src('', h.src)}`;
    },
    hazards() {
      const l = hazardList(); if (l === undefined) return wait; if (!l || !l.length) return failed('Hazards');
      const want = cares.includes('health') || cares.includes('kids') ? /heat/i : /flood|rain|coast|sea/i, pick = l.findIndex((x) => want.test(x.h));
      const i = info.hz == null ? Math.max(0, cares.length ? pick : 0) : Math.min(info.hz, l.length - 1), x = l[i], f = fam(x.h);
      return `<h3>What’s changing in ${esc(place.name)}’s weather</h3><div class="tabs" role="group" aria-label="Hazards">${l.map((y, k) => `<button type="button" data-act="hz" data-v="${k}" aria-pressed="${k === i}">${esc(y.h)}</button>`).join('')}</div><dl><dt>In the science</dt><dd>${f[2][0].toUpperCase() + f[2].slice(1)}</dd><dt>What’s changing</dt><dd>${esc(x.science)}</dd><dt>What it causes</dt><dd>${esc(x.causes)}</dd></dl>`;
    },
    rivers() {
      const w = atlasFor(place), k = info.river || 0, R = [['Compost', w[3], w[8]], ['Recycling', w[2], w[6]], ['Landfill', w[4], w[5]]];
      return `<h3>Three rivers run under every street in ${esc(place.name)}</h3><div class="rivers">${R.map((r, i) => `<button type="button" data-act="river" data-v="${i}" aria-pressed="${i === k}" class="r${i}"><svg viewBox="0 0 300 54" preserveAspectRatio="none" aria-hidden="true"><path d="M0 27C40 4 70 50 120 27S200 6 300 27"/><path class="flow" d="M0 27C40 4 70 50 120 27S200 6 300 27"/></svg><span>${r[0]}</span></button>`).join('')}</div><p>${esc(String(R[k][2]).replace(/ — /g, ', ').replace(/;/g, '.').replace(/\. ([a-z])/g, (m, c) => '. ' + c.toUpperCase()))}.</p>${src('', w[7])}`;
    },
    sorter() {
      const s = street(), left = s.items.filter((x) => !s.done[x[0]]), p = packFor(place), msg = info.say || 'Tap an item, then tap the bin it belongs in.';
      const rule = p ? `<a href="${esc((p.waste || layer('waste')).url)}" target="_blank" rel="noopener">${esc(p.short)}’s rules</a>` : 'New York’s rules. Yours may differ.';
      return `<h3>What goes where?</h3>${own() ? '' : chips('room', Object.entries(HE.portal.rooms), info.room, 'Everywhere')}
        <div class="street">${left.length ? left.map((x) => `<button type="button" data-act="item" data-v="${esc(x[0])}" aria-pressed="${info.item === x[0]}">${esc(x[0])}</button>`).join('') : `<p class="big">${s.first} of ${s.items.length}</p><p>right on the first try.</p>`}</div>
        <div class="bins n${s.bins.length}">${s.bins.map((b, i) => `<button type="button" data-act="bin" data-v="${i}" class="b${s.looks[i]}"><i aria-hidden="true"></i>${b}</button>`).join('')}</div>
        <p class="say" role="status">${msg}</p><div class="row split">${btn('deal', '', 'Deal a new street')}<span class="note">${rule}</span></div>`;
    },
    impact() {
      const k = info.act || 0, a = ACTIONS[k];
      return `<h3>See what five years adds up to</h3><div class="tabs">${ACTIONS.map((x, i) => `<button type="button" data-act="impact" data-v="${i}" aria-pressed="${i === k}">${x[0]}</button>`).join('')}</div><div id="imp-read">${impRead(info.ppl || 0)}</div><input type="range" min="0" max="6" step="0.25" value="${info.ppl || 0}" data-range="impact" aria-label="How many people join in"><p class="note">${a[2]}. Our estimate, ${a[3]}.</p>${src('https://iopscience.iop.org/article/10.1088/1748-9326/aa7541', 'Wynes & Nicholas, 2017')}`;
    },
    spiral() { return `${canvas('spiral', 'A sunflower spiral growing seed by seed', 1)}<h3>Growth moves in spirals</h3><input type="range" min="1" max="100" value="60" data-range="spiral" aria-label="Seeds"><p>Drag to grow it. A sunflower turns a little for each new seed & uses the space that’s left. Volunteers counted the spirals on 657 sunflowers, & about three in four counts landed on a Fibonacci number.</p><p class="hope">You don’t need the whole pattern. Just the next seed.</p>${src('https://pmc.ncbi.nlm.nih.gov/articles/PMC4892450/', 'Royal Society Open Science, 2016')}`; },
    fact(id) {
      const f = HE.facts.find((x) => x.id === id);
      return `<p class="big fit">${esc(f.big)}</p><h3>${esc(f.title)}</h3><p>${esc(f.body)}</p>${f.more ? `<p>${esc(f.more)}</p>` : ''}${src(f.url, f.src)}`;
    },
    habits() {
      const l = heroHabits(), on = l.filter((x) => mine.swaps[x[0]]).length;
      return `<div class="meet">${hero(on, l.length)}<h3>Tap a habit to swap it</h3></div>${chips('area', (cares.length ? ['all'] : []).concat([...new Set(HE.portal.habits.map((x) => x[1]))]).map((a) => [a, (a[0].toUpperCase() + a.slice(1)).replace(' i ', ' I ')]), info.area, cares.length ? 'For you' : '')}
        <div class="habits">${l.map((x) => { const y = !!mine.swaps[x[0]]; return `<button type="button" data-act="habit" data-v="${x[0]}" aria-pressed="${y}"><small>${y ? 'New habit' : 'Old habit'}</small>${esc(y ? x[3] : x[2])}</button>`; }).join('')}</div><div class="row">${btn('newHabits', '', 'New habits')}<button type="button" class="btn" data-act="noCar" data-v="" aria-pressed="${!!info.noCar}">I don’t drive</button></div>`;
    },
    shop() {
      const r = info.shop || 'kitchen', rooms = [...new Set(HE.portal.shop.map((x) => x[0]))];
      return `<h3>Pick a room, then swap one thing</h3>${chips('shop', rooms.map((a) => [a, a[0].toUpperCase() + a.slice(1)]), r)}<div class="habits">${shuffle(HE.portal.shop.filter((x) => x[0] === r), dayNo()).slice(0, 4).map((x) => { const y = !!mine.swaps[x[1]]; return `<button type="button" data-act="swap" data-v="${esc(x[1])}" aria-pressed="${y}"><small>${y ? 'Instead of ' + esc(x[1].toLowerCase()) : 'Swap this'}</small>${esc(y ? x[2] : x[1])}${y ? `<span>${esc(x[3])}</span>` : ''}</button>`; }).join('')}</div>`;
    },
    journal() {
      const J = HE.journal, hit = (s) => (BEAT[s[1]] || []).some((t) => cares.includes(t)), l = (J.local[cityId()] || []).slice().sort((a, b) => hit(b) - hit(a)), good = J.hopeful.map((_, i) => J.hopeful[(i + dayNo()) % J.hopeful.length]).slice(0, 4 - l.length);
      return `<div class="mast"><h3>The Green St. Journal</h3><p>A hopeful dispatch${l.length ? ' for ' + esc(packFor(place).short) : ''}</p></div><ul class="news">${l.concat(good).map(story).join('')}</ul>`;
    },
    join() { const e = events(); return `<h3>Show up near you</h3><ul class="ev">${e.slice(0, 3).map(evRow).join('')}</ul>${btn('view', 'join', 'See all events & groups', 'solid')}`; },
  };
  const people = (v) => Math.round(Math.pow(10, v));
  function impRead(v) { const n = people(v), t = n * ACTIONS[info.act || 0][1] * 5 / 1000; return `<p class="big">${t < 10 ? t.toFixed(1) : Math.round(t).toLocaleString('en-US')}</p><p>tonnes of CO₂-equivalent avoided if <b>${n.toLocaleString('en-US')}</b> ${n === 1 ? 'person does' : 'people do'} it for five years.</p>`; }
  const tyRead = (i) => { const x = info.today.all[i]; return x.label === 'Today' ? '' : `<b>${x.label}: ${x.v}°</b>`; };
  function heatRead(i) {
    const d = info.heat.data, b = base(), x = d[i], p = info.pin != null ? d[info.pin] : null;
    return `<p class="yr"><b>${x.label}</b><b>${abs(x.c)}</b><span>${deg(x.c - b.c, 1)} anomaly</span></p>${p ? `<p>${x.label} was <b>${deg(Math.abs(x.c - p.c))} ${x.c >= p.c ? 'warmer' : 'cooler'}</b> than ${p.label}. ${btn('pin', '', 'Clear', 'tiny')}</p>` : btn('pin', i, 'Compare with another year', 'tiny')}`;
  }

  // ---- the last word: every card ends on one, and each day has its own ----
  const LAST = { today: 'Hot takes welcome. Hot years, less so.', sorter: 'Food is not trash.', habits: 'Growth is not linear.', journal: 'Read one, tell one.', gMethane: 'Food is not trash.', gRisk: 'Know it, then get ready for it.', gPast: 'Every one of these had helpers.', hazards: 'We always have the choice to change.', rivers: 'There is no “away” in throw away.', shop: 'Swap one. That’s plenty.', impact: 'Our actions have ripple effects.', join: 'Bring gloves & a friend.', cost: 'Eat the leftovers.', nyccompost: 'Rot is just a comeback story.', leaks: 'Don’t be a drip.', inch: 'Know your zone.' };
  const DAYLINES = ['Food is not trash.', 'Be the banana peel you wish to see.', 'Growth is not linear. Neither is a carrot.', 'Compost happens. So can we.', 'Plant now, brag later.', 'Rot is just a comeback story.', 'You’re kind of a big dill.', 'Reduce, reuse, repeat tomorrow.', 'Good things take thyme.', 'Lettuce do this again tomorrow.', 'Small seed, big plans.', 'The tote bag believes in you.', 'Worms are rooting for you.', 'Leaf it better than you found it.'];
  const answered = (id) => !/^g[A-Z]/.test(id) || (info.g && info.g[id] != null);

  // ---- building the day ----
  const isFact = (id) => !CARDS[id];
  const has = (id) => {
    if (isFact(id)) { const f = HE.facts.find((x) => x.id === id); return !f.city || f.city === cityId(); }
    if (id === 'hazards') return us() || !!stormFor(place);
    if (id === 'gRisk' || id === 'gPast') return us();
    if (id === 'rivers') return !!atlasFor(place);
    if (id === 'join') return events().length > 0;
    return true;
  };
  // Everything about one topic, this city's own facts first, turning a little each day so the pair at the top changes.
  function topic(t) {
    const spin = (l) => { const k = l.length ? dayNo() % l.length : 0; return l.slice(k).concat(l.slice(0, k)); };
    const f = HE.facts.filter((x) => x.topic === t && has(x.id)), local = f.filter((x) => x.city), facts = spin(f.filter((x) => !x.city)), tools = spin(TOOLS[t].filter(has)), out = [];
    const first = local.map((x) => x.id).concat(facts.map((x) => x.id));
    if (local.length && dayNo() % 2 && first.length > 1) first.push(first.shift());
    for (let i = 0; i < Math.max(first.length, tools.length); i++) { if (first[i]) out.push(first[i]); if (tools[i]) out.push(tools[i]); }
    return out;
  }
  function curate() {
    const from = cares.length ? cares : ['food', 'health'], lists = from.map(topic), mix = [];
    for (let i = 0; i < 12; i++) lists.forEach((l, k) => { if (l[i] && !mix.some((m) => m.id === l[i])) mix.push({ id: l[i], why: from[k] }); });
    info.why = {}; if (cares.length) mix.forEach((m) => { info.why[m.id] = CARES[m.why]; });
    const picks = mix.map((m) => m.id);
    today = ['today', 'sorter', picks[0], 'habits', picks[1], 'journal'].filter(Boolean);
    rest = picks.slice(2).concat(['heat', 'hazards', 'rivers', 'shop', 'impact', 'join', 'spiral'].filter((id) => has(id) && !picks.includes(id)));
  }
  function build() {
    stopArt();
    curate();
    const card = (id) => `<article class="hc ${id[0] === 'g' && id.length > 5 || id === 'gRisk' || id === 'gPast' ? 'guess' : 'c-' + id}" id="hc-${id}" data-id="${id}" aria-label="${CARDS[id] || 'Fact'}"><header><span>${CARDS[id] || 'Did you know'}</span>${info.why[id] ? `<span class="why">You picked: ${esc(info.why[id])}</span>` : ''}</header><div class="hb"></div></article>`;
    $('deck').innerHTML = today.map(card).join('')
      + `<article class="hc finish" data-id="finish" aria-label="Today is done"><header><span>That’s today</span></header><div class="hb" id="finish"></div></article>`
      + `<article class="hc sign" data-id="sign" aria-label="Sign up"><header><span>Join</span></header><div class="hb" id="sign"></div></article>`
      + rest.map(card).join('')
      + `<article class="hc plus" data-id="plus" aria-label="Hour Eleven Plus"><header><span>Coming soon</span></header><div class="hb"><h3>Hour Eleven Plus</h3><p>Your daily cards stay free. Plus adds:</p><ul class="log"><li>A weekly brief on your city</li><li>Alerts for every city you care about</li><li>Your year of actions, added up</li><li>Every past day to play again</li></ul><p>Pay what feels fair, once a year. Every price gets the same features.</p><div class="opts">${[15, 20, 25].map((x) => btn('plus', x, '$' + x)).join('')}</div><p id="plus-say" role="status"></p></div></article>`;
    today.concat(rest).forEach(paint); finish(); sign();
    $('deck').scrollLeft = 0; onCard();
  }
  function paint(id) {
    const el = $('hc-' + id); if (!el) return;
    const f = document.activeElement, inside = el.contains(f), act = inside && f.dataset.act, v = inside && f.dataset.v;
    el.querySelector('.hb').innerHTML = (isFact(id) ? body.fact(id) : body[id]()) + (LAST[id] && answered(id) ? `<p class="hope last">${LAST[id]}</p>` : '');
    if (act) { const b = [...el.querySelectorAll(`[data-act="${act}"]`)].find((x) => x.dataset.v === v && !x.disabled) || el.querySelector('.hb button:not(:disabled), .hb a'); if (b) b.focus({ preventScroll: true }); }
    draw(id);
  }
  const arts = {};
  function stopArt() { Object.keys(arts).forEach((k) => { arts[k].stop(); delete arts[k]; }); }
  function draw(id) {
    const cv = $('hc-' + id).querySelector('canvas'); if (!cv) return;
    const k = cv.id.slice(3); if (arts[k]) arts[k].stop();
    if (k === 'spiral') { arts[k] = art.spiral(cv, Array.from({ length: 420 }, (_, i) => ({ c: i })), { manual: 1 }); arts[k].set(250); }
  }
  function sprout(n) {
    const pairs = Math.min(5, Math.ceil(n / 2)), top = 104 - Math.min(9, n) * 9;
    const leaf = (y, d) => `<path d="M75 ${y}q${d * 12} -20 ${d * 34} -14q${d * -6} 20 ${d * -34} 14Z" fill="var(--r0)"/>`;
    return `<svg class="sprout" viewBox="0 0 150 170" role="img" aria-label="Your sprout after ${n} ${n === 1 ? 'day' : 'days'}"><g>${n ? `<path d="M75 116C${n % 2 ? 70 : 80} ${(116 + top) / 2} 75 ${top + 8} 75 ${top}" fill="none" stroke="var(--r0)" stroke-width="5" stroke-linecap="round"/>${Array.from({ length: pairs }, (_, i) => leaf(top + 4 + i * 17, -1) + leaf(top + 4 + i * 17, 1)).join('')}` : ''}</g><path d="M75 108c26 0 34 20 31 34s-16 22 -31 22s-28 -8 -31 -22s5 -34 31 -34Z" fill="var(--r2)"/><path d="M64 134v5M86 134v5" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/><path d="M68 147q7 6 14 0" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/></svg>`;
  }
  function finish() {
    const s = streak(), d = doneToday(), done = today.every((id) => d.seen[id]);
    const n = Object.values(mine.days).filter((x) => x.full).length, me = (packFor(place) || { short: place.name }).short;
    const race = [me].concat(HE.packs.city.map((c) => c.short).filter((c) => c !== me)).slice(0, 3);
    $('finish').innerHTML = `${sprout(n)}<h3>${done ? (s > 1 ? s + ' days in a row' : 'Your seed is planted') : 'Finish today to grow your sprout'}</h3>${done ? `<p class="hope">${DAYLINES[dayNo() % DAYLINES.length]}</p>` : ''}<p>${done ? 'Come back tomorrow & your sprout grows a little more.' : 'Everyone in ' + esc(me) + ' gets the same street, habits & alerts today.'}</p><ul class="race">${race.map((c, k) => `<li class="${k ? '' : 'me'}"><span>${esc(c)}</span><small>${k ? 'waiting' : n + (n === 1 ? ' seed from you' : ' seeds from you')}</small></li>`).join('')}</ul><p class="note">City against city starts when sign-ups open. Every finished day will plant a seed for your city.</p><div class="row">${btn('shareDay', '', 'Share today', 'solid')}${btn('more', '', 'Keep exploring')}</div>`;
  }
  function sign(ok, err) {
    $('sign').innerHTML = ok ? `<h3>Thanks, ${esc(ok)}</h3><p>In the real app, a login link would be on its way to your inbox. This is a preview, so nothing was saved or sent.</p>` : `<h3>Save your streak & your city</h3><form id="sign-form" novalidate><label for="su-name">Name</label><input id="su-name" autocomplete="given-name" maxlength="60"><label for="su-mail">Email</label><input id="su-mail" type="email" autocomplete="email" maxlength="120"><p id="su-err" class="err" role="alert">${err || ''}</p><button class="btn solid">Sign up</button></form><p class="note">No password. We’d email you a link to log in. This is a preview, so nothing you type is saved or sent.</p>`;
  }

  // ---- moving through the deck ----
  const cards = () => [...$('deck').children];
  function at() { const d = $('deck'), mid = d.scrollLeft + d.clientWidth / 2; let b = 0, bd = 1e9; cards().forEach((c, i) => { const x = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (x < bd) { bd = x; b = i; } }); return b; }
  function onCard() {
    const i = at(), all = cards(), id = all[i] && all[i].dataset.id, d = doneToday();
    if (today.includes(id) && !d.seen[id]) { d.seen[id] = 1; if (today.every((x) => d.seen[x])) { d.full = 1; finish(); } save(); }
    $('dots').innerHTML = today.map((x, k) => `<i class="${d.seen[x] ? 'on' : ''}${k === i ? ' here' : ''}"></i>`).join('');
    $('count').textContent = i < today.length ? 'Today, ' + (i + 1) + ' of ' + today.length : i === today.length ? 'Done for today' : 'Keep exploring';
    $('prev').disabled = i === 0; $('next').disabled = i === all.length - 1;
  }
  const go = (i) => { const d = $('deck'), c = cards()[Math.max(0, Math.min(cards().length - 1, i))]; d.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - d.clientWidth / 2, behavior: art.still ? 'auto' : 'smooth' }); };

  function step(s) { ['ask', 'page', 'join'].forEach((id) => { $(id).hidden = id !== s; }); document.body.dataset.step = s; $('tabs').hidden = s !== 'page' && s !== 'join'; [...$('tabs').children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === s))); $('city').hidden = s === 'ask'; if (place) $('city').textContent = place.name; }
  function drawCares() { $('cares').innerHTML = Object.keys(CARES).map((c) => `<button type="button" class="btn" data-act="care" data-v="${c}" aria-pressed="${cares.includes(c)}">${CARES[c]}</button>`).join(''); }
  // The start screen holds both choices. Picking a city begins loading it, so the page is ready when they tap Build.
  function open(p) {
    const t = ++token; stopArt(); place = p; info = {}; $('hits').hidden = true; $('q').value = packFor(p) ? '' : label(p); drawStart();
    const set = (k, v, ids) => { if (t !== token) return; info[k] = v; if (!$('page').hidden) ids.forEach(paint); };
    getHeat(p).catch(() => null).then((h) => { set('heat', h, ['heat']); });
    getToday(p).catch(() => null).then((x) => set('today', x, ['today']));
    if (p.iso === 'US') {
      getNow(p).catch(() => null).then((a) => set('now', a, ['today']));
      getRisk(p).catch(() => null).then((r) => { set('risk', r, ['hazards', 'gRisk']); return r ? getPast(r).catch(() => null) : null; }).then((d) => set('past', d, ['gPast']));
    } else info.risk = null;
  }
  function drawStart() {
    const id = place && cityId();
    $('packs').innerHTML = HE.packs.city.map((c) => `<button type="button" class="btn" data-act="pack" data-v="${c.id}" aria-pressed="${c.id === id}">${esc(c.short)}</button>`).join('');
    drawCares(); $('build').textContent = place ? 'Build my ' + (packFor(place) || { short: place.name }).short + ' page' : 'Build my page';
  }
  function begin() { step('ask'); drawStart(); homeArt(); $('ask-err').textContent = ''; scrollTo(0, 0); }
  function page() { history.replaceState(null, '', location.pathname + location.search + link(place)); step('page'); build(); scrollTo(0, 0); save(); }
  function involved() {
    const id = cityId(), e = events(), o = HE.orgs[id];
    $('join').innerHTML = `<h1>Get involved in ${esc(place.name)}</h1>${o ? `<div class="two"><section><h2>What’s on</h2>${e.length ? `<ul class="ev">${e.map(evRow).join('')}</ul>` : '<p>Nothing listed right now. Try the groups here, they post new dates often.</p>'}<p class="note">Check with the host before you go. Checked December 31, 2026.</p></section><section><h2>Who to join</h2><ul class="orgs">${o.map((x) => `<li><a href="${esc(x[2])}" target="_blank" rel="noopener"><b>${esc(x[0])}</b><span>${esc(x[1])}</span></a></li>`).join('')}</ul></section></div>` : `<p>We haven’t gathered groups & events for ${esc(place.name)} yet. New York, Los Angeles & San Francisco are first.</p>`}<p class="fema">This product uses the Federal Emergency Management Agency’s OpenFEMA API, but is not endorsed by FEMA. In an emergency, follow your local officials.</p>`;
  }
  function say(t) { $('say').textContent = t; clearTimeout(say.t); say.t = setTimeout(() => { $('say').textContent = ''; }, 3000); }
  const copy = (text, ok) => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => say(ok)).catch(() => say('Copying is blocked here. Select the text instead.'));

  let hits = [], findCity;
  const sure = () => hits.length === 1 || app.heatNorm(hits[0].name) === app.heatNorm($('q').value);
  const acts = {
    pack: (v) => { open(fromPack(HE.packs.city.find((c) => c.id === v))); $('ask-err').textContent = ''; $('packs').querySelector(`[data-v="${v}"]`).focus(); }, hit: (v) => { open(hits[+v]); $('ask-err').textContent = ''; $('build').focus(); },
    care: (v) => { cares = cares.includes(v) ? cares.filter((c) => c !== v) : cares.concat(v); drawCares(); $('cares').querySelector(`[data-v="${v}"]`).focus(); },
    change: begin,
    build: async () => {
      const typed = $('q').value.trim();
      if (typed && !(place && typed === label(place))) {
        await findCity();
        if (!hits.length || !sure()) { $('ask-err').textContent = hits.length ? 'Pick your city from the list.' : 'We can’t find that city. Try another spelling.'; return; }
        open(hits[0]);
      }
      if (!place) { $('ask-err').textContent = 'Pick a city first.'; $('q').focus(); return; }
      page();
    },
    view: (v) => { if (v === 'join') involved(); step(v); scrollTo(0, 0); if (v === 'page') onCard(); },
    prev: () => go(at() - 1), next: () => go(at() + 1), more: () => go(today.length + 2), retry: () => { open(place); page(); },
    guess: (v) => { const [id, g] = v.split('|'); guessed(id); info.g[id] = g; paint(id); },
    slideGuess: (id) => { guessed(id); info.g[id] = +$('hc-' + id).querySelector('input').value; paint(id); },
    pin: (v) => { info.pin = v === '' ? null : +v; info.yr = +$('hc-heat').querySelector('input').value; paint('heat'); },
    hz: (v) => { info.hz = +v; paint('hazards'); }, river: (v) => { info.river = +v; paint('rivers'); }, impact: (v) => { info.act = +v; paint('impact'); },
    room: (v) => { info.room = v; info.street = info.say = info.item = null; paint('sorter'); },
    deal: () => { info.deal = (info.deal || 0) + 1; info.street = info.say = info.item = null; paint('sorter'); },
    item: (v) => { info.item = info.item === v ? null : v; info.say = null; paint('sorter'); },
    bin: (v) => {
      const s = street(), it = s.items.find((x) => x[0] === info.item);
      if (!it) { info.say = 'Pick an item first.'; paint('sorter'); return; }
      const ok = +v === it[1]; s.tried = s.tried || {};
      if (ok) { if (!s.tried[it[0]]) s.first++; s.done[it[0]] = 1; info.item = null; }
      s.tried[it[0]] = 1; info.say = ok ? `<b>Yes.</b> ${esc(it[2])}` : `<b>Not that one.</b> Try ${esc(it[0].toLowerCase())} in another bin.`; paint('sorter');
    },
    area: (v) => { info.area = v || null; info.hero = 0; paint('habits'); }, newHabits: () => { info.hero = (info.hero || 0) + 1; paint('habits'); }, noCar: () => { info.noCar = !info.noCar; paint('habits'); },
    habit: (v) => { if (mine.swaps[v]) delete mine.swaps[v]; else mine.swaps[v] = Date.now(); save(); paint('habits'); },
    shop: (v) => { info.shop = v; paint('shop'); }, swap: (v) => { if (mine.swaps[v]) delete mine.swaps[v]; else mine.swaps[v] = Date.now(); save(); paint('shop'); },
    shareDay: () => { const s = streak(); copy(`Hour Eleven, ${place.name}: ${today.filter((x) => doneToday().seen[x]).length} of ${today.length} today${s > 1 ? ', ' + s + ' days in a row' : ''}. What’s happening in yours? ${location.origin}${location.pathname}${link(place)}`, 'Copied. Send it to someone.'); },
    plus: (v) => { $('plus-say').textContent = 'This is a preview, so nothing was charged. It would be $' + v + ' a year.'; },
  };
  const ranges = {
    today: (v) => { info.ty = v; $('ty-read').innerHTML = tyRead(v); $('ty').querySelectorAll('i').forEach((b, i) => b.classList.toggle('on', i === v)); },
    heat: (v, el) => { info.yr = v; $('heat-read').innerHTML = heatRead(v); el.closest('.hb').querySelectorAll('.yrs i').forEach((b, i) => b.classList.toggle('on', i === v || i === info.pin)); },
    impact: (v) => { info.ppl = v; $('imp-read').innerHTML = impRead(v); },
    spiral: (v) => arts.spiral.set(v * 4.2),
  };
  let heroArt;
  function homeArt() { if (heroArt) heroArt.stop(); heroArt = art.spiral($('cv-hero'), app.heatStored({ name: 'New York City' }).city[6].filter((x) => x != null).map((x) => ({ c: x / 100 }))); }

  function start() {
    const s = load(); cares = Array.isArray(s.cares) ? s.cares.filter((c) => CARES[c]) : []; if (s.mine) mine = Object.assign(mine, s.mine);
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && acts[b.dataset.act]) acts[b.dataset.act](b.dataset.v); });
    document.addEventListener('input', (e) => { const r = e.target.dataset && e.target.dataset.range; if (!r) return; const v = +e.target.value; if (ranges[r]) ranges[r](v, e.target); else $('v-' + r).textContent = v + (e.target.dataset.unit || ''); });
    document.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.id !== 'sign-form') return; const n = $('su-name').value.trim(), m = $('su-mail').value.trim(); if (!n || !/^\S+@\S+\.\S+$/.test(m)) { $('su-err').textContent = !n ? 'Add your name.' : 'Check your email address.'; $(n ? 'su-mail' : 'su-name').focus(); return; } sign(n); });
    let timer, n = 0;
    const run = async () => { const q = $('q').value.trim(), m = ++n; if (q.length < 2) { $('hits').hidden = true; return; } const r = await search(q); if (m !== n) return; hits = r; $('hits').hidden = false; $('hits').innerHTML = r.length ? r.map((p, i) => `<button type="button" data-act="hit" data-v="${i}">${esc(p.name)}<small>${esc([p.admin, app.countryName(p.iso)].filter((x) => x && x !== p.name).join(', '))}</small></button>`).join('') : '<p>No city by that name. Try another spelling.</p>'; };
    $('q').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 250); });
    findCity = () => { clearTimeout(timer); return run(); };
    $('find').addEventListener('submit', async () => { await findCity(); if (hits.length && !$('hits').hidden && sure()) open(hits[0]); });
    $('deck').addEventListener('scroll', () => requestAnimationFrame(onCard), { passive: true });
    $('deck').addEventListener('keydown', (e) => { if (e.target.matches('input')) return; if (e.key === 'ArrowRight') { e.preventDefault(); go(at() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(at() - 1); } });
    // "we can ___": the first words stay put, only the ending changes
    const W = ['change', 'learn', 'evolve', 'take agency', 'be part of the solution']; let w = 0;
    if (!art.still) setInterval(() => { w = (w + 1) % W.length; $('can').textContent = W[w]; }, 2200); else $('can').textContent = 'take agency';
    const p = fromHash() || (s.place && s.place.name && isFinite(s.place.lat) && isFinite(s.place.lon) ? s.place : null);
    begin(); if (p) open(p);
    window.addEventListener('hashchange', () => { const x = fromHash(); if (x && (!place || x.name !== place.name)) { open(x); begin(); } });
  }
  return { start };
})();
HE.home.start();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
