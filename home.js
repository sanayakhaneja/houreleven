// Our Home: pick a city, get a fact, say what you care about, then swipe through a deck built for that city.
// National feeds work for any US city (weather.gov alerts, FEMA risk ratings and disaster record); city-packs.js adds local detail.
window.HE = window.HE || {};
HE.home = (() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CARES = { home: 'My home', health: 'My health', food: 'Food and waste', water: 'Water', kids: 'My kids' };
  // card id → [kind, what it matters to]
  const CARDS = {
    now: ['live', []], guess: ['learn', ['health', 'kids']], risks: ['learn', ['home', 'water']], ready: ['do', ['home', 'health', 'water', 'kids']],
    waste: ['do', ['food']], bins: ['learn', ['food', 'kids']], alerts: ['do', ['home', 'health', 'kids']], past: ['learn', ['home']],
    trash: ['learn', ['food', 'water']], growing: ['learn', ['home', 'health', 'water']], good: ['learn', ['food', 'kids', 'health']], speak: ['do', ['home', 'water']], swap: ['do', ['food', 'home']],
  };
  const PLUS = ['A weekly brief for your city', 'Alerts for every city you care about', 'Your actions, tracked over the year', 'Your whole page offline'];
  const KIND = { live: 'Right now', learn: 'Learn', do: 'Do' };
  // FEMA National Risk Index codes for weather and climate hazards (earthquakes and the like are left out)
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

  let app, place = null, cares = [], token = 0, info = {}, order = [], grid = false, quiz = 0, score = 0;
  let mine = { keep: {}, seen: [] };
  const load = () => { try { return JSON.parse(localStorage.getItem('he_home') || '{}'); } catch (e) { return {}; } };
  const save = () => { try { localStorage.setItem('he_home', JSON.stringify({ place, cares, mine })); } catch (e) {} };
  const getJson = (url) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), 12000); return fetch(url, { signal: c.signal }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).finally(() => clearTimeout(t)); };

  // ---- places ----
  const packFor = (p) => HE.packs.city.find((c) => p && p.iso === c.iso && c.also.includes(app.heatNorm(p.name)) && app.heatKm(p.lat, p.lon, c.lat, c.lon) < 45) || null;
  const fromPack = (c) => ({ name: c.name, admin: c.admin, iso: c.iso, lat: c.lat, lon: c.lon });
  const atlasFor = (p) => { const names = (packFor(p) || { also: [app.heatNorm(p.name)] }).also; return HE.wasteAtlas.find((w) => w[1] === p.iso && names.includes(app.heatNorm(w[0]))) || null; };
  const stormFor = (p) => { const x = app.rkProfileFor(p.name); return x && x.hazards && x.hazards.length ? x : null; };
  const layer = (key) => { const c = packFor(place), s = HE.packs.state[place.iso + '|' + place.admin], n = HE.packs.country[place.iso]; return (c && c[key]) || (s && s[key]) || (n && n[key]) || null; };
  const link = (p) => '#our-home/' + [p.name, p.admin || '', p.iso || '', p.lat, p.lon].map(encodeURIComponent).join('/');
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

  // ---- drawing ----
  const deg = (c) => (place.iso === 'US' ? (c * 1.8).toFixed(1) + '°F' : c.toFixed(1) + '°C');
  const abs = (c) => (place.iso === 'US' ? (c * 1.8 + 32).toFixed(1) + '°F' : c.toFixed(1) + '°C');
  const when = (iso) => { const m = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(iso || ''); if (!m) return ''; const h = +m[4]; return new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) + ' ' + (h % 12 || 12) + (m[5] === '00' ? '' : ':' + m[5]) + (h < 12 ? ' AM' : ' PM'); };
  const source = (url, text) => `<p class="src">Source: ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text)}</p>`;
  function bars(d, mark) {
    const v = d.map((x) => x.c), lo = Math.min(...v), hi = Math.max(...v);
    return `<div class="yrs" aria-hidden="true">${d.map((x) => `<i style="height:${(18 + 82 * (x.c - lo) / (hi - lo || 1)).toFixed(0)}%"${x.label === mark ? ' class="on"' : ''}></i>`).join('')}</div><div class="ends"><span>${d[0].label}</span><span>${d[d.length - 1].label}</span></div>`;
  }
  const wait = '<div class="sk ln"></div><div class="sk ln s"></div><div class="sk box"></div>';
  const failed = (what) => `<h3>${what} did not load</h3><p>The public feed is not answering. Try again in a minute.</p><button type="button" class="chip" data-act="hmRetry">Try again</button>`;
  function topHazard() {
    const l = info.risk && info.risk.list;
    if (!l || !l.length) return null;
    return l.filter((x) => x.level >= 3).find((x) => HAZ[x.code][2].some((t) => cares.includes(t))) || l[0];
  }
  const body = {
    now() {
      const a = info.now;
      if (a === undefined) return wait;
      if (a === null) return failed('Weather alerts');
      if (!a.length) return `<h3>No weather alerts in ${esc(place.name)}</h3><p>A quiet day is the best time to prepare. Your next cards show what to prepare for.</p>${source('https://www.weather.gov', 'National Weather Service, live')}`;
      const x = a[0], fresh = !mine.seen.includes(x.id);
      return `${fresh ? '<b class="new">New</b>' : ''}<h3>${esc(x.event)}</h3><p class="until">${x.ends || x.expires ? 'Until ' + esc(when(x.ends || x.expires)) : ''}</p><p>${esc((x.instruction || x.headline || '').replace(/\s+/g, ' ').slice(0, 260))}${(x.instruction || '').length > 260 ? '…' : ''}</p>${a.length > 1 ? `<p class="also">Also active: ${a.slice(1, 4).map((y) => esc(y.event)).join(', ')}</p>` : ''}${source('https://www.weather.gov', 'National Weather Service, live, for the city center')}`;
    },
    guess() {
      const h = info.heat;
      if (h === undefined) return wait;
      if (h === null) return failed('The temperature record');
      const top = h.data.reduce((m, x) => (x.c > m.c ? x : m)), n = h.data.length;
      if (!info.opts) info.opts = [top.label, h.data[Math.floor(n * .35)].label, h.data[Math.floor(n * .7)].label].filter((x, i, a) => a.indexOf(x) === i).sort();
      const g = info.pick;
      return `<h3>Which year was ${esc(place.name)}’s hottest?</h3>${bars(h.data, g ? top.label : '')}
        ${g ? `<p><b>${g === top.label ? 'Yes, ' : 'It was '}${top.label}.</b> The average for the whole year, day and night, was ${abs(top.c)}.</p><a class="chip" href="#heat-meter" data-act="hmHeat">Open the Heat Meter</a>` : `<div class="opts">${info.opts.map((o) => `<button type="button" class="chip" data-act="hmGuess" data-v="${o}">${o}</button>`).join('')}</div>`}${source('', h.src)}`;
    },
    risks() {
      const r = info.risk;
      if (r === undefined) return wait;
      if (r === null) return failed('Risk ratings');
      return `<h3>The biggest risks in ${esc(r.area)}</h3><ul class="lv">${r.list.slice(0, 5).map((x) => `<li><span>${HAZ[x.code][0]}</span><i data-l="${x.level}" aria-hidden="true">${'<b></b>'.repeat(5)}</i><small>${WORD[x.level]}</small></li>`).join('')}</ul><p class="fine">Risk today compared with other US counties, from likely damage and who lives there. It is not a forecast of the future.</p>${packFor(place) ? '<a class="chip" href="#extreme-weather" data-act="hmWeather">See recent events and the science</a>' : ''}${source('https://hazards.fema.gov/nri/', 'FEMA National Risk Index')}`;
    },
    ready() {
      if (info.risk === undefined) return wait;
      const x = topHazard();
      if (!x) return failed('Your main risk');
      const h = HAZ[x.code];
      return `<p class="why">Because ${h[1]} ${/s$/.test(h[1]) ? 'are' : 'is'} rated ${WORD[x.level].toLowerCase()} here</p><h3>${h[3]}</h3><p>${h[4]}</p>${source(h[5], 'Ready.gov')}`;
    },
    past() {
      const d = info.past;
      if (d === undefined) return wait;
      if (d === null) return failed('The disaster record');
      if (!d.length) return `<h3>No federal weather disasters since 2000</h3><p>Smaller events may not appear in this record.</p>${source('https://www.fema.gov/disaster/declarations', 'OpenFEMA')}`;
      const nice = (s) => s.toLowerCase().replace(/(^|[\s(-])[a-z]/g, (m) => m.toUpperCase()).replace(/\b(And|Of|The|From)\b/g, (m) => m.toLowerCase());
      return `<p class="big">${d.length}</p><h3>federal weather and fire disaster declarations since 2000</h3><ul class="log">${d.filter((x, i) => d.findIndex((y) => y.declarationTitle === x.declarationTitle && y.declarationDate.slice(0, 4) === x.declarationDate.slice(0, 4)) === i).slice(0, 4).map((x) => `<li><b>${x.declarationDate.slice(0, 4)}</b>${esc(nice(x.declarationTitle))}</li>`).join('')}</ul>${source('https://www.fema.gov/disaster/declarations', 'OpenFEMA, for ' + info.risk.area)}`;
    },
    bins() {
      const p = packFor(place), it = HE.binItems[quiz];
      if (!it) return `<p class="big">${score} of ${HE.binItems.length}</p><h3>${score > 6 ? 'You know your bins' : 'Now you know a few more'}</h3><p>Send this page to someone at home and see how they do.</p><button type="button" class="chip" data-act="hmQuizAgain">Play again</button>`;
      const a = info.bin;
      return `<h3>Which bin in ${esc(p.short)}?</h3><p class="item">${it[0]}</p><div class="opts three">${p.bins.map((b, i) => `<button type="button" class="chip${a != null ? (i === it[1] ? ' yes' : i === a ? ' no' : '') : ''}" data-act="hmBin" data-v="${i}"${a != null ? ' disabled' : ''}>${b}</button>`).join('')}</div><p role="status">${a != null ? `<b>${a === it[1] ? 'Right.' : 'It goes in ' + (/bin/.test(p.bins[it[1]]) ? 'the ' : '') + p.bins[it[1]].toLowerCase() + '.'}</b> ${it[2]}` : ''}</p>${a != null ? '<button type="button" class="chip" data-act="hmBinNext">Next item</button>' : ''}<p class="fine">${quiz + 1} of ${HE.binItems.length}</p>`;
    },
    trash() {
      const w = atlasFor(place), row = (n, v) => { const l = Math.max(0, Math.min(5, Math.round(v))); return `<li><span>${n}</span><i data-l="${l}" aria-hidden="true">${'<b></b>'.repeat(5)}</i><small>${v} of 5</small></li>`; };
      return `<h3>Where ${esc(place.name)}’s trash goes</h3><ul class="lv">${row('Recycling', w[2])}${row('Composting', w[3])}${row('Kept out of landfill', w[4])}</ul><p>${esc(w[5])}.</p><p class="fine">From your Waste Atlas. Scores are estimates and still need checking.</p>${source('', w[7])}`.replace('your Waste Atlas', 'the Hour Eleven Waste Atlas');
    },
    growing() {
      const x = stormFor(place), h = x.hazards.slice(0, 4);
      return `<h3>What is growing in ${esc(place.name)}</h3><ul class="log">${h.map((y) => `<li><b>${esc(y.level)}</b>${esc(y.h)}</li>`).join('')}</ul><a class="chip" href="#extreme-weather" data-act="hmWeather">See why, and recent events</a>${source('', 'Hour Eleven’s Extreme Weather page')}`;
    },
    waste() { const w = layer('waste'); return `<h3>${esc(w.title)}</h3><p>${esc(w.body)}</p>${source(w.url, w.src + ', checked ' + w.checked)}`; },
    alerts() { const w = layer('alerts'); return `<h3>${esc(w.title)}</h3><p>${esc(w.body)}</p>${source(w.url, w.src + ', checked ' + w.checked)}`; },
    good() { const w = layer('good'); return `<p class="why">What is working</p><h3>${esc(w.title)}</h3><p>${esc(w.body)}</p>${source(w.url, w.src)}`; },
    speak() {
      if (info.risk === undefined) return wait;
      const w = layer('influence');
      return `<h3>Ask your city one good question</h3><blockquote id="hm-msg">${esc(message())}</blockquote><button type="button" class="chip" data-act="hmCopy">Copy the message</button> <a class="chip" href="${w.url}" target="_blank" rel="noopener">Find who to send it to</a>${source(w.url, w.src)}`;
    },
    swap() { const d = new Date(), s = HE.swaps[Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5) % HE.swaps.length]; return `<p class="why">Today’s swap</p><h3>${s[0]} → ${s[1]}</h3><p>${s[2]}</p><p class="fine">A new one every day.</p>`; },
  };
  const message = () => { const x = topHazard(); return `Hello, I live in ${place.name}. What is the city doing this year to protect my neighborhood from ${x ? HAZ[x.code][1] : 'extreme weather'}, and how can residents help?`; };

  function build() {
    const us = place.iso === 'US';
    order = Object.keys(CARDS).filter((id) => {
      if (id === 'bins') return !!packFor(place);
      if (id === 'trash') return !!atlasFor(place);
      if (id === 'growing') return !us && !!stormFor(place);
      if (['waste', 'good', 'alerts', 'speak'].includes(id)) return !!layer(id === 'speak' ? 'influence' : id);
      return us || id === 'guess' || id === 'swap';
    });
    const base = order.slice(), rank = (id) => (id === 'now' ? -99 : base.indexOf(id) - 6 * CARDS[id][1].filter((t) => cares.includes(t)).length);
    order.sort((a, b) => rank(a) - rank(b));
    $('hm-deck').innerHTML = order.map((id, i) => { const [k] = CARDS[id]; return `<article class="hc ${k}" id="hc-${id}" aria-label="Card ${i + 1} of ${order.length}"><header><span>${KIND[k]}</span></header><div class="hb"></div><footer></footer></article>`; }).join('')
      + `<article class="hc plus" aria-label="Hour Eleven Plus"><header><span>Coming soon</span></header><div class="hb"><h3>Hour Eleven Plus</h3><p>Everything you just swiped stays free. Plus adds:</p><ul class="log">${PLUS.map((x) => `<li>${x}</li>`).join('')}</ul><p><b>Pay what feels fair, once a year.</b> Every price gets the same features.</p><div class="opts">${[15, 20, 25].map((n) => `<button type="button" class="chip" data-act="hmPlus" data-v="${n}">$${n}</button>`).join('')}</div><p id="hm-plus" role="status"></p></div></article>`
      + `<article class="hc end"><header><span>That is everything for today</span></header><div class="hb"><h3>${us ? 'Alerts update live. Your swap changes tomorrow.' : 'More is coming for ' + esc(place.name)}</h3><p>${us ? 'This page opens straight to ' + esc(place.name) + ' next time.' : 'Alerts, risk ratings and disaster records only cover the US so far.'}</p><button type="button" class="chip" data-act="hmShare">Copy a link to this page</button></div></article>`;
    order.forEach(paint);
    $('hm-deck').scrollLeft = 0;
    count();
  }
  function paint(id) {
    const el = $('hc-' + id);
    if (!el) return;
    const f = document.activeElement, act = el.contains(f) && f.dataset.act;
    el.querySelector('.hb').innerHTML = body[id]();
    const k = CARDS[id][0], on = !!mine.keep[key(id)];
    el.classList.toggle('kept', on);
    el.querySelector('footer').innerHTML = k === 'live' ? '' : `<button type="button" class="keep" data-act="hmKeep" data-v="${id}" aria-pressed="${on}">${k === 'do' ? (on ? '✓ I’m doing this' : 'I’ll do this') : (on ? '✓ Kept' : 'Keep')}</button>`;
    if (act) { const b = el.querySelector(`[data-act="${act}"]`) || el.querySelector('.hb button, .hb a'); if (b) b.focus({ preventScroll: true }); }
  }
  const key = (id) => place.name + '|' + place.admin + '|' + id;
  const cards = () => [...$('hm-deck').children];
  function at() { const d = $('hm-deck'), mid = d.scrollLeft + d.clientWidth / 2; let b = 0, bd = 1e9; cards().forEach((c, i) => { const x = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (x < bd) { bd = x; b = i; } }); return b; }
  function count() { const i = at(), n = cards().length; $('hm-count').textContent = (i + 1) + ' of ' + n; $('hm-bar').style.width = ((i + 1) / n * 100) + '%'; $('hm-prev').disabled = i === 0; $('hm-next').disabled = i === n - 1; }
  function move(by) { const d = $('hm-deck'), c = cards()[Math.max(0, Math.min(cards().length - 1, at() + by))]; d.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - d.clientWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }

  function step(n) { ['hm-ask', 'hm-fact', 'hm-page'].forEach((id, i) => { $(id).hidden = i !== n; }); }
  function fact() {
    const h = info.heat, el = $('hm-fact-body');
    if (h === undefined) { el.innerHTML = wait; return; }
    if (h === null) { el.innerHTML = `<h2>${esc(place.name)}</h2><p>The temperature record is not answering right now, but the rest of your page is ready.</p>`; return; }
    const w = warming(h.data);
    el.innerHTML = `<h2>${esc(place.name)}</h2>${w.by > .1 ? `<p class="huge">+${deg(w.by)}</p><p>warmer in ${w.c}–${w.d} than in ${w.a}–${w.b}, on average.</p>` : `<p>Average temperatures in ${w.c}–${w.d} were about the same as in ${w.a}–${w.b}.</p>`}${bars(h.data)}${source('', h.src)}`;
  }
  function drawCares() { $('hm-cares').innerHTML = Object.keys(CARES).map((c) => `<button type="button" class="chip" data-act="hmCare" data-v="${c}" aria-pressed="${cares.includes(c)}">${CARES[c]}</button>`).join(''); }

  function open(p, skip) {
    const t = ++token;
    place = p; info = {}; quiz = 0; score = 0;
    $('hm-hits').hidden = true; $('hm-q').value = '';
    history.replaceState(null, '', link(p));
    const set = (k, v, ids) => { if (t !== token) return; info[k] = v; if (!$('hm-page').hidden) ids.forEach(paint); };
    getHeat(p).catch(() => null).then((h) => { set('heat', h, ['guess']); if (t === token) fact(); });
    if (p.iso === 'US') {
      getNow(p).catch(() => null).then((a) => { set('now', a, ['now']); if (t === token && a && a.length && !$('hm-page').hidden) seen(a); });
      getRisk(p).catch(() => null).then((r) => { set('risk', r, ['risks', 'ready', 'speak']); return r ? getPast(r).catch(() => null) : null; }).then((d) => set('past', d, ['past']));
    } else info.risk = null;
    drawCares(); fact();
    if (skip) page(); else { step(1); window.scrollTo(0, 0); $('hm-fact').focus({ preventScroll: true }); }
  }
  const seen = (a) => { mine.seen = a.map((x) => x.id).concat(mine.seen).slice(0, 30); save(); };
  function page() {
    $('hm-title').textContent = 'Our home: ' + label(place);
    step(2); view(false); build(); window.scrollTo(0, 0);
    save();
    if (info.now && info.now.length) seen(info.now);
  }
  function view(g) { grid = g; $('hm-deck').classList.toggle('grid', g); $('hm-ctl').hidden = g; $('hm-v-deck').setAttribute('aria-pressed', !g); $('hm-v-grid').setAttribute('aria-pressed', g); if (!g) count(); }
  function say(t) { $('hm-say').textContent = t; clearTimeout(say.t); say.t = setTimeout(() => { $('hm-say').textContent = ''; }, 3000); }
  const copy = (text, ok) => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => say(ok)).catch(() => say('Copying is blocked here. Select the text instead.'));

  const acts = {
    hmPack: (v) => open(fromPack(HE.packs.city.find((c) => c.id === v))),
    hmHit: (v) => open(hits[+v]),
    hmCare: (v) => { cares = cares.includes(v) ? cares.filter((c) => c !== v) : cares.concat(v); drawCares(); const b = $('hm-cares').querySelector(`[data-v="${v}"]`); if (b) b.focus(); },
    hmGo: () => page(),
    hmChange: () => { step(0); history.replaceState(null, '', '#our-home'); $('hm-q').focus(); },
    hmCares: () => { fact(); step(1); window.scrollTo(0, 0); },
    hmPrev: () => move(-1), hmNext: () => move(1),
    hmDeck: () => view(false), hmGrid: () => view(true),
    hmKeep: (v) => { const k = key(v); if (mine.keep[k]) delete mine.keep[k]; else mine.keep[k] = Date.now(); save(); paint(v); },
    hmGuess: (v) => { info.pick = v; paint('guess'); },
    hmBin: (v) => { info.bin = +v; if (+v === HE.binItems[quiz][1]) score++; paint('bins'); },
    hmBinNext: () => { quiz++; info.bin = null; paint('bins'); },
    hmQuizAgain: () => { quiz = 0; score = 0; info.bin = null; paint('bins'); },
    hmCopy: () => copy(message(), 'Message copied'),
    hmPlus: (v) => { $('hm-plus').textContent = 'This is a preview, so nothing was charged. $' + v + ' a year is what you would pay.'; },
    hmShare: () => copy(location.origin + location.pathname + link(place), 'Link copied'),
    hmRetry: () => open(place, true),
    hmWeather: () => { app.state.rkQuery = (packFor(place) || { short: place.name }).short; app.rkFind(); },
    hmHeat: () => { const c = place; app.goTo({ name: c.name.toLowerCase(), lat: c.lat, lon: c.lon, iso: c.iso, country: app.countryName(c.iso), pop: 0 }); },
  };
  let hits = [];
  return {
    act: (n, v) => { if (acts[n]) acts[n](v); },
    init(a) {
      app = a;
      const s = load();
      cares = Array.isArray(s.cares) ? s.cares.filter((c) => CARES[c]) : [];
      if (s.mine && s.mine.keep && Array.isArray(s.mine.seen)) mine = s.mine;
      $('hm-packs').innerHTML = HE.packs.city.map((c) => `<button type="button" class="chip" data-act="hmPack" data-v="${c.id}">${esc(c.short)}</button>`).join('');
      let timer, n = 0;
      const run = async () => { const q = $('hm-q').value.trim(), m = ++n; if (q.length < 2) { $('hm-hits').hidden = true; return; } const r = await search(q); if (m !== n) return; hits = r; $('hm-hits').hidden = false; $('hm-hits').innerHTML = r.length ? r.map((p, i) => `<button type="button" data-act="hmHit" data-v="${i}">${esc(p.name)}<small>${esc([p.admin, app.countryName(p.iso)].filter((x) => x && x !== p.name).join(', '))}</small></button>`).join('') : '<p>No city by that name. Try another spelling.</p>'; };
      $('hm-q').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 250); });
      $('hm-form').addEventListener('submit', async (e) => { e.preventDefault(); clearTimeout(timer); await run(); if (hits.length === 1 && !$('hm-hits').hidden) open(hits[0]); });
      $('hm-deck').addEventListener('scroll', () => { if (!grid) requestAnimationFrame(count); }, { passive: true });
      $('hm-deck').addEventListener('keydown', (e) => { if (!grid && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); move(e.key === 'ArrowRight' ? 1 : -1); } });
      this.saved = s.place && s.place.name && isFinite(s.place.lat) && isFinite(s.place.lon) ? s.place : null;
    },
    // arriving on the page: a shared link wins, then the city from last time, then the question
    enter() {
      const p = fromHash() || place || this.saved;
      if (!p) { step(0); return; }
      if (place && place.name === p.name && place.lat === p.lat) { if (!location.hash.includes('/')) history.replaceState(null, '', link(place)); return; }
      open(p, true);
    },
  };
})();
