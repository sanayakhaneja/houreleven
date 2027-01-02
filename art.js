// Drawings that move. Each takes a canvas and returns { set(value), stop() }; they rest when off screen or when motion is turned off.
window.HE = window.HE || {};
HE.art = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HEAT = [[251, 243, 230], [238, 214, 176], [217, 172, 112], [188, 119, 68], [146, 72, 44], [92, 34, 26]];
  const heat = (t) => { const x = Math.max(0, Math.min(.9999, t)) * (HEAT.length - 1), i = Math.floor(x), f = x - i; return 'rgb(' + HEAT[i].map((v, k) => Math.round(v + (HEAT[i + 1][k] - v) * f)).join(',') + ')'; };
  function stage(cv, draw) {
    const c = cv.getContext('2d'), d = Math.min(2, devicePixelRatio || 1);
    let on = true, id = 0;
    const fit = () => { const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } c.setTransform(d, 0, 0, d, 0, 0); return [w, h]; };
    const once = (t) => { const [w, h] = fit(); if (w && h) draw(c, w, h, t || 0); };
    const loop = (t) => { if (!on || !cv.isConnected) return; const b = cv.getBoundingClientRect(); if (b.right > 0 && b.left < innerWidth && b.bottom > 0 && b.top < innerHeight) once(t); id = requestAnimationFrame(loop); };
    if (still) requestAnimationFrame(once); else id = requestAnimationFrame(loop);
    return { once, stop() { on = false; cancelAnimationFrame(id); } };
  }
  const at = (cv, e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };

  // One seed a year, laid out the way a sunflower does it: each turns 137.5° from the last and takes the next open space
  function spiral(cv, data, opt) {
    const o = opt || {}, v = data.map((x) => x.c), lo = Math.min(...v), hi = Math.max(...v);
    let grown = still ? v.length : 0, near = 0, mx = -1e4, my = -1e4;
    const s = stage(cv, (c, w, h, t) => {
      c.clearRect(0, 0, w, h);
      if (!still && grown < v.length && !o.manual) grown += .9;
      const R = Math.min(w, h) / 2 - 8, k = R / Math.sqrt(v.length), n = Math.min(v.length, Math.floor(grown));
      near += ((mx > -1e3 ? 1 : 0) - near) * .08;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + (still ? 0 : t * .00004), r = k * Math.sqrt(i + .5), q = (v[i] - lo) / (hi - lo || 1);
        let x = w / 2 + r * Math.cos(a), y = h / 2 + r * Math.sin(a);
        const dx = x - mx, dy = y - my, far = Math.hypot(dx, dy) || 1, push = near * Math.max(0, 1 - far / 90);
        x += dx / far * push * 14; y += dy / far * push * 14;
        c.beginPath(); c.arc(x, y, k * (.5 + .42 * q) * (1 + push * .5), 0, 7); c.fillStyle = heat(q); c.fill();
        if (o.mark === i) { c.lineWidth = 2.5; c.strokeStyle = '#43291f'; c.stroke(); }
      }
    });
    cv.onpointermove = (e) => { [mx, my] = at(cv, e); }; cv.onpointerleave = () => { mx = my = -1e4; };
    s.set = (x) => { grown = x; if (still) s.once(); };
    return s;
  }
  // Starlings: each bird only watches the seven nearest it
  function flock(cv) {
    const B = []; let sx = 0, sy = 0, scare = 0;
    for (let i = 0; i < 130; i++) B.push([Math.random(), Math.random(), Math.random() - .5, Math.random() - .5]);
    const s = stage(cv, (c, w, h, t) => {
      c.clearRect(0, 0, w, h);
      const P = B.map((b) => [b[0] * w, b[1] * h]), gx = w / 2 + Math.cos(t * .0004) * w * .24, gy = h / 2 + Math.sin(t * .0006) * h * .2;
      scare *= .96;
      B.forEach((b, i) => {
        const near = P.map((p, j) => [Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), j]).sort((x, y) => x[0] - y[0]).slice(1, 8);
        let ax = 0, ay = 0;
        near.forEach(([d, j]) => { ax += (B[j][2] - b[2]) * .02; ay += (B[j][3] - b[3]) * .02; const f = d < 13 ? -.09 : .003; ax += (P[j][0] - P[i][0]) / (d || 1) * f; ay += (P[j][1] - P[i][1]) / (d || 1) * f; });
        ax += (gx - P[i][0]) * .00035; ay += (gy - P[i][1]) * .00035;
        const dx = P[i][0] - sx, dy = P[i][1] - sy, d = Math.hypot(dx, dy) || 1;
        if (scare > .02 && d < 110) { ax += dx / d * scare; ay += dy / d * scare; }
        b[2] += ax; b[3] += ay; const m = Math.hypot(b[2], b[3]) || 1, top = 1.9; if (m > top) { b[2] *= top / m; b[3] *= top / m; }
        b[0] += b[2] / w; b[1] += b[3] / h;
        const g = Math.atan2(b[3], b[2]), x = P[i][0], y = P[i][1];
        c.beginPath(); c.moveTo(x + 5 * Math.cos(g), y + 5 * Math.sin(g)); c.lineTo(x + 4 * Math.cos(g + 2.5), y + 4 * Math.sin(g + 2.5)); c.lineTo(x + 4 * Math.cos(g - 2.5), y + 4 * Math.sin(g - 2.5)); c.fillStyle = '#43291f'; c.fill();
      });
    });
    cv.onpointerdown = (e) => { [sx, sy] = at(cv, e); scare = 1.2; };
    return s;
  }
  // A pond: tap to drop a stone
  function pond(cv, onDrop) {
    let R = []; let n = 0, first = true;
    const s = stage(cv, (c, w, h, t) => {
      c.fillStyle = '#c9c79f'; c.fillRect(0, 0, w, h);
      if (first) { first = false; R.push([w * .5, h * .5, t]); if (still) R.push([w * .3, h * .6, t]); }
      R = R.filter((r) => t - r[2] < 5200);
      R.forEach((r) => { for (let i = 0; i < 6; i++) { const q = still ? 25 + i * 22 : (t - r[2]) * .055 - i * 16; if (q > 0) { c.beginPath(); c.ellipse(r[0], r[1], q, q * .55, 0, 0, 7); c.strokeStyle = 'rgba(67,41,31,' + Math.max(0, .55 - q / 420) + ')'; c.lineWidth = 1.6; c.stroke(); } } });
    });
    cv.onpointerdown = (e) => { const p = at(cv, e); R.push([p[0], p[1], performance.now()]); n++; if (still) s.once(performance.now()); if (onDrop) onDrop(n); };
    return s;
  }
  // Kelp reaching for the light. value 0 to 1 is how grown it is
  function kelp(cv) {
    let g = .15;
    const s = stage(cv, (c, w, h, t) => {
      const b = c.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#e6d6bd'); b.addColorStop(1, '#69753a'); c.fillStyle = b; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) {
        const x0 = w * (.08 + i * .105), H = (h - 14) * g * (.8 + .2 * Math.sin(i * 7)), sway = (y) => Math.sin(t * .0011 + i + y * .018) * y * .05;
        c.beginPath(); c.moveTo(x0, h); for (let y = 0; y <= H; y += 6) c.lineTo(x0 + sway(y), h - y); c.strokeStyle = '#5a6630'; c.lineWidth = 2.5; c.stroke();
        for (let y = 14; y < H; y += 15) { const side = (y / 15 | 0) % 2 ? 1 : -1, x = x0 + sway(y); c.beginPath(); c.moveTo(x, h - y); c.quadraticCurveTo(x + side * 13, h - y - 11, x + side * 25, h - y - 3 + 2 * Math.sin(t * .002 + y)); c.quadraticCurveTo(x + side * 12, h - y + 3, x, h - y); c.fillStyle = i % 2 ? '#69753a' : '#8f9858'; c.fill(); }
      }
    });
    s.set = (x) => { g = .06 + .94 * x; if (still) s.once(); };
    return s;
  }
  // Murky water clears as oysters go in
  function reef(cv, onAdd) {
    const O = []; const M = Array.from({ length: 90 }, () => [Math.random(), Math.random(), Math.random()]);
    const s = stage(cv, (c, w, h, t) => {
      const q = Math.min(1, O.length / 12), mix = (a, b) => Math.round(a + (b - a) * q);
      c.fillStyle = `rgb(${mix(170, 205)},${mix(172, 219)},${mix(142, 204)})`; c.fillRect(0, 0, w, h);
      M.forEach((m, i) => { if (i / M.length < q) return; c.beginPath(); c.arc((m[0] * w + t * .008 * (m[2] + .3)) % w, m[1] * h, 1.5 + m[2] * 2, 0, 7); c.fillStyle = 'rgba(67,41,31,.4)'; c.fill(); });
      O.forEach((o, i) => { const x = o[0] * w, y = h - 14 - o[1] * 26; c.save(); c.translate(x, y); c.rotate(o[2]); [15, 10.5, 6].forEach((r, k) => { c.beginPath(); c.ellipse(0, 0, r, r * .66, 0, 0, 7); c.fillStyle = ['#54685c', '#a9ac7c', '#fbf3e6'][k]; c.fill(); }); c.restore(); });
    });
    const add = () => { if (O.length < 24) O.push([.06 + Math.random() * .88, Math.random(), Math.random() * 3]); if (still) s.once(); onAdd(O.length); };
    cv.onpointerdown = add; s.add = add;
    return s;
  }
  // Tide over a salt marsh. value 0 to 1 is how much marsh has come back
  function marsh(cv) {
    let g = .1;
    const s = stage(cv, (c, w, h, t) => {
      c.fillStyle = '#e6d6bd'; c.fillRect(0, 0, w, h);
      const tide = h * .56 + Math.sin(t * .0007) * h * .06;
      c.fillStyle = '#a9ac7c'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, tide + Math.sin(x * .04 + t * .002) * 3); c.lineTo(w, h); c.fill();
      const n = Math.round(150 * g);
      for (let i = 0; i < n; i++) { const x = (i * 61.8) % w, y = h - 4 - (i * 37 % 40) / 40 * h * .3, l = 26 + i % 17; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 2, y - l * .6, x + Math.sin(t * .0015 + x * .02) * 8 + 4, y - l); c.strokeStyle = i % 3 ? '#69753a' : '#9ba06f'; c.lineWidth = 2; c.stroke(); }
      for (let i = 0; i < Math.round(7 * g); i++) { const x = (i * 97 + t * .02) % (w + 40) - 20, y = 26 + i * 13 + Math.sin(t * .003 + i) * 6, f = Math.sin(t * .008 + i) * 5; c.beginPath(); c.moveTo(x - 9, y - f); c.quadraticCurveTo(x - 3, y - 4, x, y); c.quadraticCurveTo(x + 3, y - 4, x + 9, y - f); c.strokeStyle = '#43291f'; c.lineWidth = 1.8; c.stroke(); }
    });
    s.set = (x) => { g = x; if (still) s.once(); };
    return s;
  }
  // Rain under a cloud. value is degrees C of warming
  function rain(cv) {
    let d = 1; const D = Array.from({ length: 160 }, (_, i) => [Math.random(), Math.random(), i / 160]);
    const s = stage(cv, (c, w, h, t) => {
      const k = Math.pow(1.07, d); c.clearRect(0, 0, w, h);
      D.forEach((p) => { if (p[2] > (k - .8) * 1.35) return; const y = 78 + ((p[1] * h + t * .22) % (h - 78)); const x = w * .16 + p[0] * w * .68; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 2, y + 11); c.strokeStyle = '#69753a'; c.lineWidth = 2.2; c.lineCap = 'round'; c.stroke(); });
      c.fillStyle = heat(.05 + d * .12); c.beginPath(); [[.3, 62, 30], [.42, 44, 38], [.57, 46, 40], [.7, 60, 32], [.5, 66, 34]].forEach(([x, y, r]) => { c.moveTo(w * x + r * k, y); c.arc(w * x, y, r * (.7 + .3 * k), 0, 7); }); c.fill();
    });
    s.set = (x) => { d = x; if (still) s.once(); };
    return s;
  }
  // One dot per person joining in
  function crowd(cv) {
    let n = 1, col = '#69753a';
    const s = stage(cv, (c, w, h, t) => {
      c.clearRect(0, 0, w, h); const m = Math.min(620, n), R = Math.min(w, h) / 2 - 6, k = R / Math.sqrt(Math.max(m, 12));
      for (let i = 0; i < m; i++) { const a = i * 2.39996 + (still ? 0 : t * .00005), r = k * Math.sqrt(i + .5); c.beginPath(); c.arc(w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a), k * .74, 0, 7); c.fillStyle = i % 5 ? col : '#69753a'; c.fill(); }
    });
    s.set = (x) => { n = x; if (still) s.once(); };
    return s;
  }
  // Small looping scenes for each hazard, as SVG
  const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w || 4}" stroke-linecap="round"/>`;
  const wave = (y, c, cls) => `<path class="${cls}" d="M-80 ${y}${'q20 -14 40 0t40 0'.repeat(7)}V170H-80Z" fill="${c}"/>`;
  const scenes = {
    calm: '<circle cx="268" cy="62" r="26" fill="#b98f78" class="rise"/><path d="M0 118C70 84 130 92 200 112S310 96 360 84V160H0Z" fill="#a9ac7c"/><path d="M0 138C80 108 150 122 230 134S330 128 360 116V160H0Z" fill="#69753a"/>',
    heat: `<circle cx="180" cy="80" r="34" fill="#8c4234"/>${[48, 62, 76, 90].map((r, i) => `<circle class="pulse" style="animation-delay:${i * .35}s" cx="180" cy="80" r="${r}" fill="none" stroke="#b2704a" stroke-width="5"/>`).join('')}`,
    water: `${Array.from({ length: 22 }, (_, i) => `<g class="fall" style="animation-delay:-${(i * .37 % 1.1).toFixed(2)}s">${line(`M${14 + i * 16} ${(i * 29) % 60}l-3 16`, '#69753a')}</g>`).join('')}${wave(116, '#a9ac7c', 'drift')}${wave(134, '#69753a', 'drift slow')}`,
    sea: `<rect x="236" y="40" width="26" height="90" fill="#5a3c2e"/><rect x="266" y="62" width="30" height="68" fill="#69753a"/><rect x="300" y="30" width="24" height="100" fill="#43291f"/><g class="rise">${wave(100, '#a9ac7c', 'drift')}${wave(120, '#69753a', 'drift slow')}</g>`,
    storm: `<g class="spin">${[0, 1, 2].map((k) => `<g transform="rotate(${k * 120} 180 80)">${line('M180 80c6 -26 34 -34 52 -16s16 50 -10 62', ['#43291f', '#69753a', '#b98f78'][k], 9)}</g>`).join('')}</g><circle cx="180" cy="80" r="9" fill="#fbf3e6"/>`,
    fire: `${[70, 125, 180, 235, 290].map((x, i) => `<path class="flick" style="animation-delay:-${i * .23}s;transform-origin:${x}px 150px" d="M${x} ${34 + (i % 2) * 22}c30 36 34 60 24 84s-42 24 -50 0c-6 -20 6 -34 12 -44s14 -22 14 -40Z" fill="${['#b2704a', '#8c4234', '#b99a5c', '#8c4234', '#b2704a'][i]}"/>`).join('')}`,
    dry: `<rect width="360" height="160" fill="#cdb28a"/>${['M0 60L70 44L120 78L190 50L250 84L360 56', 'M70 44L84 0M120 78L96 160M190 50L206 0M250 84L236 160M120 78L190 118L236 160M190 118L250 84M0 116L96 160M300 70L330 160M300 70L320 0'].map((d) => line(d, '#5a3c2e', 3)).join('')}`,
  };
  const scene = (k) => `<svg class="scene" viewBox="0 0 360 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scenes[k] || scenes.heat}</svg>`;
  return { heat, spiral, flock, pond, kelp, reef, marsh, rain, crowd, scene, still };
})();
