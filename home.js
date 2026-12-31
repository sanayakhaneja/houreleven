// Hour Eleven: Our Home. One screen: pick a city, get a fact, say what you care about, then swipe today's five.
// Five cards a day (alert, guess, learn, nature, do) rotate by date; everything else follows for anyone who wants more.
window.HE = window.HE || {};
HE.home = (() => {
  const app = HE.data, art = HE.art;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CARES = { home: 'My home', health: 'My health', food: 'Food & waste', water: 'Water', kids: 'My kids' };
  // card id: [look, small label, what it matters to]
  const CARDS = {
    now: ['live', 'Right now', []],
    gYear: ['guess', 'Take a guess', ['health']], gRisk: ['guess', 'Take a guess', ['home']], gPast: ['guess', 'Take a guess', ['home']], gMethane: ['guess', 'Take a guess', ['food']],
    heat: ['learn', 'Heat Meter', ['health', 'kids']], hazards: ['learn', 'Extreme Weather', ['home', 'health', 'water']], rain: ['learn', 'Extreme Weather', ['water', 'home']], rivers: ['learn', 'Waste Atlas', ['food', 'water']], sorter: ['learn', 'Bin Sorter', ['food', 'kids']], impact: ['learn', 'Impact', ['food', 'kids']], good: ['learn', 'What is working', []],
    spiral: ['nature', 'From nature', []], flock: ['nature', 'From nature', []], pond: ['nature', 'From nature', []], local: ['nature', 'From nature', ['water']],
    waste: ['do', 'Do', ['food']], habits: ['do', 'Habit Swap Shop', ['food', 'home']], ready: ['do', 'Do', ['home', 'health', 'water', 'kids']], alerts: ['do', 'Do', ['home', 'kids']], speak: ['do', 'Do', ['home', 'water']], join: ['do', 'Get involved', []],
  };
  const DAILY = [['now'], ['gYear', 'gRisk', 'gMethane', 'gPast'], ['heat', 'hazards', 'rivers', 'rain'], ['spiral', 'local', 'flock', 'pond'], ['habits', 'waste', 'join', 'ready', 'speak', 'alerts']];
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
  const FAM = [['sea', /sea level|coastal|sinking|subsid/i, 'relative sea level rise'], ['storm', /typhoon|hurricane|cyclone/i, 'tropical cyclone'], ['fire', /fire|smoke|air quality|haze|dust/i, 'wildland fire + fine particles (PM2.5)'], ['water', /flood|rain|monsoon/i, 'pluvial + fluvial flooding'], ['storm', /storm/i, 'severe convective storm'], ['dry', /drought|water|snowpack/i, 'hydrological drought'], ['heat', /./, 'extreme heat event']];
  const fam = (h) => FAM.find((f) => f[1].test(h));
  function hazardList() {
    const p = stormFor(place);
    if (p) return p.hazards.slice(0, 4);
    if (!info.risk) return info.risk === undefined ? undefined : null;
    const seen = {};
    return info.risk.list.filter((x) => x.level > 2 && TPL[x.code] && !seen[TPL[x.code]] && (seen[TPL[x.code]] = 1)).slice(0, 4).map((x) => Object.assign({ level: WORD[x.level] }, HE.storm.templates[TPL[x.code]]));
  }
  const topHazard = () => { const l = info.risk && info.risk.list; return l && l.length ? l.filter((x) => x.level >= 3).find((x) => HAZ[x.code][2].some((t) => cares.includes(t))) || l[0] : null; };
  const guessed = (id) => (info.g = info.g || {})[id];
  const verdict = (ok, text) => `<p class="ans" role="status"><b>${ok ? 'You got it.' : 'Not quite.'}</b> ${text}</p>`;
  const events = () => ((HE.events[cityId()] || []).filter((e) => e[0] >= key(new Date())));
  const evDate = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const clock = (t) => { const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? ' AM' : ' PM'); };
  const evRow = (e) => `<li><a href="${esc(e[6])}" target="_blank" rel="noopener"><b>${evDate(e[0])}</b><span>${esc(e[3])}<small>${esc(e[4])}, ${esc(e[5])}${e[1] ? '<br>' + clock(e[1]) + (e[2] ? ' to ' + clock(e[2]) : '') : ''}</small></span></a></li>`;

  // ---- lists the rotating cards draw from ----
  const HABITS = [['Food scraps go in the trash', 'Freeze scraps for compost day', 'food'], ['Forget the leftovers', 'One leftovers night a week', 'food'], ['A coffee pod or two, daily', 'French press or a refillable pod', 'food'], ['Meat at most meals', 'Plants first, a few days a week', 'food'], ['Shop hungry, without a list', 'Plan a few meals first', 'food'], ['Drive most short trips', 'Walk, bike or take the train', 'health'], ['Idle the engine while waiting', 'Engine off after ten seconds', 'health'], ['Order online on impulse', 'Keep a 48-hour want list', 'home'], ['Replace things that break', 'Try a repair first', 'home'], ['Bottled water at home', 'A filter jug & the tap', 'water'], ['Paper towels', 'A cloth that washes', 'home'], ['Single-use cups & bags', 'Carry a cup & a tote', 'kids']];
  const ACTIONS = [['Skip the car two days a week', 440, 'mostly CO₂ from burned gasoline', 'scaled down from 2.4 tonnes a year for living car-free'], ['Go meat-free two days a week', 180, 'mostly methane from cattle', 'scaled down from 0.8 tonnes a year for a plant-based diet'], ['Skip one transatlantic round trip', 1600, 'mostly CO₂ from jet fuel', '1.6 tonnes for each round trip']];
  const NYC4 = { bins: ['Compost', 'Metal, glass & plastic', 'Paper', 'Trash'], items: [['Banana peel', 0, 'Food scraps feed the soil.'], ['Coffee grounds', 0, 'Worms love caffeine too.'], ['Milk carton', 1, 'Cartons ride with metal, glass & plastic in NYC.'], ['Greasy pizza box', 0, 'Food-soiled paper goes to compost.'], ['Junk mail', 2, 'Clean paper gets its own stream in NYC.'], ['Broken mug', 3, 'Ceramic isn’t glass. Wrap it, trash it.'], ['Soda can', 1, 'Aluminum is endlessly recyclable.'], ['Chip bag', 3, 'Mixed materials. Sadly, trash.'], ['Dirty napkin', 0, 'Soiled paper feeds the pile, not the paper bale.'], ['Cardboard box', 2, 'Flatten it. Space is half the battle.'], ['Glass jar', 1, 'Glass recycles forever.'], ['Apple core', 0, 'The classic.']] };
  const LOCAL = {
    nyc: ['reef', 'One oyster cleans 50 gallons a day', 'Tap the harbor to drop oysters in. An adult oyster can filter up to 50 gallons of water a day, just by eating.', 'New Yorkers are putting a billion of them back in the harbor by 2035. Small bodies, big numbers. That’s us too.', 'https://www.billionoysterproject.org/volunteering', 'Billion Oyster Project'],
    la: ['kelp', 'Give kelp a chance & it races for the light', 'Drag to let it grow. Giant kelp can grow two feet in a day.', 'Divers cleared the urchins that were eating it, & over 80 acres of Santa Monica Bay came back. Clear what’s in the way & life does the rest.', 'https://www.santamonicabay.org/explore/in-the-ocean/kelp-forest-restoration/', 'The Bay Foundation'],
    sf: ['marsh', 'Open the wall & the marsh comes back', 'Drag to let the tide in. South Bay crews have opened over 3,300 acres of old salt ponds to the bay.', 'Nobody plants most of it. The tide brings mud & seeds, the birds return, & the marsh softens storms for everyone behind it.', 'https://abag.ca.gov/news/south-bay-levee-breach-creates-300-acres-wetlands', 'Association of Bay Area Governments'],
  };
  const sortSet = () => (cityId() === 'nyc' ? NYC4 : { bins: packFor(place).bins, items: HE.binItems });

  // ---- the cards ----
  const body = {
    now() {
      const a = info.now;
      if (a === undefined) return wait; if (a === null) return failed('Weather alerts');
      if (!a.length) return `<h3>No weather alerts in ${esc(place.name)}</h3><p>A quiet day is the best day to get ready.</p>${src('https://www.weather.gov', 'National Weather Service, live')}`;
      const x = a[0], f = fam(x.event), t = (x.instruction || x.headline || '').replace(/\s+/g, ' ');
      return `${/flood|surf|wind|storm|heat|fire|rain|coastal/i.test(x.event) ? art.scene(/wind/i.test(x.event) ? 'storm' : f[0]) : ''}<h3>${esc(x.event)}</h3><p><b>${x.ends || x.expires ? 'Until ' + esc(when(x.ends || x.expires)) : ''}</b></p><p>${esc(t.slice(0, 230))}${t.length > 230 ? '…' : ''}</p>${a.length > 1 ? `<p class="note">Also active: ${a.slice(1, 4).map((y) => esc(y.event)).join(', ')}</p>` : ''}${src('https://www.weather.gov', 'National Weather Service, live, for the city center')}`;
    },
    gYear() {
      const h = info.heat; if (h === undefined) return wait; if (h === null) return failed('The temperature record');
      const top = h.data.reduce((m, x) => (x.c > m.c ? x : m)), n = h.data.length, g = guessed('gYear');
      const opts = [top.label, h.data[Math.floor(n * .35)].label, h.data[Math.floor(n * .7)].label].filter((x, i, a) => a.indexOf(x) === i).sort();
      return `<h3>Which year was ${esc(place.name)}’s hottest?</h3>${g ? bars(h.data, [top.label]) + verdict(g === top.label, `${top.label} averaged ${abs(top.c)} across every day & night of the year.`) : `<p>One of these beats every other year on record since ${h.data[0].label}.</p><div class="opts">${opts.map((o) => btn('guess', 'gYear|' + o, o)).join('')}</div>`}${src('', h.src)}`;
    },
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
    heat() {
      const h = info.heat; if (h === undefined) return wait; if (h === null) return failed('The temperature record');
      const d = h.data, n = d.length, i = info.yr == null ? n - 1 : info.yr, b = base();
      return `<h3>How hot has ${esc(place.name)} gotten?</h3><div class="plot">${bars(d, [d[i].label].concat(info.pin != null ? [d[info.pin].label] : []))}</div><input type="range" min="0" max="${n - 1}" value="${i}" data-range="heat" aria-label="Year"><div id="heat-read">${heatRead(i)}</div><p class="note">Each bar is one year’s mean air temperature, day & night. The anomaly is the gap from the ${b.a} to ${b.b} mean.</p>${src('', h.src)}`;
    },
    hazards() {
      const l = hazardList(); if (l === undefined) return wait; if (!l || !l.length) return failed('Hazards');
      const i = Math.min(info.hz || 0, l.length - 1), x = l[i], f = fam(x.h);
      return `${art.scene(f[0])}<div class="tabs" role="group" aria-label="Hazards">${l.map((y, k) => `<button type="button" data-act="hz" data-v="${k}" aria-pressed="${k === i}">${esc(y.h)}</button>`).join('')}</div><p class="note">${esc(x.level)} risk. In the science: ${f[2]}.</p><dl><dt>What’s changing</dt><dd>${esc(x.science)}</dd><dt>What it causes</dt><dd>${esc(x.causes)}</dd>${x.recent ? `<dt>On the record</dt><dd>${esc(x.recent)}</dd>` : ''}</dl>${x.recent ? '<p class="note">Recent events are still being fact-checked.</p>' : ''}`;
    },
    rain() {
      return `<h3>Turn up the heat & watch the sky fill</h3>${canvas('rain', 'A cloud that rains harder as the air warms')}<output class="big" id="v-rain">+7%</output><input type="range" min="0" max="4" step="0.5" value="1" data-range="rain" aria-label="Degrees of warming"><p>For every 1°C (1.8°F) of warming, air can hold about 7% more water vapor. When it rains, that extra water falls too. It’s why the heaviest downpours are getting heavier.</p>${src('https://www.climate.gov/media/16553', 'NOAA Climate.gov')}`;
    },
    rivers() {
      const w = atlasFor(place), k = info.river || 0, R = [['Compost', w[3], w[8]], ['Recycling', w[2], w[6]], ['Landfill', w[4], w[5]]];
      return `<h3>Three rivers run under every street in ${esc(place.name)}</h3><div class="rivers">${R.map((r, i) => `<button type="button" data-act="river" data-v="${i}" aria-pressed="${i === k}" class="r${i}"><svg viewBox="0 0 300 54" preserveAspectRatio="none" aria-hidden="true"><path d="M0 27C40 4 70 50 120 27S200 6 300 27"/><path class="flow" d="M0 27C40 4 70 50 120 27S200 6 300 27"/></svg><span>${r[0]}</span></button>`).join('')}</div><p>${esc(String(R[k][2]).replace(/;/g, '.').replace(/\. ([a-z])/g, (m, c) => '. ' + c.toUpperCase()))}.</p><p class="note">${k === 2 ? 'Kept out of landfill' : R[k][0]}: ${R[k][1]} out of 5. Scored by Sanaya from the city’s collection model & published recovery rates. Directional, not official.</p>${src('', w[7])}`;
    },
    sorter() {
      const s = sortSet(), q = info.q || 0, it = s.items[q], a = info.bin;
      if (!it) return `<p class="big">${info.score || 0} of ${s.items.length}</p><h3>${(info.score || 0) > s.items.length * .75 ? 'You know your bins' : 'Now you know a few more'}</h3>${btn('sortAgain', '', 'Deal a new street')}`;
      return `<h3>Practice before you’re standing at the bins</h3><p class="item">${it[0]}</p><div class="bins n${s.bins.length}">${s.bins.map((b, i) => `<button type="button" data-act="bin" data-v="${i}" class="b${s.bins.length === 4 ? i : [0, 1, 3][i]}${a != null ? (i === it[1] ? ' yes' : i === a ? ' no' : '') : ''}"${a != null ? ' disabled' : ''}><i aria-hidden="true"></i>${b}</button>`).join('')}</div>${a != null ? verdict(a === it[1], (a === it[1] ? '' : 'It goes in ' + s.bins[it[1]].toLowerCase() + '. ') + it[2]) + btn('nextItem', '', 'Next item', 'solid') : '<p>Tap the bin it belongs in.</p>'}<p class="note">${q + 1} of ${s.items.length}, ${esc(packFor(place).short)} rules</p>`;
    },
    impact() {
      const k = info.act || 0, a = ACTIONS[k];
      return `<h3>See what five years adds up to</h3><div class="tabs">${ACTIONS.map((x, i) => `<button type="button" data-act="impact" data-v="${i}" aria-pressed="${i === k}">${x[0]}</button>`).join('')}</div>${canvas('impact', 'A sunflower of dots that grows as more people join in')}<div id="imp-read">${impRead(info.ppl || 0)}</div><input type="range" min="0" max="6" step="0.25" value="${info.ppl || 0}" data-range="impact" aria-label="How many people join in"><p class="note">${a[2]}. Sanaya’s estimate, ${a[3]}.</p>${src('https://iopscience.iop.org/article/10.1088/1748-9326/aa7541', 'Wynes & Nicholas, 2017')}`;
    },
    good() { const w = layer('good'); return `<h3>${esc(w.title)}</h3><p>${esc(w.body)}</p>${src(w.url, w.src)}`; },
    spiral() { return `${canvas('spiral', 'A sunflower spiral growing seed by seed', 1)}<h3>Growth moves in spirals</h3><input type="range" min="1" max="100" value="60" data-range="spiral" aria-label="Seeds"><p>Drag to grow it. A sunflower turns a little for each new seed & uses the space that’s left. Volunteers counted the spirals on 657 sunflowers, & about three in four counts landed on a Fibonacci number.</p><p class="hope">You don’t need the whole pattern. Just the next seed.</p>${src('https://pmc.ncbi.nlm.nih.gov/articles/PMC4892450/', 'Royal Society Open Science, 2016')}`; },
    flock() { return `${canvas('flock', 'A flock of starlings turning together', 1)}<h3>No starling leads the flock</h3><p>Tap the sky to startle them. Each bird keeps track of only its six or seven nearest neighbors, & thousands still turn as one.</p><p class="hope">You don’t have to move everyone. Start with the seven people closest to you.</p>${src('https://pmc.ncbi.nlm.nih.gov/articles/PMC2234121/', 'PNAS, 2008')}`; },
    pond() { return `${canvas('pond', 'A pond with ripples spreading', 1)}<h3>Our actions have ripple effects</h3><p>Tap to skip a stone. The water itself hardly travels. It passes the energy along, & the ring keeps widening.</p><p class="hope">Tell one person what you learned today. That’s the stone.</p>`; },
    local() { const l = LOCAL[cityId()]; return `${canvas(l[0], l[1], 1)}<h3>${l[1]}</h3>${l[0] === 'reef' ? '<p class="note" id="reef-read">0 gallons a day</p>' : `<input type="range" min="0" max="100" value="15" data-range="${l[0]}" aria-label="Grow">`}<p>${l[2]}</p><p class="hope">${l[3]}</p>${src(l[4], l[5])}`; },
    waste() { const w = layer('waste'); return `<h3>${esc(w.title)}</h3><p>${esc(w.body)}</p>${src(w.url, w.src)}`; },
    alerts() { const w = layer('alerts'); return `<h3>${esc(w.title)}</h3><p>${esc(w.body)}</p>${src(w.url, w.src)}`; },
    habits() { const h = habitSet(); return `<h3>Tap a habit to swap it</h3><div class="habits">${h.map((x) => { const on = !!mine.swaps[x[0]]; return `<button type="button" data-act="habit" data-v="${esc(x[0])}" aria-pressed="${on}"><s>${esc(x[0])}</s>${on ? `<b>${esc(x[1])}</b>` : ''}</button>`; }).join('')}</div><p class="note">Tap again to swap back. Growth is not linear.</p>`; },
    ready() {
      if (info.risk === undefined) return wait; const x = topHazard(); if (!x) return failed('Your main risk');
      const h = HAZ[x.code]; return `<p class="note">${h[0]}: ${WORD[x.level].toLowerCase()} risk here</p><h3>${h[3]}</h3><p>${h[4]}</p>${src(h[5], 'Ready.gov')}`;
    },
    speak() { if (info.risk === undefined) return wait; const w = layer('influence'); return `<h3>Ask your city one good question</h3><blockquote>${esc(message())}</blockquote><div class="row">${btn('copyMsg', '', 'Copy it', 'solid')}<a class="btn" href="${w.url}" target="_blank" rel="noopener">Find who to send it to</a></div>`; },
    join() { const e = events(); return `<h3>Show up near you</h3><ul class="ev">${e.slice(0, 3).map(evRow).join('')}</ul>${btn('view', 'join', 'See all events & groups', 'solid')}`; },
  };
  const message = () => { const x = topHazard(); return `Hello, I live in ${place.name}. What is the city doing this year to protect my neighborhood from ${x ? HAZ[x.code][1] : 'extreme weather'}, and how can residents help?`; };
  const habitSet = () => { const s = HABITS.slice().sort((a, b) => cares.includes(b[2]) - cares.includes(a[2])), k = dayNo() % 3; return [0, 1, 2, 3].map((i) => s[(k * 4 + i) % s.length]); };
  const people = (v) => Math.round(Math.pow(10, v));
  function impRead(v) { const n = people(v), t = n * ACTIONS[info.act || 0][1] * 5 / 1000; return `<p class="big">${t < 10 ? t.toFixed(1) : Math.round(t).toLocaleString('en-US')}</p><p>tonnes of CO₂-equivalent avoided if <b>${n.toLocaleString('en-US')}</b> ${n === 1 ? 'person does' : 'people do'} it for five years.</p>`; }
  function heatRead(i) {
    const d = info.heat.data, b = base(), x = d[i], p = info.pin != null ? d[info.pin] : null;
    return `<p class="yr"><b>${x.label}</b><b>${abs(x.c)}</b><span>${deg(x.c - b.c, 1)} anomaly</span></p>${p ? `<p>${x.label} was <b>${deg(Math.abs(x.c - p.c))} ${x.c >= p.c ? 'warmer' : 'cooler'}</b> than ${p.label}. ${btn('pin', '', 'Clear', 'tiny')}</p>` : btn('pin', i, 'Compare with another year', 'tiny')}`;
  }

  // ---- the last word: every card ends on one, and each day has its own ----
  const LAST = { now: 'Check the sky, then check on a neighbor.', gYear: 'The numbers are warm. So are we.', gRisk: 'Know it, then get ready for it.', gPast: 'Every one of these had helpers.', gMethane: 'Food is not trash.', heat: 'Hot takes welcome. Hot years, less so.', hazards: 'Weather happens. Being ready is a choice.', rain: 'Clouds have baggage too.', rivers: 'There is no “away” in throw away.', sorter: 'Sort it like you mean it.', impact: 'Small is only small when you’re alone.', good: 'See? It works.', waste: 'Food is not trash. It’s future dirt.', habits: 'Swap one. That’s plenty for today.', ready: 'Future you says thank you.', alerts: 'Two minutes now, one less scramble later.', speak: 'Your city works for you. Say hi.', join: 'Bring gloves & a friend.' };
  const DAYLINES = ['Food is not trash.', 'Be the banana peel you wish to see.', 'Growth is not linear. Neither is a carrot.', 'Compost happens. So can we.', 'Plant now, brag later.', 'Rot is just a comeback story.', 'You’re kind of a big dill.', 'Reduce, reuse, repeat tomorrow.', 'Good things take thyme.', 'Lettuce do this again tomorrow.', 'Small seed, big plans.', 'The tote bag believes in you.', 'Worms are rooting for you.', 'Leaf it better than you found it.'];
  const answered = (id) => CARDS[id][0] !== 'guess' || (info.g && info.g[id] != null);

  // ---- building the day ----
  const has = (id) => {
    const p = !!packFor(place);
    if (id === 'now' || id === 'ready') return us();
    if (id === 'gRisk' || id === 'gPast') return us();
    if (id === 'hazards') return us() || !!stormFor(place);
    if (id === 'rivers') return !!atlasFor(place);
    if (id === 'sorter') return p && !!packFor(place).bins; if (id === 'local') return !!LOCAL[cityId()]; if (id === 'join') return events().length > 0;
    if (id === 'speak') return !!layer('influence');
    if (['waste', 'alerts', 'good'].includes(id)) return !!layer(id);
    return true;
  };
  function build() {
    stopArt();
    const n = dayNo();
    today = DAILY.map((pool) => { const p = pool.filter(has); return p.length ? p[n % p.length] : null; }).filter(Boolean);
    const rank = (id) => CARDS[id][2].filter((t) => cares.includes(t)).length;
    rest = Object.keys(CARDS).filter((id) => has(id) && !today.includes(id)).sort((a, b) => rank(b) - rank(a));
    const card = (id, lab) => `<article class="hc ${CARDS[id][0]}" id="hc-${id}" data-id="${id}" aria-label="${CARDS[id][1]}"><header><span>${CARDS[id][1]}</span><span>${lab}</span></header><div class="hb"></div><footer></footer></article>`;
    $('deck').innerHTML = today.map((id, i) => card(id, (i + 1) + ' of ' + today.length)).join('')
      + `<article class="hc finish" data-id="finish" aria-label="Today is done"><header><span>That’s today</span></header><div class="hb" id="finish"></div></article>`
      + `<article class="hc sign" data-id="sign" aria-label="Sign up"><header><span>Join</span></header><div class="hb" id="sign"></div></article>`
      + rest.map((id) => card(id, 'More')).join('')
      + `<article class="hc plus" data-id="plus" aria-label="Hour Eleven Plus"><header><span>Coming soon</span></header><div class="hb"><h3>Hour Eleven Plus</h3><p>Your daily five stay free. Plus adds:</p><ul class="log"><li>A weekly brief on your city</li><li>Alerts for every city you care about</li><li>Your year of actions, added up</li><li>Every past day to play again</li></ul><p>Pay what feels fair, once a year. Every price gets the same features.</p><div class="opts">${[15, 20, 25].map((x) => btn('plus', x, '$' + x)).join('')}</div><p id="plus-say" role="status"></p></div></article>`;
    today.concat(rest).forEach(paint); finish(); sign();
    $('deck').scrollLeft = 0; onCard();
  }
  function paint(id) {
    const el = $('hc-' + id); if (!el) return;
    const f = document.activeElement, inside = el.contains(f), act = inside && f.dataset.act, v = inside && f.dataset.v;
    el.querySelector('.hb').innerHTML = body[id]() + (LAST[id] && answered(id) ? `<p class="hope last">${LAST[id]}</p>` : '');
    const on = !!mine.keep[pin(id)];
    el.querySelector('footer').innerHTML = CARDS[id][0] === 'do' && !['habits', 'join'].includes(id) ? `<button type="button" class="keep" data-act="keep" data-v="${id}" aria-pressed="${on}">${on ? '✓ I’m doing this' : 'I’ll do this'}</button>` : '';
    if (act) { const b = [...el.querySelectorAll(`[data-act="${act}"]`)].find((x) => x.dataset.v === v && !x.disabled) || el.querySelector('.hb button:not(:disabled), .hb a'); if (b) b.focus({ preventScroll: true }); }
    draw(id);
  }
  const pin = (id) => place.name + '|' + place.admin + '|' + id;
  const arts = {};
  function stopArt() { Object.keys(arts).forEach((k) => { arts[k].stop(); delete arts[k]; }); }
  function draw(id) {
    const cv = $('hc-' + id).querySelector('canvas'); if (!cv) return;
    const k = cv.id.slice(3); if (arts[k]) arts[k].stop();
    if (k === 'spiral') { arts[k] = art.spiral(cv, Array.from({ length: 420 }, (_, i) => ({ c: i })), { manual: 1 }); arts[k].set(250); }
    if (k === 'flock') arts[k] = art.flock(cv);
    if (k === 'pond') arts[k] = art.pond(cv);
    if (k === 'rain') { arts[k] = art.rain(cv); arts[k].set(1); }
    if (k === 'impact') { arts[k] = art.crowd(cv); arts[k].set(people(info.ppl || 0)); }
    if (k === 'kelp' || k === 'marsh') { arts[k] = art[k](cv); arts[k].set(.15); }
    if (k === 'reef') arts[k] = art.reef(cv, (n) => { $('reef-read').textContent = n + (n === 1 ? ' oyster, up to ' : ' oysters, up to ') + (n * 50).toLocaleString('en-US') + ' gallons a day'; });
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
    $('finish').innerHTML = `${sprout(n)}<h3>${done ? (s > 1 ? s + ' days in a row' : 'Your seed is planted') : 'Swipe today’s five to grow your sprout'}</h3>${done ? `<p class="hope">${DAYLINES[dayNo() % DAYLINES.length]}</p>` : ''}<p>${done ? 'Come back tomorrow & your sprout grows a little more.' : 'Everyone in ' + esc(me) + ' gets the same five & the same alerts today.'}</p><ul class="race">${race.map((c, k) => `<li class="${k ? '' : 'me'}"><span>${esc(c)}</span><small>${k ? 'waiting' : n + (n === 1 ? ' seed from you' : ' seeds from you')}</small></li>`).join('')}</ul><p class="note">City against city starts when sign-ups open. Every finished five will plant a seed for your city.</p><div class="row">${btn('shareDay', '', 'Share today', 'solid')}${btn('more', '', 'Keep exploring')}</div>`;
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

  function step(s) { ['ask', 'fact', 'page', 'join'].forEach((id) => { $(id).hidden = id !== s; }); document.body.dataset.step = s; $('tabs').hidden = s !== 'page' && s !== 'join'; [...$('tabs').children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === s))); $('city').hidden = s === 'ask'; if (place) $('city').textContent = place.name; }
  function fact() {
    const h = info.heat, el = $('fact-body');
    if (h === undefined) { el.innerHTML = wait; return; }
    if (h === null) { el.innerHTML = `<h2>${esc(place.name)}</h2><p>The temperature record isn’t answering right now, but the rest of your page is ready.</p>`; return; }
    const w = warming(h.data);
    el.innerHTML = `<div><h2>${esc(place.name)}</h2>${w.by > .1 ? `<p class="huge">${deg(w.by, 1)}</p><p>warmer on average in ${w.c} to ${w.d} than in ${w.a} to ${w.b}.</p>` : `<p>Average temperatures in ${w.c} to ${w.d} were about the same as in ${w.a} to ${w.b}.</p>`}<p class="note">Every seed is one year, from ${h.data[0].label} at the center to ${h.data[h.data.length - 1].label} at the edge. Red ran hotter.</p>${src('', h.src)}</div><canvas class="art" id="cv-fact" role="img" aria-label="A spiral of yearly temperatures, turning redder toward the edge"></canvas>`;
    if (arts.fact) arts.fact.stop(); arts.fact = art.spiral($('cv-fact'), h.data);
  }
  function drawCares() { $('cares').innerHTML = Object.keys(CARES).map((c) => `<button type="button" class="btn" data-act="care" data-v="${c}" aria-pressed="${cares.includes(c)}">${CARES[c]}</button>`).join(''); }
  function open(p, skip) {
    const t = ++token; stopArt(); place = p; info = {}; $('hits').hidden = true; $('q').value = '';
    history.replaceState(null, '', location.search + link(p));
    const set = (k, v, ids) => { if (t !== token) return; info[k] = v; if (!$('page').hidden) ids.forEach(paint); };
    getHeat(p).catch(() => null).then((h) => { set('heat', h, ['gYear', 'heat']); if (t === token && !$('fact').hidden) fact(); });
    if (p.iso === 'US') {
      getNow(p).catch(() => null).then((a) => set('now', a, ['now']));
      getRisk(p).catch(() => null).then((r) => { set('risk', r, ['gRisk', 'ready', 'speak', 'hazards']); return r ? getPast(r).catch(() => null) : null; }).then((d) => set('past', d, ['gPast']));
    } else info.risk = null;
    drawCares();
    if (skip) page(); else { step('fact'); fact(); scrollTo(0, 0); $('fact').focus({ preventScroll: true }); }
  }
  function page() { step('page'); build(); scrollTo(0, 0); save(); }
  function involved() {
    const id = cityId(), e = events(), o = HE.orgs[id];
    $('join').innerHTML = `<h1>Get involved in ${esc(place.name)}</h1>${o ? `<div class="two"><section><h2>What’s on</h2>${e.length ? `<ul class="ev">${e.map(evRow).join('')}</ul>` : '<p>Nothing listed right now. Try the groups here, they post new dates often.</p>'}<p class="note">Check with the host before you go. Checked December 31, 2026.</p></section><section><h2>Who to join</h2><ul class="orgs">${o.map((x) => `<li><a href="${esc(x[2])}" target="_blank" rel="noopener"><b>${esc(x[0])}</b><span>${esc(x[1])}</span></a></li>`).join('')}</ul></section></div>` : `<p>We haven’t gathered groups & events for ${esc(place.name)} yet. New York, Los Angeles & San Francisco are first.</p>`}<p class="fema">This product uses the Federal Emergency Management Agency’s OpenFEMA API, but is not endorsed by FEMA. In an emergency, follow your local officials.</p>`;
  }
  function say(t) { $('say').textContent = t; clearTimeout(say.t); say.t = setTimeout(() => { $('say').textContent = ''; }, 3000); }
  const copy = (text, ok) => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => say(ok)).catch(() => say('Copying is blocked here. Select the text instead.'));

  let hits = [];
  const acts = {
    pack: (v) => open(fromPack(HE.packs.city.find((c) => c.id === v))), hit: (v) => open(hits[+v]),
    care: (v) => { cares = cares.includes(v) ? cares.filter((c) => c !== v) : cares.concat(v); drawCares(); $('cares').querySelector(`[data-v="${v}"]`).focus(); },
    go: page, change: () => { step('ask'); hero(); history.replaceState(null, '', location.pathname + location.search); $('q').focus(); },
    view: (v) => { if (v === 'join') involved(); step(v); scrollTo(0, 0); if (v === 'page') onCard(); },
    prev: () => go(at() - 1), next: () => go(at() + 1), more: () => go(today.length + 2), retry: () => open(place, true),
    keep: (v) => { const k = pin(v); if (mine.keep[k]) delete mine.keep[k]; else mine.keep[k] = Date.now(); save(); paint(v); },
    guess: (v) => { const [id, g] = v.split('|'); guessed(id); info.g[id] = g; paint(id); },
    slideGuess: (id) => { guessed(id); info.g[id] = +$('hc-' + id).querySelector('input').value; paint(id); },
    pin: (v) => { info.pin = v === '' ? null : +v; info.yr = +$('hc-heat').querySelector('input').value; paint('heat'); },
    hz: (v) => { info.hz = +v; paint('hazards'); }, river: (v) => { info.river = +v; paint('rivers'); }, impact: (v) => { info.act = +v; paint('impact'); },
    bin: (v) => { info.bin = +v; if (+v === sortSet().items[info.q || 0][1]) info.score = (info.score || 0) + 1; paint('sorter'); },
    nextItem: () => { info.q = (info.q || 0) + 1; info.bin = null; paint('sorter'); }, sortAgain: () => { info.q = 0; info.score = 0; info.bin = null; paint('sorter'); },
    habit: (v) => { if (mine.swaps[v]) delete mine.swaps[v]; else mine.swaps[v] = Date.now(); save(); paint('habits'); },
    copyMsg: () => copy(message(), 'Copied'),
    shareDay: () => { const s = streak(); copy(`Hour Eleven, ${place.name}: ${today.filter((x) => doneToday().seen[x]).length} of ${today.length} today${s > 1 ? ', ' + s + ' days in a row' : ''}. What’s happening in yours? ${location.origin}${location.pathname}${link(place)}`, 'Copied. Send it to someone.'); },
    plus: (v) => { $('plus-say').textContent = 'This is a preview, so nothing was charged. It would be $' + v + ' a year.'; },
  };
  const ranges = {
    heat: (v, el) => { info.yr = v; $('heat-read').innerHTML = heatRead(v); el.closest('.hb').querySelectorAll('.yrs i').forEach((b, i) => b.classList.toggle('on', i === v || i === info.pin)); },
    rain: (v) => { arts.rain.set(v); $('v-rain').textContent = '+' + Math.round((Math.pow(1.07, v) - 1) * 100) + '%'; },
    impact: (v) => { info.ppl = v; arts.impact.set(people(v)); $('imp-read').innerHTML = impRead(v); },
    spiral: (v) => arts.spiral.set(v * 4.2), kelp: (v) => arts.kelp.set(v / 100), marsh: (v) => arts.marsh.set(v / 100),
  };
  let heroArt;
  function hero() { if (heroArt) heroArt.stop(); heroArt = art.spiral($('cv-hero'), app.heatStored({ name: 'New York City' }).city[6].filter((x) => x != null).map((x) => ({ c: x / 100 }))); }

  function start() {
    const s = load(); cares = Array.isArray(s.cares) ? s.cares.filter((c) => CARES[c]) : []; if (s.mine) mine = Object.assign(mine, s.mine);
    $('packs').innerHTML = HE.packs.city.map((c) => btn('pack', c.id, esc(c.short))).join('');
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && acts[b.dataset.act]) acts[b.dataset.act](b.dataset.v); });
    document.addEventListener('input', (e) => { const r = e.target.dataset && e.target.dataset.range; if (!r) return; const v = +e.target.value; if (ranges[r]) ranges[r](v, e.target); else $('v-' + r).textContent = v + (e.target.dataset.unit || ''); });
    document.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.id !== 'sign-form') return; const n = $('su-name').value.trim(), m = $('su-mail').value.trim(); if (!n || !/^\S+@\S+\.\S+$/.test(m)) { $('su-err').textContent = !n ? 'Add your name.' : 'Check your email address.'; $(n ? 'su-mail' : 'su-name').focus(); return; } sign(n); });
    let timer, n = 0;
    const run = async () => { const q = $('q').value.trim(), m = ++n; if (q.length < 2) { $('hits').hidden = true; return; } const r = await search(q); if (m !== n) return; hits = r; $('hits').hidden = false; $('hits').innerHTML = r.length ? r.map((p, i) => `<button type="button" data-act="hit" data-v="${i}">${esc(p.name)}<small>${esc([p.admin, app.countryName(p.iso)].filter((x) => x && x !== p.name).join(', '))}</small></button>`).join('') : '<p>No city by that name. Try another spelling.</p>'; };
    $('q').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 250); });
    $('find').addEventListener('submit', async () => { clearTimeout(timer); await run(); if (hits.length && !$('hits').hidden && (hits.length === 1 || app.heatNorm(hits[0].name) === app.heatNorm($('q').value))) open(hits[0]); });
    $('deck').addEventListener('scroll', () => requestAnimationFrame(onCard), { passive: true });
    $('deck').addEventListener('keydown', (e) => { if (e.target.matches('input')) return; if (e.key === 'ArrowRight') { e.preventDefault(); go(at() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(at() - 1); } });
    // "we can ___": the first words stay put, only the ending changes
    const W = ['change', 'learn', 'evolve', 'take agency', 'be part of the solution']; let w = 0;
    if (!art.still) setInterval(() => { w = (w + 1) % W.length; $('can').textContent = W[w]; }, 2200); else $('can').textContent = 'take agency';
    const p = fromHash() || (s.place && s.place.name && isFinite(s.place.lat) && isFinite(s.place.lon) ? s.place : null);
    if (p) open(p, true); else { step('ask'); hero(); }
    window.addEventListener('hashchange', () => { const x = fromHash(); if (x && (!place || x.name !== place.name)) open(x, true); });
  }
  return { start };
})();
// ?colors=a, b, c or d switches the palette while we choose
document.documentElement.dataset.colors = (/[?&]colors=([abcd])/.exec(location.search) || [0, 'a'])[1];
HE.home.start();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
